import random
from datetime import datetime, timedelta
import models

def seed_database(db):
    if db.users.count_documents({}) > 0:
        return

    random.seed(42)
    print("Seeding database with rich demo data...")

    # ============ USERS ============
    admin_id = models.create_user(db, "admin", "admin@garageconnect.com", "admin123", "admin", "System Admin", "9999999999")
    
    # Multiple customers for realistic data
    customers = []
    customer_names = [
        ("customer1", "cust1@mail.com", "Rahul Sharma", "9876543212"),
        ("customer2", "cust2@mail.com", "Priya Verma", "9876543213"),
        ("customer3", "cust3@mail.com", "Amit Patil", "9876543214"),
        ("customer4", "cust4@mail.com", "Sneha Deshmukh", "9876543215"),
        ("customer5", "cust5@mail.com", "Vijay Jadhav", "9876543216"),
        ("customer6", "cust6@mail.com", "Neha Kulkarni", "9876543217"),
        ("customer7", "cust7@mail.com", "Rohan Wagh", "9876543218"),
        ("customer8", "cust8@mail.com", "Pooja Gaikwad", "9876543219"),
    ]
    for uname, email, name, phone in customer_names:
        cid = models.create_user(db, uname, email, "cust123", "customer", name, phone)
        customers.append(cid)

    # ============ GARAGE OWNERS ============
    owner_data = [
        ("garage1", "ampere@pusad.com", "Ampere Service", "9876000001"),
        ("garage2", "gauri@pusad.com", "Gauri Auto Owner", "9876000002"),
        ("garage3", "thakur@pusad.com", "Thakur Ji", "9876000003"),
        ("garage4", "trimurti@pusad.com", "Trimurti Motors", "9876000004"),
        ("garage5", "vidarbh@pusad.com", "Vidarbh Glass Owner", "9876000005"),
        ("garage6", "vishwas@pusad.com", "Vishwas Auto Owner", "9876000006"),
        ("garage7", "deepak@pusad.com", "Deepak Jagdambha", "9876000007"),
        ("garage8", "venkatesh@pusad.com", "Venkatesh Owner", "9876000008"),
        ("garage9", "nanded@pusad.com", "Nanded Wale", "9876000009"),
        ("garage10", "apaji@pusad.com", "Apaji Owner", "9876000010"),
        ("garage11", "bapu@itawa.com", "Bapu Auto Owner", "9876000011"),
        ("garage12", "girish@pusad.com", "Girish Owner", "9876000012"),
    ]
    owners = []
    for uname, email, name, phone in owner_data:
        oid = models.create_user(db, uname, email, "garage123", "garage_owner", name, phone)
        owners.append(oid)

    # ============ GARAGES — PUSAD, MAHARASHTRA ============
    pusad_garages = [
        {"owner": owners[0], "name": "Ampere Service Station", "address": "Ground Floor, Umarkhed - Pusad Rd, near HP Petrol Pump", "city": "Pusad", "phone": "9876000001",
         "services": ["Oil Change", "Engine Repair", "Battery Replacement", "AC Repair", "Electrical Repair"], "hours": "10:00 AM - 7:00 PM",
         "lat": 19.9185, "lng": 77.5732, "rating": 4.2, "commission_rate": 0.12},
        {"owner": owners[1], "name": "Gauri Automobile", "address": "WH96+4GM, Pusad", "city": "Pusad", "phone": "9876000002",
         "services": ["Brake Repair", "Engine Repair", "Clutch Repair", "Suspension Repair", "Body Repair"], "hours": "9:00 AM - 8:00 PM",
         "lat": 19.9095, "lng": 77.5815, "rating": 4.6, "commission_rate": 0.10},
        {"owner": owners[2], "name": "Thakur Motor Garage", "address": "108, Umarkhed - Pusad Rd", "city": "Pusad", "phone": "9876000003",
         "services": ["Oil Change", "Brake Repair", "Engine Repair", "Clutch Repair", "Tyre Replacement", "AC Repair"], "hours": "9:00 AM - 7:00 PM",
         "lat": 19.9210, "lng": 77.5690, "rating": 4.4, "commission_rate": 0.12},
        {"owner": owners[3], "name": "Trimurti Motors Automobiles", "address": "Washim - Pusad Rd, near Bhojala", "city": "Pusad", "phone": "9876000004",
         "services": ["Oil Change", "Brake Repair", "Engine Repair", "Transmission Repair", "Radiator Repair"], "hours": "9:00 AM - 6:00 PM",
         "lat": 19.9050, "lng": 77.5650, "rating": 3.8, "commission_rate": 0.15},
        {"owner": owners[4], "name": "Vidarbh Auto Glass", "address": "Shivaji Chowk, Pusad", "city": "Pusad", "phone": "9876000005",
         "services": ["Body Repair", "Windshield Replacement", "Glass Repair", "Electrical Repair"], "hours": "10:30 AM - 7:00 PM",
         "lat": 19.9115, "lng": 77.5795, "rating": 4.8, "commission_rate": 0.12},
        {"owner": owners[5], "name": "Vishwas Auto Parts And Tyres", "address": "Nagpur Road, Shivaji Chowk", "city": "Pusad", "phone": "9876000006",
         "services": ["Tyre Replacement", "Wheel Alignment", "Brake Repair", "Suspension Repair"], "hours": "9:00 AM - 10:30 PM",
         "lat": 19.9140, "lng": 77.5830, "rating": 4.0, "commission_rate": 0.12},
        {"owner": owners[6], "name": "Deepak Garage Jagdambha Motors", "address": "Pusnadi Nagpur Road, On left side", "city": "Pusad", "phone": "9876000007",
         "services": ["Oil Change", "Brake Repair", "Engine Repair", "Body Repair", "Denting & Painting"], "hours": "6:00 AM - 9:00 PM",
         "lat": 19.9160, "lng": 77.5870, "rating": 4.1, "commission_rate": 0.12},
        {"owner": owners[7], "name": "Venkatesh Car Care Center", "address": "Kakaddati, Maharashtra", "city": "Pusad", "phone": "9876000008",
         "services": ["Oil Change", "Brake Repair", "Engine Repair", "AC Repair", "Body Repair", "Car Wash"], "hours": "10:00 AM - 7:00 PM",
         "lat": 19.9020, "lng": 77.5710, "rating": 4.3, "commission_rate": 0.10},
        {"owner": owners[8], "name": "Nanded Wale Tyre Shop", "address": "MRF Tyer, Washim - Pusad Rd", "city": "Pusad", "phone": "9876000009",
         "services": ["Tyre Replacement", "Puncture Repair", "Wheel Balancing", "Brake Repair"], "hours": "Open 24 Hours",
         "lat": 19.9075, "lng": 77.5750, "rating": 4.7, "commission_rate": 0.10},
        {"owner": owners[9], "name": "Apaji Automobiles And Service", "address": "Motinagar Main Rd", "city": "Pusad", "phone": "9876000010",
         "services": ["Oil Change", "Brake Repair", "Engine Repair", "Clutch Repair", "Electrical Repair"], "hours": "8:30 AM - 7:00 PM",
         "lat": 19.9170, "lng": 77.5760, "rating": 4.5, "commission_rate": 0.12},
        {"owner": owners[10], "name": "Bapu Auto Garage", "address": "Itawa, Maharashtra", "city": "Pusad", "phone": "9876000011",
         "services": ["Oil Change", "Engine Repair", "Brake Repair", "Suspension Repair", "Radiator Repair"], "hours": "9:00 AM - 6:00 PM",
         "lat": 19.9250, "lng": 77.5900, "rating": 3.9, "commission_rate": 0.15},
        {"owner": owners[11], "name": "Girish Automobile And Repering Shop", "address": "Shop No 2, Pusad", "city": "Pusad", "phone": "9876000012",
         "services": ["Oil Change", "Brake Repair", "Engine Repair", "Body Repair", "Electrical Repair"], "hours": "9:00 AM - 7:00 PM",
         "lat": 19.9100, "lng": 77.5680, "rating": 3.7, "commission_rate": 0.15},
    ]

    garage_ids = []
    garage_inventories = []
    categories = ["Brakes", "Engine", "Electrical", "Filters", "Fluids", "Body"]
    
    part_names_by_cat = {
        "Brakes": ["Brake Pads Front", "Brake Pads Rear", "Brake Disc", "Brake Fluid DOT4"],
        "Engine": ["Engine Oil 5W30", "Engine Oil 10W40", "Timing Belt", "Piston Ring Set"],
        "Electrical": ["Spark Plug Set", "Alternator Belt", "Battery 12V", "Fuse Box"],
        "Filters": ["Air Filter", "Oil Filter", "Fuel Filter", "Cabin Filter"],
        "Fluids": ["Coolant 1L", "Power Steering Fluid", "Transmission Fluid", "Brake Cleaner"],
        "Body": ["Side Mirror", "Headlight Bulb", "Wiper Blades", "Bumper Guard"],
    }

    for g in pusad_garages:
        gid = models.create_garage(db, g["owner"], g["name"], g["address"], g["city"], g["phone"], g["services"], g["hours"],
                                   latitude=g["lat"], longitude=g["lng"])
        models.approve_garage(db, gid)
        db.garages.update_one({"_id": gid}, {"$set": {"commission_rate": g["commission_rate"], "rating": g["rating"]}})

        # 8 inventory items per garage with realistic names
        inv = []
        for cat in random.sample(categories, 4):
            for part_name in random.sample(part_names_by_cat[cat], min(2, len(part_names_by_cat[cat]))):
                inv.append(models.add_inventory_item(db, gid, part_name, cat,
                                                      random.randint(8, 60), random.randint(150, 3500), 5))
        garage_ids.append(gid)
        garage_inventories.append(inv)

    # ============ MASSIVE BOOKING DATA — 250+ BOOKINGS ============
    now = datetime.utcnow()
    all_services = ["Oil Change", "Brake Repair", "Engine Repair", "AC Repair", "Clutch Repair",
                    "Tyre Replacement", "Suspension Repair", "Electrical Repair", "Body Repair"]
    
    makes = [("Maruti", "Swift"), ("Maruti", "Baleno"), ("Maruti", "Alto"), ("Maruti", "WagonR"),
             ("Hyundai", "i20"), ("Hyundai", "Creta"), ("Hyundai", "Venue"),
             ("Tata", "Nexon"), ("Tata", "Punch"), ("Tata", "Altroz"),
             ("Honda", "City"), ("Honda", "Amaze"),
             ("Toyota", "Innova"), ("Toyota", "Fortuner"),
             ("Kia", "Seltos"), ("Kia", "Sonet"),
             ("Mahindra", "XUV700"), ("Mahindra", "Thar"), ("Mahindra", "Scorpio")]

    problems = [
        "Car not starting, battery seems dead", "Brake squeaking when stopping",
        "Engine making loud knocking noise", "AC not cooling, blowing hot air",
        "Clutch pedal very hard to press", "Tyre puncture, need replacement",
        "Oil leaking from engine bottom", "Car vibrating at high speed",
        "Steering wheel shaking badly", "Check engine light is on",
        "Car overheating after 10 mins", "Suspension noise on bumpy roads",
        "Power window not working", "Headlight not working properly",
        "Car pulling to one side while driving", "Exhaust smoke is black",
        "Car stalling at traffic signals", "Battery draining overnight",
        "Radiator coolant leaking", "Gear shifting is rough",
    ]

    review_comments = [
        "Excellent service! Fixed my car in just 2 hours.",
        "Very professional mechanics. Fair pricing.",
        "Great work on the engine repair. Runs like new!",
        "Honest garage. Didn't overcharge me.",
        "Quick turnaround. Highly recommend!",
        "Best garage in Pusad. Been coming here for years.",
        "Good service but took a bit longer than expected.",
        "Reasonable prices and quality work.",
        "They diagnosed the issue perfectly. Saved me money.",
        "Friendly staff. Will come again for sure.",
        "Exceptional brake repair job. Drives smoothly now.",
        "AC repair was done perfectly. Very cool now!",
    ]

    total_bookings = 0

    for g_idx, gid in enumerate(garage_ids):
        g_inv = garage_inventories[g_idx]
        g_data = pusad_garages[g_idx]
        
        # Each garage gets 20-30 bookings for rich analytics
        num_bookings = random.randint(20, 30)
        
        for i in range(num_bookings):
            cust = random.choice(customers)
            service = random.choice(g_data["services"])

            # Spread bookings: 40% in last 30 days, 30% in 30-90 days, 30% in 90-180 days
            period_roll = random.random()
            if period_roll < 0.40:
                days_ago = random.randint(1, 30)      # Last month — HEAVY
            elif period_roll < 0.70:
                days_ago = random.randint(31, 90)     # 1-3 months
            else:
                days_ago = random.randint(91, 180)    # 3-6 months

            created_at = now - timedelta(days=days_ago, hours=random.randint(0, 12))

            make, model = random.choice(makes)
            vehicle_info = {
                "make": make, "model": model,
                "year": str(random.randint(2016, 2025)),
                "reg_number": f"MH30{chr(65+random.randint(0,25))}{chr(65+random.randint(0,25))}{random.randint(1000,9999)}"
            }

            booking_id = models.create_booking(db, cust, gid, service, vehicle_info,
                                               random.choice(problems), {}, created_at.strftime("%Y-%m-%d"))
            db.bookings.update_one({"_id": booking_id}, {"$set": {"created_at": created_at}})

            # Status distribution: mostly completed for analytics
            if days_ago <= 3:
                # Recent bookings: mix of all statuses
                status = random.choices(["Pending", "Accepted", "In Progress", "Completed"], weights=[25, 25, 25, 25])[0]
            elif days_ago <= 7:
                status = random.choices(["Pending", "Accepted", "In Progress", "Completed"], weights=[10, 15, 20, 55])[0]
            else:
                # Older bookings: mostly completed
                status = random.choices(["Pending", "Accepted", "In Progress", "Completed"], weights=[2, 3, 5, 90])[0]

            if status != "Pending":
                models.update_booking_status(db, booking_id, status)

            if status == "Completed":
                parts_used = []
                num_parts = random.randint(0, min(3, len(g_inv)))
                if num_parts > 0 and len(g_inv) >= num_parts:
                    selected_parts = random.sample(g_inv, num_parts)
                    for part_id in selected_parts:
                        parts_used.append({"item_id": part_id, "quantity": random.randint(1, 2)})

                # Realistic Indian pricing
                labour_prices = {
                    "Oil Change": random.randint(500, 1200),
                    "Brake Repair": random.randint(800, 2500),
                    "Engine Repair": random.randint(2000, 8000),
                    "AC Repair": random.randint(1000, 4000),
                    "Clutch Repair": random.randint(1500, 5000),
                    "Tyre Replacement": random.randint(600, 2000),
                    "Suspension Repair": random.randint(1200, 4000),
                    "Electrical Repair": random.randint(500, 3000),
                    "Body Repair": random.randint(2000, 7000),
                    "Denting & Painting": random.randint(3000, 10000),
                    "Battery Replacement": random.randint(800, 1500),
                    "Windshield Replacement": random.randint(2000, 6000),
                    "Glass Repair": random.randint(500, 2000),
                    "Wheel Alignment": random.randint(400, 800),
                    "Puncture Repair": random.randint(100, 300),
                    "Wheel Balancing": random.randint(200, 500),
                    "Radiator Repair": random.randint(1000, 3000),
                    "Transmission Repair": random.randint(2000, 6000),
                    "Car Wash": random.randint(200, 500),
                }
                labour_price = labour_prices.get(service, random.randint(500, 3000))
                
                models.complete_booking(db, booking_id, labour_price, parts_used)

                completed_at = created_at + timedelta(hours=random.randint(2, 48))
                db.bookings.update_one({"_id": booking_id}, {"$set": {"completed_at": completed_at}})

                # 35% chance of review for completed bookings
                if random.random() < 0.35:
                    # Higher-rated garages get better reviews
                    base_rating = int(g_data["rating"])
                    rating = min(5, max(1, base_rating + random.randint(-1, 1)))
                    models.create_review(db, booking_id, cust, gid, rating, random.choice(review_comments))
            
            total_bookings += 1

    # Create geospatial index
    db.garages.create_index([('location', '2dsphere')])
    
    # Update all garage ratings from actual reviews
    for gid in garage_ids:
        models.update_garage_rating(db, gid)
    
    print(f"Database seeding completed!")
    print(f"  - {len(customers)} customers")
    print(f"  - {len(garage_ids)} Pusad garages with inventory")
    print(f"  - {total_bookings} bookings (with revenue, parts, reviews)")
    print(f"  - Ready for analytics: 30-day, 3-month, 1-year views")
