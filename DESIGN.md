---
name: GarageConnect Obsidian Cockpit & Capsule System
description: Expressive kinetic dark-obsidian design system with self-hosted Unbounded and Manrope typography and sculpted pill geometry for All-India automotive triage and workshop management.
colors:
  molten-amber: "#ff7324"
  molten-amber-hover: "#ff8b47"
  obsidian-void: "#090b0f"
  recessed-graphite: "#0d1016"
  machined-graphite: "#11151d"
  elevated-steel: "#181d27"
  pearl-chalk: "#f4f6f9"
  metallic-silver: "#b9c2d0"
  muted-slate: "#97a3b6"
  emergency-crimson: "#b91c1c"
  emergency-crimson-hover: "#991b1b"
  verified-green: "#4ade80"
  warning-gold: "#fbbf24"
  danger-coral: "#f87171"
typography:
  display:
    fontFamily: "Unbounded, Manrope, sans-serif"
    fontSize: "3.45rem"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Unbounded, Manrope, sans-serif"
    fontSize: "2.15rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Unbounded, Manrope, sans-serif"
    fontSize: "1.32rem"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Manrope, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.62
  label:
    fontFamily: "Manrope, sans-serif"
    fontSize: "0.88rem"
    fontWeight: 600
    lineHeight: 1.2
rounded:
  sm: "10px"
  md: "14px"
  lg: "22px"
  xl: "28px"
  pill: "9999px"
spacing:
  space-1: "0.25rem"
  space-2: "0.5rem"
  space-3: "0.75rem"
  space-4: "1rem"
  space-6: "1.5rem"
  space-8: "2rem"
  space-12: "3rem"
  space-16: "4rem"
components:
  button-primary:
    backgroundColor: "{colors.molten-amber}"
    textColor: "{colors.obsidian-void}"
    rounded: "{rounded.pill}"
    padding: "0.74rem 1.55rem"
  button-primary-hover:
    backgroundColor: "{colors.molten-amber-hover}"
    textColor: "{colors.obsidian-void}"
  button-secondary:
    backgroundColor: "{colors.elevated-steel}"
    textColor: "{colors.pearl-chalk}"
    rounded: "{rounded.pill}"
    padding: "0.74rem 1.55rem"
  button-danger:
    backgroundColor: "{colors.emergency-crimson}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
    padding: "0.74rem 1.55rem"
  button-ghost:
    backgroundColor: "rgba(255, 255, 255, 0.03)"
    textColor: "{colors.metallic-silver}"
    rounded: "{rounded.pill}"
    padding: "0.74rem 1.55rem"
  card-bento:
    backgroundColor: "{colors.machined-graphite}"
    textColor: "{colors.pearl-chalk}"
    rounded: "{rounded.lg}"
    padding: "{spacing.space-6}"
  input-field:
    backgroundColor: "{colors.elevated-steel}"
    textColor: "{colors.pearl-chalk}"
    rounded: "{rounded.md}"
    padding: "0.82rem 1.15rem"
---

# Design System: GarageConnect Obsidian Cockpit & Capsule System

## Overview

**Creative North Star: "Kinetic Obsidian Cockpit & Sculpted Capsule Instrument Cluster"** *(replacement visual world anchored to `seed:d10007eb683619ac`)*

GarageConnect frames national Indian vehicle diagnostics and garage booking inside an expressive, precision automotive interface inspired by modern EV digital cockpits and tactile capsule controls. Rather than static SaaS boxes or single-city constraints, visitors enter an atmospheric horizon above deep obsidian surfaces, engage immediately with interactive acoustic fault previews and spotlight symptom triage, and navigate across nationwide workshops through full-capsule controls.

Every surface pairs expressive, wide-stance display typography (`Unbounded`) with crisp readable UI geometry (`Manrope`), volumetric dot-matrix depth cues, top light-catching button bevels, and exponential hover choreography — strictly banning purple/indigo gradients, neon box glows, white-on-orange contrast failures, rectangular flat buttons, and colored side-tab borders.

**Key Characteristics:**
- Deep obsidian ground (`#090b0f`) paired with radial volumetric amber crest light and brushed dark graphite surfaces (`#11151d` to `#181d27`).
- Self-hosted wide-stance display font (`Unbounded`) paired with geometric UI body font (`Manrope`) and tabular numerals (`tabular-nums`).
- Sculpted capsule geometry (`9999px` full pill radius) across all CTA buttons, floating navigation bar, search spotlight bar, badges, chips, and SOS controls.
- GPU-safe scroll choreography and interactive audio frequency visualizer respecting `prefers-reduced-motion`.

## Colors

The palette contrasts deep obsidian neutrals against molten signal amber and accessible crimson, ensuring clarity in both indoor service prep and roadside mobile screens across India.

### Primary
- **Molten Amber** (`#ff7324`): Primary action capsules, active navbar underline, focus rings, service icons, interactive waveform peaks, and GarageBot toggle. Paired exclusively with dark obsidian ink (`#090b0f`) on filled surfaces for high WCAG contrast (`~7.4:1`).
- **Molten Amber Hover** (`#ff8b47`): Interactive hover fill for primary pill actions with dark obsidian label ink.

### Secondary
- **Emergency Crimson** (`#b91c1c`) / Hover (`#991b1b`): Dedicated solely to nationwide SOS Rescue links, GPS Locate triggers, emergency dispatch modal headers, and destructive actions, paired with crisp `#ffffff` ink (`> 6:1`).
- **Semantic Diagnostics**: Verified Green (`#4ade80`), Warning Gold (`#fbbf24`), and Danger Coral (`#f87171`) used inside dark-tinted pill status badges.

### Neutral
- **Obsidian Void** (`#090b0f`): Primary page ground, selection background ink-on-accent, and view backdrop.
- **Recessed Graphite** (`#0d1016`): Inset panels (`.panel-inset`), SOS map background, spotlight pill well, and table headers.
- **Machined Graphite** (`#11151d`): Floating pill navbar surface, bento cards, telemetry stage, auth panels, and modals.
- **Elevated Steel** (`#181d27`): Form controls, secondary pill buttons, and service capability tags.
- **Pearl Chalk** (`#f4f6f9`), **Metallic Silver** (`#b9c2d0`), **Muted Slate** (`#97a3b6`): Balanced ink ladder exceeding `4.5:1` on all dark containers.

### Named Rules
**The Sculpted Capsule Contrast Rule.** All filled amber pills (`#ff7324` / `#ff8b47`) carry obsidian `#090b0f` text — never white text — and include a subtle `1px` inset light-catch rim (`inset 0 1px 0 rgba(255,255,255,0.34)`).

**The Zero-Glow-Zero-Purple Rule.** Prohibit indigo/violet gradients, cyan neons, pastel white-box leaks (`#f8f9fa`), and zero-offset colored neon shadows.

## Typography

**Display Font:** `Unbounded` (self-hosted variable WOFF2, weights `500` & `700`)
**Body Font:** `Manrope` (self-hosted variable WOFF2, weights `400`, `600`, `700`)

**Character:** `Unbounded`'s broad architectural geometry conveys speed and modern automotive presence without condensed rigidity, while `Manrope` delivers effortless legibility across compact forms, analytics tables, and diagnostic text.

### Hierarchy
- **Display** (`700`, `clamp(2.2rem, 4.2vw, 3.5rem)`, line-height `1.08`, tracking `-0.03em`): Hero headline using clean solid pearl chalk plus primary molten amber emphasis.
- **Headline** (`700`, `clamp(1.55rem, 2.7vw, 2.15rem)`, line-height `1.15`): Page headers and landing section headings (`h2`).
- **Title** (`500`, `1.32rem`, line-height `1.15`): Bento card titles and workflow subheadings (`h3`), maintaining `>= 1.25x` separation over body size across every route including `/sos`.
- **Body** (`400`, `1rem`, line-height `1.62`, max `66ch`, `text-wrap: pretty`): Descriptions, AI diagnostics, and editorial guidance.
- **Label** (`600–700`, `0.85rem–0.94rem`): Pill button labels, form labels, segmented tabs, and table headers.

## Layout

- **Floating Glass Pill Navbar:** Fixed at `top: 12px`, `max-width: 1220px`, frosted translucent dark capsule (`rgba(17, 21, 29, 0.82)` + `blur(18px)`), transforming gracefully into a `26px` expanded menu drawer on viewports `<= 768px`.
- **Hero Split Cockpit:** `1.08fr 0.92fr` desktop grid over a subtle dot-matrix canvas (`28px` grid masked radially) separating interactive text symptom triage from the interactive **Hermes Auto-Mind** Acoustic/Neural/SOS workbench.
- **Filterable Bento Grids:** `grid-4`, `grid-3`, `grid-2` adapt cleanly to 2 columns at `<= 1024px` and single-column at `<= 768px`; `.telemetry-strip` stacks vertically below `480px`.

## Elevation & Depth

Depth communicates state through translucent surface contrast steps and charcoal black drop shadows (`rgba(0,0,0,0.4–0.72)`), without neon blur halos.

### Shadow Vocabulary
- **Control Elevation (`--shadow-sm`):** `0 4px 12px rgba(0, 0, 0, 0.4)` paired with subtle inner top edge highlights.
- **Card Elevation (`--shadow-md`):** `0 14px 32px -8px rgba(0, 0, 0, 0.56)` on bento cards and resting floating dock.
- **Stage Elevation (`--shadow-lg`):** `0 28px 60px -14px rgba(0, 0, 0, 0.72)` on hero spotlight bar, interactive acoustic stage, modals, auth cards, and GarageBot drawer.

### Named Rules
**The Flat-Internal-Divider Rule.** Never nest bordered cards inside hero consoles or bento cards (`waveform-monitor` and console metrics use hairline top/bottom horizontal borders instead of nested boxes, and `0` cards use left/top side-tab stripes).

## Shapes

- **Capsule Controls (`9999px`):** Primary/Secondary/Ghost/Danger CTA buttons, floating desktop navbar, hero search command bar, symptom chips, segmented tab pills, filter toggles, service tags, toast alerts, and GarageBot toggle.
- **Bento Containers (`22px`–`28px`):** Cards (`22px`), telemetry stage & auth/modal surfaces (`28px`), inputs/insets (`14px`).
- **Motion:** Exponential deceleration (`cubic-bezier(0.22, 1, 0.36, 1)`), directional arrow glide (`translateX(4px)`), cross-page `@view-transition`, animated SVG waveform spectrum resizing, and progressive GPU `IntersectionObserver` scroll reveals honoring `prefers-reduced-motion`.

## Components

### Buttons (Capsule Pills)
- **Shape:** Full capsule (`border-radius: 9999px`), minimum height `2.8rem` (`2.28rem` `.btn-sm`).
- **Primary (`.btn-primary`):** `#ff7324` fill with `#090b0f` label ink, subtle top rim highlight (`inset 0 1px 0 rgba(255,255,255,0.34)`), smooth `-2px` hover lift + amber arrow slide.
- **Secondary / Ghost / Danger:** `#181d27` elevated steel pill, translucent bordered ghost pill, or `#b91c1c` white-ink SOS pill.

### Spotlight Triage Command Pill (`.triage-command-pill`)
- Unified frosted container holding an inset capsule command bar (`input` + inline `Check Issue ->` capsule button), clickable symptom chips, and dynamic `/api/diagnose` triage readout linking to `/garages?search=...`.

### Scroll-Driven Mechanical Car Cinema (`.cinema-runway`, `static/js/car_cinema.js`) & Workshop Bay (`.bay-visual-frame`)
- Hero showcase powered by a pinned 60fps Canvas + vendored GSAP ScrollTrigger choreography (`static/vendor/gsap/`): on load, the closed coupe (`static/images/hero-car.png`) glides into studio framing first, followed by staggered entrance of the `Unbounded` headline, triage command bar, and primary actions.
- Scrolling smoothly down across `.cinema-story-track` unlatches the hood 40deg with glowing bay detail (`static/images/car-open.png`) and then explodes cleanly along an engineering spine into four isolated, connected-component alpha-matted studio layers (`static/images/layer-shell.png`, `static/images/layer-engine.png`, `static/images/layer-brakes.png`, `static/images/layer-chassis.png`) paired with an interactive assembly inspector dock, 4-stop stage scrubber (`Closed`, `Bay Open`, `Exploded`, `Specs`), and `@media (prefers-reduced-motion: reduce)` static layout support.
- Paired below with the architectural diagnostic workshop bay photograph (`static/images/workshop-bay.png`) inside a `28px` rounded slow-zoom studio frame.

### Service Bento Cards (`.service-link-card`)
- Filterable across `All 12`, `Routine & Care`, `Engine & Braking`, and `Electrical & Climate`, pairing pill icon orbs with directional circular arrows that illuminate amber on hover.

## Do's and Don'ts

### Do:
- **Do** use full capsule `9999px` geometry on all CTAs, pill chips, filter toggles, tags, and search command bars.
- **Do** pair `Unbounded` wide headings with `Manrope` UI copy and `tabular-nums` across prices, CV metrics, Hz frequencies, and km distances.
- **Do** keep Pan-India positioning in all copy, titles, metadata, and footers without anchoring brand copy to any single city.
- **Do** respect `prefers-reduced-motion` and keep elements visible by default before scroll reveal choreography runs.

### Don't:
- **Don't** return to rectangular boxy buttons or tight condensed utilitarian headings.
- **Don't** nest bordered containers inside cards (use hairline dividers instead of boxes inside `.telemetry-stage`).
- **Don't** introduce purple gradients, cyan neons, glow halos, white-on-orange buttons, or `Inter`/`Outfit` fonts.
- **Don't** fabricate synthetic marketplace totals (`500+ Garages` or `50+ Cities`); derive telemetry counts directly from MongoDB.
