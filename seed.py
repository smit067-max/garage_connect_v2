import random
from datetime import datetime, timedelta
from models import db, User, Booking, Garage, SubscriptionPlan
import models

def seed_database():
    if User.query.count() > 0:
        return

    random.seed(42)
    print("Seeding real Pusad (445204) database...")

    admin_id     = models.create_user("admin",     "admin@garageconnect.com", "admin123",   "admin",         "System Admin",  "9999999999")
    g1_owner_id  = models.create_user("garage1",   "ramesh@autoworks.com",    "garage123",  "garage_owner",  "Ramesh Kumar",  "9876543210")
    g2_owner_id  = models.create_user("garage2",   "speedy@motors.com",       "garage123",  "garage_owner",  "Speedy Singh",  "9876543211")
    cust1_id     = models.create_user("customer1", "cust1@mail.com",          "cust123",    "customer",      "Rahul Sharma",  "9876543212")
    cust2_id     = models.create_user("customer2", "cust2@mail.com",          "cust123",    "customer",      "Priya Verma",   "9876543213")

    # Seed GoMechanic-style Subscription Plans
    p1 = SubscriptionPlan(
        name="GoCare Bike Starter",
        code="BIKE_CARE",
        vehicle_type="Bike",
        price=499.0,
        validity_months=12,
        features=[
            "2 Free Comprehensive Bike Services",
            "Free Chain Lubrication & Wash",
            "24/7 Roadside Breakdown Assistance in Pusad",
            "10% Discount on Bike Spare Parts"
        ],
        badge_color="accent-secondary"
    )

    p2 = SubscriptionPlan(
        name="GoCare Car Starter",
        code="CAR_STARTER",
        vehicle_type="Car",
        price=999.0,
        validity_months=12,
        features=[
            "1 Free General Inspection & Oil Change",
            "10% Discount on Car Spare Parts",
            "Unlimited Free Roadside Jump-Start Support",
            "Free Car Wash & Vacuuming"
        ],
        badge_color="accent-primary"
    )

    p3 = SubscriptionPlan(
        name="GoCare Pro Maintenance",
        code="CAR_PRO",
        vehicle_type="Car",
        price=2499.0,
        validity_months=12,
        features=[
            "2 Free Comprehensive Car Services",
            "Free Wheel Alignment & Balancing",
            "Free Computerized Engine AI Diagnostics",
            "15% Discount on Labour & Parts",
            "Priority Breakdown SOS Dispatch"
        ],
        badge_color="accent-success"
    )

    db.session.add_all([p1, p2, p3])
    db.session.commit()

    # 13 Real Pusad (445204) Garages with actual GPS coordinates
    pusad_garages_data = [
        {
            "name": "Thakur Motor Garage",
            "address": "108, Umarkhed - Pusad Rd",
            "phone": "9822114455",
            "lat": 19.9075,
            "lng": 77.5750,
            "rating": 4.4,
            "vehicle_type": "Car",
            "services": ["Car Repair", "Maintenance Service", "Oil Change", "Brake Repair", "Engine Repair"]
        },
        {
            "name": "Deepak Garage Jagdambha Motors",
            "address": "Pusnadi Nagpur Rd, left side",
            "phone": "9822334455",
            "lat": 19.9140,
            "lng": 77.5810,
            "rating": 4.1,
            "vehicle_type": "Car",
            "services": ["4 Wheel Car Service", "Denting Work", "Painting Work", "Engine Repair"]
        },
        {
            "name": "Venkatesh Car Care Center",
            "address": "Kakaddati, Pusad",
            "phone": "9822445566",
            "lat": 19.9020,
            "lng": 77.5680,
            "rating": 4.1,
            "vehicle_type": "Car",
            "services": ["Auto Repair Shop", "General Inspection", "Car Wash", "Brake Repair"]
        },
        {
            "name": "Gauri Automobile",
            "address": "WH96+4GM, Pusad",
            "phone": "9822556677",
            "lat": 19.9120,
            "lng": 77.5710,
            "rating": 4.6,
            "vehicle_type": "Bike",
            "services": ["Two Wheeler Repair", "Bike Servicing", "Chain Lube", "Oil Change"]
        },
        {
            "name": "Apaji Automobiles And Service",
            "address": "Motinagar Main Rd, Pusad",
            "phone": "9822667788",
            "lat": 19.9080,
            "lng": 77.5660,
            "rating": 5.0,
            "vehicle_type": "Bike",
            "services": ["Two Wheeler Repair Shop", "Bike Engine Tuning", "Brake Repair", "Electrical"]
        },
        {
            "name": "Ampere Service Station",
            "address": "Ground Floor, Umarkhed - Pusad Rd, near HP Petrol Pump",
            "phone": "9822778899",
            "lat": 19.9060,
            "lng": 77.5780,
            "rating": 4.5,
            "vehicle_type": "Both",
            "services": ["Electric Vehicle Repair", "Auto Repair", "Battery Charging", "Brake Service"]
        },
        {
            "name": "Trimurti Motors Automobiles",
            "address": "Washim - Pusad Rd, near Bhojala",
            "phone": "9822889900",
            "lat": 19.9190,
            "lng": 77.5610,
            "rating": 3.3,
            "vehicle_type": "Both",
            "services": ["Auto Repair Shop", "Engine Servicing", "Oil Change", "Suspension"]
        },
        {
            "name": "Nanded Wale MRF Tyres & Service",
            "address": "MRF Tyre Store, Washim - Pusad Rd",
            "phone": "9822990011",
            "lat": 19.9170,
            "lng": 77.5630,
            "rating": 4.7,
            "vehicle_type": "Both",
            "services": ["Tyre Replacement", "Wheel Alignment", "Wheel Balancing", "Puncture Repair"]
        },
        {
            "name": "Vidarbh Auto Glass",
            "address": "Shivaji Chowk, Pusad",
            "phone": "9823001122",
            "lat": 19.9110,
            "lng": 77.5700,
            "rating": 5.0,
            "vehicle_type": "Car",
            "services": ["Auto Glass Shop", "Windshield Replacement", "Glass Repair", "Mirror Fitting"]
        },
        {
            "name": "Vishwas Auto Parts and Tyres",
            "address": "Nagpur Rd, Shivaji Chowk, Pusad",
            "phone": "9823112233",
            "lat": 19.9115,
            "lng": 77.5705,
            "rating": 4.0,
            "vehicle_type": "Both",
            "services": ["Auto Parts Store", "Tyre Sales", "Battery Replacement", "Spare Parts"]
        },
        {
            "name": "India Diesel Service",
            "address": "DN Complex Rd, near MRF, Pusad",
            "phone": "9823223344",
            "lat": 19.9130,
            "lng": 77.5650,
            "rating": 4.2,
            "vehicle_type": "Car",
            "services": ["Diesel Engine Repair", "Fuel Injector Service", "Engine Overhaul", "Turbine Check"]
        },
        {
            "name": "Bapu Auto Garage",
            "address": "Itawa, Pusad",
            "phone": "9823334455",
            "lat": 19.8980,
            "lng": 77.5790,
            "rating": 4.3,
            "vehicle_type": "Both",
            "services": ["Auto Repair Shop", "Clutch Repair", "Brake Overhaul", "General Maintenance"]
        },
        {
            "name": "Girish Automobile And Repairing Shop",
            "address": "Shop No 2, Pusad",
            "phone": "9823445566",
            "lat": 19.9090,
            "lng": 77.5730,
            "rating": 4.4,
            "vehicle_type": "Both",
            "services": ["Auto Repair", "General Service", "Oil Change", "Electrical Repair"]
        }
    ]

    categories = ["Brakes", "Engine", "Electrical", "Filters", "Fluids", "Body", "Tyres"]

    for idx, data in enumerate(pusad_garages_data):
        owner_id = g1_owner_id if idx % 2 == 0 else g2_owner_id
        g_id = models.create_garage(
            owner_id=owner_id,
            name=data["name"],
            address=data["address"],
            city="Pusad",
            phone=data["phone"],
            services=data["services"],
            operating_hours="9 AM - 8 PM"
        )
        models.approve_garage(g_id)
        g = Garage.query.get(g_id)
        g.pincode = "445204"
        g.lat = data["lat"]
        g.lng = data["lng"]
        g.rating = data["rating"]
        g.vehicle_type = data["vehicle_type"]
        g.commission_rate = 0.15
        db.session.commit()

        # Add sample inventory parts to each garage
        for i in range(5):
            models.add_inventory_item(g_id, f"Pusad Part {i+1}", random.choice(categories), random.randint(5, 50), random.randint(200, 3000), 5)

    print("Database seeding completed with 13 real Pusad (445204) garages and care plans.")
