# Architecture standards

## Stack

- Static PWA: plain ES modules loaded by the browser. No bundler, no framework. Three.js r187 is vendored
  (minified) under `vendor/three/` and loaded through an import map, only when 3D is used.
- Everything runs in the browser. Persistence is `localStorage` key `cm-rpg-save-v2` (save version 2, repaired by
  `fix()` in `src/systems/migrate-v1.js`).
- About 86 modules. Keep modules small and single-purpose; split before a file passes about
  400 lines.

## State and loop

- `G` in `src/app/game-state.js` holds the live session: mode, hero, the forest's monsters (`mons`), the
  island's (`imons`), World 2 state, drops, effects, area, partner, network role. `P()` returns the player in play;
  `G.store` is the save.
- `src/app/loop.js` is the **only** `requestAnimationFrame` loop. It calls `update` (`src/world/update.js`),
  network ticks and the renderer facade. Never start a second loop; dialog animations must stop when their
  canvas leaves the page.
- UI actions use `onAct(name, fn)` (`src/ui/actions.js`): buttons carry `data-act`/`data-arg`. Do not add
  per-render listeners to long-lived elements.
- Dialogs are `openModal(html)` / `closeModal()`. While a modal is open the hero is safe (mode is not `play`).

## Layers (keep the direction)

```
rules (pure)   src/combat/*, src/world/mission.js, island.js, stages.js, learning/*   ← unit-testable, no DOM
world/sim      src/world/update.js, spawner, monster-ai, island-mons, companions     ← uses G, no drawing
ui             src/ui/*                                                               ← DOM, text via t()
render         src/render-2d/*, src/render-3d/*  (read G, never change game state)
net            src/net/*   (host authority; never trusts guest numbers beyond clamped ranges)
```

## Areas and worlds

- An *area* is a map with its own size, obstacles, drawing and monsters (`src/world/areas.js`, `AREA_IDS`).
  Today: `forest` (2000×1400), `island` (2400×1600), `world2` (2600×1800; Canvas only, the renderer facade
  drops 3D on entry). `setArea()` switches the live `W`/`H`; forest-only code must use `FW`/`FH`.
- A new world = a new area module (layout + walkable rules), its own monster list or kinds, its own mission
  file, and drawing in both renderers. Never edit the forest's random layout: its picture is fingerprinted by a
  unit test.

## Saves

- New player fields: add to `newPlayer()` and repair in `fix()` (type checks, ranges, allowed IDs). Progress that
  must not be skipped is derived (the mission step is recomputed from claimed objectives; `cleanWorld2()` in
  `world2-mission.js` does the same for World 2).
- Unique rewards are recorded by ID and paid once (`claimed`, `G.rewarded`).
- The production save key `cm-rpg-save-v2` never changes; the beta build uses its own key (`cm-beta-rpg-save-v2`)
  and never reads production saves automatically.
- Bump `SAVE_VERSION` only when old data needs a real conversion, not for new optional fields.

## Adding a system safely

1. Pure rules module with unit tests.
2. Hook into the loop or the existing tick that owns it (`update`, `slowTick`, a renderer's sync).
3. Text in all three languages.
4. Drawing in 2D and, if it is in the world, 3D (or a documented 2D-only reason).
5. If it touches monsters, rewards or positions: decide host vs each tablet, and extend the protocol
   (`multiplayer.md`).
