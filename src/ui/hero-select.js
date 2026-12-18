// Hero select: two hero slots per tablet. Each slot picks Luna (fighter), Mimi (archer) or Coco (magician)
// and a name. (The 3D hero select with 360° rotation replaces this in M3.)
import { G, P } from '../app/game-state.js';
import { esc, ri } from '../app/util.js';
import { t } from '../i18n/index.js';
import { TOWN } from '../world/map.js';
import { CHARACTERS, CHAR_IDS } from '../characters/character-data.js';
import { maxHp } from '../combat/combat-rules.js';
import { heroesList, spawn } from '../world/spawner.js';
import { save } from '../systems/save-manager.js';
import { drawHero } from '../render-2d/canvas-renderer.js';
import { spritesReady } from '../render-2d/sprites.js';
import { openModal, closeModal } from './dialogs.js';
import { onAct } from './actions.js';
import { questHud } from './hud.js';
import { net, startNet, familyCode, statusText, failedDialog } from '../net/session.js';
import { isSleeping } from '../systems/bedtime.js';

// Two-tablet choice: play alone, host (tablet A) or join (tablet B). Needs the family code from the Parent Panel.
function netRow() {
  const code = familyCode(), role = net.role;
  const b = (r, key) => `<button type="button" class="${role === r ? 'on' : ''}" data-act="net" data-arg="${r}" aria-pressed="${role === r}" ${r !== 'solo' && !code ? 'disabled' : ''}>${esc(t(key))}</button>`;
  return `<div class="netrow"><b>${esc(t('net.title'))}</b><div class="seg" role="group" aria-label="${esc(t('net.title'))}">${b('solo', 'net.solo')}${b('host', 'net.host')}${b('guest', 'net.join')}</div><div class="netst" id="netSt">${esc(statusText())}</div><p class="tip">${esc(t(code ? 'net.tip' : 'net.needCode'))}</p></div>`;
}

const charLabel = id => `${t('char.' + id)} · ${t('cls.' + CHARACTERS[id].cls)}`;

export function openMenu() {
  G.playing = false; questHud();
  const cards = G.store.players.map((p, i) => `<div class="pc"><canvas class="pv" data-pv="${i}" width="200" height="200" aria-label="${esc(charLabel(p.char))}"></canvas><div class="chname">${esc(charLabel(p.char))}</div><div class="chars" role="group" aria-label="${esc(t('menu.pickHero'))}">${CHAR_IDS.map(id => `<button type="button" class="ch${p.char === id ? ' on' : ''}" data-act="char" data-arg="${i},${id}" aria-pressed="${p.char === id}"><img src="assets/characters/2d/${id}-front.webp" alt=""><span>${esc(t('char.' + id))}</span></button>`).join('')}</div><input id="pn${i}" data-input="name" data-arg="${i}" value="${esc(p.name)}" maxlength="10" aria-label="${esc(t('menu.name'))}"><div class="sm">${esc(t('menu.stats', { lvl: p.lvl, gold: p.gold }))}</div><button type="button" class="btn" data-act="play" data-arg="${i}">${esc(t('menu.start'))}</button></div>`).join('');
  openModal(`<h2 class="big">${esc(t('app.title'))}</h2><p class="lead">${esc(t('menu.lead'))}</p><div class="pick">${cards}</div>${netRow()}<p class="tip">${esc(t('menu.tip'))}</p>`);
  drawPreviews();
}

function drawPreviews(tries = 0) {
  let missing = false;
  document.querySelectorAll('[data-pv]').forEach(cn => {
    const c = cn.getContext('2d'), p = G.store.players[+cn.dataset.pv], g = c.createRadialGradient(100, 110, 10, 100, 100, 140);
    g.addColorStop(0, '#5a4a6a'); g.addColorStop(1, '#0c0907'); c.fillStyle = g; c.fillRect(0, 0, 200, 200);
    drawHero(c, 100, 182, p, 0, 1, 1.65, 'front');
    if (!spritesReady(p.char)) missing = true;
  });
  if (missing && tries < 20 && G.mode === 'modal') setTimeout(() => drawPreviews(tries + 1), 150);
}

export function play(i) {
  if (isSleeping()) return;   // bedtime: the sleep screen stays
  G.store.cur = i === 1 ? 1 : 0; const p = P(); if (p.hp <= 0) p.hp = maxHp(p);
  Object.assign(G.hero, { x: TOWN.x + 40 + ri(-20, 20), y: TOWN.y + 120, tx: null, ty: null, face: 1, dir: 'front', walk: 0, inv: 1, atShop: false, atObel: false, ignore: null });
  G.drops = []; G.playing = true;
  if (G.isHost && G.mons.filter(m => !m.boss).length < 6) { const hs = heroesList(); for (let k = 0; k < 10; k++) spawn(hs); }
  save(); closeModal();
  if (net.role === 'guest' && net.pm.status === 'failed') failedDialog();
}

onAct('play', i => play(+i));
onAct('net', role => { startNet(role); openMenu(); });
onAct('char', arg => {
  const [i, id] = String(arg).split(',');
  if (CHARACTERS[id]) { const p = G.store.players[+i]; p.char = id; p.color = CHARACTERS[id].color; save(); }
  openMenu();
});
onAct('input:name', el => { const i = +el.dataset.arg; G.store.players[i].name = el.value.trim().slice(0, 10) || t('menu.defaultName', { n: i + 1 }); save(); });
