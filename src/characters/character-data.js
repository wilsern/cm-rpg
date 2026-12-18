// Hero save data. In M1 heroes are V1's 2D heroes; Luna, Mimi and Coco arrive with real GLB models in M3.
export const COLORS = ['#c8301e', '#2f6fd6', '#d8901a', '#7a44c8', '#1f9a6a', '#d04a8a'];
export const SLOTK = ['weapon', 'helm', 'armor', 'shield'];

export function newPlayer(name, color) {
  return {
    name, color, lvl: 1, xp: 0, gold: 5, hp: 5, potions: 1, bag: [],
    eq: { weapon: null, helm: null, armor: null, shield: null },
    stats: { math: [0, 0], zh: [0, 0], ms: [0, 0], en: [0, 0] },
    streak: 0, kills: 0, bosses: 0, stage: 1, skills: 0, seal: false
  };
}
