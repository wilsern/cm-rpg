// Hero select from V1: two hero slots per tablet, name and colour, then start.
// (Luna, Mimi and Coco with the 360° preview replace this in M3.)
import { G, P } from '../app/game-state.js';
import { esc, ri } from '../app/util.js';
import { t } from '../i18n/index.js';
import { TOWN } from '../world/map.js';
import { COLORS } from '../characters/character-data.js';
import { maxHp } from '../combat/combat-rules.js';
import { heroesList, spawn } from '../world/spawner.js';
import { save } from '../systems/save-manager.js';
import { drawHero } from '../render-2d/canvas-renderer.js';
import { openModal, closeModal } from './dialogs.js';
import { onAct } from './actions.js';
import { questHud } from './hud.js';

export function openMenu() {
  G.playing = false; questHud();
  const cards = G.store.players.map((p, i) => `<div class="pc"><canvas class="pv" data-pv="${i}" width="160" height="160" aria-label="${esc(t('menu.preview'))}"></canvas><input id="pn${i}" data-input="name" data-arg="${i}" value="${esc(p.name)}" maxlength="10" aria-label="${esc(t('menu.name'))}"><div class="sw">${COLORS.map(c => `<button type="button" class="c${p.color === c ? ' on' : ''}" style="background:${c}" data-act="color" data-arg="${i},${c}" aria-label="${esc(t('menu.color'))}"></button>`).join('')}</div><div class="sm">${esc(t('menu.stats', { lvl: p.lvl, gold: p.gold }))}</div><button type="button" class="btn" data-act="play" data-arg="${i}">${esc(t('menu.start'))}</button></div>`).join('');
  openModal(`<h2 class="big">${esc(t('app.title'))}</h2><p class="lead">${esc(t('menu.lead'))}</p><div class="pick">${cards}</div><p class="tip">${esc(t('menu.tip'))}</p>`);
  document.querySelectorAll('[data-pv]').forEach(cn => {
    const c = cn.getContext('2d'), p = G.store.players[+cn.dataset.pv], g = c.createRadialGradient(80, 90, 10, 80, 80, 110);
    g.addColorStop(0, '#5a4a30'); g.addColorStop(1, '#0c0907'); c.fillStyle = g; c.fillRect(0, 0, 160, 160); drawHero(c, 80, 140, p, 0, 1, 1.45);
  });
}

export function play(i) {
  G.store.cur = i === 1 ? 1 : 0; const p = P(); if (p.hp <= 0) p.hp = maxHp(p);
  Object.assign(G.hero, { x: TOWN.x + 40 + ri(-20, 20), y: TOWN.y + 120, tx: null, ty: null, face: 1, walk: 0, inv: 1, atShop: false, atObel: false, ignore: null });
  G.drops = []; G.playing = true;
  if (G.isHost && G.mons.filter(m => !m.boss).length < 6) { const hs = heroesList(); for (let k = 0; k < 10; k++) spawn(hs); }
  save(); closeModal();
}

onAct('play', i => play(+i));
onAct('color', arg => { const [i, c] = String(arg).split(','); if (COLORS.includes(c)) { G.store.players[+i].color = c; save(); } openMenu(); });
onAct('input:name', el => { const i = +el.dataset.arg; G.store.players[i].name = el.value.trim().slice(0, 10) || t('menu.defaultName', { n: i + 1 }); save(); });
