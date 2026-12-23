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
        const lv = ctx.getLevel?.('prism_split') || 1;
        const every = lv >= 2 ? 2 : 3;
        ctx.mutState.prismCount = (ctx.mutState.prismCount || 0) + 1;
        if (ctx.mutState.prismCount % every === 0) {
          const baseAngle = Math.atan2(ctx.bullet.vy, ctx.bullet.vx);
          const canShatter = ctx.bullet.tier >= 2 || lv >= 3;
          ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseAngle + Math.PI / 4, canShatter);
          ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseAngle - Math.PI / 4, canShatter);
          if (lv >= 3) {
            ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseAngle, true);
          }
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
        const hasPhantomStep = ctx.hasSynergy?.('phantom_step');
        ctx.mutState.blinkCd = hasPhantomStep ? 1.9 : 3.0;
        if (hasPhantomStep) {
          ctx.resetDashCooldown?.();
          ctx.mutationFx.spawnPhantomStepCut(oldX, oldY, ctx.player.x, ctx.player.y);
          ctx.sliceEnemiesAlongSegment?.(oldX, oldY, ctx.player.x, ctx.player.y, 18);
        }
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
        ctx.mutState.prevArcPt = null;
      },
      onReset(ctx) {
        ctx.mutState.zapTimer = 0;
        ctx.mutState.prevArcPt = null;
      },
      onBounce(ctx) {
        const lv = ctx.getLevel?.('static_arc') || 1;
        if (lv < 3 || !ctx.bullet?.isPrimary) return;
        const pt = { x: ctx.bouncePoint.x, y: ctx.bouncePoint.y };
        if (ctx.mutState.prevArcPt) {
          const prev = ctx.mutState.prevArcPt;
          if (Math.hypot(pt.x - prev.x, pt.y - prev.y) > 20) {
            ctx.mutationFx.spawnTetherWire(prev.x, prev.y, pt.x, pt.y);
            ctx.audio.playTetherZap();
          }
        }
        ctx.mutState.prevArcPt = pt;
      },
      onTick(ctx) {
        if (!ctx.bullet?.active || ctx.bullet.capturedBy || ctx.bullet.tier < 2) return;
        const lv = ctx.getLevel?.('static_arc') || 1;
        ctx.mutState.zapTimer = (ctx.mutState.zapTimer || 0) + ctx.dt;
        if (ctx.mutState.zapTimer < (lv >= 2 ? 0.17 : 0.20)) return;
        ctx.mutState.zapTimer = 0;

        const maxTargets = lv >= 2 ? 3 : 2;
        const zapRange = lv >= 2 ? 94 : 72;
        let zapped = 0;
        const hitList = [];
        for (let i = 0; i < ctx.enemies.length && zapped < maxTargets; i++) {
          const e = ctx.enemies[i];
          if (!e.alive || e.spawningTimer > 0) continue;
          const dist = Math.hypot(e.x - ctx.bullet.x, e.y - ctx.bullet.y);
          if (dist <= zapRange + e.radius) {
            zapped++;
            hitList.push(e);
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
        // Lv.2+: Chain lightning between struck enemies and a nearby peer
        if (lv >= 2 && hitList.length > 0) {
          const src = hitList[0];
          for (let i = 0; i < ctx.enemies.length; i++) {
            const peer = ctx.enemies[i];
            if (!peer.alive || peer.spawningTimer > 0 || hitList.includes(peer)) continue;
            if (Math.hypot(peer.x - src.x, peer.y - src.y) <= 115 + peer.radius) {
              peer.zapHits = (peer.zapHits || 0) + 1;
              ctx.mutationFx.spawnStaticBolt(src.x, src.y, peer.x, peer.y);
              if (peer.zapHits >= 2) ctx.killEnemy(peer, false);
              else peer.stunTimer = Math.max(peer.stunTimer || 0, 0.35);
              break;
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
        if (!ctx.bullet?.isPrimary || ctx.bullet.hostileToPlayer) return;
        const hasReactor = ctx.hasSynergy?.('chain_reactor');
        if (ctx.bullet.tier !== 1 && !hasReactor) return;
        const lv = ctx.getLevel?.('ricochet_amp') || 1;
        const need = lv >= 3 ? 2 : (lv >= 2 ? 3 : 4);
        ctx.mutState.ampBounces = (ctx.mutState.ampBounces || 0) + 1;
        if (ctx.mutState.ampBounces >= need) {
          ctx.mutState.ampBounces = 0;
          if (ctx.bullet.tier === 1) {
            ctx.bulletCtrl.upgradeTier(2);
            ctx.sparks.spawnBurst(ctx.bullet.x, ctx.bullet.y, 0, -1, 14, COLORS.tier2, Math.PI * 2);
            ctx.audio.playParry(2, 1);
          }
          if (hasReactor) {
            ctx.triggerChainReactorBlast?.(ctx.bullet.x, ctx.bullet.y);
          }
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
        const lv = ctx.getLevel?.('overclocked_ring') || 1;
        const r = lv >= 3 ? 210 : (lv >= 2 ? 185 : 145);
        const push = lv >= 3 ? 84 : (lv >= 2 ? 72 : 58);
        ctx.mutationFx.spawnShockRing(ctx.player.x, ctx.player.y, r, lv >= 3 ? COLORS.coreAccent : COLORS.playerArmor);
        if (lv >= 3) {
          ctx.resetDashCooldown?.();
        }
        for (let i = 0; i < ctx.enemies.length; i++) {
          const e = ctx.enemies[i];
          if (!e.alive || e.spawningTimer > 0) continue;
          const dx = e.x - ctx.player.x;
          const dy = e.y - ctx.player.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist <= r) {
            e.x += (dx / dist) * push;
            e.y += (dy / dist) * push;
            if (lv >= 2) {
              e.stunTimer = Math.max(e.stunTimer || 0, 0.32);
            }
            if ((e.type === 'LANCE' || e.type === 'SLIT_SNIPER') && (e.aiState === 'track' || e.aiState === 'lock' || e.aiState === 'warn')) {
              e.aiState = 'cooldown';
              e.aiTimer = 1.4;
              e.beamActive = false;
              e.exitBeam = null;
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
        const lv = ctx.getLevel?.('glass_shard') || 1;
        const baseAngle = Math.atan2(vy, vx);
        const offsets = lv >= 3
          ? [-0.72, -0.36, 0, 0.36, 0.72]
          : (lv >= 2 ? [-0.66, -0.22, 0.22, 0.66] : [-0.61, 0, 0.61]);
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
        const hasChronoSiphon = ctx.hasSynergy?.('chrono_siphon') && ctx.mutState.chronoActive;
        const inc = hasChronoSiphon ? 2 : 1;
        ctx.mutState.siphonCount = (ctx.mutState.siphonCount || 0) + inc;
        if (hasChronoSiphon) {
          ctx.mutState.chronoGauge = Math.min(1.1, (ctx.mutState.chronoGauge ?? 1.1) + 1.1 * 0.45);
        }
        const lv = ctx.getLevel?.('siphon_edge') || 1;
        const need = lv >= 3 ? 3 : (lv >= 2 ? 4 : 5);
        if (ctx.mutState.siphonCount >= need) {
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
  {
    id: 'chrono_yank',
    name: 'CHRONO YANK',
    rarity: 'RARE',
    hookTag: 'ON YANK',
    color: '#67E8F9',
    desc: 'Holding Magnetic Yank dilates time (0.56x) using a 1.1s stamina gauge that recharges over 1.5s.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#67E8F9" stroke-width="2"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 16 14"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.chronoGauge = 1.1;
        ctx.mutState.chronoActive = false;
      },
      onReset(ctx) {
        ctx.mutState.chronoGauge = 1.1;
        ctx.mutState.chronoActive = false;
      },
      onYank(ctx) {
        if ((ctx.mutState.chronoGauge ?? 1.1) > 0.02) {
          ctx.mutState.chronoActive = true;
          ctx.mutState.chronoGauge = Math.max(0, (ctx.mutState.chronoGauge ?? 1.1) - ctx.rawDt);
        } else {
          ctx.mutState.chronoActive = false;
        }
      },
      onTick(ctx) {
        if (!ctx.isYanking) {
          ctx.mutState.chronoActive = false;
          ctx.mutState.chronoGauge = Math.min(1.1, (ctx.mutState.chronoGauge ?? 1.1) + (1.1 / 1.5) * ctx.rawDt);
        }
      },
    },
  },
  {
    id: 'ricochet_blade',
    name: 'BLADE PHASE',
    rarity: 'COMMON',
    hookTag: 'ON DASH',
    color: '#FDE047',
    desc: 'Phase Dash slices Darts, Lances & Vex cleanly (knocks back Aegis), widens Dash-Parry to 0.14s, and cuts cooldown -25%.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#FDE047" stroke-width="2"><path d="M4 12h12M12 6l6 6-6 6"/><path d="M20 5v14"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.parryDashCd = 0;
      },
      onReset(ctx) {
        ctx.mutState.parryDashCd = 0;
      },
    },
  },
  {
    id: 'magnetic_pin',
    name: 'WALL MAGNET',
    rarity: 'COMMON',
    hookTag: 'ON BOUNCE',
    color: '#C084FC',
    desc: 'Every 2nd wall/reflector bounce bends your rebound up to 24° toward the nearest enemy within 340px.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#C084FC" stroke-width="2"><path d="M6 4v7a6 6 0 0 0 12 0V4"/><line x1="6" y1="8" x2="9" y2="8"/><line x1="15" y1="8" x2="18" y2="8"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.magBounceCount = 0;
      },
      onReset(ctx) {
        ctx.mutState.magBounceCount = 0;
      },
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary || ctx.bullet.hostileToPlayer) return;
        const isCrimson = ctx.hasSynergy?.('crimson_seeker');
        ctx.mutState.magBounceCount = (ctx.mutState.magBounceCount || 0) + 1;
        if (isCrimson || ctx.mutState.magBounceCount % 2 === 0) {
          ctx.bendBounceTowardEnemy?.(ctx.bullet, isCrimson ? COLORS.tier3 : 0xC084FC);
        }
      },
    },
  },
  {
    id: 'echo_slash',
    name: 'ECHO SLASH',
    rarity: 'RARE',
    hookTag: 'ON PARRY',
    color: '#F472B6',
    desc: 'Parrying launches a 110px-wide razor crescent wave 250px forward, slicing fragile foes.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F472B6" stroke-width="2"><path d="M5 17c5-2 9-6 11-11 2 6 0 11-5 14-2 1-4 1-6-3z"/></svg>',
    hooks: {
      onParry(ctx) {
        if (!ctx.parrySuccess) return;
        const hasRailwave = ctx.hasSynergy?.('railwave_overdrive');
        const angle = ctx.redirectAngle ?? ctx.player.moveAngle;
        ctx.mutationFx.spawnEchoSlash(
          ctx.player.x + Math.cos(angle) * 26,
          ctx.player.y + Math.sin(angle) * 26,
          angle,
          hasRailwave
        );
        ctx.audio.playEchoSlash();
      },
    },
  },
  {
    id: 'volatile_core',
    name: 'BLOODLUST CORE',
    rarity: 'CURSED',
    hookTag: 'ON KILL',
    color: '#EF4444',
    desc: 'Kills grant +10% bullet speed (max +30%/room) & +30% kill score, but enemies move +12% faster in flight.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#EF4444" stroke-width="2"><polygon points="12,3 20,12 12,21 4,12"/><circle cx="12" cy="12" r="3" fill="#EF4444"/></svg>',
    hooks: {
      onRoomStart(ctx) {
        ctx.mutState.bloodlustStacks = 0;
      },
      onReset(ctx) {
        ctx.mutState.bloodlustStacks = 0;
      },
      onKill(ctx) {
        ctx.mutState.bloodlustStacks = Math.min(3, (ctx.mutState.bloodlustStacks || 0) + 1);
      },
    },
  },
  {
    id: 'orbit_sentinel',
    name: 'CROWN ORBITAL',
    rarity: 'RARE',
    hookTag: 'ON TICK',
    color: '#34D399',
    desc: '2 razor emerald blades orbit your flying bullet (r=25px), shredding Darts, Lances & Vex along its flanks.',
    iconSvg: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#34D399" stroke-width="2"><circle cx="12" cy="12" r="3" fill="#34D399"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-35 12 12)"/></svg>',
    hooks: {
      onTick(ctx) {
        // Rendered & evaluated in main tick across active primaryBullets[]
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

export function getMutationLevelDesc(mut, nextLevel) {
  if (!mut) return '';
  if (nextLevel <= 1) return mut.desc;
  if (mut.id === 'static_arc') {
    return nextLevel === 2
      ? 'LV.2: Range 94px, 3 targets, AND chains lightning between nearby enemies.'
      : 'LV.3: Leaves a live crackling Tether Wire along every wall bounce!';
  }
  if (mut.id === 'overclocked_ring') {
    return nextLevel === 2
      ? 'LV.2: +35% Parry ring & 185px shockwave stuns and interrupts rails.'
      : 'LV.3: +45% Parry ring, 210px shockwave & INSTANTLY resets Phase Dash on every Parry!';
  }
  if (mut.id === 'prism_split') {
    return nextLevel === 2
      ? 'LV.2: Spawns phantom bullets every 2nd bounce instead of 3rd.'
      : 'LV.3: Spawns a 3rd straight shattering phantom every 2nd bounce.';
  }
  if (mut.id === 'glass_shard') {
    return nextLevel === 2 ? 'LV.2: Bursts 4 lethal kinetic splinters on kill.' : 'LV.3: Bursts 5 lethal kinetic splinters on kill.';
  }
  if (mut.id === 'siphon_edge') {
    return nextLevel === 2 ? 'LV.2: Restores +1 Heart every 4 consecutive parries.' : 'LV.3: Restores +1 Heart every 3 consecutive parries.';
  }
  if (mut.id === 'ricochet_amp') {
    return nextLevel === 2 ? 'LV.2: Overcharges Tier 1 -> Tier 2 every 3rd bounce.' : 'LV.3: Overcharges Tier 1 -> Tier 2 every 2nd bounce.';
  }
  return `LV.${nextLevel}: Amplifies ${mut.name} output, tempo & range significantly.`;
}

export function getMutationLevelBreakdown(mutOrId) {
  const mut = typeof mutOrId === 'string' ? MUTATION_BY_ID[mutOrId] : mutOrId;
  if (!mut) return [];
  return [
    { level: 1, text: mut.desc },
    { level: 2, text: getMutationLevelDesc(mut, 2) },
    { level: 3, text: getMutationLevelDesc(mut, 3) },
  ];
}

export function createMutationManager(hookBus, synergyHelpers = {}) {
  const resolveActiveSynergies = typeof synergyHelpers.getActiveSynergies === 'function'
    ? synergyHelpers.getActiveSynergies
    : () => [];
  const resolveNewSynergies = typeof synergyHelpers.checkNewSynergies === 'function'
    ? synergyHelpers.checkNewSynergies
    : () => [];
  const ownedIds = [];
  const levels = {};
  const activeSynergyIds = [];
  const mutState = {};

  function getLevel(id) {
    return levels[id] || 0;
  }

  function hasMutation(id) {
    return ownedIds.includes(id);
  }

  function hasSynergy(id) {
    return activeSynergyIds.includes(id);
  }

  function getLevelDesc(mut, nextLevel) {
    return getMutationLevelDesc(mut, nextLevel);
  }

  function syncSynergies() {
    const newlyFused = resolveNewSynergies(ownedIds, activeSynergyIds);
    for (const s of newlyFused) {
      activeSynergyIds.push(s.id);
    }
    const validNow = new Set(resolveActiveSynergies(ownedIds).map((s) => s.id));
    for (let i = activeSynergyIds.length - 1; i >= 0; i--) {
      if (!validNow.has(activeSynergyIds[i])) activeSynergyIds.splice(i, 1);
    }
    return newlyFused;
  }

  function grantMutation(id) {
    const mut = MUTATION_BY_ID[id];
    if (!mut) return { granted: false, upgraded: false, level: 0, newSynergies: [] };
    if (hasMutation(id)) {
      const curLv = levels[id] || 1;
      if (curLv >= 3) return { granted: false, upgraded: false, level: curLv, newSynergies: [] };
      levels[id] = curLv + 1;
      return { granted: false, upgraded: true, level: levels[id], newSynergies: [] };
    }
    ownedIds.push(id);
    levels[id] = 1;
    hookBus.registerMutationHooks(mut);
    const newSynergies = syncSynergies();
    return { granted: true, upgraded: false, level: 1, newSynergies };
  }

  function removeMutation(id) {
    const idx = ownedIds.indexOf(id);
    if (idx === -1) return false;
    ownedIds.splice(idx, 1);
    delete levels[id];
    hookBus.unregisterMutationHooks(id);
    syncSynergies();
    return true;
  }

  function clearAll() {
    ownedIds.length = 0;
    for (const k of Object.keys(levels)) {
      delete levels[k];
    }
    activeSynergyIds.length = 0;
    for (const k of Object.keys(mutState)) {
      delete mutState[k];
    }
    hookBus.clearAllMutationHooks();
  }

  function getOwnedList() {
    return ownedIds.map((id) => MUTATION_BY_ID[id]).filter(Boolean);
  }

  function getActiveSynergyList() {
    return resolveActiveSynergies(ownedIds);
  }

  function getStatusBadge(id, bullet) {
    const lv = levels[id] || 1;
    const lvTag = lv > 1 ? `L${lv}·` : '';
    if (id === 'siphon_edge') {
      const need = lv >= 3 ? 3 : (lv >= 2 ? 4 : 5);
      return `${lvTag}${mutState.siphonCount || 0}/${need}`;
    }
    if (id === 'snowball') {
      return `${lvTag}${(bullet?.radiusScale || 1).toFixed(1)}x`;
    }
    if (id === 'blink_swap') {
      const cd = mutState.blinkCd || 0;
      return `${lvTag}${cd > 0 ? `${cd.toFixed(1)}s` : 'RDY'}`;
    }
    if (id === 'chrono_yank') {
      const pct = Math.round(((mutState.chronoGauge ?? 1.1) / 1.1) * 100);
      return `${lvTag}${pct}%`;
    }
    if (id === 'volatile_core') {
      return `${lvTag}+${(mutState.bloodlustStacks || 0) * 10}%`;
    }
    if (id === 'overclocked_ring') return lv >= 3 ? 'L3·45%' : (lv >= 2 ? 'L2·35%' : '+25%');
    if (id === 'cursed_crown') return `${lvTag}T3`;
    return lv > 1 ? `LV.${lv}` : 'ACTV';
  }

  function decorateCard(mut) {
    const nextLevel = hasMutation(mut.id) ? Math.min(3, (levels[mut.id] || 1) + 1) : 1;
    return {
      ...mut,
      offerLevel: nextLevel,
      isUpgrade: nextLevel > 1,
      desc: getLevelDesc(mut, nextLevel),
    };
  }

  function rollDraftCards(roomNum, rngNext = Math.random, maxCards = 3, excludeIds = [], loopCount = 1, partnerIds = [], options = {}) {
    const allUnowned = MUTATIONS.filter((m) => !hasMutation(m.id));
    const upgradeable = MUTATIONS.filter((m) => hasMutation(m.id) && (levels[m.id] || 1) < 3);
    const fullPool = allUnowned.concat(upgradeable);
    if (fullPool.length === 0) {
      return OVERDRIVE_BOOSTS.slice(0, maxCards);
    }

    const exclSet = new Set(excludeIds);
    const nonExcluded = fullPool.filter((m) => !exclSet.has(m.id));
    const available = (nonExcluded.length >= maxCards ? nonExcluded : fullPool).slice();
    const picked = [];
    const partnerSet = new Set(Array.isArray(partnerIds) ? partnerIds : []);

    // Vault Door guarantee: either Synergy-partner OR Mutation Level-Up
    if (options.guaranteeVaultReward && picked.length < maxCards) {
      const synPool = available.filter((m) => !hasMutation(m.id) && partnerSet.has(m.id));
      const upgPool = available.filter((m) => hasMutation(m.id));
      const vPool = synPool.length > 0 ? synPool : upgPool;
      if (vPool.length > 0) {
        const chosen = vPool[Math.floor(rngNext() * vPool.length)];
        picked.push(decorateCard(chosen));
        available.splice(available.indexOf(chosen), 1);
      }
    }

    // Act I deterministic Synergy-partner bias (65% on R4, 85% on R6 & R8)
    const partnerBias = loopCount === 1
      ? (roomNum === 4 ? 0.65 : (roomNum === 6 || roomNum === 8 ? 0.85 : 0))
      : 0;
    if (partnerBias > 0 && picked.length < maxCards) {
      const partnerPool = available.filter((m) => !hasMutation(m.id) && partnerSet.has(m.id));
      if (partnerPool.length > 0 && rngNext() < partnerBias) {
        const chosenPartner = partnerPool[Math.floor(rngNext() * partnerPool.length)];
        picked.push(decorateCard(chosenPartner));
        available.splice(available.indexOf(chosenPartner), 1);
      }
    }

    // Room 5 (Elite): guarantee at least 1 RARE if available
    if (roomNum === 5 && picked.length < maxCards) {
      const rares = available.filter((m) => m.rarity === 'RARE');
      if (rares.length > 0) {
        const chosen = rares[Math.floor(rngNext() * rares.length)];
        picked.push(decorateCard(chosen));
        available.splice(available.indexOf(chosen), 1);
      }
    }

    // Guarantee at most 1 upgrade slot naturally when owned mutations exist
    if (picked.length < maxCards && upgradeable.length > 0 && rngNext() < 0.45) {
      const upgAvail = available.filter((m) => hasMutation(m.id));
      if (upgAvail.length > 0) {
        const chosen = upgAvail[Math.floor(rngNext() * upgAvail.length)];
        picked.push(decorateCard(chosen));
        available.splice(available.indexOf(chosen), 1);
      }
    }

    let guard = 0;
    while (picked.length < maxCards && available.length > 0 && ++guard < 64) {
      const allowCursed = roomNum >= 2;
      const nonCursed = available.filter((m) => m.rarity !== 'CURSED');
      const cursed = available.filter((m) => m.rarity === 'CURSED');

      let candidatePool = nonCursed.length > 0 ? nonCursed : available;
      if (allowCursed && cursed.length > 0 && rngNext() < 0.18) {
        candidatePool = cursed;
      }

      const chosen = candidatePool[Math.floor(rngNext() * candidatePool.length)];
      picked.push(decorateCard(chosen));
      available.splice(available.indexOf(chosen), 1);
    }

    return picked;
  }

  return {
    mutState,
    ownedIds,
    levels,
    getLevel,
    hasMutation,
    hasSynergy,
    grantMutation,
    removeMutation,
    clearAll,
    getOwnedList,
    getActiveSynergyList,
    getStatusBadge,
    rollDraftCards,
  };
}
