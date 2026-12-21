import { getTodayDateKey } from './rng.js';

const RECORDS_KEY = 'osc_records_v1';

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

  return {
    getRecords: () => records,
    recordRunStart,
    commitRun,
    clearRecords,
  };
}
