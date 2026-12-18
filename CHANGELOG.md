# Changelog

## 2.0.0-m1.2 — 2026-12-18 — Luna, Mimi and Coco in the 2D game

- The two hero slots now each pick **Luna** (bunny fighter), **Mimi** (cat archer) or **Coco** (puppy magician), replacing V1's drawn hero and its colour choice.
- The heroes are 2D sprites cut from the character turnaround sheet (`docs/reference/luna-mimi-coco-turnaround.png`), in `assets/characters/2d/`. There are 5 views per hero: front, front-diagonal, back, left and right. Luna's right view is her left view mirrored, because the sheet's side views face the same way.
- The hero turns to face the way it walks, with a walking bounce. A weapon of Magic rarity or better glows under the hero's feet.
- Old saves: V1 hero slot 1 becomes Luna and slot 2 becomes Mimi; names, levels and gear are kept.
- Not changed yet: all three fight the same way. Class attacks and specials (Sword Storm, Triple Arrow, Meteor Spell) are M4.
- **Still missing:** the real rigged 3D models (`luna.glb`, `mimi.glb`, `coco.glb`) for M3. These sprites are for the 2D renderer only and are not a substitute for them.
- Equipment no longer changes the hero's look in 2D (it shows in the bag); V1's drawn hero is kept as a fallback if a sprite fails to load.
- Tests: 30 unit tests and 29 end-to-end checks pass in desktop Chrome. New checks: hero choice is saved; all sprites load; the hero faces the walking direction.

## 2.0.0-m1.1 — 2026-12-18 — Milestone 1: standalone 2D game

Source of truth: V1 = 小勇士大冒险 Claude artifact, version 1797591004-37fc, kept unchanged in `legacy/v1-artifact/index.html` (SHA-256 e8897c3ac5422339a552d997e54b87d83084918193667b69ebea42f6bc3b6abd).

### Carried over from V1 (behaviour unchanged)

- 2D Canvas world, lighting, monsters, bosses and effects
- Four-subject questions (maths, Chinese, Malay, English), with the same generators and word lists
- Per-question countdown, where time-out counts as wrong
- Stages:
  - monster count
  - obelisk trial, restarting on time-out
  - boss with a critical question; a time-out refills the boss and resets the seal
- Levels, life, potions, camp healing and teleport
- Equipment, rarities and chests, plus the shop with money questions
- Two hero slots per tablet; V1 parent settings and answer records

### Changed

- The single file is split into ES modules (`src/`) with no build step
- Fast answers no longer deal double damage, as asked on the 18 Dec voice call. The countdown stays.
- Read-aloud uses the Web Speech API only. V1's Claude voice is not available outside artifacts. For Malay, an Indonesian voice is used if the tablet has no Malay voice; with neither, the game shows text only and says so.
- Web fonts are removed so the game works offline; tablet system fonts are used.
- Saves:
  - stored under `cm-rpg-save-v2`
  - V1's key `xiaoyongshi-rpg-v1` is read and converted on first launch and left in place
  - items gain a base index so their names show in every language

### Removed for now

- Two-tablet play over the Claude artifact room. It cannot work outside claude.ai and returns on PeerJS in M2.

### New

- Interface in Chinese, Bahasa Melayu and English (`src/i18n/`), switchable per tablet
- Parent Panel with a 4-digit PIN (adult multiplication question to reset)
- Save export/import code, which also accepts raw V1 save JSON
- Version, offline status, storage protection, install and update buttons
- PWA:
  - manifest and icons
  - service worker caching every file under `cm-rpg-<BUILD.version>`
  - updates wait for the next launch
  - persistent storage request
- `BUILD.version` in `build-info.js` and this changelog
- Tests:
  - 29 unit tests in the browser
  - 26 end-to-end checks in headless desktop Chrome
  - an offline-file-list check
  - a GitHub Pages deploy workflow

### Test results (desktop Chrome, headless, 18 Dec 2026)

26/26 end-to-end checks passed, including the 29 unit tests:

- Correct answers hit for the attack value only; wrong answers and time-outs cost a heart
- Beating a monster pays out once; chest, sell and buy each ask their question
- Trial time-out restarts; the trial breaks the seal; a low boss asks the critical question; answering it clears the stage
- A critical time-out refills the boss and resets the seal
- PIN set, and a wrong PIN is refused
- No untranslated text in Chinese, Malay or English across the panel, battle, shop and menu
- A V1 save converts; export/import works across devices
- Manifest and icons are valid; 46/46 files are cached; offline reload starts the game

### Not yet tested: needs the tablets

- [ ] Installs as an app on each tablet and opens fullscreen
- [ ] Airplane-mode single-player session on each tablet
- [ ] Read-aloud voices available on each tablet (Chinese, Malay, English)
- [ ] Frame rate and feel on the realme Pad X and the second tablet
