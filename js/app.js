/* ============================================================
   GARAGECONNECT v2 — APPLICATION ENGINE
   ============================================================ */

(function () {
  'use strict';

  // ============================================================
  // 1. MOCK DATA
  // ============================================================

  const workshops = [
    {
      id: 1,
      name: 'Sharma Auto Garage',
      rating: 4.8,
      reviews: 126,
      address: 'Main Road, Near Bus Stand, Pusad',
      distance: 1.2,
      category: 'both',
      tags: ['Engine Repair', 'Oil Change', 'Tire Service', 'Car AC'],
      hours: 'Mon–Sat: 7:00 AM – 9:00 PM',
      phone: '+91 98765 43210',
      verified: true,
      open: true,
    },
    {
      id: 2,
      name: 'Patil Bike Point',
      rating: 4.6,
      reviews: 89,
      address: 'Station Road, Pusad',
      distance: 0.8,
      category: 'bike',
      tags: ['Bike Service', 'Chain & Sprocket', 'Brake Repair', 'Tire Change'],
      hours: 'Mon–Sun: 8:00 AM – 8:00 PM',
      phone: '+91 98765 43211',
      verified: true,
      open: true,
    },
    {
      id: 3,
      name: 'Deshmukh Car Care',
      rating: 4.9,
      reviews: 203,
      address: 'Yavatmal Road, Pusad',
      distance: 2.5,
      category: 'car',
      tags: ['Car AC', 'Engine Diagnostic', 'Body Paint', 'Denting'],
      hours: 'Mon–Sat: 8:00 AM – 10:00 PM',
      phone: '+91 98765 43212',
      verified: true,
      open: true,
    },
    {
      id: 4,
      name: 'Joshi Towing & Recovery',
      rating: 4.4,
      reviews: 54,
      address: 'NH 161, Pusad Bypass',
      distance: 3.1,
      category: 'towing',
      tags: ['Towing', 'Flat Tire', 'Battery Jump', 'Fuel Delivery'],
      hours: '24/7',
      phone: '+91 98765 43213',
      verified: false,
      open: true,
    },
    {
      id: 5,
      name: 'Kulkarni Motors',
      rating: 4.7,
      reviews: 147,
      address: 'Shivaji Nagar, Pusad',
      distance: 1.8,
      category: 'both',
      tags: ['Full Service', 'Wheel Alignment', 'AC Service', 'Insurance Claim'],
      hours: 'Mon–Sat: 7:00 AM – 9:00 PM',
      phone: '+91 98765 43214',
      verified: true,
      open: true,
    },
    {
      id: 6,
      name: 'Rathod Bike Zone',
      rating: 4.3,
      reviews: 67,
      address: 'Market Yard, Pusad',
      distance: 0.5,
      category: 'bike',
      tags: ['Bike Repair', 'Clutch Set', 'Headlight Mod', 'Custom Paint'],
      hours: 'Mon–Sun: 9:00 AM – 7:00 PM',
      phone: '+91 98765 43215',
      verified: false,
      open: false,
    },
  ];

  const bookings = [
    { id: '#BK-001', customer: 'Rahul S.', service: 'Full Service', vehicle: 'Honda City', status: 'Completed', amount: '₹4,500', date: '2026-02-10' },
    { id: '#BK-002', customer: 'Priya M.', service: 'AC Repair', vehicle: 'Swift Dzire', status: 'In Progress', amount: '₹2,800', date: '2026-02-11' },
    { id: '#BK-003', customer: 'Amit K.', service: 'Engine Diagnostic', vehicle: 'Royal Enfield', status: 'Pending', amount: '₹1,200', date: '2026-02-11' },
    { id: '#BK-004', customer: 'Sneha P.', service: 'Tire Change', vehicle: 'Activa', status: 'Accepted', amount: '₹850', date: '2026-02-12' },
    { id: '#BK-005', customer: 'Vijay D.', service: 'Towing', vehicle: 'Bolero', status: 'In Progress', amount: '₹1,800', date: '2026-02-12' },
    { id: '#BK-006', customer: 'Neha G.', service: 'Bike Service', vehicle: 'Pulsar', status: 'Pending', amount: '₹950', date: '2026-02-12' },
    { id: '#BK-007', customer: 'Suresh W.', service: 'Car AC Gas Refill', vehicle: 'WagonR', status: 'Completed', amount: '₹1,500', date: '2026-02-09' },
    { id: '#BK-008', customer: 'Kiran J.', service: 'Denting & Paint', vehicle: 'i20', status: 'Accepted', amount: '₹6,000', date: '2026-02-13' },
  ];

  // ============================================================
  // 2. DOM REFERENCES
  // ============================================================

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const navLinks = $$('.navbar-links a');
  const pages = $$('.page-section');
  const hamburgerBtn = $('#hamburgerBtn');
  const navbarLinks = $('#navbarLinks');
  const workshopGrid = $('#workshopGrid');
  const workshopSearch = $('#workshopSearch');
  const categoryFilter = $('#categoryFilter');
  const filterBtn = $('#filterBtn');
  const bookingsTableBody = $('#bookingsTableBody');

  // Vehicle selector
  const vehicleOptions = $$('.vehicle-option');
  let selectedVehicle = 'car';

  // SOS
  const sosTriggerBtn = $('#sosTriggerBtn');
  const confirmDispatchBtn = $('#confirmDispatchBtn');
  const gpsLat = $('#gpsLat');
  const gpsLng = $('#gpsLng');
  const etaMinutes = $('#etaMinutes');
  const sosStatusBadge = $('#sosStatusBadge');
  const nearestMechanic = $('#nearestMechanic');
  const sosDistance = $('#sosDistance');
  const sosContact = $('#sosContact');
  const landmarkInput = $('#landmarkInput');

  // ============================================================
  // 3. SPA ROUTING / PAGE SWITCHING
  // ============================================================

  function switchPage(pageId) {
    // Update nav links
    navLinks.forEach(link => {
      link.classList.toggle('active', link.dataset.page === pageId);
    });

    // Show/hide pages
    pages.forEach(page => {
      const isTarget = page.id === `page-${pageId}`;
      page.classList.toggle('active', isTarget);
      if (isTarget) {
        // Re-trigger animation
        page.style.animation = 'none';
        requestAnimationFrame(() => {
          page.style.animation = '';
        });
      }
    });

    // Close mobile nav
    navbarLinks.classList.remove('open');
    if (hamburgerBtn) hamburgerBtn.setAttribute('aria-expanded', 'false');

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Click handler for nav links
  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      if (page) switchPage(page);
      // Update URL hash
      history.pushState(null, '', `#${page}`);
    });
  });

  // Footer links to pages
  document.querySelectorAll('.footer-links a[data-page]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const page = link.dataset.page;
      if (page) switchPage(page);
    });
  });

  // Handle hash change on load
  function handleHash() {
    const hash = window.location.hash.replace('#', '');
    if (hash && ['home', 'workshops', 'sos', 'plans', 'dashboard'].includes(hash)) {
      switchPage(hash);
    } else {
      switchPage('home');
    }
  }

  window.addEventListener('hashchange', handleHash);
  handleHash();

  // ============================================================
  // 4. HAMBURGER MENU
  // ============================================================

  hamburgerBtn.addEventListener('click', () => {
    const isOpen = navbarLinks.classList.toggle('open');
    hamburgerBtn.setAttribute('aria-expanded', isOpen);
  });

  // Close nav on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.navbar')) {
      navbarLinks.classList.remove('open');
      hamburgerBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // ============================================================
  // 5. HERO CTA NAVIGATION
  // ============================================================

  $('#heroBookBtn').addEventListener('click', () => switchPage('workshops'));
  $('#heroSosBtn').addEventListener('click', () => switchPage('sos'));
  $('#heroPlansBtn').addEventListener('click', () => switchPage('plans'));
  $('#navSosBtn').addEventListener('click', () => switchPage('sos'));

  // ============================================================
  // 6. VEHICLE SELECTOR
  // ============================================================

  vehicleOptions.forEach(btn => {
    btn.addEventListener('click', () => {
      vehicleOptions.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-checked', 'true');
      selectedVehicle = btn.dataset.vehicle;
    });
  });

  // ============================================================
  // 7. SOS GPS GEOLOCATION
  // ============================================================

  function updateSOSStatus(message, type = 'danger') {
    sosStatusBadge.textContent = message;
    sosStatusBadge.className = `badge badge-${type}`;
  }

  function simulateDispatch() {
    const eta = Math.floor(Math.random() * 12) + 4; // 4–15 min
    etaMinutes.textContent = eta;

    const mechanics = [
      { name: 'Rajesh — Sharma Auto', dist: '1.2 km', phone: '+91 98765 43210' },
      { name: 'Suresh — Patil Bike', dist: '0.8 km', phone: '+91 98765 43211' },
      { name: 'Amit — Deshmukh Car', dist: '2.5 km', phone: '+91 98765 43212' },
    ];

    const picked = mechanics[Math.floor(Math.random() * mechanics.length)];
    nearestMechanic.textContent = picked.name;
    sosDistance.textContent = picked.dist;
    sosContact.textContent = picked.phone;
    updateSOSStatus('🟢 Mechanic dispatched!', 'success');
  }

  function triggerSOS() {
    updateSOSStatus('📍 Fetching GPS location...', 'warning');

    if (!navigator.geolocation) {
      gpsLat.textContent = 'Not available';
      gpsLng.textContent = 'Not available';
      updateSOSStatus('❌ GPS not supported on this device', 'danger');
      // Fallback coords
      gpsLat.textContent = '20.1625';
      gpsLng.textContent = '77.3214';
      simulateDispatch();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        gpsLat.textContent = lat;
        gpsLng.textContent = lng;
        updateSOSStatus('📍 GPS locked! Dispatching...', 'warning');
        setTimeout(simulateDispatch, 1500);
      },
      (error) => {
        console.warn('GPS error:', error.message);
        gpsLat.textContent = '20.1625';
        gpsLng.textContent = '77.3214';
        updateSOSStatus('⚠️ Using approximate location (Pusad center)', 'warning');
        setTimeout(simulateDispatch, 1500);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    );
  }

  sosTriggerBtn.addEventListener('click', triggerSOS);
  confirmDispatchBtn.addEventListener('click', () => {
    const landmark = landmarkInput.value.trim();
    if (landmark) {
      updateSOSStatus(`📍 Dispatch confirmed! Near: ${landmark}`, 'success');
    } else {
      updateSOSStatus('📍 Dispatch confirmed!', 'success');
    }
    if (gpsLat.textContent === '—') {
      triggerSOS();
    } else {
      simulateDispatch();
    }
  });

  // ============================================================
  // 8. WORKSHOP RENDER & FILTER
  // ============================================================

  function renderWorkshops(data) {
    if (!workshopGrid) return;

    if (data.length === 0) {
      workshopGrid.innerHTML = `
        <div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--color-text-muted);">
          <p style="font-size:1.5rem;margin-bottom:8px;">🔍</p>
          <p>No workshops found matching your criteria.</p>
          <p style="font-size:0.85rem;">Try adjusting your search or filter.</p>
        </div>`;
      return;
    }

    workshopGrid.innerHTML = data.map(w => `
      <div class="workshop-card" role="article" aria-label="${w.name}">
        <div class="workshop-card-header">
          <div>
            <div class="workshop-name">${w.name}</div>
            ${w.verified ? '<span class="badge badge-success" style="margin-top:4px;">✓ Verified</span>' : ''}
          </div>
          <span class="workshop-rating">★ ${w.rating} <span style="font-weight:400;color:var(--color-text-muted);">(${w.reviews})</span></span>
        </div>
        <div class="workshop-address">📍 ${w.address}</div>
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">
          <span class="badge badge-primary">~${w.distance} km away</span>
          ${w.open
            ? '<span class="badge badge-success">🟢 Open Now</span>'
            : '<span class="badge badge-danger">🔴 Closed</span>'}
        </div>
        <div class="workshop-tags">
          ${w.tags.map(tag => `<span class="badge-service">${tag}</span>`).join('')}
        </div>
        <div class="workshop-hours">🕐 ${w.hours}</div>
        <div class="workshop-actions">
          <button class="btn btn-outline btn-sm" aria-label="Call ${w.name} at ${w.phone}">
            📞 Call
          </button>
          <button class="btn btn-primary btn-sm" aria-label="Book repair service at ${w.name}">
            🔧 Book Repair
          </button>
        </div>
      </div>
    `).join('');

    // Add click handlers for call buttons
    workshopGrid.querySelectorAll('.workshop-actions .btn-outline').forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const workshop = data[idx];
        if (workshop && workshop.phone) {
          alert(`Calling ${workshop.name} at ${workshop.phone}`);
        }
      });
    });

    // Book repair handlers
    workshopGrid.querySelectorAll('.workshop-actions .btn-primary').forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        const workshop = data[idx];
        if (workshop) {
          alert(`🔧 Booking repair at ${workshop.name}\nPlease check your dashboard for updates.`);
        }
      });
    });
  }

  function filterWorkshops() {
    const searchTerm = (workshopSearch.value || '').toLowerCase().trim();
    const category = (categoryFilter && categoryFilter.value) || 'all';

    let filtered = workshops.filter(w => {
      // Category filter
      if (category !== 'all' && w.category !== category && !(category === 'both' && w.category === 'both')) {
        // Allow 'both' to match when category is 'car' or 'bike' as well
        if (category === 'car' && w.category !== 'car' && w.category !== 'both') return false;
        if (category === 'bike' && w.category !== 'bike' && w.category !== 'both') return false;
        if (category === 'towing' && w.category !== 'towing') return false;
        if (category === 'ac' && !w.tags.some(t => t.toLowerCase().includes('ac'))) return false;
      }

      // Search filter
      if (searchTerm) {
        const matchesName = w.name.toLowerCase().includes(searchTerm);
        const matchesService = w.tags.some(t => t.toLowerCase().includes(searchTerm));
        const matchesAddress = w.address.toLowerCase().includes(searchTerm);
        if (!matchesName && !matchesService && !matchesAddress) return false;
      }

      return true;
    });

    renderWorkshops(filtered);
  }

  // Initial render
  filterWorkshops();

  // Filter events
  if (filterBtn) filterBtn.addEventListener('click', filterWorkshops);
  if (workshopSearch) {
    workshopSearch.addEventListener('keyup', (e) => {
      if (e.key === 'Enter') filterWorkshops();
    });
  }
  if (categoryFilter) categoryFilter.addEventListener('change', filterWorkshops);

  // ============================================================
  // 9. BOOKINGS TABLE
  // ============================================================

  function renderBookings() {
    if (!bookingsTableBody) return;

    bookingsTableBody.innerHTML = bookings.map(b => {
      let statusClass = 'badge-warning';
      if (b.status === 'Completed') statusClass = 'badge-success';
      else if (b.status === 'In Progress') statusClass = 'badge-secondary';
      else if (b.status === 'Pending') statusClass = 'badge-warning';
      else if (b.status === 'Accepted') statusClass = 'badge-primary';

      return `
        <tr>
          <td style="font-weight:600;color:var(--color-text-primary);">${b.id}</td>
          <td>${b.customer}</td>
          <td>${b.service}</td>
          <td>${b.vehicle}</td>
          <td><span class="badge ${statusClass}">${b.status}</span></td>
          <td style="font-weight:600;color:var(--color-text-primary);">${b.amount}</td>
          <td>${b.date}</td>
          <td><button class="btn btn-outline btn-sm" style="font-size:0.75rem;padding:4px 10px;">View</button></td>
        </tr>
      `;
    }).join('');
  }

  renderBookings();

  // ============================================================
  // 10. PLAN SUBSCRIPTION
  // ============================================================

  function subscribePlan(planName, price) {
    alert(`✅ Successfully subscribed to ${planName} (${price}/year)!\nCheck your dashboard for plan details.`);
  }

  $('#planBikeBtn').addEventListener('click', () => subscribePlan('Bike Saver', '₹999'));
  $('#planCarBtn').addEventListener('click', () => subscribePlan('Car Starter', '₹1,999'));
  $('#planProBtn').addEventListener('click', () => subscribePlan('Pro Maintenance', '₹3,999'));

  // ============================================================
  // 11. KPI COUNTER ANIMATION
  // ============================================================

  function animateCounter(element, target, suffix = '', duration = 1200) {
    const start = 0;
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.floor(start + (target - start) * eased);
      element.textContent = current + suffix;
      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  // Animate KPI counters on dashboard page load
  const kpiObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(document.getElementById('kpiTotalBookings'), 12);
        animateCounter(document.getElementById('kpiCompleted'), 8);
        animateCounter(document.getElementById('kpiPending'), 4);
        // Revenue — special handling with comma
        const revEl = document.getElementById('kpiRevenue');
        let start = 0;
        const target = 42500;
        const duration = 1400;
        const startTime = performance.now();
        function updateRev(currentTime) {
          const elapsed = currentTime - startTime;
          const progress = Math.min(elapsed / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.floor(start + (target - start) * eased);
          revEl.textContent = '₹' + current.toLocaleString('en-IN');
          if (progress < 1) requestAnimationFrame(updateRev);
        }
        requestAnimationFrame(updateRev);
        kpiObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.3 });

  const kpiCards = document.querySelectorAll('.kpi-card');
  kpiCards.forEach(card => kpiObserver.observe(card));

  // ============================================================
  // 12. LIVE STATUS BADGE ANIMATION ON HERO
  // ============================================================

  const liveBadge = $('#liveStatusBadge');
  if (liveBadge) {
    setInterval(() => {
      liveBadge.style.opacity = liveBadge.style.opacity === '0.5' ? '1' : '0.5';
      liveBadge.style.transition = 'opacity 0.5s ease';
    }, 1500);
  }

  // ============================================================
  // 13. SOS PAGE AUTO-DETECT ON LOAD
  // ============================================================

  // If the SOS page is opened, auto-trigger geolocation detection
  const sosPageObserver = new MutationObserver(() => {
    const sosPage = document.getElementById('page-sos');
    if (sosPage && sosPage.classList.contains('active') && gpsLat.textContent === '—') {
      // Auto-detect but don't dispatch
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            gpsLat.textContent = position.coords.latitude.toFixed(6);
            gpsLng.textContent = position.coords.longitude.toFixed(6);
          },
          () => {
            gpsLat.textContent = '20.1625';
            gpsLng.textContent = '77.3214';
          },
          { enableHighAccuracy: true, timeout: 5000 }
        );
      }
    }
  });

  pages.forEach(page => {
    sosPageObserver.observe(page, { attributes: true, attributeFilter: ['class'] });
  });

  // ============================================================
  // 14. CALL & BOOK BUTTONS ON WORKSHOP CARDS (RE-USED)
  // ============================================================

  console.log('🔧 GarageConnect v2 initialized successfully');
  console.log(`📋 ${workshops.length} workshops loaded`);
  console.log(`📅 ${bookings.length} bookings loaded`);

})();
