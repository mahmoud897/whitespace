/* WHITESPACE v2.0.0 — Spatial Web Audio Synth + Adaptive Pulse Bed + Haptics */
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

    connectPan(node, pan = 0) {
      if (this.supportsPan && this.ctx && pan !== 0) {
        const panner = this.ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), this.ctx.currentTime);
        node.connect(panner);
        panner.connect(this.compressor);
      } else {
        node.connect(this.compressor);
      }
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
    tickMusic(dt, playing, momentum = 1.0, urgent = false, boss = false) {
      if (!playing || !this.enabled || !this.musicEnabled) {
        this.pulseAccum = 0;
        return;
      }
      const bpm = 96 + (momentum - 1) * 44 + (urgent ? 18 : 0) + (boss ? 10 : 0);
      const stepDur = 60 / bpm / 2; // eighth-note pulse
      this.pulseAccum += dt;
      if (this.pulseAccum < stepDur) return;
      this.pulseAccum -= stepDur;

      const ctx = this.ensure();
      if (!ctx) return;

      const step = this.pulseStep % 16;
      const bar = Math.floor(this.pulseStep / 16) % BASS_ROOTS.length;
      const root = BASS_ROOTS[bar];

      // Subtle heartbeat kick on downbeats
      if (step % 4 === 0) {
        this.tone('sine', 96, 42, 0.14, urgent ? 0.095 : 0.068);
      }
      // Crisp whisper hat when Rush Momentum builds
      if ((momentum >= 1.25 || urgent) && step % 2 === 1 && this.noiseBuffer) {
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
        g.connect(this.compressor);
        src.start(ctx.currentTime);
        src.stop(ctx.currentTime + 0.05);
      }
      // Minimalist bass pulse
      if (step % 2 === 0 && (momentum >= 1.12 || step % 4 === 0)) {
        const freq = step === 6 || step === 14 ? root * 1.5 : root;
        this.tone('triangle', freq, freq, stepDur * 1.35, 0.036);
      }
      // Ethereal glass ping on Overdrive
      if (momentum >= 1.6 && (step === 2 || step === 10)) {
        const note = SCALE[5 + (bar + step) % 6];
        this.tone('sine', note, note, 0.18, 0.024, 0, step === 2 ? -0.35 : 0.35);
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
  }

  WS.Audio = new AudioEngine();
})();
