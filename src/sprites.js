import * as PIXI from 'pixi.js';
import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  ARENA_BOUNDS,
  ARENA_POLYGON,
  WALL_SEGMENTS,
  WALL_INSET,
  CORNER_CHAMFER,
  COLORS,
  TIER_CONFIG,
  PARRY_CONFIG,
  INPUT_CONFIG,
} from './config.js';
import { getArenaLayout, buildPolygonSegments, makeDiamond } from './arenas.js';

function flattenPoints(pts) {
  const flat = [];
  for (let i = 0; i < pts.length; i++) {
    flat.push(pts[i].x, pts[i].y);
  }
  return flat;
}

function createMatteGrainTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  let seed = 1337;
  for (let i = 0; i < data.length; i += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const v = (seed >>> 24) & 0xff;
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 10;
  }

  ctx.putImageData(imgData, 0, 0);
  return PIXI.Texture.from(canvas);
}

export function buildArenaContainer(renderer = null) {
  const container = new PIXI.Container();
  const polyFlat = flattenPoints(ARENA_POLYGON);
  let storedRenderer = renderer;

  const outerWall = new PIXI.Graphics();
  outerWall.rect(0, 0, ARENA_WIDTH, ARENA_HEIGHT).fill({ color: COLORS.wallOuter });
  container.addChild(outerWall);

  const bevelInset = WALL_INSET - 6;
  const bevelChamfer = CORNER_CHAMFER - 2.5;
  const bx0 = bevelInset;
  const bx1 = ARENA_WIDTH - bevelInset;
  const by0 = bevelInset;
  const by1 = ARENA_HEIGHT - bevelInset;
  const bevelPoly = [
    bx0 + bevelChamfer, by0,
    bx1 - bevelChamfer, by0,
    bx1, by0 + bevelChamfer,
    bx1, by1 - bevelChamfer,
    bx1 - bevelChamfer, by1,
    bx0 + bevelChamfer, by1,
    bx0, by1 - bevelChamfer,
    bx0, by0 + bevelChamfer,
  ];
  const bevelGfx = new PIXI.Graphics();
  bevelGfx.poly(bevelPoly).fill({ color: COLORS.wallBevel });
  container.addChild(bevelGfx);

  const floorContainer = new PIXI.Container();
  const floorMask = new PIXI.Graphics();
  floorMask.poly(polyFlat).fill({ color: 0xffffff });
  floorContainer.addChild(floorMask);
  floorContainer.mask = floorMask;

  const floorBase = new PIXI.Graphics();
  floorBase.poly(polyFlat).fill({ color: COLORS.floorBase });
  floorContainer.addChild(floorBase);

  const grid = new PIXI.Graphics();
  const step = 45;
  const cols = Math.ceil(ARENA_WIDTH / step);
  const rows = Math.ceil(ARENA_HEIGHT / step);

  for (let c = 0; c <= cols; c++) {
    const x = c * step;
    grid.moveTo(x, 0).lineTo(x, ARENA_HEIGHT);
  }
  for (let r = 0; r <= rows; r++) {
    const y = r * step;
    grid.moveTo(0, y).lineTo(ARENA_WIDTH, y);
  }
  grid.stroke({ width: 1, color: COLORS.tacticalGrid, alpha: 0.9 });

  const crossHalf = 2.5;
  for (let c = 1; c < cols; c += 2) {
    for (let r = 1; r < rows; r += 2) {
      const x = c * step;
      const y = r * step;
      grid.moveTo(x - crossHalf, y).lineTo(x + crossHalf, y);
      grid.moveTo(x, y - crossHalf).lineTo(x, y + crossHalf);
    }
  }
  grid.stroke({ width: 1, color: COLORS.wallEdge, alpha: 0.14 });
  floorContainer.addChild(grid);

  const cx = ARENA_WIDTH * 0.5;
  const cy = ARENA_HEIGHT * 0.5;
  const watermark = new PIXI.Graphics();
  watermark
    .poly([
      cx - 56, cy + 30,
      cx - 66, cy - 22,
      cx - 28, cy + 2,
      cx, cy - 42,
      cx + 28, cy + 2,
      cx + 66, cy - 22,
      cx + 56, cy + 30,
    ])
    .stroke({ width: 2, color: COLORS.wallEdge, alpha: 0.05 });
  watermark
    .rect(cx - 56, cy + 38, 112, 8)
    .stroke({ width: 1.5, color: COLORS.wallEdge, alpha: 0.05 });
  watermark
    .circle(cx, cy - 52, 4)
    .fill({ color: COLORS.wallEdge, alpha: 0.05 });
  floorContainer.addChild(watermark);

  const brackets = new PIXI.Graphics();
  const bOff = 18;
  const bLen = 14;
  const cornerMarks = [
    [WALL_INSET + CORNER_CHAMFER + bOff, WALL_INSET + bOff, 1, 1],
    [ARENA_WIDTH - WALL_INSET - CORNER_CHAMFER - bOff, WALL_INSET + bOff, -1, 1],
    [ARENA_WIDTH - WALL_INSET - CORNER_CHAMFER - bOff, ARENA_HEIGHT - WALL_INSET - bOff, -1, -1],
    [WALL_INSET + CORNER_CHAMFER + bOff, ARENA_HEIGHT - WALL_INSET - bOff, 1, -1],
  ];
  for (const [mx, my, sx, sy] of cornerMarks) {
    brackets
      .moveTo(mx, my + sy * bLen)
      .lineTo(mx, my)
      .lineTo(mx + sx * bLen, my);
  }
  brackets.stroke({ width: 1.5, color: COLORS.wallEdge, alpha: 0.16 });
  floorContainer.addChild(brackets);

  const grainTex = createMatteGrainTexture();
  const grainSprite = new PIXI.TilingSprite({
    texture: grainTex,
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
  });
  floorContainer.addChild(grainSprite);

  const romanStyle = new PIXI.TextStyle({
    fontFamily: '"Archivo Black", Impact, sans-serif',
    fontSize: 132,
    fontWeight: '900',
    fill: COLORS.playerArmor,
    align: 'center',
  });
  const romanText = new PIXI.Text({ text: '', style: romanStyle });
  romanText.anchor.set(0.5);
  romanText.position.set(ARENA_WIDTH * 0.5, ARENA_HEIGHT * 0.5);
  romanText.alpha = 0.06;
  floorContainer.addChild(romanText);

  const themeGfx = new PIXI.Graphics();
  const marginGfx = new PIXI.Graphics();
  floorContainer.addChild(themeGfx);
  container.addChild(marginGfx);

  let currentRoomTheme = { loopCount: 1, roomNum: 1, isVault: false, isMarket: false, isShrine: false, isBoss: false };

  function setRoomTheme(opts = {}) {
    currentRoomTheme = { ...currentRoomTheme, ...opts };
    themeGfx.clear();
    const { loopCount, isVault, isMarket, isShrine, isBoss } = currentRoomTheme;

    if (isShrine) {
      themeGfx.rect(22, 92, 496, 844).stroke({ width: 3.5, color: 0xF4F4F0, alpha: 0.72 });
      themeGfx.circle(270, 480, 96).stroke({ width: 1.5, color: 0xF4F4F0, alpha: 0.14 });
      return;
    }
    if (isVault) {
      themeGfx.rect(22, 92, 496, 844).stroke({ width: 3.5, color: COLORS.tier3, alpha: 0.65 });
      themeGfx.rect(28, 98, 484, 832).stroke({ width: 1.5, color: COLORS.tier3, alpha: 0.35 });
    }
    if (isMarket) {
      themeGfx.rect(22, 92, 496, 844).fill({ color: 0x030305, alpha: 0.42 });
      return;
    }

    if (loopCount === 1) {
      // Act I: THE DRAFTING FLOOR (+ alignment crosses & fold creases, <10% alpha)
      for (const cx of [145, 270, 395]) {
        for (const cy of [270, 480, 690]) {
          themeGfx.moveTo(cx - 8, cy).lineTo(cx + 8, cy).moveTo(cx, cy - 8).lineTo(cx, cy + 8);
        }
      }
      themeGfx.stroke({ width: 1, color: COLORS.playerArmor, alpha: 0.08 });
      if (isBoss) {
        // Room 10: THE GUILLOTINE DESK caliper dial
        themeGfx.circle(270, 480, 140).stroke({ width: 1.5, color: COLORS.playerArmor, alpha: 0.09 });
        themeGfx.moveTo(190, 400).lineTo(350, 560).moveTo(350, 400).lineTo(190, 560).stroke({ width: 2, color: COLORS.playerArmor, alpha: 0.07 });
      }
    } else if (loopCount === 2) {
      // Act II: THE FOLDED PRESS (dashed spine crease + registration marks)
      themeGfx.rect(22, 92, 496, 844).fill({ color: 0x0B0D14, alpha: 0.25 });
      for (let sy = 104; sy < 928; sy += 24) {
        themeGfx.moveTo(270, sy).lineTo(270, Math.min(928, sy + 12));
      }
      themeGfx.stroke({ width: 1.5, color: 0x38BDF8, alpha: 0.10 });
      for (const [rx, ry] of [[80, 220], [460, 220], [80, 780], [460, 780]]) {
        themeGfx.circle(rx, ry, 10).moveTo(rx - 14, ry).lineTo(rx + 14, ry).moveTo(rx, ry - 14).lineTo(rx, ry + 14);
      }
      themeGfx.stroke({ width: 1, color: 0x38BDF8, alpha: 0.11 });
    } else {
      // Loop 3+: THE ACID BATH (burnt-ochre grid)
      themeGfx.rect(22, 92, 496, 844).fill({ color: 0x040302, alpha: 0.35 });
      for (let gy = 140; gy < 920; gy += 80) {
        themeGfx.moveTo(26, gy).lineTo(514, gy);
      }
      themeGfx.stroke({ width: 1, color: COLORS.coreAccent, alpha: 0.08 });
    }
  }

  function renderBackdropMotion(elapsed, bossY = 200, bossPhase = 1, bossArchetype = 'arbiter', styleRank = 'C') {
    marginGfx.clear();
    const { loopCount, isBoss } = currentRoomTheme;

    if (loopCount === 1) {
      // Outer margin vernier ticks sliding along top & bottom outside walls
      const off = (elapsed * 18) % 32;
      for (let tx = 24 + off; tx < 516; tx += 32) {
        marginGfx.moveTo(tx, 84).lineTo(tx, 90).moveTo(tx, 938).lineTo(tx, 944);
      }
      marginGfx.stroke({ width: 1, color: COLORS.playerArmor, alpha: 0.18 });
      if (isBoss && bossArchetype === 'arbiter') {
        // Paper-cutter measurement needles tracking Arbiter Y outside walls
        const ny = Math.max(100, Math.min(920, bossY));
        marginGfx.poly([12, ny - 6, 20, ny, 12, ny + 6]).fill({ color: bossPhase >= 2 ? COLORS.tier3 : COLORS.playerArmor, alpha: 0.85 });
        marginGfx.poly([528, ny - 6, 520, ny, 528, ny + 6]).fill({ color: bossPhase >= 2 ? COLORS.tier3 : COLORS.playerArmor, alpha: 0.85 });
        if (bossPhase >= 2) {
          // Crimson corner crop-marks
          marginGfx.moveTo(22, 114).lineTo(22, 92).lineTo(44, 92)
            .moveTo(496, 92).lineTo(518, 92).lineTo(518, 114)
            .moveTo(22, 914).lineTo(22, 936).lineTo(44, 936)
            .moveTo(496, 936).lineTo(518, 936).lineTo(518, 914)
            .stroke({ width: 3, color: COLORS.tier3, alpha: 0.78 });
        }
      }
    } else if (loopCount === 2) {
      // Counter-rotating registration crosshairs outside arena frame
      const ang = elapsed * 0.45;
      for (const [cx, cy, s] of [[11, 200, 1], [529, 760, -1]]) {
        marginGfx.circle(cx, cy, 8).stroke({ width: 1, color: 0x38BDF8, alpha: 0.25 });
        marginGfx
          .moveTo(cx - Math.cos(ang * s) * 12, cy - Math.sin(ang * s) * 12)
          .lineTo(cx + Math.cos(ang * s) * 12, cy + Math.sin(ang * s) * 12)
          .stroke({ width: 1, color: COLORS.tier3, alpha: 0.25 });
      }
      if (isBoss && bossArchetype === 'rift_warden' && bossPhase >= 2) {
        // Off-Register 4px Ghost Cyan & Ghost Crimson outer borders
        marginGfx.rect(18, 88, 496, 844).stroke({ width: 1.5, color: 0x38BDF8, alpha: 0.48 });
        marginGfx.rect(26, 96, 496, 844).stroke({ width: 1.5, color: COLORS.tier3, alpha: 0.48 });
        if (bossPhase >= 3) {
          marginGfx.moveTo(26, 120).lineTo(270, 520).lineTo(514, 900).stroke({ width: 2, color: 0x38BDF8, alpha: 0.14 });
        }
      }
    } else {
      // Loop 3+: Copperplate border hatch-lines tightening at S / CROWN Style
      const step = (styleRank === 'S' || styleRank === 'CROWN') ? 16 : 28;
      const off = (elapsed * 22) % step;
      for (let tx = 24 + off; tx < 516; tx += step) {
        marginGfx.moveTo(tx, 84).lineTo(tx - 6, 91).moveTo(tx, 937).lineTo(tx + 6, 944);
      }
      marginGfx.stroke({ width: 1.2, color: COLORS.coreAccent, alpha: 0.25 });
    }
  }

  function setRoomRoman(romanStr = '') {
    romanText.text = romanStr || '';
  }

  // Persistent Ink-Scar Floor RenderTexture (v1.4.0)
  let floorRT = null;
  try {
    floorRT = PIXI.RenderTexture.create({
      width: ARENA_WIDTH,
      height: ARENA_HEIGHT,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
    });
    const floorScarSprite = new PIXI.Sprite(floorRT);
    floorContainer.addChild(floorScarSprite);
  } catch {
    floorRT = null;
  }
  const stampGfx = new PIXI.Graphics();
  const emptyContainer = new PIXI.Container();

  function clearFloorScars(r = null) {
    const rend = r || storedRenderer;
    if (!rend || !floorRT || floorRT.destroyed) return;
    storedRenderer = rend;
    try {
      rend.render({ container: emptyContainer, target: floorRT, clear: true });
    } catch { /* guard */ }
  }

  function stampToFloor(r = null) {
    const rend = r || storedRenderer;
    if (!rend || !floorRT || floorRT.destroyed || !stampGfx || stampGfx.destroyed) return;
    storedRenderer = rend;
    try {
      rend.render({ container: stampGfx, target: floorRT, clear: false });
    } catch { /* guard */ }
  }

  function stampKillScar(x, y, vx = 0, vy = 0, r = null) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !stampGfx || stampGfx.destroyed) return;
    stampGfx.clear();
    const speed = Math.hypot(vx, vy);
    const angle = speed > 1 ? Math.atan2(vy, vx) : Math.random() * Math.PI * 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const px = -sin;
    const py = cos;
    const len = 34 + Math.random() * 20;
    const wid = 7 + Math.random() * 4;
    // Deep crimson/obsidian splatter streak
    stampGfx
      .poly([
        x - cos * 6 + px * wid * 0.5, y - sin * 6 + py * wid * 0.5,
        x + cos * len, y + sin * len,
        x - cos * 6 - px * wid * 0.5, y - sin * 6 - py * wid * 0.5,
      ])
      .fill({ color: 0x050507, alpha: 0.28 });
    stampGfx
      .poly([
        x + px * 3, y + py * 3,
        x + cos * (len * 0.72), y + sin * (len * 0.72),
        x - px * 3, y - py * 3,
      ])
      .fill({ color: COLORS.tier3, alpha: 0.18 });
    // Chalk-white ink accent + 3 flecks
    stampGfx
      .moveTo(x - cos * 4, y - sin * 4)
      .lineTo(x + cos * (len * 0.5), y + sin * (len * 0.5))
      .stroke({ width: 1.4, color: COLORS.playerArmor, alpha: 0.14 });
    for (let i = 0; i < 3; i++) {
      const d = 14 + Math.random() * 26;
      const spread = (Math.random() - 0.5) * 18;
      const fx = x + cos * d + px * spread;
      const fy = y + sin * d + py * spread;
      stampGfx.circle(fx, fy, 1.5 + Math.random() * 2).fill({ color: 0x050507, alpha: 0.24 });
    }
    stampToFloor(r);
  }

  function stampBeamScar(x1, y1, x2, y2, r = null) {
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2) || !stampGfx || stampGfx.destroyed) return;
    stampGfx.clear();
    stampGfx
      .moveTo(x1, y1).lineTo(x2, y2)
      .stroke({ width: 6, color: 0x030305, alpha: 0.26 });
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len * 3.2;
    const ny = dx / len * 3.2;
    stampGfx
      .moveTo(x1 + nx, y1 + ny).lineTo(x2 + nx, y2 + ny)
      .moveTo(x1 - nx, y1 - ny).lineTo(x2 - nx, y2 - ny)
      .stroke({ width: 1, color: COLORS.playerArmor, alpha: 0.08 });
    stampToFloor(r);
  }

  function stampCraterScar(cx, cy, r = null) {
    if (!Number.isFinite(cx) || !Number.isFinite(cy) || !stampGfx || stampGfx.destroyed) return;
    stampGfx.clear();
    const radius = 34;
    stampGfx.circle(cx, cy, radius).fill({ color: 0x050507, alpha: 0.26 });
    stampGfx.circle(cx, cy, radius * 0.72).stroke({ width: 1.5, color: COLORS.coreAccent, alpha: 0.16 });
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI * 2) / 6 + (Math.random() - 0.5) * 0.3;
      const len = radius * (0.85 + Math.random() * 0.5);
      stampGfx
        .moveTo(cx, cy)
        .lineTo(cx + Math.cos(a) * len * 0.55 + Math.sin(a) * 4, cy + Math.sin(a) * len * 0.55 - Math.cos(a) * 4)
        .lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len)
        .stroke({ width: 1.6, color: 0x030305, alpha: 0.35 });
    }
    stampToFloor(r);
  }

  function stampWallGouge(x, y, nx, ny, tier = 1, r = null) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !stampGfx || stampGfx.destroyed) return;
    stampGfx.clear();
    const tx = -ny;
    const ty = nx;
    const depth = tier >= 3 ? 11 : (tier === 2 ? 8 : 5.5);
    const width = tier >= 3 ? 9 : 6;
    stampGfx
      .poly([
        x - tx * width, y - ty * width,
        x - nx * depth, y - ny * depth,
        x + tx * width, y + ty * width,
      ])
      .fill({ color: 0x030305, alpha: 0.45 })
      .stroke({ width: 1.2, color: tier >= 2 ? COLORS.coreAccent : COLORS.playerArmor, alpha: 0.22 });
    stampToFloor(r);
  }

  function stampBossScar(x1, y1, x2, y2, isBreak = false, r = null) {
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2) || !stampGfx || stampGfx.destroyed) return;
    stampGfx.clear();
    if (isBreak) {
      stampCraterScar(x1, y1, r);
      return;
    }
    stampGfx
      .moveTo(x1, y1).lineTo(x2, y2)
      .stroke({ width: 7, color: 0x040406, alpha: 0.32 });
    stampGfx
      .moveTo(x1, y1).lineTo(x2, y2)
      .stroke({ width: 2.2, color: COLORS.tier3, alpha: 0.22 });
    stampGfx
      .moveTo(x1, y1).lineTo(x2, y2)
      .stroke({ width: 1, color: COLORS.playerArmor, alpha: 0.14 });
    stampToFloor(r);
  }

  container.addChild(floorContainer);

  // Interior Obstacles Layer
  const obstaclesGfx = new PIXI.Graphics();
  container.addChild(obstaclesGfx);

  const innerRail = new PIXI.Graphics();
  let currentEdgeColor = COLORS.wallEdge;
  const wallRecoilState = WALL_SEGMENTS.map(() => ({ offset: 0, vel: 0, flash: 0 }));
  let wallRecoilDirty = true;

  function drawInnerRail() {
    innerRail.clear();
    for (let i = 0; i < WALL_SEGMENTS.length; i++) {
      const seg = WALL_SEGMENTS[i];
      const st = wallRecoilState[i];
      const ox = -seg.nx * st.offset;
      const oy = -seg.ny * st.offset;
      innerRail
        .moveTo(seg.ax + ox, seg.ay + oy)
        .lineTo(seg.bx + ox, seg.by + oy)
        .stroke({
          width: st.flash > 0.1 ? 3 : 2,
          color: st.flash > 0.3 ? COLORS.coreAccent : currentEdgeColor,
          alpha: 0.92,
        });
    }
  }

  function applyPalette(paletteDef) {
    const c = paletteDef?.canvas;
    if (!c) return;
    currentEdgeColor = c.wallEdge;
    outerWall.clear();
    outerWall.rect(0, 0, ARENA_WIDTH, ARENA_HEIGHT).fill({ color: c.wallOuter });

    bevelGfx.clear();
    bevelGfx.poly(bevelPoly).fill({ color: c.wallBevel });

    floorBase.clear();
    floorBase.poly(polyFlat).fill({ color: c.floorBase });

    grid.clear();
    for (let col = 0; col <= cols; col++) {
      const x = col * step;
      grid.moveTo(x, 0).lineTo(x, ARENA_HEIGHT);
    }
    for (let row = 0; row <= rows; row++) {
      const y = row * step;
      grid.moveTo(0, y).lineTo(ARENA_WIDTH, y);
    }
    grid.stroke({ width: 1, color: c.tacticalGrid, alpha: c.gridAlpha ?? 0.9 });
    for (let col = 1; col < cols; col += 2) {
      for (let row = 1; row < rows; row += 2) {
        const x = col * step;
        const y = row * step;
        grid.moveTo(x - crossHalf, y).lineTo(x + crossHalf, y);
        grid.moveTo(x, y - crossHalf).lineTo(x, y + crossHalf);
      }
    }
    grid.stroke({ width: 1, color: c.wallEdge, alpha: c.crossAlpha ?? 0.14 });

    watermark.clear();
    watermark
      .poly([
        cx - 56, cy + 30,
        cx - 66, cy - 22,
        cx - 28, cy + 2,
        cx, cy - 42,
        cx + 28, cy + 2,
        cx + 66, cy - 22,
        cx + 56, cy + 30,
      ])
      .stroke({ width: 2, color: c.wallEdge, alpha: c.watermarkAlpha ?? 0.05 });
    watermark
      .rect(cx - 56, cy + 38, 112, 8)
      .stroke({ width: 1.5, color: c.wallEdge, alpha: c.watermarkAlpha ?? 0.05 });
    watermark
      .circle(cx, cy - 52, 4)
      .fill({ color: c.wallEdge, alpha: c.watermarkAlpha ?? 0.05 });

    brackets.clear();
    for (const [mx, my, sx, sy] of cornerMarks) {
      brackets
        .moveTo(mx, my + sy * bLen)
        .lineTo(mx, my)
        .lineTo(mx + sx * bLen, my);
    }
    brackets.stroke({ width: 1.5, color: c.wallEdge, alpha: 0.16 });

    romanStyle.fill = c.chalkInk || c.wallEdge;
    romanText.style = romanStyle;

    drawInnerRail();
  }
  drawInnerRail();
  container.addChild(innerRail);

  function kickWallSegment(seg, tier = 2) {
    if (!seg || seg.isObstacle || seg.id < 0 || seg.id >= wallRecoilState.length) return;
    if (tier < 2) return;
    const st = wallRecoilState[seg.id];
    st.vel += tier >= 3 ? 165 : 110;
    st.flash = 1.0;
    wallRecoilDirty = true;
  }

  function updateWallRecoil(dt) {
    if (!wallRecoilDirty || !Number.isFinite(dt) || dt <= 0) return;
    let anyActive = false;
    for (let i = 0; i < wallRecoilState.length; i++) {
      const st = wallRecoilState[i];
      if (!Number.isFinite(st.offset) || !Number.isFinite(st.vel)) {
        st.offset = 0;
        st.vel = 0;
      }
      if (st.flash > 0) {
        st.flash = Math.max(0, st.flash - dt * 6);
        anyActive = true;
      }
      if (Math.abs(st.offset) > 0.01 || Math.abs(st.vel) > 0.2) {
        const force = -520 * st.offset - 26 * st.vel;
        st.vel += force * dt;
        st.offset = Math.max(-2, Math.min(6, st.offset + st.vel * dt));
        if (!Number.isFinite(st.offset) || !Number.isFinite(st.vel) || (Math.abs(st.offset) < 0.03 && Math.abs(st.vel) < 0.5)) {
          st.offset = 0;
          st.vel = 0;
        } else {
          anyActive = true;
        }
      }
    }
    drawInnerRail();
    if (!anyActive) wallRecoilDirty = false;
  }

  const flashContainer = new PIXI.Container();
  const wallFlashes = [];
  for (let i = 0; i < 14; i++) {
    const strip = new PIXI.Graphics();
    strip.rect(-22, -2, 44, 4).fill({ color: COLORS.wallEdge });
    strip.visible = false;
    strip.alpha = 0;
    flashContainer.addChild(strip);
    wallFlashes.push({
      gfx: strip,
      life: 0,
      maxLife: 0.24,
    });
  }
  container.addChild(flashContainer);

  let activeSegments = WALL_SEGMENTS;
  let activeGates = [];
  let activePillars = [];
  let activeKegs = [];
  let activePrisms = [];
  let activeSlits = [];
  let dynamicSegments = [];
  const gateFlashTimers = {};
  const propsGfx = new PIXI.Graphics();
  container.addChild(propsGfx);

  function rebuildDynamicSegments() {
    dynamicSegments = [];
    let segId = 400;
    for (const p of activePillars) {
      const poly = makeDiamond(p.cx, p.cy, p.r || 24, (p.r || 24) * 1.15);
      const segs = buildPolygonSegments(poly, segId, { pillarId: p.id });
      segId += segs.length;
      dynamicSegments.push(...segs);
    }
  }

  function setProps(gatesDef = [], pillarsDef = [], kegsDef = [], prismsDef = [], slitsDef = []) {
    activeGates = gatesDef.map((g) => ({ ...g }));
    activePillars = pillarsDef.map((p) => ({ ...p }));
    activeKegs = kegsDef.map((k) => ({
      ...k,
      r: k.r || 16,
      vx: 0,
      vy: 0,
      detonated: false,
      armed: false,
      fuseTimer: 0,
    }));
    activePrisms = prismsDef.map((p) => ({
      ...p,
      r: p.r || 15,
      cooldown: 0,
    }));
    activeSlits = slitsDef.map((s) => ({
      ...s,
      len: s.len || 88,
      nx: Number.isFinite(s.nx) ? s.nx : 1,
      ny: Number.isFinite(s.ny) ? s.ny : 0,
      flash: 0,
    }));
    rebuildDynamicSegments();
  }

  function addDynamicGate(g) {
    activeGates.push({ ...g });
  }

  function addDynamicPillar(p) {
    activePillars.push({ ...p });
    rebuildDynamicSegments();
  }

  function addDynamicKeg(k) {
    activeKegs.push({ ...k, r: k.r || 16, detonated: false, armed: false, fuseTimer: 0 });
  }

  function addDynamicPrism(p) {
    activePrisms.push({ ...p, r: p.r || 15, cooldown: 0 });
  }

  function shatterPillar(pillarId) {
    const idx = activePillars.findIndex((p) => p.id === pillarId);
    if (idx === -1) return null;
    const removed = activePillars[idx];
    activePillars.splice(idx, 1);
    rebuildDynamicSegments();
    return { cx: removed.cx, cy: removed.cy };
  }

  function triggerGateFlash(gateId) {
    gateFlashTimers[gateId] = 0.25;
  }

  function renderProps(dt, elapsed) {
    propsGfx.clear();
    for (const g of activeGates) {
      if (gateFlashTimers[g.id] > 0) {
        gateFlashTimers[g.id] = Math.max(0, gateFlashTimers[g.id] - dt);
      }
      const flash = gateFlashTimers[g.id] || 0;
      const col = flash > 0 ? COLORS.playerArmor : 0x67E8F9;
      const pulse = 0.55 + Math.sin(elapsed * 8) * 0.25;

      propsGfx
        .moveTo(g.ax, g.ay)
        .lineTo(g.bx, g.by)
        .stroke({ width: flash > 0 ? 5 : 2.2, color: col, alpha: flash > 0 ? 0.95 : pulse });
      propsGfx
        .moveTo(g.ax, g.ay)
        .lineTo(g.bx, g.by)
        .stroke({ width: 1, color: COLORS.coreAccent, alpha: 0.7 });

      // Pylons
      propsGfx
        .circle(g.ax, g.ay, 7)
        .fill({ color: COLORS.enemyDark })
        .stroke({ width: 1.5, color: COLORS.coreAccent });
      propsGfx
        .circle(g.bx, g.by, 7)
        .fill({ color: COLORS.enemyDark })
        .stroke({ width: 1.5, color: COLORS.coreAccent });
    }

    for (const p of activePillars) {
      const rx = p.r || 24;
      const ry = rx * 1.15;
      propsGfx
        .poly([p.cx, p.cy - ry, p.cx - rx, p.cy, p.cx, p.cy + ry, p.cx + rx, p.cy])
        .fill({ color: COLORS.obstacleFill })
        .stroke({ width: 2.2, color: COLORS.coreAccent, alpha: 0.85 });

      const veinAlpha = 0.55 + Math.sin(elapsed * 5 + p.cx) * 0.3;
      propsGfx
        .moveTo(p.cx - rx * 0.45, p.cy - ry * 0.2)
        .lineTo(p.cx, p.cy + 2)
        .lineTo(p.cx + rx * 0.5, p.cy - ry * 0.15)
        .moveTo(p.cx, p.cy + 2)
        .lineTo(p.cx - rx * 0.2, p.cy + ry * 0.55)
        .stroke({ width: 1.4, color: COLORS.tier3, alpha: veinAlpha });
    }

    // Crimson Kegs
    for (const k of activeKegs) {
      if (k.detonated) continue;
      const kr = k.r || 16;
      const pulse = k.armed ? (0.55 + 0.45 * Math.sin(elapsed * 28)) : 0;
      propsGfx
        .circle(k.cx, k.cy, kr)
        .fill({ color: k.armed ? 0x3A1018 : COLORS.enemyDark })
        .stroke({ width: k.armed ? 2.4 : 1.8, color: k.armed ? COLORS.tier3 : currentEdgeColor, alpha: 0.92 });
      propsGfx
        .rect(k.cx - kr * 0.65, k.cy - 3, kr * 1.3, 6)
        .fill({ color: COLORS.tier3, alpha: k.armed ? 0.95 : 0.78 });
      propsGfx
        .moveTo(k.cx, k.cy - kr * 0.5).lineTo(k.cx, k.cy + kr * 0.5)
        .stroke({ width: 2, color: k.armed ? COLORS.playerArmor : COLORS.tier3, alpha: 0.9 });
      if (k.armed) {
        const ringR = kr + 6 + (1 - Math.min(1, k.fuseTimer / 0.45)) * 18;
        propsGfx
          .circle(k.cx, k.cy, ringR)
          .stroke({ width: 1.6, color: COLORS.tier3, alpha: pulse });
      }
    }

    // Split Prisms
    for (const pr of activePrisms) {
      if (pr.cooldown > 0) {
        pr.cooldown = Math.max(0, pr.cooldown - dt);
      }
      const ready = pr.cooldown <= 0;
      const r = pr.r || 15;
      if (ready) {
        propsGfx
          .poly([pr.cx, pr.cy - r, pr.cx + r, pr.cy, pr.cx, pr.cy + r, pr.cx - r, pr.cy])
          .fill({ color: 0x0E2230, alpha: 0.88 })
          .stroke({ width: 2, color: 0x38BDF8, alpha: 0.96 });
        propsGfx
          .poly([pr.cx, pr.cy - r * 0.48, pr.cx + r * 0.48, pr.cy, pr.cx, pr.cy + r * 0.48, pr.cx - r * 0.48, pr.cy])
          .fill({ color: currentEdgeColor, alpha: 0.85 });
      } else {
        propsGfx
          .poly([pr.cx, pr.cy - r, pr.cx + r, pr.cy, pr.cx, pr.cy + r, pr.cx - r, pr.cy])
          .stroke({ width: 1.4, color: 0x38BDF8, alpha: 0.32 });
      }
    }

    // Wall-Warp Slits (Act II R11-R20)
    for (const sl of activeSlits) {
      if (sl.flash > 0) sl.flash = Math.max(0, sl.flash - dt * 4);
      const half = (sl.len || 88) * 0.5;
      const pulse = 0.72 + Math.sin(elapsed * 7 + sl.y * 0.02) * 0.25;
      const col = sl.flash > 0.1 ? COLORS.playerArmor : 0x38BDF8;
      propsGfx
        .moveTo(sl.x, sl.y - half)
        .lineTo(sl.x, sl.y + half)
        .stroke({ width: sl.flash > 0.1 ? 7 : 5, color: col, alpha: sl.flash > 0.1 ? 0.98 : pulse });
      propsGfx
        .moveTo(sl.x + sl.nx * 4, sl.y - half + 4)
        .lineTo(sl.x + sl.nx * 4, sl.y + half - 4)
        .stroke({ width: 1.8, color: COLORS.coreAccent, alpha: 0.72 });
    }
  }

  let activeVoids = [];

  function setLayout(layoutKey) {
    const layout = getArenaLayout(layoutKey);
    activeSegments = layout.allSegments;
    activeVoids = layout.voids || [];
    obstaclesGfx.clear();

    for (const v of activeVoids) {
      obstaclesGfx
        .rect(v.x, v.y, v.w, v.h)
        .fill({ color: 0x020204, alpha: 0.96 })
        .stroke({ width: 2, color: COLORS.tier2, alpha: 0.55 });
      obstaclesGfx
        .moveTo(v.x + 6, v.y + 6).lineTo(v.x + v.w - 6, v.y + v.h - 6)
        .moveTo(v.x + v.w - 6, v.y + 6).lineTo(v.x + 6, v.y + v.h - 6)
        .stroke({ width: 1.2, color: COLORS.tier3, alpha: 0.22 });
    }

    for (const poly of layout.polygons) {
      const flat = flattenPoints(poly);
      obstaclesGfx
        .poly(flat)
        .fill({ color: COLORS.obstacleFill })
        .stroke({ width: 4, color: COLORS.obstacleBevel });
      obstaclesGfx
        .poly(flat)
        .stroke({ width: 1.8, color: COLORS.wallEdge, alpha: 0.9 });
    }
  }

  function triggerWallFlash(x, y, seg, color = COLORS.wallEdge) {
    if (!seg) return;
    let slot = wallFlashes.find((f) => f.life <= 0);
    if (!slot) {
      slot = wallFlashes.reduce((a, b) => (a.life < b.life ? a : b));
    }
    slot.life = slot.maxLife;
    slot.gfx.clear();
    const w = Math.min(44, seg.len * 0.85);
    slot.gfx.rect(-w * 0.5, -2, w, 4).fill({ color });
    slot.gfx.position.set(x, y);
    slot.gfx.rotation = Math.atan2(seg.ty, seg.tx);
    slot.gfx.alpha = 1.0;
    slot.gfx.visible = true;
  }

  function updateWallFlashes(dt) {
    for (let i = 0; i < wallFlashes.length; i++) {
      const f = wallFlashes[i];
      if (f.life > 0) {
        f.life -= dt;
        if (f.life <= 0) {
          f.life = 0;
          f.gfx.visible = false;
          f.gfx.alpha = 0;
        } else {
          const t = f.life / f.maxLife;
          f.gfx.alpha = t * t;
        }
      }
    }
  }

  return {
    container,
    setLayout,
    setProps,
    addDynamicGate,
    addDynamicPillar,
    addDynamicKeg,
    addDynamicPrism,
    shatterPillar,
    triggerGateFlash,
    renderProps,
    getActiveSegments: () => activeSegments.concat(dynamicSegments),
    getActiveVoids: () => activeVoids,
    getActiveGates: () => activeGates,
    getActivePillars: () => activePillars,
    getActiveKegs: () => activeKegs,
    getActivePrisms: () => activePrisms,
    getActiveSlits: () => activeSlits,
    triggerWallFlash,
    updateWallFlashes,
    kickWallSegment,
    updateWallRecoil,
    applyPalette,
    setRoomRoman,
    setRoomTheme,
    renderBackdropMotion,
    clearFloorScars,
    stampKillScar,
    stampBeamScar,
    stampCraterScar,
    stampWallGouge,
    stampBossScar,
  };
}

/**
 * Fixed Player Rig ("The Crowned Vessel"):
 * - Unified upperBody rotating to aimAngle (zero split rotation!)
 * - Exterior twin-prong railgun cradling mini Crown Bullet + flank parry blade
 * - Tapered 6-node ribbon cloak
 */
export function createPlayerRig() {
  const root = new PIXI.Container();
  const cloakGfx = new PIXI.Graphics();
  const tetherGfx = new PIXI.Graphics();
  const slashGfx = new PIXI.Graphics();
  const dashGfx = new PIXI.Graphics();

  // 1. Unrotated Ground Shadow
  const shadow = new PIXI.Graphics();
  shadow.ellipse(0, 3, 15, 11).fill({ color: COLORS.shadow, alpha: 0.45 });
  root.addChild(shadow);

  // 2. Tactical Parry & Danger Rings
  const parryRing = new PIXI.Container();
  const outerDangerRing = new PIXI.Graphics();
  const innerRing = new PIXI.Graphics();
  const moveTickGfx = new PIXI.Graphics();
  const breathRingGfx = new PIXI.Graphics();

  function renderBreathRing(breathRatio = 1, isHolding = false, isHot = false, isCold = false) {
    breathRingGfx.clear();
    const r = 27;
    const ratio = Math.max(0, Math.min(1, Number.isFinite(breathRatio) ? breathRatio : 1));
    // Outer track
    breathRingGfx.circle(0, 0, r).stroke({
      width: 1.5,
      color: COLORS.wallEdge,
      alpha: isHolding ? 0.25 : 0.08,
    });
    if (ratio > 0.01) {
      const startA = -Math.PI / 2;
      const endA = startA + Math.PI * 2 * ratio;
      const col = isHot ? COLORS.coreAccent : isCold ? COLORS.tier3 : COLORS.laserSight;
      const alpha = isHolding ? 0.92 : isHot ? 0.72 : 0.35;
      const steps = Math.max(4, Math.ceil(ratio * 32));
      breathRingGfx.moveTo(Math.cos(startA) * r, Math.sin(startA) * r);
      for (let i = 1; i <= steps; i++) {
        const a = startA + (endA - startA) * (i / steps);
        breathRingGfx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      breathRingGfx.stroke({ width: isHolding ? 2.8 : 2.0, color: col, alpha });
    }
  }

  function drawRings(dangerWarning, parryPulseScale, ringRadiusMult = 1, moveAngle = -Math.PI / 2, inFlight = false, parryReady = false) {
    outerDangerRing.clear();
    const outerR = PARRY_CONFIG.outerDangerRadius;
    const dashCount = 36;
    const dangerColor = dangerWarning ? COLORS.tier3 : COLORS.wallEdge;
    const dangerAlpha = dangerWarning ? 0.55 : 0.06;
    for (let i = 0; i < dashCount; i++) {
      const a0 = (i / dashCount) * Math.PI * 2;
      const a1 = ((i + 0.48) / dashCount) * Math.PI * 2;
      outerDangerRing
        .moveTo(Math.cos(a0) * outerR, Math.sin(a0) * outerR)
        .lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    }
    outerDangerRing.stroke({ width: dangerWarning ? 1.8 : 1, color: dangerColor, alpha: dangerAlpha });

    innerRing.clear();
    const innerR = PARRY_CONFIG.innerRingRadius * parryPulseScale * ringRadiusMult;
    innerRing.circle(0, 0, innerR).stroke({
      width: parryPulseScale > 1.02 ? 2.2 : 1.2,
      color: COLORS.wallEdge,
      alpha: parryPulseScale > 1.02 ? 0.55 : 0.18,
    });
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      innerRing
        .moveTo(cos * (innerR - 4), sin * (innerR - 4))
        .lineTo(cos * (innerR + 5), sin * (innerR + 5));
    }
    innerRing.stroke({ width: 1.8, color: COLORS.wallEdge, alpha: 0.3 });

    moveTickGfx.clear();
    if (inFlight) {
      const cos = Math.cos(moveAngle);
      const sin = Math.sin(moveAngle);
      const px = -sin;
      const py = cos;
      const tipR = innerR + 10;
      const baseR = innerR - 2;
      const tickCol = dangerWarning ? COLORS.tier3 : parryReady ? COLORS.coreAccent : COLORS.playerArmor;
      moveTickGfx
        .poly([
          cos * tipR, sin * tipR,
          cos * baseR + px * 5.5, sin * baseR + py * 5.5,
          cos * (baseR + 3), sin * (baseR + 3),
          cos * baseR - px * 5.5, sin * baseR - py * 5.5,
        ])
        .fill({ color: tickCol, alpha: parryReady || dangerWarning ? 0.96 : 0.72 });
    }
  }
  drawRings(false, 1);
  parryRing.addChild(outerDangerRing);
  parryRing.addChild(innerRing);
  parryRing.addChild(breathRingGfx);
  root.addChild(parryRing);
  root.addChild(moveTickGfx);

  // 3. Unified Upper Body (+X forward, rotates smoothly to aimAngle)
  const upperBody = new PIXI.Container();
  root.addChild(upperBody);

  // Chassis: Sleek Crown Spearhead / Kinetic Bullet Silhouette (+X forward)
  const chassis = new PIXI.Container();
  const underHull = new PIXI.Graphics();
  underHull
    .poly([22, 0, 4, 10, -14, 13, -7, 0, -14, -13, 4, -10])
    .fill({ color: COLORS.playerUnderplate })
    .stroke({ width: 1.6, color: COLORS.playerArmor });
  chassis.addChild(underHull);

  // Two swept stabilizer fins that tuck tight when HOT in flight
  const leftPlate = new PIXI.Graphics();
  leftPlate
    .poly([14, -2.5, -10, -13, -15, -6, 2, -2])
    .fill({ color: COLORS.playerArmor })
    .stroke({ width: 1, color: COLORS.armorTrim });
  chassis.addChild(leftPlate);

  const rightPlate = new PIXI.Graphics();
  rightPlate
    .poly([14, 2.5, -10, 13, -15, 6, 2, 2])
    .fill({ color: COLORS.playerArmor })
    .stroke({ width: 1, color: COLORS.armorTrim });
  chassis.addChild(rightPlate);

  // Central dark-ink core slot + kinetic spine
  const visorFrame = new PIXI.Graphics();
  visorFrame
    .poly([17, 0, 3, 4.5, -5, 0, 3, -4.5])
    .fill({ color: 0x08090C })
    .stroke({ width: 1, color: COLORS.armorTrim });
  chassis.addChild(visorFrame);

  const visorSlit = new PIXI.Graphics();
  const machConeGfx = new PIXI.Graphics();
  machConeGfx.visible = false;
  upperBody.addChild(chassis);
  upperBody.addChild(visorSlit);
  upperBody.addChild(machConeGfx);

  // 4. Crown Halo (3 sharp micro-chevrons behind rear collar)
  const crownHalo = new PIXI.Container();
  const chevrons = [];
  for (let i = 0; i < 3; i++) {
    const chev = new PIXI.Graphics();
    chev.poly([5, 0, -3, -3.8, -1, 0, -3, 3.8]).fill({ color: COLORS.coreAccent });
    crownHalo.addChild(chev);
    chevrons.push(chev);
  }
  upperBody.addChild(crownHalo);

  // Armored Ram Wedge (Heavy Crown 0.22s Snap-Grapple Ram Window)
  const armoredRamGfx = new PIXI.Graphics();
  armoredRamGfx.visible = false;
  upperBody.addChild(armoredRamGfx);

  // 5. Kinetic Spearhead Tip & Flight Shockcone (Zero gun prongs)
  const weaponGroup = new PIXI.Container();
  const prongLeft = new PIXI.Graphics();
  const prongRight = new PIXI.Graphics();
  const chamberBullet = new PIXI.Graphics();
  const muzzleFlash = new PIXI.Graphics();
  muzzleFlash.visible = false;

  const flankBladePivot = new PIXI.Container();
  flankBladePivot.position.set(4, 13);
  const flankBladeGfx = new PIXI.Graphics();
  flankBladePivot.addChild(flankBladeGfx);

  weaponGroup.addChild(prongLeft);
  weaponGroup.addChild(prongRight);
  weaponGroup.addChild(chamberBullet);
  weaponGroup.addChild(muzzleFlash);
  weaponGroup.addChild(flankBladePivot);
  upperBody.addChild(weaponGroup);

  function updateWeaponMorph(morph, recoil, flashAlpha, parryReady, slashProgress, swingDir, tierColor, elapsed, isHot = false, isHolding = false) {
    // Tuck stabilizer fins inward into supersonic dart mode when HOT
    const tuckAmt = isHot ? 1 : (isHolding ? 0.55 : 0);
    leftPlate.position.set(tuckAmt * 2, tuckAmt * 2.6);
    leftPlate.rotation = tuckAmt * 0.14;
    rightPlate.position.set(tuckAmt * 2, -tuckAmt * 2.6);
    rightPlate.rotation = -tuckAmt * 0.14;
    chamberBullet.visible = false;
    muzzleFlash.visible = false;

    // Kinetic core spine color: Gold/Crimson when HOT, Cyan when aiming, Bone when idle
    const spineColor = isHot ? COLORS.coreAccent : isHolding ? COLORS.laserSight : COLORS.playerArmor;
    visorSlit.clear();
    visorSlit
      .poly([16, 0, 4, 3.2, -4, 0, 4, -3.2])
      .fill({ color: spineColor });

    // Supersonic Mach shockcone when HOT in flight
    machConeGfx.clear();
    if (isHot) {
      machConeGfx.visible = true;
      const pulse = 0.72 + Math.sin(elapsed * 28) * 0.25;
      machConeGfx
        .moveTo(25, 0).lineTo(3, -15)
        .moveTo(25, 0).lineTo(3, 15)
        .stroke({ width: 2.0, color: COLORS.coreAccent, alpha: pulse });
      machConeGfx
        .moveTo(29, 0).lineTo(10, -11)
        .moveTo(29, 0).lineTo(10, 11)
        .stroke({ width: 1.2, color: COLORS.playerArmor, alpha: pulse * 0.8 });
    } else {
      machConeGfx.visible = false;
    }

    // Kinetic Parry Blade outside right shoulder flank
    flankBladeGfx.clear();
    if (morph > 0.05) {
      const ext = morph;
      flankBladePivot.visible = true;
      // Guard stance angled back; swings rapidly across front arc on Parry
      const guardAngle = -2.35;
      const swingAngle = slashProgress > 0
        ? guardAngle + Math.sin(slashProgress * Math.PI) * 2.9 * swingDir
        : guardAngle;
      flankBladePivot.rotation = swingAngle;

      const bladeLen = 19 * ext;
      flankBladeGfx
        .poly([0, -1.5, bladeLen, -0.5, bladeLen + 4, 0, bladeLen, 2.2, 0, 2])
        .fill({ color: parryReady ? tierColor : COLORS.playerArmor, alpha: ext })
        .stroke({ width: 1, color: COLORS.armorTrim, alpha: ext });

      if (parryReady) {
        flankBladeGfx
          .poly([bladeLen + 4, 0, bladeLen - 2, -3, bladeLen - 6, 0, bladeLen - 2, 3])
          .fill({ color: COLORS.playerArmor, alpha: 0.95 });
      }
    } else {
      flankBladePivot.visible = false;
    }
  }

  function renderCloak(nodes, widths, tierColor) {
    cloakGfx.clear();
    if (nodes.length < 2) return;

    const leftPts = [];
    const rightPts = [];
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const prev = nodes[Math.max(0, i - 1)];
      const next = nodes[Math.min(nodes.length - 1, i + 1)];
      let tx = next.x - prev.x;
      let ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len;
      ty /= len;
      const nx = -ty;
      const ny = tx;

      const halfW = (widths[i] ?? 1) * 0.5;
      leftPts.push(n.x + nx * halfW, n.y + ny * halfW);
      rightPts.unshift(n.x - nx * halfW, n.y - ny * halfW);
    }

    cloakGfx
      .poly(leftPts.concat(rightPts))
      .fill({ color: COLORS.cloakFill, alpha: 0.96 })
      .stroke({ width: 1, color: tierColor, alpha: 0.55 });
  }

  function renderTether(active, px, py, bx, by, elapsed, tierColor) {
    tetherGfx.clear();
    if (!active) return;

    const dx = bx - px;
    const dy = by - py;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) return;

    const nx = -dy / dist;
    const ny = dx / dist;
    const curveOffset = Math.sin(elapsed * 8) * Math.min(22, dist * 0.08);
    const ctrlX = (px + bx) * 0.5 + nx * curveOffset;
    const ctrlY = (py + by) * 0.5 + ny * curveOffset;

    const steps = 16;
    tetherGfx.moveTo(px, py);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const it = 1 - t;
      tetherGfx.lineTo(
        it * it * px + 2 * it * t * ctrlX + t * t * bx,
        it * it * py + 2 * it * t * ctrlY + t * t * by
      );
    }
    tetherGfx.stroke({ width: 1.5, color: tierColor, alpha: 0.48 });

    for (let c = 0; c < 3; c++) {
      const phase = (elapsed * 2.2 + c / 3) % 1;
      const t = 1 - phase;
      const it = 1 - t;
      const qx = it * it * px + 2 * it * t * ctrlX + t * t * bx;
      const qy = it * it * py + 2 * it * t * ctrlY + t * t * by;
      const ang = Math.atan2(py - by, px - bx);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const perpX = -sin;
      const perpY = cos;

      tetherGfx
        .moveTo(qx - cos * 5 + perpX * 5, qy - sin * 5 + perpY * 5)
        .lineTo(qx + cos * 4, qy + sin * 4)
        .lineTo(qx - cos * 5 - perpX * 5, qy - sin * 5 - perpY * 5)
        .stroke({ width: 1.8, color: COLORS.playerArmor, alpha: 0.85 * (1 - Math.abs(phase - 0.5) * 1.4) });
    }

    const ringPhase = (elapsed * 2.6) % 1;
    const suctionR = 66 * (1 - ringPhase) + 18;
    tetherGfx
      .circle(px, py, suctionR)
      .stroke({ width: 1.2, color: tierColor, alpha: 0.25 * ringPhase });
  }

  function renderSlash(active, px, py, aimAngle, progress, swingDir, hitFlash, tierColor) {
    slashGfx.clear();
    if (!active) return;

    const fade = Math.max(0, 1 - progress);
    const sweepSpan = (150 * Math.PI) / 180;
    const outerR = 64 + progress * 10;
    const maxThickness = (hitFlash ? 24 : 18) * fade;
    if (maxThickness < 0.8) return;

    const steps = 16;
    const outerPts = [];
    const innerPts = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const localA = (t - 0.5) * sweepSpan * swingDir;
      const a = aimAngle + localA;
      const taper = Math.sin(t * Math.PI);
      const thick = maxThickness * taper;

      outerPts.push(px + Math.cos(a) * outerR, py + Math.sin(a) * outerR);
      innerPts.unshift(px + Math.cos(a) * (outerR - thick), py + Math.sin(a) * (outerR - thick));
    }

    const fillColor = hitFlash ? COLORS.playerArmor : tierColor;
    slashGfx
      .poly(outerPts.concat(innerPts))
      .fill({ color: fillColor, alpha: (hitFlash ? 0.96 : 0.72) * fade })
      .stroke({ width: 1.2, color: tierColor, alpha: 0.9 * fade });
  }

  let activeCrownId = 'iron';

  function setCrownTheme(crownId, crownDef) {
    activeCrownId = crownId || 'iron';
    const haloCol = crownDef?.haloColor ?? COLORS.coreAccent;
    const accentCol = crownDef?.haloAccent ?? COLORS.playerArmor;
    for (const chev of chevrons) {
      chev.clear();
      chev
        .poly([5, 0, -3, -3.8, -1, 0, -3, 3.8])
        .fill({ color: haloCol })
        .stroke({ width: 0.7, color: accentCol, alpha: 0.6 });
    }
    chamberBullet.clear();
    if (activeCrownId === 'twin') {
      chamberBullet
        .poly([22.5, -2.6, 18.5, -4.8, 14.5, -2.6, 18.5, -0.4])
        .fill({ color: COLORS.playerArmor })
        .stroke({ width: 0.9, color: haloCol });
      chamberBullet
        .poly([22.5, 2.6, 18.5, 0.4, 14.5, 2.6, 18.5, 4.8])
        .fill({ color: COLORS.playerArmor })
        .stroke({ width: 0.9, color: haloCol });
    } else if (activeCrownId === 'heavy') {
      chamberBullet
        .circle(19, 0, 4.5)
        .fill({ color: haloCol })
        .stroke({ width: 1.2, color: accentCol });
    } else if (activeCrownId === 'glass') {
      chamberBullet
        .poly([24, 0, 19, -3.2, 14, 0, 19, 3.2])
        .fill({ color: accentCol })
        .stroke({ width: 1.1, color: haloCol });
    } else {
      chamberBullet
        .poly([23.5, 0, 19, -2.8, 14.5, 0, 19, 2.8])
        .fill({ color: COLORS.playerArmor })
        .stroke({ width: 1, color: COLORS.coreAccent });
    }
  }

  function setArmoredRam(active, timer) {
    if (!active) {
      armoredRamGfx.visible = false;
      return;
    }
    armoredRamGfx.visible = true;
    armoredRamGfx.clear();
    const pulse = 0.75 + Math.sin((timer || 0) * 45) * 0.25;
    armoredRamGfx
      .circle(0, 0, 23)
      .stroke({ width: 2.4, color: 0xFDE68A, alpha: 0.85 * pulse });
    armoredRamGfx
      .poly([28, 0, 10, -17, 15, 0, 10, 17])
      .fill({ color: 0xF59E0B, alpha: 0.32 * pulse })
      .stroke({ width: 1.8, color: 0xFFFBEB, alpha: 0.95 * pulse });
  }

  function renderPhaseDash(px, py, isDashing, dashCooldown, dashMaxCooldown, readyFlashTimer, dashTrail = []) {
    dashGfx.clear();

    // 1. Cyan-white polygonal afterimage ghosts
    for (let i = 0; i < dashTrail.length; i++) {
      const g = dashTrail[i];
      const alpha = Math.max(0, g.life / 0.16) * 0.55;
      const cos = Math.cos(g.angle);
      const sin = Math.sin(g.angle);
      const pxv = -sin;
      const pyv = cos;
      dashGfx
        .poly([
          g.x + cos * 15, g.y + sin * 15,
          g.x - cos * 10 + pxv * 13, g.y - sin * 10 + pyv * 13,
          g.x - cos * 14, g.y - sin * 14,
          g.x - cos * 10 - pxv * 13, g.y - sin * 10 - pyv * 13,
        ])
        .fill({ color: 0x38BDF8, alpha: alpha * 0.32 })
        .stroke({ width: 1.5, color: 0xF4F4F0, alpha });
    }

    if (isDashing) {
      upperBody.alpha = 0.72;
      dashGfx
        .circle(px, py, 20)
        .stroke({ width: 2, color: 0x38BDF8, alpha: 0.85 });
    } else {
      upperBody.alpha = 1.0;
    }

    // 2. Auto-hiding overhead cooldown bar (ONLY visible while dashCooldown > 0)
    if (dashCooldown > 0) {
      const w = 28;
      const h = 4;
      const bx = px - w * 0.5;
      const by = py - 30;
      const prog = Math.max(0, Math.min(1, 1 - dashCooldown / (dashMaxCooldown || 3.5)));
      dashGfx
        .rect(bx, by, w, h)
        .fill({ color: COLORS.floorBase, alpha: 0.9 })
        .stroke({ width: 1, color: COLORS.playerArmor, alpha: 0.9 });
      if (prog > 0.02) {
        dashGfx
          .rect(bx + 1, by + 1, (w - 2) * prog, h - 2)
          .fill({ color: COLORS.playerArmor, alpha: 0.95 });
      }
    } else if (readyFlashTimer > 0) {
      const alpha = readyFlashTimer / 0.18;
      const fy = py - 30;
      dashGfx
        .poly([px, fy - 5, px + 5, fy, px, fy + 5, px - 5, fy])
        .fill({ color: COLORS.playerArmor, alpha });
    }
  }

  return {
    root,
    upperBody,
    cloakGfx,
    tetherGfx,
    slashGfx,
    dashGfx,
    parryRing,
    crownHalo,
    chevrons,
    drawRings,
    renderBreathRing,
    setCrownTheme,
    setArmoredRam,
    renderPhaseDash,
    updateWeaponMorph,
    renderCloak,
    renderTether,
    renderSlash,
  };
}

/**
 * 4 High-Craft Animated Geometric Enemy Rigs + Wireframe Spawn Telegraphs
 */
export function createEnemyRig(type, enemyLayer, beamLayer) {
  const root = new PIXI.Container();
  const telegraphGfx = new PIXI.Graphics();
  const beamGfx = new PIXI.Graphics();

  enemyLayer.addChild(telegraphGfx);
  enemyLayer.addChild(root);
  beamLayer.addChild(beamGfx);

  root.visible = false;

  // Build archetype-specific multi-part rig
  let wingLeft = null;
  let wingRight = null;
  let thruster = null;
  let shieldGroup = null;
  let outerFrame = null;
  let caliperLeft = null;
  let caliperRight = null;
  let prismCore = null;
  let brackets = [];
  let innerRune = null;
  let captureRing = null;

  if (type === 'DART') {
    const core = new PIXI.Graphics();
    core
      .poly([15, 0, -10, -6, -6, 0, -10, 6])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.2, color: COLORS.wallEdge });
    root.addChild(core);

    wingLeft = new PIXI.Graphics();
    wingLeft
      .poly([6, -2, -13, -12, -8, -2])
      .fill({ color: COLORS.wallEdge })
      .stroke({ width: 1, color: COLORS.armorTrim });
    root.addChild(wingLeft);

    wingRight = new PIXI.Graphics();
    wingRight
      .poly([6, 2, -13, 12, -8, 2])
      .fill({ color: COLORS.wallEdge })
      .stroke({ width: 1, color: COLORS.armorTrim });
    root.addChild(wingRight);

    thruster = new PIXI.Graphics();
    thruster.poly([-6, 0, -11, -3, -15, 0, -11, 3]).fill({ color: COLORS.tier3 });
    root.addChild(thruster);
  } else if (type === 'AEGIS') {
    const hex = new PIXI.Graphics();
    const r = 17;
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    hex
      .poly(pts)
      .fill({ color: 0x1F2430 })
      .stroke({ width: 1.8, color: 0x2D3446 });
    // Rear weak-core slit
    hex.rect(-15, -4, 4, 8).fill({ color: COLORS.tier3 });
    root.addChild(hex);

    shieldGroup = new PIXI.Container();
    const struts = new PIXI.Graphics();
    struts
      .moveTo(8, -10).lineTo(18, -13)
      .moveTo(8, 10).lineTo(18, 13)
      .stroke({ width: 2.2, color: COLORS.enemySteel });
    shieldGroup.addChild(struts);

    // 140-degree curved bronze front shield plate at r = 22
    const shieldPlate = new PIXI.Graphics();
    const halfArc = (70 * Math.PI) / 180;
    const outerPts = [];
    const innerPts = [];
    for (let i = 0; i <= 10; i++) {
      const a = -halfArc + (i / 10) * (halfArc * 2);
      outerPts.push(Math.cos(a) * 24, Math.sin(a) * 24);
      innerPts.unshift(Math.cos(a) * 19, Math.sin(a) * 19);
    }
    shieldPlate
      .poly(outerPts.concat(innerPts))
      .fill({ color: COLORS.bronzeShield })
      .stroke({ width: 1.5, color: COLORS.bronzeBevel });
    shieldGroup.addChild(shieldPlate);
    root.addChild(shieldGroup);
  } else if (type === 'LANCE') {
    outerFrame = new PIXI.Graphics();
    outerFrame
      .poly([0, -19, 13, 0, 0, 19, -13, 0])
      .fill({ color: COLORS.enemyDark, alpha: 0.9 })
      .stroke({ width: 1.6, color: 0xD9DCE6 });
    root.addChild(outerFrame);

    caliperLeft = new PIXI.Graphics();
    caliperLeft
      .poly([2, -8, 16, -5, 13, -2, 0, -4])
      .fill({ color: 0xD9DCE6 });
    root.addChild(caliperLeft);

    caliperRight = new PIXI.Graphics();
    caliperRight
      .poly([2, 8, 16, 5, 13, 2, 0, 4])
      .fill({ color: 0xD9DCE6 });
    root.addChild(caliperRight);

    prismCore = new PIXI.Graphics();
    prismCore
      .poly([6, 0, 0, -6, -6, 0, 0, 6])
      .fill({ color: COLORS.tier3 })
      .stroke({ width: 1, color: COLORS.playerArmor });
    root.addChild(prismCore);
  } else if (type === 'VEX') {
    captureRing = new PIXI.Graphics();
    captureRing
      .circle(0, 0, 48)
      .stroke({ width: 1.2, color: COLORS.hostileOrange, alpha: 0.24 });
    root.addChild(captureRing);

    const body = new PIXI.Graphics();
    body
      .rect(-13, -13, 26, 26)
      .fill({ color: COLORS.enemySlate, alpha: 0.92 })
      .stroke({ width: 1.5, color: COLORS.armorTrim });
    root.addChild(body);

    innerRune = new PIXI.Graphics();
    innerRune
      .poly([0, -8, 8, 0, 0, 8, -8, 0])
      .stroke({ width: 1.5, color: COLORS.hostileOrange });
    root.addChild(innerRune);

    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [sx, sy] of corners) {
      const b = new PIXI.Graphics();
      b.moveTo(sx * 16, sy * 9).lineTo(sx * 16, sy * 16).lineTo(sx * 9, sy * 16)
        .stroke({ width: 2.2, color: COLORS.enemySteel });
      root.addChild(b);
      brackets.push({ gfx: b, sx, sy });
    }
  } else if (type === 'RONIN') {
    const cloak = new PIXI.Graphics();
    cloak
      .poly([12, 0, -14, -14, -8, 0, -14, 14])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.8, color: COLORS.playerArmor });
    cloak
      .poly([4, 0, -10, -7, -6, 0, -10, 7])
      .fill({ color: COLORS.tier3, alpha: 0.9 });
    root.addChild(cloak);

    shieldGroup = new PIXI.Container();
    const blade = new PIXI.Graphics();
    blade
      .moveTo(10, -15)
      .lineTo(17, 0)
      .lineTo(10, 15)
      .stroke({ width: 3.2, color: COLORS.playerArmor, alpha: 0.96 });
    blade
      .moveTo(11, -13)
      .lineTo(16, 0)
      .lineTo(11, 13)
      .stroke({ width: 1.4, color: COLORS.tier3, alpha: 0.95 });
    shieldGroup.addChild(blade);
    root.addChild(shieldGroup);
  } else if (type === 'RAM') {
    const body = new PIXI.Graphics();
    body
      .poly([22, 0, 8, -22, -20, -18, -14, 0, -20, 18, 8, 22])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 2.2, color: COLORS.coreAccent });
    body
      .poly([12, 0, -4, -10, -10, 0, -4, 10])
      .fill({ color: COLORS.tier3, alpha: 0.9 });
    root.addChild(body);

    shieldGroup = new PIXI.Container();
    const horns = new PIXI.Graphics();
    horns
      .poly([14, -22, 29, -12, 20, -6, 10, -14])
      .fill({ color: COLORS.playerArmor })
      .stroke({ width: 1.4, color: COLORS.tier3 });
    horns
      .poly([14, 22, 29, 12, 20, 6, 10, 14])
      .fill({ color: COLORS.playerArmor })
      .stroke({ width: 1.4, color: COLORS.tier3 });
    shieldGroup.addChild(horns);
    root.addChild(shieldGroup);
  } else if (type === 'RIFT_BLADE') {
    const bladeBody = new PIXI.Graphics();
    bladeBody
      .poly([16, 0, -10, -12, -5, 0, -10, 12])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.8, color: 0x38BDF8 });
    bladeBody
      .poly([10, 0, -6, -5, -2, 0, -6, 5])
      .fill({ color: 0x38BDF8, alpha: 0.9 });
    root.addChild(bladeBody);
  } else if (type === 'PRISM_MAGE') {
    const pts = [];
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      pts.push(Math.cos(a) * 16, Math.sin(a) * 16);
    }
    const body = new PIXI.Graphics();
    body
      .poly(pts)
      .fill({ color: COLORS.enemySlate })
      .stroke({ width: 1.8, color: 0x38BDF8 });
    root.addChild(body);
    prismCore = new PIXI.Graphics();
    prismCore
      .poly([0, -7, 7, 0, 0, 7, -7, 0])
      .fill({ color: COLORS.coreAccent })
      .stroke({ width: 1, color: COLORS.playerArmor });
    root.addChild(prismCore);
  } else if (type === 'SLIT_SNIPER') {
    outerFrame = new PIXI.Graphics();
    outerFrame
      .poly([19, 0, 0, -11, -14, 0, 0, 11])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.8, color: COLORS.tier3 });
    root.addChild(outerFrame);
    prismCore = new PIXI.Graphics();
    prismCore
      .poly([7, 0, 0, -5, -7, 0, 0, 5])
      .fill({ color: 0x38BDF8 })
      .stroke({ width: 1, color: COLORS.playerArmor });
    root.addChild(prismCore);
  } else if (type === 'BULWARK') {
    const r = 21;
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      pts.push(Math.cos(a) * r, Math.sin(a) * r);
    }
    const hex = new PIXI.Graphics();
    hex
      .poly(pts)
      .fill({ color: 0x1A202C })
      .stroke({ width: 2.2, color: COLORS.enemySteel });
    hex.rect(-17, -5, 5, 10).fill({ color: COLORS.tier3 });
    root.addChild(hex);

    shieldGroup = new PIXI.Container();
    const shieldPlate = new PIXI.Graphics();
    const halfArc = (95 * Math.PI) / 180;
    const outerPts = [];
    const innerPts = [];
    for (let i = 0; i <= 14; i++) {
      const a = -halfArc + (i / 14) * (halfArc * 2);
      outerPts.push(Math.cos(a) * 29, Math.sin(a) * 29);
      innerPts.unshift(Math.cos(a) * 22, Math.sin(a) * 22);
    }
    shieldPlate
      .poly(outerPts.concat(innerPts))
      .fill({ color: COLORS.coreAccent, alpha: 0.92 })
      .stroke({ width: 1.6, color: COLORS.playerArmor });
    shieldGroup.addChild(shieldPlate);
    root.addChild(shieldGroup);
  } else if (type === 'CRUCIBLE') {
    const shell = new PIXI.Graphics();
    shell
      .rect(-21, -21, 42, 42)
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 2.4, color: COLORS.bronzeShield });
    root.addChild(shell);
    innerRune = new PIXI.Graphics();
    innerRune
      .poly([0, -11, 11, 0, 0, 11, -11, 0])
      .fill({ color: COLORS.tier3, alpha: 0.85 })
      .stroke({ width: 1.2, color: COLORS.playerArmor });
    root.addChild(innerRune);
  } else if (type === 'HUSK') {
    const body = new PIXI.Graphics();
    body
      .poly([12, 0, -8, -8, -4, 0, -8, 8])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.6, color: COLORS.playerArmor, alpha: 0.85 });
    root.addChild(body);
  } else if (type === 'BASTION') {
    const core = new PIXI.Graphics();
    core
      .poly([10, 0, 0, -11, -13, -7, -13, 7, 0, 11])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.6, color: COLORS.bronzeShield });
    root.addChild(core);
    shieldGroup = new PIXI.Container();
    const arc = new PIXI.Graphics();
    arc
      .poly([18, -14, 24, -7, 24, 7, 18, 14, 14, 11, 18, 5, 18, -5, 14, -11])
      .fill({ color: COLORS.bronzeShield })
      .stroke({ width: 1.4, color: COLORS.playerArmor });
    shieldGroup.addChild(arc);
    root.addChild(shieldGroup);
  } else if (type === 'FENCER') {
    const body = new PIXI.Graphics();
    body
      .poly([17, 0, -6, -9, -11, 0, -6, 9])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.6, color: COLORS.tier3 });
    body
      .moveTo(4, 0)
      .lineTo(19, 0)
      .stroke({ width: 2.0, color: COLORS.playerArmor });
    root.addChild(body);
  } else if (type === 'CENSOR') {
    const body = new PIXI.Graphics();
    body
      .poly([0, -14, 14, 0, 0, 14, -14, 0])
      .fill({ color: 0x050608 })
      .stroke({ width: 1.8, color: COLORS.wallEdge });
    body
      .circle(0, 0, 4.5)
      .fill({ color: COLORS.playerArmor, alpha: 0.7 });
    root.addChild(body);
  } else if (type === 'LEECH') {
    const body = new PIXI.Graphics();
    body
      .poly([13, -4, 4, -12, -12, -6, -8, 0, -12, 6, 4, 12, 13, 4])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.6, color: COLORS.tier3 });
    root.addChild(body);
  } else if (type === 'BELL') {
    const bell = new PIXI.Graphics();
    bell
      .poly([-8, -14, 8, -14, 14, 8, 17, 13, -17, 13, -14, 8])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 2.0, color: COLORS.coreAccent });
    bell
      .circle(0, 13, 4)
      .fill({ color: COLORS.coreAccent });
    root.addChild(bell);
  } else if (type === 'THORN') {
    const body = new PIXI.Graphics();
    body
      .circle(0, 0, 13)
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.8, color: COLORS.tier3 });
    root.addChild(body);
    outerFrame = new PIXI.Graphics();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      outerFrame
        .poly([
          Math.cos(a) * 20, Math.sin(a) * 20,
          Math.cos(a - 0.16) * 13, Math.sin(a - 0.16) * 13,
          Math.cos(a + 0.16) * 13, Math.sin(a + 0.16) * 13,
        ])
        .fill({ color: COLORS.tier3 });
    }
    root.addChild(outerFrame);
  } else if (type === 'LODESTONE') {
    const body = new PIXI.Graphics();
    body
      .poly([0, -15, 13, -7, 13, 7, 0, 15, -13, 7, -13, -7])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 2.0, color: COLORS.laserSight });
    body
      .circle(0, 0, 5)
      .fill({ color: COLORS.laserSight });
    root.addChild(body);
  } else if (type === 'MIRRORBACK') {
    const body = new PIXI.Graphics();
    body
      .poly([12, 0, -10, -13, -6, 0, -10, 13])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.8, color: COLORS.playerArmor });
    body
      .moveTo(14, -10)
      .lineTo(14, 10)
      .stroke({ width: 3.0, color: COLORS.laserSight });
    root.addChild(body);
  } else if (type === 'SLIT_STALKER') {
    const body = new PIXI.Graphics();
    body
      .poly([17, 0, -5, -10, -14, -3, -9, 0, -14, 3, -5, 10])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.8, color: COLORS.tier3 });
    root.addChild(body);
  } else if (type === 'PYRE_RUNNER') {
    const body = new PIXI.Graphics();
    body
      .circle(0, 0, 13)
      .fill({ color: 0x280D11 })
      .stroke({ width: 2.0, color: COLORS.tier3 });
    body
      .moveTo(-6, -6).lineTo(6, 6)
      .moveTo(6, -6).lineTo(-6, 6)
      .stroke({ width: 2.0, color: COLORS.coreAccent });
    root.addChild(body);
  } else if (type === 'WEAVER') {
    const body = new PIXI.Graphics();
    body
      .poly([0, -14, 14, -4, 9, 13, -9, 13, -14, -4])
      .fill({ color: COLORS.enemyDark })
      .stroke({ width: 1.8, color: COLORS.tier3 });
    body
      .circle(0, 0, 4)
      .fill({ color: COLORS.tier3 });
    root.addChild(body);
  }

  function updateSpawnTelegraph(active, progress, x, y, facing, elapsed) {
    telegraphGfx.clear();
    if (!active) {
      root.visible = true;
      return;
    }

    root.visible = false;
    const scale = 1.85 - progress * 0.85;
    const alpha = 0.25 + progress * 0.65;
    const r = (type === 'AEGIS' ? 18 : type === 'VEX' ? 17 : 15) * scale;
    const color = type === 'VEX' ? COLORS.hostileOrange : type === 'AEGIS' ? COLORS.bronzeShield : COLORS.tier3;

    if (type === 'DART') {
      const cos = Math.cos(facing);
      const sin = Math.sin(facing);
      const px = -sin;
      const py = cos;
      telegraphGfx
        .poly([
          x + cos * r, y + sin * r,
          x - cos * r * 0.8 + px * r * 0.8, y - sin * r * 0.8 + py * r * 0.8,
          x - cos * r * 0.8 - px * r * 0.8, y - sin * r * 0.8 - py * r * 0.8,
        ])
        .stroke({ width: 1.4, color, alpha });
    } else if (type === 'VEX') {
      telegraphGfx
        .rect(x - r, y - r, r * 2, r * 2)
        .stroke({ width: 1.4, color, alpha });
    } else {
      telegraphGfx
        .poly([x, y - r, x + r, y, x, y + r, x - r, y])
        .stroke({ width: 1.4, color, alpha });
    }

    // Shrinking crosshair ticks
    const tick = r + 7;
    telegraphGfx
      .moveTo(x - tick, y).lineTo(x - r + 2, y)
      .moveTo(x + tick, y).lineTo(x + r - 2, y)
      .moveTo(x, y - tick).lineTo(x, y - r + 2)
      .moveTo(x, y + tick).lineTo(x, y + r - 2)
      .stroke({ width: 1.2, color: COLORS.wallEdge, alpha: alpha * 0.8 });
  }

  function updateVisuals(enemy, dt, elapsed) {
    if (!enemy || !Number.isFinite(enemy.x) || !Number.isFinite(enemy.y)) return;
    if (enemy.spawningTimer > 0) {
      updateSpawnTelegraph(true, Math.max(0, Math.min(1, 1 - enemy.spawningTimer / 0.65)), enemy.x, enemy.y, enemy.facing || 0, elapsed);
      return;
    }
    updateSpawnTelegraph(false, 1, enemy.x, enemy.y, enemy.facing || 0, elapsed);
    root.position.set(enemy.x, enemy.y);

    // Pop-in overshoot (1.25 -> 1.0)
    const popScale = enemy.popTimer > 0 ? 1 + (enemy.popTimer / 0.16) * 0.25 : 1;
    const facing = Number.isFinite(enemy.facing) ? enemy.facing : 0;

    beamGfx.clear();

    if (type === 'DART') {
      root.rotation = facing;
      if (enemy.aiState === 'windup') {
        root.scale.set(0.78 * popScale, 1.24 * popScale);
      } else if (enemy.aiState === 'lunge') {
        root.scale.set(1.45 * popScale, 0.62 * popScale);
        const tailX = enemy.x - Math.cos(enemy.facing) * 28;
        const tailY = enemy.y - Math.sin(enemy.facing) * 28;
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(tailX, tailY)
          .stroke({ width: 2.2, color: COLORS.tier3, alpha: 0.55 });
      } else {
        root.scale.set(popScale);
      }
      const sweep = enemy.aiState === 'windup' ? -0.35 : enemy.aiState === 'lunge' ? -0.2 : 0;
      wingLeft.rotation = sweep;
      wingRight.rotation = -sweep;
      thruster.scale.set(0.85 + Math.sin(elapsed * 22) * 0.25);
    } else if (type === 'AEGIS') {
      root.rotation = facing;
      root.scale.set(popScale);
      const recoil = Number.isFinite(enemy.shieldRecoil) ? enemy.shieldRecoil : 0;
      if (shieldGroup) shieldGroup.position.set(-recoil, 0);
      if (recoil > 2) {
        const fx = enemy.x + Math.cos(facing) * 18;
        const fy = enemy.y + Math.sin(facing) * 18;
        beamGfx
          .circle(fx, fy, 4 + recoil * 0.6)
          .stroke({ width: 1.4, color: COLORS.bronzeBevel, alpha: 0.75 });
      }
    } else if (type === 'LANCE') {
      root.rotation = facing;
      root.scale.set(popScale);
      outerFrame.rotation = elapsed * 1.4;
      prismCore.rotation = -elapsed * 3.8;
      caliperLeft.position.set(0, -enemy.caliperOpen * 4.5);
      caliperRight.position.set(0, enemy.caliperOpen * 4.5);

      if (enemy.aiState === 'track') {
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(enemy.beamEndX, enemy.beamEndY)
          .stroke({ width: 1.4, color: COLORS.tier3, alpha: 0.45 });
        if (enemy.isApex && enemy.beamEndX2 !== undefined) {
          beamGfx
            .moveTo(enemy.x, enemy.y)
            .lineTo(enemy.beamEndX2, enemy.beamEndY2)
            .stroke({ width: 1.4, color: COLORS.coreAccent, alpha: 0.5 });
        }
      } else if (enemy.aiState === 'lock') {
        const vib = (Math.random() - 0.5) * 2;
        beamGfx
          .moveTo(enemy.x + vib, enemy.y + vib)
          .lineTo(enemy.beamEndX, enemy.beamEndY)
          .stroke({ width: 2.4, color: COLORS.playerArmor, alpha: 0.9 });
        if (enemy.isApex && enemy.beamEndX2 !== undefined) {
          beamGfx
            .moveTo(enemy.x + vib, enemy.y + vib)
            .lineTo(enemy.beamEndX2, enemy.beamEndY2)
            .stroke({ width: 2.4, color: COLORS.playerArmor, alpha: 0.9 });
        }
      } else if (enemy.aiState === 'fire') {
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(enemy.beamEndX, enemy.beamEndY)
          .stroke({ width: 12, color: COLORS.tier3, alpha: 0.72 });
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(enemy.beamEndX, enemy.beamEndY)
          .stroke({ width: 4.5, color: COLORS.playerArmor, alpha: 1 });
        if (enemy.isApex && enemy.beamEndX2 !== undefined) {
          beamGfx
            .moveTo(enemy.x, enemy.y)
            .lineTo(enemy.beamEndX2, enemy.beamEndY2)
            .stroke({ width: 12, color: COLORS.tier3, alpha: 0.72 });
          beamGfx
            .moveTo(enemy.x, enemy.y)
            .lineTo(enemy.beamEndX2, enemy.beamEndY2)
            .stroke({ width: 4.5, color: COLORS.playerArmor, alpha: 1 });
        }
      }
    } else if (type === 'VEX') {
      root.rotation = 0;
      root.scale.set(popScale);
      const speedMult = enemy.capturedBullet ? 5 : 1;
      innerRune.rotation += dt * 2.2 * speedMult;
      const breath = enemy.capturedBullet ? -3.5 : Math.sin(elapsed * 3.5) * 2;
      for (const b of brackets) {
        b.gfx.position.set(b.sx * breath, b.sy * breath);
      }
      captureRing.scale.set(1 + Math.sin(elapsed * 4.5) * 0.05);

      if (enemy.capturedBullet) {
        const endX = enemy.x + Math.cos(enemy.aimAngle) * 260;
        const endY = enemy.y + Math.sin(enemy.aimAngle) * 260;
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(endX, endY)
          .stroke({ width: 1.8, color: COLORS.hostileOrange, alpha: 0.78 });
        // 4 dark-ink tether threads from Vex corners
        const corners = [[-13, -13], [13, -13], [13, 13], [-13, 13]];
        for (const [cxOff, cyOff] of corners) {
          beamGfx
            .moveTo(enemy.x + cxOff, enemy.y + cyOff)
            .lineTo(enemy.x, enemy.y)
            .stroke({ width: 1.8, color: 0x08090C, alpha: 0.85 });
          beamGfx
            .moveTo(enemy.x + cxOff, enemy.y + cyOff)
            .lineTo(enemy.x, enemy.y)
            .stroke({ width: 0.8, color: COLORS.hostileOrange, alpha: 0.7 });
        }
      }
    } else if (type === 'RONIN') {
      root.rotation = facing;
      root.scale.set(popScale);
      if (shieldGroup) {
        shieldGroup.rotation = enemy.deflectFlash > 0 ? Math.sin(elapsed * 45) * 0.25 : 0;
      }
      if (enemy.deflectFlash > 0) {
        beamGfx
          .circle(enemy.x + Math.cos(facing) * 14, enemy.y + Math.sin(facing) * 14, 12)
          .stroke({ width: 2.2, color: COLORS.coreAccent, alpha: Math.min(1, enemy.deflectFlash / 0.18) });
      }
    } else if (type === 'RAM') {
      root.rotation = facing;
      if (enemy.aiState === 'telegraph') {
        root.scale.set(0.86 * popScale, 1.16 * popScale);
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(enemy.beamEndX, enemy.beamEndY)
          .stroke({ width: 6, color: COLORS.tier3, alpha: 0.28 });
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(enemy.beamEndX, enemy.beamEndY)
          .stroke({ width: 2, color: COLORS.coreAccent, alpha: 0.85 });
      } else if (enemy.aiState === 'charge') {
        root.scale.set(1.24 * popScale, 0.84 * popScale);
      } else {
        root.scale.set(popScale);
      }
      const hpMax = enemy.maxHp || 4;
      const hpCur = Math.max(0, enemy.hp || 0);
      const barW = 44;
      const bx0 = enemy.x - barW * 0.5;
      const by0 = enemy.y - enemy.radius - 14;
      const segW = (barW - 6) / hpMax;
      for (let i = 0; i < hpMax; i++) {
        beamGfx
          .rect(bx0 + i * (segW + 2), by0, segW, 5)
          .fill({ color: i < hpCur ? COLORS.coreAccent : 0x1A1E29, alpha: 0.92 })
          .stroke({ width: 1, color: COLORS.playerArmor, alpha: 0.7 });
      }
    } else if (type === 'RIFT_BLADE') {
      root.rotation = facing;
      if (enemy.aiState === 'windup') {
        root.scale.set(0.82 * popScale, 1.22 * popScale);
        const lx = enemy.x + Math.cos(enemy.lungeAngle || facing) * 140;
        const ly = enemy.y + Math.sin(enemy.lungeAngle || facing) * 140;
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(lx, ly)
          .stroke({ width: 2.0, color: 0x38BDF8, alpha: 0.72 });
      } else if (enemy.aiState === 'lunge') {
        root.scale.set(1.42 * popScale, 0.64 * popScale);
        const tx = enemy.x - Math.cos(enemy.lungeAngle || facing) * 34;
        const ty = enemy.y - Math.sin(enemy.lungeAngle || facing) * 34;
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(tx, ty)
          .stroke({ width: 3.0, color: 0x38BDF8, alpha: 0.68 });
      } else {
        root.scale.set(popScale);
      }
    } else if (type === 'PRISM_MAGE') {
      root.rotation = elapsed * 0.9;
      root.scale.set(popScale);
      if (prismCore) prismCore.rotation = -elapsed * 3.0;
    } else if (type === 'SLIT_SNIPER') {
      root.rotation = facing;
      root.scale.set(popScale);
      if (prismCore) prismCore.rotation = elapsed * 2.5;
      if (enemy.aiState === 'warn') {
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(enemy.beamEndX, enemy.beamEndY)
          .stroke({ width: 2.0, color: COLORS.tier3, alpha: 0.68 });
        if (enemy.exitBeam) {
          beamGfx
            .moveTo(enemy.exitBeam.x1, enemy.exitBeam.y1)
            .lineTo(enemy.exitBeam.x2, enemy.exitBeam.y2)
            .stroke({ width: 2.0, color: 0x38BDF8, alpha: 0.75 });
        }
      } else if (enemy.aiState === 'fire') {
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(enemy.beamEndX, enemy.beamEndY)
          .stroke({ width: 10, color: COLORS.tier3, alpha: 0.78 });
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(enemy.beamEndX, enemy.beamEndY)
          .stroke({ width: 3.6, color: COLORS.playerArmor, alpha: 1 });
        if (enemy.exitBeam) {
          beamGfx
            .moveTo(enemy.exitBeam.x1, enemy.exitBeam.y1)
            .lineTo(enemy.exitBeam.x2, enemy.exitBeam.y2)
            .stroke({ width: 10, color: 0x38BDF8, alpha: 0.8 });
          beamGfx
            .moveTo(enemy.exitBeam.x1, enemy.exitBeam.y1)
            .lineTo(enemy.exitBeam.x2, enemy.exitBeam.y2)
            .stroke({ width: 3.6, color: COLORS.playerArmor, alpha: 1 });
        }
      }
    } else if (type === 'BULWARK') {
      root.rotation = facing;
      root.scale.set(popScale);
      const recoil = Number.isFinite(enemy.shieldRecoil) ? enemy.shieldRecoil : 0;
      if (shieldGroup) shieldGroup.position.set(-recoil, 0);
      const hpMax = enemy.maxHp || 2;
      const hpCur = Math.max(0, enemy.hp || 0);
      const barW = 34;
      const bx0 = enemy.x - barW * 0.5;
      const by0 = enemy.y - enemy.radius - 13;
      const segW = (barW - 4) / hpMax;
      for (let i = 0; i < hpMax; i++) {
        beamGfx
          .rect(bx0 + i * (segW + 2), by0, segW, 5)
          .fill({ color: i < hpCur ? COLORS.coreAccent : 0x1A1E29, alpha: 0.92 })
          .stroke({ width: 1, color: COLORS.playerArmor, alpha: 0.7 });
      }
    } else if (type === 'CRUCIBLE') {
      root.rotation = 0;
      root.scale.set(popScale);
      if (innerRune) {
        innerRune.rotation = elapsed * (enemy.coreExposed ? 4.5 : 1.0);
        innerRune.scale.set(enemy.coreExposed ? 1.25 : 0.9);
      }
      const pr = enemy.pulseRadius || 96;
      if (enemy.aiState === 'warn') {
        const p = 1 - Math.max(0, Math.min(1, enemy.aiTimer / 0.85));
        beamGfx
          .circle(enemy.pulseX, enemy.pulseY, pr)
          .stroke({ width: 2.0, color: COLORS.tier3, alpha: 0.45 + p * 0.45 });
        beamGfx
          .circle(enemy.pulseX, enemy.pulseY, Math.max(12, pr * p))
          .stroke({ width: 1.5, color: COLORS.coreAccent, alpha: 0.7 });
      } else if (enemy.aiState === 'fire') {
        beamGfx
          .circle(enemy.pulseX, enemy.pulseY, pr)
          .fill({ color: COLORS.tier3, alpha: 0.24 })
          .stroke({ width: 4.5, color: COLORS.playerArmor, alpha: 0.95 });
      } else if (enemy.aiState === 'exposed') {
        beamGfx
          .circle(enemy.x, enemy.y, enemy.radius + 7)
          .stroke({ width: 2.0, color: COLORS.coreAccent, alpha: 0.75 });
      }
      const hpMax = enemy.maxHp || 3;
      const hpCur = Math.max(0, enemy.hp || 0);
      const barW = 40;
      const bx0 = enemy.x - barW * 0.5;
      const by0 = enemy.y - enemy.radius - 13;
      const segW = (barW - 6) / hpMax;
      for (let i = 0; i < hpMax; i++) {
        beamGfx
          .rect(bx0 + i * (segW + 2), by0, segW, 5)
          .fill({ color: i < hpCur ? COLORS.tier3 : 0x1A1E29, alpha: 0.92 })
          .stroke({ width: 1, color: COLORS.playerArmor, alpha: 0.7 });
      }
    }

    if (enemy.type === 'HUSK' || enemy.type === 'FENCER' || enemy.type === 'LEECH' || enemy.type === 'MIRRORBACK' || enemy.type === 'SLIT_STALKER' || enemy.type === 'PYRE_RUNNER' || enemy.type === 'BASTION') {
      root.rotation = facing;
      root.scale.set(popScale);
    } else if (enemy.type === 'CENSOR' || enemy.type === 'BELL' || enemy.type === 'THORN' || enemy.type === 'LODESTONE' || enemy.type === 'WEAVER') {
      root.rotation = 0;
      root.scale.set(popScale);
    }

    if (enemy.type === 'BASTION' && shieldGroup) {
      shieldGroup.visible = enemy.shieldIntact !== false;
    } else if (enemy.type === 'THORN' && outerFrame) {
      outerFrame.visible = !!enemy.thorny;
      outerFrame.rotation = elapsed * 2.4;
    } else if (enemy.type === 'FENCER') {
      if (enemy.state === 'AIMING' || enemy.state === 'WINDUP' || enemy.lungeActive) {
        const endX = enemy.x + Math.cos(enemy.facing) * 380;
        const endY = enemy.y + Math.sin(enemy.facing) * 380;
        beamGfx
          .moveTo(enemy.x, enemy.y)
          .lineTo(endX, endY)
          .stroke({
            width: enemy.lungeActive ? 3.2 : 1.4,
            color: enemy.lungeActive ? COLORS.playerArmor : COLORS.tier3,
            alpha: enemy.lungeActive ? 0.85 : 0.72,
          });
      }
    } else if (enemy.type === 'CENSOR') {
      const coneLen = enemy.fogRadius || 230;
      const halfSpan = enemy.fogHalfAngle || 0.58;
      const a0 = enemy.facing - halfSpan;
      const a1 = enemy.facing + halfSpan;
      beamGfx
        .poly([
          enemy.x, enemy.y,
          enemy.x + Math.cos(a0) * coneLen, enemy.y + Math.sin(a0) * coneLen,
          enemy.x + Math.cos(enemy.facing) * (coneLen * 1.06), enemy.y + Math.sin(enemy.facing) * (coneLen * 1.06),
          enemy.x + Math.cos(a1) * coneLen, enemy.y + Math.sin(a1) * coneLen,
        ])
        .fill({ color: 0x040507, alpha: 0.78 })
        .stroke({ width: 1.2, color: COLORS.wallEdge, alpha: 0.35 });
    } else if (enemy.type === 'LEECH' && enemy.leechTether) {
      const t = enemy.leechTether;
      beamGfx
        .moveTo(enemy.x, enemy.y)
        .lineTo(t.x, t.y)
        .stroke({ width: 2.2, color: COLORS.tier3, alpha: 0.75 + Math.sin(elapsed * 22) * 0.25 });
    } else if (enemy.type === 'LODESTONE') {
      const pullR = enemy.gravityRadius || 165;
      const pulseR = pullR * (0.78 + ((elapsed * 0.7) % 1) * 0.22);
      beamGfx.circle(enemy.x, enemy.y, pullR).stroke({ width: 1.2, color: COLORS.laserSight, alpha: 0.25 });
      beamGfx.circle(enemy.x, enemy.y, pulseR).stroke({ width: 1.5, color: COLORS.laserSight, alpha: 0.38 });
    } else if (enemy.type === 'WEAVER' && enemy.wireTarget) {
      beamGfx
        .moveTo(enemy.x, enemy.y)
        .lineTo(enemy.wireTarget.x, enemy.wireTarget.y)
        .stroke({ width: 2.0, color: COLORS.tier3, alpha: 0.8 });
    } else if (enemy.type === 'SLIT_STALKER' && (enemy.state === 'AIMING' || enemy.state === 'WINDUP')) {
      const endX = enemy.x + Math.cos(enemy.facing) * 520;
      const endY = enemy.y + Math.sin(enemy.facing) * 520;
      beamGfx
        .moveTo(enemy.x, enemy.y)
        .lineTo(endX, endY)
        .stroke({ width: 1.6, color: COLORS.tier3, alpha: 0.65 });
    }

    if (enemy.isApex) {
      const pipY = enemy.y - enemy.radius - 11 + Math.sin(elapsed * 5) * 1.5;
      beamGfx
        .poly([enemy.x, pipY - 5, enemy.x + 5, pipY, enemy.x, pipY + 5, enemy.x - 5, pipY])
        .fill({ color: COLORS.coreAccent })
        .stroke({ width: 1, color: COLORS.playerArmor });
      beamGfx
        .circle(enemy.x, enemy.y, enemy.radius + 3)
        .stroke({ width: 1.2, color: COLORS.coreAccent, alpha: 0.55 });
    }
  }

  function destroy() {
    root.removeFromParent();
    telegraphGfx.removeFromParent();
    beamGfx.removeFromParent();
    root.destroy({ children: true });
    telegraphGfx.destroy();
    beamGfx.destroy();
  }

  return {
    root,
    updateSpawnTelegraph,
    updateVisuals,
    destroy,
  };
}

/**
 * Evolving 3-Tier + Hostile Bullet Rig
 */
export function createBulletRig() {
  const trailGfx = new PIXI.Graphics();
  const bodyRoot = new PIXI.Container();

  const reticle = new PIXI.Graphics();
  const wings = new PIXI.Graphics();
  const machCones = new PIXI.Graphics();
  const spearhead = new PIXI.Graphics();

  bodyRoot.addChild(reticle);
  bodyRoot.addChild(wings);
  bodyRoot.addChild(machCones);
  bodyRoot.addChild(spearhead);

  let currentKey = '';

  function setAppearance(tier, hostileToPlayer) {
    const key = `${tier}_${hostileToPlayer ? 1 : 0}`;
    if (key === currentKey) return;
    currentKey = key;

    const cfg = TIER_CONFIG[tier] || TIER_CONFIG[1];
    const bodyColor = hostileToPlayer ? COLORS.hostileOrange : cfg.color;
    const trailCol = hostileToPlayer ? COLORS.hostileOrange : cfg.trailColor;

    reticle.clear();
    reticle
      .poly([0, -11, 11, 0, 0, 11, -11, 0])
      .stroke({ width: hostileToPlayer ? 1.8 : 1.2, color: trailCol, alpha: 0.85 });

    spearhead.clear();
    if (tier === 3 && !hostileToPlayer) {
      spearhead
        .poly([15, 0, -3, -6, -10, 0, -3, 6])
        .fill({ color: bodyColor })
        .stroke({ width: 1.2, color: COLORS.playerArmor });
      spearhead
        .moveTo(-6, 0)
        .lineTo(11, 0)
        .stroke({ width: 1.6, color: COLORS.playerArmor });
    } else {
      spearhead
        .poly([12, 0, -2, -5.5, -8, 0, -2, 5.5])
        .fill({ color: bodyColor })
        .stroke({ width: 1.2, color: hostileToPlayer ? COLORS.playerArmor : COLORS.armorTrim });
      spearhead
        .moveTo(-5, 0)
        .lineTo(8, 0)
        .stroke({ width: 1.2, color: tier === 2 || hostileToPlayer ? COLORS.playerArmor : COLORS.armorTrim });
    }

    wings.clear();
    if (tier >= 2 && !hostileToPlayer) {
      wings
        .poly([-2, -4, -12, -11, -7, -2])
        .fill({ color: bodyColor })
        .stroke({ width: 0.8, color: COLORS.armorTrim });
      wings
        .poly([-2, 4, -12, 11, -7, 2])
        .fill({ color: bodyColor })
        .stroke({ width: 0.8, color: COLORS.armorTrim });
      wings.visible = true;
    } else {
      wings.visible = false;
    }

    machCones.clear();
    if (tier >= 3 && !hostileToPlayer) {
      machCones
        .moveTo(18, 0).lineTo(2, -12)
        .moveTo(18, 0).lineTo(2, 12)
        .stroke({ width: 1.6, color: COLORS.playerArmor, alpha: 0.85 });
      machCones.visible = true;
    } else {
      machCones.visible = false;
    }

    bodyRoot.scale.set(hostileToPlayer ? 1.15 : cfg.scale);
  }

  setAppearance(1, false);

  function renderTrail(points, tier, hostileToPlayer) {
    trailGfx.clear();
    const count = points.length;
    if (count < 2) return;

    const cfg = TIER_CONFIG[tier] || TIER_CONFIG[1];
    const trailCol = hostileToPlayer ? COLORS.hostileOrange : cfg.trailColor;
    const maxHalfOuter = (hostileToPlayer ? 14 : cfg.ribbonWidth) * 0.5;
    const maxHalfInner = (hostileToPlayer ? 6 : cfg.coreWidth) * 0.5;

    const leftOuter = [];
    const rightOuter = [];
    const leftInner = [];
    const rightInner = [];

    for (let i = 0; i < count; i++) {
      const p = points[i];
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(count - 1, i + 1)];
      let tx = next.x - prev.x;
      let ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len;
      ty /= len;
      const nx = -ty;
      const ny = tx;

      const t = i / (count - 1);
      // Tier 3: serrated jagged calligraphic modulation
      const jag = tier === 3 && !hostileToPlayer ? (i % 2 === 0 ? 1.24 : 0.72) : 1.0;
      const wOuter = maxHalfOuter * t * jag;
      const wInner = maxHalfInner * t;

      leftOuter.push(p.x + nx * wOuter, p.y + ny * wOuter);
      rightOuter.unshift(p.x - nx * wOuter, p.y - ny * wOuter);

      leftInner.push(p.x + nx * wInner, p.y + ny * wInner);
      rightInner.unshift(p.x - nx * wInner, p.y - ny * wInner);
    }

    if (tier === 2 && !hostileToPlayer) {
      // Tier 2: Sharp metallic double-rail parallel streak + stark inner core
      const railL = [];
      const railR = [];
      for (let i = 0; i < count; i++) {
        const p = points[i];
        const prev = points[Math.max(0, i - 1)];
        const next = points[Math.min(count - 1, i + 1)];
        let tx = next.x - prev.x;
        let ty = next.y - prev.y;
        const len = Math.hypot(tx, ty) || 1;
        tx /= len;
        ty /= len;
        const nx = -ty;
        const ny = tx;
        const t = i / (count - 1);
        const railOff = (maxHalfOuter * 0.85) * t;
        railL.push(p.x + nx * railOff, p.y + ny * railOff);
        railR.push(p.x - nx * railOff, p.y - ny * railOff);
      }
      if (railL.length >= 4) {
        trailGfx.moveTo(railL[0], railL[1]);
        for (let i = 2; i < railL.length; i += 2) trailGfx.lineTo(railL[i], railL[i + 1]);
        trailGfx.moveTo(railR[0], railR[1]);
        for (let i = 2; i < railR.length; i += 2) trailGfx.lineTo(railR[i], railR[i + 1]);
        trailGfx.stroke({ width: 2.2, color: COLORS.tier2, alpha: 0.88 });
      }
      trailGfx
        .poly(leftInner.concat(rightInner))
        .fill({ color: COLORS.bulletCore, alpha: 0.96 });
      return;
    }

    if (tier === 3 && !hostileToPlayer) {
      // Tier 3: Jagged crimson ink splatter + dark ink spine + torn speedline wisps
      trailGfx
        .poly(leftOuter.concat(rightOuter))
        .fill({ color: trailCol, alpha: 0.84 })
        .stroke({ width: 1.4, color: 0x08090C, alpha: 0.85 });
      trailGfx
        .poly(leftInner.concat(rightInner))
        .fill({ color: COLORS.bulletCore, alpha: 0.98 });
      if (count >= 6) {
        const head = points[count - 1];
        const mid = points[Math.max(0, count - 5)];
        const dx = head.x - mid.x;
        const dy = head.y - mid.y;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const nx = -uy;
        const ny = ux;
        for (const side of [-1, 1]) {
          const sx = head.x - ux * 8 + nx * side * 9;
          const sy = head.y - uy * 8 + ny * side * 9;
          trailGfx
            .moveTo(sx, sy)
            .lineTo(sx - ux * 22 + nx * side * 3, sy - uy * 22 + ny * side * 3)
            .stroke({ width: 1.5, color: COLORS.tier3, alpha: 0.72 });
        }
      }
      return;
    }

    trailGfx
      .poly(leftOuter.concat(rightOuter))
      .fill({ color: trailCol, alpha: tier === 1 && !hostileToPlayer ? 0.45 : 0.72 });
    trailGfx
      .poly(leftInner.concat(rightInner))
      .fill({ color: COLORS.bulletCore, alpha: 0.94 });
  }

  return {
    trailGfx,
    bodyRoot,
    reticle,
    spearhead,
    wings,
    machCones,
    setAppearance,
    renderTrail,
  };
}

export function createSparkPool(parentContainer) {
  const container = new PIXI.Container();
  parentContainer.addChild(container);

  const pool = [];
  for (let i = 0; i < 72; i++) {
    const g = new PIXI.Graphics();
    g.poly([7, 0, 0, -1.6, -5, 0, 0, 1.6]).fill({ color: COLORS.bulletCore });
    g.visible = false;
    container.addChild(g);
    pool.push({
      gfx: g,
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.25,
    });
  }

  function spawnBurst(x, y, nx, ny, count = 10, color = COLORS.bulletCore, spreadRad = 1.15) {
    const baseAngle = Math.atan2(ny, nx);
    let spawned = 0;
    for (let i = 0; i < pool.length && spawned < count; i++) {
      const s = pool[i];
      if (!s.active) {
        const spread = (Math.random() - 0.5) * spreadRad;
        const angle = baseAngle + spread;
        const speed = 150 + Math.random() * 280;
        s.active = true;
        s.x = x;
        s.y = y;
        s.vx = Math.cos(angle) * speed;
        s.vy = Math.sin(angle) * speed;
        s.maxLife = 0.16 + Math.random() * 0.16;
        s.life = s.maxLife;
        s.gfx.clear();
        s.gfx.poly([7, 0, 0, -1.6, -5, 0, 0, 1.6]).fill({ color });
        s.gfx.position.set(x, y);
        s.gfx.rotation = angle;
        s.gfx.scale.set(0.8 + Math.random() * 0.6);
        s.gfx.alpha = 1;
        s.gfx.visible = true;
        spawned++;
      }
    }
  }

  function update(dt) {
    const damping = Math.exp(-9.5 * dt);
    for (let i = 0; i < pool.length; i++) {
      const s = pool[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.gfx.visible = false;
        continue;
      }
      s.vx *= damping;
      s.vy *= damping;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.gfx.position.set(s.x, s.y);
      s.gfx.alpha = s.life / s.maxLife;
    }
  }

  return {
    spawnBurst,
    update,
  };
}

export function createDustPool(parentContainer) {
  const container = new PIXI.Container();
  parentContainer.addChild(container);

  const pool = [];
  for (let i = 0; i < 24; i++) {
    const g = new PIXI.Graphics();
    g.poly([0, -3.5, 3.5, 0, 0, 3.5, -3.5, 0]).fill({ color: COLORS.wallEdge, alpha: 0.45 });
    g.visible = false;
    container.addChild(g);
    pool.push({
      gfx: g,
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.25,
    });
  }

  function spawn(x, y, vx, vy) {
    const slot = pool.find((d) => !d.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x + (Math.random() - 0.5) * 6;
    slot.y = y + (Math.random() - 0.5) * 6;
    slot.vx = vx * 0.15 + (Math.random() - 0.5) * 18;
    slot.vy = vy * 0.15 + (Math.random() - 0.5) * 18;
    slot.maxLife = 0.25;
    slot.life = 0.25;
    slot.gfx.position.set(slot.x, slot.y);
    slot.gfx.scale.set(1);
    slot.gfx.alpha = 0.45;
    slot.gfx.visible = true;
  }

  function update(dt) {
    for (let i = 0; i < pool.length; i++) {
      const d = pool[i];
      if (!d.active) continue;
      d.life -= dt;
      if (d.life <= 0) {
        d.active = false;
        d.gfx.visible = false;
        continue;
      }
      const t = d.life / d.maxLife;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.gfx.position.set(d.x, d.y);
      d.gfx.scale.set(t);
      d.gfx.alpha = 0.45 * t;
    }
  }

  return {
    spawn,
    update,
  };
}

export function createAimLaser(parentContainer) {
  const container = new PIXI.Container();
  const beamGfx = new PIXI.Graphics();
  const markerGfx = new PIXI.Graphics();

  markerGfx
    .poly([0, -6, 6, 0, 0, 6, -6, 0])
    .stroke({ width: 1.5, color: COLORS.laserSight, alpha: 0.95 });

  container.addChild(beamGfx);
  container.addChild(markerGfx);
  parentContainer.addChild(container);

  function drawDashedLine(gfx, x0, y0, x1, y1, dashLen, gapLen, width, color, alphaStart, alphaEnd) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const totalLen = Math.hypot(dx, dy);
    if (totalLen < 1) return;
    const ux = dx / totalLen;
    const uy = dy / totalLen;

    const step = dashLen + gapLen;
    if (!(step > 0) || !Number.isFinite(totalLen)) return;

    let dist = 0;
    let guard = 0;
    while (dist < totalLen && ++guard < 64) {
      const segEnd = Math.min(dist + dashLen, totalLen);
      const t = dist / totalLen;
      const a = alphaStart + (alphaEnd - alphaStart) * t;
      gfx
        .moveTo(x0 + ux * dist, y0 + uy * dist)
        .lineTo(x0 + ux * segEnd, y0 + uy * segEnd)
        .stroke({ width, color, alpha: a });
      dist += step;
    }
  }

  function update(visible, rayResult, elapsed) {
    container.visible = visible && !!rayResult;
    if (!container.visible) return;

    beamGfx.clear();

    const { startX, startY, hitX, hitY, wallX, wallY, reflectX, reflectY, hit2X, hit2Y, reflect2X, reflect2Y, jammed } = rayResult;

    if (jammed) {
      // Censor fog erases trajectory preview beyond a tiny stub
      const stubX = startX + Math.cos(Math.atan2(hitY - startY, hitX - startX)) * 28;
      const stubY = startY + Math.sin(Math.atan2(hitY - startY, hitX - startX)) * 28;
      drawDashedLine(beamGfx, startX, startY, stubX, stubY, 4, 6, 1.2, COLORS.tier3, 0.45, 0.05);
      markerGfx.visible = false;
      return;
    }
    markerGfx.visible = true;

    beamGfx
      .moveTo(startX, startY)
      .lineTo(hitX, hitY)
      .stroke({ width: 1.4, color: COLORS.laserPrimary, alpha: 0.42 });

    drawDashedLine(beamGfx, startX, startY, hitX, hitY, 6, 9, 1.4, COLORS.laserPrimary, 0.35, 0.65);

    markerGfx.position.set(wallX, wallY);
    markerGfx.rotation = elapsed * 3.2;

    if (Number.isFinite(hit2X) && Number.isFinite(hit2Y)) {
      drawDashedLine(beamGfx, hitX, hitY, hit2X, hit2Y, 7, 5, 1.5, COLORS.laserSight, 0.85, 0.35);
      if (Number.isFinite(reflect2X) && Number.isFinite(reflect2Y)) {
        const end2X = hit2X + reflect2X * 110;
        const end2Y = hit2Y + reflect2Y * 110;
        drawDashedLine(beamGfx, hit2X, hit2Y, end2X, end2Y, 5, 6, 1.2, COLORS.coreAccent, 0.6, 0.08);
      }
    } else {
      const previewLen = 140;
      const endX = hitX + reflectX * previewLen;
      const endY = hitY + reflectY * previewLen;
      drawDashedLine(beamGfx, hitX, hitY, endX, endY, 7, 5, 1.4, COLORS.laserSight, 0.85, 0.08);
    }
  }

  return {
    update,
  };
}

/**
 * Pooled Mutation FX & Secondary Projectile Layer (60 FPS capped pools)
 */
export function createMutationFxLayer(worldContainer) {
  const layer = new PIXI.Container();
  worldContainer.addChild(layer);

  const wireGfx = new PIXI.Graphics();
  const mineGfx = new PIXI.Graphics();
  const boltGfx = new PIXI.Graphics();
  const wellGfx = new PIXI.Graphics();
  const ringGfx = new PIXI.Graphics();
  const afterimageGfx = new PIXI.Graphics();
  const phantomGfx = new PIXI.Graphics();
  const shardGfx = new PIXI.Graphics();
  const echoGfx = new PIXI.Graphics();
  const orbitalGfx = new PIXI.Graphics();
  const lockBracketGfx = new PIXI.Graphics();

  layer.addChild(wellGfx);
  layer.addChild(wireGfx);
  layer.addChild(mineGfx);
  layer.addChild(afterimageGfx);
  layer.addChild(ringGfx);
  layer.addChild(boltGfx);
  layer.addChild(phantomGfx);
  layer.addChild(shardGfx);
  layer.addChild(echoGfx);
  layer.addChild(orbitalGfx);
  layer.addChild(lockBracketGfx);

  const wires = []; // max 4
  const phantoms = []; // max 12
  const phantomShards = []; // max 12 (Split Prism isolated shards)
  const mageOrbs = []; // max 10 (Prism-Mage hostile orbs)
  const shards = []; // max 18
  const mines = []; // max 10
  const echoSlashes = []; // max 4
  const novaRings = []; // max 6
  const bolts = [];
  const rings = [];
  const afterimages = [];
  const phantomCuts = [];
  let wellState = { active: false, x: 0, y: 0 };

  function spawnTetherWire(x1, y1, x2, y2) {
    if (wires.length >= 4) wires.shift();
    wires.push({ x1, y1, x2, y2, life: 2.5, maxLife: 2.5 });
  }

  function spawnPrismPhantom(x, y, angle, canShatter) {
    if (phantoms.length >= 12) phantoms.shift();
    const speed = 760;
    phantoms.push({
      isPrimary: false,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 5,
      bouncesLeft: 1,
      canShatter,
      life: 1.1,
    });
  }

  function spawnPhantomShard(x, y, angle, speed = 780) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(angle)) return;
    if (phantomShards.length >= 12) phantomShards.shift();
    phantomShards.push({
      isPrimary: false,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 5,
      bouncesLeft: 1,
      life: 1.4,
      maxLife: 1.4,
    });
  }

  function spawnMageOrb(x, y, angle, speed = 260, canSplit = true) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(angle)) return;
    if (mageOrbs.length >= 10) mageOrbs.shift();
    mageOrbs.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 7,
      bouncesLeft: 1,
      canSplit,
      life: 3.2,
      maxLife: 3.2,
    });
  }

  function spawnGlassShard(x, y, angle) {
    if (shards.length >= 18) shards.shift();
    const speed = 640;
    shards.push({
      isPrimary: false,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 4,
      life: 0.42,
      maxLife: 0.42,
    });
  }

  function spawnPhantomMine(x, y) {
    if (mines.length >= 10) mines.shift();
    mines.push({ x, y, life: 1.35, maxLife: 1.35, radius: 32, blastRadius: 58 });
  }

  function spawnStaticBolt(x1, y1, x2, y2) {
    const pts = [{ x: x1, y: y1 }];
    const segs = 4;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const jitter = (Math.random() - 0.5) * 18;
      pts.push({ x: x1 + dx * t + nx * jitter, y: y1 + dy * t + ny * jitter });
    }
    pts.push({ x: x2, y: y2 });
    bolts.push({ pts, life: 0.14, maxLife: 0.14 });
  }

  function spawnShockRing(x, y, maxR, color) {
    rings.push({ x, y, maxR, color, life: 0.28, maxLife: 0.28 });
  }

  function spawnBlinkAfterimages(x1, y1, x2, y2) {
    for (let i = 0; i < 3; i++) {
      const t = i / 3;
      afterimages.push({
        x: x1 + (x2 - x1) * t,
        y: y1 + (y2 - y1) * t,
        life: 0.26,
        maxLife: 0.26,
      });
    }
  }

  function showGravityWell(x, y) {
    wellState = { active: true, x, y };
  }

  function spawnEchoSlash(x, y, angle, hasRailwave = false) {
    if (echoSlashes.length >= 4) echoSlashes.shift();
    const speed = 620;
    echoSlashes.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      halfWidth: hasRailwave ? 74 : 55,
      canReflect: !!hasRailwave,
      bouncesLeft: hasRailwave ? 1 : 0,
      shatterAegis: !!hasRailwave,
      life: 0.40,
      maxLife: 0.40,
      hitIds: new Set(),
    });
  }

  function spawnNovaRing(x, y, radius = 62) {
    if (novaRings.length >= 6) novaRings.shift();
    novaRings.push({ x, y, radius, life: 0.28, maxLife: 0.28, didHit: false });
  }

  function spawnPhantomStepCut(x1, y1, x2, y2) {
    phantomCuts.push({ x1, y1, x2, y2, life: 0.28, maxLife: 0.28 });
  }

  function renderCrownOrbitals(orbitalsList, isSolar = false) {
    orbitalGfx.clear();
    const col = isSolar ? COLORS.coreAccent : 0x34D399;
    for (const o of orbitalsList) {
      const a = o.angle;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      orbitalGfx
        .poly([
          o.x + cos * 8, o.y + sin * 8,
          o.x - sin * 4, o.y + cos * 4,
          o.x - cos * 4, o.y - sin * 4,
          o.x + sin * 4, o.y - cos * 4,
        ])
        .fill({ color: col })
        .stroke({ width: 1, color: COLORS.playerArmor });
    }
  }

  function renderLockBracket(target, parryReady = false, tier = 1) {
    lockBracketGfx.clear();
    if (!target) return;
    const col = parryReady
      ? (tier >= 3 ? COLORS.tier3 : COLORS.coreAccent)
      : COLORS.playerArmor;
    const alpha = parryReady ? 0.96 : 0.55;
    const pad = (target.radius || 16) + 7;
    const len = 7;

    if (target.kind === 'prop') {
      lockBracketGfx
        .poly([target.x, target.y - pad, target.x + pad, target.y, target.x, target.y + pad, target.x - pad, target.y])
        .stroke({ width: parryReady ? 2 : 1.3, color: col, alpha });
      return;
    }

    const x0 = target.x - pad;
    const x1 = target.x + pad;
    const y0 = target.y - pad;
    const y1 = target.y + pad;

    lockBracketGfx
      .moveTo(x0, y0 + len).lineTo(x0, y0).lineTo(x0 + len, y0)
      .moveTo(x1 - len, y0).lineTo(x1, y0).lineTo(x1, y0 + len)
      .moveTo(x0, y1 - len).lineTo(x0, y1).lineTo(x0 + len, y1)
      .moveTo(x1 - len, y1).lineTo(x1, y1).lineTo(x1, y1 - len)
      .stroke({ width: parryReady ? 2.2 : 1.5, color: col, alpha });
  }

  function clearAll() {
    wires.length = 0;
    phantoms.length = 0;
    phantomShards.length = 0;
    mageOrbs.length = 0;
    shards.length = 0;
    mines.length = 0;
    echoSlashes.length = 0;
    novaRings.length = 0;
    bolts.length = 0;
    rings.length = 0;
    afterimages.length = 0;
    phantomCuts.length = 0;
    wellState.active = false;
    wireGfx.clear();
    mineGfx.clear();
    boltGfx.clear();
    wellGfx.clear();
    ringGfx.clear();
    afterimageGfx.clear();
    phantomGfx.clear();
    shardGfx.clear();
    echoGfx.clear();
    orbitalGfx.clear();
  }

  function render(dt, elapsed) {
    // Wires
    wireGfx.clear();
    for (let i = wires.length - 1; i >= 0; i--) {
      const w = wires[i];
      w.life -= dt;
      if (w.life <= 0) {
        wires.splice(i, 1);
        continue;
      }
      const alpha = w.life < 0.35 ? w.life / 0.35 : 1;
      wireGfx.moveTo(w.x1, w.y1).lineTo(w.x2, w.y2).stroke({ width: 4.5, color: 0x38BDF8, alpha: 0.55 * alpha });
      wireGfx.moveTo(w.x1, w.y1).lineTo(w.x2, w.y2).stroke({ width: 1.6, color: 0xF4F4F0, alpha: 0.95 * alpha });
      wireGfx.poly([w.x1, w.y1 - 4, w.x1 + 4, w.y1, w.x1, w.y1 + 4, w.x1 - 4, w.y1]).fill({ color: 0x38BDF8, alpha });
      wireGfx.poly([w.x2, w.y2 - 4, w.x2 + 4, w.y2, w.x2, w.y2 + 4, w.x2 - 4, w.y2]).fill({ color: 0x38BDF8, alpha });
    }

    // Mines
    mineGfx.clear();
    for (let i = 0; i < mines.length; i++) {
      const m = mines[i];
      const pulse = 1 + Math.sin(elapsed * 16 + i) * 0.2;
      const r = 6 * pulse;
      mineGfx
        .poly([m.x, m.y - r, m.x + r, m.y, m.x, m.y + r, m.x - r, m.y])
        .fill({ color: 0xFB7185, alpha: 0.85 })
        .stroke({ width: 1.2, color: 0xF4F4F0, alpha: 0.9 });
    }

    // Phantoms
    phantomGfx.clear();
    for (let i = 0; i < phantoms.length; i++) {
      const p = phantoms[i];
      const ang = Math.atan2(p.vy, p.vx);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const px = -sin;
      const py = cos;
      phantomGfx
        .poly([
          p.x + cos * 9, p.y + sin * 9,
          p.x - cos * 4 + px * 4, p.y - sin * 4 + py * 4,
          p.x - cos * 7, p.y - sin * 7,
          p.x - cos * 4 - px * 4, p.y - sin * 4 - py * 4,
        ])
        .fill({ color: 0xA78BFA, alpha: 0.82 })
        .stroke({ width: 1, color: 0xF4F4F0, alpha: 0.9 });
    }

    // Split Prism Phantom Shards
    for (let i = 0; i < phantomShards.length; i++) {
      const s = phantomShards[i];
      const ang = Math.atan2(s.vy, s.vx);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const px = -sin;
      const py = cos;
      const alpha = Math.max(0, Math.min(1, s.life / (s.maxLife || 1.4)));
      phantomGfx
        .poly([
          s.x + cos * 10, s.y + sin * 10,
          s.x - cos * 3 + px * 4.5, s.y - sin * 3 + py * 4.5,
          s.x - cos * 7, s.y - sin * 7,
          s.x - cos * 3 - px * 4.5, s.y - sin * 3 - py * 4.5,
        ])
        .fill({ color: 0x38BDF8, alpha: 0.9 * alpha })
        .stroke({ width: 1.1, color: COLORS.playerArmor, alpha: 0.95 * alpha });
    }

    // Prism-Mage Hostile Orbs
    for (let i = 0; i < mageOrbs.length; i++) {
      const o = mageOrbs[i];
      const alpha = Math.max(0.2, Math.min(1, o.life / (o.maxLife || 3.2)));
      phantomGfx
        .circle(o.x, o.y, o.radius)
        .fill({ color: 0x38BDF8, alpha: 0.85 * alpha })
        .stroke({ width: 1.8, color: COLORS.tier3, alpha: 0.95 * alpha });
    }

    // Glass Shards
    shardGfx.clear();
    for (let i = 0; i < shards.length; i++) {
      const s = shards[i];
      const ang = Math.atan2(s.vy, s.vx);
      const cos = Math.cos(ang);
      const sin = Math.sin(ang);
      const px = -sin;
      const py = cos;
      const alpha = s.life / s.maxLife;
      shardGfx
        .poly([
          s.x + cos * 8, s.y + sin * 8,
          s.x - cos * 3 + px * 2.5, s.y - sin * 3 + py * 2.5,
          s.x - cos * 3 - px * 2.5, s.y - sin * 3 - py * 2.5,
        ])
        .fill({ color: 0xE2E8F0, alpha });
    }

    // Static Arc Bolts
    boltGfx.clear();
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i];
      b.life -= dt;
      if (b.life <= 0) {
        bolts.splice(i, 1);
        continue;
      }
      const alpha = b.life / b.maxLife;
      boltGfx.moveTo(b.pts[0].x, b.pts[0].y);
      for (let j = 1; j < b.pts.length; j++) {
        boltGfx.lineTo(b.pts[j].x, b.pts[j].y);
      }
      boltGfx.stroke({ width: 2.2, color: 0xFACC15, alpha });
    }

    // Shock Rings
    ringGfx.clear();
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      const p = 1 - r.life / r.maxLife;
      ringGfx
        .circle(r.x, r.y, 16 + p * (r.maxR - 16))
        .stroke({ width: 2.5 * (1 - p) + 0.5, color: r.color, alpha: 1 - p });
    }

    // Blink Afterimages
    afterimageGfx.clear();
    for (let i = afterimages.length - 1; i >= 0; i--) {
      const a = afterimages[i];
      a.life -= dt;
      if (a.life <= 0) {
        afterimages.splice(i, 1);
        continue;
      }
      const alpha = (a.life / a.maxLife) * 0.65;
      afterimageGfx
        .poly([a.x, a.y - 13, a.x + 13, a.y, a.x, a.y + 13, a.x - 13, a.y])
        .stroke({ width: 1.8, color: 0x2DD4BF, alpha });
    }

    // Phantom Step Cuts
    for (let i = phantomCuts.length - 1; i >= 0; i--) {
      const c = phantomCuts[i];
      c.life -= dt;
      if (c.life <= 0) {
        phantomCuts.splice(i, 1);
        continue;
      }
      const alpha = c.life / c.maxLife;
      afterimageGfx
        .moveTo(c.x1, c.y1)
        .lineTo(c.x2, c.y2)
        .stroke({ width: 5 * alpha, color: 0x2DD4BF, alpha: 0.85 * alpha });
      afterimageGfx
        .moveTo(c.x1, c.y1)
        .lineTo(c.x2, c.y2)
        .stroke({ width: 1.8 * alpha, color: COLORS.playerArmor, alpha });
    }

    // Echo Slash Crescent Waves
    echoGfx.clear();
    for (const ew of echoSlashes) {
      const alpha = Math.min(1, ew.life / ew.maxLife);
      const col = ew.shatterAegis ? COLORS.coreAccent : 0xF472B6;
      const pts = [];
      const steps = 8;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const a = ew.angle + (t - 0.5) * 1.4;
        const r = ew.halfWidth * 0.9;
        pts.push(ew.x + Math.cos(a) * r, ew.y + Math.sin(a) * r);
      }
      for (let k = steps; k >= 0; k--) {
        const t = k / steps;
        const a = ew.angle + (t - 0.5) * 1.4;
        const r = ew.halfWidth * 0.65;
        pts.push(ew.x + Math.cos(a) * r, ew.y + Math.sin(a) * r);
      }
      echoGfx
        .poly(pts)
        .fill({ color: col, alpha: 0.72 * alpha })
        .stroke({ width: 1.4, color: COLORS.playerArmor, alpha: 0.9 * alpha });
    }

    // Glass Crystalline Nova Rings
    for (const nv of novaRings) {
      const p = 1 - nv.life / nv.maxLife;
      const r = nv.radius * (0.35 + p * 0.65);
      const oct = [];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        oct.push(nv.x + Math.cos(a) * r, nv.y + Math.sin(a) * r);
      }
      ringGfx
        .poly(oct)
        .stroke({ width: 2.6 * (1 - p) + 0.6, color: 0xFB7185, alpha: 0.9 * (1 - p) });
      ringGfx
        .poly(oct)
        .stroke({ width: 1.1, color: COLORS.playerArmor, alpha: 0.85 * (1 - p) });
    }

    // Gravity Well Ring
    wellGfx.clear();
    if (wellState.active) {
      const phase = (elapsed * 2.4) % 1;
      const r = 140 * (1 - phase * 0.65);
      wellGfx
        .circle(wellState.x, wellState.y, 140)
        .stroke({ width: 1, color: 0x818CF8, alpha: 0.28 });
      wellGfx
        .circle(wellState.x, wellState.y, r)
        .stroke({ width: 1.5, color: 0x818CF8, alpha: 0.5 * phase });
      wellState.active = false;
    }
  }

  function drawDebugHitboxes(hitboxGfx) {
    for (const w of wires) {
      hitboxGfx.moveTo(w.x1, w.y1).lineTo(w.x2, w.y2).stroke({ width: 2, color: 0x38BDF8, alpha: 0.85 });
    }
    for (const m of mines) {
      hitboxGfx.circle(m.x, m.y, m.radius).stroke({ width: 1, color: 0xFB7185, alpha: 0.7 });
      hitboxGfx.circle(m.x, m.y, m.blastRadius).stroke({ width: 1, color: 0xFB7185, alpha: 0.35 });
    }
    for (const ew of echoSlashes) {
      hitboxGfx.circle(ew.x, ew.y, ew.halfWidth).stroke({ width: 1.2, color: 0xF472B6, alpha: 0.75 });
    }
    for (const nv of novaRings) {
      hitboxGfx.circle(nv.x, nv.y, nv.radius).stroke({ width: 1.2, color: 0xFB7185, alpha: 0.75 });
    }
  }

  return {
    wires,
    phantoms,
    phantomShards,
    mageOrbs,
    shards,
    mines,
    phantomMines: mines,
    echoSlashes,
    novaRings,
    spawnTetherWire,
    spawnPrismPhantom,
    spawnPhantomShard,
    spawnMageOrb,
    spawnGlassShard,
    spawnPhantomMine,
    spawnEchoSlash,
    spawnNovaRing,
    spawnPhantomStepCut,
    renderCrownOrbitals,
    renderLockBracket,
    spawnStaticBolt,
    spawnArcLightning: spawnStaticBolt,
    spawnShockRing,
    spawnBlinkAfterimages,
    showGravityWell,
    clearAll,
    render,
    drawDebugHitboxes,
  };
}

export function createJoystickVisual(parentContainer) {
  const container = new PIXI.Container();
  const baseRing = new PIXI.Graphics();
  baseRing
    .circle(0, 0, INPUT_CONFIG.joystickMaxRadius)
    .fill({ color: COLORS.floorBase, alpha: 0.35 })
    .stroke({ width: 1.5, color: COLORS.wallEdge, alpha: 0.28 });

  const deadRing = new PIXI.Graphics();
  deadRing
    .circle(0, 0, INPUT_CONFIG.joystickDeadzone)
    .stroke({ width: 1, color: COLORS.wallEdge, alpha: 0.16 });

  const nub = new PIXI.Graphics();
  nub
    .circle(0, 0, 14)
    .fill({ color: COLORS.wallEdge, alpha: 0.32 })
    .stroke({ width: 1.5, color: COLORS.wallEdge, alpha: 0.75 });

  container.addChild(baseRing);
  container.addChild(deadRing);
  container.addChild(nub);
  container.alpha = 0;
  container.visible = false;
  parentContainer.addChild(container);

  function update(active, originX, originY, dx, dy, dt) {
    if (active) {
      container.visible = true;
      container.alpha = Math.min(1, container.alpha + dt * 16);
      container.position.set(originX, originY);
      nub.position.set(dx, dy);
    } else if (container.visible) {
      container.alpha = Math.max(0, container.alpha - dt * 12);
      if (container.alpha <= 0.01) {
        container.visible = false;
      }
    }
  }

  return {
    update,
  };
}

export function createCutFrameLayer(parentContainer) {
  const gfx = new PIXI.Graphics();
  gfx.visible = false;
  parentContainer.addChild(gfx);

  let timer = 0;
  let maxDur = 0.065;
  let targetX = ARENA_WIDTH * 0.5;
  let targetY = ARENA_HEIGHT * 0.5;
  let slashAngle = -Math.PI * 0.25;
  let cutStyle = 'slash';

  function trigger(x, y, angle = -Math.PI * 0.25, style = 'slash', duration = 0.065) {
    targetX = x;
    targetY = y;
    slashAngle = angle;
    cutStyle = style;
    maxDur = Math.max(0.03, duration);
    timer = maxDur;
    gfx.visible = true;
  }

  function update(dt) {
    if (timer <= 0) {
      if (gfx.visible) {
        gfx.clear();
        gfx.visible = false;
      }
      return;
    }
    timer = Math.max(0, timer - dt);
    const p = 1 - timer / maxDur;
    gfx.clear();

    const invertPhase = p < 0.45;
    const bgCol = invertPhase ? COLORS.playerArmor : 0x08090C;
    const lineCol = invertPhase ? 0x08090C : COLORS.playerArmor;
    const accentCol = cutStyle === 'execute' ? COLORS.tier3 : COLORS.coreAccent;

    // Subtle high-contrast vignette bars along edges
    gfx.rect(0, 0, ARENA_WIDTH, 18).fill({ color: bgCol, alpha: 0.85 });
    gfx.rect(0, ARENA_HEIGHT - 18, ARENA_WIDTH, 18).fill({ color: bgCol, alpha: 0.85 });
    gfx.rect(0, 0, ARENA_WIDTH, ARENA_HEIGHT).fill({ color: bgCol, alpha: invertPhase ? 0.18 : 0.12 });

    // 28 radial B&W manga speedlines stabbing inward toward (targetX, targetY)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2 + (i % 2) * 0.04;
      const innerR = 68 + (i % 3) * 28;
      const outerR = 620;
      const x0 = targetX + Math.cos(a) * outerR;
      const y0 = targetY + Math.sin(a) * outerR;
      const x1 = targetX + Math.cos(a) * innerR;
      const y1 = targetY + Math.sin(a) * innerR;
      gfx
        .moveTo(x0, y0)
        .lineTo(x1, y1)
        .stroke({ width: i % 4 === 0 ? 3.2 : 1.6, color: i % 3 === 0 ? accentCol : lineCol, alpha: 0.82 });
    }

    // 620px tapered diagonal ink slash through (targetX, targetY)
    const cos = Math.cos(slashAngle);
    const sin = Math.sin(slashAngle);
    const px = -sin;
    const py = cos;
    const halfLen = 310;
    const halfThick = (cutStyle === 'execute' ? 18 : 12) * (1 - p * 0.6);

    gfx
      .poly([
        targetX - cos * halfLen, targetY - sin * halfLen,
        targetX + px * halfThick, targetY + py * halfThick,
        targetX + cos * halfLen, targetY + sin * halfLen,
        targetX - px * halfThick, targetY - py * halfThick,
      ])
      .fill({ color: lineCol, alpha: 0.96 })
      .stroke({ width: 2, color: accentCol, alpha: 0.9 });

    if (timer <= 0) {
      gfx.clear();
      gfx.visible = false;
    }
  }

  function reset() {
    timer = 0;
    gfx.clear();
    gfx.visible = false;
  }

  return { trigger, update, reset };
}

export function createRoomTransitionLayer(parentContainer) {
  const gfx = new PIXI.Graphics();
  gfx.visible = false;
  parentContainer.addChild(gfx);

  let active = false;
  let timer = 0;
  let swapped = false;
  let swapCallback = null;

  function play(onSwap) {
    active = true;
    timer = 0;
    swapped = false;
    swapCallback = onSwap;
    gfx.visible = true;
  }

  function update(dt) {
    if (!active) return;
    timer += dt;
    gfx.clear();

    const half = 0.09; // 90ms in + 90ms out = 180ms total
    if (timer >= half && !swapped) {
      swapped = true;
      swapCallback?.();
      swapCallback = null;
    }

    if (timer >= half * 2) {
      active = false;
      gfx.clear();
      gfx.visible = false;
      return;
    }

    const inPhase = timer < half;
    const p = inPhase ? timer / half : 1 - (timer - half) / half;
    const skew = 115; // ~-12deg slant across 960 height

    for (let i = 0; i < 3; i++) {
      const yTop = i * (ARENA_HEIGHT / 3) - 4;
      const h = ARENA_HEIGHT / 3 + 8;
      const dir = i % 2 === 0 ? 1 : -1;
      const sweepW = (ARENA_WIDTH + skew * 2) * p;
      const xStart = dir > 0 ? -skew : ARENA_WIDTH + skew - sweepW;
      const xEnd = xStart + sweepW;

      gfx
        .poly([
          xStart, yTop,
          xEnd, yTop,
          xEnd - skew * 0.4, yTop + h,
          xStart - skew * 0.4, yTop + h,
        ])
        .fill({ color: 0x08090C, alpha: 0.98 });

      const leadX = dir > 0 ? xEnd : xStart;
      gfx
        .moveTo(leadX, yTop)
        .lineTo(leadX - skew * 0.4, yTop + h)
        .stroke({ width: 2.2, color: COLORS.playerArmor, alpha: 0.9 });
    }
  }

  function reset() {
    active = false;
    timer = 0;
    swapped = false;
    swapCallback = null;
    gfx.clear();
    gfx.visible = false;
  }

  return { play, update, reset };
}

export function createFloorChalkLayer(parentContainer) {
  const container = new PIXI.Container();
  container.visible = false;
  parentContainer.addChild(container);

  const hints = [
    { key: 'fire', pc: 'HOLD SPACE · AIM & FIRE', touch: 'DRAG RIGHT · AIM & FIRE', y: 642, alpha: 0.28, done: false },
    { key: 'parry', pc: 'TAP SPACE IN RING · PARRY', touch: 'TAP RIGHT IN RING · PARRY', y: 678, alpha: 0.28, done: false },
    { key: 'dash', pc: 'CTRL / O · PHASE DASH', touch: 'FLICK RIGHT · PHASE DASH', y: 714, alpha: 0.28, done: false },
  ];

  const style = new PIXI.TextStyle({
    fontFamily: '"Silkscreen", "IBM Plex Mono", monospace',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    fill: COLORS.playerArmor,
    align: 'center',
  });

  const nodes = hints.map((h) => {
    const t = new PIXI.Text({ text: h.pc, style });
    t.anchor.set(0.5);
    t.position.set(ARENA_WIDTH * 0.5, h.y);
    t.alpha = h.alpha;
    container.addChild(t);
    return t;
  });

  function setColor(hexColor) {
    style.fill = hexColor;
    for (const n of nodes) n.style = style;
  }

  function markAction(key) {
    const h = hints.find((x) => x.key === key);
    if (h) h.done = true;
  }

  function resetRun() {
    for (let i = 0; i < hints.length; i++) {
      hints[i].done = false;
      hints[i].alpha = 0.28;
      nodes[i].alpha = 0.28;
    }
  }

  function update(active, isTouch, dt) {
    container.visible = !!active;
    if (!active) return;
    for (let i = 0; i < hints.length; i++) {
      const h = hints[i];
      const n = nodes[i];
      const desired = isTouch ? h.touch : h.pc;
      if (n.text !== desired) n.text = desired;
      if (h.done && h.alpha > 0) {
        h.alpha = Math.max(0, h.alpha - dt * 2.8);
      }
      n.alpha = h.alpha;
      n.visible = h.alpha > 0.01;
    }
  }

  return { setColor, markAction, resetRun, update };
}

/**
 * Physical Ink Shards bursting from enemies & high Style Ranks.
 * Magnet-snap cleanly into the player on room clear.
 */
export function createInkShardsLayer(parentContainer) {
  const container = new PIXI.Container();
  const gfx = new PIXI.Graphics();
  container.addChild(gfx);
  parentContainer.addChild(container);

  const shards = []; // max 80

  function spawnBurst(x, y, count = 3, color = 0x38BDF8, valueEach = 1) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const n = Math.max(1, Math.min(18, Math.floor(count)));
    for (let i = 0; i < n; i++) {
      if (shards.length >= 80) shards.shift();
      const ang = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 145;
      shards.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        value: valueEach,
        color,
        magnet: false,
        life: 16,
      });
    }
  }

  function magnetAll() {
    for (let i = 0; i < shards.length; i++) {
      shards[i].magnet = true;
    }
  }

  function update(dt, playerX, playerY, elapsed, onCollect, magnetRadius = 92) {
    gfx.clear();
    if (shards.length === 0) return;

    for (let i = shards.length - 1; i >= 0; i--) {
      const s = shards[i];
      s.life -= dt;
      const dx = playerX - s.x;
      const dy = playerY - s.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (dist < magnetRadius) s.magnet = true;

      if (s.magnet) {
        const pull = 680;
        s.vx = (dx / dist) * pull;
        s.vy = (dy / dist) * pull;
      } else {
        const damp = Math.exp(-5.8 * dt);
        s.vx *= damp;
        s.vy *= damp;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.x = Math.max(ARENA_BOUNDS.minX + 12, Math.min(ARENA_BOUNDS.maxX - 12, s.x));
      s.y = Math.max(ARENA_BOUNDS.minY + 12, Math.min(ARENA_BOUNDS.maxY - 12, s.y));

      if (dist <= 22 || s.life <= 0) {
        if (dist <= 22 || s.magnet) {
          onCollect?.(s.value);
        }
        shards.splice(i, 1);
        continue;
      }

      const r = 8.5 + Math.sin(elapsed * 10 + i) * 1.2;
      gfx
        .circle(s.x, s.y, r + 4)
        .stroke({ width: 1.4, color: s.color, alpha: 0.42 });
      gfx
        .poly([s.x, s.y - r, s.x + r * 0.72, s.y, s.x, s.y + r, s.x - r * 0.72, s.y])
        .fill({ color: s.color, alpha: 0.98 })
        .stroke({ width: 1.5, color: COLORS.playerArmor, alpha: 0.98 });
    }
  }

  function clear() {
    shards.length = 0;
    gfx.clear();
  }

  return {
    spawnBurst,
    magnetAll,
    update,
    clear,
    getCount: () => shards.length,
    getPositions: () => shards.map((s) => ({ x: s.x, y: s.y })),
  };
}

/**
 * Physical top-wall branching chalk doorways (Mutation / Vault / Shrine / Market / Boss).
 */
export function createRoomDoorsLayer(parentContainer) {
  const container = new PIXI.Container();
  container.visible = false;
  const gfx = new PIXI.Graphics();
  const labelLayer = new PIXI.Container();
  container.addChild(gfx);
  container.addChild(labelLayer);
  parentContainer.addChild(container);

  let activeDoors = [];
  let textNodes = [];
  let openAnim = 0;

  const titleStyle = new PIXI.TextStyle({
    fontFamily: '"Silkscreen", "IBM Plex Mono", monospace',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    fill: COLORS.playerArmor,
    align: 'center',
  });
  const subStyle = new PIXI.TextStyle({
    fontFamily: '"IBM Plex Mono", monospace',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.8,
    fill: COLORS.coreAccent,
    align: 'center',
  });

  function clearTextNodes() {
    for (const n of textNodes) {
      n.removeFromParent();
      n.destroy();
    }
    textNodes = [];
  }

  function open(doors = []) {
    clearTextNodes();
    activeDoors = doors.map((d) => ({ ...d }));
    openAnim = 0;
    container.visible = activeDoors.length > 0;

    for (const d of activeDoors) {
      const t = new PIXI.Text({
        text: d.label,
        style: new PIXI.TextStyle({
          fontFamily: '"Silkscreen", "IBM Plex Mono", monospace',
          fontSize: 12,
          fontWeight: '700',
          letterSpacing: 1,
          fill: d.color || COLORS.playerArmor,
          align: 'center',
        }),
      });
      t.anchor.set(0.5);
      t.position.set(d.x, d.y + 42);
      labelLayer.addChild(t);
      textNodes.push(t);

      const s = new PIXI.Text({
        text: d.sub || 'DASH IN',
        style: new PIXI.TextStyle({
          fontFamily: '"IBM Plex Mono", monospace',
          fontSize: 9,
          fontWeight: '700',
          letterSpacing: 0.8,
          fill: COLORS.playerArmor,
          align: 'center',
        }),
      });
      s.alpha = 0.82;
      s.anchor.set(0.5);
      s.position.set(d.x, d.y + 57);
      labelLayer.addChild(s);
      textNodes.push(s);
    }
  }

  function update(dt, elapsed, playerX, playerY) {
    if (!container.visible || activeDoors.length === 0) return null;
    openAnim = Math.min(1, openAnim + dt * 5.2);
    gfx.clear();

    let enteredDoor = null;
    for (let i = 0; i < activeDoors.length; i++) {
      const d = activeDoors[i];
      const hw = (d.w * 0.5) * openAnim;
      const h = d.h;
      const pulse = 0.65 + 0.35 * Math.sin(elapsed * 7 + i * 1.4);
      const near = Math.abs(playerX - d.x) <= d.w * 0.55 && playerY <= d.y + 72;

      gfx
        .rect(d.x - hw, d.y - 8, hw * 2, h)
        .fill({ color: 0x050608, alpha: 0.96 })
        .stroke({ width: near ? 4.2 : 2.8, color: d.color, alpha: 0.95 });

      gfx
        .rect(d.x - hw - 5, d.y - 11, hw * 2 + 10, h + 6)
        .stroke({ width: 1.2, color: d.color, alpha: pulse * 0.55 });

      // Downward chalk chevron beacon
      const chevY = d.y + h + 28 + Math.sin(elapsed * 8 + i) * 3;
      gfx
        .moveTo(d.x - 10, chevY - 5)
        .lineTo(d.x, chevY + 4)
        .lineTo(d.x + 10, chevY - 5)
        .stroke({ width: 1.8, color: d.color, alpha: pulse * 0.78 });

      if (openAnim >= 0.45 && Math.abs(playerX - d.x) <= d.w * 0.48 && playerY <= d.y + 52) {
        enteredDoor = d;
      }
    }

    return enteredDoor;
  }

  function close() {
    clearTextNodes();
    activeDoors = [];
    container.visible = false;
    gfx.clear();
  }

  return {
    open,
    update,
    close,
    isOpen: () => container.visible && activeDoors.length > 0,
    getDoors: () => activeDoors,
  };
}

/**
 * Mid-Run Black Market (Rooms 4, 8, 14, 18): 3-4 chalk pedestals + shootable hanging reroll bell.
 */
export function createBlackMarketLayer(parentContainer) {
  const container = new PIXI.Container();
  container.visible = false;
  const gfx = new PIXI.Graphics();
  const labelLayer = new PIXI.Container();
  container.addChild(gfx);
  container.addChild(labelLayer);
  parentContainer.addChild(container);

  let offers = [];
  let textNodes = [];
  let brokerLine = 'STAND IN CIRCLE TO BUY · SHOOT BELL TO REROLL';
  let bell = { x: 270, y: 265, r: 22, rerollsLeft: 1, flash: 0 };
  let holdSlot = -1;
  let holdProgress = 0;

  function clearLabels() {
    for (const n of textNodes) {
      n.removeFromParent();
      n.destroy();
    }
    textNodes = [];
  }

  function makeText(text, x, y, size, color, alpha = 1) {
    const t = new PIXI.Text({
      text,
      style: new PIXI.TextStyle({
        fontFamily: '"Silkscreen", "IBM Plex Mono", monospace',
        fontSize: size,
        fontWeight: '700',
        fill: color,
        align: 'center',
        wordWrap: true,
        wordWrapWidth: 108,
      }),
    });
    t.anchor.set(0.5);
    t.position.set(x, y);
    t.alpha = alpha;
    labelLayer.addChild(t);
    textNodes.push(t);
    return t;
  }

  function rebuildLabels() {
    clearLabels();
    makeText('THE BROKER // BLACK MARKET', 270, 178, 15, COLORS.coreAccent, 0.96);
    makeText(brokerLine, 270, 206, 9, COLORS.playerArmor, 0.78);

    makeText(
      bell.rerollsLeft > 0 ? `REROLL BELL (${bell.rerollsLeft})` : 'BELL EMPTY',
      bell.x,
      bell.y + 38,
      9,
      bell.rerollsLeft > 0 ? COLORS.coreAccent : 0x666B7A,
      bell.rerollsLeft > 0 ? 0.92 : 0.45
    );

    for (const o of offers) {
      makeText(o.bought ? 'SOLD' : o.name, o.x, o.y - 54, 10, o.bought ? 0x666B7A : o.color, o.bought ? 0.55 : 0.98);
      if (!o.bought) {
        makeText(o.sub, o.x, o.y + 50, 8, COLORS.playerArmor, 0.8);
        makeText(`◆ ${o.cost}`, o.x, o.y + 68, 10, COLORS.coreAccent, 0.95);
      }
    }
  }

  function open(nextOffers, rerollsLeft = 1, line = null) {
    offers = nextOffers.map((o) => ({ ...o }));
    brokerLine = line || 'STAND IN CIRCLE TO BUY · SHOOT BELL TO REROLL';
    bell = { x: 270, y: 265, r: 22, rerollsLeft, flash: 0 };
    holdSlot = -1;
    holdProgress = 0;
    container.visible = true;
    rebuildLabels();
  }

  function setOffers(nextOffers, rerollsLeft) {
    offers = nextOffers.map((o) => ({ ...o }));
    bell.rerollsLeft = rerollsLeft;
    bell.flash = 0.25;
    holdSlot = -1;
    holdProgress = 0;
    rebuildLabels();
  }

  function markBought(slot) {
    const o = offers.find((it) => it.slot === slot);
    if (o) o.bought = true;
    holdSlot = -1;
    holdProgress = 0;
    rebuildLabels();
  }

  function update(dt, elapsed, playerX, playerY, inkShards, onBuy) {
    if (!container.visible) return;
    if (bell.flash > 0) bell.flash = Math.max(0, bell.flash - dt);
    gfx.clear();

    // Hanging Brass Bell
    const bellCol = bell.rerollsLeft > 0 ? (bell.flash > 0 ? COLORS.playerArmor : COLORS.coreAccent) : 0x3A3F4D;
    gfx
      .circle(bell.x, bell.y, bell.r)
      .fill({ color: 0x101218, alpha: 0.95 })
      .stroke({ width: bell.flash > 0 ? 3.5 : 2.2, color: bellCol });
    gfx
      .poly([bell.x - 8, bell.y + 8, bell.x - 5, bell.y - 7, bell.x + 5, bell.y - 7, bell.x + 8, bell.y + 8])
      .fill({ color: bellCol, alpha: 0.9 });

    let insideSlot = -1;
    for (const o of offers) {
      const canDebt = inkShards - o.cost >= -60;
      const affordable = inkShards >= o.cost;
      const dist = Math.hypot(playerX - o.x, playerY - o.y);
      const isInside = !o.bought && dist <= o.r + 14;
      if (isInside && canDebt) insideSlot = o.slot;

      const col = o.bought ? 0x323746 : (affordable ? o.color : (canDebt ? COLORS.tier3 : 0x555B6E));
      gfx
        .circle(o.x, o.y, o.r)
        .fill({ color: 0x0B0D12, alpha: 0.92 })
        .stroke({ width: isInside ? 3.2 : 2.0, color: col, alpha: o.bought ? 0.35 : 0.95 });

      if (!o.bought) {
        const pulseR = 14 + Math.sin(elapsed * 5 + o.slot) * 2.5;
        gfx
          .poly([o.x, o.y - pulseR, o.x + pulseR, o.y, o.x, o.y + pulseR, o.x - pulseR, o.y])
          .stroke({ width: 1.5, color: col, alpha: affordable ? 0.9 : 0.38 });
      }

      if (insideSlot === o.slot && holdSlot === o.slot && holdProgress > 0) {
        const endA = -Math.PI * 0.5 + holdProgress * Math.PI * 2;
        gfx
          .arc(o.x, o.y, o.r + 7, -Math.PI * 0.5, endA)
          .stroke({ width: 3.5, color: COLORS.coreAccent, alpha: 0.98 });
      }
    }

    if (insideSlot !== -1) {
      if (holdSlot !== insideSlot) {
        holdSlot = insideSlot;
        holdProgress = 0;
      } else {
        holdProgress += dt / 0.55;
        if (holdProgress >= 1) {
          const offer = offers.find((it) => it.slot === insideSlot);
          holdSlot = -1;
          holdProgress = 0;
          if (offer && !offer.bought) onBuy?.(offer);
        }
      }
    } else {
      holdSlot = -1;
      holdProgress = 0;
    }
  }

  function checkBellHit(bulletX, bulletY, bulletR = 8) {
    if (!container.visible || bell.rerollsLeft <= 0) return false;
    return Math.hypot(bulletX - bell.x, bulletY - bell.y) <= bell.r + bulletR;
  }

  function close() {
    clearLabels();
    offers = [];
    container.visible = false;
    gfx.clear();
  }

  return {
    open,
    setOffers,
    setBrokerLine: (line) => { brokerLine = line || 'STAND IN CIRCLE TO BUY · SHOOT BELL TO REROLL'; rebuildLabels(); },
    markBought,
    update,
    checkBellHit,
    close,
    isOpen: () => container.visible,
    getBell: () => bell,
  };
}

/**
 * THE BORROWED PULSE: Threshold Hands gripping the bottom edge of the arena + Tether Snap VFX
 */
export function createThresholdHandsLayer(parentContainer) {
  const gfx = new PIXI.Graphics();
  parentContainer.addChild(gfx);
  const tethers = [];
  let victoryProgress = 0;

  function triggerTetherSnap(x1, y1, x2, y2, color = COLORS.tier3, duration = 0.25) {
    tethers.push({ x1, y1, x2, y2, color, life: duration, maxLife: duration });
  }

  function drawHand(hx, hy, mirror, effectiveDrain, elapsed, isFingertipsOnly) {
    const tremor = effectiveDrain >= 11 ? Math.sin(elapsed * 38 + hx) * (effectiveDrain >= 76 ? 1.8 : 1.0) : 0;
    const x = hx + tremor;
    const y = hy + (effectiveDrain >= 76 ? Math.abs(Math.cos(elapsed * 26)) * 1.5 : 0);
    const dir = mirror ? -1 : 1;
    const alpha = effectiveDrain >= 76 ? (0.45 + 0.4 * Math.sin(elapsed * 22)) : 0.92;

    if (isFingertipsOnly) {
      for (let f = -1; f <= 1; f++) {
        gfx
          .poly([
            x + f * 7 - 2, y + 6,
            x + f * 7, y - 4,
            x + f * 7 + 3, y + 6,
          ])
          .fill({ color: COLORS.playerArmor, alpha });
      }
      return;
    }

    // Palm + 4 gripping fingers hooked over the bottom lip
    gfx
      .poly([
        x - 12 * dir, y + 14,
        x - 10 * dir, y - 2,
        x - 5 * dir, y - 8,
        x + 2 * dir, y - 9,
        x + 8 * dir, y - 7,
        x + 12 * dir, y - 2,
        x + 10 * dir, y + 14,
      ])
      .fill({ color: COLORS.playerArmor, alpha })
      .stroke({ width: 1.5, color: 0x08090C, alpha });

    // Finger separation notches
    for (const fx of [-4, 2, 7]) {
      gfx.moveTo(x + fx * dir, y - 8).lineTo(x + fx * dir, y + 2).stroke({ width: 1.2, color: 0x08090C, alpha: 0.9 });
    }

    // Drain 11-35+: fine black cross-hatch cracks across wrists
    if (effectiveDrain >= 11) {
      gfx
        .moveTo(x - 7 * dir, y + 5).lineTo(x + 6 * dir, y + 11)
        .moveTo(x + 5 * dir, y + 4).lineTo(x - 5 * dir, y + 12)
        .stroke({ width: 1.2, color: 0x08090C, alpha: 0.95 });
    }
  }

  function update(dt, showHands, drain, borrowEnabled, elapsed, victoryMode = 'none') {
    gfx.clear();

    // Update transient tether snaps (Shrine heal, Lethal Save, Pull Again)
    for (let i = tethers.length - 1; i >= 0; i--) {
      const t = tethers[i];
      t.life -= dt;
      if (t.life <= 0) {
        tethers.splice(i, 1);
        continue;
      }
      const a = Math.max(0, t.life / t.maxLife);
      gfx.moveTo(t.x1, t.y1).lineTo(t.x2, t.y2).stroke({ width: 2.2, color: t.color, alpha: a });
      gfx.moveTo(t.x1, t.y1).lineTo(t.x2, t.y2).stroke({ width: 1, color: COLORS.playerArmor, alpha: a * 0.85 });
    }

    if (!showHands) {
      victoryProgress = 0;
      return;
    }

    const eff = borrowEnabled ? Math.max(0, drain) : 0;
    let baseY = 944;
    if (victoryMode === 'release') {
      victoryProgress = Math.min(1, victoryProgress + dt * 0.55);
      baseY = 944 + victoryProgress * 28;
    } else if (victoryMode === 'climb') {
      victoryProgress = Math.min(1, victoryProgress + dt * 0.9);
      baseY = 944 - victoryProgress * 22;
    } else {
      victoryProgress = 0;
    }

    if (eff >= 76) {
      drawHand(225, baseY + 6, false, eff, elapsed, true);
      drawHand(315, baseY + 6, true, eff, elapsed, true);
    } else if (eff >= 36) {
      // Left hand broken into jagged halftone static; right hand still holds
      for (let s = 0; s < 5; s++) {
        gfx.rect(214 + s * 5, baseY + 4 + ((s % 2) * 3), 2.5, 4).fill({ color: COLORS.playerArmor, alpha: 0.32 });
      }
      drawHand(315, baseY, true, eff, elapsed, false);
    } else {
      drawHand(225, baseY, false, eff, elapsed, false);
      drawHand(315, baseY, true, eff, elapsed, false);
    }
  }

  return {
    triggerTetherSnap,
    update,
  };
}
