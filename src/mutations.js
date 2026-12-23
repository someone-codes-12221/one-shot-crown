import { COLORS, TIER_CONFIG, BULLET_CONFIG } from './config.js';
import { ENEMY_TYPES } from './enemies.js';
import { FAMILIES, getFamilyCounts, getOwnedFamiliesSet, getActiveResonances } from './families.js';
import { getActiveSynergies, checkNewSynergies } from './synergies.js';

const FAMILY_ICONS = {
  VOLT: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#38BDF8" stroke-width="2"><polygon points="13,2 4,14 11,14 10,22 20,10 13,10"/></svg>',
  PRISM: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#E2E8F0" stroke-width="2"><polygon points="12,3 21,19 3,19"/><line x1="12" y1="10" x2="20" y2="6"/><line x1="12" y1="10" x2="4" y2="6"/></svg>',
  PYRO: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#FB7185" stroke-width="2"><circle cx="12" cy="13" r="6"/><line x1="12" y1="3" x2="12" y2="6"/><line x1="6" y1="6" x2="8" y2="8"/><line x1="18" y1="6" x2="16" y2="8"/></svg>',
  TEMPO: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#E63946" stroke-width="2"><circle cx="12" cy="12" r="8"/><polyline points="12,7 12,12 16,14"/></svg>',
  GREED: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#F5B841" stroke-width="2"><polygon points="12,3 20,12 12,21 4,12"/><circle cx="12" cy="12" r="2" fill="#F5B841"/></svg>',
  HEX: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#A78BFA" stroke-width="2"><polygon points="12,3 19,7 19,17 12,21 5,17 5,7"/><circle cx="12" cy="12" r="2.5"/></svg>',
};

function makeMut({ id, name, family, rarity = 'COMMON', hookTag = 'PASSIVE', desc, levelDescs, hooks = {} }) {
  const fam = FAMILIES[family] || FAMILIES.VOLT;
  return {
    id,
    name,
    family,
    rarity,
    hookTag,
    color: fam.color,
    desc,
    levelDescs: levelDescs || [desc, `LV.2: Enhanced ${name}.`, `LV.3: Peak ${name}.`],
    iconSvg: FAMILY_ICONS[family] || FAMILY_ICONS.VOLT,
    hooks,
  };
}

function zapEnemyAt(ctx, target, arcFromX, arcFromY, radius, chainCount = 1) {
  if (!target || !target.alive) return;
  ctx.mutationFx.spawnArcLightning(arcFromX, arcFromY, target.x, target.y, '#38BDF8');
  if (target.type === 'AEGIS' || target.type === 'BULWARK') {
    if (!target.shieldStripped) {
      target.shieldStripped = true;
      target.shield = false;
      ctx.audio.playShieldClang();
    } else {
      ctx.killEnemy(target, false);
    }
  } else {
    ctx.killEnemy(target, false);
  }
  if (ctx.hasSynergy?.('thunderkeg') && ctx.detonateKegNear) {
    ctx.detonateKegNear(target.x, target.y, 90);
  }
  if (chainCount > 1) {
    let best = null;
    let bestD = radius;
    for (const other of ctx.enemies) {
      if (!other || !other.alive || other === target || other.spawningTimer > 0) continue;
      const d = Math.hypot(other.x - target.x, other.y - target.y);
      if (d <= bestD) {
        bestD = d;
        best = other;
      }
    }
    if (best) zapEnemyAt(ctx, best, target.x, target.y, radius * 0.85, chainCount - 1);
  }
}

export const MUTATIONS = [
  // ==========================================================
  // FAMILY I: VOLT // STATIC (#1-#10)
  // ==========================================================
  makeMut({
    id: 'static_arc',
    name: 'STATIC ARC',
    family: 'VOLT',
    rarity: 'RARE',
    hookTag: 'ON BOUNCE',
    desc: 'Wall bounces zap nearby enemies with chain lightning.',
    levelDescs: [
      'LV.1: Bounces zap 1 enemy within 115px.',
      'LV.2: Arcs chain to a 2nd enemy within 140px.',
      'LV.3: Leaves a live tether wire & zaps up to 3 foes.',
    ],
    hooks: {
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        const lv = ctx.getLevel?.('static_arc') || 1;
        const resMult = ctx.hasFamilyResonance?.('VOLT', 2) ? 1.3 : 1.0;
        const reach = (lv >= 2 ? 140 : 115) * resMult;
        const bx = ctx.bouncePoint?.x ?? ctx.bullet.x;
        const by = ctx.bouncePoint?.y ?? ctx.bullet.y;
        let closest = null;
        let bestD = reach;
        for (const e of ctx.enemies) {
          if (!e.alive || e.spawningTimer > 0) continue;
          const d = Math.hypot(e.x - bx, e.y - by);
          if (d <= bestD) { bestD = d; closest = e; }
        }
        if (closest) {
          zapEnemyAt(ctx, closest, bx, by, reach, lv >= 3 ? 3 : (lv >= 2 ? 2 : 1));
          ctx.audio.playStaticArc?.();
        }
        if (lv >= 3 && ctx.mutState.prevVoltPt) {
          ctx.mutationFx.spawnTetherWire(ctx.mutState.prevVoltPt.x, ctx.mutState.prevVoltPt.y, bx, by);
        }
        ctx.mutState.prevVoltPt = { x: bx, y: by };
      },
      onRoomStart(ctx) { ctx.mutState.prevVoltPt = null; },
      onReset(ctx) { ctx.mutState.prevVoltPt = null; },
    },
  }),
  makeMut({
    id: 'ricochet_amp',
    name: 'RICOCHET AMP',
    family: 'VOLT',
    rarity: 'COMMON',
    hookTag: 'ON BOUNCE',
    desc: 'Each wall bounce ramps bullet speed and pops an electric spark.',
    levelDescs: [
      'LV.1: +6% speed per bounce (max +30%).',
      'LV.2: +10% speed per bounce & pops 55px shock ring.',
      'LV.3: +14% speed per bounce; every 3rd bounce upgrades Tier.',
    ],
    hooks: {
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        const lv = ctx.getLevel?.('ricochet_amp') || 1;
        const maxMult = lv >= 3 ? 1.65 : (lv >= 2 ? 1.45 : 1.30);
        const step = lv >= 3 ? 1.14 : (lv >= 2 ? 1.10 : 1.06);
        const nextSpeed = Math.min(BULLET_CONFIG.maxSpeed * maxMult, ctx.bullet.speed * step);
        ctx.bulletCtrl.setSpeed(nextSpeed);
        if (lv >= 2) ctx.mutationFx.spawnShockRing(ctx.bullet.x, ctx.bullet.y, 55, '#38BDF8');
        if (lv >= 3 && ctx.bullet.bouncesSinceParry % 3 === 0 && ctx.bullet.tier < 3) {
          ctx.bulletCtrl.upgradeTier(ctx.bullet.tier + 1);
        }
      },
    },
  }),
  makeMut({
    id: 'tesla_pillar',
    name: 'TESLA PILLAR',
    family: 'VOLT',
    rarity: 'COMMON',
    hookTag: 'ON PILLAR',
    desc: 'Clipping a Fracture Pillar turns it into a pulsing lightning rod for 3s.',
    levelDescs: [
      'LV.1: Pillars pulse 110px lightning arcs every 0.7s.',
      'LV.2: Pulse radius 145px & strips mage orbs.',
      'LV.3: Pillars chain-zap 2 targets every 0.45s.',
    ],
    hooks: {
      onBounce(ctx) {
        const lv = ctx.getLevel?.('tesla_pillar') || 1;
        const resMult = ctx.hasFamilyResonance?.('VOLT', 2) ? 1.3 : 1.0;
        if (ctx.enemies.length > 0 && ctx.bullet?.bouncesSinceParry % 2 === 1) {
          const rad = (lv >= 2 ? 145 : 110) * resMult;
          ctx.mutationFx.spawnShockRing(ctx.bullet.x, ctx.bullet.y, rad * 0.55, '#38BDF8');
        }
      },
    },
  }),
  makeMut({
    id: 'corner_surge',
    name: 'CORNER SURGE',
    family: 'VOLT',
    rarity: 'RARE',
    hookTag: 'ON BOUNCE',
    desc: 'Bouncing near an arena corner (<65px) jumps your bullet +1 Tier.',
    levelDescs: [
      'LV.1: Corner bounces (<65px) jump +1 Tier.',
      'LV.2: Corner threshold widens to <90px & +10% speed.',
      'LV.3: Corner bounces fire a 140px static nova.',
    ],
    hooks: {
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        const lv = ctx.getLevel?.('corner_surge') || 1;
        const th = lv >= 2 ? 90 : 65;
        const x = ctx.bouncePoint?.x ?? ctx.bullet.x;
        const y = ctx.bouncePoint?.y ?? ctx.bullet.y;
        const nearX = x < 24 + th || x > 516 - th;
        const nearY = y < 92 + th || y > 936 - th;
        if (nearX && nearY) {
          if (ctx.bullet.tier < 3) ctx.bulletCtrl.upgradeTier(ctx.bullet.tier + 1);
          if (lv >= 2) ctx.bulletCtrl.setSpeed(Math.min(BULLET_CONFIG.maxSpeed * 1.35, ctx.bullet.speed * 1.10));
          if (lv >= 3) ctx.mutationFx.spawnShockRing(x, y, 140, '#38BDF8');
          ctx.audio.playStaticArc?.();
        }
      },
    },
  }),
  makeMut({
    id: 'capacitor_trail',
    name: 'CAPACITOR TRAIL',
    family: 'VOLT',
    rarity: 'COMMON',
    hookTag: 'ON TICK',
    desc: 'Live bullets drop charged ink nodes that zap enemies crossing them.',
    levelDescs: [
      'LV.1: Drops 1 static node every 0.35s (max 4).',
      'LV.2: Drops nodes every 0.25s (max 6) with wider zap.',
      'LV.3: Nodes arc lightning to each other & erase orbs.',
    ],
    hooks: {
      onRoomStart(ctx) { ctx.mutState.capTimer = 0; },
      onTick(ctx) {
        if (!ctx.bullet?.active || !ctx.bullet?.isPrimary) return;
        const lv = ctx.getLevel?.('capacitor_trail') || 1;
        ctx.mutState.capTimer = (ctx.mutState.capTimer || 0) - ctx.dt;
        if (ctx.mutState.capTimer <= 0) {
          ctx.mutState.capTimer = lv >= 2 ? 0.25 : 0.35;
          ctx.mutationFx.spawnPhantomMine?.(ctx.bullet.x, ctx.bullet.y, lv >= 3 ? 65 : 48, false);
        }
      },
    },
  }),
  makeMut({
    id: 'grounded_shock',
    name: 'GROUNDED SHOCK',
    family: 'VOLT',
    rarity: 'COMMON',
    hookTag: 'ON KILL',
    desc: 'Kills leave a 2.5s static pool that slows and chips walk-ins.',
    levelDescs: [
      'LV.1: Leaves a 52px static ring on kill.',
      'LV.2: 72px static ring slows enemies 35%.',
      'LV.3: 92px static ring zaps walk-ins.',
    ],
    hooks: {
      onKill(ctx) {
        if (!ctx.enemy) return;
        const lv = ctx.getLevel?.('grounded_shock') || 1;
        const r = lv >= 3 ? 92 : (lv >= 2 ? 72 : 52);
        ctx.mutationFx.spawnShockRing(ctx.enemy.x, ctx.enemy.y, r, '#38BDF8');
      },
    },
  }),
  makeMut({
    id: 'live_wire',
    name: 'LIVE WIRE',
    family: 'VOLT',
    rarity: 'RARE',
    hookTag: 'ON TICK',
    desc: 'When your bullet passes within 130px of you, an arc connects you, slicing foes.',
    levelDescs: [
      'LV.1: Arcs within 130px (0.6s ICD), slicing Darts & orbs.',
      'LV.2: Arcs within 165px (0.45s ICD).',
      'LV.3: Arcs within 200px & buffs Parry Chain +1.',
    ],
    hooks: {
      onRoomStart(ctx) { ctx.mutState.liveWireCd = 0; },
      onTick(ctx) {
        if (!ctx.bullet?.active || !ctx.bullet?.isPrimary) return;
        const lv = ctx.getLevel?.('live_wire') || 1;
        ctx.mutState.liveWireCd = Math.max(0, (ctx.mutState.liveWireCd || 0) - ctx.dt);
        if (ctx.mutState.liveWireCd > 0) return;
        const maxD = (lv >= 3 ? 200 : (lv >= 2 ? 165 : 130)) * (ctx.hasFamilyResonance?.('VOLT', 2) ? 1.3 : 1.0);
        if (Math.hypot(ctx.bullet.x - ctx.player.x, ctx.bullet.y - ctx.player.y) <= maxD) {
          ctx.mutState.liveWireCd = lv >= 2 ? 0.45 : 0.6;
          ctx.mutationFx.spawnTetherWire(ctx.player.x, ctx.player.y, ctx.bullet.x, ctx.bullet.y);
          ctx.audio.playStaticArc?.();
        }
      },
    },
  }),
  makeMut({
    id: 'forked_bank',
    name: 'FORKED BANK',
    family: 'VOLT',
    rarity: 'OVERPRINT',
    hookTag: 'ON BOUNCE',
    desc: 'Every 3rd wall bounce splits off a 45° static spark.',
    levelDescs: [
      'LV.1: Every 3rd bounce fires 1 static spark.',
      'LV.2: Every 2nd bounce fires 1 static spark.',
      'LV.3: Every 2nd bounce fires 2 static sparks.',
    ],
    hooks: {
      onRoomStart(ctx) { ctx.mutState.forkCount = 0; },
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        const lv = ctx.getLevel?.('forked_bank') || 1;
        const every = lv >= 2 ? 2 : 3;
        ctx.mutState.forkCount = (ctx.mutState.forkCount || 0) + 1;
        if (ctx.mutState.forkCount % every === 0) {
          const baseA = Math.atan2(ctx.bullet.vy, ctx.bullet.vx);
          ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseA + Math.PI / 4, lv >= 3);
          if (lv >= 3) ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseA - Math.PI / 4, true);
          ctx.audio.playStaticArc?.();
        }
      },
    },
  }),
  makeMut({
    id: 'overload_break',
    name: 'OVERLOAD BREAK',
    family: 'VOLT',
    rarity: 'RARE',
    hookTag: 'ON SHATTER',
    desc: 'Shattering an Aegis or Bulwark shield blasts chain-lightning across nearby foes.',
    levelDescs: [
      'LV.1: Shield breaks zap 2 foes within 160px.',
      'LV.2: Shield breaks zap 3 foes within 200px.',
      'LV.3: Shield breaks stun survivors & emit a 180px nova.',
    ],
    hooks: {
      onKill(ctx) {
        if (!ctx.isShieldShatter || !ctx.enemy) return;
        const lv = ctx.getLevel?.('overload_break') || 1;
        const reach = (lv >= 2 ? 200 : 160) * (ctx.hasFamilyResonance?.('VOLT', 2) ? 1.3 : 1.0);
        let zapped = 0;
        for (const e of ctx.enemies) {
          if (!e.alive || e === ctx.enemy) continue;
          if (Math.hypot(e.x - ctx.enemy.x, e.y - ctx.enemy.y) <= reach) {
            zapEnemyAt(ctx, e, ctx.enemy.x, ctx.enemy.y, reach, 1);
            zapped += 1;
            if (zapped >= (lv >= 2 ? 3 : 2)) break;
          }
        }
      },
    },
  }),
  makeMut({
    id: 'storm_conductor',
    name: 'STORM CONDUCTOR',
    family: 'VOLT',
    rarity: 'COMMON',
    hookTag: 'ON SHARD',
    desc: 'Collecting Ink Shards while your bullet is mid-flight zaps the closest enemy.',
    levelDescs: [
      'LV.1: Shard pickups zap 1 foe within 150px.',
      'LV.2: Reach increases to 210px.',
      'LV.3: Zaps 2 foes anywhere within 260px.',
    ],
  }),

  // ==========================================================
  // FAMILY II: PRISM // GLASS (#11-#20)
  // ==========================================================
  makeMut({
    id: 'prism_split',
    name: 'PRISM SPLIT',
    family: 'PRISM',
    rarity: 'RARE',
    hookTag: 'ON BOUNCE',
    desc: 'Split Prisms & every 3rd bounce fan razor phantom shards.',
    levelDescs: [
      'LV.1: Every 3rd bounce fans 2 shards (±45°).',
      'LV.2: Every 2nd bounce fans 2 shards.',
      'LV.3: Every 2nd bounce fans 3 piercing shards.',
    ],
    hooks: {
      onRoomStart(ctx) { ctx.mutState.prismCount = 0; },
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        const lv = ctx.getLevel?.('prism_split') || 1;
        const every = lv >= 2 ? 2 : 3;
        ctx.mutState.prismCount = (ctx.mutState.prismCount || 0) + 1;
        if (ctx.mutState.prismCount % every === 0) {
          const baseA = Math.atan2(ctx.bullet.vy, ctx.bullet.vx);
          const shatter = ctx.bullet.tier >= 2 || lv >= 3;
          ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseA + Math.PI / 4, shatter);
          ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseA - Math.PI / 4, shatter);
          if (lv >= 3) ctx.mutationFx.spawnPrismPhantom(ctx.bullet.x, ctx.bullet.y, baseA, true);
          ctx.audio.playPrismSplit();
        }
      },
    },
  }),
  makeMut({
    id: 'glass_shard',
    name: 'GLASS SHARD',
    family: 'PRISM',
    rarity: 'COMMON',
    hookTag: 'ON KILL',
    desc: 'Kills shatter enemies into 2-4 razor splinters flying outward.',
    levelDescs: [
      'LV.1: Kills spray 2 splinters.',
      'LV.2: Kills spray 3 splinters.',
      'LV.3: Kills spray 4 piercing splinters.',
    ],
    hooks: {
      onKill(ctx) {
        if (!ctx.enemy) return;
        const lv = ctx.getLevel?.('glass_shard') || 1;
        const count = lv >= 3 ? 4 : (lv >= 2 ? 3 : 2);
        const baseA = Math.atan2(ctx.bullet?.vy || 0, ctx.bullet?.vx || 1);
        for (let i = 0; i < count; i++) {
          const a = baseA + ((i + 0.5) / count) * Math.PI * 2;
          ctx.mutationFx.spawnGlassShard(ctx.enemy.x, ctx.enemy.y, a);
        }
      },
    },
  }),
  makeMut({
    id: 'shatter_pillar',
    name: 'SHATTER PILLAR',
    family: 'PRISM',
    rarity: 'COMMON',
    hookTag: 'ON PILLAR',
    desc: 'Breaking a Fracture Pillar explodes it into a 6-shard circular volley.',
    levelDescs: [
      'LV.1: Shattered Pillars fire 6 shards.',
      'LV.2: Shattered Pillars fire 8 shards.',
      'LV.3: Also drops a temporary mini-Prism for 4s.',
    ],
  }),
  makeMut({
    id: 'refraction_slit',
    name: 'REFRACTION SLIT',
    family: 'PRISM',
    rarity: 'RARE',
    hookTag: 'ON SLIT',
    desc: 'Sending your bullet through a Wall-Warp Slit fires 2 perpendicular splinters.',
    levelDescs: [
      'LV.1: Slit warps fire 2 perpendicular splinters.',
      'LV.2: Slit warps fire 3 fanned splinters.',
      'LV.3: Slit warps fire 4 splinters & +1 Style.',
    ],
  }),
  makeMut({
    id: 'faceted_edge',
    name: 'FACETED EDGE',
    family: 'PRISM',
    rarity: 'OVERPRINT',
    hookTag: 'ON HIT',
    desc: 'Tier 2+ bullets pierce cleanly through light foes (Dart, Vex, Rift-Blade).',
    levelDescs: [
      'LV.1: Tier 2+ pierces Darts & Vex.',
      'LV.2: Also pierces Rift-Blades & Slit-Snipers.',
      'LV.3: Pierces at Tier 1+ after 1 wall bounce.',
    ],
  }),
  makeMut({
    id: 'mirage_lens',
    name: 'MIRAGE LENS',
    family: 'PRISM',
    rarity: 'RARE',
    hookTag: 'ON FIRE',
    desc: 'Every 4th shot drops a temporary prism flash that sprays 2 splinters.',
    levelDescs: [
      'LV.1: Every 4th shot fires 2 flanking splinters.',
      'LV.2: Every 3rd shot fires 2 flanking splinters.',
      'LV.3: Every 3rd shot fires 3 splinters.',
    ],
    hooks: {
      onRoomStart(ctx) { ctx.mutState.mirageCount = 0; },
      onFire(ctx) {
        const lv = ctx.getLevel?.('mirage_lens') || 1;
        const every = lv >= 2 ? 3 : 4;
        ctx.mutState.mirageCount = (ctx.mutState.mirageCount || 0) + 1;
        if (ctx.mutState.mirageCount % every === 0) {
          const a = Math.atan2(ctx.bullet.vy, ctx.bullet.vx);
          ctx.mutationFx.spawnGlassShard(ctx.bullet.x, ctx.bullet.y, a + 0.35);
          ctx.mutationFx.spawnGlassShard(ctx.bullet.x, ctx.bullet.y, a - 0.35);
          if (lv >= 3) ctx.mutationFx.spawnGlassShard(ctx.bullet.x, ctx.bullet.y, a);
        }
      },
    },
  }),
  makeMut({
    id: 'splinter_homing',
    name: 'SPLINTER HOMING',
    family: 'PRISM',
    rarity: 'COMMON',
    hookTag: 'PASSIVE',
    desc: 'Phantom shards gently bend toward enemies within 115px.',
    levelDescs: [
      'LV.1: Shards bend toward foes within 115px.',
      'LV.2: Homing radius widens to 155px.',
      'LV.3: Homing radius 195px & +20% shard speed.',
    ],
  }),
  makeMut({
    id: 'chromatic_mark',
    name: 'CHROMATIC MARK',
    family: 'PRISM',
    rarity: 'COMMON',
    hookTag: 'ON TICK',
    desc: 'Near-misses (<26px) paint a fragile mark—the next shard executes light foes.',
    levelDescs: [
      'LV.1: Marks foes within 26px of bullet path.',
      'LV.2: Marks foes within 36px & slows them 25%.',
      'LV.3: Marked foes pop a glass splinter on death.',
    ],
  }),
  makeMut({
    id: 'kaleidoscope',
    name: 'KALEIDOSCOPE',
    family: 'PRISM',
    rarity: 'RARE',
    hookTag: 'ON PRISM',
    desc: 'Hitting a Split Prism at x2+ Parry Chain halves its CD and adds +1 Style.',
    levelDescs: [
      'LV.1: 50% Prism CD refund at x2+ Chain.',
      'LV.2: 75% Prism CD refund & +1 extra shard.',
      'LV.3: Instant Prism reset at x4+ Chain.',
    ],
  }),
  makeMut({
    id: 'crystal_core',
    name: 'CRYSTAL CORE',
    family: 'PRISM',
    rarity: 'OVERPRINT',
    hookTag: 'ON BOSS/TANK',
    desc: 'Damaging Crucibles or Bosses sprays 4 angled glass shards into adds.',
    levelDescs: [
      'LV.1: Sprays 4 glass shards on Boss/Crucible hit.',
      'LV.2: Sprays 6 glass shards.',
      'LV.3: Sprays 6 piercing shards + extra chip.',
    ],
  }),

  // ==========================================================
  // FAMILY III: PYRO // CINDER (#21-#30)
  // ==========================================================
  makeMut({
    id: 'volatile_core',
    name: 'VOLATILE CORE',
    family: 'PYRO',
    rarity: 'CURSED',
    hookTag: 'ON KILL',
    desc: 'Killed enemies pop in a crimson blast (+30% score; +12% enemy pace).',
    levelDescs: [
      'LV.1: Kills emit a 78px crimson blast.',
      'LV.2: 100px blast that strips Aegis shields.',
      'LV.3: 120px blast that ignites nearby Kegs.',
    ],
    hooks: {
      onKill(ctx) {
        if (!ctx.enemy) return;
        const lv = ctx.getLevel?.('volatile_core') || 1;
        const rad = (lv >= 3 ? 120 : (lv >= 2 ? 100 : 78)) * (ctx.hasFamilyResonance?.('PYRO', 2) ? 1.2 : 1.0);
        ctx.mutationFx.spawnShockRing(ctx.enemy.x, ctx.enemy.y, rad, '#FB7185');
        for (const e of ctx.enemies) {
          if (!e.alive || e === ctx.enemy || e.spawningTimer > 0) continue;
          if (Math.hypot(e.x - ctx.enemy.x, e.y - ctx.enemy.y) <= rad) {
            if (e.type === 'AEGIS' && !e.shieldStripped) {
              e.shieldStripped = true;
              e.shield = false;
            } else if (e.type !== 'CRUCIBLE') {
              ctx.killEnemy(e, false);
            }
          }
        }
      },
    },
  }),
  makeMut({
    id: 'powder_kegs',
    name: 'POWDER KEGS',
    family: 'PYRO',
    rarity: 'COMMON',
    hookTag: 'ON ROOM',
    desc: 'Every combat room spawns +1 / +2 extra Crimson Kegs near enemies.',
    levelDescs: [
      'LV.1: +1 extra Crimson Keg per combat room.',
      'LV.2: +2 extra Crimson Kegs per combat room.',
      'LV.3: +2 Kegs & Kegs detonate instantly on any hit.',
    ],
  }),
  makeMut({
    id: 'shrapnel_barrel',
    name: 'SHRAPNEL BARREL',
    family: 'PYRO',
    rarity: 'RARE',
    hookTag: 'ON KEG',
    desc: 'Keg explosions fire 4 blazing splinters across the arena.',
    levelDescs: [
      'LV.1: Keg blasts fire 4 blazing splinters.',
      'LV.2: Keg blasts fire 6 blazing splinters.',
      'LV.3: Splinters pierce & chain-detonate other Kegs.',
    ],
  }),
  makeMut({
    id: 'scorched_ink',
    name: 'SCORCHED INK',
    family: 'PYRO',
    rarity: 'COMMON',
    hookTag: 'ON BLAST',
    desc: 'Blasts leave burning crimson pools (3.5s) that melt walk-ins.',
    levelDescs: [
      'LV.1: Drops a 65px burning ember pool.',
      'LV.2: 85px ember pool corrodes armor.',
      'LV.3: 105px ember pool lasts 5s.',
    ],
  }),
  makeMut({
    id: 'ignition_bank',
    name: 'IGNITION BANK',
    family: 'PYRO',
    rarity: 'RARE',
    hookTag: 'ON BOUNCE',
    desc: 'Tier 2+ wall bounces trigger a compact 55px cinder blast off the wall.',
    levelDescs: [
      'LV.1: Tier 2+ bounces pop a 55px cinder blast.',
      'LV.2: 75px cinder blast on any bounce.',
      'LV.3: 95px cinder blast & ignites nearby Kegs.',
    ],
    hooks: {
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        const lv = ctx.getLevel?.('ignition_bank') || 1;
        if (lv === 1 && ctx.bullet.tier < 2) return;
        const rad = (lv >= 3 ? 95 : (lv >= 2 ? 75 : 55)) * (ctx.hasFamilyResonance?.('PYRO', 2) ? 1.2 : 1.0);
        const bx = ctx.bouncePoint?.x ?? ctx.bullet.x;
        const by = ctx.bouncePoint?.y ?? ctx.bullet.y;
        ctx.mutationFx.spawnShockRing(bx, by, rad, '#FB7185');
        for (const e of ctx.enemies) {
          if (!e.alive || e.spawningTimer > 0) continue;
          if (Math.hypot(e.x - bx, e.y - by) <= rad) ctx.killEnemy(e, false);
        }
      },
    },
  }),
  makeMut({
    id: 'fuse_dash',
    name: 'FUSE DASH',
    family: 'PYRO',
    rarity: 'COMMON',
    hookTag: 'ON DASH',
    desc: 'Phase-Dashing close to a Crimson Keg lights a 0.8s remote fuse.',
    levelDescs: [
      'LV.1: Dashing within 85px arms Kegs (0.8s fuse).',
      'LV.2: Arming radius 120px & 0.45s fuse.',
      'LV.3: Dashing past Kegs detonates them after 0.25s.',
    ],
  }),
  makeMut({
    id: 'thermal_draft',
    name: 'THERMAL DRAFT',
    family: 'PYRO',
    rarity: 'COMMON',
    hookTag: 'ON BLAST',
    desc: 'Scoring any blast or Keg kill refunds 45% of Phase Dash cooldown.',
    levelDescs: [
      'LV.1: Refunds 45% Dash CD on blast kill.',
      'LV.2: Refunds 70% Dash CD.',
      'LV.3: Full Dash reset on blast kill.',
    ],
  }),
  makeMut({
    id: 'cinder_wake',
    name: 'CINDER WAKE',
    family: 'PYRO',
    rarity: 'RARE',
    hookTag: 'ON DASH',
    desc: 'Phase-Dashing drops delayed ember mines along your dash trail.',
    levelDescs: [
      'LV.1: Drops 1 ember mine mid-dash.',
      'LV.2: Drops 2 ember mines along dash path.',
      'LV.3: Drops 3 wide 80px ember mines.',
    ],
    hooks: {
      onRoomStart(ctx) { ctx.mutState.wasDashing = false; },
      onTick(ctx) {
        const dashing = ctx.player.dashTimer > 0;
        if (dashing && !ctx.mutState.wasDashing) {
          const lv = ctx.getLevel?.('cinder_wake') || 1;
          ctx.mutationFx.spawnPhantomMine?.(ctx.player.x, ctx.player.y, lv >= 3 ? 80 : 58, false);
          if (lv >= 2) ctx.mutationFx.spawnPhantomMine?.(ctx.player.x + 12, ctx.player.y + 12, lv >= 3 ? 80 : 58, false);
        }
        ctx.mutState.wasDashing = dashing;
      },
    },
  }),
  makeMut({
    id: 'flashpoint',
    name: 'FLASHPOINT',
    family: 'PYRO',
    rarity: 'OVERPRINT',
    hookTag: 'ON KEG',
    desc: 'Detonating a Keg at x3+ Parry Chain doubles its blast ring & wipes mageOrbs.',
    levelDescs: [
      'LV.1: 1.5x Keg blast at x3+ Chain & clears orbs.',
      'LV.2: 1.85x Keg blast at x2+ Chain.',
      'LV.3: 2.0x Keg blast at any Chain.',
    ],
  }),
  makeMut({
    id: 'concussion_soot',
    name: 'CONCUSSION SOOT',
    family: 'PYRO',
    rarity: 'COMMON',
    hookTag: 'ON BLAST',
    desc: 'Surviving enemies caught near a blast (130px) stagger wide open for 0.7s.',
    levelDescs: [
      'LV.1: Staggers enemies within 130px for 0.7s.',
      'LV.2: Staggers within 170px for 1.0s.',
      'LV.3: Strips Aegis shields & staggers for 1.3s.',
    ],
  }),

  // ==========================================================
  // FAMILY IV: TEMPO // BLADE (#31-#40)
  // ==========================================================
  makeMut({
    id: 'overclocked_ring',
    name: 'OVERCLOCKED RING',
    family: 'TEMPO',
    rarity: 'RARE',
    hookTag: 'ON PARRY',
    desc: 'Widens Parry ring + emits shockwave pushback (Lv.3 resets Dash on Parry).',
    levelDescs: [
      'LV.1: +25% Parry ring radius.',
      'LV.2: +35% Parry ring + 130px shockwave pushback.',
      'LV.3: +45% Parry ring & resets Phase Dash on every Parry.',
    ],
    hooks: {
      onParry(ctx) {
        if (!ctx.parrySuccess) return;
        const lv = ctx.getLevel?.('overclocked_ring') || 1;
        if (lv >= 2) {
          ctx.mutationFx.spawnShockRing(ctx.player.x, ctx.player.y, 130, '#E63946');
          for (const e of ctx.enemies) {
            if (!e.alive) continue;
            const d = Math.hypot(e.x - ctx.player.x, e.y - ctx.player.y);
            if (d <= 145 && d > 1) {
              e.x += ((e.x - ctx.player.x) / d) * 44;
              e.y += ((e.y - ctx.player.y) / d) * 44;
            }
          }
        }
        if (lv >= 3) ctx.resetDashCooldown?.();
      },
    },
  }),
  makeMut({
    id: 'ink_afterimage',
    name: 'INK AFTERIMAGE',
    family: 'TEMPO',
    rarity: 'COMMON',
    hookTag: 'ON DASH',
    desc: 'Phase-Dashing leaves a hollow decoy (1.5s) that pops on contact.',
    levelDescs: [
      'LV.1: Leaves an ink decoy that pops for 60px.',
      'LV.2: Decoy pops for 85px & erases orbs.',
      'LV.3: Decoy fires 2 glass splinters on pop.',
    ],
    hooks: {
      onTick(ctx) {
        if (ctx.player.dashTimer > 0 && !ctx.mutState.afterimageSpawned) {
          ctx.mutState.afterimageSpawned = true;
          ctx.mutationFx.spawnPhantomMine?.(ctx.player.x, ctx.player.y, 65, false);
        } else if (ctx.player.dashTimer <= 0) {
          ctx.mutState.afterimageSpawned = false;
        }
      },
    },
  }),
  makeMut({
    id: 'slipstream_graze',
    name: 'SLIPSTREAM GRAZE',
    family: 'TEMPO',
    rarity: 'COMMON',
    hookTag: 'ON DASH',
    desc: 'Phase-Dashing tight past an enemy slows them and bumps Style meter.',
    levelDescs: [
      'LV.1: Dashing within 75px slows foes & +12 Style.',
      'LV.2: Graze radius 95px & +20 Style.',
      'LV.3: Graze stuns foes for 0.6s & +30 Style.',
    ],
  }),
  makeMut({
    id: 'parry_needle',
    name: 'PARRY NEEDLE',
    family: 'TEMPO',
    rarity: 'OVERPRINT',
    hookTag: 'ON PARRY',
    desc: 'Parrying at x3+ Chain launches a fast secondary phantom needle down your aim.',
    levelDescs: [
      'LV.1: Launches 1 piercing phantom needle at x3+ Chain.',
      'LV.2: Launches at x2+ Chain.',
      'LV.3: Launches 2 fanned needles on every Parry.',
    ],
    hooks: {
      onParry(ctx) {
        if (!ctx.parrySuccess) return;
        const lv = ctx.getLevel?.('parry_needle') || 1;
        const req = lv >= 3 ? 1 : (lv >= 2 ? 2 : 3);
        if ((ctx.player.parryChain || 0) >= req) {
          const ang = ctx.redirectAngle ?? ctx.player.moveAngle ?? 0;
          ctx.mutationFx.spawnPrismPhantom(ctx.player.x, ctx.player.y, ang, true);
          if (lv >= 3) ctx.mutationFx.spawnPrismPhantom(ctx.player.x, ctx.player.y, ang + 0.14, true);
        }
      },
    },
  }),
  makeMut({
    id: 'chain_momentum',
    name: 'CHAIN MOMENTUM',
    family: 'TEMPO',
    rarity: 'COMMON',
    hookTag: 'ON KILL',
    desc: 'Scoring a kill within 0.5s of a Parry extends your Parry Chain.',
    levelDescs: [
      'LV.1: Quick post-Parry kills extend Parry Chain.',
      'LV.2: Window widens to 0.85s.',
      'LV.3: Also trims 0.4s off Phase Dash CD.',
    ],
  }),
  makeMut({
    id: 'rift_step',
    name: 'RIFT STEP',
    family: 'TEMPO',
    rarity: 'RARE',
    hookTag: 'ON SLIT',
    desc: 'Sending your bullet through a Wall-Warp Slit refunds 45% of Dash cooldown.',
    levelDescs: [
      'LV.1: Slit warps refund 45% Dash CD.',
      'LV.2: Slit warps refund 75% Dash CD.',
      'LV.3: Slit warps fully reset Phase Dash.',
    ],
  }),
  makeMut({
    id: 'counter_pulse',
    name: 'COUNTER-PULSE',
    family: 'TEMPO',
    rarity: 'RARE',
    hookTag: 'ON PARRY',
    desc: 'Every Parry erases mageOrbs inside 140px and turns each into +1 Ink Shard.',
    levelDescs: [
      'LV.1: Erases orbs within 140px -> +1 Shard each.',
      'LV.2: Radius 190px -> +1 Shard each.',
      'LV.3: Radius 240px & stuns nearby foes.',
    ],
    hooks: {
      onParry(ctx) {
        if (!ctx.parrySuccess || !ctx.mutationFx.mageOrbs) return;
        const lv = ctx.getLevel?.('counter_pulse') || 1;
        const rad = lv >= 3 ? 240 : (lv >= 2 ? 190 : 140);
        let cleared = 0;
        for (let i = ctx.mutationFx.mageOrbs.length - 1; i >= 0; i--) {
          const o = ctx.mutationFx.mageOrbs[i];
          if (Math.hypot(o.x - ctx.player.x, o.y - ctx.player.y) <= rad) {
            ctx.mutationFx.mageOrbs.splice(i, 1);
            cleared += 1;
          }
        }
        if (cleared > 0 && ctx.addInkShards) ctx.addInkShards(cleared);
      },
    },
  }),
  makeMut({
    id: 'duelists_edge',
    name: "DUELIST'S EDGE",
    family: 'TEMPO',
    rarity: 'COMMON',
    hookTag: 'ON DUEL',
    desc: 'Winning a Ronin rally or hitting an exposed Crucible jumps Parry Chain +2.',
    levelDescs: [
      'LV.1: +2 Parry Chain on Ronin/Crucible break.',
      'LV.2: +3 Parry Chain & +25 Style.',
      'LV.3: Instant Dash reset on Ronin kill.',
    ],
  }),
  makeMut({
    id: 'hairline_reflex',
    name: 'HAIRLINE REFLEX',
    family: 'TEMPO',
    rarity: 'OVERPRINT',
    hookTag: 'ON PARRY',
    desc: 'Parrying right before a hit triggers a 0.4s micro-slowdown (6s CD).',
    levelDescs: [
      'LV.1: 0.4s micro-slowdown (6s CD).',
      'LV.2: 0.55s slowdown (4.5s CD).',
      'LV.3: 0.7s slowdown (3.5s CD) & +20 Style.',
    ],
  }),
  makeMut({
    id: 'blitz_opener',
    name: 'BLITZ OPENER',
    family: 'TEMPO',
    rarity: 'RARE',
    hookTag: 'ON ROOM',
    desc: 'First 3.5s of every combat room: half Dash CD & opening shot +1 Tier.',
    levelDescs: [
      'LV.1: Half Dash CD for 3.5s & +1 opening Tier.',
      'LV.2: Half Dash CD for 5.0s.',
      'LV.3: Phase Dash damages non-shielded foes on contact.',
    ],
  }),

  // ==========================================================
  // FAMILY V: GREED // GILD (#41-#50)
  // ==========================================================
  makeMut({
    id: 'siphon_edge',
    name: 'SIPHON EDGE',
    family: 'GREED',
    rarity: 'COMMON',
    hookTag: 'ON KILL',
    desc: 'High-tier and combo kills burst extra Ink Shards and spike Style.',
    levelDescs: [
      'LV.1: Tier 2+ kills drop +1 Ink Shard.',
      'LV.2: Any combo kill drops +1 Shard & +15 Style.',
      'LV.3: Drops +2 Shards & +25% Score mult.',
    ],
    hooks: {
      onKill(ctx) {
        const lv = ctx.getLevel?.('siphon_edge') || 1;
        if ((ctx.bullet?.tier >= 2 || (ctx.player.parryChain || 0) >= 2) && ctx.spawnShardsBurst) {
          ctx.spawnShardsBurst(ctx.enemy.x, ctx.enemy.y, lv >= 3 ? 2 : 1, 0xF5B841);
        }
      },
    },
  }),
  makeMut({
    id: 'coin_shot',
    name: 'COIN SHOT',
    family: 'GREED',
    rarity: 'RARE',
    hookTag: 'ON SHARD',
    desc: 'Every 10 Ink Shards collected mid-room fires a fast golden homing coin.',
    levelDescs: [
      'LV.1: Fires 1 homing coin per 10 Shards.',
      'LV.2: Fires 1 homing coin per 7 Shards.',
      'LV.3: Fires 2 homing coins per 6 Shards.',
    ],
  }),
  makeMut({
    id: 'gilded_mint',
    name: 'GILDED MINT',
    family: 'GREED',
    rarity: 'OVERPRINT',
    hookTag: 'PASSIVE',
    desc: 'Collecting 35 Ink Shards in an Act forges 1 free Gilded Guard.',
    levelDescs: [
      'LV.1: Free Gilded Guard every 35 Shards.',
      'LV.2: Free Gilded Guard every 25 Shards.',
      'LV.3: Also heals +1 HP if below max.',
    ],
  }),
  makeMut({
    id: 'style_weight',
    name: 'STYLE WEIGHT',
    family: 'GREED',
    rarity: 'COMMON',
    hookTag: 'PASSIVE',
    desc: 'Holding A / S / CROWN Style Rank expands your bullet hitbox cleanly.',
    levelDescs: [
      'LV.1: +15% bullet radius at A+ Style.',
      'LV.2: +25% bullet radius at A+ Style.',
      'LV.3: +35% bullet radius at B+ Style.',
    ],
  }),
  makeMut({
    id: 'wax_bounty',
    name: 'WAX BOUNTY',
    family: 'GREED',
    rarity: 'COMMON',
    hookTag: 'ON ROOM',
    desc: 'Each room stamps 1 enemy in gold ink—killing it pops 3x Ink Shards.',
    levelDescs: [
      'LV.1: 1 marked enemy drops +3 bonus Shards.',
      'LV.2: +5 bonus Shards & +500 Score.',
      'LV.3: 2 marked enemies per room.',
    ],
  }),
  makeMut({
    id: 'heavy_purse',
    name: 'HEAVY PURSE',
    family: 'GREED',
    rarity: 'COMMON',
    hookTag: 'PASSIVE',
    desc: 'Every 50 unspent Ink Shards boosts bullet speed +5% (caps at +25%).',
    levelDescs: [
      'LV.1: +5% speed per 50 Shards (max +25%).',
      'LV.2: +7% speed per 50 Shards (max +35%).',
      'LV.3: +10% speed per 50 Shards (max +40%).',
    ],
  }),
  makeMut({
    id: 'explosive_vault',
    name: 'EXPLOSIVE VAULT',
    family: 'GREED',
    rarity: 'RARE',
    hookTag: 'ON GUARD',
    desc: 'Breaking a Gilded Guard or losing HP bursts 8 golden shards outward.',
    levelDescs: [
      'LV.1: Bursts 8 golden shards on Guard break/hit.',
      'LV.2: Bursts 12 golden shards & clears orbs.',
      'LV.3: Bursts 14 piercing golden shards.',
    ],
  }),
  makeMut({
    id: 'market_regular',
    name: 'MARKET REGULAR',
    family: 'GREED',
    rarity: 'COMMON',
    hookTag: 'ON MARKET',
    desc: 'Buying any Black Market pedestal grants +1 Draft Reroll for the run.',
    levelDescs: [
      'LV.1: +1 Reroll per Market purchase.',
      'LV.2: +1 Reroll & -10% Market prices.',
      'LV.3: +2 Rerolls on your first Market purchase.',
    ],
  }),
  makeMut({
    id: 'clean_tip',
    name: 'CLEAN TIP',
    family: 'GREED',
    rarity: 'COMMON',
    hookTag: 'ON CLEAR',
    desc: 'Clearing a room Flawless drops a glowing +12 Ink Shard cache.',
    levelDescs: [
      'LV.1: +12 Ink Shards on Flawless clear.',
      'LV.2: +18 Ink Shards on Flawless clear.',
      'LV.3: +24 Ink Shards & +25 Style.',
    ],
    hooks: {
      onRoomClear(ctx) {
        if (!ctx.tookDamageThisRoom && ctx.addInkShards) {
          const lv = ctx.getLevel?.('clean_tip') || 1;
          ctx.addInkShards(lv >= 3 ? 24 : (lv >= 2 ? 18 : 12));
        }
      },
    },
  }),
  makeMut({
    id: 'liquid_gold',
    name: 'LIQUID GOLD',
    family: 'GREED',
    rarity: 'RARE',
    hookTag: 'ON SHARD',
    desc: 'Every Ink Shard collected refills +2.5% Style meter & trims 0.08s Dash CD.',
    levelDescs: [
      'LV.1: +2.5% Style & -0.08s Dash CD per Shard.',
      'LV.2: +4% Style & -0.12s Dash CD per Shard.',
      'LV.3: +6% Style & -0.16s Dash CD per Shard.',
    ],
  }),

  // ==========================================================
  // FAMILY VI: HEX // VOID (#51-#60)
  // ==========================================================
  makeMut({
    id: 'cursed_crown',
    name: 'CURSED CROWN',
    family: 'HEX',
    rarity: 'CURSED',
    hookTag: 'PASSIVE',
    desc: 'High-risk multiplier: +35% Score & +15% faster shots.',
    levelDescs: [
      'LV.1: +35% Score & +15% bullet speed.',
      'LV.2: +55% Score & +20% bullet speed.',
      'LV.3: +80% Score & +25% bullet speed.',
    ],
  }),
  makeMut({
    id: 'rift_overcharge',
    name: 'RIFT OVERCHARGE',
    family: 'HEX',
    rarity: 'RARE',
    hookTag: 'ON SLIT',
    desc: 'Passing through a Wall-Warp Slit jumps your bullet +1 Tier (up to Tier 3).',
    levelDescs: [
      'LV.1: Slit warps jump +1 Tier.',
      'LV.2: Slit warps jump +1 Tier & +12% speed.',
      'LV.3: Slit warps snap straight to Tier 3.',
    ],
  }),
  makeMut({
    id: 'void_wire',
    name: 'VOID WIRE',
    family: 'HEX',
    rarity: 'COMMON',
    hookTag: 'ON SLIT',
    desc: 'Warping through a Slit stretches a lethal ink wire across the opening (2.5s).',
    levelDescs: [
      'LV.1: Stretches a 2.5s lethal wire across the Slit.',
      'LV.2: Wire lasts 4.0s & widens +16px.',
      'LV.3: Wires connect both paired Slits briefly.',
    ],
  }),
  makeMut({
    id: 'blood_pact',
    name: 'BLOOD PACT',
    family: 'HEX',
    rarity: 'CURSED',
    hookTag: 'ON ROOM',
    desc: 'Entering a room at 1 HP starts you at x3 Parry Chain (Shield Break).',
    levelDescs: [
      'LV.1: At 1 HP, start rooms at x3 Chain.',
      'LV.2: Triggers at <=2 HP & +50% Style gain.',
      'LV.3: Triggers at <=2 HP & starts at x5 Chain.',
    ],
    hooks: {
      onRoomStart(ctx) {
        const lv = ctx.getLevel?.('blood_pact') || 1;
        const hpReq = lv >= 2 ? 2 : 1;
        if (ctx.player.hp <= hpReq) {
          ctx.player.parryChain = Math.max(ctx.player.parryChain, lv >= 3 ? 5 : 3);
        }
      },
    },
  }),
  makeMut({
    id: 'hex_orbit',
    name: 'HEX ORBIT',
    family: 'HEX',
    rarity: 'RARE',
    hookTag: 'ON TICK',
    desc: 'Orbiting ink plates circle you, blocking mageOrbs & slicing close foes.',
    levelDescs: [
      'LV.1: 1 orbiting ink plate.',
      'LV.2: 2 orbiting ink plates.',
      'LV.3: 3 orbiting ink plates + Boss chip.',
    ],
  }),
  makeMut({
    id: 'gravity_pinch',
    name: 'GRAVITY PINCH',
    family: 'HEX',
    rarity: 'COMMON',
    hookTag: 'ON BOUNCE',
    desc: 'Wall bounces briefly pull nearby enemies inward toward the bounce point.',
    levelDescs: [
      'LV.1: Pulls foes within 130px toward bounce.',
      'LV.2: Pulls foes within 175px.',
      'LV.3: Pulls within 220px & stuns 0.35s.',
    ],
    hooks: {
      onBounce(ctx) {
        if (!ctx.bullet?.isPrimary) return;
        const lv = ctx.getLevel?.('gravity_pinch') || 1;
        const rad = lv >= 3 ? 220 : (lv >= 2 ? 175 : 130);
        const bx = ctx.bouncePoint?.x ?? ctx.bullet.x;
        const by = ctx.bouncePoint?.y ?? ctx.bullet.y;
        for (const e of ctx.enemies) {
          if (!e.alive || e.spawningTimer > 0) continue;
          const dx = bx - e.x;
          const dy = by - e.y;
          const d = Math.hypot(dx, dy);
          if (d > 8 && d <= rad) {
            e.x += (dx / d) * 26;
            e.y += (dy / d) * 26;
          }
        }
      },
    },
  }),
  makeMut({
    id: 'null_slit',
    name: 'NULL SLIT',
    family: 'HEX',
    rarity: 'COMMON',
    hookTag: 'ON TICK',
    desc: 'Wall-Warp Slits vacuum in nearby enemy mageOrbs and delete them.',
    levelDescs: [
      'LV.1: Slits erase mageOrbs within 95px.',
      'LV.2: Radius 140px.',
      'LV.3: Radius 180px & converts erased orbs to Shards.',
    ],
  }),
  makeMut({
    id: 'vampiric_ink',
    name: 'VAMPIRIC INK',
    family: 'HEX',
    rarity: 'OVERPRINT',
    hookTag: 'ON KILL',
    desc: 'Every 18 kills restores +1 missing HP (or 1 Gilded Guard if full, max 1/Act).',
    levelDescs: [
      'LV.1: Restores +1 HP (or Guard) every 18 kills.',
      'LV.2: Triggers every 14 kills.',
      'LV.3: Triggers every 10 kills.',
    ],
    hooks: {
      onRoomStart(ctx) { if (ctx.mutState.vampKills === undefined) ctx.mutState.vampKills = 0; },
      onReset(ctx) { ctx.mutState.vampKills = 0; ctx.mutState.vampUsed = false; },
      onKill(ctx) {
        if (ctx.mutState.vampUsed) return;
        const lv = ctx.getLevel?.('vampiric_ink') || 1;
        const req = lv >= 3 ? 10 : (lv >= 2 ? 14 : 18);
        ctx.mutState.vampKills = (ctx.mutState.vampKills || 0) + 1;
        if (ctx.mutState.vampKills >= req) {
          ctx.mutState.vampKills = 0;
          ctx.mutState.vampUsed = true;
          if (ctx.player.hp < ctx.player.maxHp && ctx.player.crownId !== 'glass') {
            ctx.player.hp = Math.min(ctx.player.maxHp, ctx.player.hp + 1);
            ctx.audio.playHeal?.();
          } else {
            ctx.player.gildedGuard = Math.max(ctx.player.gildedGuard || 0, 1);
            ctx.audio.playShieldClang?.();
          }
        }
      },
    },
  }),
  makeMut({
    id: 'misprint_echo',
    name: 'MISPRINT ECHO',
    family: 'HEX',
    rarity: 'RARE',
    hookTag: 'ON KILL',
    desc: 'Kills have a 25% chance to echo a lethal cut onto the nearest neighbor.',
    levelDescs: [
      'LV.1: 25% chance to echo-kill nearest foe (<140px).',
      'LV.2: 40% chance (<180px).',
      'LV.3: 55% chance (<220px).',
    ],
    hooks: {
      onKill(ctx) {
        if (!ctx.enemy) return;
        const lv = ctx.getLevel?.('misprint_echo') || 1;
        const chance = lv >= 3 ? 0.55 : (lv >= 2 ? 0.40 : 0.25);
        const reach = lv >= 3 ? 220 : (lv >= 2 ? 180 : 140);
        if (Math.random() > chance) return;
        let best = null;
        let bestD = reach;
        for (const e of ctx.enemies) {
          if (!e.alive || e === ctx.enemy || e.spawningTimer > 0) continue;
          const d = Math.hypot(e.x - ctx.enemy.x, e.y - ctx.enemy.y);
          if (d <= bestD) { bestD = d; best = e; }
        }
        if (best) {
          ctx.mutationFx.spawnTetherWire(ctx.enemy.x, ctx.enemy.y, best.x, best.y);
          if (best.type !== 'CRUCIBLE') ctx.killEnemy(best, false);
        }
      },
    },
  }),
  makeMut({
    id: 'blank_page',
    name: 'BLANK PAGE',
    family: 'HEX',
    rarity: 'OVERPRINT',
    hookTag: 'ON GUARD',
    desc: 'When a Gilded Guard shatters, enemies freeze solid in white ink for 0.85s.',
    levelDescs: [
      'LV.1: Freezes enemies for 0.85s on Guard break.',
      'LV.2: Freezes for 1.25s.',
      'LV.3: Freezes for 1.6s & clears all mageOrbs.',
    ],
  }),
];

export const MUTATION_BY_ID = Object.fromEntries(MUTATIONS.map((m) => [m.id, m]));

export const OVERDRIVE_BOOSTS = [
  {
    id: '__od_vitality',
    name: 'OVERDRIVE VITALITY',
    family: 'GREED',
    rarity: 'RARE',
    hookTag: 'LOOP',
    color: '#2DD4BF',
    desc: '+1 Max HP & full heal for the next Overdrive loop.',
    iconSvg: FAMILY_ICONS.GREED,
  },
  {
    id: '__od_thrust',
    name: 'OVERDRIVE THRUST',
    family: 'TEMPO',
    rarity: 'RARE',
    hookTag: 'LOOP',
    color: '#38BDF8',
    desc: '+12% move speed permanently across Overdrive loops.',
    iconSvg: FAMILY_ICONS.TEMPO,
  },
  {
    id: '__od_edge',
    name: 'OVERDRIVE EDGE',
    family: 'VOLT',
    rarity: 'RARE',
    hookTag: 'LOOP',
    color: '#F5B841',
    desc: '+15% parry radius & +2,500 bonus points immediately.',
    iconSvg: FAMILY_ICONS.VOLT,
  },
];

export function getMutationLevelBreakdown(mut) {
  if (!mut) return [];
  const arr = Array.isArray(mut.levelDescs) ? mut.levelDescs : [mut.desc];
  return arr.map((text, idx) => ({ level: idx + 1, text }));
}

export function createMutationManager(hookBus) {
  const mutState = {};
  const ownedIds = [];
  const levels = {};

  function getLevel(id) {
    return levels[id] || 0;
  }

  function hasMutation(id) {
    return ownedIds.includes(id);
  }

  function hasFamilyResonance(family, tier = 2) {
    const counts = getFamilyCounts(ownedIds, MUTATION_BY_ID);
    return (counts[family] || 0) >= tier;
  }

  function getActiveSynergyList() {
    return getActiveSynergies(ownedIds, MUTATION_BY_ID);
  }

  function hasSynergy(synergyId) {
    return getActiveSynergies(ownedIds, MUTATION_BY_ID).some((s) => s.id === synergyId);
  }

  function getLevelDesc(mut, lv) {
    if (!mut) return '';
    if (Array.isArray(mut.levelDescs) && mut.levelDescs[lv - 1]) {
      return mut.levelDescs[lv - 1];
    }
    return mut.desc || '';
  }

  function grantMutation(id, maxAllowedLevel = 3) {
    const mut = MUTATION_BY_ID[id];
    if (!mut) return { newSynergies: [], level: 0, upgraded: false };

    const prevSyns = getActiveSynergies(ownedIds, MUTATION_BY_ID).map((s) => s.id);
    const cap = Math.max(3, Math.min(4, maxAllowedLevel || 3));
    if (ownedIds.includes(id)) {
      const cur = levels[id] || 1;
      if (cur < cap) {
        levels[id] = cur + 1;
        return { newSynergies: [], level: levels[id], upgraded: true };
      }
      return { newSynergies: [], level: cur, upgraded: false };
    }

    ownedIds.push(id);
    levels[id] = 1;
    hookBus.registerMutationHooks(mut);
    const newSynergies = checkNewSynergies(ownedIds, prevSyns, MUTATION_BY_ID);
    return { newSynergies, level: 1, upgraded: false };
  }

  function removeMutation(id) {
    const idx = ownedIds.indexOf(id);
    if (idx === -1) return false;
    ownedIds.splice(idx, 1);
    delete levels[id];
    hookBus.unregisterMutationHooks(id);
    return true;
  }

  function clearAll() {
    ownedIds.length = 0;
    for (const k of Object.keys(levels)) delete levels[k];
    for (const k of Object.keys(mutState)) delete mutState[k];
    hookBus.clearAllMutationHooks();
  }

  function getOwnedList() {
    return ownedIds.map((id) => MUTATION_BY_ID[id]).filter(Boolean);
  }

  function getStatusBadge() {
    const syns = getActiveSynergyList();
    if (syns.length > 0) return `${syns[0].name} (+${ownedIds.length} MUT)`;
    if (ownedIds.length === 0) return 'NO MUTATIONS';
    return ownedIds.map((id) => `${MUTATION_BY_ID[id]?.name || id} L${levels[id] || 1}`).join(' · ');
  }

  function decorateCard(mut) {
    const curLv = levels[mut.id] || 1;
    const nextLevel = hasMutation(mut.id) ? Math.min(4, curLv + 1) : 1;
    return {
      ...mut,
      offerLevel: nextLevel,
      isUpgrade: nextLevel > 1,
      desc: nextLevel === 4 ? `LV.4 MASTERWORK: Peak overcharge on ${mut.name}.` : getLevelDesc(mut, nextLevel),
    };
  }

  function pickFrom(pool, available, picked, rngNext) {
    if (!pool || pool.length === 0) return false;
    const chosen = pool[Math.floor(rngNext() * pool.length)];
    picked.push(decorateCard(chosen));
    const idx = available.indexOf(chosen);
    if (idx !== -1) available.splice(idx, 1);
    return true;
  }

  // Smart 3-Slot Draft:
  // Slot 1 (Core): ~65% upgrade of owned or same-family card
  // Slot 2 (Combo): Duo Synergy closer (unowned family) or complementary family
  // Slot 3 (Wildcard): Open 60-card pool (higher OVERPRINT / RARE odds)
  function rollDraftCards(roomNum, rngNext = Math.random, maxCards = 3, excludeIds = [], loopCount = 1, partnerIds = [], options = {}) {
    const banishedSet = new Set(Array.isArray(options.banishedIds) ? options.banishedIds : []);
    const capLv = options.allowMasterwork ? 4 : 3;
    const allUnowned = MUTATIONS.filter((m) => !hasMutation(m.id) && !banishedSet.has(m.id));
    const upgradeable = MUTATIONS.filter((m) => hasMutation(m.id) && (levels[m.id] || 1) < capLv);
    const fullPool = allUnowned.concat(upgradeable);
    if (fullPool.length === 0) {
      return OVERDRIVE_BOOSTS.slice(0, maxCards);
    }

    const exclSet = new Set(excludeIds);
    const nonExcluded = fullPool.filter((m) => !exclSet.has(m.id));
    const available = (nonExcluded.length >= maxCards ? nonExcluded : fullPool).slice();
    const picked = [];
    const ownedFams = getOwnedFamiliesSet(ownedIds, MUTATION_BY_ID);
    const partnerSet = new Set(Array.isArray(partnerIds) ? partnerIds : []);

    // Slot 1 (Core): Upgrade or same-family card (~65% + upgradeOddsBoost)
    if (picked.length < maxCards) {
      if (options.guaranteeUpgrade) {
        const upgAvail = available.filter((m) => hasMutation(m.id));
        pickFrom(upgAvail, available, picked, rngNext);
      } else {
        const coreChance = Math.min(0.92, 0.65 + (options.upgradeOddsBoost || 0));
        const upgAvail = available.filter((m) => hasMutation(m.id));
        const sameFamAvail = available.filter((m) => !hasMutation(m.id) && ownedFams.has(m.family));
        if (rngNext() < coreChance && (upgAvail.length > 0 || sameFamAvail.length > 0)) {
          const corePool = upgAvail.length > 0 && (sameFamAvail.length === 0 || rngNext() < 0.6)
            ? upgAvail
            : sameFamAvail;
          pickFrom(corePool, available, picked, rngNext);
        }
      }
    }

    // Slot 2 (Combo): If odd number of owned mutations (1,3,5...), prioritize 2nd half of pair!
    if (picked.length < maxCards) {
      const pendingPartnerId = ownedIds.length % 2 === 1 ? ownedIds[ownedIds.length - 1] : null;
      const pendingFam = pendingPartnerId ? MUTATION_BY_ID[pendingPartnerId]?.family : null;
      const duoPool = pendingFam
        ? available.filter((m) => !hasMutation(m.id) && m.family !== pendingFam)
        : available.filter((m) => !hasMutation(m.id) && !ownedFams.has(m.family) && ownedFams.size > 0);
      const partnerPool = available.filter((m) => !hasMutation(m.id) && partnerSet.has(m.id));
      if (options.guaranteeVaultReward && (duoPool.length > 0 || partnerPool.length > 0)) {
        pickFrom(duoPool.length > 0 ? duoPool : partnerPool, available, picked, rngNext);
      } else if (duoPool.length > 0) {
        pickFrom(duoPool, available, picked, rngNext);
      } else if (partnerPool.length > 0) {
        pickFrom(partnerPool, available, picked, rngNext);
      }
    }

    // Slot 3+ (Wildcard): Full 60-card pool with boosted OVERPRINT / RARE odds
    let guard = 0;
    while (picked.length < maxCards && available.length > 0 && ++guard < 64) {
      const allowCursed = roomNum >= 2;
      const nonCursed = available.filter((m) => m.rarity !== 'CURSED');
      const cursed = available.filter((m) => m.rarity === 'CURSED');
      const highTier = nonCursed.filter((m) => m.rarity === 'OVERPRINT' || m.rarity === 'RARE');

      let candidatePool = nonCursed.length > 0 ? nonCursed : available;
      if (allowCursed && cursed.length > 0 && rngNext() < 0.14) {
        candidatePool = cursed;
      } else if (highTier.length > 0 && rngNext() < 0.45) {
        candidatePool = highTier;
      }
      pickFrom(candidatePool, available, picked, rngNext);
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
    hasFamilyResonance,
    getFamilyCounts: () => getFamilyCounts(ownedIds, MUTATION_BY_ID),
    getActiveResonances: () => getActiveResonances(ownedIds, MUTATION_BY_ID),
    grantMutation,
    removeMutation,
    clearAll,
    getOwnedList,
    getActiveSynergyList,
    getStatusBadge,
    rollDraftCards,
  };
}
