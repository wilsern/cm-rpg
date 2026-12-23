/* Single source of truth for the build version.
   Loaded as a classic script by index.html (before the modules) and by sw.js (importScripts).
   Bump BUILD.version for every published build; the service-worker cache is named after it. */
self.CM_BUILD = {
  version: '2.13.3',
  date: '2026-12-23',
  milestone: 'Guardian Saga Chapters 1–6 — adaptive twin co-op rendering',
  betaDirectWorld2: false
};
