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
  if(id==='fairy') return startPuzzle(id);
  if(reward(id)){burst(G.hero.x,G.hero.y-35,35,'#c9f4a0',120,.9,3);beep(880,.12);closeModal();}
});
// Only completed challenges persist, through the normal stage reward.
const notes = [
  ['3 + 4', [6, 7, 8], 7],
  ['12 − 5', [7, 8, 9], 7],
  ['2, 4, 6, ?', [7, 9, 8], 8]
];
const runes = ['☀', '☾', '★'];
const local = (en,ms,zh) => txt({en,ms,zh});
let puzzle = null;
function startPuzzle(id) {
  const sequence = runes.map(() => Math.floor(Math.random()*runes.length));
  puzzle = { id, player:P(), step:0, nests:[true,false,true], sequence, preview:true };
  showPuzzle();
}
function showPuzzle(feedback='') {
  const {id,step,nests,sequence,preview} = puzzle;
  let prompt, labels;
  if (id==='fairy') {
    prompt = '♫ ' + (step+1) + '/3 · ' + notes[step][0];
    labels = notes[step][1];
  } else if (id==='leaf1') {
    prompt = local('Clear every thorn (✹). Tap a nest to switch it and its neighbours.',
      'Bersihkan semua duri (✹). Ketik satu sarang untuk menukar keadaannya dan sarang bersebelahan.',
      '清除所有荆棘（✹）。点击一个巢会切换它和相邻巢的状态。');
    labels = nests.map((thorn,i) => (i+1) + (thorn?' ✹':' ○'));
  } else if (preview) {
    prompt = sequence.map(i=>runes[i]).join(' → ');
    labels = [local('Hide and repeat','Sembunyikan dan ulang','隐藏并复述')];
  } else {
    prompt = sequence.map((v,i)=>i<step?runes[v]:'?').join(' → ');
    labels = runes;
  }
  const chapter = world2Chapter(id);
  const buttons = labels.map((label,i)=>
    `<button type="button" class="btn" data-act="w2Pick" data-arg="${i}">${esc(String(label))}</button>`).join('');
  openModal(`<h2>${esc(txt(chapter.title))}</h2>
    <p>${esc(txt(chapter.dialogue))}</p>
    <h2>${esc(prompt)}</h2><p role="status">${esc(feedback)}</p>
    <div class="row">${buttons}</div>
    <div class="row"><button type="button" class="btn2" data-act="close">${local('Later','Nanti','稍后')}</button></div>`);
}
onAct('w2Pick', arg => {
  const q = puzzle, i = Number(arg);
  if (!q || G.area!=='world2' || G.mode!=='modal' || q.player!==P() ||
      world2Objective(P())!==q.id || !Number.isInteger(i) || i<0 || i>2) return;
  const retry = local('Try again','Cuba lagi','再试一次');
  if (q.id==='leaf1') {
    q.nests = q.nests.map((v,j)=>Math.abs(i-j)<=1 ? !v : v);
    if (q.nests.some(Boolean)) return showPuzzle();
  } else {
    if (q.id==='leaf2' && q.preview) {
      q.preview=false;
      return showPuzzle();
    }
    if (q.id==='fairy') {
      const [,choices,answer] = notes[q.step];
      if (choices[i]!==answer) return showPuzzle(retry);
    } else if (q.sequence[q.step]!==i) {
      q.step=0;
      q.preview=true;
      return showPuzzle(retry);
    }
    beep([523,659,784][q.step],.14);
    if (++q.step<3) return showPuzzle();
  }
  puzzle=null;
  closeModal();
  if (q.id==='fairy') reward(q.id);
  else collectLeaf(W2_SPIRIT_LEAVES.find(l=>l.id===q.id));
});

let lastPlace=null, lastLeaf=null;
function collectLeaf(leaf) {
  if(claimSpiritLeaf(P(),leaf.id) && reward(leaf.id)) {
    burst(leaf.x,leaf.y,55,'#b7f58a',150,1,3);
    float(leaf.x,leaf.y-70,local('Spirit Leaf recovered!','Daun Roh diperoleh!','获得灵叶！'),'#d7ff9e');
  }
}
export function world2Tick(dt) {
  if(G.area!=='world2'||G.mode!=='play'||!G.playing)return false;
  const p=P(), hero=G.hero, objective=world2Objective(p);
  // Collect the Spirit Leaves by walking close to their glowing markers, in story order.
  puzzle=null;
  const leaf=W2_SPIRIT_LEAVES.find(l=>Math.hypot(hero.x-l.x,hero.y-l.y)<42&&!p.w2?.leaves?.includes(l.id));
  if (!leaf || leaf.id!==objective) lastLeaf=null;
  else if (leaf.id==='leaf1' || leaf.id==='leaf2') {
    if (lastLeaf!==leaf.id) {
      lastLeaf=leaf.id;
      startPuzzle(leaf.id);
      return true;
    }
  } else collectLeaf(leaf);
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

