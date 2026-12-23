import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  ARENA_BOUNDS,
  COLORS,
  ENEMY_CONFIG,
} from './config.js';
import { isPointBlockedByObstacles } from './arenas.js';
import { resolveCircleArenaSegments, castSegmentRay } from './physics.js';

export const ENEMY_TYPES = {
  DART: {
    type: 'DART',
    radius: 13,
    mass: 1.0,
    shatterColors: [COLORS.enemyDark, COLORS.wallEdge, COLORS.tier3],
  },
  AEGIS: {
    type: 'AEGIS',
    radius: 18,
    mass: 3.0,
    shieldHalfArc: (70 * Math.PI) / 180,
    shieldTurnSpeed: 2.6,
    speed: 95,
    shatterColors: [0x1F2430, COLORS.bronzeShield, COLORS.bronzeBevel],
  },
  LANCE: {
    type: 'LANCE',
    radius: 16,
    mass: 1.5,
    speed: 75,
    beamWidth: 10,
    shatterColors: [COLORS.enemyDark, 0xD9DCE6, COLORS.tier3],
  },
  VEX: {
    type: 'VEX',
    radius: 17,
    mass: 1.5,
    speed: 75,
    captureRadius: 48,
    holdDuration: 0.60,
    postReleaseGrace: 0.45,
    shatterColors: [COLORS.enemySlate, COLORS.enemySteel, COLORS.hostileOrange],
  },
  RONIN: {
    type: 'RONIN',
    radius: 16,
    mass: 1.3,
    speed: 128,
    deflectHalfArc: (75 * Math.PI) / 180,
    shatterColors: [COLORS.playerArmor, COLORS.tier3, COLORS.enemyDark],
  },
  RAM: {
    type: 'RAM',
    radius: 26,
    mass: 5.0,
    speed: 96,
    chargeSpeed: 540,
    maxHp: 4,
    shatterColors: [COLORS.coreAccent, COLORS.tier3, COLORS.enemyDark],
  },
  RIFT_BLADE: {
    type: 'RIFT_BLADE',
    radius: 15,
    mass: 1.2,
    speed: 138,
    shatterColors: [0x38BDF8, COLORS.playerArmor, COLORS.enemyDark],
  },
  PRISM_MAGE: {
    type: 'PRISM_MAGE',
    radius: 17,
    mass: 1.6,
    speed: 68,
    shatterColors: [0x38BDF8, COLORS.coreAccent, COLORS.enemySlate],
  },
  SLIT_SNIPER: {
    type: 'SLIT_SNIPER',
    radius: 16,
    mass: 1.5,
    speed: 60,
    shatterColors: [COLORS.tier3, 0x38BDF8, COLORS.enemyDark],
  },
  BULWARK: {
    type: 'BULWARK',
    radius: 22,
    mass: 4.5,
    speed: 66,
    maxHp: 2,
    shieldHalfArc: (95 * Math.PI) / 180,
    shatterColors: [COLORS.coreAccent, COLORS.enemySteel, COLORS.enemyDark],
  },
  CRUCIBLE: {
    type: 'CRUCIBLE',
    radius: 23,
    mass: 5.5,
    speed: 44,
    maxHp: 3,
    pulseRadius: 96,
    shatterColors: [COLORS.bronzeShield, COLORS.tier3, COLORS.enemyDark],
  },
};

let nextEnemyUid = 1;

function shortestAngleDiff(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function findFairSpawnPosition(playerX, playerY, layoutKey, enemyType, existingEnemies, rngNext = Math.random) {
  const minWallMargin = 54;
  const minX = ARENA_BOUNDS.minX + minWallMargin;
  const maxX = ARENA_BOUNDS.maxX - minWallMargin;
  const minY = ARENA_BOUNDS.minY + (enemyType === 'LANCE' ? 60 : 54);
  const maxY = enemyType === 'LANCE' ? ARENA_HEIGHT * 0.48 : ARENA_BOUNDS.maxY - minWallMargin;

  let bestCandidate = null;
  let bestMinDist = -1;

  for (let attempt = 0; attempt < 25; attempt++) {
    const x = minX + rngNext() * (maxX - minX);
    const y = minY + rngNext() * (maxY - minY);

    if (Math.hypot(x - playerX, y - playerY) < ENEMY_CONFIG.minSpawnDistFromPlayer) {
      continue;
    }
    if (isPointBlockedByObstacles(x, y, layoutKey, 34)) {
      continue;
    }

    let minPeerDist = Infinity;
    for (let i = 0; i < existingEnemies.length; i++) {
      const d = Math.hypot(x - existingEnemies[i].x, y - existingEnemies[i].y);
      if (d < minPeerDist) minPeerDist = d;
    }

    if (minPeerDist >= ENEMY_CONFIG.minSpawnSpacing) {
      return { x, y };
    }

    if (minPeerDist > bestMinDist) {
      bestMinDist = minPeerDist;
      bestCandidate = { x, y };
    }
  }

  if (bestCandidate) return bestCandidate;

  return {
    x: ARENA_WIDTH * 0.5 + (rngNext() - 0.5) * 160,
    y: 160 + rngNext() * 80,
  };
}

export function createEnemyInstance(type, x, y, rig, loopCount = 1, activeDecrees = [], isApex = false) {
  const spec = ENEMY_TYPES[type];
  const uid = nextEnemyUid++;
  const hasteMult = activeDecrees.includes('haste') ? 1.2 : 1.0;
  const speedScale = Math.min(1.48, (1 + (loopCount - 1) * 0.08) * hasteMult);
  const base = {
    uid,
    id: String(uid),
    type,
    isApex: !!isApex,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: spec.radius,
    mass: spec.mass,
    speedScale,
    facing: Math.PI * 0.5,
    alive: true,
    dead: false,
    hp: 1,
    squashX: 1,
    squashY: 1,
    shield: type === 'AEGIS',
    spawningTimer: ENEMY_CONFIG.spawnTelegraphDuration,
    popTimer: 0,
    hitCooldown: 0,
    ramCooldown: 0,
    zapHits: 0,
    stunTimer: 0,
    rig,
  };

  if (type === 'DART') {
    base.aiState = 'track';
    base.aiTimer = 0.55;
    base.lungeAngle = base.facing;
    base.flankSign = uid % 2 === 0 ? 1 : -1;
    base.apexComboLeft = isApex ? 1 : 0;
  } else if (type === 'AEGIS') {
    base.shieldRecoil = 0;
  } else if (type === 'LANCE') {
    base.aiState = 'cooldown';
    base.aiTimer = 0.4 + Math.random() * 0.5;
    base.aimAngle = Math.PI * 0.5;
    base.beamEndX = x;
    base.beamEndY = y;
    base.beamEndX2 = x;
    base.beamEndY2 = y;
    base.beamActive = false;
    base.caliperOpen = 0;
  } else if (type === 'VEX') {
    base.aiState = 'drift';
    base.holdTimer = 0;
    base.postReleaseGrace = 0;
    base.capturedBullet = false;
    base.aimAngle = Math.PI * 0.5;
  } else if (type === 'RONIN') {
    base.aiState = 'pace';
    base.deflectCooldown = 0;
    base.deflectFlash = 0;
    base.strafeSign = uid % 2 === 0 ? 1 : -1;
  } else if (type === 'RAM') {
    base.hp = ENEMY_TYPES.RAM.maxHp;
    base.maxHp = ENEMY_TYPES.RAM.maxHp;
    base.aiState = 'pace';
    base.aiTimer = 1.1;
    base.chargeAngle = Math.PI * 0.5;
    base.beamEndX = x;
    base.beamEndY = y;
    base.beamActive = false;
  } else if (type === 'RIFT_BLADE') {
    base.aiState = 'pace';
    base.aiTimer = 1.25;
    base.lungeAngle = Math.PI * 0.5;
    base.warpCooldown = 0;
  } else if (type === 'PRISM_MAGE') {
    base.aiState = 'orbit';
    base.aiTimer = 1.6;
    base.strafeSign = uid % 2 === 0 ? 1 : -1;
  } else if (type === 'SLIT_SNIPER') {
    base.aiState = 'cooldown';
    base.aiTimer = 0.7;
    base.aimAngle = Math.PI * 0.5;
    base.beamActive = false;
    base.beamEndX = x;
    base.beamEndY = y;
    base.exitBeam = null;
  } else if (type === 'BULWARK') {
    base.hp = ENEMY_TYPES.BULWARK.maxHp;
    base.maxHp = ENEMY_TYPES.BULWARK.maxHp;
    base.shieldRecoil = 0;
  } else if (type === 'CRUCIBLE') {
    base.hp = ENEMY_TYPES.CRUCIBLE.maxHp;
    base.maxHp = ENEMY_TYPES.CRUCIBLE.maxHp;
    base.aiState = 'drift';
    base.aiTimer = 1.8;
    base.coreExposed = false;
    base.pulseX = x;
    base.pulseY = y;
    base.pulseRadius = ENEMY_TYPES.CRUCIBLE.pulseRadius;
  }

  return base;
}

export function updateEnemyAI(enemy, allEnemies, player, bullet, allSegments, dt, elapsed, callbacks) {
  if (!enemy || !enemy.alive || enemy.dead || (enemy.hp !== undefined && enemy.hp <= 0)) return;
  if (!Number.isFinite(dt) || dt <= 0) return;

  if (enemy.hitCooldown > 0) {
    enemy.hitCooldown = Math.max(0, enemy.hitCooldown - dt);
  }
  if (enemy.ramCooldown > 0) {
    enemy.ramCooldown = Math.max(0, enemy.ramCooldown - dt);
  }
  if (enemy.deflectCooldown > 0) {
    enemy.deflectCooldown = Math.max(0, enemy.deflectCooldown - dt);
  }
  if (enemy.deflectFlash > 0) {
    enemy.deflectFlash = Math.max(0, enemy.deflectFlash - dt);
  }

  if (enemy.spawningTimer > 0) {
    enemy.spawningTimer = Math.max(0, enemy.spawningTimer - dt);
    const progress = 1 - enemy.spawningTimer / ENEMY_CONFIG.spawnTelegraphDuration;
    enemy.rig.updateSpawnTelegraph(true, progress, enemy.x, enemy.y, enemy.facing, elapsed);
    if (enemy.spawningTimer === 0) {
      enemy.popTimer = 0.16;
    }
    return;
  }

  if (enemy.popTimer > 0) {
    enemy.popTimer = Math.max(0, enemy.popTimer - dt);
  }

  if (enemy.stunTimer > 0) {
    enemy.stunTimer = Math.max(0, enemy.stunTimer - dt);
    enemy.vx *= Math.exp(-12 * dt);
    enemy.vy *= Math.exp(-12 * dt);
    enemy.beamActive = false;
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    resolveCircleArenaSegments(enemy, allSegments);
    enemy.rig.updateSpawnTelegraph(false, 1, enemy.x, enemy.y, enemy.facing, elapsed);
    enemy.rig.updateVisuals(enemy, dt, elapsed);
    return;
  }

  const dxToPlayer = player.x - enemy.x;
  const dyToPlayer = player.y - enemy.y;
  const distToPlayer = Math.hypot(dxToPlayer, dyToPlayer) || 1;
  const angleToPlayer = Math.atan2(dyToPlayer, dxToPlayer);

  const sm = enemy.speedScale || 1;
  if (enemy.type === 'DART') {
    enemy.aiTimer -= dt;
    if (enemy.aiState === 'track') {
      const targetAngle = angleToPlayer + enemy.flankSign * 0.26;
      const diff = shortestAngleDiff(enemy.facing, targetAngle);
      enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), 7.5 * dt);
      enemy.vx = Math.cos(enemy.facing) * 110 * sm;
      enemy.vy = Math.sin(enemy.facing) * 110 * sm;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'windup';
        enemy.aiTimer = 0.40;
        enemy.lungeAngle = angleToPlayer;
      }
    } else if (enemy.aiState === 'windup') {
      const diff = shortestAngleDiff(enemy.facing, angleToPlayer);
      enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), 5.0 * dt);
      enemy.lungeAngle = enemy.facing;
      enemy.vx = -Math.cos(enemy.facing) * 55;
      enemy.vy = -Math.sin(enemy.facing) * 55;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'lunge';
        enemy.aiTimer = 0.35;
        enemy.vx = Math.cos(enemy.lungeAngle) * 390 * sm;
        enemy.vy = Math.sin(enemy.lungeAngle) * 390 * sm;
      }
    } else if (enemy.aiState === 'lunge') {
      enemy.vx = Math.cos(enemy.lungeAngle) * 390 * sm;
      enemy.vy = Math.sin(enemy.lungeAngle) * 390 * sm;
      if (enemy.aiTimer <= 0) {
        if (enemy.isApex && enemy.apexComboLeft > 0) {
          enemy.apexComboLeft -= 1;
          enemy.aiState = 'windup';
          enemy.aiTimer = 0.22;
          enemy.lungeAngle = angleToPlayer + enemy.flankSign * 0.35;
        } else {
          enemy.aiState = 'recover';
          enemy.aiTimer = 0.45;
        }
      }
    } else {
      enemy.vx *= Math.exp(-8 * dt);
      enemy.vy *= Math.exp(-8 * dt);
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'track';
        enemy.aiTimer = 0.55;
        enemy.apexComboLeft = enemy.isApex ? 1 : 0;
      }
    }
  } else if (enemy.type === 'AEGIS') {
    const spec = ENEMY_TYPES.AEGIS;
    const targetAngle = bullet.active
      ? Math.atan2(bullet.y - enemy.y, bullet.x - enemy.x)
      : angleToPlayer;
    const diff = shortestAngleDiff(enemy.facing, targetAngle);
    const turnSpeed = spec.shieldTurnSpeed * (enemy.isApex ? 1.25 : 1.0);
    enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), turnSpeed * dt);

    enemy.vx = (dxToPlayer / distToPlayer) * spec.speed * sm;
    enemy.vy = (dyToPlayer / distToPlayer) * spec.speed * sm;
    if (enemy.shieldRecoil > 0) {
      enemy.shieldRecoil = Math.max(0, enemy.shieldRecoil - dt * 24);
    }
  } else if (enemy.type === 'LANCE') {
    enemy.beamActive = false;
    if (distToPlayer < 150) {
      enemy.vx = (-dxToPlayer / distToPlayer) * ENEMY_TYPES.LANCE.speed;
      enemy.vy = (-dyToPlayer / distToPlayer) * ENEMY_TYPES.LANCE.speed;
    } else {
      enemy.vx *= Math.exp(-6 * dt);
      enemy.vy *= Math.exp(-6 * dt);
    }

    enemy.aiTimer -= dt;
    if (enemy.aiState === 'cooldown') {
      enemy.caliperOpen = Math.max(0, enemy.caliperOpen - dt * 4);
      const diff = shortestAngleDiff(enemy.facing, angleToPlayer);
      enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), 4 * dt);
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'track';
        enemy.aiTimer = 1.05;
      }
    } else if (enemy.aiState === 'track') {
      enemy.caliperOpen = Math.min(1, enemy.caliperOpen + dt * 1.4);
      const diff = shortestAngleDiff(enemy.facing, angleToPlayer);
      enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), 3.2 * dt);
      enemy.aimAngle = enemy.facing;
      const spread = enemy.isApex ? 0.14 : 0;
      const hit = castSegmentRay(enemy.x, enemy.y, enemy.aimAngle - spread, allSegments);
      enemy.beamEndX = hit.x;
      enemy.beamEndY = hit.y;
      if (enemy.isApex) {
        const hit2 = castSegmentRay(enemy.x, enemy.y, enemy.aimAngle + spread, allSegments);
        enemy.beamEndX2 = hit2.x;
        enemy.beamEndY2 = hit2.y;
      }
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'lock';
        enemy.aiTimer = 0.38 + (callbacks?.beamDampenerSec || 0);
        callbacks?.onLanceCharge?.();
      }
    } else if (enemy.aiState === 'lock') {
      const spread = enemy.isApex ? 0.14 : 0;
      const hit = castSegmentRay(enemy.x, enemy.y, enemy.aimAngle - spread, allSegments);
      enemy.beamEndX = hit.x;
      enemy.beamEndY = hit.y;
      if (enemy.isApex) {
        const hit2 = castSegmentRay(enemy.x, enemy.y, enemy.aimAngle + spread, allSegments);
        enemy.beamEndX2 = hit2.x;
        enemy.beamEndY2 = hit2.y;
      }
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'fire';
        enemy.aiTimer = 0.18;
        enemy.beamActive = true;
        callbacks?.onLanceFire?.();
      }
    } else if (enemy.aiState === 'fire') {
      enemy.beamActive = true;
      enemy.caliperOpen = Math.max(0, enemy.caliperOpen - dt * 6);
      const spread = enemy.isApex ? 0.14 : 0;
      const hit = castSegmentRay(enemy.x, enemy.y, enemy.aimAngle - spread, allSegments);
      enemy.beamEndX = hit.x;
      enemy.beamEndY = hit.y;
      if (enemy.isApex) {
        const hit2 = castSegmentRay(enemy.x, enemy.y, enemy.aimAngle + spread, allSegments);
        enemy.beamEndX2 = hit2.x;
        enemy.beamEndY2 = hit2.y;
      }
      if (enemy.aiTimer <= 0) {
        enemy.beamActive = false;
        enemy.aiState = 'cooldown';
        enemy.aiTimer = 1.4;
      }
    }
  } else if (enemy.type === 'VEX') {
    if (enemy.postReleaseGrace > 0) {
      enemy.postReleaseGrace = Math.max(0, enemy.postReleaseGrace - dt);
    }

    if (enemy.capturedBullet) {
      enemy.vx *= Math.exp(-10 * dt);
      enemy.vy *= Math.exp(-10 * dt);
      enemy.aimAngle = angleToPlayer;
      enemy.facing = angleToPlayer;
      enemy.holdTimer -= dt;
      if (enemy.holdTimer <= 0) {
        enemy.capturedBullet = false;
        enemy.postReleaseGrace = ENEMY_TYPES.VEX.postReleaseGrace;
        callbacks?.onVexRelease?.(enemy, enemy.aimAngle, enemy.isApex ? 840 : null);
      }
    } else {
      const spec = ENEMY_TYPES.VEX;
      if (distToPlayer < 160) {
        enemy.vx = (-dxToPlayer / distToPlayer) * spec.speed;
        enemy.vy = (-dyToPlayer / distToPlayer) * spec.speed;
      } else if (distToPlayer > 240) {
        enemy.vx = (dxToPlayer / distToPlayer) * spec.speed;
        enemy.vy = (dyToPlayer / distToPlayer) * spec.speed;
      } else {
        const perpX = -dyToPlayer / distToPlayer;
        const perpY = dxToPlayer / distToPlayer;
        enemy.vx = perpX * spec.speed * 0.7;
        enemy.vy = perpY * spec.speed * 0.7;
      }
      enemy.facing = angleToPlayer;
    }
  } else if (enemy.type === 'RONIN') {
    const spec = ENEMY_TYPES.RONIN;
    const diff = shortestAngleDiff(enemy.facing, angleToPlayer);
    enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), 6.2 * dt);
    if (distToPlayer > 235) {
      enemy.vx = (dxToPlayer / distToPlayer) * spec.speed * sm;
      enemy.vy = (dyToPlayer / distToPlayer) * spec.speed * sm;
    } else if (distToPlayer < 135) {
      enemy.vx = (-dxToPlayer / distToPlayer) * spec.speed * 0.85 * sm;
      enemy.vy = (-dyToPlayer / distToPlayer) * spec.speed * 0.85 * sm;
    } else {
      const perpX = -dyToPlayer / distToPlayer;
      const perpY = dxToPlayer / distToPlayer;
      enemy.vx = perpX * spec.speed * 0.9 * enemy.strafeSign * sm;
      enemy.vy = perpY * spec.speed * 0.9 * enemy.strafeSign * sm;
    }
  } else if (enemy.type === 'RAM') {
    const spec = ENEMY_TYPES.RAM;
    enemy.aiTimer -= dt;
    enemy.beamActive = false;
    if (enemy.aiState === 'pace') {
      const diff = shortestAngleDiff(enemy.facing, angleToPlayer);
      enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), 4.2 * dt);
      enemy.vx = (dxToPlayer / distToPlayer) * spec.speed * 0.65 * sm;
      enemy.vy = (dyToPlayer / distToPlayer) * spec.speed * 0.65 * sm;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'telegraph';
        enemy.aiTimer = 0.65;
        enemy.chargeAngle = angleToPlayer;
        enemy.facing = angleToPlayer;
        const hit = castSegmentRay(enemy.x, enemy.y, enemy.chargeAngle, allSegments);
        enemy.beamEndX = hit.x;
        enemy.beamEndY = hit.y;
      }
    } else if (enemy.aiState === 'telegraph') {
      enemy.vx = -Math.cos(enemy.chargeAngle) * 32;
      enemy.vy = -Math.sin(enemy.chargeAngle) * 32;
      const hit = castSegmentRay(enemy.x, enemy.y, enemy.chargeAngle, allSegments);
      enemy.beamEndX = hit.x;
      enemy.beamEndY = hit.y;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'charge';
        enemy.aiTimer = 0.78;
        enemy.vx = Math.cos(enemy.chargeAngle) * spec.chargeSpeed * sm;
        enemy.vy = Math.sin(enemy.chargeAngle) * spec.chargeSpeed * sm;
        callbacks?.onRamCharge?.(enemy);
      }
    } else if (enemy.aiState === 'charge') {
      const hitWall =
        enemy.x <= ARENA_BOUNDS.minX + enemy.radius + 3 ||
        enemy.x >= ARENA_BOUNDS.maxX - enemy.radius - 3 ||
        enemy.y <= ARENA_BOUNDS.minY + enemy.radius + 3 ||
        enemy.y >= ARENA_BOUNDS.maxY - enemy.radius - 3;
      if (hitWall || enemy.aiTimer <= 0) {
        enemy.aiState = 'recover';
        enemy.aiTimer = 0.75;
        enemy.vx = 0;
        enemy.vy = 0;
        if (hitWall) callbacks?.onRamWallSlam?.(enemy);
      } else {
        enemy.vx = Math.cos(enemy.chargeAngle) * spec.chargeSpeed * sm;
        enemy.vy = Math.sin(enemy.chargeAngle) * spec.chargeSpeed * sm;
      }
    } else {
      enemy.vx *= Math.exp(-10 * dt);
      enemy.vy *= Math.exp(-10 * dt);
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'pace';
        enemy.aiTimer = 1.05;
      }
    }
  } else if (enemy.type === 'RIFT_BLADE') {
    const spec = ENEMY_TYPES.RIFT_BLADE;
    enemy.aiTimer -= dt;
    if (enemy.warpCooldown > 0) enemy.warpCooldown = Math.max(0, enemy.warpCooldown - dt);
    const slits = callbacks?.slits || [];
    if (enemy.aiState === 'pace') {
      const diff = shortestAngleDiff(enemy.facing, angleToPlayer);
      enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), 7.5 * dt);
      enemy.vx = (dxToPlayer / distToPlayer) * spec.speed * 0.72 * sm;
      enemy.vy = (dyToPlayer / distToPlayer) * spec.speed * 0.72 * sm;
      if (enemy.aiTimer <= 0) {
        if (slits.length >= 2 && enemy.warpCooldown <= 0) {
          const entry = slits.reduce((a, b) => (Math.hypot(a.x - enemy.x, a.y - enemy.y) < Math.hypot(b.x - enemy.x, b.y - enemy.y) ? a : b));
          const dest = slits.find((s) => s.id === entry.pairId);
          if (dest) {
            enemy.x = dest.x + dest.nx * (enemy.radius + 22);
            enemy.y = Math.max(ARENA_BOUNDS.minY + 40, Math.min(ARENA_BOUNDS.maxY - 40, dest.y + (Math.random() - 0.5) * 40));
            enemy.warpCooldown = 2.6;
            callbacks?.onRiftBladeBlink?.(entry, dest, enemy);
          }
        }
        enemy.aiState = 'windup';
        enemy.aiTimer = 0.38;
        enemy.lungeAngle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
        enemy.facing = enemy.lungeAngle;
      }
    } else if (enemy.aiState === 'windup') {
      enemy.vx *= Math.exp(-10 * dt);
      enemy.vy *= Math.exp(-10 * dt);
      enemy.lungeAngle = angleToPlayer;
      enemy.facing = angleToPlayer;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'lunge';
        enemy.aiTimer = 0.30;
      }
    } else if (enemy.aiState === 'lunge') {
      enemy.vx = Math.cos(enemy.lungeAngle) * 420 * sm;
      enemy.vy = Math.sin(enemy.lungeAngle) * 420 * sm;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'pace';
        enemy.aiTimer = 1.2;
      }
    }
  } else if (enemy.type === 'PRISM_MAGE') {
    const spec = ENEMY_TYPES.PRISM_MAGE;
    enemy.aiTimer -= dt;
    enemy.facing = angleToPlayer;
    if (distToPlayer < 165) {
      enemy.vx = (-dxToPlayer / distToPlayer) * spec.speed * sm;
      enemy.vy = (-dyToPlayer / distToPlayer) * spec.speed * sm;
    } else if (distToPlayer > 280) {
      enemy.vx = (dxToPlayer / distToPlayer) * spec.speed * sm;
      enemy.vy = (dyToPlayer / distToPlayer) * spec.speed * sm;
    } else {
      enemy.vx = (-dyToPlayer / distToPlayer) * spec.speed * 0.85 * enemy.strafeSign * sm;
      enemy.vy = (dxToPlayer / distToPlayer) * spec.speed * 0.85 * enemy.strafeSign * sm;
    }
    if (enemy.aiTimer <= 0) {
      enemy.aiTimer = 2.15;
      callbacks?.onMageFire?.(enemy, angleToPlayer);
    }
  } else if (enemy.type === 'SLIT_SNIPER') {
    const spec = ENEMY_TYPES.SLIT_SNIPER;
    enemy.beamActive = false;
    enemy.aiTimer -= dt;
    enemy.vx *= Math.exp(-6 * dt);
    enemy.vy *= Math.exp(-6 * dt);
    const slits = callbacks?.slits || [];

    function updateSniperSlitBeam() {
      const targetSlit = slits.length >= 2
        ? slits.reduce((a, b) => (Math.hypot(a.x - enemy.x, a.y - enemy.y) < Math.hypot(b.x - enemy.x, b.y - enemy.y) ? a : b))
        : null;
      if (targetSlit) {
        const dest = slits.find((s) => s.id === targetSlit.pairId);
        if (dest) {
          enemy.aimAngle = Math.atan2(targetSlit.y - enemy.y, targetSlit.x - enemy.x);
          enemy.facing = enemy.aimAngle;
          enemy.beamEndX = targetSlit.x;
          enemy.beamEndY = targetSlit.y;
          const outAng = Math.atan2(player.y - dest.y, player.x - dest.x);
          const outHit = castSegmentRay(dest.x + dest.nx * 10, dest.y, outAng, allSegments);
          enemy.exitBeam = { x1: dest.x, y1: dest.y, x2: outHit.x, y2: outHit.y };
          return;
        }
      }
      enemy.exitBeam = null;
      const hit = castSegmentRay(enemy.x, enemy.y, enemy.aimAngle, allSegments);
      enemy.beamEndX = hit.x;
      enemy.beamEndY = hit.y;
    }

    if (enemy.aiState === 'cooldown') {
      enemy.exitBeam = null;
      enemy.facing = angleToPlayer;
      enemy.aimAngle = angleToPlayer;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'warn';
        enemy.aiTimer = 0.95 + (callbacks?.beamDampenerSec || 0);
        updateSniperSlitBeam();
        callbacks?.onLanceCharge?.();
      }
    } else if (enemy.aiState === 'warn') {
      updateSniperSlitBeam();
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'fire';
        enemy.aiTimer = 0.22;
        enemy.beamActive = true;
        callbacks?.onLanceFire?.();
      }
    } else if (enemy.aiState === 'fire') {
      enemy.beamActive = true;
      if (enemy.aiTimer <= 0) {
        enemy.beamActive = false;
        enemy.exitBeam = null;
        enemy.aiState = 'cooldown';
        enemy.aiTimer = 1.65;
      }
    }
  } else if (enemy.type === 'BULWARK') {
    const spec = ENEMY_TYPES.BULWARK;
    const targetAng = bullet.active ? Math.atan2(bullet.y - enemy.y, bullet.x - enemy.x) : angleToPlayer;
    const diff = shortestAngleDiff(enemy.facing, targetAng);
    enemy.facing += Math.sign(diff) * Math.min(Math.abs(diff), 2.1 * dt);
    enemy.vx = (dxToPlayer / distToPlayer) * spec.speed * sm;
    enemy.vy = (dyToPlayer / distToPlayer) * spec.speed * sm;
    if (enemy.shieldRecoil > 0) enemy.shieldRecoil = Math.max(0, enemy.shieldRecoil - dt * 20);
  } else if (enemy.type === 'CRUCIBLE') {
    const spec = ENEMY_TYPES.CRUCIBLE;
    enemy.aiTimer -= dt;
    enemy.facing = angleToPlayer;
    if (enemy.aiState === 'drift') {
      enemy.coreExposed = false;
      enemy.vx = (dxToPlayer / distToPlayer) * spec.speed * sm;
      enemy.vy = (dyToPlayer / distToPlayer) * spec.speed * sm;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'warn';
        enemy.aiTimer = 0.85;
        enemy.pulseX = enemy.x;
        enemy.pulseY = enemy.y;
      }
    } else if (enemy.aiState === 'warn') {
      enemy.vx *= Math.exp(-8 * dt);
      enemy.vy *= Math.exp(-8 * dt);
      enemy.pulseX = enemy.x;
      enemy.pulseY = enemy.y;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'fire';
        enemy.aiTimer = 0.22;
        callbacks?.onCruciblePulse?.(enemy);
      }
    } else if (enemy.aiState === 'fire') {
      enemy.vx = 0;
      enemy.vy = 0;
      if (enemy.aiTimer <= 0) {
        enemy.aiState = 'exposed';
        enemy.aiTimer = 1.25 + (callbacks?.crucibleWardSec || 0);
        enemy.coreExposed = true;
      }
    } else {
      enemy.vx *= Math.exp(-6 * dt);
      enemy.vy *= Math.exp(-6 * dt);
      enemy.coreExposed = true;
      if (enemy.aiTimer <= 0) {
        enemy.coreExposed = false;
        enemy.aiState = 'drift';
        enemy.aiTimer = 1.9;
      }
    }
  }

  // Soft separation steering against active peers
  let sepX = 0;
  let sepY = 0;
  for (let i = 0; i < allEnemies.length; i++) {
    const other = allEnemies[i];
    if (other === enemy || !other.alive || other.spawningTimer > 0) continue;
    const dx = enemy.x - other.x;
    const dy = enemy.y - other.y;
    const desiredDist = enemy.radius + other.radius + 28;
    const dist = Math.hypot(dx, dy);
    if (dist < desiredDist) {
      let nx = 0;
      let ny = 0;
      if (dist < 0.001) {
        const ang = ((enemy.uid * 1.618 + other.uid) % 6.283);
        nx = Math.cos(ang);
        ny = Math.sin(ang);
      } else {
        nx = dx / dist;
        ny = dy / dist;
      }
      const strength = (1 - dist / desiredDist) * 140;
      sepX += nx * strength;
      sepY += ny * strength;
    }
  }

  enemy.x += (enemy.vx + sepX) * dt;
  enemy.y += (enemy.vy + sepY) * dt;
  if (!Number.isFinite(enemy.x) || !Number.isFinite(enemy.y)) {
    enemy.x = ARENA_WIDTH * 0.5;
    enemy.y = ARENA_HEIGHT * 0.3;
    enemy.vx = 0;
    enemy.vy = 0;
  }
  resolveCircleArenaSegments(enemy, allSegments);

  enemy.rig.updateSpawnTelegraph(false, 1, enemy.x, enemy.y, enemy.facing, elapsed);
  enemy.rig.updateVisuals(enemy, dt, elapsed);
}
