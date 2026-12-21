/**
 * Deterministic Mulberry32 Seeded PRNG + RunRNG switcher
 */
export function getTodayDateKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRunRNG() {
  let isDaily = false;
  let dateKey = getTodayDateKey();
  let prng = Math.random;

  function setMode(dailyMode) {
    isDaily = !!dailyMode;
    dateKey = getTodayDateKey();
    if (isDaily) {
      prng = mulberry32(hashString(`ONE_SHOT_CROWN_${dateKey}`));
    } else {
      prng = Math.random;
    }
  }

  function next() {
    return prng();
  }

  return {
    setMode,
    next,
    isDaily: () => isDaily,
    getDateKey: () => dateKey,
  };
}
