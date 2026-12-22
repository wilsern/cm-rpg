# Graphics, characters and animation

## Characters

- Source of truth: `docs/reference/luna-mimi-coco-turnaround.png`. Luna: white bunny, gold crown, red ribbon,
  red cape, sword and shield. Mimi: lavender cat, pink flower, green cloak, bow. Coco: cream lop-eared bunny,
  purple wizard hat, staff, spellbook.
- 2D: sprites cut from the sheet, `assets/characters/2d/<char>-<view>.webp`. Views: front, front45, back45, back,
  sideL, sideR (diagonals mirrored). Sheet views that do not match their labels are not used.
- 3D: GLB per hero in `assets/characters/3d/` with clips idle, walk, run, attack, special, hit, victory, defeat
  (see the README there). Until real files exist, the procedural stand-ins must stay labelled "temporary model".
  Never use the 2D sheet as a substitute for a 3D model.

## World art

- Forest and island are drawn by code in both renderers, in a soft, rounded, friendly style. World 2 uses
  painted WebP sheets in `assets/world2/` (terrain, grass, scenery, monsters, pets) plus Canvas room art, 2D only.
  Each world has its own palette.
- Room and pet animations run at 30 FPS only while their canvas is visible, and stop when it closes.
- Monsters are cute and friendly; a beaten monster bursts into sparkles. No blood, no scary faces.
- Ability and special effects: each has its own colour and shape so children can tell them apart.

## Placeholders

A placeholder may ship only when it is clearly marked in code and in the release notes, and is never described to
the parent as final. Identify missing assets explicitly rather than using unrelated art.

## Assets and performance

- WebP for sprites (quality about 90, trimmed); textures power-of-two where possible. The offline cache is a few MB
  today; keep it small (real GLB heroes will be the largest addition).
- 3D: merge static meshes with `bake()` (vertex colours) so a whole area is a few draw calls; budget 60 draw calls
  on the Low profile; quality profiles low/medium/high with adaptive render scale.
- Frame cap 30 FPS today (battery and heat on tablets). The target for capable devices may be 60 FPS, but only
  after measuring on the real tablets; degrade gracefully (2D renderer, Low profile).
- Do not add effects that cost stability; measure draw calls (`render.stats()`) in tests.
