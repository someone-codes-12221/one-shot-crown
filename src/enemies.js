import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  ARENA_BOUNDS,
  COLORS,
} from './config.js';
import { isPointBlockedByObstacles } from './arenas.js';
import { resolveCircleArenaSegments } from './physics.js';

export const ENEMY_TYPES = {
  // === ACT I (THE THRESHOLD) ===
  HUSK: { type: 'HUSK', radius: 13, mass: 1.0, speed: 120, shatterColors: [COLORS.enemyDark, COLORS.wallEdge, COLORS.tier3] },
  BASTION: { type: 'BASTION', radius: 19, mass: 3.0, speed: 78, shieldHalfArc: (72 * Math.PI) / 180, shatterColors: [0x1F2430, COLORS.playerArmor, COLORS.coreAccent] },
  FENCER: { type: 'FENCER', radius: 15, mass: 1.2, speed: 105, shatterColors: [COLORS.playerArmor, COLORS.tier3, COLORS.enemyDark] },
  CENSOR: { type: 'CENSOR', radius: 17, mass: 1.6, speed: 62, fogRadius: 145, shatterColors: [0x050608, COLORS.enemySlate, COLORS.tier3] },
  LEECH: { type: 'LEECH', radius: 15, mass: 1.3, speed: 88, shatterColors: [COLORS.hostileOrange, COLORS.tier3, COLORS.enemyDark] },
  BELL: { type: 'BELL', radius: 21, mass: 5.0, speed: 0, shatterColors: [COLORS.coreAccent, COLORS.playerArmor, COLORS.enemyDark] },

  // === ACT II (THE FRACTURE) ===
  THORN: { type: 'THORN', radius: 16, mass: 1.5, speed: 86, shatterColors: [COLORS.tier3, COLORS.playerArmor, COLORS.enemyDark] },
  LODESTONE: { type: 'LODESTONE', radius: 18, mass: 2.8, speed: 58, pullRadius: 175, shatterColors: [0x38BDF8, COLORS.coreAccent, COLORS.enemyDark] },
  MIRRORBACK: { type: 'MIRRORBACK', radius: 16, mass: 1.4, speed: 94, shatterColors: [0xE2E8F0, 0x38BDF8, COLORS.enemyDark] },
  SLIT_STALKER: { type: 'SLIT_STALKER', radius: 15, mass: 1.3, speed: 124, shatterColors: [0x38BDF8, COLORS.tier3, COLORS.enemyDark] },
  PYRE_RUNNER: { type: 'PYRE_RUNNER', radius: 16, mass: 1.4, speed: 132, shatterColors: [COLORS.tier3, COLORS.coreAccent, COLORS.enemyDark] },
  WEAVER: { type: 'WEAVER', radius: 16, mass: 1.5, speed: 74, shatterColors: [COLORS.tier3, COLORS.enemySteel, COLORS.enemyDark] },

  // Legacy aliases for debug console compatibility
  DART: { type: 'HUSK', radius: 13, mass: 1.0, speed: 120, shatterColors: [COLORS.enemyDark, COLORS.wallEdge, COLORS.tier3] },
  AEGIS: { type: 'BASTION', radius: 19, mass: 3.0, speed: 78, shieldHalfArc: (72 * Math.PI) / 180, shatterColors: [0x1F2430, COLORS.playerArmor, COLORS.coreAccent] },
  LANCE: { type: 'SLIT_STALKER', radius: 15, mass: 1.3, speed: 124, shatterColors: [0x38BDF8, COLORS.tier3, COLORS.enemyDark] },
  VEX: { type: 'LEECH', radius: 15, mass: 1.3, speed: 88, shatterColors: [COLORS.hostileOrange, COLORS.tier3, COLORS.enemyDark] },
  RONIN: { type: 'FENCER', radius: 15, mass: 1.2, speed: 105, shatterColors: [COLORS.playerArmor, COLORS.tier3, COLORS.enemyDark] },
};

export function findFairSpawnPosition(playerX, playerY, layoutKey, enemyType, existingEnemies = [], rngNext = Math.random) {
  const spec = ENEMY_TYPES[enemyType] || ENEMY_TYPES.HUSK;
  const pad = spec.radius + 14;
  const minPlayerDist = 200;
  let best = { x: ARENA_WIDTH * 0.5, y: 220 };
  let bestScore = -1;

  for (let i = 0; i < 36; i++) {
    const x = ARENA_BOUNDS.minX + pad + rngNext() * (ARENA_BOUNDS.maxX - ARENA_BOUNDS.minX - pad * 2);
    const y = ARENA_BOUNDS.minY + pad + rngNext() * (ARENA_BOUNDS.maxY - ARENA_BOUNDS.minY - pad * 2 - 140);
    if (isPointBlockedByObstacles(x, y, layoutKey, pad)) continue;
    const dPlayer = Math.hypot(x - playerX, y - playerY);
    if (dPlayer < minPlayerDist) continue;
    let minOther = 999;
    for (const o of existingEnemies) {
      if (!o || !o.alive) continue;
      minOther = Math.min(minOther, Math.hypot(x - o.x, y - o.y));
    }
    if (minOther >= 42) return { x, y };
    if (dPlayer + minOther > bestScore) {
      bestScore = dPlayer + minOther;
      best = { x, y };
    }
  }
  return best;
}

export function createEnemyInstance(rawType, x, y, rig, loopCount = 1, activeDecrees = [], isApex = false) {
  const spec = ENEMY_TYPES[rawType] || ENEMY_TYPES.HUSK;
  const type = spec.type;
  const hasteMult = activeDecrees.includes('haste') ? 1.16 : 1.0;
  const baseSpeedScale = Math.min(1.35, (1 + (loopCount - 1) * 0.12) * hasteMult);

  return {
    type,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: spec.radius,
    mass: spec.mass,
    hp: 1,
    maxHp: 1,
    alive: true,
    dead: false,
    isApex: !!isApex,
    spawningTimer: 0.65,
    stunTimer: 0,
    frozenTimer: 0,
    branded: false,
    facing: Math.PI * 0.5,
    aimAngle: Math.PI * 0.5,
    speedScale: baseSpeedScale,
    aiState: 'idle',
    aiTimer: 0.6 + Math.random() * 0.7,
    shield: type === 'BASTION',
    shieldStripped: false,
    thorny: false,
    lungeActive: false,
    lungeVx: 0,
    lungeVy: 0,
    beamActive: false,
    beamEndX: x,
    beamEndY: y,
    leechTether: false,
    wireTarget: null,
    ramCooldown: 0,
    squashX: 1,
    squashY: 1,
    rig,
  };
}

export function updateEnemyAI(enemy, enemies, player, _bullet, allSegments, dt, elapsed, callbacks = {}) {
  if (!enemy || !enemy.alive) return;
  if (enemy.ramCooldown > 0) enemy.ramCooldown = Math.max(0, enemy.ramCooldown - dt);
  if (enemy.spawningTimer > 0) {
    enemy.spawningTimer = Math.max(0, enemy.spawningTimer - dt);
    return;
  }
  if (enemy.frozenTimer > 0) {
    enemy.frozenTimer = Math.max(0, enemy.frozenTimer - dt);
    enemy.vx = 0;
    enemy.vy = 0;
    return;
  }
  if (enemy.stunTimer > 0) {
    enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
    enemy.vx *= Math.exp(-8 * dt);
    enemy.vy *= Math.exp(-8 * dt);
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    resolveCircleArenaSegments(enemy, allSegments);
    return;
  }

  const dx = player.x - enemy.x;
  const dy = player.y - enemy.y;
  const dist = Math.hypot(dx, dy) || 1;
  const toPlayer = Math.atan2(dy, dx);
  const spec = ENEMY_TYPES[enemy.type] || ENEMY_TYPES.HUSK;
  const moveSpd = (spec.speed || 90) * (enemy.speedScale || 1);

  enemy.leechTether = false;
  enemy.lungeActive = false;

  if (enemy.type === 'HUSK') {
    // Sprints straight at you whenever you slow down (COLD), else drifts steadily
    const coldMult = player.isHot ? 0.55 : 1.15;
    enemy.vx = (dx / dist) * moveSpd * coldMult;
    enemy.vy = (dy / dist) * moveSpd * coldMult;
    enemy.facing = toPlayer;
  } else if (enemy.type === 'BASTION') {
    const diff = Math.atan2(Math.sin(toPlayer - enemy.facing), Math.cos(toPlayer - enemy.facing));
    enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), 2.3 * dt);
    enemy.vx = (dx / dist) * moveSpd * (dist > 140 ? 1 : 0.35);
    enemy.vy = (dy / dist) * moveSpd * (dist > 140 ? 1 : 0.35);
  } else if (enemy.type === 'FENCER') {
    if (enemy.aiState === 'idle') {
      enemy.vx = -Math.sin(toPlayer) * moveSpd * 0.6;
      enemy.vy = Math.cos(toPlayer) * moveSpd * 0.6;
      enemy.facing = toPlayer;
      enemy.aiTimer -= dt;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'lock';
        enemy.aiTimer = 0.42;
        enemy.aimAngle = toPlayer;
      }
    } else if (enemy.aiState === 'lock') {
      enemy.vx *= Math.exp(-10 * dt);
      enemy.vy *= Math.exp(-10 * dt);
      enemy.facing = enemy.aimAngle;
      enemy.aiTimer -= dt;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'lunge';
        enemy.aiTimer = 0.36;
        enemy.lungeVx = Math.cos(enemy.aimAngle) * 520;
        enemy.lungeVy = Math.sin(enemy.aimAngle) * 520;
      }
    } else if (enemy.aiState === 'lunge') {
      enemy.lungeActive = true;
      enemy.vx = enemy.lungeVx;
      enemy.vy = enemy.lungeVy;
      enemy.aiTimer -= dt;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'idle';
        enemy.aiTimer = 1.4;
      }
    }
  } else if (enemy.type === 'CENSOR') {
    // Keeps mid-range & projects matte-black fog cone erasing dotted trajectory preview
    const mult = dist < 170 ? -0.7 : (dist > 260 ? 0.8 : 0.25);
    enemy.vx = (dx / dist) * moveSpd * mult;
    enemy.vy = (dy / dist) * moveSpd * mult;
    enemy.facing = toPlayer;
  } else if (enemy.type === 'LEECH') {
    enemy.vx = (dx / dist) * moveSpd * 0.85;
    enemy.vy = (dy / dist) * moveSpd * 0.85;
    enemy.facing = toPlayer;
    if (player.isHolding && (player.holdDuration || 0) > 0.5) {
      enemy.leechTether = true;
      callbacks?.onLeechDrain?.(dt);
    }
  } else if (enemy.type === 'BELL') {
    enemy.vx = 0;
    enemy.vy = 0;
    enemy.facing += 0.8 * dt;
    enemy.aiTimer -= dt;
    if (enemy.aiTimer <= 0) {
      enemy.aiTimer = 2.6;
      const count = 6;
      for (let k = 0; k < count; k++) {
        callbacks?.onBellOrb?.(enemy.x, enemy.y, (k / count) * Math.PI * 2 + elapsed * 0.4);
      }
    }
  } else if (enemy.type === 'THORN') {
    enemy.thorny = Math.floor(elapsed * 0.85) % 2 === 1;
    enemy.vx = (dx / dist) * moveSpd * (enemy.thorny ? 0.5 : 1.0);
    enemy.vy = (dy / dist) * moveSpd * (enemy.thorny ? 0.5 : 1.0);
    enemy.facing = toPlayer;
  } else if (enemy.type === 'LODESTONE') {
    enemy.vx = -Math.sin(toPlayer) * moveSpd * 0.55;
    enemy.vy = Math.cos(toPlayer) * moveSpd * 0.55;
    enemy.facing += 1.4 * dt;
  } else if (enemy.type === 'MIRRORBACK') {
    enemy.vx = (dx / dist) * moveSpd * (dist > 180 ? 0.85 : -0.45);
    enemy.vy = (dy / dist) * moveSpd * (dist > 180 ? 0.85 : -0.45);
    enemy.facing = toPlayer;
  } else if (enemy.type === 'SLIT_STALKER') {
    enemy.vx = (dx / dist) * moveSpd;
    enemy.vy = (dy / dist) * moveSpd;
    enemy.facing = toPlayer;
    enemy.aiTimer -= dt;
    if (enemy.aiTimer <= 0) {
      enemy.aiTimer = 2.4;
      callbacks?.onBellOrb?.(enemy.x, enemy.y, toPlayer);
    }
  } else if (enemy.type === 'PYRE_RUNNER') {
    // Sprints straight toward player at high pressure when player slows down
    const mult = player.isHot ? 0.9 : 1.35;
    enemy.vx = (dx / dist) * moveSpd * mult;
    enemy.vy = (dy / dist) * moveSpd * mult;
    enemy.facing = toPlayer;
  } else if (enemy.type === 'WEAVER') {
    enemy.vx = Math.sin(elapsed * 1.4 + enemy.x * 0.02) * moveSpd;
    enemy.vy = Math.cos(elapsed * 1.2 + enemy.y * 0.02) * moveSpd;
    enemy.facing = toPlayer;
    let partner = null;
    for (const o of enemies) {
      if (o && o !== enemy && o.alive && o.spawningTimer <= 0) {
        if (Math.hypot(o.x - enemy.x, o.y - enemy.y) <= 240) {
          partner = o;
          break;
        }
      }
    }
    enemy.wireTarget = partner ? { x: partner.x, y: partner.y } : null;
  }

  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  resolveCircleArenaSegments(enemy, allSegments);
}

export function checkPlayerEnemyContact(player, enemy) {
  if (!enemy || !enemy.alive || enemy.spawningTimer > 0) return false;
  if (player.isHot) return false;
  const r = player.radius + enemy.radius - 2;
  const dx = enemy.x - player.x;
  const dy = enemy.y - player.y;
  return dx * dx + dy * dy <= r * r;
}

export function checkLanceBeamHit() { return false; }
export function checkSlitSniperBeamHit() { return false; }
export function checkCruciblePulseHit() { return false; }
