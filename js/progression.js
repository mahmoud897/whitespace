/* WHITESPACE v2.2.0 — XP Breakdown, Daily Seed PRNG, Ranks, 3-Star Mastery & Achievements */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});
  const CFG = WS.CONFIG;

  function getLocalDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function createSeededRng(seed) {
    let a = (seed >>> 0) || 1;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getDailySeedInfo(date = new Date()) {
    const dateKey = getLocalDateKey(date);
    const seed = hashString(`WHITESPACE_DAILY_${dateKey}`);
    const mods = CFG.DAILY_MODIFIERS || [];
    const modifier = mods.length > 0 ? mods[seed % mods.length] : null;
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const dayCode = `${months[date.getMonth()]} ${date.getDate()}`;
    return { dateKey, seed, dayCode, modifier };
  }

  function isThemeUnlocked(themeCfg, snapshot) {
    if (!themeCfg) return false;
    const xp = snapshot && snapshot.profile ? (snapshot.profile.xp || 0) : 0;
    return xp >= (themeCfg.minXp || 0);
  }

  function xpForPlayerLevel(level) {
    const l = Math.max(1, Math.floor(level));
    return Math.round(140 * (l - 1) * (l - 1) + 260 * (l - 1));
  }

  function getPlayerLevelInfo(totalXp) {
    const xp = Math.max(0, Math.floor(totalXp || 0));
    let lvl = 1;
    while (xp >= xpForPlayerLevel(lvl + 1) && lvl < 200) {
      lvl++;
    }
    const currFloor = xpForPlayerLevel(lvl);
    const nextFloor = xpForPlayerLevel(lvl + 1);
    const span = Math.max(1, nextFloor - currFloor);
    return {
      level: lvl,
      xp,
      currFloor,
      nextFloor,
      progress: Math.max(0, Math.min(1, (xp - currFloor) / span))
    };
  }

  function getRankForXp(totalXp) {
    const xp = Math.max(0, Math.floor(totalXp || 0));
    let current = CFG.RANKS[0];
    let next = null;
    for (let i = 0; i < CFG.RANKS.length; i++) {
      if (xp >= CFG.RANKS[i].minXp) {
        current = CFG.RANKS[i];
        next = CFG.RANKS[i + 1] || null;
      }
    }
    const progress = next
      ? Math.max(0, Math.min(1, (xp - current.minXp) / Math.max(1, next.minXp - current.minXp)))
      : 1;
    return {
      current,
      next,
      progress,
      xpToNext: next ? Math.max(0, next.minXp - xp) : 0
    };
  }

  function evaluateCampaignStars(levelCfg, result) {
    if (!result.cleared) {
      return { stars: 0, grade: 'C' };
    }
    const score = Math.floor(result.score || 0);
    const livesLeft = result.livesLeft || 0;
    const acc = result.accuracy || 0;
    const timeLeft = result.timeLeft || 0;
    let stars = 1;

    if (score >= levelCfg.star2Score || (acc >= 85 && timeLeft >= 10)) {
      stars = 2;
    }
    if (score >= levelCfg.star3Score || (livesLeft >= levelCfg.star3MinLives && acc >= 88 && timeLeft >= 12)) {
      stars = 3;
    }

    let grade = 'B';
    if (stars === 3 && acc >= 92) grade = 'S';
    else if (stars === 3 || (stars === 2 && acc >= 86)) grade = 'A';
    else if (stars === 1 && acc < 72) grade = 'C';
    return { stars, grade };
  }

  function getNextStarHint(levelCfg, result, stars) {
    if (stars >= 3) return 'Mastered! Perfect 3/3 Stars earned.';
    if (stars === 2) {
      return `For ★★★: Score ${levelCfg.star3Score.toLocaleString()}+ or finish with ${levelCfg.star3MinLives}+ ♥, 88%+ acc & 12s left.`;
    }
    if (stars === 1) {
      return `For ★★: Score ${levelCfg.star2Score.toLocaleString()}+ or finish with 85%+ acc & 10s left.`;
    }
    return `Clear all ${levelCfg.quota} waves before time expires to earn ★ and unlock Chapter ${Math.min(10, levelCfg.level + 1)}.`;
  }

  function computeCampaignXpDetailed(levelCfg, result, diffMult = 1.0) {
    const base = result.cleared ? (200 + levelCfg.level * 95) : (40 + levelCfg.level * 15);
    const waveXp = (result.wavesCleared || 0) * 14;
    const starBonus = (result.stars || 0) * (90 + levelCfg.level * 18);
    const speedBonus = result.cleared ? Math.round((result.timeLeft || 0) * 6) : 0;
    const accBonus = (result.accuracy || 0) >= 92 ? 120 : (result.accuracy || 0) >= 82 ? 50 : 0;
    const masteryBonus = Math.min(180, (result.pureHits || 0) * 4 + (result.grazes || 0) * 3);
    const rawTotal = base + waveXp + starBonus + speedBonus + accBonus + masteryBonus;
    const total = Math.max(20, Math.round(rawTotal * diffMult));

    const items = [
      { label: result.cleared ? 'Clear Bonus' : 'Attempt', value: base },
      { label: `Waves (${result.wavesCleared || 0})`, value: waveXp }
    ];
    if (starBonus > 0) items.push({ label: `Stars (${result.stars}★)`, value: starBonus });
    if (speedBonus > 0) items.push({ label: 'Speed', value: speedBonus });
    if (accBonus > 0) items.push({ label: 'Accuracy', value: accBonus });
    if (masteryBonus > 0) items.push({ label: 'Pure & Graze', value: masteryBonus });
    if (total !== rawTotal) {
      items.push({ label: Math.abs(diffMult - 1) > 0.01 ? `Diff ×${diffMult.toFixed(2)}` : 'Adj', value: total - rawTotal });
    }
    return { total, rawTotal, diffMult, items };
  }

  function computeLimitlessXpDetailed(result, diffMult = 1.0) {
    const waveXp = (result.wavesCleared || 0) * 18;
    const tierBonus = (result.tierReached || 1) * 55;
    const comboBonus = Math.min(400, (result.maxCombo || 0) * 8);
    const timeBonus = Math.round((result.timeSec || 0) * 1.2);
    const masteryBonus = Math.min(180, (result.pureHits || 0) * 4 + (result.grazes || 0) * 3);
    const rawTotal = waveXp + tierBonus + comboBonus + timeBonus + masteryBonus;
    const total = Math.max(25, Math.round(rawTotal * diffMult));

    const items = [
      { label: `Waves (${result.wavesCleared || 0})`, value: waveXp },
      { label: `Tier ${result.tierReached || 1}`, value: tierBonus },
      { label: 'Combo', value: comboBonus },
      { label: 'Survival', value: timeBonus }
    ];
    if (masteryBonus > 0) items.push({ label: 'Pure & Graze', value: masteryBonus });
    if (total !== rawTotal) {
      items.push({ label: Math.abs(diffMult - 1) > 0.01 ? `Mult ×${diffMult.toFixed(2)}` : 'Adj', value: total - rawTotal });
    }
    return { total, rawTotal, diffMult, items };
  }

  function computeDailyXpDetailed(result, firstDailyToday, diffMult = 1.0) {
    const waveXp = (result.wavesCleared || 0) * 16;
    const masteryBonus = Math.min(200, (result.pureHits || 0) * 5 + (result.grazes || 0) * 4);
    const clearBonus = result.cleared ? 200 : 80;
    const dailyBonus = firstDailyToday ? 250 : 0;
    const rawTotal = clearBonus + waveXp + masteryBonus + dailyBonus;
    const total = Math.max(25, Math.round(rawTotal * diffMult));

    const items = [
      { label: result.cleared ? 'Daily Clear' : 'Daily Run', value: clearBonus },
      { label: `Waves (${result.wavesCleared || 0})`, value: waveXp }
    ];
    if (masteryBonus > 0) items.push({ label: 'Pure & Graze', value: masteryBonus });
    if (dailyBonus > 0) items.push({ label: 'First Today', value: dailyBonus });
    if (total !== rawTotal) {
      items.push({ label: Math.abs(diffMult - 1) > 0.01 ? `Diff ×${diffMult.toFixed(2)}` : 'Adj', value: total - rawTotal });
    }
    return { total, rawTotal, diffMult, items };
  }

  function computeCampaignXp(levelCfg, result, diffMult = 1.0) {
    return computeCampaignXpDetailed(levelCfg, result, diffMult).total;
  }

  function computeLimitlessXp(result, diffMult = 1.0) {
    return computeLimitlessXpDetailed(result, diffMult).total;
  }

  function evaluateAchievements(snapshot, runContext = {}) {
    const unlockedIds = [];
    const p = snapshot.profile;
    const ach = snapshot.achievements;
    const rankInfo = getRankForXp(p.xp);

    let totalStars = 0;
    Object.values(snapshot.levels).forEach((l) => { totalStars += l.stars || 0; });

    const check = (id, cond) => {
      if (cond && ach[id] && !ach[id].unlocked) unlockedIds.push(id);
    };

    check('bronze_role', p.totalRuns >= 1 || runContext.finishedRun);
    check('first_light', snapshot.levels[1] && snapshot.levels[1].cleared);
    check('halfway_there', snapshot.levels[5] && snapshot.levels[5].cleared);
    check('singularity_slayer', snapshot.levels[10] && snapshot.levels[10].cleared);

    check('silver_role', p.xp >= 1000 || rankInfo.current.minXp >= 1000);
    check('golden_role', p.xp >= 3000 || rankInfo.current.minXp >= 3000);
    check('diamond_role', p.xp >= 12000 || rankInfo.current.minXp >= 12000);
    check('radiant_crown', p.xp >= 32000 || rankInfo.current.minXp >= 32000);

    check('sharpshooter', Boolean(runContext.accuracy >= 95 && runContext.clicks >= 10 && runContext.cleared));
    check('untouched', Boolean(runContext.mode === 'campaign' && runContext.cleared && runContext.livesLost === 0));
    check('lightning_reflex', Boolean((p.bestReactionMs > 0 && p.bestReactionMs < 250) || (runContext.fastestMs > 0 && runContext.fastestMs < 250)));
    check('rush_overdrive', Boolean(runContext.hitOverdrive));
    check('combo_25', Boolean(p.maxComboEver >= 25 || runContext.maxCombo >= 25));
    check('siege_breaker', p.totalSiegeBreaks >= 10);
    check('runner_hunter', p.totalRunnerCatches >= 15);
    check('pulse_master', p.maxPulseClear >= 8 || runContext.maxPulseClear >= 8);

    check('star_collector', totalStars >= 15);
    check('perfectionist', totalStars >= CFG.TOTAL_STARS);

    check('limitless_25', snapshot.limitless.bestWave >= 25 || (runContext.mode === 'limitless' && runContext.wave >= 25));
    check('limitless_50', snapshot.limitless.bestWave >= 50 || (runContext.mode === 'limitless' && runContext.wave >= 50));

    check('pure_architect', (runContext.pureHits || 0) >= 15);
    check('edge_dancer', (p.totalGrazes || 0) >= 25);
    check('ribbon_weaver', (p.totalSlices || 0) >= 15);
    check('daily_ritual', runContext.mode === 'daily' && Boolean(runContext.finishedRun));

    return unlockedIds;
  }

  WS.Progression = {
    getLocalDateKey,
    hashString,
    createSeededRng,
    getDailySeedInfo,
    isThemeUnlocked,
    xpForPlayerLevel,
    getPlayerLevelInfo,
    getRankForXp,
    evaluateCampaignStars,
    getNextStarHint,
    computeCampaignXp,
    computeCampaignXpDetailed,
    computeLimitlessXp,
    computeLimitlessXpDetailed,
    computeDailyXpDetailed,
    evaluateAchievements
  };
})();
