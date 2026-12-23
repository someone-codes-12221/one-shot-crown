const ALTAR_KEY = 'osc_altar_v1';

export const ALTAR_ORDER = [
  'vitality',
  'loaded_dice',
  'blood_dividend',
  'head_start',
  'vip_market',
];

export const ALTAR_UPGRADES = {
  vitality: {
    id: 'vitality',
    name: 'EXTRA VITALITY',
    tag: 'SURVIVAL',
    maxRank: 2,
    costs: [25, 60],
    color: '#4ADE80',
    desc: (rank) => `Start every run with +${Math.max(1, rank)} Max HP (currently +${rank}).`,
    shortBonus: (rank) => `+${rank} MAX HP`,
  },
  loaded_dice: {
    id: 'loaded_dice',
    name: 'LOADED DICE',
    tag: 'CONTROL',
    maxRank: 2,
    costs: [20, 50],
    color: '#38BDF8',
    desc: (rank) => `Start each Act with +${Math.max(1, rank)} extra Draft Reroll${rank === 1 ? '' : 's'} (currently +${rank}).`,
    shortBonus: (rank) => `+${rank} REROLLS`,
  },
  blood_dividend: {
    id: 'blood_dividend',
    name: 'BLOOD DIVIDEND',
    tag: 'ECONOMY',
    maxRank: 2,
    costs: [20, 55],
    color: '#F5B841',
    desc: (rank) => `Enemies & Style Ranks drop +${rank >= 2 ? 50 : 25}% more Ink Shards.`,
    shortBonus: (rank) => `+${rank * 25}% SHARDS`,
  },
  head_start: {
    id: 'head_start',
    name: 'HEAD START',
    tag: 'POWER',
    maxRank: 1,
    costs: [40],
    color: '#F472B6',
    desc: () => 'Enter Room 1 with 1 free random Mutation already active.',
    shortBonus: (rank) => (rank > 0 ? '1 FREE MUT' : 'LOCKED'),
  },
  vip_market: {
    id: 'vip_market',
    name: 'VIP MARKET',
    tag: 'MARKET',
    maxRank: 1,
    costs: [45],
    color: '#E63946',
    desc: () => 'Adds a 4th pedestal + 1 extra bell reroll inside every Black Market.',
    shortBonus: (rank) => (rank > 0 ? '4TH PEDESTAL' : 'LOCKED'),
  },
};

const STYLE_SHARD_BONUS = {
  C: 0,
  B: 3,
  A: 7,
  S: 12,
  CROWN: 20,
};

export function computeCrownShardReward({
  roomsCleared = 0,
  peakRank = 'C',
  bossClearsThisRun = 0,
  isVictory = false,
} = {}) {
  const safeRooms = Math.max(0, Math.floor(Number.isFinite(roomsCleared) ? roomsCleared : 0));
  const safeBosses = Math.max(0, Math.floor(Number.isFinite(bossClearsThisRun) ? bossClearsThisRun : 0));
  const styleBonus = STYLE_SHARD_BONUS[String(peakRank || 'C').toUpperCase()] || 0;
  const total = safeRooms * 3 + styleBonus + safeBosses * 18 + (isVictory ? 10 : 0);
  return Math.max(2, Math.floor(Number.isFinite(total) ? total : 2));
}

function createDefaultAltarState() {
  return {
    crownShards: 0,
    enabled: true,
    ranks: {
      vitality: 0,
      loaded_dice: 0,
      blood_dividend: 0,
      head_start: 0,
      vip_market: 0,
    },
  };
}

export function createAltarManager() {
  let state = load();

  function load() {
    const def = createDefaultAltarState();
    try {
      const raw = localStorage.getItem(ALTAR_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      const ranks = { ...def.ranks };
      if (parsed.ranks && typeof parsed.ranks === 'object') {
        for (const id of ALTAR_ORDER) {
          const maxR = ALTAR_UPGRADES[id].maxRank;
          const v = Math.floor(Number(parsed.ranks[id]) || 0);
          ranks[id] = Math.max(0, Math.min(maxR, v));
        }
      }
      return {
        crownShards: Math.max(0, Math.floor(Number(parsed.crownShards) || 0)),
        enabled: parsed.enabled !== false,
        ranks,
      };
    } catch {
      return def;
    }
  }

  function save() {
    try {
      localStorage.setItem(ALTAR_KEY, JSON.stringify(state));
    } catch {
      // Safe fallback in restricted WebViews
    }
  }

  function getRank(id) {
    return state.ranks[id] || 0;
  }

  function getNextCost(id) {
    const def = ALTAR_UPGRADES[id];
    if (!def) return null;
    const rank = getRank(id);
    if (rank >= def.maxRank) return null;
    return def.costs[rank];
  }

  function canAfford(id) {
    const cost = getNextCost(id);
    return cost !== null && state.crownShards >= cost;
  }

  function buyUpgrade(id) {
    const def = ALTAR_UPGRADES[id];
    if (!def) return { ok: false, reason: 'UNKNOWN' };
    const cost = getNextCost(id);
    if (cost === null) return { ok: false, reason: 'MAXED' };
    if (state.crownShards < cost) return { ok: false, reason: 'INSUFFICIENT' };
    state.crownShards -= cost;
    state.ranks[id] = (state.ranks[id] || 0) + 1;
    save();
    return { ok: true, id, rank: state.ranks[id], cost, crownShards: state.crownShards };
  }

  function addCrownShards(amount) {
    const n = Math.floor(Number(amount) || 0);
    if (n <= 0) return state.crownShards;
    state.crownShards += n;
    save();
    return state.crownShards;
  }

  function setDebugShards(amount) {
    const n = Math.max(0, Math.floor(Number(amount) || 0));
    state.crownShards = n;
    save();
    return state.crownShards;
  }

  function setEnabled(flag) {
    state.enabled = !!flag;
    save();
    return state.enabled;
  }

  function getActiveBonuses(isDaily = false) {
    if (!state.enabled || isDaily) {
      return {
        enabled: false,
        extraMaxHp: 0,
        extraRerolls: 0,
        shardMult: 1.0,
        headStartMutations: 0,
        vipMarket: false,
      };
    }
    const vit = getRank('vitality');
    const dice = getRank('loaded_dice');
    const blood = getRank('blood_dividend');
    const head = getRank('head_start');
    const vip = getRank('vip_market');
    return {
      enabled: true,
      extraMaxHp: vit,
      extraRerolls: dice,
      shardMult: 1 + blood * 0.25,
      headStartMutations: head > 0 ? 1 : 0,
      vipMarket: vip > 0,
    };
  }

  function resetAltar() {
    state = createDefaultAltarState();
    save();
  }

  function getAltarState() {
    return {
      crownShards: state.crownShards,
      enabled: state.enabled,
      ranks: { ...state.ranks },
    };
  }

  return {
    getAltarState,
    getRank,
    getNextCost,
    canAfford,
    buyUpgrade,
    addCrownShards,
    setDebugShards,
    setEnabled,
    getActiveBonuses,
    resetAltar,
  };
}
