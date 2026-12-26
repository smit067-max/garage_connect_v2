import os
from functools import wraps
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify, session, Response
from flask_pymongo import PyMongo
from flask_login import LoginManager, UserMixin, login_user, login_required, logout_user, current_user
from flask_wtf.csrf import CSRFProtect
from dotenv import load_dotenv
from bson import ObjectId

import models
import analytics
import agent_brain
import sound_diagnosis
from ai_diagnosis import train_model, diagnose
from seed import seed_database

load_dotenv()

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'default-secret-key')
app.config['MONGO_URI'] = os.environ.get('MONGODB_URI', 'mongodb://localhost:27017/garage_connect')

mongo = PyMongo(app)
csrf = CSRFProtect(app)

login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'login'

# User class for Flask-Login
class User(UserMixin):
    def __init__(self, user_doc):
        self.id = str(user_doc['_id'])
        self.username = user_doc['username']
        self.role = user_doc['role']
        self.full_name = user_doc.get('full_name', '')
        
@login_manager.user_loader
def load_user(user_id):
    user_doc = models.find_user_by_id(mongo.db, user_id)
    if user_doc:
        return User(user_doc)
    return None

# Role decorator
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
        seed_database(mongo.db)
        agent_brain.initialize_agent(mongo.db)
        app.initialized = True

# ----------------- PUBLIC ROUTES -----------------
@app.route('/')
def index():
    garage_count = mongo.db.garages.count_documents({'is_approved': True})
    city_count = len([c for c in mongo.db.garages.distinct('city', {'is_approved': True}) if c])
    booking_count = mongo.db.bookings.count_documents({'status': 'Completed'})
    brain_stats = agent_brain.get_brain_overview(mongo.db)
    return render_template(
        'index.html',
        garage_count=garage_count,
        city_count=city_count,
        booking_count=booking_count,
        brain_stats=brain_stats,
    )

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        user_doc = models.find_user_by_username(mongo.db, username)
        
        if user_doc and models.verify_password(user_doc['password'], password):
            user = User(user_doc)
            login_user(user)
            flash("Logged in successfully.", "success")
            
            if user.role == 'customer':
                return redirect(url_for('garages'))
            elif user.role == 'garage_owner':
                return redirect(url_for('garage_dashboard'))
            elif user.role == 'admin':
                return redirect(url_for('admin_dashboard'))
        else:
            flash("Invalid username or password.", "error")
            
    return render_template('login.html')

@app.route('/register', methods=['GET', 'POST'])
def register():
    if request.method == 'POST':
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('password')
        role = request.form.get('role')
        full_name = request.form.get('full_name')
        phone = request.form.get('phone')
        
        if models.find_user_by_username(mongo.db, username):
            flash("Username already exists.", "error")
            return redirect(url_for('register'))
            
        models.create_user(mongo.db, username, email, password, role, full_name, phone)
        flash("Registration successful. Please login.", "success")
        return redirect(url_for('login'))
        
    return render_template('register.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    flash("Logged out successfully.", "info")
    return redirect(url_for('index'))

# ----------------- CUSTOMER ROUTES -----------------
@app.route('/garages')
def garages():
    city = request.args.get('city')
    search = request.args.get('search')
    garage_list = models.find_all_garages(mongo.db, city=city, search=search)
    all_cities = sorted({g.get('city') for g in models.find_all_garages(mongo.db) if g.get('city')})
    for g in garage_list:
        g['review_count'] = mongo.db.reviews.count_documents({'garage_id': g['_id']})
    return render_template('garages.html', garages=garage_list, cities=all_cities, selected_city=city or '', search=search or '')

@app.route('/garage/<id>')
def garage_detail(id):
    garage = models.find_garage_by_id(mongo.db, id)
    if not garage:
        flash("Garage not found.", "error")
        return redirect(url_for('garages'))
    reviews = models.get_reviews_for_garage(mongo.db, id)
    for r in reviews:
        cust = models.find_user_by_id(mongo.db, r.get('customer_id'))
        r['customer_name'] = (cust.get('full_name') or cust.get('username')) if cust else 'Verified Driver'
        r['date'] = r['created_at'].strftime('%d %b %Y') if r.get('created_at') else ''
    garage['review_count'] = len(reviews)
    return render_template('garage_detail.html', garage=garage, reviews=reviews)

@app.route('/book/<garage_id>', methods=['GET', 'POST'])
@login_required
@role_required('customer')
def book_repair(garage_id):
    garage = models.find_garage_by_id(mongo.db, garage_id)
    if not garage:
        flash("Garage not found.", "error")
        return redirect(url_for('garages'))
        
    if request.method == 'POST':
        service_type = request.form.get('service_type')
        vehicle_info = {
            'make': request.form.get('make', ''),
            'model': request.form.get('model', ''),
            'year': request.form.get('year', ''),
            'reg_number': request.form.get('reg_number') or request.form.get('registration_number', '')
        }
        problem_description = request.form.get('problem_description')
        scheduled_date = request.form.get('scheduled_date')
        
        ai_diag = diagnose(problem_description, db=mongo.db)
        models.create_booking(mongo.db, current_user.id, garage_id, service_type, vehicle_info, problem_description, ai_diag, scheduled_date)

        # Feed confirmed booking back into the Self-Improving Brain + Vehicle Memory
        if service_type in agent_brain.VALID_SERVICES and problem_description:
            try:
                was_corr = ai_diag.get('predicted_service') != service_type
                agent_brain.text_brain.learn_from_feedback(
                    mongo.db, problem_description, service_type, source="booking_confirmation", was_correction=was_corr
                )
                agent_brain.crystallize_skill_from_case(
                    mongo.db, problem_description, service_type, vehicle_info=vehicle_info, was_correction=was_corr
                )
            except Exception:
                pass
        agent_brain.update_user_memory(
            mongo.db,
            f"user:{current_user.id}",
            vehicle_updates={k: v for k, v in vehicle_info.items() if v},
        )

        flash("Booking created successfully.", "success")
        return redirect(url_for('my_bookings'))

    preselected_service = request.args.get('service', '')
    preselected_problem = request.args.get('problem', '')
    return render_template(
        'book_form.html',
        garage=garage,
        services=garage.get('services', []),
        preselected_service=preselected_service,
        preselected_problem=preselected_problem,
    )

@app.route('/my-bookings')
@login_required
@role_required('customer')
def my_bookings():
    bookings = models.find_bookings_by_customer(mongo.db, current_user.id)
    # Join garage info
    for b in bookings:
        b['garage'] = models.find_garage_by_id(mongo.db, b['garage_id'])
    return render_template('my_bookings.html', bookings=bookings)

@app.route('/review/<booking_id>', methods=['POST'])
@login_required
@role_required('customer')
def submit_review(booking_id):
    booking = mongo.db.bookings.find_one({"_id": ObjectId(booking_id)})
    if not booking or str(booking['customer_id']) != current_user.id:
        flash("Invalid booking.", "error")
        return redirect(url_for('my_bookings'))
        
    rating = request.form.get('rating')
    comment = request.form.get('comment')
    models.create_review(mongo.db, booking_id, current_user.id, booking['garage_id'], rating, comment)
    flash("Review submitted.", "success")
    return redirect(url_for('my_bookings'))

# ----------------- GARAGE OWNER ROUTES -----------------
@app.route('/garage-dashboard')
@login_required
@role_required('garage_owner')
def garage_dashboard():
    garage = models.find_garage_by_owner(mongo.db, current_user.id)
    if not garage:
        return redirect(url_for('register_garage'))
        
    bookings = models.find_bookings_by_garage(mongo.db, garage['_id'])
    for b in bookings:
        if b.get('is_emergency'):
            b['customer_name'] = f"SOS ({b.get('emergency_phone', 'Roadside')})"
        elif not b.get('customer_name') and b.get('customer_id'):
            cust = models.find_user_by_id(mongo.db, b['customer_id'])
            b['customer_name'] = (cust.get('full_name') or cust.get('username')) if cust else 'Customer'
        elif not b.get('customer_name'):
            b['customer_name'] = 'Customer'
        if not isinstance(b.get('vehicle_info'), dict):
            b['vehicle_info'] = {'make': str(b.get('vehicle_info') or 'Vehicle'), 'model': '', 'year': ''}
    low_stock_items = models.get_low_stock_items(mongo.db, garage['_id'])
    kpi = analytics.get_kpi_summary(mongo.db, garage['_id'], 'month')
    
    # Dashboard-specific stats
    from datetime import datetime
    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)
    month_start = datetime(now.year, now.month, 1)
    
    active_jobs = mongo.db.bookings.count_documents({
        'garage_id': garage['_id'],
        'status': {'$in': ['Pending', 'Accepted', 'In Progress']}
    })
    completed_today = mongo.db.bookings.count_documents({
        'garage_id': garage['_id'],
        'status': 'Completed',
        'completed_at': {'$gte': today_start}
    })
    
    # Monthly revenue from completed bookings
    monthly_pipeline = [
        {'$match': {
            'garage_id': garage['_id'],
            'status': 'Completed',
            'completed_at': {'$gte': month_start}
        }},
        {'$group': {'_id': None, 'total': {'$sum': '$total_price'}}}
    ]
    monthly_result = list(mongo.db.bookings.aggregate(monthly_pipeline))
    monthly_revenue = monthly_result[0]['total'] if monthly_result else 0
    
    stats = {
        'active_jobs': active_jobs,
        'completed_today': completed_today,
        'monthly_revenue': f"{monthly_revenue:,.0f}",
        'avg_rating': garage.get('rating', 0)
    }
    
    return render_template('garage_dashboard.html', garage=garage, bookings=bookings, low_stock_items=low_stock_items, stats=stats)

@app.route('/garage-analytics')
@login_required
@role_required('garage_owner')
def garage_analytics():
    garage = models.find_garage_by_owner(mongo.db, current_user.id)
    if not garage:
        return redirect(url_for('register_garage'))
    return render_template('garage_analytics.html', garage=garage)

@app.route('/booking/<id>/accept', methods=['POST'])
@login_required
@role_required('garage_owner')
def accept_booking(id):
    models.update_booking_status(mongo.db, id, "Accepted")
    flash("Booking accepted.", "success")
    return redirect(url_for('garage_dashboard'))

@app.route('/booking/<id>/start', methods=['POST'])
@login_required
@role_required('garage_owner')
def start_booking(id):
    models.update_booking_status(mongo.db, id, "In Progress")
    flash("Booking started.", "success")
    return redirect(url_for('garage_dashboard'))

@app.route('/booking/<id>/complete', methods=['GET', 'POST'])
@login_required
@role_required('garage_owner')
def complete_booking(id):
    booking = mongo.db.bookings.find_one({"_id": ObjectId(id)})
    if not booking:
        flash("Booking not found.", "error")
        return redirect(url_for('garage_dashboard'))

    customer = models.find_user_by_id(mongo.db, booking.get('customer_id'))
    booking['customer_name'] = customer.get('full_name') if customer and customer.get('full_name') else customer.get('username') if customer else 'Customer'
    garage = models.find_garage_by_owner(mongo.db, current_user.id)
    inventory_items = models.get_inventory(mongo.db, garage['_id'])
    
    if request.method == 'POST':
        labour_price = float(request.form.get('labour_price', 0))
        part_ids = request.form.getlist('parts[]')
        quantities = request.form.getlist('quantities[]')
        
        parts_used = []
        for pid, qty in zip(part_ids, quantities):
            if pid and qty and int(qty) > 0:
                parts_used.append({"item_id": pid, "quantity": int(qty)})
                
        models.complete_booking(mongo.db, id, labour_price, parts_used)
        flash("Booking completed.", "success")
        return redirect(url_for('garage_dashboard'))
        
    return render_template('complete_job.html', booking=booking, inventory_items=inventory_items, garage=garage)

@app.route('/register-garage', methods=['GET', 'POST'])
@login_required
@role_required('garage_owner')
def register_garage():
    if request.method == 'POST':
        name = request.form.get('name')
        address = request.form.get('address')
        city = request.form.get('city')
        phone = request.form.get('phone')
        services = request.form.getlist('services')
        operating_hours = request.form.get('operating_hours')
        
        models.create_garage(mongo.db, current_user.id, name, address, city, phone, services, operating_hours)
        flash("Garage registered and pending approval.", "success")
        return redirect(url_for('garage_dashboard'))
        
    return render_template('garage_form.html')

@app.route('/inventory')
@login_required
@role_required('garage_owner')
def inventory():
    garage = models.find_garage_by_owner(mongo.db, current_user.id)
    items = models.get_inventory(mongo.db, garage['_id'])
    return render_template('inventory.html', items=items, garage=garage)

@app.route('/inventory/add', methods=['GET', 'POST'])
@login_required
@role_required('garage_owner')
def add_part():
    garage = models.find_garage_by_owner(mongo.db, current_user.id)
    if request.method == 'POST':
        name = request.form.get('name')
        category = request.form.get('category')
        quantity_str = request.form.get('quantity')
        unit_price_str = request.form.get('unit_price')
        threshold_str = request.form.get('low_stock_threshold') or request.form.get('threshold')

        try:
            quantity = int(quantity_str)
            unit_price = float(unit_price_str)
            low_stock_threshold = int(threshold_str)
        except (TypeError, ValueError):
            flash("Please fill all inventory fields correctly.", "danger")
            return redirect(url_for('add_part'))
        
        models.add_inventory_item(mongo.db, garage['_id'], name, category, quantity, unit_price, low_stock_threshold)
        flash("Item added.", "success")
        return redirect(url_for('inventory'))
        
    return render_template('part_form.html')

@app.route('/inventory/<id>/restock', methods=['POST'])
@login_required
@role_required('garage_owner')
def restock_part(id):
    quantity = int(request.form.get('quantity', 0))
    if quantity > 0:
        models.update_stock(mongo.db, id, quantity)
        flash("Stock updated.", "success")
    return redirect(url_for('inventory'))

@app.route('/inventory/<id>/delete', methods=['POST'])
@login_required
@role_required('garage_owner')
def delete_part(id):
    models.delete_inventory_item(mongo.db, id)
    flash("Item deleted.", "success")
    return redirect(url_for('inventory'))

# ----------------- ADMIN ROUTES -----------------
@app.route('/admin')
@login_required
@role_required('admin')
def admin_dashboard():
    pending_garages = list(mongo.db.garages.find({"is_approved": False}))
    approved_garages = list(mongo.db.garages.find({"is_approved": True}))
    recent_bookings = list(mongo.db.bookings.find().sort("created_at", -1).limit(10))
    low_stock_all = models.get_low_stock_items(mongo.db)
    
    # Hydrate garage owner names for admin display
    for garage in pending_garages + approved_garages:
        owner = models.find_user_by_id(mongo.db, garage.get('owner_id'))
        garage['owner_name'] = owner.get('full_name') if owner and owner.get('full_name') else owner.get('username') if owner else 'Unknown'

    pipeline = [{"$match": {"status": "Completed"}}, {"$group": {"_id": None, "total": {"$sum": "$commission_amount"}}}]
    total_comm_res = list(mongo.db.bookings.aggregate(pipeline))
    total_commission = total_comm_res[0]['total'] if total_comm_res else 0
    
    monthly_commission = total_commission * 0.2
    
    return render_template('admin_dashboard.html', 
                           pending_garages=pending_garages, 
                           approved_garages=approved_garages,
                           total_commission=total_commission,
                           monthly_commission=monthly_commission,
                           low_stock_all=low_stock_all,
                           recent_bookings=recent_bookings)

@app.route('/admin/approve/<garage_id>', methods=['POST'])
@login_required
@role_required('admin')
def approve_garage(garage_id):
    models.approve_garage(mongo.db, garage_id)
    flash("Garage approved.", "success")
    return redirect(url_for('admin_dashboard'))

@app.route('/admin/reject/<garage_id>', methods=['POST'])
@login_required
@role_required('admin')
def reject_garage(garage_id):
    models.reject_garage(mongo.db, garage_id)
    flash("Garage rejected.", "success")
    return redirect(url_for('admin_dashboard'))

# ----------------- API ROUTES -----------------
@app.route('/api/diagnose', methods=['POST'])
@csrf.exempt
def api_diagnose():
    data = request.get_json() or {}
    text = data.get('text', '')
    result = diagnose(text, db=mongo.db)
    return jsonify(result)

@app.route('/api/garage/analytics')
@login_required
@role_required('garage_owner')
def api_analytics():
    period = request.args.get('period', 'month')
    garage = models.find_garage_by_owner(mongo.db, current_user.id)
    g_id = garage['_id']
    
    return jsonify({
        "kpi": analytics.get_kpi_summary(mongo.db, g_id, period),
        "revenue_trend": analytics.get_revenue_trend(mongo.db, g_id, period),
        "service_breakdown": analytics.get_service_breakdown(mongo.db, g_id, period),
        "customer_stats": analytics.get_customer_stats(mongo.db, g_id, period),
        "parts_usage": analytics.get_parts_usage(mongo.db, g_id, period),
        "peak_days": analytics.get_peak_days(mongo.db, g_id, period)
    })

# ----------------- SOS ROUTES -----------------
@app.route('/sos')
def sos_page():
    return render_template('sos.html', google_maps_key=os.environ.get('GOOGLE_MAPS_KEY', ''))

@app.route('/api/sos/nearby')
@csrf.exempt
def api_sos_nearby():
    lat = request.args.get('lat', type=float)
    lng = request.args.get('lng', type=float)
    radius = request.args.get('radius', 25.0, type=float)
    service = request.args.get('service')
    strict = request.args.get('strict', '1') != '0'

    if lat is None or lng is None:
        return jsonify({'error': 'lat and lng are required'}), 400

    radius = max(0.5, min(radius, 5000.0))

    try:
        geo_res = agent_brain.find_ranked_nearby_garages(
            mongo.db,
            lat=lat,
            lng=lng,
            service_needed=service,
            radius_km=radius,
            limit=20,
            strict_radius=strict,
        )
        garages_list = geo_res['garages']
        for g in garages_list:
            if g.get('lat') is not None and g.get('lng') is not None:
                g['location'] = {'type': 'Point', 'coordinates': [g['lng'], g['lat']]}
                g['distance'] = (g['distance_km'] or 0) * 1000
        return jsonify({
            'garages': garages_list,
            'count': len(garages_list),
            'radius_km': radius,
            'nearest_km': geo_res.get('nearest_km'),
            'used_fallback': geo_res['used_fallback'],
            'note': geo_res['note'],
        })
    except Exception as e:
        print(f'SOS API Error: {e}')
        return jsonify({'error': str(e), 'garages': [], 'count': 0}), 500

@app.route('/api/sos/emergency-book', methods=['POST'])
@csrf.exempt
def api_sos_emergency_book():
    data = request.get_json() or {}
    garage_id = data.get('garage_id')
    phone = data.get('phone')
    problem = data.get('problem') or 'Emergency roadside assistance needed'

    # Support both {vehicle_info: {make, model}} and sos.js {vehicle: "Maruti Swift"}
    raw_vehicle = data.get('vehicle_info') or data.get('vehicle') or {}
    if isinstance(raw_vehicle, str):
        parts = raw_vehicle.strip().split(' ', 1)
        vehicle_info = {
            'make': parts[0] if parts and parts[0] else 'Vehicle',
            'model': parts[1] if len(parts) > 1 else '',
            'year': '',
        }
    elif isinstance(raw_vehicle, dict):
        vehicle_info = raw_vehicle
    else:
        vehicle_info = {}

    # Support both {location: {lat, lng}} and sos.js {lat, lng}
    location = data.get('location') or {}
    if not location and (data.get('lat') or data.get('lng')):
        location = {'lat': data.get('lat'), 'lng': data.get('lng')}

    if not garage_id or not phone:
        return jsonify({'error': 'garage_id and phone are required'}), 400

    booking_id = models.create_emergency_booking(
        mongo.db, garage_id, phone, vehicle_info, problem, location
    )
    return jsonify({
        'success': True,
        'booking_id': str(booking_id),
        'message': 'Emergency booking created! The garage has been notified.',
    })

# ----------------- HERMES-STYLE SELF-IMPROVING AGENT ROUTES -----------------
def _get_active_user_id():
    return current_user.id if current_user.is_authenticated else None


@app.route('/api/chatbot', methods=['POST'])
@csrf.exempt
def api_chatbot():
    data = request.get_json() or {}
    user_message = (data.get('message') or '').strip()
    user_image = data.get('image')
    image_cues = data.get('image_cues')
    location = data.get('location')
    session_id = (data.get('session_id') or '').strip() or f"anon_{request.remote_addr or 'local'}"

    if not user_message and not user_image:
        return jsonify({'error': 'Please describe your car issue, upload a photo, or record a sound.'}), 400

    try:
        result = agent_brain.run_agent_turn(
            mongo.db,
            session_id=session_id,
            user_message=user_message,
            user_id=_get_active_user_id(),
            location=location,
            image_b64=user_image,
            image_cues=image_cues,
        )
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': f'Agent processing error: {str(e)}'}), 500


@app.route('/api/chatbot/analyze-sound', methods=['POST'])
@csrf.exempt
def api_chatbot_analyze_sound():
    import base64

    session_id = ''
    user_message = ''
    location = None
    wav_bytes = b''

    if request.content_type and 'multipart/form-data' in request.content_type:
        audio_file = request.files.get('audio')
        session_id = (request.form.get('session_id') or '').strip()
        user_message = (request.form.get('message') or '').strip()
        lat = request.form.get('lat', type=float)
        lng = request.form.get('lng', type=float)
        if lat is not None and lng is not None:
            location = {'lat': lat, 'lng': lng}
        if audio_file:
            wav_bytes = audio_file.read()
    else:
        data = request.get_json() or {}
        session_id = (data.get('session_id') or '').strip()
        user_message = (data.get('message') or '').strip()
        location = data.get('location')
        audio_b64 = data.get('audio_base64') or ''
        if ',' in audio_b64:
            audio_b64 = audio_b64.split(',', 1)[1]
        if audio_b64:
            wav_bytes = base64.b64decode(audio_b64)

    session_id = session_id or f"anon_{request.remote_addr or 'local'}"
    if not wav_bytes:
        return jsonify({'error': 'No audio recording received. Please record or upload a WAV/MP3 car sound clip.'}), 400

    try:
        sound_res = sound_diagnosis.sound_engine.predict_wav(wav_bytes, db=mongo.db)
        query_label = user_message or f"Analyzed recorded car sound ({sound_res['fault_label']})"
        result = agent_brain.run_agent_turn(
            mongo.db,
            session_id=session_id,
            user_message=query_label,
            user_id=_get_active_user_id(),
            location=location,
            sound_result=sound_res,
        )
        return jsonify(result)
    except ValueError as ve:
        return jsonify({'error': str(ve)}), 400
    except Exception as e:
        return jsonify({'error': f'Acoustic analysis error: {str(e)}'}), 500


@app.route('/api/chatbot/demo-sound/<fault_slug>')
def api_chatbot_demo_sound(fault_slug):
    slug_map = {
        'brake_squeal': 'Brake Squeal / Grinding',
        'engine_knock': 'Engine Knocking / Misfire',
        'starter_click': 'Starter Clicking / Weak Battery',
        'belt_chirp': 'Belt Chirp / Alternator Whine',
        'ac_rattle': 'AC Compressor / Blower Rattle',
        'coolant_hiss': 'Coolant / Air Hiss',
        'suspension_clunk': 'Suspension Clunk / Bearing Hum',
        'clutch_grind': 'Clutch / Gearbox Grind',
    }
    fault_label = slug_map.get(fault_slug)
    if not fault_label:
        return jsonify({'error': 'Unknown sound preset'}), 404
    wav_bytes = sound_diagnosis.synthesize_fault_audio(fault_label, duration=2.4)
    return Response(wav_bytes, mimetype='audio/wav')


@app.route('/api/chatbot/feedback', methods=['POST'])
@csrf.exempt
def api_chatbot_feedback():
    data = request.get_json() or {}
    problem_text = (data.get('problem_text') or '').strip()
    actual_service = (data.get('actual_service') or data.get('predicted_service') or '').strip()
    was_accurate = bool(data.get('was_accurate', True))
    sound_features = data.get('sound_features')

    if not actual_service or actual_service not in agent_brain.VALID_SERVICES:
        return jsonify({'error': 'Please choose a valid service category for learning.'}), 400

    try:
        updated_text_stats = None
        if problem_text and len(problem_text) >= 3:
            updated_text_stats = agent_brain.text_brain.learn_from_feedback(
                mongo.db,
                problem_text,
                actual_service,
                source='chatbot_feedback',
                was_correction=not was_accurate,
            )
            agent_brain.crystallize_skill_from_case(
                mongo.db,
                problem_text,
                actual_service,
                was_correction=not was_accurate,
            )

        updated_sound_stats = None
        if sound_features and isinstance(sound_features, list) and len(sound_features) == 20:
            updated_sound_stats = sound_diagnosis.sound_engine.learn_from_feedback(
                mongo.db, sound_features, actual_service, notes=problem_text[:100]
            )

        return jsonify({
            'success': True,
            'message': f"Learned! Brain evolved to v{agent_brain.text_brain.version} ({agent_brain.text_brain.accuracy}% text CV accuracy).",
            'text_stats': updated_text_stats,
            'sound_stats': updated_sound_stats,
            'brain_stats': agent_brain.get_brain_overview(mongo.db),
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/chatbot/memory', methods=['GET', 'POST', 'DELETE'])
@csrf.exempt
def api_chatbot_memory():
    session_id = request.args.get('session_id') or (request.get_json(silent=True) or {}).get('session_id') or ''
    user_id = _get_active_user_id()

    if request.method == 'GET':
        memory = agent_brain.load_user_memory(mongo.db, session_id=session_id, user_id=user_id)
        messages = agent_brain.load_session_messages(mongo.db, session_id)
        return jsonify({
            'memory': memory,
            'messages': messages,
            'brain_stats': agent_brain.get_brain_overview(mongo.db),
        })

    if request.method == 'POST':
        data = request.get_json() or {}
        memory = agent_brain.load_user_memory(mongo.db, session_id=session_id, user_id=user_id)
        vehicle_updates = data.get('vehicle') or {}
        city = data.get('city')
        location = data.get('location')
        updated = agent_brain.update_user_memory(
            mongo.db, memory['owner_key'], vehicle_updates=vehicle_updates, location=location, city=city
        )
        return jsonify({'success': True, 'memory': updated})

    # DELETE -> clear session chat (or full memory if wipe=all)
    wipe = request.args.get('wipe', 'session')
    if session_id:
        mongo.db.agent_sessions.delete_one({'session_id': session_id})
    if wipe == 'all':
        owner_key = agent_brain.get_memory_owner_key(session_id, user_id)
        mongo.db.agent_memories.delete_one({'owner_key': owner_key})
    return jsonify({'success': True})


@app.route('/api/chatbot/brain-stats')
def api_chatbot_brain_stats():
    agent_brain.initialize_agent(mongo.db)
    skills = list(mongo.db.agent_skills.find({}, {'_id': 0}).sort('success_count', -1).limit(20))
    return jsonify({
        'brain_stats': agent_brain.get_brain_overview(mongo.db),
        'skills': skills,
        'valid_services': agent_brain.VALID_SERVICES,
    })


@app.route('/api/chatbot/retrain', methods=['POST'])
@csrf.exempt
def api_chatbot_retrain():
    agent_brain.seed_foundational_skills(mongo.db)
    text_stats = agent_brain.text_brain.train(db=mongo.db, force_rebuild=True)
    sound_stats = sound_diagnosis.sound_engine.train(db=mongo.db, force_rebuild=True)
    return jsonify({
        'success': True,
        'text_stats': text_stats,
        'sound_stats': sound_stats,
        'brain_stats': agent_brain.get_brain_overview(mongo.db),
    })


@app.route('/api/agent/nearby-garages')
def api_agent_nearby_garages():
    lat = request.args.get('lat', type=float)
    lng = request.args.get('lng', type=float)
    service = request.args.get('service')
    radius = request.args.get('radius', 25, type=int)
    limit = request.args.get('limit', 5, type=int)
    res = agent_brain.find_ranked_nearby_garages(
        mongo.db, lat=lat, lng=lng, service_needed=service, radius_km=radius, limit=limit
    )
    return jsonify(res)

if __name__ == '__main__':
    with app.app_context():
        agent_brain.initialize_agent(mongo.db)
    app.run(debug=True, port=5000)

