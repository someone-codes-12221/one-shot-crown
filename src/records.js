import { getTodayDateKey } from './rng.js';

const RECORDS_KEY = 'osc_records_v1';
const UNLOCKS_KEY = 'osc_unlocks_v1';

function createDefaultUnlocks() {
  return {
    crowns: { iron: true, twin: false, heavy: false, glass: false },
    decrees: { haste: false, scarcity: false, fragility: false, volatility: false, sovereign: false },
  };
}

function createDefaultRecords() {
  return {
    bestScore: 0,
    bestRoom: 0,
    bestLoop: 1,
    bestParryChain: 0,
    fastestBossClearSec: null,
    totalRuns: 0,
    bossClears: 0,
    daily: {
      dateKey: getTodayDateKey(),
      bestScore: 0,
      bestRoom: 0,
    },
  };
}

export function createRecordsManager() {
  let records = load();
  let unlocks = loadUnlocks();

  function loadUnlocks() {
    const def = createDefaultUnlocks();
    try {
      const raw = localStorage.getItem(UNLOCKS_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        crowns: {
          iron: true,
          twin: !!(parsed.crowns && parsed.crowns.twin),
          heavy: !!(parsed.crowns && parsed.crowns.heavy),
          glass: !!(parsed.crowns && parsed.crowns.glass),
        },
        decrees: {
          haste: !!(parsed.decrees && parsed.decrees.haste),
          scarcity: !!(parsed.decrees && parsed.decrees.scarcity),
          fragility: !!(parsed.decrees && parsed.decrees.fragility),
          volatility: !!(parsed.decrees && parsed.decrees.volatility),
          sovereign: !!(parsed.decrees && parsed.decrees.sovereign),
        },
      };
    } catch {
      return def;
    }
  }

  function saveUnlocks() {
    try {
      localStorage.setItem(UNLOCKS_KEY, JSON.stringify(unlocks));
    } catch {
      // Safe fallback in restricted WebViews
    }
  }

  function load() {
    const def = createDefaultRecords();
    try {
      const raw = localStorage.getItem(RECORDS_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      const today = getTodayDateKey();
      const daily = parsed.daily && parsed.daily.dateKey === today
        ? {
            dateKey: today,
            bestScore: Number(parsed.daily.bestScore) || 0,
            bestRoom: Number(parsed.daily.bestRoom) || 0,
          }
        : { dateKey: today, bestScore: 0, bestRoom: 0 };

      return {
        bestScore: Number(parsed.bestScore) || 0,
        bestRoom: Number(parsed.bestRoom) || 0,
        bestLoop: Number(parsed.bestLoop) || 1,
        bestParryChain: Number(parsed.bestParryChain) || 0,
        fastestBossClearSec: typeof parsed.fastestBossClearSec === 'number' ? parsed.fastestBossClearSec : null,
        totalRuns: Number(parsed.totalRuns) || 0,
        bossClears: Number(parsed.bossClears) || 0,
        daily,
      };
    } catch {
      return def;
    }
  }

  function save() {
    try {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
    } catch {
      // Safe fallback in private browsing / restricted WebViews
    }
  }

  function recordRunStart() {
    records.totalRuns += 1;
    save();
  }

  function commitRun({ score, continuousRoom, loopCount, bestChain, isDaily, bossClearTimeSec = null }) {
    const today = getTodayDateKey();
    if (records.daily.dateKey !== today) {
      records.daily = { dateKey: today, bestScore: 0, bestRoom: 0 };
    }

    const newBests = {
      score: false,
      room: false,
      chain: false,
      bossTime: false,
      dailyScore: false,
    };

    if (score > records.bestScore) {
      records.bestScore = score;
      newBests.score = true;
    }
    if (continuousRoom > records.bestRoom) {
      records.bestRoom = continuousRoom;
      newBests.room = true;
    }
    if (loopCount > records.bestLoop) {
      records.bestLoop = loopCount;
    }
    if (bestChain > records.bestParryChain) {
      records.bestParryChain = bestChain;
      newBests.chain = true;
    }
    if (bossClearTimeSec !== null) {
      records.bossClears += 1;
      if (records.fastestBossClearSec === null || bossClearTimeSec < records.fastestBossClearSec) {
        records.fastestBossClearSec = bossClearTimeSec;
        newBests.bossTime = true;
      }
    }
    if (isDaily) {
      if (score > records.daily.bestScore) {
        records.daily.bestScore = score;
        newBests.dailyScore = true;
      }
      if (continuousRoom > records.daily.bestRoom) {
        records.daily.bestRoom = continuousRoom;
      }
    }

    save();
    return newBests;
  }

  function clearRecords() {
    records = createDefaultRecords();
    save();
  }

  function isCrownUnlocked(id) {
    if (id === 'iron') return true;
    return !!(unlocks.crowns && unlocks.crowns[id]);
  }

  function isDecreeUnlocked(id) {
    return !!(unlocks.decrees && unlocks.decrees[id]);
  }

  function checkAndGrantUnlocks(event = {}) {
    const granted = [];
    if (event.roomCleared >= 5) {
      if (!unlocks.crowns.twin) {
        unlocks.crowns.twin = true;
        granted.push({ type: 'crown', id: 'twin', label: 'TWIN CROWN' });
      }
      if (!unlocks.decrees.haste) {
        unlocks.decrees.haste = true;
        granted.push({ type: 'decree', id: 'haste', label: 'DECREE OF HASTE' });
      }
      if (!unlocks.decrees.scarcity) {
        unlocks.decrees.scarcity = true;
        granted.push({ type: 'decree', id: 'scarcity', label: 'DECREE OF SCARCITY' });
      }
      if (!unlocks.decrees.fragility) {
        unlocks.decrees.fragility = true;
        granted.push({ type: 'decree', id: 'fragility', label: 'DECREE OF FRAGILITY' });
      }
    }
    if ((event.parryChain || 0) >= 6) {
      if (!unlocks.crowns.heavy) {
        unlocks.crowns.heavy = true;
        granted.push({ type: 'crown', id: 'heavy', label: 'HEAVY CROWN' });
      }
    }
    if (event.bossCleared) {
      if (!unlocks.crowns.glass) {
        unlocks.crowns.glass = true;
        granted.push({ type: 'crown', id: 'glass', label: 'GLASS CROWN' });
      }
      if (!unlocks.decrees.volatility) {
        unlocks.decrees.volatility = true;
        granted.push({ type: 'decree', id: 'volatility', label: 'DECREE OF VOLATILITY' });
      }
      if (!unlocks.decrees.sovereign) {
        unlocks.decrees.sovereign = true;
        granted.push({ type: 'decree', id: 'sovereign', label: 'DECREE OF THE SOVEREIGN' });
      }
    }
    if (granted.length > 0) saveUnlocks();
    return granted;
  }

  function unlockAll() {
    unlocks = {
      crowns: { iron: true, twin: true, heavy: true, glass: true },
      decrees: { haste: true, scarcity: true, fragility: true, volatility: true, sovereign: true },
    };
    saveUnlocks();
  }

  function lockAll() {
    unlocks = createDefaultUnlocks();
    saveUnlocks();
  }

  return {
    getRecords: () => records,
    getUnlocks: () => unlocks,
    isCrownUnlocked,
    isDecreeUnlocked,
    checkAndGrantUnlocks,
    unlockAll,
    lockAll,
    recordRunStart,
    commitRun,
    clearRecords,
  };
}
