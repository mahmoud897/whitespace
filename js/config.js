/* WHITESPACE v2.0.0 — Central Configuration & Content Registry */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});

  const DIFFICULTIES = {
    chill: {
      key: 'chill',
      label: 'Chill',
      lives: 5,
      maxLives: 5,
      timerMult: 1.24,
      densityMult: 0.80,
      speedMult: 0.82,
      scoreMult: 0.85,
      xpMult: 0.85
    },
    standard: {
      key: 'standard',
      label: 'Standard',
      lives: 3,
      maxLives: 4,
      timerMult: 1.0,
      densityMult: 1.0,
      speedMult: 1.0,
      scoreMult: 1.0,
      xpMult: 1.0
    },
    insane: {
      key: 'insane',
      label: 'Insane',
      lives: 2,
      maxLives: 3,
      timerMult: 0.84,
      densityMult: 1.18,
      speedMult: 1.20,
      scoreMult: 1.45,
      xpMult: 1.35
    }
  };

  const CAMPAIGN_LEVELS = [
    {
      level: 1,
      title: 'AWAKENING',
      subtitle: 'Static & breathing ink. Learn the rhythm of open light.',
      duration: 60,
      quota: 16,
      star2Score: 3400,
      star3Score: 5600,
      star3MinLives: 3,
      dotStart: 8,
      dotEnd: 28,
      telegraph: 0.62,
      speed: 0.85,
      dotTypes: ['static', 'pulse'],
      modes: [
        { key: 'SINGLE', weight: 38 },
        { key: 'MULTI', weight: 34 },
        { key: 'OPEN_SPACE', weight: 28 }
      ],
      unlockTag: 'Basics · Open Space'
    },
    {
      level: 2,
      title: 'SHIFTING VOID',
      subtitle: 'Ink starts drifting. Chain 1→2→3 and catch triple bursts.',
      duration: 120,
      quota: 34,
      star2Score: 9000,
      star3Score: 14800,
      star3MinLives: 3,
      dotStart: 20,
      dotEnd: 44,
      telegraph: 0.56,
      speed: 0.96,
      dotTypes: ['static', 'pulse', 'drift'],
      modes: [
        { key: 'SINGLE', weight: 12 },
        { key: 'MULTI', weight: 36 },
        { key: 'OPEN_SPACE', weight: 24 },
        { key: 'CHAIN', weight: 28 }
      ],
      unlockTag: 'Drifters · Chain'
    },
    {
      level: 3,
      title: 'ECLIPSE',
      subtitle: 'Orbit guards circle targets. Hold anchors & ride rapid relays.',
      duration: 120,
      quota: 36,
      star2Score: 11800,
      star3Score: 18500,
      star3MinLives: 2,
      dotStart: 26,
      dotEnd: 52,
      telegraph: 0.52,
      speed: 1.04,
      dotTypes: ['static', 'pulse', 'drift', 'orbit', 'splitter'],
      modes: [
        { key: 'MULTI', weight: 28 },
        { key: 'OPEN_SPACE', weight: 18 },
        { key: 'CHAIN', weight: 18 },
        { key: 'HOLD', weight: 18 },
        { key: 'CASCADE', weight: 18 }
      ],
      unlockTag: 'Orbits · Hold · Relay'
    },
    {
      level: 4,
      title: 'PULSE STORM',
      subtitle: 'Fleeing Rush Runners and shrinking Blink nodes test your thumb speed.',
      duration: 135,
      quota: 42,
      star2Score: 15200,
      star3Score: 23800,
      star3MinLives: 2,
      dotStart: 32,
      dotEnd: 58,
      telegraph: 0.49,
      speed: 1.10,
      dotTypes: ['pulse', 'drift', 'orbit', 'splitter'],
      modes: [
        { key: 'MULTI', weight: 24 },
        { key: 'OPEN_SPACE', weight: 16 },
        { key: 'CHAIN', weight: 14 },
        { key: 'HOLD', weight: 12 },
        { key: 'CASCADE', weight: 14 },
        { key: 'BLINK', weight: 18 },
        { key: 'RUSH', weight: 22 }
      ],
      unlockTag: 'Rush Runner · Blink'
    },
    {
      level: 5,
      title: 'BLACKOUT WAVE',
      subtitle: 'Siege rings close in on white beacons. Smash before ink seals shut.',
      duration: 135,
      quota: 44,
      star2Score: 18000,
      star3Score: 27800,
      star3MinLives: 2,
      dotStart: 36,
      dotEnd: 64,
      telegraph: 0.47,
      speed: 1.15,
      dotTypes: ['pulse', 'drift', 'orbit', 'splitter'],
      modes: [
        { key: 'MULTI', weight: 24 },
        { key: 'OPEN_SPACE', weight: 18 },
        { key: 'CHAIN', weight: 12 },
        { key: 'CASCADE', weight: 14 },
        { key: 'BLINK', weight: 14 },
        { key: 'RUSH', weight: 18 },
        { key: 'SIEGE', weight: 24 }
      ],
      unlockTag: 'Siege Rings · 4-Dash'
    },
    {
      level: 6,
      title: 'PHANTOM SHIFT',
      subtitle: 'Phantom dots flicker out and jump spots. Trust your peripheral vision.',
      duration: 150,
      quota: 50,
      star2Score: 22500,
      star3Score: 34200,
      star3MinLives: 2,
      dotStart: 40,
      dotEnd: 68,
      telegraph: 0.45,
      speed: 1.20,
      dotTypes: ['pulse', 'drift', 'orbit', 'splitter', 'phantom'],
      modes: [
        { key: 'MULTI', weight: 22 },
        { key: 'OPEN_SPACE', weight: 14 },
        { key: 'CHAIN', weight: 18 },
        { key: 'HOLD', weight: 10 },
        { key: 'CASCADE', weight: 16 },
        { key: 'BLINK', weight: 14 },
        { key: 'RUSH', weight: 18 },
        { key: 'SIEGE', weight: 18 }
      ],
      unlockTag: 'Phantom Blink-Dots'
    },
    {
      level: 7,
      title: 'GRAVITY WELL',
      subtitle: 'Vortex dots curve around targets. Keep Rush Momentum alive to slice through.',
      duration: 150,
      quota: 52,
      star2Score: 26800,
      star3Score: 40500,
      star3MinLives: 2,
      dotStart: 44,
      dotEnd: 74,
      telegraph: 0.43,
      speed: 1.26,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: [
        { key: 'MULTI', weight: 20 },
        { key: 'OPEN_SPACE', weight: 14 },
        { key: 'CHAIN', weight: 14 },
        { key: 'HOLD', weight: 10 },
        { key: 'CASCADE', weight: 16 },
        { key: 'BLINK', weight: 16 },
        { key: 'RUSH', weight: 22 },
        { key: 'SIEGE', weight: 22 }
      ],
      unlockTag: 'Vortex Dots'
    },
    {
      level: 8,
      title: 'FRACTURE',
      subtitle: 'Twin Blinks, relentless Splitters, and lightning 5-dot bursts.',
      duration: 165,
      quota: 58,
      star2Score: 32800,
      star3Score: 48800,
      star3MinLives: 2,
      dotStart: 48,
      dotEnd: 80,
      telegraph: 0.41,
      speed: 1.32,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: [
        { key: 'MULTI', weight: 24 },
        { key: 'OPEN_SPACE', weight: 14 },
        { key: 'CHAIN', weight: 14 },
        { key: 'HOLD', weight: 8 },
        { key: 'CASCADE', weight: 16 },
        { key: 'BLINK', weight: 20 },
        { key: 'RUSH', weight: 20 },
        { key: 'SIEGE', weight: 20 }
      ],
      unlockTag: '5-Dot Blitz'
    },
    {
      level: 9,
      title: 'WHITE HOT',
      subtitle: 'Zero hesitation. Fast telegraphs and an all-mechanic pressure medley.',
      duration: 165,
      quota: 60,
      star2Score: 38500,
      star3Score: 57500,
      star3MinLives: 2,
      dotStart: 54,
      dotEnd: 86,
      telegraph: 0.39,
      speed: 1.38,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: [
        { key: 'MULTI', weight: 22 },
        { key: 'OPEN_SPACE', weight: 14 },
        { key: 'CHAIN', weight: 14 },
        { key: 'HOLD', weight: 10 },
        { key: 'CASCADE', weight: 18 },
        { key: 'BLINK', weight: 18 },
        { key: 'RUSH', weight: 22 },
        { key: 'SIEGE', weight: 22 }
      ],
      unlockTag: 'Overdrive Gauntlet'
    },
    {
      level: 10,
      title: 'THE SINGULARITY',
      subtitle: '6-Phase Boss Finale. Survive every shift to crown yourself Radiant.',
      duration: 180,
      quota: 66,
      star2Score: 46500,
      star3Score: 69000,
      star3MinLives: 2,
      dotStart: 56,
      dotEnd: 92,
      telegraph: 0.37,
      speed: 1.44,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: [
        { key: 'MULTI', weight: 22 },
        { key: 'OPEN_SPACE', weight: 14 },
        { key: 'CHAIN', weight: 14 },
        { key: 'HOLD', weight: 10 },
        { key: 'CASCADE', weight: 16 },
        { key: 'BLINK', weight: 18 },
        { key: 'RUSH', weight: 22 },
        { key: 'SIEGE', weight: 24 }
      ],
      bossPhases: [
        { name: 'PHASE I · SWARM', startSec: 0, dotTypes: ['pulse', 'drift', 'splitter'], modes: ['MULTI', 'OPEN_SPACE', 'CASCADE'], speedMult: 1.0 },
        { name: 'PHASE II · ORBIT SIEGE', startSec: 30, dotTypes: ['orbit', 'vortex'], modes: ['SIEGE', 'HOLD', 'MULTI'], speedMult: 1.08 },
        { name: 'PHASE III · INK DELUGE', startSec: 60, dotTypes: ['drift', 'splitter', 'phantom'], modes: ['OPEN_SPACE', 'RUSH', 'BLINK'], speedMult: 1.14 },
        { name: 'PHASE IV · WARP BLITZ', startSec: 90, dotTypes: ['phantom', 'orbit', 'drift'], modes: ['CHAIN', 'CASCADE', 'RUSH'], speedMult: 1.2 },
        { name: 'PHASE V · GRAVITY COLLAPSE', startSec: 120, dotTypes: ['vortex', 'splitter', 'orbit'], modes: ['SIEGE', 'BLINK', 'MULTI'], speedMult: 1.26 },
        { name: 'PHASE VI · PURE OVERDRIVE', startSec: 150, dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'], modes: ['MULTI', 'RUSH', 'SIEGE', 'BLINK', 'CHAIN'], speedMult: 1.34 }
      ],
      unlockTag: 'Boss Finale · 6 Phases'
    }
  ];

  const LIMITLESS_TIERS = [
    {
      tier: 1, name: 'CALM', minWave: 1, baseDots: 10, speed: 0.85, telegraph: 0.62, xpMult: 1.0,
      dotTypes: ['static', 'pulse'],
      modes: ['SINGLE', 'MULTI', 'OPEN_SPACE']
    },
    {
      tier: 2, name: 'AWAKENED', minWave: 6, baseDots: 20, speed: 0.96, telegraph: 0.56, xpMult: 1.15,
      dotTypes: ['static', 'pulse', 'drift'],
      modes: ['SINGLE', 'MULTI', 'OPEN_SPACE', 'CHAIN']
    },
    {
      tier: 3, name: 'DRIFT', minWave: 14, baseDots: 30, speed: 1.05, telegraph: 0.52, xpMult: 1.3,
      dotTypes: ['pulse', 'drift', 'orbit'],
      modes: ['MULTI', 'OPEN_SPACE', 'CHAIN', 'HOLD', 'CASCADE']
    },
    {
      tier: 4, name: 'SWARM', minWave: 24, baseDots: 40, speed: 1.14, telegraph: 0.48, xpMult: 1.45,
      dotTypes: ['pulse', 'drift', 'orbit', 'splitter'],
      modes: ['MULTI', 'OPEN_SPACE', 'CHAIN', 'CASCADE', 'BLINK', 'RUSH']
    },
    {
      tier: 5, name: 'ECLIPSE', minWave: 36, baseDots: 52, speed: 1.22, telegraph: 0.45, xpMult: 1.65,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom'],
      modes: ['MULTI', 'OPEN_SPACE', 'CHAIN', 'HOLD', 'BLINK', 'RUSH', 'SIEGE']
    },
    {
      tier: 6, name: 'VORTEX', minWave: 50, baseDots: 64, speed: 1.30, telegraph: 0.42, xpMult: 1.85,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: ['MULTI', 'CHAIN', 'CASCADE', 'BLINK', 'RUSH', 'SIEGE']
    },
    {
      tier: 7, name: 'SINGULARITY', minWave: 68, baseDots: 76, speed: 1.38, telegraph: 0.39, xpMult: 2.1,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: ['MULTI', 'OPEN_SPACE', 'CHAIN', 'HOLD', 'CASCADE', 'BLINK', 'RUSH', 'SIEGE']
    },
    {
      tier: 8, name: 'BEYOND', minWave: 90, baseDots: 88, speed: 1.48, telegraph: 0.36, xpMult: 2.4,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: ['MULTI', 'OPEN_SPACE', 'CHAIN', 'CASCADE', 'BLINK', 'RUSH', 'SIEGE']
    }
  ];

  const RANKS = [
    { id: 'bronze', name: 'BRONZE', title: 'Spark Seeker', minXp: 0, color: '#B45309', bg: 'rgba(180, 83, 9, 0.12)', accent: '#D97706' },
    { id: 'silver', name: 'SILVER', title: 'Light Runner', minXp: 1000, color: '#475569', bg: 'rgba(100, 116, 139, 0.14)', accent: '#64748B' },
    { id: 'gold', name: 'GOLD', title: 'Void Breaker', minXp: 3000, color: '#B45309', bg: 'rgba(245, 158, 11, 0.16)', accent: '#F59E0B' },
    { id: 'platinum', name: 'PLATINUM', title: 'Pulse Tactician', minXp: 6500, color: '#0369A1', bg: 'rgba(14, 165, 233, 0.14)', accent: '#0EA5E9' },
    { id: 'diamond', name: 'DIAMOND', title: 'Prism Weaver', minXp: 12000, color: '#0057FF', bg: 'rgba(0, 87, 255, 0.13)', accent: '#2563EB' },
    { id: 'obsidian', name: 'OBSIDIAN', title: 'Eclipse Master', minXp: 20000, color: '#0A0A0F', bg: 'rgba(10, 10, 15, 0.11)', accent: '#3F3F46' },
    { id: 'radiant', name: 'RADIANT', title: 'White Sovereign', minXp: 32000, color: '#047857', bg: 'rgba(16, 185, 129, 0.16)', accent: '#10B981' }
  ];

  const ACHIEVEMENTS = [
    { id: 'first_light', name: 'First Light', desc: 'Clear Campaign Level 1.', tier: 'bronze', xp: 150, icon: '☀' },
    { id: 'bronze_role', name: 'Bronze Role', desc: 'Begin your climb and play a full run.', tier: 'bronze', xp: 100, icon: '🥉' },
    { id: 'silver_role', name: 'Silver Role', desc: 'Reach the Silver Rank (1,000 XP).', tier: 'silver', xp: 200, icon: '🥈' },
    { id: 'golden_role', name: 'Golden Role', desc: 'Reach the Gold Rank (3,000 XP).', tier: 'gold', xp: 350, icon: '🥇' },
    { id: 'diamond_role', name: 'Diamond Role', desc: 'Reach the Diamond Rank (12,000 XP).', tier: 'mythic', xp: 600, icon: '💎' },
    { id: 'radiant_crown', name: 'Radiant Crown', desc: 'Reach the Radiant Rank (32,000 XP).', tier: 'mythic', xp: 1000, icon: '👑' },
    { id: 'sharpshooter', name: 'Sharpshooter', desc: 'Finish any level with 95%+ accuracy.', tier: 'silver', xp: 220, icon: '◎' },
    { id: 'untouched', name: 'Untouched', desc: 'Clear a Campaign level without losing a heart.', tier: 'gold', xp: 350, icon: '♡' },
    { id: 'lightning_reflex', name: 'Lightning Reflex', desc: 'Land a valid tap in under 0.25s.', tier: 'silver', xp: 240, icon: '⚡' },
    { id: 'rush_overdrive', name: 'Overdrive', desc: 'Hit 2.0× Rush Momentum during play.', tier: 'silver', xp: 220, icon: '»' },
    { id: 'combo_25', name: 'Unstoppable Flow', desc: 'Build a 25× consecutive hit streak.', tier: 'gold', xp: 320, icon: '🔥' },
    { id: 'siege_breaker', name: 'Siege Breaker', desc: 'Shatter 10 Siege closing rings.', tier: 'silver', xp: 240, icon: '⊕' },
    { id: 'runner_hunter', name: 'Runner Hunter', desc: 'Catch 15 fleeing Rush Runners.', tier: 'silver', xp: 240, icon: '➤' },
    { id: 'pulse_master', name: 'Whiteout Master', desc: 'Clear 8+ void dots with one Pulse.', tier: 'bronze', xp: 180, icon: '✦' },
    { id: 'halfway_there', name: 'Halfway Hero', desc: 'Clear Campaign Level 5 (Blackout Wave).', tier: 'gold', xp: 400, icon: 'Ⅴ' },
    { id: 'singularity_slayer', name: 'Singularity Slayer', desc: 'Defeat Level 10 — The Singularity.', tier: 'mythic', xp: 900, icon: '∞' },
    { id: 'star_collector', name: 'Constellation', desc: 'Earn 15+ total Campaign stars.', tier: 'gold', xp: 400, icon: '★' },
    { id: 'perfectionist', name: 'Pure White', desc: 'Earn all 30/30 Campaign stars.', tier: 'mythic', xp: 1200, icon: '✧' },
    { id: 'limitless_25', name: 'Endless Runner', desc: 'Reach Wave 25 in Limitless mode.', tier: 'gold', xp: 360, icon: '∞' },
    { id: 'limitless_50', name: 'Void Walker', desc: 'Reach Wave 50 in Limitless mode.', tier: 'mythic', xp: 750, icon: '◈' }
  ];

  // Ensure exact unique IDs & expose registry
  WS.CONFIG = {
    APP_VERSION: '2.0.0',
    BUILD_NUMBER: 200,
    GITHUB_REPO: 'mahmoud897/whitespace',
    DB_NAME: 'whitespace_db',
    DB_VERSION: 2,
    LEGACY_SAVE_KEY: 'whitespace_save_v1',
    MIRROR_KEY: 'whitespace_db_mirror_v2',
    MAX_CANVAS_DPR: 2,
    DIFFICULTIES,
    CAMPAIGN_LEVELS,
    LIMITLESS_TIERS,
    RANKS,
    ACHIEVEMENTS,
    TOTAL_STARS: CAMPAIGN_LEVELS.length * 3,
    HEART_SVG: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    STAR_SVG: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.92 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.08-1.01L12 2z"/></svg>',
    COLORS: {
      bg: '#FAFAFC',
      grid: '#E8E8EE',
      ink: '#0B0B0F',
      inkSoft: '#27272A',
      muted: '#71717A',
      cobalt: '#0057FF',
      emerald: '#10B981',
      amber: '#F59E0B',
      crimson: '#EF4444',
      white: '#FFFFFF'
    }
  };
})();
