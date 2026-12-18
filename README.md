# 小勇士大冒险 · CM RPG (V2)

A learning RPG for two children on two Android tablets. Fight monsters by answering maths, Chinese, Malay and English questions, beat the stage boss, collect gear, and buy and sell at the camp shop using real sums.

This repository is the standalone version of the game that started as a Claude artifact (V1). You own all of it: plain HTML, CSS and JavaScript ES modules, with no build step and no outside services at runtime.

## Status: Milestone 1 (build 2.0.0-m1.2)

| Milestone | What it brings | Status |
| --- | --- | --- |
| M1 | V1's 2D game as a standalone, installable, offline app; Luna, Mimi and Coco as 2D heroes; Chinese, Malay and English interface; Parent Panel with PIN; save export/import | **Built; desktop tests pass; tablet tests pending** |
| M2 | Two tablets together over PeerJS (host and guest, 5 × 3 s reconnect), Parent Panel notices, bedtime, Wake Lock | Not started |
| M3 | Three.js renderer, Fairy Village, Luna, Mimi and Coco as rigged GLB characters | Not started; needs the GLB files |
| M4 | Class attacks and specials, weapon level-up, monster cards and pet, combo attack, five stages with the demon king | Not started |
| M5 | Tablet acceptance: FPS, battery, heat | Not started |

**Single-player only in M1.** V1's two-tablet play used a Claude-only connection that does not exist outside claude.ai; it returns in M2 on PeerJS. Until then, the original artifact keeps working for two-tablet play.

## Run it on your computer

Service workers need `localhost` or HTTPS, so open the game through a local server, not by double-clicking the file.

```
node tools/serve.mjs          # then open http://localhost:8080/
```

Any static server works too, for example `python -m http.server 8080`.

## Put it online (GitHub Pages)

1. Create a GitHub repository and push this folder to its `main` branch.
2. In the repository: **Settings → Pages → Source: GitHub Actions**.
3. Every push to `main` now runs `.github/workflows/pages.yml` and publishes the site at `https://<your-name>.github.io/<repo>/`.

Any HTTPS static host works the same way (Netlify, Cloudflare Pages, your own server). HTTPS is required for installing the app and, from M2, for PeerJS.

## Install on the tablets

Open the site in Chrome on each tablet, then use the Chrome menu → **Install app** (or **Add to Home screen**). The Parent Panel also shows an Install button when Chrome offers one. After the first launch online, single-player works with no connection.

## Moving the twins' progress from the artifact

Saves on claude.ai and on your new site are separate. To carry them over, the current artifact needs a small "Export save" button (a change to V1 that has not been made; it needs your approval). Its output is pasted into **Parent Panel → Save backup → Import save**. Without it, V2 starts fresh.

## Parent Panel

The **家长 / Parents / Ibu bapa** button opens it behind a 4-digit PIN, which is set on first use. A forgotten PIN can be reset by answering an adult multiplication question. It holds:

- the interface language
- the question settings
- answer records per child and subject
- save export and import
- version, offline readiness and storage protection
- the install and update buttons

All settings are per tablet.

## Updating the game

1. Change the code.
2. Bump `version` in `build-info.js` (the service-worker cache is named after it).
3. Run `node tools/make-precache.mjs` if you added, removed or renamed files.
4. Add a `CHANGELOG.md` entry, commit and push.

Installed tablets download the new version in the background and switch to it on the next launch, or straight away from the Parent Panel's update button.

## Tests

```
npm install            # once; installs playwright-core (no browser download)
npm test               # checks the offline file list, then runs the browser tests
```

The tests use your installed Chrome (`CHROME_PATH` if it is not at `/usr/bin/google-chrome`). Unit tests can also be opened directly at `http://localhost:8080/tests/index.html`. Two-tablet play, speed, battery and heat can only be accepted on the real tablets; those checks are listed in the plan and recorded in `CHANGELOG.md`.

## Folder map

| Path | What is there |
| --- | --- |
| `index.html`, `src/ui/styles.css` | Page and styles |
| `build-info.js` | `BUILD.version`, shared by the page and the service worker |
| `sw.js`, `precache-list.js`, `manifest.webmanifest` | Offline cache and app install |
| `src/app/` | Start-up, shared game state, frame loop, renderer flag |
| `src/learning/` | Question generators and word lists |
| `src/i18n/` | Interface text: `zh.js`, `ms.js`, `en.js` (same keys) |
| `src/world/` | Map, monsters, spawning, per-frame update |
| `src/combat/` | Damage rules, rewards, items |
| `src/render-2d/` | The 2D Canvas renderer (V1's drawing) and the hero sprite loader |
| `assets/characters/2d/` | Luna, Mimi and Coco 2D sprites (5 views each), cut from the turnaround sheet |
| `docs/reference/` | The Luna, Mimi and Coco turnaround sheet, the reference for the 3D models |
| `src/systems/` | Saves and V1 migration, audio, read-aloud, PWA |
| `src/ui/` | Dialogs, battle, shop, bag, hero select, Parent Panel, controls |
| `legacy/v1-artifact/` | The original V1 file, read-only, for reference (SHA-256 e8897c3a…) |
| `tests/`, `tools/` | Tests, local server, offline-list tools |
