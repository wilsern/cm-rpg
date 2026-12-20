// Paradise Island, step I2, end to end: the whole mission played through, in order.
// Steps advance only in order; each reward is paid once, also after a reload; locks, the ladder, the map
// (markers, locks, zoom, travel), Pip's shells and treasure, the Guardian's three critical questions in a row,
// the completion screen with the Crystal Charm, and Parent Panel notices.
export async function missionChecks({ newPage, BASE, check, hook }) {
  const { page, ctx } = await newPage();
  const ev = (fn, a) => page.evaluate(fn, a);
  const waitQ = () => page.waitForFunction(() => document.querySelector('.ans .a') && !document.querySelector('.ans .a.right, .ans .a.wrong'), null, { timeout: 15000 });
  const right = () => ev(() => { const q = window.__cmrpg.quiz.currentQ(); [...document.querySelectorAll('.ans .a')].find(b => q.choices[+b.dataset.i] === q.ans).click(); });
  const wrong = () => ev(() => { const q = window.__cmrpg.quiz.currentQ(); [...document.querySelectorAll('.ans .a')].find(b => q.choices[+b.dataset.i] !== q.ans).click(); });
  const modalOpen = () => ev(() => !document.getElementById('modal').hidden);
  const closed = () => page.waitForFunction(() => document.getElementById('modal').hidden, null, { timeout: 8000 });
  // Step onto a spot (from a little way off, so the touch counts as a new approach).
  const go = async (x, y) => { await ev(([x, y]) => { const h = window.__cmrpg.G.hero; h.tk = null; h.x = x; h.y = y; h.tx = null; }, [x, y]); await page.waitForTimeout(250); };
  const talkThrough = async () => { for (let i = 0; i < 8 && await modalOpen(); i++) { await page.click('[data-act="talkNext"]'); await page.waitForTimeout(120); } };
  const trial = async n => { for (let i = 0; i < n; i++) { await waitQ(); await right(); await page.waitForTimeout(i < n - 1 ? 1000 : 1300); } await closed(); };
  const st = () => ev(() => { const { G, mission } = window.__cmrpg, p = G.store.players[G.store.cur]; return { obj: mission.objective(p), step: p.isl.step, claimed: [...p.isl.claimed], gold: p.gold, xp: p.xp, lvl: p.lvl, frags: mission.fragCount(p), ladder: window.__cmrpg.island.gate.ladder }; });
  const spot = id => ev(id => { const I = window.__cmrpg.island; const o = [...I.NPCS, ...I.SHRINES].find(n => n.id === id); return { x: o.x, y: o.y + (I.NPCS.includes(o) ? 22 : 0) }; }, id);
  try {
    await page.goto(BASE + '?test=1'); await hook(page);
    await ev(() => { const { G, saveMgr } = window.__cmrpg; G.store.players[0].stage = 2; G.store.settings.time = 0; saveMgr.save(); });
    await page.click('[data-act="play"][data-arg="0"]'); await page.waitForTimeout(300);
    await ev(async () => { window.__cmrpg.areas.sail('island'); window.__cmrpg.saveMgr.save(); (await import('/src/ui/hud.js')).questHud(); });
    await page.waitForTimeout(300);
    const s0 = await st();
    const q0 = await ev(() => document.getElementById('quest').textContent);
    const crabObj = await ev(() => window.__cmrpg.i18n.t('obj.arrive'));
    check('Mission: it starts at step 1 with the goal in the quest line and Crystals 0/3', s0.obj === 'arrive' && s0.step === 0 && q0.includes(crabObj) && /0\/3/.test(q0), q0);

    // order is enforced: the Elder only redirects, a shrine stays shut, and advancing out of order is refused
    let e = await spot('elder'); await go(e.x, e.y);
    const early = await ev(() => document.getElementById('talkTxt')?.textContent || '');
    await talkThrough(); await page.waitForTimeout(150);
    let f1 = await spot('frag1'); await go(f1.x, f1.y);
    const shut = await modalOpen();
    const outOfOrder = await ev(() => { const { G, mission } = window.__cmrpg; return mission.advance(G.store.players[0], 'frag1'); });
    const s1 = await st();
    const earlyTxt = await ev(() => window.__cmrpg.i18n.t('elder.early'));
    check('Mission: steps only advance in order (Elder redirects, shrine shut, out-of-order advance refused)', early === earlyTxt && !shut && outOfOrder === null && s1.obj === 'arrive', JSON.stringify({ early, shut, outOfOrder, obj: s1.obj }));

    // 1. Captain Crab
    const c = await spot('crab'); await go(c.x, c.y);
    const crabName = await ev(() => document.querySelector('.talk h2')?.textContent);
    await talkThrough(); await page.waitForTimeout(500);
    const s2 = await st();
    check('Mission: talking to Captain Crab completes step 1 and pays once (+10 gold)', crabName && s2.obj === 'elder' && s2.gold === s1.gold + 10, JSON.stringify({ crabName, obj: s2.obj, gold: [s1.gold, s2.gold] }));
    await go(c.x + 200, c.y - 80); await go(c.x, c.y); await talkThrough(); await page.waitForTimeout(300);
    const s2b = await st();
    check('Mission: talking to the crab again pays nothing more', s2b.gold === s2.gold && s2b.obj === 'elder', JSON.stringify([s2.gold, s2b.gold]));

    // 2. The Island Elder (story, 4 pages, with read-aloud button)
    await go(e.x + 200, e.y); await go(e.x, e.y);
    const pages = []; for (let i = 0; i < 6 && await modalOpen(); i++) { pages.push(await ev(() => document.getElementById('talkTxt')?.textContent)); await page.click('[data-act="talkNext"]'); await page.waitForTimeout(120); }
    await page.waitForTimeout(500);
    const s3 = await st();
    check('Mission: the Elder tells the story (4 pages) and opens the lagoon', pages.length === 4 && s3.obj === 'frag1' && !s3.ladder, JSON.stringify({ n: pages.length, obj: s3.obj }));

    // the map: markers, locks, zoom, travel
    await go(830, 1120); await page.waitForTimeout(200);
    const mapBtn = await ev(() => !document.getElementById('bmap').hidden);
    await page.click('#bmap'); await page.waitForTimeout(300);
    const m = await ev(() => ({ marks: document.querySelectorAll('.mk').length, locked: [...document.querySelectorAll('.mk.locked')].map(b => b.dataset.arg), todo: [...document.querySelectorAll('.mk.todo')].map(b => b.dataset.arg), me: !!document.querySelector('.mdot.me'), small: Math.min(...[...document.querySelectorAll('.mk')].map(b => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height))) }));
    const tf0 = await ev(() => document.getElementById('mapIn').style.transform);
    await page.click('[data-act="mapZoom"][data-arg="1"]'); await page.waitForTimeout(100);
    const tf1 = await ev(() => document.getElementById('mapIn').style.transform);
    await page.click('.mk[data-arg="cliff"]'); await page.waitForTimeout(100);
    const lockedInfo = await ev(() => ({ txt: document.getElementById('mapInfo').textContent, go: !!document.querySelector('[data-act="mapGo"]') }));
    check('Map: 7 markers at least 56 px; cliff, ruins and cave locked with a hint; lagoon has something to do; zoom works',
      mapBtn && m.marks === 7 && m.small >= 56 && ['cliff', 'ruins', 'cave'].every(k => m.locked.includes(k)) && !m.locked.includes('lagoon') && m.todo.includes('lagoon') && m.me && tf0 !== tf1 && /🔒/.test(lockedInfo.txt) && !lockedInfo.go,
      JSON.stringify({ m, tf0, tf1, lockedInfo }));
    await page.click('.mk[data-arg="beach"]'); await page.waitForTimeout(100);
    await page.click('[data-act="mapGo"]'); await page.waitForTimeout(300);
    const trav = await ev(() => { const { G, island } = window.__cmrpg, b = island.PLACES.find(p => p.id === 'beach'); return { x: G.hero.x, y: G.hero.y, bx: b.x, by: b.y, modal: !document.getElementById('modal').hidden }; });
    check('Map: “Go there” travels to a visited, open place', trav.x === trav.bx && trav.y === trav.by && !trav.modal, JSON.stringify(trav));

    // 3. Fragment 1 behind the waterfall
    f1 = await spot('frag1'); await go(f1.x + 150, f1.y + 80); await go(f1.x, f1.y);
    await trial(3); await page.waitForTimeout(600);
    const s4 = await st();
    check('Mission: fragment 1 after 3 questions; the vine ladder grows; Crystals 1/3', s4.frags === 1 && s4.obj === 'frag2' && s4.ladder, JSON.stringify(s4));

    // reload: progress kept, nothing paid twice
    await page.reload(); await hook(page); await page.click('[data-act="play"][data-arg="0"]'); await page.waitForTimeout(400);
    const s5 = await st();
    await go(f1.x, f1.y); await page.waitForTimeout(200);
    const again = await modalOpen(); const s5b = await st();
    check('Mission: after a reload the progress is kept and the fragment is not paid again', s5.obj === 'frag2' && s5.frags === 1 && s5.ladder && !again && s5b.gold === s5.gold && s5b.xp === s5.xp, JSON.stringify({ s5, again, gold: [s5.gold, s5b.gold] }));

    // 4–5. Fragments 2 and 3 (the ruins ask word questions)
    const f2 = await spot('frag2'); await go(f2.x, f2.y); await trial(3); await page.waitForTimeout(500);
    const f3 = await spot('frag3'); await go(f3.x, f3.y);
    const subj = await ev(() => window.__cmrpg.quiz.currentQ()?.subj);
    await trial(3); await page.waitForTimeout(500);
    const s6 = await st();
    check('Mission: fragments 2 and 3 (ruins use word questions); all three crystals', s6.frags === 3 && s6.obj === 'cave' && ['zh', 'ms', 'en'].includes(subj), JSON.stringify({ frags: s6.frags, obj: s6.obj, subj }));

    // Rainbow Bay: Pip, five shells, the treasure
    const pip = await spot('pip'); await go(pip.x, pip.y); await talkThrough(); await page.waitForTimeout(200);
    const shells = await ev(() => window.__cmrpg.island.SHELLS.map(s => [s.x, s.y]));
    for (const [x, y] of shells) await go(x, y);
    await go(pip.x + 120, pip.y); await go(pip.x, pip.y); await talkThrough(); await page.waitForTimeout(300);
    const dig = await ev(() => window.__cmrpg.island.DIG); await go(dig.x, dig.y); await trial(1); await page.waitForTimeout(400);
    const s7 = await st();
    check('Rainbow Bay: 5 shells for Pip, then the buried treasure (each paid once)', s7.claimed.includes('shells') && s7.claimed.includes('treasure') && s7.obj === 'cave', JSON.stringify(s7.claimed));

    // 6. the crystal door, 7. the Guardian: three critical questions in a row
    const door = await ev(() => window.__cmrpg.island.CAVEDOOR);
    await go(door.x, door.y); await page.waitForTimeout(300); await talkThrough(); await page.waitForTimeout(300);
    await go(door.x - 120, door.y); await go(door.x, door.y);
    await waitQ(); await right(); await page.waitForTimeout(1000);
    const hp0 = await ev(() => window.__cmrpg.G.store.players[0].hp);
    await waitQ(); const isCrit = await ev(() => !!window.__cmrpg.quiz.currentQ()?.crit); await wrong(); await page.waitForTimeout(2300);
    const after = await ev(() => ({ hp: window.__cmrpg.G.store.players[0].hp, dots: document.querySelectorAll('.dots .ok').length }));
    await trial(3); await page.waitForTimeout(500);
    const s8 = await st();
    check('Mission: the crystal door opens with 3 fragments; the Guardian needs 3 critical answers in a row', isCrit && after.hp === hp0 - 1 && after.dots === 0 && s8.obj === 'home', JSON.stringify({ isCrit, hp: [hp0, after.hp], dots: after.dots, obj: s8.obj }));

    // 8. back to the Elder: completion, Crystal Charm, notices
    const def0 = await ev(() => { const { G } = window.__cmrpg; return import('/src/combat/combat-rules.js').then(m => m.def(G.store.players[0])); });
    await go(e.x + 200, e.y); await go(e.x, e.y); await talkThrough(); await page.waitForTimeout(800);
    const fin = await ev(async () => { const { G, mission } = window.__cmrpg, p = G.store.players[0], cr = await import('/src/combat/combat-rules.js'); return { title: document.querySelector('.card h2')?.textContent, win: !!document.getElementById('islWin'), done: mission.complete(p), def: cr.def(p), notes: G.store.notices.map(n => n.k), q: document.getElementById('quest').textContent }; });
    const doneTitle = await ev(() => window.__cmrpg.i18n.t('done.title'));
    check('Mission: completion screen, Crystal Charm (+1 defence) and a Parent Panel notice', fin.title === doneTitle && fin.win && fin.done && fin.def === def0 + 1 && fin.notes.includes('notice.islDone') && fin.notes.includes('notice.isl'), JSON.stringify({ ...fin, def0 }));
    await page.click('[data-act="close"]'); await page.waitForTimeout(200);
    const s9 = await st(); await go(e.x + 200, e.y); await go(e.x, e.y); await talkThrough(); await page.waitForTimeout(300); const s9b = await st();
    check('Mission: once complete, the Elder thanks the hero and pays nothing more', s9b.gold === s9.gold && s9b.xp === s9.xp && s9b.obj === null, JSON.stringify([s9.gold, s9b.gold]));

    // dialogue in all three languages
    const langs = await ev(() => { const { i18n } = window.__cmrpg; const out = {}; for (const l of ['zh', 'ms', 'en']) { i18n.setLang(l); out[l] = ['crab.1', 'elder.2', 'pip.ask', 'guard.lead', 'obj.frag3'].map(k => i18n.t(k)); } i18n.setLang('zh'); return out; });
    check('Mission: the dialogue exists in Chinese, Malay and English', ['zh', 'ms', 'en'].every(l => langs[l].every(s => s && !/^[a-z]+\.[a-z0-9.]+$/.test(s))) && langs.zh[0] !== langs.en[0] && langs.ms[0] !== langs.en[0], JSON.stringify(langs).slice(0, 200));
    check('Mission: no page errors', !page.errors.length, page.errors.join(' | '));
  } catch (err) {
    check('Mission checks crashed', false, err.stack);
  } finally { await ctx.close(); }
}
