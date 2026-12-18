/* Single source of truth for the build version.
   Loaded as a classic script by index.html (before the modules) and by sw.js (importScripts).
   Bump BUILD.version for every published build; the service-worker cache is named after it. */
self.CM_BUILD = {
  version: '2.0.0-m2',
  date: '2026-12-19',
  milestone: 'M2 — two tablets on PeerJS, bedtime, notices, screen wake lock'
};
