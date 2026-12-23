export const FAMILIES = {
  VOLT: {
    id: 'VOLT',
    name: 'VOLT // STATIC',
    short: 'VOLT',
    color: '#38BDF8',
    res2Desc: '2+ VOLT: Lightning arcs reach +30% further.',
    res4Desc: '4+ VOLT: Every 3rd wall bounce emits a room-wide static pulse stripping mage orbs.',
  },
  PRISM: {
    id: 'PRISM',
    name: 'PRISM // GLASS',
    short: 'PRISM',
    color: '#E2E8F0',
    res2Desc: '2+ PRISM: All phantom shards gain +1 wall bounce.',
    res4Desc: '4+ PRISM: Phantom shards crack Aegis shields & deal full damage to Crucibles.',
  },
  PYRO: {
    id: 'PYRO',
    name: 'PYRO // CINDER',
    short: 'PYRO',
    color: '#FB7185',
    res2Desc: '2+ PYRO: Explosions gain +20% enemy blast radius.',
    res4Desc: '4+ PYRO: First blast kill each room spawns a fresh Crimson Keg.',
  },
  TEMPO: {
    id: 'TEMPO',
    name: 'TEMPO // BLADE',
    short: 'TEMPO',
    color: '#E63946',
    res2Desc: '2+ TEMPO: Parry Chain grace timer extends +1.5s.',
    res4Desc: '4+ TEMPO: At x5+ Chain, +15% Parry ring & instant Dash trim on kills.',
  },
  GREED: {
    id: 'GREED',
    name: 'GREED // GILD',
    short: 'GREED',
    color: '#F5B841',
    res2Desc: '2+ GREED: All Ink Shard drops +20%.',
    res4Desc: '4+ GREED: Shards magnet-pull 2x faster & +1% bullet speed per 10 Shards picked up.',
  },
  HEX: {
    id: 'HEX',
    name: 'HEX // VOID',
    short: 'HEX',
    color: '#A78BFA',
    res2Desc: '2+ HEX: Bullets exiting Wall-Warp Slits travel +15% faster.',
    res4Desc: '4+ HEX: Each Cursed Decree grants +15% Shard drops & +1 Gilded Guard per Act.',
  },
};

export const FAMILY_ORDER = ['VOLT', 'PRISM', 'PYRO', 'TEMPO', 'GREED', 'HEX'];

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
