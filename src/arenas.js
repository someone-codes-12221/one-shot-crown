import { WALL_SEGMENTS } from './config.js';

/**
 * Ensures polygon vertices are counter-clockwise in screen coordinates (+X right, +Y down)
 * so that (-ty, tx) always points OUTWARD into the playable arena.
 */
function ensureCCW(pts) {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    sum += (b.x - a.x) * (b.y + a.y);
  }
  return sum < 0 ? [...pts].reverse() : pts;
}

export function buildPolygonSegments(pts, startId, extraProps = null) {
  const ccw = ensureCCW(pts);
  return ccw.map((a, idx) => {
    const b = ccw[(idx + 1) % ccw.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;
    return {
      id: startId + idx,
      isObstacle: true,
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
      ...(extraProps || {}),
    };
  });
}

export function makeDiamond(cx, cy, rx, ry) {
  return ensureCCW([
    { x: cx, y: cy - ry },
    { x: cx - rx, y: cy },
    { x: cx, y: cy + ry },
    { x: cx + rx, y: cy },
  ]);
}

const RAW_LAYOUTS = {
  open: [],

  // Two sleek 45-degree angled reflector slabs mounted along mid-left and mid-right margins
  side_deflectors: [
    ensureCCW([
      { x: 22, y: 390 },
      { x: 22, y: 570 },
      { x: 96, y: 496 },
      { x: 96, y: 464 },
    ]),
    ensureCCW([
      { x: 518, y: 570 },
      { x: 518, y: 390 },
      { x: 444, y: 464 },
      { x: 444, y: 496 },
    ]),
  ],

  // Two chamfered diamond bumpers at (175, 420) and (365, 420)
  twin_pillars: [
    makeDiamond(175, 420, 34, 42),
    makeDiamond(365, 420, 34, 42),
  ],

  // Horizontal angled chevron deflector in upper-middle third (270, 320)
  upper_split: [
    ensureCCW([
      { x: 270, y: 296 },
      { x: 186, y: 326 },
      { x: 198, y: 344 },
      { x: 270, y: 324 },
      { x: 342, y: 344 },
      { x: 354, y: 326 },
    ]),
  ],

  // Room 10 Boss Phase 1 (Open)
  arbiter_sanctum: [],

  // Room 10 Boss Phase 2: Two 45-degree mid-arena reflector slabs / mirror pillars
  arbiter_reflectors: [
    ensureCCW([
      { x: 88, y: 455 },
      { x: 136, y: 503 },
      { x: 120, y: 519 },
      { x: 72, y: 471 },
    ]),
    ensureCCW([
      { x: 452, y: 455 },
      { x: 468, y: 471 },
      { x: 420, y: 519 },
      { x: 404, y: 503 },
    ]),
  ],

  arbiter_mirror_pillars: [
    ensureCCW([
      { x: 94, y: 455 },
      { x: 142, y: 503 },
      { x: 126, y: 519 },
      { x: 78, y: 471 },
    ]),
    ensureCCW([
      { x: 446, y: 455 },
      { x: 462, y: 471 },
      { x: 414, y: 519 },
      { x: 398, y: 503 },
    ]),
  ],

  // Wide Cross footprint (4 corner blockouts)
  cross_vault: [
    ensureCCW([{ x: 22, y: 92 }, { x: 22, y: 245 }, { x: 145, y: 245 }, { x: 145, y: 92 }]),
    ensureCCW([{ x: 395, y: 92 }, { x: 395, y: 245 }, { x: 518, y: 245 }, { x: 518, y: 92 }]),
    ensureCCW([{ x: 22, y: 745 }, { x: 22, y: 936 }, { x: 145, y: 936 }, { x: 145, y: 745 }]),
    ensureCCW([{ x: 395, y: 745 }, { x: 395, y: 936 }, { x: 518, y: 936 }, { x: 518, y: 745 }]),
  ],

  // Tight asymmetric S-choke corridor
  choke_corridor: [
    ensureCCW([{ x: 22, y: 345 }, { x: 22, y: 415 }, { x: 220, y: 415 }, { x: 240, y: 380 }, { x: 220, y: 345 }]),
    ensureCCW([{ x: 300, y: 580 }, { x: 320, y: 615 }, { x: 518, y: 615 }, { x: 518, y: 545 }, { x: 320, y: 545 }]),
  ],

  // Offset L-bend bastions
  l_bend: [
    ensureCCW([{ x: 22, y: 220 }, { x: 22, y: 450 }, { x: 155, y: 450 }, { x: 155, y: 220 }]),
    ensureCCW([{ x: 385, y: 530 }, { x: 385, y: 740 }, { x: 518, y: 740 }, { x: 518, y: 530 }]),
  ],

  // Cut-out center pillars splitting the fight into 3 lanes
  split_pillars: [
    ensureCCW([{ x: 148, y: 395 }, { x: 148, y: 565 }, { x: 192, y: 565 }, { x: 192, y: 395 }]),
    ensureCCW([{ x: 348, y: 395 }, { x: 348, y: 565 }, { x: 392, y: 565 }, { x: 392, y: 395 }]),
  ],

  // Chamfered Cut (45-degree corner slices for diagonal bank shots)
  chamfered_cut: [
    ensureCCW([{ x: 22, y: 92 }, { x: 22, y: 185 }, { x: 115, y: 92 }]),
    ensureCCW([{ x: 518, y: 92 }, { x: 425, y: 92 }, { x: 518, y: 185 }]),
    ensureCCW([{ x: 22, y: 936 }, { x: 115, y: 936 }, { x: 22, y: 843 }]),
    ensureCCW([{ x: 518, y: 936 }, { x: 518, y: 843 }, { x: 425, y: 936 }]),
  ],

  // The Gutter (two ink-block bolsters jutting inward from left/right walls)
  the_gutter: [
    ensureCCW([{ x: 22, y: 425 }, { x: 22, y: 525 }, { x: 138, y: 505 }, { x: 138, y: 445 }]),
    ensureCCW([{ x: 518, y: 425 }, { x: 402, y: 445 }, { x: 402, y: 505 }, { x: 518, y: 525 }]),
  ],

  // The Octagon Press (wide 8-sided Act II arena)
  octagon_press: [
    ensureCCW([{ x: 22, y: 92 }, { x: 22, y: 205 }, { x: 135, y: 92 }]),
    ensureCCW([{ x: 518, y: 92 }, { x: 405, y: 92 }, { x: 518, y: 205 }]),
    ensureCCW([{ x: 22, y: 936 }, { x: 135, y: 936 }, { x: 22, y: 823 }]),
    ensureCCW([{ x: 518, y: 936 }, { x: 518, y: 823 }, { x: 405, y: 936 }]),
  ],
};

// Negative-space Void Cutouts: bullets & orbs fly over, enemies path around, Phase Dash crosses!
const VOID_ZONES = {
  cross_vault: [{ x: 228, y: 455, w: 84, h: 84 }],
  split_pillars: [{ x: 238, y: 448, w: 64, h: 64 }],
  l_bend: [{ x: 235, y: 445, w: 70, h: 70 }],
  choke_corridor: [{ x: 232, y: 465, w: 76, h: 48 }],
};

export const ARENA_LAYOUTS = {};
for (const [key, polys] of Object.entries(RAW_LAYOUTS)) {
  let segId = 100;
  const segments = [];
  for (const poly of polys) {
    const segs = buildPolygonSegments(poly, segId);
    segId += segs.length;
    segments.push(...segs);
  }
  ARENA_LAYOUTS[key] = {
    polygons: polys,
    segments,
    voids: VOID_ZONES[key] || [],
    allSegments: WALL_SEGMENTS.concat(segments),
  };
}

export function getArenaLayout(key) {
  return ARENA_LAYOUTS[key] || ARENA_LAYOUTS.open;
}

/**
 * Checks if a point is inside or within `pad` distance of any obstacle polygon.
 */
export function isPointBlockedByObstacles(x, y, layoutKey, pad = 28) {
  const layout = getArenaLayout(layoutKey);
  for (const poly of layout.polygons) {
    // Point-in-polygon raycast
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x;
      const yi = poly[i].y;
      const xj = poly[j].x;
      const yj = poly[j].y;
      const intersect =
        yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    if (inside) return true;
  }

  // Distance to obstacle segments
  const padSq = pad * pad;
  for (const seg of layout.segments) {
    const vx = x - seg.ax;
    const vy = y - seg.ay;
    const proj = Math.max(0, Math.min(seg.len, vx * seg.tx + vy * seg.ty));
    const cx = seg.ax + seg.tx * proj;
    const cy = seg.ay + seg.ty * proj;
    const dx = x - cx;
    const dy = y - cy;
    if (dx * dx + dy * dy < padSq) return true;
  }

  for (const v of layout.voids || []) {
    if (x >= v.x - pad && x <= v.x + v.w + pad && y >= v.y - pad && y <= v.y + v.h + pad) {
      return true;
    }
  }

  return false;
}

export const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export const ACT1_ROOMS = [
  {
    room: 1,
    roman: 'I',
    beat: 1,
    title: 'FIRST BLOOD',
    subtitle: 'R01 // FIRST BLOOD',
    layout: 'open',
    waves: [
      [{ type: 'HUSK', count: 4 }],
    ],
  },
  {
    room: 2,
    roman: 'II',
    beat: 1,
    title: 'IRON WALL',
    subtitle: 'R02 // IRON WALL',
    layout: 'chamfered_cut',
    waves: [
      [{ type: 'HUSK', count: 3 }, { type: 'BASTION', count: 2 }],
    ],
  },
  {
    room: 3,
    roman: 'III',
    beat: 1,
    title: 'SIGHTLINE',
    subtitle: 'R03 // SIGHTLINE',
    layout: 'choke_corridor',
    waves: [
      [{ type: 'HUSK', count: 3 }, { type: 'FENCER', count: 2 }],
    ],
  },
  {
    room: 4,
    roman: 'IV',
    beat: 2,
    title: 'CROSSFIRE',
    subtitle: 'R04 // CROSSFIRE',
    layout: 'split_pillars',
    gates: [{ id: 'gate_4', ax: 226, ay: 470, bx: 314, by: 470 }],
    prisms: [
      { id: 'prism_4a', cx: 145, cy: 360, r: 15 },
      { id: 'prism_4b', cx: 395, cy: 360, r: 15 },
    ],
    waves: [
      [{ type: 'FENCER', count: 2 }, { type: 'HUSK', count: 3 }, { type: 'BASTION', count: 1 }],
    ],
  },
  {
    room: 5,
    roman: 'V',
    beat: 2,
    title: 'SHATTERPOINT',
    subtitle: 'R05 // THE RAM',
    layout: 'side_deflectors',
    pillars: [
      { id: 'fp_5a', cx: 185, cy: 520, r: 24 },
      { id: 'fp_5b', cx: 355, cy: 520, r: 24 },
    ],
    kegs: [
      { id: 'keg_5a', cx: 270, cy: 420, r: 16 },
      { id: 'keg_5b', cx: 270, cy: 610, r: 16 },
    ],
    waves: [
      [{ type: 'CENSOR', count: 1 }, { type: 'FENCER', count: 2 }, { type: 'HUSK', count: 2 }],
    ],
  },
  {
    room: 6,
    roman: 'VI',
    beat: 2,
    title: 'RICOCHET',
    subtitle: 'R06 // RICOCHET',
    layout: 'l_bend',
    gates: [{ id: 'gate_6', ax: 226, ay: 420, bx: 314, by: 420 }],
    prisms: [
      { id: 'prism_6a', cx: 270, cy: 525, r: 15 },
    ],
    waves: [
      [{ type: 'LEECH', count: 2 }, { type: 'BASTION', count: 2 }, { type: 'HUSK', count: 2 }],
    ],
  },
  {
    room: 7,
    roman: 'VII',
    beat: 3,
    title: 'PINPOINT',
    subtitle: 'R07 // PINPOINT',
    layout: 'cross_vault',
    gates: [{ id: 'gate_7', ax: 226, ay: 450, bx: 314, by: 450 }],
    waves: [
      [{ type: 'BELL', count: 1 }, { type: 'FENCER', count: 2 }, { type: 'LEECH', count: 1 }],
      [{ type: 'HUSK', count: 4 }, { type: 'BASTION', count: 1 }],
    ],
  },
  {
    room: 8,
    roman: 'VIII',
    beat: 3,
    title: 'KILLBOX',
    subtitle: 'R08 // KILLBOX',
    layout: 'the_gutter',
    pillars: [
      { id: 'fp_8a', cx: 175, cy: 540, r: 24 },
      { id: 'fp_8b', cx: 365, cy: 540, r: 24 },
    ],
    kegs: [
      { id: 'keg_8a', cx: 155, cy: 360, r: 16 },
      { id: 'keg_8b', cx: 385, cy: 360, r: 16 },
    ],
    prisms: [
      { id: 'prism_8a', cx: 270, cy: 480, r: 15 },
    ],
    apexGuaranteed: 1,
    waves: [
      [{ type: 'CENSOR', count: 1 }, { type: 'FENCER', count: 2 }, { type: 'BASTION', count: 1 }],
      [{ type: 'BELL', count: 1 }, { type: 'LEECH', count: 1 }, { type: 'HUSK', count: 3 }],
    ],
  },
  {
    room: 9,
    roman: 'IX',
    beat: 3,
    title: 'ANTECHAMBER',
    subtitle: 'R09 // ANTECHAMBER',
    layout: 'twin_pillars',
    pillars: [
      { id: 'fp_9a', cx: 175, cy: 590, r: 24 },
      { id: 'fp_9b', cx: 365, cy: 590, r: 24 },
    ],
    kegs: [
      { id: 'keg_9a', cx: 270, cy: 490, r: 16 },
    ],
    waves: [
      [{ type: 'BASTION', count: 2 }, { type: 'FENCER', count: 2 }, { type: 'CENSOR', count: 1 }, { type: 'LEECH', count: 1 }],
      [{ type: 'BELL', count: 1 }, { type: 'HUSK', count: 4 }, { type: 'BASTION', count: 1 }],
    ],
  },
  {
    room: 10,
    roman: 'X',
    beat: 3,
    isBoss: true,
    title: 'THE ARBITER',
    subtitle: 'R10 // THE ARBITER',
    layout: 'arbiter_sanctum',
    waves: [],
  },
];

export const ACT2_ROOMS = [
  {
    room: 11,
    roman: 'XI',
    beat: 1,
    title: 'WARP BREACH',
    subtitle: 'R11 // WARP BREACH',
    layout: 'open',
    slits: [
      { id: 's11_l', pairId: 's11_r', x: 22, y: 460, nx: 1, ny: 0, len: 88 },
      { id: 's11_r', pairId: 's11_l', x: 518, y: 460, nx: -1, ny: 0, len: 88 },
    ],
    waves: [[{ type: 'SLIT_STALKER', count: 2 }, { type: 'HUSK', count: 2 }]],
  },
  {
    room: 12,
    roman: 'XII',
    beat: 1,
    title: 'FOLDED LANE',
    subtitle: 'R12 // FOLDED LANE',
    layout: 'open',
    slits: [
      { id: 's12_l', pairId: 's12_r', x: 22, y: 360, nx: 1, ny: 0, len: 88 },
      { id: 's12_r', pairId: 's12_l', x: 518, y: 580, nx: -1, ny: 0, len: 88 },
    ],
    prisms: [{ id: 'p12_a', cx: 270, cy: 470, r: 15 }],
    waves: [[{ type: 'THORN', count: 2 }, { type: 'MIRRORBACK', count: 1 }, { type: 'HUSK', count: 2 }]],
  },
  {
    room: 13,
    roman: 'XIII',
    beat: 1,
    title: 'SLIT CROSS',
    subtitle: 'R13 // SLIT CROSS',
    layout: 'upper_split',
    slits: [
      { id: 's13_l', pairId: 's13_r', x: 22, y: 480, nx: 1, ny: 0, len: 88 },
      { id: 's13_r', pairId: 's13_l', x: 518, y: 480, nx: -1, ny: 0, len: 88 },
    ],
    kegs: [{ id: 'k13_a', cx: 270, cy: 520, r: 16 }],
    waves: [[{ type: 'SLIT_STALKER', count: 2 }, { type: 'LODESTONE', count: 1 }, { type: 'HUSK', count: 2 }]],
  },
  {
    room: 14,
    roman: 'XIV',
    beat: 2,
    title: 'RIFT GATE',
    subtitle: 'R14 // RIFT GATE',
    layout: 'open',
    gates: [{ id: 'g14', ax: 226, ay: 470, bx: 314, by: 470 }],
    slits: [
      { id: 's14_l', pairId: 's14_r', x: 22, y: 390, nx: 1, ny: 0, len: 88 },
      { id: 's14_r', pairId: 's14_l', x: 518, y: 390, nx: -1, ny: 0, len: 88 },
    ],
    prisms: [
      { id: 'p14_a', cx: 150, cy: 520, r: 15 },
      { id: 'p14_b', cx: 390, cy: 520, r: 15 },
    ],
    waves: [[{ type: 'MIRRORBACK', count: 2 }, { type: 'PYRE_RUNNER', count: 2 }, { type: 'WEAVER', count: 1 }]],
  },
  {
    room: 15,
    roman: 'XV',
    beat: 2,
    title: 'STAMPEDE',
    subtitle: 'R15 // THE RAM II',
    layout: 'side_deflectors',
    pillars: [
      { id: 'fp15_a', cx: 185, cy: 510, r: 24 },
      { id: 'fp15_b', cx: 355, cy: 510, r: 24 },
    ],
    kegs: [
      { id: 'k15_a', cx: 270, cy: 390, r: 16 },
      { id: 'k15_b', cx: 270, cy: 610, r: 16 },
    ],
    slits: [
      { id: 's15_l', pairId: 's15_r', x: 22, y: 660, nx: 1, ny: 0, len: 84 },
      { id: 's15_r', pairId: 's15_l', x: 518, y: 310, nx: -1, ny: 0, len: 84 },
    ],
    waves: [[{ type: 'LODESTONE', count: 1 }, { type: 'THORN', count: 2 }, { type: 'PYRE_RUNNER', count: 2 }]],
  },
  {
    room: 16,
    roman: 'XVI',
    beat: 2,
    title: 'PRISM RIFT',
    subtitle: 'R16 // PRISM RIFT',
    layout: 'l_bend',
    slits: [
      { id: 's16_l', pairId: 's16_r', x: 22, y: 460, nx: 1, ny: 0, len: 88 },
      { id: 's16_r', pairId: 's16_l', x: 518, y: 460, nx: -1, ny: 0, len: 88 },
    ],
    prisms: [{ id: 'p16_a', cx: 270, cy: 500, r: 15 }],
    kegs: [{ id: 'k16_a', cx: 270, cy: 320, r: 16 }],
    waves: [[{ type: 'WEAVER', count: 2 }, { type: 'SLIT_STALKER', count: 2 }, { type: 'MIRRORBACK', count: 1 }]],
  },
  {
    room: 17,
    roman: 'XVII',
    beat: 3,
    title: 'CROSSWARP',
    subtitle: 'R17 // CROSSWARP',
    layout: 'upper_split',
    gates: [{ id: 'g17', ax: 226, ay: 440, bx: 314, by: 440 }],
    slits: [
      { id: 's17_l', pairId: 's17_r', x: 22, y: 320, nx: 1, ny: 0, len: 84 },
      { id: 's17_r', pairId: 's17_l', x: 518, y: 600, nx: -1, ny: 0, len: 84 },
    ],
    waves: [
      [{ type: 'SLIT_STALKER', count: 2 }, { type: 'FENCER', count: 1 }, { type: 'WEAVER', count: 1 }],
      [{ type: 'THORN', count: 2 }, { type: 'PYRE_RUNNER', count: 2 }],
    ],
  },
  {
    room: 18,
    roman: 'XVIII',
    beat: 3,
    title: 'OBSIDIAN KILN',
    subtitle: 'R18 // OBSIDIAN KILN',
    layout: 'cross_vault',
    pillars: [
      { id: 'fp18_a', cx: 175, cy: 540, r: 24 },
      { id: 'fp18_b', cx: 365, cy: 540, r: 24 },
    ],
    kegs: [
      { id: 'k18_a', cx: 155, cy: 360, r: 16 },
      { id: 'k18_b', cx: 385, cy: 360, r: 16 },
    ],
    prisms: [{ id: 'p18_a', cx: 270, cy: 480, r: 15 }],
    slits: [
      { id: 's18_l', pairId: 's18_r', x: 22, y: 470, nx: 1, ny: 0, len: 88 },
      { id: 's18_r', pairId: 's18_l', x: 518, y: 470, nx: -1, ny: 0, len: 88 },
    ],
    apexGuaranteed: 1,
    waves: [
      [{ type: 'LODESTONE', count: 1 }, { type: 'MIRRORBACK', count: 2 }, { type: 'BELL', count: 1 }],
      [{ type: 'SLIT_STALKER', count: 2 }, { type: 'PYRE_RUNNER', count: 2 }],
    ],
  },
  {
    room: 19,
    roman: 'XIX',
    beat: 3,
    title: 'WARDEN GATE',
    subtitle: 'R19 // WARDEN GATE',
    layout: 'octagon_press',
    pillars: [
      { id: 'fp19_a', cx: 175, cy: 590, r: 24 },
      { id: 'fp19_b', cx: 365, cy: 590, r: 24 },
    ],
    kegs: [{ id: 'k19_a', cx: 270, cy: 490, r: 16 }],
    slits: [
      { id: 's19_l', pairId: 's19_r', x: 22, y: 420, nx: 1, ny: 0, len: 88 },
      { id: 's19_r', pairId: 's19_l', x: 518, y: 420, nx: -1, ny: 0, len: 88 },
    ],
    waves: [
      [{ type: 'THORN', count: 2 }, { type: 'WEAVER', count: 2 }, { type: 'LODESTONE', count: 1 }],
      [{ type: 'SLIT_STALKER', count: 2 }, { type: 'PYRE_RUNNER', count: 2 }, { type: 'MIRRORBACK', count: 1 }],
    ],
  },
  {
    room: 20,
    roman: 'XX',
    beat: 3,
    isBoss: true,
    bossArchetype: 'rift_warden',
    title: 'THE RIFT WARDEN',
    subtitle: 'R20 // THE RIFT WARDEN',
    layout: 'arbiter_sanctum',
    slits: [
      { id: 's20_l', pairId: 's20_r', x: 22, y: 460, nx: 1, ny: 0, len: 96 },
      { id: 's20_r', pairId: 's20_l', x: 518, y: 460, nx: -1, ny: 0, len: 96 },
    ],
    prisms: [
      { id: 'p20_l', cx: 150, cy: 560, r: 15 },
      { id: 'p20_r', cx: 390, cy: 560, r: 15 },
    ],
    waves: [],
  },
];

export function getRoomDef(roomIdx, loopCount = 1) {
  const list = loopCount === 1 ? ACT1_ROOMS : (loopCount === 2 ? ACT2_ROOMS : ACT2_ROOMS);
  return list[roomIdx] || list[0];
}

export const ROOMS = [
  {
    room: 1,
    title: 'FIRST BLOOD',
    subtitle: 'ROOM 01 // OPEN ARENA',
    layout: 'open',
    waves: [
      [{ type: 'HUSK', count: 4 }],
    ],
  },
  {
    room: 2,
    title: 'BRONZE WALL',
    subtitle: 'ROOM 02 // SHIELD BREAK',
    layout: 'open',
    waves: [
      [{ type: 'HUSK', count: 3 }, { type: 'BASTION', count: 2 }],
    ],
  },
  {
    room: 3,
    title: 'RAIL LINE',
    subtitle: 'ROOM 03 // SNIPER COVER',
    layout: 'open',
    waves: [
      [{ type: 'HUSK', count: 3 }, { type: 'FENCER', count: 2 }],
    ],
  },
  {
    room: 4,
    title: 'RETURN VOLLEY',
    subtitle: 'ROOM 04 // OVERCHARGE GATE',
    layout: 'open',
    gates: [{ id: 'gate_4', ax: 226, ay: 470, bx: 314, by: 470 }],
    waves: [
      [{ type: 'AEGIS', count: 2 }, { type: 'VEX', count: 2 }, { type: 'DART', count: 2 }],
    ],
  },
  {
    room: 5,
    title: 'ELITE // CROSSFIRE',
    subtitle: 'ROOM 05 // FRACTURE PILLARS',
    layout: 'side_deflectors',
    pillars: [
      { id: 'fp_5a', cx: 185, cy: 560, r: 24 },
      { id: 'fp_5b', cx: 355, cy: 560, r: 24 },
    ],
    kegs: [
      { id: 'keg_5a', cx: 270, cy: 480, r: 16 },
    ],
    waves: [
      [{ type: 'AEGIS', count: 2 }, { type: 'RONIN', count: 1 }, { type: 'VEX', count: 1 }],
      [{ type: 'DART', count: 4 }, { type: 'LANCE', count: 2 }],
    ],
  },
  {
    room: 6,
    title: 'TWIN MONOLITHS',
    subtitle: 'ROOM 06 // OVERCHARGE GATE',
    layout: 'twin_pillars',
    gates: [{ id: 'gate_6', ax: 226, ay: 420, bx: 314, by: 420 }],
    prisms: [
      { id: 'prism_6a', cx: 270, cy: 525, r: 15 },
    ],
    waves: [
      [{ type: 'DART', count: 3 }, { type: 'AEGIS', count: 2 }, { type: 'LANCE', count: 2 }, { type: 'VEX', count: 1 }],
    ],
  },
  {
    room: 7,
    title: 'BANK SHOT',
    subtitle: 'ROOM 07 // FRACTURE PILLARS',
    layout: 'upper_split',
    pillars: [
      { id: 'fp_7a', cx: 155, cy: 520, r: 24 },
      { id: 'fp_7b', cx: 385, cy: 520, r: 24 },
    ],
    waves: [
      [{ type: 'LANCE', count: 3 }, { type: 'AEGIS', count: 2 }],
      [{ type: 'DART', count: 4 }, { type: 'VEX', count: 2 }],
    ],
  },
  {
    room: 8,
    title: 'RICOCHET GAUNTLET',
    subtitle: 'ROOM 08 // OVERCHARGE GATE',
    layout: 'side_deflectors',
    gates: [{ id: 'gate_8', ax: 226, ay: 370, bx: 314, by: 370 }],
    kegs: [
      { id: 'keg_8a', cx: 155, cy: 490, r: 16 },
      { id: 'keg_8b', cx: 385, cy: 490, r: 16 },
    ],
    waves: [
      [{ type: 'VEX', count: 3 }, { type: 'RONIN', count: 1 }, { type: 'DART', count: 2 }],
      [{ type: 'AEGIS', count: 2 }, { type: 'LANCE', count: 2 }, { type: 'DART', count: 2 }],
    ],
  },
  {
    room: 9,
    title: 'PRE-BOSS CRUCIBLE',
    subtitle: 'ROOM 09 // FRACTURE CRUCIBLE',
    layout: 'twin_pillars',
    pillars: [
      { id: 'fp_9a', cx: 175, cy: 590, r: 24 },
      { id: 'fp_9b', cx: 365, cy: 590, r: 24 },
    ],
    waves: [
      [{ type: 'AEGIS', count: 2 }, { type: 'LANCE', count: 2 }, { type: 'VEX', count: 2 }],
      [{ type: 'DART', count: 5 }, { type: 'AEGIS', count: 2 }, { type: 'VEX', count: 1 }],
    ],
  },
  {
    room: 10,
    isBoss: true,
    title: 'THE ARBITER',
    subtitle: 'ROOM 10 // CROWN GUARDIAN',
    layout: 'arbiter_sanctum',
    waves: [],
  },
];
