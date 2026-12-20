// What happens as a hero walks about Paradise Island (plan step I2): place names and locks, talking to people,
// the crystal shrines, the cave door and the Guardian, Pip's shells and treasure, the healing well and the shop.
// Called once per frame by world/update.js while the hero is on the island; no listeners, no loops of its own.
import { G, P, burst, float } from '../app/game-state.js';
import { t } from '../i18n/index.js';
import { maxHp } from '../combat/combat-rules.js';
import { save } from '../systems/save-manager.js';
import { beep } from '../systems/audio.js';
import { hud } from '../ui/hud.js';
import { openShop } from '../ui/shop.js';
import { openTalk, openIslandTrial, progress, payOut, openComplete } from '../ui/island-ui.js';
import { NPCS, SHRINES, CAVEDOOR, WELL, ISHOP, SHELLS, DIG, gate, placeOf } from './island.js';
import { SHELL_N, isl, objective, done, fragCount, visit, placeOpen, lockHint, ladderOpen, bayOpen, pickShell, claimSide } from './mission.js';

let hintT = -9;
export const syncGates = (p = P()) => { gate.ladder = ladderOpen(p); };
const near = (o, r) => Math.hypot(G.hero.x - o.x, G.hero.y - o.y) < r;
const say = (txt, col = '#ffe9a0') => float(G.hero.x, G.hero.y - 110, txt, col);

function talkTo(id) {
  const p = P(), o = objective(p), s = isl(p);
  if (id === 'crab') return o === 'arrive' ? openTalk('crab', ['crab.1', 'crab.2', 'crab.3'], () => progress('arrive')) : openTalk('crab', ['crab.idle']);
  if (id === 'elder') {
    if (o === 'arrive') return openTalk('elder', ['elder.early']);
    if (o === 'elder') return openTalk('elder', ['elder.1', 'elder.2', 'elder.3', 'elder.4'], () => progress('elder'));
    if (o === 'home') return openTalk('elder', ['elder.end.1', 'elder.end.2'], () => { if (progress('home')) setTimeout(openComplete, 300); });
    if (o === 'frag1' || o === 'frag2' || o === 'frag3') return openTalk('elder', ['elder.hint.' + o]);
    if (o === 'cave' || o === 'guardian') return openTalk('elder', ['elder.hint.cave']);
    return openTalk('elder', ['elder.after']);
  }
  if (id === 'pip') {
    if (!bayOpen(p)) return openTalk('pip', ['pip.early']);
    if (!s.talked.includes('pip')) return openTalk('pip', ['pip.ask'], () => { if (!s.talked.includes('pip')) s.talked.push('pip'); save(); });
    if (s.shells.length < SHELL_N) return openTalk('pip', ['pip.more'], null, { n: s.shells.length });
    if (!done(p, 'shells')) return openTalk('pip', ['pip.thanks'], () => { payOut(claimSide(p, 'shells')); save(); });
    return openTalk('pip', [done(p, 'treasure') ? 'pip.after' : 'pip.dig']);
  }
}
function shrine(sh) {
  const p = P();
  if (done(p, sh.id)) return say(t('shrine.got'));
  if (objective(p) !== sh.id) return say(t(lockHint(sh.place) || 'isl.lock.elder'), '#ffd0a0');
  openIslandTrial({
    title: t('shrine.title.' + sh.id), lead: t('shrine.lead', { n: 3 }), n: 3,
    subjects: sh.id === 'frag3' ? ['zh', 'ms', 'en'] : null,   // the ruins ask about words; step I3 turns this into the floor-tile puzzle
    onWin: () => { if (progress(sh.id)) { burst(sh.x, sh.y - 60, 70, '#e8c8ff', 200, 1.1, 3); say(t('shrine.done', { n: sh.id.slice(-1), c: fragCount(p) }), '#e8c8ff'); syncGates(p); } }
  });
}
function door() {
  const p = P(), o = objective(p);
  if (!done(p, 'cave')) {
    if (o !== 'cave') return say(t('door.locked'), '#e8c8ff');
    if (progress('cave')) { burst(CAVEDOOR.x + 60, CAVEDOOR.y - 40, 90, '#d8b8ff', 220, 1.2, 4); openTalk('guardian', ['door.lead']); }
    return;
  }
  if (o === 'guardian') return openIslandTrial({ title: t('guard.title'), lead: t('guard.lead'), n: 3, crit: true, onWin: () => { if (progress('guardian')) say(t('guard.calm'), '#ffb0d8'); } });
  say(t('guard.wait'));
}
function dig() {
  const p = P();
  openIslandTrial({ title: t('dig.title'), lead: t('dig.lead'), n: 1, onWin: () => { const pay = claimSide(p, 'treasure'); if (pay) { payOut(pay); say(t('dig.got'), '#ffe066'); burst(DIG.x, DIG.y - 20, 80, '#ffd040', 200, 1.2, 4); save(); } } });
}

// Returns true when it opened a dialog (the caller then stops for this frame).
export function islandTick(dt) {
  const p = P(), hero = G.hero; syncGates(p);
  // places: a name banner, a visit, or the reason it is still locked
  const pl = placeOf(hero.x, hero.y);
  if (pl && pl.id !== hero.place) {
    if (placeOpen(p, pl.id)) { if (visit(p, pl.id)) save(); if (G.T - (hero.placeT || -9) > 1.5) { hero.placeT = G.T; float(hero.x, hero.y - 110, t('place.' + pl.id), '#ffe9a0'); } }
    else if (G.T - hintT > 2.5) { hintT = G.T; float(hero.x, hero.y - 110, `${t('place.' + pl.id)} · ${t(lockHint(pl.id))}`, '#ffd0a0'); }
  }
  hero.place = pl ? pl.id : null;
  // touching things opens them once per approach
  let k = null;
  for (const n of NPCS) if (near({ x: n.x, y: n.y + 22 }, 56)) k = 'npc:' + n.id;
  for (const sh of SHRINES) if (near(sh, 46)) k = 'sh:' + sh.id;
  if (near(CAVEDOOR, 46)) k = 'door';
  if (near(ISHOP, 32)) k = 'shop';
  if (done(p, 'shells') && !done(p, 'treasure') && near(DIG, 40)) k = 'dig';
  if (k !== hero.tk) {
    hero.tk = k;
    if (k) {
      if (k.startsWith('npc:')) talkTo(k.slice(4));
      else if (k.startsWith('sh:')) shrine(SHRINES.find(s => 'sh:' + s.id === k));
      else if (k === 'door') door();
      else if (k === 'shop') openShop();
      else if (k === 'dig') dig();
      if (G.mode !== 'play') return true;
    }
  }
  // Pip's rainbow shells: walk over them
  if (bayOpen(p) && isl(p).talked.includes('pip')) for (const sh of SHELLS) if (near(sh, 30) && pickShell(p, sh.id)) {
    beep(990, .08); beep(1320, .1, .08); burst(sh.x, sh.y - 6, 20, '#ffb0d8', 90, .7, 2.5);
    say(t('shell.got', { n: isl(p).shells.length }), '#ffb0d8'); save();
  }
  // the healing well (like the camp fire)
  if (near(WELL, 75) && p.hp < maxHp(p)) { G.healT += dt; if (G.healT > 1.5) { G.healT = 0; p.hp++; float(hero.x, hero.y - 70, t('float.heal1'), '#ff8a7a'); hud(); save(); } }
  return false;
}
