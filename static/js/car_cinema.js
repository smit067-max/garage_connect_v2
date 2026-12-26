/**
 * GarageConnect — Scroll-Driven 3D Studio Entrance & Mechanical Exploded View
 * 1) Car glides smoothly into obsidian studio -> staggered Hero Headline & Symptom Bar reveal
 * 2) Sticky high-DPI canvas stays fixed behind scrolling narrative chapters:
 *    Hood opens 40deg mechanically -> explodes smoothly into 4 RGBA-matted systems ->
 *    settles above spec columns. Zero hidden empty scroll voids & zero box seams.
 */
(function () {
    'use strict';

    const runway = document.getElementById('car-cinema');
    const pinStage = document.getElementById('car-cinema-pin');
    const canvas = document.getElementById('car-explosion-canvas');
    if (!runway || !pinStage || !canvas) return;

    const ctx = canvas.getContext('2d');
    const prefersReduced = Boolean(
        window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );

    const ASSET_URLS = window.GARAGE_CINEMA_ASSETS || {
        closed: '/static/images/hero-car.png',
        open: '/static/images/car-open.png',
        shell: '/static/images/layer-shell.png',
        engine: '/static/images/layer-engine.png',
        brakes: '/static/images/layer-brakes.png',
        chassis: '/static/images/layer-chassis.png'
    };

    const SYSTEM_PARTS = {
        shell: {
            title: 'Body Shell, Doors & Cabin',
            est: 'Typical ₹1,400 – ₹4,200',
            desc: 'AC airflow diagnostics, cooling recharge, panel sealing, dent repair, and detailing.',
            search: 'AC Repair'
        },
        engine: {
            title: 'Engine Block & Twin-Turbo Bay',
            est: 'Typical ₹1,800 – ₹7,500',
            desc: 'Misfires, timing belts, oil pressure leaks, overheating fixes, and sound triage.',
            search: 'Engine Repair'
        },
        brakes: {
            title: 'Brakes, Suspension & Alloy Hub',
            est: 'Typical ₹1,200 – ₹4,500',
            desc: 'Squeaking pads, ventilated disc skimming, coilover struts, alignment & tyres.',
            search: 'Brake Repair'
        },
        chassis: {
            title: 'Chassis Frame, Battery & ECU Core',
            est: 'Instant Check / Rescue',
            desc: 'Dead batteries, alternator charging, ABS warning sensors, and undercarriage checks.',
            search: 'Electrical'
        }
    };

    const STOP_TARGETS = {
        closed: 0.0,
        open: 0.28,
        exploded: 0.62,
        specs: 0.96
    };

    const phaseHeroCol = document.querySelector('#cinema-phase-hero .cinema-hero-col');
    const fallbackWrap = document.getElementById('cinema-fallback-wrap');
    const scrollHint = document.getElementById('cinema-scroll-hint');

    const partTitleEl = document.getElementById('part-dock-title');
    const partEstEl = document.getElementById('part-dock-est');
    const partDescEl = document.getElementById('part-dock-desc');
    const partLinkEl = document.getElementById('part-dock-link');
    const partButtons = document.querySelectorAll('.part-tab-pill');
    const stopButtons = document.querySelectorAll('.scrubber-pill');

    const images = {};
    const featheredCache = {};
    const layerHitBoxes = [];
    let activePart = 'brakes';
    let hoverPart = null;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let targetP = 0;
    let currP = 0;
    let entranceP = prefersReduced ? 1 : 0;
    let entranceDone = prefersReduced;
    let timeAcc = 0;
    let lastTimestamp = 0;
    let isVisible = true;
    let rafId = null;

    let pointerNX = 0;
    let pointerNY = 0;
    let smoothPX = 0;
    let smoothPY = 0;

    function clamp01(v) {
        return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    function seg(p, start, end) {
        if (end <= start) return p >= end ? 1 : 0;
        return clamp01((p - start) / (end - start));
    }

    function easeOutExpo(t) {
        return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
    }

    function easeOutCubic(t) {
        return 1 - Math.pow(1 - t, 3);
    }

    function easeInOutCubic(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    // Pre-bake feathered transparent alpha edge mask onto offscreen canvas once per full studio shot
    // so zero rectangular perimeter ever shows over radial background blooms
    function buildFeatheredStudioFrame(key, img) {
        if (!img || featheredCache[key]) return;
        const off = document.createElement('canvas');
        const ow = img.naturalWidth || 1280;
        const oh = img.naturalHeight || 720;
        off.width = ow;
        off.height = oh;
        const octx = off.getContext('2d');

        octx.drawImage(img, 0, 0, ow, oh);
        octx.globalCompositeOperation = 'destination-in';

        octx.save();
        octx.translate(ow * 0.50, oh * 0.52);
        octx.scale(1, oh / ow);
        const rMax = ow * 0.47;
        const rad = octx.createRadialGradient(0, 0, rMax * 0.46, 0, 0, rMax);
        rad.addColorStop(0, 'rgba(0,0,0,1)');
        rad.addColorStop(0.58, 'rgba(0,0,0,0.88)');
        rad.addColorStop(0.84, 'rgba(0,0,0,0.22)');
        rad.addColorStop(1, 'rgba(0,0,0,0)');
        octx.fillStyle = rad;
        octx.beginPath();
        octx.arc(0, 0, rMax * 1.45, 0, Math.PI * 2);
        octx.fill();
        octx.restore();

        featheredCache[key] = off;
    }

    function loadImage(key, src, featherEdges) {
        return new Promise((resolve) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = async () => {
                if (typeof img.decode === 'function') {
                    try { await img.decode(); } catch (_) {}
                }
                images[key] = img;
                if (featherEdges) buildFeatheredStudioFrame(key, img);
                resolve(img);
            };
            img.onerror = () => resolve(null);
            img.src = src;
        });
    }

    function resizeCanvas() {
        const rect = pinStage.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(320, Math.round(rect.width));
        height = Math.max(480, Math.round(rect.height));
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        scheduleDraw();
    }

    function drawStudioVehicle(key, cx, cy, drawW, alpha, rotRad, glowStrength) {
        const frame = featheredCache[key] || images[key];
        if (!frame || alpha <= 0.005) return;
        const aspect = (frame.height || 720) / (frame.width || 1280);
        const drawH = drawW * aspect;

        ctx.save();
        ctx.translate(cx, cy);
        if (rotRad) ctx.rotate(rotRad);
        ctx.globalAlpha = clamp01(alpha);

        // Warm obsidian ground pool beneath car
        const floorGrad = ctx.createRadialGradient(0, drawH * 0.25, drawW * 0.05, 0, drawH * 0.25, drawW * 0.5);
        floorGrad.addColorStop(0, `rgba(255, 115, 36, ${0.14 + glowStrength * 0.16})`);
        floorGrad.addColorStop(0.55, 'rgba(17, 21, 29, 0.16)');
        floorGrad.addColorStop(1, 'rgba(9, 11, 15, 0)');
        ctx.fillStyle = floorGrad;
        ctx.beginPath();
        ctx.ellipse(0, drawH * 0.25, drawW * 0.5, drawH * 0.17, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.drawImage(frame, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
    }

    function drawExplodedPart(key, img, cx, cy, drawW, alpha, isSelected, isHovered) {
        if (!img || alpha <= 0.01) return null;
        const aspect = img.naturalHeight / (img.naturalWidth || 1280);
        const drawH = drawW * aspect;
        const boost = isSelected ? 1.07 : isHovered ? 1.035 : 1.0;
        const finalW = drawW * boost;
        const finalH = drawH * boost;

        ctx.save();
        ctx.globalAlpha = clamp01(alpha);

        // Contact drop shadow on studio deck directly beneath floating assembly
        const shadowY = cy + finalH * 0.34;
        const sGrad = ctx.createRadialGradient(cx, shadowY, 4, cx, shadowY, finalW * 0.38);
        sGrad.addColorStop(0, isSelected ? 'rgba(255, 115, 36, 0.22)' : 'rgba(0, 0, 0, 0.62)');
        sGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
        sGrad.addColorStop(1, 'rgba(9, 11, 15, 0)');
        ctx.fillStyle = sGrad;
        ctx.beginPath();
        ctx.ellipse(cx, shadowY, finalW * 0.38, finalH * 0.13, 0, 0, Math.PI * 2);
        ctx.fill();

        if (isSelected || isHovered) {
            const halo = ctx.createRadialGradient(cx, cy, finalW * 0.08, cx, cy, finalW * 0.48);
            halo.addColorStop(0, isSelected ? 'rgba(255, 115, 36, 0.20)' : 'rgba(255, 115, 36, 0.10)');
            halo.addColorStop(1, 'rgba(255, 115, 36, 0)');
            ctx.fillStyle = halo;
            ctx.beginPath();
            ctx.arc(cx, cy, finalW * 0.48, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.drawImage(img, cx - finalW / 2, cy - finalH / 2, finalW, finalH);
        ctx.restore();

        return {
            key,
            cx,
            cy,
            x: cx - finalW * 0.34,
            y: cy - finalH * 0.34,
            w: finalW * 0.68,
            h: finalH * 0.68
        };
    }

    function renderScene() {
        ctx.clearRect(0, 0, width, height);
        const desktop = width >= 960;
        const p = currP;

        // 1. Ambient Perspective Runway & Volumetric Glow
        const explodePresence = easeInOutCubic(seg(p, 0.24, 0.56)) * (1 - seg(p, 0.85, 1.0) * 0.4);
        const glowX = lerp(desktop ? width * 0.68 : width * 0.5, width * 0.52, easeInOutCubic(seg(p, 0.08, 0.42)));
        const glowY = desktop ? height * 0.54 : height * 0.72;

        const amb = ctx.createRadialGradient(glowX + smoothPX * 24, glowY + smoothPY * 12, 10, glowX, glowY, width * 0.62);
        amb.addColorStop(0, `rgba(255, 115, 36, ${0.11 + explodePresence * 0.08})`);
        amb.addColorStop(0.45, 'rgba(25, 33, 48, 0.14)');
        amb.addColorStop(1, 'rgba(9, 11, 15, 0)');
        ctx.fillStyle = amb;
        ctx.fillRect(0, 0, width, height);

        const vpX = desktop ? lerp(width * 0.68, width * 0.5, easeInOutCubic(seg(p, 0.06, 0.38))) : width * 0.5;
        const horizonY = desktop ? height * 0.58 : height * 0.66;
        ctx.save();
        ctx.lineWidth = 1;
        for (let i = -7; i <= 7; i++) {
            const spread = i * (desktop ? 165 : 95);
            ctx.strokeStyle = i === 0 ? 'rgba(255, 115, 36, 0.12)' : 'rgba(255, 255, 255, 0.032)';
            ctx.beginPath();
            ctx.moveTo(vpX + spread * 0.07, horizonY);
            ctx.lineTo(vpX + spread * 1.38, height);
            ctx.stroke();
        }
        for (let r = 0; r < 6; r++) {
            const rt = r / 6;
            const ry = horizonY + (height - horizonY) * (rt * rt);
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.015 + rt * 0.03})`;
            ctx.beginPath();
            ctx.moveTo(0, ry);
            ctx.lineTo(width, ry);
            ctx.stroke();
        }
        ctx.restore();

        const idleBreath = prefersReduced ? 0 : Math.sin(timeAcc * 1.35) * 3.2;

        // 2. Beat 0 Car Entrance ("First the car glides into frame cleanly")
        const entEased = easeOutExpo(entranceP);
        const enterDX = (1 - entEased) * (desktop ? width * 0.22 : width * 0.18);
        const enterScale = lerp(0.84, 1.0, entEased);
        const enterAlpha = clamp01(entranceP * 1.6);

        // 3. Closed Coupe -> Hood & Doors Open Morph (p = 0.0 -> 0.42)
        const centerMorph = easeInOutCubic(seg(p, 0.08, 0.28));
        const openRatio = easeInOutCubic(seg(p, 0.14, 0.30));
        const explodeFadeOut = 1 - easeInOutCubic(seg(p, 0.34, 0.45));

        if (explodeFadeOut > 0.01) {
            const carXBase = lerp(desktop ? width * 0.69 : width * 0.50, desktop ? width * 0.66 : width * 0.50, centerMorph);
            const carYBase = lerp(desktop ? height * 0.53 : height * 0.77, desktop ? height * 0.53 : height * 0.64, centerMorph);
            const zoomScale = lerp(1.0, 1.06, centerMorph);
            const baseW = (desktop ? Math.min(width * 0.60, 820) : width * 0.88) * enterScale * zoomScale;

            const px = smoothPX * (desktop ? 11 : 4);
            const py = smoothPY * (desktop ? 6 : 2.5) + idleBreath;

            drawStudioVehicle(
                'closed',
                carXBase + enterDX + px,
                carYBase + py,
                baseW,
                enterAlpha * (1 - openRatio) * explodeFadeOut,
                (1 - entEased) * -0.014,
                0
            );

            drawStudioVehicle(
                'open',
                carXBase + enterDX + px,
                carYBase + py,
                baseW,
                enterAlpha * openRatio * explodeFadeOut,
                0,
                openRatio
            );
        }

        // 4. Full Mechanical 4-Layer Axis Explosion (p = 0.34 -> 1.00)
        layerHitBoxes.length = 0;
        const explodeIn = easeOutCubic(seg(p, 0.33, 0.46));
        const sep = easeInOutCubic(seg(p, 0.37, 0.66));
        const specRise = easeInOutCubic(seg(p, 0.78, 0.96));

        if (explodeIn > 0.01) {
            const specsFade = lerp(1.0, 0.85, specRise);
            const explodeGlobalAlpha = explodeIn * specsFade;

            const originX = desktop ? width * 0.64 : width * 0.50;
            const originY = desktop ? height * 0.52 : height * 0.56;

            // Horizontal panoramic explosion spine seated cleanly in middle corridor between top title and bottom dock
            const shellTargetX = desktop ? lerp(originX, width * 0.17, sep) : lerp(originX, width * 0.30, sep);
            const shellTargetY = desktop
                ? lerp(originY, height * 0.51, sep) - specRise * height * 0.22
                : lerp(originY, height * 0.36, sep) - specRise * height * 0.09;

            const engineTargetX = desktop ? lerp(originX, width * 0.40, sep) : lerp(originX, width * 0.70, sep);
            const engineTargetY = desktop
                ? lerp(originY, height * 0.52, sep) - specRise * height * 0.23
                : lerp(originY, height * 0.42, sep) - specRise * height * 0.09;

            const brakesTargetX = desktop ? lerp(originX, width * 0.62, sep) : lerp(originX, width * 0.32, sep);
            const brakesTargetY = desktop
                ? lerp(originY, height * 0.52, sep) - specRise * height * 0.23
                : lerp(originY, height * 0.55, sep) - specRise * height * 0.09;

            const chassisTargetX = desktop ? lerp(originX, width * 0.83, sep) : lerp(originX, width * 0.70, sep);
            const chassisTargetY = desktop
                ? lerp(originY, height * 0.51, sep) - specRise * height * 0.22
                : lerp(originY, height * 0.60, sep) - specRise * height * 0.09;

            if (sep > 0.15) {
                ctx.save();
                ctx.globalAlpha = clamp01((sep - 0.15) * 1.4) * (1 - specRise * 0.6);
                ctx.strokeStyle = 'rgba(255, 115, 36, 0.34)';
                ctx.lineWidth = 1.25;
                ctx.setLineDash([6, 6]);
                ctx.beginPath();
                ctx.moveTo(shellTargetX, shellTargetY);
                ctx.lineTo(engineTargetX, engineTargetY);
                ctx.lineTo(brakesTargetX, brakesTargetY);
                ctx.lineTo(chassisTargetX, chassisTargetY);
                ctx.stroke();
                ctx.setLineDash([]);

                [
                    [shellTargetX, shellTargetY, 'shell'],
                    [engineTargetX, engineTargetY, 'engine'],
                    [brakesTargetX, brakesTargetY, 'brakes'],
                    [chassisTargetX, chassisTargetY, 'chassis']
                ].forEach(([nx, ny, k]) => {
                    const active = (activePart === k || hoverPart === k);
                    ctx.fillStyle = active ? '#ff7324' : 'rgba(244, 246, 249, 0.68)';
                    ctx.beginPath();
                    ctx.arc(nx, ny, active ? 5.5 : 3.5, 0, Math.PI * 2);
                    ctx.fill();
                });
                ctx.restore();
            }

            const baseScale = desktop ? Math.min(width, 1340) : width * 1.18;
            const shrinkForSpecs = lerp(1.0, desktop ? 0.74 : 0.78, specRise);

            const partsOrder = [
                {
                    key: 'chassis',
                    img: images.chassis,
                    x: chassisTargetX + smoothPX * 14,
                    y: chassisTargetY + smoothPY * 6 + idleBreath * 0.5,
                    w: baseScale * lerp(0.43, 0.30, sep) * shrinkForSpecs
                },
                {
                    key: 'brakes',
                    img: images.brakes,
                    x: brakesTargetX + smoothPX * 10,
                    y: brakesTargetY + smoothPY * 5 - idleBreath * 0.4,
                    w: baseScale * lerp(0.35, 0.24, sep) * shrinkForSpecs
                },
                {
                    key: 'engine',
                    img: images.engine,
                    x: engineTargetX + smoothPX * 8,
                    y: engineTargetY + smoothPY * 4 + idleBreath * 0.6,
                    w: baseScale * lerp(0.37, 0.24, sep) * shrinkForSpecs
                },
                {
                    key: 'shell',
                    img: images.shell,
                    x: shellTargetX - smoothPX * 10,
                    y: shellTargetY + smoothPY * 6 - idleBreath * 0.5,
                    w: baseScale * lerp(0.45, 0.295, sep) * shrinkForSpecs
                }
            ];

            partsOrder.forEach((item) => {
                const isSel = activePart === item.key && sep > 0.25 && specRise < 0.7;
                const isHov = hoverPart === item.key && sep > 0.25 && specRise < 0.7;
                const box = drawExplodedPart(
                    item.key,
                    item.img,
                    item.x,
                    item.y,
                    item.w,
                    explodeGlobalAlpha,
                    isSel,
                    isHov
                );
                if (box && sep > 0.25 && specRise < 0.65) {
                    layerHitBoxes.push(box);
                }
            });
        }

        // Update hero entry stagger + scrubber stop indicators
        syncHeroEntryAndChrome(p);
    }

    function syncHeroEntryAndChrome(p) {
        if (!prefersReduced && phaseHeroCol) {
            const heroArrive = easeOutCubic(seg(entranceP, 0.35, 0.96));
            if (!entranceDone || heroArrive < 1) {
                phaseHeroCol.style.opacity = heroArrive.toFixed(3);
                phaseHeroCol.style.transform = `translate3d(0, ${((1 - heroArrive) * 16).toFixed(1)}px, 0)`;
            } else if (phaseHeroCol.style.opacity !== '') {
                phaseHeroCol.style.opacity = '';
                phaseHeroCol.style.transform = '';
            }
        }

        if (scrollHint) {
            const hintAlpha = easeOutCubic(seg(entranceP, 0.48, 0.88)) * (1 - seg(p, 0.02, 0.10));
            scrollHint.style.opacity = clamp01(hintAlpha).toFixed(3);
        }

        const stopName =
            p < 0.16 ? 'closed'
            : p < 0.40 ? 'open'
            : p < 0.82 ? 'exploded'
            : 'specs';
        stopButtons.forEach((btn) => {
            btn.classList.toggle('active', btn.getAttribute('data-stop') === stopName);
        });
    }

    function selectPart(key) {
        if (!SYSTEM_PARTS[key]) return;
        activePart = key;
        const info = SYSTEM_PARTS[key];
        partButtons.forEach((b) => {
            const match = b.getAttribute('data-part') === key;
            b.classList.toggle('active', match);
            b.setAttribute('aria-pressed', match ? 'true' : 'false');
        });
        if (partTitleEl) partTitleEl.textContent = info.title;
        if (partEstEl) partEstEl.textContent = info.est;
        if (partDescEl) partDescEl.textContent = info.desc;
        if (partLinkEl) partLinkEl.href = '/garages?search=' + encodeURIComponent(info.search);
        scheduleDraw();
    }

    function loop(ts) {
        if (!isVisible) {
            rafId = null;
            return;
        }
        const dt = lastTimestamp ? Math.min(0.05, (ts - lastTimestamp) / 1000) : 0.016;
        lastTimestamp = ts;
        timeAcc += dt;

        if (!entranceDone) {
            entranceP = Math.min(1, entranceP + dt * 1.15);
            if (entranceP >= 1) entranceDone = true;
        }

        currP += (targetP - currP) * 0.14;
        if (Math.abs(targetP - currP) < 0.0004) currP = targetP;
        smoothPX += (pointerNX - smoothPX) * 0.08;
        smoothPY += (pointerNY - smoothPY) * 0.08;

        renderScene();

        if (!prefersReduced || !entranceDone || Math.abs(targetP - currP) > 0.0004) {
            rafId = requestAnimationFrame(loop);
        } else {
            rafId = null;
        }
    }

    function scheduleDraw() {
        if (!rafId && isVisible) {
            lastTimestamp = 0;
            rafId = requestAnimationFrame(loop);
        }
    }

    function setupScrollTrigger() {
        if (prefersReduced) {
            stopButtons.forEach((btn) => {
                btn.addEventListener('click', () => {
                    const stopKey = btn.getAttribute('data-stop');
                    targetP = STOP_TARGETS[stopKey] ?? 0;
                    currP = targetP;
                    stopButtons.forEach((b) => b.classList.toggle('active', b === btn));
                    renderScene();
                });
            });
            return;
        }

        if (window.gsap && window.ScrollTrigger) {
            window.gsap.registerPlugin(window.ScrollTrigger);
            window.ScrollTrigger.create({
                trigger: runway,
                start: 'top top',
                end: () => '+=' + Math.max(1, runway.offsetHeight - window.innerHeight),
                scrub: true,
                onUpdate: (self) => {
                    targetP = clamp01(self.progress);
                    scheduleDraw();
                }
            });
        } else {
            const onScroll = () => {
                const rect = runway.getBoundingClientRect();
                const maxDist = Math.max(1, runway.offsetHeight - window.innerHeight);
                targetP = clamp01(-rect.top / maxDist);
                scheduleDraw();
            };
            window.addEventListener('scroll', onScroll, { passive: true });
        }

        stopButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const stopKey = btn.getAttribute('data-stop');
                const phaseMap = {
                    closed: 'cinema-phase-hero',
                    open: 'cinema-phase-open',
                    exploded: 'cinema-phase-exploded',
                    specs: 'cinema-phase-specs'
                };
                const targetEl = document.getElementById(phaseMap[stopKey]);
                if (stopKey === 'closed') {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                } else if (targetEl) {
                    const offsetAdjust = stopKey === 'exploded' ? -window.innerHeight * 0.03 : 0;
                    const elTop = targetEl.getBoundingClientRect().top + window.scrollY + offsetAdjust;
                    window.scrollTo({ top: Math.max(0, elTop), behavior: 'smooth' });
                } else {
                    const p = STOP_TARGETS[stopKey] ?? 0;
                    const maxDist = Math.max(1, runway.offsetHeight - window.innerHeight);
                    const topY = runway.getBoundingClientRect().top + window.scrollY + maxDist * p;
                    window.scrollTo({ top: topY, behavior: 'smooth' });
                }
            });
        });
    }

    pinStage.addEventListener('pointermove', (e) => {
        const rect = pinStage.getBoundingClientRect();
        pointerNX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerNY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        let hit = null;
        for (let i = layerHitBoxes.length - 1; i >= 0; i--) {
            const b = layerHitBoxes[i];
            if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
                hit = b.key;
                break;
            }
        }
        if (hit !== hoverPart) {
            hoverPart = hit;
            pinStage.style.cursor = hit ? 'pointer' : '';
            scheduleDraw();
        }
    });

    pinStage.addEventListener('pointerleave', () => {
        pointerNX = 0;
        pointerNY = 0;
        hoverPart = null;
        pinStage.style.cursor = '';
    });

    canvas.addEventListener('click', (e) => {
        if (!layerHitBoxes.length) return;
        const rect = pinStage.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        for (let i = layerHitBoxes.length - 1; i >= 0; i--) {
            const b = layerHitBoxes[i];
            if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
                selectPart(b.key);
                break;
            }
        }
    });

    partButtons.forEach((btn) => {
        btn.addEventListener('click', () => selectPart(btn.getAttribute('data-part')));
    });

    document.getElementById('part-dock-sound-btn')?.addEventListener('click', () => {
        const win = document.getElementById('chatbot-window');
        const toggle = document.getElementById('chatbot-toggle');
        if (win && !win.classList.contains('open') && toggle) toggle.click();
        setTimeout(() => {
            const brainBtn = document.getElementById('gb-brain-btn');
            const drawer = document.getElementById('gb-brain-drawer');
            if (brainBtn && drawer && !drawer.classList.contains('open')) brainBtn.click();
        }, 140);
    });

    document.getElementById('specs-diagnose-btn')?.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
        setTimeout(() => {
            document.getElementById('hero-symptom-input')?.focus();
        }, 450);
    });

    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            isVisible = entries[0].isIntersecting;
            if (isVisible) scheduleDraw();
            else if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
        }, { threshold: 0.01 }).observe(runway);
    }

    window.addEventListener('resize', resizeCanvas, { passive: true });

    Promise.all([
        loadImage('closed', ASSET_URLS.closed, true),
        loadImage('open', ASSET_URLS.open, true),
        loadImage('shell', ASSET_URLS.shell, false),
        loadImage('engine', ASSET_URLS.engine, false),
        loadImage('brakes', ASSET_URLS.brakes, false),
        loadImage('chassis', ASSET_URLS.chassis, false)
    ]).then(() => {
        // Remove DOM fallback cleanly once high-DPI canvas owns the raster (zero buried-raster warning)
        if (fallbackWrap && images.closed) {
            fallbackWrap.remove();
        }
        renderScene();
    });

    resizeCanvas();
    setupScrollTrigger();
    selectPart('brakes');
    if (!prefersReduced) {
        scheduleDraw();
    } else {
        targetP = 0.62;
        currP = 0.62;
        renderScene();
    }
})();
