export const DECREES = {
  haste: {
    id: 'haste',
    name: 'DECREE OF HASTE',
    shortName: 'HASTE',
    color: '#F59E0B',
    scoreMult: 0.25,
    unlockKey: 'room_5_clear',
    unlockText: 'Clear Room 5 (Elite Vault)',
    desc: 'All enemies move, lunge & lock telegraphs +20% faster. The Arbiter glides +18% faster.'
  },
  scarcity: {
    id: 'scarcity',
    name: 'DECREE OF SCARCITY',
    shortName: 'SCARCITY',
    color: '#A78BFA',
    scoreMult: 0.25,
    unlockKey: 'room_5_clear',
    unlockText: 'Clear Room 5 (Elite Vault)',
    desc: 'Milestone Drafts offer 2 cards instead of 3.'
  },
  fragility: {
    id: 'fragility',
    name: 'DECREE OF FRAGILITY',
    shortName: 'FRAGILITY',
    color: '#FB7185',
    scoreMult: 0.25,
    unlockKey: 'room_5_clear',
    unlockText: 'Clear Room 5 (Elite Vault)',
    desc: '-1 Max HP (minimum 1 Max HP).'
  },
  volatility: {
    id: 'volatility',
    name: 'DECREE OF VOLATILITY',
    shortName: 'VOLATILITY',
    color: '#EF4444',
    scoreMult: 0.25,
    unlockKey: 'boss_1_clear',
    unlockText: 'Defeat The Arbiter (Room 10)',
    desc: 'Tier 2 bullets turn volatile & hostile after 3 wall bounces until parried.'
  },
  sovereign: {
    id: 'sovereign',
    name: 'DECREE OF THE SOVEREIGN',
    shortName: 'SOVEREIGN',
    color: '#EAB308',
    scoreMult: 0.25,
    unlockKey: 'boss_1_clear',
    unlockText: 'Defeat The Arbiter (Room 10)',
    desc: '+1 enemy reinforcement in Elite Rooms 5 & 9; The Arbiter gains +0.5 posture & tighter feints.'
  }
};

export const DECREE_ORDER = ['haste', 'scarcity', 'fragility', 'volatility', 'sovereign'];

export function getDecreeDef(id) {
  return DECREES[id] || null;
}

export function computeRunScoreMultiplier(crownId, activeDecrees = [], crownDefs = null) {
  let mult = 1.0;
  if (crownDefs && crownDefs[crownId]) {
    mult = crownDefs[crownId].scoreMult || 1.0;
  }
  for (const id of activeDecrees) {
    if (DECREES[id]) mult += DECREES[id].scoreMult;
  }
  return Math.round(mult * 100) / 100;
}
