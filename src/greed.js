export const GREED_DEALS = [
  {
    id: 'blood_ink',
    name: 'BLOOD INK',
    costText: '-1 HP',
    payoutText: '+2 DRAFT REROLLS & +1500 SCORE',
    isValid: ({ hp, crownId }) => hp > 1 && crownId !== 'glass',
  },
  {
    id: 'double_down',
    name: 'DOUBLE DOWN',
    costText: '+2 EXTRA ENEMIES NEXT ROOM',
    payoutText: 'IMMEDIATE BONUS MUTATION DRAFT',
    isValid: () => true,
  },
  {
    id: 'overclock_pact',
    name: 'OVERCLOCK PACT',
    costText: 'NEXT ROOM ENEMIES +20% SPEED',
    payoutText: 'START NEXT 2 ROOMS AT TIER 2 GOLD',
    isValid: ({ crownId }) => crownId !== 'glass',
  },
  {
    id: 'gilded_bounty',
    name: 'GILDED BOUNTY',
    costText: '+1 EXTRA GILDED APEX NEXT ROOM',
    payoutText: '+1 MAX HP & HEAL (GLASS: +2500 & +1 REROLL)',
    isValid: () => true,
  },
  {
    id: 'cursed_rush',
    name: 'CURSED RUSH',
    costText: 'NEXT DRAFT SHOWS -1 CARD',
    payoutText: 'GAIN 1 RANDOM UNOWNED MUTATION NOW',
    isValid: ({ unownedCount }) => unownedCount > 0,
  },
  {
    id: 'shatter_tax',
    name: 'SHATTER TAX',
    costText: 'SPEND 1 DRAFT REROLL',
    payoutText: 'FULL HEAL & +2000 (GLASS: +3000 & T3 START)',
    isValid: ({ rerolls }) => rerolls >= 1,
  },
];

export const GREED_BY_ID = Object.fromEntries(GREED_DEALS.map((d) => [d.id, d]));

export function rollGreedDeals(state, rngNext = Math.random) {
  const valid = GREED_DEALS.filter((d) => d.isValid(state));
  const pool = valid.slice();
  const picked = [];
  let guard = 0;
  while (picked.length < 2 && pool.length > 0 && ++guard < 64) {
    const idx = Math.floor(rngNext() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}
