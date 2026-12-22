export const SYNERGIES = {
  tesla_fence: {
    id: 'tesla_fence',
    name: 'TESLA FENCE',
    pair: ['tether_wire', 'static_arc'],
    color: '#38BDF8',
    desc: 'Tether Wires widen +18px and discharge golden lightning jolts at enemies within 56px every 0.40s.'
  },
  shatter_prism: {
    id: 'shatter_prism',
    name: 'SHATTER PRISM',
    pair: ['prism_split', 'glass_shard'],
    color: '#A78BFA',
    desc: 'Prism Split phantoms explode into 2 kinetic splinters on enemy kill or wall expiration.'
  },
  singularity_mine: {
    id: 'singularity_mine',
    name: 'SINGULARITY MINE',
    pair: ['gravity_well', 'phantom_trail'],
    color: '#FB7185',
    desc: 'Magnetic Yank pulls Phantom Mines toward Gravity Well (240 px/s) and fuses them into 105px implosions.'
  },
  phantom_step: {
    id: 'phantom_step',
    name: 'PHANTOM STEP',
    pair: ['blink_swap', 'ricochet_blade'],
    color: '#2DD4BF',
    desc: 'Blink-Swap cooldown drops to 1.9s and carves a lethal cyan energy slash between origin and destination.'
  },
  railwave_overdrive: {
    id: 'railwave_overdrive',
    name: 'RAILWAVE OVERDRIVE',
    pair: ['echo_slash', 'overclocked_ring'],
    color: '#F472B6',
    desc: 'Echo Slash waves widen +35% (148px), reflect once off walls, and shatter Aegis bronze shields.'
  },
  solar_juggernaut: {
    id: 'solar_juggernaut',
    name: 'SOLAR JUGGERNAUT',
    pair: ['snowball', 'orbit_sentinel'],
    color: '#F5B841',
    desc: 'Crown Orbitals expand with Snowball size (up to 42px) and shatter Aegis shields on flank contact.'
  },
  chrono_siphon: {
    id: 'chrono_siphon',
    name: 'CHRONO SIPHON',
    pair: ['chrono_yank', 'siphon_edge'],
    color: '#67E8F9',
    desc: 'Parrying during Chrono Yank counts as 2 Siphon ticks and refunds 45% Chrono Yank stamina.'
  },
  crimson_seeker: {
    id: 'crimson_seeker',
    name: 'CRIMSON SEEKER',
    pair: ['cursed_crown', 'magnetic_pin'],
    color: '#E63946',
    desc: 'Wall Magnet triggers on EVERY wall/reflector bounce with a stark crimson lock-arc.'
  },
  chain_reactor: {
    id: 'chain_reactor',
    name: 'CHAIN REACTOR',
    pair: ['ricochet_amp', 'volatile_core'],
    color: '#FDE047',
    desc: 'Ricochet Amp T2 upgrades (and every 4th T2+ bounce) unleash a 92px shockwave + 1 Bloodlust stack.'
  }
};

export const SYNERGY_ORDER = Object.keys(SYNERGIES);
export const SYNERGY_BY_ID = SYNERGIES;

export function getActiveSynergies(ownedIds = []) {
  const ownedSet = new Set(ownedIds);
  const active = [];
  for (const id of SYNERGY_ORDER) {
    const syn = SYNERGIES[id];
    if (ownedSet.has(syn.pair[0]) && ownedSet.has(syn.pair[1])) {
      active.push(syn);
    }
  }
  return active;
}

export function checkNewSynergies(ownedIds = [], alreadyActiveIds = []) {
  const activeSet = new Set(alreadyActiveIds);
  const activeNow = getActiveSynergies(ownedIds);
  return activeNow.filter((s) => !activeSet.has(s.id));
}

export function getReadySynergyForCard(cardId, ownedIds = []) {
  if (!cardId) return null;
  const safeOwned = Array.isArray(ownedIds) ? ownedIds : [];
  const ownedSet = new Set(safeOwned);
  for (const id of SYNERGY_ORDER) {
    const syn = SYNERGIES[id];
    if (syn.pair[0] === cardId && ownedSet.has(syn.pair[1]) && !ownedSet.has(cardId)) {
      return { id: syn.id, name: syn.name, synergy: syn, partnerId: syn.pair[1] };
    }
    if (syn.pair[1] === cardId && ownedSet.has(syn.pair[0]) && !ownedSet.has(cardId)) {
      return { id: syn.id, name: syn.name, synergy: syn, partnerId: syn.pair[0] };
    }
  }
  return null;
}
