# World, quest and dungeon design

## What a world contains

Story introduction, a map (in-game map screen), exploration places, NPCs with dialogue, a main quest line, side
quests, regular enemies, mini-bosses, a final boss, chests and hidden spots, rewards, completion tracking, and
save/resume in the right place. Paradise Island (`src/world/island.js`, `mission.js`, `island-play.js`,
`island-mons.js`, `ruins-puzzle.js`, `src/ui/island-ui.js`) and World 2 (`src/world/world2-*.js`,
`src/ui/world2-journal-map.js`, `src/render-2d/world2-*.js`) are the reference implementations.

## Pattern for a new world

1. **Layout module**: size, places (`{id, x, y, r}`), land/water/walls, `walkable(x, y)`, obstacles, decorations
   from the world's *own* seeded random generator (never consume another world's sequence).
2. **Reachability test**: grid walk from the arrival point proves every place and mission spot can be reached
   (and that locked spots cannot be reached before their gate opens).
3. **Mission module (pure)**: an ordered list of objectives; `advance(p, id)` only from the previous step;
   rewards `[xp, gold]` paid once; gates as saved IDs; `cleanX()` repairs saves and recomputes the step.
4. **Play module**: per-frame touches (edge-triggered: one dialog per approach), NPC talks, shrines, puzzles.
5. **Enemies**: kinds with life, defence, unblockable, speed, sight; zones with max counts; fixed guard groups for
   the mission; waves; a boss with critical questions.
6. **Screens**: dialogue with portrait and read-aloud, trials, completion screen, map with locks and travel.
7. **Travel in**: a gate from an existing world (boat, door) with an unlock rule.

## Pacing and duration

- Aim for 2–3 hours for a full world when asked: about 8–10 objectives of 10–20 minutes, plus optional side
  quests. Make the duration configurable through enemy life, wave sizes, and how many questions a trial asks.
- Each step names one clear thing to do (quest line plus map sparkle). Kids aged 6–7: short sentences, a lot of
  praise, no dead ends, no penalties for exploring.
- A missed jump or a wrong puzzle tile costs nothing; only battles cost hearts.

## Existing worlds (verify in code)

- **Forest**: 5 stages with stage bosses and the Demon King, then harder rounds; camp, shop, blacksmith, Fairy
  Village; boat cove to the island.
- **Paradise Island**: Coconut Beach, Island Village, Waterfall Lagoon, Sky Cliff, Ancient Ruins, Crystal Cave,
  Rainbow Bay; 9 objectives (Rainbow Bay optional). Completing it unlocks World 2.
- **World 2 — Enchanted Forest** (area `world2`, 2D): stages `entrance, fairy, leaf1, leaf2, leaf3, ruins, leaf4,
  shadow-king` with rewards in `W2_REWARDS`; 4 spirit leaves; each story stage opens an illustrated room
  (Ranger Hut … Heart Chamber); 16 optional rooms and 6 side challenges; Twin Rune Trial for two tablets;
  journal map with 8 regions. Replaying a finished room gives no extra rewards.
- "World 1 — Initial Adventure" corresponds to the forest stages (Paradise Island is the bridge to World 2);
  confirm with the parent before renaming anything in the game.
