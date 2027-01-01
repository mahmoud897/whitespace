/* WHITESPACE v2.2.0 — Spatial Web Audio Synth, Filtered Music Bus, Beat Sync & Haptics */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});

  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
  const BASS_ROOTS = [65.41, 65.41, 73.42, 82.41, 73.42, 65.41, 58.27, 65.41];

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.compressor = null;
      this.musicGain = null;
      this.musicFilter = null;
      this.duckUntil = 0;
      this.beatImpulse = 0;
      this.beatPhase = 0;
      this.noiseBuffer = null;
      this.enabled = true;
      this.musicEnabled = true;
      this.hapticsEnabled = true;
      this.pulseStep = 0;
      this.pulseAccum = 0;
      this.supportsPan = false;
    }

    ensure() {
      if (!this.enabled) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(14, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.setValueAtTime(1.0, this.ctx.currentTime);
        if (typeof this.ctx.createBiquadFilter === 'function') {
          this.musicFilter = this.ctx.createBiquadFilter();
          this.musicFilter.type = 'lowpass';
          this.musicFilter.frequency.setValueAtTime(18000, this.ctx.currentTime);
          this.musicFilter.Q.setValueAtTime(0.7, this.ctx.currentTime);
          this.musicGain.connect(this.musicFilter);
          this.musicFilter.connect(this.compressor);
        } else {
          this.musicGain.connect(this.compressor);
        }

        this.master = this.ctx.createGain();
        this.master.gain.setValueAtTime(0.86, this.ctx.currentTime);
        this.compressor.connect(this.master);
        this.master.connect(this.ctx.destination);
        this.supportsPan = typeof this.ctx.createStereoPanner === 'function';
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 0.3);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
        this.noiseBuffer = buf;
      }
      return this.ctx;
    }

    connectPanTo(node, target, pan = 0) {
      if (this.supportsPan && this.ctx && pan !== 0) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), this.ctx.currentTime);
        node.connect(panner);
        panner.connect(target);
      } else {
        node.connect(target);
      }
    }

    connectPan(node, pan = 0) {
      this.connectPanTo(node, this.compressor, pan);
    }

    tone(type, f0, f1, dur, peak, delay = 0, pan = 0) {
      const ctx = this.ensure();
      if (!ctx || !this.compressor) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, f0), t0);
      if (f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      this.connectPan(gain, pan);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    musicTone(type, f0, f1, dur, peak, delay = 0, pan = 0) {
      const ctx = this.ensure();
      if (!ctx || !this.musicGain) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(24, f0), t0);
      if (f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, f1), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(peak, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      this.connectPanTo(gain, this.musicGain, pan);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    getBeatState() {
      return { impulse: this.beatImpulse, phase: this.beatPhase };
    }

    duckMusicOnDamage() {
      if (!this.ctx || !this.musicGain) return;
      const now = this.ctx.currentTime;
      this.duckUntil = now + 0.52;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0.36, now, 0.018);
      this.musicGain.gain.setTargetAtTime(1.0, now + 0.05, 0.16);
      if (this.musicFilter) {
        this.musicFilter.frequency.cancelScheduledValues(now);
        this.musicFilter.frequency.setTargetAtTime(560, now, 0.02);
        this.musicFilter.frequency.setTargetAtTime(18000, now + 0.05, 0.18);
      }
    }

    haptic(pattern) {
      if (!this.hapticsEnabled) return;
      if (window.WhitespaceAndroid && typeof window.WhitespaceAndroid.vibratePattern === 'function') {
        try {
          const csv = Array.isArray(pattern) ? pattern.join(',') : String(pattern);
          window.WhitespaceAndroid.vibratePattern(csv);
          return;
        } catch (_) {}
      }
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try { navigator.vibrate(pattern); } catch (_) {}
      }
    }

    /** Adaptive minimalist ambient pulse loop during active gameplay */
    tickMusic(dt, playing, momentum = 1.0, urgent = false, boss = false, combo = 0, slowMo = false) {
      this.beatImpulse = Math.max(0, this.beatImpulse - dt * 4.8);
      if (!playing || !this.enabled || !this.musicEnabled) {
        this.pulseAccum = 0;
        this.beatPhase = 0;
        return;
      }
      const bpm = 96 + (momentum - 1) * 44 + (urgent ? 18 : 0) + (boss ? 10 : 0);
      const stepDur = 60 / bpm / 2; // eighth-note pulse
      this.pulseAccum += dt;
      this.beatPhase = Math.max(0, Math.min(1, this.pulseAccum / stepDur));

      const ctx = this.ensure();
      if (!ctx) return;

      if (this.musicFilter && ctx.currentTime >= this.duckUntil) {
        const targetFreq = slowMo ? 880 : 18000;
        this.musicFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.08);
      }

      if (this.pulseAccum < stepDur) return;
      this.pulseAccum -= stepDur;

      const step = this.pulseStep % 16;
      const bar = Math.floor(this.pulseStep / 16) % BASS_ROOTS.length;
      const root = BASS_ROOTS[bar];

      // Subtle heartbeat kick on downbeats
      if (step % 4 === 0) {
        this.beatImpulse = 1.0;
        this.musicTone('sine', 96, 42, 0.14, urgent ? 0.095 : 0.068);
      }
      // Crisp whisper hat when Rush Momentum builds
      if ((momentum >= 1.25 || urgent) && step % 2 === 1 && this.noiseBuffer && this.musicGain) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(5200, ctx.currentTime);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.018, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.musicGain);
        src.start(ctx.currentTime);
        src.stop(ctx.currentTime + 0.05);
      }
      // Minimalist bass pulse
      if (step % 2 === 0 && (momentum >= 1.12 || step % 4 === 0)) {
        const freq = step === 6 || step === 14 ? root * 1.5 : root;
        this.musicTone('triangle', freq, freq, stepDur * 1.35, 0.036);
      }
      // Ethereal glass ping on Overdrive
      if (momentum >= 1.6 && (step === 2 || step === 10)) {
        const note = SCALE[5 + (bar + step) % 6];
        this.musicTone('sine', note, note, 0.18, 0.024, 0, step === 2 ? -0.35 : 0.35);
      }
      // Fever stereo pentatonic arpeggio shimmer
      if (combo >= 12 && (step === 2 || step === 6 || step === 10 || step === 14)) {
        const note = SCALE[7 + (bar + step) % 5];
        const pan = step === 2 || step === 10 ? -0.45 : 0.45;
        this.musicTone('triangle', note, note * 1.005, 0.14, 0.022, 0, pan);
      }

      this.pulseStep++;
    }

    playHit(stepIndex = 0, combo = 1, pan = 0) {
      const idx = Math.max(5, Math.min(SCALE.length - 1, 5 + (stepIndex % 7)));
      const lift = 1 + Math.min(combo, 24) * 0.010;
      const f = SCALE[idx] * lift;
      // Layered glassy marimba + bell overtone
      this.tone('triangle', f, f * 1.02, 0.15, 0.17, 0, pan);
      this.tone('sine', f * 2, f * 2.01, 0.09, 0.065, 0, pan);
      this.haptic(12);
    }

    playPureHit(stepIndex = 0, combo = 1, pan = 0) {
      const idx = Math.max(5, Math.min(SCALE.length - 1, 5 + (stepIndex % 7)));
      const lift = 1 + Math.min(combo, 24) * 0.010;
      const f = SCALE[idx] * lift;
      this.tone('triangle', f, f * 1.015, 0.17, 0.19, 0, pan);
      this.tone('sine', f * 1.498, f * 1.505, 0.22, 0.12, 0.015, pan);
      this.tone('sine', f * 2.0, f * 2.02, 0.18, 0.08, 0.03, pan);
      this.haptic([10, 14, 10]);
    }

    playGraze(pan = 0) {
      this.tone('sine', 1396.9, 1760, 0.08, 0.09, 0, pan);
      this.tone('triangle', 2093, 2217, 0.06, 0.045, 0.01, pan);
      this.haptic(8);
    }

    playSliceNode(nodeIdx = 0, pan = 0) {
      const f = SCALE[Math.min(SCALE.length - 1, 6 + (nodeIdx % 6))];
      this.tone('sine', f, f * 1.16, 0.10, 0.13, 0, pan);
      this.haptic(10);
    }

    playSliceComplete(pan = 0) {
      this.tone('triangle', 587.33, 1174.66, 0.18, 0.15, 0, pan);
      this.tone('sine', 880, 1567.98, 0.22, 0.12, 0.04, pan);
      this.haptic([14, 18, 24]);
    }

    playClutchSave(pan = 0) {
      this.tone('triangle', 440, 880, 0.16, 0.16, 0, pan);
      this.tone('sine', 1174.66, 1318.5, 0.24, 0.13, 0.045, pan);
      this.haptic([16, 20, 28]);
    }

    playPbBreak() {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
        this.tone('triangle', n, n * 1.01, 0.22, 0.12, i * 0.05);
      });
      this.haptic([16, 18, 26]);
    }

    playRushCatch(pan = 0) {
      this.tone('triangle', 587.33, 1174.66, 0.18, 0.16, 0, pan);
      this.tone('sine', 880.0, 1318.5, 0.22, 0.11, 0.04, pan);
      this.haptic([14, 24, 18]);
    }

    playSiegeBreak(pan = 0) {
      const ctx = this.ensure();
      this.tone('sine', 160, 72, 0.22, 0.18, 0, pan);
      this.tone('triangle', 783.99, 1046.5, 0.24, 0.15, 0.02, pan);
      this.tone('sine', 1318.5, 1318.5, 0.22, 0.09, 0.06, pan);
      if (ctx && this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1600, ctx.currentTime);
        bp.Q.setValueAtTime(2.0, ctx.currentTime);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.11, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
        src.connect(bp);
        bp.connect(g);
        this.connectPan(g, pan);
        src.start(ctx.currentTime);
        src.stop(ctx.currentTime + 0.16);
      }
      this.haptic([20, 20, 26]);
    }

    playRoundClear(momentum = 1) {
      const shift = momentum >= 1.7 ? 1.12 : 1.0;
      this.tone('triangle', 523.25 * shift, 523.25 * shift, 0.18, 0.11, 0);
      this.tone('sine', 783.99 * shift, 792 * shift, 0.26, 0.12, 0.05);
    }

    playSoftTap(pan = 0) {
      this.tone('sine', 235, 165, 0.05, 0.032, 0, pan);
    }

    playHoldTick(progress, pan = 0) {
      const f = 320 + progress * 440;
      this.tone('sine', f, f * 1.04, 0.06, 0.055, 0, pan);
    }

    playWrongOrder(pan = 0) {
      this.tone('square', 200, 152, 0.11, 0.075, 0, pan);
      this.haptic(28);
    }

    playDamage() {
      const ctx = this.ensure();
      this.duckMusicOnDamage();
      this.tone('sawtooth', 135, 42, 0.30, 0.22);
      this.tone('sine', 96, 32, 0.32, 0.26);
      if (ctx && this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(980, ctx.currentTime);
        lp.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.2);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.20, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.22);
        src.connect(lp);
        lp.connect(g);
        g.connect(this.compressor);
        src.start(ctx.currentTime);
        src.stop(ctx.currentTime + 0.24);
      }
      this.haptic([45, 35, 65]);
    }

    playTimeout() {
      this.tone('sawtooth', 320, 250, 0.16, 0.10, 0);
      this.tone('sawtooth', 230, 165, 0.22, 0.10, 0.09);
      this.haptic([35, 25, 35]);
    }

    playPulse() {
      const ctx = this.ensure();
      if (ctx && this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.setValueAtTime(3.0, ctx.currentTime);
        bp.frequency.setValueAtTime(200, ctx.currentTime);
        bp.frequency.exponentialRampToValueAtTime(3600, ctx.currentTime + 0.28);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.20, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.36);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.compressor);
        src.start(ctx.currentTime);
        src.stop(ctx.currentTime + 0.38);
      }
      this.tone('sine', 240, 1046.5, 0.30, 0.16, 0);
      this.tone('triangle', 1046.5, 1396.9, 0.38, 0.14, 0.08);
      this.haptic([25, 18, 40]);
    }

    playBonus() {
      [659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
        this.tone('triangle', n, n * 1.02, 0.22, 0.12, i * 0.055);
      });
      this.haptic([18, 18, 22]);
    }

    playTick(urgent = false) {
      this.tone('triangle', urgent ? 880 : 620, urgent ? 950 : 560, 0.045, urgent ? 0.095 : 0.06);
    }

    playBossShift() {
      this.tone('sawtooth', 165, 82, 0.38, 0.12, 0);
      this.tone('triangle', 330, 440, 0.34, 0.10, 0.08);
      this.haptic([40, 30, 40]);
    }

    playStarPop(starIdx) {
      const notes = [659.25, 880.0, 1174.66];
      const f = notes[Math.min(2, starIdx)];
      this.tone('triangle', f, f * 1.03, 0.28, 0.15);
      this.tone('sine', f * 1.5, f * 1.5, 0.22, 0.07);
    }

    playAchievement() {
      [587.33, 880.0, 1174.66].forEach((n, i) => {
        this.tone('triangle', n, n, 0.26, 0.12, i * 0.065);
      });
      this.haptic([16, 20, 24]);
    }

    playRankUp() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((n, i) => {
        this.tone('triangle', n, n * 1.01, 0.36, 0.14, i * 0.07);
      });
      this.haptic([25, 20, 25, 20, 50]);
    }

    playLevelComplete() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
        this.tone('triangle', n, n, 0.34, 0.14, i * 0.08);
      });
      this.haptic([25, 25, 45]);
    }

    playUiClick() {
      this.tone('sine', 540, 620, 0.045, 0.05);
    }

    playWaveIntro(isShift = false) {
      if (isShift) {
        this.tone('triangle', 392.0, 587.33, 0.16, 0.065, 0);
        this.tone('sine', 783.99, 783.99, 0.18, 0.05, 0.05);
      } else {
        this.tone('sine', 440, 587.33, 0.09, 0.042, 0);
      }
    }
  }

  WS.Audio = new AudioEngine();
})();
