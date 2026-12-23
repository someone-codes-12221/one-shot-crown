/**
 * Peglin-Style Branching Act Map Generator (Midnight Zine Edition)
 * 10 rows per Act: R01 (start) -> R02..R08 (branching paths) -> R09 (Black Market) -> R10 (Boss)
 */

export const MAP_NODE_META = {
  mutation: {
    id: 'mutation',
    label: 'SKIRMISH',
    sub: 'COMBAT + DRAFT',
    color: '#38BDF8',
    icon: '◆',
  },
  vault: {
    id: 'vault',
    label: 'VAULT',
    sub: '2× SHARDS + UPGRADE',
    color: '#E63946',
    icon: '▲',
  },
  shrine: {
    id: 'shrine',
    label: 'SHRINE',
    sub: '+1 HP / CLEANSE',
    color: '#F4F4F0',
    icon: '✚',
  },
  market: {
    id: 'market',
    label: 'MARKET',
    sub: 'SPEND INK SHARDS',
    color: '#F5B841',
    icon: '◈',
  },
  boss: {
    id: 'boss',
    label: 'BOSS',
    sub: 'ACT FINALE',
    color: '#E63946',
    icon: '♛',
  },
};

export function generateActMap(loopCount = 1, rngNext = Math.random) {
  const rows = [];
  const laneCounts = [1, 2, 3, 3, 3, 3, 3, 2, 1, 1]; // R01..R10

  for (let r = 0; r < 10; r++) {
    const roomNum = r + 1;
    const count = laneCounts[r];
    const rowNodes = [];

    for (let c = 0; c < count; c++) {
      let type = 'mutation';
      if (roomNum === 1) {
        type = 'mutation';
      } else if (roomNum === 9) {
        type = 'market';
      } else if (roomNum === 10) {
        type = 'boss';
      } else {
        const roll = rngNext();
        if (roomNum >= 5 && roll < 0.24) {
          type = 'shrine';
        } else if (roll < 0.56) {
          type = 'vault';
        } else {
          type = 'mutation';
        }
      }

      // Ensure variety on 2+ node rows (no identical all-vault/all-shrine rows)
      if (count >= 2 && c === count - 1 && rowNodes.every((n) => n.type === type)) {
        type = type === 'mutation' ? 'vault' : 'mutation';
      }

      const xPct = count === 1 ? 50 : count === 2 ? (c === 0 ? 30 : 70) : (c === 0 ? 20 : c === 1 ? 50 : 80);
      rowNodes.push({
        id: `L${loopCount}_R${roomNum}_C${c}`,
        row: r,
        col: c,
        roomNum,
        xPct,
        type,
        nextIds: [],
      });
    }
    rows.push(rowNodes);
  }

  // Connect adjacent rows cleanly (every node has >=1 outgoing edge, every next node has >=1 incoming edge)
  for (let r = 0; r < 9; r++) {
    const curr = rows[r];
    const next = rows[r + 1];
    const incoming = new Set();

    for (let i = 0; i < curr.length; i++) {
      const node = curr[i];
      if (next.length === 1) {
        node.nextIds.push(next[0].id);
        incoming.add(0);
      } else if (curr.length === 1) {
        for (let j = 0; j < next.length; j++) {
          node.nextIds.push(next[j].id);
          incoming.add(j);
        }
      } else {
        // Map normalized column index to nearest columns in next row
        const norm = curr.length === 1 ? 0.5 : i / (curr.length - 1);
        const targetIdx = Math.round(norm * (next.length - 1));
        node.nextIds.push(next[targetIdx].id);
        incoming.add(targetIdx);
        // Optional branch to neighbor
        const neighbor = targetIdx + (rngNext() < 0.5 ? -1 : 1);
        if (neighbor >= 0 && neighbor < next.length && rngNext() < 0.65) {
          if (!node.nextIds.includes(next[neighbor].id)) {
            node.nextIds.push(next[neighbor].id);
            incoming.add(neighbor);
          }
        }
      }
    }

    // Guarantee every node in next row is reachable
    for (let j = 0; j < next.length; j++) {
      if (!incoming.has(j)) {
        const nearestPrev = Math.min(curr.length - 1, Math.round((j / Math.max(1, next.length - 1)) * (curr.length - 1)));
        curr[nearestPrev].nextIds.push(next[j].id);
      }
    }
  }

  const startNode = rows[0][0];
  return {
    loopCount,
    rows,
    currentNodeId: startNode.id,
    visitedIds: [startNode.id],
    getNodeById(id) {
      for (const row of rows) {
        for (const n of row) {
          if (n.id === id) return n;
        }
      }
      return null;
    },
    getReachableNextNodes() {
      const cur = this.getNodeById(this.currentNodeId);
      if (!cur) return [];
      return cur.nextIds.map((id) => this.getNodeById(id)).filter(Boolean);
    },
    selectNode(id) {
      const node = this.getNodeById(id);
      if (!node) return null;
      this.currentNodeId = node.id;
      if (!this.visitedIds.includes(node.id)) this.visitedIds.push(node.id);
      return node;
    },
  };
}
