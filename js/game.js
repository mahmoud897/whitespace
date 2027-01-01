/* WHITESPACE v2.2.0 — Studio Canvas Engine, SLICE Ribbons, Pure/Graze, Daily Trial & Flow Director */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});
  const CFG = WS.CONFIG;
  let rngFn = Math.random;

  /* -----------------------------------------------------------------------
   * Math, Palette & Easing Curves
   * ----------------------------------------------------------------------- */
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + rngFn() * (max - min);
  const randInt = (min, max) => Math.floor(rand(min, max + 1));
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
    const t = clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function hexToRgb(hex) {
    const s = String(hex || '#0057FF').replace('#', '');
    if (s.length !== 6) return [0, 87, 255];
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }

  let cachedPalKey = '';
  let cachedPal = null;
  function getPalette() {
    const s = (WS.DB && WS.DB.getSnapshot().profile.settings) || {};
    const themeId = s.theme && CFG.THEMES && CFG.THEMES[s.theme] ? s.theme : 'paper';
    const cb = Boolean(s.colorblindMode);
    const key = `${themeId}_${cb ? 1 : 0}`;
    if (cachedPal && cachedPalKey === key) return cachedPal;
    const base = (CFG.THEMES && CFG.THEMES[themeId]) || CFG.COLORS;
    const overrides = cb && CFG.COLORBLIND_OVERRIDES
      ? (base.darkMode ? CFG.COLORBLIND_OVERRIDES.dark : CFG.COLORBLIND_OVERRIDES.light)
      : null;
    const pal = Object.assign({}, CFG.COLORS, base, overrides || {});
    pal._rgbCobalt = hexToRgb(pal.cobalt);
    pal._rgbAmber = hexToRgb(pal.amber);
    pal._rgbCrimson = hexToRgb(pal.crimson);
    cachedPalKey = key;
    cachedPal = pal;
    return pal;
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const x = clamp(t, 0, 1) - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  }

  function easeInBack(t) {
    const c1 = 1.70158;
    const x = clamp(t, 0, 1);
    return (c1 + 1) * x * x * x - c1 * x * x;
  }

  function easeOutExpo(t) {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t, 0, 1));
  }

  function lerpRgb(c1, c2, t) {
    const u = clamp(t, 0, 1);
    const r = Math.round(lerp(c1[0], c2[0], u));
    const g = Math.round(lerp(c1[1], c2[1], u));
    const b = Math.round(lerp(c1[2], c2[2], u));
    return `rgb(${r},${g},${b})`;
  }

  function getArcColor(ratio, isRush) {
    const pal = getPalette();
    if (ratio >= 0.55) {
      return isRush
        ? pal.amber
        : lerpRgb(pal._rgbAmber, pal._rgbCobalt, (ratio - 0.55) / 0.45);
    }
    if (ratio >= 0.28) {
      return lerpRgb(pal._rgbCrimson, pal._rgbAmber, (ratio - 0.28) / 0.27);
    }
    return pal.crimson;
  }

  function formatMMSS(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function formatMMSSUp(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function formatMs(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return '—';
    return `${(ms / 1000).toFixed(2)}s`;
  }

  function weightedPick(entries) {
    let total = 0;
    for (let i = 0; i < entries.length; i++) total += entries[i].weight;
    if (total <= 0) return entries[0].key;
    let roll = rngFn() * total;
    for (let i = 0; i < entries.length; i++) {
      roll -= entries[i].weight;
      if (roll <= 0) return entries[i].key;
    }
    return entries[entries.length - 1].key;
  }

  /* -----------------------------------------------------------------------
   * DOM Cache
   * ----------------------------------------------------------------------- */
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const dom = {
    vignetteOverlay: document.getElementById('vignetteOverlay'),
    hud: document.getElementById('hud'),
    hudLives: document.getElementById('hudLives'),
    hudCombo: document.getElementById('hudCombo'),
    hudTimer: document.getElementById('hudTimer'),
    hudQuotaText: document.getElementById('hudQuotaText'),
    hudLevelProgress: document.getElementById('hudLevelProgress'),
    hudPbMarker: document.getElementById('hudPbMarker'),
    hudScore: document.getElementById('hudScore'),
    btnPulse: document.getElementById('btnPulse'),
    pulseFill: document.getElementById('pulseFill'),
    pulsePct: document.getElementById('pulsePct'),
    btnPauseHud: document.getElementById('btnPauseHud'),

    overlayCountdown: document.getElementById('overlayCountdown'),
    countdownNumber: document.getElementById('countdownNumber'),
    countdownSubtitle: document.getElementById('countdownSubtitle'),
    overlayMenu: document.getElementById('overlayMenu'),
    overlayPause: document.getElementById('overlayPause'),
    pauseSubtitle: document.getElementById('pauseSubtitle'),
    btnResume: document.getElementById('btnResume'),
    btnRestartPause: document.getElementById('btnRestartPause'),
    btnMenuPause: document.getElementById('btnMenuPause'),

    overlayLevelComplete: document.getElementById('overlayLevelComplete'),
    lcEyebrow: document.getElementById('lcEyebrow'),
    lcTitle: document.getElementById('lcTitle'),
    lcStarsRow: document.getElementById('lcStarsRow'),
    lcGradeBadge: document.getElementById('lcGradeBadge'),
    lcSubtitle: document.getElementById('lcSubtitle'),
    lcStarTip: document.getElementById('lcStarTip'),
    lcXpGain: document.getElementById('lcXpGain'),
    lcRankStatus: document.getElementById('lcRankStatus'),
    lcXpFill: document.getElementById('lcXpFill'),
    lcXpNumbers: document.getElementById('lcXpNumbers'),
    lcScore: document.getElementById('lcScore'),
    lcAccuracy: document.getElementById('lcAccuracy'),
    lcTimeLeft: document.getElementById('lcTimeLeft'),
    lcCombo: document.getElementById('lcCombo'),
    lcReaction: document.getElementById('lcReaction'),
    lcCleared: document.getElementById('lcCleared'),
    lcStyleStats: document.getElementById('lcStyleStats'),
    btnNextLevel: document.getElementById('btnNextLevel'),
    btnReplayLevel: document.getElementById('btnReplayLevel'),
    btnMenuLc: document.getElementById('btnMenuLc'),

    overlayGameOver: document.getElementById('overlayGameOver'),
    goEyebrow: document.getElementById('goEyebrow'),
    goNewBest: document.getElementById('goNewBest'),
    goTitle: document.getElementById('goTitle'),
    goSubtitle: document.getElementById('goSubtitle'),
    goImproveTip: document.getElementById('goImproveTip'),
    goXpGain: document.getElementById('goXpGain'),
    goRankStatus: document.getElementById('goRankStatus'),
    goXpFill: document.getElementById('goXpFill'),
    goXpNumbers: document.getElementById('goXpNumbers'),
    goScore: document.getElementById('goScore'),
    goPrimaryLabel: document.getElementById('goPrimaryLabel'),
    goLevel: document.getElementById('goLevel'),
    goCleared: document.getElementById('goCleared'),
    goAccuracy: document.getElementById('goAccuracy'),
    goCombo: document.getElementById('goCombo'),
    goFastestLabel: document.getElementById('goFastestLabel'),
    goFastest: document.getElementById('goFastest'),
    goStyleStats: document.getElementById('goStyleStats'),
    btnRetryLevel: document.getElementById('btnRetryLevel'),
    btnOpenMapGo: document.getElementById('btnOpenMapGo'),
    btnMenuGo: document.getElementById('btnMenuGo')
  };

  /* -----------------------------------------------------------------------
   * Runtime State
   * ----------------------------------------------------------------------- */
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = 1;
  let animTime = 0;
  let lastFrameTs = 0;
  let wakeLock = null;

  // 'MENU' | 'COUNTDOWN' | 'PLAYING' | 'PAUSED' | 'LEVEL_COMPLETE' | 'GAME_OVER'
  let gameState = 'MENU';
  let runMode = 'campaign'; // 'campaign' | 'limitless' | 'daily'
  let activeLevelCfg = CFG.CAMPAIGN_LEVELS[0];
  let activeDailyInfo = null;
  let activeDiff = CFG.DIFFICULTIES.standard;
  let bossPhaseIdx = -1;
  let limitlessTierIdx = 0;
  let directorAdapt = 0;
  let suddenDeath = false;
  let intenseStreak = 0;
  let justTookDamage = false;

  let score = 0;
  let lives = 3;
  let maxLives = 4;
  let livesLost = 0;
  let combo = 0;
  let maxCombo = 0;
  let wavesCleared = 0;
  let timeRemaining = 60;
  let timeElapsed = 0;
  let rushMomentum = 1.0;
  let hitOverdrive = false;
  let pulseCharge = 100;
  let pulseSlowTimer = 0;
  let damageGraceTimer = 0;
  let hitStopTimer = 0;
  let maxPulseClearRun = 0;
  let siegeBreaksRun = 0;
  let runnerCatchesRun = 0;
  let dotsPurgedRun = 0;
  let pureHitsRun = 0;
  let grazesRun = 0;
  let slicesCompletedRun = 0;
  let lastTickSecond = -1;
  let lastIterMode = '';
  let secondLastIterMode = '';
  let prevWaveMode = '';
  let wavePhase = 'IDLE'; // 'IDLE' | 'CLEAR_STAMP' | 'INTRO' | 'ACTIVE'
  let waveTrans = null;
  let pendingWave = null;
  let pendingPhaseHeader = '';
  let seenModesInRun = new Set();
  let centerNotice = null;
  let chainWrongArrow = null;
  let timeSinceBonus = 0;
  let countdownStep = 3;
  let countdownTimer = 0;
  let lastCountdownSec = -1;
  let shakeAmp = 0;
  let shakePhase = 0;
  let vignetteTimeout = null;

  // Input Buffering, Coyote Grace & PB Pace Tracking
  let bufferedTap = null;
  let holdGraceTimer = 0;
  let pendingChainTap = null;
  let pbTargetScore = 0;
  let pbPaceSplits = [];
  let runPaceSplits = [];
  let passedPbMidRun = false;
  let paceDeltaTimer = 0;
  let lastSplitIdx = -1;

  let hits = 0;
  let clicks = 0;
  let reactionSum = 0;
  let reactionCount = 0;
  let fastestMs = Infinity;

  // Entities
  let blackDots = [];
  let ghostTargets = [];
  let hitGhosts = [];
  let iteration = null;
  let bonusOrb = null;
  let particles = [];
  let shockwaves = [];
  let connectors = [];
  let floaters = [];
  let grazeArcs = [];
  let warpTraces = [];
  let cursorTrail = [];
  let lastHitPos = null;
  let activePointers = new Map();
  let holdingTarget = null;
  let holdPointerId = null;
  let holdTickAccum = 0;
  let primaryCursor = { x: viewW * 0.5, y: viewH * 0.5, active: false };

  const isCoarsePointer = () => {
    try { return window.matchMedia && window.matchMedia('(pointer: coarse)').matches; } catch (_) { return false; }
  };

  /* -----------------------------------------------------------------------
   * Wake Lock & Viewport
   * ----------------------------------------------------------------------- */
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLock && document.visibilityState === 'visible') {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (_) {}
  }

  function releaseWakeLock() {
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
  }

  function resizeCanvas() {
    viewW = Math.max(320, window.innerWidth);
    viewH = Math.max(320, window.innerHeight);
    dpr = clamp(window.devicePixelRatio || 1, 1, CFG.MAX_CANVAS_DPR);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    canvas.style.width = `${viewW}px`;
    canvas.style.height = `${viewH}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const b = getPlayBounds();
    for (let i = 0; i < blackDots.length; i++) {
      const d = blackDots[i];
      d.x = clamp(d.x, b.left + d.radius, b.right - d.radius);
      d.y = clamp(d.y, b.top + d.radius, b.bottom - d.radius);
    }
    if (iteration && iteration.targets) {
      for (let i = 0; i < iteration.targets.length; i++) {
        const t = iteration.targets[i];
        t.x = clamp(t.x, b.left + t.radius, b.right - t.radius);
        t.y = clamp(t.y, b.top + t.radius, b.bottom - t.radius);
      }
    }
  }

  function getPlayBounds() {
    const topHud = 64;
    const bottomSafe = viewW <= 720 ? 86 : 36;
    return { left: 26, right: viewW - 26, top: topHud, bottom: viewH - bottomSafe };
  }

  function getAreaFactor() {
    return clamp((viewW * viewH) / (1280 * 720), 0.50, 1.50);
  }

  function getPan(x) {
    return clamp((x / Math.max(1, viewW)) * 2 - 1, -0.82, 0.82);
  }

  /* -----------------------------------------------------------------------
   * UI Visibility & HUD Updates (Zero HUD Peek Behind Result Sheets!)
   * ----------------------------------------------------------------------- */
  function setOverlayVisibility(state) {
    const inHudState = state === 'COUNTDOWN' || state === 'PLAYING' || state === 'PAUSED';
    dom.overlayMenu.classList.toggle('hidden', state !== 'MENU');
    dom.overlayCountdown.classList.toggle('hidden', state !== 'COUNTDOWN');
    dom.overlayPause.classList.toggle('hidden', state !== 'PAUSED');
    dom.overlayLevelComplete.classList.toggle('hidden', state !== 'LEVEL_COMPLETE');
    dom.overlayGameOver.classList.toggle('hidden', state !== 'GAME_OVER');
    dom.hud.classList.toggle('hidden', !inHudState);
    dom.btnPulse.classList.toggle('hidden', state !== 'PLAYING');
    document.body.classList.toggle('playing', state === 'PLAYING');
    document.body.classList.toggle('in-session', state !== 'MENU');

    if (state !== 'PLAYING' && state !== 'COUNTDOWN' && WS.UI && typeof WS.UI.flushToasts === 'function') {
      WS.UI.flushToasts();
    }
  }

  function queueCenterNote(text, accent) {
    centerNotice = {
      text,
      color: accent || getPalette().amber,
      age: 0,
      life: 1.15
    };
  }

  function flashVignette(kind, ms = 420) {
    if (vignetteTimeout) clearTimeout(vignetteTimeout);
    dom.vignetteOverlay.classList.remove('damage', 'pulse', 'clear');
    void dom.vignetteOverlay.offsetWidth;
    dom.vignetteOverlay.classList.add(kind);
    vignetteTimeout = setTimeout(() => {
      dom.vignetteOverlay.classList.remove(kind);
      vignetteTimeout = null;
    }, ms);
  }

  function renderLives(effect = '') {
    let html = '';
    for (let i = 0; i < maxLives; i++) {
      const alive = i < lives;
      let cls = alive ? 'heart-icon' : 'heart-icon lost';
      if (effect === 'damage' && i === lives) cls += ' shake';
      if (effect === 'heal' && i === lives - 1) cls += ' healed';
      html += `<span class="${cls}">${CFG.HEART_SVG}</span>`;
    }
    dom.hudLives.innerHTML = html;
  }

  function getComboMultiplier() {
    if (combo >= 25) return 8;
    if (combo >= 18) return 6;
    if (combo >= 12) return 4;
    if (combo >= 7) return 3;
    if (combo >= 3) return 2;
    return 1;
  }

  function getComboMultiplierFrom(c) {
    if (c >= 25) return 8;
    if (c >= 18) return 6;
    if (c >= 12) return 4;
    if (c >= 7) return 3;
    if (c >= 3) return 2;
    return 1;
  }

  function bumpComboUI() {
    dom.hudCombo.classList.toggle('hidden', combo < 3);
    dom.hudCombo.textContent = `×${getComboMultiplier()}`;
    dom.hudCombo.classList.toggle('warm', combo >= 5 && combo < 12);
    dom.hudCombo.classList.toggle('fever', combo >= 12);
    dom.hudCombo.classList.remove('pop');
    void dom.hudCombo.offsetWidth;
    dom.hudCombo.classList.add('pop');
  }

  function updateVignetteAmbient() {
    dom.vignetteOverlay.classList.toggle('fever', gameState === 'PLAYING' && combo >= 12 && !suddenDeath);
    dom.vignetteOverlay.classList.toggle('overdrive', gameState === 'PLAYING' && rushMomentum >= 1.75 && !suddenDeath);
    dom.vignetteOverlay.classList.toggle('sudden', gameState === 'PLAYING' && suddenDeath);
  }

  function updateHUD() {
    if (runMode === 'campaign' || runMode === 'daily') {
      dom.hudTimer.textContent = suddenDeath ? 'SPRINT' : formatMMSS(timeRemaining);
      dom.hudTimer.classList.toggle('urgent', suddenDeath || (timeRemaining <= 10 && gameState === 'PLAYING'));
      dom.hudQuotaText.textContent = `${wavesCleared}/${activeLevelCfg.quota}`;
      const qp = clamp(wavesCleared / activeLevelCfg.quota, 0, 1);
      dom.hudLevelProgress.style.width = `${(qp * 100).toFixed(1)}%`;
      dom.hudLevelProgress.classList.toggle('near-end', qp >= 0.80);
      if (dom.hudPbMarker) {
        const showTick = pbTargetScore > 0 || (timeElapsed > 0 && activeLevelCfg.duration > 0);
        dom.hudPbMarker.classList.toggle('hidden', !showTick);
        if (showTick) {
          const timePct = clamp(timeElapsed / Math.max(1, activeLevelCfg.duration), 0, 1) * 100;
          dom.hudPbMarker.style.left = `${timePct.toFixed(1)}%`;
        }
      }
    } else {
      const tier = getCurrentLimitlessTier();
      dom.hudTimer.textContent = formatMMSSUp(timeElapsed);
      dom.hudTimer.classList.remove('urgent');
      dom.hudQuotaText.textContent = `W${wavesCleared}`;
      const next = CFG.LIMITLESS_TIERS[tier.tier];
      const pct = next
        ? clamp((wavesCleared + 1 - tier.minWave) / Math.max(1, next.minWave - tier.minWave), 0, 1)
        : 1;
      dom.hudLevelProgress.style.width = `${(pct * 100).toFixed(1)}%`;
      dom.hudLevelProgress.classList.toggle('near-end', pct >= 0.85);
      if (dom.hudPbMarker) {
        const showPb = pbTargetScore > 0;
        dom.hudPbMarker.classList.toggle('hidden', !showPb);
        if (showPb) {
          dom.hudPbMarker.style.left = `${clamp((score / pbTargetScore) * 100, 2, 100).toFixed(1)}%`;
        }
      }
    }

    dom.hudScore.textContent = Math.floor(score).toLocaleString();

    const pct = clamp(pulseCharge, 0, 100);
    dom.pulseFill.style.transform = `scaleY(${(pct / 100).toFixed(3)})`;
    dom.pulsePct.textContent = `${Math.floor(pct)}%`;
    const ready = pct >= 100;
    dom.btnPulse.classList.toggle('ready', ready);
    dom.btnPulse.disabled = !ready || gameState !== 'PLAYING';
  }

  /* -----------------------------------------------------------------------
   * Juicy Studio FX: Hit Ghosts, Streak Sparks, Diamonds & Damped Shake
   * ----------------------------------------------------------------------- */
  function spawnParticles(x, y, count, color, sMin = 70, sMax = 260, style = 'mixed') {
    if (particles.length > 280) return;
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(sMin, sMax);
      const kind = style === 'mixed'
        ? (i % 3 === 0 ? 'streak' : i % 3 === 1 ? 'diamond' : 'dot')
        : style;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        size: kind === 'streak' ? rand(7, 15) : rand(2.6, 5.8),
        color, alpha: 1, life: rand(0.24, 0.52), age: 0, drag: rand(0.88, 0.94),
        kind, angle: a
      });
    }
  }

  function spawnHitGhost(x, y, radius, color) {
    hitGhosts.push({ x, y, radius, color, age: 0, life: 0.20 });
  }

  function spawnShockwave(x, y, maxRadius, color, lineWidth = 3, duration = 0.42, fillAlpha = 0) {
    shockwaves.push({ x, y, radius: 8, maxRadius, color, lineWidth, duration, age: 0, fillAlpha });
  }

  function spawnFloater(x, y, text, color, size = 14, life = 0.72) {
    const pal = getPalette();
    const lift = isCoarsePointer() ? -22 : 0;
    floaters.push({ x, y: y + lift, vy: -58, text, color: color || pal.floaterInk, size, life, age: 0 });
  }

  function spawnConnector(x1, y1, x2, y2, color) {
    connectors.push({ x1, y1, x2, y2, color: color || getPalette().cobalt, life: 0.44, age: 0 });
  }

  function spawnGrazeArc(x1, y1, x2, y2, color) {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / len;
    const ny = dx / len;
    const pts = [
      { x: x1, y: y1 },
      { x: lerp(x1, x2, 0.33) + nx * (Math.random() - 0.5) * 14, y: lerp(y1, y2, 0.33) + ny * (Math.random() - 0.5) * 14 },
      { x: lerp(x1, x2, 0.67) + nx * (Math.random() - 0.5) * 14, y: lerp(y1, y2, 0.67) + ny * (Math.random() - 0.5) * 14 },
      { x: x2, y: y2 }
    ];
    grazeArcs.push({ pts, mx, my, color: color || getPalette().cobalt, life: 0.24, age: 0 });
  }

  function spawnWarpTrace(x1, y1, x2, y2) {
    warpTraces.push({ x1, y1, x2, y2, life: 0.52, age: 0 });
  }

  function addShake(amount) {
    const s = WS.DB.getSnapshot().profile.settings;
    if (!s.shakeEnabled) return;
    shakeAmp = Math.min(14, Math.max(shakeAmp, amount));
  }

  function updateFX(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) { particles.splice(i, 1); continue; }
      const damp = Math.pow(p.drag, dt * 60);
      p.vx *= damp; p.vy *= damp;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.alpha = 1 - Math.pow(p.age / p.life, 1.5);
    }
    for (let i = hitGhosts.length - 1; i >= 0; i--) {
      hitGhosts[i].age += dt;
      if (hitGhosts[i].age >= hitGhosts[i].life) hitGhosts.splice(i, 1);
    }
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.duration) { shockwaves.splice(i, 1); continue; }
      sw.radius = lerp(8, sw.maxRadius, easeOutExpo(sw.age / sw.duration));
    }
    for (let i = connectors.length - 1; i >= 0; i--) {
      connectors[i].age += dt;
      if (connectors[i].age >= connectors[i].life) connectors.splice(i, 1);
    }
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.age += dt;
      if (f.age >= f.life) { floaters.splice(i, 1); continue; }
      f.y += f.vy * dt;
      f.vy *= Math.pow(0.90, dt * 60);
    }
    for (let i = grazeArcs.length - 1; i >= 0; i--) {
      grazeArcs[i].age += dt;
      if (grazeArcs[i].age >= grazeArcs[i].life) grazeArcs.splice(i, 1);
    }
    for (let i = warpTraces.length - 1; i >= 0; i--) {
      warpTraces[i].age += dt;
      if (warpTraces[i].age >= warpTraces[i].life) warpTraces.splice(i, 1);
    }
    if (centerNotice) {
      centerNotice.age += dt;
      if (centerNotice.age >= centerNotice.life) centerNotice = null;
    }
    if (chainWrongArrow) {
      chainWrongArrow.age += dt;
      if (chainWrongArrow.age >= chainWrongArrow.life) chainWrongArrow = null;
    }
    if (paceDeltaTimer > 0) {
      paceDeltaTimer = Math.max(0, paceDeltaTimer - dt);
    }
    for (let i = cursorTrail.length - 1; i >= 0; i--) {
      cursorTrail[i].age += dt;
      if (cursorTrail[i].age >= 0.22) cursorTrail.splice(i, 1);
    }
    if (shakeAmp > 0.05) {
      shakePhase += dt * 52;
      shakeAmp *= Math.pow(0.82, dt * 60);
    } else {
      shakeAmp = 0;
    }
  }

  /* -----------------------------------------------------------------------
   * Mode / Tier Resolution
   * ----------------------------------------------------------------------- */
  function getCurrentLimitlessTier() {
    let cur = CFG.LIMITLESS_TIERS[0];
    for (let i = 0; i < CFG.LIMITLESS_TIERS.length; i++) {
      if (wavesCleared + 1 >= CFG.LIMITLESS_TIERS[i].minWave) cur = CFG.LIMITLESS_TIERS[i];
    }
    return cur;
  }

  function getActiveBossPhase() {
    if (runMode !== 'campaign' || !activeLevelCfg.bossPhases) return null;
    let chosen = activeLevelCfg.bossPhases[0];
    for (let i = 0; i < activeLevelCfg.bossPhases.length; i++) {
      if (timeElapsed >= activeLevelCfg.bossPhases[i].startSec) chosen = activeLevelCfg.bossPhases[i];
    }
    return chosen;
  }

  function getEnvParams() {
    const area = getAreaFactor();
    if (gameState === 'MENU') {
      return { dotTarget: Math.round(clamp(22 * area, 12, 32)), speed: 0.58, telegraph: 0.58, dotTypes: ['drift', 'pulse'] };
    }
    if (runMode === 'limitless') {
      const tier = getCurrentLimitlessTier();
      const extraWaves = Math.max(0, wavesCleared - 90);
      const count = (tier.baseDots + extraWaves * 0.15) * area * activeDiff.densityMult * (1 + directorAdapt * 0.22);
      return {
        dotTarget: Math.round(clamp(count, 8, Math.round(96 * area))),
        speed: tier.speed * activeDiff.speedMult * (1 + directorAdapt * 0.22),
        telegraph: clamp(tier.telegraph - directorAdapt * 0.05, 0.34, 0.65),
        dotTypes: tier.dotTypes
      };
    }
    if (runMode === 'daily') {
      const p = clamp(timeElapsed / Math.max(1, activeLevelCfg.duration), 0, 1);
      const base = lerp(activeLevelCfg.dotStart, activeLevelCfg.dotEnd, Math.pow(p, 0.90));
      return {
        dotTarget: Math.round(clamp(base * area * activeDiff.densityMult, 8, Math.round(88 * area))),
        speed: activeLevelCfg.speed * activeDiff.speedMult,
        telegraph: clamp(activeLevelCfg.telegraph - p * 0.04, 0.36, 0.62),
        dotTypes: activeLevelCfg.dotTypes
      };
    }
    const p = clamp(timeElapsed / Math.max(1, activeLevelCfg.duration), 0, 1);
    const bp = getActiveBossPhase();
    const base = lerp(activeLevelCfg.dotStart, activeLevelCfg.dotEnd, Math.pow(p, 0.90));
    return {
      dotTarget: Math.round(clamp(base * area * activeDiff.densityMult, 6, Math.round(96 * area))),
      speed: activeLevelCfg.speed * activeDiff.speedMult * (bp ? bp.speedMult : 1),
      telegraph: clamp(activeLevelCfg.telegraph - p * 0.04, 0.35, 0.64),
      dotTypes: bp ? bp.dotTypes : activeLevelCfg.dotTypes
    };
  }

  /* -----------------------------------------------------------------------
   * Living Ink Void System
   * ----------------------------------------------------------------------- */
  function spawnBlackDot(opts = {}) {
    const env = getEnvParams();
    const b = gameState === 'MENU'
      ? { left: 16, right: viewW - 16, top: 16, bottom: viewH - 16 }
      : getPlayBounds();

    const baseRadius = opts.radius || rand(14, clamp(28 + (activeLevelCfg.level || 1) * 1.1, 26, 39));
    let x = opts.x;
    let y = opts.y;
    let placed = x !== undefined && y !== undefined;

    if (!placed) {
      for (let a = 0; a < 28; a++) {
        const cx = rand(b.left + baseRadius, b.right - baseRadius);
        const cy = rand(b.top + baseRadius, b.bottom - baseRadius);
        let tooClose = false;
        activePointers.forEach((p) => {
          if (dist(cx, cy, p.x, p.y) < baseRadius + 56) tooClose = true;
        });
        if (gameState !== 'MENU' && (tooClose || (primaryCursor.active && dist(cx, cy, primaryCursor.x, primaryCursor.y) < baseRadius + 50))) continue;

        let blocked = false;
        if (iteration && iteration.targets) {
          for (let i = 0; i < iteration.targets.length; i++) {
            const wt = iteration.targets[i];
            if (!wt.hit && dist(cx, cy, wt.x, wt.y) < baseRadius + wt.radius + 20) { blocked = true; break; }
          }
        }
        if (blocked) continue;
        if (bonusOrb && dist(cx, cy, bonusOrb.x, bonusOrb.y) < baseRadius + bonusOrb.radius + 18) continue;
        x = cx; y = cy; placed = true; break;
      }
    }
    if (!placed) return null;

    const type = opts.type || env.dotTypes[randInt(0, env.dotTypes.length - 1)];
    const telegraphDuration = opts.telegraphDuration !== undefined ? opts.telegraphDuration : env.telegraph;
    const lifeDuration = opts.lifeDuration !== undefined ? opts.lifeDuration : (gameState === 'MENU' ? rand(3.5, 7) : clamp(rand(2.1, 5.6) - env.speed * 0.45, 1.75, 5.8));
    const ang = rand(0, Math.PI * 2);
    const spd = (type === 'drift' || type === 'vortex' ? rand(34, 72) : 0) * env.speed;

    const dot = {
      x: clamp(x, b.left + baseRadius, b.right - baseRadius),
      y: clamp(y, b.top + baseRadius, b.bottom - baseRadius),
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      trail: [],
      baseRadius,
      radius: 0,
      state: 'telegraph',
      stateTime: 0,
      telegraphDuration,
      lifeDuration,
      vanishDuration: 0.28,
      type,
      phase: rand(0, Math.PI * 2),
      pulseAmp: type === 'pulse' ? rand(0.12, 0.22) : 0.04,
      orbitAnchor: null,
      orbitRadius: 0,
      orbitSpeed: rand(1.1, 1.9) * (Math.random() < 0.5 ? 1 : -1) * env.speed,
      hitFlash: 0,
      canSplit: type === 'splitter' && !opts.isChild,
      isSiege: Boolean(opts.isSiege),
      siegeTarget: opts.siegeTarget || null,
      siegeStartDist: opts.siegeStartDist || 120,
      phantomTimer: rand(1.1, 2.0),
      phantomAlpha: 1,
      lastGrazeTime: -10
    };

    if ((type === 'orbit' || type === 'vortex') && !dot.isSiege && iteration && iteration.targets.length > 0) {
      const alive = iteration.targets.filter((t) => !t.hit);
      if (alive.length > 0) {
        const anchor = alive[randInt(0, alive.length - 1)];
        dot.orbitAnchor = anchor;
        dot.orbitRadius = anchor.radius + baseRadius + rand(type === 'vortex' ? 40 : 30, 62);
      } else {
        dot.type = 'drift';
      }
    } else if (type === 'orbit' && !dot.isSiege) {
      dot.type = 'pulse';
    }

    blackDots.push(dot);
    return dot;
  }

  function updateBlackDots(dt) {
    const env = getEnvParams();
    const b = gameState === 'MENU'
      ? { left: 10, right: viewW - 10, top: 10, bottom: viewH - 10 }
      : getPlayBounds();

    let living = 0;
    for (let i = 0; i < blackDots.length; i++) {
      const bd = blackDots[i];
      if (bd.state !== 'vanishing' && !bd.isSiege) living++;
    }
    if (living < env.dotTarget) {
      const deficit = env.dotTarget - living;
      if (rngFn() < clamp(dt * (4.2 + deficit * 0.58), 0, 1)) spawnBlackDot();
    }

    for (let i = blackDots.length - 1; i >= 0; i--) {
      const d = blackDots[i];
      d.stateTime += dt;
      if (d.hitFlash > 0) d.hitFlash = Math.max(0, d.hitFlash - dt * 2.5);

      if (d.state === 'telegraph') {
        const t = clamp(d.stateTime / d.telegraphDuration, 0, 1);
        d.radius = d.baseRadius * (0.18 + 0.82 * easeOutExpo(t));
        if (d.stateTime >= d.telegraphDuration) {
          d.state = 'active';
          d.stateTime = 0;
          d.radius = d.baseRadius;
        }
      } else if (d.state === 'active') {
        // Spring overshoot pop-in
        const popScale = d.stateTime < 0.24 ? lerp(0.84, 1.0, easeOutBack(d.stateTime / 0.24)) : 1.0;
        const breathe = (d.type === 'pulse' || d.type === 'splitter')
          ? Math.sin(animTime * 3.8 + d.phase) * d.pulseAmp
          : 0;
        d.radius = Math.max(6, d.baseRadius * (popScale + breathe));

        if (d.isSiege) {
          if (!iteration || iteration.mode !== 'SIEGE' || !d.siegeTarget || d.siegeTarget.hit) {
            d.state = 'vanishing'; d.stateTime = 0; d.vanishDuration = 0.22;
          } else {
            const p = clamp(1 - iteration.timer / iteration.duration, 0, 1);
            const rDist = lerp(d.siegeStartDist, d.siegeTarget.radius + d.baseRadius * 0.35, Math.pow(p, 0.90));
            d.phase += d.orbitSpeed * 0.55 * dt;
            d.x = d.siegeTarget.x + Math.cos(d.phase) * rDist;
            d.y = d.siegeTarget.y + Math.sin(d.phase) * rDist;
          }
          continue;
        }

        if (d.type === 'phantom' && gameState === 'PLAYING') {
          d.phantomTimer -= dt;
          if (d.phantomTimer <= 0.38) d.phantomAlpha = clamp(d.phantomTimer / 0.38, 0.14, 1);
          if (d.phantomTimer <= 0) {
            const ox = d.x, oy = d.y;
            d.state = 'vanishing'; d.stateTime = 0; d.vanishDuration = 0.16;
            const nd = spawnBlackDot({ type: 'phantom', telegraphDuration: 0.45, radius: d.baseRadius });
            if (nd) spawnWarpTrace(ox, oy, nd.x, nd.y);
            continue;
          }
        }

        if ((d.type === 'orbit' || d.type === 'vortex') && d.orbitAnchor && !d.orbitAnchor.hit && iteration) {
          d.phase += d.orbitSpeed * dt;
          const pull = d.type === 'vortex' ? Math.sin(animTime * 2.2 + d.phase) * 14 : 0;
          const rr = Math.max(d.orbitAnchor.radius + d.baseRadius + 16, d.orbitRadius + pull);
          d.x = clamp(d.orbitAnchor.x + Math.cos(d.phase) * rr, b.left + d.baseRadius, b.right - d.baseRadius);
          d.y = clamp(d.orbitAnchor.y + Math.sin(d.phase) * rr, b.top + d.baseRadius, b.bottom - d.baseRadius);
          d.trail.push({ x: d.x, y: d.y });
          if (d.trail.length > 6) d.trail.shift();
        } else if (d.type === 'drift' || Math.hypot(d.vx, d.vy) > 4) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          if (d.x < b.left + d.baseRadius) { d.x = b.left + d.baseRadius; d.vx = Math.abs(d.vx); }
          else if (d.x > b.right - d.baseRadius) { d.x = b.right - d.baseRadius; d.vx = -Math.abs(d.vx); }
          if (d.y < b.top + d.baseRadius) { d.y = b.top + d.baseRadius; d.vy = Math.abs(d.vy); }
          else if (d.y > b.bottom - d.baseRadius) { d.y = b.bottom - d.baseRadius; d.vy = -Math.abs(d.vy); }

          const sp = Math.hypot(d.vx, d.vy);
          const cap = d.type === 'drift' ? 120 * env.speed : 14;
          if (sp > cap) {
            const damp = Math.pow(0.91, dt * 60);
            d.vx *= damp; d.vy *= damp;
          }
          if (d.type === 'drift' && gameState === 'PLAYING') {
            d.trail.push({ x: d.x, y: d.y });
            if (d.trail.length > 5) d.trail.shift();
          }

          if (gameState === 'MENU' && primaryCursor.active) {
            const cd = dist(d.x, d.y, primaryCursor.x, primaryCursor.y);
            if (cd < 130 && cd > 1) {
              const push = (1 - cd / 130) * 240 * dt;
              d.vx += ((d.x - primaryCursor.x) / cd) * push;
              d.vy += ((d.y - primaryCursor.y) / cd) * push;
            }
          }

          if (iteration && iteration.targets) {
            for (let j = 0; j < iteration.targets.length; j++) {
              const wt = iteration.targets[j];
              if (wt.hit) continue;
              const td = dist(d.x, d.y, wt.x, wt.y);
              const minC = wt.radius + d.baseRadius + 14;
              if (td < minC && td > 0.2) {
                const push = (minC - td) * 7.5 * dt;
                d.x += ((d.x - wt.x) / td) * push;
                d.y += ((d.y - wt.y) / td) * push;
              }
            }
          }
        }

        if (d.stateTime >= d.lifeDuration) {
          d.state = 'vanishing';
          d.stateTime = 0;
          if (d.canSplit && gameState === 'PLAYING' && blackDots.length < Math.round(92 * getAreaFactor())) {
            const cr = clamp(d.baseRadius * 0.64, 11, 18);
            for (let k = 0; k < 2; k++) {
              const a = rand(0, Math.PI * 2);
              spawnBlackDot({
                x: d.x + Math.cos(a) * (d.baseRadius + 24),
                y: d.y + Math.sin(a) * (d.baseRadius + 24),
                radius: cr, type: 'pulse', isChild: true, telegraphDuration: 0.50, lifeDuration: rand(2.2, 3.6)
              });
            }
          }
        }
      } else if (d.state === 'vanishing') {
        const t = clamp(d.stateTime / d.vanishDuration, 0, 1);
        d.radius = Math.max(0, d.baseRadius * (1 - easeInBack(t)));
        if (t >= 1) blackDots.splice(i, 1);
      }
    }
  }

  function clearDotsInRadius(x, y, radius, burstColor, includeSiege = false) {
    const pal = getPalette();
    const col = burstColor || pal.voidFill || pal.ink;
    let cleared = 0;
    for (let i = blackDots.length - 1; i >= 0; i--) {
      const d = blackDots[i];
      if (d.state === 'vanishing') continue;
      if (d.isSiege && !includeSiege) continue;
      if (dist(x, y, d.x, d.y) <= radius) {
        d.state = 'vanishing';
        d.stateTime = 0;
        d.vanishDuration = 0.22;
        d.canSplit = false;
        spawnParticles(d.x, d.y, 5, col, 60, 200, 'mixed');
        cleared++;
      }
    }
    dotsPurgedRun += cleared;
    return cleared;
  }

  function pushDotsAway(x, y, radius, strength = 220) {
    for (let i = 0; i < blackDots.length; i++) {
      const d = blackDots[i];
      if (d.state === 'vanishing' || d.isSiege) continue;
      const distance = dist(x, y, d.x, d.y);
      if (distance < radius && distance > 0.5) {
        const f = (1 - distance / radius) * strength;
        d.vx += ((d.x - x) / distance) * f;
        d.vy += ((d.y - y) / distance) * f;
      }
    }
  }

  /* -----------------------------------------------------------------------
   * 10 Challenge Waves, Ergonomic Safe Spawning & Flow Pacing Director
   * ----------------------------------------------------------------------- */
  function getPulseFabCenter() {
    const s = (WS.DB && WS.DB.getSnapshot().profile.settings) || {};
    const left = s.pulseHand === 'left';
    return { x: left ? 44 : viewW - 44, y: viewH - 46 };
  }

  function findSafeWhitePosition(radius, existing = [], minSpacing = 110) {
    const b = getPlayBounds();
    const fab = getPulseFabCenter();
    let best = null;
    let bestScore = -Infinity;

    for (let attempt = 0; attempt < 60; attempt++) {
      const x = rand(b.left + radius + 8, b.right - radius - 8);
      const y = rand(b.top + radius + 8, b.bottom - radius - 8);
      if (attempt < 48 && dist(x, y, fab.x, fab.y) < radius + 62) continue;
      let ok = true;
      for (let i = 0; i < existing.length; i++) {
        if (dist(x, y, existing[i].x, existing[i].y) < minSpacing) { ok = false; break; }
      }
      if (!ok) continue;

      let minClear = 9999;
      for (let i = 0; i < blackDots.length; i++) {
        const d = blackDots[i];
        if (d.state === 'vanishing') continue;
        const c = dist(x, y, d.x, d.y) - (d.baseRadius + radius);
        if (c < minClear) minClear = c;
      }
      if (minClear >= 20) return { x, y };
      if (minClear > bestScore) { bestScore = minClear; best = { x, y }; }
    }

    const fallback = best || { x: rand(b.left + radius + 24, b.right - radius - 24), y: rand(b.top + radius + 24, b.bottom - radius - 24) };
    for (let i = 0; i < blackDots.length; i++) {
      const d = blackDots[i];
      if (d.state === 'vanishing') continue;
      if (dist(fallback.x, fallback.y, d.x, d.y) < d.baseRadius + radius + 16) {
        d.state = 'vanishing'; d.stateTime = 0; d.vanishDuration = 0.20; d.canSplit = false;
      }
    }
    return fallback;
  }

  function makeTarget(x, y, radius, extra = {}) {
    return Object.assign({
      x, y, radius, baseRadius: radius, hit: false, spawnAge: 0, wrongFlash: 0,
      order: null, holdProgress: 0, holdRequired: 0.68, minRadius: 16, vx: 0, vy: 0, trail: []
    }, extra);
  }

  const INTENSE_MODES = new Set(['SIEGE', 'RUSH', 'BLINK', 'SLICE']);
  const BREATHER_MODES = new Set(['SINGLE', 'MULTI', 'OPEN_SPACE']);

  function chooseMode() {
    let entries;
    if (runMode === 'limitless') {
      const tier = getCurrentLimitlessTier();
      entries = tier.modes.map((k) => ({ key: k, weight: k === 'SINGLE' ? 10 : k === 'MULTI' ? 28 : 18 }));
    } else if (runMode === 'daily') {
      const sw = (activeDailyInfo && activeDailyInfo.modifier && activeDailyInfo.modifier.sliceWeight) || 18;
      entries = [
        { key: 'MULTI', weight: 24 },
        { key: 'OPEN_SPACE', weight: 14 },
        { key: 'CHAIN', weight: 14 },
        { key: 'HOLD', weight: 10 },
        { key: 'CASCADE', weight: 14 },
        { key: 'BLINK', weight: 16 },
        { key: 'RUSH', weight: 16 },
        { key: 'SIEGE', weight: 16 },
        { key: 'SLICE', weight: sw }
      ];
    } else {
      const bp = getActiveBossPhase();
      entries = bp ? bp.modes.map((k) => ({ key: k, weight: 20 })) : activeLevelCfg.modes;
    }

    const blocked = (lastIterMode && lastIterMode === secondLastIterMode) ? lastIterMode : null;
    let filtered = entries.filter((e) => e.weight > 0 && e.key !== blocked);

    // Flow Pacing Director: mercy breather after damage & natural pacing valleys
    if (justTookDamage) {
      const safe = filtered.filter((e) => e.key !== 'SIEGE');
      if (safe.length) {
        filtered = safe.map((e) => BREATHER_MODES.has(e.key) ? { key: e.key, weight: e.weight * 2.1 } : e);
      }
      justTookDamage = false;
    } else if (intenseStreak >= 4) {
      const calm = filtered.filter((e) => !INTENSE_MODES.has(e.key));
      if (calm.length) filtered = calm;
    }

    const chosen = weightedPick(filtered.length ? filtered : entries);
    if (INTENSE_MODES.has(chosen)) intenseStreak++;
    else intenseStreak = 0;

    secondLastIterMode = lastIterMode;
    lastIterMode = chosen;
    return chosen;
  }

  function checkVoidGraze(x, y, maxGap = 24) {
    const pal = getPalette();
    const grazeMult = (runMode === 'daily' && activeDailyInfo && activeDailyInfo.modifier && activeDailyInfo.modifier.grazeMult) || 1.0;
    let grazed = 0;
    for (let i = 0; i < blackDots.length && grazed < 2; i++) {
      const d = blackDots[i];
      if (d.state !== 'active') continue;
      if (animTime - (d.lastGrazeTime || -10) < 0.65) continue;
      const centerDist = dist(x, y, d.x, d.y);
      const gap = centerDist - d.radius;
      if (gap >= 0 && gap <= maxGap) {
        d.lastGrazeTime = animTime;
        grazed++;
        grazesRun++;
        const bonus = Math.round(75 * grazeMult * getComboMultiplier() * rushMomentum * activeDiff.scoreMult);
        score += bonus;
        pulseCharge = clamp(pulseCharge + 7 * grazeMult, 0, 100);
        const angle = Math.atan2(y - d.y, x - d.x);
        const ex = d.x + Math.cos(angle) * d.radius;
        const ey = d.y + Math.sin(angle) * d.radius;
        spawnGrazeArc(ex, ey, x, y, pal.cobalt);
        spawnParticles((ex + x) * 0.5, (ey + y) * 0.5, 6, pal.cobalt, 70, 200, 'streak');
        spawnFloater((ex + x) * 0.5, (ey + y) * 0.5 - 12, `GRAZE +${bonus}`, pal.cobalt, 12, 0.58);
        WS.Audio.playGraze(getPan(x));
      }
    }
    return grazed;
  }

  function showPaceDelta(delta) {
    const pal = getPalette();
    const ahead = delta >= 0;
    const sign = ahead ? '+' : '−';
    queueCenterNote(`${sign}${Math.abs(Math.round(delta)).toLocaleString()} VS PB`, ahead ? pal.emerald : pal.crimson);
  }

  function recordAndCheckPaceSplit() {
    if (runMode === 'limitless') {
      if (wavesCleared > 0 && wavesCleared % 5 === 0) {
        const idx = Math.floor(wavesCleared / 5) - 1;
        if (idx > lastSplitIdx) {
          lastSplitIdx = idx;
          runPaceSplits[idx] = Math.round(score);
          if (pbPaceSplits[idx] > 0) showPaceDelta(score - pbPaceSplits[idx]);
        }
      }
    } else if (activeLevelCfg && activeLevelCfg.quota > 0) {
      const frac = wavesCleared / activeLevelCfg.quota;
      const thresholds = [0.25, 0.50, 0.75, 1.0];
      for (let i = 0; i < thresholds.length; i++) {
        if (i > lastSplitIdx && frac >= thresholds[i]) {
          lastSplitIdx = i;
          runPaceSplits[i] = Math.round(score);
          if (pbPaceSplits[i] > 0 && i < 3) showPaceDelta(score - pbPaceSplits[i]);
        }
      }
    }
    if (pbTargetScore > 0 && !passedPbMidRun && score > pbTargetScore) {
      passedPbMidRun = true;
      WS.Audio.playPbBreak();
      queueCenterNote('NEW PERSONAL BEST!', getPalette().amber);
    }
  }

  function prepareNextWave() {
    const pal = getPalette();
    holdingTarget = null;
    holdPointerId = null;
    holdGraceTimer = 0;
    pendingChainTap = null;
    chainWrongArrow = null;
    iteration = null;

    const lvlNum = runMode === 'limitless' ? getCurrentLimitlessTier().tier : activeLevelCfg.level;
    const tm = activeDiff.timerMult * (runMode === 'limitless' ? clamp(1 - directorAdapt * 0.14, 0.80, 1.15) : 1);
    const mode = chooseMode();
    const touchBump = isCoarsePointer() ? 5 : 0;
    const targets = [];
    let duration = 2.4;
    let promptText = 'TAP TARGET';
    let calloutCount = 1;
    let extra = {};
    let openSpaceSurge = 0;
    let siegeRingCount = 0;
    let siegeAnchor = null;

    if (mode === 'SINGLE') {
      const r = clamp(34 - lvlNum * 0.9, 24, 34) + touchBump;
      const pos = findSafeWhitePosition(r, []);
      targets.push(makeTarget(pos.x, pos.y, r));
      duration = clamp((2.4 - lvlNum * 0.10) * tm, 1.15, 2.9);
      promptText = 'TAP TARGET';
    } else if (mode === 'MULTI') {
      const count = lvlNum <= 1 ? (rngFn() < 0.55 ? 2 : 3)
        : lvlNum <= 3 ? (rngFn() < 0.55 ? 3 : 4)
          : randInt(3, lvlNum >= 7 ? 5 : 4);
      const r = clamp(31 - count * 1.2 - lvlNum * 0.65, 21, 31) + touchBump;
      const sp = clamp(140 - count * 9, 86, 145);
      for (let i = 0; i < count; i++) {
        const pos = findSafeWhitePosition(r, targets, sp);
        targets.push(makeTarget(pos.x, pos.y, r));
      }
      duration = clamp((count === 2 ? 2.5 : count === 3 ? 2.15 : count === 4 ? 2.45 : 2.75) * tm, 1.75, 3.3);
      calloutCount = count;
      promptText = `TAP ${count} TARGETS`;
    } else if (mode === 'OPEN_SPACE') {
      openSpaceSurge = clamp(6 + lvlNum, 7, 15);
      const req = lvlNum <= 2 ? randInt(2, 3) : lvlNum <= 5 ? randInt(3, 4) : randInt(4, 5);
      duration = clamp((req * 0.85 + 0.55) * tm, 2.2, 4.8);
      calloutCount = req;
      promptText = `TAP ${req} EMPTY SPOTS`;
      extra = { required: req, completed: 0, claimedSpots: [], lastTapPop: 0 };
    } else if (mode === 'CHAIN') {
      const count = lvlNum <= 2 ? 3 : randInt(3, 4);
      const r = clamp(29 - lvlNum * 0.6, 23, 30) + touchBump;
      for (let i = 0; i < count; i++) {
        const pos = findSafeWhitePosition(r, targets, 108);
        targets.push(makeTarget(pos.x, pos.y, r, { order: i + 1 }));
      }
      duration = clamp((count * 0.72 + 0.65) * tm, 2.1, 4.2);
      calloutCount = count;
      promptText = `TAP 1 → ${count}`;
      extra = { nextOrder: 1, totalChain: count };
    } else if (mode === 'HOLD') {
      const r = clamp(37 - lvlNum * 0.6, 30, 38) + touchBump;
      const pos = findSafeWhitePosition(r, []);
      targets.push(makeTarget(pos.x, pos.y, r, { holdRequired: clamp(0.62 + lvlNum * 0.03, 0.62, 0.88) }));
      duration = clamp(2.55 * tm, 2.0, 3.4);
      promptText = 'PRESS & HOLD';
    } else if (mode === 'CASCADE') {
      const totalHops = lvlNum <= 3 ? 3 : randInt(3, 4);
      const r = clamp(31 - lvlNum * 0.6, 24, 31) + touchBump;
      const pos = findSafeWhitePosition(r, []);
      targets.push(makeTarget(pos.x, pos.y, r));
      duration = clamp((totalHops === 3 ? 2.75 : 3.2) * tm, 2.2, 4.0);
      calloutCount = totalHops;
      promptText = `FOLLOW ${totalHops} HOPS`;
      extra = { totalHops, completedHops: 0 };
    } else if (mode === 'BLINK') {
      const count = (lvlNum >= 7 && rngFn() < 0.5) ? 2 : 1;
      const startR = 46 + touchBump;
      for (let i = 0; i < count; i++) {
        const pos = findSafeWhitePosition(startR * 0.8, targets, 128);
        targets.push(makeTarget(pos.x, pos.y, startR, { baseRadius: startR, minRadius: 16 + touchBump }));
      }
      duration = clamp((count === 1 ? 1.8 : 2.15) * tm, 1.4, 2.7);
      calloutCount = count;
      promptText = count === 1 ? 'HIT FAST · SHRINKS' : 'HIT 2 · SHRINKS';
    } else if (mode === 'RUSH') {
      const r = clamp(30 - lvlNum * 0.4, 25, 31) + touchBump;
      const pos = findSafeWhitePosition(r, []);
      const ang = rand(0, Math.PI * 2);
      const speed = rand(145, 195 + lvlNum * 14) * activeDiff.speedMult;
      targets.push(makeTarget(pos.x, pos.y, r, { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed }));
      duration = clamp(2.45 * tm, 1.75, 3.2);
      promptText = 'CATCH RUNNER';
    } else if (mode === 'SIEGE') {
      const r = 30 + touchBump;
      const pos = findSafeWhitePosition(r + 65, []);
      const beacon = makeTarget(pos.x, pos.y, r);
      targets.push(beacon);
      duration = clamp((2.65 - lvlNum * 0.08) * tm, 1.75, 3.4);
      siegeRingCount = clamp(5 + Math.floor(lvlNum / 2), 5, 9);
      siegeAnchor = beacon;
      promptText = 'SMASH CENTER';
    } else if (mode === 'SLICE') {
      const b = getPlayBounds();
      const safeL = b.left + 44;
      const safeR = Math.max(safeL + 120, b.right - 44);
      const safeT = b.top + 38;
      const safeB = Math.max(safeT + 140, b.bottom - 52);
      const nodeCount = (lvlNum >= 8 || (runMode === 'daily' && activeDailyInfo && activeDailyInfo.modifier && activeDailyInfo.modifier.id === 'razor_slice')) ? 4 : 3;
      const r = 27 + touchBump;
      const midX = (safeL + safeR) * 0.5;
      const midY = (safeT + safeB) * 0.5;
      const spanX = Math.min(260, (safeR - safeL) * 0.78);
      const spanY = Math.min(220, (safeB - safeT) * 0.62);
      const baseAngle = rand(0, Math.PI);
      const dx = Math.cos(baseAngle);
      const dy = Math.sin(baseAngle);
      const nx = -dy;
      const ny = dx;
      const curveAmp = rand(26, 62) * (rngFn() < 0.5 ? 1 : -1);

      for (let i = 0; i < nodeCount; i++) {
        const u = i / Math.max(1, nodeCount - 1) - 0.5;
        const arcOffset = (1 - Math.pow(u * 2, 2)) * curveAmp;
        const sx = clamp(midX + dx * u * spanX + nx * arcOffset, safeL + r, safeR - r);
        const sy = clamp(midY + dy * u * spanY + ny * arcOffset, safeT + r, safeB - r);
        targets.push(makeTarget(sx, sy, r, { sliceIdx: i }));
      }
      duration = clamp((nodeCount === 4 ? 2.75 : 2.35) * tm, 1.85, 3.6);
      calloutCount = nodeCount;
      promptText = 'SWIPE THE LINE';
      extra = { sliceNodes: targets, sliceHitIndex: -1, sliceDir: 0, slicePointerId: null, sliceRibbon: [] };
    }

    const meta = (CFG.WAVE_CALLOUTS && CFG.WAVE_CALLOUTS[mode]) || { verb: promptText, sub: '' };
    const verb = meta.verb.replace('{n}', String(calloutCount));
    const isBossShift = Boolean(pendingPhaseHeader);
    const isNewOrChanged = !seenModesInRun.has(mode) || mode !== prevWaveMode || isBossShift;
    const introDur = isNewOrChanged
      ? 0.78
      : clamp(0.56 - (rushMomentum - 1) * 0.10, 0.44, 0.56);

    seenModesInRun.add(mode);
    prevWaveMode = mode;

    const accent = mode === 'OPEN_SPACE' || mode === 'HOLD'
      ? pal.emerald
      : mode === 'RUSH'
        ? pal.amber
        : mode === 'SIEGE'
          ? pal.crimson
          : pal.cobalt;

    const header = isBossShift
      ? pendingPhaseHeader
      : runMode === 'limitless'
        ? `WAVE ${wavesCleared + 1}`
        : `WAVE ${String(wavesCleared + 1).padStart(2, '0')} / ${activeLevelCfg.quota}`;
    pendingPhaseHeader = '';

    pendingWave = { mode, targets, duration, extra, promptText, openSpaceSurge, siegeRingCount, siegeAnchor, touchBump };
    wavePhase = 'INTRO';
    waveTrans = {
      kind: 'INTRO',
      timer: introDur,
      duration: introDur,
      waveNum: wavesCleared + 1,
      header,
      mode,
      verb,
      sub: isNewOrChanged ? meta.sub : '',
      accent,
      isBossShift
    };
    WS.Audio.playWaveIntro(isBossShift);
  }

  function activatePreparedWave() {
    if (!pendingWave) { prepareNextWave(); return; }
    const pal = getPalette();
    const pw = pendingWave;
    pendingWave = null;
    waveTrans = null;
    wavePhase = 'ACTIVE';

    if (pw.mode === 'OPEN_SPACE' && pw.openSpaceSurge > 0) {
      const maxCap = Math.round(96 * getAreaFactor());
      for (let i = 0; i < pw.openSpaceSurge; i++) {
        if (blackDots.length >= maxCap) break;
        spawnBlackDot({ telegraphDuration: 0.58 });
      }
    } else if (pw.mode === 'SIEGE' && pw.siegeAnchor) {
      const startDist = pw.siegeAnchor.radius + 108;
      for (let i = 0; i < pw.siegeRingCount; i++) {
        const a = (i / pw.siegeRingCount) * Math.PI * 2;
        const dot = spawnBlackDot({
          x: pw.siegeAnchor.x + Math.cos(a) * startDist,
          y: pw.siegeAnchor.y + Math.sin(a) * startDist,
          radius: 14,
          type: 'static',
          telegraphDuration: 0.42,
          lifeDuration: pw.duration + 1,
          isSiege: true,
          siegeTarget: pw.siegeAnchor,
          siegeStartDist: startDist
        });
        if (dot) dot.phase = a;
      }
    } else if (pw.mode === 'SLICE') {
      for (let i = blackDots.length - 1; i >= 0; i--) {
        const d = blackDots[i];
        if (d.state === 'vanishing') continue;
        for (let s = 0; s < pw.targets.length - 1; s++) {
          if (distToSegment(d.x, d.y, pw.targets[s].x, pw.targets[s].y, pw.targets[s + 1].x, pw.targets[s + 1].y) < 44 + d.baseRadius) {
            d.state = 'vanishing';
            d.stateTime = 0;
            d.vanishDuration = 0.2;
            d.canSplit = false;
            break;
          }
        }
      }
    }

    for (let i = 0; i < pw.targets.length; i++) {
      const col = pw.mode === 'RUSH' ? pal.amber : pw.mode === 'SIEGE' ? pal.crimson : pal.cobalt;
      spawnShockwave(pw.targets[i].x, pw.targets[i].y, pw.targets[i].radius * 2.4, col, 2.2, 0.36);
      spawnShockwave(pw.targets[i].x, pw.targets[i].y, pw.targets[i].radius * 1.65, pal.ink, 1.2, 0.24);
    }

    iteration = Object.assign({
      mode: pw.mode,
      targets: pw.targets,
      duration: pw.duration,
      timer: pw.duration,
      coyoteLeft: 0.090,
      inCoyote: false,
      startedAt: animTime,
      promptText: pw.promptText
    }, pw.extra);

    if (!bonusOrb && (rngFn() < 0.14 || (lives < maxLives && timeSinceBonus >= 42))) {
      const op = findSafeWhitePosition(24, pw.targets, 90);
      bonusOrb = { x: op.x, y: op.y, radius: 22 + pw.touchBump * 0.5, timer: 2.5, duration: 2.5, phase: rand(0, Math.PI * 2) };
      timeSinceBonus = 0;
      spawnShockwave(op.x, op.y, 58, pal.emerald, 2.4, 0.44);
    }

    // Consume 95ms input buffer for snappy transitions
    if (bufferedTap) {
      const bt = bufferedTap;
      bufferedTap = null;
      if (animTime <= bt.expiresAt && pw.mode !== 'HOLD' && pw.mode !== 'OPEN_SPACE' && pw.mode !== 'SLICE') {
        const pad = isCoarsePointer() ? 11 : 7;
        for (let i = 0; i < pw.targets.length; i++) {
          const t = pw.targets[i];
          if (pw.mode === 'CHAIN' && t.order !== 1) continue;
          if (!t.hit && dist(bt.x, bt.y, t.x, t.y) <= t.radius + pad) {
            resolveTargetTap(t, bt.x, bt.y);
            break;
          }
        }
      }
    }
  }

  function completeIteration() {
    if (!iteration) return;
    const pal = getPalette();
    const wasClutch = Boolean(iteration.inCoyote);
    wavesCleared++;
    pulseCharge = clamp(pulseCharge + 22, 0, 100);

    const ratioLeft = clamp(iteration.timer / iteration.duration, 0, 1);
    rushMomentum = clamp(rushMomentum + (ratioLeft > 0.42 ? 0.16 : 0.08), 1.0, 2.0);
    if (rushMomentum >= 2.0) hitOverdrive = true;

    const speedBonus = Math.round(130 * ratioLeft * getComboMultiplier() * rushMomentum * activeDiff.scoreMult);
    score += speedBonus + (wasClutch ? 100 : 0);
    if (wasClutch) WS.Audio.playClutchSave(getPan(lastHitPos ? lastHitPos.x : viewW * 0.5));
    else WS.Audio.playRoundClear(rushMomentum);

    if (runMode === 'limitless') {
      directorAdapt = clamp(directorAdapt + (ratioLeft > 0.45 ? 0.03 : 0.01), -0.25, 0.35);
      if (wavesCleared % 10 === 0) {
        if (lives < maxLives) {
          lives++;
          renderLives('heal');
          queueCenterNote(`WAVE ${wavesCleared} · +1 ♥`, pal.emerald);
        } else {
          score += 500;
          queueCenterNote(`WAVE ${wavesCleared} · +500 PTS`, pal.amber);
        }
        WS.Audio.playBonus();
      }
      const nextTierIdx = getCurrentLimitlessTier().tier - 1;
      if (nextTierIdx > limitlessTierIdx) {
        limitlessTierIdx = nextTierIdx;
        pendingPhaseHeader = `TIER ${CFG.LIMITLESS_TIERS[limitlessTierIdx].tier} · ${CFG.LIMITLESS_TIERS[limitlessTierIdx].name}`;
        WS.Audio.playBossShift();
      }
    }

    const cx = lastHitPos ? lastHitPos.x : viewW * 0.5;
    const cy = lastHitPos ? lastHitPos.y : viewH * 0.5;
    spawnFloater(cx, cy - 26, wasClutch ? `CLUTCH! +${speedBonus + 100}` : `+${speedBonus}`, wasClutch ? pal.amber : pal.emerald, wasClutch ? 16 : 15, 0.72);
    spawnShockwave(cx, cy, 88, wasClutch ? pal.amber : pal.emerald, 2.6, 0.36);

    recordAndCheckPaceSplit();
    iteration = null;
    chainWrongArrow = null;

    if (runMode === 'campaign' && wavesCleared >= activeLevelCfg.quota && lives > 0) {
      completeCampaignLevel();
      return;
    }
    if (runMode === 'daily' && wavesCleared >= activeLevelCfg.quota && lives > 0) {
      completeDailyTrial();
      return;
    }

    wavePhase = 'CLEAR_STAMP';
    waveTrans = {
      kind: 'CLEAR_STAMP',
      timer: 0.28,
      duration: 0.28,
      waveNum: wavesCleared,
      wasClutch
    };
  }

  function registerValidHit(x, y, stepIdx, rxMs, basePts = 100, color, customSound = null, targetR = 28, isPure = false) {
    const pal = getPalette();
    const hitColor = color || pal.cobalt;
    combo++;
    if (combo > maxCombo) maxCombo = combo;
    hits++;
    if (Number.isFinite(rxMs) && rxMs > 0) {
      reactionSum += rxMs;
      reactionCount++;
      if (rxMs < fastestMs) fastestMs = rxMs;
    }

    const mult = getComboMultiplier();
    const fast = rxMs < 380 ? 45 : 0;
    let pts = Math.round((basePts + fast) * mult * rushMomentum * activeDiff.scoreMult);
    let pureBonusActive = false;
    if (isPure) {
      pureHitsRun++;
      pureBonusActive = true;
      const pureMult = (runMode === 'daily' && activeDailyInfo && activeDailyInfo.modifier && activeDailyInfo.modifier.pureMult) || 1.35;
      pts = Math.round(pts * pureMult);
      pulseCharge = clamp(pulseCharge + 6, 0, 100);
      rushMomentum = Math.min(2.0, rushMomentum + 0.03);
      if (rushMomentum >= 2.0) hitOverdrive = true;
    }
    score += pts;
    pulseCharge = clamp(pulseCharge + 14, 0, 100);

    const pan = getPan(x);
    if (customSound === 'rush') {
      WS.Audio.playRushCatch(pan);
      hitStopTimer = 0.018;
    } else if (customSound === 'siege') {
      WS.Audio.playSiegeBreak(pan);
      hitStopTimer = 0.022;
      addShake(6);
    } else if (customSound === 'slice') {
      WS.Audio.playSliceNode(stepIdx, pan);
    } else if (pureBonusActive) {
      WS.Audio.playPureHit(stepIdx, combo, pan);
    } else {
      WS.Audio.playHit(stepIdx, combo, pan);
    }

    bumpComboUI();
    spawnHitGhost(x, y, targetR, pureBonusActive ? pal.amber : hitColor);
    spawnParticles(x, y, customSound || pureBonusActive ? 16 : 12, pureBonusActive ? pal.amber : hitColor, 90, 290, 'mixed');
    spawnShockwave(x, y, pureBonusActive ? 92 : 76, pureBonusActive ? pal.amber : hitColor, pureBonusActive ? 3.2 : 2.8, 0.34);
    if (pureBonusActive) spawnShockwave(x, y, 56, pal.cobalt, 2.0, 0.24);
    pushDotsAway(x, y, 96, 240);
    if (lastHitPos && customSound !== 'slice') spawnConnector(lastHitPos.x, lastHitPos.y, x, y, hitColor);
    lastHitPos = { x, y };

    if (customSound !== 'slice') {
      const txt = pureBonusActive ? `PURE! +${pts}` : (rxMs < 340 ? `FAST! +${pts}` : `+${pts}`);
      spawnFloater(x, y - 16, txt, pureBonusActive ? pal.amber : (combo >= 12 ? pal.amber : pal.floaterInk), pureBonusActive || combo >= 12 ? 16 : 14, 0.66);
    }
  }

  function applyDamage(x, y, reason = '-1 ♥') {
    if (damageGraceTimer > 0 || gameState !== 'PLAYING') return;
    const pal = getPalette();
    damageGraceTimer = 0.55;
    justTookDamage = true;
    intenseStreak = 0;
    lives = Math.max(0, lives - 1);
    livesLost++;
    combo = 0;
    rushMomentum = Math.max(1.0, rushMomentum - 0.35);
    if (runMode === 'limitless') directorAdapt = clamp(directorAdapt - 0.12, -0.25, 0.35);
    holdingTarget = null;
    holdPointerId = null;
    holdGraceTimer = 0;
    pendingChainTap = null;

    bumpComboUI();
    renderLives('damage');
    addShake(11);
    flashVignette('damage', 440);
    spawnParticles(x, y, 22, pal.crimson, 85, 320, 'mixed');
    spawnShockwave(x, y, 114, pal.crimson, 3.6, 0.40);
    spawnFloater(x, y - 18, reason, pal.crimson, 17, 0.85);

    if (lives <= 0) finishRunFailed();
  }

  function resolveTargetTap(t, px, py) {
    if (!iteration || !t || t.hit) return false;
    const pal = getPalette();
    const isPure = dist(px, py, t.x, t.y) <= Math.max(11, t.radius * 0.42);
    const rx = (animTime - iteration.startedAt) * 1000;

    if (iteration.mode === 'CHAIN') {
      if (t.order === iteration.nextOrder) {
        t.hit = true;
        registerValidHit(t.x, t.y, t.order - 1, rx, 125, pal.cobalt, null, t.radius, isPure);
        checkVoidGraze(px, py, 24);
        iteration.nextOrder++;
        const rem = iteration.totalChain - (iteration.nextOrder - 1);
        if (rem <= 0) {
          completeIteration();
        } else {
          const rest = [];
          for (let k = iteration.nextOrder; k <= iteration.totalChain; k++) rest.push(k);
          iteration.promptText = `TAP NEXT: ${rest.join(' → ')}`;
          if (pendingChainTap && animTime <= pendingChainTap.expiresAt && pendingChainTap.target && !pendingChainTap.target.hit && pendingChainTap.target.order === iteration.nextOrder) {
            const pt = pendingChainTap;
            pendingChainTap = null;
            resolveTargetTap(pt.target, pt.target.x, pt.target.y);
          }
        }
      } else if (t.order === iteration.nextOrder + 1 && !pendingChainTap) {
        pendingChainTap = { target: t, expiresAt: animTime + 0.065 };
      } else {
        t.wrongFlash = 1;
        iteration.timer = Math.max(0.15, iteration.timer - 0.18);
        WS.Audio.playWrongOrder(getPan(t.x));
        const nextT = iteration.targets.find((z) => !z.hit && z.order === iteration.nextOrder);
        if (nextT) {
          chainWrongArrow = { x1: t.x, y1: t.y, x2: nextT.x, y2: nextT.y, age: 0, life: 0.55 };
        }
        spawnFloater(t.x, t.y - 16, `TAP ${iteration.nextOrder}`, pal.amber, 13, 0.62);
      }
      return true;
    }

    t.hit = true;
    if (iteration.mode === 'RUSH') {
      runnerCatchesRun++;
      registerValidHit(t.x, t.y, 6, rx, 240, pal.amber, 'rush', t.radius, isPure);
      checkVoidGraze(px, py, 24);
      completeIteration();
      return true;
    }
    if (iteration.mode === 'SIEGE') {
      siegeBreaksRun++;
      clearDotsInRadius(t.x, t.y, 260, pal.cobalt, true);
      registerValidHit(t.x, t.y, 5, rx, 250, pal.cobalt, 'siege', t.radius, isPure);
      completeIteration();
      return true;
    }

    const basePts = iteration.mode === 'BLINK' ? Math.round(125 + clamp(t.radius / t.baseRadius, 0.3, 1) * 120) : 110;
    const idx = iteration.targets.filter((z) => z.hit).length - 1;
    registerValidHit(t.x, t.y, idx, rx, basePts, pal.cobalt, null, t.radius, isPure);
    checkVoidGraze(px, py, 24);

    if (iteration.mode === 'CASCADE') {
      iteration.completedHops++;
      const left = iteration.totalHops - iteration.completedHops;
      if (left <= 0) completeIteration();
      else {
        const r = clamp(31 - (activeLevelCfg.level || 1) * 0.5, 24, 31) + (isCoarsePointer() ? 5 : 0);
        const np = findSafeWhitePosition(r, [{ x: t.x, y: t.y }], 128);
        const nt = makeTarget(np.x, np.y, r);
        iteration.targets = [nt];
        spawnShockwave(nt.x, nt.y, nt.radius * 2.2, pal.cobalt, 2, 0.3);
        iteration.promptText = `FOLLOW THE HOP · ${left} LEFT`;
      }
      return true;
    }

    const rem = iteration.targets.filter((z) => !z.hit).length;
    if (rem === 0) completeIteration();
    else if (iteration.mode === 'MULTI') iteration.promptText = `${rem} WHITE TARGET${rem > 1 ? 'S' : ''} LEFT`;
    else if (iteration.mode === 'BLINK') iteration.promptText = `${rem} SHRINKING TARGET LEFT`;
    return true;
  }

  function checkSlicePoint(pointerId, x, y, prevX, prevY) {
    if (!iteration || iteration.mode !== 'SLICE' || !iteration.sliceNodes) return false;
    if (iteration.slicePointerId !== null && iteration.slicePointerId !== pointerId) return false;
    if (iteration.sliceDir !== 0 && iteration.slicePointerId === null) {
      iteration.slicePointerId = pointerId;
    }
    const pal = getPalette();
    const nodes = iteration.sliceNodes;
    const pad = (isCoarsePointer() ? 14 : 9) + 8;
    let progressed = false;

    if (iteration.sliceDir === 0) {
      const n0 = nodes[0];
      const nLast = nodes[nodes.length - 1];
      if (!n0.hit && distToSegment(n0.x, n0.y, prevX, prevY, x, y) <= n0.radius + pad) {
        iteration.sliceDir = 1;
        iteration.sliceHitIndex = 0;
        iteration.slicePointerId = pointerId;
        n0.hit = true;
        progressed = true;
        registerValidHit(n0.x, n0.y, 0, (animTime - iteration.startedAt) * 1000, 95, pal.cobalt, 'slice', n0.radius, false);
        checkVoidGraze(n0.x, n0.y, 22);
      } else if (!nLast.hit && distToSegment(nLast.x, nLast.y, prevX, prevY, x, y) <= nLast.radius + pad) {
        iteration.sliceDir = -1;
        iteration.sliceHitIndex = nodes.length - 1;
        iteration.slicePointerId = pointerId;
        nLast.hit = true;
        progressed = true;
        registerValidHit(nLast.x, nLast.y, 0, (animTime - iteration.startedAt) * 1000, 95, pal.cobalt, 'slice', nLast.radius, false);
        checkVoidGraze(nLast.x, nLast.y, 22);
      }
      if (!progressed) return false;
      const remStart = nodes.filter((n) => !n.hit).length;
      if (remStart > 0) iteration.promptText = `SLICE · ${remStart} LEFT`;
    }

    // Active ribbon collision against void dots & graze edges
    for (let i = blackDots.length - 1; i >= 0; i--) {
      const d = blackDots[i];
      if (d.state !== 'active') continue;
      const segD = distToSegment(d.x, d.y, prevX, prevY, x, y);
      if (segD < Math.max(4, d.radius - 3)) {
        d.hitFlash = 1;
        WS.Audio.playDamage();
        iteration.slicePointerId = null;
        applyDamage(x, y, 'HIT VOID · -1 ♥');
        return true;
      }
      if (segD <= d.radius + 22 && animTime - (d.lastGrazeTime || -10) >= 0.65) {
        checkVoidGraze(x, y, 22);
      }
    }

    while (iteration && iteration.mode === 'SLICE') {
      const nextIdx = iteration.sliceHitIndex + iteration.sliceDir;
      if (nextIdx < 0 || nextIdx >= nodes.length) break;
      const nt = nodes[nextIdx];
      if (nt.hit || distToSegment(nt.x, nt.y, prevX, prevY, x, y) > nt.radius + pad) break;
      nt.hit = true;
      iteration.sliceHitIndex = nextIdx;
      progressed = true;
      const stepNum = Math.abs(nextIdx - (iteration.sliceDir === 1 ? 0 : nodes.length - 1));
      registerValidHit(nt.x, nt.y, stepNum, (animTime - iteration.startedAt) * 1000, 105, pal.cobalt, 'slice', nt.radius, false);
      checkVoidGraze(nt.x, nt.y, 22);

      const rem = nodes.filter((n) => !n.hit).length;
      if (rem === 0) {
        slicesCompletedRun++;
        const mid = nodes[Math.floor(nodes.length * 0.5)];
        clearDotsInRadius(mid.x, mid.y, 90, pal.cobalt, false);
        WS.Audio.playSliceComplete(getPan(x));
        spawnShockwave(mid.x, mid.y, 110, pal.cobalt, 3.2, 0.42, 0.10);
        spawnFloater(mid.x, mid.y - 20, 'CLEAN SLICE!', pal.cobalt, 16, 0.72);
        completeIteration();
        return true;
      } else {
        iteration.promptText = `SLICE · ${rem} LEFT`;
      }
    }
    return progressed;
  }

  function updateIteration(dt) {
    if (bonusOrb) {
      bonusOrb.timer -= dt;
      bonusOrb.phase += dt * 4.6;
      if (bonusOrb.timer <= 0) bonusOrb = null;
    }

    if (!iteration) return;

    const timeScale = pulseSlowTimer > 0 ? 0.55 : 1.0;
    iteration.timer -= dt * timeScale;
    const b = getPlayBounds();
    const pal = getPalette();

    if (pendingChainTap && animTime > pendingChainTap.expiresAt) {
      const pt = pendingChainTap;
      pendingChainTap = null;
      if (pt.target && !pt.target.hit) {
        pt.target.wrongFlash = 1;
        iteration.timer = Math.max(0.15, iteration.timer - 0.18);
        WS.Audio.playWrongOrder(getPan(pt.target.x));
        spawnFloater(pt.target.x, pt.target.y - 16, `TAP ${iteration.nextOrder} FIRST`, pal.amber, 13, 0.62);
      }
    }

    if (iteration.mode === 'SLICE' && iteration.sliceRibbon) {
      for (let i = iteration.sliceRibbon.length - 1; i >= 0; i--) {
        iteration.sliceRibbon[i].age += dt;
        if (iteration.sliceRibbon[i].age >= 0.28) iteration.sliceRibbon.splice(i, 1);
      }
    }

    for (let i = 0; i < iteration.targets.length; i++) {
      const t = iteration.targets[i];
      if (t.hit) continue;
      t.spawnAge += dt;
      if (t.wrongFlash > 0) t.wrongFlash = Math.max(0, t.wrongFlash - dt * 3.5);

      if (iteration.mode === 'BLINK') {
        const p = clamp(1 - iteration.timer / iteration.duration, 0, 1);
        t.radius = lerp(t.baseRadius, t.minRadius, Math.pow(p, 0.85));
      } else if (iteration.mode === 'RUSH') {
        t.x += t.vx * dt * timeScale;
        t.y += t.vy * dt * timeScale;
        if (t.x < b.left + t.radius) { t.x = b.left + t.radius; t.vx = Math.abs(t.vx); }
        else if (t.x > b.right - t.radius) { t.x = b.right - t.radius; t.vx = -Math.abs(t.vx); }
        if (t.y < b.top + t.radius) { t.y = b.top + t.radius; t.vy = Math.abs(t.vy); }
        else if (t.y > b.bottom - t.radius) { t.y = b.bottom - t.radius; t.vy = -Math.abs(t.vy); }
        t.trail.push({ x: t.x, y: t.y, r: t.radius });
        if (t.trail.length > 10) t.trail.shift();
      }
    }

    if (iteration.mode === 'HOLD' && holdingTarget && !holdingTarget.hit) {
      const ptr = activePointers.get(holdPointerId);
      const inside = ptr && ptr.down && dist(ptr.x, ptr.y, holdingTarget.x, holdingTarget.y) <= holdingTarget.radius + 22;
      if (inside) {
        holdGraceTimer = 0.110;
        holdingTarget.holdProgress = clamp(holdingTarget.holdProgress + dt / holdingTarget.holdRequired, 0, 1);
        holdTickAccum += dt;
        if (holdTickAccum >= 0.085) {
          holdTickAccum = 0;
          WS.Audio.playHoldTick(holdingTarget.holdProgress, getPan(holdingTarget.x));
          const ang = rand(0, Math.PI * 2);
          particles.push({
            x: holdingTarget.x + Math.cos(ang) * (holdingTarget.radius + 28),
            y: holdingTarget.y + Math.sin(ang) * (holdingTarget.radius + 28),
            vx: -Math.cos(ang) * 115, vy: -Math.sin(ang) * 115,
            size: 3.2, color: pal.emerald, alpha: 0.9, life: 0.24, age: 0, drag: 0.96, kind: 'dot', angle: ang
          });
        }
        if (holdingTarget.holdProgress >= 1) {
          holdingTarget.hit = true;
          registerValidHit(holdingTarget.x, holdingTarget.y, 4, (animTime - iteration.startedAt) * 1000, 220, pal.emerald, null, holdingTarget.radius, false);
          holdingTarget = null;
          holdPointerId = null;
          holdGraceTimer = 0;
          completeIteration();
          return;
        }
      } else {
        holdGraceTimer -= dt;
        if (holdGraceTimer <= 0) {
          holdingTarget = null;
          holdPointerId = null;
        }
      }
    }

    if (iteration && iteration.mode === 'HOLD' && !holdingTarget) {
      const a = iteration.targets[0];
      if (a && !a.hit && a.holdProgress > 0) a.holdProgress = Math.max(0, a.holdProgress - dt * 0.85);
    }

    if (iteration && iteration.timer <= 0) {
      if (!iteration.inCoyote) {
        iteration.inCoyote = true;
      }
      iteration.coyoteLeft -= dt * timeScale;
      if (iteration.coyoteLeft <= 0) {
        WS.Audio.playTimeout();
        const first = iteration.targets.find((t) => !t.hit);
        const tx = first ? first.x : viewW * 0.5;
        const ty = first ? first.y : viewH * 0.5;
        const wasSiege = iteration.mode === 'SIEGE';
        iteration = null;
        chainWrongArrow = null;
        applyDamage(tx, ty, wasSiege ? 'SIEGE CLOSED · -1 ♥' : 'TOO SLOW · -1 ♥');
        if (gameState === 'PLAYING' && lives > 0) {
          wavePhase = 'CLEAR_STAMP';
          waveTrans = { kind: 'CLEAR_STAMP', timer: 0.24, duration: 0.24, waveNum: wavesCleared, failed: true };
        }
      }
    }
  }

  /* -----------------------------------------------------------------------
   * Whiteout Pulse & Multi-Touch Coalesced Input
   * ----------------------------------------------------------------------- */
  function triggerWhiteoutPulse() {
    if (gameState !== 'PLAYING' || pulseCharge < 100) return;
    const pal = getPalette();
    pulseCharge = 0;
    pulseSlowTimer = 1.85;
    hitStopTimer = 0.022;
    const ox = primaryCursor.active ? primaryCursor.x : viewW * 0.5;
    const oy = primaryCursor.active ? primaryCursor.y : viewH * 0.5;

    WS.Audio.playPulse();
    addShake(8);
    flashVignette('pulse', 1800);
    spawnShockwave(ox, oy, 460, pal.cobalt, 4.5, 0.54, 0.12);
    spawnShockwave(ox, oy, 330, pal.white, 10, 0.40, 0.22);
    spawnParticles(ox, oy, 26, pal.cobalt, 120, 440, 'mixed');

    const destroyed = clearDotsInRadius(ox, oy, 340, pal.cobalt, false);
    if (destroyed > maxPulseClearRun) maxPulseClearRun = destroyed;
    pushDotsAway(ox, oy, 540, 320);
    score += destroyed * 22;
    spawnFloater(ox, oy - 22, destroyed > 0 ? `PULSE! ${destroyed} CLEARED` : 'WHITEOUT PULSE!', pal.cobalt, 16, 0.90);
    updateHUD();
  }

  function getCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  function handlePointerDown(ev) {
    WS.Audio.ensure();
    const pal = getPalette();
    const pos = getCoords(ev);
    primaryCursor = { x: pos.x, y: pos.y, active: true };
    activePointers.set(ev.pointerId, { x: pos.x, y: pos.y, down: true });

    if (ev.button === 2 && gameState === 'PLAYING') { triggerWhiteoutPulse(); return; }
    if (gameState !== 'PLAYING') return;

    clicks++;
    const touchPad = isCoarsePointer() ? 11 : 7;

    if (bonusOrb && dist(pos.x, pos.y, bonusOrb.x, bonusOrb.y) <= bonusOrb.radius + touchPad + 2) {
      const bx = bonusOrb.x, by = bonusOrb.y;
      bonusOrb = null;
      WS.Audio.playBonus();
      clearDotsInRadius(bx, by, 210, pal.emerald, false);
      score += Math.round(350 * activeDiff.scoreMult);
      pulseCharge = clamp(pulseCharge + 30, 0, 100);
      hits++;
      let msg = '+350 VOID PURGE!';
      if (lives < maxLives) { lives++; renderLives('heal'); msg = '+1 ♥ VOID PURGE!'; }
      spawnHitGhost(bx, by, 26, pal.emerald);
      spawnShockwave(bx, by, 210, pal.emerald, 4, 0.48, 0.14);
      spawnParticles(bx, by, 24, pal.emerald, 95, 330, 'mixed');
      spawnFloater(bx, by - 20, msg, pal.emerald, 16, 0.92);
      updateHUD();
      return;
    }

    if (wavePhase !== 'ACTIVE' || !iteration) {
      if (wavePhase === 'INTRO' && waveTrans && waveTrans.timer <= 0.12) {
        bufferedTap = { x: pos.x, y: pos.y, expiresAt: animTime + 0.095 };
      }
      spawnShockwave(pos.x, pos.y, 26, pal.muted, 1.2, 0.18);
      return;
    }

    if (iteration.mode === 'SLICE') {
      if (iteration.sliceRibbon) iteration.sliceRibbon.push({ x: pos.x, y: pos.y, age: 0 });
      const sliceHandled = checkSlicePoint(ev.pointerId, pos.x, pos.y, pos.x, pos.y);
      if (sliceHandled || (iteration && iteration.sliceDir !== 0)) {
        updateHUD();
        return;
      }
    }

    if (iteration.targets.length > 0) {
      for (let i = 0; i < iteration.targets.length; i++) {
        const t = iteration.targets[i];
        if (t.hit) continue;
        if (dist(pos.x, pos.y, t.x, t.y) <= t.radius + touchPad) {
          if (iteration.mode === 'HOLD') {
            holdingTarget = t;
            holdPointerId = ev.pointerId;
            holdGraceTimer = 0.110;
            holdTickAccum = 0.09;
            WS.Audio.playHoldTick(t.holdProgress, getPan(t.x));
            return;
          }
          resolveTargetTap(t, pos.x, pos.y);
          updateHUD();
          return;
        }
      }
    }

    for (let i = blackDots.length - 1; i >= 0; i--) {
      const d = blackDots[i];
      const lethal = d.state === 'active' || (d.state === 'vanishing' && d.radius / d.baseRadius >= 0.55);
      if (!lethal) continue;
      if (dist(pos.x, pos.y, d.x, d.y) <= Math.max(4, d.radius - 2)) {
        d.hitFlash = 1;
        WS.Audio.playDamage();
        applyDamage(pos.x, pos.y, 'HIT VOID · -1 ♥');
        updateHUD();
        return;
      }
    }

    if (iteration && iteration.mode === 'OPEN_SPACE') {
      for (let i = 0; i < iteration.claimedSpots.length; i++) {
        const s = iteration.claimedSpots[i];
        if (dist(pos.x, pos.y, s.x, s.y) < 62) {
          WS.Audio.playSoftTap(getPan(pos.x));
          spawnFloater(pos.x, pos.y - 14, 'PICK A NEW SPOT', pal.amber, 12, 0.6);
          return;
        }
      }
      iteration.claimedSpots.push({ x: pos.x, y: pos.y });
      iteration.completed++;
      iteration.lastTapPop = animTime;
      const purged = clearDotsInRadius(pos.x, pos.y, 95, pal.emerald, false);
      registerValidHit(pos.x, pos.y, iteration.completed - 1, (animTime - iteration.startedAt) * 1000, 115 + purged * 15, pal.emerald, null, 24, false);
      checkVoidGraze(pos.x, pos.y, 24);
      spawnShockwave(pos.x, pos.y, 95, pal.emerald, 3, 0.36, 0.08);
      const left = iteration.required - iteration.completed;
      if (left <= 0) completeIteration();
      updateHUD();
      return;
    }

    WS.Audio.playSoftTap(getPan(pos.x));
    spawnShockwave(pos.x, pos.y, 32, pal.muted, 1.4, 0.24);
  }

  function handlePointerMove(ev) {
    const events = typeof ev.getCoalescedEvents === 'function' ? ev.getCoalescedEvents() : [ev];
    const samples = events && events.length > 0 ? events : [ev];
    const ptr = activePointers.get(ev.pointerId);
    const rect = canvas.getBoundingClientRect();

    for (let i = 0; i < samples.length; i++) {
      const se = samples[i];
      const px = se.clientX - rect.left;
      const py = se.clientY - rect.top;
      const prevX = ptr ? ptr.x : px;
      const prevY = ptr ? ptr.y : py;

      primaryCursor = { x: px, y: py, active: true };
      if (ptr) { ptr.x = px; ptr.y = py; }

      if (gameState === 'PLAYING' && iteration && iteration.mode === 'SLICE' && ptr && ptr.down) {
        if (iteration.sliceRibbon) {
          iteration.sliceRibbon.push({ x: px, y: py, age: 0 });
          if (iteration.sliceRibbon.length > 26) iteration.sliceRibbon.shift();
        }
        checkSlicePoint(ev.pointerId, px, py, prevX, prevY);
      }

      if (gameState === 'PLAYING' && !isCoarsePointer()) {
        cursorTrail.push({ x: px, y: py, age: 0 });
        if (cursorTrail.length > 14) cursorTrail.shift();
      }
    }
  }

  function handlePointerUp(ev) {
    activePointers.delete(ev.pointerId);
    if (holdPointerId === ev.pointerId) { holdingTarget = null; holdPointerId = null; holdGraceTimer = 0; }
    if (iteration && iteration.mode === 'SLICE' && iteration.slicePointerId === ev.pointerId) {
      iteration.slicePointerId = null;
    }
  }

  function handleKeyDown(ev) {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    const code = ev.code;
    if (code === 'Space') ev.preventDefault();
    if (code === 'KeyM') {
      const next = !WS.DB.getSnapshot().profile.settings.soundEnabled;
      WS.Audio.enabled = next;
      WS.DB.saveProfile({ settings: { soundEnabled: next } });
      return;
    }
    if (code === 'KeyP' || code === 'Escape') {
      if (gameState === 'PLAYING') pauseGame();
      else if (gameState === 'PAUSED') resumeGame();
      else if (gameState === 'MENU' && WS.UI.isBriefingOpen()) WS.UI.closeBriefing();
      return;
    }
    if (code === 'KeyR' && (gameState === 'PLAYING' || gameState === 'PAUSED')) { restartActiveRun(); return; }
    if (code === 'Space' && gameState === 'PLAYING') triggerWhiteoutPulse();
  }

  /* -----------------------------------------------------------------------
   * Run Lifecycle, Guided Briefings & Itemized XP Persistence
   * ----------------------------------------------------------------------- */
  function requestCampaignLevel(levelNum) {
    const pref = WS.DB.getSnapshot().profile.settings.showBriefings !== false;
    if (pref && WS.UI && typeof WS.UI.openBriefing === 'function') {
      WS.UI.openBriefing(levelNum);
    } else {
      startCampaignLevel(levelNum);
    }
  }

  function startRunCommon() {
    const snap = WS.DB.getSnapshot();
    activeDiff = CFG.DIFFICULTIES[snap.profile.settings.difficulty] || CFG.DIFFICULTIES.standard;
    WS.Audio.enabled = snap.profile.settings.soundEnabled;
    WS.Audio.musicEnabled = snap.profile.settings.musicEnabled;
    WS.Audio.hapticsEnabled = snap.profile.settings.hapticsEnabled;
    WS.Audio.ensure();

    score = 0; lives = activeDiff.lives; maxLives = activeDiff.maxLives; livesLost = 0;
    combo = 0; maxCombo = 0; wavesCleared = 0; timeElapsed = 0; rushMomentum = 1.0;
    hitOverdrive = false; pulseCharge = 100; pulseSlowTimer = 0; damageGraceTimer = 0; hitStopTimer = 0;
    maxPulseClearRun = 0; siegeBreaksRun = 0; runnerCatchesRun = 0; dotsPurgedRun = 0;
    pureHitsRun = 0; grazesRun = 0; slicesCompletedRun = 0;
    suddenDeath = false; bossPhaseIdx = -1; limitlessTierIdx = 0; directorAdapt = 0;
    intenseStreak = 0; justTookDamage = false;
    bufferedTap = null; holdGraceTimer = 0; pendingChainTap = null;
    lastTickSecond = -1; lastIterMode = ''; secondLastIterMode = ''; prevWaveMode = '';
    wavePhase = 'IDLE'; waveTrans = null; pendingWave = null; pendingPhaseHeader = '';
    seenModesInRun = new Set(); centerNotice = null; chainWrongArrow = null;
    timeSinceBonus = 0;
    hits = 0; clicks = 0; reactionSum = 0; reactionCount = 0; fastestMs = Infinity;

    runPaceSplits = [];
    passedPbMidRun = false;
    paceDeltaTimer = 0;
    lastSplitIdx = -1;

    if (runMode === 'campaign') {
      const rec = snap.levels[activeLevelCfg.level] || {};
      pbTargetScore = rec.bestScore || 0;
      pbPaceSplits = Array.isArray(rec.bestPaceSplits) ? rec.bestPaceSplits.slice() : [];
    } else if (runMode === 'limitless') {
      pbTargetScore = snap.limitless.bestScore || 0;
      pbPaceSplits = Array.isArray(snap.limitless.bestPaceSplits) ? snap.limitless.bestPaceSplits.slice() : [];
    } else if (runMode === 'daily') {
      const sameDay = activeDailyInfo && snap.profile.dailyBestDate === activeDailyInfo.dateKey;
      pbTargetScore = sameDay ? (snap.profile.dailyBestScore || 0) : 0;
      pbPaceSplits = sameDay && Array.isArray(snap.profile.dailyPaceSplits) ? snap.profile.dailyPaceSplits.slice() : [];
      const mod = activeDailyInfo && activeDailyInfo.modifier;
      if (mod) {
        if (mod.livesOverride > 0) {
          lives = mod.livesOverride;
          maxLives = Math.max(lives, mod.livesOverride);
        }
        if (mod.startMomentum > 1.0) {
          rushMomentum = mod.startMomentum;
        }
      }
    }

    blackDots = []; hitGhosts = []; iteration = null; bonusOrb = null; holdingTarget = null; holdPointerId = null;
    particles = []; shockwaves = []; connectors = []; floaters = []; grazeArcs = []; warpTraces = []; cursorTrail = []; lastHitPos = null;

    const seed = Math.round(clamp(6 * getAreaFactor(), 4, 12));
    for (let i = 0; i < seed; i++) spawnBlackDot({ telegraphDuration: 0.68 });

    countdownStep = 3; countdownTimer = 0.56; lastCountdownSec = 4;
    gameState = 'COUNTDOWN';
    setOverlayVisibility('COUNTDOWN');
    renderLives(); bumpComboUI(); updateHUD(); requestWakeLock();

    const sub = runMode === 'campaign'
      ? `${activeLevelCfg.chapter} · ${activeLevelCfg.title}`
      : runMode === 'daily'
        ? `${activeDailyInfo.dayCode} · ${(activeDailyInfo.modifier && activeDailyInfo.modifier.name) || 'DAILY TRIAL'}`
        : '∞ LIMITLESS MODE';
    showCountdownText('3', sub);
  }

  function startCampaignLevel(levelNum) {
    rngFn = Math.random;
    activeDailyInfo = null;
    const idx = clamp(Math.floor(levelNum) - 1, 0, CFG.CAMPAIGN_LEVELS.length - 1);
    runMode = 'campaign';
    activeLevelCfg = CFG.CAMPAIGN_LEVELS[idx];
    timeRemaining = activeLevelCfg.duration;
    startRunCommon();
  }

  function startLimitless() {
    rngFn = Math.random;
    activeDailyInfo = null;
    runMode = 'limitless';
    activeLevelCfg = { level: 1, title: 'LIMITLESS', duration: 999999 };
    timeRemaining = 0;
    startRunCommon();
  }

  function startDailyTrial() {
    activeDailyInfo = WS.Progression.getDailySeedInfo();
    rngFn = WS.Progression.createSeededRng(activeDailyInfo.seed);
    runMode = 'daily';
    const mod = activeDailyInfo.modifier;
    activeLevelCfg = {
      level: 5,
      chapter: 'DAILY TRIAL',
      title: mod ? mod.name : activeDailyInfo.dayCode,
      duration: 90,
      quota: 28,
      speed: mod && mod.id === 'overdrive_rush' ? 1.18 : 1.08,
      telegraph: 0.48,
      dotStart: 24,
      dotEnd: 56,
      dotTypes: mod && mod.orbitBias
        ? ['pulse', 'orbit', 'vortex', 'drift', 'splitter']
        : ['pulse', 'drift', 'orbit', 'splitter', 'phantom']
    };
    timeRemaining = 90;
    startRunCommon();
  }

  function restartActiveRun() {
    if (runMode === 'limitless') startLimitless();
    else if (runMode === 'daily') startDailyTrial();
    else startCampaignLevel(activeLevelCfg.level);
  }

  function showCountdownText(text, sub) {
    dom.countdownNumber.textContent = text;
    dom.countdownNumber.classList.remove('pop', 'go');
    if (text === 'GO!') dom.countdownNumber.classList.add('go');
    void dom.countdownNumber.offsetWidth;
    dom.countdownNumber.classList.add('pop');
    dom.countdownSubtitle.textContent = sub;
  }

  function pauseGame() {
    if (gameState !== 'PLAYING') return;
    gameState = 'PAUSED';
    holdingTarget = null; holdPointerId = null;
    releaseWakeLock();
    dom.vignetteOverlay.classList.remove('fever', 'overdrive', 'sudden');
    dom.pauseSubtitle.textContent = runMode === 'limitless'
      ? `∞ Limitless · Wave ${wavesCleared} · ${formatMMSSUp(timeElapsed)}`
      : runMode === 'daily'
        ? `◈ Daily Trial · ${wavesCleared}/${activeLevelCfg.quota} waves`
        : `${activeLevelCfg.chapter} · ${wavesCleared}/${activeLevelCfg.quota} waves`;
    setOverlayVisibility('PAUSED');
  }

  function resumeGame() {
    if (gameState !== 'PAUSED') return;
    gameState = 'PLAYING';
    setOverlayVisibility('PLAYING');
    requestWakeLock();
    lastFrameTs = performance.now();
  }

  function returnToMenu() {
    rngFn = Math.random;
    activeDailyInfo = null;
    gameState = 'MENU';
    iteration = null; bonusOrb = null; holdingTarget = null; bufferedTap = null; pendingChainTap = null;
    wavePhase = 'IDLE'; waveTrans = null; pendingWave = null; pendingPhaseHeader = '';
    centerNotice = null; chainWrongArrow = null;
    blackDots = []; ghostTargets = []; hitGhosts = []; grazeArcs = []; warpTraces = [];
    releaseWakeLock();
    dom.vignetteOverlay.classList.remove('fever', 'damage', 'pulse', 'clear', 'overdrive', 'sudden');
    setOverlayVisibility('MENU');
    WS.UI.renderHub();
  }

  function renderStyleStats(el) {
    if (!el) return;
    const parts = [];
    parts.push(`<span class="style-chip pure">◉ ${pureHitsRun} PURE</span>`);
    parts.push(`<span class="style-chip graze">↯ ${grazesRun} GRAZE</span>`);
    if (slicesCompletedRun > 0) parts.push(`<span class="style-chip slice">〜 ${slicesCompletedRun} SLICE</span>`);
    el.innerHTML = parts.join('');
  }

  async function processProgressionAndAchievements(ctxInfo) {
    const snap = WS.DB.getSnapshot();
    const oldRank = WS.Progression.getRankForXp(snap.profile.xp).current;
    const totalXpGain = ctxInfo.xpGained;

    const newXp = snap.profile.xp + totalXpGain;
    const lvlInfo = WS.Progression.getPlayerLevelInfo(newXp);
    const newBestScore = Math.max(snap.profile.bestScore, Math.floor(score));
    const newBestRx = Number.isFinite(fastestMs) && fastestMs > 0
      ? (snap.profile.bestReactionMs === 0 ? Math.round(fastestMs) : Math.min(snap.profile.bestReactionMs, Math.round(fastestMs)))
      : snap.profile.bestReactionMs;

    await WS.DB.saveProfile({
      xp: newXp,
      playerLevel: lvlInfo.level,
      rankId: WS.Progression.getRankForXp(newXp).current.id,
      bestScore: newBestScore,
      bestReactionMs: newBestRx,
      totalRuns: snap.profile.totalRuns + 1,
      totalWavesCleared: snap.profile.totalWavesCleared + wavesCleared,
      totalDotsPurged: snap.profile.totalDotsPurged + dotsPurgedRun,
      totalSiegeBreaks: snap.profile.totalSiegeBreaks + siegeBreaksRun,
      totalRunnerCatches: snap.profile.totalRunnerCatches + runnerCatchesRun,
      totalPureHits: (snap.profile.totalPureHits || 0) + pureHitsRun,
      totalGrazes: (snap.profile.totalGrazes || 0) + grazesRun,
      totalSlices: (snap.profile.totalSlices || 0) + slicesCompletedRun,
      totalPlaySeconds: Math.round(snap.profile.totalPlaySeconds + timeElapsed),
      maxPulseClear: Math.max(snap.profile.maxPulseClear, maxPulseClearRun),
      maxComboEver: Math.max(snap.profile.maxComboEver, maxCombo)
    });

    const newlyUnlocked = WS.Progression.evaluateAchievements(WS.DB.getSnapshot(), ctxInfo);
    let bonusAchXp = 0;
    for (let i = 0; i < newlyUnlocked.length; i++) {
      const id = newlyUnlocked[i];
      if (await WS.DB.unlockAchievement(id)) {
        const def = CFG.ACHIEVEMENTS.find((a) => a.id === id);
        if (def) {
          bonusAchXp += def.xp;
          WS.Audio.playAchievement();
          WS.UI.queueToast({
            kind: 'ach', icon: def.icon,
            eyebrow: `ACHIEVEMENT · +${def.xp} XP`,
            title: def.name, desc: def.desc
          });
        }
      }
    }

    if (bonusAchXp > 0) {
      const afterXp = WS.DB.getSnapshot().profile.xp + bonusAchXp;
      await WS.DB.saveProfile({
        xp: afterXp,
        playerLevel: WS.Progression.getPlayerLevelInfo(afterXp).level,
        rankId: WS.Progression.getRankForXp(afterXp).current.id
      });
    }

    const finalXp = WS.DB.getSnapshot().profile.xp;
    const finalRank = WS.Progression.getRankForXp(finalXp);
    if (finalRank.current.minXp > oldRank.minXp) {
      WS.Audio.playRankUp();
      WS.UI.queueToast({
        kind: 'rank', icon: '♛',
        eyebrow: 'RANK PROMOTED',
        title: `${finalRank.current.name} · ${finalRank.current.title}`,
        desc: 'New prestige unlocked!', duration: 3400
      });
    }
    return { finalXp, finalRank, totalXpAwarded: totalXpGain + bonusAchXp, bonusAchXp };
  }

  function animateXpBar(fillEl, targetPct, color) {
    fillEl.style.transition = 'none';
    fillEl.style.width = '0%';
    fillEl.style.background = color;
    void fillEl.offsetWidth;
    fillEl.style.transition = 'width 0.72s cubic-bezier(0.2, 0.9, 0.3, 1)';
    fillEl.style.width = `${targetPct.toFixed(1)}%`;
  }

  async function completeCampaignLevel() {
    const pal = getPalette();
    gameState = 'LEVEL_COMPLETE';
    iteration = null; bonusOrb = null; holdingTarget = null;
    releaseWakeLock();
    dom.vignetteOverlay.classList.remove('fever', 'overdrive', 'sudden');
    flashVignette('clear', 600);
    WS.Audio.playLevelComplete();
    spawnShockwave(viewW * 0.5, viewH * 0.5, Math.hypot(viewW, viewH) * 0.65, pal.emerald, 6, 0.72, 0.14);
    clearDotsInRadius(viewW * 0.5, viewH * 0.5, Math.hypot(viewW, viewH), pal.emerald, true);

    const acc = clicks > 0 ? Math.round(clamp((hits / clicks) * 100, 0, 100)) : 100;
    const avgRx = reactionCount > 0 ? reactionSum / reactionCount : 0;
    const speedBonus = Math.round(timeRemaining * 45 * activeDiff.scoreMult);
    score += speedBonus;
    runPaceSplits[3] = Math.round(score);

    const { stars, grade } = WS.Progression.evaluateCampaignStars(activeLevelCfg, {
      cleared: true, score, livesLeft: lives, accuracy: acc, timeLeft: timeRemaining
    });
    const xpDetail = WS.Progression.computeCampaignXpDetailed(activeLevelCfg, {
      cleared: true, wavesCleared, stars, timeLeft: timeRemaining, accuracy: acc,
      pureHits: pureHitsRun, grazes: grazesRun
    }, activeDiff.xpMult);

    await WS.DB.saveLevelResult(activeLevelCfg.level, {
      cleared: true, stars, grade, score, accuracy: acc, timeLeft: timeRemaining, maxCombo, paceSplits: runPaceSplits
    });
    await WS.DB.recordRunHistory({
      mode: 'campaign', level: activeLevelCfg.level, cleared: true, stars, score: Math.floor(score), xp: xpDetail.total
    });
    const { finalXp, finalRank, totalXpAwarded, bonusAchXp } = await processProgressionAndAchievements({
      mode: 'campaign', cleared: true, finishedRun: true, accuracy: acc, clicks,
      livesLost, fastestMs: Number.isFinite(fastestMs) ? fastestMs : 0,
      hitOverdrive, maxCombo, maxPulseClear: maxPulseClearRun,
      pureHits: pureHitsRun, grazes: grazesRun, slices: slicesCompletedRun, xpGained: xpDetail.total
    });

    dom.lcEyebrow.textContent = activeLevelCfg.chapter;
    dom.lcTitle.textContent = activeLevelCfg.level === 10
      ? 'SINGULARITY CONQUERED!'
      : `CHAPTER ${activeLevelCfg.level} CLEARED!`;
    dom.lcGradeBadge.textContent = `GRADE ${grade}`;
    dom.lcSubtitle.textContent = suddenDeath
      ? 'Clutch Sudden Death victory!'
      : `+${speedBonus.toLocaleString()} speed bonus (${formatMMSS(timeRemaining)} spared)`;
    dom.lcStarTip.textContent = WS.Progression.getNextStarHint(activeLevelCfg, { score, accuracy: acc, timeLeft: timeRemaining }, stars);

    dom.lcScore.textContent = Math.floor(score).toLocaleString();
    dom.lcAccuracy.textContent = `${acc}%`;
    dom.lcTimeLeft.textContent = formatMMSS(timeRemaining);
    dom.lcCombo.textContent = `×${getComboMultiplierFrom(maxCombo)}`;
    dom.lcReaction.textContent = formatMs(avgRx);
    dom.lcCleared.textContent = `${wavesCleared}/${activeLevelCfg.quota}`;
    renderStyleStats(dom.lcStyleStats);

    dom.lcXpGain.textContent = `+${totalXpAwarded.toLocaleString()} XP`;
    dom.lcRankStatus.textContent = finalRank.next ? `${finalRank.current.name} → ${finalRank.next.name}` : `${finalRank.current.name} · MAX`;
    dom.lcXpNumbers.textContent = finalRank.next
      ? `${finalXp.toLocaleString()} / ${finalRank.next.minXp.toLocaleString()} XP`
      : `${finalXp.toLocaleString()} XP`;
    WS.UI.renderXpBreakdown('lcXpBreakdown', xpDetail.items, bonusAchXp);

    dom.btnNextLevel.textContent = activeLevelCfg.level < 10
      ? `NEXT · CHAPTER ${activeLevelCfg.level + 1} (${CFG.CAMPAIGN_LEVELS[activeLevelCfg.level].title})`
      : 'ENTER ∞ LIMITLESS MODE';

    dom.lcStarsRow.innerHTML = [0, 1, 2].map(() => `<span class="big-star">${CFG.STAR_SVG}</span>`).join('');
    const starEls = dom.lcStarsRow.querySelectorAll('.big-star');
    for (let i = 0; i < stars; i++) {
      setTimeout(() => {
        if (starEls[i]) { starEls[i].classList.add('earned'); WS.Audio.playStarPop(i); }
      }, 220 + i * 240);
    }

    setOverlayVisibility('LEVEL_COMPLETE');
    animateXpBar(dom.lcXpFill, finalRank.progress * 100, finalRank.current.accent);
  }

  async function completeDailyTrial() {
    const pal = getPalette();
    gameState = 'LEVEL_COMPLETE';
    iteration = null; bonusOrb = null; holdingTarget = null;
    releaseWakeLock();
    dom.vignetteOverlay.classList.remove('fever', 'overdrive', 'sudden');
    flashVignette('clear', 600);
    WS.Audio.playLevelComplete();
    spawnShockwave(viewW * 0.5, viewH * 0.5, Math.hypot(viewW, viewH) * 0.65, pal.emerald, 6, 0.72, 0.14);
    clearDotsInRadius(viewW * 0.5, viewH * 0.5, Math.hypot(viewW, viewH), pal.emerald, true);

    const acc = clicks > 0 ? Math.round(clamp((hits / clicks) * 100, 0, 100)) : 100;
    const avgRx = reactionCount > 0 ? reactionSum / reactionCount : 0;
    const speedBonus = Math.round(timeRemaining * 45 * activeDiff.scoreMult);
    score += speedBonus;
    runPaceSplits[3] = Math.round(score);

    const dailyRes = await WS.DB.saveDailyResult(activeDailyInfo.dateKey, {
      score, wavesCleared, cleared: true, paceSplits: runPaceSplits
    });
    const xpDetail = WS.Progression.computeDailyXpDetailed({
      cleared: true, wavesCleared, pureHits: pureHitsRun, grazes: grazesRun
    }, dailyRes.firstDailyToday, activeDiff.xpMult);

    await WS.DB.recordRunHistory({
      mode: 'daily', dateKey: activeDailyInfo.dateKey, cleared: true, score: Math.floor(score), xp: xpDetail.total
    });
    const { finalXp, finalRank, totalXpAwarded, bonusAchXp } = await processProgressionAndAchievements({
      mode: 'daily', cleared: true, finishedRun: true, accuracy: acc, clicks,
      livesLost, fastestMs: Number.isFinite(fastestMs) ? fastestMs : 0,
      hitOverdrive, maxCombo, maxPulseClear: maxPulseClearRun,
      pureHits: pureHitsRun, grazes: grazesRun, slices: slicesCompletedRun, xpGained: xpDetail.total
    });

    const grade = acc >= 92 ? 'S' : acc >= 84 ? 'A' : 'B';
    dom.lcEyebrow.textContent = `◈ DAILY · ${activeDailyInfo.dayCode}`;
    dom.lcTitle.textContent = dailyRes.isNewDailyBest ? 'NEW DAILY BEST!' : 'DAILY CLEARED!';
    dom.lcGradeBadge.textContent = `STREAK ${dailyRes.streak} · ${grade}`;
    dom.lcSubtitle.textContent = `${(activeDailyInfo.modifier && activeDailyInfo.modifier.name) || 'DAILY'} · +${speedBonus.toLocaleString()} speed bonus`;
    dom.lcStarTip.textContent = dailyRes.firstDailyToday ? 'First clear today (+250 XP) secured!' : 'Replay anytime today to chase a higher Daily Best.';

    dom.lcScore.textContent = Math.floor(score).toLocaleString();
    dom.lcAccuracy.textContent = `${acc}%`;
    dom.lcTimeLeft.textContent = formatMMSS(timeRemaining);
    dom.lcCombo.textContent = `×${getComboMultiplierFrom(maxCombo)}`;
    dom.lcReaction.textContent = formatMs(avgRx);
    dom.lcCleared.textContent = `${wavesCleared}/${activeLevelCfg.quota}`;
    renderStyleStats(dom.lcStyleStats);

    dom.lcXpGain.textContent = `+${totalXpAwarded.toLocaleString()} XP`;
    dom.lcRankStatus.textContent = finalRank.next ? `${finalRank.current.name} → ${finalRank.next.name}` : `${finalRank.current.name} · MAX`;
    dom.lcXpNumbers.textContent = finalRank.next
      ? `${finalXp.toLocaleString()} / ${finalRank.next.minXp.toLocaleString()} XP`
      : `${finalXp.toLocaleString()} XP`;
    WS.UI.renderXpBreakdown('lcXpBreakdown', xpDetail.items, bonusAchXp);

    dom.btnNextLevel.textContent = 'PLAY DAILY AGAIN';
    dom.lcStarsRow.innerHTML = [0, 1, 2].map(() => `<span class="big-star">${CFG.STAR_SVG}</span>`).join('');
    const starEls = dom.lcStarsRow.querySelectorAll('.big-star');
    for (let i = 0; i < (acc >= 88 ? 3 : 2); i++) {
      setTimeout(() => {
        if (starEls[i]) { starEls[i].classList.add('earned'); WS.Audio.playStarPop(i); }
      }, 220 + i * 240);
    }

    setOverlayVisibility('LEVEL_COMPLETE');
    animateXpBar(dom.lcXpFill, finalRank.progress * 100, finalRank.current.accent);
  }

  async function finishRunFailed() {
    gameState = 'GAME_OVER';
    iteration = null; bonusOrb = null; holdingTarget = null;
    releaseWakeLock();
    dom.vignetteOverlay.classList.remove('fever', 'overdrive', 'sudden');

    const acc = clicks > 0 ? Math.round(clamp((hits / clicks) * 100, 0, 100)) : 0;
    let isNewBest = false;
    let xpDetail;

    if (runMode === 'limitless') {
      const tier = getCurrentLimitlessTier();
      xpDetail = WS.Progression.computeLimitlessXpDetailed({
        wavesCleared, tierReached: tier.tier, maxCombo, timeSec: timeElapsed,
        pureHits: pureHitsRun, grazes: grazesRun
      }, activeDiff.xpMult * tier.xpMult);
      const res = await WS.DB.saveLimitlessResult({
        wave: wavesCleared, score, timeSec: timeElapsed, tier: tier.tier, maxCombo, paceSplits: runPaceSplits
      });
      isNewBest = res.newRecord;
      await WS.DB.recordRunHistory({ mode: 'limitless', wave: wavesCleared, score: Math.floor(score), xp: xpDetail.total });
      dom.goEyebrow.textContent = `∞ LIMITLESS · TIER ${tier.tier} ${tier.name}`;
      dom.goTitle.textContent = 'RUN ENDED';
      dom.goSubtitle.textContent = `Survived ${formatMMSSUp(timeElapsed)} across ${wavesCleared} waves.`;
      dom.goPrimaryLabel.textContent = 'WAVE';
      dom.goLevel.textContent = String(wavesCleared);
      dom.goFastestLabel.textContent = 'TIME';
      dom.goFastest.textContent = formatMMSSUp(timeElapsed);
      dom.btnRetryLevel.textContent = 'PLAY LIMITLESS AGAIN';
    } else if (runMode === 'daily') {
      const dailyRes = await WS.DB.saveDailyResult(activeDailyInfo.dateKey, {
        score, wavesCleared, cleared: false, paceSplits: runPaceSplits
      });
      isNewBest = dailyRes.isNewDailyBest;
      xpDetail = WS.Progression.computeDailyXpDetailed({
        cleared: false, wavesCleared, pureHits: pureHitsRun, grazes: grazesRun
      }, dailyRes.firstDailyToday, activeDiff.xpMult);
      await WS.DB.recordRunHistory({
        mode: 'daily', dateKey: activeDailyInfo.dateKey, cleared: false, score: Math.floor(score), xp: xpDetail.total
      });
      dom.goEyebrow.textContent = `◈ DAILY · ${activeDailyInfo.dayCode}`;
      dom.goTitle.textContent = isNewBest ? 'NEW DAILY BEST' : 'DAILY ENDED';
      dom.goSubtitle.textContent = `Streak ${dailyRes.streak} day${dailyRes.streak === 1 ? '' : 's'} · Cleared ${wavesCleared}/${activeLevelCfg.quota} waves.`;
      dom.goPrimaryLabel.textContent = 'STREAK';
      dom.goLevel.textContent = `${dailyRes.streak}d`;
      dom.goFastestLabel.textContent = 'FASTEST';
      dom.goFastest.textContent = formatMs(fastestMs);
      dom.btnRetryLevel.textContent = 'RETRY DAILY TRIAL';
    } else {
      isNewBest = Math.floor(score) > WS.DB.getSnapshot().profile.bestScore;
      xpDetail = WS.Progression.computeCampaignXpDetailed(activeLevelCfg, {
        cleared: false, wavesCleared, stars: 0, timeLeft: 0, accuracy: acc,
        pureHits: pureHitsRun, grazes: grazesRun
      }, activeDiff.xpMult);
      await WS.DB.saveLevelResult(activeLevelCfg.level, {
        cleared: false, stars: 0, grade: 'C', score, accuracy: acc, timeLeft: 0, maxCombo, paceSplits: runPaceSplits
      });
      await WS.DB.recordRunHistory({
        mode: 'campaign', level: activeLevelCfg.level, cleared: false, stars: 0, score: Math.floor(score), xp: xpDetail.total
      });
      dom.goEyebrow.textContent = lives <= 0 ? 'VOID CONSUMED' : 'TIME EXPIRED';
      dom.goTitle.textContent = 'TRY AGAIN';
      dom.goSubtitle.textContent = `Cleared ${wavesCleared}/${activeLevelCfg.quota} waves in ${activeLevelCfg.chapter}.`;
      dom.goPrimaryLabel.textContent = 'CHAPTER';
      dom.goLevel.textContent = String(activeLevelCfg.level);
      dom.goFastestLabel.textContent = 'FASTEST';
      dom.goFastest.textContent = formatMs(fastestMs);
      dom.btnRetryLevel.textContent = `RETRY CHAPTER ${activeLevelCfg.level}`;
    }

    const { finalXp, finalRank, totalXpAwarded, bonusAchXp } = await processProgressionAndAchievements({
      mode: runMode, cleared: false, finishedRun: true, wave: wavesCleared,
      accuracy: acc, clicks, livesLost, fastestMs: Number.isFinite(fastestMs) ? fastestMs : 0,
      hitOverdrive, maxCombo, maxPulseClear: maxPulseClearRun,
      pureHits: pureHitsRun, grazes: grazesRun, slices: slicesCompletedRun, xpGained: xpDetail.total
    });

    dom.goNewBest.classList.toggle('hidden', !isNewBest);
    if (dom.goImproveTip) {
      if (runMode === 'limitless') {
        dom.goImproveTip.textContent = pureHitsRun < 5
          ? 'Aim inside the inner ring for PURE (+35% score & Pulse).'
          : 'Save Whiteout Pulse for crowded Wave 10+ bursts.';
      } else {
        const short = Math.max(0, activeLevelCfg.quota - wavesCleared);
        dom.goImproveTip.textContent = lives <= 0
          ? 'Wait out dashed telegraphs — pause a beat on wave intros.'
          : `${short} wave${short === 1 ? '' : 's'} short — grab Pure Cores & skim dots for extra Pulse.`;
      }
    }
    dom.goScore.textContent = Math.floor(score).toLocaleString();
    dom.goCleared.textContent = String(wavesCleared);
    dom.goAccuracy.textContent = `${acc}%`;
    dom.goCombo.textContent = `×${getComboMultiplierFrom(maxCombo)}`;
    renderStyleStats(dom.goStyleStats);
    dom.goXpGain.textContent = `+${totalXpAwarded.toLocaleString()} XP`;
    dom.goRankStatus.textContent = finalRank.next ? `${finalRank.current.name} → ${finalRank.next.name}` : `${finalRank.current.name} · MAX`;
    dom.goXpNumbers.textContent = finalRank.next
      ? `${finalXp.toLocaleString()} / ${finalRank.next.minXp.toLocaleString()} XP`
      : `${finalXp.toLocaleString()} XP`;
    WS.UI.renderXpBreakdown('goXpBreakdown', xpDetail.items, bonusAchXp);

    setOverlayVisibility('GAME_OVER');
    animateXpBar(dom.goXpFill, finalRank.progress * 100, finalRank.current.accent);
  }

  /* -----------------------------------------------------------------------
   * Studio Canvas Rendering (Fast-Path, Beat-Synced, Theme & CB Aware)
   * ----------------------------------------------------------------------- */
  function drawGrid() {
    const pal = getPalette();
    const beat = WS.Audio && typeof WS.Audio.getBeatState === 'function' ? WS.Audio.getBeatState() : { impulse: 0 };
    const dotSize = 2 + beat.impulse * 1.1;
    const half = dotSize * 0.5;
    const spacing = 36;
    ctx.fillStyle = pal.grid;
    const swLen = shockwaves.length;

    for (let y = spacing * 0.5; y < viewH; y += spacing) {
      for (let x = spacing * 0.5; x < viewW; x += spacing) {
        let ox = 0, oy = 0;
        for (let s = 0; s < swLen; s++) {
          const sw = shockwaves[s];
          const lim = sw.radius + 42;
          const dx = x - sw.x;
          if (dx > lim || dx < -lim) continue;
          const dy = y - sw.y;
          if (dy > lim || dy < -lim) continue;
          const d = Math.hypot(dx, dy);
          const diff = Math.abs(d - sw.radius);
          if (diff < 42 && d > 1) {
            const w = (1 - diff / 42) * 5.5 * (1 - sw.age / sw.duration);
            ox += (dx / d) * w; oy += (dy / d) * w;
          }
        }
        ctx.fillRect(x + ox - half, y + oy - half, dotSize, dotSize);
      }
    }
  }

  function drawBlackDots() {
    const pal = getPalette();
    const dark = Boolean(pal.darkMode);
    const cb = Boolean(WS.DB && WS.DB.getSnapshot().profile.settings.colorblindMode);
    const voidFill = pal.voidFill || pal.ink;
    const voidOutline = pal.voidOutline || '';
    const inkRgb = dark ? '244,244,248' : '11,11,15';
    const crimRgb = `${pal._rgbCrimson[0]},${pal._rgbCrimson[1]},${pal._rgbCrimson[2]}`;
    const cobRgb = `${pal._rgbCobalt[0]},${pal._rgbCobalt[1]},${pal._rgbCobalt[2]}`;

    const dim = (wavePhase === 'CLEAR_STAMP' || wavePhase === 'INTRO') ? 0.42 : 1;

    for (let i = 0; i < blackDots.length; i++) {
      const d = blackDots[i];

      // Subtle velocity/orbit ghost tail
      if (d.state === 'active' && d.trail && d.trail.length > 1) {
        ctx.save();
        for (let t = 0; t < d.trail.length; t++) {
          const frac = (t + 1) / (d.trail.length + 1);
          ctx.globalAlpha = frac * 0.14 * dim;
          ctx.beginPath();
          ctx.arc(d.trail[t].x, d.trail[t].y, d.baseRadius * (0.45 + frac * 0.4), 0, Math.PI * 2);
          ctx.fillStyle = d.type === 'vortex' ? pal.cobalt : voidFill;
          ctx.fill();
        }
        ctx.restore();
      }

      if (d.state === 'telegraph') {
        const t = clamp(d.stateTime / d.telegraphDuration, 0, 1);
        ctx.save();
        ctx.globalAlpha = dim;
        ctx.beginPath();
        ctx.arc(d.x, d.y, Math.max(2, d.radius), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${inkRgb},${(0.06 + 0.18 * t).toFixed(3)})`;
        ctx.fill();
        ctx.translate(d.x, d.y);
        ctx.rotate(animTime * 2.4 + d.phase);
        ctx.beginPath();
        ctx.arc(0, 0, lerp(d.baseRadius * 1.5, d.baseRadius, t), 0, Math.PI * 2);
        ctx.strokeStyle = d.isSiege ? `rgba(${crimRgb},${(0.32 + 0.45 * t).toFixed(3)})` : `rgba(${inkRgb},${(0.24 + 0.40 * t).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();
      } else if (d.state === 'active') {
        ctx.save();
        ctx.globalAlpha = (d.type === 'phantom' ? d.phantomAlpha : 1) * dim;

        const preSplit = d.canSplit && gameState === 'PLAYING' && (d.lifeDuration - d.stateTime <= 0.48);
        const jx = preSplit ? Math.sin(animTime * 54 + d.phase) * 2.4 : 0;
        const jy = preSplit ? Math.cos(animTime * 48 + d.phase) * 1.8 : 0;
        const dx = d.x + jx;
        const dy = d.y + jy;

        // Siege danger tether spoke pointing inward to beacon
        if (d.isSiege && d.siegeTarget && !d.siegeTarget.hit) {
          ctx.beginPath();
          ctx.moveTo(dx, dy);
          ctx.lineTo(d.siegeTarget.x, d.siegeTarget.y);
          ctx.strokeStyle = `rgba(${crimRgb},0.22)`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Subtle breathing outer halo for pulse dots
        if (d.type === 'pulse' && gameState === 'PLAYING') {
          ctx.beginPath();
          ctx.arc(dx, dy, d.radius + 4 + Math.sin(animTime * 3.8 + d.phase) * 2, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${inkRgb},0.14)`;
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(dx, dy, Math.max(1, d.radius), 0, Math.PI * 2);
        ctx.fillStyle = d.hitFlash > 0.05 ? pal.crimson : voidFill;
        ctx.fill();

        if (voidOutline && !d.isSiege && d.type !== 'vortex') {
          ctx.beginPath();
          ctx.arc(dx, dy, Math.max(1, d.radius + 1), 0, Math.PI * 2);
          ctx.strokeStyle = voidOutline;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }

        // Sculptural inner rim highlight
        ctx.beginPath();
        ctx.arc(dx, dy, Math.max(1, d.radius - 1.4), -Math.PI * 0.9, -Math.PI * 0.1);
        ctx.strokeStyle = pal.inkRim || 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Colorblind geometric X-mark cue on lethal void dots
        if (cb && gameState === 'PLAYING' && d.baseRadius >= 13) {
          const xs = d.radius * 0.28;
          ctx.strokeStyle = 'rgba(255,255,255,0.48)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(dx - xs, dy - xs); ctx.lineTo(dx + xs, dy + xs);
          ctx.moveTo(dx + xs, dy - xs); ctx.lineTo(dx - xs, dy + xs);
          ctx.stroke();
        }

        if (d.canSplit && gameState === 'PLAYING') {
          ctx.beginPath();
          if (preSplit) {
            ctx.moveTo(dx - d.radius * 0.85, dy);
            ctx.lineTo(dx + d.radius * 0.85, dy);
          } else {
            ctx.arc(dx, dy, Math.max(2, d.radius * 0.45), 0, Math.PI * 2);
          }
          ctx.strokeStyle = 'rgba(255,255,255,0.52)';
          ctx.lineWidth = preSplit ? 2.0 : 1.4;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
        } else if (d.type === 'vortex' && gameState === 'PLAYING') {
          ctx.beginPath();
          ctx.arc(dx, dy, d.radius + 4, animTime * 3.4, animTime * 3.4 + Math.PI * 1.25);
          ctx.strokeStyle = `rgba(${cobRgb},0.56)`;
          ctx.lineWidth = 1.8;
          ctx.stroke();
        } else if (d.isSiege) {
          ctx.beginPath();
          ctx.arc(dx, dy, d.radius + 3, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${crimRgb},0.58)`;
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
        ctx.restore();
      } else if (d.state === 'vanishing') {
        const t = clamp(d.stateTime / d.vanishDuration, 0, 1);
        ctx.save();
        ctx.globalAlpha = 1 - t;
        if (d.radius > 1) {
          ctx.beginPath(); ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
          ctx.fillStyle = voidFill; ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.baseRadius * (1 + t * 0.48), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${inkRgb},0.30)`;
        ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawClaimedSpots() {
    if (!iteration || iteration.mode !== 'OPEN_SPACE' || !iteration.claimedSpots) return;
    const pal = getPalette();
    const emRgb = hexToRgb(pal.emerald);
    for (let i = 0; i < iteration.claimedSpots.length; i++) {
      const s = iteration.claimedSpots[i];
      ctx.save();
      ctx.beginPath(); ctx.arc(s.x, s.y, 40, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${emRgb[0]},${emRgb[1]},${emRgb[2]},0.12)`; ctx.fill();
      ctx.strokeStyle = pal.emerald; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(s.x, s.y, 11, 0, Math.PI * 2);
      ctx.fillStyle = pal.emerald; ctx.fill();
      ctx.fillStyle = pal.darkMode ? '#0B0E16' : '#FFFFFF';
      ctx.font = '900 11px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), s.x, s.y + 0.5);
      ctx.restore();
    }
  }

  function drawTargets() {
    if (!iteration || !iteration.targets) return;
    const pal = getPalette();
    const ratio = clamp(iteration.timer / iteration.duration, 0, 1);
    const arcColor = getArcColor(ratio, iteration.mode === 'RUSH');

    // Dedicated Light Ribbon rendering for SLICE wave
    if (iteration.mode === 'SLICE' && iteration.sliceNodes) {
      const nodes = iteration.sliceNodes;
      ctx.save();

      // Animated luminous guide corridor
      ctx.beginPath();
      ctx.moveTo(nodes[0].x, nodes[0].y);
      for (let i = 1; i < nodes.length; i++) ctx.lineTo(nodes[i].x, nodes[i].y);
      ctx.strokeStyle = pal.cobalt;
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -animTime * 48;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Tapered calligraphic player light ribbon
      if (iteration.sliceRibbon && iteration.sliceRibbon.length > 1) {
        const rb = iteration.sliceRibbon;
        for (let i = 1; i < rb.length; i++) {
          const a = rb[i - 1], b = rb[i];
          const fade = clamp(1 - b.age / 0.28, 0, 1);
          const frac = i / rb.length;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = pal.cobalt;
          ctx.globalAlpha = fade * 0.85;
          ctx.lineWidth = 2 + frac * 10;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Draw SLICE nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (n.hit) {
          ctx.beginPath(); ctx.arc(n.x, n.y, n.radius * 0.45, 0, Math.PI * 2);
          ctx.fillStyle = pal.emerald; ctx.globalAlpha = 0.32; ctx.fill(); ctx.globalAlpha = 1;
          continue;
        }
        const isEnd = i === 0 || i === nodes.length - 1;
        const isNext = iteration.sliceDir !== 0 && i === iteration.sliceHitIndex + iteration.sliceDir;
        const pop = n.spawnAge < 0.24 ? lerp(0.15, 1.0, easeOutBack(n.spawnAge / 0.24)) : 1;
        const r = Math.max(4, n.radius * pop);

        ctx.beginPath(); ctx.arc(n.x, n.y, r + 9, 0, Math.PI * 2);
        ctx.fillStyle = pal.targetHalo; ctx.fill();

        if (isNext || (iteration.sliceDir === 0 && isEnd)) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, r + 10 + Math.sin(animTime * 10) * 2.5, 0, Math.PI * 2);
          ctx.strokeStyle = pal.cobalt; ctx.globalAlpha = 0.45; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
        }

        ctx.beginPath(); ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = pal.targetFill || pal.white; ctx.fill();
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = isNext || (iteration.sliceDir === 0 && isEnd) ? pal.cobalt : (pal.targetStroke || pal.ink);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(n.x, n.y, r + 5.5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
        ctx.strokeStyle = arcColor; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.stroke();

        ctx.fillStyle = pal.cobalt;
        ctx.font = '900 13px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(iteration.sliceDir === 0 && isEnd ? '◆' : '●', n.x, n.y + 0.5);
      }
      ctx.restore();
      return;
    }

    // Animated marching guide lines for CHAIN
    if (iteration.mode === 'CHAIN') {
      const rem = iteration.targets.filter((t) => !t.hit).sort((a, b) => a.order - b.order);
      if (rem.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rem[0].x, rem[0].y);
        for (let i = 1; i < rem.length; i++) ctx.lineTo(rem[i].x, rem[i].y);
        ctx.strokeStyle = pal.cobalt;
        ctx.globalAlpha = 0.44;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = -animTime * 36;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Peripheral compass chevron pointing from last hit toward distant active target
    if (lastHitPos && (iteration.mode === 'RUSH' || iteration.mode === 'CHAIN' || iteration.mode === 'SIEGE' || iteration.mode === 'CASCADE')) {
      const primary = iteration.mode === 'CHAIN'
        ? iteration.targets.find((t) => !t.hit && t.order === iteration.nextOrder)
        : iteration.targets.find((t) => !t.hit);
      if (primary && dist(lastHitPos.x, lastHitPos.y, primary.x, primary.y) > 220) {
        const ang = Math.atan2(primary.y - lastHitPos.y, primary.x - lastHitPos.x);
        const cx = lastHitPos.x + Math.cos(ang) * 44;
        const cy = lastHitPos.y + Math.sin(ang) * 44;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(ang);
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = iteration.mode === 'RUSH' ? pal.amber : pal.cobalt;
        ctx.beginPath();
        ctx.moveTo(7, 0); ctx.lineTo(-4, -5); ctx.lineTo(-2, 0); ctx.lineTo(-4, 5);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    for (let i = 0; i < iteration.targets.length; i++) {
      const t = iteration.targets[i];
      if (t.hit) continue;

      // Tapered comet ribbon trail for Rush Runner
      if (iteration.mode === 'RUSH' && t.trail && t.trail.length > 1) {
        ctx.save();
        for (let k = 0; k < t.trail.length; k++) {
          const frac = (k + 1) / (t.trail.length + 1);
          ctx.globalAlpha = frac * 0.28;
          ctx.beginPath();
          ctx.arc(t.trail[k].x, t.trail[k].y, t.trail[k].r * frac * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = pal.amber;
          ctx.fill();
        }
        ctx.restore();
      }

      const pop = t.spawnAge < 0.24 ? lerp(0.15, 1.0, easeOutBack(t.spawnAge / 0.24)) : 1;
      const beat = ratio < 0.28 ? 1 + Math.sin(animTime * 18) * 0.065 : 1;
      const r = Math.max(4, t.radius * pop * beat);

      ctx.save();
      // Fast-path double concentric halo (zero ctx.shadowBlur stalls!)
      ctx.beginPath(); ctx.arc(t.x, t.y, r + 14, 0, Math.PI * 2);
      ctx.fillStyle = pal.targetHalo; ctx.globalAlpha = 0.42; ctx.fill();
      ctx.beginPath(); ctx.arc(t.x, t.y, r + 7, 0, Math.PI * 2);
      ctx.globalAlpha = 0.94; ctx.fill();
      ctx.globalAlpha = 1;

      // Blink precision brackets
      if (iteration.mode === 'BLINK') {
        const br = r + 10;
        const bl = 9;
        ctx.strokeStyle = pal.cobalt;
        ctx.lineWidth = 2;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
          ctx.beginPath();
          ctx.moveTo(t.x + sx * br, t.y + sy * (br - bl));
          ctx.lineTo(t.x + sx * br, t.y + sy * br);
          ctx.lineTo(t.x + sx * (br - bl), t.y + sy * br);
          ctx.stroke();
        });
      }

      ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
      ctx.fillStyle = t.wrongFlash > 0.1 ? 'rgba(245,158,11,0.24)' : (pal.targetFill || pal.white);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = t.wrongFlash > 0.1 ? pal.amber : iteration.mode === 'SIEGE' ? pal.crimson : (pal.targetStroke || pal.ink);
      ctx.stroke();

      // Subtle glowing bullseye ring for PURE Core bonus
      if (iteration.mode !== 'HOLD') {
        const pr = Math.max(11, r * 0.42);
        ctx.beginPath(); ctx.arc(t.x, t.y, pr, 0, Math.PI * 2);
        ctx.strokeStyle = pal.amber; ctx.globalAlpha = 0.28; ctx.lineWidth = 1.3; ctx.stroke(); ctx.globalAlpha = 1;
      }

      // Smooth RGB radial timer arc
      ctx.beginPath();
      ctx.arc(t.x, t.y, r + 5.5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
      ctx.strokeStyle = arcColor;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (iteration.mode === 'HOLD') {
        // Thumb-occlusion safe outer progress ring (r + 18px)
        const outerR = r + 18;
        ctx.beginPath();
        ctx.arc(t.x, t.y, outerR, 0, Math.PI * 2);
        ctx.strokeStyle = pal.emerald; ctx.globalAlpha = 0.20; ctx.lineWidth = 6; ctx.stroke(); ctx.globalAlpha = 1;
        if (t.holdProgress > 0) {
          ctx.beginPath();
          ctx.arc(t.x, t.y, outerR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * t.holdProgress);
          ctx.strokeStyle = pal.emerald; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.stroke();
          // Outward pulse ripple confirming active hold under finger
          const rp = (animTime * 2.2) % 1;
          ctx.beginPath();
          ctx.arc(t.x, t.y, outerR + 4 + rp * 18, 0, Math.PI * 2);
          ctx.strokeStyle = pal.emerald; ctx.globalAlpha = (1 - rp) * 0.35; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
        }
        ctx.fillStyle = pal.targetText || pal.ink;
        ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(t.holdProgress > 0 ? 'HOLD!' : 'HOLD', t.x, t.y);
      } else if (iteration.mode === 'CHAIN') {
        const isNext = t.order === iteration.nextOrder;
        if (isNext) {
          ctx.beginPath();
          ctx.arc(t.x, t.y, r + 11 + Math.sin(animTime * 9) * 2.5, 0, Math.PI * 2);
          ctx.strokeStyle = pal.cobalt; ctx.globalAlpha = 0.36; ctx.lineWidth = 1.6; ctx.stroke(); ctx.globalAlpha = 1;
        }
        ctx.fillStyle = isNext ? pal.cobalt : (pal.targetText || pal.ink);
        ctx.font = '900 16px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(String(t.order), t.x, t.y + 0.5);
      } else if (iteration.mode === 'RUSH') {
        const ang = Math.atan2(t.vy, t.vx);
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(ang);
        ctx.fillStyle = pal.amber;
        ctx.beginPath();
        ctx.moveTo(9, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (iteration.mode === 'SIEGE') {
        ctx.fillStyle = pal.crimson;
        ctx.font = '900 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('⊕', t.x, t.y + 0.5);
      } else {
        ctx.beginPath(); ctx.arc(t.x, t.y, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = arcColor; ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawBonusOrb() {
    if (!bonusOrb) return;
    const pal = getPalette();
    const emRgb = hexToRgb(pal.emerald);
    const o = bonusOrb;
    const r = o.radius * (1 + Math.sin(o.phase * 2) * 0.08);
    ctx.save();
    ctx.beginPath(); ctx.arc(o.x, o.y, r + 8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${emRgb[0]},${emRgb[1]},${emRgb[2]},0.18)`; ctx.fill();
    ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
    ctx.fillStyle = pal.targetFill || pal.white; ctx.fill();
    ctx.strokeStyle = pal.emerald; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(animTime * 1.6);
    ctx.fillStyle = pal.amber; ctx.fillRect(-5.5, -5.5, 11, 11); ctx.restore();
    ctx.beginPath();
    ctx.arc(o.x, o.y, r + 5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(o.timer / o.duration, 0, 1));
    ctx.strokeStyle = pal.amber; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
  }

  function drawGhostTargets(dt) {
    if (gameState !== 'MENU') return;
    const pal = getPalette();
    if (ghostTargets.length < 3 && rngFn() < dt * 0.7) {
      ghostTargets.push({ x: rand(50, viewW - 50), y: rand(50, viewH - 50), radius: rand(22, 34), age: 0, life: rand(1.6, 2.5) });
    }
    for (let i = ghostTargets.length - 1; i >= 0; i--) {
      const g = ghostTargets[i];
      g.age += dt;
      if (g.age >= g.life) { ghostTargets.splice(i, 1); continue; }
      const t = g.age / g.life;
      ctx.save();
      ctx.globalAlpha = Math.sin(t * Math.PI) * 0.30;
      ctx.beginPath(); ctx.arc(g.x, g.y, g.radius, 0, Math.PI * 2);
      ctx.fillStyle = pal.targetFill || pal.white; ctx.fill();
      ctx.strokeStyle = pal.cobalt; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
  }

  function drawFX() {
    const pal = getPalette();

    // Phantom teleport warp-traces
    for (let i = 0; i < warpTraces.length; i++) {
      const w = warpTraces[i];
      const a = 1 - w.age / w.life;
      ctx.save();
      ctx.globalAlpha = a * 0.42;
      ctx.strokeStyle = pal.muted;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
      ctx.restore();
    }

    // Electric Void Graze arcs
    for (let i = 0; i < grazeArcs.length; i++) {
      const ga = grazeArcs[i];
      const a = 1 - ga.age / ga.life;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.strokeStyle = ga.color;
      ctx.lineWidth = 2.4 * a;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(ga.pts[0].x, ga.pts[0].y);
      for (let p = 1; p < ga.pts.length; p++) ctx.lineTo(ga.pts[p].x, ga.pts[p].y);
      ctx.stroke();
      ctx.restore();
    }

    // Hit ghosts
    for (let i = 0; i < hitGhosts.length; i++) {
      const g = hitGhosts[i];
      const t = g.age / g.life;
      const r = g.radius * (1 + easeOutExpo(t) * 0.75);
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.78;
      ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
      ctx.fillStyle = pal.targetFill || pal.white; ctx.fill();
      ctx.strokeStyle = g.color; ctx.lineWidth = (1 - t) * 4; ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < connectors.length; i++) {
      const c = connectors[i];
      ctx.save();
      ctx.globalAlpha = (1 - c.age / c.life) * 0.6;
      ctx.beginPath(); ctx.moveTo(c.x1, c.y1); ctx.lineTo(c.x2, c.y2);
      ctx.strokeStyle = c.color; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < shockwaves.length; i++) {
      const sw = shockwaves[i];
      const a = 1 - sw.age / sw.duration;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      if (sw.fillAlpha > 0) {
        ctx.fillStyle = sw.color; ctx.globalAlpha = a * sw.fillAlpha; ctx.fill(); ctx.globalAlpha = a;
      }
      ctx.strokeStyle = sw.color; ctx.lineWidth = sw.lineWidth * a; ctx.stroke();
      ctx.restore();
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      if (p.kind === 'streak') {
        const ang = Math.atan2(p.vy, p.vx);
        const len = Math.max(4, p.size * p.alpha);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x - Math.cos(ang) * len, p.y - Math.sin(ang) * len);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      } else if (p.kind === 'diamond') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle + p.age * 6);
        const s = p.size * (0.4 + p.alpha * 0.6);
        ctx.fillStyle = p.color;
        ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color; ctx.fill();
      }
      ctx.restore();
    }

    for (let i = 0; i < floaters.length; i++) {
      const f = floaters[i];
      const t = f.age / f.life;
      ctx.save();
      ctx.globalAlpha = t < 0.7 ? 1 : (1 - t) / 0.3;
      ctx.font = `800 ${f.size}px "JetBrains Mono", Consolas, monospace`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 4; ctx.strokeStyle = pal.floaterStroke; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawReticle() {
    if (gameState !== 'PLAYING' || !primaryCursor.active || isCoarsePointer()) return;
    const pal = getPalette();
    if (cursorTrail.length > 1) {
      ctx.save();
      for (let i = 1; i < cursorTrail.length; i++) {
        const a = cursorTrail[i - 1], b = cursorTrail[i];
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = pulseSlowTimer > 0 ? pal.cobalt : pal.ink;
        ctx.globalAlpha = Math.max(0, (1 - b.age / 0.22) * 0.22);
        ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    const col = holdingTarget || pulseSlowTimer > 0 ? pal.cobalt : pal.ink;
    ctx.beginPath(); ctx.arc(primaryCursor.x, primaryCursor.y, holdingTarget ? 18 : 13, 0, Math.PI * 2);
    ctx.strokeStyle = col; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.beginPath(); ctx.arc(primaryCursor.x, primaryCursor.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.restore();
  }

  function drawWaveModeIcon(mode, color, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (mode === 'OPEN_SPACE') {
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    } else if (mode === 'SLICE') {
      ctx.beginPath(); ctx.moveTo(-12, 8); ctx.quadraticCurveTo(0, -10, 12, -8); ctx.stroke();
      ctx.beginPath(); ctx.arc(-12, 8, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(12, -8, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (mode === 'HOLD') {
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    } else if (mode === 'RUSH') {
      ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -8); ctx.lineTo(-3, 0); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill();
    } else if (mode === 'SIEGE') {
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 13, Math.sin(a) * 13, 2, 0, Math.PI * 2); ctx.fill();
      }
    } else if (mode === 'CHAIN') {
      ctx.font = '900 12px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('1→2', 0, 0.5);
    } else if (mode === 'CASCADE') {
      ctx.beginPath(); ctx.arc(-8, 4, 4.5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(8, -4, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-3, 1); ctx.lineTo(3, -1); ctx.stroke();
    } else if (mode === 'BLINK') {
      ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawDiegeticWaveGuides() {
    const pal = getPalette();

    // Non-blocking milestone stamp near upper center (PB / Wave heal)
    if (centerNotice) {
      const p = centerNotice.age / centerNotice.life;
      const alpha = p < 0.16 ? p / 0.16 : p > 0.72 ? (1 - p) / 0.28 : 1;
      const rise = lerp(8, 0, Math.min(1, p / 0.2));
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.font = '900 12px "JetBrains Mono", Consolas, monospace';
      const w = ctx.measureText(centerNotice.text).width + 26;
      const cx = viewW * 0.5;
      const cy = viewH * 0.20 + rise;
      ctx.fillStyle = pal.surface || pal.white;
      ctx.strokeStyle = centerNotice.color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(cx - w * 0.5, cy - 14, w, 28, 999) : ctx.rect(cx - w * 0.5, cy - 14, w, 28);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = centerNotice.color;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(centerNotice.text, cx, cy + 0.5);
      ctx.restore();
    }

    if (wavePhase !== 'ACTIVE' || !iteration) return;

    const cx = viewW * 0.5;
    const cy = viewH * 0.52;
    const ratio = clamp(iteration.timer / iteration.duration, 0, 1);

    // OPEN_SPACE: interactive center diegetic ring showing exact remaining empty spots
    if (iteration.mode === 'OPEN_SPACE') {
      const rem = Math.max(0, iteration.required - iteration.completed);
      const popAge = animTime - (iteration.lastTapPop || -10);
      const popScale = popAge < 0.20 ? 1 + (1 - popAge / 0.20) * 0.22 : 1;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(popScale, popScale);
      ctx.globalAlpha = 0.84;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fillStyle = pal.targetHalo || 'rgba(255,255,255,0.6)'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.strokeStyle = pal.grid; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 44, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
      ctx.strokeStyle = pal.emerald; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
      ctx.fillStyle = pal.emerald;
      ctx.font = '900 32px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(rem), 0, -3);
      ctx.font = '800 8.5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(rem === 1 ? 'SPOT' : 'EMPTY', 0, 19);
      ctx.restore();
    } else if (['MULTI', 'CHAIN', 'CASCADE', 'SLICE', 'BLINK'].includes(iteration.mode)) {
      let rem = 0;
      if (iteration.mode === 'CASCADE') rem = Math.max(0, iteration.totalHops - iteration.completedHops);
      else if (iteration.mode === 'SLICE' && iteration.sliceNodes) rem = iteration.sliceNodes.filter((n) => !n.hit).length;
      else if (iteration.targets) rem = iteration.targets.filter((t) => !t.hit).length;
      if (rem > 0) {
        ctx.save();
        ctx.globalAlpha = 0.11;
        ctx.fillStyle = pal.ink;
        ctx.font = '900 108px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(rem), cx, cy);
        ctx.restore();
      }
    }

    // Wrong-order CHAIN arrow pointing from mistapped node to the right next number
    if (chainWrongArrow) {
      const a = 1 - chainWrongArrow.age / chainWrongArrow.life;
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = pal.amber;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -animTime * 42;
      ctx.beginPath();
      ctx.moveTo(chainWrongArrow.x1, chainWrongArrow.y1);
      ctx.lineTo(chainWrongArrow.x2, chainWrongArrow.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawWaveTransition() {
    if (!waveTrans) return;
    const pal = getPalette();
    const cx = viewW * 0.5;
    const cy = viewH * 0.48;
    const progress = clamp(1 - waveTrans.timer / waveTrans.duration, 0, 1);

    if (waveTrans.kind === 'CLEAR_STAMP') {
      const col = waveTrans.failed ? pal.crimson : waveTrans.wasClutch ? pal.amber : pal.emerald;
      const r = lerp(22, 68, easeOutExpo(progress));
      const a = 1 - Math.pow(progress, 1.5);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
      if (!waveTrans.failed) {
        ctx.beginPath();
        ctx.moveTo(cx - 14, cy + 1);
        ctx.lineTo(cx - 4, cy + 11);
        ctx.lineTo(cx + 16, cy - 11);
        ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.stroke();
      }
      ctx.font = '900 11px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = col;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(waveTrans.failed ? 'MISSED' : `WAVE ${waveTrans.waveNum}`, cx, cy + 36);
      ctx.restore();
      return;
    }

    if (waveTrans.kind === 'INTRO') {
      // Soft pulsing target preview rings during last 0.32s so player pre-aims consciously
      if (waveTrans.timer <= 0.32 && pendingWave && pendingWave.targets) {
        const pre = clamp(1 - waveTrans.timer / 0.32, 0, 1);
        ctx.save();
        ctx.globalAlpha = pre * 0.52;
        ctx.strokeStyle = waveTrans.accent;
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        for (let i = 0; i < pendingWave.targets.length; i++) {
          const t = pendingWave.targets[i];
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.radius * lerp(1.35, 1.0, pre), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      const enter = progress < 0.22 ? easeOutBack(progress / 0.22) : 1;
      const exitAlpha = progress > 0.78 ? clamp((1 - progress) / 0.22, 0, 1) : 1;
      const scale = clamp(0.84 + enter * 0.16, 0.8, 1.06);
      const cardW = Math.min(viewW - 44, 290);
      const cardH = waveTrans.sub ? 112 : 92;

      ctx.save();
      ctx.globalAlpha = exitAlpha;
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Clean floating card (high contrast on both light & dark themes)
      ctx.fillStyle = pal.darkMode ? 'rgba(22,24,34,0.96)' : 'rgba(255,255,255,0.96)';
      ctx.strokeStyle = waveTrans.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 20);
      } else {
        ctx.rect(-cardW * 0.5, -cardH * 0.5, cardW, cardH);
      }
      ctx.fill();
      ctx.stroke();

      // Header eyebrow
      ctx.fillStyle = waveTrans.isBossShift ? pal.crimson : pal.muted;
      ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(waveTrans.header, 0, -cardH * 0.5 + 18);

      // Bespoke mode vector icon
      drawWaveModeIcon(waveTrans.mode, waveTrans.accent, 0, -cardH * 0.5 + 42);

      // Primary action verb
      ctx.fillStyle = pal.ink;
      ctx.font = '900 17px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(waveTrans.verb, 0, cardH * 0.5 - (waveTrans.sub ? 34 : 20));

      // Optional 1-line conscious sub-cue on first/changed mode
      if (waveTrans.sub) {
        ctx.fillStyle = pal.muted;
        ctx.font = '700 11px Roboto, system-ui, sans-serif';
        ctx.fillText(waveTrans.sub, 0, cardH * 0.5 - 16);
      }

      // Shrinking beat bar
      const barW = (cardW - 44) * clamp(waveTrans.timer / waveTrans.duration, 0, 1);
      ctx.fillStyle = waveTrans.accent;
      ctx.fillRect(-barW * 0.5, cardH * 0.5 - 5, barW, 3);
      ctx.restore();
    }
  }

  function render(dt) {
    const pal = getPalette();
    ctx.save();
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, viewW, viewH);

    // Smooth harmonic damped shake instead of random harsh jitter
    if (shakeAmp > 0.08) {
      const sx = Math.sin(shakePhase * 1.1) * shakeAmp;
      const sy = Math.cos(shakePhase * 1.43) * shakeAmp * 0.85;
      ctx.translate(sx, sy);
    }

    drawGrid();
    drawClaimedSpots();
    drawBlackDots();
    drawGhostTargets(dt);
    drawTargets();
    drawBonusOrb();
    drawDiegeticWaveGuides();
    drawFX();
    drawWaveTransition();
    drawReticle();
    ctx.restore();
  }

  /* -----------------------------------------------------------------------
   * Main Loop (With Micro Hit-Stop Punch)
   * ----------------------------------------------------------------------- */
  function tick(ts) {
    if (!lastFrameTs) lastFrameTs = ts;
    const rawDt = clamp((ts - lastFrameTs) / 1000, 0, 0.05);
    lastFrameTs = ts;
    animTime += rawDt;

    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - rawDt);
      render(rawDt);
      window.requestAnimationFrame(tick);
      return;
    }

    const dt = rawDt;
    if (gameState === 'MENU') {
      updateBlackDots(dt);
      updateFX(dt);
    } else if (gameState === 'COUNTDOWN') {
      updateBlackDots(dt);
      updateFX(dt);
      countdownTimer -= dt;
      if (countdownStep > 0 && countdownStep !== lastCountdownSec) {
        lastCountdownSec = countdownStep;
        WS.Audio.playTick(false);
      }
      if (countdownTimer <= 0) {
        countdownStep--;
        if (countdownStep > 0) {
          countdownTimer = 0.56;
          showCountdownText(String(countdownStep), runMode === 'limitless' ? '∞ LIMITLESS' : runMode === 'daily' ? `◈ ${activeDailyInfo.dayCode}` : `${activeLevelCfg.chapter} · ${activeLevelCfg.title}`);
        } else if (countdownStep === 0) {
          countdownTimer = 0.38;
          WS.Audio.playTick(true);
          showCountdownText('GO!', runMode === 'limitless' ? 'OUTLAST THE VOID' : runMode === 'daily' ? 'DAILY TRIAL!' : `CLEAR ${activeLevelCfg.quota} WAVES!`);
        } else {
          gameState = 'PLAYING';
          setOverlayVisibility('PLAYING');
          prepareNextWave();
          updateHUD();
        }
      }
    } else if (gameState === 'PLAYING') {
      if (damageGraceTimer > 0) damageGraceTimer = Math.max(0, damageGraceTimer - dt);
      if (pulseSlowTimer > 0) pulseSlowTimer = Math.max(0, pulseSlowTimer - dt);

      const urgent = suddenDeath || ((runMode === 'campaign' || runMode === 'daily') && timeRemaining <= 10);
      WS.Audio.tickMusic(dt, true, rushMomentum, urgent, runMode === 'campaign' && activeLevelCfg.level === 10, combo, pulseSlowTimer > 0 || wavePhase !== 'ACTIVE');
      updateVignetteAmbient();

      if (wavePhase === 'CLEAR_STAMP' && waveTrans) {
        waveTrans.timer -= dt;
        updateBlackDots(dt * 0.25);
        updateFX(dt);
        if (waveTrans.timer <= 0) {
          prepareNextWave();
        }
      } else if (wavePhase === 'INTRO' && waveTrans) {
        waveTrans.timer -= dt;
        updateBlackDots(dt * 0.25);
        updateFX(dt);
        if (waveTrans.timer <= 0) {
          activatePreparedWave();
        }
      } else {
        timeSinceBonus += dt;
        timeElapsed += dt;
        rushMomentum = Math.max(1.0, rushMomentum - dt * 0.032);

        if (runMode === 'campaign' && activeLevelCfg.bossPhases) {
          const bp = getActiveBossPhase();
          const idx = activeLevelCfg.bossPhases.indexOf(bp);
          if (idx !== bossPhaseIdx) {
            bossPhaseIdx = idx;
            if (idx > 0) {
              WS.Audio.playBossShift();
              pendingPhaseHeader = bp.name;
              queueCenterNote(bp.name, getPalette().crimson);
              spawnShockwave(viewW * 0.5, viewH * 0.5, Math.hypot(viewW, viewH) * 0.5, getPalette().crimson, 4, 0.55);
            }
          }
        }

        if ((runMode === 'campaign' || runMode === 'daily') && !suddenDeath) {
          timeRemaining = Math.max(0, activeLevelCfg.duration - timeElapsed);
          const cs = Math.ceil(timeRemaining);
          if (cs <= 5 && cs > 0 && cs !== lastTickSecond) { lastTickSecond = cs; WS.Audio.playTick(true); }
          if (timeRemaining <= 0 && wavesCleared < activeLevelCfg.quota) {
            if (wavesCleared / activeLevelCfg.quota >= 0.85 && lives > 0) {
              suddenDeath = true;
              lives = 1;
              renderLives('damage');
              WS.Audio.playBossShift();
              pendingPhaseHeader = 'SUDDEN DEATH SPRINT!';
              queueCenterNote('SUDDEN DEATH!', getPalette().crimson);
            } else {
              finishRunFailed();
            }
          }
        }

        updateBlackDots(dt);
        updateIteration(dt);
        updateFX(dt);
      }
      updateHUD();
    } else if (gameState === 'LEVEL_COMPLETE' || gameState === 'GAME_OVER') {
      updateFX(dt);
    }

    render(dt);
    window.requestAnimationFrame(tick);
  }

  /* -----------------------------------------------------------------------
   * Boot & Android Back Button Handling
   * ----------------------------------------------------------------------- */
  function bindEvents() {
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && gameState === 'PLAYING') pauseGame();
    });

    canvas.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerUp, { passive: true });
    canvas.addEventListener('contextmenu', (ev) => { if (gameState === 'PLAYING') ev.preventDefault(); });

    dom.btnPulse.addEventListener('click', (ev) => { ev.stopPropagation(); triggerWhiteoutPulse(); });
    dom.btnPauseHud.addEventListener('click', () => {
      if (gameState === 'PLAYING') pauseGame();
      else if (gameState === 'PAUSED') resumeGame();
    });

    dom.btnResume.addEventListener('click', resumeGame);
    dom.btnRestartPause.addEventListener('click', restartActiveRun);
    dom.btnMenuPause.addEventListener('click', returnToMenu);

    dom.btnNextLevel.addEventListener('click', () => {
      WS.Audio.playUiClick();
      if (runMode === 'daily') startDailyTrial();
      else if (activeLevelCfg.level < 10) requestCampaignLevel(activeLevelCfg.level + 1);
      else startLimitless();
    });
    dom.btnReplayLevel.addEventListener('click', () => {
      if (runMode === 'daily') startDailyTrial();
      else startCampaignLevel(activeLevelCfg.level);
    });
    dom.btnMenuLc.addEventListener('click', returnToMenu);

    dom.btnRetryLevel.addEventListener('click', restartActiveRun);
    dom.btnOpenMapGo.addEventListener('click', () => {
      returnToMenu();
      WS.UI.switchTab('story');
    });
    dom.btnMenuGo.addEventListener('click', returnToMenu);
  }

  WS.onAndroidBack = () => {
    if (gameState === 'PLAYING') { pauseGame(); return true; }
    if (gameState === 'PAUSED') { resumeGame(); return true; }
    if (gameState === 'LEVEL_COMPLETE' || gameState === 'GAME_OVER' || gameState === 'COUNTDOWN') {
      returnToMenu();
      return true;
    }
    if (WS.UI && WS.UI.isGuideOpen()) { WS.UI.closeGuide(); return true; }
    if (WS.UI && WS.UI.isBriefingOpen()) { WS.UI.closeBriefing(); return true; }
    if (WS.UI && WS.UI.getActiveTab() !== 'play') { WS.UI.switchTab('play'); return true; }
    return false;
  };

  WS.Game = {
    requestCampaignLevel,
    startCampaignLevel,
    startLimitless,
    startDailyTrial,
    restartActiveRun,
    returnToMenu,
    pauseGame,
    resumeGame,
    isActivePlay: () => gameState === 'PLAYING' || gameState === 'COUNTDOWN'
  };

  async function init() {
    resizeCanvas();
    await WS.DB.init();
    const s = WS.DB.getSnapshot().profile.settings;
    WS.Audio.enabled = s.soundEnabled;
    WS.Audio.musicEnabled = s.musicEnabled;
    WS.Audio.hapticsEnabled = s.hapticsEnabled;

    WS.Updater.init();
    WS.UI.init();
    bindEvents();
    setOverlayVisibility('MENU');

    const seed = Math.round(clamp(16 * getAreaFactor(), 10, 22));
    for (let i = 0; i < seed; i++) spawnBlackDot({ telegraphDuration: rand(0.3, 0.7) });
    window.requestAnimationFrame(tick);
  }

  init();
})();
