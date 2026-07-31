import bcrypt
from datetime import datetime
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func

db = SQLAlchemy()

# ── ORM Models ────────────────────────────────────────────────────────────────

class User(db.Model):
    __tablename__ = 'users'
    id            = db.Column(db.Integer, primary_key=True)
    username      = db.Column(db.String(80), unique=True, nullable=False)
    email         = db.Column(db.String(120), unique=True, nullable=False)
    password      = db.Column(db.LargeBinary, nullable=False)
    role          = db.Column(db.String(20), nullable=False)
    full_name     = db.Column(db.String(120))
    phone         = db.Column(db.String(20))
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)

import math

def haversine(lat1, lon1, lat2, lon2):
    """Calculate distance in kilometers between two GPS coordinates using Haversine formula."""
    try:
        R = 6371.0
        dlat = math.radians(float(lat2) - float(lat1))
        dlon = math.radians(float(lon2) - float(lon1))
        a = math.sin(dlat / 2)**2 + math.cos(math.radians(float(lat1))) * math.cos(math.radians(float(lat2))) * math.sin(dlon / 2)**2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return round(R * c, 2)
    except (ValueError, TypeError):
        return 0.0

class Garage(db.Model):
    __tablename__    = 'garages'
    id               = db.Column(db.Integer, primary_key=True)
    owner_id         = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    name             = db.Column(db.String(120), nullable=False)
    address          = db.Column(db.String(200))
    city             = db.Column(db.String(80), default='Pusad')
    pincode          = db.Column(db.String(10), default='445204')
    phone            = db.Column(db.String(20))
    lat              = db.Column(db.Float, default=19.9100) # Pusad center latitude
    lng              = db.Column(db.Float, default=77.5700) # Pusad center longitude
    vehicle_type     = db.Column(db.String(30), default='Both') # 'Car', 'Bike', 'Both'
    is_emergency_available = db.Column(db.Boolean, default=True)
    services         = db.Column(db.JSON, default=list)
    operating_hours  = db.Column(db.String(80))
    is_approved      = db.Column(db.Boolean, default=False)
    rating           = db.Column(db.Float, default=0.0)
    commission_rate  = db.Column(db.Float, default=0.15)
    created_at       = db.Column(db.DateTime, default=datetime.utcnow)
    owner            = db.relationship('User', foreign_keys=[owner_id])

class EmergencyRequest(db.Model):
    __tablename__       = 'emergency_requests'
    id                  = db.Column(db.Integer, primary_key=True)
    customer_id         = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    customer_name       = db.Column(db.String(120), nullable=False)
    customer_phone      = db.Column(db.String(20), nullable=False)
    vehicle_type        = db.Column(db.String(20), default='Car') # 'Car' or 'Bike'
    make_model          = db.Column(db.String(100))
    problem_description = db.Column(db.Text)
    lat                 = db.Column(db.Float, nullable=False)
    lng                 = db.Column(db.Float, nullable=False)
    address_landmark    = db.Column(db.String(200))
    status              = db.Column(db.String(30), default='Pending') # 'Pending', 'Assigned', 'Resolved', 'Cancelled'
    assigned_garage_id  = db.Column(db.Integer, db.ForeignKey('garages.id'), nullable=True)
    created_at          = db.Column(db.DateTime, default=datetime.utcnow)
    garage              = db.relationship('Garage')

class SubscriptionPlan(db.Model):
    __tablename__   = 'subscription_plans'
    id              = db.Column(db.Integer, primary_key=True)
    name            = db.Column(db.String(100), nullable=False)
    code            = db.Column(db.String(50), unique=True, nullable=False)
    vehicle_type    = db.Column(db.String(30), default='Car')
    price           = db.Column(db.Float, nullable=False)
    validity_months = db.Column(db.Integer, default=12)
    features        = db.Column(db.JSON, default=list)
    badge_color     = db.Column(db.String(30), default='primary')
    created_at      = db.Column(db.DateTime, default=datetime.utcnow)

class UserSubscription(db.Model):
    __tablename__   = 'user_subscriptions'
    id              = db.Column(db.Integer, primary_key=True)
    user_id         = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    plan_id         = db.Column(db.Integer, db.ForeignKey('subscription_plans.id'), nullable=False)
    start_date      = db.Column(db.DateTime, default=datetime.utcnow)
    end_date        = db.Column(db.DateTime)
    status          = db.Column(db.String(20), default='Active')
    user            = db.relationship('User')
    plan            = db.relationship('SubscriptionPlan')

class Booking(db.Model):
    __tablename__       = 'bookings'
    id                  = db.Column(db.Integer, primary_key=True)
    customer_id         = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    garage_id           = db.Column(db.Integer, db.ForeignKey('garages.id'), nullable=False)
    service_type        = db.Column(db.String(120))
    make                = db.Column(db.String(80))
    model               = db.Column(db.String(80))
    year                = db.Column(db.String(10))
    registration_number = db.Column(db.String(30))
    problem_description = db.Column(db.Text)
    ai_diagnosis        = db.Column(db.JSON, default=dict)
    scheduled_date      = db.Column(db.String(20))
    status              = db.Column(db.String(30), default='Pending')
    labour_price        = db.Column(db.Float, default=0.0)
    parts_used          = db.Column(db.JSON, default=list)
    parts_total         = db.Column(db.Float, default=0.0)
    total_price         = db.Column(db.Float, default=0.0)
    commission_amount   = db.Column(db.Float, default=0.0)
    created_at          = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at        = db.Column(db.DateTime)
    customer            = db.relationship('User', foreign_keys=[customer_id])
    garage              = db.relationship('Garage', foreign_keys=[garage_id])

class InventoryItem(db.Model):
    __tablename__       = 'inventory'
    id                  = db.Column(db.Integer, primary_key=True)
    garage_id           = db.Column(db.Integer, db.ForeignKey('garages.id'), nullable=False)
    name                = db.Column(db.String(120), nullable=False)
    category            = db.Column(db.String(80))
    quantity            = db.Column(db.Integer, default=0)
    unit_price          = db.Column(db.Float, default=0.0)
    low_stock_threshold = db.Column(db.Integer, default=5)
    created_at          = db.Column(db.DateTime, default=datetime.utcnow)
    garage              = db.relationship('Garage')

class Review(db.Model):
    __tablename__ = 'reviews'
    id          = db.Column(db.Integer, primary_key=True)
    booking_id  = db.Column(db.Integer, db.ForeignKey('bookings.id'), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    garage_id   = db.Column(db.Integer, db.ForeignKey('garages.id'), nullable=False)
    rating      = db.Column(db.Float, nullable=False)
    comment     = db.Column(db.Text)
    created_at  = db.Column(db.DateTime, default=datetime.utcnow)
    customer    = db.relationship('User', foreign_keys=[customer_id])

# ── Helper functions ──────────────────────────────────────────────────────────

def create_user(username, email, password, role, full_name, phone):
    hashed = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
    user = User(username=username, email=email, password=hashed,
                role=role, full_name=full_name, phone=phone)
    db.session.add(user)
    db.session.commit()
    return user.id

def find_user_by_username(username):
    return User.query.filter_by(username=username).first()

def find_user_by_id(user_id):
    return User.query.get(int(user_id))

def verify_password(stored_hash, password):
    if isinstance(stored_hash, str):
        stored_hash = stored_hash.encode('utf-8')
    return bcrypt.checkpw(password.encode('utf-8'), stored_hash)

def create_garage(owner_id, name, address, city, phone, services, operating_hours):
    garage = Garage(owner_id=owner_id, name=name, address=address, city=city,
                    phone=phone, services=services, operating_hours=operating_hours)
    db.session.add(garage)
    db.session.commit()
    return garage.id

def find_all_garages(approved_only=True, city=None, search=None):
    q = Garage.query
    if approved_only:
        q = q.filter_by(is_approved=True)
    if city:
        q = q.filter(Garage.city.ilike(city))
    if search:
        q = q.filter(Garage.name.ilike(f'%{search}%'))
    return q.order_by(Garage.rating.desc()).all()

def find_garage_by_id(garage_id):
    return Garage.query.get(int(garage_id))

def find_garage_by_owner(owner_id):
    return Garage.query.filter_by(owner_id=int(owner_id)).first()

def approve_garage(garage_id):
    garage = Garage.query.get(int(garage_id))
    if garage:
        garage.is_approved = True
        db.session.commit()

def reject_garage(garage_id):
    garage = Garage.query.get(int(garage_id))
    if garage:
        db.session.delete(garage)
        db.session.commit()

def update_garage_rating(garage_id):
    avg = db.session.query(func.avg(Review.rating)).filter_by(garage_id=int(garage_id)).scalar()
    if avg:
        garage = Garage.query.get(int(garage_id))
        garage.rating = round(avg, 1)
        db.session.commit()

def create_booking(customer_id, garage_id, service_type, make, model, year,
                   registration_number, problem_description, ai_diagnosis, scheduled_date):
    booking = Booking(
        customer_id=int(customer_id), garage_id=int(garage_id),
        service_type=service_type, make=make, model=model, year=str(year),
        registration_number=registration_number,
        problem_description=problem_description,
        ai_diagnosis=ai_diagnosis, scheduled_date=scheduled_date
    )
    db.session.add(booking)
    db.session.commit()
    return booking.id

def find_bookings_by_customer(customer_id):
    return Booking.query.filter_by(customer_id=int(customer_id))\
                        .order_by(Booking.created_at.desc()).all()

def find_bookings_by_garage(garage_id, status=None):
    q = Booking.query.filter_by(garage_id=int(garage_id))
    if status:
        q = q.filter_by(status=status)
    return q.order_by(Booking.created_at.desc()).all()

def update_booking_status(booking_id, new_status):
    booking = Booking.query.get(int(booking_id))
    if booking:
        booking.status = new_status
        db.session.commit()

def complete_booking(booking_id, labour_price, parts_used):
    booking = Booking.query.get(int(booking_id))
    garage  = Garage.query.get(booking.garage_id)

    parts_total = 0
    formatted_parts = []
    for part in parts_used:
        item = InventoryItem.query.get(int(part['item_id']))
        if item:
            cost = item.unit_price * part['quantity']
            parts_total += cost
            item.quantity -= part['quantity']
            formatted_parts.append({
                'item_id': item.id, 'name': item.name,
                'quantity': part['quantity'], 'unit_price': item.unit_price, 'total': cost
            })

    total_price       = labour_price + parts_total
    commission_amount = total_price * garage.commission_rate

    booking.status           = 'Completed'
    booking.labour_price     = labour_price
    booking.parts_used       = formatted_parts
    booking.parts_total      = parts_total
    booking.total_price      = total_price
    booking.commission_amount = commission_amount
    booking.completed_at     = datetime.utcnow()
    db.session.commit()

def add_inventory_item(garage_id, name, category, quantity, unit_price, low_stock_threshold):
    item = InventoryItem(garage_id=int(garage_id), name=name, category=category,
                         quantity=quantity, unit_price=unit_price,
                         low_stock_threshold=low_stock_threshold)
    db.session.add(item)
    db.session.commit()
    return item.id

def get_inventory(garage_id, category=None):
    q = InventoryItem.query.filter_by(garage_id=int(garage_id))
    if category:
        q = q.filter_by(category=category)
    return q.order_by(InventoryItem.name).all()

def update_stock(item_id, quantity_change):
    item = InventoryItem.query.get(int(item_id))
    if item:
        item.quantity += quantity_change
        db.session.commit()

def get_low_stock_items(garage_id=None):
    q = InventoryItem.query.filter(InventoryItem.quantity <= InventoryItem.low_stock_threshold)
    if garage_id:
        q = q.filter_by(garage_id=int(garage_id))
    return q.all()

def delete_inventory_item(item_id):
    item = InventoryItem.query.get(int(item_id))
    if item:
        db.session.delete(item)
        db.session.commit()

def create_review(booking_id, customer_id, garage_id, rating, comment):
    review = Review(booking_id=int(booking_id), customer_id=int(customer_id),
                    garage_id=int(garage_id), rating=float(rating), comment=comment)
    db.session.add(review)
    db.session.commit()
    update_garage_rating(garage_id)

def get_reviews_for_garage(garage_id):
    return Review.query.filter_by(garage_id=int(garage_id))\
                       .order_by(Review.created_at.desc()).all()
