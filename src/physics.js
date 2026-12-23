import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  WALL_SEGMENTS,
  ARENA_BOUNDS,
  PHYSICS_CONFIG,
  BULLET_CONFIG,
  TIER_CONFIG,
  PARRY_CONFIG,
  YANK_CONFIG,
  ENEMY_CONFIG,
} from './config.js';

function closestPointOnSegment(px, py, seg) {
  const vx = px - seg.ax;
  const vy = py - seg.ay;
  const proj = vx * seg.tx + vy * seg.ty;
  const clamped = Math.max(0, Math.min(seg.len, proj));
  const cx = seg.ax + seg.tx * clamped;
  const cy = seg.ay + seg.ty * clamped;
  const dx = px - cx;
  const dy = py - cy;
  return {
    cx,
    cy,
    distSq: dx * dx + dy * dy,
  };
}

export function pointToSegmentDistSq(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) {
    const ox = px - x1;
    const oy = py - y1;
    return ox * ox + oy * oy;
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  const ox = px - cx;
  const oy = py - cy;
  return ox * ox + oy * oy;
}

export function resolveCircleArenaSegments(entity, segments = WALL_SEGMENTS) {
  if (!entity) return;
  const r = entity.radius || 16;
  const rSq = r * r;
  if (!Number.isFinite(entity.x) || !Number.isFinite(entity.y)) {
    entity.x = ARENA_WIDTH * 0.5;
    entity.y = ARENA_HEIGHT * 0.5;
    entity.vx = 0;
    entity.vy = 0;
  }

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      if (!seg || !(seg.len > 1e-6)) continue;
      const hit = closestPointOnSegment(entity.x, entity.y, seg);
      if (hit.distSq < rSq) {
        const dist = Math.sqrt(hit.distSq);
        const pen = r - dist;
        entity.x += seg.nx * pen;
        entity.y += seg.ny * pen;

        const vn = entity.vx * seg.nx + entity.vy * seg.ny;
        if (vn < 0) {
          entity.vx -= vn * seg.nx;
          entity.vy -= vn * seg.ny;
        }
      }
    }
  }

  entity.x = Math.max(ARENA_BOUNDS.minX + r, Math.min(ARENA_BOUNDS.maxX - r, entity.x));
  entity.y = Math.max(ARENA_BOUNDS.minY + r, Math.min(ARENA_BOUNDS.maxY - r, entity.y));
}

export function resolveCircleVoidZones(entity, voidZones = []) {
  if (!entity || !voidZones || voidZones.length === 0) return;
  const r = entity.radius || 16;
  for (let i = 0; i < voidZones.length; i++) {
    const v = voidZones[i];
    const cx = Math.max(v.x, Math.min(v.x + v.w, entity.x));
    const cy = Math.max(v.y, Math.min(v.y + v.h, entity.y));
    let dx = entity.x - cx;
    let dy = entity.y - cy;
    let distSq = dx * dx + dy * dy;
    if (distSq < r * r) {
      if (distSq < 1e-6) {
        const left = Math.abs(entity.x - v.x);
        const right = Math.abs(v.x + v.w - entity.x);
        const top = Math.abs(entity.y - v.y);
        const bot = Math.abs(v.y + v.h - entity.y);
        const m = Math.min(left, right, top, bot);
        if (m === left) { entity.x = v.x - r; }
        else if (m === right) { entity.x = v.x + v.w + r; }
        else if (m === top) { entity.y = v.y - r; }
        else { entity.y = v.y + v.h + r; }
      } else {
        const d = Math.sqrt(distSq);
        const pen = r - d;
        entity.x += (dx / d) * pen;
        entity.y += (dy / d) * pen;
      }
    }
  }
}

/**
 * 2-Pass Mass-Weighted Hard Pairwise Separation + Post-Separation Wall/Obstacle Re-Clamp
 */
export function separateEnemies(enemies, allSegments) {
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < enemies.length; i++) {
      const a = enemies[i];
      if (!a.alive || a.spawningTimer > 0) continue;

      for (let j = i + 1; j < enemies.length; j++) {
        const b = enemies[j];
        if (!b.alive || b.spawningTimer > 0) continue;

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius + 3;
        const dist = Math.hypot(dx, dy);

        if (dist < minDist) {
          let nx = 0;
          let ny = 0;
          if (dist < 0.001) {
            const angle = ((a.uid * 1.618 + b.uid) % 6.283);
            nx = Math.cos(angle);
            ny = Math.sin(angle);
          } else {
            nx = dx / dist;
            ny = dy / dist;
          }

          const overlap = minDist - dist;
          const mA = a.mass || 1.0;
          const mB = b.mass || 1.0;
          const totalM = mA + mB;
          const wA = mB / totalM;
          const wB = mA / totalM;

          a.x -= nx * overlap * wA;
          a.y -= ny * overlap * wA;
          b.x += nx * overlap * wB;
          b.y += ny * overlap * wB;
        }
      }
    }
  }

  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e.alive || e.spawningTimer > 0) continue;
    resolveCircleArenaSegments(e, allSegments);
  }
}

export function applyMagneticYank(bullet, playerX, playerY, dt, yankSpeedMult = 1.0) {
  if (!bullet.active || bullet.capturedBy || dt <= 0) return;

  const tx = playerX - bullet.x;
  const ty = playerY - bullet.y;
  const dist = Math.hypot(tx, ty);
  if (dist < 1) return;

  const toPlayerX = tx / dist;
  const toPlayerY = ty / dist;

  const curAngle = Math.atan2(bullet.vy, bullet.vx);
  const velDirX = Math.cos(curAngle);
  const velDirY = Math.sin(curAngle);
  const targetAngle = Math.atan2(toPlayerY, toPlayerX);

  const diff = Math.atan2(
    Math.sin(targetAngle - curAngle),
    Math.cos(targetAngle - curAngle)
  );

  const tierCfg = TIER_CONFIG[bullet.tier] || TIER_CONFIG[1];
  let turnRate = tierCfg.yankTurnRate;

  const alignment = Math.abs(toPlayerX * velDirX + toPlayerY * velDirY);
  if (dist < YANK_CONFIG.antiOrbitDistance && alignment < YANK_CONFIG.tangentDotThreshold) {
    turnRate *= YANK_CONFIG.antiOrbitBoost;
  }

  const maxStep = turnRate * (Number.isFinite(yankSpeedMult) ? yankSpeedMult : 1.0) * dt;
  const nextAngle = curAngle + Math.sign(diff) * Math.min(Math.abs(diff), maxStep);
  const spdMult = Number.isFinite(yankSpeedMult) ? yankSpeedMult : 1.0;

  bullet.vx = Math.cos(nextAngle) * bullet.speed * spdMult;
  bullet.vy = Math.sin(nextAngle) * bullet.speed * spdMult;
}

export function checkParryCatch(bullet, player, parryScale = 1) {
  if (!bullet.active || bullet.capturedBy) return false;
  if (player.parryActiveTimer <= 0 && (player.parryBufferTimer || 0) <= 0) {
    return false;
  }
  if (player.crownId !== 'twin' && player.parryAlreadyHit) {
    return false;
  }
  if (bullet._lastParriedSlash === player.slashCount && player.slashCount > 0 && player.parryBufferTimer <= 0) {
    return false;
  }
  const dashBonus = (player.dashParryWindow || 0) > 0 ? 1.10 : 1.0;
  const dist = Math.hypot(bullet.x - player.x, bullet.y - player.y);
  return dist <= PARRY_CONFIG.catchRadius * parryScale * dashBonus;
}

export function applyHeavySnapGrapple(player, bullet, allSegments, dt, grappleSpeed = 540) {
  if (!bullet?.active || bullet.capturedBy) return;
  const dx = bullet.x - player.x;
  const dy = bullet.y - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 26) return;
  const nx = dx / dist;
  const ny = dy / dist;
  const step = Math.min(dist - 26, grappleSpeed * dt);
  player.x += nx * step;
  player.y += ny * step;
  player.vx = nx * grappleSpeed;
  player.vy = ny * grappleSpeed;
  resolveCircleArenaSegments(player, allSegments);
}

export function checkArmoredRamEnemies(player, enemies, allSegments, onRamHit) {
  if (player.grappleArmorTimer <= 0 || !enemies) return;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e.alive || e.spawningTimer > 0 || e.ramCooldown > 0) continue;
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dist = Math.hypot(dx, dy);
    const minDist = player.radius + e.radius + 6;
    if (dist <= minDist) {
      e.ramCooldown = 0.35;
      const nx = dist > 0.001 ? dx / dist : 0;
      const ny = dist > 0.001 ? dy / dist : -1;
      if (e.type === 'DART') {
        onRamHit?.(e, true, nx, ny);
      } else {
        e.x += nx * 28;
        e.y += ny * 28;
        e.stunTimer = Math.max(e.stunTimer || 0, 0.45);
        resolveCircleArenaSegments(e, allSegments);
        onRamHit?.(e, false, nx, ny);
      }
    }
  }
}

export function findParryLockTarget(player, bullet, enemies, gates = [], pillars = [], aimAngle = null, excludedIds = null) {
  const baseAngle = aimAngle !== null ? aimAngle : (typeof player.moveAngle === 'number' ? player.moveAngle : -Math.PI / 2);
  const originX = bullet?.active ? bullet.x : player.x;
  const originY = bullet?.active ? bullet.y : player.y;

  let bestEnemy = null;
  let bestScore = Infinity;

  if (enemies) {
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.alive || e.spawningTimer > 0) continue;
      if (excludedIds && excludedIds.has(e.uid)) continue;
      const dx = e.x - originX;
      const dy = e.y - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > 760 || dist < 1) continue;
      const ang = Math.atan2(dy, dx);
      const absDiff = Math.abs(Math.atan2(Math.sin(ang - baseAngle), Math.cos(ang - baseAngle)));
      if (absDiff > 0.45) continue; // +/- 26 deg sniper cone
      const score = absDiff * 2.2 + (dist / 800) * 0.6 + (e.isApex ? -0.08 : 0);
      if (score < bestScore) {
        bestScore = score;
        bestEnemy = e;
      }
    }
  }

  if (bestEnemy) {
    const predX = Math.max(30, Math.min(510, bestEnemy.x + (bestEnemy.vx || 0) * 0.07));
    const predY = Math.max(30, Math.min(930, bestEnemy.y + (bestEnemy.vy || 0) * 0.07));
    return {
      kind: 'enemy',
      id: bestEnemy.uid,
      x: bestEnemy.x,
      y: bestEnemy.y,
      radius: bestEnemy.radius,
      angle: Math.atan2(predY - originY, predX - originX),
    };
  }

  // Interactive Prop Fallback (+/- 16 deg = 0.28 rad)
  let bestProp = null;
  let bestPropScore = Infinity;
  for (let i = 0; i < gates.length; i++) {
    const g = gates[i];
    const mx = (g.ax + g.bx) * 0.5;
    const my = (g.ay + g.by) * 0.5;
    const ang = Math.atan2(my - originY, mx - originX);
    const absDiff = Math.abs(Math.atan2(Math.sin(ang - baseAngle), Math.cos(ang - baseAngle)));
    if (absDiff <= 0.28 && absDiff < bestPropScore) {
      bestPropScore = absDiff;
      bestProp = { kind: 'prop', id: g.id, x: mx, y: my, radius: 18, angle: ang };
    }
  }
  for (let i = 0; i < pillars.length; i++) {
    const p = pillars[i];
    const ang = Math.atan2(p.cy - originY, p.cx - originX);
    const absDiff = Math.abs(Math.atan2(Math.sin(ang - baseAngle), Math.cos(ang - baseAngle)));
    if (absDiff <= 0.28 && absDiff < bestPropScore) {
      bestPropScore = absDiff;
      bestProp = { kind: 'prop', id: p.id, x: p.cx, y: p.cy, radius: p.r || 24, angle: ang };
    }
  }
  return bestProp;
}

export function computeParryRedirectAngle(input, player, bullet, bossState = null, rallyAssist = false, lockContext = null) {
  const baseAngle = typeof player.moveAngle === 'number' ? player.moveAngle : -Math.PI / 2;

  // Room 10 Boss Rally Lock-On Assist (Zero RNG)
  if (bossState?.active && bossState.alive) {
    if (rallyAssist) {
      const leadX = bossState.x + bossState.vx * 0.14;
      const bossAngle = Math.atan2(bossState.y - bullet.y, leadX - bullet.x);
      const diff = Math.abs(Math.atan2(Math.sin(bossAngle - baseAngle), Math.cos(bossAngle - baseAngle)));
      if (diff <= 0.62) {
        return { angle: bossAngle, lockedId: null };
      }
    }
    return { angle: baseAngle, lockedId: null };
  }

  // Sniper-Cone Lock (Zero Parry RNG)
  if (lockContext) {
    const target = findParryLockTarget(
      player,
      bullet,
      lockContext.enemies,
      lockContext.gates,
      lockContext.pillars,
      baseAngle,
      lockContext.excludedIds
    );
    if (target) {
      return { angle: target.angle, lockedId: target.kind === 'enemy' ? target.id : null };
    }
    if (lockContext.excludedIds && lockContext.excludedIds.size > 0) {
      return { angle: baseAngle + 0.05, lockedId: null };
    }
  }

  return { angle: baseAngle, lockedId: null };
}

export function checkTier3SelfHit(bullet, player) {
  if (
    !bullet.active ||
    bullet.safeClear ||
    bullet.capturedBy ||
    bullet.hostileToPlayer ||
    bullet.tier !== 3 ||
    bullet.parryGraceTimer > 0 ||
    player.parryActiveTimer > 0 ||
    player.dashTimer > 0
  ) {
    return false;
  }
  const dist = Math.hypot(bullet.x - player.x, bullet.y - player.y);
  return dist < player.radius + bullet.radius - 2;
}

export function checkHostileBulletHit(bullet, player) {
  if (!bullet.active || bullet.safeClear || bullet.capturedBy || !bullet.hostileToPlayer || player.parryActiveTimer > 0 || player.dashTimer > 0) {
    return false;
  }
  const dist = Math.hypot(bullet.x - player.x, bullet.y - player.y);
  return dist < player.radius + bullet.radius;
}

export function checkPlayerEnemyContact(player, enemy) {
  if (!enemy.alive || enemy.spawningTimer > 0) return false;
  const dist = Math.hypot(player.x - enemy.x, player.y - enemy.y);
  return dist < player.radius + enemy.radius - 2;
}

export function checkLanceBeamHit(enemy, player) {
  if (!enemy.alive || enemy.type !== 'LANCE' || !enemy.beamActive) return false;
  const hitR = player.radius + 5;
  if (pointToSegmentDistSq(player.x, player.y, enemy.x, enemy.y, enemy.beamEndX, enemy.beamEndY) <= hitR * hitR) {
    return true;
  }
  if (enemy.isApex && enemy.beamEndX2 !== undefined) {
    if (pointToSegmentDistSq(player.x, player.y, enemy.x, enemy.y, enemy.beamEndX2, enemy.beamEndY2) <= hitR * hitR) {
      return true;
    }
  }
  return false;
}

export function checkSlitSniperBeamHit(enemy, player) {
  if (!enemy?.alive || enemy.type !== 'SLIT_SNIPER' || !enemy.beamActive) return false;
  if (player.dashTimer > 0) return false;
  const hitR = player.radius + 5;
  if (pointToSegmentDistSq(player.x, player.y, enemy.x, enemy.y, enemy.beamEndX, enemy.beamEndY) <= hitR * hitR) {
    return true;
  }
  if (enemy.exitBeam) {
    const eb = enemy.exitBeam;
    if (pointToSegmentDistSq(player.x, player.y, eb.x1, eb.y1, eb.x2, eb.y2) <= hitR * hitR) {
      return true;
    }
  }
  return false;
}

export function checkCruciblePulseHit(enemy, player) {
  if (!enemy?.alive || enemy.type !== 'CRUCIBLE' || enemy.aiState !== 'fire') return false;
  if (player.dashTimer > 0) return false;
  const hitR = (enemy.pulseRadius || 96) + player.radius * 0.5;
  const dx = player.x - enemy.pulseX;
  const dy = player.y - enemy.pulseY;
  return dx * dx + dy * dy <= hitR * hitR;
}

export function checkBossCleaveHit(boss, player) {
  if (!boss?.active || !boss.alive || boss.cleaveState !== 'fire') return false;
  return Math.abs(player.y - boss.cleaveY) <= player.radius + 9;
}

export function checkBossInkWaveHit(boss, player) {
  if (!boss?.active || !boss.alive || !boss.inkWaves || player.dashTimer > 0) return false;
  for (let i = 0; i < boss.inkWaves.length; i++) {
    const w = boss.inkWaves[i];
    const perp = w.angle + Math.PI * 0.5;
    const px = Math.cos(perp);
    const py = Math.sin(perp);
    const ax = w.x - px * w.halfWidth;
    const ay = w.y - py * w.halfWidth;
    const bx = w.x + px * w.halfWidth;
    const by = w.y + py * w.halfWidth;
    const hitR = player.radius + 10;
    if (pointToSegmentDistSq(player.x, player.y, ax, ay, bx, by) <= hitR * hitR) {
      return true;
    }
  }
  return false;
}

export function checkBossChalkLineHit(boss, player) {
  if (!boss?.active || !boss.alive || !boss.chalkLines || player.dashTimer > 0) return false;
  const hitR = player.radius + 8;
  for (let i = 0; i < boss.chalkLines.length; i++) {
    const cl = boss.chalkLines[i];
    if (cl.state !== 'fire') continue;
    if (pointToSegmentDistSq(player.x, player.y, cl.x1, cl.y1, cl.x2, cl.y2) <= hitR * hitR) {
      return true;
    }
  }
  return false;
}

export function checkBossRiftTearHit(boss, player) {
  if (!boss?.active || !boss.alive || !boss.riftTears || player.dashTimer > 0) return false;
  const hitR = player.radius + 8;
  for (let i = 0; i < boss.riftTears.length; i++) {
    const rt = boss.riftTears[i];
    if (rt.state !== 'fire') continue;
    if (pointToSegmentDistSq(player.x, player.y, rt.x1, rt.y1, rt.x2, rt.y2) <= hitR * hitR) {
      return true;
    }
  }
  return false;
}

export function stepBulletPhysics(bullet, dt, allSegments, enemies, callbacks, boss = null) {
  if (!bullet.active || bullet.capturedBy || !Number.isFinite(dt) || dt <= 0) return 0;
  if (!Number.isFinite(bullet.x) || !Number.isFinite(bullet.y) || !Number.isFinite(bullet.vx) || !Number.isFinite(bullet.vy)) {
    bullet.x = ARENA_WIDTH * 0.5;
    bullet.y = ARENA_HEIGHT * 0.5;
    bullet.vx = 0;
    bullet.vy = -(bullet.speed || 560);
  }

  const speed = bullet.speed;
  const r = bullet.radius;
  const rSq = r * r;
  const steps = Math.min(
    64,
    Math.max(1, Math.ceil((speed * dt) / (r * PHYSICS_CONFIG.subStepFactor)))
  );
  const subDt = dt / steps;
  if (bullet.warpCooldown > 0) {
    bullet.warpCooldown = Math.max(0, bullet.warpCooldown - dt);
  }

  for (let s = 0; s < steps; s++) {
    bullet.x += bullet.vx * subDt;
    bullet.y += bullet.vy * subDt;

    if (callbacks?.slits && bullet.isPrimary && (bullet.warpCooldown || 0) <= 0) {
      for (let sIdx = 0; sIdx < callbacks.slits.length; sIdx++) {
        const sl = callbacks.slits[sIdx];
        const half = (sl.len || 88) * 0.5;
        if (Math.abs(bullet.x - sl.x) <= r + 14 && Math.abs(bullet.y - sl.y) <= half) {
          const dest = callbacks.slits.find((other) => other.id === sl.pairId);
          if (dest) {
            const relY = bullet.y - sl.y;
            bullet.x = dest.x + dest.nx * (r + 18);
            bullet.y = Math.max(ARENA_BOUNDS.minY + r + 4, Math.min(ARENA_BOUNDS.maxY - r - 4, dest.y + relY));
            bullet.warpCooldown = 0.22;
            bullet.bouncesSinceParry = (bullet.bouncesSinceParry || 0) + 1;
            sl.flash = 1;
            dest.flash = 1;
            callbacks.onSlitWarp?.(sl, dest, bullet);
            break;
          }
        }
      }
    }

    if (callbacks?.gates && bullet.isPrimary && (bullet.gateCooldown || 0) <= 0) {
      for (let g = 0; g < callbacks.gates.length; g++) {
        const gate = callbacks.gates[g];
        const gateHitR = r + 6;
        if (pointToSegmentDistSq(bullet.x, bullet.y, gate.ax, gate.ay, gate.bx, gate.by) <= gateHitR * gateHitR) {
          callbacks.onGateCross?.(gate, bullet);
          break;
        }
      }
    }

    if (callbacks?.prisms && bullet.isPrimary && !bullet.hostileToPlayer) {
      for (let p = 0; p < callbacks.prisms.length; p++) {
        const prism = callbacks.prisms[p];
        if (prism.cooldown > 0) continue;
        const pHitR = (prism.r || 15) + r;
        const pdx = bullet.x - prism.cx;
        const pdy = bullet.y - prism.cy;
        if (pdx * pdx + pdy * pdy <= pHitR * pHitR) {
          prism.cooldown = 3.0 * (callbacks?.prismCdMult || 1.0);
          callbacks.onPrismTrigger?.(prism, bullet);
          break;
        }
      }
    }

    if (callbacks?.kegs) {
      for (let k = 0; k < callbacks.kegs.length; k++) {
        const keg = callbacks.kegs[k];
        if (keg.detonated) continue;
        const kHitR = (keg.r || 16) + r;
        const kdx = bullet.x - keg.cx;
        const kdy = bullet.y - keg.cy;
        const kDistSq = kdx * kdx + kdy * kdy;
        if (kDistSq <= kHitR * kHitR) {
          if (bullet.tier >= 2 || (bullet.bouncesSinceParry || 0) >= 1) {
            callbacks.onKegDetonate?.(keg);
          } else {
            if (!keg.armed) callbacks.onKegIgnite?.(keg);
            const kDist = Math.sqrt(kDistSq) || 1;
            const nx = kdx / kDist;
            const ny = kdy / kDist;
            bullet.x = keg.cx + nx * (kHitR + 2);
            bullet.y = keg.cy + ny * (kHitR + 2);
            const vn = bullet.vx * nx + bullet.vy * ny;
            if (vn < 0) {
              bullet.vx -= 2 * vn * nx;
              bullet.vy -= 2 * vn * ny;
            }
          }
        }
      }
    }

    for (let i = 0; i < allSegments.length; i++) {
      const seg = allSegments[i];
      const hit = closestPointOnSegment(bullet.x, bullet.y, seg);

      if (hit.distSq < rSq) {
        if (seg.pillarId && bullet.isPrimary && !bullet.hostileToPlayer && (bullet.tier >= 2 || bullet.crownId === 'heavy')) {
          callbacks?.onPillarShatter?.(seg.pillarId, hit.cx, hit.cy);
          break;
        }

        const dist = Math.sqrt(hit.distSq);
        const pushOut = r - dist + PHYSICS_CONFIG.wallPushBias;
        bullet.x += seg.nx * pushOut;
        bullet.y += seg.ny * pushOut;

        const vn = bullet.vx * seg.nx + bullet.vy * seg.ny;
        if (vn < 0) {
          bullet.vx -= 2 * vn * seg.nx;
          bullet.vy -= 2 * vn * seg.ny;

          let outAngle = Math.atan2(bullet.vy, bullet.vx);
          // Bounce #1 stays 100% pure specular for 1-bounce Aim Laser accuracy;
          // Bounce #2+ applies subtle natural surface drift +/- 0.015 rad
          if (bullet.bounces >= 1) {
            outAngle += (Math.random() * 2 - 1) * 0.015;
          }

          let vxTest = Math.cos(outAngle) * speed;
          let vyTest = Math.sin(outAngle) * speed;

          // Axis-Trap Rescue: break pure horizontal/vertical infinite loops
          if (Math.abs(vxTest) < speed * 0.085 || Math.abs(vyTest) < speed * 0.085) {
            const toCenterAngle = Math.atan2(480 - bullet.y, 270 - bullet.x);
            const cross = Math.cos(outAngle) * Math.sin(toCenterAngle) - Math.sin(outAngle) * Math.cos(toCenterAngle);
            const sign = cross >= 0 ? 1 : -1;
            outAngle += sign * (0.07 + Math.random() * 0.04);
            vxTest = Math.cos(outAngle) * speed;
            vyTest = Math.sin(outAngle) * speed;
          }

          bullet.vx = vxTest;
          bullet.vy = vyTest;
          bullet.bouncesSinceParry = (bullet.bouncesSinceParry || 0) + 1;

          if (seg.pillarId) {
            callbacks?.onPillarPing?.(seg.pillarId, hit.cx, hit.cy);
          }
          callbacks?.onWallBounce?.(hit.cx, hit.cy, seg);
        }
      }
    }

    if (enemies) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive || e.spawningTimer > 0 || e.hitCooldown > 0) continue;

        const dx = bullet.x - e.x;
        const dy = bullet.y - e.y;
        const distSq = dx * dx + dy * dy;

        if (
          e.type === 'VEX' &&
          bullet.tier === 1 &&
          bullet.crownId !== 'heavy' &&
          !bullet.hostileToPlayer &&
          !e.capturedBullet &&
          e.postReleaseGrace <= 0
        ) {
          const capR = 48 + r;
          if (distSq <= capR * capR) {
            callbacks?.onVexCapture?.(e);
            return steps;
          }
        }

        const hitR = e.radius + r;
        if (distSq <= hitR * hitR) {
          const dist = Math.sqrt(distSq) || 1;
          const nx = dx / dist;
          const ny = dy / dist;

          if (e.type === 'AEGIS') {
            const impactAngle = Math.atan2(ny, nx);
            const diff = Math.abs(
              Math.atan2(Math.sin(impactAngle - e.facing), Math.cos(impactAngle - e.facing))
            );
            const frontArc = (70 * Math.PI) / 180;

            if (diff <= frontArc && bullet.tier === 1 && bullet.crownId !== 'heavy' && !e.shieldStripped && !callbacks?.comboShieldBreak) {
              bullet.x = e.x + nx * (hitR + 2);
              bullet.y = e.y + ny * (hitR + 2);
              const vn = bullet.vx * nx + bullet.vy * ny;
              if (vn < 0) {
                bullet.vx -= 2 * vn * nx;
                bullet.vy -= 2 * vn * ny;
                const vLen = Math.hypot(bullet.vx, bullet.vy) || 1;
                bullet.vx = (bullet.vx / vLen) * bullet.speed;
                bullet.vy = (bullet.vy / vLen) * bullet.speed;
              }
              e.hitCooldown = ENEMY_CONFIG.pierceHitCooldown;
              e.shieldRecoil = 4;
              callbacks?.onShieldDeflect?.(e, bullet.x, bullet.y, nx, ny);
              continue;
            }

            e.hitCooldown = ENEMY_CONFIG.pierceHitCooldown;
            callbacks?.onEnemyKill?.(e, diff <= frontArc);
            if (bullet.tier === 1) {
              bullet.x = e.x + nx * (hitR + 1);
              bullet.y = e.y + ny * (hitR + 1);
              const vn = bullet.vx * nx + bullet.vy * ny;
              if (vn < 0) {
                bullet.vx -= 2 * vn * nx;
                bullet.vy -= 2 * vn * ny;
              }
            }
            continue;
          }

          if (e.type === 'RONIN') {
            const impactAngle = Math.atan2(ny, nx);
            const diff = Math.abs(
              Math.atan2(Math.sin(impactAngle - e.facing), Math.cos(impactAngle - e.facing))
            );
            const frontArc = (75 * Math.PI) / 180;
            if (
              diff <= frontArc &&
              bullet.tier <= 1 &&
              (bullet.bouncesSinceParry || 0) === 0 &&
              !bullet.hostileToPlayer &&
              (e.deflectCooldown || 0) <= 0
            ) {
              e.deflectCooldown = 0.35;
              e.deflectFlash = 0.18;
              e.hitCooldown = 0.12;
              callbacks?.onRoninDeflect?.(e, bullet, r);
              return steps;
            }
            e.hitCooldown = ENEMY_CONFIG.pierceHitCooldown;
            callbacks?.onEnemyKill?.(e, false);
            continue;
          }

          if (e.type === 'RAM') {
            if (bullet.tier <= 1 && (bullet.bouncesSinceParry || 0) === 0 && (e.stunTimer || 0) <= 0) {
              bullet.x = e.x + nx * (hitR + 2);
              bullet.y = e.y + ny * (hitR + 2);
              const vn = bullet.vx * nx + bullet.vy * ny;
              if (vn < 0) {
                bullet.vx -= 2 * vn * nx;
                bullet.vy -= 2 * vn * ny;
                const vLen = Math.hypot(bullet.vx, bullet.vy) || 1;
                bullet.vx = (bullet.vx / vLen) * bullet.speed;
                bullet.vy = (bullet.vy / vLen) * bullet.speed;
              }
              e.hitCooldown = ENEMY_CONFIG.pierceHitCooldown;
              callbacks?.onShieldDeflect?.(e, bullet.x, bullet.y, nx, ny);
              continue;
            }
            const dmg = (e.stunTimer || 0) > 0 ? 2 : 1;
            e.hp = Math.max(0, (e.hp || 1) - dmg);
            e.hitCooldown = 0.22;
            if (e.hp <= 0) {
              callbacks?.onEnemyKill?.(e, true);
            } else {
              callbacks?.onShieldDeflect?.(e, bullet.x, bullet.y, nx, ny);
            }
            continue;
          }

          if (e.type === 'BULWARK') {
            const impactAngle = Math.atan2(ny, nx);
            const diff = Math.abs(
              Math.atan2(Math.sin(impactAngle - e.facing), Math.cos(impactAngle - e.facing))
            );
            const frontArc = (95 * Math.PI) / 180;
            const isDeflectable =
              !callbacks?.comboShieldBreak && (
                bullet.tier <= 1 ||
                (bullet.tier === 2 && (bullet.bouncesSinceParry || 0) === 0)
              );

            if (diff <= frontArc && isDeflectable && !bullet.hostileToPlayer) {
              bullet.x = e.x + nx * (hitR + 2);
              bullet.y = e.y + ny * (hitR + 2);
              const vn = bullet.vx * nx + bullet.vy * ny;
              if (vn < 0) {
                bullet.vx -= 2 * vn * nx;
                bullet.vy -= 2 * vn * ny;
                const vLen = Math.hypot(bullet.vx, bullet.vy) || 1;
                bullet.vx = (bullet.vx / vLen) * bullet.speed;
                bullet.vy = (bullet.vy / vLen) * bullet.speed;
              }
              e.hitCooldown = ENEMY_CONFIG.pierceHitCooldown;
              e.shieldRecoil = 5;
              callbacks?.onShieldDeflect?.(e, bullet.x, bullet.y, nx, ny);
              continue;
            }

            e.hp = Math.max(0, (e.hp || 1) - 1);
            e.hitCooldown = 0.20;
            if (e.hp <= 0) {
              callbacks?.onEnemyKill?.(e, diff <= frontArc);
            } else {
              callbacks?.onShieldDeflect?.(e, bullet.x, bullet.y, nx, ny);
            }
            continue;
          }

          if (e.type === 'CRUCIBLE') {
            if (!e.coreExposed && bullet.tier <= 1 && (bullet.bouncesSinceParry || 0) === 0 && !bullet.hostileToPlayer) {
              bullet.x = e.x + nx * (hitR + 2);
              bullet.y = e.y + ny * (hitR + 2);
              const vn = bullet.vx * nx + bullet.vy * ny;
              if (vn < 0) {
                bullet.vx -= 2 * vn * nx;
                bullet.vy -= 2 * vn * ny;
                const vLen = Math.hypot(bullet.vx, bullet.vy) || 1;
                bullet.vx = (bullet.vx / vLen) * bullet.speed;
                bullet.vy = (bullet.vy / vLen) * bullet.speed;
              }
              e.hitCooldown = ENEMY_CONFIG.pierceHitCooldown;
              callbacks?.onShieldDeflect?.(e, bullet.x, bullet.y, nx, ny);
              continue;
            }
            const dmg = e.coreExposed ? 2 : 1;
            e.hp = Math.max(0, (e.hp || 1) - dmg);
            e.hitCooldown = 0.20;
            if (e.hp <= 0) {
              callbacks?.onEnemyKill?.(e, true);
            } else {
              callbacks?.onShieldDeflect?.(e, bullet.x, bullet.y, nx, ny);
            }
            continue;
          }

          e.hitCooldown = ENEMY_CONFIG.pierceHitCooldown;
          callbacks?.onEnemyKill?.(e, false);
          if (bullet.tier === 1 && !bullet.hostileToPlayer) {
            bullet.x = e.x + nx * (hitR + 1);
            bullet.y = e.y + ny * (hitR + 1);
            const vn = bullet.vx * nx + bullet.vy * ny;
            if (vn < 0) {
              bullet.vx -= 2 * vn * nx;
              bullet.vy -= 2 * vn * ny;
              const vLen = Math.hypot(bullet.vx, bullet.vy) || 1;
              bullet.vx = (bullet.vx / vLen) * bullet.speed;
              bullet.vy = (bullet.vy / vLen) * bullet.speed;
            }
          }
        }
      }
    }

    if (boss?.active && boss.alive && !bullet.hostileToPlayer && boss.hitCooldown <= 0 && boss.feintTimer <= 0 && boss.blinkVolleyTimer <= 0) {
      const bdx = bullet.x - boss.x;
      const bdy = bullet.y - boss.y;
      const hitR = boss.radius + r;
      if (bdx * bdx + bdy * bdy <= hitR * hitR) {
        callbacks?.onBossHit?.();
        if (bullet.capturedBy || bullet.hostileToPlayer) {
          return steps;
        }
      }
    }

    bullet.x = Math.max(ARENA_BOUNDS.minX + r, Math.min(ARENA_BOUNDS.maxX - r, bullet.x));
    bullet.y = Math.max(ARENA_BOUNDS.minY + r, Math.min(ARENA_BOUNDS.maxY - r, bullet.y));

    bullet.sampleTrailPoint();
  }

  return steps;
}

/**
 * Secondary Projectiles & Hazard Collisions (Phantoms, Shards, Tether Wires, Mines)
 */
export function stepSecondaryProjectiles(mutationFx, dt, allSegments, enemies, callbacks, boss = null) {
  // 1. Prism Split Phantoms (never trigger onBounce / onParry)
  for (let i = mutationFx.phantoms.length - 1; i >= 0; i--) {
    const p = mutationFx.phantoms[i];
    p.life -= dt;
    if (p.life <= 0) {
      mutationFx.phantoms.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    let destroyed = false;
    for (let s = 0; s < allSegments.length; s++) {
      const seg = allSegments[s];
      const hit = closestPointOnSegment(p.x, p.y, seg);
      if (hit.distSq < p.radius * p.radius) {
        if (p.bouncesLeft > 0) {
          p.bouncesLeft--;
          const dist = Math.sqrt(hit.distSq);
          p.x += seg.nx * (p.radius - dist + 0.5);
          p.y += seg.ny * (p.radius - dist + 0.5);
          const vn = p.vx * seg.nx + p.vy * seg.ny;
          if (vn < 0) {
            p.vx -= 2 * vn * seg.nx;
            p.vy -= 2 * vn * seg.ny;
          }
        } else {
          destroyed = true;
          break;
        }
      }
    }
    if (destroyed) {
      if (callbacks?.hasShatterPrism) {
        const ang = Math.atan2(p.vy, p.vx);
        mutationFx.spawnGlassShard(p.x, p.y, ang - 0.52);
        mutationFx.spawnGlassShard(p.x, p.y, ang + 0.52);
      }
      mutationFx.phantoms.splice(i, 1);
      continue;
    }

    if (boss?.active && boss.alive) {
      const bHitR = boss.radius + p.radius;
      const bdx = p.x - boss.x;
      const bdy = p.y - boss.y;
      if (bdx * bdx + bdy * bdy <= bHitR * bHitR) {
        callbacks?.onBossPassiveChip?.('prism_split');
        mutationFx.phantoms.splice(i, 1);
        continue;
      }
    }

    for (let j = 0; j < enemies.length; j++) {
      const e = enemies[j];
      if (!e.alive || e.spawningTimer > 0) continue;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const hitR = e.radius + p.radius;
      if (dx * dx + dy * dy <= hitR * hitR) {
        if (e.type === 'AEGIS' && !p.canShatter) {
          const impAng = Math.atan2(dy, dx);
          const diff = Math.abs(Math.atan2(Math.sin(impAng - e.facing), Math.cos(impAng - e.facing)));
          if (diff <= (70 * Math.PI) / 180) {
            const nx = dx / (Math.hypot(dx, dy) || 1);
            const ny = dy / (Math.hypot(dx, dy) || 1);
            const vn = p.vx * nx + p.vy * ny;
            if (vn < 0) {
              p.vx -= 2 * vn * nx;
              p.vy -= 2 * vn * ny;
            }
            continue;
          }
        }
        callbacks?.onSecondaryKill?.(e, false);
        if (callbacks?.hasShatterPrism) {
          const ang = Math.atan2(p.vy, p.vx);
          mutationFx.spawnGlassShard(p.x, p.y, ang - 0.52);
          mutationFx.spawnGlassShard(p.x, p.y, ang + 0.52);
        }
        mutationFx.phantoms.splice(i, 1);
        break;
      }
    }
  }

  // 1b. Split Prism Phantom Shards (isolated from main bullet, max 1 bounce, 1.4s life)
  if (mutationFx.phantomShards) {
    for (let i = mutationFx.phantomShards.length - 1; i >= 0; i--) {
      const s = mutationFx.phantomShards[i];
      s.life -= dt;
      if (s.life <= 0) {
        mutationFx.phantomShards.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;

      let expired = false;
      for (let segIdx = 0; segIdx < allSegments.length; segIdx++) {
        const seg = allSegments[segIdx];
        if (!seg || !(seg.len > 1e-6)) continue;
        const hit = closestPointOnSegment(s.x, s.y, seg);
        if (hit.distSq < s.radius * s.radius) {
          if (s.bouncesLeft > 0) {
            s.bouncesLeft--;
            const dist = Math.sqrt(hit.distSq);
            s.x += seg.nx * (s.radius - dist + 0.5);
            s.y += seg.ny * (s.radius - dist + 0.5);
            const vn = s.vx * seg.nx + s.vy * seg.ny;
            if (vn < 0) {
              s.vx -= 2 * vn * seg.nx;
              s.vy -= 2 * vn * seg.ny;
            }
          } else {
            expired = true;
            break;
          }
        }
      }
      if (expired) {
        mutationFx.phantomShards.splice(i, 1);
        continue;
      }

      if (callbacks?.kegs) {
        let hitKeg = false;
        for (let k = 0; k < callbacks.kegs.length; k++) {
          const keg = callbacks.kegs[k];
          if (keg.detonated) continue;
          const kdx = s.x - keg.cx;
          const kdy = s.y - keg.cy;
          const kr = (keg.r || 16) + s.radius;
          if (kdx * kdx + kdy * kdy <= kr * kr) {
            callbacks.onKegDetonate?.(keg);
            hitKeg = true;
            break;
          }
        }
        if (hitKeg) {
          mutationFx.phantomShards.splice(i, 1);
          continue;
        }
      }

      if (boss?.active && boss.alive) {
        const bHitR = boss.radius + s.radius;
        const bdx = s.x - boss.x;
        const bdy = s.y - boss.y;
        if (bdx * bdx + bdy * bdy <= bHitR * bHitR) {
          callbacks?.onBossPassiveChip?.('prism_shard', 0.45);
          mutationFx.phantomShards.splice(i, 1);
          continue;
        }
      }

      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (!e.alive || e.spawningTimer > 0) continue;
        const dx = s.x - e.x;
        const dy = s.y - e.y;
        const hitR = e.radius + s.radius;
        if (dx * dx + dy * dy <= hitR * hitR) {
          callbacks?.onSecondaryKill?.(e, e.type === 'AEGIS');
          mutationFx.phantomShards.splice(i, 1);
          break;
        }
      }
    }
  }

  // 2. Glass Shards
  if (mutationFx.mageOrbs) {
    for (let i = mutationFx.mageOrbs.length - 1; i >= 0; i--) {
      const o = mutationFx.mageOrbs[i];
      o.life -= dt;
      if (o.life <= 0) {
        mutationFx.mageOrbs.splice(i, 1);
        continue;
      }
      o.x += o.vx * dt;
      o.y += o.vy * dt;

      if (callbacks?.prisms && o.canSplit) {
        for (let p = 0; p < callbacks.prisms.length; p++) {
          const prism = callbacks.prisms[p];
          if (prism.cooldown > 0) continue;
          const pHitR = (prism.r || 15) + o.radius;
          const pdx = o.x - prism.cx;
          const pdy = o.y - prism.cy;
          if (pdx * pdx + pdy * pdy <= pHitR * pHitR) {
            o.canSplit = false;
            prism.cooldown = 3.0;
            const baseA = Math.atan2(o.vy, o.vx);
            const off = (26 * Math.PI) / 180;
            const spd = Math.hypot(o.vx, o.vy) || 260;
            mutationFx.spawnMageOrb?.(prism.cx, prism.cy, baseA - off, spd, false);
            mutationFx.spawnMageOrb?.(prism.cx, prism.cy, baseA + off, spd, false);
            callbacks?.onPrismSplitOrb?.(prism);
            break;
          }
        }
      }

      for (let sIdx = 0; sIdx < allSegments.length; sIdx++) {
        const seg = allSegments[sIdx];
        const hit = closestPointOnSegment(o.x, o.y, seg);
        if (hit.distSq < o.radius * o.radius) {
          if (o.bouncesLeft > 0) {
            o.bouncesLeft--;
            o.x += seg.nx * (o.radius - Math.sqrt(hit.distSq) + 2);
            o.y += seg.ny * (o.radius - Math.sqrt(hit.distSq) + 2);
            const vn = o.vx * seg.nx + o.vy * seg.ny;
            if (vn < 0) {
              o.vx -= 2 * vn * seg.nx;
              o.vy -= 2 * vn * seg.ny;
            }
          } else {
            mutationFx.mageOrbs.splice(i, 1);
          }
          break;
        }
      }
    }
  }

  for (let i = mutationFx.shards.length - 1; i >= 0; i--) {
    const s = mutationFx.shards[i];
    s.life -= dt;
    if (s.life <= 0) {
      mutationFx.shards.splice(i, 1);
      continue;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (boss?.active && boss.alive) {
      const bHitR = boss.radius + s.radius;
      const bdx = s.x - boss.x;
      const bdy = s.y - boss.y;
      if (bdx * bdx + bdy * bdy <= bHitR * bHitR) {
        callbacks?.onBossPassiveChip?.('glass_shard');
        mutationFx.shards.splice(i, 1);
        continue;
      }
    }
    for (let j = 0; j < enemies.length; j++) {
      const e = enemies[j];
      if (!e.alive || e.spawningTimer > 0) continue;
      const hitR = e.radius + s.radius;
      const dx = s.x - e.x;
      const dy = s.y - e.y;
      if (dx * dx + dy * dy <= hitR * hitR) {
        callbacks?.onSecondaryKill?.(e, false);
        mutationFx.shards.splice(i, 1);
        break;
      }
    }
  }

  // 3. Tether Wire laser segments (+ Tesla Fence synergy)
  const wirePad = callbacks?.hasTeslaFence ? 12 : 3;
  for (let w = 0; w < mutationFx.wires.length; w++) {
    const wire = mutationFx.wires[w];
    if (boss?.active && boss.alive) {
      const bHitR = boss.radius + wirePad;
      if (pointToSegmentDistSq(boss.x, boss.y, wire.x1, wire.y1, wire.x2, wire.y2) <= bHitR * bHitR) {
        callbacks?.onBossPassiveChip?.('tether_wire');
      }
    }
    for (let j = 0; j < enemies.length; j++) {
      const e = enemies[j];
      if (!e.alive || e.spawningTimer > 0) continue;
      const hitR = e.radius + wirePad;
      if (pointToSegmentDistSq(e.x, e.y, wire.x1, wire.y1, wire.x2, wire.y2) <= hitR * hitR) {
        callbacks?.onSecondaryKill?.(e, false);
      }
    }

    if (callbacks?.hasTeslaFence) {
      wire.joltTimer = (wire.joltTimer || 0) + dt;
      if (wire.joltTimer >= 0.40) {
        wire.joltTimer = 0;
        const mx = (wire.x1 + wire.x2) * 0.5;
        const my = (wire.y1 + wire.y2) * 0.5;
        if (boss?.active && boss.alive && Math.hypot(boss.x - mx, boss.y - my) <= 56 + boss.radius) {
          if (callbacks?.onBossPassiveChip?.('tesla_fence')) {
            mutationFx.spawnStaticBolt(mx, my, boss.x, boss.y);
          }
        }
        for (let j = 0; j < enemies.length; j++) {
          const e = enemies[j];
          if (!e.alive || e.spawningTimer > 0) continue;
          if (Math.hypot(e.x - mx, e.y - my) <= 56 + e.radius) {
            mutationFx.spawnStaticBolt(mx, my, e.x, e.y);
            e.zapHits = (e.zapHits || 0) + 1;
            if (e.zapHits >= 2) callbacks?.onSecondaryKill?.(e, false);
            else e.stunTimer = Math.max(e.stunTimer || 0, 0.3);
          }
        }
      }
    }
  }

  // 4. Phantom Trail Mines (+ Singularity Mine synergy)
  for (let i = mutationFx.mines.length - 1; i >= 0; i--) {
    const m = mutationFx.mines[i];
    m.life -= dt;
    if (callbacks?.hasSingularityMine && callbacks?.isYanking && callbacks?.gravityTarget) {
      const gx = callbacks.gravityTarget.x - m.x;
      const gy = callbacks.gravityTarget.y - m.y;
      const gDist = Math.hypot(gx, gy);
      if (gDist > 8) {
        m.x += (gx / gDist) * 240 * dt;
        m.y += (gy / gDist) * 240 * dt;
      }
      for (let k = i - 1; k >= 0; k--) {
        const other = mutationFx.mines[k];
        if (Math.hypot(other.x - m.x, other.y - m.y) <= 28) {
          m.blastRadius = 105;
          m.isSingularity = true;
          mutationFx.mines.splice(k, 1);
          i--;
          m.life = 0;
          break;
        }
      }
    }
    let detonate = m.life <= 0;
    if (!detonate && boss?.active && boss.alive) {
      if (Math.hypot(boss.x - m.x, boss.y - m.y) <= m.radius + boss.radius) {
        detonate = true;
      }
    }
    if (!detonate) {
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (!e.alive || e.spawningTimer > 0) continue;
        if (Math.hypot(e.x - m.x, e.y - m.y) <= m.radius + e.radius) {
          detonate = true;
          break;
        }
      }
    }
    if (detonate) {
      if (callbacks?.hasSingularityMine && callbacks?.isYanking && !m.isSingularity) {
        m.blastRadius = 105;
        m.isSingularity = true;
      }
      callbacks?.onMineDetonate?.(m);
      if (boss?.active && boss.alive && Math.hypot(boss.x - m.x, boss.y - m.y) <= m.blastRadius + boss.radius) {
        callbacks?.onBossPassiveChip?.('phantom_trail');
      }
      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (!e.alive || e.spawningTimer > 0) continue;
        if (Math.hypot(e.x - m.x, e.y - m.y) <= m.blastRadius + e.radius) {
          callbacks?.onSecondaryKill?.(e, false);
        }
      }
      mutationFx.mines.splice(i, 1);
    }
  }

  // 5. Echo Slash Waves (+ Railwave Overdrive synergy)
  if (mutationFx.echoSlashes) {
    for (let i = mutationFx.echoSlashes.length - 1; i >= 0; i--) {
      const ew = mutationFx.echoSlashes[i];
      ew.life -= dt;
      if (ew.life <= 0) {
        mutationFx.echoSlashes.splice(i, 1);
        continue;
      }
      ew.x += ew.vx * dt;
      ew.y += ew.vy * dt;

      if (ew.canReflect && ew.bouncesLeft > 0) {
        for (let sIdx = 0; sIdx < allSegments.length; sIdx++) {
          const seg = allSegments[sIdx];
          const hit = closestPointOnSegment(ew.x, ew.y, seg);
          if (hit.distSq < 18 * 18) {
            ew.bouncesLeft--;
            ew.x += seg.nx * (18 - Math.sqrt(hit.distSq) + 1);
            ew.y += seg.ny * (18 - Math.sqrt(hit.distSq) + 1);
            const vn = ew.vx * seg.nx + ew.vy * seg.ny;
            if (vn < 0) {
              ew.vx -= 2 * vn * seg.nx;
              ew.vy -= 2 * vn * seg.ny;
              ew.angle = Math.atan2(ew.vy, ew.vx);
            }
            break;
          }
        }
      }

      if (boss?.active && boss.alive && Math.hypot(boss.x - ew.x, boss.y - ew.y) <= ew.halfWidth + boss.radius) {
        callbacks?.onBossPassiveChip?.('echo_slash', 0.30);
      }

      for (let j = 0; j < enemies.length; j++) {
        const e = enemies[j];
        if (!e.alive || e.spawningTimer > 0) continue;
        if (ew.hitIds.has(e.uid)) continue;
        if (Math.hypot(e.x - ew.x, e.y - ew.y) <= ew.halfWidth + e.radius) {
          ew.hitIds.add(e.uid);
          if (e.type === 'AEGIS' && !ew.shatterAegis) {
            const nx = (e.x - ew.x) / (Math.hypot(e.x - ew.x, e.y - ew.y) || 1);
            const ny = (e.y - ew.y) / (Math.hypot(e.x - ew.x, e.y - ew.y) || 1);
            e.x += nx * 36;
            e.y += ny * 36;
            e.stunTimer = Math.max(e.stunTimer || 0, 0.35);
          } else {
            callbacks?.onSecondaryKill?.(e, e.type === 'AEGIS');
          }
        }
      }
    }
  }

  // 6. Glass Crown Crystalline Nova Rings
  if (mutationFx.novaRings) {
    for (let i = mutationFx.novaRings.length - 1; i >= 0; i--) {
      const nv = mutationFx.novaRings[i];
      nv.life -= dt;
      if (!nv.didHit) {
        nv.didHit = true;
        if (boss?.active && boss.alive && Math.hypot(boss.x - nv.x, boss.y - nv.y) <= nv.radius + boss.radius) {
          callbacks?.onBossPassiveChip?.('glass_nova', 0.35);
        }
        for (let j = 0; j < enemies.length; j++) {
          const e = enemies[j];
          if (!e.alive || e.spawningTimer > 0) continue;
          if (Math.hypot(e.x - nv.x, e.y - nv.y) <= nv.radius + e.radius) {
            if (e.type === 'AEGIS') {
              e.stunTimer = Math.max(e.stunTimer || 0, 0.4);
            } else {
              callbacks?.onSecondaryKill?.(e, false);
            }
          }
        }
      }
      if (nv.life <= 0) {
        mutationFx.novaRings.splice(i, 1);
      }
    }
  }
}

export function castSegmentRay(startX, startY, angle, segments = WALL_SEGMENTS) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  let bestT = Infinity;
  let bestSeg = null;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const ndot = dx * seg.nx + dy * seg.ny;
    if (ndot >= -PHYSICS_CONFIG.epsilon) continue;

    const denom = dx * seg.ty - dy * seg.tx;
    if (Math.abs(denom) < PHYSICS_CONFIG.epsilon) continue;

    const qx = seg.ax - startX;
    const qy = seg.ay - startY;
    const t = (qx * seg.ty - qy * seg.tx) / denom;
    const u = (qx * dy - qy * dx) / denom;

    if (t >= 0 && u >= 0 && u <= seg.len && t < bestT) {
      bestT = t;
      bestSeg = seg;
    }
  }

  if (!bestSeg || !Number.isFinite(bestT)) {
    return { x: startX + dx * 1000, y: startY + dy * 1000, dist: 1000, seg: null };
  }

  return {
    x: startX + dx * bestT,
    y: startY + dy * bestT,
    dist: bestT,
    seg: bestSeg,
  };
}

export function castAimRay(
  startX,
  startY,
  angle,
  bulletRadius = BULLET_CONFIG.radius,
  segments = WALL_SEGMENTS
) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);

  let bestT = Infinity;
  let bestSeg = null;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const ndot = dx * seg.nx + dy * seg.ny;
    if (ndot >= -PHYSICS_CONFIG.epsilon) continue;

    const ax = seg.ax + seg.nx * bulletRadius;
    const ay = seg.ay + seg.ny * bulletRadius;

    const denom = dx * seg.ty - dy * seg.tx;
    if (Math.abs(denom) < PHYSICS_CONFIG.epsilon) continue;

    const qx = ax - startX;
    const qy = ay - startY;
    const t = (qx * seg.ty - qy * seg.tx) / denom;
    const u = (qx * dy - qy * dx) / denom;

    if (t >= 0 && u >= -bulletRadius && u <= seg.len + bulletRadius && t < bestT) {
      bestT = t;
      bestSeg = seg;
    }
  }

  if (!bestSeg || !Number.isFinite(bestT)) {
    return null;
  }

  const hitX = startX + dx * bestT;
  const hitY = startY + dy * bestT;
  const wallX = hitX - bestSeg.nx * bulletRadius;
  const wallY = hitY - bestSeg.ny * bulletRadius;

  const vn = dx * bestSeg.nx + dy * bestSeg.ny;
  let rx = dx - 2 * vn * bestSeg.nx;
  let ry = dy - 2 * vn * bestSeg.ny;
  const rLen = Math.hypot(rx, ry) || 1;
  rx /= rLen;
  ry /= rLen;

  return {
    startX,
    startY,
    hitX,
    hitY,
    wallX,
    wallY,
    reflectX: rx,
    reflectY: ry,
    seg: bestSeg,
  };
}

export function isPointInCensorFog(x, y, enemies = []) {
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e || e.dead || e.hp <= 0 || e.type !== 'CENSOR') continue;
    const dx = x - e.x;
    const dy = y - e.y;
    const dist = Math.hypot(dx, dy);
    const maxR = e.fogRadius || 230;
    if (dist > maxR) continue;
    if (dist < 24) return true;
    const ang = Math.atan2(dy, dx);
    let diff = ang - (e.facing || 0);
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) <= (e.fogHalfAngle || 0.58)) return true;
  }
  return false;
}

export function castPlayerAimRay(
  startX,
  startY,
  angle,
  playerRadius = 15,
  segments = WALL_SEGMENTS,
  enemies = [],
  showSecondBounce = false
) {
  const first = castAimRay(startX, startY, angle, playerRadius, segments);
  if (!first) return null;

  const jammed = isPointInCensorFog(startX, startY, enemies);
  if (jammed) {
    return { ...first, jammed: true };
  }

  if (showSecondBounce) {
    const reflectAngle = Math.atan2(first.reflectY, first.reflectX);
    const second = castAimRay(
      first.hitX + first.reflectX * 2,
      first.hitY + first.reflectY * 2,
      reflectAngle,
      playerRadius,
      segments
    );
    if (second) {
      return {
        ...first,
        jammed: false,
        hit2X: second.hitX,
        hit2Y: second.hitY,
        reflect2X: second.reflectX,
        reflect2Y: second.reflectY,
      };
    }
  }

  return { ...first, jammed: false };
}

function distPointToSegSq(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const c1 = wx * vx + wy * vy;
  if (c1 <= 0) return wx * wx + wy * wy;
  const c2 = vx * vx + vy * vy;
  if (c2 <= c1) {
    const dx = px - bx;
    const dy = py - by;
    return dx * dx + dy * dy;
  }
  const b = c1 / c2;
  const projX = ax + b * vx;
  const projY = ay + b * vy;
  const dx = px - projX;
  const dy = py - projY;
  return dx * dx + dy * dy;
}

export function stepPlayerProjectile(player, dt, context = {}, callbacks = {}) {
  if (!player || !player.alive) return;
  const {
    segments = WALL_SEGMENTS,
    enemies = [],
    mageOrbs = [],
    kegs = [],
    prisms = [],
    warpSlits = [],
    boss = null,
    wallWhipMult = 1.0,
    wideClashBonus = 0,
    slitSurgeMult = 1.0,
    hotDragRate = 0.65,
  } = context;

  const speed = Math.hypot(player.vx, player.vy);
  if (!Number.isFinite(speed) || speed < 1) {
    player.vx = 0;
    player.vy = 0;
    player.isHot = false;
    return;
  }

  // Lodestone gravity curve while flying
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (!e || e.dead || e.hp <= 0 || e.type !== 'LODESTONE') continue;
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dist = Math.hypot(dx, dy);
    const pullR = e.gravityRadius || 165;
    if (dist > 14 && dist < pullR) {
      const strength = (1 - dist / pullR) * (e.gravityStrength || 1350);
      player.vx += (dx / dist) * strength * dt;
      player.vy += (dy / dist) * strength * dt;
      // Preserve speed magnitude
      const newSpd = Math.hypot(player.vx, player.vy) || 1;
      player.vx = (player.vx / newSpd) * speed;
      player.vy = (player.vy / newSpd) * speed;
    }
  }

  const totalDist = speed * dt;
  const steps = Math.max(1, Math.min(12, Math.ceil(totalDist / 10)));
  const subDt = dt / steps;
  const r = player.radius || 15;
  const hitEnemiesThisStep = new Set();

  for (let s = 0; s < steps; s++) {
    player.x += player.vx * subDt;
    player.y += player.vy * subDt;
    player.totalFlightDist = (player.totalFlightDist || 0) + speed * subDt;

    // 1. Wall-Warp Slits
    if (warpSlits && warpSlits.length > 0 && (player._slitCooldown || 0) <= 0) {
      for (let i = 0; i < warpSlits.length; i++) {
        const slit = warpSlits[i];
        if (!slit || !slit.partner) continue;
        const distSq = distPointToSegSq(player.x, player.y, slit.ax, slit.ay, slit.bx, slit.by);
        if (distSq <= (r + 8) * (r + 8)) {
          const p = slit.partner;
          const midX = (p.ax + p.bx) * 0.5;
          const midY = (p.ay + p.by) * 0.5;
          player.x = midX + (p.nx || 0) * (r + 12);
          player.y = midY + (p.ny || 0) * (r + 12);
          if (slitSurgeMult > 1) {
            player.vx *= slitSurgeMult;
            player.vy *= slitSurgeMult;
          }
          player._slitCooldown = 0.14;
          callbacks.onSlitWarp?.(player, slit);
          break;
        }
      }
    }

    // 2. Wall Ricochets
    let bouncedSeg = null;
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const distSq = distPointToSegSq(player.x, player.y, seg.ax, seg.ay, seg.bx, seg.by);
      if (distSq < r * r) {
        const vDotN = player.vx * seg.nx + player.vy * seg.ny;
        if (vDotN < 0) {
          player.vx -= 2 * vDotN * seg.nx;
          player.vy -= 2 * vDotN * seg.ny;
          if (wallWhipMult > 1) {
            player.vx *= wallWhipMult;
            player.vy *= wallWhipMult;
          }
          player.bouncesThisFlight = (player.bouncesThisFlight || 0) + 1;
          player.facingAngle = Math.atan2(player.vy, player.vx);
          bouncedSeg = seg;
        }
        const dist = Math.sqrt(distSq) || 0.001;
        const push = r - dist + 0.5;
        player.x += seg.nx * push;
        player.y += seg.ny * push;
      }
    }
    if (bouncedSeg) {
      callbacks.onWallBounce?.(player, bouncedSeg);
    }

    // 3. Split Prisms
    for (let i = 0; i < prisms.length; i++) {
      const prism = prisms[i];
      if (!prism || prism.cooldown > 0) continue;
      if (Math.hypot(player.x - prism.x, player.y - prism.y) <= r + (prism.radius || 16)) {
        prism.cooldown = 0.55;
        callbacks.onPrismSplit?.(player, prism);
      }
    }

    // 4. Crimson Kegs
    for (let i = 0; i < kegs.length; i++) {
      const keg = kegs[i];
      if (!keg || keg.detonated) continue;
      if (Math.hypot(player.x - keg.x, player.y - keg.y) <= r + (keg.radius || 16)) {
        callbacks.onKegHit?.(player, keg);
      }
    }

    // 5. Weaver Tripwires
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.dead || e.hp <= 0 || e.type !== 'WEAVER' || !e.wireTarget) continue;
      const distSq = distPointToSegSq(player.x, player.y, e.x, e.y, e.wireTarget.x, e.wireTarget.y);
      if (distSq <= (r + 4) * (r + 4)) {
        player.breath = 0;
        callbacks.onWireCut?.(player, e);
      }
    }

    // 6. Enemy Orbs (Head-On Clash)
    for (let i = mageOrbs.length - 1; i >= 0; i--) {
      const orb = mageOrbs[i];
      if (!orb || orb.dead) continue;
      const clashR = r + (orb.radius || 8) + wideClashBonus;
      if (Math.hypot(player.x - orb.x, player.y - orb.y) <= clashR) {
        orb.dead = true;
        callbacks.onClash?.(player, orb, 'orb');
      }
    }

    // 7. Enemies
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.dead || e.hp <= 0 || hitEnemiesThisStep.has(e)) continue;
      const dist = Math.hypot(player.x - e.x, player.y - e.y);
      const hitR = r + (e.radius || 14) + (e.lungeActive ? wideClashBonus : 0);
      if (dist > hitR) continue;
      hitEnemiesThisStep.add(e);

      // Fencer Head-On Clash
      if (e.type === 'FENCER' && (e.lungeActive || e.state === 'WINDUP')) {
        callbacks.onClash?.(player, e, 'fencer');
        continue;
      }

      // Bastion Front Shield check
      if (e.type === 'BASTION' && e.shieldIntact !== false && (player.chainVelocity || 0) < 3 && (player.bouncesThisFlight || 0) === 0) {
        const hitDirX = (player.x - e.x) / (dist || 1);
        const hitDirY = (player.y - e.y) / (dist || 1);
        const frontDot = hitDirX * Math.cos(e.facing || 0) + hitDirY * Math.sin(e.facing || 0);
        if (frontDot > 0.25) {
          const nx = Math.cos(e.facing || 0);
          const ny = Math.sin(e.facing || 0);
          const vDot = player.vx * nx + player.vy * ny;
          if (vDot < 0) {
            player.vx -= 2 * vDot * nx;
            player.vy -= 2 * vDot * ny;
          }
          callbacks.onEnemyDeflect?.(player, e, 'bastion');
          continue;
        }
      }

      // Mirrorback 0-bounce 90° deflect
      if (e.type === 'MIRRORBACK' && (player.bouncesThisFlight || 0) === 0) {
        const oldVx = player.vx;
        player.vx = -player.vy;
        player.vy = oldVx;
        player.facingAngle = Math.atan2(player.vy, player.vx);
        callbacks.onEnemyDeflect?.(player, e, 'mirrorback');
        continue;
      }

      // Thorn spike counter
      if (e.type === 'THORN' && e.thorny && (player.chainVelocity || 0) < 3) {
        player.vx *= -0.45;
        player.vy *= -0.45;
        player.chainVelocity = Math.max(0, (player.chainVelocity || 0) - 1);
        callbacks.onEnemyDeflect?.(player, e, 'thorn');
        continue;
      }

      callbacks.onEnemyHit?.(player, e);
    }

    // 8. Boss Collision
    if (boss && boss.active && boss.hp > 0) {
      const bDist = Math.hypot(player.x - boss.x, player.y - boss.y);
      if (bDist <= r + (boss.radius || 32)) {
        callbacks.onBossHit?.(player, boss);
      }
    }
  }

  if ((player._slitCooldown || 0) > 0) {
    player._slitCooldown = Math.max(0, player._slitCooldown - dt);
  }

  // Smooth exponential deceleration
  const drag = Math.exp(-hotDragRate * dt);
  player.vx *= drag;
  player.vy *= drag;
  player.flightTime = (player.flightTime || 0) + dt;
  if (player.hotTimer > 0) {
    player.hotTimer = Math.max(0, player.hotTimer - dt);
  }
  const postSpeed = Math.hypot(player.vx, player.vy);
  if (postSpeed < 220 || player.hotTimer <= 0) {
    player.isHot = false;
  }
}
