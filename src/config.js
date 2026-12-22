export const ARENA_WIDTH = 540;
export const ARENA_HEIGHT = 960;

export const WALL_INSET = 22;
export const CORNER_CHAMFER = 44;

export const DRAFT_ROOMS = [2, 5, 8];
export const ACT1_DRAFT_ROOMS = [2, 4, 6, 8];
export const ACT1_GREED_ROOMS = [3, 5, 7];

export function getDraftRoomsForLoop(loopCount = 1) {
  return loopCount === 1 ? ACT1_DRAFT_ROOMS : DRAFT_ROOMS;
}

export function getGreedRoomsForLoop(loopCount = 1) {
  return loopCount === 1 ? ACT1_GREED_ROOMS : [3, 6];
}

export const COLORS = {
  backdrop: 0x08090C,
  floorBase: 0x0E1015,
  tacticalGrid: 0x171B24,
  wallOuter: 0x1E222E,
  wallBevel: 0x2B3142,
  wallEdge: 0xE4E7F0,
  obstacleFill: 0x232732,
  obstacleBevel: 0x2E3446,
  playerArmor: 0xF4F4F0,
  playerUnderplate: 0x161923,
  cloakFill: 0x151822,
  armorTrim: 0x2A3042,
  coreAccent: 0xF5B841,
  bulletCore: 0xF4F4F0,
  bulletRibbon: 0xA8B2C8,
  laserSight: 0xE63946,
  laserPrimary: 0xF4F4F0,
  shadow: 0x050608,
  tier1: 0xF4F4F0,
  tier1Trail: 0xA8B2C8,
  tier2: 0xF5B841,
  tier2Trail: 0xF5B841,
  tier3: 0xE63946,
  tier3Trail: 0xE63946,
  hostileOrange: 0xFF5A36,
  bronzeShield: 0xC88A4B,
  bronzeBevel: 0xF5D0A9,
  enemyDark: 0x1A1E29,
  enemySlate: 0x252B3B,
  enemySteel: 0xC8D0E0,
};

export const TIER_CONFIG = {
  1: {
    speed: 560,
    color: COLORS.tier1,
    trailColor: COLORS.tier1Trail,
    ribbonWidth: 11,
    coreWidth: 5,
    scale: 1.0,
    yankTurnRate: 5.8,
  },
  2: {
    speed: 840,
    color: COLORS.tier2,
    trailColor: COLORS.tier2Trail,
    ribbonWidth: 15,
    coreWidth: 6.5,
    scale: 1.15,
    yankTurnRate: 5.0,
  },
  3: {
    speed: 1240,
    color: COLORS.tier3,
    trailColor: COLORS.tier3Trail,
    ribbonWidth: 19,
    coreWidth: 8,
    scale: 1.28,
    yankTurnRate: 4.4,
  },
};

export const PLAYER_CONFIG = {
  radius: 16,
  speed: 290,
  accel: 26,
  aimTurnRate: 24,
  keyboardAimRate: 9.5,
  muzzleOffset: 24,
  recoilKick: 6,
  recoilReturnSpeed: 18,
  cloakNodes: 6,
  cloakSpacing: 5.5,
  cloakWidths: [8.5, 9.5, 7.5, 5.2, 2.8, 0.5],
  dustInterval: 0.09,
  maxHp: 3,
  invulnDuration: 0.85,
};

export const PARRY_CONFIG = {
  innerRingRadius: 62,
  catchRadius: 79,
  outerDangerRadius: 122,
  smartTouchRange: 132,
  activeWindow: 0.11,
  whiffCooldown: 0.28,
  graceTimer: 0.22,
  slashDuration: 0.14,
  slashLunge: 10,
};

export const YANK_CONFIG = {
  antiOrbitDistance: 180,
  antiOrbitBoost: 1.8,
  tangentDotThreshold: 0.45,
};

export const SLOWMO_CONFIG = {
  timeScale: 0.72,
  maxBudget: 0.22,
  resetDistance: 150,
  approachDotMin: 0.15,
};

export const FX_CONFIG = {
  hitStopTier2: 0.055,
  hitStopTier3: 0.090,
  hitStopKill: 0.025,
  hitStopShieldShatter: 0.040,
  hitStopPlayerHurt: 0.050,
  impactFrameDuration: 0.035,
  shockwaveDuration: 0.45,
  bossParryHitStop: 0.055,
  bossGuardBreakFreeze: 0.180,
  rgbSplitDuration: 0.090,
};

export const BULLET_CONFIG = {
  radius: 7,
  speed: 560,
  hostileSpeed: 740,
  trailLength: 22,
  headWidth: 11,
  coreWidth: 5,
  sparkCountMin: 8,
  sparkCountMax: 12,
  bounceSquashDuration: 0.06,
};

export const BOSS_CONFIG = {
  radius: 36,
  postureRingRadius: 50,
  chevronRadius: 56,
  maxPosture: 3.0,
  passiveChipDamage: 0.30,
  passiveChipIcd: 0.45,
  passiveChipFloor: 0.50,
  rallySpeeds: [740, 940, 1180, 1240],
  glideSpeed: 110,
  minX: 130,
  maxX: 410,
  baseY: 215,
  introDuration: 1.55,
  cleaveWindup: 0.75,
  cleaveDuration: 0.22,
  reflectorWarningDuration: 0.55,
  feintDuration: 0.36,
  bankTelegraphDuration: 0.24,
  blinkCooldown: 1.8,
};

export const ENEMY_CONFIG = {
  spawnTelegraphDuration: 0.85,
  minSpawnDistFromPlayer: 145,
  minSpawnSpacing: 62,
  pierceHitCooldown: 0.12,
};

export const MUTATION_CAPS = {
  maxTetherWires: 4,
  maxPrismPhantoms: 12,
  maxGlassShards: 18,
  maxPhantomMines: 10,
};

export const PHYSICS_CONFIG = {
  epsilon: 1e-4,
  wallPushBias: 0.5,
  subStepFactor: 0.45,
  maxDt: 0.05,
};

export const INPUT_CONFIG = {
  leftZoneMaxX: ARENA_WIDTH * 0.5,
  joystickMaxRadius: 56,
  joystickDeadzone: 6,
  aimMinDrag: 10,
  quickTapMaxMs: 150,
};

const x0 = WALL_INSET;
const x1 = ARENA_WIDTH - WALL_INSET;
const y0 = WALL_INSET;
const y1 = ARENA_HEIGHT - WALL_INSET;
const c = CORNER_CHAMFER;

export const ARENA_POLYGON = [
  { x: x0 + c, y: y0 },
  { x: x1 - c, y: y0 },
  { x: x1,     y: y0 + c },
  { x: x1,     y: y1 - c },
  { x: x1 - c, y: y1 },
  { x: x0 + c, y: y1 },
  { x: x0,     y: y1 - c },
  { x: x0,     y: y0 + c },
];

export const ARENA_BOUNDS = {
  minX: x0,
  maxX: x1,
  minY: y0,
  maxY: y1,
};

export const WALL_SEGMENTS = ARENA_POLYGON.map((a, idx) => {
  const b = ARENA_POLYGON[(idx + 1) % ARENA_POLYGON.length];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const tx = dx / len;
  const ty = dy / len;
  let nx = -ty;
  let ny = tx;
  // Guarantee inward unit normal toward arena center (270, 480)
  const midX = (a.x + b.x) * 0.5;
  const midY = (a.y + b.y) * 0.5;
  if (nx * (270 - midX) + ny * (480 - midY) < 0) {
    nx = -nx;
    ny = -ny;
  }
  return {
    id: idx,
    isObstacle: false,
    ax: a.x,
    ay: a.y,
    bx: b.x,
    by: b.y,
    x1: a.x,
    y1: a.y,
    x2: b.x,
    y2: b.y,
    dx,
    dy,
    len,
    tx,
    ty,
    nx,
    ny,
  };
});
