import { BOSS_CONFIG, ARENA_WIDTH, ARENA_HEIGHT, COLORS } from './config.js';
import { castAimRay } from './physics.js';

const PHASE_POSTURE = [6.0, 7.5, 9.0];
const FLANK_ANCHORS = [
  { x: 140, y: 200 },
  { x: 400, y: 200 },
  { x: 180, y: 275 },
  { x: 360, y: 275 },
];

export function createArbiterBoss(rig) {
  let rng = Math.random;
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
    posture: PHASE_POSTURE[0],
    maxPosture: PHASE_POSTURE[0],
    rallyCount: 0,
    hitCooldown: 0,
    idleTimer: 0,
    stallFireTimer: 0,
    stallRallyTimer: 0,
    // Phase 1 Flank Anchors & Crescent Ink Wave
    flankIndex: 0,
    flankTimer: 0,
    waveTimer: 2.2,
    waveWindupTimer: 0,
    waveAimAngle: Math.PI * 0.5,
    inkWaves: [],
    // Phase 1+ Horizon Cleave
    cleaveState: 'idle', // idle | windup | fire
    cleaveTimer: 0,
    cleaveY: 740,
    // Phase 2 Mirror Pillars, Directional Guard, Banked Return & Catch Feint
    reflectorsDeployed: false,
    reflectorWarningTimer: 0,
    guardAngle: Math.PI * 0.5,
    guardStaggerTimer: 0,
    bankTelegraphTimer: 0,
    bankTelegraphPts: null,
    pendingBankAngle: 0,
    pendingBankSpeed: 740,
    feintTimer: 0,
    feintUsedThisRally: false,
    pendingFeintAngle: 0,
    pendingFeintSpeed: 740,
    // Phase 3 Afterimage Blink, Blink-Volley & Chalk Execution Lines
    blinkCooldown: 0,
    returnsSinceBlink: 0,
    blinkVolleyTimer: 0,
    blinkVolleyBulletCtrl: null,
    blinkVolleyAngle: Math.PI * 0.5,
    blinkVolleySpeed: 940,
    chalkTimer: 3.4,
    chalkLines: [],
    // Interactive Execute Finisher
    executeState: 'NONE', // NONE | STAGGER_EXECUTE
    executeTimer: 0,
    // Finisher Relic
    crownRelicActive: false,
    passiveChipTimers: {},
    rig,
  };

  function getPhaseMaxPosture(phaseNum, loopCount, hasSovereign) {
    const base = PHASE_POSTURE[Math.max(0, Math.min(2, phaseNum - 1))];
    return base + Math.min(2.0, (loopCount - 1) * 0.6) + (hasSovereign ? 0.5 : 0);
  }

  function spawn(loopCount = 1, activeDecrees = [], crownDef = null, rngNext = Math.random) {
    rng = typeof rngNext === 'function' ? rngNext : Math.random;
    const hasHaste = activeDecrees.includes('haste');
    const hasSovereign = activeDecrees.includes('sovereign');
    boss.active = true;
    boss.alive = true;
    boss.archetype = loopCount >= 2 ? 'rift_warden' : 'arbiter';
    boss.loopCount = loopCount;
    boss.hasSovereign = hasSovereign;
    boss.crownPostureMult = crownDef?.bossPostureMult ?? 1.0;
    boss.feintDurationOverride = hasSovereign ? 0.30 : BOSS_CONFIG.feintDuration;
    boss.x = ARENA_WIDTH * 0.5;
    boss.y = BOSS_CONFIG.baseY;
    boss.vx = BOSS_CONFIG.glideSpeed * Math.min(1.28, 1 + (loopCount - 1) * 0.08) * (hasHaste ? 1.18 : 1.0);
    boss.vy = 0;
    boss.phase = 1;
    boss.maxPosture = getPhaseMaxPosture(1, loopCount, hasSovereign);
    boss.posture = boss.maxPosture;
    boss.rallyCount = 0;
    boss.hitCooldown = 0;
    boss.idleTimer = 0;
    boss.stallFireTimer = 0;
    boss.stallRallyTimer = 0;
    boss.flankIndex = 0;
    boss.flankTimer = 1.6;
    boss.waveTimer = 2.2;
    boss.waveWindupTimer = 0;
    boss.inkWaves = [];
    boss.cleaveState = 'idle';
    boss.cleaveTimer = 0;
    boss.reflectorsDeployed = false;
    boss.reflectorWarningTimer = 0;
    boss.guardAngle = Math.PI * 0.5;
    boss.guardStaggerTimer = 0;
    boss.bankTelegraphTimer = 0;
    boss.bankTelegraphPts = null;
    boss.feintTimer = 0;
    boss.feintUsedThisRally = false;
    boss.feintBulletCtrl = null;
    boss.blinkCooldown = 0;
    boss.returnsSinceBlink = 0;
    boss.blinkVolleyTimer = 0;
    boss.blinkVolleyBulletCtrl = null;
    boss.chalkTimer = 3.2;
    boss.chalkLines = [];
    boss.executeState = 'NONE';
    boss.executeTimer = 0;
    boss.crownRelicActive = false;
    boss.passiveChipTimers = {};
  }

  function reset() {
    boss.active = false;
    boss.alive = false;
    boss.crownRelicActive = false;
    boss.executeState = 'NONE';
    boss.inkWaves = [];
    boss.chalkLines = [];
    rig.reset();
  }

  function enterPhase(newPhase, callbacks) {
    boss.phase = Math.max(1, Math.min(3, newPhase));
    boss.maxPosture = getPhaseMaxPosture(boss.phase, boss.loopCount, boss.hasSovereign);
    boss.posture = boss.maxPosture;
    boss.rallyCount = 0;
    boss.cleaveState = 'idle';
    boss.feintTimer = 0;
    boss.blinkVolleyTimer = 0;
    boss.bankTelegraphTimer = 0;
    boss.waveWindupTimer = 0;
    boss.guardStaggerTimer = 0;
    boss.executeState = 'NONE';
    boss.executeTimer = 0;
    if (boss.phase === 2 && !boss.reflectorsDeployed) {
      boss.reflectorWarningTimer = BOSS_CONFIG.reflectorWarningDuration;
      callbacks?.onReflectorWarning?.();
    }
    if (boss.phase >= 3) {
      if (boss.reflectorsDeployed || boss.reflectorWarningTimer > 0) {
        boss.reflectorsDeployed = false;
        boss.reflectorWarningTimer = 0;
        callbacks?.onDropPillars?.();
      }
      boss.chalkTimer = 2.6;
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
      const nx = 115 + rng() * (425 - 115);
      const ny = 165 + rng() * (290 - 165);
      if (Math.hypot(nx - oldX, ny - oldY) >= 160 && Math.hypot(nx - player.x, ny - player.y) > 125) {
        rig.spawnBlinkGhost(oldX, oldY);
        boss.x = nx;
        boss.y = ny;
        boss.blinkCooldown = BOSS_CONFIG.blinkCooldown;
        boss.returnsSinceBlink = 0;
        callbacks?.onBlink?.();
        return true;
      }
    }
    return false;
  }

  function confirmExecute(callbacks) {
    if (!boss.active || !boss.alive || boss.executeState !== 'STAGGER_EXECUTE') return false;
    boss.executeState = 'NONE';
    boss.executeTimer = 0;
    callbacks?.onExecuteConfirm?.(boss.x, boss.y, boss.phase);
    if (boss.phase < 3) {
      const nextP = boss.phase + 1;
      callbacks?.onGuardBreak?.(boss.x, boss.y, boss.phase);
      enterPhase(nextP, callbacks);
    } else {
      boss.alive = false;
      boss.crownRelicActive = true;
      callbacks?.onFinisher?.(boss.x, boss.y);
    }
    return true;
  }

  function executeBossReturn(bulletCtrl, player, allSegments, callbacks) {
    const speed = computeReturnSpeed();
    const directAngle = Math.atan2(player.y - boss.y, player.x - boss.x);

    // Phase 2 Banked Return (~55% chance)
    if (boss.phase >= 2 && rng() < 0.55) {
      const sideSign = player.x < ARENA_WIDTH * 0.5 ? 1 : -1;
      const bankAngle = directAngle + sideSign * (0.48 + rng() * 0.25);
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
    if (!boss.active || !boss.alive || boss.hitCooldown > 0 || boss.feintTimer > 0 || boss.blinkVolleyTimer > 0) return;

    if (boss.executeState === 'STAGGER_EXECUTE') {
      boss.hitCooldown = 0.14;
      confirmExecute(callbacks);
      return;
    }

    boss.hitCooldown = 0.14;
    boss.idleTimer = 0;
    boss.stallFireTimer = 0;
    boss.stallRallyTimer = 0;

    // Phase 2 Directional Guard (±62° = 1.082 rad)
    if (boss.phase === 2 && boss.guardStaggerTimer <= 0) {
      const hitFromAngle = Math.atan2(b.y - boss.y, b.x - boss.x);
      const diff = Math.abs(Math.atan2(Math.sin(hitFromAngle - boss.guardAngle), Math.cos(hitFromAngle - boss.guardAngle)));
      if (diff <= 1.082) {
        const breaksGuard = (b.crownId === 'heavy' && b.tier >= 2) || b.isDashParried;
        if (breaksGuard) {
          boss.guardStaggerTimer = 0.6;
          rig.triggerArmorFlash();
        } else {
          boss.posture = Math.max(0.25, boss.posture - 0.15);
          rig.triggerArmorFlash();
          callbacks?.onGuardDeflect?.(boss.x, boss.y);
          executeBossReturn(bulletCtrl, player, allSegments, callbacks);
          return;
        }
      }
    }

    let dmg = 1.0;
    if (boss.rallyCount >= 1 || b.wasParriedThisFlight) {
      dmg = b.tier >= 3 ? 1.6 : 1.2;
    }
    if (b.bouncesSinceParry >= 1) {
      dmg *= 1.5;
      callbacks?.onCritHit?.('BANK ×1.5', boss.x, boss.y - 44);
    }
    if (b.isDashParried) {
      dmg *= 2.0;
      callbacks?.onCritHit?.('DASH CRIT ×2', boss.x, boss.y - 60);
    }
    if (b.isBlinkVolley) {
      dmg *= 2.0;
      callbacks?.onCritHit?.('HIJACK ×2', boss.x, boss.y - 52);
    }
    dmg *= (boss.crownPostureMult ?? 1.0);

    const canBreak = (boss.rallyCount >= 1 || b.wasParriedThisFlight) && boss.posture - dmg <= 0;

    if (canBreak) {
      boss.posture = 0;
      boss.executeState = 'STAGGER_EXECUTE';
      boss.executeTimer = 1.8;
      boss.cleaveState = 'idle';
      boss.waveWindupTimer = 0;
      rig.triggerArmorFlash();
      callbacks?.onResetPlayerDash?.();
      callbacks?.onExecuteReady?.(boss.x, boss.y);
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

    // Phase 3 Blink-Volley Bullet Hijack (~45% chance when rallyCount >= 1)
    if (boss.phase === 3 && rng() < 0.45 && tryBlinkPhase3(player, callbacks)) {
      boss.blinkVolleyTimer = 0.42;
      boss.blinkVolleyBulletCtrl = bulletCtrl;
      boss.blinkVolleySpeed = Math.max(880, computeReturnSpeed());
      boss.blinkVolleyAngle = Math.atan2(player.y - boss.y, player.x - boss.x);
      b.capturedBy = boss;
      b.x = boss.x;
      b.y = boss.y;
      b.vx = 0;
      b.vy = 0;
      callbacks?.onBlinkVolley?.();
      return;
    }

    // Phase 2 Catch Feint (~40% chance when rallyCount >= 2, max once/rally)
    if (boss.phase >= 2 && boss.rallyCount >= 2 && !boss.feintUsedThisRally && rng() < 0.40) {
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
    if (boss.guardStaggerTimer > 0) boss.guardStaggerTimer = Math.max(0, boss.guardStaggerTimer - dt);

    // Interactive STAGGER_EXECUTE Finisher Window (1.8s)
    if (boss.executeState === 'STAGGER_EXECUTE') {
      boss.executeTimer = Math.max(0, boss.executeTimer - dt);
      if (boss.executeTimer === 0) {
        boss.executeState = 'NONE';
        boss.posture = boss.maxPosture * 0.25;
        callbacks?.onExecuteMiss?.(boss.x, boss.y);
      }
      rig.updateVisuals(boss, bulletCtrl.state, dt, elapsed);
      return;
    }

    // Phase 2 Guard Angle tracking (1.75 rad/s)
    if (boss.phase === 2 && boss.guardStaggerTimer <= 0) {
      const targetLook = bulletCtrl.state.active
        ? Math.atan2(bulletCtrl.state.y - boss.y, bulletCtrl.state.x - boss.x)
        : Math.atan2(player.y - boss.y, player.x - boss.x);
      const gDiff = Math.atan2(Math.sin(targetLook - boss.guardAngle), Math.cos(targetLook - boss.guardAngle));
      boss.guardAngle += Math.sign(gDiff) * Math.min(Math.abs(gDiff), 1.75 * dt);
    }

    // Phase 2 Reflector warning -> deploy
    if (boss.reflectorWarningTimer > 0) {
      boss.reflectorWarningTimer = Math.max(0, boss.reflectorWarningTimer - dt);
      if (boss.reflectorWarningTimer === 0 && !boss.reflectorsDeployed) {
        boss.reflectorsDeployed = true;
        callbacks?.onReflectorsLock?.();
      }
    }

    // Phase 3 Blink-Volley hold (0.42s)
    if (boss.blinkVolleyTimer > 0) {
      boss.blinkVolleyTimer = Math.max(0, boss.blinkVolleyTimer - dt);
      const bvCtrl = boss.blinkVolleyBulletCtrl || bulletCtrl;
      bvCtrl.state.x = boss.x;
      bvCtrl.state.y = boss.y;
      if (boss.blinkVolleyTimer === 0) {
        const angle = Math.atan2(player.y - boss.y, player.x - boss.x);
        bvCtrl.redirectHostile(angle, boss.blinkVolleySpeed || 940, true);
        rig.triggerSlash(angle);
        boss.blinkVolleyBulletCtrl = null;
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

    // Phase 1 Flank Anchors vs Phase 2/3 Horizontal Glide
    if (boss.phase === 1) {
      boss.flankTimer -= dt;
      if (boss.flankTimer <= 0) {
        boss.flankTimer = 1.8;
        boss.flankIndex = (boss.flankIndex + 1 + Math.floor(rng() * 2)) % FLANK_ANCHORS.length;
      }
      const anchor = FLANK_ANCHORS[boss.flankIndex];
      const adx = anchor.x - boss.x;
      const ady = anchor.y - boss.y;
      const adist = Math.hypot(adx, ady);
      if (adist > 4) {
        const glide = Math.min(adist, 145 * dt);
        boss.x += (adx / adist) * glide;
        boss.y += (ady / adist) * glide;
      }
    } else {
      const speedMult = boss.phase === 3 ? 1.35 : 1.15;
      boss.x += boss.vx * speedMult * dt;
      boss.y += (BOSS_CONFIG.baseY - boss.y) * Math.min(1, 4 * dt);
      if (boss.x <= BOSS_CONFIG.minX) {
        boss.x = BOSS_CONFIG.minX;
        boss.vx = Math.abs(boss.vx);
      } else if (boss.x >= BOSS_CONFIG.maxX) {
        boss.x = BOSS_CONFIG.maxX;
        boss.vx = -Math.abs(boss.vx);
      }
    }

    // Phase 1+ Crescent Ink Wave (0.55s windup -> 130px wide wave @ 340 px/s)
    if (boss.waveWindupTimer > 0) {
      boss.waveWindupTimer = Math.max(0, boss.waveWindupTimer - dt);
      if (boss.waveWindupTimer === 0) {
        boss.inkWaves.push({
          x: boss.x,
          y: boss.y,
          angle: boss.waveAimAngle,
          vx: Math.cos(boss.waveAimAngle) * 340,
          vy: Math.sin(boss.waveAimAngle) * 340,
          halfWidth: 65,
          life: 2.6,
        });
      }
    } else {
      boss.waveTimer -= dt;
      if (boss.waveTimer <= 0) {
        boss.waveTimer = boss.archetype === 'rift_warden'
          ? (boss.phase === 1 ? 1.9 : 2.5)
          : (boss.phase === 1 ? 2.6 : 3.4);
        boss.waveWindupTimer = 0.55;
        boss.waveAimAngle = Math.atan2(player.y - boss.y, player.x - boss.x);
      }
    }
    for (let i = boss.inkWaves.length - 1; i >= 0; i--) {
      const w = boss.inkWaves[i];
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.life -= dt;
      if (w.life <= 0 || w.y > ARENA_HEIGHT + 40 || w.x < -40 || w.x > ARENA_WIDTH + 40) {
        boss.inkWaves.splice(i, 1);
      }
    }

    // Phase 3 Chalk Execution Lines (2 crisscrossing 0.85s lines -> 0.16s lethal slash)
    if (boss.phase === 3) {
      boss.chalkTimer -= dt;
      if (boss.chalkTimer <= 0 && boss.chalkLines.length === 0) {
        boss.chalkTimer = 3.8;
        const px = player.x;
        const py = player.y;
        const baseA = (rng() - 0.5) * 0.6;
        for (const offsetA of [baseA - 0.65, baseA + 0.65]) {
          const cos = Math.cos(offsetA);
          const sin = Math.sin(offsetA);
          boss.chalkLines.push({
            x1: px - cos * 380,
            y1: py - sin * 380,
            x2: px + cos * 380,
            y2: py + sin * 380,
            timer: 0.85,
            state: 'warn', // warn | fire
            scarred: false,
          });
        }
      }
    }
    for (let i = boss.chalkLines.length - 1; i >= 0; i--) {
      const cl = boss.chalkLines[i];
      cl.timer -= dt;
      if (cl.state === 'warn' && cl.timer <= 0) {
        cl.state = 'fire';
        cl.timer = 0.16;
        if (!cl.scarred) {
          cl.scarred = true;
          callbacks?.onChalkLineFire?.(cl);
        }
      } else if (cl.state === 'fire' && cl.timer <= 0) {
        boss.chalkLines.splice(i, 1);
      }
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
    confirmExecute,
    handleBulletHit,
    applyPassiveChip,
    update,
  };
}
