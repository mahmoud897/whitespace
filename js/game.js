/* WHITESPACE v2.1.0 — Studio Canvas Animations, Multi-Touch Engine & Guided Flow */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});
  const CFG = WS.CONFIG;
  const COLORS = CFG.COLORS;

  /* -----------------------------------------------------------------------
   * Math & Easing Curves
   * ----------------------------------------------------------------------- */
  const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const randInt = (min, max) => Math.floor(rand(min, max + 1));
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);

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

  const RGB_COBALT = [0, 87, 255];
  const RGB_AMBER = [245, 158, 11];
  const RGB_CRIMSON = [239, 68, 68];

  function getArcColor(ratio, isRush) {
    if (ratio >= 0.55) {
      return isRush
        ? lerpRgb(RGB_AMBER, RGB_AMBER, 0)
        : lerpRgb(RGB_AMBER, RGB_COBALT, (ratio - 0.55) / 0.45);
    }
    if (ratio >= 0.28) {
      return lerpRgb(RGB_CRIMSON, RGB_AMBER, (ratio - 0.28) / 0.27);
    }
    return COLORS.crimson;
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
    let roll = Math.random() * total;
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
    phaseBanner: document.getElementById('phaseBanner'),
    hud: document.getElementById('hud'),
    hudModeBadge: document.getElementById('hudModeBadge'),
    hudLives: document.getElementById('hudLives'),
    hudCombo: document.getElementById('hudCombo'),
    hudTimer: document.getElementById('hudTimer'),
    hudQuotaText: document.getElementById('hudQuotaText'),
    hudMomentum: document.getElementById('hudMomentum'),
    hudLevelProgress: document.getElementById('hudLevelProgress'),
    hudPrompt: document.getElementById('hudPrompt'),
    hudIterBar: document.getElementById('hudIterBar'),
    hudScore: document.getElementById('hudScore'),
    btnPulse: document.getElementById('btnPulse'),
    pulseFill: document.getElementById('pulseFill'),
    pulsePct: document.getElementById('pulsePct'),
    btnMuteHud: document.getElementById('btnMuteHud'),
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
    btnNextLevel: document.getElementById('btnNextLevel'),
    btnReplayLevel: document.getElementById('btnReplayLevel'),
    btnMenuLc: document.getElementById('btnMenuLc'),

    overlayGameOver: document.getElementById('overlayGameOver'),
    goEyebrow: document.getElementById('goEyebrow'),
    goNewBest: document.getElementById('goNewBest'),
    goTitle: document.getElementById('goTitle'),
    goSubtitle: document.getElementById('goSubtitle'),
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
  let runMode = 'campaign';
  let activeLevelCfg = CFG.CAMPAIGN_LEVELS[0];
  let activeDiff = CFG.DIFFICULTIES.standard;
  let bossPhaseIdx = -1;
  let limitlessTierIdx = 0;
  let directorAdapt = 0;
  let suddenDeath = false;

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
  let lastTickSecond = -1;
  let lastIterMode = '';
  let secondLastIterMode = '';
  let iterBreather = 0;
  let timeSinceBonus = 0;
  let countdownStep = 3;
  let countdownTimer = 0;
  let lastCountdownSec = -1;
  let shakeAmp = 0;
  let shakePhase = 0;
  let vignetteTimeout = null;
  let bannerTimeout = null;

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
    const topHud = viewW <= 720 ? 94 : 84;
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

  function showPhaseBanner(text) {
    if (!dom.phaseBanner) return;
    if (bannerTimeout) clearTimeout(bannerTimeout);
    dom.phaseBanner.textContent = text;
    dom.phaseBanner.classList.remove('hidden');
    dom.phaseBanner.style.animation = 'none';
    void dom.phaseBanner.offsetWidth;
    dom.phaseBanner.style.animation = '';
    bannerTimeout = setTimeout(() => {
      dom.phaseBanner.classList.add('hidden');
      bannerTimeout = null;
    }, 1750);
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
    if (runMode === 'campaign') {
      dom.hudModeBadge.textContent = `CH ${activeLevelCfg.level}`;
      dom.hudTimer.textContent = suddenDeath ? 'SPRINT' : formatMMSS(timeRemaining);
      dom.hudTimer.classList.toggle('urgent', suddenDeath || (timeRemaining <= 10 && gameState === 'PLAYING'));
      dom.hudQuotaText.textContent = `${wavesCleared}/${activeLevelCfg.quota}`;
      const qp = clamp(wavesCleared / activeLevelCfg.quota, 0, 1);
      dom.hudLevelProgress.style.width = `${(qp * 100).toFixed(1)}%`;
      dom.hudLevelProgress.classList.toggle('near-end', qp >= 0.80);
    } else {
      const tier = getCurrentLimitlessTier();
      dom.hudModeBadge.textContent = `∞ T${tier.tier}`;
      dom.hudTimer.textContent = formatMMSSUp(timeElapsed);
      dom.hudTimer.classList.remove('urgent');
      dom.hudQuotaText.textContent = `W${wavesCleared}`;
      const next = CFG.LIMITLESS_TIERS[tier.tier];
      const pct = next
        ? clamp((wavesCleared + 1 - tier.minWave) / Math.max(1, next.minWave - tier.minWave), 0, 1)
        : 1;
      dom.hudLevelProgress.style.width = `${(pct * 100).toFixed(1)}%`;
      dom.hudLevelProgress.classList.toggle('near-end', pct >= 0.85);
    }

    dom.hudMomentum.textContent = `${rushMomentum.toFixed(1)}×`;
    dom.hudMomentum.classList.toggle('overdrive', rushMomentum >= 1.85);
    dom.hudScore.textContent = Math.floor(score).toLocaleString();

    const pct = clamp(pulseCharge, 0, 100);
    dom.pulseFill.style.transform = `scaleY(${(pct / 100).toFixed(3)})`;
    dom.pulsePct.textContent = `${Math.floor(pct)}%`;
    const ready = pct >= 100;
    dom.btnPulse.classList.toggle('ready', ready);
    dom.btnPulse.disabled = !ready || gameState !== 'PLAYING';

    if (iteration) {
      dom.hudPrompt.textContent = iteration.promptText;
      const ratio = clamp(iteration.timer / iteration.duration, 0, 1);
      dom.hudIterBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      dom.hudPrompt.classList.toggle('mode-open', iteration.mode === 'OPEN_SPACE');
      dom.hudPrompt.classList.toggle('mode-rush', iteration.mode === 'RUSH' || iteration.mode === 'SIEGE');
      dom.hudPrompt.classList.toggle(
        'mode-special',
        iteration.mode === 'CHAIN' || iteration.mode === 'HOLD' || iteration.mode === 'CASCADE' || iteration.mode === 'BLINK'
      );
      dom.hudPrompt.classList.toggle('urgent', ratio < 0.28);
      dom.hudIterBar.style.backgroundColor = iteration.mode === 'OPEN_SPACE'
        ? COLORS.emerald
        : getArcColor(ratio, iteration.mode === 'RUSH');
    } else {
      dom.hudPrompt.textContent = gameState === 'COUNTDOWN' ? 'GET READY' : 'NEXT…';
      dom.hudPrompt.classList.remove('mode-open', 'mode-special', 'mode-rush', 'urgent');
      dom.hudIterBar.style.transform = 'scaleX(1)';
      dom.hudIterBar.style.backgroundColor = '#D4D4D8';
    }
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

  function spawnFloater(x, y, text, color = COLORS.ink, size = 14, life = 0.72) {
    floaters.push({ x, y, vy: -58, text, color, size, life, age: 0 });
  }

  function spawnConnector(x1, y1, x2, y2, color = COLORS.cobalt) {
    connectors.push({ x1, y1, x2, y2, color, life: 0.44, age: 0 });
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
      phantomAlpha: 1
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

    const living = blackDots.filter((d) => d.state !== 'vanishing' && !d.isSiege).length;
    if (living < env.dotTarget) {
      const deficit = env.dotTarget - living;
      if (Math.random() < clamp(dt * (4.2 + deficit * 0.58), 0, 1)) spawnBlackDot();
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
            d.state = 'vanishing'; d.stateTime = 0; d.vanishDuration = 0.16;
            spawnBlackDot({ type: 'phantom', telegraphDuration: 0.45, radius: d.baseRadius });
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

  function clearDotsInRadius(x, y, radius, burstColor = COLORS.ink, includeSiege = false) {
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
        spawnParticles(d.x, d.y, 5, burstColor, 60, 200, 'mixed');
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
   * 9 Challenge Waves With Crystal-Clear Plain-English Directives
   * ----------------------------------------------------------------------- */
  function findSafeWhitePosition(radius, existing = [], minSpacing = 110) {
    const b = getPlayBounds();
    let best = null;
    let bestScore = -Infinity;

    for (let attempt = 0; attempt < 60; attempt++) {
      const x = rand(b.left + radius + 8, b.right - radius - 8);
      const y = rand(b.top + radius + 8, b.bottom - radius - 8);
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

  function chooseMode() {
    let entries;
    if (runMode === 'limitless') {
      const tier = getCurrentLimitlessTier();
      entries = tier.modes.map((k) => ({ key: k, weight: k === 'SINGLE' ? 10 : k === 'MULTI' ? 28 : 18 }));
    } else {
      const bp = getActiveBossPhase();
      entries = bp ? bp.modes.map((k) => ({ key: k, weight: 20 })) : activeLevelCfg.modes;
    }
    const blocked = (lastIterMode && lastIterMode === secondLastIterMode) ? lastIterMode : null;
    const filtered = entries.filter((e) => e.weight > 0 && e.key !== blocked);
    const chosen = weightedPick(filtered.length ? filtered : entries);
    secondLastIterMode = lastIterMode;
    lastIterMode = chosen;
    return chosen;
  }

  function startNextIteration() {
    holdingTarget = null;
    holdPointerId = null;

    const lvlNum = runMode === 'limitless' ? getCurrentLimitlessTier().tier : activeLevelCfg.level;
    const tm = activeDiff.timerMult * (runMode === 'limitless' ? clamp(1 - directorAdapt * 0.14, 0.80, 1.15) : 1);
    const mode = chooseMode();
    const touchBump = isCoarsePointer() ? 5 : 0;
    const targets = [];
    let duration = 2.4;
    let promptText = 'TAP THE WHITE CIRCLE';
    let extra = {};

    if (mode === 'SINGLE') {
      const r = clamp(34 - lvlNum * 0.9, 24, 34) + touchBump;
      const pos = findSafeWhitePosition(r, []);
      targets.push(makeTarget(pos.x, pos.y, r));
      duration = clamp((2.4 - lvlNum * 0.10) * tm, 1.15, 2.9);
      promptText = 'TAP THE WHITE CIRCLE';
    } else if (mode === 'MULTI') {
      const count = lvlNum <= 1 ? (Math.random() < 0.55 ? 2 : 3)
        : lvlNum <= 3 ? (Math.random() < 0.55 ? 3 : 4)
          : randInt(3, lvlNum >= 7 ? 5 : 4);
      const r = clamp(31 - count * 1.2 - lvlNum * 0.65, 21, 31) + touchBump;
      const sp = clamp(140 - count * 9, 86, 145);
      for (let i = 0; i < count; i++) {
        const pos = findSafeWhitePosition(r, targets, sp);
        targets.push(makeTarget(pos.x, pos.y, r));
      }
      duration = clamp((count === 2 ? 2.5 : count === 3 ? 2.15 : count === 4 ? 2.45 : 2.75) * tm, 1.75, 3.3);
      promptText = `TAP ALL ${count} WHITE TARGETS`;
    } else if (mode === 'OPEN_SPACE') {
      const surge = clamp(6 + lvlNum, 7, 15);
      const maxCap = Math.round(96 * getAreaFactor());
      for (let i = 0; i < surge; i++) {
        if (blackDots.length >= maxCap) break;
        spawnBlackDot({ telegraphDuration: 0.58 });
      }
      const req = lvlNum <= 2 ? randInt(2, 3) : lvlNum <= 5 ? randInt(3, 4) : randInt(4, 5);
      duration = clamp((req * 0.85 + 0.55) * tm, 2.2, 4.8);
      promptText = `TAP ${req} EMPTY WHITE SPOTS`;
      extra = { required: req, completed: 0, claimedSpots: [] };
    } else if (mode === 'CHAIN') {
      const count = lvlNum <= 2 ? 3 : randInt(3, 4);
      const r = clamp(29 - lvlNum * 0.6, 23, 30) + touchBump;
      for (let i = 0; i < count; i++) {
        const pos = findSafeWhitePosition(r, targets, 108);
        targets.push(makeTarget(pos.x, pos.y, r, { order: i + 1 }));
      }
      duration = clamp((count * 0.72 + 0.65) * tm, 2.1, 4.2);
      promptText = `TAP IN ORDER: ${Array.from({ length: count }, (_, i) => i + 1).join(' → ')}`;
      extra = { nextOrder: 1, totalChain: count };
    } else if (mode === 'HOLD') {
      const r = clamp(37 - lvlNum * 0.6, 30, 38) + touchBump;
      const pos = findSafeWhitePosition(r, []);
      targets.push(makeTarget(pos.x, pos.y, r, { holdRequired: clamp(0.62 + lvlNum * 0.03, 0.62, 0.88) }));
      duration = clamp(2.55 * tm, 2.0, 3.4);
      promptText = 'PRESS & HOLD UNTIL FULL';
    } else if (mode === 'CASCADE') {
      const totalHops = lvlNum <= 3 ? 3 : randInt(3, 4);
      const r = clamp(31 - lvlNum * 0.6, 24, 31) + touchBump;
      const pos = findSafeWhitePosition(r, []);
      targets.push(makeTarget(pos.x, pos.y, r));
      duration = clamp((totalHops === 3 ? 2.75 : 3.2) * tm, 2.2, 4.0);
      promptText = `FOLLOW THE HOP · ${totalHops} LEFT`;
      extra = { totalHops, completedHops: 0 };
    } else if (mode === 'BLINK') {
      const count = (lvlNum >= 7 && Math.random() < 0.5) ? 2 : 1;
      const startR = 46 + touchBump;
      for (let i = 0; i < count; i++) {
        const pos = findSafeWhitePosition(startR * 0.8, targets, 128);
        targets.push(makeTarget(pos.x, pos.y, startR, { baseRadius: startR, minRadius: 16 + touchBump }));
      }
      duration = clamp((count === 1 ? 1.8 : 2.15) * tm, 1.4, 2.7);
      promptText = count === 1 ? 'HIT BEFORE IT SHRINKS' : 'HIT BOTH BEFORE SHRINKING';
    } else if (mode === 'RUSH') {
      const r = clamp(30 - lvlNum * 0.4, 25, 31) + touchBump;
      const pos = findSafeWhitePosition(r, []);
      const ang = rand(0, Math.PI * 2);
      const speed = rand(145, 195 + lvlNum * 14) * activeDiff.speedMult;
      targets.push(makeTarget(pos.x, pos.y, r, { vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed }));
      duration = clamp(2.45 * tm, 1.75, 3.2);
      promptText = 'CATCH THE MOVING RUNNER »';
    } else if (mode === 'SIEGE') {
      const r = 30 + touchBump;
      const pos = findSafeWhitePosition(r + 65, []);
      const beacon = makeTarget(pos.x, pos.y, r);
      targets.push(beacon);
      duration = clamp((2.65 - lvlNum * 0.08) * tm, 1.75, 3.4);
      const ringCount = clamp(5 + Math.floor(lvlNum / 2), 5, 9);
      const startDist = r + 108;
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2;
        const dot = spawnBlackDot({
          x: pos.x + Math.cos(a) * startDist,
          y: pos.y + Math.sin(a) * startDist,
          radius: 14,
          type: 'static',
          telegraphDuration: 0.42,
          lifeDuration: duration + 1,
          isSiege: true,
          siegeTarget: beacon,
          siegeStartDist: startDist
        });
        if (dot) dot.phase = a;
      }
      promptText = 'SMASH THE CENTER BEACON!';
    }

    // Double radar ping entrance
    for (let i = 0; i < targets.length; i++) {
      const col = mode === 'RUSH' ? COLORS.amber : mode === 'SIEGE' ? COLORS.crimson : COLORS.cobalt;
      spawnShockwave(targets[i].x, targets[i].y, targets[i].radius * 2.4, col, 2.2, 0.36);
      spawnShockwave(targets[i].x, targets[i].y, targets[i].radius * 1.65, COLORS.ink, 1.2, 0.24);
    }

    iteration = Object.assign({ mode, targets, duration, timer: duration, startedAt: animTime, promptText }, extra);

    if (!bonusOrb && (Math.random() < 0.14 || (lives < maxLives && timeSinceBonus >= 42))) {
      const op = findSafeWhitePosition(24, targets, 90);
      bonusOrb = { x: op.x, y: op.y, radius: 22 + touchBump * 0.5, timer: 2.5, duration: 2.5, phase: rand(0, Math.PI * 2) };
      timeSinceBonus = 0;
      spawnShockwave(op.x, op.y, 58, COLORS.emerald, 2.4, 0.44);
    }
  }

  function completeIteration() {
    if (!iteration) return;
    wavesCleared++;
    pulseCharge = clamp(pulseCharge + 22, 0, 100);

    const ratioLeft = clamp(iteration.timer / iteration.duration, 0, 1);
    rushMomentum = clamp(rushMomentum + (ratioLeft > 0.42 ? 0.16 : 0.08), 1.0, 2.0);
    if (rushMomentum >= 2.0) hitOverdrive = true;

    const speedBonus = Math.round(130 * ratioLeft * getComboMultiplier() * rushMomentum * activeDiff.scoreMult);
    score += speedBonus;
    WS.Audio.playRoundClear(rushMomentum);

    if (runMode === 'limitless') {
      directorAdapt = clamp(directorAdapt + (ratioLeft > 0.45 ? 0.03 : 0.01), -0.25, 0.35);
      if (wavesCleared % 10 === 0) {
        if (lives < maxLives) {
          lives++;
          renderLives('heal');
          showPhaseBanner(`WAVE ${wavesCleared} · +1 HEART RESTORED`);
        } else {
          score += 500;
          showPhaseBanner(`WAVE ${wavesCleared} · +500 BONUS PTS`);
        }
        WS.Audio.playBonus();
      }
      const nextTierIdx = getCurrentLimitlessTier().tier - 1;
      if (nextTierIdx > limitlessTierIdx) {
        limitlessTierIdx = nextTierIdx;
        showPhaseBanner(`TIER ${CFG.LIMITLESS_TIERS[limitlessTierIdx].tier} · ${CFG.LIMITLESS_TIERS[limitlessTierIdx].name}`);
        WS.Audio.playBossShift();
      }
    }

    const cx = lastHitPos ? lastHitPos.x : viewW * 0.5;
    const cy = lastHitPos ? lastHitPos.y : viewH * 0.5;
    spawnFloater(cx, cy - 26, `CLEAR +${speedBonus}`, COLORS.emerald, 15, 0.68);
    spawnShockwave(cx, cy, 88, COLORS.emerald, 2.6, 0.36);

    iteration = null;
    const baseBreather = runMode === 'campaign'
      ? clamp(0.36 - activeLevelCfg.level * 0.02, 0.14, 0.34)
      : clamp(0.32 - limitlessTierIdx * 0.02, 0.14, 0.30);
    iterBreather = Math.max(0.10, baseBreather / (0.85 + rushMomentum * 0.2));

    if (runMode === 'campaign' && wavesCleared >= activeLevelCfg.quota && lives > 0) {
      completeCampaignLevel();
    }
  }

  function registerValidHit(x, y, stepIdx, rxMs, basePts = 100, color = COLORS.cobalt, customSound = null, targetR = 28) {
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
    const pts = Math.round((basePts + fast) * mult * rushMomentum * activeDiff.scoreMult);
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
    } else {
      WS.Audio.playHit(stepIdx, combo, pan);
    }

    bumpComboUI();
    spawnHitGhost(x, y, targetR, color);
    spawnParticles(x, y, customSound ? 18 : 12, color, 90, 290, 'mixed');
    spawnShockwave(x, y, 76, color, 2.8, 0.32);
    pushDotsAway(x, y, 96, 240);
    if (lastHitPos) spawnConnector(lastHitPos.x, lastHitPos.y, x, y, color);
    lastHitPos = { x, y };

    const txt = rxMs < 340 ? `FAST! +${pts}` : `+${pts}`;
    spawnFloater(x, y - 16, txt, combo >= 12 ? COLORS.amber : COLORS.ink, combo >= 12 ? 16 : 14, 0.64);
  }

  function applyDamage(x, y, reason = '-1 ♥') {
    if (damageGraceTimer > 0 || gameState !== 'PLAYING') return;
    damageGraceTimer = 0.55;
    lives = Math.max(0, lives - 1);
    livesLost++;
    combo = 0;
    rushMomentum = Math.max(1.0, rushMomentum - 0.35);
    if (runMode === 'limitless') directorAdapt = clamp(directorAdapt - 0.12, -0.25, 0.35);
    holdingTarget = null;
    holdPointerId = null;

    bumpComboUI();
    renderLives('damage');
    addShake(11);
    flashVignette('damage', 440);
    spawnParticles(x, y, 22, COLORS.crimson, 85, 320, 'mixed');
    spawnShockwave(x, y, 114, COLORS.crimson, 3.6, 0.40);
    spawnFloater(x, y - 18, reason, COLORS.crimson, 17, 0.85);

    if (lives <= 0) finishRunFailed();
  }

  function updateIteration(dt) {
    if (bonusOrb) {
      bonusOrb.timer -= dt;
      bonusOrb.phase += dt * 4.6;
      if (bonusOrb.timer <= 0) bonusOrb = null;
    }

    if (!iteration) {
      iterBreather -= dt;
      if (iterBreather <= 0) startNextIteration();
      return;
    }

    const timeScale = pulseSlowTimer > 0 ? 0.55 : 1.0;
    iteration.timer -= dt * timeScale;
    const b = getPlayBounds();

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
      if (ptr && ptr.down && dist(ptr.x, ptr.y, holdingTarget.x, holdingTarget.y) <= holdingTarget.radius + 20) {
        holdingTarget.holdProgress = clamp(holdingTarget.holdProgress + dt / holdingTarget.holdRequired, 0, 1);
        holdTickAccum += dt;
        if (holdTickAccum >= 0.085) {
          holdTickAccum = 0;
          WS.Audio.playHoldTick(holdingTarget.holdProgress, getPan(holdingTarget.x));
          // Magnetic inward spark
          const ang = rand(0, Math.PI * 2);
          particles.push({
            x: holdingTarget.x + Math.cos(ang) * (holdingTarget.radius + 28),
            y: holdingTarget.y + Math.sin(ang) * (holdingTarget.radius + 28),
            vx: -Math.cos(ang) * 115, vy: -Math.sin(ang) * 115,
            size: 3.2, color: COLORS.emerald, alpha: 0.9, life: 0.24, age: 0, drag: 0.96, kind: 'dot', angle: ang
          });
        }
        if (holdingTarget.holdProgress >= 1) {
          holdingTarget.hit = true;
          registerValidHit(holdingTarget.x, holdingTarget.y, 4, (animTime - iteration.startedAt) * 1000, 220, COLORS.emerald, null, holdingTarget.radius);
          holdingTarget = null;
          holdPointerId = null;
          completeIteration();
          return;
        }
      } else {
        holdingTarget = null;
        holdPointerId = null;
      }
    }

    if (iteration && iteration.mode === 'HOLD' && !holdingTarget) {
      const a = iteration.targets[0];
      if (a && !a.hit && a.holdProgress > 0) a.holdProgress = Math.max(0, a.holdProgress - dt * 0.85);
    }

    if (iteration && iteration.timer <= 0) {
      WS.Audio.playTimeout();
      const first = iteration.targets.find((t) => !t.hit);
      const tx = first ? first.x : viewW * 0.5;
      const ty = first ? first.y : viewH * 0.5;
      const wasSiege = iteration.mode === 'SIEGE';
      iteration = null;
      iterBreather = 0.34;
      applyDamage(tx, ty, wasSiege ? 'SIEGE CLOSED · -1 ♥' : 'TOO SLOW · -1 ♥');
    }
  }

  /* -----------------------------------------------------------------------
   * Whiteout Pulse & Multi-Touch Input
   * ----------------------------------------------------------------------- */
  function triggerWhiteoutPulse() {
    if (gameState !== 'PLAYING' || pulseCharge < 100) return;
    pulseCharge = 0;
    pulseSlowTimer = 1.85;
    hitStopTimer = 0.022;
    const ox = primaryCursor.active ? primaryCursor.x : viewW * 0.5;
    const oy = primaryCursor.active ? primaryCursor.y : viewH * 0.5;

    WS.Audio.playPulse();
    addShake(8);
    flashVignette('pulse', 1800);
    spawnShockwave(ox, oy, 460, COLORS.cobalt, 4.5, 0.54, 0.12);
    spawnShockwave(ox, oy, 330, COLORS.white, 10, 0.40, 0.22);
    spawnParticles(ox, oy, 26, COLORS.cobalt, 120, 440, 'mixed');

    const destroyed = clearDotsInRadius(ox, oy, 340, COLORS.cobalt, false);
    if (destroyed > maxPulseClearRun) maxPulseClearRun = destroyed;
    pushDotsAway(ox, oy, 540, 320);
    score += destroyed * 22;
    spawnFloater(ox, oy - 22, destroyed > 0 ? `PULSE! ${destroyed} CLEARED` : 'WHITEOUT PULSE!', COLORS.cobalt, 16, 0.90);
    updateHUD();
  }

  function getCoords(ev) {
    const rect = canvas.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  function handlePointerDown(ev) {
    WS.Audio.ensure();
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
      clearDotsInRadius(bx, by, 210, COLORS.emerald, false);
      score += Math.round(350 * activeDiff.scoreMult);
      pulseCharge = clamp(pulseCharge + 30, 0, 100);
      hits++;
      let msg = '+350 VOID PURGE!';
      if (lives < maxLives) { lives++; renderLives('heal'); msg = '+1 ♥ VOID PURGE!'; }
      spawnHitGhost(bx, by, 26, COLORS.emerald);
      spawnShockwave(bx, by, 210, COLORS.emerald, 4, 0.48, 0.14);
      spawnParticles(bx, by, 24, COLORS.emerald, 95, 330, 'mixed');
      spawnFloater(bx, by - 20, msg, COLORS.emerald, 16, 0.92);
      updateHUD();
      return;
    }

    if (iteration && iteration.targets.length > 0) {
      for (let i = 0; i < iteration.targets.length; i++) {
        const t = iteration.targets[i];
        if (t.hit) continue;
        if (dist(pos.x, pos.y, t.x, t.y) <= t.radius + touchPad) {
          if (iteration.mode === 'HOLD') {
            holdingTarget = t;
            holdPointerId = ev.pointerId;
            holdTickAccum = 0.09;
            WS.Audio.playHoldTick(t.holdProgress, getPan(t.x));
            return;
          }
          if (iteration.mode === 'CHAIN') {
            if (t.order === iteration.nextOrder) {
              t.hit = true;
              registerValidHit(t.x, t.y, t.order - 1, (animTime - iteration.startedAt) * 1000, 125, COLORS.cobalt, null, t.radius);
              iteration.nextOrder++;
              const rem = iteration.totalChain - (iteration.nextOrder - 1);
              if (rem <= 0) completeIteration();
              else {
                const rest = [];
                for (let k = iteration.nextOrder; k <= iteration.totalChain; k++) rest.push(k);
                iteration.promptText = `TAP NEXT: ${rest.join(' → ')}`;
              }
            } else {
              t.wrongFlash = 1;
              iteration.timer = Math.max(0.15, iteration.timer - 0.18);
              WS.Audio.playWrongOrder(getPan(t.x));
              spawnFloater(t.x, t.y - 16, `TAP ${iteration.nextOrder} FIRST`, COLORS.amber, 13, 0.62);
            }
            updateHUD();
            return;
          }

          t.hit = true;
          const rx = (animTime - iteration.startedAt) * 1000;
          if (iteration.mode === 'RUSH') {
            runnerCatchesRun++;
            registerValidHit(t.x, t.y, 6, rx, 240, COLORS.amber, 'rush', t.radius);
            completeIteration();
            updateHUD();
            return;
          }
          if (iteration.mode === 'SIEGE') {
            siegeBreaksRun++;
            clearDotsInRadius(t.x, t.y, 260, COLORS.cobalt, true);
            registerValidHit(t.x, t.y, 5, rx, 250, COLORS.cobalt, 'siege', t.radius);
            completeIteration();
            updateHUD();
            return;
          }

          const basePts = iteration.mode === 'BLINK' ? Math.round(125 + clamp(t.radius / t.baseRadius, 0.3, 1) * 120) : 110;
          const idx = iteration.targets.filter((z) => z.hit).length - 1;
          registerValidHit(t.x, t.y, idx, rx, basePts, COLORS.cobalt, null, t.radius);

          if (iteration.mode === 'CASCADE') {
            iteration.completedHops++;
            const left = iteration.totalHops - iteration.completedHops;
            if (left <= 0) completeIteration();
            else {
              const r = clamp(31 - (activeLevelCfg.level || 1) * 0.5, 24, 31) + (isCoarsePointer() ? 5 : 0);
              const np = findSafeWhitePosition(r, [{ x: t.x, y: t.y }], 128);
              const nt = makeTarget(np.x, np.y, r);
              iteration.targets = [nt];
              spawnShockwave(nt.x, nt.y, nt.radius * 2.2, COLORS.cobalt, 2, 0.3);
              iteration.promptText = `FOLLOW THE HOP · ${left} LEFT`;
            }
            updateHUD();
            return;
          }

          const rem = iteration.targets.filter((z) => !z.hit).length;
          if (rem === 0) completeIteration();
          else if (iteration.mode === 'MULTI') iteration.promptText = `${rem} WHITE TARGET${rem > 1 ? 'S' : ''} LEFT`;
          else if (iteration.mode === 'BLINK') iteration.promptText = `${rem} SHRINKING TARGET LEFT`;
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
          spawnFloater(pos.x, pos.y - 14, 'PICK A NEW SPOT', COLORS.amber, 12, 0.6);
          return;
        }
      }
      iteration.claimedSpots.push({ x: pos.x, y: pos.y });
      iteration.completed++;
      const purged = clearDotsInRadius(pos.x, pos.y, 95, COLORS.emerald, false);
      registerValidHit(pos.x, pos.y, iteration.completed - 1, (animTime - iteration.startedAt) * 1000, 115 + purged * 15, COLORS.emerald, null, 24);
      spawnShockwave(pos.x, pos.y, 95, COLORS.emerald, 3, 0.36, 0.08);
      const left = iteration.required - iteration.completed;
      if (left <= 0) completeIteration();
      else iteration.promptText = `TAP ${left} MORE EMPTY SPOT${left > 1 ? 'S' : ''}`;
      updateHUD();
      return;
    }

    WS.Audio.playSoftTap(getPan(pos.x));
    spawnShockwave(pos.x, pos.y, 32, '#A1A1AA', 1.4, 0.24);
  }

  function handlePointerMove(ev) {
    const pos = getCoords(ev);
    primaryCursor = { x: pos.x, y: pos.y, active: true };
    if (activePointers.has(ev.pointerId)) {
      const ptr = activePointers.get(ev.pointerId);
      ptr.x = pos.x; ptr.y = pos.y;
    }
    if (gameState === 'PLAYING' && !isCoarsePointer()) {
      cursorTrail.push({ x: pos.x, y: pos.y, age: 0 });
      if (cursorTrail.length > 14) cursorTrail.shift();
    }
  }

  function handlePointerUp(ev) {
    activePointers.delete(ev.pointerId);
    if (holdPointerId === ev.pointerId) { holdingTarget = null; holdPointerId = null; }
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
    suddenDeath = false; bossPhaseIdx = -1; limitlessTierIdx = 0; directorAdapt = 0;
    lastTickSecond = -1; lastIterMode = ''; secondLastIterMode = ''; iterBreather = 0.28; timeSinceBonus = 0;
    hits = 0; clicks = 0; reactionSum = 0; reactionCount = 0; fastestMs = Infinity;

    blackDots = []; hitGhosts = []; iteration = null; bonusOrb = null; holdingTarget = null; holdPointerId = null;
    particles = []; shockwaves = []; connectors = []; floaters = []; cursorTrail = []; lastHitPos = null;

    const seed = Math.round(clamp(6 * getAreaFactor(), 4, 12));
    for (let i = 0; i < seed; i++) spawnBlackDot({ telegraphDuration: 0.68 });

    countdownStep = 3; countdownTimer = 0.56; lastCountdownSec = 4;
    gameState = 'COUNTDOWN';
    setOverlayVisibility('COUNTDOWN');
    renderLives(); bumpComboUI(); updateHUD(); requestWakeLock();

    showCountdownText('3', runMode === 'campaign'
      ? `${activeLevelCfg.chapter} · ${activeLevelCfg.title}`
      : '∞ LIMITLESS MODE');
  }

  function startCampaignLevel(levelNum) {
    const idx = clamp(Math.floor(levelNum) - 1, 0, CFG.CAMPAIGN_LEVELS.length - 1);
    runMode = 'campaign';
    activeLevelCfg = CFG.CAMPAIGN_LEVELS[idx];
    timeRemaining = activeLevelCfg.duration;
    startRunCommon();
  }

  function startLimitless() {
    runMode = 'limitless';
    activeLevelCfg = { level: 1, title: 'LIMITLESS', duration: 999999 };
    timeRemaining = 0;
    startRunCommon();
  }

  function restartActiveRun() {
    if (runMode === 'limitless') startLimitless();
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
    gameState = 'MENU';
    iteration = null; bonusOrb = null; holdingTarget = null; blackDots = []; ghostTargets = []; hitGhosts = [];
    releaseWakeLock();
    dom.vignetteOverlay.classList.remove('fever', 'damage', 'pulse', 'clear', 'overdrive', 'sudden');
    setOverlayVisibility('MENU');
    WS.UI.renderHub();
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
    gameState = 'LEVEL_COMPLETE';
    iteration = null; bonusOrb = null; holdingTarget = null;
    releaseWakeLock();
    dom.vignetteOverlay.classList.remove('fever', 'overdrive', 'sudden');
    flashVignette('clear', 600);
    WS.Audio.playLevelComplete();
    spawnShockwave(viewW * 0.5, viewH * 0.5, Math.hypot(viewW, viewH) * 0.65, COLORS.emerald, 6, 0.72, 0.14);
    clearDotsInRadius(viewW * 0.5, viewH * 0.5, Math.hypot(viewW, viewH), COLORS.emerald, true);

    const acc = clicks > 0 ? Math.round(clamp((hits / clicks) * 100, 0, 100)) : 100;
    const avgRx = reactionCount > 0 ? reactionSum / reactionCount : 0;
    const speedBonus = Math.round(timeRemaining * 45 * activeDiff.scoreMult);
    score += speedBonus;

    const { stars, grade } = WS.Progression.evaluateCampaignStars(activeLevelCfg, {
      cleared: true, score, livesLeft: lives, accuracy: acc, timeLeft: timeRemaining
    });
    const xpDetail = WS.Progression.computeCampaignXpDetailed(activeLevelCfg, {
      cleared: true, wavesCleared, stars, timeLeft: timeRemaining, accuracy: acc
    }, activeDiff.xpMult);

    await WS.DB.saveLevelResult(activeLevelCfg.level, {
      cleared: true, stars, grade, score, accuracy: acc, timeLeft: timeRemaining, maxCombo
    });
    await WS.DB.recordRunHistory({
      mode: 'campaign', level: activeLevelCfg.level, cleared: true, stars, score: Math.floor(score), xp: xpDetail.total
    });
    const { finalXp, finalRank, totalXpAwarded, bonusAchXp } = await processProgressionAndAchievements({
      mode: 'campaign', cleared: true, finishedRun: true, accuracy: acc, clicks,
      livesLost, fastestMs: Number.isFinite(fastestMs) ? fastestMs : 0,
      hitOverdrive, maxCombo, maxPulseClear: maxPulseClearRun, xpGained: xpDetail.total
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
        wavesCleared, tierReached: tier.tier, maxCombo, timeSec: timeElapsed
      }, activeDiff.xpMult * tier.xpMult);
      const res = await WS.DB.saveLimitlessResult({ wave: wavesCleared, score, timeSec: timeElapsed, tier: tier.tier, maxCombo });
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
    } else {
      xpDetail = WS.Progression.computeCampaignXpDetailed(activeLevelCfg, {
        cleared: false, wavesCleared, stars: 0, timeLeft: 0, accuracy: acc
      }, activeDiff.xpMult);
      await WS.DB.saveLevelResult(activeLevelCfg.level, {
        cleared: false, stars: 0, grade: 'C', score, accuracy: acc, timeLeft: 0, maxCombo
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
      isNewBest = Math.floor(score) > WS.DB.getSnapshot().profile.bestScore;
    }

    const { finalXp, finalRank, totalXpAwarded, bonusAchXp } = await processProgressionAndAchievements({
      mode: runMode, cleared: false, finishedRun: true, wave: wavesCleared,
      accuracy: acc, clicks, livesLost, fastestMs: Number.isFinite(fastestMs) ? fastestMs : 0,
      hitOverdrive, maxCombo, maxPulseClear: maxPulseClearRun, xpGained: xpDetail.total
    });

    dom.goNewBest.classList.toggle('hidden', !isNewBest);
    dom.goScore.textContent = Math.floor(score).toLocaleString();
    dom.goCleared.textContent = String(wavesCleared);
    dom.goAccuracy.textContent = `${acc}%`;
    dom.goCombo.textContent = `×${getComboMultiplierFrom(maxCombo)}`;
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
   * Studio Canvas Rendering
   * ----------------------------------------------------------------------- */
  function drawGrid() {
    const spacing = 36;
    ctx.fillStyle = COLORS.grid;
    for (let y = spacing * 0.5; y < viewH; y += spacing) {
      for (let x = spacing * 0.5; x < viewW; x += spacing) {
        let ox = 0, oy = 0;
        for (let s = 0; s < shockwaves.length; s++) {
          const sw = shockwaves[s];
          const dx = x - sw.x, dy = y - sw.y;
          const d = Math.hypot(dx, dy);
          const diff = Math.abs(d - sw.radius);
          if (diff < 42 && d > 1) {
            const w = (1 - diff / 42) * 5.5 * (1 - sw.age / sw.duration);
            ox += (dx / d) * w; oy += (dy / d) * w;
          }
        }
        ctx.fillRect(x + ox - 1, y + oy - 1, 2, 2);
      }
    }
  }

  function drawBlackDots() {
    for (let i = 0; i < blackDots.length; i++) {
      const d = blackDots[i];

      // Subtle velocity/orbit ghost tail
      if (d.state === 'active' && d.trail && d.trail.length > 1) {
        ctx.save();
        for (let t = 0; t < d.trail.length; t++) {
          const frac = (t + 1) / (d.trail.length + 1);
          ctx.globalAlpha = frac * 0.14;
          ctx.beginPath();
          ctx.arc(d.trail[t].x, d.trail[t].y, d.baseRadius * (0.45 + frac * 0.4), 0, Math.PI * 2);
          ctx.fillStyle = d.type === 'vortex' ? COLORS.cobalt : COLORS.ink;
          ctx.fill();
        }
        ctx.restore();
      }

      if (d.state === 'telegraph') {
        const t = clamp(d.stateTime / d.telegraphDuration, 0, 1);
        ctx.save();
        ctx.beginPath();
        ctx.arc(d.x, d.y, Math.max(2, d.radius), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(11,11,15,${(0.06 + 0.18 * t).toFixed(3)})`;
        ctx.fill();
        // Rotating dashed telegraph ring
        ctx.translate(d.x, d.y);
        ctx.rotate(animTime * 2.4 + d.phase);
        ctx.beginPath();
        ctx.arc(0, 0, lerp(d.baseRadius * 1.5, d.baseRadius, t), 0, Math.PI * 2);
        ctx.strokeStyle = d.isSiege ? `rgba(239,68,68,${(0.32 + 0.45 * t).toFixed(3)})` : `rgba(11,11,15,${(0.24 + 0.40 * t).toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.restore();
      } else if (d.state === 'active') {
        ctx.save();
        ctx.globalAlpha = d.type === 'phantom' ? d.phantomAlpha : 1;

        // Siege danger tether spoke pointing inward to beacon
        if (d.isSiege && d.siegeTarget && !d.siegeTarget.hit) {
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(d.siegeTarget.x, d.siegeTarget.y);
          ctx.strokeStyle = 'rgba(239,68,68,0.18)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        // Subtle breathing outer halo for pulse dots
        if (d.type === 'pulse' && gameState === 'PLAYING') {
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius + 4 + Math.sin(animTime * 3.8 + d.phase) * 2, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(11,11,15,0.12)';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(d.x, d.y, Math.max(1, d.radius), 0, Math.PI * 2);
        ctx.fillStyle = d.hitFlash > 0.05 ? COLORS.crimson : COLORS.ink;
        ctx.fill();

        // Sculptural inner rim highlight for crisp depth when dots cluster
        ctx.beginPath();
        ctx.arc(d.x, d.y, Math.max(1, d.radius - 1.4), -Math.PI * 0.9, -Math.PI * 0.1);
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (d.canSplit && gameState === 'PLAYING') {
          ctx.beginPath();
          ctx.arc(d.x, d.y, Math.max(2, d.radius * 0.45), 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(255,255,255,0.34)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([3, 3]);
          ctx.stroke();
        } else if (d.type === 'vortex' && gameState === 'PLAYING') {
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius + 4, animTime * 3.4, animTime * 3.4 + Math.PI * 1.25);
          ctx.strokeStyle = 'rgba(0,87,255,0.48)';
          ctx.lineWidth = 1.8;
          ctx.stroke();
        } else if (d.isSiege) {
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.radius + 3, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(239,68,68,0.52)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.restore();
      } else if (d.state === 'vanishing') {
        const t = clamp(d.stateTime / d.vanishDuration, 0, 1);
        ctx.save();
        ctx.globalAlpha = 1 - t;
        if (d.radius > 1) {
          ctx.beginPath(); ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
          ctx.fillStyle = COLORS.ink; ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.baseRadius * (1 + t * 0.48), 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(11,11,15,0.30)';
        ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
      }
    }
  }

  function drawClaimedSpots() {
    if (!iteration || iteration.mode !== 'OPEN_SPACE' || !iteration.claimedSpots) return;
    for (let i = 0; i < iteration.claimedSpots.length; i++) {
      const s = iteration.claimedSpots[i];
      ctx.save();
      ctx.beginPath(); ctx.arc(s.x, s.y, 40, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(16,185,129,0.09)'; ctx.fill();
      ctx.strokeStyle = COLORS.emerald; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.stroke();
      ctx.beginPath(); ctx.arc(s.x, s.y, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.emerald; ctx.fill();
      ctx.restore();
    }
  }

  function drawTargets() {
    if (!iteration || !iteration.targets) return;

    // Animated marching guide lines for CHAIN
    if (iteration.mode === 'CHAIN') {
      const rem = iteration.targets.filter((t) => !t.hit).sort((a, b) => a.order - b.order);
      if (rem.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(rem[0].x, rem[0].y);
        for (let i = 1; i < rem.length; i++) ctx.lineTo(rem[i].x, rem[i].y);
        ctx.strokeStyle = 'rgba(0,87,255,0.42)';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 6]);
        ctx.lineDashOffset = -animTime * 36;
        ctx.stroke();
        ctx.restore();
      }
    }

    const ratio = clamp(iteration.timer / iteration.duration, 0, 1);
    const arcColor = getArcColor(ratio, iteration.mode === 'RUSH');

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
          ctx.fillStyle = COLORS.amber;
          ctx.fill();
        }
        ctx.restore();
      }

      const pop = t.spawnAge < 0.24 ? lerp(0.15, 1.0, easeOutBack(t.spawnAge / 0.24)) : 1;
      const beat = ratio < 0.28 ? 1 + Math.sin(animTime * 18) * 0.065 : 1;
      const r = Math.max(4, t.radius * pop * beat);

      ctx.save();
      // Luminous protective white halo
      ctx.shadowColor = 'rgba(255,255,255,0.96)';
      ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.arc(t.x, t.y, r + 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.95)'; ctx.fill();
      ctx.shadowBlur = 0;

      // Blink precision brackets
      if (iteration.mode === 'BLINK') {
        const br = r + 10;
        const bl = 9;
        ctx.strokeStyle = COLORS.cobalt;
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
      ctx.fillStyle = t.wrongFlash > 0.1 ? 'rgba(245,158,11,0.24)' : COLORS.white;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = t.wrongFlash > 0.1 ? COLORS.amber : iteration.mode === 'SIEGE' ? COLORS.crimson : COLORS.ink;
      ctx.stroke();

      // Smooth RGB radial timer arc
      ctx.beginPath();
      ctx.arc(t.x, t.y, r + 5.5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ratio);
      ctx.strokeStyle = arcColor;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (iteration.mode === 'HOLD') {
        if (t.holdProgress > 0) {
          ctx.beginPath();
          ctx.arc(t.x, t.y, Math.max(4, r - 3), -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * t.holdProgress);
          ctx.strokeStyle = COLORS.emerald; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
        }
        ctx.fillStyle = COLORS.ink;
        ctx.font = '800 10px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(t.holdProgress > 0 ? 'HOLD!' : 'HOLD', t.x, t.y);
      } else if (iteration.mode === 'CHAIN') {
        const isNext = t.order === iteration.nextOrder;
        if (isNext) {
          ctx.beginPath();
          ctx.arc(t.x, t.y, r + 11 + Math.sin(animTime * 9) * 2.5, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(0,87,255,0.34)'; ctx.lineWidth = 1.6; ctx.stroke();
        }
        ctx.fillStyle = isNext ? COLORS.cobalt : COLORS.ink;
        ctx.font = '900 16px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(String(t.order), t.x, t.y + 0.5);
      } else if (iteration.mode === 'RUSH') {
        // Velocity-aligned rotated chevron arrow!
        const ang = Math.atan2(t.vy, t.vx);
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(ang);
        ctx.fillStyle = COLORS.amber;
        ctx.beginPath();
        ctx.moveTo(9, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (iteration.mode === 'SIEGE') {
        ctx.fillStyle = COLORS.crimson;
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
    const o = bonusOrb;
    const r = o.radius * (1 + Math.sin(o.phase * 2) * 0.08);
    ctx.save();
    ctx.beginPath(); ctx.arc(o.x, o.y, r + 8, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,185,129,0.16)'; ctx.fill();
    ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.white; ctx.fill();
    ctx.strokeStyle = COLORS.emerald; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(animTime * 1.6);
    ctx.fillStyle = COLORS.amber; ctx.fillRect(-5.5, -5.5, 11, 11); ctx.restore();
    ctx.beginPath();
    ctx.arc(o.x, o.y, r + 5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(o.timer / o.duration, 0, 1));
    ctx.strokeStyle = COLORS.amber; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
  }

  function drawGhostTargets(dt) {
    if (gameState !== 'MENU') return;
    if (ghostTargets.length < 3 && Math.random() < dt * 0.7) {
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
      ctx.fillStyle = COLORS.white; ctx.fill();
      ctx.strokeStyle = COLORS.cobalt; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
  }

  function drawFX() {
    // Hit ghosts (crisp elastic expansion flash on tap!)
    for (let i = 0; i < hitGhosts.length; i++) {
      const g = hitGhosts[i];
      const t = g.age / g.life;
      const r = g.radius * (1 + easeOutExpo(t) * 0.75);
      ctx.save();
      ctx.globalAlpha = (1 - t) * 0.78;
      ctx.beginPath(); ctx.arc(g.x, g.y, r, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.white; ctx.fill();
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
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawReticle() {
    if (gameState !== 'PLAYING' || !primaryCursor.active || isCoarsePointer()) return;
    if (cursorTrail.length > 1) {
      ctx.save();
      for (let i = 1; i < cursorTrail.length; i++) {
        const a = cursorTrail[i - 1], b = cursorTrail[i];
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = pulseSlowTimer > 0 ? COLORS.cobalt : COLORS.ink;
        ctx.globalAlpha = Math.max(0, (1 - b.age / 0.22) * 0.22);
        ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save();
    const col = holdingTarget || pulseSlowTimer > 0 ? COLORS.cobalt : COLORS.ink;
    ctx.beginPath(); ctx.arc(primaryCursor.x, primaryCursor.y, holdingTarget ? 18 : 13, 0, Math.PI * 2);
    ctx.strokeStyle = col; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.beginPath(); ctx.arc(primaryCursor.x, primaryCursor.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.restore();
  }

  function render(dt) {
    ctx.save();
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.fillStyle = COLORS.bg;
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
    drawFX();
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
          showCountdownText(String(countdownStep), runMode === 'limitless' ? '∞ LIMITLESS' : `${activeLevelCfg.chapter} · ${activeLevelCfg.title}`);
        } else if (countdownStep === 0) {
          countdownTimer = 0.38;
          WS.Audio.playTick(true);
          showCountdownText('GO!', runMode === 'limitless' ? 'OUTLAST THE VOID' : `CLEAR ${activeLevelCfg.quota} WAVES!`);
        } else {
          gameState = 'PLAYING';
          setOverlayVisibility('PLAYING');
          startNextIteration();
          updateHUD();
        }
      }
    } else if (gameState === 'PLAYING') {
      if (damageGraceTimer > 0) damageGraceTimer = Math.max(0, damageGraceTimer - dt);
      if (pulseSlowTimer > 0) pulseSlowTimer = Math.max(0, pulseSlowTimer - dt);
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
            showPhaseBanner(bp.name);
            spawnShockwave(viewW * 0.5, viewH * 0.5, Math.hypot(viewW, viewH) * 0.5, COLORS.crimson, 4, 0.55);
          }
        }
      }

      if (runMode === 'campaign' && !suddenDeath) {
        timeRemaining = Math.max(0, activeLevelCfg.duration - timeElapsed);
        const cs = Math.ceil(timeRemaining);
        if (cs <= 5 && cs > 0 && cs !== lastTickSecond) { lastTickSecond = cs; WS.Audio.playTick(true); }
        if (timeRemaining <= 0 && wavesCleared < activeLevelCfg.quota) {
          if (wavesCleared / activeLevelCfg.quota >= 0.85 && lives > 0) {
            suddenDeath = true;
            lives = 1;
            renderLives('damage');
            WS.Audio.playBossShift();
            showPhaseBanner('SUDDEN DEATH SPRINT!');
          } else {
            finishRunFailed();
          }
        }
      }

      const urgent = suddenDeath || (runMode === 'campaign' && timeRemaining <= 10);
      WS.Audio.tickMusic(dt, true, rushMomentum, urgent, activeLevelCfg.level === 10);
      updateVignetteAmbient();
      updateBlackDots(dt);
      updateIteration(dt);
      updateFX(dt);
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

    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    canvas.addEventListener('contextmenu', (ev) => { if (gameState === 'PLAYING') ev.preventDefault(); });

    dom.btnPulse.addEventListener('click', (ev) => { ev.stopPropagation(); triggerWhiteoutPulse(); });
    dom.btnMuteHud.addEventListener('click', () => {
      const next = !WS.DB.getSnapshot().profile.settings.soundEnabled;
      WS.Audio.enabled = next;
      WS.DB.saveProfile({ settings: { soundEnabled: next } });
    });
    dom.btnPauseHud.addEventListener('click', () => {
      if (gameState === 'PLAYING') pauseGame();
      else if (gameState === 'PAUSED') resumeGame();
    });

    dom.btnResume.addEventListener('click', resumeGame);
    dom.btnRestartPause.addEventListener('click', restartActiveRun);
    dom.btnMenuPause.addEventListener('click', returnToMenu);

    dom.btnNextLevel.addEventListener('click', () => {
      WS.Audio.playUiClick();
      if (activeLevelCfg.level < 10) requestCampaignLevel(activeLevelCfg.level + 1);
      else startLimitless();
    });
    dom.btnReplayLevel.addEventListener('click', () => startCampaignLevel(activeLevelCfg.level));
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
    if (WS.UI && WS.UI.isBriefingOpen()) { WS.UI.closeBriefing(); return true; }
    if (WS.UI && WS.UI.getActiveTab() !== 'play') { WS.UI.switchTab('play'); return true; }
    return false;
  };

  WS.Game = {
    requestCampaignLevel,
    startCampaignLevel,
    startLimitless,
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
