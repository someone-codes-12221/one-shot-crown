export const FAMILIES = {
  STILLNESS: {
    id: 'STILLNESS',
    name: 'STILLNESS // BREATH',
    short: 'STILLNESS',
    color: '#F4F4F0',
    res2Desc: '2+ STILLNESS: Aiming slows enemy projectiles an extra 50%.',
    res4Desc: '4+ STILLNESS: Holding for 0.6s guarantees your next Launch is a Crit.',
  },
  IGNITION: {
    id: 'IGNITION',
    name: 'IGNITION // SNAP',
    short: 'IGNITION',
    color: '#FB7185',
    res2Desc: '2+ IGNITION: Launch speed +15%.',
    res4Desc: '4+ IGNITION: First 0.15s of every launch is completely Invulnerable.',
  },
  RICOCHET: {
    id: 'RICOCHET',
    name: 'RICOCHET // BANK',
    short: 'RICOCHET',
    color: '#38BDF8',
    res2Desc: '2+ RICOCHET: Every wall bounce refills +12% Breath Ring.',
    res4Desc: '4+ RICOCHET: Your first bounce per launch leaves a mini Split Prism for 3s.',
  },
  CARNAGE: {
    id: 'CARNAGE',
    name: 'CARNAGE // SLICE',
    short: 'CARNAGE',
    color: '#F5B841',
    res2Desc: '2+ CARNAGE: Corpses launch forward with knockback.',
    res4Desc: '4+ CARNAGE: Multi-kills (2+ in one launch) immediately refill 100% Breath Ring.',
  },
  CLASH: {
    id: 'CLASH',
    name: 'CLASH // IMPACT',
    short: 'CLASH',
    color: '#E63946',
    res2Desc: '2+ CLASH: Clashing jumps Chain Velocity by +2.',
    res4Desc: '4+ CLASH: Clashing resets Crimson Rally timer & grants 0.5s invulnerability.',
  },
};

export const FAMILY_ORDER = ['STILLNESS', 'IGNITION', 'RICOCHET', 'CARNAGE', 'CLASH'];

export function getFamilyCounts(ownedIds = [], mutationById = {}) {
  const counts = {};
  for (const f of FAMILY_ORDER) counts[f] = 0;
  for (const id of ownedIds) {
    const fam = mutationById[id]?.family;
    if (fam && counts[fam] !== undefined) counts[fam] += 1;
  }
  return counts;
}

export function getOwnedFamiliesSet(ownedIds = [], mutationById = {}) {
  const set = new Set();
  for (const id of ownedIds) {
    const fam = mutationById[id]?.family;
    if (fam) set.add(fam);
  }
  return set;
}

export function getActiveResonances(ownedIds = [], mutationById = {}) {
  const counts = getFamilyCounts(ownedIds, mutationById);
  const active = [];
  for (const fam of FAMILY_ORDER) {
    const count = counts[fam];
    const def = FAMILIES[fam];
    if (count >= 4) {
      active.push({ family: fam, tier: 4, count, name: def.name, color: def.color, desc: `${def.res2Desc} ${def.res4Desc}` });
    } else if (count >= 2) {
      active.push({ family: fam, tier: 2, count, name: def.name, color: def.color, desc: def.res2Desc });
    }
  }
  return { counts, active };
}
