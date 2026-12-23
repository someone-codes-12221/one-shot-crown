import { MUTATION_BY_ID } from './mutations.js';

export const SYNERGIES = {
  solar_flare: {
    id: 'solar_flare',
    name: 'SOLAR FLARE',
    familyPair: ['STILLNESS', 'IGNITION'],
    trigger: 'ON LAUNCH',
    color: '#FB7185',
    desc: 'Holding 0.4s+ ignites your launch with a 120px crimson shock-cone that melts shields & lights Kegs.',
  },
  blind_bank: {
    id: 'blind_bank',
    name: 'BLIND BANK',
    familyPair: ['STILLNESS', 'RICOCHET'],
    trigger: 'ON BOUNCE',
    color: '#38BDF8',
    desc: 'Every wall bounce emits a Slow-Mo shock ring that bends nearby enemies straight into your next ricochet.',
  },
  lineup_nuke: {
    id: 'lineup_nuke',
    name: 'LINE-UP NUKE',
    familyPair: ['STILLNESS', 'CARNAGE'],
    trigger: 'ON HOLD / KILL',
    color: '#F5B841',
    desc: 'Enemies touched by your dotted preview line explode into Crimson Kegs when sliced.',
  },
  heart_freeze: {
    id: 'heart_freeze',
    name: 'STOPPED PULSE',
    familyPair: ['STILLNESS', 'CLASH'],
    trigger: 'ON CLASH',
    color: '#F4F4F0',
    desc: 'Clashing freezes the entire room in bone-white ink for 1.2s while your Breath Ring stays free.',
  },
  blender_wake: {
    id: 'blender_wake',
    name: 'BLENDER WAKE',
    familyPair: ['IGNITION', 'RICOCHET'],
    trigger: 'ON BOUNCE',
    color: '#38BDF8',
    desc: 'Phantom Clones spawned on bounces also drag burning Cinder Wake ribbons & spray glass splinters.',
  },
  crimson_comet: {
    id: 'crimson_comet',
    name: 'CRIMSON COMET',
    familyPair: ['IGNITION', 'CARNAGE'],
    trigger: 'ON KILL',
    color: '#FB7185',
    desc: 'Kills mid-flight supercharge your remaining launch speed +25% and spray 4 bone splinters.',
  },
  snap_railgun: {
    id: 'snap_railgun',
    name: 'SNAP RAILGUN',
    familyPair: ['IGNITION', 'CLASH'],
    trigger: 'ON CLASH',
    color: '#E63946',
    desc: 'Clashing primes an instant Snap-Launch hitscan lightning rail straight across the arena.',
  },
  domino_pinball: {
    id: 'domino_pinball',
    name: 'DOMINO PINBALL',
    familyPair: ['RICOCHET', 'CARNAGE'],
    trigger: 'ON BOUNCE / KILL',
    color: '#F5B841',
    desc: 'Wall bounces launch nearby corpses like bowling balls, wall-slamming survivors for Crits.',
  },
  prism_counter: {
    id: 'prism_counter',
    name: 'PRISM COUNTER',
    familyPair: ['RICOCHET', 'CLASH'],
    trigger: 'ON CLASH',
    color: '#38BDF8',
    desc: 'Clashing drops a Split Prism on the spot and splits 2 Phantom Clones down your rebound line.',
  },
  blood_harvest: {
    id: 'blood_harvest',
    name: 'BLOOD HARVEST',
    familyPair: ['CARNAGE', 'CLASH'],
    trigger: 'ON CLASH / KILL',
    color: '#E63946',
    desc: 'Every Clash executes nearby marked foes, pops +4 Ink Shards, and restores Crimson Rally HP.',
  },
};

export const SYNERGY_ORDER = Object.keys(SYNERGIES);
export const SYNERGY_BY_ID = SYNERGIES;

export function findDuoForFamilies(famA, famB) {
  if (!famA || !famB || famA === famB) return null;
  for (const id of SYNERGY_ORDER) {
    const syn = SYNERGIES[id];
    if (
      (syn.familyPair[0] === famA && syn.familyPair[1] === famB) ||
      (syn.familyPair[1] === famA && syn.familyPair[0] === famB)
    ) {
      return syn;
    }
  }
  return null;
}

// Pairwise Duo progression: Pick 1+2 -> Combo #1, Pick 3+4 -> Combo #2, Pick 5+6 -> Combo #3...
export function getActiveSynergies(ownedIds = [], mutById = MUTATION_BY_ID) {
  const safeOwned = Array.isArray(ownedIds) ? ownedIds : [];
  const active = [];
  const seenIds = new Set();
  for (let i = 0; i + 1 < safeOwned.length; i += 2) {
    const famA = mutById[safeOwned[i]]?.family;
    const famB = mutById[safeOwned[i + 1]]?.family;
    const syn = findDuoForFamilies(famA, famB);
    if (syn && !seenIds.has(syn.id)) {
      seenIds.add(syn.id);
      active.push(syn);
    }
  }
  return active;
}

export function checkNewSynergies(ownedIds = [], alreadyActiveIds = [], mutById = MUTATION_BY_ID) {
  const activeSet = new Set(alreadyActiveIds);
  const activeNow = getActiveSynergies(ownedIds, mutById);
  return activeNow.filter((s) => !activeSet.has(s.id));
}

export function getReadySynergyForCard(cardId, ownedIds = [], mutById = MUTATION_BY_ID) {
  if (!cardId) return null;
  const card = mutById[cardId];
  if (!card?.family) return null;
  const safeOwned = Array.isArray(ownedIds) ? ownedIds : [];
  if (safeOwned.includes(cardId)) return null;
  if (safeOwned.length % 2 !== 1) return null;

  const partnerId = safeOwned[safeOwned.length - 1];
  const partnerFam = mutById[partnerId]?.family;
  const syn = findDuoForFamilies(card.family, partnerFam);
  if (!syn) return null;
  return { id: syn.id, name: syn.name, synergy: syn, partnerId, partnerFamily: partnerFam };
}
