/* WHITESPACE v2.3.0 — 1-Second-Scan Hub, On-Demand Guide, Story Path & Deferred Toasts */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});
  const CFG = WS.CONFIG;

  let activeTab = 'play';
  let briefedLevelNum = 1;
  const toastQueue = [];
  let toastActive = false;
  let pendingResetConfirm = false;
  let resetTimer = null;

  function formatMMSS(sec) {
    const s = Math.max(0, Math.round(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function formatMs(ms) {
    if (!Number.isFinite(ms) || ms <= 0) return '—';
    return `${(ms / 1000).toFixed(2)}s`;
  }

  function renderStarsInline(count, size = 14) {
    let out = '';
    for (let i = 0; i < 3; i++) {
      out += `<span class="mini-star ${i < count ? 'filled' : ''}" style="width:${size}px;height:${size}px">${CFG.STAR_SVG}</span>`;
    }
    return out;
  }

  function getMechDemoHtml(visual) {
    switch (visual) {
      case 'target': return '<div class="md-target"></div>';
      case 'void': return '<div class="md-void-ring"></div><div class="md-void"></div>';
      case 'open_space': return '<div class="md-open"></div>';
      case 'drift': return '<div class="md-drift"></div>';
      case 'chain': return '<span class="md-chain">1→2→3</span>';
      case 'orbit': return '<div class="md-orbit-c"></div><div class="md-orbit-d"></div>';
      case 'hold': return '<div class="md-hold"></div>';
      case 'cascade': return '<span class="md-cascade">◎→◎</span>';
      case 'rush': return '<span class="md-rush">»</span>';
      case 'blink': return '<div class="md-blink"></div>';
      case 'siege': return '<div class="md-siege-r"></div><div class="md-siege-c"></div>';
      case 'phantom': return '<div class="md-phantom"></div>';
      case 'vortex': return '<div class="md-vortex"></div>';
      case 'pulse': return '<div class="md-pulse"></div>';
      case 'bonus_orb': return '<div class="md-orb"></div>';
      case 'slice': return '<div class="md-slice"></div>';
      case 'pure_core': return '<div class="md-pure"></div>';
      case 'void_graze': return '<div class="md-graze"></div>';
      default: return '<div class="md-target"></div>';
    }
  }

  function renderMechCard(id, isNew = false) {
    const m = CFG.MECHANICS_GUIDE[id];
    if (!m) return '';
    return `
      <div class="mech-card">
        <div class="mech-demo" aria-hidden="true">${getMechDemoHtml(m.visual)}</div>
        <div class="mech-info">
          <div class="mech-info-top">
            <strong>${m.name}</strong>
            ${isNew ? '<span class="new-pill">NEW</span>' : ''}
          </div>
          <p>${m.shortRule}</p>
        </div>
      </div>
    `;
  }

  /* -----------------------------------------------------------------------
   * Non-Intrusive Deferred Tap-to-Dismiss Toasts
   * ----------------------------------------------------------------------- */
  function queueToast(item) {
    toastQueue.push(item);
    flushToasts();
  }

  function flushToasts() {
    if (toastActive || toastQueue.length === 0) return;
    // Never pop confusing notifications over active gameplay!
    if (WS.Game && typeof WS.Game.isActivePlay === 'function' && WS.Game.isActivePlay()) return;
    const host = document.getElementById('toastContainer');
    if (!host) return;

    toastActive = true;
    const item = toastQueue.shift();
    const el = document.createElement('div');
    el.className = `toast-card ${item.kind || 'ach'}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `
      <span class="toast-icon" aria-hidden="true">${item.icon || '★'}</span>
      <div class="toast-body">
        <span class="toast-eyebrow">${item.eyebrow || 'ACHIEVEMENT'}</span>
        <strong class="toast-title">${item.title}</strong>
        ${item.desc ? `<span class="toast-desc">${item.desc}</span>` : ''}
      </div>
    `;
    host.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));

    let closed = false;
    const dismiss = () => {
      if (closed) return;
      closed = true;
      el.classList.remove('show');
      setTimeout(() => {
        el.remove();
        toastActive = false;
        flushToasts();
      }, 260);
    };
    el.addEventListener('click', dismiss);
    setTimeout(dismiss, item.duration || 2600);
  }

  /* -----------------------------------------------------------------------
   * 4-Tab Hub Navigation
   * ----------------------------------------------------------------------- */
  function switchTab(tabName) {
    const valid = ['play', 'story', 'ranks', 'more'];
    activeTab = valid.includes(tabName) ? tabName : 'play';

    document.querySelectorAll('[data-hub-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.hubTab === activeTab);
    });
    const map = { play: 'tabPlay', story: 'tabStory', ranks: 'tabRanks', more: 'tabMore' };
    Object.entries(map).forEach(([key, id]) => {
      const panel = document.getElementById(id);
      if (panel) panel.classList.toggle('active', key === activeTab);
    });

    if (activeTab === 'story') renderStoryPath();
    if (activeTab === 'ranks') renderRanksAndAchievements();
    if (activeTab === 'more') renderMoreTab();
  }

  function openModal(id) {
    if (id === 'modalCampaign') switchTab('story');
    else if (id === 'modalAchievements') switchTab('ranks');
    else if (id === 'modalData') switchTab('more');
  }

  function closeModals() {
    closeBriefing();
    closeGuide();
    pendingResetConfirm = false;
    const resetBtn = document.getElementById('btnResetData');
    if (resetBtn) resetBtn.textContent = 'RESET ALL PROGRESS';
  }

  /* -----------------------------------------------------------------------
   * On-Demand Quick Guidance Sheet (?)
   * ----------------------------------------------------------------------- */
  function openGuide() {
    const list = document.getElementById('guideSheetList');
    if (list && !list.dataset.ready) {
      list.innerHTML = Object.keys(CFG.MECHANICS_GUIDE).map((id) => renderMechCard(id, false)).join('');
      list.dataset.ready = '1';
    }
    const el = document.getElementById('overlayGuide');
    if (el) el.classList.remove('hidden');
  }

  function closeGuide() {
    const el = document.getElementById('overlayGuide');
    if (el) el.classList.add('hidden');
  }

  function isGuideOpen() {
    const el = document.getElementById('overlayGuide');
    return Boolean(el && !el.classList.contains('hidden'));
  }

  /* -----------------------------------------------------------------------
   * Pre-Level Story & Animated Mechanic Briefing
   * ----------------------------------------------------------------------- */
  function openBriefing(levelNum) {
    const cfg = CFG.CAMPAIGN_LEVELS[Math.max(0, Math.min(CFG.CAMPAIGN_LEVELS.length - 1, levelNum - 1))];
    if (!cfg) return;
    briefedLevelNum = cfg.level;

    document.getElementById('briefChapter').textContent = `${cfg.chapter} · ${formatMMSS(cfg.duration)}`;
    document.getElementById('briefTitle').textContent = cfg.title;
    document.getElementById('briefStory').textContent = cfg.story;
    document.getElementById('briefGoal').textContent = `${cfg.quota} waves in ${formatMMSS(cfg.duration)}`;
    document.getElementById('briefStarTargets').textContent = `${cfg.star3Score.toLocaleString()}+ pts`;
    document.getElementById('briefTip').textContent = cfg.tip;
    document.getElementById('btnStartBriefed').textContent = `START ${cfg.chapter}`;

    const pref = document.getElementById('toggleBriefingPref');
    if (pref) pref.checked = WS.DB.getSnapshot().profile.settings.showBriefings !== false;

    const mechHost = document.getElementById('briefMechanics');
    if (mechHost) {
      const newIds = cfg.newMechanics || [];
      const newSet = new Set(newIds);
      const ids = (newIds.length > 0 ? newIds : (cfg.guideMechanics || [])).slice(0, 3);
      mechHost.innerHTML = ids.map((id) => renderMechCard(id, newSet.has(id))).join('');
    }

    document.getElementById('overlayBriefing').classList.remove('hidden');
  }

  function closeBriefing() {
    const el = document.getElementById('overlayBriefing');
    if (el) el.classList.add('hidden');
  }

  function isBriefingOpen() {
    const el = document.getElementById('overlayBriefing');
    return Boolean(el && !el.classList.contains('hidden'));
  }

  function applyThemeAndAccessibility(settings) {
    const s = settings || {};
    const themeId = s.theme && CFG.THEMES && CFG.THEMES[s.theme] ? s.theme : 'paper';
    const themeCfg = CFG.THEMES ? CFG.THEMES[themeId] : null;
    document.documentElement.dataset.theme = themeId;
    document.body.classList.toggle('left-handed', s.pulseHand === 'left');
    document.body.classList.toggle('colorblind', Boolean(s.colorblindMode));
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme && themeCfg && themeCfg.themeColor) {
      metaTheme.setAttribute('content', themeCfg.themeColor);
    }
  }

  /* -----------------------------------------------------------------------
   * Hub & Tab Renderers
   * ----------------------------------------------------------------------- */
  function renderHub() {
    const snap = WS.DB.getSnapshot();
    const p = snap.profile;
    applyThemeAndAccessibility(p.settings);
    const rank = WS.Progression.getRankForXp(p.xp);
    const lvlInfo = WS.Progression.getPlayerLevelInfo(p.xp);
    const totalStars = WS.DB.getTotalStars();
    const achCount = WS.DB.getUnlockedAchievementsCount();

    const rankBadge = document.getElementById('hubRankBadge');
    if (rankBadge) {
      rankBadge.textContent = rank.current.name;
      rankBadge.style.color = rank.current.color;
      rankBadge.style.background = rank.current.bg;
      rankBadge.style.borderColor = rank.current.accent;
    }
    const rankTitle = document.getElementById('hubRankTitle');
    if (rankTitle) rankTitle.textContent = `${rank.current.name} · Lv.${lvlInfo.level}`;
    const xpFill = document.getElementById('hubXpFill');
    if (xpFill) {
      xpFill.style.width = `${(rank.progress * 100).toFixed(1)}%`;
      xpFill.style.background = rank.current.accent;
    }
    const xpLabel = document.getElementById('hubXpLabel');
    if (xpLabel) {
      xpLabel.textContent = rank.next
        ? `${rank.xpToNext.toLocaleString()} XP left`
        : `${p.xp.toLocaleString()} XP`;
    }

    const starCount = document.getElementById('hubStarsCount');
    if (starCount) starCount.textContent = `${totalStars}/${CFG.TOTAL_STARS}`;
    const achEl = document.getElementById('hubAchCount');
    if (achEl) achEl.textContent = `${achCount}/${CFG.ACHIEVEMENTS.length}`;
    const vTag = document.getElementById('hubVersionTag');
    if (vTag) vTag.textContent = `v${WS.Updater.getInstalledVersion()}`;

    // Active Story Chapter Hero (NEVER overwrite btnPlayCampaign.textContent — update child spans!)
    const highest = Math.max(1, Math.min(CFG.CAMPAIGN_LEVELS.length, p.highestLevelUnlocked || 1));
    const cfg = CFG.CAMPAIGN_LEVELS[highest - 1];
    const lvlRec = snap.levels[cfg.level] || { stars: 0, bestScore: 0 };
    document.getElementById('playChapterTag').textContent = `CH ${cfg.level} · ${cfg.title}`;
    document.getElementById('btnPlayCampaignLabel').textContent = highest > 1 ? `CONTINUE CH ${cfg.level}` : 'PLAY CHAPTER 1';
    document.getElementById('btnPlayCampaignSub').textContent = `${formatMMSS(cfg.duration)} · ${cfg.quota} waves`;

    const goalsHost = document.getElementById('playChapterGoals');
    if (goalsHost) {
      const nextStarTarget = lvlRec.stars >= 3
        ? '<span class="goal-pill done">3★ MASTERED</span>'
        : lvlRec.stars >= 2
          ? `<span class="goal-pill accent">3★ ${cfg.star3Score.toLocaleString()}</span>`
          : lvlRec.stars >= 1
            ? `<span class="goal-pill accent">2★ ${cfg.star2Score.toLocaleString()}</span>`
            : `<span class="goal-pill">${cfg.quota} WAVES</span>`;
      const bestChip = lvlRec.bestScore > 0
        ? `<span class="goal-pill">BEST ${lvlRec.bestScore.toLocaleString()}</span>`
        : `<span class="goal-pill">${formatMMSS(cfg.duration)}</span>`;
      goalsHost.innerHTML = `${nextStarTarget}${bestChip}`;
    }

    const limSub = document.getElementById('btnLimitlessSub');
    if (limSub) {
      limSub.textContent = snap.limitless.bestWave > 0
        ? `Best W${snap.limitless.bestWave}`
        : 'Endless';
    }

    const dailyInfo = WS.Progression.getDailySeedInfo();
    const dailyTag = document.getElementById('dailyModifierTag');
    const dailyStreak = document.getElementById('dailyStreakPill');
    const playedDailyToday = p.dailyBestDate === dailyInfo.dateKey;
    if (dailyTag && dailyInfo.modifier) {
      dailyTag.textContent = playedDailyToday
        ? `${(p.dailyBestScore || 0).toLocaleString()} pts`
        : dailyInfo.modifier.badge;
    }
    if (dailyStreak) {
      dailyStreak.textContent = `${p.dailyStreak || 0}d`;
    }

    const diffObj = CFG.DIFFICULTIES[p.settings.difficulty] || CFG.DIFFICULTIES.standard;
    const diffBtn = document.getElementById('btnCycleDifficulty');
    if (diffBtn) {
      diffBtn.textContent = `${diffObj.label.toUpperCase()} · ${diffObj.lives}♥`;
    }

    document.getElementById('statBestScore').textContent = p.bestScore.toLocaleString();
    document.getElementById('statBestReaction').textContent = formatMs(p.bestReactionMs);

    const focusHint = document.getElementById('hubFocusHint');
    if (focusHint) {
      if (!playedDailyToday) {
        focusHint.textContent = `Daily Trial ready: +250 bonus XP today (${dailyInfo.modifier ? dailyInfo.modifier.badge : 'SEEDED'})`;
      } else if (lvlRec.stars < 3 && lvlRec.cleared) {
        const nextPts = lvlRec.stars < 2 ? cfg.star2Score : cfg.star3Score;
        focusHint.textContent = `Hit ${nextPts.toLocaleString()} in Ch ${cfg.level} for ${lvlRec.stars + 1}★ XP bonus`;
      } else if (rank.next) {
        focusHint.textContent = `${rank.xpToNext.toLocaleString()} XP to ${rank.next.name} — aim for Pure Core (+35%)`;
      } else {
        focusHint.textContent = `Push Limitless past Wave ${Math.max(1, snap.limitless.bestWave + 1)}`;
      }
    }

    const setCheck = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(val);
    };
    setCheck('toggleSound', p.settings.soundEnabled);
    setCheck('toggleMusic', p.settings.musicEnabled);
    setCheck('toggleShake', p.settings.shakeEnabled);
    setCheck('toggleHaptics', p.settings.hapticsEnabled);
    setCheck('toggleBriefings', p.settings.showBriefings !== false);
    setCheck('toggleColorblind', Boolean(p.settings.colorblindMode));
    setCheck('toggleLeftHanded', p.settings.pulseHand === 'left');
    setCheck('toggleSoundPause', p.settings.soundEnabled);
    setCheck('toggleMusicPause', p.settings.musicEnabled);
    setCheck('toggleShakePause', p.settings.shakeEnabled);
    setCheck('toggleHapticsPause', p.settings.hapticsEnabled);

    document.body.classList.toggle('reduced-motion', !p.settings.shakeEnabled);

    if (activeTab === 'story') renderStoryPath();
    if (activeTab === 'ranks') renderRanksAndAchievements();
    if (activeTab === 'more') renderMoreTab();
  }

  function renderStoryPath() {
    const grid = document.getElementById('campaignGrid');
    const totalEl = document.getElementById('campaignTotalStars');
    if (!grid) return;

    const snap = WS.DB.getSnapshot();
    if (totalEl) totalEl.textContent = `${WS.DB.getTotalStars()} / ${CFG.TOTAL_STARS} ★`;

    grid.innerHTML = CFG.CAMPAIGN_LEVELS.map((cfg) => {
      const rec = snap.levels[cfg.level] || { unlocked: cfg.level === 1, stars: 0, bestScore: 0, bestGrade: '' };
      const locked = !rec.unlocked;
      const isBoss = cfg.level === 10;
      const hasNew = cfg.newMechanics && cfg.newMechanics.length > 0 && !locked;
      return `
        <button type="button" class="story-card ${locked ? 'locked' : ''} ${rec.cleared ? 'cleared' : ''} ${isBoss ? 'boss' : ''}" data-campaign-level="${cfg.level}" ${locked ? 'disabled' : ''}>
          <div class="story-num-node">${locked ? '🔒' : String(cfg.level).padStart(2, '0')}</div>
          <div class="story-body">
            <div class="story-top">
              <strong>CH ${cfg.level} · ${cfg.title}</strong>
              <span class="story-dur">${formatMMSS(cfg.duration)}</span>
            </div>
            <div class="story-bottom">
              <div class="story-stars">
                ${locked ? '<span class="story-meta">Locked</span>' : renderStarsInline(rec.stars, 14)}
                ${hasNew ? `<span class="new-pill">NEW</span>` : ''}
              </div>
              <span class="story-meta">${rec.bestScore > 0 ? `${rec.bestGrade || ''} · ${rec.bestScore.toLocaleString()}` : `${cfg.quota} waves`}</span>
            </div>
          </div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('[data-campaign-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvl = Number(btn.dataset.campaignLevel);
        WS.Audio.playUiClick();
        openBriefing(lvl);
      });
    });
  }

  function renderRanksAndAchievements() {
    const snap = WS.DB.getSnapshot();
    const p = snap.profile;
    const rank = WS.Progression.getRankForXp(p.xp);

    const focusTitle = document.getElementById('ranksFocusTitle');
    const focusTip = document.getElementById('ranksFocusTip');
    if (focusTitle) {
      focusTitle.textContent = rank.next
        ? `${rank.xpToNext.toLocaleString()} XP to ${rank.next.name}`
        : `${rank.current.name} MAX · ${p.xp.toLocaleString()} XP`;
    }
    if (focusTip) {
      focusTip.textContent = rank.next
        ? 'Fastest: Daily (+250 XP) · 3★ Chapters · Pure Core (+35%)'
        : 'All ranks mastered! Chase 30/30 Stars & Limitless records.';
    }

    const rail = document.getElementById('ranksRail');
    if (rail) {
      rail.innerHTML = CFG.RANKS.map((r) => {
        const reached = p.xp >= r.minXp;
        const active = rank.current.id === r.id;
        return `
          <div class="rank-chip ${reached ? 'reached' : ''} ${active ? 'current' : ''}" style="--rc:${r.accent}">
            <span class="rank-dot"></span>
            <strong>${r.name}</strong>
            <span>${r.minXp.toLocaleString()}</span>
          </div>
        `;
      }).join('');
    }

    const summary = document.getElementById('achSummary');
    if (summary) {
      summary.textContent = `${WS.DB.getUnlockedAchievementsCount()} / ${CFG.ACHIEVEMENTS.length} UNLOCKED · ${p.xp.toLocaleString()} XP`;
    }

    const list = document.getElementById('achievementsList');
    if (!list) return;
    list.innerHTML = CFG.ACHIEVEMENTS.map((a) => {
      const rec = snap.achievements[a.id];
      const unlocked = Boolean(rec && rec.unlocked);
      return `
        <div class="ach-card tier-${a.tier} ${unlocked ? 'unlocked' : 'locked'}">
          <div class="ach-icon" aria-hidden="true">${unlocked ? a.icon : '·'}</div>
          <div class="ach-info">
            <div class="ach-top">
              <strong>${a.name}</strong>
              <span class="ach-tier">${a.tier.toUpperCase()}</span>
            </div>
            <p>${a.desc}</p>
            <span class="ach-xp">+${a.xp} XP ${unlocked ? '· UNLOCKED' : ''}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderMoreTab() {
    const snap = WS.DB.getSnapshot();
    const fgHost = document.getElementById('fieldGuideList');
    if (fgHost && !fgHost.dataset.ready) {
      fgHost.innerHTML = Object.keys(CFG.MECHANICS_GUIDE).map((id) => renderMechCard(id, false)).join('');
      fgHost.dataset.ready = '1';
    }

    const themeHost = document.getElementById('themePicker');
    if (themeHost && CFG.THEMES) {
      const currentTheme = snap.profile.settings.theme || 'paper';
      themeHost.innerHTML = Object.values(CFG.THEMES).map((t) => {
        const unlocked = WS.Progression.isThemeUnlocked(t, snap);
        const active = currentTheme === t.id;
        return `
          <button type="button" class="theme-swatch ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-theme-id="${t.id}" ${unlocked ? '' : 'disabled'}>
            <span class="theme-dot" style="background:${t.bg};box-shadow:inset 0 0 0 4px ${t.cobalt};"></span>
            <span class="theme-swatch-meta">
              <strong>${t.name}</strong>
              <span>${unlocked ? (active ? 'Active' : t.unlockText) : `Unlock: ${t.unlockText}`}</span>
            </span>
          </button>
        `;
      }).join('');
      themeHost.querySelectorAll('[data-theme-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const tid = btn.dataset.themeId;
          const tcfg = CFG.THEMES[tid];
          if (!tcfg || !WS.Progression.isThemeUnlocked(tcfg, WS.DB.getSnapshot())) return;
          WS.Audio.playUiClick();
          await WS.DB.saveProfile({ settings: { theme: tid } });
        });
      });
    }

    const engineEl = document.getElementById('dbEngineStatus');
    if (engineEl) {
      engineEl.textContent = WS.DB.isUsingIndexedDB()
        ? 'IndexedDB + Local Mirror (Active)'
        : 'LocalStorage Mirror (Active)';
    }
    const runEl = document.getElementById('dbStatsSummary');
    if (runEl) {
      runEl.textContent = `Runs: ${snap.profile.totalRuns} · Waves: ${snap.profile.totalWavesCleared} · Stars: ${WS.DB.getTotalStars()}/${CFG.TOTAL_STARS}`;
    }
    const verEl = document.getElementById('updateVersionInfo');
    if (verEl) {
      const modeLabel = WS.Updater.isNativeAndroid()
        ? 'Android APK (GitHub OTA)'
        : WS.Updater.isStandalone() ? 'Installed PWA' : 'Browser Mode';
      verEl.textContent = `Installed: v${WS.Updater.getInstalledVersion()} (Build ${WS.Updater.getInstalledBuild()}) · ${modeLabel}`;
    }

    const urlInput = document.getElementById('inputUpdateUrl');
    if (urlInput && document.activeElement !== urlInput) {
      urlInput.value = snap.profile.settings.updateUrl || '';
    }

    const histEl = document.getElementById('historyList');
    if (histEl) {
      if (!snap.history || snap.history.length === 0) {
        histEl.innerHTML = '<div class="history-empty">No completed runs yet.</div>';
      } else {
        histEl.innerHTML = snap.history.slice(0, 6).map((h) => {
          const title = h.mode === 'limitless'
            ? `∞ W${h.wave || 0}`
            : h.mode === 'daily'
              ? `◈ ${h.dateKey ? h.dateKey.slice(5) : 'DAILY'}`
              : `CH ${h.level || 1} ${h.cleared ? '✓' : '×'}`;
          const extra = h.mode === 'limitless' || h.mode === 'daily'
            ? `${(h.score || 0).toLocaleString()} pts`
            : `${h.stars || 0}★ · ${(h.score || 0).toLocaleString()}`;
          return `<div class="history-row"><span>${title}</span><span>${extra}</span><span>+${h.xp || 0} XP</span></div>`;
        }).join('');
      }
    }
  }

  function showUpdateBanner(info) {
    const banner = document.getElementById('updateBanner');
    const txt = document.getElementById('updateBannerText');
    if (!banner || !txt) return;
    txt.textContent = info.remoteVersion && info.remoteVersion !== 'new'
      ? `Update v${info.remoteVersion} ready! All progress stays safe.`
      : 'New update ready! Tap UPDATE — all progress stays safe.';
    banner.classList.remove('hidden');
  }

  function renderXpBreakdown(hostId, items, bonusAchXp = 0) {
    const host = document.getElementById(hostId);
    if (!host) return;
    const all = (items || []).slice();
    if (bonusAchXp > 0) all.push({ label: 'Achievements', value: bonusAchXp });
    host.innerHTML = all.map((it) => {
      const sign = it.value >= 0 ? '+' : '';
      return `<span class="xp-chip">${it.label}: ${sign}${it.value}</span>`;
    }).join('');
  }

  function bindUI() {
    // Bottom tab navigation
    document.querySelectorAll('[data-hub-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        WS.Audio.playUiClick();
        switchTab(btn.dataset.hubTab);
      });
    });

    document.getElementById('btnRankStrip').addEventListener('click', () => {
      WS.Audio.playUiClick();
      switchTab('ranks');
    });

    document.getElementById('btnQuickStars').addEventListener('click', () => {
      WS.Audio.playUiClick();
      switchTab('ranks');
    });

    document.getElementById('btnOpenGuide').addEventListener('click', () => {
      WS.Audio.playUiClick();
      openGuide();
    });

    document.getElementById('btnCloseGuide').addEventListener('click', () => {
      WS.Audio.playUiClick();
      closeGuide();
    });

    document.getElementById('btnOpenBriefingQuick').addEventListener('click', () => {
      WS.Audio.playUiClick();
      const highest = Math.max(1, Math.min(CFG.CAMPAIGN_LEVELS.length, WS.DB.getSnapshot().profile.highestLevelUnlocked || 1));
      openBriefing(highest);
    });

    document.getElementById('btnPlayCampaign').addEventListener('click', () => {
      WS.Audio.playUiClick();
      const highest = Math.max(1, Math.min(CFG.CAMPAIGN_LEVELS.length, WS.DB.getSnapshot().profile.highestLevelUnlocked || 1));
      if (WS.Game) WS.Game.requestCampaignLevel(highest);
    });

    document.getElementById('btnPlayLimitless').addEventListener('click', () => {
      WS.Audio.playUiClick();
      if (WS.Game) WS.Game.startLimitless();
    });

    document.getElementById('btnPlayDaily').addEventListener('click', () => {
      WS.Audio.playUiClick();
      if (WS.Game) WS.Game.startDailyTrial();
    });

    // Briefing actions
    document.getElementById('btnCloseBriefing').addEventListener('click', () => {
      WS.Audio.playUiClick();
      closeBriefing();
    });
    document.getElementById('toggleBriefingPref').addEventListener('change', async (ev) => {
      await WS.DB.saveProfile({ settings: { showBriefings: ev.target.checked } });
    });
    document.getElementById('btnStartBriefed').addEventListener('click', () => {
      WS.Audio.playUiClick();
      closeBriefing();
      if (WS.Game) WS.Game.startCampaignLevel(briefedLevelNum);
    });

    // Difficulty cycle button
    const diffOrder = ['chill', 'standard', 'insane'];
    document.getElementById('btnCycleDifficulty').addEventListener('click', async () => {
      WS.Audio.playUiClick();
      const cur = WS.DB.getSnapshot().profile.settings.difficulty || 'standard';
      const next = diffOrder[(diffOrder.indexOf(cur) + 1) % diffOrder.length];
      await WS.DB.saveProfile({ settings: { difficulty: next } });
    });

    // Settings toggles
    const bindToggle = (id, key, apply) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('change', async () => {
        const val = el.checked;
        apply(val);
        await WS.DB.saveProfile({ settings: { [key]: val } });
        if (val && key === 'soundEnabled') WS.Audio.playUiClick();
      });
    };
    ['toggleSound', 'toggleSoundPause'].forEach((id) => bindToggle(id, 'soundEnabled', (v) => { WS.Audio.enabled = v; }));
    ['toggleMusic', 'toggleMusicPause'].forEach((id) => bindToggle(id, 'musicEnabled', (v) => { WS.Audio.musicEnabled = v; }));
    ['toggleShake', 'toggleShakePause'].forEach((id) => bindToggle(id, 'shakeEnabled', () => {}));
    ['toggleHaptics', 'toggleHapticsPause'].forEach((id) => bindToggle(id, 'hapticsEnabled', (v) => { WS.Audio.hapticsEnabled = v; }));
    bindToggle('toggleBriefings', 'showBriefings', () => {});
    bindToggle('toggleColorblind', 'colorblindMode', () => {});
    const lhEl = document.getElementById('toggleLeftHanded');
    if (lhEl) {
      lhEl.addEventListener('change', async () => {
        WS.Audio.playUiClick();
        await WS.DB.saveProfile({ settings: { pulseHand: lhEl.checked ? 'left' : 'right' } });
      });
    }

    // Update banner & controls
    document.getElementById('btnApplyUpdateBanner').addEventListener('click', async () => {
      WS.Audio.playUiClick();
      await WS.Updater.applyUpdate();
    });
    document.getElementById('btnDismissUpdateBanner').addEventListener('click', () => {
      document.getElementById('updateBanner').classList.add('hidden');
    });

    document.getElementById('btnSaveUpdateUrl').addEventListener('click', async () => {
      const input = document.getElementById('inputUpdateUrl');
      const val = input ? input.value.trim() : '';
      await WS.DB.saveProfile({ settings: { updateUrl: val } });
      document.getElementById('updateStatusText').textContent = val ? 'Update source saved!' : 'Using default GitHub Releases.';
      WS.Audio.playUiClick();
    });

    document.getElementById('btnCheckUpdates').addEventListener('click', async () => {
      const statusEl = document.getElementById('updateStatusText');
      const applyBtn = document.getElementById('btnApplyUpdateModal');
      if (statusEl) statusEl.textContent = 'Checking for updates…';
      if (applyBtn) applyBtn.classList.add('hidden');

      const res = await WS.Updater.checkForUpdates();
      if (statusEl) {
        if (res.status === 'update-available') {
          statusEl.textContent = `New v${res.remoteVersion} found! ${(res.notes && res.notes[0]) || ''}`;
          if (applyBtn && res.canApplyInPlace) applyBtn.classList.remove('hidden');
        } else {
          statusEl.textContent = res.message || `Up to date (v${res.currentVersion}).`;
        }
      }
    });
    document.getElementById('btnApplyUpdateModal').addEventListener('click', () => WS.Updater.applyUpdate());

    // Export / Import JSON backup
    document.getElementById('btnExportSave').addEventListener('click', () => {
      WS.Audio.playUiClick();
      const json = WS.DB.exportBackupJson();
      const filename = `whitespace-backup-v${WS.Updater.getInstalledVersion()}.json`;
      const statusEl = document.getElementById('dataActionStatus');
      if (WS.Updater.isNativeAndroid() && typeof window.WhitespaceAndroid.exportBackupFile === 'function') {
        const ok = window.WhitespaceAndroid.exportBackupFile(filename, json);
        if (statusEl) statusEl.textContent = ok ? 'Choose where to save or share your backup.' : 'Backup export failed.';
        return;
      }
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (statusEl) statusEl.textContent = 'Backup JSON downloaded!';
    });

    const fileInput = document.getElementById('inputImportSave');
    document.getElementById('btnImportSave').addEventListener('click', () => {
      WS.Audio.playUiClick();
      if (fileInput) fileInput.click();
    });
    fileInput.addEventListener('change', async () => {
      const statusEl = document.getElementById('dataActionStatus');
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      try {
        await WS.DB.importBackupJson(await file.text());
        if (statusEl) statusEl.textContent = 'Progress restored from backup!';
        WS.Audio.playAchievement();
        renderHub();
      } catch (err) {
        if (statusEl) statusEl.textContent = `Import failed: ${err.message}`;
      } finally {
        fileInput.value = '';
      }
    });

    document.getElementById('btnResetData').addEventListener('click', async () => {
      const btn = document.getElementById('btnResetData');
      const statusEl = document.getElementById('dataActionStatus');
      if (!pendingResetConfirm) {
        pendingResetConfirm = true;
        btn.textContent = 'TAP AGAIN TO CONFIRM RESET';
        if (resetTimer) clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          pendingResetConfirm = false;
          btn.textContent = 'RESET ALL PROGRESS';
        }, 4000);
        return;
      }
      pendingResetConfirm = false;
      if (resetTimer) clearTimeout(resetTimer);
      await WS.DB.resetProgress();
      btn.textContent = 'RESET ALL PROGRESS';
      if (statusEl) statusEl.textContent = 'All progress cleared.';
      renderHub();
    });

    WS.DB.onChange(() => renderHub());
    WS.Updater.onUpdateAvailable((info) => showUpdateBanner(info));
    WS.Updater.onInstallAvailable(() => renderMoreTab());
    WS.Updater.onNativeProgress((pct, msg) => {
      const statusEl = document.getElementById('updateStatusText');
      if (statusEl && msg) statusEl.textContent = msg;
      const bannerText = document.getElementById('updateBannerText');
      if (bannerText && msg) bannerText.textContent = msg;
      const bannerBtn = document.getElementById('btnApplyUpdateBanner');
      if (bannerBtn) bannerBtn.textContent = (pct >= 0 && pct < 100) ? `${pct}%` : 'UPDATE';
    });
  }

  WS.UI = {
    init() {
      bindUI();
      renderHub();
      switchTab('play');
    },
    renderHub,
    switchTab,
    getActiveTab: () => activeTab,
    openModal,
    closeModals,
    openBriefing,
    closeBriefing,
    isBriefingOpen,
    openGuide,
    closeGuide,
    isGuideOpen,
    queueToast,
    flushToasts,
    renderStarsInline,
    renderXpBreakdown
  };
})();
