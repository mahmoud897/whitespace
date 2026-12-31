/* WHITESPACE v2.0.0 — Android APK GitHub Releases OTA + PWA Install/Update Manager */
(() => {
  'use strict';

  const WS = (window.WS = window.WS || {});
  const CFG = WS.CONFIG;

  let deferredInstallPrompt = null;
  let swRegistration = null;
  let waitingWorker = null;
  let pendingUpdateInfo = null;
  const updateListeners = new Set();
  const installListeners = new Set();
  const progressListeners = new Set();

  function isNativeAndroid() {
    return Boolean(window.WhitespaceAndroid && typeof window.WhitespaceAndroid.isNativeAndroid === 'function' && window.WhitespaceAndroid.isNativeAndroid());
  }

  function getInstalledVersion() {
    if (isNativeAndroid() && typeof window.WhitespaceAndroid.getVersionName === 'function') {
      try {
        const v = window.WhitespaceAndroid.getVersionName();
        if (v) return String(v);
      } catch (_) {}
    }
    return CFG.APP_VERSION;
  }

  function getInstalledBuild() {
    if (isNativeAndroid() && typeof window.WhitespaceAndroid.getVersionCode === 'function') {
      try {
        const b = Number(window.WhitespaceAndroid.getVersionCode());
        if (Number.isFinite(b) && b > 0) return b;
      } catch (_) {}
    }
    return CFG.BUILD_NUMBER;
  }

  function isHttpOrigin() {
    return window.location.protocol === 'http:' || window.location.protocol === 'https:';
  }

  function isStandalone() {
    if (isNativeAndroid()) return true;
    try {
      const m = window.matchMedia && (
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: standalone)').matches
      );
      return Boolean(m || window.navigator.standalone === true);
    } catch (_) {
      return false;
    }
  }

  function isIOS() {
    const ua = window.navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  }

  function compareSemver(a, b) {
    const pa = String(a || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b || '0.0.0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) > (pb[i] || 0)) return 1;
      if ((pa[i] || 0) < (pb[i] || 0)) return -1;
    }
    return 0;
  }

  function normalizeVersionUrl(rawUrl) {
    const trimmed = String(rawUrl || '').trim();
    if (!trimmed) return './version.json';
    if (trimmed.endsWith('version.json')) return trimmed;
    return `${trimmed.replace(/\/+$/, '')}/version.json`;
  }

  function parseGitHubRepo(rawValue) {
    const s = String(rawValue || '').trim();
    if (!s) return CFG.GITHUB_REPO || '';
    const m = s.match(/github\.com\/([^/\s]+\/[^/\s#?]+)/i);
    if (m) return m[1].replace(/\.git$/i, '');
    if (/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(s)) return s;
    return '';
  }

  function emitUpdate(info) {
    pendingUpdateInfo = info;
    updateListeners.forEach((fn) => {
      try { fn(info); } catch (_) {}
    });
  }

  function emitInstall(available) {
    installListeners.forEach((fn) => {
      try { fn(available); } catch (_) {}
    });
  }

  function emitProgress(pct, msg) {
    progressListeners.forEach((fn) => {
      try { fn(pct, msg); } catch (_) {}
    });
  }

  function watchInstallingWorker(worker) {
    if (!worker) return;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) {
        waitingWorker = worker;
        emitUpdate({
          version: 'new',
          notes: ['A fresh build is downloaded and ready to install in-place without losing your progress.'],
          canApplyInPlace: true
        });
      }
    });
  }

  function init() {
    if (isNativeAndroid()) {
      // Check GitHub Releases quietly in the background after launch
      setTimeout(() => { checkForUpdates().catch(() => {}); }, 2600);
      return;
    }

    window.addEventListener('beforeinstallprompt', (ev) => {
      ev.preventDefault();
      deferredInstallPrompt = ev;
      emitInstall(true);
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      emitInstall(false);
    });

    if (isHttpOrigin() && 'serviceWorker' in navigator) {
      window.addEventListener('load', async () => {
        try {
          const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
          swRegistration = reg;
          if (reg.waiting) {
            waitingWorker = reg.waiting;
            emitUpdate({
              version: 'new',
              notes: ['Update ready to apply in-place. Your IndexedDB progress stays untouched.'],
              canApplyInPlace: true
            });
          }
          reg.addEventListener('updatefound', () => {
            watchInstallingWorker(reg.installing);
          });
          setTimeout(() => { checkForUpdates().catch(() => {}); }, 2200);
        } catch (err) {
          console.warn('[Updater] SW register failed:', err);
        }
      });

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });
    }
  }

  async function checkGitHubReleaseApk(repo) {
    const currentVersion = getInstalledVersion();
    const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
    const resp = await fetch(apiUrl, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!resp.ok) throw new Error(`GitHub HTTP ${resp.status}`);
    const release = await resp.json();
    const remoteVersion = String(release.tag_name || '').replace(/^v/i, '').trim() || currentVersion;
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const apkAsset = assets.find((a) => String(a.name || '').toLowerCase().endsWith('.apk'));
    const notes = release.body ? String(release.body).split(/\r?\n/).filter(Boolean).slice(0, 4) : [];
    const isNewer = compareSemver(remoteVersion, currentVersion) > 0;

    if (isNewer && apkAsset && apkAsset.browser_download_url) {
      const info = {
        status: 'update-available',
        currentVersion,
        remoteVersion,
        apkUrl: apkAsset.browser_download_url,
        releaseUrl: release.html_url || '',
        notes,
        canApplyInPlace: true
      };
      emitUpdate(info);
      return info;
    }

    return {
      status: 'up-to-date',
      currentVersion,
      remoteVersion,
      apkUrl: apkAsset ? apkAsset.browser_download_url : '',
      notes,
      canApplyInPlace: false,
      message: `You're on the latest APK build (v${currentVersion}).`
    };
  }

  async function checkForUpdates(customUrl = '') {
    const currentVersion = getInstalledVersion();
    const saved = customUrl || (WS.DB ? (WS.DB.getSnapshot().profile.settings.updateUrl || '') : '');
    const repo = parseGitHubRepo(saved);

    // Native Android APK checks GitHub Releases directly for a newer signed .apk
    if (isNativeAndroid() && repo) {
      try {
        return await checkGitHubReleaseApk(repo);
      } catch (err) {
        return {
          status: 'error',
          currentVersion,
          remoteVersion: null,
          notes: [],
          canApplyInPlace: false,
          message: `Update check failed (${err && err.message ? err.message : 'offline'}). Your game works offline!`
        };
      }
    }

    const hasCustom = Boolean(String(saved).trim());
    if (!isHttpOrigin() && !hasCustom) {
      return {
        status: 'local-mode',
        currentVersion,
        remoteVersion: currentVersion,
        notes: [],
        canApplyInPlace: false,
        message: 'Running locally (file://). Download the signed Android APK from GitHub Releases or set a GitHub repo below.'
      };
    }

    try {
      if (swRegistration) {
        await swRegistration.update().catch(() => {});
      }
      const targetBase = normalizeVersionUrl(hasCustom ? saved : './version.json');
      const sep = targetBase.includes('?') ? '&' : '?';
      const resp = await fetch(`${targetBase}${sep}t=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const meta = await resp.json();
      const remoteVersion = String(meta.version || currentVersion);
      const isNewer = compareSemver(remoteVersion, currentVersion) > 0 || (meta.build && Number(meta.build) > getInstalledBuild());

      if (isNewer || waitingWorker) {
        const info = {
          status: 'update-available',
          currentVersion,
          remoteVersion,
          notes: Array.isArray(meta.notes) ? meta.notes : [],
          canApplyInPlace: Boolean(isHttpOrigin() && swRegistration)
        };
        emitUpdate(info);
        return info;
      }

      return {
        status: 'up-to-date',
        currentVersion,
        remoteVersion,
        notes: Array.isArray(meta.notes) ? meta.notes : [],
        canApplyInPlace: false,
        message: `You're on the latest build (v${currentVersion}).`
      };
    } catch (err) {
      return {
        status: 'error',
        currentVersion,
        remoteVersion: null,
        notes: [],
        canApplyInPlace: false,
        message: `Update check failed (${err && err.message ? err.message : 'offline'}). Your installed game still works offline!`
      };
    }
  }

  async function applyUpdate() {
    if (isNativeAndroid()) {
      const info = pendingUpdateInfo;
      if (info && info.apkUrl && typeof window.WhitespaceAndroid.downloadAndInstallApk === 'function') {
        window.WhitespaceAndroid.downloadAndInstallApk(info.apkUrl, info.remoteVersion || '');
        return true;
      }
      if (info && info.releaseUrl && typeof window.WhitespaceAndroid.openExternalUrl === 'function') {
        window.WhitespaceAndroid.openExternalUrl(info.releaseUrl);
        return true;
      }
      return false;
    }

    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
      setTimeout(() => window.location.reload(), 1600);
      return true;
    }
    if (swRegistration) {
      await swRegistration.update().catch(() => {});
      if (swRegistration.waiting) {
        swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
        setTimeout(() => window.location.reload(), 1600);
        return true;
      }
    }
    if (isHttpOrigin()) {
      window.location.reload();
      return true;
    }
    return false;
  }

  async function promptInstall() {
    if (!deferredInstallPrompt) return 'unavailable';
    try {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      emitInstall(false);
      return choice && choice.outcome ? choice.outcome : 'dismissed';
    } catch (_) {
      return 'error';
    }
  }

  WS.Updater = {
    init,
    isNativeAndroid,
    getInstalledVersion,
    getInstalledBuild,
    isHttpOrigin,
    isStandalone,
    isIOS,
    canInstall: () => !isNativeAndroid() && Boolean(deferredInstallPrompt),
    promptInstall,
    checkForUpdates,
    applyUpdate,
    getPendingUpdate: () => pendingUpdateInfo,
    onUpdateAvailable: (fn) => {
      updateListeners.add(fn);
      if (pendingUpdateInfo) fn(pendingUpdateInfo);
      return () => updateListeners.delete(fn);
    },
    onInstallAvailable: (fn) => {
      installListeners.add(fn);
      return () => installListeners.delete(fn);
    },
    onNativeProgress: (fn) => {
      progressListeners.add(fn);
      return () => progressListeners.delete(fn);
    },
    _onNativeProgress: (pct, msg) => {
      emitProgress(pct, msg);
    }
  };
})();
