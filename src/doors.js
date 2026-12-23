export const BLACK_MARKET_ROOMS = [8, 18];

export const DOOR_TYPES = {
  mutation: {
    id: 'mutation',
    label: 'MUTATION',
    sub: 'DRAFT REWARD',
    color: 0x38BDF8,
    cssColor: '#38BDF8',
  },
  vault: {
    id: 'vault',
    label: 'VAULT',
    sub: '2x SHARDS · UPGRADE',
    color: 0xE63946,
    cssColor: '#E63946',
  },
  shrine: {
    id: 'shrine',
    label: 'SHRINE',
    sub: 'HEAL / PURIFY',
    color: 0xF4F4F0,
    cssColor: '#F4F4F0',
  },
  market: {
    id: 'market',
    label: 'BLACK MARKET',
    sub: 'SPEND INK SHARDS',
    color: 0xF5B841,
    cssColor: '#F5B841',
  },
  boss: {
    id: 'boss',
    label: 'BOSS SANCTUM',
    sub: 'ENTER THE ARENA',
    color: 0xE63946,
    cssColor: '#E63946',
  },
};

export function isBlackMarketRoom(continuousRoom) {
  return BLACK_MARKET_ROOMS.includes(continuousRoom);
}

/**
 * Returns 1 centered doorway (for Boss or Black Market) or 2 side-by-side doorways along the top wall.
 */
export function rollNextDoors({
  nextContinuousRoom = 2,
  playerHp = 3,
  playerMaxHp = 3,
  activeDecreesCount = 0,
  isBossNext = false,
  isMarketNext = false,
  tripleSightChance = 0,
  rngNext = Math.random,
} = {}) {
  if (isBossNext) {
    const isWarden = nextContinuousRoom >= 20;
    return [
      {
        slot: 'center',
        x: 270,
        y: 26,
        w: 152,
        h: 46,
        ...DOOR_TYPES.boss,
        label: isWarden ? 'THE RIFT WARDEN' : 'THE ARBITER',
        sub: isWarden ? 'ACT II BOSS // R20' : 'ACT I BOSS // R10',
        color: isWarden ? 0x38BDF8 : DOOR_TYPES.boss.color,
        cssColor: isWarden ? '#38BDF8' : DOOR_TYPES.boss.cssColor,
      },
    ];
  }

  if (isMarketNext) {
    return [
      {
        slot: 'center',
        x: 270,
        y: 26,
        w: 146,
        h: 46,
        ...DOOR_TYPES.market,
      },
    ];
  }

  if (tripleSightChance > 0 && rngNext() < tripleSightChance) {
    return [
      { slot: 'left', x: 108, y: 26, w: 104, h: 44, ...DOOR_TYPES.mutation },
      { slot: 'center', x: 270, y: 26, w: 104, h: 44, ...DOOR_TYPES.shrine },
      { slot: 'right', x: 432, y: 26, w: 104, h: 44, ...DOOR_TYPES.vault },
    ];
  }

  const nearBoss = nextContinuousRoom === 9 || nextContinuousRoom === 19;
  const lowHp = playerHp <= 1 && playerMaxHp > 1;
  const canStripDecree = activeDecreesCount > 0 && nearBoss;

  let leftType = DOOR_TYPES.mutation;
  let rightType = DOOR_TYPES.vault;

  if (nearBoss || lowHp || canStripDecree) {
    leftType = DOOR_TYPES.shrine;
    rightType = DOOR_TYPES.vault;
  } else if (rngNext() < 0.42 && playerHp < playerMaxHp) {
    leftType = DOOR_TYPES.mutation;
    rightType = DOOR_TYPES.shrine;
  }

  if (rngNext() < 0.5) {
    const tmp = leftType;
    leftType = rightType;
    rightType = tmp;
  }

  return [
    { slot: 'left', x: 158, y: 26, w: 120, h: 46, ...leftType },
    { slot: 'right', x: 382, y: 26, w: 120, h: 46, ...rightType },
  ];
}

/**
 * Generates 3 (or 4 with VIP Market) Black Market chalk pedestals.
 */
export function rollBlackMarketOffers({
  allMutations = [],
  ownedIds = [],
  getLevel = () => 0,
  partnerIds = [],
  playerHp = 3,
  playerMaxHp = 3,
  crownId = 'iron',
  vipMarket = false,
  discountPct = 0,
  applyCreditSale = false,
  applyFreeSlot = false,
  guardDiscount = 0,
  contrabandPass = false,
  rngNext = Math.random,
} = {}) {
  const ownedSet = new Set(Array.isArray(ownedIds) ? ownedIds : []);
  const partnerSet = new Set(Array.isArray(partnerIds) ? partnerIds : []);
  const upgradeable = allMutations.filter((m) => ownedSet.has(m.id) && getLevel(m.id) > 0 && getLevel(m.id) < 3);
  const unowned = allMutations.filter((m) => !ownedSet.has(m.id));
  const synergyUnowned = unowned.filter((m) => partnerSet.has(m.id));
  const rareUnowned = unowned.filter((m) => m.rarity === 'RARE' || m.rarity === 'CURSED');

  const offers = [];

  // Pedestal 1 — Patch Up (heal missing HP or Gilded Guard shield)
  const needsHeal = crownId !== 'glass' && playerHp < playerMaxHp;
  const guardCost = Math.max(8, Math.round(24 * (1 - (guardDiscount || 0))));
  offers.push({
    slot: 0,
    kind: needsHeal ? 'heal' : 'gilded_guard',
    name: needsHeal ? 'PATCH UP' : 'GILDED GUARD',
    sub: needsHeal ? '+1 HP RESTORE' : 'ABSORBS 1 HIT',
    cost: needsHeal ? 18 : guardCost,
    color: needsHeal ? 0x4ADE80 : 0xF5B841,
    bought: false,
  });

  // Pedestal 2 — Forge Upgrade (level up an owned mutation, else random Lv.1)
  if (upgradeable.length > 0) {
    const pick = upgradeable[Math.floor(rngNext() * upgradeable.length)];
    const nextLv = getLevel(pick.id) + 1;
    offers.push({
      slot: 1,
      kind: 'upgrade',
      mutationId: pick.id,
      nextLevel: nextLv,
      name: pick.name,
      sub: `FORGE -> LV.${nextLv}`,
      cost: nextLv >= 3 ? 34 : 26,
      color: 0x38BDF8,
      bought: false,
    });
  } else if (unowned.length > 0) {
    const pick = unowned[Math.floor(rngNext() * unowned.length)];
    offers.push({
      slot: 1,
      kind: 'mutation',
      mutationId: pick.id,
      name: pick.name,
      sub: 'NEW MUTATION',
      cost: 28,
      color: 0x38BDF8,
      bought: false,
    });
  } else {
    offers.push({
      slot: 1,
      kind: 'rerolls',
      amount: 2,
      name: 'LOADED CACHE',
      sub: '+2 DRAFT REROLLS',
      cost: 20,
      color: 0x38BDF8,
      bought: false,
    });
  }

  // Pedestal 3 — Contraband (guaranteed Synergy closer if available, else rare)
  const p3Pool = (contrabandPass && synergyUnowned.length > 0)
    ? synergyUnowned
    : (synergyUnowned.length > 0 ? synergyUnowned : (rareUnowned.length > 0 ? rareUnowned : unowned));
  if (p3Pool.length > 0) {
    const pick = p3Pool[Math.floor(rngNext() * p3Pool.length)];
    const isSyn = partnerSet.has(pick.id);
    offers.push({
      slot: 2,
      kind: 'mutation',
      mutationId: pick.id,
      isSynergyCloser: isSyn,
      name: pick.name,
      sub: isSyn ? 'SYNERGY CLOSER' : 'CONTRABAND',
      cost: isSyn ? 34 : 30,
      color: isSyn ? 0xF5B841 : 0xE63946,
      bought: false,
    });
  } else if (contrabandPass && upgradeable.length > 0) {
    const pick = upgradeable[Math.floor(rngNext() * upgradeable.length)];
    const nextLv = getLevel(pick.id) + 1;
    offers.push({
      slot: 2,
      kind: 'upgrade',
      mutationId: pick.id,
      nextLevel: nextLv,
      name: pick.name,
      sub: `FORGE -> LV.${nextLv}`,
      cost: nextLv >= 3 ? 34 : 26,
      color: 0x38BDF8,
      bought: false,
    });
  } else {
    offers.push({
      slot: 2,
      kind: 'gilded_guard',
      name: 'GILDED GUARD',
      sub: 'ABSORBS 1 HIT',
      cost: 24,
      color: 0xF5B841,
      bought: false,
    });
  }

  // Pedestal 4 (VIP Market Altar unlock)
  if (vipMarket) {
    offers.push({
      slot: 3,
      kind: 'rerolls',
      amount: 2,
      name: 'VIP DICE',
      sub: '+2 DRAFT REROLLS',
      cost: 16,
      color: 0xC084FC,
      bought: false,
    });
  }

  const count = offers.length;
  const xs = count === 4 ? [98, 212, 328, 442] : [118, 270, 422];
  const y = 470;
  const freeIdx = applyFreeSlot && count > 0 ? Math.floor(rngNext() * count) : -1;
  const saleIdx = applyCreditSale && count > 0 ? Math.floor(rngNext() * count) : -1;
  const mult = Math.max(0.45, 1 - (Number.isFinite(discountPct) ? discountPct : 0));
  for (let i = 0; i < offers.length; i++) {
    offers[i].x = xs[i];
    offers[i].y = y;
    offers[i].r = 34;
    let c = Math.max(5, Math.round(offers[i].cost * mult));
    if (i === freeIdx) {
      c = 0;
      offers[i].sub = `ON THE HOUSE · ${offers[i].sub}`;
    } else if (i === saleIdx) {
      c = Math.max(4, Math.floor(c * 0.5));
      offers[i].sub = `50% OFF · ${offers[i].sub}`;
    }
    offers[i].cost = c;
  }
  return offers;
}
