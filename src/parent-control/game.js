import { G, P } from '../app/game-state.js';
import { getLang } from '../i18n/index.js';
import { openModal, closeModal } from '../ui/dialogs.js';
import { openMenu } from '../ui/hero-select.js';
import { openParent } from '../ui/parent-panel.js';
import { onAct } from '../ui/actions.js';
import { toast } from '../ui/hud.js';
import { save } from '../systems/save-manager.js';
import { keepAwake } from '../systems/wake-lock.js';
import { isSleeping } from '../systems/bedtime.js';
import { remoteRestriction, startParentControl } from './tablet.js';

const localized = (en, ms, zh) => ({ en, ms, zh })[getLang()] || en;
let restricted = null;
let restrictedSave = true;

function restrict(reason) {
  if (restricted !== reason || G.playing) {
    restricted = reason;
    G.playing = false;
    G.foe = null;
    G.hero.tx = null;
    restrictedSave = save();
    void keepAwake(false);
  }
  if (!restrictedSave) restrictedSave = save();
  if (!G.menu && !document.getElementById('remote-restriction')) {
    const title = reason === 'bedtime' ? localized('Time for bed','Masa tidur','该睡觉了') :
      reason === 'playtime' ? localized('Playtime is finished','Masa bermain telah tamat','今天的游戏时间结束了') :
      localized('Game paused by your parent','Permainan dijeda oleh ibu bapa','家长暂停了游戏');
    openModal(`<div id="remote-restriction" class="sleep"><h2>${title}</h2>
      <p>${localized('Your adventure is ready when you return.','Pengembaraan menanti apabila kamu kembali.','下次回来就能继续冒险。')}</p>
      <button type="button" class="btn2" data-act="open-remote-parent">${localized('Parent Panel','Panel Ibu Bapa','家长面板')}</button></div>`);
  }
  return restrictedSave;
}

function release() {
  if (restricted === null) return;
  if (G.menu) return;
  restricted = null;
  if (document.getElementById('remote-restriction')) closeModal();
  openMenu();
}

onAct('open-remote-parent', () => { if (remoteRestriction()) openParent(); });

export function initRemoteParentControls() {
  startParentControl({
    restrict, release,
    active: () => G.playing && !G.menu && !isSleeping(),
    warn: reason => toast(reason === 'bedtime'
      ? localized('Bedtime is coming up.','Masa tidur hampir tiba.','快到睡觉时间了。')
      : localized('Five minutes or less of playtime left.','Baki masa bermain lima minit atau kurang.','游戏时间剩余五分钟或更少。')),
    summary: () => {
      const hero = P();
      return {
        world: G.area, hero: hero.char, level: hero.lvl, xp: hero.xp, playing: G.playing,
        missions: (hero.w2?.claimed?.length ?? 0) + (hero.isl?.claimed?.length ?? 0),
        pets: Object.keys(hero.sanctuary?.pets ?? {}).length,
        learning: hero.stats
      };
    }
  });
}
