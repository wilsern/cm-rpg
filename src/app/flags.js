// Feature flags. In M1 only the 2D Canvas renderer exists; the Three.js renderer arrives in M3.
// ?renderer=canvas|three in the address overrides the saved choice (three is ignored until it exists).
const AVAILABLE = ['canvas'];
export function rendererFlag(saved) {
  let r = saved || 'canvas';
  try { const q = new URLSearchParams(location.search).get('renderer'); if (q) r = q; } catch (e) { /* ignore */ }
  return AVAILABLE.includes(r) ? r : 'canvas';
}
