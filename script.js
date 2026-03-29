/*
    IMPORTANT: Do NOT remove or modify the copyright/attribution link
    ("By- Vishal Agrahari") in `index.html` without explicit permission from
    the author. This attribution must remain visible in all distributed copies.
    To request permission, licensing, or commercial use contact:
    https://nishudigitalsolutions.in/
*/

(function () {
    const yesBtn = document.getElementById('yesBtn');
    const noBtn = document.getElementById('noBtn');
    const overlay = document.getElementById('overlay');
    const loveForm = document.getElementById('loveForm');
    const result = document.getElementById('result');
    const question = document.getElementById('question');
    const subtitle = document.getElementById('subtitle');
    const btns = document.getElementById('btns');
    const beat = document.getElementById('beat');

    // --- External audio files (assumes files in `music/` relative to this page)
    // Assumption: files are named main.mp3, yes.mp3, no.mp3. Change paths if different.
    const audioMain = new Audio('music/main.mp3');
    audioMain.loop = true;
    audioMain.preload = 'auto';
    audioMain.volume = 0.36;
    audioMain._webaudioName = 'main';

    const audioYes = new Audio('music/yes.mp3');
    audioYes.preload = 'auto';
    audioYes.volume = 0.9;
    // force loop for all mp3s per user request
    audioYes.loop = true;
    audioYes._webaudioName = 'yes';

    const audioNo = new Audio('music/no.mp3');
    audioNo.preload = 'auto';
    audioNo.volume = 0.9;
    // sad background will be driven by WebAudio loop; keep file as fallback
    audioNo.loop = false;
    audioNo._webaudioName = 'no';

    // final celebration audio played after successful submission
    const audioFinal = new Audio('music/final.mp3');
    audioFinal.preload = 'auto';
    audioFinal.volume = 0.92;
    // force loop for all mp3s per user request
    audioFinal.loop = true;
    audioFinal._webaudioName = 'final';

    // first and second click sounds for the No button — make these loop continuously
    const audioFirstClick = new Audio('music/first-click.mp3');
    audioFirstClick.preload = 'auto';
    audioFirstClick.volume = 0.9;
    // loop these so they continue until another track replaces them
    audioFirstClick.loop = true;
    const audioSecondClick = new Audio('music/second-click.mp3');
    audioSecondClick.preload = 'auto';
    audioSecondClick.volume = 0.9;
    audioSecondClick.loop = true;

    // Track the last played file-based audio so we can pause it explicitly
    let lastPlayedAudio = null;

    // Play/Pause button wiring
    const playPauseBtn = document.getElementById('playPauseBtn');
    const pauseLastBtn = document.getElementById('pauseLastBtn');
    // Helper: find the first file-based audio that's currently playing
    function getCurrentlyPlayingFile() {
        try {
            const files = [audioMain, audioYes, audioNo, audioFirstClick, audioSecondClick, audioFinal];
            for (const a of files) {
                if (!a) continue;
                // treat as playing if not paused and not ended
                if (!a.paused && !a.ended) return a;
            }
        } catch (e) { }
        return null;
    }

    // Unified check that considers HTMLAudio elements AND WebAudio bufferSources
    function isAnyPlaying() {
        try {
            if (getCurrentlyPlayingFile()) return true;
            if (Object.keys(bufferSources).length > 0) return true;
        } catch (e) { }
        return false;
    }

    function updatePlayPauseIcon() {
        const playing = isAnyPlaying();
        if (!playPauseBtn) return;
        if (playing) {
            playPauseBtn.textContent = '⏸';
            playPauseBtn.setAttribute('aria-pressed', 'true');
        } else {
            playPauseBtn.textContent = '▶️';
            playPauseBtn.setAttribute('aria-pressed', 'false');
        }
    }

    // Toggle behaviour: pause the currently playing file; if none, start the main audio
    if (playPauseBtn) {
        playPauseBtn.addEventListener('click', () => {
            // If anything (file or WebAudio) is playing, stop/pause it. Otherwise start/resume main audio.
            if (isAnyPlaying()) {
                // pause any playing HTMLAudio
                const cur = getCurrentlyPlayingFile();
                if (cur) { try { cur.pause(); } catch (e) { } }
                // stop any WebAudio buffer sources
                Object.keys(bufferSources).forEach(name => { try { stopBuffer(name); } catch (e) { } });
                updatePlayPauseIcon();
                showBeatIfPlaying();
                return;
            }
            // no audio playing -> if lastPlayedAudio is available and paused, resume it; otherwise start main audio (prefer WebAudio)
            if (lastPlayedAudio && lastPlayedAudio.paused && !lastPlayedAudio.ended) {
                try { playFileAudio(lastPlayedAudio); } catch (e) { }
            } else {
                // prefer WebAudio buffered main track for resume
                loadBuffer('main').then(() => { playBuffer('main', { loop: true, volume: 0.36 }); }).catch(() => { try { playFileAudio(audioMain); } catch (e) { } });
            }
        });
    }

    // Pause the last played file-based audio explicitly
    if (pauseLastBtn) {
        pauseLastBtn.addEventListener('click', () => {
            if (lastPlayedAudio) {
                try { lastPlayedAudio.pause(); } catch (e) { }
                updatePlayPauseIcon();
                // small visual feedback
                pauseLastBtn.style.transform = 'scale(0.96)';
                setTimeout(() => { pauseLastBtn.style.transform = ''; }, 160);
            } else {
                // flash the button to indicate nothing to pause
                pauseLastBtn.style.opacity = '0.6';
                setTimeout(() => { pauseLastBtn.style.opacity = ''; }, 260);
            }
        });
    }

    // Keep the button in sync when audio elements start/stop and record lastPlayedAudio on play
    function showBeatIfPlaying() {
        try {
            if (!beat) return;
            const isPlaying = isAnyPlaying();
            // beat visual: only visible while audio is actually playing
            if (isPlaying) {
                beat.classList.add('playing');
                try { beat.style.display = 'flex'; } catch (e) { }
            } else {
                beat.classList.remove('playing');
                try { beat.style.display = 'none'; } catch (e) { }
            }
            // play/pause control: show if audio is playing OR if we have played audio at least once
            try {
                if (playPauseBtn) {
                    if (isPlaying || anyFilePlayed) playPauseBtn.style.display = 'flex';
                    else playPauseBtn.style.display = 'none';
                }
            } catch (e) { }
        } catch (e) { }
    }

    [audioMain, audioYes, audioNo, audioFirstClick, audioSecondClick, audioFinal].forEach(a => {
        if (!a) return;
        a.addEventListener('play', () => { anyFilePlayed = true; lastPlayedAudio = a; updatePlayPauseIcon(); showBeatIfPlaying(); });
        a.addEventListener('pause', () => { updatePlayPauseIcon(); setTimeout(showBeatIfPlaying, 60); });
        a.addEventListener('ended', () => { updatePlayPauseIcon(); setTimeout(showBeatIfPlaying, 60); });
    });

    // initial beat state
    showBeatIfPlaying();

    let mainAudioStarted = false;
    // becomes true once any file-based audio has successfully started playing
    let anyFilePlayed = false;
    // Prevent selecting past dates: set date input min to today
    (function disablePastDate() {
        try {
            const dateInput = document.querySelector('input[name="date"]');
            if (!dateInput) return;
            const today = new Date();
            const yyyy = today.getFullYear();
            const mm = String(today.getMonth() + 1).padStart(2, '0');
            const dd = String(today.getDate()).padStart(2, '0');
            dateInput.min = `${yyyy}-${mm}-${dd}`;
        } catch (e) { /* ignore */ }
    })();
    function tryStartMainAudio() {
        if (mainAudioStarted) return;
        console.debug('tryStartMainAudio: attempting to autoplay main track');
        // prefer WebAudio buffered main track for robust looping; fallback to HTMLAudio
        loadBuffer('main').then(() => { playBuffer('main', { loop: true, volume: 0.36 }); }).catch(() => { playFileAudio(audioMain); });
    }
    // try to start on DOM ready and on full load (attempts may be blocked by autoplay policy)
    tryStartMainAudio();
    window.addEventListener('DOMContentLoaded', tryStartMainAudio);
    window.addEventListener('load', tryStartMainAudio);
    // Add a selective page-click handler: start main audio when the user clicks
    // anywhere on the page BUT only if no file-based audio is currently playing
    // and the click wasn't on an interactive control (buttons, inputs, overlays).
    // This prevents interfering with Yes/No handlers while still letting the
    // user easily enable main audio by clicking the page background.
    document.addEventListener('click', (e) => {
        try {
            // if any file audio is playing, do nothing
            if (getCurrentlyPlayingFile()) return;
            // ignore clicks on interactive controls so we don't start main when user clicks buttons/inputs
            if (e.target && e.target.closest && e.target.closest('button, a, input, textarea, select, label, .btn, .overlay, .modal, .audio-prompt, .audio-arrow')) return;
            console.debug('page click: no audio playing and click outside controls — starting main audio');
            playFileAudio(audioMain);
        } catch (err) { /* swallow */ }
    });

    // Pause other audio files except the one provided
    function pauseAllFilesExcept(except) {
        [audioMain, audioYes, audioNo, audioFirstClick, audioSecondClick, audioFinal].forEach(a => {
            if (!a || a === except) return;
            try { a.pause(); } catch (e) { }
        });
        // stop any WebAudio bufferSources except the one corresponding to 'except'
        try {
            const exceptName = except && except._webaudioName ? except._webaudioName : null;
            Object.keys(bufferSources).forEach(name => {
                if (name === exceptName) return;
                stopBuffer(name);
            });
        } catch (e) { }
    }

    // Stop any WebAudio-based music (love/sad pads)
    function stopAllWebAudio() {
        try { stopLoveMusic(); } catch (e) { }
        try { stopSadMusic(); } catch (e) { }
    }

    // Play a file audio and ensure others (files + webaudio) are paused
    function playFileAudio(audio) {
        if (!audio) return;
        stopAllWebAudio();
        // ensure this file loops when played
        try { audio.loop = true; } catch (e) { }
        pauseAllFilesExcept(audio);
        try {
            audio.currentTime = 0;
            // do not change the audio.loop here — loop is controlled per-track (e.g. audioMain is looped)
            audio.play().then(() => { anyFilePlayed = true; mainAudioStarted = true; lastPlayedAudio = audio; hideAudioPrompt(); updatePlayPauseIcon(); }).catch((err) => { console.error('audio.play() failed:', err); showAudioPrompt(); updatePlayPauseIcon(); });
        } catch (e) { showAudioPrompt(); }
    }

    // show/hide a small unobtrusive audio prompt so user can enable autoplay when blocked
    const audioPrompt = document.getElementById('audioPrompt');
    const audioArrow = document.getElementById('audioArrow');
    function showAudioPrompt() {
        if (!audioPrompt) return;
        audioPrompt.style.display = 'flex';
        if (audioArrow) audioArrow.style.display = 'flex';
        audioPrompt.onclick = function () {
            playFileAudio(audioMain);
            hideAudioPrompt();
        };
    }
    function hideAudioPrompt() { if (audioPrompt) audioPrompt.style.display = 'none'; if (audioArrow) audioArrow.style.display = 'none'; }

    let noCount = 0;

    yesBtn.addEventListener('click', () => {
        overlay.classList.add('show');
        playChord([520, 660, 780], 0.18);
        // ensure main audio is paused before playing the yes audio so they don't overlap
        try { audioMain.pause(); } catch (e) { }
        // play yes audio file, then start love music when it ends
        try {
            console.debug('Yes clicked: playing yes audio');
            playFileAudio(audioYes);
            audioYes.onended = () => { startLoveMusic(); audioYes.onended = null; };
        } catch (e) {
            console.warn('Could not play yes audio, starting love music fallback', e);
            startLoveMusic();
        }
    });

    document.getElementById('cancelBtn').addEventListener('click', () => {
        overlay.classList.remove('show');
    });

    loveForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const data = new FormData(loveForm);
        const name = data.get('name') || 'Sweetheart';
        const mobile = data.get('mobile') || '';
        const date = data.get('date');
        const time = data.get('time');
        const ampm = data.get('ampm') || '';
        const timeDisplay = time ? (ampm ? `${time} ${ampm}` : time) : '';
        const place = data.get('place') || '';
        const message = data.get('message') || '';

        overlay.classList.remove('show');
        // hide the question, subtitle, answer buttons and audio controls so only the love note is visible
        try {
            const q = document.getElementById('question'); if (q) q.style.display = 'none';
            // hide all subtitle elements (there may be duplicates)
            try { document.querySelectorAll('.subtitle').forEach(s => { s.style.display = 'none'; }); } catch (e) { }
            const b = document.getElementById('btns'); if (b) b.style.display = 'none';
            const pp = document.getElementById('playPauseBtn'); if (pp) pp.style.display = 'none';
            const ap = document.getElementById('audioPrompt'); if (ap) ap.style.display = 'none';
        } catch (e) { }

        // show love note
        result.innerHTML = '';
        const note = document.createElement('div');
        note.className = 'note';
        note.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;gap:10px">
                <!-- place a local heart image at for-you/img/heart.png -->
                <img src="./music/200w.gif" alt="heart" style="width:84px;height:84px;border-radius:12px;box-shadow:0 8px 20px rgba(0,0,0,0.08);object-fit:cover" onerror="this.style.display='none'" alt="Heart Image"/>
                <strong>Love note for ${escapeHtml(name)} ❤️</strong>
            </div>
            <p style="margin:8px 0">“Still smiling because you said yes 😘❤️ Can’t wait to steal some moments—and maybe your smile—very soon 😉✨” <br><br>See you on <strong>${escapeHtml(date)}</strong> at <strong>${escapeHtml(timeDisplay)}</strong> at <strong>${escapeHtml(place)}</strong>.</p>
            ${message ? `<p style="margin:6px 0">"${escapeHtml(message)}"</p>` : ''}
            <p style="margin:6px 0;color:#ff4d94;font-weight:700">Counting the moments... 😍</p>
        `;
        result.appendChild(note);
        // send form data to server to email it (non-blocking)
        // try {
        //     fetch('send_love.php', { method: 'POST', body: data })
        //         .then(r => r.json().catch(() => ({ success: false, message: 'Invalid JSON response' })))
        //         .then(j => {
        //             const statusNote = document.createElement('div');
        //             statusNote.style.marginTop = '8px';
        //             statusNote.style.fontSize = '13px';
        //             statusNote.style.color = j && j.success ? '#0a0' : '#a00';
        //             statusNote.innerHTML = j && j.success ? 'Invitation sent to Your Love❤️. <br>& <br>Check Your Mail.😍' : ('Could not send email: ' + (j && j.message ? j.message : 'unknown'));
        //             note.appendChild(statusNote);
        //         }).catch(err => {
        //             const statusNote = document.createElement('div');
        //             statusNote.style.marginTop = '8px';
        //             statusNote.style.fontSize = '13px';
        //             statusNote.style.color = '#a00';
        //             statusNote.innerHTML = 'Network error while sending email.';
        //             note.appendChild(statusNote);
        //         });
        // } catch (e) { /* ignore */ }
        // reset form
        loveForm.reset();
        playTone(880, 0.08, 0.12);
        // play final celebration audio (non-blocking) after submission
        try {
            setTimeout(() => { playFileAudio(audioFinal); }, 180);
        } catch (e) { /* ignore if audio not available */ }
    });

    // No button behavior
    noBtn.addEventListener('click', () => {
        // ensure main audio is paused before playing the no audio so they don't overlap
        try { audioMain.pause(); } catch (e) { }
        // play first-click on first No, second-click on second No; start sad loop only on the 3rd+ No click
        try {
            if (noCount === 0) {
                console.debug('No clicked (first): playing first-click audio');
                playFileAudio(audioFirstClick);
                // do not start sad music yet
            } else if (noCount === 1) {
                console.debug('No clicked (second): playing second-click audio');
                playFileAudio(audioSecondClick);
                // still do not start sad music
            } else {
                console.debug('No clicked (third+): starting sad loop audio');
                // start the sad looping audio now
                try {
                    startSadMusic();
                    // also play a short no.mp3 intro if desired
                    playFileAudio(audioNo);
                } catch (e) { console.warn('Could not play sad loop', e); }
            }
        } catch (e) {
            console.warn('Could not play no/first/second audio, starting sad music fallback', e);
            startSadMusic();
        }

        noCount++;
        if (noCount === 1) {
            question.innerHTML = 'Think again... 😢 <br>I really hope you say yes! 🥰❤️';
            subtitle.textContent = 'Give it one more thought—I promise it’ll be worth it 😉✨';
            playTone(220, 0.09, 0.12);
        } else if (noCount >= 2) {
            question.innerHTML = 'Maan jao na yaar 🥺❤️';
            subtitle.textContent = 'Itna code likhwa liya, ab date pe haan bol do 😅😉';
            // after second no, make no button evasive
            makeNoButtonEvasive(noBtn, btns);
            playChord([260, 180], 0.12);
        }
    });

    function makeNoButtonEvasive(btn, container) {
        // If it's a touch device, don't make it evasive (hard to use on touch).
        if (('ontouchstart' in window) || navigator.maxTouchPoints > 0) return;

        container.style.position = container.style.position || 'relative';
        btn.style.position = 'absolute';
        btn.style.left = '';
        btn.style.top = '';
        btn.style.transition = 'left 260ms ease, top 260ms ease, transform 180ms';

        let cooldown = false;

        // move when the cursor approaches the button (gives impression of evading on hover attempts)
        container.addEventListener('mousemove', (ev) => {
            if (cooldown) return;
            const rect = container.getBoundingClientRect();
            const bx = btn.offsetLeft + btn.offsetWidth / 2;
            const by = btn.offsetTop + btn.offsetHeight / 2;
            const mx = ev.clientX - rect.left;
            const my = ev.clientY - rect.top;
            const dx = mx - bx;
            const dy = my - by;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const threshold = Math.max(80, Math.min(140, btn.offsetWidth * 2));
            if (dist < threshold) {
                move();
                playTone(320 + Math.random() * 200, 0.05, 0.06);
                cooldown = true;
                setTimeout(() => { cooldown = false; }, 220);
            }
        });

        // also move on mouseenter directly over the button (extra playful reaction)
        btn.addEventListener('mouseenter', () => {
            if (cooldown) return;
            move();
            playTone(320 + Math.random() * 200, 0.05, 0.06);
            cooldown = true;
            setTimeout(() => { cooldown = false; }, 220);
        });

        // allow clicks (don't block them) — it may still move away if cursor is close
        // small tap/click sound if the user manages to hit it
        btn.addEventListener('click', () => {
            playTone(420, 0.05, 0.06);
        });

        function move() {
            const parentRect = container.getBoundingClientRect();
            const btnRect = btn.getBoundingClientRect();
            const padding = 8;
            const maxX = Math.max(0, parentRect.width - btnRect.width - padding);
            const maxY = Math.max(0, parentRect.height - btnRect.height - padding);
            // prefer opposite quadrant to current cursor if possible
            const randX = Math.floor(Math.random() * (maxX + 1));
            const randY = Math.floor(Math.random() * (maxY + 1));
            btn.style.left = randX + 'px';
            btn.style.top = randY + 'px';
        }
    }

    // --- WebAudio helpers (no external files) ---
    let audioCtx = null;
    function getAudioCtx() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        return audioCtx;
    }
    // --- WebAudio buffered players for robust looping ---
    const webAudioFiles = {
        main: 'music/main.mp3',
        no: 'music/no.mp3',
        yes: 'music/yes.mp3',
        final: 'music/final.mp3'
    };
    const audioBuffers = {};
    const bufferSources = {}; // name -> { src, gain }

    async function loadBuffer(name) {
        if (audioBuffers[name]) return audioBuffers[name];
        try {
            const res = await fetch(webAudioFiles[name]);
            const ab = await res.arrayBuffer();
            // ensure AudioContext is resumed before decoding (some browsers require a user gesture)
            try { if (getAudioCtx().state === 'suspended') await getAudioCtx().resume(); } catch (e) { }
            const buf = await getAudioCtx().decodeAudioData(ab);
            audioBuffers[name] = buf;
            return buf;
        } catch (e) { console.warn('loadBuffer failed', name, e); throw e; }
    }

    function playBuffer(name, opts = {}) {
        try {
            const ctx = getAudioCtx();
            if (!audioBuffers[name]) return null;
            // stop existing (AudioBufferSourceNodes are one-shot)
            stopBuffer(name);
            // Pause any HTMLAudio elements so we don't have duplicate playback
            try { pauseAllFilesExcept(null); } catch (e) { }
            // Stop other buffer sources (e.g., if 'main' is playing and we're starting 'no')
            try { Object.keys(bufferSources).forEach(k => { if (k !== name) stopBuffer(k); }); } catch (e) { }
            // resume context if suspended
            if (ctx.state === 'suspended' && ctx.resume) ctx.resume().catch(() => { });
            const src = ctx.createBufferSource();
            src.buffer = audioBuffers[name];
            src.loop = opts.loop !== undefined ? opts.loop : true;
            const gain = ctx.createGain();
            gain.gain.value = opts.volume !== undefined ? opts.volume : 1;
            src.connect(gain);
            gain.connect(ctx.destination);
            // record a small metadata wrapper so watchdog can inspect state
            const startedAt = ctx.currentTime || Date.now() / 1000;
            src.start(0);
            bufferSources[name] = { src, gain, startedAt, loop: !!src.loop };
            // when it ends (non-looping) cleanup
            src.onended = function () { try { if (bufferSources[name] && bufferSources[name].src === src) { delete bufferSources[name]; } } catch (e) { } };
            // Mark that we've played audio (so UI shows controls) and update visuals
            try { anyFilePlayed = true; if (name === 'main') mainAudioStarted = true; } catch (e) { }
            // update desired flags depending on which buffer started
            try { if (name === 'main') { wantMainPlaying = true; wantNoPlaying = false; } else if (name === 'no') { wantNoPlaying = true; wantMainPlaying = false; } } catch (e) { }
            try { updatePlayPauseIcon(); showBeatIfPlaying(); } catch (e) { }
            return src;
        } catch (e) { console.warn('playBuffer failed', name, e); return null; }
    }

    function stopBuffer(name) {
        try {
            const item = bufferSources[name];
            if (!item) return;
            try { item.src.stop && item.src.stop(0); } catch (e) { }
            try { item.gain && item.gain.disconnect(); } catch (e) { }
            delete bufferSources[name];
        } catch (e) { }
    }
    // state for sad music keep-alive
    let isSadPlaying = false;
    let _sadPauseHandler = null;
    // Desired playback flags: watchdog will only restart tracks that are desired
    let wantMainPlaying = false;
    let wantNoPlaying = false;

    // Preload all buffers (main, no, yes, final) when possible
    function preloadAllBuffers() {
        Object.keys(webAudioFiles).forEach(name => {
            loadBuffer(name).then(() => { console.debug('buffer loaded', name); }).catch(() => { console.debug('buffer load failed', name); });
        });
    }

    // Resume AudioContext on first user gesture and ensure buffers are preloaded
    function userGestureInit() {
        try {
            const ctx = getAudioCtx();
            if (ctx && ctx.state === 'suspended' && ctx.resume) { ctx.resume().then(() => { console.debug('audioctx resumed on gesture'); }).catch(() => { }); }
            preloadAllBuffers();
        } catch (e) { }
    }

    // Resume audio context on visibility change (some mobile browsers suspend when hidden)
    document.addEventListener('visibilitychange', () => {
        try { if (document.visibilityState === 'visible' && audioCtx && audioCtx.state === 'suspended') { audioCtx.resume().catch(() => { }); } } catch (e) { }
    });

    // Attach one-time gesture listeners to get around autoplay policies
    ['click', 'touchstart', 'keydown'].forEach(evt => {
        const once = function () { userGestureInit(); document.removeEventListener(evt, once); };
        document.addEventListener(evt, once, { passive: true });
    });

    // Watchdog: ensure expected WebAudio loops remain running — only restart if the user/logic wants them
    setInterval(() => {
        try {
            if (wantMainPlaying && !bufferSources['main']) {
                loadBuffer('main').then(() => { if (!bufferSources['main']) playBuffer('main', { loop: true, volume: 0.36 }); }).catch(() => { });
            }
            if (wantNoPlaying && !bufferSources['no']) {
                loadBuffer('no').then(() => { if (!bufferSources['no']) playBuffer('no', { loop: true, volume: 0.9 }); }).catch(() => { });
            }
        } catch (e) { }
    }, 2500);

    // --- Floating background hearts generator ---
    (function spawnHearts() {
        const container = document.getElementById('hearts');
        if (!container) return;
        const colors = ['#ffd6e8', '#fff0f6', '#ffd1e8', '#ffeef8', '#ffb3d1'];
        function createHeart() {
            const el = document.createElement('div');
            el.className = 'heart-bubble';
            el.textContent = '❤️';
            // random position and size
            const size = 18 + Math.random() * 38; // px
            el.style.fontSize = size + 'px';
            const x = Math.random() * 100; // percentage
            el.style.left = x + '%';
            el.style.color = colors[Math.floor(Math.random() * colors.length)];
            // random duration and delay
            const dur = 5 + Math.random() * 18; // seconds
            el.style.animationDuration = dur + 's';
            el.style.animationDelay = (Math.random() * 2) + 's';
            container.appendChild(el);
            // cleanup after animation
            setTimeout(() => { try { container.removeChild(el); } catch (e) { } }, (dur + 2) * 1000);
        }

        // create many hearts on load and keep spawning occasionally
        for (let i = 0; i < 14; i++) createHeart();
        setInterval(() => { createHeart(); }, 900);
    })();

    function playTone(freq = 440, duration = 0.1, volume = 0.08) {
        const ctx = getAudioCtx();
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.value = freq;
        g.gain.value = 0.0001;
        o.connect(g);
        g.connect(ctx.destination);
        const now = ctx.currentTime;
        g.gain.linearRampToValueAtTime(volume, now + 0.01);
        o.start(now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        o.stop(now + duration + 0.02);
    }

    function playChord(freqs, duration = 0.15) {
        const ctx = getAudioCtx();
        const now = ctx.currentTime;
        const master = ctx.createGain();
        master.gain.value = 0.0001;
        master.connect(ctx.destination);
        master.gain.linearRampToValueAtTime(0.12, now + 0.01);
        freqs.forEach((f, i) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.value = f;
            g.gain.value = 1 / (freqs.length * 1.4);
            o.connect(g);
            g.connect(master);
            o.start(now + i * 0.005);
            o.stop(now + duration + 0.02);
        });
        master.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.02);
    }

    // start/stop helpers for love/sad background music
    function startSadMusic() {
        try {
            // prefer WebAudio buffered loop for robustness
            isSadPlaying = true;
            wantNoPlaying = true;
            wantMainPlaying = false;
            pauseAllFilesExcept(null);
            loadBuffer('no').then(() => {
                playBuffer('no', { loop: true, volume: 0.9 });
            }).catch(() => {
                // fallback to file audio
                audioNo.loop = true;
                audioNo.play().catch(() => { });
            });
        } catch (e) { console.warn('startSadMusic error', e); }
    }
    function stopSadMusic() {
        try { isSadPlaying = false; wantNoPlaying = false; stopBuffer('no'); audioNo.pause(); audioNo.currentTime = 0; if (_sadPauseHandler) { audioNo.removeEventListener('pause', _sadPauseHandler); _sadPauseHandler = null; } } catch (e) { }
    }

    function startLoveMusic() {
        try {
            // prefer WebAudio buffered main track
            wantMainPlaying = true;
            wantNoPlaying = false;
            pauseAllFilesExcept(null);
            loadBuffer('main').then(() => { playBuffer('main', { loop: true, volume: 0.36 }); }).catch(() => { audioMain.loop = true; audioMain.volume = 0.36; playFileAudio(audioMain); });
        } catch (e) { console.warn('startLoveMusic error', e); }
    }
    function stopLoveMusic() {
        try { wantMainPlaying = false; stopBuffer('main'); audioMain.pause(); audioMain.currentTime = 0; } catch (e) { }
    }

    // small helper to avoid injecting raw HTML
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/\"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }
})();

(function () {
    // disable right click
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // disable copy / cut / paste
    ['copy', 'cut', 'paste'].forEach(evt => document.addEventListener(evt, function (e) { e.preventDefault(); }));

    // disable selectstart for non-inputs
    document.addEventListener('selectstart', function (e) {
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return; // allow selecting in fields
        e.preventDefault();
    });

    // block common devtools keys: F12, Ctrl+Shift+I/J, Ctrl+U, Ctrl+S
    document.addEventListener('keydown', function (e) {
        const key = e.key || '';
        if (e.keyCode === 123) { e.preventDefault(); }
        if (e.ctrlKey && e.shiftKey && (key === 'I' || key === 'i' || key === 'J' || key === 'j')) e.preventDefault();
        // Prevent Ctrl+S (Windows/Linux) and Command+S (macOS) as requested.
        if ((e.ctrlKey || e.metaKey) && (key === 'U' || key === 'u' || key === 'S' || key === 's')) {
            e.preventDefault();
        }
    });

    // simple mutation observer to re-apply user-select none if DOM changes
    const observer = new MutationObserver(() => {
        try { document.body.style.userSelect = document.body.style.userSelect || 'none'; } catch (e) { }
    });
    observer.observe(document.documentElement || document.body, { childList: true, subtree: true });
})();
