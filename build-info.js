/* Single source of truth for the build version.
   Loaded as a classic script by index.html (before the modules) and by sw.js (importScripts).
   Bump BUILD.version for every published build; the service-worker cache is named after it. */
self.CM_BUILD = {
  version: '2.2.2-island',
  date: '2026-12-20',
  milestone: 'Paradise Island mission complete; the Jump button is always shown (also with tap-to-walk), and a tapped stone across the sky gap stays the target until Jump; Host and Join show only each child’s own hero'
};
