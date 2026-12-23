import { MUTATION_BY_ID } from './mutations.js';

export const SYNERGIES = {
  tesla_cage: {
    id: 'tesla_cage',
    name: 'TESLA CAGE',
    familyPair: ['VOLT', 'PRISM'],
    trigger: 'ON BOUNCE',
    color: '#38BDF8',
    desc: 'Your bullet’s last 3 wall bounces stay linked by live high-voltage wires forming a cyan triangle. The instant the 3rd bounce closes it, everything inside is vaporized.',
  },
  thunderkeg: {
    id: 'thunderkeg',
    name: 'THUNDERKEG',
    familyPair: ['VOLT', 'PYRO'],
    trigger: 'ON BOUNCE',
    color: '#FB923C',
    desc: 'Wall bounces drop a vertical lightning spike onto the nearest enemy—killing them turns their corpse into a live Crimson Keg and chains lightning to detonate all Kegs.',
  },
  railgun_parry: {
    id: 'railgun_parry',
    name: 'RAILGUN PARRY',
    familyPair: ['VOLT', 'TEMPO'],
    trigger: 'ON PARRY',
    color: '#2DD4BF',
    desc: 'Every Parry turns your bullet into an instant hitscan lightning rail on its first line—piercing every enemy, shield, and pillar to the far wall, then resuming at Tier 3.',
  },
  midas_circuit: {
    id: 'midas_circuit',
    name: 'MIDAS CIRCUIT',
    familyPair: ['VOLT', 'GREED'],
    trigger: 'ON BOUNCE',
    color: '#F5B841',
    desc: 'Uncollected Ink Shards on the floor act as Tesla pylons. Every wall bounce fires jagged gold-cyan lightning through every coin on the ground simultaneously.',
  },
  short_circuit: {
    id: 'short_circuit',
    name: 'SHORT CIRCUIT',
    familyPair: ['VOLT', 'HEX'],
    trigger: 'ON SLIT',
    color: '#A78BFA',
    desc: 'Shooting through a Wall-Warp Slit electrifies the arena between paired slits for 4s and magnetically yanks nearby enemies straight into the live current.',
  },
  cluster_bomb: {
    id: 'cluster_bomb',
    name: 'CLUSTER BOMB',
    familyPair: ['PRISM', 'PYRO'],
    trigger: 'ON BLAST',
    color: '#FB7185',
    desc: 'Every explosion blasts out 6 bouncing fiery glass shards that each trigger a secondary cinder explosion on their final bounce.',
  },
  bullet_mirage: {
    id: 'bullet_mirage',
    name: 'BULLET MIRAGE',
    familyPair: ['PRISM', 'TEMPO'],
    trigger: 'ON PARRY',
    color: '#E2E8F0',
    desc: 'Every Parry spawns a full-size Ghost Copy of your bullet launching along the mirror-flipped angle for 4s, bouncing and triggering mutations.',
  },
  coin_shotgun: {
    id: 'coin_shotgun',
    name: 'COIN SHOTGUN',
    familyPair: ['PRISM', 'GREED'],
    trigger: 'ON FIRE / PARRY',
    color: '#67E8F9',
    desc: 'Floor Ink Shards load into your gun—every fire or Parry blasts a ricocheting fan of razor gold coins (1 per 3 shards picked up this room, up to 12).',
  },
  hall_of_mirrors: {
    id: 'hall_of_mirrors',
    name: 'HALL OF MIRRORS',
    familyPair: ['PRISM', 'HEX'],
    trigger: 'ON SLIT',
    color: '#C084FC',
    desc: 'Sending your bullet through a Wall-Warp Slit fires a synchronized copy out of every slit at once. Opens 2 mirror-slits automatically in Act I rooms.',
  },
  detonator_rally: {
    id: 'detonator_rally',
    name: 'DETONATOR RALLY',
    familyPair: ['PYRO', 'TEMPO'],
    trigger: 'ON PARRY',
    color: '#E63946',
    desc: 'At x2+ Parry Chain, your bullet drags burning embers and every Phase Dash drops primed mines. Your next Parry remote-detonates all of them at once.',
  },
  shrapnel_pinata: {
    id: 'shrapnel_pinata',
    name: 'SHRAPNEL PINATA',
    familyPair: ['PYRO', 'GREED'],
    trigger: 'ON BLAST',
    color: '#F59E0B',
    desc: 'Blast kills explode victims into supercharged Gold Shards—when those shards magnet-snap back toward you, they slice through any enemy in their flight path.',
  },
  hellpress: {
    id: 'hellpress',
    name: 'HELLPRESS',
    familyPair: ['PYRO', 'HEX'],
    trigger: 'ON BLAST',
    color: '#F43F5E',
    desc: 'Every explosion rips open a 5s black-ink gravity fissure that drags enemies inward and melts Bulwark & Crucible armor so Tier 1 shots cleave straight through.',
  },
  golden_guillotine: {
    id: 'golden_guillotine',
    name: 'GOLDEN GUILLOTINE',
    familyPair: ['TEMPO', 'GREED'],
    trigger: 'ON DASH',
    color: '#FDE047',
    desc: 'At x3+ Parry Chain, Phase Dash becomes an armed gold blade—dashing through enemies or mageOrbs executes them, refunds 50% Dash CD, and pops Shards.',
  },
  phantom_duelist: {
    id: 'phantom_duelist',
    name: 'PHANTOM DUELIST',
    familyPair: ['TEMPO', 'HEX'],
    trigger: 'ON DASH',
    color: '#38BDF8',
    desc: 'Every Phase Dash leaves an Ink Shadow firing a sniper-needle at the nearest foe. Dashing into a Wall-Warp Slit teleports you out the paired slit with i-frames.',
  },
  blood_contract: {
    id: 'blood_contract',
    name: 'BLOOD CONTRACT',
    familyPair: ['GREED', 'HEX'],
    trigger: 'PASSIVE / ON HIT',
    color: '#D8B4FE',
    desc: 'Every 25 Ink Shards in your wallet forges an orbiting Gold Ink Blade (up to 6) that shreds rushers & orbs. Fatal hits shatter 2 blades to save you.',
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

// Only flags DUO READY when picking the 2nd half of a pair (ownedIds.length % 2 === 1)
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
