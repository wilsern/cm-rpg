# World 3 Ancient Desert (live: Chapter 1 since 2.18.0, Chapters 2 to 4 since 2.19.0, Chapters 5 and 6 since 2.20.0, Chapters 7 and 8 since 2.21.0)

World Map → Ancient Desert → Enter. Since 2.18.1 it is open for every child from the start (owner's decision, 25 December 2026):
neither World 2 nor the Guardian Saga is needed (`world3Unlocked` in `src/world/world-registry.js`). The three lessons still open the story.

- `src/world3/`, `assets/world3/`: copied from the private repository `cm-rpg-world3`; the same files as in beta 2.30.0. Never edit
  them here.
- `src/world3-door.js`: the only connection. World 3 stands in its own shadow root, writes only `w3` and gold, and closes at bedtime.
- Two tablets: messages start with `w3-` and pass `src/world3/net/wire.js`. The first tablet runs the rules, the second walks its own
  hero itself. Each child needs the three lessons on its own tablet; rewards are paid by each tablet to its own child.
- Save: `players[i].w3`. An unfinished chapter is in `w3.story.run` (Chapter 1) or `w3.story.runs[id]`. Older versions keep
  these fields untouched, so going back loses nothing.
- `assets/sounds/`: recordings the owner has approved one by one; the sources are in `CREDITS.txt`.
- Off: Parent Panel, confirmed Knowledge Stars, Star Shop. Stars are collected and wait.

## The way back

Branch `backup/live-2.20.0` is the version before (Chapters 1 to 6), `backup/live-2.19.0` the one with Chapters 1 to 4, `backup/live-2.18.1` the one with Chapter 1 only, `backup/live-2.17.0` the one without World 3. To go back: revert the release commit under a new version number and push. Never
force-push.
