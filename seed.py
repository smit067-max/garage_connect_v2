import random
from datetime import datetime, timedelta
from models import db, User, Booking
import models

def seed_database():
    if User.query.count() > 0:
        return

    random.seed(42)
    print("Seeding database...")

    admin_id     = models.create_user("admin",     "admin@garageconnect.com", "admin123",   "admin",         "System Admin",  "9999999999")
    g1_owner_id  = models.create_user("garage1",   "ramesh@autoworks.com",    "garage123",  "garage_owner",  "Ramesh Kumar",  "9876543210")
    g2_owner_id  = models.create_user("garage2",   "speedy@motors.com",       "garage123",  "garage_owner",  "Speedy Singh",  "9876543211")
    cust1_id     = models.create_user("customer1", "cust1@mail.com",          "cust123",    "customer",      "Rahul Sharma",  "9876543212")
    cust2_id     = models.create_user("customer2", "cust2@mail.com",          "cust123",    "customer",      "Priya Verma",   "9876543213")

    services = ["Oil Change", "Brake Repair", "Engine Repair", "AC Repair"]

    g1_id = models.create_garage(g1_owner_id, "Ramesh Auto Works", "Sector 45", "Gurugram",  "9876543210", services,              "9 AM - 6 PM")
    models.approve_garage(g1_id)
    from models import Garage
    g1 = Garage.query.get(g1_id); g1.commission_rate = 0.15; db.session.commit()

    g2_id = models.create_garage(g2_owner_id, "Speedy Motors",     "MG Road",   "Bangalore", "9876543211", services + ["Body Repair"], "10 AM - 8 PM")
    models.approve_garage(g2_id)
    g2 = Garage.query.get(g2_id); g2.commission_rate = 0.12; db.session.commit()

    categories = ["Brakes", "Engine", "Electrical", "Filters", "Fluids", "Body"]
    g1_inv, g2_inv = [], []
    for i in range(10):
        g1_inv.append(models.add_inventory_item(g1_id, f"Part G1-{i}", random.choice(categories), random.randint(5, 50), random.randint(200, 3000), 5))
        g2_inv.append(models.add_inventory_item(g2_id, f"Part G2-{i}", random.choice(categories), random.randint(5, 50), random.randint(200, 3000), 5))

    # 4 Local Pusad Garages
    pusad_services = ["Oil Change", "Brake Repair", "Engine Repair", "AC Repair", "Battery Replacement", "Tyre Replacement"]

    pg1_id = models.create_garage(g1_owner_id, "Shrirampur Auto Garage",   "Near Shrirampur Naka",       "Pusad", "9975777957", pusad_services,                          "8 AM - 7 PM")
    models.approve_garage(pg1_id)
    pg1 = Garage.query.get(pg1_id); pg1.commission_rate = 0.15; db.session.commit()

    pg2_id = models.create_garage(g2_owner_id, "BNCOE Motors",             "Near BNCOE College, Pusad",  "Pusad", "9975777957", pusad_services + ["Suspension Repair"],  "9 AM - 6 PM")
    models.approve_garage(pg2_id)
    pg2 = Garage.query.get(pg2_id); pg2.commission_rate = 0.12; db.session.commit()

    pg3_id = models.create_garage(g1_owner_id, "Bus Stand Service Center", "Opp. Bus Stand, Pusad",      "Pusad", "9975777957", pusad_services + ["Body Repair"],       "8 AM - 8 PM")
    models.approve_garage(pg3_id)
    pg3 = Garage.query.get(pg3_id); pg3.commission_rate = 0.15; db.session.commit()

    pg4_id = models.create_garage(g2_owner_id, "Ganpati Car Care",         "Near Ganpati Mandir, Pusad", "Pusad", "9975777957", pusad_services + ["Electrical Repair"], "9 AM - 7 PM")
    models.approve_garage(pg4_id)
    pg4 = Garage.query.get(pg4_id); pg4.commission_rate = 0.12; db.session.commit()

    # Add inventory to Pusad garages
    for pg_id in [pg1_id, pg2_id, pg3_id, pg4_id]:
        for i in range(5):
            models.add_inventory_item(pg_id, f"Part P{pg_id}-{i}", random.choice(categories), random.randint(5, 50), random.randint(200, 3000), 5)

    now = datetime.utcnow()
    customers = [cust1_id, cust2_id]
    garages   = [(g1_id, g1_inv), (g2_id, g2_inv)]

    for i in range(50):
        cust      = random.choice(customers)
        g_id, inv = random.choice(garages)
        service   = random.choice(services)
        days_ago  = random.randint(1, 180)
        created_at = now - timedelta(days=days_ago)

        booking_id = models.create_booking(cust, g_id, service, "Maruti", "Swift",
                                           "2020", "HR26AB1234", "Car has issues", {}, created_at.strftime("%Y-%m-%d"))
        b = Booking.query.get(booking_id)
        b.created_at = created_at
        db.session.commit()

        status = random.choices(["Pending", "Accepted", "In Progress", "Completed"], weights=[5, 10, 10, 75])[0]
        if status != "Pending":
            models.update_booking_status(booking_id, status)

        if status == "Completed":
            parts_used = [{'item_id': pid, 'quantity': random.randint(1, 2)}
                          for pid in random.sample(inv, random.randint(0, 3))]
            models.complete_booking(booking_id, random.randint(500, 5000), parts_used)
            b = Booking.query.get(booking_id)
            b.completed_at = created_at + timedelta(days=random.randint(1, 3))
            db.session.commit()

            if random.random() < 0.2:
                models.create_review(booking_id, cust, g_id, random.randint(3, 5), "Good service")

    print("Database seeding completed.")
