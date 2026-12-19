// Paradise Island in 2D (plan step I1). Drawn by code like the forest: a painted ground (sea, sand, grass, paths,
// river, lagoon) made once, then palms, huts, ruins, the cave and the heroes sorted by depth each frame.
// The island has its own random sequence (irnd), so painting it never changes the forest picture.
import { G, P } from '../app/game-state.js';
import { clamp, shade } from '../app/util.js';
import { t } from '../i18n/index.js';
import {
  IW, IH, irnd, ipk, PLACES, LAND, LAGOON, FALLS, RIVER, RIVER_HW, BAYWATER, CLIFF, LADDER, IPATHS, BRIDGES, IPIER, IBOAT, IDOCK,
  CAVE, HUTS, STALLS, PILLARS, ARCH, CRYSTALS, UMBRELLAS, BLOSSOM, VILLAGE, palms, rocks, flowers, rim
} from '../world/island.js';
import { ell, circ, rr, rgrad, label, drawHero, drawPet, HERO_H, petFollow, PET } from './canvas-renderer.js';
import { spritesReady } from './sprites.js';

let ground = null;
const line = (c, pts) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
const landPath = (c, grow) => { c.beginPath(); for (const e of LAND) { c.moveTo(e.x + e.rx * grow, e.y); c.ellipse(e.x, e.y, e.rx * grow, e.ry * grow, 0, 0, Math.PI * 2); } };

// The painted ground, made once (also used as the 3D ground texture).
export function islandGround() {
  if (ground) return ground;
  ground = document.createElement('canvas'); ground.width = IW; ground.height = IH;
  const c = ground.getContext('2d');
  // sea
  let g = c.createLinearGradient(0, 0, 0, IH); g.addColorStop(0, '#1d7fc0'); g.addColorStop(1, '#1668a8'); c.fillStyle = g; c.fillRect(0, 0, IW, IH);
  c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2;
  for (let i = 0; i < 260; i++) { const x = irnd() * IW, y = irnd() * IH, w = 14 + irnd() * 26; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - 5, x + w, y); c.stroke(); }
  // shallow water, foam, sand, grass
  c.fillStyle = '#38b8d8'; landPath(c, 1.1); c.fill();
  c.fillStyle = '#7ad8e8'; landPath(c, 1.045); c.fill();
  c.fillStyle = '#f2ead0'; landPath(c, 1.012); c.fill();
  c.fillStyle = '#ecd8a4'; landPath(c, 1); c.fill();
  c.save(); landPath(c, .94); c.clip();
  c.fillStyle = '#6cbc4a'; c.fillRect(0, 0, IW, IH);
  for (let i = 0; i < 900; i++) { c.globalAlpha = .25 + irnd() * .3; ell(c, irnd() * IW, irnd() * IH, 12 + irnd() * 50, 8 + irnd() * 26, ipk(['#78c856', '#5eae40', '#84d060', '#62b448', '#8ad468'])); }
  c.globalAlpha = .55; c.lineWidth = 1.3;
  for (let i = 0; i < 7000; i++) { const x = irnd() * IW, y = irnd() * IH; c.strokeStyle = irnd() < .5 ? '#4e9a34' : '#9ae078'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (irnd() - .5) * 4, y - 3 - irnd() * 4); c.stroke(); }
  c.globalAlpha = 1; c.restore();
  // Coconut Beach: a wider sandy shore in the south-west
  c.save(); landPath(c, 1); c.clip(); g = c.createRadialGradient(330, 1330, 40, 330, 1330, 330); g.addColorStop(0, '#f6e6b8'); g.addColorStop(.75, 'rgba(240,222,170,.9)'); g.addColorStop(1, 'rgba(240,222,170,0)'); c.fillStyle = g; c.fillRect(0, 900, 800, 700);
  // Rainbow Bay: pastel sand stripes
  ['#ffb0c8', '#ffd89a', '#fff2a0', '#b8f0b0', '#a8d8ff', '#d8b8ff'].forEach((col, i) => { c.globalAlpha = .35; ell(c, 1980, 1320 - i * 8, 260 - i * 30, 120 - i * 14, col); });
  c.globalAlpha = 1; c.restore();
  // Sky Cliff: a raised rocky plateau with grass on top
  ell(c, CLIFF.x + 8, CLIFF.y + 26, CLIFF.rx + 20, CLIFF.ry + 26, 'rgba(40,30,20,.35)');
  ell(c, CLIFF.x, CLIFF.y + 14, CLIFF.rx + 10, CLIFF.ry + 14, '#8a7a6a');
  ell(c, CLIFF.x, CLIFF.y, CLIFF.rx, CLIFF.ry, '#7ec85a');
  for (let i = 0; i < 120; i++) { const a = irnd() * 6.28, d = Math.sqrt(irnd()) * .9; c.globalAlpha = .35; ell(c, CLIFF.x + Math.cos(a) * CLIFF.rx * d, CLIFF.y + Math.sin(a) * CLIFF.ry * d, 8 + irnd() * 20, 5 + irnd() * 10, ipk(['#94d86e', '#6ab448'])); }
  c.globalAlpha = 1;
  // paths
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [w, col] of [[66, '#c8a874'], [54, '#e2c890'], [38, '#eed8a8']]) for (const pl of IPATHS) { line(c, pl); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  for (const pl of IPATHS) for (let i = 1; i < pl.length; i++) {
    const [a, b] = [pl[i - 1], pl[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let d = 0; d < L; d += 14) { const k = d / L; c.globalAlpha = .5; ell(c, a[0] + (b[0] - a[0]) * k + (irnd() - .5) * 34, a[1] + (b[1] - a[1]) * k + (irnd() - .5) * 34, 2 + irnd() * 3, 1.5 + irnd() * 2, ipk(['#b89a6a', '#d8c098', '#a88a5a'])); }
  }
  c.globalAlpha = 1;
  // village plaza
  g = c.createRadialGradient(VILLAGE.x, VILLAGE.y, 20, VILLAGE.x, VILLAGE.y, 160); g.addColorStop(0, '#e8d4a8'); g.addColorStop(1, 'rgba(232,212,168,0)'); c.fillStyle = g; c.fillRect(VILLAGE.x - 170, VILLAGE.y - 170, 340, 340);
  for (let a = 0; a < 6.28; a += .26) for (const r of [40, 70]) { c.globalAlpha = .45; rr(c, VILLAGE.x + Math.cos(a) * r - 7, VILLAGE.y + Math.sin(a) * r * .7 - 5, 14, 10, 3); c.fillStyle = '#c8b08a'; c.fill(); }
  c.globalAlpha = 1;
  // ruins floor
  for (let i = 0; i < 40; i++) { const x = 1780 + irnd() * 240, y = 260 + irnd() * 220; c.globalAlpha = .55; rr(c, x, y, 18 + irnd() * 16, 12 + irnd() * 10, 3); c.fillStyle = ipk(['#b8b0a0', '#a09888', '#c8c0b0']); c.fill(); }
  c.globalAlpha = 1;
  // river, lagoon, bay
  for (const [w, col] of [[RIVER_HW * 2 + 18, '#d8c890'], [RIVER_HW * 2 + 6, '#5ac0e0'], [RIVER_HW * 2 - 14, '#3aa0d8']]) { line(c, RIVER); c.lineWidth = w; c.strokeStyle = col; c.stroke(); }
  ell(c, LAGOON.x, LAGOON.y, LAGOON.rx + 16, LAGOON.ry + 14, '#d8c890'); ell(c, LAGOON.x, LAGOON.y, LAGOON.rx + 4, LAGOON.ry + 3, '#5ac8e8');
  g = c.createRadialGradient(LAGOON.x, LAGOON.y + 10, 10, LAGOON.x, LAGOON.y, LAGOON.rx); g.addColorStop(0, '#9ae8f8'); g.addColorStop(1, '#3aa8e0'); c.fillStyle = g; c.beginPath(); c.ellipse(LAGOON.x, LAGOON.y, LAGOON.rx - 6, LAGOON.ry - 6, 0, 0, 7); c.fill();
  ell(c, BAYWATER.x, BAYWATER.y, BAYWATER.rx + 14, BAYWATER.ry + 12, '#7ad8e8'); ell(c, BAYWATER.x, BAYWATER.y, BAYWATER.rx, BAYWATER.ry, '#38b8d8');
  // bridges and the pier (wooden planks)
  const planks = (x0, y0, x1, y1, hw) => {
    const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); c.save(); c.translate(x0, y0); c.rotate(a);
    c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(4, -hw + 6, L, hw * 2);
    for (let d = 0; d < L; d += 12) { c.fillStyle = (d / 12) % 2 ? '#a8783e' : '#b88848'; c.fillRect(d, -hw, 11, hw * 2); }
    c.fillStyle = '#6a4420'; c.fillRect(0, -hw - 4, L, 5); c.fillRect(0, hw - 1, L, 5); c.restore();
  };
  for (const b of BRIDGES) planks(b.x - Math.cos(b.ang) * b.len, b.y - Math.sin(b.ang) * b.len, b.x + Math.cos(b.ang) * b.len, b.y + Math.sin(b.ang) * b.len, b.hw);
  planks(IPIER.x0, IPIER.y0, IPIER.x1, IPIER.y1, IPIER.hw);
  // the vine ladder up Sky Cliff
  c.fillStyle = '#7a5a30'; c.fillRect(LADDER.x - 22, CLIFF.y + CLIFF.ry - 40, 6, 70); c.fillRect(LADDER.x + 16, CLIFF.y + CLIFF.ry - 40, 6, 70);
  for (let y = CLIFF.y + CLIFF.ry - 34; y < CLIFF.y + CLIFF.ry + 28; y += 12) c.fillRect(LADDER.x - 18, y, 36, 4);
  c.strokeStyle = '#3a8a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(LADDER.x - 20, CLIFF.y + CLIFF.ry - 40); c.quadraticCurveTo(LADDER.x - 30, CLIFF.y + CLIFF.ry, LADDER.x - 18, CLIFF.y + CLIFF.ry + 26); c.stroke();
  // flowers
  for (const f of flowers) { circ(c, f.x, f.y, 3.2, f.c); circ(c, f.x, f.y, 1.3, '#fff6c0'); }
  return ground;
}

// ---- things that stand up (drawn by depth) ----
function palm(c, p) {
  const s = p.s, sw = Math.sin(G.T * 1.4 + p.x) * .04;
  ell(c, p.x + 20 * s, p.y + 3, 34 * s, 10 * s, 'rgba(0,0,0,.25)');
  c.save(); c.translate(p.x, p.y); c.lineCap = 'round';
  const tx = p.lean * 60 * s, ty = -112 * s;
  c.strokeStyle = '#8a6438'; c.lineWidth = 11 * s; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(tx * .2, ty * .55, tx, ty); c.stroke();
  c.strokeStyle = '#6a4a28'; c.lineWidth = 2; for (let k = .15; k < 1; k += .14) { const x = tx * k * k, y = ty * k; c.beginPath(); c.moveTo(x - 5 * s, y); c.lineTo(x + 5 * s, y + 2); c.stroke(); }
  c.translate(tx, ty); c.rotate(sw);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2 + .3, L = 58 * s, ex = Math.cos(a) * L, ey = Math.sin(a) * L * .45 + 14 * s;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(ex * .5, ey * .5 - 22 * s, ex, ey); c.quadraticCurveTo(ex * .55, ey * .5 - 6 * s, 0, 0);
    c.fillStyle = i % 2 ? '#3e9a34' : '#52b03e'; c.fill(); c.strokeStyle = '#2a6a22'; c.lineWidth = 1; c.stroke();
  }
  circ(c, -5 * s, 6 * s, 6 * s, '#7a5020'); circ(c, 5 * s, 7 * s, 6 * s, '#8a5a24'); circ(c, 0, 11 * s, 5.5 * s, '#6a4418');
  c.restore();
}
function rock(c, r) { ell(c, r.x + 4, r.y + 3, r.r * 1.1, r.r * .45, 'rgba(0,0,0,.3)'); c.beginPath(); c.ellipse(r.x, r.y - r.r * .4, r.r, r.r * .75, 0, 0, 7); c.fillStyle = rgrad(c, r.x, r.y - r.r * .5, r.r, '#d0c8b8', '#9a9080', '#5a5448'); c.fill(); }
function hut(c, h) {
  const { x, y, s } = h; c.save(); c.translate(x, y); c.scale(s, s);
  ell(c, 6, 6, 62, 16, 'rgba(0,0,0,.3)');
  rr(c, -46, -62, 92, 66, 6); let g = c.createLinearGradient(-46, 0, 46, 0); g.addColorStop(0, '#e8c890'); g.addColorStop(1, '#b08850'); c.fillStyle = g; c.fill(); c.strokeStyle = '#5a3a1a'; c.lineWidth = 2; c.stroke();
  rr(c, -12, -38, 24, 42, 10); c.fillStyle = '#6a3e1a'; c.fill();
  rr(c, 18, -46, 18, 16, 3); c.fillStyle = `rgba(255,220,130,${.8 + Math.sin(G.T * 2 + x) * .1})`; c.fill();
  c.beginPath(); c.moveTo(-62, -58); c.lineTo(0, -112); c.lineTo(62, -58); c.closePath(); g = c.createLinearGradient(0, -112, 0, -58); g.addColorStop(0, '#5a8ad8'); g.addColorStop(1, '#2e5aa8'); c.fillStyle = g; c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.25)'; for (let i = -50; i < 50; i += 12) { c.beginPath(); c.moveTo(i, -60); c.lineTo(i * .2, -104); c.stroke(); }
  // a bunny banner over the door
  c.fillStyle = '#f2e6d0'; circ(c, 0, -76, 9, '#f2e6d0'); ell(c, -4, -90, 3, 8, '#f2e6d0'); ell(c, 4, -90, 3, 8, '#f2e6d0');
  c.restore();
}
function stall(c, s) {
  ell(c, s.x + 4, s.y + 4, 40, 10, 'rgba(0,0,0,.3)');
  c.fillStyle = '#8a5a2a'; c.fillRect(s.x - 32, s.y - 56, 5, 56); c.fillRect(s.x + 27, s.y - 56, 5, 56);
  rr(c, s.x - 34, s.y - 24, 68, 24, 3); c.fillStyle = '#b07a40'; c.fill();
  for (let i = 0; i < 5; i++) circ(c, s.x - 22 + i * 11, s.y - 27, 5, ['#ff7a3a', '#ffd040', '#7ad040', '#ff5a6a', '#ffb040'][i]);
  for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(s.x - 40 + i * 13.3, s.y - 56); c.lineTo(s.x - 40 + (i + 1) * 13.3, s.y - 56); c.lineTo(s.x - 40 + (i + .5) * 13.3, s.y - 44); c.closePath(); c.fillStyle = i % 2 ? '#ffffff' : s.c; c.fill(); }
  rr(c, s.x - 40, s.y - 70, 80, 15, 4); c.fillStyle = s.c; c.fill();
}
function pillar(c, p) {
  ell(c, p.x + 6, p.y + 3, 24, 8, 'rgba(0,0,0,.3)');
  const g = c.createLinearGradient(p.x - 16, 0, p.x + 16, 0); g.addColorStop(0, '#d8d0c0'); g.addColorStop(1, '#8a8274');
  c.fillStyle = g; c.fillRect(p.x - 15, p.y - p.h, 30, p.h);
  c.strokeStyle = 'rgba(90,80,70,.5)'; c.lineWidth = 2; for (let k = -8; k <= 8; k += 8) { c.beginPath(); c.moveTo(p.x + k, p.y - p.h + 6); c.lineTo(p.x + k, p.y - 4); c.stroke(); }
  if (p.broken) { c.beginPath(); c.moveTo(p.x - 15, p.y - p.h); c.lineTo(p.x - 4, p.y - p.h - 10); c.lineTo(p.x + 6, p.y - p.h + 4); c.lineTo(p.x + 15, p.y - p.h - 6); c.lineTo(p.x + 15, p.y - p.h + 2); c.closePath(); c.fillStyle = '#c8c0b0'; c.fill(); }
  else { c.fillStyle = '#e8e0d0'; c.fillRect(p.x - 20, p.y - p.h - 10, 40, 12); }
  c.fillStyle = 'rgba(80,150,60,.75)'; ell(c, p.x - 10, p.y - p.h * .4, 7, 14, 'rgba(80,150,60,.7)');
}
function arch(c) {
  const { x, y, w } = ARCH;
  for (const sx of [-1, 1]) pillar(c, { x: x + sx * w / 2, y, h: 140 });
  c.fillStyle = '#d0c8b8'; c.fillRect(x - w / 2 - 22, y - 168, w + 44, 26); c.strokeStyle = '#8a8274'; c.lineWidth = 2; c.strokeRect(x - w / 2 - 22, y - 168, w + 44, 26);
  c.fillStyle = '#b8a8f0'; circ(c, x, y - 155, 7, `rgba(190,160,255,${.7 + Math.sin(G.T * 3) * .25})`);
}
function cave(c) {
  const { x, y, r } = CAVE;
  ell(c, x + 10, y + 16, r * 1.3, r * .5, 'rgba(0,0,0,.3)');
  c.beginPath(); c.ellipse(x, y + 10, r * 1.25, r * 1.05, 0, Math.PI, 0); c.closePath(); c.fillStyle = rgrad(c, x - 30, y - 60, r * 1.3, '#a898b8', '#6a5a7a', '#3a2e48'); c.fill();
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i + .5) / 9 * Math.PI; ell(c, x + Math.cos(a) * r * .9, y + 10 + Math.sin(a) * r * .8, 22, 14, 'rgba(60,140,60,.55)'); }
  // the mouth faces west, glowing purple
  const mx = x - r * .85, my = y + 6; c.beginPath(); c.ellipse(mx + 30, my, 44, 52, 0, Math.PI, 0); c.closePath();
  const g = c.createRadialGradient(mx + 30, my - 10, 4, mx + 30, my - 10, 60); g.addColorStop(0, `rgba(220,160,255,${.85 + Math.sin(G.T * 2.5) * .1})`); g.addColorStop(1, '#2a1640'); c.fillStyle = g; c.fill();
}
function crystal(c, k) {
  const s = k.s, x = k.x, y = k.y;
  ell(c, x + 4, y + 2, 20 * s, 7 * s, 'rgba(0,0,0,.3)');
  for (const [dx, h, w, col] of [[-10, 38, 9, '#c8a0ff'], [0, 58, 12, '#e8c8ff'], [11, 42, 9, '#a878ff']]) {
    c.beginPath(); c.moveTo(x + (dx - w) * s, y); c.lineTo(x + dx * s, y - h * s); c.lineTo(x + (dx + w) * s, y); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = '#6a40b0'; c.lineWidth = 1.2; c.stroke();
  }
}
function umbrella(c, u) {
  ell(c, u.x + 20, u.y + 4, 40, 12, 'rgba(0,0,0,.22)');
  c.fillStyle = '#f2f2f2'; c.fillRect(u.x - 2, u.y - 66, 4, 66);
  for (let i = 0; i < 8; i++) { const a0 = Math.PI + i / 8 * Math.PI, a1 = Math.PI + (i + 1) / 8 * Math.PI; c.beginPath(); c.moveTo(u.x, u.y - 74); c.ellipse(u.x, u.y - 64, 44, 18, 0, a0, a1); c.closePath(); c.fillStyle = i % 2 ? '#ffffff' : u.c; c.fill(); }
}
function blossom(c) {
  const { x, y } = BLOSSOM; ell(c, x + 24, y + 4, 70, 20, 'rgba(0,0,0,.25)');
  c.fillStyle = '#6a4428'; c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x - 6, y - 70); c.lineTo(x + 6, y - 70); c.lineTo(x + 10, y); c.closePath(); c.fill();
  for (const [dx, dy, r] of [[-40, -96, 38], [36, -98, 36], [0, -124, 44], [-24, -138, 30], [28, -140, 30], [0, -88, 34]]) { c.beginPath(); c.arc(x + dx, y + dy, r, 0, 7); c.fillStyle = rgrad(c, x + dx, y + dy, r, '#ffe0f0', '#ff9ac8', '#d86aa0'); c.fill(); }
}
function rimRock(c, r) { c.beginPath(); c.ellipse(r.x, r.y - r.r * .35, r.r, r.r * .7, 0, 0, 7); c.fillStyle = rgrad(c, r.x, r.y - r.r * .5, r.r, '#b8a898', '#8a7a6a', '#5a4a3a'); c.fill(); }
function waterfall(c) {
  const { x, y } = FALLS;
  ell(c, x, y - 10, 150, 60, '#8a7a6a'); ell(c, x, y - 30, 140, 50, '#6cbc4a');
  c.beginPath(); c.moveTo(x - 50, y - 30); c.lineTo(x + 50, y - 30); c.lineTo(x + 60, y + 70); c.lineTo(x - 60, y + 70); c.closePath();
  const g = c.createLinearGradient(0, y - 30, 0, y + 70); g.addColorStop(0, '#7ad0f0'); g.addColorStop(1, '#c8f2ff'); c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const sx = x - 45 + i * 15, off = (G.T * 120 + i * 37) % 100; c.beginPath(); c.moveTo(sx, y - 30 + off * .6); c.lineTo(sx + (sx - x) * .02, y - 30 + off * .6 + 24); c.stroke(); }
  for (let i = 0; i < 8; i++) { const a = G.T * 2 + i; circ(c, x - 55 + i * 15, y + 70 + Math.sin(a) * 3, 9 + Math.sin(a * 1.7) * 3, 'rgba(255,255,255,.75)'); }
}
function boat(c) {
  const { x, y } = IBOAT, b = Math.sin(G.T * 1.8) * 3;
  ell(c, x, y + 18, 62, 12, 'rgba(0,40,80,.35)');
  c.save(); c.translate(x, y + b);
  c.beginPath(); c.moveTo(-60, -6); c.lineTo(60, -6); c.lineTo(44, 16); c.lineTo(-44, 16); c.closePath(); c.fillStyle = '#8a5a2a'; c.fill(); c.strokeStyle = '#3a200a'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#5a3a1a'; c.fillRect(-3, -96, 6, 92);
  c.beginPath(); c.moveTo(4, -92); c.lineTo(52, -16); c.lineTo(4, -16); c.closePath(); c.fillStyle = '#fff6e0'; c.fill(); c.strokeStyle = '#c9a356'; c.stroke();
  c.beginPath(); c.moveTo(-4, -84); c.lineTo(-40, -16); c.lineTo(-4, -16); c.closePath(); c.fillStyle = '#f2e2c2'; c.fill(); c.stroke();
  c.beginPath(); c.moveTo(3, -104); c.lineTo(24, -98); c.lineTo(3, -92); c.closePath(); c.fillStyle = '#8a5ac8'; c.fill();
  c.restore();
}
function rainbow(c) {
  const x = 2000, y = 1330; c.save(); c.globalAlpha = .45 + Math.sin(G.T * .8) * .08; c.lineWidth = 9;
  ['#ff5a5a', '#ffa040', '#ffe040', '#60d060', '#40a8ff', '#a070ff'].forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.arc(x, y, 170 - i * 9, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); });
  c.restore();
}

// ---- one frame ----
const partnerHere = () => { const pt = G.partner; return pt && pt.p && pt.a === 'island' && performance.now() - pt.at < 3000 ? pt : null; };
export function drawIsland(c, cw, ch, dpr, scale) {
  const vw = cw / scale, vh = ch / scale, p = P();
  G.camX = clamp(G.hero.x - vw / 2, 0, Math.max(0, IW - vw)); G.camY = clamp(G.hero.y - vh / 2, 0, Math.max(0, IH - vh));
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#1668a8'; c.fillRect(0, 0, cw, ch);
  c.setTransform(dpr * scale, 0, 0, dpr * scale, -G.camX * dpr * scale, -G.camY * dpr * scale);
  c.drawImage(islandGround(), 0, 0);
  // sparkles on the water
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 24; i++) { const x = (i * 337 + G.T * 6) % IW, y = (i * 211) % IH, a = Math.max(0, Math.sin(G.T * 2 + i)); circ(c, x, y, 2 + a * 2, `rgba(255,255,255,${a * .35})`); }
  c.globalCompositeOperation = 'source-over';
  const ents = [], inV = (x, y, m = 140) => x > G.camX - m && x < G.camX + vw + m && y > G.camY - 60 && y < G.camY + vh + 200;
  for (const pm of palms) if (inV(pm.x, pm.y)) ents.push([pm.y, () => palm(c, pm)]);
  for (const r of rocks) if (inV(r.x, r.y)) ents.push([r.y, () => rock(c, r)]);
  for (const r of rim) if (inV(r.x, r.y)) ents.push([r.y, () => rimRock(c, r)]);
  for (const h of HUTS) if (inV(h.x, h.y, 160)) ents.push([h.y, () => hut(c, h)]);
  for (const s of STALLS) if (inV(s.x, s.y)) ents.push([s.y, () => stall(c, s)]);
  for (const pl of PILLARS) if (inV(pl.x, pl.y)) ents.push([pl.y, () => pillar(c, pl)]);
  if (inV(ARCH.x, ARCH.y, 220)) ents.push([ARCH.y, () => arch(c)]);
  if (inV(CAVE.x, CAVE.y, 260)) ents.push([CAVE.y + 10, () => cave(c)]);
  for (const k of CRYSTALS) if (inV(k.x, k.y)) ents.push([k.y, () => crystal(c, k)]);
  for (const u of UMBRELLAS) if (inV(u.x, u.y)) ents.push([u.y, () => umbrella(c, u)]);
  if (inV(BLOSSOM.x, BLOSSOM.y, 200)) ents.push([BLOSSOM.y, () => blossom(c)]);
  if (inV(FALLS.x, FALLS.y, 220)) ents.push([FALLS.y - 40, () => waterfall(c)]);
  if (inV(IBOAT.x, IBOAT.y, 200)) ents.push([IBOAT.y, () => boat(c)]);
  if (inV(2000, 1330, 300)) ents.push([1150, () => rainbow(c)]);
  if (G.playing && p.pet) { petFollow(G.hero.x, G.hero.y, G.hero.face); ents.push([PET.y, () => drawPet(c, PET.x, PET.y, G.T, 1)]); }
  if (G.playing) ents.push([G.hero.y, () => { drawHero(c, G.hero.x, G.hero.y - (G.hero.jz || 0), p, G.hero.walk, G.hero.face, 1, G.hero.dir || 'front'); }]);
  const pt = partnerHere();
  if (pt && inV(pt.rx, pt.ry)) { ents.push([pt.ry, () => drawHero(c, pt.rx, pt.ry, { char: pt.ch, color: pt.c }, pt.walk, pt.f, 1, pt.d)]); if (pt.pt) ents.push([pt.ry - 1, () => drawPet(c, pt.rx - 38 * pt.f, pt.ry - 6, G.T + 1.3, 1)]); }
  ents.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
  // warm daylight, a little dimmer with the darker brightness settings
  const dim = { dark: .22, mid: .1, bright: 0 }[G.store.settings.bright] ?? .1;
  if (dim) { c.fillStyle = `rgba(20,30,60,${dim})`; c.fillRect(G.camX, G.camY, vw, vh); }
  c.globalCompositeOperation = 'lighter';
  for (const q of G.parts) { const a = 1 - q.t / q.l; c.globalAlpha = Math.max(0, a); circ(c, q.x, q.y, Math.max(.5, q.s * a), q.c); }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  if (G.hero.tx != null && G.playing) { const r = 10 + Math.sin(G.T * 8) * 3; c.beginPath(); c.ellipse(G.hero.tx, G.hero.ty, r * 1.6, r * .7, 0, 0, 7); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke(); }
  // place names and the pier
  for (const pl of PLACES) if (inV(pl.x, pl.y, 300)) {   // place names, faded while a hero stands right under one
    const ly = pl.y - pl.r * .8, near = Math.hypot(G.hero.x - pl.x, G.hero.y - 40 - ly) < 150;
    c.globalAlpha = near ? .35 : .95; label(c, t('place.' + pl.id), pl.x, ly, '#fff2c0', 18); c.globalAlpha = 1;
  }
  if (inV(IDOCK.x, IDOCK.y)) label(c, '⛵ ' + t('map.boat'), IDOCK.x + 10, IDOCK.y - 70, '#bfeaff', 15);
  if (pt && inV(pt.rx, pt.ry)) label(c, `${pt.n} Lv${pt.l}`, pt.rx, pt.ry - (spritesReady(pt.ch) ? HERO_H + 12 : 82), shade(pt.c, .5), 14);
  if (G.playing) label(c, p.name, G.hero.x, G.hero.y - (spritesReady(p.char) ? HERO_H + 12 : 82), shade(p.color, .5), 14);
  for (const f of G.fx) { c.globalAlpha = Math.max(0, 1 - f.t / 1.4); label(c, f.txt, f.x, f.y - f.t * 40, f.c, 20); }
  c.globalAlpha = 1;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vg = c.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * .4, cw / 2, ch / 2, Math.max(cw, ch) * .8); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,20,40,.3)'); c.fillStyle = vg; c.fillRect(0, 0, cw, ch);
}
export const disposeIsland = () => { ground = null; };
