import os
from functools import wraps
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
from flask_login import LoginManager, UserMixin, login_user, login_required, logout_user, current_user
from flask_wtf.csrf import CSRFProtect
from dotenv import load_dotenv

import models
from models import db, Booking, Garage, InventoryItem, Review
import analytics
from ai_diagnosis import train_model, diagnose
from seed import seed_database

load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'garageconnect-secret-key-2026')

def get_working_db_uri():
    db_env = os.environ.get('DATABASE_URL')
    if db_env and db_env.startswith('postgresql'):
        try:
            from sqlalchemy import create_engine
            temp_engine = create_engine(db_env)
            with temp_engine.connect() as conn:
                pass
            temp_engine.dispose()
            return db_env
        except Exception as e:
            print(f"[DB Notice] PostgreSQL connection failed ({e}). Defaulting to local SQLite database.")
            return 'sqlite:///garage_connect.db'
    return db_env or 'sqlite:///garage_connect.db'

app.config['SQLALCHEMY_DATABASE_URI'] = get_working_db_uri()
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db.init_app(app)

login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

class User(UserMixin):
    def __init__(self, user_obj):
        self.id        = str(user_obj.id)
        self.username  = user_obj.username
        self.role      = user_obj.role
        self.full_name = user_obj.full_name or ''

@login_manager.user_loader
def load_user(user_id):
    user_obj = models.find_user_by_id(user_id)
    if user_obj:
        return User(user_obj)
    return None

def role_required(role):
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            if not current_user.is_authenticated or current_user.role != role:
                flash("You do not have permission to access this page.", "error")
                return redirect(url_for('index'))
            return f(*args, **kwargs)
        return decorated_function
    return decorator

@app.before_request
def initialize():
    if not getattr(app, 'initialized', False):
        db.create_all()
        # Auto-migrate missing columns for existing PostgreSQL / SQLite databases
        try:
            with db.engine.connect() as conn:
                from sqlalchemy import text
                alter_queries = [
                    "ALTER TABLE garages ADD COLUMN IF NOT EXISTS pincode VARCHAR(10) DEFAULT '445204'",
                    "ALTER TABLE garages ADD COLUMN IF NOT EXISTS lat FLOAT DEFAULT 19.9100",
                    "ALTER TABLE garages ADD COLUMN IF NOT EXISTS lng FLOAT DEFAULT 77.5700",
                    "ALTER TABLE garages ADD COLUMN IF NOT EXISTS vehicle_type VARCHAR(30) DEFAULT 'Both'",
                    "ALTER TABLE garages ADD COLUMN IF NOT EXISTS is_emergency_available BOOLEAN DEFAULT TRUE"
                ]
                for q in alter_queries:
                    try:
                        conn.execute(text(q))
                    except Exception:
                        pass
                conn.commit()
        except Exception as e:
            print(f"[Schema Migration Notice] {e}")

        seed_database()
        app.initialized = True

# ── PUBLIC ROUTES ─────────────────────────────────────────────────────────────
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        user_obj = models.find_user_by_username(username)
        if user_obj and models.verify_password(user_obj.password, password):
            login_user(User(user_obj))
            flash("Logged in successfully.", "success")
            if user_obj.role == 'customer':
                return redirect(url_for('garages'))
            elif user_obj.role == 'garage_owner':
                return redirect(url_for('garage_dashboard'))
            elif user_obj.role == 'admin':
                return redirect(url_for('admin_dashboard'))
        else:
            flash("Invalid username or password.", "error")
    return render_template('login.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        username = request.form.get('username')
        email    = request.form.get('email')
        password = request.form.get('password')
        role     = request.form.get('role')
        full_name = request.form.get('full_name')
        phone    = request.form.get('phone')
        if models.find_user_by_username(username):
            flash("Username already exists.", "error")
            return redirect(url_for('register'))
        models.create_user(username, email, password, role, full_name, phone)
        flash("Registration successful. Please login.", "success")
        return redirect(url_for('login'))
    return render_template('register.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash("Logged out successfully.", "info")
    return redirect(url_for('index'))

# ── CUSTOMER ROUTES ───────────────────────────────────────────────────────────
@app.route('/garages')
@login_required
@role_required('customer')
def garages():
    city   = request.args.get('city')
    search = request.args.get('search')
    garage_list = models.find_all_garages(city=city, search=search)
    all_cities  = [g.city for g in models.find_all_garages() if g.city]
    cities = sorted(set(all_cities))
    return render_template('garages.html', garages=garage_list, cities=cities,
                           selected_city=city, search=search)

@app.route('/garage/<int:id>')
@login_required
@role_required('customer')
def garage_detail(id):
    garage = models.find_garage_by_id(id)
    if not garage:
        flash("Garage not found.", "error")
        return redirect(url_for('garages'))
    reviews = models.get_reviews_for_garage(id)
    enriched = []
    for r in reviews:
        enriched.append({
            'customer_name': r.customer.full_name or r.customer.username,
            'rating': r.rating,
            'comment': r.comment,
            'date': r.created_at.strftime('%Y-%m-%d')
        })
    return render_template('garage_detail.html', garage=garage, reviews=enriched)

@app.route('/book/<int:garage_id>', methods=['GET', 'POST'])
@login_required
@role_required('customer')
def book_repair(garage_id):
    garage = models.find_garage_by_id(garage_id)
    if not garage:
        flash("Garage not found.", "error")
        return redirect(url_for('garages'))
    if request.method == 'POST':
        models.create_booking(
            customer_id=current_user.id, garage_id=garage_id,
            service_type=request.form.get('service_type'),
            make=request.form.get('make'),
            model=request.form.get('model'),
            year=request.form.get('year'),
            registration_number=request.form.get('registration_number'),
            problem_description=request.form.get('problem_description'),
            ai_diagnosis=diagnose(request.form.get('problem_description', '')),
            scheduled_date=request.form.get('scheduled_date')
        )
        flash("Booking created successfully.", "success")
        return redirect(url_for('my_bookings'))
    return render_template('book_form.html', garage=garage, services=garage.services or [])

@app.route('/my-bookings')
@login_required
@role_required('customer')
def my_bookings():
    bookings = models.find_bookings_by_customer(current_user.id)
    reviews  = {r.booking_id: r for r in Review.query.filter_by(customer_id=int(current_user.id)).all()}
    result = []
    for b in bookings:
        result.append({
            'id': b.id, 'service_type': b.service_type, 'status': b.status,
            'make': b.make, 'model': b.model, 'year': b.year,
            'registration_number': b.registration_number,
            'scheduled_date': b.scheduled_date,
            'labour_price': b.labour_price, 'parts_total': b.parts_total,
            'total_price': b.total_price,
            'parts_used': [p['name'] for p in (b.parts_used or [])],
            'garage': b.garage,
            'review': reviews.get(b.id)
        })
    return render_template('my_bookings.html', bookings=result)

@app.route('/review/<int:booking_id>', methods=['POST'])
@login_required
@role_required('customer')
def submit_review(booking_id):
    booking = Booking.query.get(booking_id)
    if not booking or booking.customer_id != int(current_user.id):
        flash("Invalid booking.", "error")
        return redirect(url_for('my_bookings'))
    models.create_review(booking_id, current_user.id, booking.garage_id,
                         request.form.get('rating'), request.form.get('comment'))
    flash("Review submitted.", "success")
    return redirect(url_for('my_bookings'))

# ── GARAGE OWNER ROUTES ───────────────────────────────────────────────────────
@app.route('/garage-dashboard')
@login_required
@role_required('garage_owner')
def garage_dashboard():
    garage = models.find_garage_by_owner(current_user.id)
    if not garage:
        return redirect(url_for('register_garage'))
    bookings        = models.find_bookings_by_garage(garage.id)
    low_stock_items = models.get_low_stock_items(garage.id)
    stats           = analytics.get_kpi_summary(garage.id, 'month')
    enriched = []
    for b in bookings:
        enriched.append({
            'id': b.id, 'service_type': b.service_type, 'status': b.status,
            'make': b.make, 'model': b.model, 'year': b.year,
            'problem_description': b.problem_description,
            'scheduled_date': b.scheduled_date, 'total_price': b.total_price,
            'customer_name': b.customer.full_name or b.customer.username
        })
    return render_template('garage_dashboard.html', garage=garage,
                           bookings=enriched, low_stock_items=low_stock_items, stats=stats)

@app.route('/garage-analytics')
@login_required
@role_required('garage_owner')
def garage_analytics():
    garage = models.find_garage_by_owner(current_user.id)
    if not garage:
        return redirect(url_for('register_garage'))
    return render_template('garage_analytics.html', garage=garage)

@app.route('/booking/<int:id>/accept', methods=['POST'])
@login_required
@role_required('garage_owner')
def accept_booking(id):
    models.update_booking_status(id, "Accepted")
    flash("Booking accepted.", "success")
    return redirect(url_for('garage_dashboard'))

@app.route('/booking/<int:id>/start', methods=['POST'])
@login_required
@role_required('garage_owner')
def start_booking(id):
    models.update_booking_status(id, "In Progress")
    flash("Booking started.", "success")
    return redirect(url_for('garage_dashboard'))

@app.route('/booking/<int:id>/complete', methods=['GET', 'POST'])
@login_required
@role_required('garage_owner')
def complete_booking(id):
    booking         = Booking.query.get(id)
    garage          = models.find_garage_by_owner(current_user.id)
    inventory_items = models.get_inventory(garage.id)
    if request.method == 'POST':
        labour_price = float(request.form.get('labour_price', 0))
        part_ids     = request.form.getlist('part_id[]')
        quantities   = request.form.getlist('quantity[]')
        parts_used   = [{'item_id': pid, 'quantity': int(qty)}
                        for pid, qty in zip(part_ids, quantities) if pid and qty and int(qty) > 0]
        models.complete_booking(id, labour_price, parts_used)
        flash("Booking completed.", "success")
        return redirect(url_for('garage_dashboard'))
    return render_template('complete_job.html', booking=booking,
                           inventory_items=inventory_items, garage=garage)

@app.route('/register-garage', methods=['GET', 'POST'])
@login_required
@role_required('garage_owner')
def register_garage():
    if request.method == 'POST':
        models.create_garage(
            owner_id=current_user.id,
            name=request.form.get('name'),
            address=request.form.get('address'),
            city=request.form.get('city'),
            phone=request.form.get('phone'),
            services=request.form.getlist('services'),
            operating_hours=request.form.get('operating_hours')
        )
        flash("Garage registered and pending approval.", "success")
        return redirect(url_for('garage_dashboard'))
    return render_template('garage_form.html')

@app.route('/inventory')
@login_required
@role_required('garage_owner')
def inventory():
    garage = models.find_garage_by_owner(current_user.id)
    items  = models.get_inventory(garage.id)
    return render_template('inventory.html', items=items, garage=garage)

@app.route('/inventory/add', methods=['GET', 'POST'])
@login_required
@role_required('garage_owner')
def add_part():
    garage = models.find_garage_by_owner(current_user.id)
    if request.method == 'POST':
        models.add_inventory_item(
            garage_id=garage.id,
            name=request.form.get('name'),
            category=request.form.get('category'),
            quantity=int(request.form.get('quantity')),
            unit_price=float(request.form.get('unit_price')),
            low_stock_threshold=int(request.form.get('low_stock_threshold'))
        )
        flash("Item added.", "success")
        return redirect(url_for('inventory'))
    return render_template('part_form.html')

@app.route('/inventory/<int:id>/restock', methods=['POST'])
@login_required
@role_required('garage_owner')
def restock_part(id):
    quantity = int(request.form.get('quantity', 0))
    if quantity > 0:
        models.update_stock(id, quantity)
        flash("Stock updated.", "success")
    return redirect(url_for('inventory'))

@app.route('/inventory/<int:id>/delete', methods=['POST'])
@login_required
@role_required('garage_owner')
def delete_part(id):
    models.delete_inventory_item(id)
    flash("Item deleted.", "success")
    return redirect(url_for('inventory'))

# ── ADMIN ROUTES ──────────────────────────────────────────────────────────────
@app.route('/admin')
@login_required
@role_required('admin')
def admin_dashboard():
    from sqlalchemy import func as sqlfunc
    from models import User as UserModel

    pending_garages  = Garage.query.filter_by(is_approved=False).all()
    approved_garages = Garage.query.filter_by(is_approved=True).all()
    recent_bookings  = Booking.query.order_by(Booking.created_at.desc()).limit(10).all()
    low_stock_all    = models.get_low_stock_items()

    total_commission = db.session.query(sqlfunc.sum(Booking.commission_amount))\
                                 .filter_by(status='Completed').scalar() or 0
    monthly_commission = total_commission * 0.2

    # Enrich pending garages
    pending = []
    for g in pending_garages:
        pending.append({'id': g.id, 'name': g.name, 'city': g.city,
                        'services': g.services or [], 'created_at': g.created_at,
                        'owner': {'name': g.owner.full_name or g.owner.username}})

    # Enrich approved garages
    approved = []
    for g in approved_garages:
        total_bookings = Booking.query.filter_by(garage_id=g.id).count()
        approved.append({'id': g.id, 'name': g.name, 'city': g.city,
                         'rating': g.rating, 'total_bookings': total_bookings,
                         'owner_name': g.owner.full_name or g.owner.username})

    # Enrich recent bookings
    recent = []
    for b in recent_bookings:
        recent.append({
            'scheduled_date': b.scheduled_date, 'service_type': b.service_type,
            'status': b.status, 'total_price': b.total_price,
            'customer_name': b.customer.full_name or b.customer.username,
            'garage_name': b.garage.name
        })

    # Enrich low stock
    low_stock = []
    for item in low_stock_all:
        low_stock.append({
            'name': item.name, 'category': item.category,
            'quantity': item.quantity, 'threshold': item.low_stock_threshold,
            'garage_name': item.garage.name
        })

    return render_template('admin_dashboard.html',
                           pending_garages=pending, approved_garages=approved,
                           total_commission=total_commission,
                           monthly_commission=monthly_commission,
                           low_stock_all=low_stock, recent_bookings=recent)

@app.route('/admin/approve/<int:garage_id>', methods=['POST'])
@login_required
@role_required('admin')
def approve_garage(garage_id):
    models.approve_garage(garage_id)
    flash("Garage approved.", "success")
    return redirect(url_for('admin_dashboard'))

@app.route('/admin/reject/<int:garage_id>', methods=['POST'])
@login_required
@role_required('admin')
def reject_garage(garage_id):
    models.reject_garage(garage_id)
    flash("Garage rejected.", "success")
    return redirect(url_for('admin_dashboard'))

# ── EMERGENCY BREAKDOWN & LOCATION ROUTES ─────────────────────────────────────
@app.route('/emergency', methods=['GET', 'POST'])
def emergency_sos():
    if request.method == 'POST':
        name = request.form.get('name') or (current_user.full_name if current_user.is_authenticated else 'Pusad Customer')
        phone = request.form.get('phone') or '9975777957'
        vehicle_type = request.form.get('vehicle_type', 'Car')
        make_model = request.form.get('make_model', '')
        problem = request.form.get('problem_description', 'Vehicle breakdown')
        lat = float(request.form.get('lat') or 19.9100)
        lng = float(request.form.get('lng') or 77.5700)
        landmark = request.form.get('landmark') or 'Pusad 445204'

        # Find nearest garage in Pusad
        garages = Garage.query.filter_by(is_approved=True, city='Pusad').all()
        nearest_garage = None
        min_dist = float('inf')

        for g in garages:
            if g.vehicle_type in [vehicle_type, 'Both']:
                dist = models.haversine(lat, lng, g.lat, g.lng)
                if dist < min_dist:
                    min_dist = dist
                    nearest_garage = g

        assigned_id = nearest_garage.id if nearest_garage else None

        req_obj = models.EmergencyRequest(
            customer_id=int(current_user.id) if current_user.is_authenticated else None,
            customer_name=name,
            customer_phone=phone,
            vehicle_type=vehicle_type,
            make_model=make_model,
            problem_description=problem,
            lat=lat,
            lng=lng,
            address_landmark=landmark,
            status='Assigned' if nearest_garage else 'Pending',
            assigned_garage_id=assigned_id
        )
        db.session.add(req_obj)
        db.session.commit()

        garage_name = nearest_garage.name if nearest_garage else "Nearest Pusad Workshop"
        dist_str = f"{min_dist} km" if nearest_garage else "Within 2 km"
        flash(f"🚨 SOS Request Sent! Mechanic from {garage_name} ({dist_str} away) is dispatched!", "success")
        return redirect(url_for('index'))

    return render_template('emergency_sos.html')

@app.route('/plans')
def plans():
    all_plans = models.SubscriptionPlan.query.all()
    user_sub = None
    if current_user.is_authenticated:
        user_sub = models.UserSubscription.query.filter_by(user_id=int(current_user.id), status='Active').first()
    return render_template('plans.html', plans=all_plans, user_sub=user_sub)

@app.route('/subscribe/<int:plan_id>', methods=['POST'])
@login_required
def subscribe(plan_id):
    plan = models.SubscriptionPlan.query.get_or_404(plan_id)
    existing = models.UserSubscription.query.filter_by(user_id=int(current_user.id), status='Active').first()
    if existing:
        existing.status = 'Upgraded'
    
    from datetime import datetime, timedelta
    sub = models.UserSubscription(
        user_id=int(current_user.id),
        plan_id=plan.id,
        start_date=datetime.utcnow(),
        end_date=datetime.utcnow() + timedelta(days=plan.validity_months * 30),
        status='Active'
    )
    db.session.add(sub)
    db.session.commit()
    flash(f"🎉 Successfully subscribed to {plan.name}! Your benefits are now active.", "success")
    return redirect(url_for('plans'))

@app.route('/api/nearest-garages', methods=['POST'])
def api_nearest_garages():
    data = request.get_json() or {}
    user_lat = float(data.get('lat') or 19.9100)
    user_lng = float(data.get('lng') or 77.5700)
    v_type = data.get('vehicle_type', 'All')

    garages = Garage.query.filter_by(is_approved=True, city='Pusad').all()
    result = []

    for g in garages:
        if v_type != 'All' and g.vehicle_type not in [v_type, 'Both']:
            continue
        dist = models.haversine(user_lat, user_lng, g.lat, g.lng)
        result.append({
            'id': g.id,
            'name': g.name,
            'address': g.address,
            'phone': g.phone,
            'rating': g.rating,
            'vehicle_type': g.vehicle_type,
            'lat': g.lat,
            'lng': g.lng,
            'distance_km': dist,
            'eta_mins': max(5, int(dist * 3))
        })

    result.sort(key=lambda x: x['distance_km'])
    return jsonify(result)

# ── API ROUTES ────────────────────────────────────────────────────────────────
@app.route('/api/diagnose', methods=['POST'])
def api_diagnose():
    data   = request.get_json()
    text   = data.get('text', '')
    result = diagnose(text)
    return jsonify(result)

@app.route('/api/garage/analytics')
@login_required
@role_required('garage_owner')
def api_analytics():
    period = request.args.get('period', 'month')
    garage = models.find_garage_by_owner(current_user.id)
    g_id   = garage.id
    return jsonify({
        "kpi":               analytics.get_kpi_summary(g_id, period),
        "revenue_trend":     analytics.get_revenue_trend(g_id, period),
        "service_breakdown": analytics.get_service_breakdown(g_id, period),
        "customer_stats":    analytics.get_customer_stats(g_id, period),
        "parts_usage":       analytics.get_parts_usage(g_id, period),
        "peak_days":         analytics.get_peak_days(g_id, period)
    })

if __name__ == '__main__':
    train_model()
    app.run(debug=True, port=5000)
