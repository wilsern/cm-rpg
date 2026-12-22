# Feature status

Checked against the repository at build **2.5.1** (commit `600181b`, 22 Dec 2026). "Verified" means these passed
then on a desktop Chrome: `npm test` (119 browser checks plus the unit page), the four node checks
(`tests/world2-expedition.mjs`, `tests/pet-care.mjs`, `tests/world2-painted.mjs`, precache), and the eight World 2 /
pet / release browser tests in `tests/e2e/`. No speed, battery or heat measurements on the real tablets yet.
Re-check this file against the code before relying on it, and update it after every release.

## 1. Existing and working (tested)

| Area | What exists |
|---|---|
| Characters | Luna, Mimi, Coco from the official turnaround sheet (6 sprite views each in 2D); levels and XP; hearts (HP); attack and defence from equipment; class bonuses (Luna +2 HP, Mimi +1 on first hit, Coco 1 hint per battle) |
| Combat | Quiz battles (maths, Chinese, Malay, English); wrong answers cost a heart; timeouts; block chance; critical questions for bosses; power bar and specials; 9 abilities (3 per hero, 0/1/2 power); companions in single-player; World 2 "Run Away" option (Parent Panel, off by default) |
| Items and economy | Gold from monsters, chests and quests; 4 equipment slots with rarities; shop (potions, mystery box; selling); blacksmith +1 to +5; healing potions; crystal shards |
| Collection and pets | Monster cards (forest, island); pet Little Star; World 2 Pet Sanctuary with 6 pet species: rescue/adopt, feed, play and train, bond (cap 30) and evolution at 10/30, pet race, treasure hunts, illustrated Pet House with decor and bath |
| World 1: forest | 5 stages with bosses and the Demon King, then harder rounds; camp, shop, blacksmith, Fairy Village |
| Paradise Island | 7 places, boat after stage 1, 9-step mission, NPCs, map with travel, puzzles, cave waves, Crystal Guardian |
| World 2: Enchanted Forest | Unlocks after Paradise Island is complete; 8 story missions (entrance → Shadow Thorn King), 4 spirit leaves, 16 optional rooms (24 in all), 6 side challenges, painted assets, illustrated journal map (8 regions, zoom, travel to visited regions), shared Twin Rune Trial for two tablets, Twin Legendary Vault |
| Multiplayer | PeerJS host/join with family code (protocol 3); host-authoritative monsters, hits, kills; numbered rewards paid once (replay log 500, event dedup 5,000; kept across same-family host restarts); 5×3 s reconnect; version refusal; combo; island travel together; per-player missions; Twin Rune Trial turn-taking with independent rewards |
| Parent Panel | 4-digit PIN; bedtime windows, warnings, +15, skip; notices; languages; subjects; difficulty/timer; 2D/3D, quality, controls; companions; World 2 Run Away; island progress and restart; save export/import; install and update |
| Platform | PWA offline cache and update flow; wake lock; Web Speech read-aloud where voices exist; 2D Canvas (default) and Three.js 3D; separate beta channel (own save key, cache prefix and multiplayer room namespace) |

## 2. Existing but incomplete

| Area | Gap |
|---|---|
| 3D heroes | Temporary procedural models; real GLB files (8 animation clips) not made. Never call the 3D characters finished. |
| World 2 in 3D | 2D only by design: entering World 2 releases the 3D renderer and switches to Canvas (`src/render/renderer.js`). |
| Tablet performance | 30 FPS cap and adaptive scale in code; never measured on the realme Pad X. The docs ask for Realme Pad X acceptance tests. |
| Parent security | PIN is a local FNV hash in localStorage: it keeps children out, not a determined adult. |
| HP | Hearts only; no separate MP stat. |
| Hosting | GitHub Pages (stable `cm-rpg`, beta in a separate `cm-rpg-beta` repo). Self-hosted PeerServer possible; no Synology or Supabase use. |
| Changelog | Now current for 2.5.x and 2.2.3; the 2.2.0–2.2.2 island releases are only in commit messages. |

## 3. Planned, not implemented

- Trading and giving items or gold between players; a shared vault holding both players' items (design in
  `gameplay-systems.md` and `multiplayer.md`). The "Twin Legendary Vault" is a reward chest, not storage.
- MP and mana potions; a separate magic stat.
- Playtime limits per day (only bedtime windows exist).
- Parent control from an iPhone or another device (today the iPhone is only used to install and test the beta
  web app).
- Configurable world length (World 2 length is fixed by its rooms and battles).
- 60 FPS target on capable devices (cap is 30).
