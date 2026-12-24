# World 3, Chapter 1 Sunrise Gate (live since 2.18.0)

World Map → Ancient Desert → Enter. Since 2.18.1 it is open for every child from the start (owner's decision, 25 December 2026):
neither World 2 nor the Guardian Saga is needed (`world3Unlocked` in `src/world/world-registry.js`). The three lessons still open the story.

- `src/world3/`, `assets/world3/`: copied from the private repository `cm-rpg-world3`; the same files as in beta 2.26.0. Never edit
  them here.
- `src/world3-door.js`: the only connection. World 3 stands in its own shadow root, writes only `w3` and gold, and closes at bedtime.
- Two tablets: messages start with `w3-` and pass `src/world3/net/wire.js`. The first tablet runs the rules, the second walks its own
  hero itself. Each child needs the three lessons on its own tablet; rewards are paid by each tablet to its own child.
- Save: `players[i].w3`. Version 2.17.0 keeps this field untouched, so going back loses nothing.
- Off: Parent Panel, confirmed Knowledge Stars, Star Shop. Stars are collected and wait.

## The way back

Branch `backup/live-2.17.0` is the version before. To go back: revert the release commit under a new version number and push. Never
force-push.
