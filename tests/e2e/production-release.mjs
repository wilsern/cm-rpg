// Production-only acceptance test using a pre-World-2 local save on the original keys.
import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {startServer} from '../../tools/serve.mjs';
const server=await startServer(8798);
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||chromium.executablePath(),args:['--no-sandbox','--disable-dev-shm-usage']});
const timeout=setTimeout(()=>process.exit(1),90000);
try{
 const ctx=await browser.newContext({viewport:{width:1200,height:800},hasTouch:true});
 await ctx.clock.setFixedTime(new Date(2026,11,22,15,0));
 const sample={ver:2,cur:0,players:[
  {name:'Luna',char:'luna',color:'#c8301e',stage:2,round:1,lvl:9,xp:7,gold:157,potions:4,hp:8,area:'forest',isl:{claimed:['arrive','elder','frag1','frag2','frag3','cave','guardian','home','charm']}},
  {name:'Mimi',char:'mimi',color:'#1f9a6a',stage:1,round:1,lvl:3,xp:3,gold:48,potions:2,hp:5,area:'forest'}
 ],settings:{lang:'en',read:false,time:20,pin:'preserved-pin-hash',family:'CMW2PRD9',peer:null,netRole:'solo',bed:{on:false}},seen:['existing-reward'],notices:[]};
 const beta='untouched-beta-fixture';
 await ctx.addInitScript(({sample,beta})=>{
  if(!localStorage.getItem('cm-rpg-save-v2'))localStorage.setItem('cm-rpg-save-v2',JSON.stringify(sample));
  if(!localStorage.getItem('cm-beta-rpg-save-v2'))localStorage.setItem('cm-beta-rpg-save-v2',beta);
 },{sample,beta});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://localhost:8798/?test=1');await page.waitForFunction(()=>!!window.__cmrpg);
 assert.equal(await page.title(),'Little Heroes’ Big Adventure');
 assert.equal(await page.locator('[data-act="play-world2"]').count(),0);
 const before=await page.evaluate(async()=>{
  const {G}=window.__cmrpg,{KEY_V1,KEY_V2}=await import('/src/systems/save-manager.js'),{hostId}=await import('/src/net/protocol.js'),{world2Unlocked}=await import('/src/world/world2-mission.js');
  return {version:self.CM_BUILD.version,keys:[KEY_V1,KEY_V2],host:hostId(G.store.settings.family),settings:G.store.settings,players:G.store.players.map(p=>({name:p.name,lvl:p.lvl,xp:p.xp,gold:p.gold,potions:p.potions,unlocked:world2Unlocked(p),w2:p.w2,saga:p.saga})),beta:localStorage.getItem('cm-beta-rpg-save-v2')};
 });
 assert.equal(before.version,'2.18.0');assert.deepEqual(await page.evaluate(()=>[self.CM_BUILD.betaDirectWorld2,self.CM_BUILD.betaDirectWorld3]),[false,false]);assert.deepEqual(before.keys,['xiaoyongshi-rpg-v1','cm-rpg-save-v2']);assert.equal(before.host,'cmrpg-cmw2prd9-host');assert.equal(before.settings.family,sample.settings.family);assert.equal(before.settings.pin,sample.settings.pin);assert.equal(before.settings.lang,'en');assert.equal(before.beta,beta);
 for(let i=0;i<2;i++){for(const k of ['name','lvl','xp','gold','potions'])assert.equal(before.players[i][k],sample.players[i][k]);assert.equal(before.players[i].unlocked,i===0);assert.equal(before.players[i].w2.stage,0);assert.equal(before.players[i].saga.cleared,0);}
 console.log('PASS production V2 save migration, both hero profiles, PIN, family code, beta isolation and normal unlock');
 // Old save enters via the actual production dock, not a preview or direct-call bypass.
 await page.click('[data-act="play"][data-arg="0"]');
 await page.evaluate(async()=>{const {FDOCK}=await import('/src/world/map.js');Object.assign(window.__cmrpg.G.hero,{x:FDOCK.x,y:FDOCK.y,tx:null,ty:null,atDock:false});});
 await page.locator('[data-act="sail"][data-arg="world2"]').click({timeout:12000});
 await page.waitForFunction(()=>window.__cmrpg.G.area==='world2');
 await page.locator('[data-act="w2Continue"]').click({timeout:12000});
 await page.waitForFunction(()=>window.__cmrpg.G.store.players[0].w2.stage===1);
 await page.waitForFunction(async()=>navigator.serviceWorker.controller&&await caches.has('cm-rpg-2.18.0'),null,{timeout:30000});
 await ctx.setOffline(true);await page.reload();await page.waitForFunction(()=>!!window.__cmrpg);
 const after=await page.evaluate(()=>({player:window.__cmrpg.G.store.players[0],second:window.__cmrpg.G.store.players[1],beta:localStorage.getItem('cm-beta-rpg-save-v2')}));
 assert.equal(after.player.area,'world2');assert.equal(after.player.w2.stage,1);assert.equal(after.second.gold,48);assert.equal(after.second.w2.stage,0);assert.equal(after.beta,beta);assert.deepEqual(errors,[]);
 console.log('PASS normal dock entry, first room, production offline cache, and offline saved-progress reload');
 // A live Chapter 4 completion must remain eligible for Chapter 5 and not skip Chapter 6.
 const progression=await page.evaluate(async()=>{const {G,saveMgr}=window.__cmrpg;const p=G.store.players[0];p.saga={cleared:4};saveMgr.save();const {playableChapter}=await import('/src/saga/chapters.js');return [playableChapter(p,4),playableChapter(p,5),playableChapter(p,6)];});
 assert.deepEqual(progression,[true,false,false]);
 console.log('PASS Chapter 4 save unlocks Chapter 5 without skipping Chapter 6');
 // World 3 without internet: locked for a child who has not finished the saga, open and complete for one who has.
 const map=async()=>{await page.evaluate(()=>window.__cmrpg.menu.openMenu());await page.click('[data-act="worldMap"][data-arg="0"]');await page.locator('.wm-world[data-arg="desert"]').tap();await page.waitForTimeout(700);};
 await map();assert.match(await page.locator('#wmInfo').innerText(),/Finish the Guardian Saga first/);assert.equal(await page.locator('[data-act="wmEnter"]').count(),0);await page.click('[data-act="wmBack"]');
 await page.evaluate(()=>{const {G,saveMgr}=window.__cmrpg,p=G.store.players[0];p.w2={stage:8,claimed:['entrance','fairy','leaf1','leaf2','leaf3','ruins','leaf4','shadow-king'],leaves:['leaf1','leaf2','leaf3','leaf4'],sideQuests:[],rooms:[],extraRooms:[],twinRoom:false,bossDefeated:true};p.saga={cleared:10};saveMgr.save();});
 await map();await page.click('[data-act="wmEnter"]');await page.waitForSelector('.w3 .hub');await page.waitForFunction(()=>{const c=document.getElementById('world3')?.shadowRoot?.querySelector('.gate canvas');return !!c&&c.width>300;},null,{timeout:20000});assert.equal(await page.locator('.w3 .cards .card').count(),4);assert.deepEqual(errors,[]);
 console.log('PASS World 3 offline: locked before the end of the Guardian Saga, open after it');
}catch(e){console.error(e);process.exitCode=1;}
finally{clearTimeout(timeout);await browser.close();server.close();}
