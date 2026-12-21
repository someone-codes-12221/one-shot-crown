import { BOSS_CONFIG, ARENA_WIDTH, COLORS } from './config.js';
import { castAimRay } from './physics.js';

export function createArbiterBoss(rig) {
  const boss = {
    active: false,
    alive: false,
    x: ARENA_WIDTH * 0.5,
    y: BOSS_CONFIG.baseY,
    vx: BOSS_CONFIG.glideSpeed,
    vy: 0,
    radius: BOSS_CONFIG.radius,
    phase: 1,
    loopCount: 1,
    posture: BOSS_CONFIG.maxPosture,
    maxPosture: BOSS_CONFIG.maxPosture,
    rallyCount: 0,
    hitCooldown: 0,
    idleTimer: 0,
    stallFireTimer: 0,
    stallRallyTimer: 0,
    // Phase 1+ Horizon Cleave
    cleaveState: 'idle', // idle | windup | fire
    cleaveTimer: 0,
    cleaveY: 740,
    // Phase 2 Reflectors, Banked Return & Catch Feint
    reflectorsDeployed: false,
    reflectorWarningTimer: 0,
    bankTelegraphTimer: 0,
    bankTelegraphPts: null,
    pendingBankAngle: 0,
    pendingBankSpeed: 740,
    feintTimer: 0,
    feintUsedThisRally: false,
    pendingFeintAngle: 0,
    pendingFeintSpeed: 740,
    // Phase 3 Afterimage Blink
    blinkCooldown: 0,
    returnsSinceBlink: 0,
    // Finisher Relic
    crownRelicActive: false,
    passiveChipTimers: {},
    rig,
  };

  function spawn(loopCount = 1, activeDecrees = [], crownDef = null) {
    const hasHaste = activeDecrees.includes('haste');
    const hasSovereign = activeDecrees.includes('sovereign');
    boss.active = true;
    boss.alive = true;
    boss.loopCount = loopCount;
    boss.crownPostureMult = crownDef?.bossPostureMult ?? 1.0;
    boss.feintDurationOverride = hasSovereign ? 0.30 : BOSS_CONFIG.feintDuration;
    boss.x = ARENA_WIDTH * 0.5;
    boss.y = BOSS_CONFIG.baseY;
    boss.vx = BOSS_CONFIG.glideSpeed * Math.min(1.28, 1 + (loopCount - 1) * 0.08) * (hasHaste ? 1.18 : 1.0);
    boss.vy = 0;
    boss.phase = 1;
    boss.maxPosture = BOSS_CONFIG.maxPosture + Math.min(1.5, (loopCount - 1) * 0.5) + (hasSovereign ? 0.5 : 0);
    boss.posture = boss.maxPosture;
    boss.rallyCount = 0;
    boss.hitCooldown = 0;
    boss.idleTimer = 0;
    boss.stallFireTimer = 0;
    boss.stallRallyTimer = 0;
    boss.cleaveState = 'idle';
    boss.cleaveTimer = 0;
    boss.reflectorsDeployed = false;
    boss.reflectorWarningTimer = 0;
    boss.bankTelegraphTimer = 0;
    boss.bankTelegraphPts = null;
    boss.feintTimer = 0;
    boss.feintUsedThisRally = false;
    boss.feintBulletCtrl = null;
    boss.blinkCooldown = 0;
    boss.returnsSinceBlink = 0;
    boss.crownRelicActive = false;
    boss.passiveChipTimers = {};
  }

  function reset() {
    boss.active = false;
    boss.alive = false;
    boss.crownRelicActive = false;
    rig.reset();
  }

  function enterPhase(newPhase, callbacks) {
    boss.phase = Math.max(1, Math.min(3, newPhase));
    boss.posture = boss.maxPosture;
    boss.rallyCount = 0;
    boss.cleaveState = 'idle';
    boss.feintTimer = 0;
    boss.bankTelegraphTimer = 0;
    if (boss.phase >= 2 && !boss.reflectorsDeployed) {
      boss.reflectorWarningTimer = BOSS_CONFIG.reflectorWarningDuration;
      callbacks?.onReflectorWarning?.();
    }
    if (boss.phase >= 3) {
      callbacks?.onPhase3Enter?.();
    }
  }

  function computeReturnSpeed() {
    const idx = Math.min(BOSS_CONFIG.rallySpeeds.length - 1, boss.rallyCount);
    return BOSS_CONFIG.rallySpeeds[idx];
  }

  function tryBlinkPhase3(player, callbacks) {
    boss.returnsSinceBlink += 1;
    if (boss.phase < 3 || boss.blinkCooldown > 0 || boss.returnsSinceBlink < 2) return;

    const oldX = boss.x;
    const oldY = boss.y;
    for (let attempt = 0; attempt < 20; attempt++) {
      const nx = 115 + Math.random() * (425 - 115);
      const ny = 165 + Math.random() * (290 - 165);
      if (Math.hypot(nx - oldX, ny - oldY) >= 160 && Math.hypot(nx - player.x, ny - player.y) > 125) {
        rig.spawnBlinkGhost(oldX, oldY);
        boss.x = nx;
        boss.y = ny;
        boss.blinkCooldown = BOSS_CONFIG.blinkCooldown;
        boss.returnsSinceBlink = 0;
        callbacks?.onBlink?.();
        return;
      }
    }
  }

  function executeBossReturn(bulletCtrl, player, allSegments, callbacks) {
    const speed = computeReturnSpeed();
    const directAngle = Math.atan2(player.y - boss.y, player.x - boss.x);

    // Phase 2 Banked Return (~55% chance)
    if (boss.phase >= 2 && Math.random() < 0.55) {
      const sideSign = player.x < ARENA_WIDTH * 0.5 ? 1 : -1;
      const bankAngle = directAngle + sideSign * (0.48 + Math.random() * 0.25);
      const ray = castAimRay(boss.x, boss.y, bankAngle, bulletCtrl.state.radius, allSegments);
      if (ray) {
        boss.bankTelegraphTimer = BOSS_CONFIG.bankTelegraphDuration;
        boss.bankTelegraphPts = {
          x0: ray.startX,
          y0: ray.startY,
          x1: ray.hitX,
          y1: ray.hitY,
          x2: ray.hitX + ray.reflectX * 140,
          y2: ray.hitY + ray.reflectY * 140,
        };
        callbacks?.onBankTick?.();
      }
      bulletCtrl.redirectHostile(bankAngle, speed);
      rig.triggerSlash(bankAngle);
      tryBlinkPhase3(player, callbacks);
      return;
    }

    bulletCtrl.redirectHostile(directAngle, speed);
    rig.triggerSlash(directAngle);
    tryBlinkPhase3(player, callbacks);
  }

  function handleBulletHit(bulletCtrl, player, allSegments, callbacks) {
    const b = bulletCtrl.state;
    if (!boss.active || !boss.alive || boss.hitCooldown > 0 || boss.feintTimer > 0) return;

    boss.hitCooldown = 0.14;
    boss.idleTimer = 0;
    boss.stallFireTimer = 0;
    boss.stallRallyTimer = 0;

    let dmg = 1.0;
    if (boss.rallyCount >= 1 || b.wasParriedThisFlight) {
      dmg = b.tier >= 3 ? 1.6 : 1.2;
    }
    dmg *= (boss.crownPostureMult ?? 1.0);

    const canBreak = (boss.rallyCount >= 1 || b.wasParriedThisFlight) && boss.posture - dmg <= 0;

    if (canBreak) {
      boss.posture = 0;
      if (boss.phase < 3) {
        const nextP = boss.phase + 1;
        callbacks?.onGuardBreak?.(boss.x, boss.y, boss.phase);
        enterPhase(nextP, callbacks);
      } else {
        boss.alive = false;
        boss.crownRelicActive = true;
        callbacks?.onFinisher?.(boss.x, boss.y);
      }
      return;
    }

    // Boss Parry
    if (boss.rallyCount === 0) {
      boss.posture = Math.max(0.25, boss.posture - dmg);
    } else {
      boss.posture = Math.max(0, boss.posture - dmg);
    }

    boss.rallyCount += 1;
    rig.triggerArmorFlash();
    callbacks?.onBossParry?.(boss.x, boss.y, boss.rallyCount);

    // Phase 2 Catch Feint (~40% chance when rallyCount >= 2, max once/rally)
    if (boss.phase >= 2 && boss.rallyCount >= 2 && !boss.feintUsedThisRally && Math.random() < 0.40) {
      boss.feintUsedThisRally = true;
      boss.feintTimer = boss.feintDurationOverride ?? BOSS_CONFIG.feintDuration;
      boss.feintBulletCtrl = bulletCtrl;
      boss.pendingFeintSpeed = computeReturnSpeed();
      boss.pendingFeintAngle = Math.atan2(player.y - boss.y, player.x - boss.x);
      b.capturedBy = boss;
      b.x = boss.x;
      b.y = boss.y;
      b.vx = 0;
      b.vy = 0;
      callbacks?.onFeintCharge?.();
      return;
    }

    executeBossReturn(bulletCtrl, player, allSegments, callbacks);
  }

  function applyPassiveChip(sourceKey, callbacks, amount = BOSS_CONFIG.passiveChipDamage) {
    if (!boss.active || !boss.alive) return false;
    const now = performance.now() / 1000;
    const last = boss.passiveChipTimers[sourceKey] || 0;
    if (now - last < BOSS_CONFIG.passiveChipIcd) return false;

    boss.passiveChipTimers[sourceKey] = now;
    if (boss.posture <= BOSS_CONFIG.passiveChipFloor) return false;

    boss.posture = Math.max(BOSS_CONFIG.passiveChipFloor, boss.posture - amount);
    rig.triggerArmorFlash();
    if (boss.cleaveState === 'windup') {
      boss.cleaveState = 'idle';
      boss.cleaveTimer = 0;
    }
    callbacks?.onPassiveChip?.(boss.x, boss.y);
    return true;
  }

  function update(dt, elapsed, player, bulletCtrl, allSegments, callbacks) {
    if (!boss.active) return;

    if (!boss.alive) {
      rig.updateVisuals(boss, bulletCtrl.state, dt, elapsed);
      return;
    }

    if (boss.hitCooldown > 0) boss.hitCooldown = Math.max(0, boss.hitCooldown - dt);
    if (boss.blinkCooldown > 0) boss.blinkCooldown = Math.max(0, boss.blinkCooldown - dt);
    if (boss.bankTelegraphTimer > 0) boss.bankTelegraphTimer = Math.max(0, boss.bankTelegraphTimer - dt);

    // Phase 2 Reflector warning -> deploy
    if (boss.reflectorWarningTimer > 0) {
      boss.reflectorWarningTimer = Math.max(0, boss.reflectorWarningTimer - dt);
      if (boss.reflectorWarningTimer === 0 && !boss.reflectorsDeployed) {
        boss.reflectorsDeployed = true;
        callbacks?.onReflectorsLock?.();
      }
    }

    // Catch Feint hold
    if (boss.feintTimer > 0) {
      boss.feintTimer = Math.max(0, boss.feintTimer - dt);
      const feintCtrl = boss.feintBulletCtrl || bulletCtrl;
      feintCtrl.state.x = boss.x;
      feintCtrl.state.y = boss.y;
      if (boss.feintTimer === 0) {
        const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
        feintCtrl.redirectHostile(angle, boss.pendingFeintSpeed || computeReturnSpeed());
        rig.triggerSlash(angle);
        boss.feintBulletCtrl = null;
        tryBlinkPhase3(player, callbacks);
      }
    }

    // Horizontal glide
    const speedMult = boss.phase === 3 ? 1.35 : boss.phase === 2 ? 1.15 : 1.0;
    boss.x += boss.vx * speedMult * dt;
    if (boss.x <= BOSS_CONFIG.minX) {
      boss.x = BOSS_CONFIG.minX;
      boss.vx = Math.abs(boss.vx);
    } else if (boss.x >= BOSS_CONFIG.maxX) {
      boss.x = BOSS_CONFIG.maxX;
      boss.vx = -Math.abs(boss.vx);
    }

    // Posture regen after 1.4s idle
    boss.idleTimer += dt;
    if (boss.idleTimer >= 1.4 && boss.rallyCount === 0 && boss.posture < boss.maxPosture) {
      boss.posture = Math.min(boss.maxPosture, boss.posture + 0.5 * dt);
    }

    // Stall -> Horizon Cleave
    if (player.isLoaded) {
      boss.stallFireTimer += dt;
    } else {
      boss.stallFireTimer = 0;
    }
    if (boss.rallyCount === 0) {
      boss.stallRallyTimer += dt;
    } else {
      boss.stallRallyTimer = 0;
    }

    if (boss.cleaveState === 'idle' && (boss.stallFireTimer > 3.2 || boss.stallRallyTimer > 5.5)) {
      boss.cleaveState = 'windup';
      boss.cleaveTimer = BOSS_CONFIG.cleaveWindup;
      boss.cleaveY = Math.max(380, Math.min(880, player.y));
      boss.stallFireTimer = 0;
      boss.stallRallyTimer = 0;
      callbacks?.onCleaveWindup?.();
    } else if (boss.cleaveState === 'windup') {
      boss.cleaveTimer -= dt;
      if (boss.cleaveTimer <= 0) {
        boss.cleaveState = 'fire';
        boss.cleaveTimer = BOSS_CONFIG.cleaveDuration;
        callbacks?.onCleaveFire?.();
      }
    } else if (boss.cleaveState === 'fire') {
      boss.cleaveTimer -= dt;
      if (boss.cleaveTimer <= 0) {
        boss.cleaveState = 'idle';
      }
    }

    rig.updateVisuals(boss, bulletCtrl.state, dt, elapsed);
  }

  return {
    state: boss,
    spawn,
    reset,
    enterPhase,
    handleBulletHit,
    applyPassiveChip,
    update,
  };
}
