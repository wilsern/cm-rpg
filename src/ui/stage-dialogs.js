// The obelisk trial and the stage-clear screen from V1.
import { P, burst } from '../app/game-state.js';
import { esc, shuffle, pick } from '../app/util.js';
import { t } from '../i18n/index.js';
import { OBEL } from '../world/map.js';
import { SUBJECTS, subjPool, makeQ } from '../learning/questions.js';
import { stageNeed } from '../combat/combat-rules.js';
import { save } from '../systems/save-manager.js';
import { fanfare } from '../systems/audio.js';
import { openModal, closeModal } from './dialogs.js';
import { onAct } from './actions.js';
import { showQ, setMsg, later } from './quiz.js';
import { questHud } from './hud.js';
import { hurt } from './battle.js';
import { notice } from '../systems/notices.js';

export function openTrial() {
  const p = P(), pool = subjPool();
  const order = shuffle(SUBJECTS.filter(k => pool.includes(k))); while (order.length < 4) order.push(pick(pool));
  let i = 0;
  openModal(`<h2>${esc(t('trial.title', { n: p.stage }))}</h2><p class="lead">${esc(t('trial.lead', { n: order.length }))}</p><div id="qbox"></div><div class="row"><button type="button" class="btn2" data-act="close">${esc(t('trial.leave'))}</button></div>`);
  const dots = () => `<div class="dots">${order.map((k, j) => `<span class="${j < i ? 'ok' : j === i ? 'now' : ''}">${esc(t('subj.' + k))}</span>`).join('')}</div>`;
  const go = () => {
    const q = makeQ(order[i]); q.top = dots();
    showQ(q, (ok, info = {}) => {
      if (ok) {
        i++;
        if (i >= order.length) { p.seal = true; save(); questHud(); setMsg(t('trial.done'), 'good'); fanfare(); burst(OBEL.x, OBEL.y - 40, 60, '#7ab0ff', 180, 1, 3); later(closeModal, 1800); }
        else { setMsg(t('trial.more', { n: order.length - i }), 'good'); later(go, 900); }
        return;
      }
      if (info.timeout) { i = 0; setMsg(t('trial.restart'), 'bad'); save(); later(go, 2200); return; }
      if (!hurt(q, t('battle.pre.wrong'))) later(go, 2000);
    });
  };
  go();
}

export function stageClear() {
  const p = P(), n = p.stage; p.stage++; p.skills = 0; p.seal = false; save(); questHud(); notice('notice.stage', { name: p.name, n });
  openModal(`<h2 class="big">${esc(t('clear.title', { n }))}</h2><p class="lead">${esc(t('clear.lead', { n: p.stage, k: stageNeed(p) }))}</p><div class="row"><button type="button" class="btn" data-act="close">${esc(t('clear.go'))}</button></div>`);
  fanfare();
}

onAct('close', () => closeModal());
