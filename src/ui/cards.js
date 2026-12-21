// Card album and the pet screen (M4). Each card shows the monster and its name in Chinese, Malay and English,
// each with a read-aloud button, whatever the interface language.
import { G, P } from '../app/game-state.js';
import { esc } from '../app/util.js';
import { t, LANGS, LANG_NAMES, getLang } from '../i18n/index.js';
import { ALL_CARDS, MONSTER_CARDS, petReady, PET_SPECIES, adoptPet, trainPet, petEvolution } from '../systems/cards.js';
import { save } from '../systems/save-manager.js';
import { makeQ } from '../learning/questions.js';
import { showQ, later, setMsg } from './quiz.js';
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
  openModal(`<h2>${esc(t('cards.title'))}</h2><p class="lead">${esc(t('cards.lead', { n: have.size, m: ALL_CARDS.length }))}</p>${pet}<div class="row"><button class="btn" data-act="sanctuary">🐾 ${esc(pl('Pet Sanctuary','Santuari Haiwan','宠物乐园'))}</button></div><div class="album">${ALL_CARDS.map(id => cardHtml(id, have.has(id))).join('')}</div><div class="row"><button type="button" class="btn2" data-act="bag">${esc(t('cards.back'))}</button><button type="button" class="btn" data-act="close">${esc(t('btn.close'))}</button></div>`);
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

const pl=(en,ms,zh)=>({en,ms,zh})[getLang()]||en;
function sanctuary(){
 const p=P();
 openModal(`<h2>🐾 ${esc(pl('Pet Sanctuary','Santuari Haiwan','宠物乐园'))}</h2><p>${esc(pl('Complete forest missions to meet new pets. Answer questions to bond with them.','Selesaikan misi hutan dan jawab soalan untuk menjalin ikatan.','完成森林任务遇见宠物，答题培养亲密度。'))}</p>${PET_SPECIES.map(s=>{
 const pet=p.sanctuary?.pets?.[s.id], ready=(p.w2?.stage||0)>=s.stage;
 return `<div class="li"><b>${s.emoji} ${esc(s.name[getLang()]||s.name.en)}</b><span>${pet?'★ '+petEvolution(pet)+' · ♥ '+pet.bond+'/30':ready?esc(pl('Ready to adopt','Sedia diambil','可以领养')):'🔒 '+s.stage}</span></div><div class="row">${pet?`<button class="btn2" data-act="pet-select" data-arg="${s.id}">${p.sanctuary.active===s.id?'✓ ':''}${esc(pl('Choose','Pilih','选择'))}</button><button class="btn" data-act="pet-train" data-arg="${s.id}" ${pet.bond>=30?'disabled':''}>${esc(pl('Play & train','Main & latih','玩耍与训练'))}</button>`:ready?`<button class="btn" data-act="pet-adopt" data-arg="${s.id}">${esc(pl('Adopt','Ambil','领养'))}</button>`:''}</div>`;
 }).join('')}<button class="btn2" data-act="cards">${esc(t('cards.back'))}</button>`);
}
onAct('sanctuary',sanctuary);
onAct('pet-adopt',id=>{if(adoptPet(P(),id)){save();fanfare();}sanctuary();});
onAct('pet-select',id=>{if(P().sanctuary?.pets?.[id]){P().sanctuary.active=id;save();}sanctuary();});
onAct('pet-train',id=>{
 const p=P();if(!p.sanctuary?.pets?.[id]||p.sanctuary.pets[id].bond>=30)return;
 openModal(`<h2>🐾 ${esc(pl('Play with your pet','Main bersama haiwan','陪宠物玩耍'))}</h2><div id="qbox"></div><button class="btn2" data-act="sanctuary">${esc(t('btn.cancel'))}</button>`);
 showQ(makeQ(),ok=>{if(P()!==p)return;if(ok){trainPet(p,id);save();fanfare();}setMsg(ok?pl('Bond +1!','Ikatan +1!','亲密度 +1！'):pl('Try again','Cuba lagi','再试一次'),ok?'good':'bad');later(sanctuary,1000);});
});
