const ALTAR_KEY = 'osc_altar_v1';

export const ALTAR_SECTORS = {
  core: { id: 'core', name: 'CROWN', color: '#F5B841' },
  bone: { id: 'bone', name: 'VESSEL // BONE', color: '#F4F4F0' },
  crimson: { id: 'crimson', name: 'FURY // CRIMSON', color: '#E63946' },
  cyan: { id: 'cyan', name: 'FATE // CYAN', color: '#38BDF8' },
  ochre: { id: 'ochre', name: 'COIN // OCHRE', color: '#F5B841' },
  ash: { id: 'ash', name: 'CRAFT // ASH', color: '#A1A8B8' },
  bridge: { id: 'bridge', name: 'FAULT-LINE BRIDGE', color: '#F5B841' },
};

export const ALTAR_ORDER = [
  // Ring 1 (#1-#15)
  'vitality', 'second_wind', 'gilded_aegis',
  'hair_trigger', 'executioners_edge', 'combo_ignition',
  'loaded_dice', 'shrine_compass', 'head_start',
  'blood_dividend', 'pocket_mint', 'vip_market',
  'magnet_core', 'style_poise', 'crown_keystone',
  // Vessel // Bone Ring 2-3 (#16-#21)
  'dry_ink', 'shrine_ward', 'shatter_buffer', 'marrow_reserve', 'damped_fuse', 'stubborn_clay',
  // Fury // Crimson Ring 2-3 (#22-#27)
  'quick_recall', 'kindled_kegs', 'chain_anchor', 'prism_polish', 'executioners_step', 'rift_momentum',
  // Fate // Cyan Ring 2-3 (#28-#33)
  'synergy_sight', 'vault_compass', 'clean_proof', 'split_deck', 'act2_temper', 'press_proof',
  // Coin // Ochre Ring 2-3 (#34-#39)
  'haggler_stamp', 'style_dividend', 'bounty_ledger', 'bell_clapper', 'carryover_purse', 'black_ink_credit',
  // Craft // Ash Ring 2-3 (#40-#45)
  'trick_ledger', 'warm_ink', 'boss_appraisal', 'precision_tax', 'archival_ink', 'master_plate',
  // Fault-Line Canyon Keystones (#46-#50)
  'counterweight', 'overclocked_vault', 'contraband_pass', 'gilded_style', 'cold_poise',
  // Ring 4: Vessel // Bone (#51-#58)
  'tourniquet', 'pillar_cover', 'beam_dampener', 'cleanse_seal', 'crucible_ward', 'double_guard', 'ash_recovery', 'second_binding',
  // Ring 4: Fury // Crimson (#59-#66)
  'hairline_break', 'ronin_focus', 'slit_velocity', 'chain_ignition', 'prism_focus', 'surge_carry', 'vex_cutter', 'redline_cap',
  // Ring 4: Fate // Cyan (#67-#74)
  'triple_sight', 'banish_stamp', 'crown_affinity', 'decree_gamble', 'deep_vault', 'early_forge', 'sanctum_reroll', 'fated_duo',
  // Ring 4: Coin // Ochre (#75-#82)
  'shard_pull', 'boss_jackpot', 'compound_ink', 'trade_in_pedestal', 'market_guard', 'vault_dividend', 'mint_press', 'guild_charter',
  // Ring 4: Craft // Ash (#83-#90)
  'flawless_streak', 'opening_flourish', 'ink_collateral', 'loop_ledger', 'apex_appraisal', 'style_tempo', 'dossier_yield', 'proofreader',
  // Outer Canyon Bridges (#91-#95)
  'blood_temper', 'rift_forge', 'black_ledger', 'crown_mint', 'still_water',
  // Outer Rim Capstones (#96-#100)
  'obsidian_binding', 'eternal_rally', 'master_edition', 'open_vault', 'crown_edition',
];

export const ALTAR_UPGRADES = {
  // === RING 1: BONE SECTOR ===
  vitality: {
    id: 'vitality', sector: 'bone', name: 'EXTRA VITALITY', tag: 'VESSEL',
    maxRank: 2, costs: [25, 60], color: '#F4F4F0', glyph: 'heart', cx: -82, cy: 4,
    touches: ['crown_plate', 'style_poise', 'second_wind', 'gilded_aegis', 'blood_dividend'],
    poly: [[-46, -10], [-64, -44], [-118, -32], [-108, 42], [-32, 42]],
    desc: (rank) => `Start every run with +${Math.max(1, rank)} Max HP (currently +${rank}).`,
  },
  second_wind: {
    id: 'second_wind', sector: 'bone', name: 'ASHEN VESSEL', tag: 'MISC // GRACE',
    maxRank: 2, costs: [20, 45], color: '#F4F4F0', glyph: 'shield_grace', cx: -148, cy: -4,
    touches: ['vitality', 'gilded_aegis', 'pocket_mint', 'dry_ink', 'shrine_ward', 'shatter_buffer'],
    poly: [[-118, -32], [-134, -68], [-192, -52], [-178, 42], [-108, 42]],
    desc: (rank) => `Post-hit invulnerability lasts +${(Math.max(1, rank) * 0.25).toFixed(2)}s longer.`,
  },
  gilded_aegis: {
    id: 'gilded_aegis', sector: 'bone', isKeystone: true, keystonePair: ['bone', 'ash'],
    name: 'GILDED SHELL', tag: 'KEYSTONE // LEFT SPIRE',
    maxRank: 1, costs: [45], color: '#F4F4F0', glyph: 'diamond', cx: -152, cy: -88,
    touches: ['vitality', 'second_wind', 'style_poise', 'marrow_reserve', 'damped_fuse'],
    poly: [[-158, -168], [-114, -66], [-134, -68], [-192, -52]],
    desc: () => 'Start every run with 1 free Gilded Guard (absorbs 1 stray hit).',
  },

  // === RING 1: CRIMSON SECTOR ===
  hair_trigger: {
    id: 'hair_trigger', sector: 'crimson', name: 'HAIR TRIGGER', tag: 'FURY // DASH',
    maxRank: 2, costs: [22, 50], color: '#E63946', glyph: 'dash', cx: 82, cy: 4,
    touches: ['crown_plate', 'magnet_core', 'executioners_edge', 'combo_ignition', 'loaded_dice'],
    poly: [[46, -10], [32, 42], [108, 42], [118, -32], [64, -44]],
    desc: (rank) => `Phase Dash cooldown reduced by ${rank >= 2 ? '22%' : '12%'}.`,
  },
  executioners_edge: {
    id: 'executioners_edge', sector: 'crimson', name: 'RAZOR RING', tag: 'FURY // PARRY',
    maxRank: 2, costs: [25, 55], color: '#E63946', glyph: 'ring', cx: 148, cy: -4,
    touches: ['hair_trigger', 'combo_ignition', 'shrine_compass', 'quick_recall', 'kindled_kegs', 'chain_anchor'],
    poly: [[118, -32], [108, 42], [178, 42], [192, -52], [134, -68]],
    desc: (rank) => `Base Parry catch radius widened by +${rank >= 2 ? '16%' : '8%'}.`,
  },
  combo_ignition: {
    id: 'combo_ignition', sector: 'crimson', isKeystone: true, keystonePair: ['crimson', 'ash'],
    name: 'BLOOD SPARK', tag: 'KEYSTONE // RIGHT SPIRE',
    maxRank: 1, costs: [38], color: '#E63946', glyph: 'spark', cx: 152, cy: -88,
    touches: ['hair_trigger', 'executioners_edge', 'magnet_core', 'prism_polish', 'executioners_step'],
    poly: [[158, -168], [192, -52], [134, -68], [114, -66]],
    desc: () => 'Enter every room with x1 Parry Chain active (+6% speed & 1.25x score immediately).',
  },

  // === RING 1: CYAN SECTOR ===
  loaded_dice: {
    id: 'loaded_dice', sector: 'cyan', name: 'LOADED DICE', tag: 'FATE // DRAFT',
    maxRank: 2, costs: [20, 50], color: '#38BDF8', glyph: 'dice', cx: 54, cy: 75,
    touches: ['crown_plate', 'hair_trigger', 'shrine_compass', 'head_start', 'blood_dividend'],
    poly: [[0, 42], [108, 42], [98, 108], [0, 108]],
    desc: (rank) => `Start each Act with +${Math.max(1, rank)} extra Draft Reroll${rank === 1 ? '' : 's'}.`,
  },
  shrine_compass: {
    id: 'shrine_compass', sector: 'cyan', name: 'CHALK COMPASS', tag: 'MISC // FLAWLESS',
    maxRank: 1, costs: [30], color: '#38BDF8', glyph: 'compass', cx: 140, cy: 75,
    touches: ['loaded_dice', 'executioners_edge', 'head_start', 'synergy_sight', 'vault_compass'],
    poly: [[108, 42], [178, 42], [172, 108], [98, 108]],
    desc: () => 'Flawless room clears also drop +3 bonus Ink Shards.',
  },
  head_start: {
    id: 'head_start', sector: 'cyan', isKeystone: true, keystonePair: ['cyan', 'ochre'],
    name: 'HEAD START', tag: 'KEYSTONE // BASE',
    maxRank: 1, costs: [40], color: '#38BDF8', glyph: 'bolt', cx: 60, cy: 133,
    touches: ['loaded_dice', 'shrine_compass', 'vip_market', 'clean_proof', 'split_deck', 'act2_temper'],
    poly: [[0, 108], [98, 108], [126, 158], [0, 158]],
    desc: () => 'Enter Room 1 with 1 free random Mutation already active.',
  },

  // === RING 1: OCHRE SECTOR ===
  blood_dividend: {
    id: 'blood_dividend', sector: 'ochre', name: 'BLOOD DIVIDEND', tag: 'COIN // SHARDS',
    maxRank: 2, costs: [20, 55], color: '#F5B841', glyph: 'shard', cx: -54, cy: 75,
    touches: ['crown_plate', 'vitality', 'pocket_mint', 'vip_market', 'loaded_dice'],
    poly: [[-108, 42], [0, 42], [0, 108], [-98, 108]],
    desc: (rank) => `Enemies & Style Ranks drop +${rank >= 2 ? 50 : 25}% more Ink Shards.`,
  },
  pocket_mint: {
    id: 'pocket_mint', sector: 'ochre', name: 'POCKET MINT', tag: 'MISC // COIN',
    maxRank: 2, costs: [18, 42], color: '#F5B841', glyph: 'coins', cx: -140, cy: 75,
    touches: ['blood_dividend', 'second_wind', 'vip_market', 'haggler_stamp', 'style_dividend'],
    poly: [[-178, 42], [-108, 42], [-98, 108], [-172, 108]],
    desc: (rank) => `Start every run with ${rank >= 2 ? 20 : 10} Ink Shards in your pouch.`,
  },
  vip_market: {
    id: 'vip_market', sector: 'ochre', isKeystone: true, keystonePair: ['ochre', 'cyan'],
    name: 'VIP MARKET', tag: 'KEYSTONE // BASE',
    maxRank: 1, costs: [45], color: '#F5B841', glyph: 'bell', cx: -60, cy: 133,
    touches: ['blood_dividend', 'pocket_mint', 'head_start', 'bounty_ledger', 'bell_clapper', 'carryover_purse'],
    poly: [[-98, 108], [0, 108], [0, 158], [-126, 158]],
    desc: () => 'Adds a 4th pedestal + 1 extra bell reroll inside every Black Market.',
  },

  // === RING 1: ASH SECTOR ===
  magnet_core: {
    id: 'magnet_core', sector: 'ash', name: 'LODESTONE', tag: 'MISC // MAGNET',
    maxRank: 2, costs: [15, 35], color: '#A1A8B8', glyph: 'magnet', cx: 32, cy: -62,
    touches: ['crown_plate', 'hair_trigger', 'style_poise', 'crown_keystone', 'combo_ignition', 'warm_ink'],
    poly: [[0, -44], [0, -104], [48, -112], [64, -44], [46, -10]],
    desc: (rank) => `Ink Shard pickup magnet range +${rank >= 2 ? '100%' : '50%'} during combat.`,
  },
  style_poise: {
    id: 'style_poise', sector: 'ash', name: 'ZINE POISE', tag: 'MISC // STYLE',
    maxRank: 2, costs: [22, 48], color: '#A1A8B8', glyph: 'quill', cx: -32, cy: -62,
    touches: ['crown_plate', 'vitality', 'magnet_core', 'crown_keystone', 'gilded_aegis', 'trick_ledger'],
    poly: [[0, -44], [-46, -10], [-64, -44], [-48, -112], [0, -104]],
    desc: (rank) => `Style Rank meter decay slowed by ${rank >= 2 ? '40%' : '20%'}.`,
  },
  crown_keystone: {
    id: 'crown_keystone', sector: 'ash', isKeystone: true, keystonePair: ['bone', 'crimson'],
    name: 'MONOLITH SEAL', tag: 'KEYSTONE // APEX SPIRE',
    maxRank: 1, costs: [80], color: '#F5B841', glyph: 'crown', cx: 0, cy: -145,
    touches: ['style_poise', 'magnet_core', 'boss_appraisal', 'precision_tax', 'archival_ink'],
    poly: [[0, -206], [48, -112], [0, -104], [-48, -112]],
    desc: () => '+15% Crown Shards earned every run and +10% Score Multiplier.',
  },

  // === RING 2-3: VESSEL // BONE (#16-#21, West Outer Wing) ===
  dry_ink: {
    id: 'dry_ink', sector: 'bone', name: 'DRY INK', tag: 'VESSEL // BOSS',
    maxRank: 2, costs: [30, 65], color: '#F4F4F0', glyph: 'heart', cx: -222, cy: 14,
    touches: ['second_wind', 'shrine_ward', 'shatter_buffer', 'haggler_stamp'],
    poly: [[-178, 42], [-192, -16], [-256, -12], [-252, 48]],
    desc: (rank) => rank >= 2 ? 'Boss victory heals +1 HP and grants a Gilded Guard entering next Act.' : 'Beating a Boss (R10/R20) heals +1 HP.',
  },
  shrine_ward: {
    id: 'shrine_ward', sector: 'bone', name: 'SHRINE WARD', tag: 'VESSEL // SHRINE',
    maxRank: 2, costs: [26, 58], color: '#F4F4F0', glyph: 'shield_grace', cx: -226, cy: -42,
    touches: ['second_wind', 'dry_ink', 'marrow_reserve', 'stubborn_clay'],
    poly: [[-192, -16], [-192, -52], [-258, -68], [-256, -12]],
    desc: (rank) => rank >= 2 ? 'Shrine Doors strip 1 Decree even hurt AND burst +10 Ink Shards.' : 'Shrine Doors also strip 1 active Cursed Decree even below full HP.',
  },
  shatter_buffer: {
    id: 'shatter_buffer', sector: 'bone', name: 'SHATTER BUFFER', tag: 'VESSEL // GUARD',
    maxRank: 2, costs: [28, 62], color: '#F4F4F0', glyph: 'ring', cx: -286, cy: -14,
    touches: ['dry_ink', 'shrine_ward', 'stubborn_clay'],
    poly: [[-256, -12], [-258, -68], [-318, -42], [-312, 32], [-252, 48]],
    desc: (rank) => `Gilded Guard break emits a ${rank >= 2 ? '160px' : '110px'} shockwave erasing nearby mage orbs.`,
  },
  marrow_reserve: {
    id: 'marrow_reserve', sector: 'bone', name: 'MARROW RESERVE', tag: 'VESSEL // ACT II',
    maxRank: 2, costs: [32, 68], color: '#F4F4F0', glyph: 'heart', cx: -216, cy: -102,
    touches: ['gilded_aegis', 'shrine_ward', 'damped_fuse', 'stubborn_clay'],
    poly: [[-192, -52], [-158, -168], [-228, -128], [-258, -68]],
    desc: (rank) => rank >= 2 ? 'Entering Act II patches 1 HP -> 2 HP, or grants a Gilded Guard if >1 HP.' : 'Entering Act II (R11) at 1 HP patches you up to 2 HP.',
  },
  damped_fuse: {
    id: 'damped_fuse', sector: 'bone', name: 'DAMPED FUSE', tag: 'VESSEL // KEGS',
    maxRank: 2, costs: [24, 54], color: '#F4F4F0', glyph: 'diamond', cx: -162, cy: -194,
    touches: ['gilded_aegis', 'marrow_reserve', 'counterweight'],
    poly: [[-158, -168], [-114, -182], [-146, -236], [-212, -196], [-228, -128]],
    desc: (rank) => `Crimson Keg blasts grant ${rank >= 2 ? '0.70s' : '0.35s'} blast i-frames if you are close.`,
  },
  stubborn_clay: {
    id: 'stubborn_clay', sector: 'bone', isKeystone: true, keystonePair: ['bone', 'ash'],
    name: 'STUBBORN CLAY', tag: 'RING 3 KEYSTONE',
    maxRank: 1, costs: [95], color: '#F4F4F0', glyph: 'shield_grace', cx: -294, cy: -112,
    touches: ['shrine_ward', 'shatter_buffer', 'marrow_reserve'],
    poly: [[-294, -154], [-256, -112], [-294, -70], [-332, -112]],
    desc: () => 'Once per run (R06+), a fatal hit leaves you at 1 HP with 1.0s i-frames & clears orbs.',
  },

  // === RING 2-3: FURY // CRIMSON (#22-#27, East Outer Wing) ===
  quick_recall: {
    id: 'quick_recall', sector: 'crimson', name: 'QUICK RECALL', tag: 'FURY // YANK',
    maxRank: 2, costs: [28, 60], color: '#E63946', glyph: 'dash', cx: 222, cy: 14,
    touches: ['executioners_edge', 'kindled_kegs', 'chain_anchor', 'synergy_sight'],
    poly: [[178, 42], [252, 48], [256, -12], [192, -16]],
    desc: (rank) => `Shift-Yank bullet return speed +${rank >= 2 ? '35%' : '18%'}.`,
  },
  kindled_kegs: {
    id: 'kindled_kegs', sector: 'crimson', name: 'KINDLED KEGS', tag: 'FURY // KEGS',
    maxRank: 2, costs: [28, 62], color: '#E63946', glyph: 'spark', cx: 226, cy: -42,
    touches: ['executioners_edge', 'quick_recall', 'prism_polish', 'rift_momentum'],
    poly: [[192, -16], [256, -12], [258, -68], [192, -52]],
    desc: (rank) => `Keg enemy blast radius +${rank >= 2 ? '24%' : '12%'}, and Keg kills drop +1 Ink Shard.`,
  },
  chain_anchor: {
    id: 'chain_anchor', sector: 'crimson', name: 'CHAIN ANCHOR', tag: 'FURY // COMBO',
    maxRank: 2, costs: [32, 70], color: '#E63946', glyph: 'ring', cx: 286, cy: -14,
    touches: ['quick_recall', 'kindled_kegs', 'rift_momentum'],
    poly: [[256, -12], [252, 48], [312, 32], [318, -42], [258, -68]],
    desc: (rank) => `Parry Chain persists across +${rank >= 2 ? '2' : '1'} extra room transition(s) on clear.`,
  },
  prism_polish: {
    id: 'prism_polish', sector: 'crimson', name: 'PRISM POLISH', tag: 'FURY // PRISM',
    maxRank: 2, costs: [26, 56], color: '#E63946', glyph: 'diamond', cx: 216, cy: -102,
    touches: ['combo_ignition', 'kindled_kegs', 'executioners_step', 'rift_momentum'],
    poly: [[192, -52], [258, -68], [228, -128], [158, -168]],
    desc: (rank) => `Split Prism recharge cooldown reduced by ${rank >= 2 ? '38%' : '20%'}.`,
  },
  executioners_step: {
    id: 'executioners_step', sector: 'crimson', name: "EXECUTIONER'S STEP", tag: 'FURY // DASH',
    maxRank: 2, costs: [30, 66], color: '#E63946', glyph: 'dash', cx: 162, cy: -194,
    touches: ['combo_ignition', 'prism_polish', 'counterweight'],
    poly: [[158, -168], [228, -128], [212, -196], [146, -236], [114, -182]],
    desc: (rank) => `Kill within 0.45s of finishing a Phase Dash refunds ${rank >= 2 ? '30%' : '15%'} Dash CD.`,
  },
  rift_momentum: {
    id: 'rift_momentum', sector: 'crimson', isKeystone: true, keystonePair: ['crimson', 'ash'],
    name: 'RIFT MOMENTUM', tag: 'RING 3 KEYSTONE',
    maxRank: 1, costs: [95], color: '#E63946', glyph: 'bolt', cx: 294, cy: -112,
    touches: ['kindled_kegs', 'chain_anchor', 'prism_polish'],
    poly: [[294, -154], [332, -112], [294, -70], [256, -112]],
    desc: () => 'First Wall-Warp Slit shot each room adds +1 stack to your live Parry Chain.',
  },

  // === RING 2-3: FATE // CYAN (#28-#33, South-East Outer Wing) ===
  synergy_sight: {
    id: 'synergy_sight', sector: 'cyan', name: 'SYNERGY SIGHT', tag: 'FATE // SYNERGY',
    maxRank: 2, costs: [32, 72], color: '#38BDF8', glyph: 'spark', cx: 212, cy: 78,
    touches: ['shrine_compass', 'quick_recall', 'vault_compass', 'overclocked_vault'],
    poly: [[178, 42], [252, 48], [244, 114], [172, 108]],
    desc: (rank) => `Synergy-partner Draft cards get +${rank >= 2 ? '30%' : '15%'} higher roll weight.`,
  },
  vault_compass: {
    id: 'vault_compass', sector: 'cyan', name: 'VAULT COMPASS', tag: 'FATE // VAULT',
    maxRank: 2, costs: [30, 68], color: '#38BDF8', glyph: 'compass', cx: 184, cy: 146,
    touches: ['shrine_compass', 'synergy_sight', 'split_deck', 'press_proof'],
    poly: [[172, 108], [244, 114], [198, 178], [126, 158], [98, 108]],
    desc: (rank) => rank >= 2 ? 'Vault Doors award +1 Reroll & +15% Lv.2/3 Draft upgrade odds.' : 'Clearing a Crimson Vault Door awards +1 Draft Reroll.',
  },
  clean_proof: {
    id: 'clean_proof', sector: 'cyan', name: 'CLEAN PROOF', tag: 'FATE // DECREE',
    maxRank: 2, costs: [26, 58], color: '#38BDF8', glyph: 'quill', cx: 34, cy: 192,
    touches: ['head_start', 'split_deck', 'contraband_pass'],
    poly: [[0, 158], [68, 158], [62, 224], [0, 224]],
    desc: (rank) => `Each active Cursed Decree grants +${rank >= 2 ? '25%' : '12%'} bonus Crown Shards.`,
  },
  split_deck: {
    id: 'split_deck', sector: 'cyan', name: 'SPLIT DECK', tag: 'FATE // REROLL',
    maxRank: 2, costs: [34, 74], color: '#38BDF8', glyph: 'dice', cx: 108, cy: 192,
    touches: ['head_start', 'vault_compass', 'clean_proof', 'act2_temper', 'press_proof'],
    poly: [[68, 158], [126, 158], [156, 224], [62, 224]],
    desc: (rank) => rank >= 2 ? 'Rerolls never repeat cards & 1st Reroll per Act guarantees 1 UPGRADE.' : 'Draft Rerolls never repeat the 3 cards just shown.',
  },
  act2_temper: {
    id: 'act2_temper', sector: 'cyan', name: 'ACT II TEMPER', tag: 'FATE // ACT II',
    maxRank: 2, costs: [36, 78], color: '#38BDF8', glyph: 'bolt', cx: 192, cy: 204,
    touches: ['head_start', 'vault_compass', 'split_deck', 'press_proof'],
    poly: [[126, 158], [198, 178], [228, 228], [156, 224]],
    desc: (rank) => `Across R11-R20, owned mutations appear as Lv.2/3 upgrades +${rank >= 2 ? '40%' : '20%'} more.`,
  },
  press_proof: {
    id: 'press_proof', sector: 'cyan', isKeystone: true, keystonePair: ['cyan', 'ochre'],
    name: 'PRESS PROOF', tag: 'RING 3 KEYSTONE',
    maxRank: 1, costs: [95], color: '#38BDF8', glyph: 'crown', cx: 120, cy: 266,
    touches: ['vault_compass', 'split_deck', 'act2_temper'],
    poly: [[120, 230], [160, 266], [120, 302], [80, 266]],
    desc: () => 'Entering Act II (R11) auto-levels 1 random owned Mutation +1 (or +35 Ink Shards).',
  },

  // === RING 2-3: COIN // OCHRE (#34-#39, South-West Outer Wing) ===
  haggler_stamp: {
    id: 'haggler_stamp', sector: 'ochre', name: "HAGGLER'S STAMP", tag: 'COIN // MARKET',
    maxRank: 2, costs: [28, 62], color: '#F5B841', glyph: 'coins', cx: -212, cy: 78,
    touches: ['pocket_mint', 'dry_ink', 'style_dividend', 'gilded_style'],
    poly: [[-252, 48], [-178, 42], [-172, 108], [-244, 114]],
    desc: (rank) => `Black Market pedestal prices reduced by ${rank >= 2 ? '15%' : '8%'}.`,
  },
  style_dividend: {
    id: 'style_dividend', sector: 'ochre', name: 'STYLE DIVIDEND', tag: 'COIN // STYLE',
    maxRank: 2, costs: [30, 68], color: '#F5B841', glyph: 'shard', cx: -184, cy: 146,
    touches: ['pocket_mint', 'haggler_stamp', 'bell_clapper', 'black_ink_credit'],
    poly: [[-244, 114], [-172, 108], [-98, 108], [-126, 158], [-198, 178]],
    desc: (rank) => `Clearing a room at A-Rank bursts +${rank >= 2 ? '5' : '3'} Shards; S/CROWN bursts +${rank >= 2 ? '10' : '6'}.`,
  },
  bounty_ledger: {
    id: 'bounty_ledger', sector: 'ochre', name: 'BOUNTY LEDGER', tag: 'COIN // APEX',
    maxRank: 2, costs: [32, 70], color: '#F5B841', glyph: 'diamond', cx: -34, cy: 192,
    touches: ['vip_market', 'bell_clapper', 'contraband_pass'],
    poly: [[-68, 158], [0, 158], [0, 224], [-62, 224]],
    desc: (rank) => `Apex enemies & Bosses burst +${rank >= 2 ? '50%' : '25%'} more Ink Shards.`,
  },
  bell_clapper: {
    id: 'bell_clapper', sector: 'ochre', name: 'BELL CLAPPER', tag: 'COIN // REROLL',
    maxRank: 2, costs: [26, 56], color: '#F5B841', glyph: 'bell', cx: -108, cy: 192,
    touches: ['vip_market', 'style_dividend', 'bounty_ledger', 'carryover_purse', 'black_ink_credit'],
    poly: [[-126, 158], [-68, 158], [-62, 224], [-156, 224]],
    desc: (rank) => `Black Market gains +${rank >= 2 ? '2' : '1'} extra Brass Bell reroll.`,
  },
  carryover_purse: {
    id: 'carryover_purse', sector: 'ochre', name: 'CARRYOVER PURSE', tag: 'COIN // META',
    maxRank: 2, costs: [34, 76], color: '#F5B841', glyph: 'coins', cx: -192, cy: 204,
    touches: ['vip_market', 'bell_clapper', 'black_ink_credit'],
    poly: [[-198, 178], [-126, 158], [-156, 224], [-228, 228]],
    desc: (rank) => `Unspent Ink Shards on death convert to Crown Shards at ${rank >= 2 ? '6:1' : '10:1'}.`,
  },
  black_ink_credit: {
    id: 'black_ink_credit', sector: 'ochre', isKeystone: true, keystonePair: ['ochre', 'cyan'],
    name: 'BLACK-INK CREDIT', tag: 'RING 3 KEYSTONE',
    maxRank: 1, costs: [95], color: '#F5B841', glyph: 'shard', cx: -120, cy: 266,
    touches: ['style_dividend', 'bell_clapper', 'carryover_purse'],
    poly: [[-120, 230], [-80, 266], [-120, 302], [-160, 266]],
    desc: () => 'Once per run in a Black Market, 1 random pedestal spawns 50% OFF.',
  },

  // === RING 2-3: CRAFT // ASH (#40-#45, North Crown Spire) ===
  trick_ledger: {
    id: 'trick_ledger', sector: 'ash', name: 'TRICK LEDGER', tag: 'CRAFT // STYLE',
    maxRank: 2, costs: [28, 62], color: '#A1A8B8', glyph: 'spark', cx: -82, cy: -134,
    touches: ['style_poise', 'boss_appraisal', 'cold_poise'],
    poly: [[-64, -44], [-48, -112], [-114, -182], [-114, -66]],
    desc: (rank) => `Bank shots, Split Prisms & Slit kills grant +${rank >= 2 ? '40%' : '20%'} more Style.`,
  },
  warm_ink: {
    id: 'warm_ink', sector: 'ash', name: 'WARM INK', tag: 'CRAFT // TEMPO',
    maxRank: 2, costs: [28, 62], color: '#A1A8B8', glyph: 'quill', cx: 82, cy: -134,
    touches: ['magnet_core', 'precision_tax', 'overclocked_vault'],
    poly: [[64, -44], [114, -66], [114, -182], [48, -112]],
    desc: (rank) => `Start every room with Style meter pre-filled to ${rank >= 2 ? '30%' : '15%'}.`,
  },
  boss_appraisal: {
    id: 'boss_appraisal', sector: 'ash', name: 'BOSS APPRAISAL', tag: 'CRAFT // META',
    maxRank: 2, costs: [36, 80], color: '#A1A8B8', glyph: 'crown', cx: -66, cy: -214,
    touches: ['crown_keystone', 'trick_ledger', 'archival_ink', 'master_plate'],
    poly: [[-48, -112], [0, -206], [-62, -256], [-114, -182]],
    desc: (rank) => `Defeating The Arbiter or Rift Warden pays +${rank >= 2 ? '30' : '15'} flat Crown Shards.`,
  },
  precision_tax: {
    id: 'precision_tax', sector: 'ash', name: 'PRECISION TAX', tag: 'CRAFT // SPEED',
    maxRank: 2, costs: [30, 66], color: '#A1A8B8', glyph: 'dash', cx: 66, cy: -214,
    touches: ['crown_keystone', 'warm_ink', 'archival_ink', 'master_plate'],
    poly: [[0, -206], [48, -112], [114, -182], [62, -256]],
    desc: (rank) => `Clearing a room in <12s bursts +${rank >= 2 ? '6' : '3'} Shards & carries +10% Style.`,
  },
  archival_ink: {
    id: 'archival_ink', sector: 'ash', name: 'ARCHIVAL INK', tag: 'CRAFT // SYNERGY',
    maxRank: 2, costs: [34, 76], color: '#A1A8B8', glyph: 'diamond', cx: 0, cy: -242,
    touches: ['crown_keystone', 'boss_appraisal', 'precision_tax', 'master_plate'],
    poly: [[0, -206], [62, -256], [0, -286], [-62, -256]],
    desc: (rank) => `Each Duo Synergy assembled grants +${rank >= 2 ? '16%' : '8%'} bonus Crown Shards.`,
  },
  master_plate: {
    id: 'master_plate', sector: 'ash', isKeystone: true, keystonePair: ['bone', 'crimson'],
    name: 'MASTER PLATE', tag: 'RING 3 KEYSTONE',
    maxRank: 1, costs: [110], color: '#F5B841', glyph: 'crown', cx: 0, cy: -322,
    touches: ['boss_appraisal', 'precision_tax', 'archival_ink'],
    poly: [[0, -360], [38, -322], [0, -284], [-38, -322]],
    desc: () => 'Reaching CROWN Style Rank grants 1 free Gilded Guard (once per Act).',
  },

  // === FAULT-LINE CANYON KEYSTONES (#46-#50 — Dual-Sector Bridges) ===
  counterweight: {
    id: 'counterweight', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['bone', 'crimson'],
    requiresBoth: ['damped_fuse', 'executioners_step'],
    name: 'COUNTERWEIGHT', tag: 'CANYON // VESSEL ↔ FURY',
    maxRank: 1, costs: [100], color: '#F5B841', glyph: 'ring', cx: 0, cy: -214,
    touches: ['damped_fuse', 'executioners_step'],
    poly: [[-114, -222], [-72, -258], [-114, -294], [-156, -258]],
    desc: () => 'Every 3rd Parry in a room shaves 0.4s off Dash CD & deletes mage orbs inside ring.',
  },
  overclocked_vault: {
    id: 'overclocked_vault', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['crimson', 'cyan'],
    requiresBoth: ['quick_recall', 'synergy_sight'],
    name: 'OVERCLOCKED VAULT', tag: 'CANYON // FURY ↔ FATE',
    maxRank: 1, costs: [105], color: '#E63946', glyph: 'spark', cx: 288, cy: 62,
    touches: ['quick_recall', 'synergy_sight'],
    poly: [[288, 28], [322, 62], [288, 96], [254, 62]],
    desc: () => 'Entering a Crimson Vault Door starts you at x2 Parry Chain automatically.',
  },
  contraband_pass: {
    id: 'contraband_pass', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['cyan', 'ochre'],
    requiresBoth: ['clean_proof', 'bounty_ledger'],
    name: 'CONTRABAND PASS', tag: 'CANYON // FATE ↔ COIN',
    maxRank: 1, costs: [110], color: '#38BDF8', glyph: 'bell', cx: 0, cy: 266,
    touches: ['clean_proof', 'bounty_ledger'],
    poly: [[0, 228], [38, 266], [0, 304], [-38, 266]],
    desc: () => 'Every Black Market guarantees at least 1 Synergy-partner or Mutation Level-Up.',
  },
  gilded_style: {
    id: 'gilded_style', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['ochre', 'ash'],
    requiresBoth: ['haggler_stamp', 'dry_ink'],
    name: 'GILDED STYLE', tag: 'CANYON // COIN ↔ CRAFT',
    maxRank: 1, costs: [105], color: '#F5B841', glyph: 'shard', cx: -288, cy: 62,
    touches: ['haggler_stamp', 'dry_ink'],
    poly: [[-288, 28], [-254, 62], [-288, 96], [-322, 62]],
    desc: () => 'At S or CROWN Style Rank, enemies drop +1 Ink Shard & magnet snap speed doubles.',
  },
  cold_poise: {
    id: 'cold_poise', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['ash', 'bone'],
    requiresBoth: ['trick_ledger', 'marrow_reserve'],
    name: 'COLD POISE', tag: 'CANYON // CRAFT ↔ VESSEL',
    maxRank: 1, costs: [115], color: '#A1A8B8', glyph: 'quill', cx: 114, cy: -258,
    touches: ['trick_ledger', 'marrow_reserve'],
    poly: [[114, -222], [156, -258], [114, -294], [72, -258]],
    desc: () => 'Taking damage drops your Style Rank by 1 tier less (retains current tier floor).',
  },

  // === RING 4: VESSEL // BONE (#51-#58, Outer West Arc) ===
  tourniquet: {
    id: 'tourniquet', sector: 'bone', name: 'TOURNIQUET', tag: 'RING 4 // VESSEL',
    maxRank: 2, costs: [45, 95], color: '#F4F4F0', glyph: 'heart', cx: -355, cy: 18,
    touches: ['shatter_buffer', 'dry_ink', 'pillar_cover', 'beam_dampener'],
    poly: [[-312, 32], [-318, -22], [-392, -16], [-388, 46]],
    desc: (rank) => `Clearing 3 rooms without a Shrine heals +1 HP if ${rank >= 2 ? 'below half HP' : 'at 1 HP'}.`,
  },
  pillar_cover: {
    id: 'pillar_cover', sector: 'bone', name: 'PILLAR COVER', tag: 'RING 4 // PROPS',
    maxRank: 2, costs: [40, 88], color: '#F4F4F0', glyph: 'shield_grace', cx: -362, cy: -48,
    touches: ['shatter_buffer', 'tourniquet', 'crucible_ward', 'second_binding'],
    poly: [[-318, -22], [-318, -68], [-396, -74], [-392, -16]],
    desc: (rank) => `Fracture Pillars survive +${rank} extra hit(s) and shattering one clears nearby orbs.`,
  },
  beam_dampener: {
    id: 'beam_dampener', sector: 'bone', name: 'BEAM DAMPENER', tag: 'RING 4 // TELEGRAPH',
    maxRank: 2, costs: [42, 90], color: '#F4F4F0', glyph: 'ring', cx: -348, cy: 86,
    touches: ['tourniquet', 'haggler_stamp', 'ash_recovery', 'obsidian_binding'],
    poly: [[-312, 32], [-388, 46], [-376, 122], [-308, 104]],
    desc: (rank) => `Lance & Slit-Sniper warning telegraphs hold +${(rank * 0.10).toFixed(2)}s longer.`,
  },
  cleanse_seal: {
    id: 'cleanse_seal', sector: 'bone', name: 'CLEANSE SEAL', tag: 'RING 4 // DECREES',
    maxRank: 2, costs: [48, 105], color: '#F4F4F0', glyph: 'diamond', cx: -286, cy: -186,
    touches: ['marrow_reserve', 'stubborn_clay', 'double_guard', 'second_binding'],
    poly: [[-256, -154], [-228, -196], [-316, -214], [-332, -154]],
    desc: (rank) => `Defeating The Arbiter or Rift Warden strips ${rank} active Cursed Decree(s).`,
  },
  crucible_ward: {
    id: 'crucible_ward', sector: 'bone', name: 'CRUCIBLE WARD', tag: 'RING 4 // ACT II',
    maxRank: 2, costs: [44, 94], color: '#F4F4F0', glyph: 'diamond', cx: -374, cy: -116,
    touches: ['stubborn_clay', 'pillar_cover', 'second_binding', 'obsidian_binding'],
    poly: [[-332, -112], [-332, -154], [-412, -148], [-396, -74], [-318, -68]],
    desc: (rank) => `Crucible exposed-core window stays open +${(rank * 0.25).toFixed(2)}s longer.`,
  },
  double_guard: {
    id: 'double_guard', sector: 'bone', name: 'DOUBLE GUARD', tag: 'RING 4 // GUARD',
    maxRank: 2, costs: [52, 115], color: '#F4F4F0', glyph: 'shield_grace', cx: -234, cy: -244,
    touches: ['damped_fuse', 'cleanse_seal', 'blood_temper'],
    poly: [[-212, -196], [-186, -256], [-264, -278], [-316, -214], [-228, -196]],
    desc: (rank) => rank >= 2 ? 'Max Gilded Guards = 2; Flawless R09/R19 grants +1 Guard entering Boss.' : 'Raises max held Gilded Guards from 1 to 2.',
  },
  ash_recovery: {
    id: 'ash_recovery', sector: 'bone', name: 'ASH RECOVERY', tag: 'RING 4 // DASH',
    maxRank: 2, costs: [40, 86], color: '#F4F4F0', glyph: 'dash', cx: -348, cy: -246,
    touches: ['cleanse_seal', 'second_binding', 'still_water'],
    poly: [[-316, -214], [-264, -278], [-358, -296], [-398, -234], [-332, -154]],
    desc: (rank) => `For ${rank >= 2 ? '3.5s' : '2.0s'} after taking HP damage, Phase Dash CD drops -25%.`,
  },
  second_binding: {
    id: 'second_binding', sector: 'bone', isKeystone: true, keystonePair: ['bone', 'ash'],
    name: 'SECOND BINDING', tag: 'RING 4 KEYSTONE',
    maxRank: 1, costs: [130], color: '#F4F4F0', glyph: 'crown', cx: -436, cy: -168,
    touches: ['pillar_cover', 'cleanse_seal', 'crucible_ward', 'ash_recovery', 'obsidian_binding'],
    poly: [[-436, -210], [-396, -168], [-436, -126], [-476, -168]],
    desc: () => 'Stubborn Clay refreshes entering Act II (R11) & snaps your bullet back to hand.',
  },

  // === RING 4: FURY // CRIMSON (#59-#66, Outer East Arc) ===
  hairline_break: {
    id: 'hairline_break', sector: 'crimson', name: 'HAIRLINE BREAK', tag: 'RING 4 // SHIELD',
    maxRank: 2, costs: [44, 96], color: '#E63946', glyph: 'spark', cx: 355, cy: 18,
    touches: ['chain_anchor', 'quick_recall', 'ronin_focus', 'slit_velocity'],
    poly: [[312, 32], [388, 46], [392, -16], [318, -22]],
    desc: (rank) => `x3+ Combo Shield Break stuns Aegis/Bulwark for ${rank >= 2 ? '0.8s' : '0.4s'} & bursts +2 Shards.`,
  },
  ronin_focus: {
    id: 'ronin_focus', sector: 'crimson', name: 'RONIN FOCUS', tag: 'RING 4 // DUEL',
    maxRank: 2, costs: [42, 92], color: '#E63946', glyph: 'ring', cx: 362, cy: -48,
    touches: ['chain_anchor', 'hairline_break', 'prism_focus', 'redline_cap'],
    poly: [[318, -22], [392, -16], [396, -74], [318, -68]],
    desc: (rank) => `Ronin rally Parry radius +${rank >= 2 ? '20%' : '10%'}; winning duel jumps Chain +2.`,
  },
  slit_velocity: {
    id: 'slit_velocity', sector: 'crimson', name: 'SLIT VELOCITY', tag: 'RING 4 // SLITS',
    maxRank: 2, costs: [40, 88], color: '#E63946', glyph: 'dash', cx: 348, cy: 86,
    touches: ['hairline_break', 'synergy_sight', 'surge_carry', 'eternal_rally'],
    poly: [[312, 32], [308, 104], [376, 122], [388, 46]],
    desc: (rank) => `Bullets exiting a Wall-Warp Slit gain +${rank >= 2 ? '16%' : '8%'} speed until next wall bounce.`,
  },
  chain_ignition: {
    id: 'chain_ignition', sector: 'crimson', name: 'CHAIN IGNITION', tag: 'RING 4 // KEGS',
    maxRank: 2, costs: [46, 98], color: '#E63946', glyph: 'spark', cx: 286, cy: -186,
    touches: ['prism_polish', 'rift_momentum', 'vex_cutter', 'redline_cap'],
    poly: [[256, -154], [332, -154], [316, -214], [228, -196]],
    desc: (rank) => `Detonating a Keg at x3+ Chain auto-ignites Kegs within ${rank >= 2 ? '250px' : '170px'}.`,
  },
  prism_focus: {
    id: 'prism_focus', sector: 'crimson', name: 'PRISM FOCUS', tag: 'RING 4 // PRISM',
    maxRank: 2, costs: [42, 90], color: '#E63946', glyph: 'diamond', cx: 374, cy: -116,
    touches: ['rift_momentum', 'ronin_focus', 'redline_cap', 'eternal_rally'],
    poly: [[332, -112], [318, -68], [396, -74], [412, -148], [332, -154]],
    desc: (rank) => `Phantom Shards from Split Prisms inherit ${rank >= 2 ? '100%' : '50%'} of Combo Speed Surge.`,
  },
  surge_carry: {
    id: 'surge_carry', sector: 'crimson', name: 'SURGE CARRY', tag: 'RING 4 // TEMPO',
    maxRank: 2, costs: [50, 110], color: '#E63946', glyph: 'bolt', cx: 234, cy: -244,
    touches: ['executioners_step', 'chain_ignition', 'rift_forge'],
    poly: [[212, -196], [228, -196], [316, -214], [264, -278], [186, -256]],
    desc: (rank) => `Carry ${rank} stack(s) of ending Parry Chain into the next room (cap x3 on entry).`,
  },
  vex_cutter: {
    id: 'vex_cutter', sector: 'crimson', name: 'VEX CUTTER', tag: 'RING 4 // DASH',
    maxRank: 2, costs: [44, 94], color: '#E63946', glyph: 'dash', cx: 348, cy: -246,
    touches: ['chain_ignition', 'redline_cap', 'blood_temper'],
    poly: [[316, -214], [332, -154], [398, -234], [358, -296], [264, -278]],
    desc: (rank) => `Killing a Rift Blade mid-lunge or Prism Mage refunds ${rank >= 2 ? '55%' : '30%'} Dash CD.`,
  },
  redline_cap: {
    id: 'redline_cap', sector: 'crimson', isKeystone: true, keystonePair: ['crimson', 'ash'],
    name: 'REDLINE CAP', tag: 'RING 4 KEYSTONE',
    maxRank: 1, costs: [135], color: '#E63946', glyph: 'crown', cx: 436, cy: -168,
    touches: ['ronin_focus', 'chain_ignition', 'prism_focus', 'vex_cutter', 'eternal_rally'],
    poly: [[436, -210], [476, -168], [436, -126], [396, -168]],
    desc: () => 'Raises max Parry Chain to x10; at x10 OVERDRIVE every kill resets Phase Dash.',
  },

  // === RING 4: FATE // CYAN (#67-#74, Outer South-East Arc) ===
  triple_sight: {
    id: 'triple_sight', sector: 'cyan', name: 'TRIPLE SIGHT', tag: 'RING 4 // DOORS',
    maxRank: 2, costs: [48, 104], color: '#38BDF8', glyph: 'compass', cx: 288, cy: 144,
    touches: ['overclocked_vault', 'synergy_sight', 'banish_stamp', 'deep_vault'],
    poly: [[252, 96], [322, 114], [318, 186], [244, 168]],
    desc: (rank) => `${rank >= 2 ? '30%' : '15%'} chance after rooms for a 3rd Door (Mutation + Vault + Shrine).`,
  },
  banish_stamp: {
    id: 'banish_stamp', sector: 'cyan', name: 'BANISH STAMP', tag: 'RING 4 // DRAFT',
    maxRank: 2, costs: [50, 110], color: '#38BDF8', glyph: 'dice', cx: 266, cy: 214,
    touches: ['triple_sight', 'vault_compass', 'crown_affinity', 'fated_duo'],
    poly: [[244, 168], [318, 186], [278, 256], [198, 228]],
    desc: (rank) => `Grants ${rank} Draft Banish(es) per Act to remove unwanted mutations from the pool.`,
  },
  crown_affinity: {
    id: 'crown_affinity', sector: 'cyan', name: 'CROWN AFFINITY', tag: 'RING 4 // DRAFT',
    maxRank: 2, costs: [44, 94], color: '#38BDF8', glyph: 'crown', cx: 204, cy: 274,
    touches: ['act2_temper', 'banish_stamp', 'decree_gamble', 'fated_duo'],
    poly: [[198, 228], [278, 256], [218, 314], [156, 266]],
    desc: (rank) => `Drafts weight Mutations matching your Starting Crown +${rank >= 2 ? '30%' : '15%'} higher.`,
  },
  decree_gamble: {
    id: 'decree_gamble', sector: 'cyan', name: 'DECREE GAMBLE', tag: 'RING 4 // DECREES',
    maxRank: 2, costs: [38, 84], color: '#38BDF8', glyph: 'coins', cx: 64, cy: 294,
    touches: ['clean_proof', 'press_proof', 'crown_affinity', 'black_ledger'],
    poly: [[38, 256], [108, 266], [96, 336], [28, 324]],
    desc: (rank) => `Starting with Cursed Decrees pays +${rank >= 2 ? '40' : '20'} bonus Ink Shards per Decree.`,
  },
  deep_vault: {
    id: 'deep_vault', sector: 'cyan', name: 'DEEP VAULT', tag: 'RING 4 // VAULT',
    maxRank: 2, costs: [46, 100], color: '#38BDF8', glyph: 'shard', cx: 344, cy: 224,
    touches: ['triple_sight', 'banish_stamp', 'fated_duo', 'master_edition'],
    poly: [[318, 186], [386, 206], [352, 276], [278, 256]],
    desc: (rank) => `Crimson Vault Drafts have a ${rank >= 2 ? '50%' : '25%'} chance to show 4 cards instead of 3.`,
  },
  early_forge: {
    id: 'early_forge', sector: 'cyan', name: 'EARLY FORGE', tag: 'RING 4 // LEVEL',
    maxRank: 2, costs: [44, 96], color: '#38BDF8', glyph: 'spark', cx: 146, cy: 334,
    touches: ['crown_affinity', 'decree_gamble', 'sanctum_reroll', 'master_edition'],
    poly: [[108, 266], [156, 266], [218, 314], [166, 376], [96, 336]],
    desc: (rank) => `Boosts UPGRADE // LV.2 roll odds in Rooms 3-6 by +${rank >= 2 ? '30%' : '15%'}.`,
  },
  sanctum_reroll: {
    id: 'sanctum_reroll', sector: 'cyan', name: 'SANCTUM REROLL', tag: 'RING 4 // BOSS',
    maxRank: 2, costs: [42, 92], color: '#38BDF8', glyph: 'dice', cx: 64, cy: 374,
    touches: ['decree_gamble', 'early_forge', 'master_edition'],
    poly: [[28, 324], [96, 336], [128, 408], [32, 396]],
    desc: (rank) => `Grants +${rank} dedicated free Reroll(s) on the Room 10 Boss Draft.`,
  },
  fated_duo: {
    id: 'fated_duo', sector: 'cyan', isKeystone: true, keystonePair: ['cyan', 'ochre'],
    name: 'FATED DUO', tag: 'RING 4 KEYSTONE',
    maxRank: 1, costs: [130], color: '#38BDF8', glyph: 'spark', cx: 288, cy: 318,
    touches: ['banish_stamp', 'crown_affinity', 'deep_vault', 'master_edition'],
    poly: [[288, 278], [326, 318], [288, 358], [250, 318]],
    desc: () => 'Once per run, if half of a Duo Synergy is owned by R07, next Draft guarantees its partner.',
  },

  // === RING 4: COIN // OCHRE (#75-#82, Outer South-West Arc) ===
  shard_pull: {
    id: 'shard_pull', sector: 'ochre', name: 'SHARD PULL', tag: 'RING 4 // MAGNET',
    maxRank: 2, costs: [38, 82], color: '#F5B841', glyph: 'magnet', cx: -288, cy: 144,
    touches: ['gilded_style', 'haggler_stamp', 'boss_jackpot', 'compound_ink'],
    poly: [[-252, 96], [-244, 168], [-318, 186], [-322, 114]],
    desc: (rank) => rank >= 2 ? 'Shards pull 2x in Dash & sweep arena-wide when <3 enemies remain.' : 'Ink Shards pull 2x faster during Phase Dash.',
  },
  boss_jackpot: {
    id: 'boss_jackpot', sector: 'ochre', name: 'BOSS JACKPOT', tag: 'RING 4 // BOSS',
    maxRank: 2, costs: [44, 96], color: '#F5B841', glyph: 'coins', cx: -266, cy: 214,
    touches: ['shard_pull', 'style_dividend', 'trade_in_pedestal', 'guild_charter'],
    poly: [[-244, 168], [-198, 228], [-278, 256], [-318, 186]],
    desc: (rank) => `Defeating The Arbiter or Rift Warden bursts +${rank >= 2 ? '50' : '25'} run Ink Shards.`,
  },
  compound_ink: {
    id: 'compound_ink', sector: 'ochre', name: 'COMPOUND INK', tag: 'RING 4 // MARKET',
    maxRank: 2, costs: [46, 98], color: '#F5B841', glyph: 'shard', cx: -344, cy: 224,
    touches: ['shard_pull', 'boss_jackpot', 'guild_charter', 'open_vault'],
    poly: [[-318, 186], [-278, 256], [-352, 276], [-386, 206]],
    desc: (rank) => `Entering a Black Market pays +${rank >= 2 ? '20%' : '10%'} interest (cap +${rank >= 2 ? '60' : '30'}).`,
  },
  trade_in_pedestal: {
    id: 'trade_in_pedestal', sector: 'ochre', name: 'TRADE-IN', tag: 'RING 4 // MARKET',
    maxRank: 2, costs: [40, 88], color: '#F5B841', glyph: 'bell', cx: -204, cy: 274,
    touches: ['carryover_purse', 'boss_jackpot', 'market_guard', 'guild_charter'],
    poly: [[-198, 228], [-156, 266], [-218, 314], [-278, 256]],
    desc: (rank) => `Once per Black Market, scrap 1 unwanted Lv.1 Mutation for +${rank >= 2 ? '50' : '30'} Ink Shards.`,
  },
  market_guard: {
    id: 'market_guard', sector: 'ochre', name: 'MARKET GUARD', tag: 'RING 4 // GUARD',
    maxRank: 2, costs: [42, 92], color: '#F5B841', glyph: 'shield_grace', cx: -64, cy: 294,
    touches: ['bounty_ledger', 'black_ink_credit', 'trade_in_pedestal', 'black_ledger'],
    poly: [[-108, 266], [-38, 256], [-28, 324], [-96, 336]],
    desc: (rank) => `Gilded Guard costs -${rank >= 2 ? '30%' : '15%'} in Markets${rank >= 2 ? ' & heals +1 HP at 1 HP' : ''}.`,
  },
  vault_dividend: {
    id: 'vault_dividend', sector: 'ochre', name: 'VAULT DIVIDEND', tag: 'RING 4 // VAULT',
    maxRank: 2, costs: [46, 100], color: '#F5B841', glyph: 'shard', cx: -146, cy: 334,
    touches: ['trade_in_pedestal', 'market_guard', 'mint_press', 'open_vault'],
    poly: [[-156, 266], [-108, 266], [-96, 336], [-166, 376], [-218, 314]],
    desc: (rank) => `Back-to-back Crimson Vault Doors stack +${rank >= 2 ? '35%' : '20%'} Ink Shards.`,
  },
  mint_press: {
    id: 'mint_press', sector: 'ochre', name: 'MINT PRESS', tag: 'RING 4 // SHARDS',
    maxRank: 2, costs: [40, 86], color: '#F5B841', glyph: 'coins', cx: -64, cy: 374,
    touches: ['market_guard', 'vault_dividend', 'open_vault'],
    poly: [[-96, 336], [-28, 324], [-32, 396], [-128, 408]],
    desc: (rank) => `Breaking a Fracture Pillar or Bulwark shield pops +${rank >= 2 ? '4' : '2'} Ink Shards.`,
  },
  guild_charter: {
    id: 'guild_charter', sector: 'ochre', isKeystone: true, keystonePair: ['ochre', 'cyan'],
    name: 'GUILD CHARTER', tag: 'RING 4 KEYSTONE',
    maxRank: 1, costs: [130], color: '#F5B841', glyph: 'crown', cx: -288, cy: 318,
    touches: ['boss_jackpot', 'compound_ink', 'trade_in_pedestal', 'open_vault'],
    poly: [[-288, 278], [-250, 318], [-288, 358], [-326, 318]],
    desc: () => 'Buying 2 pedestals in a Black Market stamps remaining pedestals 40% OFF.',
  },

  // === RING 4: CRAFT // ASH (#83-#90, Outer North Spire) ===
  flawless_streak: {
    id: 'flawless_streak', sector: 'ash', name: 'FLAWLESS STREAK', tag: 'RING 4 // META',
    maxRank: 2, costs: [46, 100], color: '#A1A8B8', glyph: 'shield_grace', cx: -162, cy: -314,
    touches: ['cold_poise', 'boss_appraisal', 'opening_flourish', 'proofreader'],
    poly: [[-156, -258], [-114, -294], [-148, -356], [-216, -334]],
    desc: (rank) => `Consecutive flawless rooms stack +${rank >= 2 ? '16%' : '8%'} Crown Shards (cap 5 rooms).`,
  },
  opening_flourish: {
    id: 'opening_flourish', sector: 'ash', name: 'OPENING FLOURISH', tag: 'RING 4 // STYLE',
    maxRank: 2, costs: [40, 88], color: '#A1A8B8', glyph: 'spark', cx: 162, cy: -314,
    touches: ['cold_poise', 'precision_tax', 'ink_collateral', 'proofreader'],
    poly: [[114, -294], [156, -258], [216, -334], [148, -356]],
    desc: (rank) => `A kill within 2.0s of room start fills +${rank >= 2 ? '35%' : '20%'} Style meter.`,
  },
  ink_collateral: {
    id: 'ink_collateral', sector: 'ash', name: 'INK COLLATERAL', tag: 'RING 4 // MULTI',
    maxRank: 2, costs: [44, 94], color: '#A1A8B8', glyph: 'bolt', cx: 96, cy: -344,
    touches: ['precision_tax', 'master_plate', 'opening_flourish', 'style_tempo'],
    poly: [[62, -286], [114, -294], [148, -356], [84, -396], [38, -322]],
    desc: (rank) => `Killing 2+ enemies within 0.4s grants +${rank >= 2 ? '50%' : '25%'} Style & +${rank >= 2 ? '4' : '2'} Shards.`,
  },
  loop_ledger: {
    id: 'loop_ledger', sector: 'ash', name: 'LOOP LEDGER', tag: 'RING 4 // LOOP 3+',
    maxRank: 2, costs: [52, 114], color: '#A1A8B8', glyph: 'coins', cx: -96, cy: -344,
    touches: ['boss_appraisal', 'master_plate', 'flawless_streak', 'apex_appraisal'],
    poly: [[-114, -294], [-62, -286], [-38, -322], [-84, -396], [-148, -356]],
    desc: (rank) => `Entering Loop 3+ (R21+) boosts all Crown Shard yields by +${rank >= 2 ? '50%' : '25%'}.`,
  },
  apex_appraisal: {
    id: 'apex_appraisal', sector: 'ash', name: 'APEX APPRAISAL', tag: 'RING 4 // META',
    maxRank: 2, costs: [48, 104], color: '#A1A8B8', glyph: 'diamond', cx: -52, cy: -396,
    touches: ['master_plate', 'loop_ledger', 'dossier_yield', 'proofreader'],
    poly: [[-38, -322], [0, -360], [-28, -432], [-84, -396]],
    desc: (rank) => `Every Apex killed banks +${rank >= 2 ? '4' : '2'} direct Crown Shards post-run.`,
  },
  style_tempo: {
    id: 'style_tempo', sector: 'ash', name: 'STYLE TEMPO', tag: 'RING 4 // TEMPO',
    maxRank: 2, costs: [44, 96], color: '#A1A8B8', glyph: 'dash', cx: 52, cy: -396,
    touches: ['master_plate', 'ink_collateral', 'dossier_yield', 'proofreader'],
    poly: [[0, -360], [38, -322], [84, -396], [28, -432]],
    desc: (rank) => `At S/CROWN Style Rank, Phase Dash cooldown drops -${rank >= 2 ? '15%' : '8%'}.`,
  },
  dossier_yield: {
    id: 'dossier_yield', sector: 'ash', name: 'DOSSIER YIELD', tag: 'RING 4 // DOSSIER',
    maxRank: 2, costs: [42, 92], color: '#A1A8B8', glyph: 'quill', cx: 0, cy: -424,
    touches: ['apex_appraisal', 'style_tempo', 'proofreader', 'crown_edition'],
    poly: [[-28, -432], [0, -360], [28, -432], [0, -472]],
    desc: (rank) => `Each unique enemy type killed (with Dossier unlocked) adds +${rank}% Crown Shards.`,
  },
  proofreader: {
    id: 'proofreader', sector: 'ash', isKeystone: true, keystonePair: ['bone', 'crimson'],
    name: 'PROOFREADER', tag: 'RING 4 KEYSTONE',
    maxRank: 1, costs: [135], color: '#A1A8B8', glyph: 'crown', cx: 0, cy: -504,
    touches: ['flawless_streak', 'opening_flourish', 'apex_appraisal', 'style_tempo', 'dossier_yield', 'crown_edition'],
    poly: [[0, -540], [36, -504], [0, -468], [-36, -504]],
    desc: () => 'Clearing a room at CROWN Style guarantees next Mutation Door offers an UPGRADE or SYNERGY.',
  },

  // === OUTER CANYON BRIDGES (#91-#95 — Dual-Sector Ring 4 Keystones) ===
  blood_temper: {
    id: 'blood_temper', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['bone', 'crimson'],
    requiresBoth: ['double_guard', 'vex_cutter'],
    name: 'BLOOD TEMPER', tag: 'OUTER CANYON // VESSEL ↔ FURY',
    maxRank: 1, costs: [140], color: '#E63946', glyph: 'spark', cx: -260, cy: -346,
    touches: ['double_guard', 'vex_cutter'],
    poly: [[-260, -384], [-222, -346], [-260, -308], [-298, -346]],
    desc: () => 'When a Gilded Guard shatters, Parry Chain jumps straight to x3 (Shield Break).',
  },
  rift_forge: {
    id: 'rift_forge', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['crimson', 'fate'],
    requiresBoth: ['surge_carry', 'slit_velocity'],
    name: 'RIFT FORGE', tag: 'OUTER CANYON // FURY ↔ FATE',
    maxRank: 1, costs: [145], color: '#38BDF8', glyph: 'bolt', cx: 416, cy: 118,
    touches: ['surge_carry', 'slit_velocity'],
    poly: [[416, 82], [452, 118], [416, 154], [380, 118]],
    desc: () => 'Slit kills add +5% Lv.2/Lv.3 Draft upgrade odds for the rest of the Act (stacks 5x).',
  },
  black_ledger: {
    id: 'black_ledger', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['cyan', 'ochre'],
    requiresBoth: ['decree_gamble', 'market_guard'],
    name: 'BLACK LEDGER', tag: 'OUTER CANYON // FATE ↔ COIN',
    maxRank: 1, costs: [145], color: '#F5B841', glyph: 'coins', cx: 0, cy: 368,
    touches: ['decree_gamble', 'market_guard'],
    poly: [[0, 330], [38, 368], [0, 406], [-38, 368]],
    desc: () => 'Every Draft Reroll spent permanently cuts Black Market prices -5% this Act (cap -25%).',
  },
  crown_mint: {
    id: 'crown_mint', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['ochre', 'ash'],
    requiresBoth: ['boss_jackpot', 'vault_dividend'],
    name: 'CROWN MINT', tag: 'OUTER CANYON // COIN ↔ CRAFT',
    maxRank: 1, costs: [150], color: '#F5B841', glyph: 'crown', cx: -416, cy: 118,
    touches: ['boss_jackpot', 'vault_dividend'],
    poly: [[-416, 82], [-380, 118], [-416, 154], [-452, 118]],
    desc: () => 'Beating a Boss at S or CROWN Style doubles its Ink Shards & adds +25 Crown Shards.',
  },
  still_water: {
    id: 'still_water', sector: 'bridge', isKeystone: true, isCanyonBridge: true,
    keystonePair: ['ash', 'bone'],
    requiresBoth: ['ash_recovery', 'flawless_streak'],
    name: 'STILL WATER', tag: 'OUTER CANYON // CRAFT ↔ VESSEL',
    maxRank: 1, costs: [140], color: '#F4F4F0', glyph: 'shield_grace', cx: 260, cy: -346,
    touches: ['ash_recovery', 'flawless_streak'],
    poly: [[260, -384], [298, -346], [260, -308], [222, -346]],
    desc: () => 'Shrine Doors freeze Style decay & grant +1 Gilded Guard if entered at A-Rank+.',
  },

  // === OUTER RIM CAPSTONES (#96-#100 — Ring 5 Monolith Anchors) ===
  obsidian_binding: {
    id: 'obsidian_binding', sector: 'bone', isKeystone: true,
    name: 'OBSIDIAN BINDING', tag: 'RING 5 CAPSTONE // VESSEL',
    maxRank: 1, costs: [220], color: '#F4F4F0', glyph: 'shield_grace', cx: -446, cy: -42,
    touches: ['beam_dampener', 'crucible_ward', 'second_binding'],
    poly: [[-412, -148], [-482, -96], [-476, 18], [-392, -16], [-396, -74]],
    desc: () => 'Boss Sanctum (R10/R20) restores +1 HP (or +1 Guard if full) & adds +1 Boss Draft choice.',
  },
  eternal_rally: {
    id: 'eternal_rally', sector: 'crimson', isKeystone: true,
    name: 'ETERNAL RALLY', tag: 'RING 5 CAPSTONE // FURY',
    maxRank: 1, costs: [220], color: '#E63946', glyph: 'spark', cx: 446, cy: -42,
    touches: ['slit_velocity', 'prism_focus', 'redline_cap'],
    poly: [[412, -148], [396, -74], [392, -16], [476, 18], [482, -96]],
    desc: () => 'At x5+ Parry Chain, Parrying fires a crimson shock-arc that clears orbs & cracks shields.',
  },
  master_edition: {
    id: 'master_edition', sector: 'cyan', isKeystone: true,
    name: 'MASTER EDITION', tag: 'RING 5 CAPSTONE // FATE',
    maxRank: 1, costs: [240], color: '#38BDF8', glyph: 'crown', cx: 196, cy: 404,
    touches: ['deep_vault', 'early_forge', 'sanctum_reroll', 'fated_duo'],
    poly: [[128, 408], [166, 376], [250, 358], [268, 434], [154, 452]],
    desc: () => 'Head Start opens a 3-card Draft & 1 Mutation per run can forge to LV.4 // MASTERWORK.',
  },
  open_vault: {
    id: 'open_vault', sector: 'ochre', isKeystone: true,
    name: 'OPEN VAULT', tag: 'RING 5 CAPSTONE // COIN',
    maxRank: 1, costs: [230], color: '#F5B841', glyph: 'shard', cx: -196, cy: 404,
    touches: ['compound_ink', 'vault_dividend', 'mint_press', 'guild_charter'],
    poly: [[-250, 358], [-166, 376], [-128, 408], [-154, 452], [-268, 434]],
    desc: () => 'Once per Act, one random Black Market pedestal spawns ON THE HOUSE (0◆).',
  },
  crown_edition: {
    id: 'crown_edition', sector: 'ash', isKeystone: true,
    name: 'CROWN EDITION', tag: 'RING 5 CAPSTONE // CRAFT',
    maxRank: 1, costs: [260], color: '#F5B841', glyph: 'crown', cx: 0, cy: -584,
    touches: ['dossier_yield', 'proofreader'],
    poly: [[0, -636], [56, -578], [36, -540], [-36, -540], [-56, -578]],
    desc: () => 'Grants permanent +20% Crown Shards & unlocks MONOLITH GOLD Print Palette on R20 clear.',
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
  touches: ['vitality', 'hair_trigger', 'loaded_dice', 'blood_dividend', 'style_poise', 'magnet_core'],
};

const STYLE_SHARD_BONUS = { C: 0, B: 3, A: 7, S: 12, CROWN: 20 };

export function computeCrownShardReward({
  roomsCleared = 0,
  peakRank = 'C',
  bossClearsThisRun = 0,
  isVictory = false,
  crownShardMult = 1.0,
  decreeCount = 0,
  cleanProofMult = 0,
  synergyCount = 0,
  archivalMult = 0,
  flatBossBonus = 0,
  unspentInkShards = 0,
  carryoverRatio = 0,
} = {}) {
  const safeRooms = Math.max(0, Math.floor(Number.isFinite(roomsCleared) ? roomsCleared : 0));
  const safeBosses = Math.max(0, Math.floor(Number.isFinite(bossClearsThisRun) ? bossClearsThisRun : 0));
  const styleBonus = STYLE_SHARD_BONUS[String(peakRank || 'C').toUpperCase()] || 0;
  const totalMult = (Number.isFinite(crownShardMult) ? crownShardMult : 1)
    * (1 + decreeCount * cleanProofMult + synergyCount * archivalMult);
  const bossFlat = safeBosses * (Number.isFinite(flatBossBonus) ? flatBossBonus : 0);
  const purseBonus = carryoverRatio > 0 ? Math.floor(Math.max(0, unspentInkShards) / carryoverRatio) : 0;
  const raw = (safeRooms * 3 + styleBonus + safeBosses * 18 + (isVictory ? 10 : 0)) * totalMult + bossFlat + purseBonus;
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
          const v = Math.floor(Number(parsed.ranks[id]) || 0);
          ranks[id] = Math.max(0, Math.min(maxR, v));
        }
      }
      return {
        crownShards: Math.max(0, Math.floor(Number(parsed.crownShards) || 0)),
        enabled: true,
        ranks,
      };
    } catch {
      return def;
    }
  }

  function save() {
    try {
      localStorage.setItem(ALTAR_KEY, JSON.stringify(state));
    } catch { /* guard */ }
  }

  function getRank(id) {
    if (id === 'crown_plate') return 1;
    return state.ranks[id] || 0;
  }

  function isUnlockable(id) {
    const def = ALTAR_UPGRADES[id];
    if (!def) return false;
    if (getRank(id) > 0) return true;
    if (Array.isArray(def.requiresBoth) && def.requiresBoth.length === 2) {
      return getRank(def.requiresBoth[0]) > 0 && getRank(def.requiresBoth[1]) > 0;
    }
    return (def.touches || []).some((adjId) => getRank(adjId) > 0);
  }

  function getNextCost(id) {
    const def = ALTAR_UPGRADES[id];
    if (!def) return null;
    const rank = getRank(id);
    if (rank >= def.maxRank) return null;
    return def.costs[rank];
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

  function refundTree() {
    let refunded = 0;
    for (const id of ALTAR_ORDER) {
      const def = ALTAR_UPGRADES[id];
      const rank = state.ranks[id] || 0;
      for (let r = 0; r < rank; r++) refunded += def.costs[r] || 0;
      state.ranks[id] = 0;
    }
    state.crownShards += refunded;
    state.enabled = true;
    save();
    return { refunded, crownShards: state.crownShards };
  }

  function getActiveBonuses(isDaily = false) {
    if (!state.enabled || isDaily) {
      return {
        enabled: false,
        extraMaxHp: 0, startingGuard: 0, invulnBonusSec: 0, dashCdMult: 1.0, parryMultBonus: 1.0,
        startCombo: 0, extraRerolls: 0, headStartMutations: 0, flawlessBonusShards: 0,
        shardMult: 1.0, startingInkShards: 0, vipMarket: false, shardMagnetMult: 1.0,
        styleDecayMult: 1.0, crownShardMult: 1.0, scoreMultBonus: 1.0,
        dryInkRank: 0, shrineWardRank: 0, shatterBufferRadius: 0, marrowReserveRank: 0,
        dampedFuseGrace: 0, stubbornClay: false, yankSpeedMult: 1.0,
        kegRadiusMult: 1.0, kegKillExtraShard: 0, chainAnchorRooms: 0,
        prismCdMult: 1.0, dashKillRefund: 0, riftMomentum: false,
        synergySightBoost: 0, vaultCompassRank: 0, cleanProofMult: 0,
        splitDeckRank: 0, act2TemperBoost: 0, pressProof: false,
        hagglerDiscount: 0, styleDividendRank: 0, bountyLedgerMult: 1.0,
        extraMarketBells: 0, carryoverRatio: 0, blackInkCredit: false,
        trickStyleMult: 1.0, warmInkPct: 0, flatBossCrownShards: 0,
        precisionTaxRank: 0, archivalInkMult: 0, masterPlate: false,
        counterweight: false, overclockedVault: false, contrabandPass: false,
        gildedStyle: false, coldPoise: false,
        tourniquetRank: 0, pillarCoverRank: 0, beamDampenerSec: 0, cleanseSealCount: 0,
        crucibleWardSec: 0, maxGildedGuards: 1, doubleGuardBossBonus: false, ashRecoverySec: 0,
        secondBinding: false, hairlineBreakRank: 0, roninFocusRank: 0, slitVelocityPct: 0,
        chainIgnitionRadius: 0, prismFocusPct: 0, surgeCarryStacks: 0, vexCutterRefund: 0,
        redlineCap: false, tripleSightChance: 0, banishCharges: 0, crownAffinityBoost: 0,
        decreeGambleBonus: 0, deepVaultChance: 0, earlyForgeBoost: 0, sanctumRerolls: 0,
        fatedDuo: false, shardPullRank: 0, bossJackpotShards: 0, compoundInkRank: 0,
        tradeInRank: 0, marketGuardRank: 0, vaultDividendRank: 0, mintPressShards: 0,
        guildCharter: false, flawlessStreakRank: 0, openingFlourishPct: 0, inkCollateralRank: 0,
        loopLedgerMult: 0, apexAppraisalShards: 0, styleTempoRank: 0, dossierYieldPct: 0,
        proofreader: false, bloodTemper: false, riftForge: false, blackLedger: false,
        crownMint: false, stillWater: false, obsidianBinding: false, eternalRally: false,
        masterEdition: false, openVault: false, crownEdition: false,
      };
    }

    const r = (id) => getRank(id);
    const hasCrownEd = r('crown_edition') > 0;
    return {
      enabled: true,
      extraMaxHp: r('vitality'),
      startingGuard: r('gilded_aegis') > 0 ? 1 : 0,
      invulnBonusSec: r('second_wind') * 0.25,
      dashCdMult: r('hair_trigger') >= 2 ? 0.78 : (r('hair_trigger') === 1 ? 0.88 : 1.0),
      parryMultBonus: 1 + r('executioners_edge') * 0.08,
      startCombo: r('combo_ignition') > 0 ? 1 : 0,
      extraRerolls: r('loaded_dice'),
      headStartMutations: r('head_start') > 0 ? 1 : 0,
      flawlessBonusShards: r('shrine_compass') > 0 ? 3 : 0,
      shardMult: 1 + r('blood_dividend') * 0.25,
      startingInkShards: r('pocket_mint') * 10,
      vipMarket: r('vip_market') > 0,
      shardMagnetMult: 1 + r('magnet_core') * 0.5,
      styleDecayMult: r('style_poise') >= 2 ? 0.6 : (r('style_poise') === 1 ? 0.8 : 1.0),
      crownShardMult: (r('crown_keystone') > 0 ? 1.15 : 1.0) * (hasCrownEd ? 1.20 : 1.0),
      scoreMultBonus: r('crown_keystone') > 0 ? 1.10 : 1.0,
      dryInkRank: r('dry_ink'),
      shrineWardRank: r('shrine_ward'),
      shatterBufferRadius: r('shatter_buffer') >= 2 ? 160 : (r('shatter_buffer') === 1 ? 110 : 0),
      marrowReserveRank: r('marrow_reserve'),
      dampedFuseGrace: r('damped_fuse') * 0.35,
      stubbornClay: r('stubborn_clay') > 0,
      yankSpeedMult: r('quick_recall') >= 2 ? 1.35 : (r('quick_recall') === 1 ? 1.18 : 1.0),
      kegRadiusMult: 1 + r('kindled_kegs') * 0.12,
      kegKillExtraShard: r('kindled_kegs') > 0 ? 1 : 0,
      chainAnchorRooms: r('chain_anchor'),
      prismCdMult: r('prism_polish') >= 2 ? 0.62 : (r('prism_polish') === 1 ? 0.80 : 1.0),
      dashKillRefund: r('executioners_step') * 0.15,
      riftMomentum: r('rift_momentum') > 0,
      synergySightBoost: r('synergy_sight') * 0.15,
      vaultCompassRank: r('vault_compass'),
      cleanProofMult: r('clean_proof') >= 2 ? 0.25 : (r('clean_proof') === 1 ? 0.12 : 0),
      splitDeckRank: r('split_deck'),
      act2TemperBoost: r('act2_temper') * 0.20,
      pressProof: r('press_proof') > 0,
      hagglerDiscount: r('haggler_stamp') >= 2 ? 0.15 : (r('haggler_stamp') === 1 ? 0.08 : 0),
      styleDividendRank: r('style_dividend'),
      bountyLedgerMult: 1 + r('bounty_ledger') * 0.25,
      extraMarketBells: r('bell_clapper'),
      carryoverRatio: r('carryover_purse') >= 2 ? 6 : (r('carryover_purse') === 1 ? 10 : 0),
      blackInkCredit: r('black_ink_credit') > 0,
      trickStyleMult: 1 + r('trick_ledger') * 0.20,
      warmInkPct: r('warm_ink') * 0.15,
      flatBossCrownShards: r('boss_appraisal') * 15,
      precisionTaxRank: r('precision_tax'),
      archivalInkMult: r('archival_ink') * 0.08,
      masterPlate: r('master_plate') > 0,
      counterweight: r('counterweight') > 0,
      overclockedVault: r('overclocked_vault') > 0,
      contrabandPass: r('contraband_pass') > 0,
      gildedStyle: r('gilded_style') > 0,
      coldPoise: r('cold_poise') > 0,
      tourniquetRank: r('tourniquet'),
      pillarCoverRank: r('pillar_cover'),
      beamDampenerSec: r('beam_dampener') * 0.10,
      cleanseSealCount: r('cleanse_seal'),
      crucibleWardSec: r('crucible_ward') * 0.25,
      maxGildedGuards: r('double_guard') >= 1 ? 2 : 1,
      doubleGuardBossBonus: r('double_guard') >= 2,
      ashRecoverySec: r('ash_recovery') >= 2 ? 3.5 : (r('ash_recovery') === 1 ? 2.0 : 0),
      secondBinding: r('second_binding') > 0,
      hairlineBreakRank: r('hairline_break'),
      roninFocusRank: r('ronin_focus'),
      slitVelocityPct: r('slit_velocity') * 0.08,
      chainIgnitionRadius: r('chain_ignition') >= 2 ? 250 : (r('chain_ignition') === 1 ? 170 : 0),
      prismFocusPct: r('prism_focus') * 0.5,
      surgeCarryStacks: r('surge_carry'),
      vexCutterRefund: r('vex_cutter') >= 2 ? 0.55 : (r('vex_cutter') === 1 ? 0.30 : 0),
      redlineCap: r('redline_cap') > 0,
      tripleSightChance: r('triple_sight') * 0.15,
      banishCharges: r('banish_stamp'),
      crownAffinityBoost: r('crown_affinity') * 0.15,
      decreeGambleBonus: r('decree_gamble') * 20,
      deepVaultChance: r('deep_vault') * 0.25,
      earlyForgeBoost: r('early_forge') * 0.15,
      sanctumRerolls: r('sanctum_reroll'),
      fatedDuo: r('fated_duo') > 0,
      shardPullRank: r('shard_pull'),
      bossJackpotShards: r('boss_jackpot') * 25,
      compoundInkRank: r('compound_ink'),
      tradeInRank: r('trade_in_pedestal'),
      marketGuardRank: r('market_guard'),
      vaultDividendRank: r('vault_dividend'),
      mintPressShards: r('mint_press') * 2,
      guildCharter: r('guild_charter') > 0,
      flawlessStreakRank: r('flawless_streak'),
      openingFlourishPct: r('opening_flourish') >= 2 ? 0.35 : (r('opening_flourish') === 1 ? 0.20 : 0),
      inkCollateralRank: r('ink_collateral'),
      loopLedgerMult: r('loop_ledger') * 0.25,
      apexAppraisalShards: r('apex_appraisal') * 2,
      styleTempoRank: r('style_tempo'),
      dossierYieldPct: r('dossier_yield') * 0.01,
      proofreader: r('proofreader') > 0,
      bloodTemper: r('blood_temper') > 0,
      riftForge: r('rift_forge') > 0,
      blackLedger: r('black_ledger') > 0,
      crownMint: r('crown_mint') > 0,
      stillWater: r('still_water') > 0,
      obsidianBinding: r('obsidian_binding') > 0,
      eternalRally: r('eternal_rally') > 0,
      masterEdition: r('master_edition') > 0,
      openVault: r('open_vault') > 0,
      crownEdition: hasCrownEd,
    };
  }

  function resetAltar() {
    state = createDefaultAltarState();
    save();
  }

  return {
    getAltarState: () => ({ crownShards: state.crownShards, enabled: state.enabled, ranks: { ...state.ranks } }),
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
