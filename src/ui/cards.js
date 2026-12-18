// Card album and the pet screen (M4). Each card shows the monster and its name in Chinese, Malay and English,
// each with a read-aloud button, whatever the interface language.
import { G, P } from '../app/game-state.js';
import { esc } from '../app/util.js';
import { t, LANGS, LANG_NAMES } from '../i18n/index.js';
import { ALL_CARDS, MONSTER_CARDS, petReady } from '../systems/cards.js';
import { speak } from '../systems/voice.js';
import { drawMon, drawPet } from '../render-2d/canvas-renderer.js';
import { fanfare } from '../systems/audio.js';
import { openModal, closeModal } from './dialogs.js';
import { onAct } from './actions.js';

const VOICES = { zh: 'zh-CN', ms: 'ms-MY', en: 'en-US' };
const key = id => (id.startsWith('boss-') ? 'boss.' + id.slice(5) : 'mon.' + id);
export const cardName = (id, lang) => (lang ? LANGS[lang][key(id)] : t(key(id)));
const monOf = id => ({ k: id.startsWith('boss-') ? id.slice(5) : id, boss: id.startsWith('boss-'), ph: 0, flash: 0 });

function cardHtml(id, owned) {
  if (!owned) return `<div class="mcard none" aria-label="${esc(t('cards.unknown'))}"><div class="q">?</div></div>`;
  const names = ['zh', 'ms', 'en'].map(l => `<button type="button" class="nm" data-act="say-card" data-arg="${id}|${l}"><b>${esc(cardName(id, l))}</b><small>${esc(LANG_NAMES[l])}</small></button>`).join('');
  return `<div class="mcard${id.startsWith('boss-') ? ' boss' : ''}"><canvas data-card="${id}" width="120" height="100" aria-hidden="true"></canvas>${names}</div>`;
}
function paintCards() {
  document.querySelectorAll('[data-card]').forEach(cn => {
    const c = cn.getContext('2d'), m = monOf(cn.dataset.card), g = c.createRadialGradient(60, 60, 5, 60, 50, 80);
    g.addColorStop(0, m.boss ? '#5a2a1a' : '#3a4a2a'); g.addColorStop(1, '#0c0907'); c.fillStyle = g; c.fillRect(0, 0, 120, 100);
    drawMon(c, m, 60, 92, m.k === 'demon' ? .9 : m.boss ? 1.2 : 1.5);
  });
}

export function openCards() {
  const p = P(), have = new Set(p.cards || []), n = MONSTER_CARDS.filter(k => have.has(k)).length;
  const pet = p.pet ? `<p class="okmsg">${esc(t('cards.petHave'))}</p>` : `<p class="tip">${esc(t('cards.petHow', { n, m: MONSTER_CARDS.length }))}</p>`;
  openModal(`<h2>${esc(t('cards.title'))}</h2><p class="lead">${esc(t('cards.lead', { n: have.size, m: ALL_CARDS.length }))}</p>${pet}<div class="album">${ALL_CARDS.map(id => cardHtml(id, have.has(id))).join('')}</div><div class="row"><button type="button" class="btn2" data-act="bag">${esc(t('cards.back'))}</button><button type="button" class="btn" data-act="close">${esc(t('btn.close'))}</button></div>`);
  paintCards();
}

export function openPetNew() {
  const p = P(); if (!p.pet && !petReady(p)) return;
  openModal(`<h2 class="big">${esc(t('pet.title'))}</h2><canvas id="petCv" width="220" height="160" class="petcv" aria-hidden="true"></canvas><p class="lead">${esc(t('pet.lead', { name: p.name }))}</p><div class="row"><button type="button" class="btn" data-act="close">${esc(t('pet.ok'))}</button></div>`);
  fanfare();
  const cn = document.getElementById('petCv'); if (!cn) return;
  const c = cn.getContext('2d'); let start = performance.now();
  const tick = now => { if (!document.getElementById('petCv')) return; c.clearRect(0, 0, 220, 160); drawPet(c, 110, 120, (now - start) / 1000, 2.4); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}

onAct('say-card', arg => { const [id, l] = String(arg).split('|'); if (ALL_CARDS.includes(id) && VOICES[l]) speak({ say: cardName(id, l), lang: VOICES[l] }); });
onAct('cards', () => openCards());
onAct('bag', () => import('./inventory.js').then(m => m.openBag()));
export { closeModal, G };
