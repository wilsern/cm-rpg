# Gameplay systems

## Core rule

A right answer is the only way to attack. Answer speed never changes damage (the parent decided this). Wrong
answers cost one heart unless blocked; running out of time restarts the question. Bosses need critical questions.

## Characters (existing)

| Hero | Class | Bonus | Special (full power bar) | Abilities (0 / 1 / 2 power) |
|---|---|---|---|---|
| Luna | Fighter | +2 HP | Sword Storm | Sword Slash · Shield Defence (half damage, blocks next hit) · Heavy Strike (×2) |
| Mimi | Archer | +1 on first hit | Triple Arrow | Arrow Shot · Multi Arrow (+half to 2 nearby) · Critical Shot (×2.5) |
| Coco | Magician | 1 hint per battle | Meteor Spell | Magic Bolt · Healing Magic (half, +2 hearts) · Crystal Explosion (×1.5, area) |

Rules live in `src/characters/classes.js` and `src/combat/abilities.js`; damage pipeline in `src/ui/battle.js`
(base attack → class/combo → ability → companion → enemy defence in `combat-rules.js`, never below 1).

## Stats

- Existing: level, XP, hearts (HP), attack (weapon), defence (helm, armour, shield, Crystal Charm), power bar,
  gold, potions.
- Planned (not built): MP and mana potions, a magic stat. If added: keep hearts as HP, give MP only to ability
  costs (replacing or alongside the power bar, which the parent must decide), add mana potions to the shop, and
  migrate saves with defaults.

## Items and economy (child-friendly)

- Gold sources: monsters, chests, quest objectives (paid once), crystal shards, selling items.
- Sinks: potions (7 gold), mystery box (15), blacksmith upgrades (15/25/40/60).
- Keep prices small and round; a child should afford a potion after 2–3 battles.
- No real money, no loot boxes bought with money, no pay-to-win, no gambling mechanics. Mystery boxes are bought
  only with game gold and always give an item.

## Collection, pets, companions

- Cards: one per monster kind; the 4 forest monster cards unlock the pet Little Star (heals 1 heart after a win).
- World 2 Pet Sanctuary (`PET_SPECIES` in `src/systems/cards.js`, screens in `src/ui/cards.js`): 6 species,
  rescue/adopt, treats, feeding and play animations, bond capped at 30 with evolution at 10 and 30, pet race
  (Run/Jump, no failure), treasure hunts, Pet House decor and bath. Rewards are paid once, when an animation
  completes; cancelling (closing, hero switch, bedtime, hidden page) pays nothing.
- World 2 "Run Away" from battles is a Parent Panel option (`world2RunAway`, off by default).
- Companions (single-player only, Parent Panel switch): the two unchosen heroes follow; Luna/Mimi +1 damage per
  right answer, Coco 1 heart every third right answer. In Host/Join mode nobody follows.

## Trading (planned design, not implemented)

Give, exchange and transfer between the two players' heroes:

1. Proposer opens a trade with offered items/gold; the other tablet sees it and adds theirs.
2. Both confirm. The **host** validates ownership and amounts against its copy of both offers and commits
   atomically: one message with a trade ID; both tablets apply the same result once (ID recorded like rewards).
3. Cancel at any time before commit; a disconnect cancels an uncommitted trade. A committed trade is replayed
   after reconnect at most once.
4. Tests: double-click, disconnect mid-trade, replay after reconnect, insufficient gold, item already sold.

Note that each tablet owns its own saves today, so the host must also send the guest's side to apply, and the
guest must refuse a trade that its own save cannot satisfy.

Optional shared vault: same rules, stored on the host with per-item IDs.
