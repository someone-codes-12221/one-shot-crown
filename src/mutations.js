import { COLORS, TIER_CONFIG, BULLET_CONFIG } from './config.js';
import { ENEMY_TYPES } from './enemies.js';

export const MUTATIONS = [
  {
    id: 'tether_wire',
    name: 'TETHER WIRE',
    rarity: 'RARE',
    hookTag: 'ON BOUNCE',
    color: '#38BDF8',
    desc: 'Connects consecutive primary bounces with a 2.5s razor laser that slices enemies.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#38BDF8" stroke-width="2"><line x1="4" y1="20" x2="20" y2="4"/><rect x="2" y="18" width="4" height="4" fill="#F4F4F0"/><rect x="18" y="2" width="4" height="4" fill="#F4F4F0"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.prevBouncePt = null;
      },
      onReset(ctx) {
        ctx.mutState.prevBouncePt = null;
      },
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        const pt = { x: ctx.bouncePoint.x, y: ctx.bouncePoint.y };
        if (ctx.mutState.prevBouncePt) {
          const prev = ctx.mutState.prevBouncePt;
          if (Math.hypot(pt.x - prev.x, pt.y - prev.y) > 16) {
            ctx.mutationFx.spawnTetherWire(prev.x, prev.y, pt.x, pt.y);
          }
        }
        ctx.mutState.prevBouncePt = pt;
      },
    },
  },
  {
    id: 'prism_split',
    name: 'PRISM SPLIT',
    rarity: 'RARE',
    hookTag: 'ON BOUNCE',
    color: '#A78BFA',
    desc: 'Every 3rd primary bounce spawns 2 violet phantom bullets at ±45°.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#A78BFA" stroke-width="2"><polygon points="12,3 21,19 3,19"/><line x1="12" y1="10" x2="20" y2="6"/><line x1="12" y1="10" x2="4" y2="6"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.prismCount = 0;
      },
      onReset(ctx) {
        ctx.mutState.prismCount = 0;
      },
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        ctx.mutState.prismCount = (ctx.mutState.prismCount || 0) + 1;
        if (ctx.mutState.prismCount % 3 === 0) {
          const baseAngle = Math.atan2(ctx.bullet.vy, ctx.bullet.vx);
          const canShatter = ctx.bullet.tier >= 2;
          ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseAngle + Math.PI / 4, canShatter);
          ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseAngle - Math.PI / 4, canShatter);
          ctx.audio.playPrismSplit();
        }
      },
    },
  },
  {
    id: 'snowball',
    name: 'SNOWBALL',
    rarity: 'COMMON',
    hookTag: 'ON KILL',
    color: '#F4F4F0',
    desc: 'Each kill grows bullet scale & radius +18% (up to 2.4x) for the current room.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F4F4F0" stroke-width="2"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3" fill="#F4F4F0"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.bulletCtrl.resetRoomModifiers();
      },
      onReset(ctx) {
        ctx.bulletCtrl.resetRoomModifiers();
      },
      onKill(ctx) {
        ctx.bulletCtrl.addSnowballStack();
        ctx.pushBulletOutOfWalls();
      },
    },
  },
  {
    id: 'blink_swap',
    name: 'BLINK-SWAP',
    rarity: 'RARE',
    hookTag: 'ON PARRY',
    color: '#2DD4BF',
    desc: 'Whiffing a parry >110px from the bullet teleports you to it (3.0s cooldown).',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#2DD4BF" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/><circle cx="5" cy="12" r="2" fill="#2DD4BF"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.blinkCd = 0;
      },
      onReset(ctx) {
        ctx.mutState.blinkCd = 0;
      },
      onTick(ctx) {
        if (ctx.mutState.blinkCd > 0) {
          ctx.mutState.blinkCd = Math.max(0, ctx.mutState.blinkCd - ctx.dt);
        }
      },
      onParry(ctx) {
        if (ctx.parrySuccess || !ctx.bullet?.active || ctx.bullet.capturedBy) return;
        if ((ctx.mutState.blinkCd || 0) > 0) return;
        const dist = Math.hypot(ctx.bullet.x - ctx.player.x, ctx.bullet.y - ctx.player.y);
        if (dist <= 110) return;

        const oldX = ctx.player.x;
        const oldY = ctx.player.y;
        ctx.teleportPlayerSafe(ctx.bullet.x, ctx.bullet.y);
        ctx.mutationFx.spawnBlinkAfterimages(oldX, oldY, ctx.player.x, ctx.player.y);
        ctx.player.invulnTimer = Math.max(ctx.player.invulnTimer, 0.25);
        ctx.mutState.blinkCd = 3.0;
        ctx.audio.playBlinkSwap();
      },
    },
  },
  {
    id: 'static_arc',
    name: 'STATIC ARC',
    rarity: 'COMMON',
    hookTag: 'ON TICK',
    color: '#FACC15',
    desc: 'Tier 2/3 bullet zaps up to 2 enemies within 72px every 0.20s (stuns, 2nd zap kills).',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#FACC15" stroke-width="2"><polyline points="13 2 4 14 12 14 11 22 20 10 12 10 13 2"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.zapTimer = 0;
      },
      onReset(ctx) {
        ctx.mutState.zapTimer = 0;
      },
      onTick(ctx) {
        if (!ctx.bullet?.active || ctx.bullet.capturedBy || ctx.bullet.tier < 2) return;
        ctx.mutState.zapTimer = (ctx.mutState.zapTimer || 0) + ctx.dt;
        if (ctx.mutState.zapTimer < 0.20) return;
        ctx.mutState.zapTimer = 0;

        let zapped = 0;
        for (let i = 0; i < ctx.enemies.length && zapped < 2; i++) {
          const e = ctx.enemies[i];
          if (!e.alive || e.spawningTimer > 0) continue;
          const dist = Math.hypot(e.x - ctx.bullet.x, e.y - ctx.bullet.y);
          if (dist <= 72 + e.radius) {
            zapped++;
            e.zapHits = (e.zapHits || 0) + 1;
            ctx.mutationFx.spawnStaticBolt(ctx.bullet.x, ctx.bullet.y, e.x, e.y);
            ctx.audio.playTetherZap();
            if (e.zapHits >= 2) {
              ctx.killEnemy(e, false);
            } else {
              e.stunTimer = 0.35;
            }
          }
        }
      },
    },
  },
  {
    id: 'ricochet_amp',
    name: 'RICOCHET AMP',
    rarity: 'COMMON',
    hookTag: 'ON BOUNCE',
    color: '#F5B841',
    desc: 'Every 4th bounce on a Tier 1 bullet overcharges it to Tier 2 Gold.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F5B841" stroke-width="2"><polyline points="4 17 10 7 15 15 20 6"/><circle cx="20" cy="6" r="2" fill="#F5B841"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.ampBounces = 0;
      },
      onReset(ctx) {
        ctx.mutState.ampBounces = 0;
      },
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary || ctx.bullet.hostileToPlayer || ctx.bullet.tier !== 1) return;
        ctx.mutState.ampBounces = (ctx.mutState.ampBounces || 0) + 1;
        if (ctx.mutState.ampBounces >= 4) {
          ctx.mutState.ampBounces = 0;
          ctx.bulletCtrl.upgradeTier(2);
          ctx.sparks.spawnBurst(ctx.bullet.x, ctx.bullet.y, 0, -1, 14, COLORS.tier2, Math.PI * 2);
          ctx.audio.playParry(2, 1);
        }
      },
    },
  },
  {
    id: 'gravity_well',
    name: 'GRAVITY WELL',
    rarity: 'COMMON',
    hookTag: 'ON YANK',
    color: '#818CF8',
    desc: 'Magnetic Yank pulls enemies within 140px smoothly toward the bullet.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#818CF8" stroke-width="2"><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="4"/></svg>',
    hooks: {
      onYank(ctx) {
        if (!ctx.bullet?.active || ctx.bullet.capturedBy) return;
        ctx.mutationFx.showGravityWell(ctx.bullet.x, ctx.bullet.y);
        const pullR = 140;
        const pullForce = 210;
        for (let i = 0; i < ctx.enemies.length; i++) {
          const e = ctx.enemies[i];
          if (!e.alive || e.spawningTimer > 0) continue;
          const dx = ctx.bullet.x - e.x;
          const dy = ctx.bullet.y - e.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 4 && dist <= pullR) {
            const mass = ENEMY_TYPES[e.type]?.mass || 1.5;
            const step = (pullForce / mass) * ctx.dt;
            e.x += (dx / dist) * step;
            e.y += (dy / dist) * step;
          }
        }
      },
    },
  },
  {
    id: 'overclocked_ring',
    name: 'OVERCLOCKED RING',
    rarity: 'COMMON',
    hookTag: 'ON PARRY',
    color: '#F4F4F0',
    desc: 'Widens Parry ring +25% and blasts a 145px knockback shockwave on parry.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F4F4F0" stroke-width="2"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5" stroke-dasharray="2 2"/></svg>',
    hooks: {
      onParry(ctx) {
        if (!ctx.parrySuccess) return;
        const r = 145;
        ctx.mutationFx.spawnShockRing(ctx.player.x, ctx.player.y, r, COLORS.playerArmor);
        for (let i = 0; i < ctx.enemies.length; i++) {
          const e = ctx.enemies[i];
          if (!e.alive || e.spawningTimer > 0) continue;
          const dx = e.x - ctx.player.x;
          const dy = e.y - ctx.player.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist <= r) {
            e.x += (dx / dist) * 58;
            e.y += (dy / dist) * 58;
            if (e.type === 'LANCE' && (e.aiState === 'track' || e.aiState === 'lock')) {
              e.aiState = 'cooldown';
              e.aiTimer = 1.4;
              e.beamActive = false;
            }
          }
        }
      },
    },
  },
  {
    id: 'glass_shard',
    name: 'GLASS SHARD',
    rarity: 'COMMON',
    hookTag: 'ON KILL',
    color: '#E2E8F0',
    desc: 'Kills burst 3 lethal kinetic splinters along the bullet path.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#E2E8F0" stroke-width="2"><polygon points="5,19 14,5 19,10"/><line x1="12" y1="12" x2="21" y2="3"/></svg>',
    hooks: {
      onKill(ctx) {
        if (!ctx.enemy) return;
        const vx = ctx.bullet?.active ? ctx.bullet.vx : 0;
        const vy = ctx.bullet?.active ? ctx.bullet.vy : -1;
        const baseAngle = Math.atan2(vy, vx);
        const offsets = [-0.61, 0, 0.61]; // +/- 35 deg
        for (const off of offsets) {
          ctx.mutationFx.spawnGlassShard(ctx.enemy.x, ctx.enemy.y, baseAngle + off);
        }
      },
    },
  },
  {
    id: 'phantom_trail',
    name: 'PHANTOM TRAIL',
    rarity: 'RARE',
    hookTag: 'ON TICK',
    color: '#FB7185',
    desc: 'Tier 3 bullet drops volatile crimson mines every 85px traveled.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#FB7185" stroke-width="2"><polygon points="12,3 21,12 12,21 3,12"/><circle cx="12" cy="12" r="2.5" fill="#FB7185"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.trailDist = 0;
        ctx.mutState.lastMinePos = null;
      },
      onReset(ctx) {
        ctx.mutState.trailDist = 0;
        ctx.mutState.lastMinePos = null;
      },
      onTick(ctx) {
        if (!ctx.bullet?.active || ctx.bullet.capturedBy || ctx.bullet.tier < 3) {
          ctx.mutState.lastMinePos = null;
          return;
        }
        if (!ctx.mutState.lastMinePos) {
          ctx.mutState.lastMinePos = { x: ctx.bullet.x, y: ctx.bullet.y };
          return;
        }
        const dx = ctx.bullet.x - ctx.mutState.lastMinePos.x;
        const dy = ctx.bullet.y - ctx.mutState.lastMinePos.y;
        if (Math.hypot(dx, dy) >= 85) {
          ctx.mutState.lastMinePos = { x: ctx.bullet.x, y: ctx.bullet.y };
          ctx.mutationFx.spawnPhantomMine(ctx.bullet.x, ctx.bullet.y);
        }
      },
    },
  },
  {
    id: 'siphon_edge',
    name: 'SIPHON EDGE',
    rarity: 'RARE',
    hookTag: 'ON PARRY',
    color: '#4ADE80',
    desc: 'Every 5th consecutive parry without taking damage restores +1 Heart.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#4ADE80" stroke-width="2"><polygon points="12,4 20,12 12,20 4,12" fill="rgba(74,222,128,0.22)"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
    hooks: {
      onReset(ctx) {
        ctx.mutState.siphonCount = 0;
      },
      onParry(ctx) {
        if (!ctx.parrySuccess) return;
        ctx.mutState.siphonCount = (ctx.mutState.siphonCount || 0) + 1;
        if (ctx.mutState.siphonCount >= 5) {
          ctx.mutState.siphonCount = 0;
          if (ctx.player.crownId === 'glass') {
            ctx.addScore?.(500);
          } else if (ctx.player.hp < ctx.player.maxHp) {
            ctx.player.hp = Math.min(ctx.player.maxHp, ctx.player.hp + 1);
          }
          ctx.mutationFx.spawnShockRing(ctx.player.x, ctx.player.y, 76, 0x4ADE80);
          ctx.audio.playHeal();
        }
      },
    },
  },
  {
    id: 'cursed_crown',
    name: 'CURSED CROWN',
    rarity: 'CURSED',
    hookTag: 'ON FIRE',
    color: '#E63946',
    desc: 'Shots ignite straight into Tier 3 Crimson (1240 px/s). Maximum lethality, zero safety net.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#E63946" stroke-width="2"><polygon points="3,18 5,7 10,12 12,5 14,12 19,7 21,18"/></svg>',
    hooks: {
      onFire(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        ctx.bulletCtrl.upgradeTier(3);
        ctx.bullet.parryGraceTimer = 0.26;
        ctx.sparks.spawnBurst(
          ctx.bullet.x,
          ctx.bullet.y,
          Math.cos(ctx.player.aimAngle),
          Math.sin(ctx.player.aimAngle),
          14,
          COLORS.tier3,
          1.4
        );
      },
    },
  },
];

export const OVERDRIVE_BOOSTS = [
  {
    id: '__od_vitality',
    name: 'OVERDRIVE VITALITY',
    rarity: 'RARE',
    hookTag: 'OVERDRIVE',
    color: '#4ADE80',
    desc: '+1 Max Heart and restore full Vessel Integrity immediately.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#4ADE80" stroke-width="2"><polygon points="12,4 20,12 12,20 4,12"/></svg>',
  },
  {
    id: '__od_thrust',
    name: 'OVERDRIVE THRUST',
    rarity: 'COMMON',
    hookTag: 'OVERDRIVE',
    color: '#38BDF8',
    desc: '+12% Movement Speed permanently for this Endless run.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#38BDF8" stroke-width="2"><polyline points="5 12 12 5 19 12"/><polyline points="5 19 12 12 19 19"/></svg>',
  },
  {
    id: '__od_edge',
    name: 'OVERDRIVE EDGE',
    rarity: 'RARE',
    hookTag: 'OVERDRIVE',
    color: '#F5B841',
    desc: '+15% Parry Ring Catch Radius and +2500 Bonus Score.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F5B841" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="#F5B841"/></svg>',
  },
];

export const MUTATION_BY_ID = Object.fromEntries(MUTATIONS.map((m) => [m.id, m]));

export function createMutationManager(hookBus) {
  const ownedIds = [];
  const mutState = {};

  function hasMutation(id) {
    return ownedIds.includes(id);
  }

  function grantMutation(id) {
    const mut = MUTATION_BY_ID[id];
    if (!mut || hasMutation(id)) return false;
    ownedIds.push(id);
    hookBus.registerMutationHooks(mut);
    return true;
  }

  function removeMutation(id) {
    const idx = ownedIds.indexOf(id);
    if (idx === -1) return false;
    ownedIds.splice(idx, 1);
    hookBus.unregisterMutationHooks(id);
    return true;
  }

  function clearAll() {
    ownedIds.length = 0;
    for (const k of Object.keys(mutState)) {
      delete mutState[k];
    }
    hookBus.clearAllMutationHooks();
  }

  function getOwnedList() {
    return ownedIds.map((id) => MUTATION_BY_ID[id]).filter(Boolean);
  }

  function getStatusBadge(id, bullet) {
    if (id === 'siphon_edge') {
      return `${mutState.siphonCount || 0}/5`;
    }
    if (id === 'snowball') {
      return `${(bullet?.radiusScale || 1).toFixed(1)}x`;
    }
    if (id === 'blink_swap') {
      const cd = mutState.blinkCd || 0;
      return cd > 0 ? `${cd.toFixed(1)}s` : 'READY';
    }
    if (id === 'overclocked_ring') return '+25%';
    if (id === 'cursed_crown') return 'T3';
    return 'ACTV';
  }

  function rollDraftCards(roomNum, rngNext = Math.random, maxCards = 3) {
    const pool = MUTATIONS.filter((m) => !hasMutation(m.id));
    if (pool.length === 0) {
      return OVERDRIVE_BOOSTS.slice(0, maxCards);
    }

    const picked = [];
    const available = pool.slice();

    // Room 5 (Elite): guarantee at least 1 RARE if available
    if (roomNum === 5) {
      const rares = available.filter((m) => m.rarity === 'RARE');
      if (rares.length > 0) {
        const chosen = rares[Math.floor(rngNext() * rares.length)];
        picked.push(chosen);
        available.splice(available.indexOf(chosen), 1);
      }
    }

    while (picked.length < maxCards && available.length > 0) {
      // Cursed cards can appear from Room 2 onward at ~18% slot chance
      const allowCursed = roomNum >= 2;
      const nonCursed = available.filter((m) => m.rarity !== 'CURSED');
      const cursed = available.filter((m) => m.rarity === 'CURSED');

      let candidatePool = nonCursed.length > 0 ? nonCursed : available;
      if (allowCursed && cursed.length > 0 && rngNext() < 0.18) {
        candidatePool = cursed;
      }

      const chosen = candidatePool[Math.floor(rngNext() * candidatePool.length)];
      picked.push(chosen);
      available.splice(available.indexOf(chosen), 1);
    }

    return picked;
  }

  return {
    mutState,
    hasMutation,
    grantMutation,
    removeMutation,
    clearAll,
    getOwnedList,
    getStatusBadge,
    rollDraftCards,
  };
}
