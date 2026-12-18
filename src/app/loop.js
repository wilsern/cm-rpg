// The frame loop (V1's loop). Stops while the page is hidden to save battery.
import { G } from './game-state.js';
import { update } from '../world/update.js';
import { draw, drawPortrait } from '../render-2d/canvas-renderer.js';
import { tickTimer } from '../ui/quiz.js';
import { bossHud } from '../ui/hud.js';
import { bhud } from '../ui/battle.js';

let last = 0, slow = 0, running = false, raf = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  update(dt); draw(); tickTimer(); if (G.foe) drawPortrait();
  slow += dt; if (slow > .5) { slow = 0; bossHud(); if (G.foe) bhud(); }
  raf = requestAnimationFrame(frame);
}
export function startLoop() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
export function stopLoop() { running = false; cancelAnimationFrame(raf); }

document.addEventListener('visibilitychange', () => { if (document.hidden) stopLoop(); else startLoop(); });
