# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Drivers & Car Owners Across India:** Everyday motorists nationwide booking scheduled car care across 12 service categories, diagnosing noises before visiting a workshop, or summoning GPS roadside SOS rescue on highways and city streets.
- **Independent Garage Owners Across India:** Local and regional workshop partners managing repair bays, emergency SOS dispatches, live spare-parts inventory, and itemized revenue analytics.
- **Marketplace Administrators:** Platform operators verifying partner workshops, auditing parts inventory alerts, and tracking marketplace commissions.

## Product Purpose

GarageConnect is a nationwide Indian automotive service marketplace, AI diagnostic workbench, and roadside SOS network. Drivers can test car symptoms or engine sounds before stepping into a shop, locate nearby verified workshops across India with strict GPS radius filters, dispatch emergency help, and approve itemized labour-plus-parts billing.

## Positioning

Unlike static repair directories or generic SaaS templates, GarageConnect pairs expressive, high-tech minimalist automotive UI with live intelligence:
- **GarageBot (Hermes Auto-Mind):** Offline-resilient, self-improving multimodal diagnostic core supporting English/Hinglish text, photo inspection, and **acoustic car sound fault analysis** (live mic capture, WAV upload, and DSP + ML ensemble across 8 acoustic classes).
- **Persistent 3-Tier Memory:** Retains each driver's vehicle profile, preferred city, and diagnostic trail across sessions and improves continuously from mechanic feedback and confirmed jobs.
- **Strict-Radius Pan-India SOS:** MongoDB `$geoNear` geospatial matching with customizable radius bounds (1 km to 500 km), Haversine sorting, operating hours, and zero-login emergency booking.

## Operating Context

- **Environment:** Engineered for both effortless desktop trip/maintenance prep and stressed mobile highway breakdowns across India under harsh sunlight or night glare.
- **Routes & Surfaces:** Public kinetic landing (`/`), Pan-India garage directory & workshop profiles (`/garages`, `/garage/<id>`), live GPS SOS rescue (`/sos`), auth (`/login`, `/register`), customer booking & tracking (`/book/<id>`, `/my-bookings`), garage dashboard, analytics & inventory (`/garage-dashboard`, `/garage-analytics`, `/inventory`, `/complete-job`), admin panel (`/admin`), and floating multimodal GarageBot across all screens.

## Capabilities and Constraints

- **Stack:** Flask + Jinja2 + Vanilla JS + CSS + MongoDB + Scikit-learn/SciPy/NumPy (`app.py`, `agent_brain.py`, `sound_diagnosis.py`). Must preserve all Flask template variables, form `name` attributes, CSRF tokens, IDs/hooks used by `main.js`, `sos.js`, `analytics.js`, and `chatbot.js`.
- **Pan-India Brand Scope (Strict):** Never mention or confine marketing copy, page titles, footers, or hero claims to a single city name. Support city selection nationwide across India while keeping numeric counts grounded strictly in live MongoDB records (never fabricate fake `"500+ garages"` or `"10k+ users"` claims).

## Brand Commitments

- **Name:** GarageConnect (with GarageBot AI assistant).
- **Visual Identity:** *Kinetic Obsidian Cockpit* — sculpted minimalist dark obsidian surfaces (`#090b0f` ground, `#11151d` cards, `#191f2a` elevated fields), electric molten amber (`#ff7324`) paired exclusively with dark charcoal ink on capsule CTAs, emergency SOS crimson (`#b91c1c`), expressive wide-stance **`Unbounded`** display typography paired with crisp **`Manrope`** body copy, and **fashionable sculpted capsule/pill button geometry (`border-radius: 9999px`)** with smooth exponential physics transitions.
- **Zero AI Slop:** No purple/indigo gradients, no cyan neons, no white-on-orange contrast failures, no flat box-only buttons, no colored left-edge card bars, no generic `Inter`/`Outfit` fonts, no white-box `#f8f9fa` dark-mode leaks.

## Evidence on Hand

- Seeded database (`seed.py`) with 12 partner workshops, inventory parts, bookings, and customer reviews, plus dynamic admin onboarding (`register_garage`) for any Indian city.
- Verified real ML/DL text & acoustic fault engines (`agent_brain.py`, `sound_diagnosis.py`) with live CV accuracy scores and completed-job pricing telemetry.
- Uninventable honesty rule: Only display database-backed counts (`{{ garage_count }}`, `12` repair modes, `8` sound classes) or explicit platform capabilities.

## Product Principles

1. **Fashionable Motion & Precision Restraint:** Combine sleek pill geometry, volumetric horizon depth, and tactile hover/scroll choreography with effortless scanability.
2. **National Scalability:** Every surface speaks to Indian drivers across metros, highways, and regional hubs without single-town assumptions.
3. **Interactive Proof in First Viewport:** Let drivers test both text symptom diagnosis and acoustic engine fault visualization directly above the fold.
4. **Accessible Outdoors & In Motion:** Every capsule CTA, pill filter, badge, and placeholder meets strict WCAG contrast without blurry visual noise.
