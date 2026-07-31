# PLAN.md — GarageConnect v2 Ultra-Premium Frontend

## Information Gathered
- Empty repository with only `.gitignore`
- Task requires a full-featured hyperlocal service marketplace frontend (Garage & Breakdown Service)
- Must be built with pure HTML5 + CSS3 + vanilla JS (no frameworks, to keep it self-contained)
- No existing files to modify — everything is new creation
- Target: single-page application with multiple views/sections

## Architecture & Implementation Plan

### File Structure
```
garage_connect_v2/
├── index.html          # Main entry point — all-in-one SPA
├── css/
│   └── styles.css      # Complete stylesheet (design tokens, layouts, animations)
├── js/
│   └── app.js          # All JavaScript (navigation, interactive widgets, data)
└── assets/             # (optional — SVGs inline, no external assets needed)
```

### Sections to Implement (in order)

1. **Design Tokens & CSS Architecture** (`styles.css`)
   - CSS custom properties for the full color palette
   - Glassmorphism utilities, gradient mesh background
   - Typography system (Outfit + Inter via Google Fonts)
   - Animation keyframes (fadeIn, slideUp, pulse, glow)

2. **Navigation Bar** (Fixed Glassmorphism)
   - Brand logo + location pill
   - Nav links (Home, Workshops, SOS, Plans)
   - SOS emergency CTA button + profile section
   - Sticky/fixed with `backdrop-filter: blur`

3. **Hero Section**
   - Split layout: left text + right interactive SOS widget
   - Gradient text headings
   - Vehicle type selector (Car/Bike) + GPS trigger button

4. **Workshop Directory & Search Grid**
   - Filter bar (search, category, action)
   - Responsive card grid with workshop data
   - Rating badges, distance, service tags, dual CTA

5. **Membership Plans Page**
   - 3-tier pricing cards (Bike, Car Starter, Pro Maintenance)
   - Feature checklist, pricing, CTA

6. **Emergency SOS Breakdown Page**
   - GPS tracker card with live coords, ETA, landmark input
   - Dispatch confirmation flow

7. **Dashboard Interfaces** (Multi-Role)
   - KPI metric cards with icons
   - Status tables (Pending, In Progress, Completed)
   - Responsive scrollable tables

8. **Footer**
   - Links, social icons, copyright

9. **JavaScript** (`app.js`)
   - SPA tab/route switching
   - Workshop data array (mock)
   - SOS GPS geolocation API integration
   - Form interactions, filters
   - Membership plan selection

### Design System Highlights
- Dark mode glassmorphism throughout
- Hyper Orange (#f97316) primary, Cyan (#06b6d4) secondary
- SOS Red (#ef4444) with pulse animation
- Success Mint (#22c55e) for verified badges
- Smooth 0.3s cubic-bezier transitions
- All interactive elements have unique IDs + ARIA labels
- 100px top padding for fixed navbar
- No hardcoded pixel heights that break text wrapping

### Follow-up Steps
- Open `index.html` in browser to verify
- Test responsive breakpoints (320px → 1440px)
- Verify all interactive elements work (SOS GPS, filter, tabs)

