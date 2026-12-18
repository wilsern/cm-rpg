// Quiz battles from V1. A correct answer hits; a wrong answer or time-out lets the monster hit back.
// Bosses end with a critical question; running out of time on it refills the boss and resets the seal.
// Change from V1 (voice-call request): no double damage for fast answers.
import { G, P, float, burst } from '../app/game-state.js';
import { $, esc, clamp } from '../app/util.js';
import { t } from '../i18n/index.js';
import { W, H, TOWN, OBEL } from '../world/map.js';
import { makeQ } from '../learning/questions.js';
import { atk, def, block, maxHp, strike, refillBoss } from '../combat/combat-rules.js';
import { save } from '../systems/save-manager.js';
import { beep } from '../systems/audio.js';
import { drawPortrait } from '../render-2d/canvas-renderer.js';
import { openModal, closeModal } from './dialogs.js';
import { onAct } from './actions.js';
import { showQ, setMsg, later, currentQ } from './quiz.js';
import { hud, hearts, questHud } from './hud.js';

export function startBattle(m) {
  G.foe = m; const p = P();
  const name = esc(t((m.boss ? 'boss.' : 'mon.') + m.k));
  openModal(`<div class="bt"><canvas id="fcv" width="250" height="190" aria-label="${esc(t('battle.aria'))}"></canvas><div><div class="fn${m.boss ? ' boss' : ''}">${m.boss ? esc(t('battle.boss')) + ' ' : ''}${name} <span>${esc(t('battle.level', { n: m.lvl }))}</span></div><div class="mhp"><i id="fhp"></i></div><div class="lbl" id="fhpt"></div><div class="lbl">${esc(t('battle.yourHp'))}</div><div class="hearts" id="php"></div><div class="lbl">${esc(t('battle.stats', { a: atk(p), d: def(p) }))}</div></div></div><div id="qbox"></div><div class="row"><button type="button" class="btn2" data-act="run">${esc(t('battle.run'))}</button></div>`);
  bhud(); drawPortrait(); nextBattleQ();
}

export function bhud() {
  const foe = G.foe; if (!foe) return; const p = P();
  if ($('fhp')) $('fhp').style.width = (foe.hp / foe.max * 100) + '%';
  if ($('fhpt')) $('fhpt').textContent = t('battle.monHp', { a: foe.hp, b: foe.max });
  if ($('php')) $('php').innerHTML = hearts(p.hp, maxHp(p));
}

const critTime = () => G.store.settings.time ? Math.max(8, Math.round(G.store.settings.time * .75)) : 15;
function nextBattleQ() {
  const foe = G.foe; if (!foe) return;
  if (foe.boss && foe.hp <= Math.max(2, atk(P()))) { const q = makeQ(); q.crit = true; showQ(q, battleAns, critTime()); }
  else showQ(makeQ(), battleAns);
}
function shakeF() { const f = $('fcv'); if (f) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); } }

// Monster hits back (or the shield blocks). Returns true when the hero is knocked out.
export function hurt(q, pre) {
  const p = P();
  if (!q.crit && Math.random() < block(p)) setMsg(t('battle.blocked', { pre, ans: q.ans }), 'bad');
  else {
    p.hp = Math.max(0, p.hp - 1); setMsg(t('battle.hurt', { pre, ans: q.ans }), 'bad'); beep(140, .25, .05, 'sawtooth');
    document.querySelector('.card')?.classList.add('shake'); setTimeout(() => document.querySelector('.card')?.classList.remove('shake'), 400);
  }
  bhud(); hud();
  if (p.hp <= 0) { setMsg(t('battle.ko'), 'bad'); later(lose, 1800); save(); return true; }
  save(); return false;
}

function battleAns(ok, info = {}) {
  const p = P(), m = G.foe, q = currentQ(); if (!m) return;
  if (q.crit) {
    if (ok) { m.flash = .5; burst(m.rx, m.ry - 60, 60, '#ffe070', 220, .8, 3); setMsg(t('battle.critHit'), 'good'); shakeF(); strike(m, 99, true); save(); if (!G.isHost) waitHost(m); return; }
    if (info.timeout) { bossFail(m); return; }
    if (!hurt(q, t('battle.pre.wrong'))) later(nextBattleQ, 2000);
    return;
  }
  if (ok) {
    let d = atk(p); const combo = p.streak >= 3 && p.streak % 3 === 0; if (combo) d++;
    m.flash = .35; burst(m.rx, m.ry - (m.boss ? 60 : 22), 16, '#ffd27a', 150, .5, 3); beep(880, .1, .08);
    setMsg(t(combo ? 'battle.combo' : 'battle.hit', { d }), 'good'); shakeF();
    strike(m, d);
    bhud(); save();
    if (G.foe !== m || G.rewarded.has(m.id)) return;
    if (m.hp <= 0) { if (!G.isHost) waitHost(m); return; }
    later(nextBattleQ, 900); return;
  }
  if (!hurt(q, t(info.timeout ? 'battle.pre.timeout' : 'battle.pre.oops'))) later(nextBattleQ, 2000);
}

// Guest only: the last hit is shown at once, but the reward comes from the host. If the host's answer is late
// (for example the Wi-Fi dropped), the battle closes and the reward is paid when it arrives.
function waitHost(m) {
  setMsg(t('battle.wait'), 'good');
  document.querySelectorAll('.ans .a').forEach(b => { b.disabled = true; });
  later(() => { if (G.foe === m && !G.rewarded.has(m.id)) closeModal(); }, 2500);
}

function bossFail(m) {
  const p = P(); refillBoss(m); p.seal = false; save(); bhud();
  setMsg(t('battle.bossFail'), 'bad');
  later(() => { closeModal(); G.hero.x = OBEL.x - 70; G.hero.y = OBEL.y + 50; G.hero.tx = null; G.hero.inv = 2; questHud(); }, 2600);
}

export function lose() {
  const p = P(); p.hp = maxHp(p); G.hero.x = TOWN.x + 40; G.hero.y = TOWN.y + 120;
  closeModal(); G.hero.inv = 2; float(G.hero.x, G.hero.y - 80, t('float.rested'), '#fff'); save();
}

function runAway() {
  const m = G.foe, hero = G.hero;
  if (m) {
    const d0 = Math.hypot(m.x - hero.x, m.y - hero.y) || 1; m.x += (m.x - hero.x) / d0 * 110; m.y += (m.y - hero.y) / d0 * 110;
    const d = Math.hypot(hero.x - m.rx, hero.y - m.ry) || 1;
    hero.x = clamp(hero.x + (hero.x - m.rx) / d * 60, 30, W - 30); hero.y = clamp(hero.y + (hero.y - m.ry) / d * 60, 50, H - 20);
  }
  closeModal(); hero.inv = 2.5;
}
onAct('run', runAway);
