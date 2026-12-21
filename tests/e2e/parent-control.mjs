// Browser-level pairing and enforcement check. Postgres RPC permissions and
// transitions are independently exercised by tests/parent-control-db.sql.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { startServer } from '../../tools/serve.mjs';

const base = 'http://localhost:8793';
const cloud = 'https://cm-rpg-test.supabase.co';
const host = await startServer(8793);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || chromium.executablePath(),
  args: ['--no-sandbox','--disable-dev-shm-usage'] });
const serverTime = Date.parse('2026-12-21T15:00:00+08:00');
const key = 'cm-rpg-parent-control-v1';
const code = 'ABCDEFFEDCBA1234';
let secret;
let paired = false;
let revision = 0;
let applied = 0;
let locked = false;
let offline = false;
let report = {};
const pageErrors = [];

async function context() {
  const ctx = await browser.newContext({ serviceWorkers: 'block', hasTouch: true, viewport: { width: 900, height: 750 } });
  await ctx.clock.setFixedTime(new Date(2026,11,21,15,0));
  await ctx.route('**/src/parent-control/config.js', route => route.fulfill({
    contentType: 'text/javascript',
    body: `export const parentConfig={url:${JSON.stringify(cloud)},publishableKey:'sb_publishable_fixture'};`
  }));
  await ctx.route(cloud + '/**', async route => {
    const req = route.request();
    const headers = {
      'Access-Control-Allow-Origin': base, 'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'apikey, content-type, authorization'
    };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    const path = new URL(req.url()).pathname;
    const data = req.postDataJSON();
    let json;
    if (path === '/auth/v1/otp') {
      assert.equal(data.create_user,false);
      json = {};
    } else if (path === '/auth/v1/verify') {
      assert.equal(data.token,'123456');
      json = { access_token:'parent-test-session', expires_in:1800 };
    } else if (path.endsWith('/rpg_parent_control')) {
      assert.equal(req.headers().authorization,'Bearer parent-test-session');
      if (data.operation === 'pair') {
        assert.equal(data.payload.code,code);
        assert.equal(data.payload.name,'Tablet test');
        paired = true;
        json = { ok:true };
      } else if (data.operation === 'lock') {
        locked = data.payload.on;
        revision++;
        json = { ok:true, revision };
      } else if (data.operation === 'list') {
        json = {
          now:serverTime, family:{locked}, devices:paired ? [{
            id:'fixture',name:'Tablet test',policy:{},lastSeen:new Date(serverTime).toISOString(),status:report,
            revision,applied,commands:revision ? [{kind:'lock',state:applied === revision ? 'applied' : 'pending'}] : []
          }] : []
        };
      } else assert.fail('unexpected parent operation');
    } else if (path.endsWith('/rpg_tablet_control')) {
      assert(!req.headers().authorization);
      if (offline) return route.abort('internetdisconnected');
      if (data.operation === 'pair') {
        secret = data.payload.secret;
        assert.match(secret,/^[a-f0-9]{64}$/);
        json = { code, expiresAt:serverTime+300000 };
      } else {
        assert.equal(data.payload.secret,secret);
        report = data.payload.status;
        if (data.payload.outcome === 'applied') applied = Math.max(applied,data.payload.ack);
        json = paired ? {
          id:'fixture',state:'paired',name:'Tablet test',now:serverTime,
          snapshot:{revision,family:{locked},device:{}}
        } : {state:'waiting'};
      }
    } else assert.fail('unexpected request ' + path);
    return route.fulfill({ json, headers });
  });
  const page = await ctx.newPage();
  page.on('pageerror',error => pageErrors.push(error.message));
  return { ctx, page };
}

try {
  const tablet = (await context()).page;
  await tablet.goto(base+'/?test=1');
  await tablet.waitForFunction(() => window.__cmrpg, null, {timeout:12000});
  await tablet.evaluate(() => {
    const { G, pp, i18n, menu, saveMgr } = window.__cmrpg;
    Object.assign(G.store.settings,{ pin:pp.pinHash('7382'),lang:'en',read:false });
    i18n.setLang('en'); saveMgr.save(); menu.openMenu();
  });
  await tablet.click('[data-act="play"][data-arg="0"]');
  await tablet.click('#bset');
  await tablet.fill('#pinIn','7382');
  await tablet.click('[data-act="pin-enter"]');
  await tablet.getByRole('button',{name:'Generate pairing code'}).click();
  await tablet.getByText(code,{exact:false}).waitFor();
  await tablet.locator('#card button[data-act="close"]').last().click();

  const parent = (await context()).page;
  await parent.goto(base+'/parent-control/');
  await parent.getByLabel('Parent email').fill('parent@example.test');
  await parent.getByRole('button',{name:'Send sign-in code'}).click();
  await parent.getByLabel('Code from your email').fill('123456');
  await parent.getByRole('button',{name:'Sign in',exact:true}).click();
  await parent.getByRole('button',{name:'Add tablet'}).click();
  await parent.getByLabel('Tablet name').fill('Tablet test');
  await parent.getByLabel('Pairing code').fill(code);
  await parent.getByRole('button',{name:'Pair tablet',exact:true}).click();
  await parent.getByRole('heading',{name:'Tablet test'}).waitFor();
  await tablet.waitForFunction(k => JSON.parse(localStorage.getItem(k) || '{}').snapshot?.revision === 0,key);
  parent.once('dialog', dialog => dialog.accept());
  await parent.getByRole('button',{name:'Lock game',exact:true}).click();
  await tablet.locator('#remote-restriction').waitFor({timeout:20000});
  await parent.getByText('Lock setting · applied').waitFor({timeout:28000});
  assert.equal(report.restriction,'locked');

  offline = true;
  await tablet.reload();
  await tablet.locator('#remote-restriction').waitFor({timeout:10000});
  assert.equal(await tablet.evaluate(() => window.__cmrpg?.G.playing ?? false),false);
  await parent.getByRole('button',{name:'Unlock game',exact:true}).click();
  await parent.getByText('Lock setting · pending').waitFor();
  assert(await tablet.locator('#remote-restriction').isVisible());

  offline = false;
  await tablet.evaluate(() => dispatchEvent(new Event('online')));
  await tablet.locator('#remote-restriction').waitFor({state:'hidden',timeout:20000});
  await tablet.locator('[data-act="play"][data-arg="0"]').waitFor();
  assert.deepEqual(pageErrors,[]);
  console.log('PASS dashboard sign-in, tablet pairing, enforcement, applied acknowledgement, offline persistence and reconnect unlock');
} finally {
  await browser.close();
  await new Promise(resolve => host.close(resolve));
}
