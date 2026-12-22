# Testing and quality assurance

## Layout

- **Unit tests**: `tests/unit/*.test.js`, run in a browser through `tests/index.html` (`window.__results`).
  Pure rules: questions, saves and migration, loot, combat, abilities, mission, island layout and reachability,
  puzzles.
- **Main browser suite**: `tests/e2e/run.mjs` (Playwright, `CHROME_PATH` or system Chrome) imports `m4.mjs`,
  `m3.mjs`, `island.mjs`, `mission.mjs`, `island3.mjs`, `net.mjs`. Headless WebGL works through SwiftShader.
  `npm test` = precache check + this suite (it also loads the unit page). 119 checks at 2.5.1.
- **World 2, pets and release** (also run by `.github/workflows/stable-release-check.yml` on pull requests to
  `main`):
  - node: `tests/world2-expedition.mjs`, `tests/pet-care.mjs`, `tests/world2-painted.mjs`
  - browser: `tests/e2e/production-release.mjs`, `world2-room-map.mjs`, `world2-expedition.mjs`,
    `world2-twin-room.mjs`, `world2-rooms.mjs`, `world2-painted.mjs`, `pet-care.mjs`, `pet-house.mjs`
    (screenshots go to `test-artifacts/`)
- Expect every check to pass; report the counts. Never change an expected value (such as the forest layout
  hash) just to make a test pass.

## Writing checks

- Drive the real UI (click `data-act` buttons, answer through the answer buttons) and read state through the test
  hook `window.__cmrpg` (available with `?test=1`).
- Wait for conditions, not fixed times (`waitForFunction`); slow machines make fixed waits flaky.
- Battles in tests: give the hero a strong weapon, remove roaming enemies and loot chests that could open their
  own dialogs, and switch companions off when exact damage matters.
- Multiplayer: two browser contexts and a local PeerServer; cover connect, sync, guest hits, rewards once,
  reconnect, version refusal, bedtime, travel.
- Visual work: take screenshots (2D and 3D) and look at them before describing the result.

## Coverage checklist

Touch input and tap-to-walk; Canvas and 3D rendering; movement and collisions; combat and abilities;
inventory, shop, smith; quests and saves (reload mid-mission); languages; speech button; bedtime; PIN;
offline reload; service-worker update; PWA install flow; two-client play and reconnect.

## Needs a real tablet (never claim from automated tests)

FPS, battery drain and heat (realme Pad X), touch feel, speech voices installed, install prompt, real Wi-Fi
latency and reconnects, sound volume.
