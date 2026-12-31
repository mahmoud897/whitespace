/* WHITESPACE v2.0.0 — Hub, Campaign Map, Trophy Room, Data/Update Modals & Toasts */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});
  const CFG = WS.CONFIG;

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
      const filled = i < count;
      out += `<span class="mini-star ${filled ? 'filled' : ''}" style="width:${size}px;height:${size}px">${CFG.STAR_SVG}</span>`;
    }
    return out;
  }

  function queueToast(item) {
    toastQueue.push(item);
    drainToastQueue();
  }

  function drainToastQueue() {
    if (toastActive || toastQueue.length === 0) return;
    const host = document.getElementById('toastContainer');
    if (!host) return;
    toastActive = true;

    const item = toastQueue.shift();
    const el = document.createElement('div');
    el.className = `toast-card ${item.kind || 'ach'}`;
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

    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => {
        el.remove();
        toastActive = false;
        drainToastQueue();
      }, 320);
    }, item.duration || 2900);
  }

  function openModal(id) {
    ['modalCampaign', 'modalAchievements', 'modalData'].forEach((mid) => {
      const m = document.getElementById(mid);
      if (m) m.classList.toggle('hidden', mid !== id);
    });
    if (id === 'modalCampaign') renderCampaignMap();
    if (id === 'modalAchievements') renderAchievementsModal();
    if (id === 'modalData') renderDataModal();
  }

  function closeModals() {
    ['modalCampaign', 'modalAchievements', 'modalData'].forEach((mid) => {
      const m = document.getElementById(mid);
      if (m) m.classList.add('hidden');
    });
    pendingResetConfirm = false;
    const resetBtn = document.getElementById('btnResetData');
    if (resetBtn) resetBtn.textContent = 'RESET ALL PROGRESS';
  }

  function renderHub() {
    const snap = WS.DB.getSnapshot();
    const p = snap.profile;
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
    if (rankTitle) rankTitle.textContent = `${rank.current.title} · Lv.${lvlInfo.level}`;

    const xpFill = document.getElementById('hubXpFill');
    if (xpFill) {
      xpFill.style.width = `${(rank.progress * 100).toFixed(1)}%`;
      xpFill.style.background = rank.current.accent;
    }
    const xpLabel = document.getElementById('hubXpLabel');
    if (xpLabel) {
      xpLabel.textContent = rank.next
        ? `${p.xp.toLocaleString()} / ${rank.next.minXp.toLocaleString()} XP → ${rank.next.name}`
        : `${p.xp.toLocaleString()} XP · MAX RANK`;
    }

    const starCount = document.getElementById('hubStarsCount');
    if (starCount) starCount.textContent = `${totalStars}/${CFG.TOTAL_STARS}`;

    const achBtnLabel = document.getElementById('hubAchCount');
    if (achBtnLabel) achBtnLabel.textContent = `${achCount}/${CFG.ACHIEVEMENTS.length}`;

    const versionTag = document.getElementById('hubVersionTag');
    if (versionTag) versionTag.textContent = `v${CFG.APP_VERSION}`;

    // Determine Continue Campaign level
    const highest = Math.max(1, Math.min(CFG.CAMPAIGN_LEVELS.length, p.highestLevelUnlocked || 1));
    const continueCfg = CFG.CAMPAIGN_LEVELS[highest - 1];
    const btnPlay = document.getElementById('btnPlayCampaign');
    const playSub = document.getElementById('btnPlayCampaignSub');
    if (btnPlay) {
      btnPlay.textContent = highest > 1 ? `CONTINUE · LVL ${continueCfg.level}` : 'PLAY CAMPAIGN · LVL 1';
    }
    if (playSub) {
      playSub.textContent = `${continueCfg.title} · ${formatMMSS(continueCfg.duration)} · Quota ${continueCfg.quota}`;
    }

    // Limitless card stats
    const limSub = document.getElementById('btnLimitlessSub');
    if (limSub) {
      limSub.textContent = snap.limitless.bestWave > 0
        ? `Best Wave ${snap.limitless.bestWave} · ${snap.limitless.bestScore.toLocaleString()} pts`
        : 'No timer · Smart adaptive AI';
    }

    // Quick stats row
    const sBest = document.getElementById('statBestScore');
    if (sBest) sBest.textContent = p.bestScore.toLocaleString();
    const sLvl = document.getElementById('statBestLevel');
    if (sLvl) sLvl.textContent = `${Math.min(CFG.CAMPAIGN_LEVELS.length, highest)}/10`;
    const sRx = document.getElementById('statBestReaction');
    if (sRx) sRx.textContent = formatMs(p.bestReactionMs);

    // Difficulty buttons
    document.querySelectorAll('[data-difficulty]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.difficulty === p.settings.difficulty);
    });

    // Toggles
    const setCheck = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(val);
    };
    setCheck('toggleSound', p.settings.soundEnabled);
    setCheck('toggleMusic', p.settings.musicEnabled);
    setCheck('toggleShake', p.settings.shakeEnabled);
    setCheck('toggleHaptics', p.settings.hapticsEnabled);
    setCheck('toggleSoundPause', p.settings.soundEnabled);
    setCheck('toggleMusicPause', p.settings.musicEnabled);
    setCheck('toggleShakePause', p.settings.shakeEnabled);
    setCheck('toggleHapticsPause', p.settings.hapticsEnabled);

    const onIcon = document.getElementById('iconSoundOn');
    const offIcon = document.getElementById('iconSoundOff');
    if (onIcon && offIcon) {
      onIcon.classList.toggle('hidden', !p.settings.soundEnabled);
      offIcon.classList.toggle('hidden', p.settings.soundEnabled);
    }

    document.body.classList.toggle('reduced-motion', !p.settings.shakeEnabled);
  }

  function renderCampaignMap() {
    const grid = document.getElementById('campaignGrid');
    const totalEl = document.getElementById('campaignTotalStars');
    if (!grid) return;

    const snap = WS.DB.getSnapshot();
    if (totalEl) totalEl.textContent = `${WS.DB.getTotalStars()} / ${CFG.TOTAL_STARS} ★`;

    grid.innerHTML = CFG.CAMPAIGN_LEVELS.map((cfg) => {
      const rec = snap.levels[cfg.level] || { unlocked: cfg.level === 1, stars: 0, bestScore: 0, bestGrade: '' };
      const locked = !rec.unlocked;
      const isBoss = cfg.level === 10;
      return `
        <button type="button" class="level-tile ${locked ? 'locked' : ''} ${rec.cleared ? 'cleared' : ''} ${isBoss ? 'boss' : ''}" data-campaign-level="${cfg.level}" ${locked ? 'disabled' : ''}>
          <div class="level-tile-top">
            <span class="level-num">${String(cfg.level).padStart(2, '0')}</span>
            <span class="level-dur">${formatMMSS(cfg.duration)}</span>
          </div>
          <div class="level-tile-title">${cfg.title}</div>
          <div class="level-tile-tag">${locked ? 'LOCKED' : cfg.unlockTag}</div>
          <div class="level-tile-stars">${locked ? '🔒' : renderStarsInline(rec.stars, 15)}</div>
          <div class="level-tile-meta">
            <span>Q:${cfg.quota}</span>
            <span>${rec.bestScore > 0 ? rec.bestScore.toLocaleString() : '—'}</span>
          </div>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('[data-campaign-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lvl = Number(btn.dataset.campaignLevel);
        WS.Audio.playUiClick();
        closeModals();
        if (WS.Game) WS.Game.startCampaignLevel(lvl);
      });
    });
  }

  function renderAchievementsModal() {
    const snap = WS.DB.getSnapshot();
    const p = snap.profile;
    const rank = WS.Progression.getRankForXp(p.xp);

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

  function renderDataModal() {
    const snap = WS.DB.getSnapshot();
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

    const installBtn = document.getElementById('btnInstallPwa');
    if (installBtn) {
      installBtn.classList.toggle('hidden', WS.Updater.isNativeAndroid() || !WS.Updater.canInstall());
    }

    const iosHint = document.getElementById('iosInstallHint');
    if (iosHint) {
      const showIos = !WS.Updater.isNativeAndroid() && !WS.Updater.isStandalone() && WS.Updater.isIOS();
      iosHint.classList.toggle('hidden', !showIos);
    }

    // Recent History
    const histEl = document.getElementById('historyList');
    if (histEl) {
      if (!snap.history || snap.history.length === 0) {
        histEl.innerHTML = '<div class="history-empty">No completed runs yet. Play Campaign or Limitless to record history.</div>';
      } else {
        histEl.innerHTML = snap.history.slice(0, 6).map((h) => {
          const title = h.mode === 'limitless' ? `∞ Limitless · W${h.wave || 0}` : `LVL ${h.level || 1} ${h.cleared ? '✓' : '×'}`;
          const extra = h.mode === 'limitless' ? `${h.score || 0} pts` : `${h.stars || 0}★ · ${h.score || 0}`;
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
      ? `Update v${info.remoteVersion} available! Install in-place without losing progress.`
      : 'A new update is ready! Tap to refresh cleanly — your progress is safe.';
    banner.classList.remove('hidden');
  }

  function bindUI() {
    // Hub primary navigation
    document.getElementById('btnPlayCampaign').addEventListener('click', () => {
      WS.Audio.playUiClick();
      const highest = Math.max(1, Math.min(CFG.CAMPAIGN_LEVELS.length, WS.DB.getSnapshot().profile.highestLevelUnlocked || 1));
      if (WS.Game) WS.Game.startCampaignLevel(highest);
    });

    document.getElementById('btnOpenCampaign').addEventListener('click', () => {
      WS.Audio.playUiClick();
      openModal('modalCampaign');
    });

    document.getElementById('btnPlayLimitless').addEventListener('click', () => {
      WS.Audio.playUiClick();
      if (WS.Game) WS.Game.startLimitless();
    });

    document.getElementById('btnOpenAchievements').addEventListener('click', () => {
      WS.Audio.playUiClick();
      openModal('modalAchievements');
    });

    document.getElementById('btnOpenData').addEventListener('click', () => {
      WS.Audio.playUiClick();
      openModal('modalData');
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        WS.Audio.playUiClick();
        closeModals();
      });
    });

    // Difficulty selector
    document.querySelectorAll('[data-difficulty]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        WS.Audio.playUiClick();
        await WS.DB.saveProfile({ settings: { difficulty: btn.dataset.difficulty } });
      });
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

    // Update Banner Apply
    document.getElementById('btnApplyUpdateBanner').addEventListener('click', async () => {
      WS.Audio.playUiClick();
      await WS.Updater.applyUpdate();
    });

    document.getElementById('btnDismissUpdateBanner').addEventListener('click', () => {
      document.getElementById('updateBanner').classList.add('hidden');
    });

    // Install PWA
    document.getElementById('btnInstallPwa').addEventListener('click', async () => {
      WS.Audio.playUiClick();
      const outcome = await WS.Updater.promptInstall();
      const statusEl = document.getElementById('updateStatusText');
      if (statusEl) {
        statusEl.textContent = outcome === 'accepted' ? 'App installed to your home screen!' : 'Install prompt dismissed.';
      }
      renderDataModal();
    });

    // Save custom GitHub Pages update URL & check updates
    document.getElementById('btnSaveUpdateUrl').addEventListener('click', async () => {
      const input = document.getElementById('inputUpdateUrl');
      const val = input ? input.value.trim() : '';
      await WS.DB.saveProfile({ settings: { updateUrl: val } });
      const statusEl = document.getElementById('updateStatusText');
      if (statusEl) statusEl.textContent = val ? 'Update source URL saved!' : 'Using default hosted version.json.';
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
          statusEl.textContent = `New version v${res.remoteVersion} found! ${(res.notes && res.notes[0]) || ''}`;
          if (applyBtn && res.canApplyInPlace) applyBtn.classList.remove('hidden');
        } else {
          statusEl.textContent = res.message || `Up to date (v${res.currentVersion}).`;
        }
      }
    });

    document.getElementById('btnApplyUpdateModal').addEventListener('click', () => {
      WS.Updater.applyUpdate();
    });

    // Export / Import JSON backup
    document.getElementById('btnExportSave').addEventListener('click', () => {
      WS.Audio.playUiClick();
      const json = WS.DB.exportBackupJson();
      const filename = `whitespace-backup-v${WS.Updater.getInstalledVersion()}.json`;
      const statusEl = document.getElementById('dataActionStatus');
      if (WS.Updater.isNativeAndroid() && typeof window.WhitespaceAndroid.exportBackupFile === 'function') {
        const ok = window.WhitespaceAndroid.exportBackupFile(filename, json);
        if (statusEl) statusEl.textContent = ok ? 'Choose where to save or share your backup!' : 'Backup export failed.';
        return;
      }
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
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
        const text = await file.text();
        await WS.DB.importBackupJson(text);
        if (statusEl) statusEl.textContent = 'Progress restored from backup!';
        WS.Audio.playAchievement();
        renderDataModal();
        renderHub();
      } catch (err) {
        if (statusEl) statusEl.textContent = `Import failed: ${err.message}`;
      } finally {
        fileInput.value = '';
      }
    });

    // Double-confirm progress reset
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
      renderDataModal();
      renderHub();
    });

    // React to DB updates & updater notifications
    WS.DB.onChange(() => {
      renderHub();
    });
    WS.Updater.onUpdateAvailable((info) => {
      showUpdateBanner(info);
    });
    WS.Updater.onInstallAvailable(() => {
      renderDataModal();
    });
    WS.Updater.onNativeProgress((pct, msg) => {
      const statusEl = document.getElementById('updateStatusText');
      if (statusEl && msg) statusEl.textContent = msg;
      const bannerText = document.getElementById('updateBannerText');
      if (bannerText && msg) bannerText.textContent = msg;
      const bannerBtn = document.getElementById('btnApplyUpdateBanner');
      if (bannerBtn) {
        if (pct >= 0 && pct < 100) bannerBtn.textContent = `${pct}%`;
        else bannerBtn.textContent = 'UPDATE';
      }
    });
  }

  WS.UI = {
    init() {
      bindUI();
      renderHub();
    },
    renderHub,
    openModal,
    closeModals,
    queueToast,
    renderStarsInline
  };
})();
