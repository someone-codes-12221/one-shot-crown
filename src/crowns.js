import { BULLET_CONFIG } from './config.js';

export const CROWNS = {
  iron: {
    id: 'iron',
    name: 'IRON CROWN',
    shortName: 'IRON',
    color: '#F5B841',
    hex: 0xF5B841,
    haloColor: 0xF5B841,
    haloAccent: 0xF4F4F0,
    unlockKey: 'default',
    unlockText: 'Unlocked by default',
    scoreMult: 1.0,
    maxHp: 3,
    bulletCount: 1,
    bulletRadius: BULLET_CONFIG.radius,
    speedMult: 1.0,
    startTier: 1,
    bossPostureMult: 1.0,
    desc: 'Classic balanced loadout: 3 HP, 1 standard Crown Bullet, standard Magnetic Yank.'
  },
  twin: {
    id: 'twin',
    name: 'TWIN CROWN',
    shortName: 'TWIN',
    color: '#38BDF8',
    hex: 0x38BDF8,
    haloColor: 0x38BDF8,
    haloAccent: 0xE2E8F0,
    unlockKey: 'room_5_clear',
    unlockText: 'Clear Room 5 (Elite Vault)',
    scoreMult: 1.1,
    maxHp: 3,
    bulletCount: 2,
    bulletRadius: 5.5,
    spreadAngle: 0.14,
    speedMult: 1.0,
    startTier: 1,
    bossPostureMult: 0.65,
    desc: 'Fires 2 paired Crown Bullets (±0.14 rad) that independently ricochet, escalate, and double-parry.'
  },
  heavy: {
    id: 'heavy',
    name: 'HEAVY CROWN',
    shortName: 'HEAVY',
    color: '#D97706',
    hex: 0xD97706,
    haloColor: 0xD97706,
    haloAccent: 0xFDE68A,
    unlockKey: 'parry_chain_6',
    unlockText: 'Reach a 6+ Parry Chain',
    scoreMult: 1.15,
    maxHp: 3,
    bulletCount: 1,
    bulletRadius: 12,
    speedMult: 0.80,
    startTier: 1,
    bossPostureMult: 1.15,
    grappleSpeed: 540,
    grappleArmorDur: 0.22,
    grappleArmorCd: 0.65,
    desc: 'Oversized wrecking-ball shatters Aegis shields at Tier 1. Yank Snap-Grapples you with a 0.22s Armored Ram.'
  },
  glass: {
    id: 'glass',
    name: 'GLASS CROWN',
    shortName: 'GLASS',
    color: '#FB7185',
    hex: 0xFB7185,
    haloColor: 0xFB7185,
    haloAccent: 0xFFF1F2,
    unlockKey: 'boss_1_clear',
    unlockText: 'Defeat The Arbiter (Room 10)',
    scoreMult: 1.75,
    maxHp: 1,
    bulletCount: 1,
    bulletRadius: BULLET_CONFIG.radius * 1.2,
    speedMult: 1.0,
    tier3SpeedMult: 1.15,
    moveSpeedMult: 1.15,
    parryRadiusMult: 1.15,
    startTier: 2,
    bossPostureMult: 1.35,
    noHealing: true,
    crystallineNovaRadius: 62,
    desc: '1 Max HP (no healing), +15% Speed & Parry Ring, Tier 2 Gold start (1.2x size), 1.15x T3 speed, 62px Crystalline Nova on kills, 1.35x Boss posture.'
  }
};

export const CROWN_ORDER = ['iron', 'twin', 'heavy', 'glass'];

export function getCrownDef(id) {
  return CROWNS[id] || CROWNS.iron;
}
