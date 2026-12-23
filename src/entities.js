import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  PLAYER_CONFIG,
  PARRY_CONFIG,
  BULLET_CONFIG,
  TIER_CONFIG,
  COLORS,
} from './config.js';
import { resolveCircleArenaSegments } from './physics.js';

export function createPlayer(rig, dustPool) {
  const cloakNodes = [];
  const startX = ARENA_WIDTH * 0.5;
  const startY = ARENA_HEIGHT * 0.78;
  for (let i = 0; i < PLAYER_CONFIG.cloakNodes; i++) {
    cloakNodes.push({ x: startX, y: startY + i * PLAYER_CONFIG.cloakSpacing });
  }

  const player = {
    x: startX,
    y: startY,
    vx: 0,
    vy: 0,
    radius: PLAYER_CONFIG.radius,
    aimAngle: -Math.PI / 2,
    facingAngle: -Math.PI / 2,
    moveDirX: 0,
    moveDirY: -1,
    moveAngle: -Math.PI / 2,
    diagGraceTimer: 0,
    lastDiagAngle: -Math.PI / 2,
    wasDiagInput: false,
    hp: PLAYER_CONFIG.maxHp,
    maxHp: PLAYER_CONFIG.maxHp,
    gildedGuard: 0,
    crownId: 'iron',
    crownMoveSpeedMult: 1.0,
    crownParryMult: 1.0,
    parryDashTimer: 0,
    parryDashVx: 0,
    parryDashVy: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashMaxCooldown: 3.5,
    dashParryWindow: 0,
    dashAngle: -Math.PI / 2,
    dashReadyFlashTimer: 0,
    dashTrail: [],
    parryBufferTimer: 0,
    lockedTargetAngle: null,
    grappleArmorTimer: 0,
    grappleArmorCd: 0,
    wasGrappling: false,
    invulnTimer: 0,
    godMode: false,
    alive: true,
    isLoaded: true,
    parryScale: 1.0,
    moveSpeedMult: 1.0,
    recoilOffset: 0,
    muzzleFlashAlpha: 0,
    bladeMorph: 0,
    haloLagX: 0,
    haloLagY: 0,
    dustTimer: 0,
    parryActiveTimer: 0,
    parryCooldownTimer: 0,
    parryAlreadyHit: false,
    parryChain: 0,
    bestParryChain: 0,
    slashTimer: 0,
    slashCount: 0,
    slashAngle: -Math.PI / 2,
    swingDir: 1,
    slashHitFlash: false,
    lungeScaleX: 1,
    lungeScaleY: 1,
    parryRingPulse: 1,
    breath: 2.8,
    maxBreath: 2.8,
    isHot: false,
    hotTimer: 0,
    coldTimer: 0,
    chainVelocity: 0,
    bouncesThisFlight: 0,
    flightTime: 0,
    totalFlightDist: 0,
    rig,
  };

  function launch(angle, speed = 980, isSnap = false) {
    if (!player.alive) return;
    const safeSpeed = Number.isFinite(speed) ? speed : 980;
    player.vx = Math.cos(angle) * safeSpeed;
    player.vy = Math.sin(angle) * safeSpeed;
    player.aimAngle = angle;
    player.facingAngle = angle;
    player.isHot = true;
    player.hotTimer = isSnap ? 1.35 : 1.05;
    player.coldTimer = 0;
    player.bouncesThisFlight = 0;
    player.flightTime = 0;
    player.lungeScaleX = 1.38;
    player.lungeScaleY = 0.72;
  }

  function refillBreath(pct = 1.0) {
    const ratio = Number.isFinite(pct) ? pct : 1.0;
    player.breath = Math.min(player.maxBreath, player.breath + player.maxBreath * ratio);
  }

  function coolDown() {
    player.isHot = false;
    player.hotTimer = 0;
  }

  function getMuzzlePosition() {
    const dist = PLAYER_CONFIG.muzzleOffset - player.recoilOffset;
    return {
      x: player.x + Math.cos(player.aimAngle) * dist,
      y: player.y + Math.sin(player.aimAngle) * dist,
    };
  }

  function triggerFireRecoil() {
    player.isLoaded = false;
    player.recoilOffset = PLAYER_CONFIG.recoilKick;
    player.muzzleFlashAlpha = 1.0;
    player.lungeScaleX = 0.84;
    player.lungeScaleY = 1.18;
  }

  function reloadForRoom() {
    player.isLoaded = true;
    player.bladeMorph = 0;
    player.parryActiveTimer = 0;
    player.parryCooldownTimer = 0;
    player.slashTimer = 0;
    player.parryDashTimer = 0;
    player.dashTimer = 0;
    player.dashCooldown = 0;
    player.dashParryWindow = 0;
    player.dashReadyFlashTimer = 0;
    player.dashTrail = [];
    player.parryBufferTimer = 0;
    player.lockedTargetAngle = null;
    player.moveDirX = 0;
    player.moveDirY = -1;
    player.moveAngle = -Math.PI / 2;
    player.diagGraceTimer = 0;
    player.wasDiagInput = false;
    player.breath = player.maxBreath;
    player.isHot = false;
    player.hotTimer = 0;
    player.coldTimer = 0;
    player.chainVelocity = 0;
    player.bouncesThisFlight = 0;
    player.flightTime = 0;
    player.vx = 0;
    player.vy = 0;
  }

  function startPhaseDash(angle, hasBladePhase = false, cdMult = 1.0) {
    if (!player.alive || player.dashCooldown > 0 || player.dashTimer > 0) return false;
    player.dashTimer = 0.18;
    const safeMult = Number.isFinite(cdMult) && cdMult > 0 ? cdMult : 1.0;
    player.dashMaxCooldown = (hasBladePhase ? 3.5 * 0.75 : 3.5) * safeMult;
    player.dashCooldown = player.dashMaxCooldown;
    player.dashParryWindow = hasBladePhase ? 0.14 : 0.11;
    player.dashAngle = angle;
    player.dashTrail = [{ x: player.x, y: player.y, angle: player.facingAngle, life: 0.18 }];
    return true;
  }

  function resetDashCooldown() {
    player.dashCooldown = 0;
    player.dashReadyFlashTimer = 0.18;
  }

  function resetRun(crownDef = null, activeDecrees = []) {
    const cId = crownDef?.id || 'iron';
    const hasFragility = activeDecrees.includes('fragility');
    const baseMaxHp = crownDef?.maxHp ?? PLAYER_CONFIG.maxHp;
    const finalMaxHp = hasFragility ? Math.max(1, baseMaxHp - 1) : baseMaxHp;

    player.x = startX;
    player.y = startY;
    player.vx = 0;
    player.vy = 0;
    player.crownId = cId;
    player.crownMoveSpeedMult = crownDef?.moveSpeedMult ?? 1.0;
    player.crownParryMult = crownDef?.parryRadiusMult ?? 1.0;
    player.hp = finalMaxHp;
    player.maxHp = finalMaxHp;
    player.gildedGuard = 0;
    player.grappleArmorTimer = 0;
    player.grappleArmorCd = 0;
    player.wasGrappling = false;
    player.parryDashTimer = 0;
    player.dashTimer = 0;
    player.dashCooldown = 0;
    player.dashMaxCooldown = 3.5;
    player.dashParryWindow = 0;
    player.dashReadyFlashTimer = 0;
    player.dashTrail = [];
    player.parryBufferTimer = 0;
    player.lockedTargetAngle = null;
    player.parryScale = 1.0;
    player.moveSpeedMult = 1.0;
    player.invulnTimer = 0;
    player.alive = true;
    player.isLoaded = true;
    player.bladeMorph = 0;
    player.parryActiveTimer = 0;
    player.parryCooldownTimer = 0;
    player.parryAlreadyHit = false;
    player.parryChain = 0;
    player.bestParryChain = 0;
    player.slashTimer = 0;
    player.recoilOffset = 0;
    player.muzzleFlashAlpha = 0;
    player.aimAngle = -Math.PI / 2;
    player.facingAngle = -Math.PI / 2;
    player.moveDirX = 0;
    player.moveDirY = -1;
    player.moveAngle = -Math.PI / 2;
    player.diagGraceTimer = 0;
    player.wasDiagInput = false;
    player.breath = 2.8;
    player.maxBreath = 2.8;
    player.isHot = false;
    player.hotTimer = 0;
    player.coldTimer = 0;
    player.chainVelocity = 0;
    player.bouncesThisFlight = 0;
    player.flightTime = 0;
    player.totalFlightDist = 0;
    rig.root.visible = true;
    rig.root.alpha = 1;
    rig.cloakGfx.visible = true;
    rig.setCrownTheme(cId, crownDef);
    rig.setArmoredRam(false, 0);
    for (let i = 0; i < PLAYER_CONFIG.cloakNodes; i++) {
      cloakNodes[i].x = startX;
      cloakNodes[i].y = startY + i * PLAYER_CONFIG.cloakSpacing;
    }
  }

  function takeDamage(invulnBonusSec = 0) {
    if (!player.alive || player.invulnTimer > 0 || player.godMode || player.grappleArmorTimer > 0 || player.dashTimer > 0) return false;
    player.hp = Math.max(0, player.hp - 1);
    player.invulnTimer = PLAYER_CONFIG.invulnDuration + (Number.isFinite(invulnBonusSec) ? invulnBonusSec : 0);
    if (player.hp <= 0) {
      player.alive = false;
      rig.root.visible = false;
      rig.cloakGfx.visible = false;
      rig.tetherGfx.clear();
      rig.slashGfx.clear();
    }
    return true;
  }

  function startParrySlash(angle) {
    if (player.parryCooldownTimer > 0) return false;
    player.parryActiveTimer = PARRY_CONFIG.activeWindow;
    player.parryAlreadyHit = false;
    player.slashCount += 1;
    player.slashTimer = PARRY_CONFIG.slashDuration;
    player.slashAngle = angle;
    player.swingDir *= -1;
    player.slashHitFlash = false;
    player.lungeScaleX = 1.24;
    player.lungeScaleY = 0.78;
    return true;
  }

  function onParrySuccess(redirectAngle) {
    player.parryAlreadyHit = true;
    player.parryActiveTimer = 0;
    player.parryCooldownTimer = 0;
    player.parryChain += 1;
    if (player.parryChain > player.bestParryChain) {
      player.bestParryChain = player.parryChain;
    }
    player.slashHitFlash = true;
    player.slashAngle = redirectAngle;
    player.parryRingPulse = 1.24;
  }

  function onParryWhiff() {
    player.parryCooldownTimer = PARRY_CONFIG.whiffCooldown;
  }

  function updateCloak(dt) {
    const rearAngle = player.facingAngle + Math.PI;
    cloakNodes[0].x = player.x + Math.cos(rearAngle) * 10;
    cloakNodes[0].y = player.y + Math.sin(rearAngle) * 10;

    for (let i = 1; i < cloakNodes.length; i++) {
      const prev = cloakNodes[i - 1];
      const curr = cloakNodes[i];
      curr.x += (Math.cos(rearAngle) * 28 - player.vx * 0.08) * dt;
      curr.y += (Math.sin(rearAngle) * 28 - player.vy * 0.08) * dt;

      const dx = curr.x - prev.x;
      const dy = curr.y - prev.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      curr.x = prev.x + (dx / dist) * PLAYER_CONFIG.cloakSpacing;
      curr.y = prev.y + (dy / dist) * PLAYER_CONFIG.cloakSpacing;
    }
  }

  function update(input, bulletsOrSingle, allSegments, dt, elapsed, dangerWarning, onWhiffCallback) {
    if (!player.alive) return;

    const bulletsList = Array.isArray(bulletsOrSingle) ? bulletsOrSingle : [bulletsOrSingle];
    let primaryRef = bulletsList[0];
    let bestBulletDist = Infinity;
    for (const b of bulletsList) {
      if (b && b.active && !b.capturedBy) {
        const d = Math.hypot(b.x - player.x, b.y - player.y);
        if (d < bestBulletDist) {
          bestBulletDist = d;
          primaryRef = b;
        }
      }
    }

    if (player.grappleArmorTimer > 0) {
      player.grappleArmorTimer = Math.max(0, player.grappleArmorTimer - dt);
    }
    if (player.grappleArmorCd > 0) {
      player.grappleArmorCd = Math.max(0, player.grappleArmorCd - dt);
    }
    rig.setArmoredRam(player.grappleArmorTimer > 0, player.grappleArmorTimer);

    if (player.invulnTimer > 0) {
      player.invulnTimer = Math.max(0, player.invulnTimer - dt);
      rig.root.alpha = Math.floor(player.invulnTimer * 18) % 2 === 0 ? 0.35 : 1.0;
    } else {
      rig.root.alpha = 1.0;
    }

    if (player.parryActiveTimer > 0) {
      player.parryActiveTimer = Math.max(0, player.parryActiveTimer - dt);
      if (player.parryActiveTimer === 0 && !player.parryAlreadyHit) {
        onParryWhiff();
        onWhiffCallback?.();
      }
    }
    if (player.parryCooldownTimer > 0) {
      player.parryCooldownTimer = Math.max(0, player.parryCooldownTimer - dt);
    }
    if (player.slashTimer > 0) {
      player.slashTimer = Math.max(0, player.slashTimer - dt);
    }
    if (player.parryBufferTimer > 0) {
      player.parryBufferTimer = Math.max(0, player.parryBufferTimer - dt);
    }
    if (player.dashParryWindow > 0) {
      player.dashParryWindow = Math.max(0, player.dashParryWindow - dt);
    }
    if (player.dashReadyFlashTimer > 0) {
      player.dashReadyFlashTimer = Math.max(0, player.dashReadyFlashTimer - dt);
    }
    if (player.dashCooldown > 0) {
      player.dashCooldown = Math.max(0, player.dashCooldown - dt);
      if (player.dashCooldown === 0) {
        player.dashReadyFlashTimer = 0.18;
      }
    }

    for (let i = player.dashTrail.length - 1; i >= 0; i--) {
      player.dashTrail[i].life -= dt;
      if (player.dashTrail[i].life <= 0) player.dashTrail.splice(i, 1);
    }

    if (player.dashTimer > 0) {
      player.dashTimer = Math.max(0, player.dashTimer - dt);
      const taper = player.dashTimer < 0.04 ? (player.dashTimer / 0.04) * 0.5 + 0.5 : 1.0;
      const dSpeed = 760 * taper;
      player.vx = Math.cos(player.dashAngle) * dSpeed;
      player.vy = Math.sin(player.dashAngle) * dSpeed;
      player.x += player.vx * dt;
      player.y += player.vy * dt;
      if (player.dashTrail.length < 4) {
        const last = player.dashTrail[player.dashTrail.length - 1];
        if (!last || Math.hypot(player.x - last.x, player.y - last.y) >= 18) {
          player.dashTrail.push({ x: player.x, y: player.y, angle: player.facingAngle, life: 0.16 });
        }
      }
    } else if (player.parryDashTimer > 0) {
      player.parryDashTimer = Math.max(0, player.parryDashTimer - dt);
      player.x += player.parryDashVx * dt;
      player.y += player.parryDashVy * dt;
    } else if (player.isHot) {
      // Launched projectile flight is integrated & bounced by stepPlayerProjectile()
      player.facingAngle = Math.atan2(player.vy, player.vx);
    } else {
      const effSpeed = PLAYER_CONFIG.speed * player.moveSpeedMult * player.crownMoveSpeedMult;
      const inputMag = Math.hypot(input.moveX, input.moveY);
      if (inputMag > 0.05) {
        const inX = input.moveX / inputMag;
        const inY = input.moveY / inputMag;
        // Instant counter-strafe zeroing when reversing direction
        if (player.vx * inX + player.vy * inY < 0) {
          player.vx = 0;
          player.vy = 0;
        }
        const targetVx = input.moveX * effSpeed;
        const targetVy = input.moveY * effSpeed;
        const accelBlend = 1 - Math.exp(-55 * dt);
        player.vx += (targetVx - player.vx) * accelBlend;
        player.vy += (targetVy - player.vy) * accelBlend;
      } else {
        const stopBlend = 1 - Math.exp(-42 * dt);
        player.vx += (0 - player.vx) * stopBlend;
        player.vy += (0 - player.vy) * stopBlend;
        if (Math.hypot(player.vx, player.vy) < 12) {
          player.vx = 0;
          player.vy = 0;
        }
      }

      player.x += player.vx * dt;
      player.y += player.vy * dt;
    }
    resolveCircleArenaSegments(player, allSegments);

    const speed = Math.hypot(player.vx, player.vy);
    const inputMag = Math.hypot(input.moveX, input.moveY);
    if (player.diagGraceTimer > 0) {
      player.diagGraceTimer = Math.max(0, player.diagGraceTimer - dt);
    }
    if (inputMag > 0.05) {
      const isDiag = Math.abs(input.moveX) > 0.25 && Math.abs(input.moveY) > 0.25;
      const rawAngle = Math.atan2(input.moveY, input.moveX);
      if (isDiag) {
        player.wasDiagInput = true;
        player.lastDiagAngle = rawAngle;
        player.diagGraceTimer = 0.04;
        player.moveAngle = rawAngle;
      } else if (player.wasDiagInput && player.diagGraceTimer > 0) {
        // Hold 40ms diagonal-release grace so lifting one key on a diagonal doesn't snap off
        player.moveAngle = player.lastDiagAngle;
      } else {
        player.wasDiagInput = false;
        player.moveAngle = rawAngle;
      }
      player.moveDirX = Math.cos(player.moveAngle);
      player.moveDirY = Math.sin(player.moveAngle);
    } else if (speed > 18) {
      player.wasDiagInput = false;
      player.moveDirX = player.vx / speed;
      player.moveDirY = player.vy / speed;
      player.moveAngle = Math.atan2(player.moveDirY, player.moveDirX);
    }

    player.aimAngle = input.aimAngle;
    const angleDiff = Math.atan2(
      Math.sin(player.aimAngle - player.facingAngle),
      Math.cos(player.aimAngle - player.facingAngle)
    );
    player.facingAngle += Math.sign(angleDiff) * Math.min(Math.abs(angleDiff), PLAYER_CONFIG.aimTurnRate * dt);
    if (speed > 130 && dustPool) {
      player.dustTimer += dt;
      if (player.dustTimer >= PLAYER_CONFIG.dustInterval) {
        player.dustTimer = 0;
        dustPool.spawn(player.x, player.y + 6, -player.vx, -player.vy);
      }
    } else {
      player.dustTimer = 0;
    }

    const targetMorph = player.isLoaded ? 0 : 1;
    const morphStep = dt / 0.14;
    if (player.bladeMorph < targetMorph) {
      player.bladeMorph = Math.min(1, player.bladeMorph + morphStep);
    } else if (player.bladeMorph > targetMorph) {
      player.bladeMorph = Math.max(0, player.bladeMorph - morphStep);
    }

    if (player.recoilOffset > 0.01) {
      player.recoilOffset *= Math.exp(-PLAYER_CONFIG.recoilReturnSpeed * dt);
    } else {
      player.recoilOffset = 0;
    }
    if (player.muzzleFlashAlpha > 0) {
      player.muzzleFlashAlpha = Math.max(0, player.muzzleFlashAlpha - dt * 16);
    }

    const lungeBlend = 1 - Math.exp(-24 * dt);
    player.lungeScaleX += (1 - player.lungeScaleX) * lungeBlend;
    player.lungeScaleY += (1 - player.lungeScaleY) * lungeBlend;
    player.parryRingPulse += (1 - player.parryRingPulse) * (1 - Math.exp(-14 * dt));

    const slashProgress = player.slashTimer > 0 ? 1 - player.slashTimer / PARRY_CONFIG.slashDuration : 0;
    const lungeOffset = player.slashTimer > 0 ? Math.sin(slashProgress * Math.PI) * PARRY_CONFIG.slashLunge : 0;
    const visX = player.x + Math.cos(player.slashAngle) * lungeOffset;
    const visY = player.y + Math.sin(player.slashAngle) * lungeOffset;

    rig.root.position.set(visX, visY);

    const distToBullet = primaryRef && primaryRef.active
      ? Math.hypot(primaryRef.x - player.x, primaryRef.y - player.y)
      : Infinity;
    const parryReady = !player.isLoaded && primaryRef && primaryRef.active && !primaryRef.capturedBy &&
      distToBullet <= PARRY_CONFIG.catchRadius * player.parryScale;

    const tickAngle = player.lockedTargetAngle !== null ? player.lockedTargetAngle : player.moveAngle;
    rig.drawRings(dangerWarning, player.parryRingPulse, player.parryScale, tickAngle, !player.isLoaded, parryReady);
    rig.renderBreathRing?.(
      player.breath / Math.max(0.01, player.maxBreath),
      Boolean(input?.isHolding),
      player.isHot,
      !player.isHot && player.coldTimer > 0.25
    );
    rig.parryRing.rotation = elapsed * 0.35;
    rig.renderPhaseDash(
      player.x,
      player.y,
      player.dashTimer > 0,
      player.dashCooldown,
      player.dashMaxCooldown,
      player.dashReadyFlashTimer,
      player.dashTrail
    );

    const speedRatio = Math.min(1, speed / PLAYER_CONFIG.speed);
    const velOffsetX = speed > 5 ? (player.vx / PLAYER_CONFIG.speed) * 2.5 : 0;
    const velOffsetY = speed > 5 ? (player.vy / PLAYER_CONFIG.speed) * 2.5 : 0;

    const rightX = -Math.sin(player.facingAngle);
    const rightY = Math.cos(player.facingAngle);
    const strafeNorm = (player.vx * rightX + player.vy * rightY) / PLAYER_CONFIG.speed;
    const bankRoll = Math.max(-0.08, Math.min(0.08, strafeNorm * 0.08));

    rig.upperBody.position.set(velOffsetX, velOffsetY);
    rig.upperBody.rotation = player.dashTimer > 0 ? player.dashAngle : (player.facingAngle + bankRoll);
    if (player.dashTimer > 0) {
      rig.upperBody.scale.set(1.38, 0.68);
    } else {
      rig.upperBody.scale.set(
        player.lungeScaleX * (1 - player.recoilOffset * 0.015),
        player.lungeScaleY * (1 - speedRatio * 0.02)
      );
    }

    const targetLagX = Math.max(-4, Math.min(4, -player.vx * 0.014));
    const targetLagY = Math.max(-4, Math.min(4, -player.vy * 0.014));
    const haloBlend = 1 - Math.exp(-14 * dt);
    player.haloLagX += (targetLagX - player.haloLagX) * haloBlend;
    player.haloLagY += (targetLagY - player.haloLagY) * haloBlend;

    const cosF = Math.cos(-player.facingAngle);
    const sinF = Math.sin(-player.facingAngle);
    const localLagX = player.haloLagX * cosF - player.haloLagY * sinF;
    const localLagY = player.haloLagX * sinF + player.haloLagY * cosF;
    rig.crownHalo.position.set(localLagX, localLagY);

    const yankHeld = input.yankHeld && !player.isLoaded;
    const pulse = Math.sin(elapsed * 4.2) * 1.2;
    const angles = [Math.PI - 0.55, Math.PI, Math.PI + 0.55];
    for (let i = 0; i < rig.chevrons.length; i++) {
      const a = yankHeld ? angles[i] + elapsed * 7.5 : angles[i];
      const dist = (yankHeld ? 20 : 17) + pulse;
      const chev = rig.chevrons[i];
      chev.position.set(Math.cos(a) * dist, Math.sin(a) * dist);
      chev.rotation = a + Math.PI;
    }

    const tierColor = primaryRef && primaryRef.active
      ? primaryRef.hostileToPlayer
        ? COLORS.hostileOrange
        : TIER_CONFIG[primaryRef.tier].color
      : TIER_CONFIG[1].color;

    rig.updateWeaponMorph(
      player.bladeMorph,
      player.recoilOffset,
      player.muzzleFlashAlpha,
      parryReady,
      slashProgress,
      player.swingDir,
      tierColor,
      elapsed,
      player.isHot,
      Boolean(input?.isHolding)
    );

    updateCloak(dt);
    rig.renderCloak(cloakNodes, PLAYER_CONFIG.cloakWidths, tierColor);
    rig.renderTether(
      yankHeld && primaryRef && primaryRef.active && !primaryRef.capturedBy,
      visX,
      visY,
      primaryRef ? primaryRef.x : visX,
      primaryRef ? primaryRef.y : visY,
      elapsed,
      tierColor
    );
    rig.renderSlash(
      player.slashTimer > 0,
      visX,
      visY,
      player.slashAngle,
      slashProgress,
      player.swingDir,
      player.slashHitFlash,
      tierColor
    );
  }

  return {
    state: player,
    getMuzzlePosition,
    triggerFireRecoil,
    reloadForRoom,
    startPhaseDash,
    resetDashCooldown,
    resetRun,
    takeDamage,
    startParrySlash,
    onParrySuccess,
    launch,
    refillBreath,
    coolDown,
    update,
  };
}

export function createBullet(rig, sparkPool) {
  const bullet = {
    isPrimary: true,
    active: false,
    tier: 1,
    startTier: 1,
    baseRadius: BULLET_CONFIG.radius,
    speedMult: 1.0,
    tier3SpeedMult: 1.0,
    bloodlustMult: 1.0,
    gateCooldown: 0,
    crownId: 'iron',
    snowballStacks: 0,
    radiusScale: 1.0,
    wasParriedThisFlight: false,
    hostileToPlayer: false,
    hostileBounces: 0,
    volatileBounces: 0,
    safeClear: false,
    capturedBy: null,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: BULLET_CONFIG.radius,
    speed: TIER_CONFIG[1].speed,
    bounces: 0,
    bouncesSinceParry: 0,
    isDashParried: false,
    isBlinkVolley: false,
    parryGraceTimer: 0,
    squashTimer: 0,
    emberTimer: 0,
    trail: [],
    sampleTrailPoint() {
      const last = bullet.trail[bullet.trail.length - 1];
      if (!last || Math.hypot(bullet.x - last.x, bullet.y - last.y) >= 3.5) {
        bullet.trail.push({ x: bullet.x, y: bullet.y });
        if (bullet.trail.length > BULLET_CONFIG.trailLength) {
          bullet.trail.shift();
        }
      }
    },
  };

  rig.bodyRoot.visible = false;
  rig.trailGfx.visible = false;

  function applyScale() {
    const baseScale = bullet.hostileToPlayer ? 1.15 : TIER_CONFIG[bullet.tier].scale;
    const crownRadiusRatio = bullet.baseRadius / BULLET_CONFIG.radius;
    rig.bodyRoot.scale.set(baseScale * bullet.radiusScale * crownRadiusRatio);
    bullet.radius = bullet.baseRadius * bullet.radiusScale;
  }

  function setCrownProfile(crownDef) {
    bullet.crownId = crownDef?.id || 'iron';
    bullet.baseRadius = crownDef?.bulletRadius ?? BULLET_CONFIG.radius;
    bullet.speedMult = crownDef?.speedMult ?? 1.0;
    bullet.tier3SpeedMult = crownDef?.tier3SpeedMult ?? 1.0;
    bullet.startTier = crownDef?.startTier ?? 1;
    bullet.radius = bullet.baseRadius * bullet.radiusScale;
    applyScale();
  }

  function getEffectiveSpeed(tier) {
    const base = TIER_CONFIG[tier].speed * bullet.speedMult * (bullet.bloodlustMult || 1.0);
    return tier === 3 ? base * (bullet.tier3SpeedMult || 1.0) : base;
  }

  function setBloodlustMult(mult) {
    bullet.bloodlustMult = mult;
    if (bullet.active && !bullet.capturedBy) {
      bullet.speed = getEffectiveSpeed(bullet.tier);
      const vLen = Math.hypot(bullet.vx, bullet.vy) || 1;
      bullet.vx = (bullet.vx / vLen) * bullet.speed;
      bullet.vy = (bullet.vy / vLen) * bullet.speed;
    }
  }

  function resetRoomModifiers() {
    bullet.snowballStacks = 0;
    bullet.bloodlustMult = 1.0;
    bullet.gateCooldown = 0;
    bullet.radiusScale = 1.0;
    bullet.radius = bullet.baseRadius;
    applyScale();
    if (!bullet.active) {
      rig.trailGfx.clear();
    }
  }

  function addSnowballStack() {
    bullet.snowballStacks += 1;
    bullet.radiusScale = Math.min(2.4, bullet.radiusScale * 1.18);
    applyScale();
  }

  function upgradeTier(newTier) {
    bullet.tier = Math.max(1, Math.min(3, newTier));
    bullet.speed = getEffectiveSpeed(bullet.tier);
    const vLen = Math.hypot(bullet.vx, bullet.vy) || 1;
    bullet.vx = (bullet.vx / vLen) * bullet.speed;
    bullet.vy = (bullet.vy / vLen) * bullet.speed;
    rig.setAppearance(bullet.tier, bullet.hostileToPlayer);
    applyScale();
  }

  function fire(x, y, angle) {
    bullet.active = true;
    bullet.tier = bullet.startTier || 1;
    bullet.wasParriedThisFlight = false;
    bullet.hostileToPlayer = false;
    bullet.hostileBounces = 0;
    bullet.volatileBounces = 0;
    bullet.safeClear = false;
    bullet.gateCooldown = 0;
    bullet.capturedBy = null;
    bullet.speed = getEffectiveSpeed(bullet.tier);
    bullet.x = x;
    bullet.y = y;
    bullet.vx = Math.cos(angle) * bullet.speed;
    bullet.vy = Math.sin(angle) * bullet.speed;
    bullet.bounces = 0;
    bullet.bouncesSinceParry = 0;
    bullet.isDashParried = false;
    bullet.isBlinkVolley = false;
    bullet.parryGraceTimer = 0;
    bullet.squashTimer = 0;
    bullet.emberTimer = 0;
    bullet.trail = [{ x, y }, { x, y }];
    rig.setAppearance(bullet.tier, false);
    applyScale();
    rig.bodyRoot.visible = true;
    rig.trailGfx.visible = true;
  }

  function redirectOnParry(angle, newTier, overrideSpeed = null, isDashParry = false) {
    bullet.wasParriedThisFlight = true;
    bullet.hostileToPlayer = false;
    bullet.hostileBounces = 0;
    bullet.volatileBounces = 0;
    bullet.bouncesSinceParry = 0;
    bullet.isDashParried = !!isDashParry;
    bullet.isBlinkVolley = false;
    bullet.capturedBy = null;
    bullet.tier = Math.max(1, Math.min(3, newTier));
    const base = overrideSpeed !== null
      ? overrideSpeed * bullet.speedMult * (bullet.bloodlustMult || 1.0) * (bullet.tier === 3 ? (bullet.tier3SpeedMult || 1.0) : 1.0)
      : getEffectiveSpeed(bullet.tier);
    bullet.speed = base;
    bullet.vx = Math.cos(angle) * bullet.speed;
    bullet.vy = Math.sin(angle) * bullet.speed;
    bullet.parryGraceTimer = PARRY_CONFIG.graceTimer;
    bullet.trail = [{ x: bullet.x, y: bullet.y }, { x: bullet.x, y: bullet.y }];
    rig.setAppearance(bullet.tier, false);
    applyScale();
  }

  function redirectHostile(angle, speed, isBlinkVolley = false) {
    bullet.hostileToPlayer = true;
    bullet.hostileBounces = 0;
    bullet.bouncesSinceParry = 0;
    bullet.isDashParried = false;
    bullet.isBlinkVolley = !!isBlinkVolley;
    bullet.capturedBy = null;
    bullet.speed = speed;
    bullet.vx = Math.cos(angle) * bullet.speed;
    bullet.vy = Math.sin(angle) * bullet.speed;
    bullet.trail = [{ x: bullet.x, y: bullet.y }, { x: bullet.x, y: bullet.y }];
    rig.setAppearance(bullet.tier, true);
    applyScale();
  }

  function captureByVex(vex) {
    bullet.capturedBy = vex;
    bullet.x = vex.x;
    bullet.y = vex.y;
    bullet.vx = 0;
    bullet.vy = 0;
    bullet.trail = [{ x: vex.x, y: vex.y }, { x: vex.x, y: vex.y }];
  }

  function releaseFromVex(angle, overrideSpeed = null) {
    const safeAngle = Number.isFinite(angle) ? angle : Math.PI * 0.5;
    bullet.capturedBy = null;
    bullet.hostileToPlayer = true;
    bullet.hostileBounces = 0;
    bullet.speed = overrideSpeed ?? BULLET_CONFIG.hostileSpeed;
    bullet.vx = Math.cos(safeAngle) * bullet.speed;
    bullet.vy = Math.sin(safeAngle) * bullet.speed;
    bullet.x = Math.max(ARENA_BOUNDS.minX + bullet.radius + 2, Math.min(ARENA_BOUNDS.maxX - bullet.radius - 2, bullet.x + Math.cos(safeAngle) * 14));
    bullet.y = Math.max(ARENA_BOUNDS.minY + bullet.radius + 2, Math.min(ARENA_BOUNDS.maxY - bullet.radius - 2, bullet.y + Math.sin(safeAngle) * 14));
    bullet.trail = [{ x: bullet.x, y: bullet.y }, { x: bullet.x, y: bullet.y }];
    rig.setAppearance(bullet.tier, true);
    applyScale();
  }

  function coolHostileToSafe(fallbackAngle = Math.PI * 0.5) {
    bullet.capturedBy = null;
    bullet.hostileToPlayer = false;
    bullet.hostileBounces = 0;
    bullet.volatileBounces = 0;
    bullet.tier = bullet.startTier || 1;
    bullet.speed = TIER_CONFIG[bullet.tier].speed * bullet.speedMult;
    const rawLen = Math.hypot(bullet.vx, bullet.vy);
    if (rawLen < 1e-3) {
      const a = Number.isFinite(fallbackAngle) ? fallbackAngle : Math.PI * 0.5;
      bullet.vx = Math.cos(a) * bullet.speed;
      bullet.vy = Math.sin(a) * bullet.speed;
    } else {
      bullet.vx = (bullet.vx / rawLen) * bullet.speed;
      bullet.vy = (bullet.vy / rawLen) * bullet.speed;
    }
    rig.setAppearance(bullet.tier, false);
    applyScale();
  }

  function markVolatileHostile() {
    bullet.hostileToPlayer = true;
    bullet.hostileBounces = 0;
    rig.setAppearance(bullet.tier, true);
    applyScale();
  }

  function triggerBounceSquash() {
    bullet.squashTimer = BULLET_CONFIG.bounceSquashDuration;
  }

  function recall() {
    bullet.active = false;
    bullet.tier = 1;
    bullet.wasParriedThisFlight = false;
    bullet.hostileToPlayer = false;
    bullet.hostileBounces = 0;
    bullet.safeClear = false;
    bullet.bouncesSinceParry = 0;
    bullet.isDashParried = false;
    bullet.isBlinkVolley = false;
    bullet.capturedBy = null;
    bullet.trail = [];
    resetRoomModifiers();
    rig.bodyRoot.visible = false;
    rig.trailGfx.visible = false;
    rig.trailGfx.clear();
  }

  function updateVisuals(dt, elapsed) {
    if (!bullet.active) return;

    if (bullet.capturedBy) {
      bullet.x = bullet.capturedBy.x;
      bullet.y = bullet.capturedBy.y;
      rig.bodyRoot.position.set(bullet.x, bullet.y);
      rig.reticle.rotation = elapsed * 10;
      rig.renderTrail([], bullet.tier, false);
      return;
    }

    if (bullet.parryGraceTimer > 0) {
      bullet.parryGraceTimer = Math.max(0, bullet.parryGraceTimer - dt);
    }
    if (bullet.gateCooldown > 0) {
      bullet.gateCooldown = Math.max(0, bullet.gateCooldown - dt);
    }
    if (bullet.squashTimer > 0) {
      bullet.squashTimer = Math.max(0, bullet.squashTimer - dt);
    }

    if ((bullet.tier >= 2 || bullet.hostileToPlayer) && sparkPool) {
      const interval = bullet.tier === 3 ? 0.022 : 0.035;
      bullet.emberTimer += dt;
      if (bullet.emberTimer >= interval) {
        bullet.emberTimer = 0;
        const backAngle = Math.atan2(-bullet.vy, -bullet.vx);
        const col = bullet.hostileToPlayer ? COLORS.hostileOrange : TIER_CONFIG[bullet.tier].color;
        sparkPool.spawnBurst(
          bullet.x,
          bullet.y,
          Math.cos(backAngle),
          Math.sin(backAngle),
          bullet.tier === 3 ? 2 : 1,
          col,
          0.7
        );
      }
    }

    const angle = Math.atan2(bullet.vy, bullet.vx);
    const vibX = bullet.tier === 3 && !bullet.hostileToPlayer ? (Math.random() - 0.5) * 3 : 0;
    const vibY = bullet.tier === 3 && !bullet.hostileToPlayer ? (Math.random() - 0.5) * 3 : 0;

    rig.bodyRoot.position.set(bullet.x + vibX, bullet.y + vibY);
    rig.spearhead.rotation = angle;
    rig.wings.rotation = angle;
    rig.machCones.rotation = angle;
    rig.reticle.rotation = -elapsed * (5.5 + bullet.tier * 1.5);

    if (bullet.squashTimer > 0) {
      rig.spearhead.scale.set(0.74, 1.28);
    } else {
      rig.spearhead.scale.set(1.12, 0.94);
    }

    if (bullet.trail.length > 0) {
      bullet.trail[bullet.trail.length - 1] = { x: bullet.x, y: bullet.y };
    }
    rig.renderTrail(bullet.trail, bullet.tier, bullet.hostileToPlayer);
  }

  return {
    state: bullet,
    setCrownProfile,
    setBloodlustMult,
    resetRoomModifiers,
    addSnowballStack,
    upgradeTier,
    fire,
    redirectOnParry,
    redirectHostile,
    captureByVex,
    releaseFromVex,
    coolHostileToSafe,
    markVolatileHostile,
    triggerBounceSquash,
    recall,
    updateVisuals,
  };
}
