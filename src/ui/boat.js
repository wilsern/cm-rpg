// The boat between the forest camp and Paradise Island (plan step I1).
// All text goes through esc(); nothing from the other tablet or the save is put in as HTML.
import { G, float } from '../app/game-state.js';
import { esc } from '../app/util.js';
import { t } from '../i18n/index.js';
import { save } from '../systems/save-manager.js';
import { beep } from '../systems/audio.js';
import { openModal, closeModal } from './dialogs.js';
import { onAct } from './actions.js';
import { hud, questHud } from './hud.js';
import { onIsland, sail, boatOpen } from '../world/areas.js';
import { partnerSrc } from '../world/spawner.js';
import { announce } from './island-ui.js';

const BOAT = '<svg class="boatpic" viewBox="0 0 120 80" aria-hidden="true"><path d="M10 52 L110 52 L96 72 L24 72 Z" fill="#8a5a2a" stroke="#2a1608" stroke-width="3"/><rect x="58" y="8" width="5" height="46" fill="#5a3a1a"/><path d="M63 10 L100 46 L63 46 Z" fill="#fff6e0" stroke="#c9a356" stroke-width="2"/><path d="M58 14 L30 46 L58 46 Z" fill="#f2e2c2" stroke="#c9a356" stroke-width="2"/><path d="M63 4 L80 9 L63 14 Z" fill="#8a5ac8"/><path d="M0 76 Q15 70 30 76 T60 76 T90 76 T120 76" fill="none" stroke="#7ad0ff" stroke-width="3"/></svg>';

export function openBoat() {
  const toIsland = !onIsland(), key = toIsland ? 'boat.toIsland' : 'boat.toForest';
  const lead = t(key + '.lead');
  openModal(`<h2>${esc(t(key))}</h2>${BOAT}<p class="lead">${esc(lead)}</p><div class="row"><button type="button" class="btn" data-act="sail" data-arg="${toIsland ? 'island' : 'forest'}">${esc(t('boat.go'))}</button><button type="button" class="btn2" data-act="close">${esc(t('boat.stay'))}</button></div>`);
}

// Two tablets (step I4): when the friend sails, offer to follow on a tap.
let lastPa = null;
export function followTick() {
  const pt = partnerSrc.get(); if (!pt) { lastPa = null; return; }
  const pa = pt.a === 'island' ? 'island' : 'forest';
  if (lastPa && pa !== lastPa && pa !== (G.area || 'forest') && G.mode === 'play' && G.playing && (pa === 'forest' || boatOpen())) {
    const lead = t(pa === 'island' ? 'travel.island' : 'travel.forest', { n: pt.n });
    openModal(`<h2>${esc(t(pa === 'island' ? 'boat.toIsland' : 'boat.toForest'))}</h2>${BOAT}<p class="lead">${esc(lead)}</p><div class="row"><button type="button" class="btn" data-act="sail" data-arg="${pa}">${esc(t('travel.follow'))}</button><button type="button" class="btn2" data-act="close">${esc(t('travel.stay'))}</button></div>`);
  }
  lastPa = pa;
}

onAct('sail', to => {
  const a = sail(to === 'island' ? 'island' : 'forest');
  save(); closeModal(); hud(); questHud();
  beep(520, .12); beep(780, .16, .12);
  float(G.hero.x, G.hero.y - 100, t(a === 'island' ? 'boat.arrivedIsland' : 'boat.arrivedForest'), '#9fe8ff');
  if (a === 'island') setTimeout(announce, 900);   // the current mission goal
});
