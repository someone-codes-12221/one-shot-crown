export const STYLE_RANKS = [
  { rank: 'C', min: 0, max: 99, mult: 1.00, decay: 0, colorToken: '--ink-muted' },
  { rank: 'B', min: 100, max: 219, mult: 1.10, decay: 8, colorToken: '--ink-bone' },
  { rank: 'A', min: 220, max: 359, mult: 1.25, decay: 14, colorToken: '--ink-cyan' },
  { rank: 'S', min: 360, max: 499, mult: 1.45, decay: 22, colorToken: '--ink-gold' },
  { rank: 'CROWN', min: 500, max: 650, mult: 1.75, decay: 32, colorToken: '--ink-crimson' },
];

export const STYLE_EVENTS = {
  parry: 42,
  bank_hit: 68,
  kill: 34,
  apex_kill: 55,
  trick_shot: 45,
  dash_parry: 115,
  hijack_counter: 110,
  boss_execute: 130,
};

const MAX_METER = 650;
const GRACE_DURATION = 1.4;

let meter = 0;
let graceTimer = 0;
let rankIndex = 0;
let peakRankIndex = 0;
let lastRankedUp = false;
let lastRankChanged = false;

function clampMeter(val) {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(MAX_METER, val));
}

function resolveRankIndex(m) {
  for (let i = STYLE_RANKS.length - 1; i >= 0; i--) {
    if (m >= STYLE_RANKS[i].min) return i;
  }
  return 0;
}

function computeProgress01(m, idx) {
  const def = STYLE_RANKS[idx] || STYLE_RANKS[0];
  const span = Math.max(1, def.max - def.min);
  return Math.max(0, Math.min(1, (m - def.min) / span));
}

export function getStyleSnapshot() {
  const def = STYLE_RANKS[rankIndex] || STYLE_RANKS[0];
  const peakDef = STYLE_RANKS[peakRankIndex] || STYLE_RANKS[0];
  return {
    rank: def.rank,
    rankIndex,
    meter: Math.round(meter),
    progress01: computeProgress01(meter, rankIndex),
    mult: def.mult,
    colorToken: def.colorToken,
    peakRank: peakDef.rank,
    peakRankIndex,
    rankedUp: lastRankedUp,
    rankChanged: lastRankChanged,
  };
}

export function resetStyleRank() {
  meter = 0;
  graceTimer = 0;
  rankIndex = 0;
  peakRankIndex = 0;
  lastRankedUp = false;
  lastRankChanged = false;
  return getStyleSnapshot();
}

export function addStyle(eventOrAmount, mult = 1.0) {
  const base = typeof eventOrAmount === 'string'
    ? (STYLE_EVENTS[eventOrAmount] || 0)
    : (Number.isFinite(eventOrAmount) ? eventOrAmount : 0);
  const amount = base * (Number.isFinite(mult) && mult > 0 ? mult : 1.0);

  if (amount <= 0) {
    lastRankedUp = false;
    lastRankChanged = false;
    return getStyleSnapshot();
  }

  const prevIdx = rankIndex;
  meter = clampMeter(meter + amount);
  graceTimer = GRACE_DURATION;
  rankIndex = resolveRankIndex(meter);
  if (rankIndex > peakRankIndex) {
    peakRankIndex = rankIndex;
  }
  lastRankedUp = rankIndex > prevIdx;
  lastRankChanged = rankIndex !== prevIdx;
  return getStyleSnapshot();
}

export function penalizeStyle(keepCurrentFloor = false) {
  const prevIdx = rankIndex;
  const targetIdx = keepCurrentFloor ? prevIdx : Math.max(0, prevIdx - 1);
  const targetFloor = STYLE_RANKS[targetIdx]?.min || 0;
  meter = clampMeter(targetFloor);
  graceTimer = 0;
  rankIndex = resolveRankIndex(meter);
  lastRankedUp = false;
  lastRankChanged = rankIndex !== prevIdx;
  return getStyleSnapshot();
}

export function warmStyleMeter(pct01 = 0) {
  const target = clampMeter((Number.isFinite(pct01) ? pct01 : 0) * 650);
  if (target > meter) {
    meter = target;
    rankIndex = resolveRankIndex(meter);
    if (rankIndex > peakRankIndex) peakRankIndex = rankIndex;
  }
  return getStyleSnapshot();
}

export function updateStyleRank(dt, isActive = false, decayMult = 1.0) {
  lastRankedUp = false;
  lastRankChanged = false;
  if (!isActive || !Number.isFinite(dt) || dt <= 0) {
    return getStyleSnapshot();
  }

  if (graceTimer > 0) {
    graceTimer = Math.max(0, graceTimer - dt);
    return getStyleSnapshot();
  }

  const def = STYLE_RANKS[rankIndex] || STYLE_RANKS[0];
  const safeDecayMult = Number.isFinite(decayMult) && decayMult >= 0 ? decayMult : 1.0;
  if (def.decay > 0 && meter > 0) {
    const prevIdx = rankIndex;
    meter = clampMeter(meter - def.decay * safeDecayMult * dt);
    rankIndex = resolveRankIndex(meter);
    lastRankChanged = rankIndex !== prevIdx;
  }

  return getStyleSnapshot();
}

export function setStyleRankDebug(target) {
  const key = String(target || '').trim().toUpperCase();
  const prevIdx = rankIndex;
  if (key === 'RESET') {
    return resetStyleRank();
  }
  if (key === 'MAX') {
    meter = MAX_METER;
  } else {
    const found = STYLE_RANKS.find((r) => r.rank === key);
    if (!found) return null;
    meter = found.min + (found.rank === 'CROWN' ? 50 : 20);
  }
  graceTimer = GRACE_DURATION;
  rankIndex = resolveRankIndex(meter);
  if (rankIndex > peakRankIndex) {
    peakRankIndex = rankIndex;
  }
  lastRankedUp = rankIndex > prevIdx;
  lastRankChanged = rankIndex !== prevIdx;
  return getStyleSnapshot();
}
