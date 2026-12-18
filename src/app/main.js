// Entry point: load the save, set the language, start the renderer, controls, service worker and loop.
import { G } from './game-state.js';
import { $ } from './util.js';
import { rendererFlag } from './flags.js';
import { setLang, t } from '../i18n/index.js';
import { load, persist } from '../systems/save-manager.js';
import { registerSW, pwa } from '../systems/pwa.js';
import { initCanvas } from '../render-2d/canvas-renderer.js';
import { wireDialogs } from '../ui/dialogs.js';
import { wireControls } from '../ui/mobile-controls.js';
import { hud, toast } from '../ui/hud.js';
import { openMenu } from '../ui/hero-select.js';
import { startLoop } from './loop.js';

load();
setLang(G.store.settings.lang);
G.renderer = rendererFlag(G.store.settings.renderer);   // 'canvas' in M1
initCanvas($('cv'));
wireDialogs();
wireControls();
hud();
openMenu();
startLoop();

pwa.onChange = what => { if (what === 'update') toast(t('update.ready')); };
registerSW();
persist();

// Test hooks for the automated end-to-end tests only (?test=1). Not used in normal play.
if (new URLSearchParams(location.search).has('test')) {
  Promise.all([import('../ui/battle.js'), import('../ui/stage-dialogs.js'), import('../ui/quiz.js'), import('../ui/shop.js'), import('../ui/inventory.js'), import('../systems/save-manager.js'), import('../i18n/index.js'), import('../ui/parent-panel.js')])
    .then(([battle, stage, quiz, shop, inv, saveMgr, i18n, pp]) => { window.__cmrpg = { G, battle, stage, quiz, shop, inv, saveMgr, i18n, pp }; });
}
