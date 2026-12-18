// Tap or hold to walk, keyboard, and the bottom buttons (V1). Listeners are attached once.
import { G, P, float, burst } from '../app/game-state.js';
import { $ } from '../app/util.js';
import { t } from '../i18n/index.js';
import { TOWN } from '../world/map.js';
import { maxHp } from '../combat/combat-rules.js';
import { save } from '../systems/save-manager.js';
import { audio, beep } from '../systems/audio.js';
import { screenToWorld } from '../render-2d/canvas-renderer.js';
import { hud } from './hud.js';
import { openBag } from './inventory.js';
import { openMenu } from './hero-select.js';
import { openParent } from './parent-panel.js';

let wired = false, down = false;
export function wireControls() {
  if (wired) return; wired = true;
  const cv = $('cv');
  const setTarget = e => { const w = screenToWorld(e.clientX, e.clientY); G.hero.tx = w.x; G.hero.ty = w.y; };
  cv.addEventListener('pointerdown', e => { audio(); if (G.mode !== 'play') return; down = true; try { cv.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } setTarget(e); });
  cv.addEventListener('pointermove', e => { if (down && G.mode === 'play') setTarget(e); });
  addEventListener('pointerup', () => { down = false; }); addEventListener('pointercancel', () => { down = false; });
  addEventListener('keydown', e => {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (G.mode === 'modal') { if (/^[1-4]$/.test(k)) document.querySelectorAll('.ans .a')[+k - 1]?.click(); return; }
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) { G.keys[k] = true; e.preventDefault(); audio(); }
  });
  addEventListener('keyup', e => { G.keys[e.key.toLowerCase()] = false; });
  addEventListener('blur', () => { G.keys = {}; });

  $('bbag').addEventListener('click', () => { audio(); if (G.mode === 'play') openBag(); });
  $('bpot').addEventListener('click', () => {
    audio(); const p = P(), hero = G.hero; if (G.mode !== 'play') return;
    if (p.potions <= 0) { float(hero.x, hero.y - 80, t('float.noPotion'), '#fff'); return; }
    if (p.hp >= maxHp(p)) { float(hero.x, hero.y - 80, t('float.fullHp'), '#fff'); return; }
    p.potions--; p.hp = Math.min(maxHp(p), p.hp + 3); float(hero.x, hero.y - 80, t('float.heal3'), '#ff8a7a');
    burst(hero.x, hero.y - 30, 24, '#ff4a3a', 80, .7, 3, 30); beep(600, .1); beep(900, .12, .1); hud(); save();
  });
  $('btown').addEventListener('click', () => {
    audio(); if (G.mode !== 'play') return; const hero = G.hero;
    burst(hero.x, hero.y - 30, 40, '#6aaaff', 120, .8, 3);
    hero.x = TOWN.x + 40; hero.y = TOWN.y + 120; hero.tx = null; hero.inv = 1.5;
    burst(hero.x, hero.y - 30, 40, '#6aaaff', 120, .8, 3); float(hero.x, hero.y - 80, t('float.home'), '#9fd0ff'); beep(500, .1); beep(750, .15, .1);
  });
  $('bswap').addEventListener('click', () => { audio(); if (G.mode === 'play') openMenu(); });
  $('bset').addEventListener('click', () => { audio(); if (G.mode === 'play') openParent(); });
}
