// Combat numbers and the host-side hit/kill rules from V1.
// The host applies every hit. A guest's hits travel to the host over PeerJS (netLink, set by the net modules).
import { G, burst } from '../app/game-state.js';
import { clamp } from '../app/util.js';
import { rewardKill } from './rewards.js';

export const maxHp = p => 4 + p.lvl;
export const atk = p => 1 + (p.eq.weapon ? p.eq.weapon.p : 0);
export const def = p => ['helm', 'armor', 'shield'].reduce((s, k) => s + (p.eq[k] ? p.eq[k].p : 0), 0);
export const block = p => Math.min(.6, def(p) * .07);
export const need = p => 5 * p.lvl;                       // XP to next level
export const stageNeed = p => Math.min(9, 3 + p.stage * 2); // monsters before the trial opens

export const netLink = { hit: null, heal: null, killed: null };

// This tablet's hero hits monster m. Host: applied now. Guest: shown at once, then the host decides.
export function strike(m, d, crit) {
  if (G.isHost || !netLink.hit) return applyHit(m.id, d, 'me', crit);
  const dmg = clamp(d | 0, 1, 24);
  m.hp = crit ? 0 : m.boss ? Math.max(1, m.hp - dmg) : Math.max(0, m.hp - dmg); m.pending = m.hp; m.flash = .3;
  netLink.hit(m.id, dmg, crit);
}
// Critical-question time-out: the boss gets all its life back (on the host too).
export function refillBoss(m) { m.hp = m.max; m.pending = null; if (!G.isHost) netLink.heal?.(m.id); }

// A boss cannot drop below 1 HP except from the critical question.
export function applyHit(id, d, by, crit) {
  const m = G.mons.find(x => x.id === id); if (!m) return;
  const dmg = clamp(d | 0, 1, 24);
  m.hp = crit ? 0 : m.boss ? Math.max(1, m.hp - dmg) : Math.max(0, m.hp - dmg);
  (m.hitters || (m.hitters = new Set())).add(by); m.flash = .3;
  if (m.hp <= 0) kill(m);
}

export function kill(m) {
  G.mons = G.mons.filter(x => x !== m);
  if (m.boss) G.bossT = 40;
  const info = { id: m.id, l: m.lvl, x: Math.round(m.x), y: Math.round(m.y), b: m.boss ? 1 : 0, k: m.k, by: [...(m.hitters || [])] };
  netLink.killed?.(info);
  onDead(info);
}

export function onDead(info) {
  if (!info || typeof info.id !== 'string') return;
  G.mons = G.mons.filter(x => x.id !== info.id);
  burst(+info.x || 0, (+info.y || 0) - 20, info.b ? 60 : 24, info.b ? '#ff8a3a' : '#c8a0ff', info.b ? 180 : 90, .9, 3);
  if (G.foe && G.foe.id === info.id) rewardKill(info, true);
  else if (Array.isArray(info.by) && info.by.includes('me')) rewardKill(info, false);
}
