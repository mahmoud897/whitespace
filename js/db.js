/* WHITESPACE v2.2.0 — Versioned IndexedDB Store + localStorage Mirror + Backup */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});
  const CFG = WS.CONFIG;

  let idb = null;
  let state = null;
  const listeners = new Set();

  function defaultProfile() {
    return {
      id: 'player',
      xp: 0,
      playerLevel: 1,
      rankId: 'bronze',
      bestScore: 0,
      bestReactionMs: 0,
      highestLevelUnlocked: 1,
      totalRuns: 0,
      totalWavesCleared: 0,
      totalDotsPurged: 0,
      totalSiegeBreaks: 0,
      totalRunnerCatches: 0,
      totalPureHits: 0,
      totalGrazes: 0,
      totalSlices: 0,
      totalPlaySeconds: 0,
      maxPulseClear: 0,
      maxComboEver: 0,
      dailyStreak: 0,
      lastDailyDate: '',
      dailyBestDate: '',
      dailyBestScore: 0,
      dailyBestWaves: 0,
      dailyPaceSplits: [],
      settings: {
        soundEnabled: true,
        musicEnabled: true,
        shakeEnabled: true,
        hapticsEnabled: true,
        showBriefings: true,
        difficulty: 'standard',
        theme: 'paper',
        colorblindMode: false,
        pulseHand: 'right',
        updateUrl: ''
      }
    };
  }

  function defaultLevelRecord(lvl) {
    return {
      level: lvl,
      unlocked: lvl === 1,
      cleared: false,
      stars: 0,
      bestGrade: '',
      bestScore: 0,
      bestAccuracy: 0,
      bestTimeLeft: 0,
      bestCombo: 0,
      bestPaceSplits: [],
      attempts: 0,
      clears: 0,
      lastPlayedAt: null
    };
  }

  function defaultLimitless() {
    return {
      id: 'best',
      bestWave: 0,
      bestScore: 0,
      bestTimeSec: 0,
      bestTier: 1,
      bestCombo: 0,
      bestPaceSplits: [],
      totalRuns: 0,
      lastPlayedAt: null
    };
  }

  function createEmptySnapshot() {
    const levels = {};
    for (let i = 0; i < CFG.CAMPAIGN_LEVELS.length; i++) {
      const n = CFG.CAMPAIGN_LEVELS[i].level;
      levels[n] = defaultLevelRecord(n);
    }
    const achievements = {};
    for (let i = 0; i < CFG.ACHIEVEMENTS.length; i++) {
      const a = CFG.ACHIEVEMENTS[i];
      achievements[a.id] = { id: a.id, unlocked: false, unlockedAt: null };
    }
    return {
      profile: defaultProfile(),
      levels,
      limitless: defaultLimitless(),
      achievements,
      history: []
    };
  }

  function mergeSnapshot(base, incoming) {
    if (!incoming || typeof incoming !== 'object') return base;
    if (incoming.profile) {
      const s = Object.assign({}, base.profile.settings, incoming.profile.settings || {});
      base.profile = Object.assign({}, base.profile, incoming.profile, { settings: s });
      base.profile.id = 'player';
    }
    if (incoming.levels && typeof incoming.levels === 'object') {
      const vals = Array.isArray(incoming.levels) ? incoming.levels : Object.values(incoming.levels);
      for (let i = 0; i < vals.length; i++) {
        const rec = vals[i];
        if (!rec || !rec.level || !base.levels[rec.level]) continue;
        base.levels[rec.level] = Object.assign({}, base.levels[rec.level], rec);
      }
    }
    if (incoming.limitless && typeof incoming.limitless === 'object') {
      base.limitless = Object.assign({}, base.limitless, incoming.limitless, { id: 'best' });
    }
    if (incoming.achievements && typeof incoming.achievements === 'object') {
      const vals = Array.isArray(incoming.achievements) ? incoming.achievements : Object.values(incoming.achievements);
      for (let i = 0; i < vals.length; i++) {
        const rec = vals[i];
        if (!rec || !rec.id || !base.achievements[rec.id]) continue;
        base.achievements[rec.id] = Object.assign({}, base.achievements[rec.id], rec);
      }
    }
    if (Array.isArray(incoming.history)) {
      base.history = incoming.history.slice(0, 40);
    }
    return base;
  }

  function writeMirror() {
    try {
      window.localStorage.setItem(CFG.MIRROR_KEY, JSON.stringify({
        schemaVersion: CFG.DB_VERSION,
        appVersion: CFG.APP_VERSION,
        savedAt: new Date().toISOString(),
        data: state
      }));
    } catch (_) {
      /* Storage full or blocked */
    }
  }

  function readMirror() {
    try {
      const raw = window.localStorage.getItem(CFG.MIRROR_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.data ? parsed.data : null;
    } catch (_) {
      return null;
    }
  }

  function migrateLegacyV1(snap) {
    try {
      const raw = window.localStorage.getItem(CFG.LEGACY_SAVE_KEY);
      if (!raw) return false;
      const old = JSON.parse(raw);
      let changed = false;
      if (old.bestScore && old.bestScore > snap.profile.bestScore) {
        snap.profile.bestScore = Number(old.bestScore) || 0;
        changed = true;
      }
      if (old.bestReactionMs && (snap.profile.bestReactionMs === 0 || old.bestReactionMs < snap.profile.bestReactionMs)) {
        snap.profile.bestReactionMs = Number(old.bestReactionMs) || 0;
        changed = true;
      }
      if (old.bestLevel && Number(old.bestLevel) > 1) {
        const maxLvl = Math.min(CFG.CAMPAIGN_LEVELS.length, Number(old.bestLevel));
        if (maxLvl > snap.profile.highestLevelUnlocked) {
          snap.profile.highestLevelUnlocked = maxLvl;
          changed = true;
        }
        for (let l = 1; l <= maxLvl; l++) {
          if (snap.levels[l]) snap.levels[l].unlocked = true;
        }
      }
      if (typeof old.soundEnabled === 'boolean') snap.profile.settings.soundEnabled = old.soundEnabled;
      if (typeof old.shakeEnabled === 'boolean') snap.profile.settings.shakeEnabled = old.shakeEnabled;
      if (old.difficulty && CFG.DIFFICULTIES[old.difficulty]) snap.profile.settings.difficulty = old.difficulty;
      return changed;
    } catch (_) {
      return false;
    }
  }

  function openIndexedDB() {
    return new Promise((resolve) => {
      if (typeof window.indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      try {
        const req = window.indexedDB.open(CFG.DB_NAME, CFG.DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const db = ev.target.result;
          if (!db.objectStoreNames.contains('profile')) db.createObjectStore('profile', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('levels')) db.createObjectStore('levels', { keyPath: 'level' });
          if (!db.objectStoreNames.contains('limitless')) db.createObjectStore('limitless', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('achievements')) db.createObjectStore('achievements', { keyPath: 'id' });
          if (!db.objectStoreNames.contains('history')) db.createObjectStore('history', { keyPath: 'id', autoIncrement: true });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function readAllFromStore(storeName) {
    return new Promise((resolve) => {
      if (!idb) return resolve([]);
      try {
        const tx = idb.transaction(storeName, 'readonly');
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      } catch (_) {
        resolve([]);
      }
    });
  }

  function putInStore(storeName, value) {
    return new Promise((resolve) => {
      if (!idb) return resolve(false);
      try {
        const tx = idb.transaction(storeName, 'readwrite');
        tx.objectStore(storeName).put(value);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  function clearAndWriteAllStores() {
    return new Promise((resolve) => {
      if (!idb) return resolve(false);
      try {
        const storeNames = ['profile', 'levels', 'limitless', 'achievements', 'history'];
        const tx = idb.transaction(storeNames, 'readwrite');
        storeNames.forEach((n) => tx.objectStore(n).clear());
        tx.objectStore('profile').put(state.profile);
        Object.values(state.levels).forEach((l) => tx.objectStore('levels').put(l));
        tx.objectStore('limitless').put(state.limitless);
        Object.values(state.achievements).forEach((a) => tx.objectStore('achievements').put(a));
        state.history.slice(0, 40).forEach((h, idx) => {
          const entry = Object.assign({}, h, { id: idx + 1 });
          tx.objectStore('history').put(entry);
        });
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch (_) {
        resolve(false);
      }
    });
  }

  function notify() {
    listeners.forEach((fn) => {
      try { fn(state); } catch (_) {}
    });
  }

  async function init() {
    state = createEmptySnapshot();
    const mirror = readMirror();
    if (mirror) mergeSnapshot(state, mirror);

    idb = await openIndexedDB();
    if (idb) {
      const [profiles, levels, limitlessRows, achRows, histRows] = await Promise.all([
        readAllFromStore('profile'),
        readAllFromStore('levels'),
        readAllFromStore('limitless'),
        readAllFromStore('achievements'),
        readAllFromStore('history')
      ]);

      const dbSnap = {};
      if (profiles.length > 0) dbSnap.profile = profiles[0];
      if (levels.length > 0) dbSnap.levels = levels;
      if (limitlessRows.length > 0) dbSnap.limitless = limitlessRows[0];
      if (achRows.length > 0) dbSnap.achievements = achRows;
      if (histRows.length > 0) {
        dbSnap.history = histRows.sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 40);
      }
      mergeSnapshot(state, dbSnap);
    }

    // Seamless one-time migration from v1 save
    migrateLegacyV1(state);

    // Ensure Level 1 is always unlocked & sync unlocked flags with highestLevelUnlocked
    state.levels[1].unlocked = true;
    for (let l = 1; l <= state.profile.highestLevelUnlocked; l++) {
      if (state.levels[l]) state.levels[l].unlocked = true;
    }

    writeMirror();
    if (idb) {
      await clearAndWriteAllStores();
    }
    notify();
    return state;
  }

  function getSnapshot() {
    if (!state) {
      state = createEmptySnapshot();
      const mirror = readMirror();
      if (mirror) mergeSnapshot(state, mirror);
    }
    return state;
  }

  function getTotalStars() {
    const snap = getSnapshot();
    let total = 0;
    Object.values(snap.levels).forEach((l) => { total += l.stars || 0; });
    return total;
  }

  function getUnlockedAchievementsCount() {
    const snap = getSnapshot();
    let total = 0;
    Object.values(snap.achievements).forEach((a) => { if (a.unlocked) total++; });
    return total;
  }

  async function saveProfile(patch = {}) {
    const snap = getSnapshot();
    if (patch.settings) {
      snap.profile.settings = Object.assign({}, snap.profile.settings, patch.settings);
      const copy = Object.assign({}, patch);
      delete copy.settings;
      Object.assign(snap.profile, copy);
    } else {
      Object.assign(snap.profile, patch);
    }
    snap.profile.id = 'player';
    writeMirror();
    await putInStore('profile', snap.profile);
    notify();
    return snap.profile;
  }

  async function saveLevelResult(levelNum, result) {
    const snap = getSnapshot();
    const rec = snap.levels[levelNum];
    if (!rec) return null;

    rec.attempts = (rec.attempts || 0) + 1;
    rec.lastPlayedAt = new Date().toISOString();
    rec.unlocked = true;

    if (result.cleared) {
      rec.cleared = true;
      rec.clears = (rec.clears || 0) + 1;
      const nextNum = levelNum + 1;
      if (snap.levels[nextNum]) {
        snap.levels[nextNum].unlocked = true;
        if (nextNum > snap.profile.highestLevelUnlocked) {
          snap.profile.highestLevelUnlocked = nextNum;
        }
      }
    }

    const prevBestScore = rec.bestScore || 0;
    if ((result.stars || 0) > (rec.stars || 0)) rec.stars = result.stars;
    if ((result.score || 0) > prevBestScore) rec.bestScore = Math.floor(result.score);
    if ((result.accuracy || 0) > (rec.bestAccuracy || 0)) rec.bestAccuracy = Math.round(result.accuracy);
    if ((result.timeLeft || 0) > (rec.bestTimeLeft || 0)) rec.bestTimeLeft = Math.round(result.timeLeft * 10) / 10;
    if ((result.maxCombo || 0) > (rec.bestCombo || 0)) rec.bestCombo = result.maxCombo;
    if (Array.isArray(result.paceSplits) && result.paceSplits.length > 0 && ((result.score || 0) >= prevBestScore || !Array.isArray(rec.bestPaceSplits) || rec.bestPaceSplits.length === 0)) {
      rec.bestPaceSplits = result.paceSplits.slice();
    }

    const gradeOrder = { '': 0, C: 1, B: 2, A: 3, S: 4 };
    if ((gradeOrder[result.grade || ''] || 0) > (gradeOrder[rec.bestGrade || ''] || 0)) {
      rec.bestGrade = result.grade;
    }

    writeMirror();
    await putInStore('levels', rec);
    if (result.cleared && snap.levels[levelNum + 1]) {
      await putInStore('levels', snap.levels[levelNum + 1]);
    }
    await putInStore('profile', snap.profile);
    notify();
    return rec;
  }

  async function saveLimitlessResult(result) {
    const snap = getSnapshot();
    const l = snap.limitless;
    l.totalRuns = (l.totalRuns || 0) + 1;
    l.lastPlayedAt = new Date().toISOString();
    let newRecord = false;
    const prevBestScore = l.bestScore || 0;
    if ((result.wave || 0) > (l.bestWave || 0)) { l.bestWave = result.wave; newRecord = true; }
    if ((result.score || 0) > prevBestScore) { l.bestScore = Math.floor(result.score); newRecord = true; }
    if ((result.timeSec || 0) > (l.bestTimeSec || 0)) l.bestTimeSec = Math.round(result.timeSec);
    if ((result.tier || 1) > (l.bestTier || 1)) l.bestTier = result.tier;
    if ((result.maxCombo || 0) > (l.bestCombo || 0)) l.bestCombo = result.maxCombo;
    if (Array.isArray(result.paceSplits) && result.paceSplits.length > 0 && ((result.score || 0) >= prevBestScore || !Array.isArray(l.bestPaceSplits) || l.bestPaceSplits.length === 0)) {
      l.bestPaceSplits = result.paceSplits.slice();
    }

    writeMirror();
    await putInStore('limitless', l);
    notify();
    return { limitless: l, newRecord };
  }

  function getYesterdayKey(dateKey) {
    const m = String(dateKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return '';
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  async function saveDailyResult(dateKey, result) {
    const snap = getSnapshot();
    const p = snap.profile;
    const firstDailyToday = p.lastDailyDate !== dateKey;
    const yesterday = getYesterdayKey(dateKey);

    if (p.lastDailyDate === yesterday) {
      p.dailyStreak = (p.dailyStreak || 0) + 1;
    } else if (p.lastDailyDate === dateKey) {
      p.dailyStreak = Math.max(1, p.dailyStreak || 1);
    } else {
      p.dailyStreak = 1;
    }
    p.lastDailyDate = dateKey;

    const scoreVal = Math.floor(result.score || 0);
    const sameDay = p.dailyBestDate === dateKey;
    const isNewDailyBest = !sameDay || scoreVal > (p.dailyBestScore || 0);
    if (isNewDailyBest) {
      p.dailyBestDate = dateKey;
      p.dailyBestScore = scoreVal;
      p.dailyBestWaves = Math.max(sameDay ? (p.dailyBestWaves || 0) : 0, result.wavesCleared || 0);
      if (Array.isArray(result.paceSplits) && result.paceSplits.length > 0) {
        p.dailyPaceSplits = result.paceSplits.slice();
      } else if (!sameDay) {
        p.dailyPaceSplits = [];
      }
    }

    writeMirror();
    await putInStore('profile', p);
    notify();
    return { isNewDailyBest, firstDailyToday, streak: p.dailyStreak };
  }

  async function unlockAchievement(id) {
    const snap = getSnapshot();
    const rec = snap.achievements[id];
    if (!rec || rec.unlocked) return false;
    rec.unlocked = true;
    rec.unlockedAt = new Date().toISOString();
    writeMirror();
    await putInStore('achievements', rec);
    notify();
    return true;
  }

  async function recordRunHistory(entry) {
    const snap = getSnapshot();
    const row = Object.assign({ ts: Date.now() }, entry);
    snap.history.unshift(row);
    if (snap.history.length > 40) snap.history.length = 40;
    writeMirror();
    if (idb) {
      await putInStore('history', Object.assign({}, row, { id: row.ts }));
    }
    return row;
  }

  function exportBackupJson() {
    const snap = getSnapshot();
    return JSON.stringify({
      format: 'whitespace-backup',
      schemaVersion: CFG.DB_VERSION,
      appVersion: CFG.APP_VERSION,
      exportedAt: new Date().toISOString(),
      data: snap
    }, null, 2);
  }

  async function importBackupJson(rawText) {
    const parsed = JSON.parse(rawText);
    if (!parsed || parsed.format !== 'whitespace-backup' || !parsed.data || typeof parsed.data !== 'object') {
      throw new Error('Invalid WHITESPACE backup file.');
    }
    const fresh = createEmptySnapshot();
    mergeSnapshot(fresh, parsed.data);
    fresh.levels[1].unlocked = true;
    state = fresh;
    writeMirror();
    if (idb) await clearAndWriteAllStores();
    notify();
    return state;
  }

  async function resetProgress() {
    const keepSettings = state && state.profile ? Object.assign({}, state.profile.settings) : defaultProfile().settings;
    state = createEmptySnapshot();
    state.profile.settings = keepSettings;
    writeMirror();
    if (idb) await clearAndWriteAllStores();
    notify();
    return state;
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  WS.DB = {
    init,
    getSnapshot,
    getTotalStars,
    getUnlockedAchievementsCount,
    saveProfile,
    saveLevelResult,
    saveLimitlessResult,
    saveDailyResult,
    unlockAchievement,
    recordRunHistory,
    exportBackupJson,
    importBackupJson,
    resetProgress,
    onChange,
    isUsingIndexedDB: () => Boolean(idb)
  };
})();
