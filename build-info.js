/* Single source of truth for the build version.
   Loaded as a classic script by index.html (before the modules) and by sw.js (importScripts).
   Bump BUILD.version for every published build; the service-worker cache is named after it. */
self.CM_BUILD = {
  version: '2.3.0-world2-beta',
  date: '2026-12-21',
  milestone: 'Multiplayer stability: preserve reward and hit-deduplication state across same-family host retries; process island mission rewards outside active play; prevent cleared Rock Guardians from respawning'
};
