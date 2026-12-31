/* WHITESPACE v2.0.0 — XP, Ranks, Stars & Achievement Evaluation */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});
  const CFG = WS.CONFIG;

  function xpForPlayerLevel(level) {
    // Cumulative XP needed to reach a given player level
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
    const progress = (xp - currFloor) / span;
    return {
      level: lvl,
      xp,
      currFloor,
      nextFloor,
      progress: Math.max(0, Math.min(1, progress))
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

  function computeCampaignXp(levelCfg, result, diffMult = 1.0) {
    const base = result.cleared ? (200 + levelCfg.level * 95) : (40 + levelCfg.level * 15);
    const waveXp = (result.wavesCleared || 0) * 14;
    const starBonus = (result.stars || 0) * (90 + levelCfg.level * 18);
    const speedBonus = result.cleared ? Math.round((result.timeLeft || 0) * 6) : 0;
    const accBonus = (result.accuracy || 0) >= 92 ? 120 : (result.accuracy || 0) >= 82 ? 50 : 0;
    const total = Math.round((base + waveXp + starBonus + speedBonus + accBonus) * diffMult);
    return Math.max(20, total);
  }

  function computeLimitlessXp(result, diffMult = 1.0) {
    const waveXp = (result.wavesCleared || 0) * 18;
    const tierBonus = (result.tierReached || 1) * 55;
    const comboBonus = Math.min(400, (result.maxCombo || 0) * 8);
    const timeBonus = Math.round((result.timeSec || 0) * 1.2);
    return Math.max(25, Math.round((waveXp + tierBonus + comboBonus + timeBonus) * diffMult));
  }

  function evaluateAchievements(snapshot, runContext = {}) {
    const unlockedIds = [];
    const p = snapshot.profile;
    const ach = snapshot.achievements;
    const rankInfo = getRankForXp(p.xp);

    let totalStars = 0;
    Object.values(snapshot.levels).forEach((l) => { totalStars += l.stars || 0; });

    const check = (id, cond) => {
      if (cond && ach[id] && !ach[id].unlocked) {
        unlockedIds.push(id);
      }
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

    return unlockedIds;
  }

  WS.Progression = {
    xpForPlayerLevel,
    getPlayerLevelInfo,
    getRankForXp,
    evaluateCampaignStars,
    computeCampaignXp,
    computeLimitlessXp,
    evaluateAchievements
  };
})();
