from datetime import datetime
from dateutil.relativedelta import relativedelta
from sqlalchemy import func, extract
from models import db, Booking, Garage, Review

def _get_start_date(period):
    now = datetime.utcnow()
    if period == 'month':    return now - relativedelta(months=1)
    if period == '3months':  return now - relativedelta(months=3)
    if period == 'year':     return now - relativedelta(years=1)
    if period == '5years':   return now - relativedelta(years=5)
    return datetime.min

def get_kpi_summary(garage_id, period):
    start = _get_start_date(period)
    row = db.session.query(
        func.sum(Booking.total_price).label('total_revenue'),
        func.sum(Booking.parts_total).label('total_parts_cost'),
        func.sum(Booking.commission_amount).label('total_commission'),
        func.count(Booking.id).label('jobs_completed'),
        func.avg(Booking.total_price).label('avg_job_value')
    ).filter(
        Booking.garage_id == garage_id,
        Booking.status == 'Completed',
        Booking.completed_at >= start
    ).one()

    # Active jobs (not completed/cancelled)
    active_jobs = Booking.query.filter(
        Booking.garage_id == garage_id,
        Booking.status.in_(['Pending', 'Accepted', 'In Progress'])
    ).count()

    # Completed today
    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    completed_today = Booking.query.filter(
        Booking.garage_id == garage_id,
        Booking.status == 'Completed',
        Booking.completed_at >= today_start
    ).count()

    # Monthly revenue
    month_start = _get_start_date('month')
    monthly_revenue = db.session.query(func.sum(Booking.total_price)).filter(
        Booking.garage_id == garage_id,
        Booking.status == 'Completed',
        Booking.completed_at >= month_start
    ).scalar() or 0

    if not row.jobs_completed:
        return {'total_revenue': 0, 'total_profit': 0, 'jobs_completed': 0,
                'avg_job_value': 0, 'repeat_customer_pct': 0, 'avg_rating': 0,
                'rating_trend': 0, 'active_jobs': active_jobs,
                'completed_today': completed_today, 'monthly_revenue': monthly_revenue}

    unique_customers = db.session.query(func.count(func.distinct(Booking.customer_id)))\
        .filter(Booking.garage_id == garage_id, Booking.status == 'Completed',
                Booking.completed_at >= start).scalar() or 0

    total_profit = (row.total_revenue or 0) - (row.total_parts_cost or 0) - (row.total_commission or 0)
    repeat_pct   = ((row.jobs_completed - unique_customers) / row.jobs_completed * 100) if row.jobs_completed else 0
    garage       = Garage.query.get(garage_id)

    return {
        'total_revenue': row.total_revenue or 0,
        'total_profit': total_profit,
        'jobs_completed': row.jobs_completed,
        'avg_job_value': row.avg_job_value or 0,
        'repeat_customer_pct': repeat_pct,
        'avg_rating': garage.rating if garage else 0,
        'rating_trend': 0,
        'active_jobs': active_jobs,
        'completed_today': completed_today,
        'monthly_revenue': monthly_revenue
    }

def get_revenue_trend(garage_id, period):
    start = _get_start_date(period)
    rows = db.session.query(
        extract('year', Booking.completed_at).label('year'),
        extract('month', Booking.completed_at).label('month'),
        func.sum(Booking.total_price).label('revenue'),
        func.sum(Booking.parts_total).label('parts'),
        func.sum(Booking.commission_amount).label('comm')
    ).filter(
        Booking.garage_id == garage_id,
        Booking.status == 'Completed',
        Booking.completed_at >= start
    ).group_by('year', 'month').order_by('year', 'month').all()

    months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
    return [{
        'month': f"{months[int(r.month)-1]} {int(r.year)}",
        'revenue': r.revenue or 0,
        'profit': (r.revenue or 0) - (r.parts or 0) - (r.comm or 0)
    } for r in rows]

def get_service_breakdown(garage_id, period):
    start = _get_start_date(period)
    rows = db.session.query(
        Booking.service_type,
        func.count(Booking.id).label('count'),
        func.sum(Booking.total_price).label('revenue')
    ).filter(
        Booking.garage_id == garage_id,
        Booking.status == 'Completed',
        Booking.completed_at >= start
    ).group_by(Booking.service_type).order_by(func.sum(Booking.total_price).desc()).all()

    return [{'service': r.service_type, 'count': r.count, 'revenue': r.revenue or 0} for r in rows]

def get_customer_stats(garage_id, period):
    start = _get_start_date(period)
    bookings = Booking.query.filter(
        Booking.garage_id == garage_id,
        Booking.status == 'Completed',
        Booking.completed_at >= start
    ).order_by(Booking.completed_at).all()

    first_visit = {}
    stats = {}
    for b in bookings:
        cid = b.customer_id
        visit = b.completed_at
        month_key = f"{visit.year}-{visit.month:02d}"
        if month_key not in stats:
            stats[month_key] = {'new': 0, 'returning': 0}
        if cid not in first_visit:
            first_visit[cid] = visit
            stats[month_key]['new'] += 1
        else:
            stats[month_key]['returning'] += 1

    return [{'month': k, 'new': v['new'], 'returning': v['returning']} for k, v in sorted(stats.items())]

def get_parts_usage(garage_id, period):
    start = _get_start_date(period)
    bookings = Booking.query.filter(
        Booking.garage_id == garage_id,
        Booking.status == 'Completed',
        Booking.completed_at >= start
    ).all()

    usage = {}
    for b in bookings:
        for part in (b.parts_used or []):
            name = part.get('name', 'Unknown')
            if name not in usage:
                usage[name] = {'total_quantity_used': 0, 'total_value': 0}
            usage[name]['total_quantity_used'] += part.get('quantity', 0)
            usage[name]['total_value'] += part.get('total', 0)

    sorted_usage = sorted(usage.items(), key=lambda x: x[1]['total_quantity_used'], reverse=True)[:10]
    return [{'name': k, **v} for k, v in sorted_usage]

def get_peak_days(garage_id, period):
    start = _get_start_date(period)
    rows = db.session.query(
        extract('dow', Booking.created_at).label('dow'),
        func.count(Booking.id).label('count')
    ).filter(
        Booking.garage_id == garage_id,
        Booking.created_at >= start
    ).group_by('dow').order_by('dow').all()

    days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    return [{'day': days[int(r.dow)], 'count': r.count} for r in rows]
