import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import { COLORS, BOSS_CONFIG, ARENA_WIDTH, ARENA_HEIGHT } from './config.js';
import { getArenaLayout } from './arenas.js';

export function createBossRig(worldContainer, enemyLayer, beamLayer) {
  const root = new PIXI.Container();
  const worldGfx = new PIXI.Graphics(); // Bank telegraph, cleave bar, reflector warnings, blink ghosts
  const slashGfx = new PIXI.Graphics();
  const crownRelic = new PIXI.Container();

  beamLayer.addChild(worldGfx);
  enemyLayer.addChild(root);
  enemyLayer.addChild(slashGfx);
  enemyLayer.addChild(crownRelic);

  root.visible = false;
  crownRelic.visible = false;

  // 1. Ground Shadow & Dimming Aura
  const aura = new PIXI.Graphics();
  aura.circle(0, 0, 68).fill({ color: COLORS.shadow, alpha: 0.28 });
  aura.ellipse(0, 10, 34, 22).fill({ color: COLORS.shadow, alpha: 0.5 });
  root.addChild(aura);

  // 2. Radial Posture Ring (r = 50px, 3-arc segmented gauge)
  const postureRingGfx = new PIXI.Graphics();
  root.addChild(postureRingGfx);

  // 3. Layered Obsidian Octagon Chassis + 4 Articulated Quadrant Plates
  const chassis = new PIXI.Container();
  const octPts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    octPts.push(Math.cos(a) * 34, Math.sin(a) * 34);
  }
  const coreBase = new PIXI.Graphics();
  coreBase
    .poly(octPts)
    .fill({ color: 0x151822 })
    .stroke({ width: 3, color: 0x2E3548 });
  coreBase.poly(octPts).stroke({ width: 1.8, color: COLORS.wallEdge, alpha: 0.92 });
  chassis.addChild(coreBase);

  const quadrants = [];
  const quadDirs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [qx, qy] of quadDirs) {
    const q = new PIXI.Graphics();
    q.poly([
      qx * 6, qy * 6,
      qx * 26, qy * 8,
      qx * 22, qy * 22,
      qx * 8, qy * 26,
    ])
      .fill({ color: 0x1E2331 })
      .stroke({ width: 1.2, color: COLORS.wallEdge, alpha: 0.75 });
    chassis.addChild(q);
    quadrants.push({ gfx: q, qx, qy });
  }

  // Precision Core Eye
  const eyeIris = new PIXI.Graphics();
  eyeIris
    .poly([12, 0, 0, -7, -8, 0, 0, 7])
    .fill({ color: COLORS.tier3 })
    .stroke({ width: 1.2, color: COLORS.coreAccent });
  chassis.addChild(eyeIris);
  root.addChild(chassis);

  // 4. Three Orbiting Chevron Blades (1 Blade = 1 Phase)
  const chevronLayer = new PIXI.Container();
  const chevrons = [];
  for (let i = 0; i < 3; i++) {
    const c = new PIXI.Graphics();
    c.poly([14, 0, -10, -11, -4, 0, -10, 11])
      .fill({ color: COLORS.playerArmor })
      .stroke({ width: 1.5, color: COLORS.coreAccent });
    chevronLayer.addChild(c);
    chevrons.push(c);
  }
  root.addChild(chevronLayer);

  // Golden Crown Relic (Finisher drop)
  const relicGfx = new PIXI.Graphics();
  relicGfx
    .poly([-20, 12, -24, -10, -10, 0, 0, -16, 10, 0, 24, -10, 20, 12])
    .fill({ color: COLORS.coreAccent })
    .stroke({ width: 2, color: COLORS.playerArmor });
  crownRelic.addChild(relicGfx);

  // Transient VFX state
  const blinkGhosts = [];
  let slashTimer = 0;
  let slashAngle = Math.PI * 0.5;
  let armorFlashTimer = 0;
  let introSlitGfx = new PIXI.Graphics();
  enemyLayer.addChild(introSlitGfx);

  function triggerSlash(angle) {
    slashTimer = 0.16;
    slashAngle = angle;
  }

  function triggerArmorFlash() {
    armorFlashTimer = 0.10;
  }

  function spawnBlinkGhost(x, y) {
    blinkGhosts.push({ x, y, life: 0.35, maxLife: 0.35 });
  }

  function playCutIn(onDone, archetype = 'arbiter') {
    const cutin = document.getElementById('boss-intro-cutin');
    const eyebrow = document.getElementById('boss-intro-eyebrow');
    const title = document.getElementById('boss-intro-title');
    const line = document.getElementById('boss-intro-line');
    if (!cutin) {
      onDone?.();
      return;
    }
    const isWarden = archetype === 'rift_warden';
    if (eyebrow) {
      eyebrow.textContent = isWarden ? 'ROOM 20 // ACT II SOVEREIGN' : 'ROOM 10 // CROWN GUARDIAN';
    }
    if (title) {
      title.textContent = isWarden ? 'THE RIFT WARDEN' : 'THE ARBITER';
      title.style.color = isWarden ? '#38BDF8' : '';
    }
    if (line) {
      line.style.background = isWarden ? '#38BDF8' : '';
    }
    cutin.classList.remove('hidden');
    gsap.killTweensOf([cutin, title, line]);
    gsap.fromTo(
      cutin,
      { scaleY: 0, opacity: 0 },
      { scaleY: 1, opacity: 1, duration: 0.22, ease: 'power3.out' }
    );
    if (title) {
      gsap.fromTo(
        title,
        { letterSpacing: '0.42em', opacity: 0 },
        { letterSpacing: '0.22em', opacity: 1, duration: 0.32, delay: 0.08, ease: 'power2.out' }
      );
    }
    if (line) {
      gsap.fromTo(
        line,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.35, delay: 0.14, ease: 'power2.out' }
      );
    }
    gsap.to(cutin, {
      scaleY: 0,
      opacity: 0,
      duration: 0.18,
      delay: 0.94,
      ease: 'power2.in',
      onComplete: () => {
        cutin.classList.add('hidden');
        onDone?.();
      },
    });
  }

  function renderIntro(t, bossX, bossY, chevronProgress) {
    root.visible = true;
    root.position.set(bossX, bossY);
    introSlitGfx.clear();

    if (t < 0.45) {
      // Vertical light-slit opens rapidly then splits wide horizontally
      const p = Math.min(1, t / 0.32);
      const halfH = 44 * (1 - p * 0.4);
      const halfW = p < 0.5 ? 2 : (p - 0.5) * 2 * 36;
      introSlitGfx
        .poly([
          bossX, bossY - halfH,
          bossX + halfW, bossY,
          bossX, bossY + halfH,
          bossX - halfW, bossY,
        ])
        .fill({ color: COLORS.playerArmor, alpha: 0.92 })
        .stroke({ width: 2, color: COLORS.tier3 });
    }

    // Core lock-in scale (0.2 -> 1.12 -> 1.0)
    if (t < 0.18) {
      chassis.scale.set(0.01);
      postureRingGfx.visible = false;
    } else {
      postureRingGfx.visible = true;
      const cp = Math.min(1, (t - 0.18) / 0.28);
      const s = cp < 0.7 ? 0.2 + (cp / 0.7) * 0.92 : 1.12 - ((cp - 0.7) / 0.3) * 0.12;
      chassis.scale.set(s);
    }

    // 3 Chevron Blades snap inward one-by-one from r = 115 -> 56
    for (let i = 0; i < 3; i++) {
      const c = chevrons[i];
      const prog = chevronProgress[i];
      if (prog <= 0) {
        c.visible = false;
      } else {
        c.visible = true;
        const r = 115 - prog * (115 - BOSS_CONFIG.chevronRadius);
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2;
        c.position.set(Math.cos(a) * r, Math.sin(a) * r);
        c.rotation = a + Math.PI * 0.5;
      }
    }
  }

  function updateVisuals(boss, bullet, dt, elapsed) {
    introSlitGfx.clear();
    worldGfx.clear();
    slashGfx.clear();

    if (!boss.alive) {
      root.visible = false;
      if (boss.crownRelicActive) {
        crownRelic.visible = true;
        crownRelic.position.set(ARENA_WIDTH * 0.5, ARENA_HEIGHT * 0.5);
        crownRelic.rotation = Math.sin(elapsed * 4) * 0.12;
        crownRelic.scale.set(1 + Math.sin(elapsed * 6) * 0.08);
      } else {
        crownRelic.visible = false;
      }
      return;
    }

    root.visible = true;
    crownRelic.visible = false;
    const isWarden = boss.archetype === 'rift_warden';

    const vibX = boss.phase === 3 ? (Math.random() - 0.5) * 2.4 : 0;
    const vibY = boss.phase === 3 ? (Math.random() - 0.5) * 2.4 : 0;
    root.position.set(boss.x + vibX, boss.y + vibY);
    chassis.scale.set(1);

    if (isWarden) {
      const ha = elapsed * 1.35;
      const hr = 44 + Math.sin(elapsed * 4.5) * 2.5;
      const pts = [];
      for (let i = 0; i < 4; i++) {
        const a = ha + (i * Math.PI) / 2;
        pts.push(boss.x + Math.cos(a) * hr, boss.y + Math.sin(a) * hr);
      }
      worldGfx.poly(pts).stroke({ width: 2, color: 0x38BDF8, alpha: 0.72 });
      worldGfx.circle(boss.x, boss.y, 20).stroke({ width: 1.5, color: 0x38BDF8, alpha: 0.55 });
    }

    // Track flying bullet (or player) with precision core eye
    const lookAngle = bullet.active
      ? Math.atan2(bullet.y - boss.y, bullet.x - boss.x)
      : Math.PI * 0.5;
    eyeIris.rotation = lookAngle;

    // Armor quadrants: clamp inward on feint, breathe when idle
    if (armorFlashTimer > 0) armorFlashTimer = Math.max(0, armorFlashTimer - dt);
    const quadOffset = boss.feintTimer > 0
      ? -4.5
      : Math.sin(elapsed * 3.2) * 1.5;
    for (const q of quadrants) {
      q.gfx.position.set(q.qx * quadOffset, q.qy * quadOffset);
      q.gfx.alpha = armorFlashTimer > 0 ? 1 : 0.92;
    }

    // Radial Posture Ring (r = 50px, 3-arc segmented gauge)
    postureRingGfx.clear();
    const ratio = Math.max(0, Math.min(1, boss.posture / boss.maxPosture));
    const isBreakReady = boss.posture <= 0.6;
    const ringColor = armorFlashTimer > 0
      ? COLORS.playerArmor
      : isBreakReady
        ? COLORS.tier3
        : COLORS.coreAccent;

    const segs = 3;
    const gap = 0.22;
    const arcLen = (Math.PI * 2) / segs - gap;
    for (let s = 0; s < segs; s++) {
      const segStart = s * (arcLen + gap) - Math.PI * 0.5;
      const segFill = Math.max(0, Math.min(1, ratio * segs - s));
      // Background track
      postureRingGfx
        .arc(0, 0, BOSS_CONFIG.postureRingRadius, segStart, segStart + arcLen)
        .stroke({ width: 3, color: 0x232836, alpha: 0.7 });
      if (segFill > 0) {
        postureRingGfx
          .arc(0, 0, BOSS_CONFIG.postureRingRadius, segStart, segStart + arcLen * segFill)
          .stroke({ width: isBreakReady ? 4 : 3.2, color: ringColor, alpha: 0.95 });
      }
    }

    // Orbiting Chevron Blades (remaining = 4 - phase)
    const bladesLeft = Math.max(0, 4 - boss.phase);
    const orbitSpeed = boss.phase === 3 ? 3.8 : boss.phase === 2 ? 2.4 : 1.5;
    for (let i = 0; i < 3; i++) {
      const c = chevrons[i];
      if (i >= bladesLeft) {
        c.visible = false;
        continue;
      }
      c.visible = true;
      const a = elapsed * orbitSpeed + (i * Math.PI * 2) / bladesLeft;
      c.position.set(Math.cos(a) * BOSS_CONFIG.chevronRadius, Math.sin(a) * BOSS_CONFIG.chevronRadius);
      c.rotation = a + Math.PI * 0.5;
    }

    // Boss Parry Slash Arc
    if (slashTimer > 0) {
      slashTimer = Math.max(0, slashTimer - dt);
      const p = 1 - slashTimer / 0.16;
      const fade = 1 - p;
      const span = (140 * Math.PI) / 180;
      const rOuter = 54 + p * 12;
      const thick = 16 * fade;
      const outer = [];
      const inner = [];
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const a = slashAngle + (t - 0.5) * span;
        const taper = Math.sin(t * Math.PI);
        outer.push(boss.x + Math.cos(a) * rOuter, boss.y + Math.sin(a) * rOuter);
        inner.unshift(boss.x + Math.cos(a) * (rOuter - thick * taper), boss.y + Math.sin(a) * (rOuter - thick * taper));
      }
      slashGfx
        .poly(outer.concat(inner))
        .fill({ color: COLORS.playerArmor, alpha: 0.85 * fade })
        .stroke({ width: 1.5, color: COLORS.tier3, alpha: fade });
    }

    // Catch Feint tightening lock ring
    if (boss.feintTimer > 0) {
      const fp = boss.feintTimer / BOSS_CONFIG.feintDuration;
      worldGfx
        .circle(boss.x, boss.y, 44 + fp * 36)
        .stroke({ width: 2, color: COLORS.coreAccent, alpha: 0.85 });
    }

    // Phase 2 Banked Return / Slit-Warp dashed telegraph
    if (boss.bankTelegraphTimer > 0 && boss.bankTelegraphPts) {
      const { x0, y0, x1, y1, x2, y2 } = boss.bankTelegraphPts;
      const tCol = boss.bankTelegraphIsCyan ? 0x38BDF8 : COLORS.tier3;
      worldGfx
        .moveTo(x0, y0).lineTo(x1, y1)
        .stroke({ width: 2, color: tCol, alpha: 0.85 });
      if (!boss.bankTelegraphIsCyan) {
        worldGfx.moveTo(x1, y1).lineTo(x2, y2).stroke({ width: 2, color: tCol, alpha: 0.82 });
      }
      worldGfx
        .poly([x1, y1 - 6, x1 + 6, y1, x1, y1 + 6, x1 - 6, y1])
        .stroke({ width: 1.8, color: boss.bankTelegraphIsCyan ? 0x38BDF8 : COLORS.playerArmor, alpha: 0.95 });
    }

    // Phase 2 Rising Mirror Pillars 0.55s floor warning outlines
    if (boss.reflectorWarningTimer > 0) {
      const layout = getArenaLayout('arbiter_mirror_pillars');
      const alpha = 0.4 + Math.sin(elapsed * 26) * 0.35;
      for (const poly of layout.polygons) {
        const flat = [];
        for (const pt of poly) flat.push(pt.x, pt.y);
        worldGfx.poly(flat).stroke({ width: 2, color: COLORS.tier3, alpha });
      }
    }

    // Phase 2 Directional Guard Arc (Arbiter ±62° bronze vs Rift Warden dual orbiting ±42° cyan)
    if (boss.phase === 2 && boss.guardStaggerTimer <= 0) {
      if (isWarden) {
        for (const offset of [0, Math.PI]) {
          const gStart = boss.guardAngle + offset - 0.73;
          const gEnd = boss.guardAngle + offset + 0.73;
          worldGfx
            .arc(boss.x, boss.y, boss.radius + 10, gStart, gEnd)
            .stroke({ width: 4.5, color: 0x38BDF8, alpha: 0.92 });
          worldGfx
            .arc(boss.x, boss.y, boss.radius + 13, gStart + 0.06, gEnd - 0.06)
            .stroke({ width: 1.5, color: COLORS.coreAccent, alpha: 0.8 });
        }
      } else {
        const gStart = boss.guardAngle - 1.082;
        const gEnd = boss.guardAngle + 1.082;
        worldGfx
          .arc(boss.x, boss.y, boss.radius + 10, gStart, gEnd)
          .stroke({ width: 4.5, color: COLORS.bronzeBevel, alpha: 0.9 });
        worldGfx
          .arc(boss.x, boss.y, boss.radius + 13, gStart + 0.08, gEnd - 0.08)
          .stroke({ width: 1.5, color: COLORS.coreAccent, alpha: 0.75 });
      }
    }

    // Rift Warden Paired Rift Tears
    if (boss.riftTears && boss.riftTears.length > 0) {
      for (const rt of boss.riftTears) {
        if (rt.state === 'warn') {
          const pulse = 0.4 + Math.sin(elapsed * 26) * 0.35;
          worldGfx.moveTo(rt.x1, rt.y1).lineTo(rt.x2, rt.y2).stroke({ width: 2.2, color: 0x38BDF8, alpha: pulse });
        } else {
          worldGfx.moveTo(rt.x1, rt.y1).lineTo(rt.x2, rt.y2).stroke({ width: 15, color: 0x38BDF8, alpha: 0.85 });
          worldGfx.moveTo(rt.x1, rt.y1).lineTo(rt.x2, rt.y2).stroke({ width: 5, color: COLORS.playerArmor, alpha: 1 });
        }
      }
    }

    // Phase 1+ Crescent Ink Wave windup & projectiles
    if (boss.waveWindupTimer > 0) {
      const wp = 1 - boss.waveWindupTimer / 0.55;
      const ax = boss.x + Math.cos(boss.waveAimAngle) * 32;
      const ay = boss.y + Math.sin(boss.waveAimAngle) * 32;
      worldGfx
        .arc(ax, ay, 24 + wp * 20, boss.waveAimAngle - 0.65, boss.waveAimAngle + 0.65)
        .stroke({ width: 2.5, color: COLORS.tier3, alpha: 0.4 + wp * 0.5 });
    }
    if (boss.inkWaves && boss.inkWaves.length > 0) {
      for (const w of boss.inkWaves) {
        const perp = w.angle + Math.PI * 0.5;
        const cosA = Math.cos(w.angle);
        const sinA = Math.sin(w.angle);
        const px = Math.cos(perp);
        const py = Math.sin(perp);
        const hw = w.halfWidth;
        worldGfx
          .poly([
            w.x + px * hw - cosA * 10, w.y + py * hw - sinA * 10,
            w.x + cosA * 16, w.y + sinA * 16,
            w.x - px * hw - cosA * 10, w.y - py * hw - sinA * 10,
            w.x + cosA * 2, w.y + sinA * 2,
          ])
          .fill({ color: 0x08090C, alpha: 0.92 })
          .stroke({ width: 2.2, color: COLORS.tier3, alpha: 0.95 });
      }
    }

    // Phase 3 Blink-Volley hold diagonal cut-line
    if (boss.blinkVolleyTimer > 0) {
      const cutA = boss.blinkVolleyAngle;
      worldGfx
        .moveTo(boss.x - Math.cos(cutA) * 40, boss.y - Math.sin(cutA) * 40)
        .lineTo(boss.x + Math.cos(cutA) * 320, boss.y + Math.sin(cutA) * 320)
        .stroke({ width: 2.4, color: COLORS.tier3, alpha: 0.88 });
      worldGfx
        .circle(boss.x, boss.y, 44 + (boss.blinkVolleyTimer / 0.42) * 26)
        .stroke({ width: 2, color: COLORS.playerArmor, alpha: 0.85 });
    }

    // Phase 3 Chalk Execution Lines / Rift Warden Slit-Collapse Grid
    if (boss.chalkLines && boss.chalkLines.length > 0) {
      for (const cl of boss.chalkLines) {
        const lineCol = cl.isRiftGrid ? 0x38BDF8 : COLORS.tier3;
        if (cl.state === 'warn') {
          const pulse = 0.45 + Math.sin(elapsed * 28) * 0.35;
          worldGfx
            .moveTo(cl.x1, cl.y1).lineTo(cl.x2, cl.y2)
            .stroke({ width: 2.2, color: lineCol, alpha: pulse });
        } else {
          worldGfx
            .moveTo(cl.x1, cl.y1).lineTo(cl.x2, cl.y2)
            .stroke({ width: 16, color: lineCol, alpha: 0.85 });
          worldGfx
            .moveTo(cl.x1, cl.y1).lineTo(cl.x2, cl.y2)
            .stroke({ width: 5, color: COLORS.playerArmor, alpha: 1 });
        }
      }
    }

    // Interactive [ EXECUTE ] Stagger Target Lock
    if (boss.executeState === 'STAGGER_EXECUTE') {
      const ep = boss.executeTimer / 1.8;
      const r = 56 + Math.sin(elapsed * 22) * 4;
      worldGfx
        .circle(boss.x, boss.y, r)
        .stroke({ width: 3, color: COLORS.coreAccent, alpha: 0.95 });
      worldGfx
        .arc(boss.x, boss.y, r + 8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * ep)
        .stroke({ width: 2.5, color: COLORS.tier3, alpha: 0.95 });
    }

    // Horizon Cleave sweep bar
    if (boss.cleaveState === 'windup') {
      const y = boss.cleaveY;
      worldGfx
        .moveTo(22, y).lineTo(ARENA_WIDTH - 22, y)
        .stroke({ width: 2, color: COLORS.tier3, alpha: 0.75 });
      worldGfx
        .rect(22, y - 8, ARENA_WIDTH - 44, 16)
        .fill({ color: COLORS.tier3, alpha: 0.12 });
    } else if (boss.cleaveState === 'fire') {
      const y = boss.cleaveY;
      worldGfx
        .rect(22, y - 9, ARENA_WIDTH - 44, 18)
        .fill({ color: COLORS.tier3, alpha: 0.85 });
      worldGfx
        .rect(22, y - 3.5, ARENA_WIDTH - 44, 7)
        .fill({ color: COLORS.playerArmor, alpha: 1 });
    }

    // Afterimage Blink ghosts
    for (let i = blinkGhosts.length - 1; i >= 0; i--) {
      const g = blinkGhosts[i];
      g.life -= dt;
      if (g.life <= 0) {
        blinkGhosts.splice(i, 1);
        continue;
      }
      const a = (g.life / g.maxLife) * 0.65;
      worldGfx
        .poly([g.x, g.y - 30, g.x + 30, g.y, g.x, g.y + 30, g.x - 30, g.y])
        .stroke({ width: 2, color: COLORS.tier3, alpha: a });
    }
  }

  function reset() {
    root.visible = false;
    crownRelic.visible = false;
    blinkGhosts.length = 0;
    slashTimer = 0;
    armorFlashTimer = 0;
    worldGfx.clear();
    slashGfx.clear();
    introSlitGfx.clear();
  }

  return {
    root,
    triggerSlash,
    triggerArmorFlash,
    spawnBlinkGhost,
    playCutIn,
    renderIntro,
    updateVisuals,
    reset,
  };
}
