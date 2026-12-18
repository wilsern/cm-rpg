// Monster and boss spawning from V1 (runs on the host tablet).
import { G, P, burst } from '../app/game-state.js';
import { ri, pick } from '../app/util.js';
import { W, H, LAIR, inTown, nearLair, inForest } from './map.js';

export const MON_TYPES = ['slime', 'mush', 'bat', 'ghost'];

// Heroes the monsters react to: this tablet's hero and, in two-tablet play, the partner's.
export const partnerSrc = { get: () => null };
export function heroesList() {
  const hs = [];
  if (G.playing) hs.push({ x: G.hero.x, y: G.hero.y, b: G.foe ? G.foe.id : null, l: P().lvl, s: P().stage });
  const pt = partnerSrc.get();
  if (pt) hs.push({ x: pt.x, y: pt.y, b: pt.b, l: pt.l, s: pt.s });
  return hs;
}

export function spawn(hs) {
  const lv = hs.length ? Math.round(hs.reduce((s, h) => s + h.l, 0) / hs.length) : P().lvl;
  let x, y, tries = 0;
  do { x = ri(80, W - 80); y = ri(90, H - 60); tries++; }
  while ((inTown(x, y, 190) || nearLair(x, y, 170) || hs.some(h => Math.hypot(x - h.x, y - h.y) < 320)) && tries < 60);
  const dark = inForest(x, y), lvl = Math.max(1, lv + (dark ? 1 : 0) - (Math.random() < .4 ? 1 : 0));
  const k = dark ? pick(['bat', 'ghost', 'mush', 'ghost']) : pick(['slime', 'slime', 'mush', 'bat']);
  G.mons.push({ id: 'm' + G.tag + (++G.idN), k, x, y, rx: x, ry: y, lvl, hp: 2 + lvl, max: 2 + lvl, vx: 0, vy: 0, ct: 0, ph: Math.random() * 6 });
}

export function spawnBoss(hs) {
  const st = Math.max(P().stage, ...hs.map(h => h.s || 1)), lv = Math.max(P().lvl, ...hs.map(h => h.l)) + 1, hp = 3 + st * 3 + lv;
  G.mons.push({ id: 'boss' + G.tag + (++G.idN), k: pick(MON_TYPES), x: LAIR.x, y: LAIR.y, rx: LAIR.x, ry: LAIR.y, lvl: lv, hp, max: hp, boss: true, vx: 0, vy: 0, ct: 0, ph: 0 });
  burst(LAIR.x, LAIR.y - 30, 50, '#ff5a2a', 160, 1, 3);
}
