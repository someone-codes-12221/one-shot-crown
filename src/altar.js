const ALTAR_KEY = 'osc_altar_v3';

export const ALTAR_SECTORS = {
  core: { id: 'core', name: 'CROWN', color: '#F5B841' },
  bone: { id: 'bone', name: 'LUNG // BONE', color: '#F4F4F0' },
  crimson: { id: 'crimson', name: 'PULSE // CRIMSON', color: '#E63946' },
  ash: { id: 'ash', name: 'RIB // ASH', color: '#A1A8B8' },
  cyan: { id: 'cyan', name: 'VEIN // CYAN', color: '#38BDF8' },
  ochre: { id: 'ochre', name: 'DEBT // OCHRE', color: '#F5B841' },
};

export const ALTAR_ORDER = [
  // Sector I: LUNG // BONE (West Upper)
  'deep_breath', 'second_sight', 'kill_gasp', 'still_air', 'borrowed_lungs',
  // Sector II: PULSE // CRIMSON (East Upper)
  'lingering_heat', 'wall_whip', 'wide_clash', 'snap_launch', 'redline_heart',
  // Sector III: RIB // ASH (North Spine)
  'thickened_rib', 'crimson_rally', 'cold_shell', 'anchor_catch', 'ribcage_ward',
  // Sector IV: VEIN // CYAN (East Lower)
  'slit_surge', 'prism_echo', 'fuse_graze', 'slipstream_loot', 'open_seam',
  // Sector V: DEBT // OCHRE (West Lower)
  'brokers_ledger', 'ink_banish', 'cascade_weight', 'heavy_draw', 'master_overprint',
];

export const ALTAR_UPGRADES = {
  // === SECTOR I: LUNG // BONE ===
  deep_breath: {
    id: 'deep_breath', sector: 'bone', name: 'DEEP BREATH', tag: 'LUNG // DURATION',
    maxRank: 3, costs: [14, 30, 58], color: '#F4F4F0', glyph: 'ring', cx: -86, cy: -12,
    touches: ['crown_plate', 'second_sight', 'kill_gasp'],
    poly: [[-46, -10], [-126, -34], [-126, 18], [-46, 20]],
    desc: (rank) => `Max Breath Ring duration +${(rank * 0.25).toFixed(2)}s.`,
  },
  second_sight: {
    id: 'second_sight', sector: 'bone', name: 'SECOND SIGHT', tag: 'LUNG // PREVIEW',
    maxRank: 2, costs: [22, 50], color: '#F4F4F0', glyph: 'quill', cx: -165, cy: -42,
    touches: ['deep_breath', 'still_air', 'borrowed_lungs'],
    poly: [[-126, -34], [-204, -68], [-204, -8], [-126, 18]],
    desc: (rank) => rank >= 2 ? 'Previews 2nd wall ricochet & highlights targets crimson.' : 'Trajectory line previews your 2nd wall ricochet.',
  },
  kill_gasp: {
    id: 'kill_gasp', sector: 'bone', name: 'KILL GASP', tag: 'LUNG // REFILL',
    maxRank: 3, costs: [18, 38, 70], color: '#F4F4F0', glyph: 'spark', cx: -165, cy: 26,
    touches: ['deep_breath', 'borrowed_lungs'],
    poly: [[-126, 18], [-204, -8], [-204, 56], [-126, 56]],
    desc: (rank) => `Every kill refills +${rank * 10}% extra Breath Ring mid-flight.`,
  },
  still_air: {
    id: 'still_air', sector: 'bone', name: 'STILL AIR', tag: 'LUNG // SLOW-MO',
    maxRank: 2, costs: [24, 54], color: '#F4F4F0', glyph: 'dash', cx: -242, cy: -48,
    touches: ['second_sight', 'borrowed_lungs'],
    poly: [[-204, -68], [-282, -82], [-282, -16], [-204, -8]],
    desc: (rank) => `Tightens Slow-Mo time dilation to ${rank >= 2 ? '5%' : '8%'} speed while holding.`,
  },
  borrowed_lungs: {
    id: 'borrowed_lungs', sector: 'bone', isKeystone: true, name: 'BORROWED LUNGS', tag: 'KEYSTONE // LUNG',
    maxRank: 1, costs: [85], color: '#F4F4F0', glyph: 'crown', cx: -252, cy: 24,
    touches: ['second_sight', 'kill_gasp', 'still_air'],
    poly: [[-204, -8], [-282, -16], [-292, 54], [-204, 56]],
    desc: () => 'Emptying Breath Ring triggers a free 0.3s dead-stop freeze once per room.',
  },

  // === SECTOR II: PULSE // CRIMSON ===
  lingering_heat: {
    id: 'lingering_heat', sector: 'crimson', name: 'LINGERING HEAT', tag: 'PULSE // HOT',
    maxRank: 3, costs: [16, 34, 62], color: '#E63946', glyph: 'spark', cx: 86, cy: -12,
    touches: ['crown_plate', 'wall_whip', 'wide_clash'],
    poly: [[46, -10], [126, -34], [126, 18], [46, 20]],
    desc: (rank) => `Extends HOT cutting window +${(rank * 0.14).toFixed(2)}s while decelerating.`,
  },
  wall_whip: {
    id: 'wall_whip', sector: 'crimson', name: 'WALL WHIP', tag: 'PULSE // RICOCHET',
    maxRank: 3, costs: [20, 44, 78], color: '#E63946', glyph: 'dash', cx: 165, cy: -42,
    touches: ['lingering_heat', 'snap_launch', 'redline_heart'],
    poly: [[126, -34], [204, -68], [204, -8], [126, 18]],
    desc: (rank) => `Each wall ricochet boosts speed +${rank === 1 ? 8 : (rank === 2 ? 14 : 20)}% & refreshes HOT.`,
  },
  wide_clash: {
    id: 'wide_clash', sector: 'crimson', name: 'WIDE CLASH', tag: 'PULSE // CLASH',
    maxRank: 2, costs: [22, 52], color: '#E63946', glyph: 'ring', cx: 165, cy: 26,
    touches: ['lingering_heat', 'redline_heart'],
    poly: [[126, 18], [204, -8], [204, 56], [126, 56]],
    desc: (rank) => `Widens Head-On Clash sweet-spot +${rank * 15}% & adds +2 Velocity on Clash.`,
  },
  snap_launch: {
    id: 'snap_launch', sector: 'crimson', name: 'SNAP-LAUNCH', tag: 'PULSE // SNAP',
    maxRank: 2, costs: [26, 58], color: '#E63946', glyph: 'bolt', cx: 242, cy: -48,
    touches: ['wall_whip', 'redline_heart'],
    poly: [[204, -68], [282, -82], [282, -16], [204, -8]],
    desc: (rank) => `Releasing within 0.2s launches you +${rank >= 2 ? 35 : 20}% faster.`,
  },
  redline_heart: {
    id: 'redline_heart', sector: 'crimson', isKeystone: true, name: 'REDLINE HEART', tag: 'KEYSTONE // PULSE',
    maxRank: 1, costs: [95], color: '#E63946', glyph: 'crown', cx: 252, cy: 24,
    touches: ['wall_whip', 'wide_clash', 'snap_launch'],
    poly: [[204, -8], [282, -16], [292, 54], [204, 56]],
    desc: () => 'Raises max Chain Velocity to x10; at x10 cleave cleanly through Bastions, Thorns & Mirrorbacks.',
  },

  // === SECTOR III: RIB // ASH (North Spine) ===
  thickened_rib: {
    id: 'thickened_rib', sector: 'ash', name: 'THICKENED RIB', tag: 'RIB // VITALITY',
    maxRank: 2, costs: [24, 65], color: '#A1A8B8', glyph: 'heart', cx: 0, cy: -84,
    touches: ['crown_plate', 'crimson_rally', 'cold_shell'],
    poly: [[-46, -44], [46, -44], [58, -116], [-58, -116]],
    desc: (rank) => `Start runs with +${rank} Max HP.`,
  },
  crimson_rally: {
    id: 'crimson_rally', sector: 'ash', name: 'CRIMSON RALLY', tag: 'RIB // RECOVER',
    maxRank: 2, costs: [26, 60], color: '#A1A8B8', glyph: 'shield_grace', cx: -76, cy: -152,
    touches: ['thickened_rib', 'anchor_catch', 'ribcage_ward'],
    poly: [[-126, -116], [-18, -116], [-18, -188], [-126, -172]],
    desc: (rank) => `Lost HP drains over ${rank >= 2 ? '3.2s' : '2.2s'}—score 1 Kill or Clash to steal it back.`,
  },
  cold_shell: {
    id: 'cold_shell', sector: 'ash', name: 'COLD SHELL', tag: 'RIB // GUARD',
    maxRank: 2, costs: [22, 50], color: '#A1A8B8', glyph: 'shield_grace', cx: 76, cy: -152,
    touches: ['thickened_rib', 'anchor_catch', 'ribcage_ward'],
    poly: [[18, -116], [126, -116], [126, -172], [18, -188]],
    desc: (rank) => `Decelerating to COLD grants a ${rank >= 2 ? '0.45s' : '0.25s'} micro-shield.`,
  },
  anchor_catch: {
    id: 'anchor_catch', sector: 'ash', name: 'ANCHOR CATCH', tag: 'RIB // SAVE',
    maxRank: 2, costs: [34, 78], color: '#A1A8B8', glyph: 'diamond', cx: 0, cy: -222,
    touches: ['crimson_rally', 'cold_shell', 'ribcage_ward'],
    poly: [[-68, -188], [68, -188], [52, -254], [-52, -254]],
    desc: (rank) => rank >= 2 ? 'Survive lethal hits at 1 HP once per 5 rooms.' : 'Survive a lethal hit at 1 HP once per Act.',
  },
  ribcage_ward: {
    id: 'ribcage_ward', sector: 'ash', isKeystone: true, name: 'RIBCAGE WARD', tag: 'KEYSTONE // RIB',
    maxRank: 1, costs: [90], color: '#F4F4F0', glyph: 'crown', cx: 0, cy: -292,
    touches: ['crimson_rally', 'cold_shell', 'anchor_catch'],
    poly: [[0, -332], [44, -292], [0, -254], [-44, -292]],
    desc: () => 'Entering any Boss Sanctum spawns 2 Bone Guards & starts at full Breath Ring.',
  },

  // === SECTOR IV: VEIN // CYAN (East Lower) ===
  slit_surge: {
    id: 'slit_surge', sector: 'cyan', name: 'SLIT SURGE', tag: 'VEIN // WARP',
    maxRank: 2, costs: [18, 42], color: '#38BDF8', glyph: 'dash', cx: 88, cy: 96,
    touches: ['crown_plate', 'prism_echo', 'fuse_graze'],
    poly: [[32, 42], [134, 62], [134, 134], [32, 134]],
    desc: (rank) => `Warping through a Slit boosts speed +${rank >= 2 ? 45 : 25}% & refills 40% Breath.`,
  },
  prism_echo: {
    id: 'prism_echo', sector: 'cyan', name: 'PRISM ECHO', tag: 'VEIN // CLONES',
    maxRank: 2, costs: [20, 46], color: '#38BDF8', glyph: 'prism', cx: 184, cy: 102,
    touches: ['slit_surge', 'slipstream_loot', 'open_seam'],
    poly: [[134, 62], [234, 72], [234, 134], [134, 134]],
    desc: (rank) => `Phantom Clones from Split Prisms survive +${rank} extra wall bounce(s).`,
  },
  fuse_graze: {
    id: 'fuse_graze', sector: 'cyan', name: 'FUSE GRAZE', tag: 'VEIN // KEGS',
    maxRank: 2, costs: [18, 40], color: '#38BDF8', glyph: 'spark', cx: 88, cy: 168,
    touches: ['slit_surge', 'open_seam'],
    poly: [[32, 134], [134, 134], [134, 202], [46, 202]],
    desc: (rank) => `Rocketing within ${rank >= 2 ? '110px' : '70px'} of a Crimson Keg lights its fuse.`,
  },
  slipstream_loot: {
    id: 'slipstream_loot', sector: 'cyan', name: 'SLIPSTREAM LOOT', tag: 'VEIN // MAGNET',
    maxRank: 2, costs: [20, 46], color: '#38BDF8', glyph: 'magnet', cx: 184, cy: 168,
    touches: ['prism_echo', 'open_seam'],
    poly: [[134, 134], [234, 134], [220, 202], [134, 202]],
    desc: (rank) => rank >= 2 ? 'Vacuums Ink Shards room-wide on every kill.' : 'Vacuums Ink Shards along your flight path.',
  },
  open_seam: {
    id: 'open_seam', sector: 'cyan', isKeystone: true, name: 'OPEN SEAM', tag: 'KEYSTONE // VEIN',
    maxRank: 1, costs: [88], color: '#38BDF8', glyph: 'crown', cx: 146, cy: 242,
    touches: ['prism_echo', 'fuse_graze', 'slipstream_loot'],
    poly: [[146, 204], [188, 242], [146, 280], [104, 242]],
    desc: () => 'Guarantees 1 extra Split Prism or Wall-Warp Slit in every combat room from Room 1.',
  },

  // === SECTOR V: DEBT // OCHRE (West Lower) ===
  brokers_ledger: {
    id: 'brokers_ledger', sector: 'ochre', name: "BROKER'S LEDGER", tag: 'DEBT // MARKET',
    maxRank: 2, costs: [18, 42], color: '#F5B841', glyph: 'coins', cx: -88, cy: 96,
    touches: ['crown_plate', 'ink_banish', 'cascade_weight'],
    poly: [[-134, 62], [-32, 42], [-32, 134], [-134, 134]],
    desc: (rank) => `Cuts Black Market prices -${rank * 10}% & allows Red Debt.`,
  },
  ink_banish: {
    id: 'ink_banish', sector: 'ochre', name: 'INK BANISH', tag: 'DEBT // CONTROL',
    maxRank: 2, costs: [22, 48], color: '#F5B841', glyph: 'diamond', cx: -184, cy: 102,
    touches: ['brokers_ledger', 'heavy_draw', 'master_overprint'],
    poly: [[-234, 72], [-134, 62], [-134, 134], [-234, 134]],
    desc: (rank) => `Grants ${rank} Draft Reroll(s) + Banish control per Act.`,
  },
  cascade_weight: {
    id: 'cascade_weight', sector: 'ochre', name: 'CASCADE WEIGHT', tag: 'DEBT // DRAFT',
    maxRank: 2, costs: [20, 44], color: '#F5B841', glyph: 'reroll', cx: -88, cy: 168,
    touches: ['brokers_ledger', 'master_overprint'],
    poly: [[-134, 134], [-32, 134], [-46, 202], [-134, 202]],
    desc: (rank) => `Weights Drafts +${rank * 20}% toward matching Trigger Families.`,
  },
  heavy_draw: {
    id: 'heavy_draw', sector: 'ochre', name: 'HEAVY DRAW', tag: 'DEBT // CURSED',
    maxRank: 1, costs: [32], color: '#F5B841', glyph: 'shard', cx: -184, cy: 168,
    touches: ['ink_banish', 'master_overprint'],
    poly: [[-234, 134], [-134, 134], [-134, 202], [-220, 202]],
    desc: () => 'Start runs with +35 Ink Shards & 1 Room 1 Draft (counts as 2x Drain on the Hands).',
  },
  master_overprint: {
    id: 'master_overprint', sector: 'ochre', isKeystone: true, name: 'MASTER OVERPRINT', tag: 'KEYSTONE // DEBT',
    maxRank: 1, costs: [105], color: '#F5B841', glyph: 'crown', cx: -146, cy: 242,
    touches: ['ink_banish', 'cascade_weight', 'heavy_draw'],
    poly: [[-146, 204], [-104, 242], [-146, 280], [-188, 242]],
    desc: () => 'Allows 1 Mutation per run to forge to LV.4 // OVERPRINT (2x proc output).',
  },
};

export const CROWN_PLATE_NODE = {
  id: 'crown_plate',
  sector: 'core',
  name: 'CENTRAL CROWN PLATE',
  color: '#F5B841',
  cx: 0,
  cy: 0,
  poly: [[0, -44], [46, -10], [32, 42], [-32, 42], [-46, -10]],
  touches: ['deep_breath', 'lingering_heat', 'thickened_rib', 'slit_surge', 'brokers_ledger'],
};

const STYLE_SHARD_BONUS = { C: 0, B: 3, A: 7, S: 12, CROWN: 20 };

export function computeCrownShardReward({
  roomsCleared = 0,
  peakRank = 'C',
  bossClearsThisRun = 0,
  isVictory = false,
  crownShardMult = 1.0,
} = {}) {
  const safeRooms = Math.max(0, Math.floor(Number.isFinite(roomsCleared) ? roomsCleared : 0));
  const safeBosses = Math.max(0, Math.floor(Number.isFinite(bossClearsThisRun) ? bossClearsThisRun : 0));
  const styleBonus = STYLE_SHARD_BONUS[String(peakRank || 'C').toUpperCase()] || 0;
  const raw = (safeRooms * 3 + styleBonus + safeBosses * 18 + (isVictory ? 10 : 0)) * (Number.isFinite(crownShardMult) ? crownShardMult : 1);
  return Math.max(2, Math.floor(Number.isFinite(raw) ? raw : 2));
}

function createDefaultAltarState() {
  const ranks = {};
  for (const id of ALTAR_ORDER) ranks[id] = 0;
  return { crownShards: 0, enabled: true, ranks };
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
          ranks[id] = Math.max(0, Math.min(maxR, Math.floor(Number(parsed.ranks[id]) || 0)));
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
    } catch { /* ignore */ }
  }

  function getRank(id) {
    return state.ranks[id] || 0;
  }

  function isUnlockable(id) {
    const def = ALTAR_UPGRADES[id];
    if (!def) return false;
    if (getRank(id) > 0) return true;
    return (def.touches || []).some((adj) => adj === 'crown_plate' || getRank(adj) > 0);
  }

  function getNextCost(id) {
    const def = ALTAR_UPGRADES[id];
    if (!def) return null;
    const rank = getRank(id);
    if (rank >= def.maxRank) return null;
    return def.costs[rank] ?? null;
  }

  function canAfford(id) {
    if (!isUnlockable(id)) return false;
    const cost = getNextCost(id);
    return cost !== null && state.crownShards >= cost;
  }

  function buyUpgrade(id) {
    const def = ALTAR_UPGRADES[id];
    if (!def) return { ok: false, reason: 'UNKNOWN' };
    if (!isUnlockable(id)) return { ok: false, reason: 'LOCKED' };
    const rank = getRank(id);
    if (rank >= def.maxRank) return { ok: false, reason: 'MAXED' };
    const cost = def.costs[rank];
    if (state.crownShards < cost) return { ok: false, reason: 'NO_SHARDS' };
    state.crownShards -= cost;
    state.ranks[id] = rank + 1;
    save();
    return { ok: true, id, newRank: state.ranks[id], crownShards: state.crownShards };
  }

  function addCrownShards(amount) {
    const n = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
    state.crownShards += n;
    save();
    return state.crownShards;
  }

  function setDebugShards(amount) {
    state.crownShards = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
    save();
    return state.crownShards;
  }

  function setEnabled(enabled) {
    state.enabled = !!enabled;
    save();
  }

  function refundTree() {
    let refunded = 0;
    for (const id of ALTAR_ORDER) {
      const def = ALTAR_UPGRADES[id];
      const rank = state.ranks[id] || 0;
      for (let i = 0; i < rank; i++) {
        refunded += def?.costs?.[i] || 0;
      }
      state.ranks[id] = 0;
    }
    state.crownShards += refunded;
    save();
    return { refunded, crownShards: state.crownShards };
  }

  function getActiveBonuses(isDaily = false) {
    const off = isDaily || !state.enabled;
    const r = (id) => (off ? 0 : getRank(id));
    return {
      enabled: !off,
      breathBonusSec: r('deep_breath') * 0.25,
      secondSightRank: r('second_sight'),
      killGaspPct: r('kill_gasp') * 0.10,
      stillAirScale: r('still_air') >= 2 ? 0.05 : (r('still_air') === 1 ? 0.08 : 0.12),
      borrowedLungs: r('borrowed_lungs') > 0,
      lingeringHeatSec: r('lingering_heat') * 0.14,
      wallWhipPct: r('wall_whip') === 3 ? 0.20 : (r('wall_whip') === 2 ? 0.14 : (r('wall_whip') === 1 ? 0.08 : 0)),
      wideClashRank: r('wide_clash'),
      snapLaunchPct: r('snap_launch') >= 2 ? 0.35 : (r('snap_launch') === 1 ? 0.20 : 0),
      redlineHeart: r('redline_heart') > 0,
      extraMaxHp: r('thickened_rib'),
      crimsonRallySec: r('crimson_rally') >= 2 ? 3.2 : (r('crimson_rally') === 1 ? 2.2 : 0),
      coldShellSec: r('cold_shell') >= 2 ? 0.45 : (r('cold_shell') === 1 ? 0.25 : 0),
      anchorCatchRank: r('anchor_catch'),
      ribcageWard: r('ribcage_ward') > 0,
      slitSurgePct: r('slit_surge') >= 2 ? 0.45 : (r('slit_surge') === 1 ? 0.25 : 0),
      prismEchoBounces: r('prism_echo'),
      fuseGrazeRadius: r('fuse_graze') >= 2 ? 110 : (r('fuse_graze') === 1 ? 70 : 0),
      slipstreamLootRank: r('slipstream_loot'),
      openSeam: r('open_seam') > 0,
      hagglerDiscount: r('brokers_ledger') * 0.10,
      extraRerolls: r('ink_banish'),
      cascadeWeightBoost: r('cascade_weight') * 0.20,
      heavyDraw: r('heavy_draw') > 0,
      startingInkShards: r('heavy_draw') > 0 ? 35 : 0,
      headStartMutations: r('heavy_draw') > 0 ? 1 : 0,
      masterEdition: r('master_overprint') > 0,
      drainBonus: r('heavy_draw') > 0 ? 1 : 0,
      // Compatibility defaults for UI/Doors/Verify
      shardMult: 1,
      vipMarket: false,
      extraMarketBells: 0,
      contrabandPass: false,
      tripleSightChance: 0,
      maxGildedGuards: 2,
      crownShardMult: 1,
      coldPoise: false,
      trickStyleMult: 1,
      styleDecayMult: 1,
      shardMagnetMult: 1,
    };
  }

  function resetAltar() {
    state = createDefaultAltarState();
    save();
  }

  return {
    getAltarState: () => ({ crownShards: state.crownShards, enabled: state.enabled, ranks: { ...state.ranks } }),
    getState: () => ({ crownShards: state.crownShards, enabled: state.enabled, ranks: { ...state.ranks } }),
    isEnabled: () => !!state.enabled,
    getRank,
    isUnlockable,
    getNextCost,
    canAfford,
    buyUpgrade,
    addCrownShards,
    setDebugShards,
    setEnabled,
    getActiveBonuses,
    refundTree,
    resetAltar,
  };
}
