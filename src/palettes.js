export const PALETTES = {
  obsidian: {
    id: 'obsidian',
    name: 'OBSIDIAN INK',
    shortName: 'OBSIDIAN',
    unlockText: 'Unlocked by default',
    swatch: ['#08090C', '#F5B841', '#E63946'],
    canvas: {
      backdrop: 0x08090C,
      floorBase: 0x0E1015,
      wallOuter: 0x1E222E,
      wallBevel: 0x2B3142,
      tacticalGrid: 0x171B24,
      wallEdge: 0xE4E7F0,
      chalkInk: 0xF4F4F0,
      gridAlpha: 0.9,
      crossAlpha: 0.14,
      watermarkAlpha: 0.05,
    },
  },
  papercut: {
    id: 'papercut',
    name: 'PAPER CUT',
    shortName: 'PAPER',
    unlockText: 'Reach Room 5 in any run',
    swatch: ['#EAE6DC', '#B07D18', '#D62828'],
    canvas: {
      backdrop: 0xEAE6DC,
      floorBase: 0xEFECE4,
      wallOuter: 0xD2CBB9,
      wallBevel: 0xBDB5A2,
      tacticalGrid: 0xDDD6C7,
      wallEdge: 0x111215,
      chalkInk: 0x111215,
      gridAlpha: 0.9,
      crossAlpha: 0.22,
      watermarkAlpha: 0.08,
    },
  },
  acid: {
    id: 'acid',
    name: 'ACID PROOF',
    shortName: 'ACID',
    unlockText: 'Land a Manual Dash-Parry or 5-Parry Chain',
    swatch: ['#0A0C0B', '#CCFF00', '#FF2A5F'],
    canvas: {
      backdrop: 0x0A0C0B,
      floorBase: 0x0E1210,
      wallOuter: 0x1A221E,
      wallBevel: 0x27352E,
      tacticalGrid: 0x16201B,
      wallEdge: 0xE4F0EA,
      chalkInk: 0xCCFF00,
      gridAlpha: 0.9,
      crossAlpha: 0.16,
      watermarkAlpha: 0.06,
    },
  },
  gilded: {
    id: 'gilded',
    name: 'GILDED NOIR',
    shortName: 'GILDED',
    unlockText: 'Defeat The Arbiter',
    swatch: ['#060608', '#E5B95C', '#C85A32'],
    canvas: {
      backdrop: 0x060608,
      floorBase: 0x0C0B09,
      wallOuter: 0x1D1A15,
      wallBevel: 0x2D271E,
      tacticalGrid: 0x171410,
      wallEdge: 0xEFE9DC,
      chalkInk: 0xEFE9DC,
      gridAlpha: 0.9,
      crossAlpha: 0.15,
      watermarkAlpha: 0.06,
    },
  },
  monolith_gold: {
    id: 'monolith_gold',
    name: 'MONOLITH GOLD',
    shortName: 'MONOLITH',
    unlockText: 'Carve Crown Edition & clear R20',
    swatch: ['#070709', '#FFD166', '#F4F4F0'],
    canvas: {
      backdrop: 0x070709,
      floorBase: 0x100E0A,
      wallOuter: 0x241F14,
      wallBevel: 0x3D3422,
      tacticalGrid: 0x1B170F,
      wallEdge: 0xFFD166,
      chalkInk: 0xFFD166,
      gridAlpha: 0.92,
      crossAlpha: 0.18,
      watermarkAlpha: 0.07,
    },
  },
};

export const PALETTE_ORDER = ['obsidian', 'papercut', 'acid', 'gilded', 'monolith_gold'];

export function getPaletteDef(id) {
  return PALETTES[id] || PALETTES.obsidian;
}

export function applyPaletteToDocument(id) {
  const def = getPaletteDef(id);
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.palette = def.id;
  }
  return def;
}
