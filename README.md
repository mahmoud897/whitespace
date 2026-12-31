# WHITESPACE v2.1

> **Claim the light. Outpace the void.**  
> Zero-library, full-screen monochrome reflex arcade game packaged as **both a real signed Android `.apk`** (built automatically via GitHub Actions) **and a PC/Web browser game**.

## What's New in v2.1.0
- **Full Mobile-First 4-Tab Hub (`PLAY` / `STORY` / `RANKS` / `MORE`)** — zero overflow, crisp Roboto sans typography, Android `textZoom(100)` lock, and zero HUD peeking behind result sheets.
- **10-Chapter Story Journey & Pre-Level Briefings** — narrative hook, objective, 3-star target, animated mini-diagrams for every mechanic (with `NEW` badges), tactical tip, and full Visual Field Guide inside *More*.
- **Transparent XP & 3-Star Breakdown** — itemized XP chips on every result screen, next-star hints, and a dedicated *How XP & Stars Are Calculated* guide inside *Ranks*.
- **Studio Canvas Animations** — spring pop-in targets, hit ghosts, directional streak sparks & diamond shards, Rush comet trails with rotated chevron, Siege red tether spokes, marching Chain guide dashes, rotating telegraph rings, damped harmonic shake, and micro hit-stop punch.
- **Quiet Non-Intrusive Notifications** — Update banner restricted strictly to the main hub; achievement/rank toasts deferred cleanly until after active rounds (tap to dismiss).

## Features
- **10 Escalating Campaign Levels** (`AWAKENING` → `THE SINGULARITY` 6-phase Boss Finale) with **Light Quota Races**, **Sudden Death Sprints**, and **3-Star + Grade (S/A/B/C)** mastery ratings (`30/30` total stars).
- **∞ Limitless Mode** with no end timer and an adaptive AI Void Director spanning **8 Threat Tiers** (`CALM` → `BEYOND`) and Wave-10 milestone heals.
- **9 Randomized Challenge Waves**: Pinpoint, Multi-Tap (2–5 dots), Open White Space, Chain (`1→2→3→4`), Multi-Touch Hold Anchor, Cascade Relay, Shrinking Blink, **Rush Runner**, and **Siege Closing Rings**.
- **Rush Momentum (`1.0× → 2.0× OVERDRIVE`)**: Faster clears accelerate breathers, boost XP/score, and evolve the spatial Web Audio pulse bed.
- **Persistent IndexedDB Database (`whitespace_db`, v2)** with automatic `localStorage` mirror, **XP & Player Levels**, **7 Ranks** (`Bronze` → `Radiant`), **20 Achievements**, run history, and **JSON Export / Import** backup.
- **True Immersive Android APK**: Native fullscreen hiding status & navigation bars, long-press disabled so `HOLD` targets feel crisp, native Android haptics, hardware Back button support, Android share-sheet JSON backups, and **1-tap in-app GitHub Releases OTA updater**.

## 1. Install on Android (Signed `.apk`)
1. Download `WHITESPACE-v2.0.0.apk` from **GitHub Releases** (`https://github.com/mahmoud897/whitespace/releases/latest`) — or grab the copy in `releases/` on your PC.
2. Tap the `.apk` on your phone to install (allow *Install unknown apps* once if prompted).
3. Launch **WHITESPACE** from your app drawer — it runs 100% offline in true fullscreen!

## 2. Weekly Updates Without Losing Any Progress
Every APK uses the **same package ID (`com.whitespace.game`)**, **same persistent signing key**, and **same stable WebView HTTPS origin (`https://appassets.androidplatform.net/assets/www/index.html`)**, so installing a new release keeps **100% of your levels, stars, XP, ranks, and achievements intact**.

To ship a new update:
1. Edit game files (`index.html`, `css/`, `js/`, `assets/`).
2. Bump `"version"` and `"build"` (integer, must increase!) in `version.json` (plus `APP_VERSION` / `BUILD_NUMBER` in `js/config.js` and `CACHE_VERSION` in `sw.js`).
3. Commit and push to `main`:
   ```bash
   git add .
   git commit -m "Release v2.1.0"
   git push
   ```
4. GitHub Actions automatically compiles a signed `WHITESPACE-v2.1.0.apk` and publishes GitHub Release `v2.1.0` (~2 minutes).
5. Open **WHITESPACE** on your phone → tap **UPDATE** on the banner (or **Phone & Updates → Check Updates**) → downloads with live progress and opens the Android in-place updater!

## 3. Play on PC
Double-click `index.html` directly in any browser (no server or build tools needed).

## Architecture
```
white-space/
├── .github/workflows/build-apk.yml   # Signed release APK builder + GitHub Releases publisher
├── android/                          # Minimal native Android WebView shell (com.whitespace.game)
├── assets/                           # Vector + PNG app icons
├── css/style.css                     # Mobile-first Swiss editorial design system
├── js/
│   ├── config.js                     # Levels, Limitless tiers, ranks, achievements, GITHUB_REPO
│   ├── db.js                         # IndexedDB v2 + mirror + v1 migration + JSON backup
│   ├── audio.js                      # Spatial stereo synth + adaptive pulse bed + native haptics
│   ├── progression.js                # XP curve, ranks, 3-star logic, achievement checks
│   ├── updater.js                    # Android GitHub Releases OTA + PWA updater
│   ├── campaign-ui.js                # Hub, 10-level map, trophy room, update/backup modal, toasts
│   └── game.js                       # Core multi-touch canvas loop & 9 challenge modes
├── index.html                        # Full-screen shell & modals
├── manifest.webmanifest              # PWA manifest
├── sw.js                             # Offline-first PWA Service Worker
└── version.json                      # Single source of truth for version & Android versionCode
```

*(Local signing keys in `.signing/` and downloaded builds in `releases/` are strictly gitignored.)*
