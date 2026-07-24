document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('revenueChart')) return;

    Chart.defaults.color = '#94a3b8';
    Chart.defaults.font.family = "'Inter', sans-serif";

    const chartColors = [
        '#f97316','#06b6d4','#22c55e','#a855f7',
        '#ec4899','#eab308','#3b82f6','#14b8a6',
        '#f43f5e','#8b5cf6','#10b981','#f59e0b'
    ];

    const chartInstances = new Map();

    const periodMap = { '30d': 'month', '3m': '3months', '1y': 'year', '5y': '5years', 'all': '5years' };

    fetchAndRender('month');

    document.querySelectorAll('.period-btn').forEach(btn => {
        btn.addEventListener('click', e => {
            document.querySelectorAll('.period-btn').forEach(b => {
                b.classList.remove('active', 'btn-primary');
                b.classList.add('btn-secondary');
            });
            e.currentTarget.classList.remove('btn-secondary');
            e.currentTarget.classList.add('active', 'btn-primary');
            fetchAndRender(periodMap[e.currentTarget.dataset.period] || 'month');
        });
    });

    async function fetchAndRender(period) {
        try {
            const res = await fetch(`/api/garage/analytics?period=${period}`);
            if (!res.ok) throw new Error('API error');
            const data = await res.json();

            // KPIs
            const kpi = data.kpi;
            setKpi('kpi-revenue',  `₹${Math.round(kpi.total_revenue).toLocaleString()}`);
            setKpi('kpi-profit',   `₹${Math.round(kpi.total_profit).toLocaleString()}`);
            setKpi('kpi-jobs',     kpi.jobs_completed);
            setKpi('kpi-avg-value',`₹${Math.round(kpi.avg_job_value).toLocaleString()}`);
            setKpi('kpi-repeat',   `${kpi.repeat_customer_pct.toFixed(1)}%`);
            setKpi('kpi-rating',   kpi.avg_rating.toFixed(1));

            // Charts
            const trend    = data.revenue_trend;
            const svc      = data.service_breakdown;
            const cust     = data.customer_stats;
            const parts    = data.parts_usage;
            const peaks    = data.peak_days;

            renderLine('revenueChart',
                trend.map(r => r.month),
                [{ label: 'Revenue', data: trend.map(r => r.revenue), borderColor: '#f97316', backgroundColor: 'rgba(249,115,22,0.15)', fill: true, tension: 0.4 }]
            );

            renderLine('profitChart',
                trend.map(r => r.month),
                [
                    { label: 'Revenue', data: trend.map(r => r.revenue), borderColor: '#f97316', tension: 0.4 },
                    { label: 'Profit',  data: trend.map(r => r.profit),  borderColor: '#06b6d4', tension: 0.4, borderDash: [5,5] }
                ]
            );

            renderDoughnut('serviceChart',
                svc.map(s => s.service),
                svc.map(s => s.count)
            );

            renderBarH('serviceRevenueChart',
                svc.map(s => s.service),
                svc.map(s => s.revenue)
            );

            renderBar('comparisonChart',
                cust.map(c => c.month),
                [
                    { label: 'New',       data: cust.map(c => c.new),       backgroundColor: '#22c55e', borderRadius: 4 },
                    { label: 'Returning', data: cust.map(c => c.returning), backgroundColor: '#a855f7', borderRadius: 4 }
                ]
            );

            renderLine('customerChart',
                cust.map(c => c.month),
                [
                    { label: 'New',       data: cust.map(c => c.new),       borderColor: '#22c55e', backgroundColor: 'rgba(34,197,94,0.2)',  fill: true, tension: 0.4 },
                    { label: 'Returning', data: cust.map(c => c.returning), borderColor: '#a855f7', backgroundColor: 'rgba(168,85,247,0.2)', fill: true, tension: 0.4 }
                ]
            );

            renderBar('partsChart',
                parts.map(p => p.name),
                [{ label: 'Units Used', data: parts.map(p => p.total_quantity_used), backgroundColor: '#eab308', borderRadius: 4 }]
            );

            const allDays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
            const peakMap = Object.fromEntries(peaks.map(p => [p.day, p.count]));
            renderBar('peakDaysChart',
                allDays,
                [{ label: 'Bookings', data: allDays.map(d => peakMap[d] || 0), backgroundColor: '#f97316', borderRadius: 4 }]
            );

        } catch (err) {
            console.error('Analytics fetch error:', err);
        }
    }

    function setKpi(id, value) {
        const el = document.getElementById(id);
        if (el) el.querySelector('.kpi-value').textContent = value;
    }

    function makeChart(id, config) {
        if (chartInstances.has(id)) chartInstances.get(id).destroy();
        const ctx = document.getElementById(id);
        if (!ctx) return;
        chartInstances.set(id, new Chart(ctx.getContext('2d'), config));
    }

    const gridColor = 'rgba(148,163,184,0.1)';
    const scalesXY = {
        y: { beginAtZero: true, grid: { color: gridColor } },
        x: { grid: { display: false } }
    };

    function renderLine(id, labels, datasets) {
        makeChart(id, { type: 'line', data: { labels, datasets },
            options: { responsive: true, maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#f8fafc' } } }, scales: scalesXY }
        });
    }

    function renderBar(id, labels, datasets) {
        makeChart(id, { type: 'bar', data: { labels, datasets },
            options: { responsive: true, maintainAspectRatio: false,
                plugins: { legend: { labels: { color: '#f8fafc' } } }, scales: scalesXY }
        });
    }

    function renderBarH(id, labels, datasets_data) {
        makeChart(id, {
            type: 'bar',
            data: { labels, datasets: [{ label: 'Revenue', data: datasets_data, backgroundColor: '#06b6d4', borderRadius: 4 }] },
            options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { x: { grid: { color: gridColor } }, y: { grid: { display: false } } }
            }
        });
    }

    function renderDoughnut(id, labels, data) {
        makeChart(id, {
            type: 'doughnut',
            data: { labels, datasets: [{ data, backgroundColor: chartColors.slice(0, labels.length), borderWidth: 0 }] },
            options: { responsive: true, maintainAspectRatio: false, cutout: '65%',
                plugins: { legend: { position: 'right', labels: { color: '#f8fafc', padding: 15 } } }
            }
        });
    }
});
