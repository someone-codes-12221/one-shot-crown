import * as PIXI from 'pixi.js';
import { ShockwaveFilter, RGBSplitFilter } from 'pixi-filters';
import { FX_CONFIG, COLORS } from './config.js';

export function createFxManager(worldContainer, overlayContainer) {
  let hitStopTimer = 0;
  let impactFrameTimer = 0;
  let rgbSplitTimer = 0;
  let timeScale = 1.0;
  let targetTimeScale = 1.0;
  let hapticsEnabled = true;

  let shakeTimer = 0;
  let shakeIntensity = 0;
  let shakeX = 0;
  let shakeY = 0;
  const kick = { x: 0, y: 0 };

  let colorMatrix = null;
  try {
    colorMatrix = new PIXI.ColorMatrixFilter();
    colorMatrix.negative(false);
  } catch {
    colorMatrix = null;
  }

  let rgbSplit = null;
  try {
    rgbSplit = new RGBSplitFilter({
      red: { x: 4, y: 0 },
      green: { x: 0, y: 0 },
      blue: { x: -4, y: 0 },
    });
  } catch {
    rgbSplit = null;
  }

  let activeShockwave = null;
  let shockwaveTime = 0;

  const vectorRing = new PIXI.Graphics();
  vectorRing.visible = false;
  overlayContainer.addChild(vectorRing);
  let ringActive = false;
  let ringX = 0;
  let ringY = 0;
  let ringTimer = 0;
  let ringColor = COLORS.tier2;

  const crimsonFlash = new PIXI.Graphics();
  crimsonFlash.rect(0, 0, 540, 960).fill({ color: COLORS.tier3, alpha: 1 });
  crimsonFlash.alpha = 0;
  crimsonFlash.visible = false;
  overlayContainer.addChild(crimsonFlash);

  // Pooled Matte Polygonal Shatter Shards (72 shards)
  const shardContainer = new PIXI.Container();
  worldContainer.addChild(shardContainer);
  const shardPool = [];
  for (let i = 0; i < 72; i++) {
    const g = new PIXI.Graphics();
    g.visible = false;
    shardContainer.addChild(g);
    shardPool.push({
      gfx: g,
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      vr: 0,
      life: 0,
      maxLife: 0.45,
    });
  }

  function spawnShatterShards(x, y, dirX, dirY, colors, count = 8) {
    const baseAngle = Math.atan2(dirY, dirX);
    let spawned = 0;
    for (let i = 0; i < shardPool.length && spawned < count; i++) {
      const s = shardPool[i];
      if (!s.active) {
        const angle = baseAngle + (Math.random() - 0.5) * 2.1;
        const speed = 110 + Math.random() * 260;
        const col = colors[spawned % colors.length];
        const size = 4 + Math.random() * 5;

        s.active = true;
        s.x = x;
        s.y = y;
        s.vx = Math.cos(angle) * speed;
        s.vy = Math.sin(angle) * speed;
        s.vr = (Math.random() - 0.5) * 14;
        s.maxLife = 0.32 + Math.random() * 0.22;
        s.life = s.maxLife;

        s.gfx.clear();
        s.gfx
          .poly([size, 0, -size * 0.6, -size * 0.55, -size * 0.8, size * 0.45])
          .fill({ color: col })
          .stroke({ width: 0.8, color: COLORS.armorTrim });
        s.gfx.position.set(x, y);
        s.gfx.rotation = Math.random() * Math.PI * 2;
        s.gfx.scale.set(1);
        s.gfx.alpha = 1;
        s.gfx.visible = true;
        spawned++;
      }
    }
  }

  function clearShards() {
    for (const s of shardPool) {
      s.active = false;
      s.gfx.visible = false;
    }
  }

  function triggerHaptic(style = 'light') {
    if (!hapticsEnabled) return;
    try {
      const capHaptics = window.Capacitor?.Plugins?.Haptics;
      if (capHaptics?.impact && typeof style === 'string') {
        const map = {
          light: 'LIGHT',
          medium: 'MEDIUM',
          heavy: 'HEAVY',
          hurt: 'HEAVY',
          parry: 'MEDIUM',
          dashParry: 'HEAVY',
          wallRecoil: 'LIGHT',
          bossExecute: 'HEAVY',
        };
        capHaptics.impact({ style: map[style] || 'LIGHT' });
        return;
      }
      const vibMap = {
        light: [8],
        medium: [22],
        heavy: [35, 18, 25],
        hurt: [38, 24, 38],
        parry: [14],
        dashParry: [18, 22, 28],
        wallRecoil: [10],
        bossExecute: [35, 28, 55],
      };
      const pattern = Array.isArray(style) ? style : (vibMap[style] ?? [10]);
      if (navigator?.vibrate) navigator.vibrate(pattern);
    } catch {
      // Guarded for unsupported browsers
    }
  }

  function syncFilters() {
    const filters = [];
    if (impactFrameTimer > 0 && colorMatrix) {
      filters.push(colorMatrix);
    }
    if (rgbSplitTimer > 0 && rgbSplit) {
      filters.push(rgbSplit);
    }
    if (activeShockwave) {
      filters.push(activeShockwave);
    }
    worldContainer.filters = filters.length > 0 ? filters : null;
  }

  function triggerWallBounce(nx, ny) {
    kick.x = -nx * 3.5;
    kick.y = -ny * 3.5;
    triggerHaptic('light');
  }

  function triggerParryImpact(x, y, newTier, dirX, dirY, isManualDashParry = false) {
    const isT3 = newTier >= 3;
    hitStopTimer = isT3 ? FX_CONFIG.hitStopTier3 : FX_CONFIG.hitStopTier2;
    impactFrameTimer = FX_CONFIG.impactFrameDuration;

    kick.x = dirX * (isT3 ? 8 : 5);
    kick.y = dirY * (isT3 ? 8 : 5);
    shakeIntensity = isT3 ? 5 : 3;
    shakeTimer = hitStopTimer + 0.08;

    ringActive = true;
    ringX = x;
    ringY = y;
    ringTimer = 0;
    ringColor = isT3 ? COLORS.tier3 : COLORS.tier2;
    vectorRing.visible = true;

    try {
      activeShockwave = new ShockwaveFilter({
        center: { x, y },
        speed: 520,
        amplitude: isT3 ? 26 : 20,
        wavelength: 85,
        radius: 340,
        time: 0,
      });
      shockwaveTime = 0;
    } catch {
      activeShockwave = null;
    }

    syncFilters();
    triggerHaptic(isManualDashParry ? 'dashParry' : (isT3 ? 'heavy' : 'parry'));
  }

  function triggerEnemyKill(x, y, dirX, dirY, colors, isShieldShatter = false) {
    spawnShatterShards(x, y, dirX, dirY, colors, isShieldShatter ? 11 : 8);
    hitStopTimer = Math.max(
      hitStopTimer,
      isShieldShatter ? FX_CONFIG.hitStopShieldShatter : FX_CONFIG.hitStopKill
    );
    kick.x += dirX * (isShieldShatter ? 6 : 3);
    kick.y += dirY * (isShieldShatter ? 6 : 3);
    if (isShieldShatter) {
      shakeIntensity = Math.max(shakeIntensity, 4.5);
      shakeTimer = Math.max(shakeTimer, 0.16);
    }
    triggerHaptic(isShieldShatter ? 'medium' : 'light');
  }

  function triggerPlayerHurt() {
    hitStopTimer = FX_CONFIG.hitStopPlayerHurt;
    shakeIntensity = 11;
    shakeTimer = 0.26;
    crimsonFlash.visible = true;
    crimsonFlash.alpha = 0.36;
    triggerHaptic('hurt');
  }

  function triggerKegBlast(x, y) {
    hitStopTimer = Math.max(hitStopTimer, 0.035);
    shakeIntensity = Math.max(shakeIntensity, 7);
    shakeTimer = Math.max(shakeTimer, 0.22);
    ringActive = true;
    ringX = x;
    ringY = y;
    ringTimer = 0;
    ringColor = COLORS.tier3;
    vectorRing.visible = true;
    triggerHaptic('heavy');
  }

  function triggerShortHitStop(dur = 0.04) {
    hitStopTimer = Math.max(hitStopTimer, dur);
  }

  function triggerPlayerShatter(x, y) {
    spawnShatterShards(x, y, 0, -1, [COLORS.playerArmor, COLORS.coreAccent, COLORS.armorTrim], 14);
    crimsonFlash.visible = true;
    crimsonFlash.alpha = 0.45;
    shakeIntensity = 12;
    shakeTimer = 0.35;
    triggerHaptic('hurt');
  }

  function triggerBossParry(x, y, dirX, dirY) {
    hitStopTimer = FX_CONFIG.bossParryHitStop;
    rgbSplitTimer = FX_CONFIG.rgbSplitDuration;
    kick.x = dirX * 7;
    kick.y = dirY * 7;
    shakeIntensity = 4.5;
    shakeTimer = 0.14;
    syncFilters();
    triggerHaptic('medium');
  }

  function triggerBossGuardBreak(x, y) {
    hitStopTimer = FX_CONFIG.bossGuardBreakFreeze;
    impactFrameTimer = 0.160;
    kick.x = 0;
    kick.y = -10;
    shakeIntensity = 9;
    shakeTimer = 0.30;

    ringActive = true;
    ringX = x;
    ringY = y;
    ringTimer = 0;
    ringColor = COLORS.coreAccent;
    vectorRing.visible = true;

    try {
      activeShockwave = new ShockwaveFilter({
        center: { x, y },
        speed: 580,
        amplitude: 28,
        wavelength: 90,
        radius: 380,
        time: 0,
      });
      shockwaveTime = 0;
    } catch {
      activeShockwave = null;
    }
    syncFilters();
    triggerHaptic('bossExecute');
  }

  function triggerBossFinisher(x, y) {
    hitStopTimer = FX_CONFIG.bossGuardBreakFreeze;
    impactFrameTimer = 0.180;
    spawnShatterShards(x, y, 0, -1, [COLORS.playerUnderplate, COLORS.coreAccent, COLORS.tier3], 24);
    shakeIntensity = 12;
    shakeTimer = 0.50;

    ringActive = true;
    ringX = x;
    ringY = y;
    ringTimer = 0;
    ringColor = COLORS.tier3;
    vectorRing.visible = true;

    try {
      activeShockwave = new ShockwaveFilter({
        center: { x, y },
        speed: 620,
        amplitude: 34,
        wavelength: 95,
        radius: 440,
        time: 0,
      });
      shockwaveTime = 0;
    } catch {
      activeShockwave = null;
    }
    syncFilters();
    triggerHaptic('bossExecute');
  }

  function setTargetTimeScale(scale) {
    targetTimeScale = scale;
  }

  function reset() {
    hitStopTimer = 0;
    impactFrameTimer = 0;
    rgbSplitTimer = 0;
    timeScale = 1.0;
    targetTimeScale = 1.0;
    shakeTimer = 0;
    shakeIntensity = 0;
    shakeX = 0;
    shakeY = 0;
    kick.x = 0;
    kick.y = 0;
    activeShockwave = null;
    ringActive = false;
    vectorRing.visible = false;
    crimsonFlash.alpha = 0;
    crimsonFlash.visible = false;
    clearShards();
    worldContainer.filters = null;
  }

  function update(rawDt) {
    const tsBlend = 1 - Math.exp(-18 * rawDt);
    timeScale += (targetTimeScale - timeScale) * tsBlend;

    if (impactFrameTimer > 0) {
      impactFrameTimer = Math.max(0, impactFrameTimer - rawDt);
    }
    if (rgbSplitTimer > 0) {
      rgbSplitTimer = Math.max(0, rgbSplitTimer - rawDt);
    }

    if (activeShockwave) {
      shockwaveTime += rawDt;
      activeShockwave.time = shockwaveTime;
      if (shockwaveTime >= FX_CONFIG.shockwaveDuration) {
        activeShockwave = null;
      }
    }

    if (ringActive) {
      ringTimer += rawDt;
      const p = Math.min(1, ringTimer / FX_CONFIG.shockwaveDuration);
      const r = 18 + p * 230;
      vectorRing.clear();
      vectorRing
        .circle(ringX, ringY, r)
        .stroke({ width: (1 - p) * 4 + 0.5, color: ringColor, alpha: (1 - p) * 0.85 });
      if (p >= 1) {
        ringActive = false;
        vectorRing.visible = false;
      }
    }

    if (crimsonFlash.visible) {
      crimsonFlash.alpha = Math.max(0, crimsonFlash.alpha - rawDt * 4.5);
      if (crimsonFlash.alpha <= 0.01) {
        crimsonFlash.alpha = 0;
        crimsonFlash.visible = false;
      }
    }

    // Update polygonal shatter shards
    const shardDrag = Math.exp(-5.5 * rawDt);
    for (let i = 0; i < shardPool.length; i++) {
      const s = shardPool[i];
      if (!s.active) continue;
      s.life -= rawDt;
      if (s.life <= 0) {
        s.active = false;
        s.gfx.visible = false;
        continue;
      }
      s.vx *= shardDrag;
      s.vy *= shardDrag;
      s.x += s.vx * rawDt;
      s.y += s.vy * rawDt;
      s.gfx.position.set(s.x, s.y);
      s.gfx.rotation += s.vr * rawDt;
      const t = s.life / s.maxLife;
      s.gfx.alpha = t;
      s.gfx.scale.set(0.6 + 0.4 * t);
    }

    syncFilters();

    kick.x *= Math.exp(-16 * rawDt);
    kick.y *= Math.exp(-16 * rawDt);

    let sx = 0;
    let sy = 0;
    if (shakeTimer > 0) {
      shakeTimer = Math.max(0, shakeTimer - rawDt);
      const mag = shakeIntensity * Math.min(1, shakeTimer / 0.12);
      sx = (Math.random() - 0.5) * 2 * mag;
      sy = (Math.random() - 0.5) * 2 * mag;
    }
    shakeX = sx;
    shakeY = sy;

    if (hitStopTimer > 0) {
      hitStopTimer = Math.max(0, hitStopTimer - rawDt);
      return 0;
    }

    return rawDt * timeScale;
  }

  return {
    triggerWallBounce,
    triggerParryImpact,
    triggerEnemyKill,
    triggerPlayerHurt,
    triggerKegBlast,
    triggerShortHitStop,
    triggerPlayerShatter,
    triggerBossParry,
    triggerBossGuardBreak,
    triggerBossFinisher,
    triggerHaptic,
    setHapticsEnabled: (v) => { hapticsEnabled = !!v; },
    isHapticsEnabled: () => hapticsEnabled,
    setTargetTimeScale,
    getCameraOffset: () => ({ x: kick.x + shakeX, y: kick.y + shakeY }),
    reset,
    update,
  };
}
