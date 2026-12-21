// First playable World 2 interactions: ranger briefing, Fairy Village bell, Spirit Leaf pickups and Rune Hall.
import { G, P, float, burst } from '../app/game-state.js';
import { W2_PLACES, W2_SPIRIT_LEAVES } from './world2-map.js';
import { WORLD2_STORY, world2Text, world2Chapter } from './world2-story.js';
import { world2Objective, world2RoomOpen, visitWorld2Room, claimSpiritLeaf, advanceWorld2 } from './world2-mission.js';
import { getLang } from '../i18n/index.js';
import { save } from '../systems/save-manager.js';
import { gainXp } from '../combat/rewards.js';
import { hud, questHud, toast } from '../ui/hud.js';
import { openModal, closeModal } from '../ui/dialogs.js';
import { onAct } from '../ui/actions.js';
import { esc } from '../app/util.js';
import { beep, fanfare } from '../systems/audio.js';

const ROOM_BY_STAGE = { entrance:'ranger-hut', fairy:'village-hall', ruins:'rune-hall' };
const PLACE_BY_STAGE = { entrance:'entrance', fairy:'village', ruins:'ruins' };
let active = null;
const lang = () => getLang();
const txt = v => world2Text(v, lang());
function reward(id) {
  const pay = advanceWorld2(P(), id); if (!pay) return false;
  const [xp,gold] = pay; P().gold += gold; gainXp(xp);
  save(); hud(); questHud(); fanfare();
  float(G.hero.x,G.hero.y-130,'+'+xp+' XP  +'+gold+' gold','#ffe27a');
  toast(({en:'World 2 progress saved',ms:'Kemajuan Dunia 2 disimpan',zh:'世界二进度已保存'})[lang()] || 'World 2 progress saved');
  return true;
}
function openChapter(id) {
  const chapter = world2Chapter(id), roomId = ROOM_BY_STAGE[id];
  if (!chapter || !roomId || !world2RoomOpen(P(),roomId)) return;
  visitWorld2Room(P(),roomId); save();
  active=id;
  const room = WORLD2_STORY.rooms.find(r=>r.id===roomId);
  const intro = id==='entrance' ? txt(WORLD2_STORY.guide.intro) : txt(chapter.dialogue);
  const action=({entrance:{en:'Begin journey',ms:'Mulakan perjalanan',zh:'开始旅程'},fairy:{en:'Tune the Moon Bell',ms:'Laraskan Loceng Bulan',zh:'调校月亮钟'},ruins:{en:'Restore the runes',ms:'Pulihkan rune',zh:'修复符文'}}[id]||{});
  const later=({en:'Later',ms:'Nanti',zh:'稍后'})[lang()]||'Later';
  openModal(`<h2>${esc(id==='entrance'?txt(WORLD2_STORY.guide.name):txt(chapter.title))}</h2><p class="lead">${esc(intro)}</p><p>${esc(txt(chapter.goal))}</p><p class="tip">${esc(txt(room.feature))}</p><div class="row"><button type="button" class="btn" data-act="w2Continue">${esc(action[lang()]||action.en)}</button><button type="button" class="btn2" data-act="close">${esc(later)}</button></div>`);
}
onAct('w2Continue',()=>{
  if(!active)return;
  const id=active; active=null;
  if(reward(id)){burst(G.hero.x,G.hero.y-35,35,'#c9f4a0',120,.9,3);beep(880,.12);closeModal();}
});
let lastPlace=null, leafCooldown=0;
export function world2Tick(dt) {
  if(G.area!=='world2'||G.mode!=='play'||!G.playing)return false;
  const p=P(), hero=G.hero, objective=world2Objective(p);
  // Collect the Spirit Leaves by walking close to their glowing markers, in story order.
  leafCooldown=Math.max(0,leafCooldown-dt);
  const leaf=W2_SPIRIT_LEAVES.find(l=>Math.hypot(hero.x-l.x,hero.y-l.y)<42&&!p.w2?.leaves?.includes(l.id));
  if(leaf && leafCooldown===0 && objective===leaf.id) {
    if(claimSpiritLeaf(p,leaf.id)&&reward(leaf.id)){
      leafCooldown=1.2; burst(leaf.x,leaf.y,55,'#b7f58a',150,1,3); float(leaf.x,leaf.y-70,'Spirit Leaf recovered!','#d7ff9e');
    }
  }
  const place=PLACE_BY_STAGE[objective];
  if(place && place!==lastPlace) {
    const target=W2_PLACES.find(x=>x.id===place);
    if(target&&Math.hypot(hero.x-target.x,hero.y-target.y)<target.r*.42) {
      lastPlace=place; openChapter(objective); return true;
    }
  }
  if(!place)lastPlace=null;
  // Room/landmark hints when approaching the next objective.
  const target=place&&W2_PLACES.find(x=>x.id===place);
  if(target&&Math.hypot(hero.x-target.x,hero.y-target.y)>target.r*.65)lastPlace=null;
  return false;
}
