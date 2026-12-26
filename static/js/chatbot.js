/**
 * GarageBot (Hermes Auto-Mind) — Next-Level Multimodal Car Repair Agent
 * Features:
 * - Persistent 3-Tier Memory (Session chat, Vehicle/Location profile, Learned Skills)
 * - Car Sound Acoustic ML Fault Predictor (Live Mic Record + Audio Upload + Sound Fault Lab)
 * - Offline-Resilient Self-Improving Neural ML Brain with Live Feedback Training
 * - Proactive Location-Aware Trouble Co-Pilot & In-Chat 1-Click SOS Dispatch
 * - Image Visual Telemetry Inspector
 */

(function() {
    'use strict';

    const SERVICES = [
        'Oil Change', 'Brake Repair', 'Battery Replacement', 'AC Repair',
        'Engine Repair', 'Clutch Repair', 'Suspension Repair', 'Electrical Repair',
        'Tyre Replacement', 'Body Repair', 'Transmission Repair', 'Radiator Repair'
    ];

    const SOUND_PRESETS = [
        { slug: 'brake_squeal', label: '🛞 Brake Squeal' },
        { slug: 'engine_knock', label: '⚙️ Engine Knock' },
        { slug: 'starter_click', label: '🔋 Battery Click' },
        { slug: 'belt_chirp', label: '⚡ Belt Chirp' },
        { slug: 'ac_rattle', label: '❄️ AC Rattle' },
        { slug: 'coolant_hiss', label: '💨 Coolant Hiss' },
        { slug: 'suspension_clunk', label: '🔧 Suspension Hum' },
        { slug: 'clutch_grind', label: '⚙️ Clutch Grind' }
    ];

    const QUICK_ACTIONS = [
        { icon: '🔧', label: 'Engine Noise', prompt: 'My car engine is making a strange knocking noise and vibrating.' },
        { icon: '🛞', label: 'Brake Squeal', prompt: 'My car brakes are squeaking loudly when stopping. Is it safe?' },
        { icon: '❄️', label: 'AC Hot Air', prompt: 'My car AC is blowing hot air and not cooling.' },
        { icon: '🔋', label: "Won't Start", prompt: "My car won't start, starter clicks when I turn the key." },
        { icon: '🎙️', label: 'Diagnose Sound', type: 'sound' },
        { icon: '🆘', label: 'Find Garage Now', type: 'sos' }
    ];

    // Persistent client session ID
    const SESSION_KEY = 'garagebot_hermes_session_id';
    let sessionId = localStorage.getItem(SESSION_KEY);
    if (!sessionId) {
        sessionId = 'gc_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9);
        localStorage.setItem(SESSION_KEY, sessionId);
    }

    // Widget state
    let isOpen = false;
    let isLoading = false;
    let isExpanded = false;
    let activeDrawer = null; // 'memory' | 'brain' | null
    let sessionLoaded = false;

    let selectedImage = null;
    let selectedImageBase64 = null;
    let selectedImageCues = null;

    let userLocation = null; // { lat, lng }
    let memoryState = { vehicle: {}, location: {}, past_issues: [] };
    let brainStats = null;
    let lastDiagnosedProblem = '';
    let lastDiagnosedService = '';

    // Recording state
    let mediaRecorder = null;
    let recordedChunks = [];
    let recordingStream = null;
    let recordingTimer = null;
    let recordingSeconds = 0;

    document.addEventListener('DOMContentLoaded', init);

    function init() {
        createChatWidget();
        bindEvents();
        // Prefetch brain stats & memory quietly so badge shows real version
        hydrateSessionFromServer(false);
    }

    function createChatWidget() {
        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'chatbot-toggle';
        toggleBtn.id = 'chatbot-toggle';
        toggleBtn.innerHTML = '🤖';
        toggleBtn.title = 'GarageBot (Hermes Auto-Mind)';
        document.body.appendChild(toggleBtn);

        const chatWindow = document.createElement('div');
        chatWindow.className = 'chatbot-window';
        chatWindow.id = 'chatbot-window';
        chatWindow.innerHTML = `
            <div class="chatbot-header">
                <div class="chatbot-header-info">
                    <div class="chatbot-avatar">🤖</div>
                    <div class="chatbot-header-text">
                        <h4>GarageBot <span class="brain-version-pill" id="gb-brain-pill">Brain v1</span></h4>
                        <span class="status-line" id="gb-status-line">● Hermes Auto-Mind • Memory & Sound AI</span>
                    </div>
                </div>
                <div class="chatbot-header-actions">
                    <button class="header-icon-btn" id="gb-gps-btn" title="Share GPS location for nearest garages"><i class="fas fa-location-crosshairs"></i></button>
                    <button class="header-icon-btn" id="gb-memory-btn" title="Vehicle & Diagnostic Memory"><i class="fas fa-memory"></i></button>
                    <button class="header-icon-btn" id="gb-brain-btn" title="Self-Learning Brain & Sound Lab"><i class="fas fa-brain"></i></button>
                    <button class="header-icon-btn" id="gb-newchat-btn" title="Start New Chat Session"><i class="fas fa-rotate-right"></i></button>
                    <button class="header-icon-btn" id="gb-expand-btn" title="Expand / Compact"><i class="fas fa-up-right-and-down-left-from-center"></i></button>
                    <button class="header-icon-btn" id="chatbot-close" title="Close"><i class="fas fa-times"></i></button>
                </div>
            </div>

            <!-- Main Chat Messages -->
            <div class="chatbot-messages" id="chatbot-messages"></div>

            <!-- Memory Drawer -->
            <div class="chatbot-drawer" id="gb-memory-drawer">
                <div class="drawer-card">
                    <h5><span>🚗 Remembered Vehicle Profile</span><button class="drawer-btn secondary" id="gb-mem-close">Back to Chat</button></h5>
                    <div class="drawer-grid">
                        <input class="drawer-input" id="mem-make" placeholder="Make (e.g. Maruti)">
                        <input class="drawer-input" id="mem-model" placeholder="Model (e.g. Swift)">
                        <input class="drawer-input" id="mem-year" placeholder="Year (e.g. 2021)">
                        <input class="drawer-input" id="mem-fuel" placeholder="Fuel (Petrol/Diesel)">
                        <input class="drawer-input" id="mem-reg" placeholder="Reg (MH30...)">
                        <input class="drawer-input" id="mem-city" placeholder="City (e.g. Mumbai, Delhi)">
                    </div>
                    <div style="display:flex; gap:8px; margin-top:10px;">
                        <button class="drawer-btn" id="gb-mem-save">Save Memory</button>
                        <button class="drawer-btn danger" id="gb-mem-wipe">Wipe Memory</button>
                    </div>
                </div>
                <div class="drawer-card">
                    <h5>🕒 Diagnostic Memory Timeline</h5>
                    <div id="gb-mem-history" style="font-size:0.76rem; color:#94a3b8;">No saved diagnostic history yet.</div>
                </div>
            </div>

            <!-- Brain & Sound Lab Drawer -->
            <div class="chatbot-drawer" id="gb-brain-drawer">
                <div class="drawer-card">
                    <h5><span>🧠 Self-Improving ML / Neural Core</span><button class="drawer-btn secondary" id="gb-brain-close">Back to Chat</button></h5>
                    <div class="stat-tiles" id="gb-brain-tiles"></div>
                    <div style="display:flex; gap:8px; margin-top:10px;">
                        <button class="drawer-btn" id="gb-retrain-btn">⚡ Evolve / Retrain Brain</button>
                    </div>
                </div>
                <div class="drawer-card">
                    <h5>🔊 Car Sound Fault Lab (Hear & Diagnose Live)</h5>
                    <p style="font-size:0.74rem; color:#94a3b8; margin:0 0 8px;">Click any preset below to play its real acoustic fault waveform and run our DSP + Neural Acoustic Classifier live:</p>
                    <div class="sound-preset-grid" id="gb-sound-presets"></div>
                </div>
                <div class="drawer-card">
                    <h5>📚 Crystallized Hermes Skills</h5>
                    <div id="gb-skills-list" style="font-size:0.74rem; color:#94a3b8;">Loading skills...</div>
                </div>
            </div>

            <!-- Live Mic Recording Bar -->
            <div class="chatbot-recording-bar" id="chatbot-recording-bar">
                <div class="rec-status">
                    <span class="rec-dot"></span>
                    <span id="rec-timer">Recording car sound... 0s</span>
                </div>
                <div style="display:flex; gap:6px;">
                    <button class="drawer-btn" id="rec-stop-btn">⏹ Stop & Diagnose</button>
                    <button class="drawer-btn secondary" id="rec-cancel-btn">Cancel</button>
                </div>
            </div>

            <!-- Image Preview -->
            <div class="chatbot-img-preview" id="chatbot-img-preview">
                <img id="preview-thumb" src="" alt="preview">
                <span id="preview-name">image.jpg</span>
                <button class="remove-img" id="remove-img" title="Remove image"><i class="fas fa-times-circle"></i></button>
            </div>

            <!-- Multimodal Input Bar -->
            <div class="chatbot-input-area">
                <input type="file" id="chatbot-file-input" accept="image/*" style="display:none;">
                <input type="file" id="chatbot-audio-input" accept="audio/*,.wav,.mp3,.webm,.ogg,.m4a" style="display:none;">
                <button class="chatbot-tool-btn" id="chatbot-img-btn" title="Upload car photo"><i class="fas fa-camera"></i></button>
                <button class="chatbot-tool-btn" id="chatbot-mic-btn" title="Record live car sound"><i class="fas fa-microphone"></i></button>
                <button class="chatbot-tool-btn" id="chatbot-audio-btn" title="Upload audio clip"><i class="fas fa-file-audio"></i></button>
                <input type="text" id="chatbot-input" placeholder="Describe issue, 'stuck near me', or record sound..." autocomplete="off">
                <button class="chatbot-send-btn" id="chatbot-send-btn" title="Send"><i class="fas fa-paper-plane"></i></button>
            </div>
        `;
        document.body.appendChild(chatWindow);
    }

    function bindEvents() {
        document.getElementById('chatbot-toggle').addEventListener('click', toggleChat);
        document.getElementById('chatbot-close').addEventListener('click', toggleChat);
        document.getElementById('gb-expand-btn').addEventListener('click', toggleExpand);
        document.getElementById('gb-gps-btn').addEventListener('click', () => requestGpsLocation(true));
        document.getElementById('gb-memory-btn').addEventListener('click', () => switchDrawer(activeDrawer === 'memory' ? null : 'memory'));
        document.getElementById('gb-brain-btn').addEventListener('click', () => switchDrawer(activeDrawer === 'brain' ? null : 'brain'));
        document.getElementById('gb-mem-close').addEventListener('click', () => switchDrawer(null));
        document.getElementById('gb-brain-close').addEventListener('click', () => switchDrawer(null));
        document.getElementById('gb-newchat-btn').addEventListener('click', resetChatSession);

        document.getElementById('gb-mem-save').addEventListener('click', saveMemoryProfile);
        document.getElementById('gb-mem-wipe').addEventListener('click', wipeAllMemory);
        document.getElementById('gb-retrain-btn').addEventListener('click', forceRetrainBrain);

        document.getElementById('chatbot-send-btn').addEventListener('click', sendMessage);
        document.getElementById('chatbot-input').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
            }
        });

        // Photo
        document.getElementById('chatbot-img-btn').addEventListener('click', () => document.getElementById('chatbot-file-input').click());
        document.getElementById('chatbot-file-input').addEventListener('change', handleImageSelect);
        document.getElementById('remove-img').addEventListener('click', clearImage);

        // Sound mic & audio file
        document.getElementById('chatbot-mic-btn').addEventListener('click', toggleMicRecording);
        document.getElementById('rec-stop-btn').addEventListener('click', () => stopMicRecording(true));
        document.getElementById('rec-cancel-btn').addEventListener('click', () => stopMicRecording(false));
        document.getElementById('chatbot-audio-btn').addEventListener('click', () => document.getElementById('chatbot-audio-input').click());
        document.getElementById('chatbot-audio-input').addEventListener('change', handleAudioFileSelect);

        // Render Sound Lab preset buttons
        const presetBox = document.getElementById('gb-sound-presets');
        SOUND_PRESETS.forEach(p => {
            const btn = document.createElement('button');
            btn.className = 'sound-preset-btn';
            btn.textContent = p.label;
            btn.addEventListener('click', () => runDemoSoundDiagnosis(p.slug, p.label));
            presetBox.appendChild(btn);
        });
    }

    function toggleChat() {
        isOpen = !isOpen;
        const win = document.getElementById('chatbot-window');
        const toggle = document.getElementById('chatbot-toggle');

        if (isOpen) {
            win.classList.add('open');
            toggle.classList.add('active');
            toggle.innerHTML = '✕';
            if (!sessionLoaded) {
                hydrateSessionFromServer(true);
            }
            setTimeout(() => document.getElementById('chatbot-input').focus(), 250);
        } else {
            win.classList.remove('open');
            toggle.classList.remove('active');
            toggle.innerHTML = '🤖';
        }
    }

    function toggleExpand() {
        isExpanded = !isExpanded;
        document.getElementById('chatbot-window').classList.toggle('expanded', isExpanded);
    }

    function switchDrawer(drawerName) {
        activeDrawer = drawerName;
        const msgs = document.getElementById('chatbot-messages');
        const memDrawer = document.getElementById('gb-memory-drawer');
        const brainDrawer = document.getElementById('gb-brain-drawer');

        document.getElementById('gb-memory-btn').classList.toggle('active', drawerName === 'memory');
        document.getElementById('gb-brain-btn').classList.toggle('active', drawerName === 'brain');

        memDrawer.classList.toggle('open', drawerName === 'memory');
        brainDrawer.classList.toggle('open', drawerName === 'brain');
        msgs.style.display = drawerName ? 'none' : 'flex';

        if (drawerName === 'memory') renderMemoryDrawer();
        if (drawerName === 'brain') loadBrainDrawer();
    }

    async function hydrateSessionFromServer(renderMessages) {
        try {
            const res = await fetch(`/api/chatbot/memory?session_id=${encodeURIComponent(sessionId)}`);
            if (!res.ok) return;
            const data = await res.json();
            if (data.memory) {
                memoryState = data.memory;
                if (memoryState.location && memoryState.location.lat && memoryState.location.lng && !userLocation) {
                    userLocation = { lat: memoryState.location.lat, lng: memoryState.location.lng };
                    updateGpsButtonUi(true);
                }
            }
            if (data.brain_stats) {
                updateBrainBadge(data.brain_stats);
            }
            if (renderMessages) {
                sessionLoaded = true;
                const container = document.getElementById('chatbot-messages');
                container.innerHTML = '';
                const history = data.messages || [];
                if (history.length === 0) {
                    showWelcomeMessage();
                } else {
                    history.forEach(m => {
                        if (m.role === 'user') {
                            lastDiagnosedProblem = m.text || lastDiagnosedProblem;
                            addUserMessage(m.text, null, m.hasSound ? '🔊 Car sound clip' : null);
                        } else {
                            if (m.diagnosis && m.diagnosis.service) {
                                lastDiagnosedService = m.diagnosis.service;
                            }
                            renderBotPayload({
                                response: m.text,
                                diagnosis: m.diagnosis,
                                sound_telemetry: m.sound_telemetry,
                                sound_features: m.sound_features,
                                tools_trace: m.tools_trace,
                                garages: m.garages
                            });
                        }
                    });
                }
            }
        } catch (err) {
            if (renderMessages && document.getElementById('chatbot-messages').children.length === 0) {
                sessionLoaded = true;
                showWelcomeMessage();
            }
        }
    }

    function showWelcomeMessage() {
        const messagesDiv = document.getElementById('chatbot-messages');
        const v = memoryState.vehicle || {};
        const carStr = [v.year, v.make, v.model].filter(Boolean).join(' ');

        const welcome = document.createElement('div');
        welcome.className = 'welcome-msg';
        welcome.innerHTML = `
            <h4>👋 GarageBot • Hermes Auto-Mind</h4>
            <p>${carStr ? `Welcome back! Driving <strong>${escapeHtml(carStr)}</strong>.` : 'Self-improving car diagnostic AI with Sound Analysis, Memory & Live Rescue.'}</p>
        `;
        messagesDiv.appendChild(welcome);

        renderBotPayload({
            response: "Hello! I'm **GarageBot** 🤖 — powered by a **self-improving ML/Neural engine**, **car sound acoustic analyzer**, and **persistent vehicle memory**.\n\n• 🎙️ **Record or upload car sounds** (engine knock, brake squeal, starter clicks)\n• 📷 **Upload photos** of warning lights, leaks, or tyre damage\n• 📍 **Stuck or in trouble?** Tell me and I'll find the **nearest open garage** with instant SOS!",
            isWelcome: true
        });

        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'chatbot-quick-actions';
        QUICK_ACTIONS.forEach(action => {
            const btn = document.createElement('button');
            btn.className = 'quick-action-btn' + (action.type === 'sound' ? ' sound-btn' : action.type === 'sos' ? ' sos-btn' : '');
            btn.textContent = `${action.icon} ${action.label}`;
            btn.addEventListener('click', () => {
                if (action.type === 'sound') {
                    switchDrawer('brain');
                } else if (action.type === 'sos') {
                    triggerEmergencyLocateAndFind();
                } else {
                    document.getElementById('chatbot-input').value = action.prompt;
                    sendMessage();
                }
            });
            actionsDiv.appendChild(btn);
        });
        messagesDiv.appendChild(actionsDiv);
        scrollToBottom();
    }

    // ----------------- GPS & EMERGENCY RESCUE -----------------
    function updateGpsButtonUi(hasLoc) {
        const btn = document.getElementById('gb-gps-btn');
        if (btn) btn.classList.toggle('gps-ok', hasLoc);
    }

    function requestGpsLocation(announce = false) {
        return new Promise((resolve) => {
            if (!navigator.geolocation) {
                if (announce) {
                    addBotSimple("📍 Browser GPS isn't supported here — using default India regional fallback coordinates. Tap SOS Map to pinpoint your exact location.");
                    userLocation = { lat: 19.9104, lng: 77.5686 };
                    updateGpsButtonUi(true);
                }
                resolve(userLocation);
                return;
            }
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    userLocation = { lat: pos.coords.latitude, lng: pos.coords.longitude };
                    updateGpsButtonUi(true);
                    if (announce) {
                        addBotSimple(`📍 **GPS Locked** (${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}). Checking nearest garages for you...`);
                        document.getElementById('chatbot-input').value = 'Find nearest garage near me right now';
                        sendMessage();
                    }
                    resolve(userLocation);
                },
                () => {
                    // Fallback to regional service hub coordinates if GPS denied
                    if (announce) {
                        userLocation = { lat: 19.9104, lng: 77.5686 };
                        updateGpsButtonUi(true);
                        addBotSimple("📍 Location permission wasn't granted — using fallback map coordinates so you can still preview nearby verified garages.");
                        document.getElementById('chatbot-input').value = 'Find nearest garage near me';
                        sendMessage();
                    }
                    resolve(userLocation);
                },
                { enableHighAccuracy: true, timeout: 6000 }
            );
        });
    }

    async function triggerEmergencyLocateAndFind() {
        switchDrawer(null);
        await requestGpsLocation(false);
        if (!userLocation) {
            userLocation = { lat: 19.9104, lng: 77.5686 };
            updateGpsButtonUi(true);
        }
        document.getElementById('chatbot-input').value = lastDiagnosedService
            ? `I am in trouble! Find nearby garage for ${lastDiagnosedService}`
            : 'I am stuck and need an urgent nearby garage!';
        sendMessage();
    }

    // ----------------- CAR SOUND ANALYZER (MIC + FILE + LAB) -----------------
    async function toggleMicRecording() {
        if (mediaRecorder && mediaRecorder.state === 'recording') {
            stopMicRecording(true);
            return;
        }
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            addBotSimple("⚠️ Microphone capture isn't available in this browser context. Try **🎵 Upload Audio** or open **🧠 Sound Lab** to test acoustic AI!");
            return;
        }
        try {
            recordingStream = await navigator.mediaDevices.getUserMedia({ audio: true });
            recordedChunks = [];
            mediaRecorder = new MediaRecorder(recordingStream);
            mediaRecorder.ondataavailable = (e) => { if (e.data.size > 0) recordedChunks.push(e.data); };
            mediaRecorder.start();

            recordingSeconds = 0;
            document.getElementById('rec-timer').textContent = 'Recording car sound... 0s';
            document.getElementById('chatbot-recording-bar').classList.add('show');
            document.getElementById('chatbot-mic-btn').classList.add('recording');

            recordingTimer = setInterval(() => {
                recordingSeconds += 1;
                document.getElementById('rec-timer').textContent = `Recording car sound... ${recordingSeconds}s (max 8s)`;
                if (recordingSeconds >= 8) stopMicRecording(true);
            }, 1000);
        } catch (err) {
            addBotSimple("⚠️ Microphone permission denied. You can upload an audio clip (🎵) or test fault sounds in **🧠 Brain → Sound Lab**.");
        }
    }

    function stopMicRecording(submit) {
        clearInterval(recordingTimer);
        document.getElementById('chatbot-recording-bar').classList.remove('show');
        document.getElementById('chatbot-mic-btn').classList.remove('recording');

        if (!mediaRecorder) return;
        const recorder = mediaRecorder;
        mediaRecorder = null;

        recorder.onstop = async () => {
            if (recordingStream) {
                recordingStream.getTracks().forEach(t => t.stop());
                recordingStream = null;
            }
            if (!submit || recordedChunks.length === 0) return;
            const blob = new Blob(recordedChunks, { type: recorder.mimeType || 'audio/webm' });
            await processAndAnalyzeAudioBlob(blob, `Mic recording (${recordingSeconds}s)`);
        };
        if (recorder.state !== 'inactive') recorder.stop();
    }

    async function handleAudioFileSelect(e) {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        if (file.size > 15 * 1024 * 1024) {
            alert('Audio file too large (max 15MB).');
            return;
        }
        await processAndAnalyzeAudioBlob(file, file.name);
    }

    async function runDemoSoundDiagnosis(slug, label) {
        switchDrawer(null);
        try {
            const resp = await fetch(`/api/chatbot/demo-sound/${encodeURIComponent(slug)}`);
            if (!resp.ok) throw new Error('Could not generate test sound');
            const wavBlob = await resp.blob();
            // Play audible preview in browser
            const playUrl = URL.createObjectURL(wavBlob);
            const audioEl = new Audio(playUrl);
            audioEl.onended = () => URL.revokeObjectURL(playUrl);
            audioEl.play().catch(() => {});

            await sendWavBlobToBackend(wavBlob, `Tested sound sample: ${label}`);
        } catch (err) {
            addBotSimple('⚠️ Could not run sound lab sample: ' + err.message);
        }
    }

    async function processAndAnalyzeAudioBlob(blob, displayLabel) {
        switchDrawer(null);
        try {
            const wavBlob = await convertAnyAudioTo16kWav(blob);
            await sendWavBlobToBackend(wavBlob, displayLabel);
        } catch (err) {
            // Direct fallback if user uploaded a native WAV file that AudioContext couldn't decode
            if (blob.type === 'audio/wav' || (displayLabel && displayLabel.toLowerCase().endsWith('.wav'))) {
                await sendWavBlobToBackend(blob, displayLabel);
            } else {
                addBotSimple('⚠️ Could not decode audio file: ' + err.message);
            }
        }
    }

    async function convertAnyAudioTo16kWav(blob) {
        // Decode any browser-supported format (WAV/MP3/WebM/OGG/M4A) using Web Audio API -> clean 16kHz PCM WAV
        const arrayBuf = await blob.arrayBuffer();
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        try {
            const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
            const targetRate = 16000;
            const targetLength = Math.max(1, Math.floor(decoded.duration * targetRate));
            const offline = new OfflineAudioContext(1, targetLength, targetRate);
            const src = offline.createBufferSource();
            src.buffer = decoded;
            src.connect(offline.destination);
            src.start(0);
            const rendered = await offline.startRendering();
            return encodeAudioBufferToWavBlob(rendered);
        } finally {
            ctx.close().catch(() => {});
        }
    }

    function encodeAudioBufferToWavBlob(audioBuffer) {
        const samples = audioBuffer.getChannelData(0);
        const buffer = new ArrayBuffer(44 + samples.length * 2);
        const view = new DataView(buffer);

        const writeStr = (offset, str) => {
            for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
        };
        writeStr(0, 'RIFF');
        view.setUint32(4, 36 + samples.length * 2, true);
        writeStr(8, 'WAVE');
        writeStr(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, audioBuffer.sampleRate, true);
        view.setUint32(28, audioBuffer.sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeStr(36, 'data');
        view.setUint32(40, samples.length * 2, true);

        let offset = 44;
        for (let i = 0; i < samples.length; i++, offset += 2) {
            const s = Math.max(-1, Math.min(1, samples[i]));
            view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
        }
        return new Blob([view], { type: 'audio/wav' });
    }

    async function sendWavBlobToBackend(wavBlob, displayLabel) {
        if (isLoading) return;
        addUserMessage(displayLabel, null, '🔊 Acoustic waveform uploaded');
        lastDiagnosedProblem = displayLabel;

        isLoading = true;
        document.getElementById('chatbot-send-btn').disabled = true;
        showTyping();

        try {
            const fd = new FormData();
            fd.append('audio', wavBlob, 'car_sound.wav');
            fd.append('session_id', sessionId);
            fd.append('message', displayLabel);
            if (userLocation) {
                fd.append('lat', String(userLocation.lat));
                fd.append('lng', String(userLocation.lng));
            }

            const resp = await fetch('/api/chatbot/analyze-sound', { method: 'POST', body: fd });
            const data = await resp.json();
            hideTyping();

            if (data.error) {
                addBotSimple('⚠️ ' + data.error);
            } else {
                handleAgentSuccessPayload(data, displayLabel);
            }
        } catch (err) {
            hideTyping();
            addBotSimple('⚠️ Could not reach acoustic analyzer.');
        } finally {
            isLoading = false;
            document.getElementById('chatbot-send-btn').disabled = false;
        }
    }

    // ----------------- SEND TEXT / IMAGE MESSAGE -----------------
    async function sendMessage() {
        if (isLoading) return;
        switchDrawer(null);

        const input = document.getElementById('chatbot-input');
        const rawText = input.value.trim();
        if (!rawText && !selectedImageBase64) return;

        const textToSend = rawText || 'Please inspect this car photo and diagnose the problem.';
        lastDiagnosedProblem = textToSend;

        // If user says emergency/nearby keywords and we don't have GPS yet, try quick GPS
        const lower = textToSend.toLowerCase();
        if (!userLocation && (lower.includes('near') || lower.includes('stuck') || lower.includes('sos') || lower.includes('highway'))) {
            await requestGpsLocation(false);
        }

        const previewObjUrl = selectedImage ? URL.createObjectURL(selectedImage) : null;
        addUserMessage(rawText, previewObjUrl);
        if (previewObjUrl) setTimeout(() => URL.revokeObjectURL(previewObjUrl), 5000);

        const imgPayload = selectedImageBase64;
        const imgCuesPayload = selectedImageCues;
        input.value = '';

        isLoading = true;
        document.getElementById('chatbot-send-btn').disabled = true;
        showTyping();

        try {
            const resp = await fetch('/api/chatbot', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_id: sessionId,
                    message: textToSend,
                    image: imgPayload || null,
                    image_cues: imgCuesPayload || null,
                    location: userLocation || null
                })
            });
            const data = await resp.json();
            hideTyping();

            if (data.error) {
                addBotSimple('⚠️ ' + data.error);
            } else {
                // Only clear staged image after successful processing
                clearImage();
                handleAgentSuccessPayload(data, textToSend);
            }
        } catch (err) {
            hideTyping();
            addBotSimple('⚠️ Unable to reach GarageConnect server. Please verify the app is running.');
        } finally {
            isLoading = false;
            document.getElementById('chatbot-send-btn').disabled = false;
            input.focus();
        }
    }

    function handleAgentSuccessPayload(data, sourceProblemText) {
        if (data.memory) memoryState = data.memory;
        if (data.brain_stats) updateBrainBadge(data.brain_stats);
        if (data.diagnosis && data.diagnosis.service) {
            lastDiagnosedService = data.diagnosis.service;
        }
        renderBotPayload({
            ...data,
            sourceProblemText: sourceProblemText,
            sound_telemetry: data.sound_result ? data.sound_result.telemetry : null,
            sound_features: data.sound_result ? data.sound_result.features : null
        });
    }

    // ----------------- RENDER MESSAGES, TRACE, GARAGES & FEEDBACK -----------------
    function addUserMessage(text, imageUrl = null, audioTag = null) {
        const messagesDiv = document.getElementById('chatbot-messages');
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-msg user';

        let content = '';
        if (imageUrl) content += `<img src="${imageUrl}" class="chat-msg-image" alt="Uploaded photo">`;
        if (audioTag) content += `<p><strong>${escapeHtml(audioTag)}</strong></p>`;
        if (text) content += `<p>${escapeHtml(text)}</p>`;

        msgDiv.innerHTML = `
            <div class="chat-msg-avatar"><i class="fas fa-user"></i></div>
            <div class="chat-msg-bubble">
                ${content}
                <span class="chat-msg-time">${getTime()}</span>
            </div>
        `;
        messagesDiv.appendChild(msgDiv);
        scrollToBottom();
    }

    function addBotSimple(text) {
        renderBotPayload({ response: text });
    }

    function renderBotPayload(payload) {
        const messagesDiv = document.getElementById('chatbot-messages');
        const msgDiv = document.createElement('div');
        msgDiv.className = 'chat-msg bot';

        let formatted = escapeHtml(payload.response || '')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>')
            .replace(/• /g, '&bull; ');

        const bubble = document.createElement('div');
        bubble.className = 'chat-msg-bubble';
        bubble.innerHTML = `<p>${formatted}</p>`;

        // Sound Spectrum Telemetry Card
        if (payload.sound_telemetry) {
            const tel = payload.sound_telemetry;
            const barsHtml = (tel.waveform_bars || []).map(v =>
                `<span style="height:${Math.max(12, Math.round(v * 100))}%"></span>`
            ).join('');
            const soundCard = document.createElement('div');
            soundCard.className = 'sound-telemetry-card';
            soundCard.innerHTML = `
                <div class="sound-telemetry-header">
                    <span>📊 Acoustic DSP Telemetry</span>
                    <span>${escapeHtml(String(tel.duration_sec))}s</span>
                </div>
                <div class="waveform-bars">${barsHtml}</div>
                <div class="sound-meta-row">
                    <span>Peak: <strong>${escapeHtml(String(tel.dominant_freq_hz))} Hz</strong></span>
                    <span>Centroid: <strong>${escapeHtml(String(tel.spectral_centroid_hz))} Hz</strong></span>
                    <span>Impulses: <strong>${escapeHtml(String(tel.impulse_rate_hz))}/s</strong></span>
                </div>
                <div class="sound-meta-row" style="margin-top:3px;">
                    <span>Pattern: ${escapeHtml(tel.pattern_label || '')}</span>
                </div>
            `;
            bubble.appendChild(soundCard);
        }

        // Collapsible Agent Tool Reasoning Trace
        if (payload.tools_trace && payload.tools_trace.length > 0) {
            const traceBox = document.createElement('div');
            traceBox.className = 'tools-trace-box';
            const traceId = 'trace_' + Math.random().toString(36).slice(2, 8);
            traceBox.innerHTML = `
                <button type="button" class="tools-trace-toggle" data-target="${traceId}">
                    ⚡ ${payload.tools_trace.length} Agent Tools Used ▾
                </button>
                <div class="tools-trace-list" id="${traceId}">
                    ${payload.tools_trace.map(t => `<div class="tools-trace-item">• <strong>${escapeHtml(t.tool)}</strong>: ${escapeHtml(t.detail)}</div>`).join('')}
                </div>
            `;
            traceBox.querySelector('.tools-trace-toggle').addEventListener('click', () => {
                document.getElementById(traceId).classList.toggle('open');
            });
            bubble.appendChild(traceBox);
        }

        // Self-Improvement Feedback Bar (on diagnostic messages)
        if (payload.diagnosis && payload.diagnosis.service) {
            const diag = payload.diagnosis;
            const fbBar = document.createElement('div');
            fbBar.className = 'feedback-bar';

            const accBtn = document.createElement('button');
            accBtn.className = 'fb-btn';
            accBtn.textContent = '👍 Accurate';

            const fixBtn = document.createElement('button');
            fixBtn.className = 'fb-btn';
            fixBtn.textContent = '✏️ Teach Correct Fault';

            const corrRow = document.createElement('div');
            corrRow.className = 'fb-correct-row';
            const sel = document.createElement('select');
            SERVICES.forEach(s => {
                const opt = document.createElement('option');
                opt.value = s;
                opt.textContent = s;
                if (s === diag.service) opt.selected = true;
                sel.appendChild(opt);
            });
            const trainBtn = document.createElement('button');
            trainBtn.className = 'drawer-btn';
            trainBtn.textContent = 'Train AI';
            corrRow.appendChild(sel);
            corrRow.appendChild(trainBtn);

            accBtn.addEventListener('click', () => submitDiagnosisFeedback(fbBar, {
                problem_text: payload.sourceProblemText || lastDiagnosedProblem || diag.fault_label,
                predicted_service: diag.service,
                actual_service: diag.service,
                was_accurate: true,
                sound_features: payload.sound_features || null
            }));

            fixBtn.addEventListener('click', () => corrRow.classList.toggle('open'));

            trainBtn.addEventListener('click', () => submitDiagnosisFeedback(fbBar, {
                problem_text: payload.sourceProblemText || lastDiagnosedProblem || diag.fault_label,
                predicted_service: diag.service,
                actual_service: sel.value,
                was_accurate: sel.value === diag.service,
                sound_features: payload.sound_features || null
            }));

            fbBar.appendChild(accBtn);
            fbBar.appendChild(fixBtn);
            fbBar.appendChild(corrRow);
            bubble.appendChild(fbBar);
        }

        const timeSpan = document.createElement('span');
        timeSpan.className = 'chat-msg-time';
        timeSpan.textContent = getTime();
        bubble.appendChild(timeSpan);

        msgDiv.innerHTML = `<div class="chat-msg-avatar">🤖</div>`;
        msgDiv.appendChild(bubble);
        messagesDiv.appendChild(msgDiv);

        // Live Ranked Nearby Garages Cards
        if (payload.garages && payload.garages.length > 0) {
            renderGarageCards(payload.garages, payload.diagnosis ? payload.diagnosis.service : lastDiagnosedService, payload.need_location);
        }

        scrollToBottom();
    }

    function renderGarageCards(garages, serviceName, needLocation) {
        const messagesDiv = document.getElementById('chatbot-messages');
        const wrapper = document.createElement('div');
        wrapper.className = 'chat-msg bot';

        const bubble = document.createElement('div');
        bubble.className = 'chat-msg-bubble';
        bubble.style.width = '100%';

        let headerLine = `<strong>📍 Nearest Verified Garages</strong>`;
        if (needLocation) {
            headerLine += ` <button type="button" class="gc-mini-btn primary" id="inline-gps-btn-${Date.now()}" style="margin-left:6px;">Use My GPS</button>`;
        }
        bubble.innerHTML = headerLine;

        const gpsInlineBtn = bubble.querySelector('button');
        if (gpsInlineBtn) {
            gpsInlineBtn.addEventListener('click', () => requestGpsLocation(true));
        }

        const stack = document.createElement('div');
        stack.className = 'garage-cards-stack';

        garages.forEach(g => {
            const card = document.createElement('div');
            card.className = 'garage-recommend-card' + (g.offers_service ? ' matched' : '');
            const distText = g.distance_km != null ? `${g.distance_km} km` : escapeHtml(g.city || 'India');
            const bookUrl = `/book/${encodeURIComponent(g._id)}?service=${encodeURIComponent(serviceName || '')}&problem=${encodeURIComponent(lastDiagnosedProblem || '')}`;

            card.innerHTML = `
                <div class="garage-card-top">
                    <h5>${escapeHtml(g.name)}</h5>
                    <span class="garage-dist-badge">${escapeHtml(distText)}</span>
                </div>
                <div class="garage-card-meta">
                    ⭐ ${escapeHtml(String(g.rating))} • ${escapeHtml(g.open_status || g.operating_hours || 'Open')}
                    ${g.offers_service ? `<br><span style="color:#4ade80;">✓ Specializes in ${escapeHtml(serviceName)}</span>` : ''}
                </div>
                <div class="garage-card-actions">
                    <a href="tel:${escapeHtml(g.phone)}" class="gc-mini-btn">📞 Call</a>
                    <a href="${escapeHtml(g.maps_url || '/sos')}" target="_blank" class="gc-mini-btn">🗺️ Map</a>
                    <a href="${bookUrl}" class="gc-mini-btn primary">📅 Book</a>
                    <button type="button" class="gc-mini-btn sos">🚨 Quick SOS</button>
                </div>
            `;

            const sosBtn = card.querySelector('.gc-mini-btn.sos');
            sosBtn.addEventListener('click', () => openInlineSosForm(card, g, serviceName));
            stack.appendChild(card);
        });

        bubble.appendChild(stack);
        wrapper.innerHTML = `<div class="chat-msg-avatar">🏪</div>`;
        wrapper.appendChild(bubble);
        messagesDiv.appendChild(wrapper);
    }

    function openInlineSosForm(cardEl, garage, serviceName) {
        const existing = cardEl.querySelector('.inline-sos-form');
        if (existing) {
            existing.remove();
            return;
        }
        const v = memoryState.vehicle || {};
        const defaultCar = [v.make, v.model, v.year].filter(Boolean).join(' ');
        const defaultProblem = lastDiagnosedProblem || `Emergency ${serviceName || 'roadside repair'} needed`;

        const form = document.createElement('form');
        form.className = 'inline-sos-form';
        form.innerHTML = `
            <h6>🚨 Dispatch SOS to ${escapeHtml(garage.name)}</h6>
            <input type="tel" class="drawer-input" name="phone" placeholder="Your Phone Number *" required>
            <input type="text" class="drawer-input" name="vehicle" placeholder="Car Make & Model" value="${escapeHtml(defaultCar)}">
            <input type="text" class="drawer-input" name="problem" placeholder="Problem" value="${escapeHtml(defaultProblem)}">
            <button type="submit" class="drawer-btn" style="background:linear-gradient(135deg,#ef4444,#dc2626);">Send Emergency Request</button>
        `;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const phone = form.querySelector('[name="phone"]').value.trim();
            const vehicle = form.querySelector('[name="vehicle"]').value.trim();
            const problem = form.querySelector('[name="problem"]').value.trim();
            const btn = form.querySelector('button[type="submit"]');
            btn.disabled = true;
            btn.textContent = 'Dispatching...';

            try {
                const resp = await fetch('/api/sos/emergency-book', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        garage_id: garage._id,
                        phone: phone,
                        vehicle: vehicle,
                        problem: problem,
                        lat: userLocation ? userLocation.lat : null,
                        lng: userLocation ? userLocation.lng : null
                    })
                });
                const res = await resp.json();
                if (res.success) {
                    form.innerHTML = `<div style="color:#4ade80; font-size:0.78rem; font-weight:600;">✅ SOS Dispatched! (Ref: ${escapeHtml(res.booking_id.slice(-6))}) — ${escapeHtml(garage.name)} has been alerted. Call: <a href="tel:${escapeHtml(garage.phone)}" style="color:#fb923c;">${escapeHtml(garage.phone)}</a></div>`;
                } else {
                    btn.disabled = false;
                    btn.textContent = 'Retry SOS';
                    alert(res.error || 'Could not dispatch SOS.');
                }
            } catch (err) {
                btn.disabled = false;
                btn.textContent = 'Retry SOS';
            }
        });

        cardEl.appendChild(form);
        scrollToBottom();
    }

    async function submitDiagnosisFeedback(fbBar, payload) {
        fbBar.innerHTML = `<span style="font-size:0.73rem; color:#94a3b8;">🧠 Training self-improving neural brain...</span>`;
        try {
            const resp = await fetch('/api/chatbot/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await resp.json();
            if (data.success) {
                if (data.brain_stats) updateBrainBadge(data.brain_stats);
                fbBar.innerHTML = `<span class="fb-btn learned">✅ ${escapeHtml(data.message)}</span>`;
            } else {
                fbBar.innerHTML = `<span style="font-size:0.73rem; color:#fca5a5;">⚠️ ${escapeHtml(data.error || 'Feedback failed')}</span>`;
            }
        } catch (err) {
            fbBar.innerHTML = `<span style="font-size:0.73rem; color:#fca5a5;">⚠️ Failed to send feedback</span>`;
        }
    }

    // ----------------- MEMORY & BRAIN DRAWERS -----------------
    function renderMemoryDrawer() {
        const v = memoryState.vehicle || {};
        const l = memoryState.location || {};
        document.getElementById('mem-make').value = v.make || '';
        document.getElementById('mem-model').value = v.model || '';
        document.getElementById('mem-year').value = v.year || '';
        document.getElementById('mem-fuel').value = v.fuel_type || '';
        document.getElementById('mem-reg').value = v.reg_number || '';
        document.getElementById('mem-city').value = l.city || '';

        const histDiv = document.getElementById('gb-mem-history');
        const issues = memoryState.past_issues || [];
        if (issues.length === 0) {
            histDiv.textContent = 'No past diagnoses stored for this profile yet.';
        } else {
            histDiv.innerHTML = issues.slice().reverse().map(it =>
                `<div style="padding:5px 0; border-bottom:1px solid rgba(148,163,184,0.1);">
                    <strong style="color:#fb923c;">${escapeHtml(it.service || '')}</strong> (${escapeHtml(it.urgency || '')} • ${escapeHtml(it.modality || 'text')})<br>
                    <span style="color:#cbd5e1;">"${escapeHtml(it.query || '')}"</span>
                </div>`
            ).join('');
        }
    }

    async function saveMemoryProfile() {
        const payload = {
            session_id: sessionId,
            vehicle: {
                make: document.getElementById('mem-make').value.trim(),
                model: document.getElementById('mem-model').value.trim(),
                year: document.getElementById('mem-year').value.trim(),
                fuel_type: document.getElementById('mem-fuel').value.trim(),
                reg_number: document.getElementById('mem-reg').value.trim()
            },
            city: document.getElementById('mem-city').value.trim()
        };
        const resp = await fetch('/api/chatbot/memory', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await resp.json();
        if (data.success && data.memory) {
            memoryState = data.memory;
            switchDrawer(null);
            addBotSimple('🧠 **Vehicle Memory Saved!** I will tailor all diagnostics & cost tips to your car.');
        }
    }

    async function wipeAllMemory() {
        await fetch(`/api/chatbot/memory?session_id=${encodeURIComponent(sessionId)}&wipe=all`, { method: 'DELETE' });
        memoryState = { vehicle: {}, location: {}, past_issues: [] };
        document.getElementById('chatbot-messages').innerHTML = '';
        switchDrawer(null);
        showWelcomeMessage();
    }

    async function resetChatSession() {
        await fetch(`/api/chatbot/memory?session_id=${encodeURIComponent(sessionId)}&wipe=session`, { method: 'DELETE' });
        document.getElementById('chatbot-messages').innerHTML = '';
        switchDrawer(null);
        showWelcomeMessage();
    }

    async function loadBrainDrawer() {
        const tilesDiv = document.getElementById('gb-brain-tiles');
        const skillsDiv = document.getElementById('gb-skills-list');
        try {
            const resp = await fetch('/api/chatbot/brain-stats');
            const data = await resp.json();
            const stats = data.brain_stats;
            updateBrainBadge(stats);

            tilesDiv.innerHTML = `
                <div class="stat-tile"><div class="val">v${stats.text_brain.version} (${stats.text_brain.accuracy}%)</div><div class="lbl">Neural Text Brain CV Accuracy</div></div>
                <div class="stat-tile"><div class="val">v${stats.sound_brain.version} (${stats.sound_brain.accuracy}%)</div><div class="lbl">Acoustic Sound ML Accuracy</div></div>
                <div class="stat-tile"><div class="val">${stats.text_brain.learned_samples + stats.sound_brain.learned_samples}</div><div class="lbl">Self-Learned Feedback Cases</div></div>
                <div class="stat-tile"><div class="val">${stats.skills_total} (${stats.skills_crystallized} new)</div><div class="lbl">Hermes Diagnostic Skills</div></div>
            `;

            const skills = data.skills || [];
            skillsDiv.innerHTML = skills.slice(0, 8).map(s =>
                `<div style="padding:5px 0; border-bottom:1px solid rgba(148,163,184,0.1);">
                    <strong style="color:#e2e8f0;">${escapeHtml(s.title)}</strong>
                    <span style="color:#fb923c; font-size:0.68rem;">[${escapeHtml(s.service)}]</span>
                    <span style="color:#64748b; font-size:0.68rem;"> • used ${s.usage_count || 0}x</span>
                </div>`
            ).join('');
        } catch (err) {
            tilesDiv.textContent = 'Could not load brain metrics.';
        }
    }

    async function forceRetrainBrain() {
        const btn = document.getElementById('gb-retrain-btn');
        btn.disabled = true;
        btn.textContent = '⏳ Retraining Neural + Acoustic Models...';
        try {
            const resp = await fetch('/api/chatbot/retrain', { method: 'POST' });
            const data = await resp.json();
            if (data.brain_stats) updateBrainBadge(data.brain_stats);
            await loadBrainDrawer();
        } finally {
            btn.disabled = false;
            btn.textContent = '⚡ Evolve / Retrain Brain';
        }
    }

    function updateBrainBadge(stats) {
        brainStats = stats;
        const pill = document.getElementById('gb-brain-pill');
        if (pill && stats && stats.text_brain) {
            pill.textContent = `Brain v${stats.text_brain.version} • ${stats.text_brain.accuracy}%`;
        }
    }

    // ----------------- IMAGE UPLOAD & VISUAL TELEMETRY -----------------
    function handleImageSelect(e) {
        const file = e.target.files[0];
        e.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file (JPG, PNG, WebP).');
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            alert('Image too large (max 5MB).');
            return;
        }

        selectedImage = file;
        const reader = new FileReader();
        reader.onload = function(event) {
            selectedImageBase64 = event.target.result;
            document.getElementById('preview-thumb').src = selectedImageBase64;
            document.getElementById('preview-name').textContent = file.name;
            document.getElementById('chatbot-img-preview').classList.add('show');
            extractImageVisualCues(selectedImageBase64);
        };
        reader.readAsDataURL(file);
    }

    function extractImageVisualCues(dataUrl) {
        const img = new Image();
        img.onload = () => {
            try {
                const canvas = document.createElement('canvas');
                const size = 48;
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, size, size);
                const pixels = ctx.getImageData(0, 0, size, size).data;
                let red = 0, amber = 0, dark = 0, haze = 0, rust = 0;
                const total = size * size;
                for (let i = 0; i < pixels.length; i += 4) {
                    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
                    if (r > 180 && g < 80 && b < 80) red++;
                    if (r > 190 && g > 110 && g < 210 && b < 80) amber++;
                    if (r < 45 && g < 45 && b < 45) dark++;
                    if (r > 195 && g > 195 && b > 195) haze++;
                    if (r > 110 && r < 185 && g > 55 && g < 110 && b < 70) rust++;
                }
                selectedImageCues = {
                    red_ratio: +(red / total).toFixed(3),
                    amber_ratio: +(amber / total).toFixed(3),
                    dark_ratio: +(dark / total).toFixed(3),
                    haze_ratio: +(haze / total).toFixed(3),
                    rust_ratio: +(rust / total).toFixed(3)
                };
            } catch (_) {
                selectedImageCues = null;
            }
        };
        img.src = dataUrl;
    }

    function clearImage() {
        selectedImage = null;
        selectedImageBase64 = null;
        selectedImageCues = null;
        document.getElementById('chatbot-img-preview').classList.remove('show');
        document.getElementById('preview-thumb').src = '';
    }

    // ----------------- HELPERS -----------------
    function showTyping() {
        const messagesDiv = document.getElementById('chatbot-messages');
        const typing = document.createElement('div');
        typing.className = 'typing-indicator';
        typing.id = 'typing-indicator';
        typing.innerHTML = `
            <div class="chat-msg-avatar" style="background:linear-gradient(135deg,#f97316,#ea580c);width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:0.8rem;">🤖</div>
            <div class="typing-dots"><span></span><span></span><span></span></div>
        `;
        messagesDiv.appendChild(typing);
        scrollToBottom();
    }

    function hideTyping() {
        const typing = document.getElementById('typing-indicator');
        if (typing) typing.remove();
    }

    function scrollToBottom() {
        const msgs = document.getElementById('chatbot-messages');
        setTimeout(() => { msgs.scrollTop = msgs.scrollHeight; }, 40);
    }

    function getTime() {
        return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text == null ? '' : String(text);
        return div.innerHTML;
    }
})();
