import { FAMILIES, getFamilyCounts, getOwnedFamiliesSet, getActiveResonances } from './families.js';
import { getActiveSynergies, checkNewSynergies } from './synergies.js';

const FAMILY_ICONS = {
  STILLNESS: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F4F4F0" stroke-width="2"><circle cx="12" cy="12" r="7"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/></svg>',
  IGNITION: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#FB7185" stroke-width="2"><polygon points="12,3 20,19 12,15 4,19"/></svg>',
  RICOCHET: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#38BDF8" stroke-width="2"><polyline points="4,18 12,4 20,18"/><line x1="4" y1="20" x2="20" y2="20"/></svg>',
  CARNAGE: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F5B841" stroke-width="2"><polygon points="12,2 15,9 22,12 15,15 12,22 9,15 2,12 9,9"/></svg>',
  CLASH: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#E63946" stroke-width="2"><circle cx="12" cy="12" r="8"/><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>',
};

function makeMut({ id, name, family, rarity = 'COMMON', hookTag = 'PASSIVE', desc, levelDescs, hooks = {} }) {
  const fam = FAMILIES[family] || FAMILIES.STILLNESS;
  return {
    id,
    name,
    family,
    rarity,
    hookTag,
    color: fam.color,
    desc,
    levelDescs: levelDescs || [desc, `LV.2: Enhanced ${name}.`, `LV.3: Peak ${name}.`],
    iconSvg: FAMILY_ICONS[family] || FAMILY_ICONS.STILLNESS,
    hooks,
  };
}

export const MUTATIONS = [
  // ==========================================================
  // FAMILY I: STILLNESS (Triggers WHILE HOLDING Slow-Mo)
  // ==========================================================
  makeMut({
    id: 'sightline_brand',
    name: 'SIGHTLINE BRAND',
    family: 'STILLNESS',
    rarity: 'RARE',
    hookTag: 'WHILE HOLDING',
    desc: 'Enemies your dotted trajectory touches get branded crimson—taking 2x damage & bursting 3 Shards.',
    levelDescs: [
      'LV.1: Branded foes burst +3 Shards when sliced.',
      'LV.2: Branded foes slow 35% & burst +4 Shards.',
      'LV.3: Branded foes shatter shields on impact.',
    ],
  }),
  makeMut({
    id: 'gravity_aim',
    name: 'GRAVITY AIM',
    family: 'STILLNESS',
    rarity: 'RARE',
    hookTag: 'WHILE HOLDING',
    desc: 'Holding Slow-Mo gently drags nearby enemies straight onto your dotted launch line.',
    levelDescs: [
      'LV.1: Pulls foes within 120px toward your aim line.',
      'LV.2: Pull radius 170px & 1.5x pull strength.',
      'LV.3: Pull radius 220px & draws mageOrbs off-target.',
    ],
  }),
  makeMut({
    id: 'static_coil',
    name: 'STATIC COIL',
    family: 'STILLNESS',
    rarity: 'COMMON',
    hookTag: 'WHILE HOLDING',
    desc: 'Every 0.25s held charges static—releasing blasts a lightning ring around your launch point.',
    levelDescs: [
      'LV.1: Blasts 95px lightning ring on release.',
      'LV.2: 135px ring + zaps 1 nearby enemy.',
      'LV.3: 175px ring + zaps up to 3 enemies.',
    ],
  }),
  makeMut({
    id: 'breath_pulse',
    name: 'BREATH PULSE',
    family: 'STILLNESS',
    rarity: 'COMMON',
    hookTag: 'WHILE HOLDING',
    desc: 'Holding emits a rhythmic shock-ring on every heartbeat that shoves Husks & cracks mageOrbs.',
    levelDescs: [
      'LV.1: Emits 110px pulse every 0.45s held.',
      'LV.2: 145px pulse every 0.35s held.',
      'LV.3: 180px pulse that stuns enemies briefly.',
    ],
  }),
  makeMut({
    id: 'hollow_decoy',
    name: 'HOLLOW DECOY',
    family: 'STILLNESS',
    rarity: 'COMMON',
    hookTag: 'ON LAUNCH',
    desc: 'Releasing leaves an ink shell standing where you aimed (1.5s) that baits aim & detonates on hit.',
    levelDescs: [
      'LV.1: Leaves an explosive ink decoy (75px blast).',
      'LV.2: 105px blast & clears mageOrbs.',
      'LV.3: Decoy sprays 4 glass splinters on pop.',
    ],
  }),
  makeMut({
    id: 'vampire_lungs',
    name: 'VAMPIRE LUNGS',
    family: 'STILLNESS',
    rarity: 'OVERPRINT',
    hookTag: 'WHILE HOLDING',
    desc: 'Holding Slow-Mo within 150px of an enemy siphons their momentum, halting Breath Ring decay.',
    levelDescs: [
      'LV.1: Halts Breath decay within 150px of a foe.',
      'LV.2: Radius 210px & slowly refills Breath.',
      'LV.3: Radius 270px & chips close foes.',
    ],
  }),

  // ==========================================================
  // FAMILY II: IGNITION (Triggers ON LAUNCH & MID-FLIGHT)
  // ==========================================================
  makeMut({
    id: 'cinder_wake',
    name: 'CINDER WAKE',
    family: 'IGNITION',
    rarity: 'RARE',
    hookTag: 'ON LAUNCH',
    desc: 'Your flight path burns as a live crimson ribbon (2.5s) that melts walk-ins & lights Kegs.',
    levelDescs: [
      'LV.1: Drops burning ember nodes along launch path.',
      'LV.2: Wider 75px ember blast radius.',
      'LV.3: Embers last 3.5s & strip Bastion shields.',
    ],
  }),
  makeMut({
    id: 'recoil_shotgun',
    name: 'RECOIL SHOTGUN',
    family: 'IGNITION',
    rarity: 'COMMON',
    hookTag: 'ON LAUNCH',
    desc: 'Every launch blasts a 5-shard bone shotgun cone directly behind you into trailing foes.',
    levelDescs: [
      'LV.1: Fires 5 rear bone shards on launch.',
      'LV.2: Fires 7 rear bone shards.',
      'LV.3: Shards bounce once off walls.',
    ],
  }),
  makeMut({
    id: 'sonic_break',
    name: 'SONIC BREAK',
    family: 'IGNITION',
    rarity: 'COMMON',
    hookTag: 'ON LAUNCH',
    desc: 'The first 130px of every launch releases a tight pressure cone that wall-slams heavies.',
    levelDescs: [
      'LV.1: 110px launch shockwave shoves & stuns.',
      'LV.2: 145px shockwave strips Bastion shields.',
      'LV.3: 180px shockwave kills Husks & cracks orbs.',
    ],
  }),
  makeMut({
    id: 'razor_orbit',
    name: 'RAZOR ORBIT',
    family: 'IGNITION',
    rarity: 'RARE',
    hookTag: 'MID-FLIGHT',
    desc: 'While HOT, 2-5 spinning ink blades orbit your body—wider and faster at higher Chain Velocity.',
    levelDescs: [
      'LV.1: 2 orbiting ink blades while HOT.',
      'LV.2: 3 orbiting ink blades.',
      'LV.3: 5 orbiting blades that slice mageOrbs.',
    ],
  }),
  makeMut({
    id: 'slipstream_yank',
    name: 'SLIPSTREAM YANK',
    family: 'IGNITION',
    rarity: 'COMMON',
    hookTag: 'MID-FLIGHT',
    desc: 'Rocketing past enemies within 75px violently sucks them inward behind your tail.',
    levelDescs: [
      'LV.1: Pulls foes within 75px into your wake.',
      'LV.2: Pull radius 110px.',
      'LV.3: Pulls within 140px & stuns 0.4s.',
    ],
  }),
  makeMut({
    id: 'snap_cut',
    name: 'SNAP-CUT',
    family: 'IGNITION',
    rarity: 'OVERPRINT',
    hookTag: 'ON LAUNCH',
    desc: 'Releasing under 0.18s triggers a Snap-Launch: +35% speed, crimson afterimage, pierces shields.',
    levelDescs: [
      'LV.1: Quick <0.18s release = +35% speed & shield pierce.',
      'LV.2: Window widens to <0.26s & +45% speed.',
      'LV.3: Snap-Launch refunds 25% Breath Ring.',
    ],
  }),

  // ==========================================================
  // FAMILY III: RICOCHET (Triggers ON WALL BOUNCE & SLITS)
  // ==========================================================
  makeMut({
    id: 'tesla_cage',
    name: 'TESLA CAGE',
    family: 'RICOCHET',
    rarity: 'OVERPRINT',
    hookTag: 'ON BOUNCE',
    desc: 'Your last 3 wall-bounce points stay linked by cyan lightning wires—closing the triangle vaporizes inside.',
    levelDescs: [
      'LV.1: 3 bounces close a lethal cyan lightning triangle.',
      'LV.2: Wires also zap enemies touching any edge.',
      'LV.3: Triangle explosion refills +40% Breath Ring.',
    ],
  }),
  makeMut({
    id: 'wall_crater',
    name: 'WALL CRATER',
    family: 'RICOCHET',
    rarity: 'COMMON',
    hookTag: 'ON BOUNCE',
    desc: 'Every wall bounce triggers a tight cinder explosion straight off the wall face.',
    levelDescs: [
      'LV.1: 70px explosion off every wall bounce.',
      'LV.2: 95px explosion that strips shields.',
      'LV.3: 120px explosion & ignites nearby Kegs.',
    ],
  }),
  makeMut({
    id: 'glass_bank',
    name: 'GLASS BANK',
    family: 'RICOCHET',
    rarity: 'COMMON',
    hookTag: 'ON BOUNCE',
    desc: 'Every wall bounce sprays 3-6 bouncing razor glass splinters back into the room.',
    levelDescs: [
      'LV.1: Sprays 3 razor glass splinters.',
      'LV.2: Sprays 4 razor glass splinters.',
      'LV.3: Sprays 6 piercing glass splinters.',
    ],
  }),
  makeMut({
    id: 'pinball_ramp',
    name: 'PINBALL RAMP',
    family: 'RICOCHET',
    rarity: 'COMMON',
    hookTag: 'ON BOUNCE',
    desc: 'Each consecutive bounce in one flight increases your speed & cutting hitbox by +15%.',
    levelDescs: [
      'LV.1: +15% speed & radius per bounce.',
      'LV.2: +22% speed & radius per bounce.',
      'LV.3: +30% speed & automatically pierces shields at 2+ bounces.',
    ],
  }),
  makeMut({
    id: 'mirror_split',
    name: 'MIRROR SPLIT',
    family: 'RICOCHET',
    rarity: 'RARE',
    hookTag: 'ON BOUNCE',
    desc: 'Every 2nd wall bounce splits off a Phantom Clone of you flying along the mirrored angle.',
    levelDescs: [
      'LV.1: Every 2nd bounce spawns 1 Phantom Clone.',
      'LV.2: Every bounce spawns 1 Phantom Clone.',
      'LV.3: Spawns 2 fanned Phantom Clones.',
    ],
  }),
  makeMut({
    id: 'rift_beam',
    name: 'RIFT BEAM',
    family: 'RICOCHET',
    rarity: 'RARE',
    hookTag: 'ON SLIT',
    desc: 'Exiting a Wall-Warp Slit fires a full-room cyan piercing laser straight down your exit vector.',
    levelDescs: [
      'LV.1: Slit exits fire a full-room piercing cyan rail.',
      'LV.2: Also triggers on every 3rd wall bounce.',
      'LV.3: Rail refills +25% Breath per kill.',
    ],
  }),

  // ==========================================================
  // FAMILY IV: CARNAGE (Triggers ON PIERCE, WALL-SLAM & KILL)
  // ==========================================================
  makeMut({
    id: 'corpse_keg',
    name: 'CORPSE KEG',
    family: 'CARNAGE',
    rarity: 'RARE',
    hookTag: 'ON KILL',
    desc: 'Enemies you slice through convert into live Crimson Kegs on a 0.4s fuse.',
    levelDescs: [
      'LV.1: Kills spawn a live Crimson Keg (0.4s fuse).',
      'LV.2: +25% Keg blast radius.',
      'LV.3: Corpse Kegs chain-detonate adjacent Kegs.',
    ],
  }),
  makeMut({
    id: 'predator_bend',
    name: 'PREDATOR BEND',
    family: 'CARNAGE',
    rarity: 'COMMON',
    hookTag: 'ON KILL',
    desc: 'Killing an enemy mid-flight bends your remaining trajectory toward the closest survivor.',
    levelDescs: [
      'LV.1: Curves mid-flight toward nearest foe (<240px).',
      'LV.2: Homing range 360px.',
      'LV.3: Arena-wide snap bend + +10% speed.',
    ],
  }),
  makeMut({
    id: 'sawblade_loot',
    name: 'SAWBLADE LOOT',
    family: 'CARNAGE',
    rarity: 'RARE',
    hookTag: 'WHILE HOLDING',
    desc: 'Floor Ink Shards rip straight toward you when holding Slow-Mo, slicing enemies in their path.',
    levelDescs: [
      'LV.1: Holding pulls Shards as lethal sawblades.',
      'LV.2: Sawblade slice radius +40%.',
      'LV.3: Sawblade kills drop +1 extra Shard.',
    ],
  }),
  makeMut({
    id: 'domino_punt',
    name: 'DOMINO PUNT',
    family: 'CARNAGE',
    rarity: 'COMMON',
    hookTag: 'ON KILL',
    desc: 'Enemies killed while HOT rocket forward like bowling balls, smashing anyone behind them.',
    levelDescs: [
      'LV.1: HOT kills blast a kinetic wave forward.',
      'LV.2: Wave pierces & wall-slams survivors.',
      'LV.3: Wall-slams trigger a 90px shockwave.',
    ],
  }),
  makeMut({
    id: 'rib_splinters',
    name: 'RIB SPLINTERS',
    family: 'CARNAGE',
    rarity: 'COMMON',
    hookTag: 'ON KILL',
    desc: 'Piercing an enemy fires 2 perpendicular bone needles straight out their flanks.',
    levelDescs: [
      'LV.1: Kills fire 2 perpendicular bone needles.',
      'LV.2: Fires 4 bone needles.',
      'LV.3: Needles pierce shields & bounce once.',
    ],
  }),
  makeMut({
    id: 'blood_velocity',
    name: 'BLOOD VELOCITY',
    family: 'CARNAGE',
    rarity: 'OVERPRINT',
    hookTag: 'ON KILL',
    desc: 'Every kill boosts your current launch speed +18% instead of letting friction slow you down.',
    levelDescs: [
      'LV.1: +18% flight speed per kill.',
      'LV.2: +26% flight speed & +1 Chain Velocity.',
      'LV.3: +35% speed & refreshes HOT timer fully.',
    ],
  }),

  // ==========================================================
  // FAMILY V: CLASH (Triggers ON HEAD-ON CLASH)
  // ==========================================================
  makeMut({
    id: 'railgun_rebound',
    name: 'RAILGUN REBOUND',
    family: 'CLASH',
    rarity: 'OVERPRINT',
    hookTag: 'ON CLASH',
    desc: 'After a Head-On Clash, your next launch becomes an instant hitscan lightning rail to the far wall.',
    levelDescs: [
      'LV.1: Next launch fires an instant piercing rail.',
      'LV.2: Also triggers a 130px nova at the wall.',
      'LV.3: Charges 2 consecutive Railgun launches.',
    ],
  }),
  makeMut({
    id: 'orb_hijack',
    name: 'ORB HIJACK',
    family: 'CLASH',
    rarity: 'RARE',
    hookTag: 'ON CLASH',
    desc: 'Every Clash converts every enemy orb on screen into homing cyan darts aimed back at casters.',
    levelDescs: [
      'LV.1: Converts all orbs into counter-darts.',
      'LV.2: Counter-darts also pierce shields.',
      'LV.3: Fires 2 bonus darts if no orbs were active.',
    ],
  }),
  makeMut({
    id: 'shockwave_crush',
    name: 'SHOCKWAVE CRUSH',
    family: 'CLASH',
    rarity: 'COMMON',
    hookTag: 'ON CLASH',
    desc: 'Clashing blasts every enemy within 230px violently backward into walls for Wall-Slam Crits.',
    levelDescs: [
      'LV.1: 230px radial knockback blast.',
      'LV.2: 310px blast strips Bastion shields.',
      'LV.3: Blast kills Husks & stuns heavies 1.0s.',
    ],
  }),
  makeMut({
    id: 'stopped_heart',
    name: 'STOPPED HEART',
    family: 'CLASH',
    rarity: 'RARE',
    hookTag: 'ON CLASH',
    desc: 'Clashing freezes every enemy solid in bone-white ink for 1.2s while Breath Ring stays free.',
    levelDescs: [
      'LV.1: Freezes all enemies for 1.2s on Clash.',
      'LV.2: Freezes for 1.8s.',
      'LV.3: Freezes for 2.2s & marks frozen foes 2x damage.',
    ],
  }),
  makeMut({
    id: 'twin_echo',
    name: 'TWIN ECHO',
    family: 'CLASH',
    rarity: 'COMMON',
    hookTag: 'ON CLASH',
    desc: 'Clashing spawns 2 hyper-aggressive Phantom Clones that hunt the highest-HP enemy.',
    levelDescs: [
      'LV.1: Spawns 2 hunting Phantom Clones.',
      'LV.2: Spawns 3 hunting Phantom Clones.',
      'LV.3: Clones pierce & survive 2 bounces.',
    ],
  }),
  makeMut({
    id: 'siphoned_pulse',
    name: 'SIPHONED PULSE',
    family: 'CLASH',
    rarity: 'COMMON',
    hookTag: 'ON CLASH',
    desc: 'Every 3rd Clash restores +1 missing HP (or 1 Bone Guard if full)—sending a tremor below.',
    levelDescs: [
      'LV.1: Restores +1 HP (or Guard) every 3 Clashes.',
      'LV.2: Triggers every 2 Clashes.',
      'LV.3: Triggers every 2 Clashes & pops +5 Shards.',
    ],
  }),
];

export const MUTATION_BY_ID = Object.fromEntries(MUTATIONS.map((m) => [m.id, m]));

export const OVERDRIVE_BOOSTS = [
  {
    id: '__od_vitality',
    name: 'OVERDRIVE LUNG',
    family: 'STILLNESS',
    rarity: 'RARE',
    hookTag: 'LOOP',
    color: '#F4F4F0',
    desc: '+1 Max HP & full heal for the next loop.',
    iconSvg: FAMILY_ICONS.STILLNESS,
  },
  {
    id: '__od_thrust',
    name: 'OVERDRIVE IGNITION',
    family: 'IGNITION',
    rarity: 'RARE',
    hookTag: 'LOOP',
    color: '#FB7185',
    desc: '+15% Launch Speed permanently.',
    iconSvg: FAMILY_ICONS.IGNITION,
  },
  {
    id: '__od_edge',
    name: 'OVERDRIVE CLASH',
    family: 'CLASH',
    rarity: 'RARE',
    hookTag: 'LOOP',
    color: '#E63946',
    desc: '+15% Clash radius & +2,500 bonus points.',
    iconSvg: FAMILY_ICONS.CLASH,
  },
];

export function getMutationLevelBreakdown(mut) {
  if (!mut) return [];
  const arr = Array.isArray(mut.levelDescs) ? mut.levelDescs : [mut.desc];
  return arr.map((text, idx) => ({ level: idx + 1, text }));
}

export function createMutationManager(hookBus) {
  const mutState = {};
  const ownedIds = [];
  const levels = {};

  function getLevel(id) {
    return levels[id] || 0;
  }

  function hasMutation(id) {
    return ownedIds.includes(id);
  }

  function hasFamilyResonance(family, tier = 2) {
    const counts = getFamilyCounts(ownedIds, MUTATION_BY_ID);
    return (counts[family] || 0) >= tier;
  }

  function getActiveSynergyList() {
    return getActiveSynergies(ownedIds, MUTATION_BY_ID);
  }

  function hasSynergy(synergyId) {
    return getActiveSynergies(ownedIds, MUTATION_BY_ID).some((s) => s.id === synergyId);
  }

  function getLevelDesc(mut, lv) {
    if (!mut) return '';
    if (Array.isArray(mut.levelDescs) && mut.levelDescs[lv - 1]) {
      return mut.levelDescs[lv - 1];
    }
    return mut.desc || '';
  }

  function grantMutation(id, maxAllowedLevel = 3) {
    const mut = MUTATION_BY_ID[id];
    if (!mut) return { newSynergies: [], level: 0, upgraded: false };

    const prevSyns = getActiveSynergies(ownedIds, MUTATION_BY_ID).map((s) => s.id);
    const cap = Math.max(3, Math.min(4, maxAllowedLevel || 3));
    if (ownedIds.includes(id)) {
      const cur = levels[id] || 1;
      if (cur < cap) {
        levels[id] = cur + 1;
        return { newSynergies: [], level: levels[id], upgraded: true };
      }
      return { newSynergies: [], level: cur, upgraded: false };
    }

    ownedIds.push(id);
    levels[id] = 1;
    hookBus.registerMutationHooks(mut);
    const newSynergies = checkNewSynergies(ownedIds, prevSyns, MUTATION_BY_ID);
    return { newSynergies, level: 1, upgraded: false };
  }

  function removeMutation(id) {
    const idx = ownedIds.indexOf(id);
    if (idx === -1) return false;
    ownedIds.splice(idx, 1);
    delete levels[id];
    hookBus.unregisterMutationHooks(id);
    return true;
  }

  function clearAll() {
    ownedIds.length = 0;
    for (const k of Object.keys(levels)) delete levels[k];
    for (const k of Object.keys(mutState)) delete mutState[k];
    hookBus.clearAllMutationHooks();
  }

  function getOwnedList() {
    return ownedIds.map((id) => MUTATION_BY_ID[id]).filter(Boolean);
  }

  function getStatusBadge() {
    const syns = getActiveSynergyList();
    if (syns.length > 0) return `${syns[0].name} (+${ownedIds.length} MUT)`;
    if (ownedIds.length === 0) return 'NO MUTATIONS';
    return ownedIds.map((id) => `${MUTATION_BY_ID[id]?.name || id} L${levels[id] || 1}`).join(' · ');
  }

  function decorateCard(mut) {
    const curLv = levels[mut.id] || 1;
    const nextLevel = hasMutation(mut.id) ? Math.min(4, curLv + 1) : 1;
    return {
      ...mut,
      offerLevel: nextLevel,
      isUpgrade: nextLevel > 1,
      desc: nextLevel === 4 ? `LV.4 // OVERPRINT: Double proc output on ${mut.name}.` : getLevelDesc(mut, nextLevel),
    };
  }

  function pickFrom(pool, available, picked, rngNext) {
    if (!pool || pool.length === 0) return false;
    const chosen = pool[Math.floor(rngNext() * pool.length)];
    picked.push(decorateCard(chosen));
    const idx = available.indexOf(chosen);
    if (idx !== -1) available.splice(idx, 1);
    return true;
  }

  // Smart 3-Slot Draft
  function rollDraftCards(roomNum, rngNext = Math.random, maxCards = 3, excludeIds = [], _loopCount = 1, partnerIds = [], options = {}) {
    const banishedSet = new Set(Array.isArray(options.banishedIds) ? options.banishedIds : []);
    const capLv = options.allowMasterwork ? 4 : 3;
    const allUnowned = MUTATIONS.filter((m) => !hasMutation(m.id) && !banishedSet.has(m.id));
    const upgradeable = MUTATIONS.filter((m) => hasMutation(m.id) && (levels[m.id] || 1) < capLv);
    const fullPool = allUnowned.concat(upgradeable);
    if (fullPool.length === 0) {
      return OVERDRIVE_BOOSTS.slice(0, maxCards);
    }

    const exclSet = new Set(excludeIds);
    const nonExcluded = fullPool.filter((m) => !exclSet.has(m.id));
    const available = (nonExcluded.length >= maxCards ? nonExcluded : fullPool).slice();
    const picked = [];
    const ownedFams = getOwnedFamiliesSet(ownedIds, MUTATION_BY_ID);
    const partnerSet = new Set(Array.isArray(partnerIds) ? partnerIds : []);

    // Slot 1 (Core): Upgrade or same-family card
    if (picked.length < maxCards) {
      if (options.guaranteeUpgrade) {
        pickFrom(available.filter((m) => hasMutation(m.id)), available, picked, rngNext);
      } else {
        const coreChance = Math.min(0.92, 0.65 + (options.upgradeOddsBoost || 0));
        const upgAvail = available.filter((m) => hasMutation(m.id));
        const sameFamAvail = available.filter((m) => !hasMutation(m.id) && ownedFams.has(m.family));
        if (rngNext() < coreChance && (upgAvail.length > 0 || sameFamAvail.length > 0)) {
          const corePool = upgAvail.length > 0 && (sameFamAvail.length === 0 || rngNext() < 0.6) ? upgAvail : sameFamAvail;
          pickFrom(corePool, available, picked, rngNext);
        }
      }
    }

    // Slot 2 (Combo): Pairwise Duo closer
    if (picked.length < maxCards) {
      const pendingPartnerId = ownedIds.length % 2 === 1 ? ownedIds[ownedIds.length - 1] : null;
      const pendingFam = pendingPartnerId ? MUTATION_BY_ID[pendingPartnerId]?.family : null;
      const duoPool = pendingFam
        ? available.filter((m) => !hasMutation(m.id) && m.family !== pendingFam)
        : available.filter((m) => !hasMutation(m.id) && !ownedFams.has(m.family) && ownedFams.size > 0);
      const partnerPool = available.filter((m) => !hasMutation(m.id) && partnerSet.has(m.id));
      if (duoPool.length > 0) pickFrom(duoPool, available, picked, rngNext);
      else if (partnerPool.length > 0) pickFrom(partnerPool, available, picked, rngNext);
    }

    // Slot 3+ (Wildcard): Full 30-card pool with boosted OVERPRINT / RARE odds
    let guard = 0;
    while (picked.length < maxCards && available.length > 0 && ++guard < 64) {
      const highTier = available.filter((m) => m.rarity === 'OVERPRINT' || m.rarity === 'RARE');
      const candidatePool = (highTier.length > 0 && rngNext() < 0.45) ? highTier : available;
      pickFrom(candidatePool, available, picked, rngNext);
    }

    return picked;
  }

  return {
    mutState,
    ownedIds,
    levels,
    getLevel,
    hasMutation,
    hasSynergy,
    hasFamilyResonance,
    getFamilyCounts: () => getFamilyCounts(ownedIds, MUTATION_BY_ID),
    getActiveResonances: () => getActiveResonances(ownedIds, MUTATION_BY_ID),
    grantMutation,
    removeMutation,
    clearAll,
    getOwnedList,
    getActiveSynergyList,
    getStatusBadge,
    rollDraftCards,
  };
}
