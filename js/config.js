/* WHITESPACE v2.3.0 — Central Configuration, Story Chapters, Wave Callouts, Themes & Mechanics */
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

  const THEMES = {
    paper: {
      id: 'paper',
      name: 'Paper',
      desc: 'Crisp Swiss white studio canvas.',
      minXp: 0,
      unlockText: 'Default',
      darkMode: false,
      themeColor: '#FAFAFC',
      bg: '#FAFAFC',
      grid: '#E2E2EC',
      ink: '#0B0B0F',
      inkSoft: '#27272A',
      inkRim: 'rgba(255,255,255,0.18)',
      voidFill: '#0B0B0F',
      voidOutline: '',
      targetFill: '#FFFFFF',
      targetStroke: '#0B0B0F',
      targetText: '#0B0B0F',
      muted: '#71717A',
      cobalt: '#0057FF',
      emerald: '#10B981',
      amber: '#F59E0B',
      crimson: '#EF4444',
      white: '#FFFFFF',
      targetHalo: 'rgba(255,255,255,0.92)',
      floaterStroke: 'rgba(255,255,255,0.95)',
      floaterInk: '#0B0B0F'
    },
    obsidian: {
      id: 'obsidian',
      name: 'Obsidian',
      desc: 'Night-friendly deep charcoal & radiant light.',
      minXp: 0,
      unlockText: 'Default',
      darkMode: true,
      themeColor: '#0D0E14',
      bg: '#14161F',
      grid: '#232738',
      ink: '#F4F4F8',
      inkSoft: '#D4D4DC',
      inkRim: 'rgba(255,255,255,0.22)',
      voidFill: '#030306',
      voidOutline: 'rgba(248,113,113,0.58)',
      targetFill: '#FFFFFF',
      targetStroke: '#4F8CFF',
      targetText: '#0B0B0F',
      muted: '#9CA3AF',
      cobalt: '#4F8CFF',
      emerald: '#34D399',
      amber: '#FBBF24',
      crimson: '#F87171',
      white: '#161822',
      targetHalo: 'rgba(255,255,255,0.22)',
      floaterStroke: 'rgba(13,14,20,0.96)',
      floaterInk: '#F4F4F8'
    },
    parchment: {
      id: 'parchment',
      name: 'Parchment',
      desc: 'Warm archival cream & espresso ink.',
      minXp: 1000,
      unlockText: 'Silver (1,000 XP)',
      darkMode: false,
      themeColor: '#F5EFE6',
      bg: '#F5EFE6',
      grid: '#E0D6C6',
      ink: '#221C16',
      inkSoft: '#4A3F35',
      inkRim: 'rgba(255,252,245,0.22)',
      voidFill: '#1C1713',
      voidOutline: '',
      targetFill: '#FFFDF8',
      targetStroke: '#1C1713',
      targetText: '#1C1713',
      muted: '#7A6E62',
      cobalt: '#1D4ED8',
      emerald: '#0F766E',
      amber: '#D97706',
      crimson: '#DC2626',
      white: '#FFFDF8',
      targetHalo: 'rgba(255,253,248,0.92)',
      floaterStroke: 'rgba(245,239,230,0.96)',
      floaterInk: '#221C16'
    },
    blueprint: {
      id: 'blueprint',
      name: 'Blueprint',
      desc: 'Architectural drafting slate & cyan lines.',
      minXp: 3000,
      unlockText: 'Gold (3,000 XP)',
      darkMode: true,
      themeColor: '#0A1E3D',
      bg: '#0E2447',
      grid: '#1A3A6B',
      ink: '#E6F2FF',
      inkSoft: '#BBD6F2',
      inkRim: 'rgba(186,230,253,0.22)',
      voidFill: '#040B18',
      voidOutline: 'rgba(251,113,133,0.55)',
      targetFill: '#F0F7FF',
      targetStroke: '#38BDF8',
      targetText: '#0A1E3D',
      muted: '#8AB0D9',
      cobalt: '#38BDF8',
      emerald: '#34D399',
      amber: '#FBBF24',
      crimson: '#FB7185',
      white: '#102A52',
      targetHalo: 'rgba(56,189,248,0.24)',
      floaterStroke: 'rgba(10,30,61,0.96)',
      floaterInk: '#E6F2FF'
    }
  };

  const COLORBLIND_OVERRIDES = {
    light: {
      cobalt: '#0072B2',
      emerald: '#009E73',
      amber: '#E69F00',
      crimson: '#D55E00'
    },
    dark: {
      cobalt: '#56B4E9',
      emerald: '#45D9B0',
      amber: '#F0C040',
      crimson: '#FF8A4C'
    }
  };

  const DAILY_MODIFIERS = [
    {
      id: 'pure_focus',
      name: 'PURE FOCUS',
      shortDesc: 'Bullseye Pure Core hits grant 2× points & extra Pulse!',
      badge: '2× PURE',
      pureMult: 2.0,
      grazeMult: 1.0,
      sliceWeight: 18,
      orbitBias: false,
      livesOverride: 0,
      startMomentum: 1.0
    },
    {
      id: 'graze_frenzy',
      name: 'GRAZE FRENZY',
      shortDesc: 'Skim near Void Dots for 2× Graze score & surge charge.',
      badge: '2× GRAZE',
      pureMult: 1.0,
      grazeMult: 2.0,
      sliceWeight: 16,
      orbitBias: false,
      livesOverride: 0,
      startMomentum: 1.0
    },
    {
      id: 'razor_slice',
      name: 'RIBBON CUT',
      shortDesc: 'Heavy Light Slice wave rotation with fluid multi-node paths.',
      badge: 'SLICE+',
      pureMult: 1.0,
      grazeMult: 1.0,
      sliceWeight: 42,
      orbitBias: false,
      livesOverride: 0,
      startMomentum: 1.0
    },
    {
      id: 'glass_cannon',
      name: 'GLASS CANNON',
      shortDesc: '2♥ high stakes, crisp score multiplier — stay razor sharp!',
      badge: '2♥ RISK',
      pureMult: 1.25,
      grazeMult: 1.25,
      sliceWeight: 18,
      orbitBias: false,
      livesOverride: 2,
      startMomentum: 1.25
    },
    {
      id: 'orbit_storm',
      name: 'ORBIT STORM',
      shortDesc: 'Vortex & Orbit guard dots surge around targets all run.',
      badge: 'VORTEX',
      pureMult: 1.0,
      grazeMult: 1.35,
      sliceWeight: 16,
      orbitBias: true,
      livesOverride: 0,
      startMomentum: 1.0
    },
    {
      id: 'overdrive_rush',
      name: 'VELOCITY',
      shortDesc: 'Start at 1.4× Momentum with brisk tempos from Wave 1.',
      badge: '1.4× START',
      pureMult: 1.15,
      grazeMult: 1.0,
      sliceWeight: 20,
      orbitBias: false,
      livesOverride: 0,
      startMomentum: 1.4
    }
  ];

  const MECHANICS_GUIDE = {
    target: {
      id: 'target',
      name: 'White Target',
      shortRule: 'Tap the white ring before its outer timer arc runs out.',
      visual: 'target',
      accent: '#0057FF'
    },
    void: {
      id: 'void',
      name: 'Void Dot',
      shortRule: 'Wait out dashed telegraphs. Never tap a solid black dot (-1 ♥).',
      visual: 'void',
      accent: '#0B0B0F'
    },
    open_space: {
      id: 'open_space',
      name: 'Open White',
      shortRule: 'Tap empty white areas away from dots to burst nearby ink.',
      visual: 'open_space',
      accent: '#10B981'
    },
    drift: {
      id: 'drift',
      name: 'Drifting Ink',
      shortRule: 'Moving black dots leave a faint tail and bounce off walls.',
      visual: 'drift',
      accent: '#0B0B0F'
    },
    chain: {
      id: 'chain',
      name: 'Chain 1→2→3',
      shortRule: 'Tap numbered targets strictly in ascending order.',
      visual: 'chain',
      accent: '#0057FF'
    },
    orbit: {
      id: 'orbit',
      name: 'Orbit Guard',
      shortRule: 'Guard dots circle white targets. Time your tap cleanly inside.',
      visual: 'orbit',
      accent: '#0B0B0F'
    },
    hold: {
      id: 'hold',
      name: 'Hold Anchor',
      shortRule: 'Press and hold your finger inside until the green ring closes.',
      visual: 'hold',
      accent: '#10B981'
    },
    cascade: {
      id: 'cascade',
      name: 'Cascade Relay',
      shortRule: 'Each tap instantly spawns the next node — chain every hop fast.',
      visual: 'cascade',
      accent: '#0057FF'
    },
    rush: {
      id: 'rush',
      name: 'Rush Runner',
      shortRule: 'A fast fleeing light node (»). Chase and tap it before time expires.',
      visual: 'rush',
      accent: '#F59E0B'
    },
    blink: {
      id: 'blink',
      name: 'Blink Target',
      shortRule: 'Starts huge and shrinks fast. Earlier taps earn huge bonus points.',
      visual: 'blink',
      accent: '#0057FF'
    },
    siege: {
      id: 'siege',
      name: 'Siege Ring',
      shortRule: 'Red-tipped dots close around the beacon. Smash center to shatter all!',
      visual: 'siege',
      accent: '#EF4444'
    },
    phantom: {
      id: 'phantom',
      name: 'Phantom Dot',
      shortRule: 'Flickers out and teleports elsewhere. Watch for its new telegraph.',
      visual: 'phantom',
      accent: '#52525B'
    },
    vortex: {
      id: 'vortex',
      name: 'Vortex Dot',
      shortRule: 'Blue-ringed dots spiral inward and out around targets.',
      visual: 'vortex',
      accent: '#0057FF'
    },
    pulse: {
      id: 'pulse',
      name: 'Whiteout Pulse',
      shortRule: 'At 100%, tap the bottom-right button to blast dots & slow time.',
      visual: 'pulse',
      accent: '#0057FF'
    },
    bonus_orb: {
      id: 'bonus_orb',
      name: 'Prism Orb',
      shortRule: 'Optional green-gold gem. Clears nearby ink & restores +1 ♥.',
      visual: 'bonus_orb',
      accent: '#10B981'
    },
    slice: {
      id: 'slice',
      name: 'Light Slice',
      shortRule: 'Swipe smoothly through the lit nodes in one unbroken ribbon.',
      visual: 'slice',
      accent: '#0057FF'
    },
    pure_core: {
      id: 'pure_core',
      name: 'Pure Core',
      shortRule: 'Tap the glowing inner bullseye for +35% bonus score & Pulse.',
      visual: 'pure_core',
      accent: '#F59E0B'
    },
    void_graze: {
      id: 'void_graze',
      name: 'Void Graze',
      shortRule: 'Valid taps or slices skimming a Void Dot spark bonus energy!',
      visual: 'void_graze',
      accent: '#0057FF'
    }
  };

  const CAMPAIGN_LEVELS = [
    {
      level: 1,
      chapter: 'CHAPTER I',
      title: 'AWAKENING',
      subtitle: 'Static & breathing ink. Learn the rhythm of open light.',
      story: 'The canvas awakens in pure silence. A few stray droplets of ink gather — claim the first pockets of light before the screen dims.',
      tip: 'Only solid black dots hurt you. Tapping empty white space is safe during target waves.',
      newMechanics: ['target', 'void', 'open_space', 'pulse'],
      guideMechanics: ['target', 'void', 'open_space', 'pure_core', 'pulse', 'bonus_orb'],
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
      chapter: 'CHAPTER II',
      title: 'SHIFTING VOID',
      subtitle: 'Ink starts drifting. Chain 1→2→3 and catch triple bursts.',
      story: 'The droplets refuse to stay still. Currents sweep across the paper while numbered light nodes call for order.',
      tip: 'Scan for 1 first during Chain waves — tapping out of order shaves off 0.18s.',
      newMechanics: ['drift', 'chain'],
      guideMechanics: ['drift', 'chain', 'void_graze', 'open_space'],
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
      chapter: 'CHAPTER III',
      title: 'ECLIPSE',
      subtitle: 'Orbit guards circle targets. Hold anchors & ride rapid relays.',
      story: 'Shadows begin guarding the brightest nodes in slow orbits. Steady your thumb to anchor the light and ride every relay hop.',
      tip: 'Keep your finger planted smoothly inside Hold Anchors — sliding out lets the ring drain.',
      newMechanics: ['orbit', 'hold', 'cascade'],
      guideMechanics: ['orbit', 'hold', 'cascade'],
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
      chapter: 'CHAPTER IV',
      title: 'PULSE STORM',
      subtitle: 'Light Slice ribbons, fleeing Rush Runners & shrinking Blink nodes.',
      story: 'Sparks break free and dart across the void! Carve fluid Light Slice ribbons, chase Rush Runners & strike Blink nodes early.',
      tip: 'Drag straight through Light Slice nodes from either end — and aim ahead of Rush Runners.',
      newMechanics: ['rush', 'blink', 'slice'],
      guideMechanics: ['slice', 'rush', 'blink', 'cascade'],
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
        { key: 'MULTI', weight: 22 },
        { key: 'OPEN_SPACE', weight: 14 },
        { key: 'CHAIN', weight: 14 },
        { key: 'HOLD', weight: 12 },
        { key: 'CASCADE', weight: 14 },
        { key: 'BLINK', weight: 18 },
        { key: 'RUSH', weight: 20 },
        { key: 'SLICE', weight: 20 }
      ],
      unlockTag: 'Light Slice · Rush · Blink'
    },
    {
      level: 5,
      chapter: 'CHAPTER V',
      title: 'BLACKOUT WAVE',
      subtitle: 'Siege rings close in on white beacons. Smash before ink seals shut.',
      story: 'The void learns to coordinate — forming closing rings around fragile white beacons. Shatter the core to break the siege.',
      tip: 'Tapping the center beacon of a Siege Ring vaporizes every surrounding siege dot at once.',
      newMechanics: ['siege'],
      guideMechanics: ['siege', 'rush', 'blink'],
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
        { key: 'SIEGE', weight: 24 },
        { key: 'SLICE', weight: 14 }
      ],
      unlockTag: 'Siege Rings · 4-Dash'
    },
    {
      level: 6,
      chapter: 'CHAPTER VI',
      title: 'PHANTOM SHIFT',
      subtitle: 'Phantom dots flicker out and jump spots. Trust your peripheral vision.',
      story: 'Halfway through the void, reality blinks. Phantom droplets vanish mid-beat and reappear where your eyes aren’t looking.',
      tip: 'Save your Whiteout Pulse for crowded Phantom + Siege moments when the screen feels tight.',
      newMechanics: ['phantom'],
      guideMechanics: ['phantom', 'siege', 'chain'],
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
        { key: 'SIEGE', weight: 18 },
        { key: 'SLICE', weight: 14 }
      ],
      unlockTag: 'Phantom Dots'
    },
    {
      level: 7,
      chapter: 'CHAPTER VII',
      title: 'GRAVITY WELL',
      subtitle: 'Vortex dots curve around targets. Keep Rush Momentum alive to slice through.',
      story: 'Deep inside the canvas, gravity bends ink into pulsing spirals. Wait for the outer swing before diving in.',
      tip: 'Blue-ringed Vortex dots swing in and out rhythmically — strike cleanly as they expand.',
      newMechanics: ['vortex'],
      guideMechanics: ['vortex', 'phantom', 'siege'],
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
        { key: 'SIEGE', weight: 22 },
        { key: 'SLICE', weight: 14 }
      ],
      unlockTag: 'Vortex Dots'
    },
    {
      level: 8,
      chapter: 'CHAPTER VIII',
      title: 'FRACTURE',
      subtitle: 'Twin Blinks, relentless Splitters, and lightning 5-dot bursts.',
      story: 'Cracks spider across the light. Twin Blink nodes demand both thumbs moving as one before ink splits across the arena.',
      tip: 'Use two thumbs simultaneously during 4–5 dot Blitzes and Twin Blinks!',
      newMechanics: [],
      guideMechanics: ['blink', 'rush', 'vortex', 'siege'],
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
        { key: 'SIEGE', weight: 20 },
        { key: 'SLICE', weight: 16 }
      ],
      unlockTag: '5-Dot Blitz'
    },
    {
      level: 9,
      chapter: 'CHAPTER IX',
      title: 'WHITE HOT',
      subtitle: 'Zero hesitation. Fast telegraphs and an all-mechanic pressure medley.',
      story: 'The threshold burns bright white. Every mechanic strikes back-to-back with razor-thin telegraphs before the final core.',
      tip: 'Chain quick clears to hit 2.0× Overdrive — your score multiplier & Pulse recharge soar.',
      newMechanics: [],
      guideMechanics: ['phantom', 'vortex', 'rush', 'siege'],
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
        { key: 'SIEGE', weight: 22 },
        { key: 'SLICE', weight: 16 }
      ],
      unlockTag: 'Overdrive Gauntlet'
    },
    {
      level: 10,
      chapter: 'CHAPTER X',
      title: 'THE SINGULARITY',
      subtitle: '6-Phase Boss Finale. Survive every shift to crown yourself Radiant.',
      story: 'Every shadow converges into one shifting storm. Six brutal phases stand between you and total clarity over the canvas.',
      tip: 'Every 30 seconds the phase shifts. Grab Prism Orbs to restore hearts & stay calm in Phase VI!',
      newMechanics: [],
      guideMechanics: ['siege', 'rush', 'phantom', 'vortex', 'pulse'],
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
        { key: 'SIEGE', weight: 24 },
        { key: 'SLICE', weight: 16 }
      ],
      bossPhases: [
        { name: 'PHASE I · SWARM', startSec: 0, dotTypes: ['pulse', 'drift', 'splitter'], modes: ['MULTI', 'OPEN_SPACE', 'CASCADE'], speedMult: 1.0 },
        { name: 'PHASE II · ORBIT SIEGE', startSec: 30, dotTypes: ['orbit', 'vortex'], modes: ['SIEGE', 'HOLD', 'MULTI'], speedMult: 1.08 },
        { name: 'PHASE III · INK DELUGE', startSec: 60, dotTypes: ['drift', 'splitter', 'phantom'], modes: ['OPEN_SPACE', 'RUSH', 'BLINK', 'SLICE'], speedMult: 1.14 },
        { name: 'PHASE IV · WARP BLITZ', startSec: 90, dotTypes: ['phantom', 'orbit', 'drift'], modes: ['CHAIN', 'CASCADE', 'RUSH'], speedMult: 1.2 },
        { name: 'PHASE V · GRAVITY COLLAPSE', startSec: 120, dotTypes: ['vortex', 'splitter', 'orbit'], modes: ['SIEGE', 'BLINK', 'MULTI'], speedMult: 1.26 },
        { name: 'PHASE VI · PURE OVERDRIVE', startSec: 150, dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'], modes: ['MULTI', 'RUSH', 'SIEGE', 'BLINK', 'CHAIN', 'SLICE'], speedMult: 1.34 }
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
      modes: ['MULTI', 'OPEN_SPACE', 'CHAIN', 'CASCADE', 'BLINK', 'RUSH', 'SLICE']
    },
    {
      tier: 5, name: 'ECLIPSE', minWave: 36, baseDots: 52, speed: 1.22, telegraph: 0.45, xpMult: 1.65,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom'],
      modes: ['MULTI', 'OPEN_SPACE', 'CHAIN', 'HOLD', 'BLINK', 'RUSH', 'SIEGE', 'SLICE']
    },
    {
      tier: 6, name: 'VORTEX', minWave: 50, baseDots: 64, speed: 1.30, telegraph: 0.42, xpMult: 1.85,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: ['MULTI', 'CHAIN', 'CASCADE', 'BLINK', 'RUSH', 'SIEGE', 'SLICE']
    },
    {
      tier: 7, name: 'SINGULARITY', minWave: 68, baseDots: 76, speed: 1.38, telegraph: 0.39, xpMult: 2.1,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: ['MULTI', 'OPEN_SPACE', 'CHAIN', 'HOLD', 'CASCADE', 'BLINK', 'RUSH', 'SIEGE', 'SLICE']
    },
    {
      tier: 8, name: 'BEYOND', minWave: 90, baseDots: 88, speed: 1.48, telegraph: 0.36, xpMult: 2.4,
      dotTypes: ['drift', 'orbit', 'splitter', 'phantom', 'vortex'],
      modes: ['MULTI', 'OPEN_SPACE', 'CHAIN', 'CASCADE', 'BLINK', 'RUSH', 'SIEGE', 'SLICE']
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
    { id: 'limitless_50', name: 'Void Walker', desc: 'Reach Wave 50 in Limitless mode.', tier: 'mythic', xp: 750, icon: '◈' },
    { id: 'pure_architect', name: 'Pure Architect', desc: 'Land 15 bullseye Pure Core hits in one run.', tier: 'gold', xp: 380, icon: '◉' },
    { id: 'edge_dancer', name: 'Edge Dancer', desc: 'Trigger 25 lifetime Void Dot Grazes.', tier: 'silver', xp: 280, icon: '↯' },
    { id: 'ribbon_weaver', name: 'Ribbon Weaver', desc: 'Complete 15 lifetime Light Slice waves.', tier: 'silver', xp: 280, icon: '〜' },
    { id: 'daily_ritual', name: 'Daily Ritual', desc: 'Finish a Daily Seeded Trial.', tier: 'bronze', xp: 220, icon: '◈' }
  ];

  const WAVE_CALLOUTS = {
    SINGLE: { verb: 'TAP TARGET', sub: 'Aim center for PURE +35%' },
    MULTI: { verb: 'TAP {n} TARGETS', sub: 'Clear every white ring' },
    OPEN_SPACE: { verb: 'TAP {n} EMPTY SPOTS', sub: 'Clear white space away from ink' },
    CHAIN: { verb: 'TAP 1 → {n}', sub: 'Follow the numbers in order' },
    HOLD: { verb: 'PRESS & HOLD', sub: 'Keep finger inside until ring fills' },
    CASCADE: { verb: 'FOLLOW {n} HOPS', sub: 'Each tap spawns the next ring' },
    BLINK: { verb: 'HIT FAST · SHRINKS', sub: 'Strike early for bigger points' },
    RUSH: { verb: 'CATCH RUNNER', sub: 'Tap the fleeing golden spark' },
    SIEGE: { verb: 'SMASH CENTER', sub: 'Shatters the closing ink ring' },
    SLICE: { verb: 'SWIPE THE LINE', sub: 'Drag across all nodes in 1 stroke' }
  };

  WS.CONFIG = {
    APP_VERSION: '2.3.0',
    BUILD_NUMBER: 230,
    GITHUB_REPO: 'mahmoud897/whitespace',
    DB_NAME: 'whitespace_db',
    DB_VERSION: 2,
    LEGACY_SAVE_KEY: 'whitespace_save_v1',
    MIRROR_KEY: 'whitespace_db_mirror_v2',
    MAX_CANVAS_DPR: 2,
    DIFFICULTIES,
    WAVE_CALLOUTS,
    THEMES,
    COLORBLIND_OVERRIDES,
    DAILY_MODIFIERS,
    MECHANICS_GUIDE,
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
