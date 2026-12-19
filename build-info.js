/* Single source of truth for the build version.
   Loaded as a classic script by index.html (before the modules) and by sw.js (importScripts).
   Bump BUILD.version for every published build; the service-worker cache is named after it. */
self.CM_BUILD = {
  version: '2.1.1-m3',
  date: '2026-12-19',
  milestone: 'M3 — Three.js 3D renderer (switchable with 2D); 2D heroes gain the back-diagonal view from the turnaround sheet; 3D heroes use temporary models until the GLB files arrive'
};
