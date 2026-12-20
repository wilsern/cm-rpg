/* Single source of truth for the build version.
   Loaded as a classic script by index.html (before the modules) and by sw.js (importScripts).
   Bump BUILD.version for every published build; the service-worker cache is named after it. */
self.CM_BUILD = {
  version: '2.2.1-island',
  date: '2026-12-20',
  milestone: 'Paradise Island mission complete; Host and Join mode show only the hero each child chose (no other heroes following)'
};
