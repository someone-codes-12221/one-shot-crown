import * as PIXI from 'pixi.js';
import gsap from 'gsap';
import {
  ARENA_WIDTH,
  ARENA_HEIGHT,
  ARENA_BOUNDS,
  getDraftRoomsForLoop,
  getGreedRoomsForLoop,
  COLORS,
  TIER_CONFIG,
  PHYSICS_CONFIG,
  BULLET_CONFIG,
  PARRY_CONFIG,
  SLOWMO_CONFIG,
  BOSS_CONFIG,
} from './config.js';
import { ROOMS, getRoomDef, ROMAN_NUMERALS } from './arenas.js?v=2.8.1';
import {
  ENEMY_TYPES,
  findFairSpawnPosition,
  createEnemyInstance,
  updateEnemyAI,
} from './enemies.js?v=2.8.1';
import {
  buildArenaContainer,
  createPlayerRig,
  createEnemyRig,
  createBulletRig,
  createSparkPool,
  createDustPool,
  createAimLaser,
  createJoystickVisual,
  createMutationFxLayer,
  createCutFrameLayer,
  createRoomTransitionLayer,
  createFloorChalkLayer,
  createInkShardsLayer,
  createRoomDoorsLayer,
  createBlackMarketLayer,
  createThresholdHandsLayer,
} from './sprites.js?v=2.8.1';
import { createBossRig } from './bossVisuals.js?v=2.8.1';
import { createArbiterBoss } from './boss.js?v=2.8.1';
import { createInputController } from './input.js';
import {
  resolveCircleArenaSegments,
  resolveCircleVoidZones,
  separateEnemies,
  stepBulletPhysics,
  stepSecondaryProjectiles,
  castAimRay,
  castPlayerAimRay,
  stepPlayerProjectile,
  applyMagneticYank,
  applyHeavySnapGrapple,
  checkArmoredRamEnemies,
  pointToSegmentDistSq,
  findParryLockTarget,
  checkParryCatch,
  computeParryRedirectAngle,
  checkTier3SelfHit,
  checkHostileBulletHit,
  checkPlayerEnemyContact,
  checkLanceBeamHit,
  checkSlitSniperBeamHit,
  checkCruciblePulseHit,
  checkBossCleaveHit,
  checkBossInkWaveHit,
  checkBossChalkLineHit,
  checkBossRiftTearHit,
} from './physics.js?v=2.8.1';
import { createPlayer, createBullet } from './entities.js';
import { createFxManager } from './fx.js';
import { createAudioEngine } from './audio.js';
import { createMusicEngine } from './music.js';
import { createHookBus } from './hooks.js';
import { MUTATIONS, MUTATION_BY_ID, createMutationManager } from './mutations.js?v=2.8.1';
import { createDraftAndHudUI } from './ui.js?v=2.8.1';
import { createDebugConsole } from './debugConsole.js';
import { createRunRNG } from './rng.js';
import { createRecordsManager } from './records.js';
import { CROWNS, getCrownDef } from './crowns.js';
import { DECREES, computeRunScoreMultiplier } from './decrees.js';
import { SYNERGIES, SYNERGY_ORDER, getActiveSynergies, checkNewSynergies } from './synergies.js?v=2.8.1';
import { getOwnedFamiliesSet } from './families.js?v=2.8.1';
import { rollGreedDeals } from './greed.js';
import { PALETTES, getPaletteDef } from './palettes.js';
import { createAltarManager, computeCrownShardReward } from './altar.js?v=2.8.1';
import { isBlackMarketRoom, rollNextDoors, rollBlackMarketOffers } from './doors.js?v=2.8.1';
import { generateActMap } from './actMap.js';
import {
  resetStyleRank,
  addStyle,
  penalizeStyle,
  updateStyleRank,
  warmStyleMeter,
  setStyleRankDebug,
  getStyleSnapshot,
} from './styleRank.js';

const KILL_POINTS = {
  DART: 100,
  AEGIS: 180,
  LANCE: 180,
  VEX: 220,
  RONIN: 240,
  RAM: 600,
  RIFT_BLADE: 220,
  PRISM_MAGE: 240,
  SLIT_SNIPER: 260,
  BULWARK: 320,
  CRUCIBLE: 380,
};

// Stop localhost Service Worker cache poisoning during local dev; register SW on GitHub Pages / prod
if (typeof window !== 'undefined' && navigator.serviceWorker) {
  try {
    if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') {
      navigator.serviceWorker.getRegistrations?.().then((regs) => {
        regs.forEach((r) => r.unregister());
      }).catch(() => {});
    } else {
      let reloaded = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloaded) return;
        try {
          if (sessionStorage.getItem('osc_sw_reloaded_v151') === '1') return;
          sessionStorage.setItem('osc_sw_reloaded_v151', '1');
        } catch { /* guard */ }
        reloaded = true;
        location.reload();
      });
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js', { scope: './', updateViaCache: 'none' })
          .then((reg) => reg.update?.())
          .catch(() => {});
      });
    }
  } catch { /* guard */ }
}

let crashGuardBanner = null;
function showCrashGuardBanner(messageOrErr, source = '', lineno = 0) {
  try {
    let message = messageOrErr;
    let src = source;
    let line = lineno;
    if (messageOrErr && typeof messageOrErr === 'object') {
      message = messageOrErr.message || String(messageOrErr);
      if (!src && typeof messageOrErr.stack === 'string') {
        const match = messageOrErr.stack.match(/([^\s/\\()]+\.js):(\d+):(\d+)/);
        if (match) {
          src = match[1];
          line = Number(match[2]) || 0;
        }
      }
    }
    const loc = src ? ` (${String(src).split('/').pop()}:${line || '?'})` : '';
    const fullText = `CRASH GUARD // ${message}${loc}`;
    if (!crashGuardBanner) {
      crashGuardBanner = document.createElement('div');
      crashGuardBanner.id = 'crash-guard-banner';
      crashGuardBanner.style.cssText =
        'position:fixed;top:8px;left:10px;right:10px;z-index:999999;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:#101218;border:2px solid #E63946;box-shadow:4px 4px 0 #E63946;color:#F4F4F0;font:600 11px/1.35 "IBM Plex Mono",monospace;';
      const txt = document.createElement('span');
      txt.id = 'crash-guard-text';
      txt.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;';
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;gap:6px;flex-shrink:0;';
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.textContent = 'COPY';
      copyBtn.style.cssText =
        'padding:4px 8px;background:#F4F4F0;color:#08090C;border:none;font:700 10px monospace;cursor:pointer;';
      copyBtn.addEventListener('click', () => {
        const t = document.getElementById('crash-guard-text')?.textContent || fullText;
        navigator.clipboard?.writeText?.(t).catch(() => {});
      });
      const closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.textContent = 'DISMISS';
      closeBtn.style.cssText =
        'padding:4px 8px;background:#E63946;color:#08090C;border:none;font:700 10px monospace;cursor:pointer;';
      closeBtn.addEventListener('click', () => {
        if (crashGuardBanner) crashGuardBanner.style.display = 'none';
      });
      actions.appendChild(copyBtn);
      actions.appendChild(closeBtn);
      crashGuardBanner.appendChild(txt);
      crashGuardBanner.appendChild(actions);
      document.body.appendChild(crashGuardBanner);
    }
    const textEl = document.getElementById('crash-guard-text');
    if (textEl) textEl.textContent = fullText;
    crashGuardBanner.style.display = 'flex';
  } catch {
    // Ignore DOM fallback errors
  }
}

window.addEventListener('error', (event) => {
  showCrashGuardBanner(event?.message || 'Uncaught script error', event?.filename || '', event?.lineno || 0);
});
window.addEventListener('unhandledrejection', (event) => {
  const reason = event?.reason;
  showCrashGuardBanner(reason?.message || String(reason || 'Unhandled promise rejection'));
});

function showBootError(container, err) {
  console.error('ONE-SHOT CROWN bootstrap failed:', err);
  if (!container) return;
  const box = document.createElement('div');
  box.style.cssText =
    'position:absolute;inset:16px;z-index:99;padding:16px;background:rgba(12,14,19,0.95);border:1px solid #E63946;color:#F4F4F0;font:12px/1.45 monospace;overflow:auto;user-select:text;';
  box.innerHTML = `<div style="color:#E63946;font-weight:700;margin-bottom:8px;">BOOT ERROR</div><pre style="white-space:pre-wrap;color:#E4E7F0;">${String(err?.stack || err?.message || err)}</pre>`;
  container.appendChild(box);
}

async function bootstrap() {
  const canvasFrame = document.getElementById('canvas-frame');
  if (!canvasFrame) {
    throw new Error('Missing #canvas-frame element in index.html');
  }

  try {
    const app = new PIXI.Application();
    await app.init({
      width: ARENA_WIDTH,
      height: ARENA_HEIGHT,
      backgroundColor: COLORS.backdrop,
      antialias: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true,
      preference: 'webgl',
    });

    canvasFrame.appendChild(app.canvas);

    const worldContainer = new PIXI.Container();
    app.stage.pivot.set(0, 0);
    app.stage.position.set(0, 0);
    worldContainer.pivot.set(0, 0);
    worldContainer.position.set(0, 0);
    worldContainer.scale.set(1);
    const overlayContainer = new PIXI.Container();
    app.stage.addChild(worldContainer);
    app.stage.addChild(overlayContainer);

    const arena = buildArenaContainer(app.renderer);
    worldContainer.addChild(arena.container);
    const floorChalk = createFloorChalkLayer(worldContainer);
    const cutFrameLayer = createCutFrameLayer(overlayContainer);
    const roomTransLayer = createRoomTransitionLayer(overlayContainer);
    let cameraZoom = 1.0;
    function triggerCameraZoom(target = 1.045) {
      cameraZoom = Math.max(cameraZoom, target);
    }
    function applyCameraTransform(leadX = 0, leadY = 0) {
      const inCombat =
        gameState === 'COMBAT' ||
        gameState === 'SPAWNING' ||
        gameState === 'BOSS_INTRO' ||
        gameState === 'BOSS_DEFEAT' ||
        gameState === 'ROOM_CLEAR' ||
        gameState === 'DOOR_CHOICE' ||
        gameState === 'MARKET';
      const z = gameState === 'COMBAT' ? cameraZoom : 1;
      const off = inCombat ? fx.getCameraOffset() : { x: 0, y: 0 };
      const sx = Number.isFinite(off.x) ? off.x : 0;
      const sy = Number.isFinite(off.y) ? off.y : 0;
      const lx = gameState === 'COMBAT' && Number.isFinite(leadX) ? leadX : 0;
      const ly = gameState === 'COMBAT' && Number.isFinite(leadY) ? leadY : 0;

      app.stage.pivot.set(0, 0);
      app.stage.position.set(0, 0);
      worldContainer.pivot.set(0, 0);
      worldContainer.scale.set(z);
      worldContainer.position.set(
        270 * (1 - z) + sx + lx,
        480 * (1 - z) + sy + ly
      );
    }

    const aimLaser = createAimLaser(worldContainer);
    const dustPool = createDustPool(worldContainer);
    const mutationFx = createMutationFxLayer(worldContainer);
    const inkShards = createInkShardsLayer(worldContainer);
    const roomDoors = createRoomDoorsLayer(worldContainer);
    const blackMarket = createBlackMarketLayer(worldContainer);
    const thresholdHands = createThresholdHandsLayer(worldContainer);
    const beamLayer = new PIXI.Container();
    const enemyLayer = new PIXI.Container();

    const playerRig = createPlayerRig();
    worldContainer.addChild(playerRig.cloakGfx);
    worldContainer.addChild(playerRig.tetherGfx);

    const bulletRig = createBulletRig();
    const bulletRig2 = createBulletRig();
    worldContainer.addChild(bulletRig.trailGfx);
    worldContainer.addChild(bulletRig2.trailGfx);

    worldContainer.addChild(beamLayer);
    worldContainer.addChild(enemyLayer);
    worldContainer.addChild(playerRig.root);
    worldContainer.addChild(bulletRig.bodyRoot);
    worldContainer.addChild(bulletRig2.bodyRoot);
    worldContainer.addChild(playerRig.slashGfx);
    worldContainer.addChild(playerRig.dashGfx);
    const sparks = createSparkPool(worldContainer);

    const bossRig = createBossRig(worldContainer, enemyLayer, beamLayer);
    const boss = createArbiterBoss(bossRig);

    const fx = createFxManager(worldContainer, overlayContainer);
    const audio = createAudioEngine();
    const music = createMusicEngine();
    const joystickVisual = createJoystickVisual(overlayContainer);

    const player = createPlayer(playerRig, dustPool);
    const bullet = createBullet(bulletRig, sparks);
    const bullet2 = createBullet(bulletRig2, sparks);
    const inputCtrl = createInputController(app.canvas);

    const hookBus = createHookBus();
    const mutMgr = createMutationManager(hookBus, { getActiveSynergies, checkNewSynergies });
    const rng = createRunRNG();
    const recordsMgr = createRecordsManager();
    const altarMgr = createAltarManager();

    // HUD & Overlay Elements
    const desktopHearts = document.getElementById('desktop-hearts');
    const mobileHearts = document.getElementById('mobile-hearts');
    const desktopRoom = document.getElementById('desktop-room');
    const mobileRoom = document.getElementById('mobile-room');
    const desktopEnemies = document.getElementById('desktop-enemies');
    const mobileEnemies = document.getElementById('mobile-enemies');
    const desktopBulletState = document.getElementById('desktop-bullet-state');
    const desktopParryChain = document.getElementById('desktop-parry-chain');
    const mobileParryChain = document.getElementById('mobile-parry-chain');
    const desktopTierBadge = document.getElementById('desktop-tier-badge');
    const mobileTierBadge = document.getElementById('mobile-tier-badge');
    const desktopTierFill = document.getElementById('desktop-tier-fill');
    const desktopInputMode = document.getElementById('desktop-input-mode');
    const desktopFps = document.getElementById('desktop-fps');
    const desktopSubsteps = document.getElementById('desktop-substeps');
    const desktopMuteBtn = document.getElementById('desktop-mute-btn');
    const desktopPauseBtn = document.getElementById('desktop-pause-btn');
    const mobilePauseBtn = document.getElementById('mobile-pause-btn');

    const roomBanner = document.getElementById('room-banner');
    const roomBannerSub = document.getElementById('room-banner-sub');
    const roomBannerTitle = document.getElementById('room-banner-title');
    const roomTitleBanner = document.getElementById('room-title-banner');

    const gameoverOverlay = document.getElementById('gameover-overlay');
    const victoryOverlay = document.getElementById('victory-overlay');
    const goScore = document.getElementById('go-score');
    const goRoom = document.getElementById('go-room');
    const goKills = document.getElementById('go-kills');
    const goChain = document.getElementById('go-chain');
    const vicScore = document.getElementById('vic-score');
    const vicTime = document.getElementById('vic-time');
    const vicKills = document.getElementById('vic-kills');
    const vicChain = document.getElementById('vic-chain');
    const retryBtn = document.getElementById('retry-btn');
    const playAgainBtn = document.getElementById('play-again-btn');

    // Run & Room State Machine
    let gameState = 'TITLE'; // TITLE | SPAWNING | BOSS_INTRO | COMBAT | ROOM_CLEAR | DRAFT | BOSS_DEFEAT | GAME_OVER | VICTORY
    let currentRoomIndex = 0;
    let currentWaveIndex = 0;
    let loopCount = 1;
    let score = 0;
    let runElapsedSec = 0;
    let tookDamageThisRoom = false;
    let overdriveEdgeMult = 1.0;
    let runInkShards = 0;
    let currentDoorType = 'mutation';
    let marketRerollsLeft = 1;
    let bossesClearedThisRun = 0;
    let pendingNextRoomIdx = 0;
    let actMap = null;
    let stubbornClayUsed = false;
    let blackInkCreditUsed = false;
    let masterPlateUsedThisAct = false;
    let firstRerollThisActUsed = false;
    let openVaultUsedThisAct = false;
    let masterworkUsedThisRun = false;
    let fatedDuoUsedThisRun = false;
    let banishChargesLeft = 0;
    let banishedMutationIds = [];
    let rerollDiscountPct = 0;
    let flawlessStreakCount = 0;
    let flawlessPreBoss = false;
    let vaultStreakCount = 0;
    let roomsWithoutShrine = 0;
    let ashRecoveryTimer = 0;
    let endingParryChain = 0;
    const COLD_OPEN_KEY = 'osc_cold_open_done_v1';
    let isColdOpen = false;
    let coldOpenStep = 0;
    let roomShardsPicked = 0;
    let voltCagePts = [];
    let tookShrineThisRun = false;
    let victoryIsTrueClear = false;

    function getTotalDrain() {
      const deaths = recordsMgr.getRecords().totalDeaths || 0;
      const carved = Object.values(altarMgr.getAltarState().ranks || {}).reduce((sum, r) => sum + (Number(r) || 0), 0);
      return deaths + carved;
    }
    let roomElapsedSec = 0;
    let roomParryCount = 0;
    let slitBonusUsedThisRoom = false;
    let postDashTimer = 0;
    let chainAnchorLeft = 0;
    let stateTimer = 0;
    let introElapsed = 0;
    let introSlitPlayed = false;
    let introChevronsPlayed = [false, false, false];
    let totalKills = 0;
    let enemies = [];
    let debugSpeedMult = 1.0;

    let elapsed = 0;
    let fpsTimer = 0;
    let frameCounter = 0;
    let lastSubsteps = 0;
    let slowmoBudget = SLOWMO_CONFIG.maxBudget;

    let lastUiHp = -1;
    let lastUiLoaded = null;
    let lastUiChain = -1;
    let lastUiTier = -1;
    let lastUiMode = '';
    let lastUiRoomKey = '';
    let lastUiEnemies = -1;
    let lastMutSignature = '';

    let activeCrownId = 'iron';
    let activeDecrees = [];
    let runScoreMult = 1.0;
    let rerolls = 0;
    const run = {
      roomClearPending: false,
      roomClearSafe: false,
      roomClearTimer: 0,
    };
    let roomHasSpawned = false;
    let greedMods = {
      extraEnemies: 0,
      speedBoostRooms: 0,
      extraApex: 0,
      tierStartRooms: 0,
      tierStartLevel: 1,
      draftPenalty: 0,
    };

    function engageRoomClearSafe() {
      run.roomClearSafe = true;
      for (const bCtrl of getActiveBulletCtrls()) {
        bCtrl.state.hostileToPlayer = false;
        bCtrl.state.safeClear = true;
        if (bCtrl.state.capturedBy) bCtrl.coolHostileToSafe();
      }
      for (const e of enemies) {
        e.beamActive = false;
        e.capturedBullet = false;
      }
    }

    function awardReroll(count = 1) {
      rerolls = Math.min(8, rerolls + count);
      ui.updateRerollsHud(rerolls);
    }

    function addInkShards(amount) {
      const n = Math.max(0, Math.floor(Number(amount) || 0));
      if (n <= 0) return;
      const prev = runInkShards;
      runInkShards += n;
      roomShardsPicked += n;
      ui.updateShardsHud(runInkShards);
      if (prev < 0 && runInkShards >= 0) {
        ui.showBannerToast('RED LEDGER // DEBT CLEARED');
      }
      if (mutMgr.hasSynergy('shrapnel_pinata') && gameState === 'COMBAT') {
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (e && e.alive && e.spawningTimer <= 0 && Math.hypot(e.x - player.state.x, e.y - player.state.y) <= 105) {
            killEnemy(e, false);
          }
        }
      }
    }

    function spawnShardsBurst(x, y, baseCount, color = 0x38BDF8) {
      const bonuses = altarMgr.getActiveBonuses(rng.isDaily());
      const doorMult = currentDoorType === 'vault' ? 2.0 : 1.0;
      const greedSetMult = mutMgr.hasFamilyResonance('GREED', 2) ? 1.2 : 1.0;
      const hexSetMult = mutMgr.hasFamilyResonance('HEX', 4) ? (1 + activeDecrees.length * 0.15) : 1.0;
      const total = Math.max(1, Math.round(baseCount * doorMult * (bonuses.shardMult || 1) * greedSetMult * hexSetMult));
      inkShards.spawnBurst(x, y, Math.min(12, total), color, Math.max(1, Math.ceil(total / Math.min(12, total))));
    }

    function grantMutationWithSynergy(id, maxAllowedLevel = 3) {
      const res = mutMgr.grantMutation(id, maxAllowedLevel);
      if (res?.level === 4) masterworkUsedThisRun = true;
      recordsMgr.markIndexSeen(id, (res?.newSynergies || []).map((s) => s.id));
      if (res?.upgraded) {
        const mutName = MUTATION_BY_ID[id]?.name || id;
        ui.showBannerToast(`${mutName} // LV.${res.level}`);
      }
      if (res?.newSynergies?.length) {
        for (const syn of res.newSynergies) {
          ui.showSynergyToast(syn.name);
        }
        audio.playSynergyFuse();
      }
      return res;
    }

    function getActiveBulletCtrls() {
      return activeCrownId === 'twin' ? [bullet, bullet2] : [bullet];
    }

    function grantUnlocksWithToast(event) {
      const granted = recordsMgr.checkAndGrantUnlocks(event);
      if (granted.length > 0) {
        ui.renderCrownAndDecreeControls();
        ui.renderPaletteControls();
        ui.showUnlockToast(granted[0].label);
        audio.playCardPick();
      }
    }

    function applyActivePalette(paletteId) {
      const pal = getPaletteDef(paletteId);
      try {
        if (app?.renderer?.background) {
          app.renderer.background.color = pal.canvas.backdrop;
        }
      } catch { /* guard */ }
      arena.applyPalette(pal);
      floorChalk.setColor(pal.canvas.chalkInk);
    }

    const ui = createDraftAndHudUI({
      onAudioChange: (muted) => {
        audio.setMuted(muted);
        updateMuteButtons();
      },
      onMusicChange: (enabled) => {
        music.setEnabled(enabled);
      },
      onHapticsChange: (enabled) => {
        fx.setHapticsEnabled(enabled);
      },
      onPaletteChange: (paletteId) => {
        applyActivePalette(paletteId);
      },
      onAltarBuy: () => {
        audio.playCardPick();
        audio.playChiselBreath();
      },
      onPauseChange: (paused) => {
        inputCtrl.setDisabled(paused || dbg.isOpen() || ui.isBuildOpen() || ui.isIndexOpen() || gameState === 'DRAFT' || gameState === 'BOSS_INTRO' || gameState === 'TITLE');
        music.setMuffled(paused || ui.isBuildOpen() || ui.isIndexOpen() || gameState === 'DRAFT' || dbg.isOpen());
      },
      onStartRun: (isDaily) => {
        try {
          Promise.resolve(music.unlock()).catch(() => {});
        } catch {
          // Non-blocking audio unlock
        }
        startNewRun(isDaily);
      },
      onRestart: () => startNewRun(rng.isDaily()),
      onReturnToTitle: () => enterTitleState(),
      onEnterOverdrive: () => enterOverdriveLoop(),
    });

    ui.bindUnlockManager(recordsMgr);
    ui.bindAltarManager(altarMgr);
    applyActivePalette(ui.getSelectedPalette());
    music.setEnabled(ui.settings.musicEnabled);
    const unlockMusicOnce = () => {
      try {
        Promise.resolve(music.unlock()).catch(() => {});
      } catch {
        // Non-blocking audio unlock
      }
    };
    window.addEventListener('pointerdown', unlockMusicOnce, { once: true });
    window.addEventListener('keydown', unlockMusicOnce, { once: true });

    audio.setMuted(ui.settings.audioMuted);
    fx.setHapticsEnabled(ui.settings.haptics);
    ui.syncRecords(recordsMgr.getRecords());

    function updateMuteButtons() {
      const muted = audio.isMuted();
      if (desktopMuteBtn) {
        desktopMuteBtn.textContent = muted ? 'SFX: OFF' : 'SFX: ON';
        desktopMuteBtn.classList.toggle('is-muted', muted);
      }
    }
    updateMuteButtons();

    desktopMuteBtn?.addEventListener('click', () => {
      const muted = audio.toggleMute();
      ui.setAudioMuted(muted);
      updateMuteButtons();
    });

    desktopPauseBtn?.addEventListener('click', () => {
      if (ui.isPauseOpen()) ui.closePause();
      else ui.openPause();
    });
    mobilePauseBtn?.addEventListener('click', () => {
      if (ui.isPauseOpen()) ui.closePause();
      else ui.openPause();
    });

    const dbg = createDebugConsole(overlayContainer, (isOpen) => {
      inputCtrl.setDisabled(isOpen || ui.isPauseOpen() || gameState === 'DRAFT' || gameState === 'BOSS_INTRO' || gameState === 'TITLE');
      music.setMuffled(isOpen || ui.isPauseOpen() || gameState === 'DRAFT');
    });

    // Esc toggles Pause/Options ONLY when Debug Console is closed
    window.addEventListener('keydown', (e) => {
      if (dbg.isOpen()) return;
      if (e.code === 'Escape') {
        if (ui.isGreedOpen()) {
          ui.closeGreed(true);
          return;
        }
        if (ui.isDecreesOpen()) {
          ui.closeDecrees();
          return;
        }
        if (ui.isPatchNotesOpen()) {
          ui.closePatchNotes();
          return;
        }
        if (ui.isAltarOpen()) {
          ui.closeAltar();
          return;
        }
        if (ui.isIndexOpen()) {
          ui.closeIndex();
          return;
        }
        if (ui.isBuildOpen()) {
          ui.closeBuildModal();
          return;
        }
        if (ui.isRecordsOpen()) {
          ui.closeRecords();
          return;
        }
        if (ui.isPauseOpen()) {
          ui.closePause();
          return;
        }
        if (gameState === 'GAME_OVER' || gameState === 'VICTORY' || gameState === 'DRAFT' || gameState === 'BOSS_INTRO' || gameState === 'TITLE') {
          return;
        }
        ui.openPause();
      } else if ((e.code === 'Space' || e.code === 'Enter') && gameState === 'TITLE') {
        if (ui.isPauseOpen() || ui.isRecordsOpen() || ui.isDecreesOpen() || ui.isPatchNotesOpen() || ui.isAltarOpen()) return;
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'BUTTON' && e.code === 'Enter') return; // let focused button click handle Enter
        e.preventDefault();
        try {
          Promise.resolve(music.unlock()).catch(() => {});
        } catch {
          // Non-blocking
        }
        startNewRun(false);
      }
    });

    // Auto-Pause Safety on tab switch / app background / window blur
    function handleAutoPause() {
      if (gameState === 'COMBAT' || gameState === 'SPAWNING') {
        inputCtrl.clearAllKeys();
        if (!ui.isPauseOpen() && !dbg.isOpen()) {
          ui.openPause();
        }
      }
    }
    document.addEventListener('visibilitychange', () => {
      music.setTabHidden(document.hidden);
      if (document.hidden) handleAutoPause();
    });
    window.addEventListener('blur', () => {
      music.setTabHidden(true);
      handleAutoPause();
    });
    window.addEventListener('focus', () => {
      music.setTabHidden(false);
    });

    function getScoreMultiplier() {
      const chainMult = 1 + Math.min(player.state.parryChain, 12) * 0.25;
      const styleMult = getStyleSnapshot().mult || 1.0;
      const altarBonus = altarMgr.getActiveBonuses(rng.isDaily()).scoreMultBonus || 1.0;
      return chainMult * runScoreMult * styleMult * altarBonus;
    }

    function addScore(points, pop = false) {
      const safePts = Number.isFinite(points) ? Math.round(points) : 0;
      score = Math.max(0, score + safePts);
      ui.updateScoreHud(score, getScoreMultiplier(), pop);
    }

    function handleStyleGain(eventOrAmount) {
      const altarBonuses = altarMgr.getActiveBonuses(rng.isDaily());
      const isTrick = eventOrAmount === 'bank_hit' || eventOrAmount === 'trick_shot';
      const snap = addStyle(eventOrAmount, isTrick ? (altarBonuses.trickStyleMult || 1.0) : 1.0);
      if (snap.rankedUp) {
        audio.playStyleUp(snap.rank);
        if (snap.rank === 'S' || snap.rank === 'CROWN') {
          fx.triggerHaptic([12, 18]);
        }
      }
      if (altarBonuses.masterPlate && !masterPlateUsedThisAct && snap.rank === 'CROWN') {
        masterPlateUsedThisAct = true;
        player.state.gildedGuard = (player.state.gildedGuard || 0) + 1;
        ui.updateGuardHud(player.state.gildedGuard);
        ui.showBannerToast('MASTER PLATE // GILDED GUARD');
      }
      if (gameState === 'COMBAT' && snap.rankIndex >= 3 && (eventOrAmount === 'dash_parry' || eventOrAmount === 'hijack_counter' || snap.rankedUp)) {
        const bonusShards = snap.rank === 'CROWN' ? 2 : 1;
        spawnShardsBurst(player.state.x, player.state.y, bonusShards, 0xF5B841);
      }
      ui.updateStyleHud(snap);
      return snap;
    }

    function getContinuousRoomNumber() {
      return (loopCount - 1) * 10 + (currentRoomIndex + 1);
    }

    function pushBulletOutOfWalls() {
      if (!bullet.state.active) return;
      resolveCircleArenaSegments(bullet.state, arena.getActiveSegments());
    }

    function teleportPlayerSafe(tx, ty) {
      player.state.x = tx;
      player.state.y = ty;
      resolveCircleArenaSegments(player.state, arena.getActiveSegments());
    }

    function sliceEnemiesAlongSegment(x1, y1, x2, y2, radius = 18) {
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive || e.spawningTimer > 0) continue;
        const hitR = e.radius + radius;
        if (pointToSegmentDistSq(e.x, e.y, x1, y1, x2, y2) <= hitR * hitR) {
          if (e.type === 'AEGIS') {
            e.stunTimer = Math.max(e.stunTimer || 0, 0.4);
          } else {
            killEnemy(e, false);
          }
        }
      }
    }

    function triggerParryDash() {
      const ang = player.state.moveAngle ?? -Math.PI / 2;
      const oldX = player.state.x;
      const oldY = player.state.y;
      player.state.parryDashTimer = 0.11;
      player.state.parryDashVx = Math.cos(ang) * (82 / 0.11);
      player.state.parryDashVy = Math.sin(ang) * (82 / 0.11);
      player.state.invulnTimer = Math.max(player.state.invulnTimer, 0.18);
      const endX = oldX + Math.cos(ang) * 82;
      const endY = oldY + Math.sin(ang) * 82;
      sliceEnemiesAlongSegment(oldX, oldY, endX, endY, 16);
    }

    function bendBounceTowardEnemy(b, arcColor) {
      let bestE = null;
      let bestD = 340;
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive || e.spawningTimer > 0) continue;
        const d = Math.hypot(e.x - b.x, e.y - b.y);
        if (d < bestD) { bestD = d; bestE = e; }
      }
      if (!bestE) return;
      const curAng = Math.atan2(b.vy, b.vx);
      const targetAng = Math.atan2(bestE.y - b.y, bestE.x - b.x);
      const diff = Math.atan2(Math.sin(targetAng - curAng), Math.cos(targetAng - curAng));
      const maxBend = (24 * Math.PI) / 180;
      const nextAng = curAng + Math.sign(diff) * Math.min(Math.abs(diff), maxBend);
      b.vx = Math.cos(nextAng) * b.speed;
      b.vy = Math.sin(nextAng) * b.speed;
      mutationFx.spawnShockRing(b.x, b.y, 26, arcColor || 0xC084FC);
    }

    function triggerChainReactorBlast(bx, by) {
      mutationFx.spawnShockRing(bx, by, 92, COLORS.coreAccent);
      sparks.spawnBurst(bx, by, 0, -1, 14, COLORS.coreAccent, Math.PI * 2);
      if (mutMgr.hasMutation('volatile_core')) {
        mutMgr.mutState.bloodlustStacks = Math.min(3, (mutMgr.mutState.bloodlustStacks || 0) + 1);
      }
      for (let i = 0; i < enemies.length; i++) {
        const e = enemies[i];
        if (!e.alive || e.spawningTimer > 0) continue;
        const dx = e.x - bx;
        const dy = e.y - by;
        const d = Math.hypot(dx, dy) || 1;
        if (d <= 92 + e.radius) {
          e.x += (dx / d) * 44;
          e.y += (dy / d) * 44;
          if (e.type === 'LANCE' && (e.aiState === 'track' || e.aiState === 'lock')) {
            e.aiState = 'cooldown';
            e.aiTimer = 1.4;
            e.beamActive = false;
          }
        }
      }
    }

    function buildHookCtx(extra = {}) {
      return {
        player: player.state,
        bullet: bullet.state,
        bulletCtrl: bullet,
        enemies,
        boss: boss.state,
        mutState: mutMgr.mutState,
        mutationFx,
        sparks,
        audio,
        hasSynergy: (id) => mutMgr.hasSynergy(id),
        hasFamilyResonance: (fam, tier) => mutMgr.hasFamilyResonance(fam, tier),
        getLevel: (id) => mutMgr.getLevel(id),
        addInkShards,
        spawnShardsBurst,
        detonateKegNear: (kx, ky, rad = 90) => {
          for (const k of arena.getActiveKegs()) {
            if (!k.detonated && Math.hypot(k.cx - kx, k.cy - ky) <= rad) {
              k.armed = true;
              k.fuseTimer = Math.min(k.fuseTimer > 0 ? k.fuseTimer : 0.08, 0.08);
            }
          }
        },
        pushBulletOutOfWalls,
        teleportPlayerSafe,
        killEnemy,
        addScore,
        resetDashCooldown: () => player.resetDashCooldown(),
        triggerParryDash,
        bendBounceTowardEnemy,
        sliceEnemiesAlongSegment,
        triggerChainReactorBlast,
        ...extra,
      };
    }

    function syncPlayerParryScale() {
      const ringLv = mutMgr.getLevel('overclocked_ring');
      const base = ringLv >= 3 ? 1.45 : (ringLv >= 2 ? 1.35 : (ringLv >= 1 ? 1.25 : 1.0));
      const tempoSet = mutMgr.hasFamilyResonance('TEMPO', 4) && player.state.parryChain >= 5 ? 1.15 : 1.0;
      const altarParry = altarMgr.getActiveBonuses(rng.isDaily()).parryMultBonus || 1.0;
      player.state.parryScale = base * tempoSet * (player.state.crownParryMult || 1.0) * overdriveEdgeMult * altarParry;
    }

    function killEnemy(enemy, isShieldShatter = false, fromPrimaryBullet = false) {
      if (!enemy || !enemy.alive) return;
      enemy.alive = false;
      enemy.dead = true;
      enemy.hp = 0;
      totalKills += 1;

      const bloodlustScoreMult = mutMgr.hasMutation('volatile_core') ? 1.3 : 1.0;
      const basePts = (KILL_POINTS[enemy.type] || 100) * bloodlustScoreMult;
      addScore(basePts * getScoreMultiplier(), true);

      if (enemy.type) {
        recordsMgr.recordDossierKill(enemy.type.toLowerCase());
      }
      const altarB = altarMgr.getActiveBonuses(rng.isDaily());
      if (postDashTimer > 0 && altarB.dashKillRefund > 0 && player.state.dashCooldown > 0) {
        player.state.dashCooldown = Math.max(0, player.state.dashCooldown - player.state.dashMaxCooldown * altarB.dashKillRefund);
      }
      if (
        altarB.vexCutterRefund > 0 &&
        ((enemy.type === 'RIFT_BLADE' && enemy.state === 'lunge') || (enemy.type === 'PRISM_MAGE' && enemy.state === 'cast'))
      ) {
        player.state.dashCooldown = Math.max(0, player.state.dashCooldown - player.state.dashMaxCooldown * altarB.vexCutterRefund);
      }
      if (altarB.redlineCap && player.state.parryChain >= 10) {
        player.resetDashCooldown();
      }
      const gildedBonus = (altarB.gildedStyle && getStyleSnapshot().rankIndex >= 3) ? 1 : 0;
      if (enemy.isApex) {
        recordsMgr.recordDossierKill('apex');
        handleStyleGain('apex_kill');
        addScore(500 * getScoreMultiplier(), true);
        awardReroll(1);
        const apexCount = Math.round(3 * (altarB.bountyLedgerMult || 1)) + gildedBonus;
        spawnShardsBurst(enemy.x, enemy.y, apexCount, 0xF5B841);
        ui.showBannerToast('+500 APEX · +1 REROLL');
      } else {
        handleStyleGain('kill');
        const comboBonus = player.state.parryChain >= 4 ? 1 : 0;
        const baseShards = ((enemy.type === 'RAM' || enemy.type === 'CRUCIBLE' || enemy.type === 'BULWARK') ? 2 : 1) + comboBonus + gildedBonus;
        spawnShardsBurst(enemy.x, enemy.y, baseShards, comboBonus > 0 ? 0xF5B841 : 0x38BDF8);
      }
      if (fromPrimaryBullet && (bullet.state.bouncesSinceParry >= 1 || bullet2.state.bouncesSinceParry >= 1)) {
        handleStyleGain('bank_hit');
      }

      if (fromPrimaryBullet && player.state.crownId === 'glass') {
        mutationFx.spawnNovaRing(enemy.x, enemy.y, 62);
        audio.playGlassNova();
      }

      if (enemy.capturedBullet) {
        enemy.capturedBullet = false;
        const toPlayerA = Math.atan2(player.state.y - enemy.y, player.state.x - enemy.x);
        for (const bCtrl of getActiveBulletCtrls()) {
          if (bCtrl.state.capturedBy === enemy) {
            bCtrl.coolHostileToSafe(toPlayerA);
          }
        }
      }

      const bLen = Math.hypot(bullet.state.vx, bullet.state.vy) || 1;
      const dirX = bullet.state.vx / bLen;
      const dirY = bullet.state.vy / bLen;
      const spec = ENEMY_TYPES[enemy.type];
      const colors = enemy.isApex ? [COLORS.coreAccent, COLORS.playerArmor] : spec.shatterColors;
      fx.triggerEnemyKill(enemy.x, enemy.y, dirX, dirY, colors, isShieldShatter || enemy.isApex);
      arena.stampKillScar(enemy.x, enemy.y, dirX, dirY, app.renderer);

      if (isShieldShatter) audio.playShieldClang();
      else audio.playEnemyKill();

      enemy.rig.destroy();
      hookBus.emit('onKill', buildHookCtx({ enemy, isShieldShatter }));
    }

    function clearAllEnemies() {
      for (const e of enemies) e.rig.destroy();
      enemies = [];
    }

    function showRoomBanner(roomDef) {
      if (roomTitleBanner) {
        const rNum = String(roomDef.room || 1).padStart(2, '0');
        roomTitleBanner.textContent = `R${rNum} // ${roomDef.title}`;
        gsap.killTweensOf(roomTitleBanner);
        gsap.fromTo(
          roomTitleBanner,
          { opacity: 0, y: -10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.2,
            ease: 'power2.out',
            onComplete: () => {
              gsap.to(roomTitleBanner, {
                opacity: 0,
                y: -6,
                duration: 0.25,
                delay: 0.7,
                ease: 'power2.in',
              });
            },
          }
        );
      }
      if (!roomBanner) return;
      roomBannerSub.textContent = loopCount > 1
        ? `OVERDRIVE L${loopCount} · ${roomDef.subtitle}`
        : roomDef.subtitle;
      roomBannerTitle.textContent = roomDef.title;
      gsap.killTweensOf(roomBanner);
      gsap.fromTo(
        roomBanner,
        { opacity: 0, y: -12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.25,
          ease: 'power2.out',
          onComplete: () => {
            gsap.to(roomBanner, {
              opacity: 0,
              y: -8,
              duration: 0.3,
              delay: 0.65,
              ease: 'power2.in',
            });
          },
        }
      );
    }

    let roomApexPending = 0;
    let roomExtraEnemies = 0;
    let roomSpeedBoost = false;
    let roomTierStart = 1;

    function spawnWave(waveSpec, layoutKey) {
      const extraTotal = (loopCount === 1 ? 0 : loopCount === 2 ? 1 : 2) +
        (activeDecrees.includes('sovereign') && (currentRoomIndex === 4 || currentRoomIndex === 8) ? 1 : 0) +
        roomExtraEnemies;
      roomExtraEnemies = 0;
      let extraAdded = 0;
      const spawnedThisWave = [];

      for (const group of waveSpec) {
        let count = group.count;
        if (extraAdded < extraTotal) {
          count += 1;
          extraAdded += 1;
        }
        for (let i = 0; i < count; i++) {
          const pos = findFairSpawnPosition(
            player.state.x,
            player.state.y,
            layoutKey,
            group.type,
            enemies,
            rng.next
          );
          const rig = createEnemyRig(group.type, enemyLayer, beamLayer);
          const enemy = createEnemyInstance(group.type, pos.x, pos.y, rig, loopCount, activeDecrees, false);
          if (roomSpeedBoost) enemy.speedScale *= 1.2;
          enemies.push(enemy);
          spawnedThisWave.push(enemy);
          recordsMgr.markDossierEncounter(group.type.toLowerCase());
        }
      }

      if (runInkShards < 0 && currentWaveIndex === 0) {
        const bType = loopCount >= 2 ? 'RIFT_BLADE' : 'DART';
        const bPos = findFairSpawnPosition(player.state.x, player.state.y, layoutKey, bType, enemies, rng.next);
        const bRig = createEnemyRig(bType, enemyLayer, beamLayer);
        const hunter = createEnemyInstance(bType, bPos.x, bPos.y, bRig, loopCount, activeDecrees, false);
        hunter.speedScale *= 1.25;
        enemies.push(hunter);
        spawnedThisWave.push(hunter);
      }

      let apexGuard = 0;
      while (roomApexPending > 0 && spawnedThisWave.length > 0 && ++apexGuard < 64) {
        const idx = Math.floor(rng.next() * spawnedThisWave.length);
        const pick = spawnedThisWave.splice(idx, 1)[0];
        if (pick && !pick.isApex) {
          pick.isApex = true;
          recordsMgr.markDossierEncounter('apex');
          if (pick.type === 'DART') pick.apexComboLeft = 1;
          roomApexPending -= 1;
        }
      }
      roomHasSpawned = true;
      audio.playSpawn();
    }

    function enterTitleState() {
      gsap.killTweensOf(roomBanner);
      if (roomBanner) roomBanner.style.opacity = '0';
      gsap.killTweensOf(roomTitleBanner);
      if (roomTitleBanner) roomTitleBanner.style.opacity = '0';
      arena.setRoomRoman('');
      ui.hideAutopsy();
      gameoverOverlay?.classList.add('hidden');
      victoryOverlay?.classList.add('hidden');
      ui.closeGreed(false);
      ui.closePause();
      ui.closeRecords();
      ui.closePatchNotes();
      ui.closeAltar();
      ui.closeBuildModal();
      ui.closeIndex();

      run.roomClearPending = false;
      run.roomClearSafe = false;
      run.roomClearTimer = 0;
      roomHasSpawned = false;
      clearAllEnemies();
      mutationFx.clearAll();
      inkShards.clear();
      roomDoors.close();
      blackMarket.close();
      ui.closeActMap();
      boss.reset();
      fx.reset();
      cutFrameLayer.reset();
      roomTransLayer.reset();
      bullet2.recall();
      player.resetRun(getCrownDef('iron'), []);
      playerRig.root.visible = false;
      playerRig.cloakGfx.visible = false;
      aimLaser.update(false, null, 0);

      arena.setLayout('open');
      cameraZoom = 1.0;
      applyCameraTransform(0, 0);
      // Autonomous ambient Crown Bullet bouncing in background
      bullet.setCrownProfile(getCrownDef('iron'));
      bullet.fire(ARENA_WIDTH * 0.5, ARENA_HEIGHT * 0.45, -0.78);
      bullet.state.speed = 460;
      bullet.state.vx = Math.cos(-0.78) * 460;
      bullet.state.vy = Math.sin(-0.78) * 460;

      gameState = 'TITLE';
      inputCtrl.setDisabled(true);
      music.setMuffled(false);
      music.setOverdrive(false);
      music.setTrack('title');
      ui.syncRecords(recordsMgr.getRecords());
      ui.renderCrownAndDecreeControls();
      ui.showTitle();
    }

    function buyMarketOffer(offer) {
      if (!offer || offer.bought || runInkShards - offer.cost < -60) return;
      const wentDebt = runInkShards < offer.cost;
      runInkShards -= offer.cost;
      ui.updateShardsHud(runInkShards);
      if (wentDebt) {
        ui.showBannerToast(`RED LEDGER // ${runInkShards}◆ DEBT`);
      }
      blackMarket.markBought(offer.slot);
      sparks.spawnBurst(offer.x, offer.y, 0, -1, 16, offer.color, Math.PI * 2);

      if (offer.kind === 'heal') {
        player.state.hp = Math.min(player.state.maxHp, player.state.hp + 1);
        lastUiHp = -1;
        audio.playHeal();
        ui.showBannerToast('PATCH UP // +1 HP');
      } else if (offer.kind === 'gilded_guard') {
        const buyAltar = altarMgr.getActiveBonuses(rng.isDaily());
        const maxGuards = buyAltar.maxGildedGuards || 1;
        player.state.gildedGuard = Math.min(maxGuards, (player.state.gildedGuard || 0) + 1);
        if (player.state.hp === 1) {
          blackMarket.setBrokerLine('Good. Let the gold break instead of them.');
        }
        if (buyAltar.marketGuardRank >= 2 && player.state.hp === 1 && player.state.crownId !== 'glass') {
          player.state.hp = Math.min(player.state.maxHp, player.state.hp + 1);
          lastUiHp = -1;
          audio.playHeal();
        }
        ui.updateGuardHud(player.state.gildedGuard);
        audio.playShieldClang();
        ui.showBannerToast('GILDED GUARD ARMED');
      } else if (offer.kind === 'upgrade' || offer.kind === 'mutation') {
        const buyAltar = altarMgr.getActiveBonuses(rng.isDaily());
        const maxLv = (buyAltar.masterEdition && !masterworkUsedThisRun) ? 4 : 3;
        grantMutationWithSynergy(offer.mutationId, maxLv);
        syncPlayerParryScale();
        audio.playCardPick();
      } else if (offer.kind === 'rerolls') {
        awardReroll(offer.amount || 2);
        audio.playCardPick();
        ui.showBannerToast(`+${offer.amount || 2} DRAFT REROLLS`);
      }
      if (mutMgr.hasMutation('market_regular')) {
        awardReroll(1);
      }
      if (mutMgr.hasSynergy('forged_credit') && activeDecrees.length > 0) {
        activeDecrees.pop();
        ui.updateCrownDecreeHud(activeCrownId, activeDecrees, rng.isDaily());
        ui.showBannerToast('FORGED CREDIT // DECREE STRIPPED');
      }
    }

    function openMarketRoom(roomDef, roomIdx) {
      const altarBonuses = altarMgr.getActiveBonuses(rng.isDaily());
      if (altarBonuses.compoundInkRank > 0 && runInkShards > 0) {
        const rate = altarBonuses.compoundInkRank >= 2 ? 0.20 : 0.10;
        const cap = altarBonuses.compoundInkRank >= 2 ? 60 : 30;
        const interest = Math.min(cap, Math.floor(runInkShards * rate));
        if (interest > 0) {
          addInkShards(interest);
          ui.showBannerToast(`COMPOUND INK // +${interest} SHARDS`);
        }
      }
      marketRerollsLeft = 3 + (altarBonuses.vipMarket ? 1 : 0) + (altarBonuses.extraMarketBells || 0);
      const partnerIds = getDraftPartnerIds(mutMgr.ownedIds);
      const useCredit = altarBonuses.blackInkCredit && !blackInkCreditUsed;
      if (useCredit) blackInkCreditUsed = true;
      const useFreeSlot = altarBonuses.openVault && !openVaultUsedThisAct;
      if (useFreeSlot) openVaultUsedThisAct = true;
      const guardDiscount = altarBonuses.marketGuardRank >= 2 ? 0.30 : (altarBonuses.marketGuardRank >= 1 ? 0.15 : 0);
      const offers = rollBlackMarketOffers({
        allMutations: MUTATIONS,
        ownedIds: mutMgr.ownedIds,
        getLevel: (id) => mutMgr.getLevel(id),
        partnerIds,
        playerHp: player.state.hp,
        playerMaxHp: player.state.maxHp,
        crownId: player.state.crownId,
        vipMarket: altarBonuses.vipMarket,
        discountPct: (altarBonuses.hagglerDiscount || 0) + rerollDiscountPct,
        guardDiscount,
        applyCreditSale: useCredit,
        applyFreeSlot: useFreeSlot,
        contrabandPass: altarBonuses.contrabandPass,
        rngNext: rng.next,
      });
      let brokerMsg = 'STAND IN CIRCLE TO BUY · SHOOT BELL TO REROLL';
      if (!altarBonuses.enabled) brokerMsg = 'Empty hands. Clean conscience. You won\'t survive Act II.';
      else if (tookShrineThisRun) brokerMsg = 'You took another piece earlier. They barely flinched.';
      else if ((recordsMgr.getRecords().totalDeaths || 0) >= 15) brokerMsg = 'Still pulling on that tether? You\'re heavy.';
      blackMarket.open(offers, marketRerollsLeft, brokerMsg);
      pendingNextRoomIdx = roomIdx + 1;
      const nextCont = getContinuousRoomNumber() + 1;
      const nextIsBoss = nextCont === 10 || nextCont === 20;
      const exitDoors = rollNextDoors({
        nextContinuousRoom: nextCont,
        playerHp: player.state.hp,
        playerMaxHp: player.state.maxHp,
        activeDecreesCount: activeDecrees.length,
        isBossNext: nextIsBoss,
        isMarketNext: false,
        rngNext: rng.next,
      });
      roomDoors.open(exitDoors);
      player.state.x = 270;
      player.state.y = 740;
      music.setTrack('title');
      showRoomBanner({ room: roomDef.room, title: 'BLACK MARKET', subtitle: 'SPEND INK SHARDS' });
      gameState = 'MARKET';
      inputCtrl.setDisabled(dbg.isOpen() || ui.isPauseOpen());
    }

    function enterDoorChoiceState(nextRoomIdx) {
      pendingNextRoomIdx = nextRoomIdx;
      player.reloadForRoom();
      bullet.recall();
      bullet2.recall();
      if (!actMap || actMap.loopCount !== loopCount) {
        actMap = generateActMap(loopCount, rng.next);
      }
      gameState = 'ACT_MAP';
      inputCtrl.setDisabled(true);
      ui.openActMap(actMap, loopCount, (node) => {
        actMap.selectNode(node.id);
        currentDoorType = node.type;
        audio.playCardPick();
        gameState = 'TRANSITION';
        roomTransLayer.play(() => startRoom(nextRoomIdx));
      });
    }

    function startRoom(roomIdx, skipBossIntro = false) {
      const leftoverShards = inkShards.getCount();
      if (leftoverShards > 0) {
        addInkShards(leftoverShards);
      }
      clearAllEnemies();
      mutationFx.clearAll();
      inkShards.clear();
      roomDoors.close();
      blackMarket.close();
      ui.closeActMap();
      boss.reset();
      fx.reset();
      cutFrameLayer.reset();
      arena.clearFloorScars(app.renderer);

      currentRoomIndex = roomIdx;
      currentWaveIndex = 0;
      roomElapsedSec = 0;
      roomParryCount = 0;
      slitBonusUsedThisRoom = false;
      roomShardsPicked = 0;
      voltCagePts = [];
      tookDamageThisRoom = false;
      run.roomClearPending = false;
      run.roomClearSafe = false;
      run.roomClearTimer = 0;
      roomHasSpawned = false;
      const contRoom = getContinuousRoomNumber();
      const roomDef = getRoomDef(currentRoomIndex, loopCount);
      const roomAltarBonuses = altarMgr.getActiveBonuses(rng.isDaily());

      if (currentDoorType === 'shrine') {
        tookShrineThisRun = true;
        if (player.state.crownId !== 'glass' && player.state.hp < player.state.maxHp) {
          player.state.hp = Math.min(player.state.maxHp, player.state.hp + 1);
          lastUiHp = -1;
          audio.playHeal();
          thresholdHands.triggerTetherSnap(270, 960, player.state.x, player.state.y, COLORS.tier3, 0.55);
          const drainNow = getTotalDrain();
          const line = drainNow >= 60 ? 'it\'s getting cold down here.' : (drainNow >= 20 ? 'don\'t waste this one.' : 'take it. i\'m fine.');
          ui.showBannerToast(line);
          if (roomAltarBonuses.shrineWardRank >= 1 && activeDecrees.length > 0) {
            activeDecrees.pop();
            ui.updateCrownDecreeHud(activeCrownId, activeDecrees, rng.isDaily());
          }
        } else if (activeDecrees.length > 0) {
          const stripped = activeDecrees.pop();
          ui.updateCrownDecreeHud(activeCrownId, activeDecrees, rng.isDaily());
          ui.showBannerToast(`SHRINE // ${String(stripped).toUpperCase()} PURIFIED`);
        } else {
          const maxG = roomAltarBonuses.maxGildedGuards || 1;
          player.state.gildedGuard = Math.min(maxG, (player.state.gildedGuard || 0) + 1);
          ui.updateGuardHud(player.state.gildedGuard);
          ui.showBannerToast('SHRINE // GILDED GUARD');
        }
        if (roomAltarBonuses.stillWater && getStyleSnapshot().rankIndex >= 2) {
          const maxG = roomAltarBonuses.maxGildedGuards || 1;
          player.state.gildedGuard = Math.min(maxG, (player.state.gildedGuard || 0) + 1);
          ui.updateGuardHud(player.state.gildedGuard);
        }
        roomsWithoutShrine = 0;
        if (roomAltarBonuses.shrineWardRank >= 2) {
          addInkShards(10);
        }
      }
      if (currentDoorType === 'vault') {
        vaultStreakCount += 1;
      } else {
        vaultStreakCount = 0;
      }

      const vaultExtra = currentDoorType === 'vault' ? 1 : 0;
      roomApexPending = (roomDef.apexGuaranteed || 0) +
        ((roomIdx >= 5 && roomIdx <= 8 && !roomDef.apexGuaranteed) ? (loopCount >= 2 ? 2 : 1) : 0) +
        greedMods.extraApex + vaultExtra;
      greedMods.extraApex = 0;
      roomExtraEnemies = greedMods.extraEnemies + vaultExtra;
      greedMods.extraEnemies = 0;
      roomSpeedBoost = greedMods.speedBoostRooms > 0;
      if (greedMods.speedBoostRooms > 0) greedMods.speedBoostRooms -= 1;
      roomTierStart = greedMods.tierStartRooms > 0 ? greedMods.tierStartLevel : 1;
      if (greedMods.tierStartRooms > 0) greedMods.tierStartRooms -= 1;

      bullet.recall();
      bullet.resetRoomModifiers();
      bullet2.recall();
      bullet2.resetRoomModifiers();
      player.reloadForRoom();
      audio.setYankActive(false);

      arena.setLayout(isBlackMarketRoom(contRoom) ? 'open' : roomDef.layout);
      const baseSlits = isBlackMarketRoom(contRoom) ? [] : (roomDef.slits || []);
      const finalSlits = (baseSlits.length === 0 && !isBlackMarketRoom(contRoom) && mutMgr.hasSynergy('hall_of_mirrors'))
        ? [
          { id: 'hom_l', pairId: 'hom_r', x: 22, y: 460, nx: 1, ny: 0, len: 96 },
          { id: 'hom_r', pairId: 'hom_l', x: 518, y: 460, nx: -1, ny: 0, len: 96 },
        ]
        : baseSlits;
      arena.setProps(
        isBlackMarketRoom(contRoom) ? [] : (roomDef.gates || []),
        isBlackMarketRoom(contRoom) ? [] : (roomDef.pillars || []),
        isBlackMarketRoom(contRoom) ? [] : (roomDef.kegs || []),
        isBlackMarketRoom(contRoom) ? [] : (roomDef.prisms || []),
        finalSlits
      );
      arena.setRoomRoman(roomDef.roman || ROMAN_NUMERALS[currentRoomIndex] || '');
      arena.setRoomTheme({
        loopCount,
        roomNum: roomDef.room,
        isVault: currentDoorType === 'vault',
        isMarket: isBlackMarketRoom(contRoom),
        isShrine: currentDoorType === 'shrine',
        isBoss: !!roomDef.isBoss,
      });
      ui.updatePacingHud(roomDef.room, loopCount);
      syncPlayerParryScale();
      if (roomAltarBonuses.startCombo > 0) {
        player.state.parryChain = Math.max(player.state.parryChain, roomAltarBonuses.startCombo);
      }
      if (roomAltarBonuses.surgeCarryStacks > 0 && endingParryChain > 0) {
        player.state.parryChain = Math.max(player.state.parryChain, Math.min(3, endingParryChain, roomAltarBonuses.surgeCarryStacks));
      }
      if (currentDoorType === 'vault' && roomAltarBonuses.overclockedVault) {
        player.state.parryChain = Math.max(player.state.parryChain, 2);
      }
      if (roomAltarBonuses.warmInkPct > 0) {
        ui.updateStyleHud(warmStyleMeter(roomAltarBonuses.warmInkPct));
      }
      if (roomDef.isBoss) {
        if (roomAltarBonuses.obsidianBinding) {
          if (player.state.crownId !== 'glass' && player.state.hp < player.state.maxHp) {
            player.state.hp = Math.min(player.state.maxHp, player.state.hp + 1);
            lastUiHp = -1;
          } else {
            const maxG = roomAltarBonuses.maxGildedGuards || 1;
            player.state.gildedGuard = Math.min(maxG, (player.state.gildedGuard || 0) + 1);
            ui.updateGuardHud(player.state.gildedGuard);
          }
        }
        if (flawlessPreBoss && roomAltarBonuses.doubleGuardBossBonus > 0) {
          const maxG = roomAltarBonuses.maxGildedGuards || 1;
          player.state.gildedGuard = Math.min(maxG, (player.state.gildedGuard || 0) + roomAltarBonuses.doubleGuardBossBonus);
          ui.updateGuardHud(player.state.gildedGuard);
          flawlessPreBoss = false;
        }
      }
      hookBus.emit('onRoomStart', buildHookCtx({ roomNum: roomDef.room }));

      if (isBlackMarketRoom(contRoom) && !roomDef.isBoss && !skipBossIntro) {
        openMarketRoom(roomDef, roomIdx);
        return;
      }

      if (roomDef.isBoss) {
        music.setTrack('boss');
        recordsMgr.markDossierEncounter(loopCount >= 2 ? 'rift_warden' : 'arbiter');
        boss.spawn(loopCount, activeDecrees, getCrownDef(activeCrownId), rng.next);
        ui.showBannerToast(loopCount >= 2 ? 'WARDEN // "LISTEN TO HOW SLOW IT BEATS."' : 'ARBITER // "ONE LIFE PER CLIMB."');
        if (skipBossIntro) {
          player.state.x = 270;
          player.state.y = 770;
          gameState = 'COMBAT';
          inputCtrl.setDisabled(dbg.isOpen() || ui.isPauseOpen());
        } else {
          gameState = 'BOSS_INTRO';
          introElapsed = 0;
          introSlitPlayed = false;
          introChevronsPlayed = [false, false, false];
          inputCtrl.setDisabled(true);
          bossRig.playCutIn(undefined, boss.state.archetype);
        }
        return;
      }

      music.setTrack('combat');

      showRoomBanner(roomDef);
      gameState = 'SPAWNING';
      stateTimer = 0.35;
    }

    function getDraftPartnerIds(owned = []) {
      if (!Array.isArray(owned) || owned.length % 2 !== 1) return [];
      const partnerFam = MUTATION_BY_ID[owned[owned.length - 1]]?.family;
      if (!partnerFam) return [];
      return MUTATIONS.filter((m) => !owned.includes(m.id) && m.family !== partnerFam).map((m) => m.id);
    }

    function openMutationDraft(roomNum, onDone) {
      gameState = 'DRAFT';
      inputCtrl.setDisabled(true);
      music.setMuffled(true);
      audio.playDraftOpen();
      const baseCards = activeDecrees.includes('scarcity') ? 2 : 3;
      const maxCards = Math.max(1, baseCards - (greedMods.draftPenalty || 0));
      greedMods.draftPenalty = 0;
      const partnerIds = getDraftPartnerIds(mutMgr.ownedIds);
      const draftAltar = altarMgr.getActiveBonuses(rng.isDaily());
      const contRoomNow = getContinuousRoomNumber();
      let finalMaxCards = maxCards;
      if (currentDoorType === 'vault' && draftAltar.deepVaultChance > 0 && rng.next() < draftAltar.deepVaultChance) {
        finalMaxCards = Math.max(finalMaxCards, 4);
      }
      if (contRoomNow % 10 === 0 && draftAltar.obsidianBinding) {
        finalMaxCards = Math.max(finalMaxCards, 4);
      }
      const allowMasterwork = Boolean(draftAltar.masterEdition && !masterworkUsedThisRun);
      const earlyForge = contRoomNow >= 3 && contRoomNow <= 6 ? (draftAltar.earlyForgeBoost || 0) : 0;
      const forceFatedDuo = Boolean(draftAltar.fatedDuo && !fatedDuoUsedThisRun && contRoomNow >= 7 && partnerIds.length > 0);
      if (forceFatedDuo) fatedDuoUsedThisRun = true;
      const draftOpts = {
        guaranteeVaultReward: currentDoorType === 'vault' || forceFatedDuo,
        synergyWeightBoost: draftAltar.synergySightBoost || 0,
        upgradeOddsBoost: (loopCount >= 2 ? (draftAltar.act2TemperBoost || 0) : 0) + (currentDoorType === 'vault' && draftAltar.vaultCompassRank >= 2 ? 0.15 : 0) + earlyForge,
        crownAffinityBoost: draftAltar.crownAffinityBoost || 0,
        crownId: activeCrownId,
        banishedIds: banishedMutationIds,
        allowMasterwork,
      };
      const cards = mutMgr.rollDraftCards(roomNum, rng.next, finalMaxCards, [], loopCount, partnerIds, draftOpts);
      const draftRerolls = rerolls + (contRoomNow === 10 ? (draftAltar.sanctumRerolls || 0) : 0);
      ui.openDraft(
        roomNum,
        cards,
        (chosen) => {
          if (chosen.id === '__od_vitality') {
            if (player.state.crownId === 'glass') {
              player.state.moveSpeedMult = +(player.state.moveSpeedMult * 1.12).toFixed(3);
              audio.playCardPick();
            } else {
              player.state.maxHp += 1;
              player.state.hp = player.state.maxHp;
              audio.playHeal();
            }
          } else if (chosen.id === '__od_thrust') {
            player.state.moveSpeedMult = +(player.state.moveSpeedMult * 1.12).toFixed(3);
            audio.playCardPick();
          } else if (chosen.id === '__od_edge') {
            overdriveEdgeMult = +(overdriveEdgeMult * 1.15).toFixed(3);
            syncPlayerParryScale();
            addScore(2500, true);
            audio.playCardPick();
          } else {
            grantMutationWithSynergy(chosen.id, allowMasterwork ? 4 : 3);
            syncPlayerParryScale();
            audio.playCardPick();
          }
          music.setMuffled(dbg.isOpen() || ui.isPauseOpen());
          inputCtrl.setDisabled(dbg.isOpen() || ui.isPauseOpen());
          onDone?.();
        },
        {
          ownedIds: mutMgr.ownedIds,
          rerolls: draftRerolls,
          onReroll: (excludeIds) => {
            if (rerolls <= 0) return null;
            rerolls -= 1;
            if (draftAltar.proofreader) {
              rerollDiscountPct = Math.min(0.25, rerollDiscountPct + 0.05);
            }
            audio.playCardPick();
            const firstUpg = draftAltar.splitDeckRank >= 2 && !firstRerollThisActUsed;
            firstRerollThisActUsed = true;
            const nextCards = mutMgr.rollDraftCards(roomNum, rng.next, finalMaxCards, excludeIds, loopCount, partnerIds, {
              ...draftOpts,
              guaranteeUpgrade: firstUpg,
            });
            return { cards: nextCards, rerolls };
          },
        }
      );
    }

    function applyGreedDeal(deal, roomNum, onDone) {
      audio.playGreedPick();
      if (deal.id === 'blood_ink') {
        player.state.hp = Math.max(1, player.state.hp - 1);
        lastUiHp = -1;
        awardReroll(2);
        addScore(1500, true);
        onDone?.();
      } else if (deal.id === 'double_down') {
        greedMods.extraEnemies += 2;
        openMutationDraft(roomNum, onDone);
      } else if (deal.id === 'overclock_pact') {
        greedMods.speedBoostRooms += 1;
        greedMods.tierStartRooms = Math.max(greedMods.tierStartRooms, 2);
        greedMods.tierStartLevel = Math.max(greedMods.tierStartLevel, 2);
        onDone?.();
      } else if (deal.id === 'gilded_bounty') {
        greedMods.extraApex += 1;
        if (player.state.crownId === 'glass') {
          addScore(2500, true);
          awardReroll(1);
        } else {
          player.state.maxHp += 1;
          player.state.hp = Math.min(player.state.maxHp, player.state.hp + 1);
          lastUiHp = -1;
          audio.playHeal();
        }
        onDone?.();
      } else if (deal.id === 'cursed_rush') {
        greedMods.draftPenalty += 1;
        const pool = MUTATIONS.filter((m) => !mutMgr.hasMutation(m.id));
        if (pool.length > 0) {
          const picked = pool[Math.floor(rng.next() * pool.length)];
          grantMutationWithSynergy(picked.id);
          syncPlayerParryScale();
          ui.showBannerToast(`GAINED // ${picked.name}`);
        }
        onDone?.();
      } else if (deal.id === 'shatter_tax') {
        rerolls = Math.max(0, rerolls - 1);
        ui.updateRerollsHud(rerolls);
        if (player.state.crownId === 'glass') {
          addScore(3000, true);
          greedMods.tierStartRooms = Math.max(greedMods.tierStartRooms, 1);
          greedMods.tierStartLevel = 3;
        } else {
          player.state.hp = player.state.maxHp;
          lastUiHp = -1;
          addScore(2000, true);
          audio.playHeal();
        }
        onDone?.();
      } else {
        onDone?.();
      }
    }

    function openGreedFlow(roomNum, onDone) {
      const deals = rollGreedDeals(
        {
          hp: player.state.hp,
          crownId: player.state.crownId,
          rerolls,
          unownedCount: MUTATIONS.filter((m) => !mutMgr.hasMutation(m.id)).length,
        },
        rng.next
      );
      if (deals.length === 0) {
        onDone?.();
        return;
      }
      gameState = 'DRAFT';
      inputCtrl.setDisabled(true);
      music.setMuffled(true);
      ui.openGreed(
        roomNum,
        deals,
        (deal) => {
          applyGreedDeal(deal, roomNum, () => {
            music.setMuffled(dbg.isOpen() || ui.isPauseOpen());
            inputCtrl.setDisabled(dbg.isOpen() || ui.isPauseOpen());
            onDone?.();
          });
        },
        () => {
          music.setMuffled(dbg.isOpen() || ui.isPauseOpen());
          inputCtrl.setDisabled(dbg.isOpen() || ui.isPauseOpen());
          onDone?.();
        }
      );
    }

    function onRoomCleared(roomNum) {
      inkShards.magnetAll();
      endingParryChain = player.state.parryChain;
      const clrAltar = altarMgr.getActiveBonuses(rng.isDaily());
      if (currentDoorType !== 'shrine') {
        roomsWithoutShrine += 1;
        if (clrAltar.tourniquetRank > 0 && roomsWithoutShrine >= 3) {
          roomsWithoutShrine = 0;
          const canHeal = clrAltar.tourniquetRank >= 2
            ? (player.state.hp < Math.ceil(player.state.maxHp * 0.5))
            : (player.state.hp === 1);
          if (canHeal && player.state.crownId !== 'glass') {
            player.state.hp = Math.min(player.state.maxHp, player.state.hp + 1);
            lastUiHp = -1;
            audio.playHeal();
            ui.showBannerToast('TOURNIQUET // +1 HP');
          }
        }
      }
      if (currentDoorType === 'vault' && clrAltar.vaultCompassRank >= 1) {
        awardReroll(1);
      }
      if (clrAltar.styleDividendRank > 0) {
        const idx = getStyleSnapshot().rankIndex;
        const sBonus = idx >= 3 ? (clrAltar.styleDividendRank >= 2 ? 10 : 6) : (idx === 2 ? (clrAltar.styleDividendRank >= 2 ? 5 : 3) : 0);
        if (sBonus > 0) addInkShards(sBonus);
      }
      if (clrAltar.precisionTaxRank > 0 && roomElapsedSec < 12) {
        addInkShards(clrAltar.precisionTaxRank >= 2 ? 6 : 3);
        warmStyleMeter(0.10);
      }
      if (!tookDamageThisRoom) {
        flawlessStreakCount += 1;
        if (roomNum === 9 || roomNum === 19) flawlessPreBoss = true;
        const bonus = 500 * loopCount;
        addScore(bonus, true);
        awardReroll(1);
        const fBonus = clrAltar.flawlessBonusShards || 0;
        if (fBonus > 0) {
          addInkShards(fBonus);
          ui.showBannerToast(`FLAWLESS +${bonus} · +${fBonus} SHARDS`);
        } else {
          ui.showBannerToast(`FLAWLESS +${bonus} · +1 REROLL`);
        }
      } else {
        flawlessStreakCount = 0;
      }

      grantUnlocksWithToast({ roomCleared: roomNum });

      hookBus.emit('onRoomClear', buildHookCtx({ roomNum }));
      const shouldDraft = currentDoorType === 'vault' || currentDoorType === 'mutation' || getDraftRoomsForLoop(loopCount).includes(roomNum);
      if (roomNum < ROOMS.length && shouldDraft && (getDraftRoomsForLoop(loopCount).includes(roomNum) || currentDoorType === 'vault')) {
        openMutationDraft(roomNum, () => {
          enterDoorChoiceState(roomNum);
        });
      } else if (roomNum < ROOMS.length && getGreedRoomsForLoop(loopCount).includes(roomNum)) {
        openGreedFlow(roomNum, () => {
          enterDoorChoiceState(roomNum);
        });
      } else if (roomNum < ROOMS.length) {
        enterDoorChoiceState(roomNum);
      }
    }

    function startColdOpenRoom() {
      isColdOpen = true;
      coldOpenStep = 0;
      roomHasSpawned = false;
      run.roomClearPending = false;
      run.roomClearSafe = false;
      run.roomClearTimer = 0;
      clearAllEnemies();
      arena.clearFloorScars(app.renderer);
      arena.setLayout('open');
      arena.setProps([], [], [], [], []);
      arena.setRoomRoman('0');
      roomDoors.close();
      bullet.recall();
      bullet.resetRoomModifiers();
      bullet2.recall();
      bullet2.resetRoomModifiers();
      player.reloadForRoom();
      player.state.x = 270;
      player.state.y = 740;
      const dummyRig = createEnemyRig('DART', enemyLayer, beamLayer);
      const dummy = createEnemyInstance('DART', 270, 260, dummyRig, 1, [], false);
      dummy.isDummy = true;
      dummy.spawningTimer = 0;
      enemies.push(dummy);
      music.setTrack('combat');
      gameState = 'COMBAT';
      inputCtrl.setDisabled(dbg.isOpen() || ui.isPauseOpen());
      ui.showBannerToast('COLD OPEN // HOLD SPACE TO AIM & SHOOT');
    }

    function startNewRun(isDaily = false) {
      rng.setMode(isDaily);
      recordsMgr.recordRunStart();
      ui.setDailyModeBadge(isDaily);

      activeCrownId = isDaily ? 'iron' : ui.getSelectedCrown();
      activeDecrees = isDaily ? [] : ui.getActiveDecrees();
      const crownDef = getCrownDef(activeCrownId);
      runScoreMult = computeRunScoreMultiplier(activeCrownId, activeDecrees, CROWNS);
      ui.updateCrownDecreeHud(activeCrownId, activeDecrees, isDaily);

      gsap.killTweensOf(roomBanner);
      if (roomBanner) roomBanner.style.opacity = '0';
      gsap.killTweensOf(roomTitleBanner);
      if (roomTitleBanner) roomTitleBanner.style.opacity = '0';
      ui.hideAutopsy();
      gameoverOverlay?.classList.add('hidden');
      victoryOverlay?.classList.add('hidden');
      ui.closeGreed(false);
      ui.closePause();
      ui.closeRecords();
      ui.closePatchNotes();
      ui.closeAltar();
      ui.closeBuildModal();
      ui.closeIndex();
      ui.closeDecrees();

      const altarBonuses = altarMgr.getActiveBonuses(isDaily);
      run.roomClearPending = false;
      run.roomClearSafe = false;
      run.roomClearTimer = 0;
      roomHasSpawned = false;
      floorChalk.resetRun();
      greedMods = { extraEnemies: 0, speedBoostRooms: 0, extraApex: 0, tierStartRooms: 0, tierStartLevel: 1, draftPenalty: 0 };
      clearAllEnemies();
      mutationFx.clearAll();
      inkShards.clear();
      roomDoors.close();
      blackMarket.close();
      ui.closeActMap();
      boss.reset();
      fx.reset();
      cutFrameLayer.reset();
      roomTransLayer.reset();
      arena.clearFloorScars(app.renderer);
      bullet.setCrownProfile(crownDef);
      bullet2.setCrownProfile(crownDef);
      bullet.recall();
      bullet.resetRoomModifiers();
      bullet2.recall();
      bullet2.resetRoomModifiers();
      player.resetRun(crownDef, activeDecrees);
      player.state.maxBreath = 2.8 + (altarBonuses.breathBonusSec || 0);
      player.state.breath = player.state.maxBreath;
      if (altarBonuses.extraMaxHp > 0 && activeCrownId !== 'glass') {
        player.state.maxHp += altarBonuses.extraMaxHp;
        player.state.hp = player.state.maxHp;
      }
      player.state.gildedGuard = altarBonuses.startingGuard || 0;
      audio.setYankActive(false);

      mutMgr.clearAll();
      hookBus.emit('onReset', buildHookCtx());
      if (altarBonuses.headStartMutations > 0 && MUTATIONS.length > 0) {
        const freeMut = MUTATIONS[Math.floor(rng.next() * MUTATIONS.length)];
        grantMutationWithSynergy(freeMut.id);
        ui.showBannerToast(`HEAD START // ${freeMut.name}`);
      }
      overdriveEdgeMult = 1.0;
      syncPlayerParryScale();

      loopCount = 1;
      actMap = generateActMap(1, rng.next);
      ui.closeActMap();
      score = 0;
      runInkShards = (altarBonuses.startingInkShards || 0) + (activeDecrees.length * (altarBonuses.decreeGambleBonus || 0));
      currentDoorType = 'mutation';
      bossesClearedThisRun = 0;
      stubbornClayUsed = false;
      blackInkCreditUsed = false;
      masterPlateUsedThisAct = false;
      firstRerollThisActUsed = false;
      openVaultUsedThisAct = false;
      masterworkUsedThisRun = false;
      fatedDuoUsedThisRun = false;
      banishChargesLeft = altarBonuses.banishCharges || 0;
      banishedMutationIds = [];
      rerollDiscountPct = 0;
      flawlessStreakCount = 0;
      flawlessPreBoss = false;
      vaultStreakCount = 0;
      roomsWithoutShrine = 0;
      ashRecoveryTimer = 0;
      endingParryChain = 0;
      chainAnchorLeft = altarBonuses.chainAnchorRooms || 0;
      rerolls = 2 + altarBonuses.extraRerolls;
      runElapsedSec = 0;
      totalKills = 0;
      slowmoBudget = SLOWMO_CONFIG.maxBudget;
      lastUiHp = -1;
      ui.updateStyleHud(resetStyleRank());
      ui.updateScoreHud(0, getScoreMultiplier(), false);
      ui.updateRerollsHud(rerolls);
      ui.updateShardsHud(runInkShards);
      ui.updateGuardHud(player.state.gildedGuard);
      music.setMuffled(false);
      music.setOverdrive(false);

      tookShrineThisRun = false;
      victoryIsTrueClear = false;
      isColdOpen = false;
      coldOpenStep = 0;
      thresholdHands.triggerTetherSnap(270, 960, 270, 740, COLORS.playerArmor, 0.35);
      ui.hideTitle(() => {
        inputCtrl.setDisabled(dbg.isOpen());
        let coldDone = false;
        try { coldDone = localStorage.getItem(COLD_OPEN_KEY) === '1'; } catch {}
        if (!isDaily && !coldDone) startColdOpenRoom();
        else startRoom(0);
      });
    }

    function enterOverdriveLoop() {
      victoryOverlay?.classList.add('hidden');
      loopCount += 1;
      actMap = generateActMap(loopCount, rng.next);
      ui.closeActMap();
      const altarBonuses = altarMgr.getActiveBonuses(rng.isDaily());
      masterPlateUsedThisAct = false;
      firstRerollThisActUsed = false;
      openVaultUsedThisAct = false;
      if (altarBonuses.secondBinding) stubbornClayUsed = false;
      rerolls = Math.max(rerolls, 2 + altarBonuses.extraRerolls);
      ui.updateRerollsHud(rerolls);
      currentDoorType = 'mutation';
      player.state.hp = Math.min(player.state.maxHp, player.state.hp + 1);
      if (altarBonuses.dryInkRank >= 2) {
        player.state.gildedGuard = Math.max(player.state.gildedGuard || 0, 1);
      }
      if (altarBonuses.marrowReserveRank >= 1 && player.state.hp <= 1) {
        player.state.hp = Math.min(player.state.maxHp, 2);
      } else if (altarBonuses.marrowReserveRank >= 2 && player.state.hp > 1) {
        player.state.gildedGuard = Math.max(player.state.gildedGuard || 0, 1);
      }
      ui.updateGuardHud(player.state.gildedGuard);
      if (altarBonuses.pressProof) {
        const upgPool = mutMgr.ownedIds.filter((id) => mutMgr.getLevel(id) < 3);
        if (upgPool.length > 0) {
          const pick = upgPool[Math.floor(rng.next() * upgPool.length)];
          grantMutationWithSynergy(pick);
          syncPlayerParryScale();
        } else {
          addInkShards(35);
          ui.showBannerToast('PRESS PROOF // +35 SHARDS');
        }
      }
      lastUiHp = -1;
      startRoom(0);
    }

    retryBtn?.addEventListener('click', () => startNewRun(rng.isDaily()));
    playAgainBtn?.addEventListener('click', () => startNewRun(rng.isDaily()));

    function renderHearts(container, hp, shake) {
      if (!container) return;
      const nodes = container.querySelectorAll('.heart-diamond');
      nodes.forEach((el, idx) => {
        const isFull = idx < hp;
        el.classList.toggle('full', isFull);
        el.classList.toggle('lost', !isFull);
      });
      if (shake) {
        gsap.fromTo(
          container,
          { x: -4 },
          { x: 0, duration: 0.28, ease: 'elastic.out(1, 0.3)' }
        );
      }
    }

    function applyPlayerDamage(fatalCause = null) {
      if (run.roomClearSafe || gameState !== 'COMBAT') return;
      const dmgAltar = altarMgr.getActiveBonuses(rng.isDaily());
      if ((player.state.gildedGuard || 0) > 0 && player.state.invulnTimer <= 0 && !player.state.godMode && player.state.dashTimer <= 0) {
        player.state.gildedGuard -= 1;
        player.state.invulnTimer = 0.85;
        ui.updateGuardHud(player.state.gildedGuard);
        thresholdHands.triggerTetherSnap(player.state.x, player.state.y, player.state.x, 960, COLORS.tier3, 0.25);
        sparks.spawnBurst(player.state.x, player.state.y, 0, -1, 20, COLORS.coreAccent, Math.PI * 2);
        if (dmgAltar.shatterBufferRadius > 0 && mutationFx.mageOrbs) {
          mutationFx.spawnShockRing(player.state.x, player.state.y, dmgAltar.shatterBufferRadius, COLORS.playerArmor);
          for (let i = mutationFx.mageOrbs.length - 1; i >= 0; i--) {
            const o = mutationFx.mageOrbs[i];
            if (Math.hypot(o.x - player.state.x, o.y - player.state.y) <= dmgAltar.shatterBufferRadius) {
              mutationFx.mageOrbs.splice(i, 1);
            }
          }
        }
        audio.playShieldClang();
        fx.triggerWallBounce(0, 1);
        ui.showBannerToast('GILDED GUARD ABSORBED');
        return;
      }
      if (!player.state.godMode && player.state.invulnTimer <= 0 && player.state.dashTimer <= 0 && player.state.hp === 1 && mutMgr.hasSynergy('blood_contract') && runInkShards >= 50) {
        runInkShards -= 50;
        ui.updateShardsHud(runInkShards);
        player.state.invulnTimer = 1.0;
        thresholdHands.triggerTetherSnap(player.state.x, player.state.y, player.state.x, 960, COLORS.tier3, 0.25);
        mutationFx.spawnShockRing(player.state.x, player.state.y, 130, 0xF5B841);
        audio.playShieldClang();
        ui.showBannerToast('BLOOD CONTRACT // BLADES SHATTERED');
        return;
      }
      if (!player.state.godMode && player.state.invulnTimer <= 0 && player.state.dashTimer <= 0 && player.state.hp === 1 && !stubbornClayUsed && dmgAltar.stubbornClay && getContinuousRoomNumber() >= 6) {
        stubbornClayUsed = true;
        player.state.invulnTimer = 1.0;
        thresholdHands.triggerTetherSnap(player.state.x, player.state.y, player.state.x, 960, COLORS.tier3, 0.25);
        if (dmgAltar.secondBinding) {
          bullet.recall();
          bullet2.recall();
          player.reloadForRoom();
        }
        if (mutationFx.mageOrbs) mutationFx.mageOrbs.length = 0;
        mutationFx.spawnShockRing(player.state.x, player.state.y, 140, COLORS.playerArmor);
        audio.playShieldClang();
        ui.showBannerToast('STUBBORN CLAY // SURVIVED');
        return;
      }
      const invulnBonus = dmgAltar.invulnBonusSec || 0;
      if (!player.takeDamage(invulnBonus)) return;
      if (dmgAltar.ashRecoverySec > 0) {
        ashRecoveryTimer = dmgAltar.ashRecoverySec;
      }
      if (chainAnchorLeft > 0 && player.state.parryChain > 0) {
        chainAnchorLeft -= 1;
      } else {
        player.state.parryChain = 0;
      }
      ui.updateStyleHud(penalizeStyle(dmgAltar.coldPoise));
      tookDamageThisRoom = true;
      mutMgr.mutState.siphonCount = 0;
      renderHearts(desktopHearts, player.state.hp, true);
      renderHearts(mobileHearts, player.state.hp, true);
      audio.playPlayerHurt();

      if (!player.state.alive) {
        worldContainer.filters = null;
        fx.reset();
        audio.setYankActive(false);
        recordsMgr.recordDeath();
        audio.playPulseDrop();

        const contRoom = getContinuousRoomNumber();
        const newBests = recordsMgr.commitRun({
          score,
          continuousRoom: contRoom,
          loopCount,
          bestChain: player.state.bestParryChain,
          isDaily: rng.isDaily(),
        });
        ui.syncRecords(recordsMgr.getRecords());
        ui.setNewBestBadges('go', newBests);

        gameState = 'GAME_OVER';
        stateTimer = 0;
        music.playGameOverCadence();
        if (goScore) goScore.textContent = String(score);
        if (goRoom) goRoom.textContent = loopCount > 1 ? `L${loopCount} · R0${currentRoomIndex + 1}` : String(contRoom).padStart(2, '0');
        if (goKills) goKills.textContent = String(totalKills).padStart(2, '0');
        if (goChain) goChain.textContent = `x${player.state.bestParryChain}`;
        const peakRank = getStyleSnapshot().peakRank;
        ui.setPeakStyle(peakRank);
        const endAltar = altarMgr.getActiveBonuses(rng.isDaily());
        const earned = computeCrownShardReward({
          roomsCleared: Math.max(0, contRoom - 1),
          peakRank,
          bossClearsThisRun: bossesClearedThisRun,
          isVictory: false,
          crownShardMult: endAltar.crownShardMult || 1.0,
          decreeCount: activeDecrees.length,
          cleanProofMult: endAltar.cleanProofMult || 0,
          synergyCount: mutMgr.getActiveSynergyList().length,
          archivalMult: endAltar.archivalInkMult || 0,
          flatBossBonus: endAltar.flatBossCrownShards || 0,
          unspentInkShards: runInkShards,
          carryoverRatio: endAltar.carryoverRatio || 0,
        });
        const totalCS = altarMgr.addCrownShards(earned);
        ui.setCrownShardsEarned(earned, totalCS);

        const cause = fatalCause || { label: 'VESSEL SHATTERED', x: player.state.x, y: player.state.y };
        recordsMgr.recordDossierDeath(cause.label);
        ui.syncRecords(recordsMgr.getRecords());
        ui.showAutopsy(cause);
        gameoverOverlay?.classList.remove('hidden');
      } else {
        fx.triggerPlayerHurt();
      }
    }

    function getSafeMuzzleOrigin() {
      const raw = player.getMuzzlePosition();
      const pad = BULLET_CONFIG.radius + 1;
      return {
        x: Math.max(ARENA_BOUNDS.minX + pad, Math.min(ARENA_BOUNDS.maxX - pad, raw.x)),
        y: Math.max(ARENA_BOUNDS.minY + pad, Math.min(ARENA_BOUNDS.maxY - pad, raw.y)),
      };
    }

    function handleBossPhase2ReflectorsLock() {
      arena.setLayout('arbiter_mirror_pillars');
      const segs = arena.getActiveSegments();
      resolveCircleArenaSegments(player.state, segs);
      for (const bCtrl of getActiveBulletCtrls()) {
        if (bCtrl.state.active) {
          resolveCircleArenaSegments(bCtrl.state, segs);
        }
      }
    }

    function handleBossDropPillars() {
      arena.setLayout('arbiter_sanctum');
    }

    function triggerBossFinisherFlow(bx, by) {
      engageRoomClearSafe();
      inkShards.magnetAll();
      bossesClearedThisRun += 1;
      totalKills += 1;
      addScore(3000 * loopCount, true);
      bullet.recall();
      bullet2.recall();
      player.reloadForRoom();
      audio.setYankActive(false);
      fx.triggerBossFinisher(bx, by);
      audio.playBossDefeat();
      music.setTrack('victory');
      recordsMgr.recordDossierKill(boss.state.archetype === 'rift_warden' ? 'rift_warden' : 'arbiter');
      const vicPreAltar = altarMgr.getActiveBonuses(rng.isDaily());
      if (vicPreAltar.cleanseSealCount > 0 && activeDecrees.length > 0) {
        for (let ci = 0; ci < vicPreAltar.cleanseSealCount && activeDecrees.length > 0; ci++) {
          activeDecrees.pop();
        }
        ui.updateCrownDecreeHud(activeCrownId, activeDecrees, rng.isDaily());
      }
      if (vicPreAltar.bossJackpotShards > 0) {
        addInkShards(vicPreAltar.bossJackpotShards);
      }
      grantUnlocksWithToast({ bossCleared: true, monolithGold: Boolean(vicPreAltar.crownEdition && loopCount >= 2) });

      const contRoom = getContinuousRoomNumber();
      const bossClearSec = loopCount === 1 ? runElapsedSec : null;
      const newBests = recordsMgr.commitRun({
        score,
        continuousRoom: contRoom,
        loopCount,
        bestChain: player.state.bestParryChain,
        isDaily: rng.isDaily(),
        bossClearTimeSec: bossClearSec,
      });
      ui.syncRecords(recordsMgr.getRecords());
      ui.setNewBestBadges('vic', newBests);
      ui.setOverdriveButtonLoop(loopCount + 1);

      gameState = 'BOSS_DEFEAT';
      stateTimer = 2.0;
      music.setMuffled(true);
      const isWardenKill = boss.state.archetype === 'rift_warden';
      ui.showBannerToast(isWardenKill ? '...there is nothing left holding the door.' : '...go back down. while they still remember your name.');
      victoryIsTrueClear = !altarMgr.isEnabled() || Object.values(altarMgr.getAltarState().ranks || {}).every((r) => r === 0);
      ui.setVictoryOutcome(victoryIsTrueClear);
      if (loopCount >= 2 && victoryIsTrueClear) {
        audio.playWarmSwell();
      }
      if (vicScore) vicScore.textContent = String(score);
      if (vicTime) vicTime.textContent = `${runElapsedSec.toFixed(1)}s`;
      if (vicKills) vicKills.textContent = String(totalKills).padStart(2, '0');
      if (vicChain) vicChain.textContent = `x${player.state.bestParryChain}`;
      const peakRank = getStyleSnapshot().peakRank;
      ui.setPeakStyle(peakRank);
      const vicAltar = altarMgr.getActiveBonuses(rng.isDaily());
      if (vicAltar.dryInkRank >= 1 && player.state.crownId !== 'glass') {
        player.state.hp = Math.min(player.state.maxHp, player.state.hp + 1);
        lastUiHp = -1;
      }
      if (vicAltar.crownMint && getStyleSnapshot().rankIndex >= 3) {
        addInkShards(25);
      }
      const earned = computeCrownShardReward({
        roomsCleared: contRoom,
        peakRank,
        bossClearsThisRun: bossesClearedThisRun,
        isVictory: true,
        crownShardMult: vicAltar.crownShardMult || 1.0,
        decreeCount: activeDecrees.length,
        cleanProofMult: vicAltar.cleanProofMult || 0,
        synergyCount: mutMgr.getActiveSynergyList().length,
        archivalMult: vicAltar.archivalInkMult || 0,
        flatBossBonus: (vicAltar.flatBossCrownShards || 0) + (vicAltar.crownMint && getStyleSnapshot().rankIndex >= 3 ? 25 : 0),
        unspentInkShards: runInkShards,
        carryoverRatio: vicAltar.carryoverRatio || 0,
      });
      const totalCS = altarMgr.addCrownShards(earned);
      ui.setCrownShardsEarned(earned, totalCS);
    }

    const bossCallbacks = {
      onBossPhase2Dialogue: (arch) => {
        ui.showBannerToast(arch === 'rift_warden' ? '"STOP PULLING."' : '"YOU ARE DRAINING THE FLOOR BELOW."');
      },
      onBossParry: (bx, by, rallyCount) => {
        if (boss.state.phase === 3) {
          arena.stampBossScar(player.state.x, player.state.y, bx, by, false, app.renderer);
        }
        const dirX = Math.cos(Math.atan2(player.state.y - by, player.state.x - bx));
        const dirY = Math.sin(Math.atan2(player.state.y - by, player.state.x - bx));
        sparks.spawnBurst(bx, by, dirX, dirY, 16, COLORS.coreAccent, 1.5);
        fx.triggerBossParry(bx, by, dirX, dirY);
        audio.playBossParry(rallyCount);
      },
      onGuardBreak: (bx, by) => {
        addScore(1000 * loopCount, true);
        sparks.spawnBurst(bx, by, 0, 1, 24, COLORS.coreAccent, Math.PI * 2);
        fx.triggerBossGuardBreak(bx, by);
        audio.playBossGuardBreak();
      },
      onFinisher: (bx, by) => triggerBossFinisherFlow(bx, by),
      onPassiveChip: (bx, by) => {
        sparks.spawnBurst(bx, by, 0, 1, 8, COLORS.playerArmor, Math.PI * 2);
        audio.playBounce(2);
      },
      onBankTick: () => audio.playBossBankTick(),
      onFeintCharge: () => audio.playBossFeintCharge(),
      onBlink: () => audio.playBossBlink(),
      onReflectorWarning: () => audio.playSpawn(),
      onReflectorsLock: () => handleBossPhase2ReflectorsLock(),
      onDropPillars: () => handleBossDropPillars(),
      onGuardDeflect: (bx, by) => {
        sparks.spawnBurst(bx, by, 0, 1, 14, COLORS.bronzeBevel, Math.PI * 2);
        audio.playBossGuardDeflect();
      },
      onBlinkVolley: () => audio.playBossBlinkVolley(),
      onChalkLineFire: (cl) => {
        arena.stampBossScar(cl.x1, cl.y1, cl.x2, cl.y2, false, app.renderer);
        audio.playLanceFire();
      },
      onCritHit: (label) => {
        if (String(label).includes('BANK')) handleStyleGain('bank_hit');
        if (String(label).includes('HIJACK')) handleStyleGain('hijack_counter');
        ui.showBannerToast(label);
      },
      onResetPlayerDash: () => player.resetDashCooldown(),
      onExecuteReady: () => {
        audio.playBossExecuteReady();
        ui.showBannerToast('[ EXECUTE ]');
      },
      onExecuteConfirm: (bx, by) => {
        handleStyleGain('boss_execute');
        arena.stampBossScar(bx, by, bx, by, true, app.renderer);
        cutFrameLayer.trigger(bx, by, -Math.PI * 0.25, 'execute', 0.11);
        audio.playBossExecuteSlash();
        triggerCameraZoom(1.055);
      },
      onExecuteMiss: (bx, by) => {
        sparks.spawnBurst(bx, by, 0, 1, 14, COLORS.tier3, Math.PI * 2);
        const ang = Math.atan2(player.state.y - by, player.state.x - bx);
        player.state.vx = Math.cos(ang) * 420;
        player.state.vy = Math.sin(ang) * 420;
        ui.showBannerToast('EXECUTE MISSED');
      },
      onPhase3Enter: () => {
        music.setBossPhase(3);
        for (const bCtrl of getActiveBulletCtrls()) {
          if (bCtrl.state.active && bCtrl.state.tier < 2) {
            bCtrl.upgradeTier(2);
          }
        }
      },
      onCleaveWindup: () => audio.playLanceCharge(),
      onCleaveFire: () => audio.playLanceFire(),
      onWardenOrb: (bx, by, ang) => {
        mutationFx.spawnMageOrb(bx, by, ang, 255, true);
        audio.playFire();
      },
    };

    function syncHud(fpsValue, substeps) {
      if (player.state.hp !== lastUiHp) {
        lastUiHp = player.state.hp;
        renderHearts(desktopHearts, player.state.hp, false);
        renderHearts(mobileHearts, player.state.hp, false);
      }

      const roomNum = currentRoomIndex + 1;
      const roomKey = `${loopCount}_${roomNum}`;
      if (roomKey !== lastUiRoomKey) {
        lastUiRoomKey = roomKey;
        const rPad = String(roomNum).padStart(2, '0');
        if (desktopRoom) desktopRoom.textContent = loopCount > 1 ? `L${loopCount} · R${rPad}` : `${rPad} / 10`;
        if (mobileRoom) mobileRoom.textContent = loopCount > 1 ? `L${loopCount}·${rPad}` : `R${rPad}`;
      }

      const aliveCount = enemies.filter((e) => e.alive).length + (boss.state.active && boss.state.alive ? 1 : 0);
      if (aliveCount !== lastUiEnemies) {
        lastUiEnemies = aliveCount;
        const ePad = String(aliveCount).padStart(2, '0');
        if (desktopEnemies) desktopEnemies.textContent = ePad;
        if (mobileEnemies) mobileEnemies.textContent = `E${ePad}`;
      }

      const isLoaded = player.state.isLoaded;
      if (isLoaded !== lastUiLoaded) {
        lastUiLoaded = isLoaded;
        const label = isLoaded ? 'LOADED' : 'IN FLIGHT';
        const addCls = isLoaded ? 'state-loaded' : 'state-flight';
        const remCls = isLoaded ? 'state-flight' : 'state-loaded';
        if (desktopBulletState) {
          desktopBulletState.textContent = label;
          desktopBulletState.classList.remove(remCls);
          desktopBulletState.classList.add(addCls);
        }
      }

      const chain = player.state.parryChain;
      if (chain !== lastUiChain) {
        lastUiChain = chain;
        const chainText = `x${chain}`;
        if (desktopParryChain) desktopParryChain.textContent = chainText;
        if (mobileParryChain) {
          mobileParryChain.textContent = chainText;
          mobileParryChain.classList.toggle('hidden', chain <= 0);
          mobileParryChain.classList.toggle('combo-hot', chain >= 3);
        }
        ui.updateScoreHud(score, getScoreMultiplier(), false);
      }

      const activeTier = bullet.state.active ? bullet.state.tier : 1;
      if (activeTier !== lastUiTier) {
        lastUiTier = activeTier;
        const tierClass = `tier-${activeTier}`;
        if (desktopTierBadge) {
          desktopTierBadge.textContent = `TIER ${activeTier}`;
          desktopTierBadge.className = `tier-badge ${tierClass}`;
        }
        if (mobileTierBadge) {
          mobileTierBadge.textContent = `T${activeTier}`;
          mobileTierBadge.className = `tier-badge ${tierClass}`;
        }
        if (desktopTierFill) desktopTierFill.className = `tier-bar-fill ${tierClass}`;
      }

      const modeLabel = inputCtrl.state.mode === 'touch' ? 'TOUCH' : 'PC';
      if (modeLabel !== lastUiMode) {
        lastUiMode = modeLabel;
        if (desktopInputMode) desktopInputMode.textContent = modeLabel;
      }

      const owned = mutMgr.getOwnedList();
      const activeSynergies = mutMgr.getActiveSynergyList();
      const mutSig = activeSynergies.map((s) => s.id).join(',') + '||' + owned.map((m) => `${m.id}:${mutMgr.getStatusBadge(m.id, bullet.state)}`).join('|');
      if (mutSig !== lastMutSignature) {
        lastMutSignature = mutSig;
        ui.syncActiveMutations(owned, (id) => mutMgr.getStatusBadge(id, bullet.state), activeSynergies, (id) => mutMgr.getLevel(id));
      }

      ui.updateBossHud(boss.state);

      if (desktopSubsteps) desktopSubsteps.textContent = `${substeps} / frame`;
      if (fpsValue !== null && desktopFps) desktopFps.textContent = `${fpsValue} FPS`;
    }

    // Register ALL 26 Debug Console Commands
    dbg.registerCommand('help', 'help', 'List all commands', ({}, { print, commands }) => {
      for (const c of commands.values()) {
        print(`${c.usage.padEnd(28)} ${c.description}`, 'info');
      }
    });

    dbg.registerCommand('god', 'god', 'Toggle god mode', ({}, { print }) => {
      player.state.godMode = !player.state.godMode;
      ui.setGodBadge(player.state.godMode);
      print(`God mode: ${player.state.godMode ? 'ON' : 'OFF'}`, 'ok');
    });

    dbg.registerCommand('hp', 'hp <n>', 'Set player HP (1-5)', (args, { print }) => {
      const val = parseInt(args[0], 10);
      if (Number.isNaN(val)) return print('Usage: hp <n>', 'err');
      player.state.maxHp = Math.max(player.state.maxHp, val);
      player.state.hp = Math.max(0, Math.min(player.state.maxHp, val));
      print(`HP set to ${player.state.hp}/${player.state.maxHp}`, 'ok');
    });

    dbg.registerCommand('room', 'room <1-10>', 'Warp to room 1-10', (args, { print }) => {
      const r = parseInt(args[0], 10);
      if (Number.isNaN(r) || r < 1 || r > ROOMS.length) return print('Room must be 1..10', 'err');
      ui.hideTitle(() => startRoom(r - 1));
      print(`Warped to Room ${r}`, 'ok');
    });

    dbg.registerCommand('clear', 'clear', 'Kill all active enemies', ({}, { print }) => {
      for (const e of [...enemies]) killEnemy(e, false);
      print('Cleared all enemies.', 'ok');
    });

    dbg.registerCommand('spawn', 'spawn <dart|aegis|lance|vex|ronin|ram|rift_blade|prism_mage|slit_sniper|bulwark|crucible> [n]', 'Spawn enemy', (args, { print }) => {
      const type = (args[0] || '').toUpperCase();
      if (!ENEMY_TYPES[type]) return print('Types: dart, aegis, lance, vex, ronin, ram, rift_blade, prism_mage, slit_sniper, bulwark, crucible', 'err');
      const count = Math.max(1, Math.min(10, parseInt(args[1] || '1', 10) || 1));
      const layoutKey = getRoomDef(currentRoomIndex, loopCount).layout;
      for (let i = 0; i < count; i++) {
        const pos = findFairSpawnPosition(player.state.x, player.state.y, layoutKey, type, enemies, rng.next);
        const rig = createEnemyRig(type, enemyLayer, beamLayer);
        enemies.push(createEnemyInstance(type, pos.x, pos.y, rig, loopCount));
        recordsMgr.markDossierEncounter(type.toLowerCase());
      }
      print(`Spawned ${count}x ${type}`, 'ok');
    });

    dbg.registerCommand('tier', 'tier <1|2|3>', 'Set active bullet tier', (args, { print }) => {
      const t = parseInt(args[0], 10);
      if (![1, 2, 3].includes(t)) return print('Tier must be 1, 2, or 3', 'err');
      if (!bullet.state.active) {
        const origin = getSafeMuzzleOrigin();
        bullet.fire(origin.x, origin.y, player.state.aimAngle);
        player.triggerFireRecoil();
      }
      bullet.upgradeTier(t);
      print(`Bullet tier set to ${t}`, 'ok');
    });

    dbg.registerCommand('reload', 'reload', 'Reload bullet to chamber', ({}, { print }) => {
      bullet.recall();
      player.reloadForRoom();
      print('Chamber reloaded.', 'ok');
    });

    dbg.registerCommand('speed', 'speed <0.1-3.0>', 'Set simulation speed multiplier', (args, { print }) => {
      const s = parseFloat(args[0]);
      if (Number.isNaN(s) || s < 0.1 || s > 3.0) return print('Speed must be 0.1..3.0', 'err');
      debugSpeedMult = s;
      print(`Speed multiplier: ${s.toFixed(2)}x`, 'ok');
    });

    dbg.registerCommand('hitboxes', 'hitboxes', 'Toggle PixiJS v8 hitbox overlay', ({}, { print, toggleHitboxes }) => {
      const on = toggleHitboxes();
      print(`Hitbox overlay: ${on ? 'ON' : 'OFF'}`, 'ok');
    });

    dbg.registerCommand('kill', 'kill', 'Kill player immediately', ({}, { print }) => {
      player.state.godMode = false;
      player.state.invulnTimer = 0;
      player.state.hp = 1;
      applyPlayerDamage();
      print('Player killed.', 'warn');
    });

    dbg.registerCommand('reset', 'reset', 'Reset entire run to Room 1', ({}, { print }) => {
      startNewRun(false);
      print('Run reset.', 'ok');
    });

    dbg.registerCommand('draft', 'draft', 'Open live 3-card Mutation Draft', ({}, { print }) => {
      openMutationDraft(currentRoomIndex + 1, () => {
        gameState = 'COMBAT';
      });
      print('Opened Mutation Draft.', 'ok');
    });

    dbg.registerCommand('mut', 'mut <id>', 'Grant mutation by ID', (args, { print }) => {
      const id = (args[0] || '').toLowerCase();
      if (!MUTATION_BY_ID[id]) return print(`Unknown mutation '${id}'. Try 'listmuts'.`, 'err');
      const res = grantMutationWithSynergy(id);
      if (res?.granted) {
        syncPlayerParryScale();
        print(`Granted: ${MUTATION_BY_ID[id].name}`, 'ok');
      } else {
        print(`Already owned: ${id}`, 'warn');
      }
    });

    dbg.registerCommand('unmut', 'unmut <id>', 'Remove mutation by ID', (args, { print }) => {
      const id = (args[0] || '').toLowerCase();
      if (mutMgr.removeMutation(id)) {
        syncPlayerParryScale();
        print(`Removed: ${id}`, 'ok');
      } else {
        print(`Not owned: ${id}`, 'warn');
      }
    });

    dbg.registerCommand('listmuts', 'listmuts', 'List all 12 mutation IDs', ({}, { print }) => {
      for (const m of MUTATIONS) {
        const owned = mutMgr.hasMutation(m.id) ? '[OWNED]' : '[     ]';
        print(`${owned} ${m.id.padEnd(18)} (${m.rarity}) ${m.name}`, owned === '[OWNED]' ? 'ok' : 'info');
      }
    });

    dbg.registerCommand('clearmuts', 'clearmuts', 'Strip all active mutations', ({}, { print }) => {
      mutMgr.clearAll();
      syncPlayerParryScale();
      bullet.resetRoomModifiers();
      print('Cleared all mutations.', 'ok');
    });

    dbg.registerCommand('boss', 'boss [skip]', 'Jump to Room 10 (The Arbiter)', (args, { print }) => {
      const skip = (args[0] || '').toLowerCase() === 'skip';
      player.state.hp = player.state.maxHp;
      player.state.alive = true;
      ui.hideTitle(() => startRoom(9, skip));
      print(`Warped to Room 10 (The Arbiter)${skip ? ' [INTRO SKIPPED]' : ''}`, 'ok');
    });

    dbg.registerCommand('phase', 'phase <1|2|3>', 'Force Arbiter phase 1-3', (args, { print }) => {
      const p = parseInt(args[0], 10);
      if (![1, 2, 3].includes(p)) return print('Phase must be 1, 2, or 3', 'err');
      if (!boss.state.active) ui.hideTitle(() => startRoom(9, true));
      boss.enterPhase(p, bossCallbacks);
      if (p >= 2 && !boss.state.reflectorsDeployed) {
        boss.state.reflectorWarningTimer = 0;
        boss.state.reflectorsDeployed = true;
        handleBossPhase2ReflectorsLock();
      }
      print(`Arbiter forced to Phase ${p}`, 'ok');
    });

    dbg.registerCommand('guardbreak', 'guardbreak', 'Break current Arbiter phase', ({}, { print }) => {
      if (!boss.state.active || !boss.state.alive) return print('Arbiter not active.', 'err');
      boss.state.posture = 0;
      if (boss.state.phase < 3) {
        bossCallbacks.onGuardBreak(boss.state.x, boss.state.y);
        boss.enterPhase(boss.state.phase + 1, bossCallbacks);
        print(`Guard Break! Advanced to Phase ${boss.state.phase}`, 'ok');
      } else {
        boss.state.alive = false;
        boss.state.crownRelicActive = true;
        triggerBossFinisherFlow(boss.state.x, boss.state.y);
        print('Phase 3 Guard Break -> Finisher!', 'ok');
      }
    });

    dbg.registerCommand('posture', 'posture <0.1-3.0>', 'Set Arbiter posture directly', (args, { print }) => {
      const val = parseFloat(args[0]);
      if (Number.isNaN(val) || val < 0.1 || val > 3.0) return print('Posture must be 0.1..3.0', 'err');
      if (!boss.state.active) return print('Arbiter not active.', 'err');
      boss.state.posture = val;
      print(`Arbiter posture set to ${val.toFixed(2)}`, 'ok');
    });

    dbg.registerCommand('rallyassist', 'rallyassist <on|off>', 'Toggle Rally Lock-On Assist', (args, { print }) => {
      const arg = (args[0] || '').toLowerCase();
      if (arg !== 'on' && arg !== 'off') return print('Usage: rallyassist <on|off>', 'err');
      ui.setRallyAssist(arg === 'on');
      print(`Rally Lock-On Assist: ${arg.toUpperCase()}`, 'ok');
    });

    // Milestone 6 Commands (4) -> 26 total
    dbg.registerCommand('loop', 'loop <n>', 'Jump to Overdrive Loop <n> Room 1', (args, { print }) => {
      const n = Math.max(1, parseInt(args[0] || '2', 10) || 2);
      loopCount = n;
      ui.hideTitle(() => startRoom(0));
      print(`Warped to Loop ${n} · Room 01`, 'ok');
    });

    dbg.registerCommand('score', 'score <n>', 'Set current run score', (args, { print }) => {
      const n = Math.max(0, parseInt(args[0] || '0', 10) || 0);
      score = n;
      ui.updateScoreHud(score, getScoreMultiplier(), true);
      print(`Score set to ${score}`, 'ok');
    });

    dbg.registerCommand('overdrive', 'overdrive', 'Trigger Victory / Overdrive screen', ({}, { print }) => {
      ui.hideTitle(() => {
        triggerBossFinisherFlow(ARENA_WIDTH * 0.5, 215);
        stateTimer = 0.05;
      });
      print('Triggered CROWN CLAIMED / Overdrive overlay.', 'ok');
    });

    dbg.registerCommand('clearrecords', 'clearrecords', 'Wipe localStorage records', ({}, { print }) => {
      recordsMgr.clearRecords();
      ui.syncRecords(recordsMgr.getRecords());
      print('Cleared all localStorage records.', 'warn');
    });

    // v1.1.0 Commands (5) -> 31 total
    dbg.registerCommand('unlockall', 'unlockall', 'Unlock all Crowns & Decrees', ({}, { print }) => {
      recordsMgr.unlockAll();
      ui.renderCrownAndDecreeControls();
      print('Unlocked all 4 Crowns & 5 Decrees.', 'ok');
    });

    dbg.registerCommand('lockall', 'lockall', 'Reset Crowns & Decrees to default locks', ({}, { print }) => {
      recordsMgr.lockAll();
      ui.setSelectedCrown('iron');
      ui.clearDecrees();
      ui.renderCrownAndDecreeControls();
      print('Reset unlocks to Iron Crown only.', 'warn');
    });

    dbg.registerCommand('crown', 'crown <iron|twin|heavy|glass>', 'Switch active Crown & reload room', (args, { print }) => {
      const id = (args[0] || '').toLowerCase();
      if (!CROWNS[id]) return print('Usage: crown <iron|twin|heavy|glass>', 'err');
      activeCrownId = id;
      ui.setSelectedCrown(id);
      const crownDef = getCrownDef(id);
      runScoreMult = computeRunScoreMultiplier(activeCrownId, activeDecrees, CROWNS);
      bullet.setCrownProfile(crownDef);
      bullet2.setCrownProfile(crownDef);
      bullet.recall();
      bullet2.recall();
      player.resetRun(crownDef, activeDecrees);
      player.state.maxBreath = 2.8 + (altarBonuses.breathBonusSec || 0);
      player.state.breath = player.state.maxBreath;
      ui.updateCrownDecreeHud(activeCrownId, activeDecrees, rng.isDaily());
      startRoom(currentRoomIndex, true);
      print(`Switched to ${crownDef.name}`, 'ok');
    });

    dbg.registerCommand('decree', 'decree <id|clear>', 'Toggle a Cursed Decree or clear all', (args, { print }) => {
      const id = (args[0] || '').toLowerCase();
      if (id === 'clear') {
        activeDecrees = [];
        ui.clearDecrees();
        runScoreMult = computeRunScoreMultiplier(activeCrownId, activeDecrees, CROWNS);
        ui.updateCrownDecreeHud(activeCrownId, activeDecrees, rng.isDaily());
        return print('Cleared all active Decrees.', 'warn');
      }
      if (!DECREES[id]) return print(`Unknown decree. Valid: ${Object.keys(DECREES).join(', ')}, clear`, 'err');
      if (activeDecrees.includes(id)) activeDecrees = activeDecrees.filter((d) => d !== id);
      else activeDecrees = [...activeDecrees, id];
      runScoreMult = computeRunScoreMultiplier(activeCrownId, activeDecrees, CROWNS);
      ui.updateCrownDecreeHud(activeCrownId, activeDecrees, rng.isDaily());
      print(`Active Decrees: ${activeDecrees.length ? activeDecrees.join(', ') : 'NONE'}`, 'ok');
    });

    dbg.registerCommand('music', 'music <on|off|title|combat|boss|boss3|victory>', 'Control adaptive OST', (args, { print }) => {
      const arg = (args[0] || '').toLowerCase();
      if (arg === 'on' || arg === 'off') {
        const val = arg === 'on';
        ui.setMusicEnabled(val);
        return print(`Music ${val ? 'ON' : 'OFF'}`, 'ok');
      }
      if (['title', 'combat', 'boss', 'boss3', 'victory'].includes(arg)) {
        music.unlock().then(() => music.setTrack(arg));
        return print(`Switched OST track -> ${arg}`, 'ok');
      }
      return print('Usage: music <on|off|title|combat|boss|boss3|victory>', 'err');
    });

    // v1.2.0 Commands (5) -> 36 total
    dbg.registerCommand('synergies', 'synergies', 'List all 15 Cross-Family Duos & active status', ({}, { print }) => {
      for (const id of SYNERGY_ORDER) {
        const s = SYNERGIES[id];
        const active = mutMgr.hasSynergy(id);
        print(`${id.padEnd(20)} [${s.familyPair.join(' + ')}] ${active ? '[ACTIVE]' : ''}`, active ? 'ok' : 'info');
      }
    });

    dbg.registerCommand('fuse', 'fuse <id>', 'Grant a pair of mutations for Duo Synergy <id>', (args, { print }) => {
      const id = (args[0] || '').toLowerCase();
      const s = SYNERGIES[id];
      if (!s) return print(`Unknown synergy. Valid: ${SYNERGY_ORDER.join(', ')}`, 'err');
      const mA = MUTATIONS.find((m) => m.family === s.familyPair[0]);
      const mB = MUTATIONS.find((m) => m.family === s.familyPair[1]);
      if (mA) grantMutationWithSynergy(mA.id);
      if (mB) grantMutationWithSynergy(mB.id);
      syncPlayerParryScale();
      print(`Fused ${s.name} (${s.familyPair.join(' + ')})`, 'ok');
    });

    dbg.registerCommand('rerolls', 'rerolls <n>', 'Set banked Draft Rerolls (0-5)', (args, { print }) => {
      const n = Math.max(0, Math.min(5, parseInt(args[0] || '0', 10) || 0));
      rerolls = n;
      ui.updateRerollsHud(rerolls);
      print(`Draft Rerolls set to ${rerolls}`, 'ok');
    });

    dbg.registerCommand('apex', 'apex <dart|aegis|lance|vex>', 'Spawn a Gilded Apex enemy safely', (args, { print }) => {
      const type = (args[0] || 'dart').toUpperCase();
      if (!ENEMY_TYPES[type]) return print('Usage: apex <dart|aegis|lance|vex>', 'err');
      const pos = findFairSpawnPosition(player.state.x, player.state.y, roomDef.layout, type, enemies, rng.next);
      const rig = createEnemyRig(type, enemyLayer, beamLayer);
      enemies.push(createEnemyInstance(type, pos.x, pos.y, rig, loopCount, activeDecrees, true));
      audio.playSpawn();
      print(`Spawned GILDED APEX ${type}`, 'ok');
    });

    dbg.registerCommand('spawnprop', 'spawnprop <gate|pillar|keg|prism>', 'Spawn Overcharge Gate, Fracture Pillar, Crimson Keg, or Split Prism', (args, { print }) => {
      const kind = (args[0] || '').toLowerCase();
      if (kind === 'gate') {
        const id = `dbg_gate_${Date.now()}`;
        arena.addDynamicGate({ id, ax: 226, ay: 480, bx: 314, by: 480 });
        return print('Spawned Overcharge Gate at center.', 'ok');
      }
      if (kind === 'pillar') {
        const id = `dbg_pillar_${Date.now()}`;
        arena.addDynamicPillar({ id, cx: 270, cy: 480, r: 24 });
        return print('Spawned Fracture Pillar at center.', 'ok');
      }
      if (kind === 'keg') {
        const id = `dbg_keg_${Date.now()}`;
        arena.addDynamicKeg({ id, cx: 270, cy: 480, r: 16 });
        return print('Spawned Crimson Keg at center.', 'ok');
      }
      if (kind === 'prism') {
        const id = `dbg_prism_${Date.now()}`;
        arena.addDynamicPrism({ id, cx: 270, cy: 480, r: 15 });
        return print('Spawned Split Prism at center.', 'ok');
      }
      return print('Usage: spawnprop <gate|pillar|keg|prism>', 'err');
    });

    // v1.3.0 Commands (5) -> 41 total
    dbg.registerCommand('dash', 'dash', 'Reset Phase Dash cooldown & log dash stats', ({}, { print }) => {
      player.resetDashCooldown();
      print(`Dash CD reset to 0.00s | Dash-Parry Window: ${player.state.dashParryWindow.toFixed(2)}s`, 'ok');
    });

    dbg.registerCommand('greed', 'greed', 'Open Mid-Run Greed Deal modal', ({}, { print }) => {
      openGreedFlow(currentRoomIndex + 1, () => {
        gameState = 'COMBAT';
      });
      print('Opened Mid-Run Greed Deal modal.', 'ok');
    });

    dbg.registerCommand('autopsy', 'autopsy [label]', 'Trigger fatal hit & Red-Circle Autopsy', (args, { print }) => {
      const label = args.length ? args.join(' ') : 'DEBUG TEST';
      player.state.godMode = false;
      player.state.invulnTimer = 0;
      player.state.dashTimer = 0;
      player.state.hp = 1;
      run.roomClearSafe = false;
      run.roomClearPending = false;
      run.roomClearTimer = 0;
      gameState = 'COMBAT';
      applyPlayerDamage({ label, x: player.state.x, y: player.state.y });
      print(`Triggered Autopsy -> FATAL // ${label.toUpperCase()}`, 'warn');
    });

    dbg.registerCommand('aimdebug', 'aimdebug', 'Toggle +/-26 deg Sniper-Cone debug wedge', ({}, { print }) => {
      const active = dbg.toggleAimDebug();
      print(`Sniper-Cone Aim Debug: ${active ? 'ON' : 'OFF'}`, 'ok');
    });

    dbg.registerCommand('clearroom', 'clearroom', 'Defeat all enemies & trigger room clear safely', ({}, { print }) => {
      for (const e of [...enemies]) {
        if (e && e.alive) killEnemy(e, false);
      }
      engageRoomClearSafe();
      print('Cleared all enemies with Round-End Immunity engaged.', 'ok');
    });

    dbg.registerCommand('scar', 'scar <kill|beam|crater|clear>', 'Stamp or clear persistent floor ink scars', (args, { print }) => {
      const mode = (args[0] || 'kill').toLowerCase();
      if (mode === 'clear') {
        arena.clearFloorScars(app.renderer);
        print('Cleared floor ink scars.', 'ok');
      } else if (mode === 'beam') {
        arena.stampBeamScar(80, 260, 460, 720, app.renderer);
        print('Stamped Lance beam scorch scar.', 'ok');
      } else if (mode === 'crater') {
        arena.stampCraterScar(270, 480, app.renderer);
        print('Stamped Fracture crater scar.', 'ok');
      } else {
        arena.stampKillScar(270, 480, 1, -0.5, app.renderer);
        print('Stamped kill ink scar.', 'ok');
      }
    });

    dbg.registerCommand('cutframe', 'cutframe', 'Trigger B&W Manga Impact Cut-Frame', ({}, { print }) => {
      cutFrameLayer.trigger(player.state.x, player.state.y, -Math.PI * 0.25, 'slash', 0.085);
      audio.playCutFrame();
      triggerCameraZoom(1.045);
      print('Triggered B&W Impact Cut-Frame.', 'ok');
    });

    dbg.registerCommand('bossphase', 'bossphase <1|2|3>', 'Jump to Room 10 & set Arbiter phase', (args, { print }) => {
      const p = Math.max(1, Math.min(3, parseInt(args[0] || '1', 10) || 1));
      if (!boss.state.active) startRoom(9, true);
      boss.enterPhase(p, bossCallbacks);
      print(`Arbiter forced to Phase ${p}.`, 'ok');
    });

    dbg.registerCommand('bossexecute', 'bossexecute', 'Force Arbiter into STAGGER_EXECUTE', ({}, { print }) => {
      if (!boss.state.active) startRoom(9, true);
      boss.state.posture = 0;
      boss.state.executeState = 'STAGGER_EXECUTE';
      boss.state.executeTimer = 1.8;
      player.resetDashCooldown();
      bossCallbacks.onExecuteReady();
      print('Arbiter entered STAGGER_EXECUTE (1.8s).', 'ok');
    });

    dbg.registerCommand('palette', 'palette <obsidian|papercut|acid|gilded|unlockall>', 'Preview Zine print palette or unlock all 4', (args, { print }) => {
      const arg = (args[0] || '').toLowerCase();
      if (arg === 'unlockall') {
        recordsMgr.unlockAllPalettes();
        ui.renderPaletteControls();
        return print('Unlocked all 4 Zine Print Palettes.', 'ok');
      }
      if (!PALETTES[arg]) {
        return print('Usage: palette <obsidian|papercut|acid|gilded|unlockall>', 'err');
      }
      recordsMgr.unlockAllPalettes();
      ui.setSelectedPalette(arg);
      print(`Applied palette: ${PALETTES[arg].name}`, 'ok');
    });

    dbg.registerCommand('dossier', 'dossier <unlockall|reset>', 'Reveal all Enemy Dossier entries or reset dossier stats', (args, { print }) => {
      const arg = (args[0] || '').toLowerCase();
      if (arg === 'unlockall') {
        recordsMgr.unlockAllDossier();
        ui.syncRecords(recordsMgr.getRecords());
        return print('Unlocked all Enemy Dossier entries.', 'ok');
      }
      if (arg === 'reset') {
        recordsMgr.resetDossier();
        ui.syncRecords(recordsMgr.getRecords());
        return print('Reset Enemy Dossier stats.', 'ok');
      }
      return print('Usage: dossier <unlockall|reset>', 'err');
    });

    dbg.registerCommand('style', 'style <C|B|A|S|CROWN|max|reset>', 'Set Live Style rank/meter for testing', (args, { print }) => {
      const arg = (args[0] || '').trim();
      const snap = setStyleRankDebug(arg);
      if (!snap) {
        return print('Usage: style <C|B|A|S|CROWN|max|reset>', 'err');
      }
      if (snap.rankedUp) audio.playStyleUp(snap.rank);
      ui.updateStyleHud(snap);
      print(`Style set to ${snap.rank} (${snap.meter}/650 · ${snap.mult.toFixed(2)}x)`, 'ok');
    });

    dbg.registerCommand('coldopen', 'coldopen', 'Replay the 15-second Room 0 Cold Open', () => {
      startColdOpenRoom();
    });

    dbg.registerCommand('act1', 'act1 <1..10>', 'Jump to any authored Act I room (Loop 1)', (args, { print }) => {
      const r = parseInt(args[0], 10);
      if (!Number.isFinite(r) || r < 1 || r > 10) {
        return print('Usage: act1 <1..10>', 'err');
      }
      loopCount = 1;
      startRoom(r - 1, false);
      const def = getRoomDef(r - 1, 1);
      print(`Jumped to Act I R${String(r).padStart(2, '0')} // ${def.title} (${def.roman || r})`, 'ok');
    });

    dbg.registerCommand('act2', 'act2 <11..20>', 'Jump to any Act II room (Loop 2, Wall-Warp Slits & Rift Warden)', (args, { print }) => {
      const r = parseInt(args[0], 10);
      if (!Number.isFinite(r) || r < 11 || r > 20) {
        return print('Usage: act2 <11..20>', 'err');
      }
      loopCount = 2;
      startRoom(r - 11, false);
      const def = getRoomDef(r - 11, 2);
      print(`Jumped to Act II R${r} // ${def.title} (${def.roman || r})`, 'ok');
    });

    dbg.registerCommand('shards', 'shards <n>', 'Add/set run Ink Shards for Black Market', (args, { print }) => {
      const val = parseInt(args[0], 10);
      if (!Number.isFinite(val) || val < 0) return print('Usage: shards <n>', 'err');
      runInkShards = val;
      ui.updateShardsHud(runInkShards);
      print(`Ink Shards set to ${runInkShards}`, 'ok');
    });

    dbg.registerCommand('crownshards', 'crownshards <n>', 'Set permanent Crown Shards for The Ink Altar', (args, { print }) => {
      const val = parseInt(args[0], 10);
      if (!Number.isFinite(val) || val < 0) return print('Usage: crownshards <n>', 'err');
      const total = altarMgr.setDebugShards(val);
      ui.syncAltarHud();
      print(`Crown Shards set to ${total}`, 'ok');
    });

    dbg.registerCommand('market', 'market', 'Jump straight into the Black Market', ({}, { print }) => {
      openMarketRoom(getRoomDef(3, 1), 3);
      print('Opened Black Market room.', 'ok');
    });

    dbg.registerCommand('door', 'door', 'Open the 2-Door branching exit immediately', ({}, { print }) => {
      clearAllEnemies();
      enterDoorChoiceState(Math.min(ROOMS.length - 1, currentRoomIndex + 1));
      print('Opened top-wall branching doors.', 'ok');
    });

    // Boot directly into Live Brutalist Title Screen
    enterTitleState();

    app.ticker.add((ticker) => {
      try {
      const realDt = Math.min(Number.isFinite(ticker.deltaMS) ? Math.max(0, ticker.deltaMS / 1000) : 0.016, 0.05);
      const rawDt = Math.min(realDt, PHYSICS_CONFIG.maxDt);
      const allSegments = arena.getActiveSegments();
      const roomDef = getRoomDef(currentRoomIndex, loopCount);

      // Pause cleanly during Debug Console, Options/Pause, Build Guide, or Draft
      if (dbg.isOpen() || ui.isPauseOpen() || ui.isBuildOpen() || ui.isIndexOpen() || gameState === 'DRAFT') {
        dbg.renderHitboxes(player.state, bullet.state, enemies, allSegments, mutationFx, player.state.parryScale, boss.state);
        applyCameraTransform(0, 0);
        syncHud(null, 0);
        return;
      }

      if (gameState === 'TRANSITION' || gameState === 'ACT_MAP') {
        fx.update(realDt);
        cutFrameLayer.update(realDt);
        roomTransLayer.update(realDt);
        sparks.update(realDt);
        applyCameraTransform(0, 0);
        syncHud(null, 0);
        return;
      }

      // Live Ambient Title Screen Bullet
      if (gameState === 'TITLE') {
        cameraZoom = 1.0;
        elapsed += rawDt;
        const substeps = stepBulletPhysics(bullet.state, rawDt, allSegments, null, {
          onWallBounce: (wallX, wallY, seg) => {
            bullet.state.bounces += 1;
            arena.triggerWallFlash(wallX, wallY, seg, COLORS.wallEdge);
            sparks.spawnBurst(wallX, wallY, seg.nx, seg.ny, 8, COLORS.wallEdge);
          },
        });
        bullet.updateVisuals(rawDt, elapsed);
        arena.updateWallFlashes(rawDt);
        sparks.update(rawDt);
        applyCameraTransform(0, 0);
        syncHud(null, substeps);
        return;
      }

      const input = inputCtrl.update(rawDt, player.state.x, player.state.y);

      const activeCtrls = getActiveBulletCtrls();
      const activeStates = activeCtrls.map((c) => c.state);

      if (gameState === 'DOOR_CHOICE' || gameState === 'MARKET') {
        elapsed += rawDt;
        const canDashDoor = gameState === 'DOOR_CHOICE' || gameState === 'MARKET';
        if (canDashDoor && input.dashPressed && player.state.alive) {
          const dAngle = input.dashAngle !== null
            ? input.dashAngle
            : (Math.hypot(input.moveX, input.moveY) > 0.15 ? Math.atan2(input.moveY, input.moveX) : player.state.moveAngle);
          const dashCdMult = altarMgr.getActiveBonuses(rng.isDaily()).dashCdMult || 1.0;
          if (player.startPhaseDash(dAngle, mutMgr.getLevel('blitz_opener') >= 3, dashCdMult)) {
            audio.playDash();
          }
        }
        if (gameState === 'MARKET' && input.fireReleased && player.state.isLoaded && player.state.alive) {
          const origin = getSafeMuzzleOrigin();
          bullet.fire(origin.x, origin.y, player.state.aimAngle);
          player.triggerFireRecoil();
          audio.playFire();
        }
        player.update(input, activeStates, allSegments, rawDt, elapsed, false);
        inkShards.update(rawDt, player.state.x, player.state.y, elapsed, (val) => addInkShards(val));

        if (gameState === 'MARKET') {
          if (bullet.state.active) {
            stepBulletPhysics(bullet.state, rawDt, allSegments, null, {
              onWallBounce: (wx, wy, seg) => {
                arena.triggerWallFlash(wx, wy, seg, COLORS.wallEdge);
                sparks.spawnBurst(wx, wy, seg.nx, seg.ny, 6, COLORS.wallEdge);
                if ((bullet.state.bounces || 0) >= 2) {
                  bullet.recall();
                  player.reloadForRoom();
                } else {
                  bullet.state.bounces = (bullet.state.bounces || 0) + 1;
                }
              },
            });
            if (blackMarket.checkBellHit(bullet.state.x, bullet.state.y, bullet.state.radius)) {
              marketRerollsLeft -= 1;
              bullet.recall();
              player.reloadForRoom();
              const altarBonuses = altarMgr.getActiveBonuses(rng.isDaily());
              const nextOffers = rollBlackMarketOffers({
                allMutations: MUTATIONS,
                ownedIds: mutMgr.ownedIds,
                getLevel: (id) => mutMgr.getLevel(id),
                partnerIds: getDraftPartnerIds(mutMgr.ownedIds),
                playerHp: player.state.hp,
                playerMaxHp: player.state.maxHp,
                crownId: player.state.crownId,
                vipMarket: altarBonuses.vipMarket,
                rngNext: rng.next,
              });
              blackMarket.setOffers(nextOffers, marketRerollsLeft);
              audio.playShieldClang();
              sparks.spawnBurst(270, 265, 0, -1, 18, COLORS.coreAccent, Math.PI * 2);
              ui.showBannerToast('STOCK REROLLED');
            }
            bullet.updateVisuals(rawDt, elapsed);
          }
          blackMarket.update(rawDt, elapsed, player.state.x, player.state.y, runInkShards, (offer) => buyMarketOffer(offer));
        }

        const enteredDoor = roomDoors.update(rawDt, elapsed, player.state.x, player.state.y);
        if (enteredDoor) {
          currentDoorType = enteredDoor.id;
          roomDoors.close();
          blackMarket.close();
          audio.playParry(2, 1);
          sparks.spawnBurst(enteredDoor.x, enteredDoor.y + 18, 0, 1, 18, enteredDoor.color, Math.PI * 2);
          gameState = 'TRANSITION';
          roomTransLayer.play(() => startRoom(pendingNextRoomIdx));
        }

        const showLaserM = gameState === 'MARKET' && player.state.alive && player.state.isLoaded && input.isAiming;
        if (showLaserM) {
          const origin = getSafeMuzzleOrigin();
          aimLaser.update(true, castAimRay(origin.x, origin.y, player.state.aimAngle, BULLET_CONFIG.radius, allSegments), elapsed);
        } else {
          aimLaser.update(false, null, elapsed);
        }

        fx.update(rawDt);
        arena.updateWallFlashes(rawDt);
        sparks.update(rawDt);
        dustPool.update(rawDt);
        cutFrameLayer.update(realDt);
        roomTransLayer.update(realDt);
        applyCameraTransform(0, 0);
        syncHud(null, 0);
        return;
      }

      if (gameState === 'GAME_OVER' || gameState === 'VICTORY') {
        if (stateTimer > 0) {
          stateTimer = Math.max(0, stateTimer - rawDt);
          if (stateTimer === 0) {
            fx.setTargetTimeScale(1.0);
            if (gameState === 'GAME_OVER') gameoverOverlay?.classList.remove('hidden');
            else victoryOverlay?.classList.remove('hidden');
          }
        } else if (input.retryPressed) {
          startNewRun(rng.isDaily());
        }
        fx.update(rawDt);
        sparks.update(rawDt);
        cameraZoom = 1.0;
        applyCameraTransform(0, 0);
        syncHud(null, 0);
        return;
      }

      if (gameState === 'BOSS_INTRO') {
        introElapsed += rawDt;
        elapsed += rawDt;
        const pBlend = 1 - Math.exp(-8 * rawDt);
        player.state.x += (270 - player.state.x) * pBlend;
        player.state.y += (770 - player.state.y) * pBlend;
        player.update({ moveX: 0, moveY: 0, aimAngle: -Math.PI * 0.5, yankHeld: false }, bullet.state, allSegments, rawDt, elapsed, false);

        if (introElapsed >= 0.18 && !introSlitPlayed) {
          introSlitPlayed = true;
          audio.playBossIntroSlit();
        }
        const chevTimes = [0.50, 0.65, 0.80];
        const chevProg = [0, 0, 0];
        for (let i = 0; i < 3; i++) {
          if (introElapsed >= chevTimes[i]) {
            if (!introChevronsPlayed[i]) {
              introChevronsPlayed[i] = true;
              audio.playBossChevronSnap(i);
              fx.triggerWallBounce(0, 1);
            }
            chevProg[i] = Math.min(1, (introElapsed - chevTimes[i]) / 0.16);
          }
        }
        bossRig.renderIntro(introElapsed, boss.state.x, boss.state.y, chevProg);
        fx.update(rawDt);
        if (introElapsed >= BOSS_CONFIG.introDuration) {
          gameState = 'COMBAT';
          inputCtrl.setDisabled(false);
        }
        applyCameraTransform(0, 0);
        syncHud(null, 0);
        return;
      }

      if (gameState === 'BOSS_DEFEAT') {
        fx.setTargetTimeScale(0.30);
        const simDt = fx.update(rawDt);
        elapsed += simDt;
        boss.update(simDt, elapsed, player.state, bullet, allSegments, bossCallbacks);
        sparks.update(simDt);
        stateTimer -= rawDt;
        if (stateTimer <= 0) {
          fx.setTargetTimeScale(1.0);
          if (loopCount === 1) {
            ui.showBannerToast('ACT I CLEARED // ENTERING ACT II');
            enterOverdriveLoop();
          } else {
            gameState = 'VICTORY';
            stateTimer = 0.05;
          }
        }
        applyCameraTransform(0, 0);
        syncHud(null, 0);
        return;
      }

      let dangerWarning = false;
      let anyBulletActive = false;
      let anyT2Plus = false;
      for (const b of activeStates) {
        if (!b.active) continue;
        anyBulletActive = true;
        if (b.tier >= 2) anyT2Plus = true;
        if ((b.tier === 3 || (boss.state.active && boss.state.phase === 3 && b.hostileToPlayer)) && b.parryGraceTimer <= 0) {
          const dx = player.state.x - b.x;
          const dy = player.state.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < PARRY_CONFIG.outerDangerRadius && slowmoBudget > 0) {
            const bSpeed = Math.hypot(b.vx, b.vy) || 1;
            const approachDot = (dx / (dist || 1)) * (b.vx / bSpeed) + (dy / (dist || 1)) * (b.vy / bSpeed);
            if (approachDot > SLOWMO_CONFIG.approachDotMin) {
              dangerWarning = true;
              slowmoBudget = Math.max(0, slowmoBudget - rawDt);
            }
          }
        }
      }
      if (!dangerWarning && (!anyBulletActive || activeStates.every((b) => !b.active || Math.hypot(player.state.x - b.x, player.state.y - b.y) > SLOWMO_CONFIG.resetDistance))) {
        slowmoBudget = SLOWMO_CONFIG.maxBudget;
      }

      if (gameState === 'COMBAT') {
        music.setOverdrive(anyT2Plus || player.state.parryChain >= 3 || player.state.isHot);
      }

      const combatAltarBonuses = altarMgr.getActiveBonuses(rng.isDaily());
      const holdingSlowMo = gameState === 'COMBAT' && player.state.alive && Boolean(input.isHolding) && player.state.breath > 0;
      if (holdingSlowMo) {
        let leechMult = 1.0;
        for (const en of enemies) {
          if (en && en.alive && !en.dead && en.type === 'LEECH' && Math.hypot(en.x - player.state.x, en.y - player.state.y) <= 280) {
            en.leechTether = { x: player.state.x, y: player.state.y };
            leechMult = 2.0;
          } else if (en && en.type === 'LEECH') {
            en.leechTether = null;
          }
        }
        const stillScale = combatAltarBonuses.stillAirScale || 1.0;
        player.state.breath = Math.max(0, player.state.breath - rawDt * leechMult * stillScale);
        player.state.aimAngle = input.aimAngle;
        player.state.facingAngle = input.aimAngle;
      } else {
        for (const en of enemies) {
          if (en && en.type === 'LEECH') en.leechTether = null;
        }
        if (gameState === 'COMBAT' && player.state.alive) {
          player.state.breath = Math.min(player.state.maxBreath, player.state.breath + rawDt * 0.85);
        }
      }

      if (run.roomClearPending || gameState === 'ROOM_CLEAR') {
        fx.setTargetTimeScale(0.55 * debugSpeedMult);
      } else if (holdingSlowMo) {
        fx.setTargetTimeScale(0.16 * debugSpeedMult);
      } else if (boss.state.active && boss.state.executeState === 'STAGGER_EXECUTE') {
        fx.setTargetTimeScale(0.45 * debugSpeedMult);
      } else {
        fx.setTargetTimeScale((dangerWarning ? SLOWMO_CONFIG.timeScale : 1.0) * debugSpeedMult);
      }

      const simDt = fx.update(rawDt);

      if (input.launchReleased && gameState === 'COMBAT' && player.state.alive) {
        const isSnap = (input.lastHoldDuration || 0) <= 0.14;
        const snapMult = isSnap ? (1 + (combatAltarBonuses.snapLaunchPct || 0)) : 1.0;
        const launchSpeed = 960 * snapMult + Math.min(280, (player.state.chainVelocity || 0) * 45);
        player.launch(input.aimAngle, launchSpeed, isSnap);
        audio.playFire();
        floorChalk.markAction('fire');
        triggerCameraZoom(1.03);
        hookBus.emit('onFire', buildHookCtx({ isSnap }));
      }

      if (input.fireReleased && player.state.isLoaded && player.state.alive) {
        const origin = getSafeMuzzleOrigin();
        if (activeCtrls.length === 2) {
          const spread = getCrownDef('twin').spreadAngle || 0.14;
          activeCtrls[0].fire(origin.x, origin.y, player.state.aimAngle - spread);
          activeCtrls[1].fire(origin.x, origin.y, player.state.aimAngle + spread);
        } else {
          activeCtrls[0].fire(origin.x, origin.y, player.state.aimAngle);
        }
        if (roomTierStart > 1) {
          if (gameState === 'COMBAT' && (player.state.isHot || Math.hypot(player.state.vx, player.state.vy) > 120)) {
          stepPlayerProjectile(
            player.state,
            simDt,
            {
              segments: allSegments,
              enemies,
              mageOrbs: mutationFx.mageOrbs || [],
              kegs: arena.getActiveKegs(),
              prisms: arena.getActivePrisms(),
              warpSlits: arena.getActiveSlits(),
              boss: boss.state,
              wallWhipMult: 1 + (combatAltarBonuses.wallWhipPct || 0),
              wideClashBonus: (combatAltarBonuses.wideClashRank || 0) * 14,
              slitSurgeMult: 1 + (combatAltarBonuses.slitSurgePct || 0),
            },
            {
              onWallBounce: (p, seg) => {
                arena.triggerWallFlash(p.x, p.y, seg, COLORS.wallEdge);
                sparks.spawnBurst(p.x, p.y, seg.nx, seg.ny, 10, COLORS.laserSight);
                audio.playBounce(1);
                handleStyleGain('bank_hit');
                hookBus.emit('onWallBounce', buildHookCtx({ x: p.x, y: p.y, seg }));
              },
              onSlitWarp: (p) => {
                sparks.spawnBurst(p.x, p.y, 0, 0, 12, COLORS.laserSight, Math.PI * 2);
                handleStyleGain('trick_shot');
              },
              onPrismSplit: (p, prism) => {
                const baseA = Math.atan2(p.vy, p.vx);
                mutationFx.spawnPrismPhantom(prism.x, prism.y, baseA + 0.35, true);
                mutationFx.spawnPrismPhantom(prism.x, prism.y, baseA - 0.35, true);
                sparks.spawnBurst(prism.x, prism.y, 0, 0, 14, COLORS.laserSight, Math.PI * 2);
                handleStyleGain('trick_shot');
              },
              onKegHit: (p, keg) => {
                detonateKeg(keg);
              },
              onWireCut: (p) => {
                audio.playPlayerHurt();
                sparks.spawnBurst(p.x, p.y, 0, 0, 10, COLORS.tier3, Math.PI * 2);
              },
              onClash: (p, target, kind) => {
                player.refillBreath(1.0);
                p.chainVelocity = Math.min(6, (p.chainVelocity || 0) + 1);
                p.hotTimer = Math.max(p.hotTimer, 1.25);
                fx.triggerHitStop(0.055);
                audio.playParry(2, p.chainVelocity);
                handleStyleGain('parry');
                sparks.spawnBurst(target.x, target.y, 0, 0, 16, COLORS.coreAccent, Math.PI * 2);
                if (kind === 'fencer') {
                  killEnemy(target, false);
                }
              },
              onEnemyDeflect: (p, en) => {
                audio.playShieldClang();
                sparks.spawnBurst(en.x, en.y, 0, 0, 10, COLORS.bronzeShield, Math.PI * 2);
              },
              onEnemyHit: (p, en) => {
                killEnemy(en, en.type === 'BASTION' || en.type === 'AEGIS');
                player.refillBreath(0.35 + (combatAltarBonuses.killGaspPct || 0));
                p.chainVelocity = Math.min(6, (p.chainVelocity || 0) + 1);
                p.hotTimer = Math.max(p.hotTimer, 1.15);
                audio.playEnemyKill();
                handleStyleGain(en.isApex ? 'apex_kill' : 'kill');
              },
              onBossHit: (p) => {
                boss.handlePlayerHit(p, bossCallbacks);
              },
            }
          );
        }

        for (const bCtrl of activeCtrls) {
            if (bCtrl.state.tier < roomTierStart) bCtrl.upgradeTier(roomTierStart);
          }
        }
        player.triggerFireRecoil();
        audio.playFire();
        floorChalk.markAction('fire');
        if (mutMgr.hasSynergy('coin_shotgun') && roomShardsPicked >= 3) {
          const coins = Math.min(12, Math.floor(roomShardsPicked / 3));
          for (let ci = 0; ci < coins; ci++) {
            const spreadA = player.state.aimAngle + ((ci - (coins - 1) * 0.5) * 0.10);
            mutationFx.spawnGlassShard(origin.x, origin.y, spreadA);
          }
        }
        hookBus.emit('onFire', buildHookCtx());
      }

      if (input.dashPressed && !player.state.isLoaded && player.state.alive && gameState === 'COMBAT') {
        const dAngle = input.dashAngle !== null
          ? input.dashAngle
          : (Math.hypot(input.moveX, input.moveY) > 0.15 ? Math.atan2(input.moveY, input.moveX) : player.state.moveAngle);
        const blitzLv = mutMgr.getLevel('blitz_opener');
        const hasGuillotine = mutMgr.hasSynergy('golden_guillotine') && player.state.parryChain >= 3;
        const blitzCdMult = (blitzLv >= 1 && roomElapsedSec <= (blitzLv >= 2 ? 5.0 : 3.5)) ? 0.5 : 1.0;
        const dashCdMult = (altarMgr.getActiveBonuses(rng.isDaily()).dashCdMult || 1.0) * blitzCdMult;
        if (player.startPhaseDash(dAngle, blitzLv >= 3 || hasGuillotine, dashCdMult)) {
          audio.playDash();
          floorChalk.markAction('dash');
          if (mutMgr.hasSynergy('detonator_rally') && player.state.parryChain >= 2) {
            mutationFx.spawnPhantomMine?.(player.state.x, player.state.y, 72, false);
          }
          if (mutMgr.hasSynergy('phantom_duelist')) {
            let bestE = null;
            let bestD = 320;
            for (const e of enemies) {
              if (!e.alive || e.spawningTimer > 0) continue;
              const d = Math.hypot(e.x - player.state.x, e.y - player.state.y);
              if (d < bestD) { bestD = d; bestE = e; }
            }
            const nAng = bestE ? Math.atan2(bestE.y - player.state.y, bestE.x - player.state.x) : dAngle;
            mutationFx.spawnPrismPhantom(player.state.x, player.state.y, nAng, true);
            for (const sl of arena.getActiveSlits()) {
              if (Math.hypot(player.state.x - sl.x, player.state.y - sl.y) <= 68) {
                const dest = arena.getActiveSlits().find((o) => o.id === sl.pairId);
                if (dest) {
                  player.state.x = dest.x + dest.nx * 28;
                  player.state.y = dest.y + dest.ny * 28;
                  player.state.invulnTimer = Math.max(player.state.invulnTimer, 0.5);
                  mutationFx.spawnShockRing(player.state.x, player.state.y, 110, 0x38BDF8);
                  break;
                }
              }
            }
          }
        }
      }

      if (input.parryPressed && !player.state.isLoaded && player.state.alive) {
        player.state.parryBufferTimer = 0.09; // 90ms input buffer
        let nearest = activeStates.find((b) => b.active) || activeStates[0];
        let bestD = Infinity;
        for (const b of activeStates) {
          if (!b.active) continue;
          const d = Math.hypot(b.x - player.state.x, b.y - player.state.y);
          if (d < bestD) { bestD = d; nearest = b; }
        }
        const slashAngle = nearest?.active
          ? Math.atan2(nearest.y - player.state.y, nearest.x - player.state.x)
          : player.state.moveAngle;
        if (player.startParrySlash(slashAngle)) {
          audio.playSlashWhiff();
        }
      }

      const anyYankTarget = activeStates.some((b) => b.active && !b.capturedBy);
      const isYanking = input.yankHeld && !player.state.isLoaded && anyYankTarget;
      audio.setYankActive(isYanking);

      if (simDt > 0) {
        elapsed += simDt;
        runElapsedSec += simDt;
        if (gameState === 'COMBAT') roomElapsedSec += simDt;
        if (player.state.dashTimer > 0) postDashTimer = 0.45;
        else postDashTimer = Math.max(0, postDashTimer - simDt);

        if (gameState === 'SPAWNING') {
          stateTimer -= simDt;
          if (stateTimer <= 0) {
            spawnWave(roomDef.waves[currentWaveIndex], roomDef.layout);
            gameState = 'COMBAT';
          }
        }

        player.update(input, activeStates, allSegments, simDt, elapsed, dangerWarning, () => {
          hookBus.emit('onParry', buildHookCtx({ parrySuccess: false }));
        });

        hookBus.emit('onTick', buildHookCtx({ dt: simDt, rawDt, isYanking }));

        if (isYanking) {
          if (player.state.crownId === 'heavy') {
            if (!player.state.wasGrappling && player.state.grappleArmorCd <= 0) {
              const heavyDef = getCrownDef('heavy');
              player.state.grappleArmorTimer = heavyDef.grappleArmorDur || 0.22;
              player.state.grappleArmorCd = heavyDef.grappleArmorCd || 0.65;
            }
            player.state.wasGrappling = true;
            applyHeavySnapGrapple(player.state, activeStates[0], allSegments, simDt, getCrownDef('heavy').grappleSpeed || 540);
          } else {
            const yankMult = altarMgr.getActiveBonuses(rng.isDaily()).yankSpeedMult || 1.0;
            for (const b of activeStates) {
              if (b.active && !b.capturedBy) applyMagneticYank(b, player.state.x, player.state.y, simDt, yankMult);
            }
          }
          hookBus.emit('onYank', buildHookCtx({ dt: simDt, rawDt, isYanking }));
        } else {
          player.state.wasGrappling = false;
        }

        if (player.state.grappleArmorTimer > 0) {
          checkArmoredRamEnemies(player.state, enemies, allSegments, (enemy, killed, nx, ny) => {
            if (killed) {
              killEnemy(enemy, false);
            } else {
              sparks.spawnBurst(enemy.x, enemy.y, nx, ny, 8, 0xF59E0B, 1.3);
              audio.playShieldClang();
            }
          });
        }

        const hasGuillotineNow = mutMgr.hasSynergy('golden_guillotine') && player.state.parryChain >= 3;
        if (player.state.dashTimer > 0 && (mutMgr.getLevel('blitz_opener') >= 3 || hasGuillotineNow)) {
          if (boss.state.active && boss.state.alive && Math.hypot(boss.state.x - player.state.x, boss.state.y - player.state.y) <= player.state.radius + boss.state.radius + 8) {
            boss.applyPassiveChip('blitz_opener', bossCallbacks, 0.30);
          }
          if (hasGuillotineNow && mutationFx.mageOrbs) {
            for (let mi = mutationFx.mageOrbs.length - 1; mi >= 0; mi--) {
              const mo = mutationFx.mageOrbs[mi];
              if (Math.hypot(mo.x - player.state.x, mo.y - player.state.y) <= player.state.radius + 18) {
                mutationFx.mageOrbs.splice(mi, 1);
              }
            }
          }
          for (let j = 0; j < enemies.length; j++) {
            const e = enemies[j];
            if (!e.alive || e.spawningTimer > 0 || e.ramCooldown > 0) continue;
            if (Math.hypot(e.x - player.state.x, e.y - player.state.y) <= player.state.radius + e.radius + 6) {
              e.ramCooldown = 0.25;
              if (e.type === 'AEGIS' && !hasGuillotineNow) {
                const dx = e.x - player.state.x;
                const dy = e.y - player.state.y;
                const d = Math.hypot(dx, dy) || 1;
                e.x += (dx / d) * 32;
                e.y += (dy / d) * 32;
                e.stunTimer = Math.max(e.stunTimer || 0, 0.4);
                audio.playShieldClang();
              } else {
                killEnemy(e, e.type === 'AEGIS');
                if (hasGuillotineNow) {
                  player.state.dashCooldown = Math.max(0, player.state.dashCooldown - player.state.dashMaxCooldown * 0.5);
                  spawnShardsBurst(e.x, e.y, 2, 0xF5B841);
                }
              }
            }
          }
        }

        const bloodlustMult = 1 + (mutMgr.mutState.bloodlustStacks || 0) * 0.10;
        let totalStepCount = 0;
        const orbitalsList = [];
        const hasOrbitals = mutMgr.hasMutation('hex_orbit') || mutMgr.hasSynergy('blood_contract');
        const hasSolar = mutMgr.hasSynergy('detonator_rally') || mutMgr.hasSynergy('blood_contract');
        const twinLockedIds = new Set();

        function detonateKeg(keg) {
          if (!keg || keg.detonated) return;
          keg.detonated = true;
          keg.armed = false;
          keg.fuseTimer = 0;
          const kAltar = altarMgr.getActiveBonuses(rng.isDaily());
          const pyroSetMult = mutMgr.hasFamilyResonance('PYRO', 2) ? 1.2 : 1.0;
          const flashLv = mutMgr.getLevel('flashpoint');
          const flashMult = (flashLv >= 3 || (flashLv >= 2 && player.state.parryChain >= 2) || (flashLv >= 1 && player.state.parryChain >= 3)) ? 1.5 : 1.0;
          const blastR = 118 * (kAltar.kegRadiusMult || 1.0) * pyroSetMult * flashMult;
          if (kAltar.dampedFuseGrace > 0 && Math.hypot(player.state.x - keg.cx, player.state.y - keg.cy) <= blastR) {
            player.state.invulnTimer = Math.max(player.state.invulnTimer, kAltar.dampedFuseGrace);
          }

          let kegKills = 0;
          for (let j = enemies.length - 1; j >= 0; j--) {
            const en = enemies[j];
            if (!en || !en.alive || en.spawningTimer > 0) continue;
            const d = Math.hypot(en.x - keg.cx, en.y - keg.cy);
            if (d <= blastR + en.radius) {
              if (en.type === 'AEGIS' && !en.shieldStripped) {
                en.shieldStripped = true;
                en.shield = false;
                en.stunTimer = Math.max(en.stunTimer || 0, 0.65);
                sparks.spawnBurst(en.x, en.y, 0, -1, 10, COLORS.bronzeBevel, Math.PI * 2);
              } else {
                kegKills += 1;
                killEnemy(en, en.type === 'AEGIS');
              }
            }
          }
          if (kegKills > 0 && kAltar.kegKillExtraShard > 0) {
            spawnShardsBurst(keg.cx, keg.cy, kegKills * kAltar.kegKillExtraShard, 0xF5B841);
          }

          if (boss.state.active && boss.state.alive) {
            if (Math.hypot(boss.state.x - keg.cx, boss.state.y - keg.cy) <= blastR + boss.state.radius) {
              boss.applyPassiveChip('keg_blast', bossCallbacks, 1.5);
            }
          }

          const chainRad = (kAltar.chainIgnitionRadius > 0 && player.state.parryChain >= 3)
            ? kAltar.chainIgnitionRadius
            : blastR;
          for (const other of arena.getActiveKegs()) {
            if (!other || other.detonated || other === keg) continue;
            if (Math.hypot(other.cx - keg.cx, other.cy - keg.cy) <= chainRad + (other.r || 16)) {
              other.armed = true;
              other.fuseTimer = Math.min(other.fuseTimer > 0 ? other.fuseTimer : 0.08, 0.08);
            }
          }

          if (mutMgr.hasSynergy('hellpress')) {
            for (const en of enemies) {
              if (!en || !en.alive || en.spawningTimer > 0) continue;
              const dx = keg.cx - en.x;
              const dy = keg.cy - en.y;
              const d = Math.hypot(dx, dy) || 1;
              if (d <= 220) {
                en.x += (dx / d) * 52;
                en.y += (dy / d) * 52;
                en.shieldStripped = true;
                en.shield = false;
                if (en.type === 'CRUCIBLE') en.exposedTimer = Math.max(en.exposedTimer || 0, 2.0);
              }
            }
          }
          arena.stampCraterScar(keg.cx, keg.cy, app.renderer);
          mutationFx.spawnShockRing(keg.cx, keg.cy, blastR, COLORS.tier3);
          if (mutMgr.hasSynergy('cluster_bomb')) {
            for (let gi = 0; gi < 6; gi++) {
              mutationFx.spawnPrismPhantom(keg.cx, keg.cy, (gi / 6) * Math.PI * 2, true);
            }
          }
          sparks.spawnBurst(keg.cx, keg.cy, 0, -1, 20, COLORS.tier3, Math.PI * 2);
          fx.triggerKegBlast(keg.cx, keg.cy);
          audio.playKegBlast();
          handleStyleGain('trick_shot');
        }

        if (gameState === 'COMBAT' && (player.state.isHot || Math.hypot(player.state.vx, player.state.vy) > 120)) {
          stepPlayerProjectile(
            player.state,
            simDt,
            {
              segments: allSegments,
              enemies,
              mageOrbs: mutationFx.mageOrbs || [],
              kegs: arena.getActiveKegs(),
              prisms: arena.getActivePrisms(),
              warpSlits: arena.getActiveSlits(),
              boss: boss.state,
              wallWhipMult: 1 + (combatAltarBonuses.wallWhipPct || 0),
              wideClashBonus: (combatAltarBonuses.wideClashRank || 0) * 14,
              slitSurgeMult: 1 + (combatAltarBonuses.slitSurgePct || 0),
            },
            {
              onWallBounce: (p, seg) => {
                arena.triggerWallFlash(p.x, p.y, seg, COLORS.wallEdge);
                sparks.spawnBurst(p.x, p.y, seg.nx, seg.ny, 10, COLORS.laserSight);
                audio.playBounce(1);
                handleStyleGain('bank_hit');
                hookBus.emit('onWallBounce', buildHookCtx({ x: p.x, y: p.y, seg }));
              },
              onSlitWarp: (p) => {
                sparks.spawnBurst(p.x, p.y, 0, 0, 12, COLORS.laserSight, Math.PI * 2);
                handleStyleGain('trick_shot');
              },
              onPrismSplit: (p, prism) => {
                const baseA = Math.atan2(p.vy, p.vx);
                mutationFx.spawnPrismPhantom(prism.x, prism.y, baseA + 0.35, true);
                mutationFx.spawnPrismPhantom(prism.x, prism.y, baseA - 0.35, true);
                sparks.spawnBurst(prism.x, prism.y, 0, 0, 14, COLORS.laserSight, Math.PI * 2);
                handleStyleGain('trick_shot');
              },
              onKegHit: (p, keg) => {
                detonateKeg(keg);
              },
              onWireCut: (p) => {
                audio.playPlayerHurt();
                sparks.spawnBurst(p.x, p.y, 0, 0, 10, COLORS.tier3, Math.PI * 2);
              },
              onClash: (p, target, kind) => {
                player.refillBreath(1.0);
                p.chainVelocity = Math.min(6, (p.chainVelocity || 0) + 1);
                p.hotTimer = Math.max(p.hotTimer, 1.25);
                fx.triggerHitStop(0.055);
                audio.playParry(2, p.chainVelocity);
                handleStyleGain('parry');
                sparks.spawnBurst(target.x, target.y, 0, 0, 16, COLORS.coreAccent, Math.PI * 2);
                if (kind === 'fencer') {
                  killEnemy(target, false);
                }
              },
              onEnemyDeflect: (p, en) => {
                audio.playShieldClang();
                sparks.spawnBurst(en.x, en.y, 0, 0, 10, COLORS.bronzeShield, Math.PI * 2);
              },
              onEnemyHit: (p, en) => {
                killEnemy(en, en.type === 'BASTION' || en.type === 'AEGIS');
                player.refillBreath(0.35 + (combatAltarBonuses.killGaspPct || 0));
                p.chainVelocity = Math.min(6, (p.chainVelocity || 0) + 1);
                p.hotTimer = Math.max(p.hotTimer, 1.15);
                audio.playEnemyKill();
                handleStyleGain(en.isApex ? 'apex_kill' : 'kill');
              },
              onBossHit: (p) => {
                boss.handlePlayerHit(p, bossCallbacks);
              },
            }
          );
        }

        for (const bCtrl of activeCtrls) {
          const b = bCtrl.state;
          const comboSpeedMult = 1 + Math.min(8, player.state.parryChain) * 0.06;
          bCtrl.setBloodlustMult(bloodlustMult * comboSpeedMult);

          if (boss.state.active && boss.state.alive && mutMgr.hasMutation('static_arc') && b.active && b.tier >= 2) {
            if (Math.hypot(boss.state.x - b.x, boss.state.y - b.y) <= 72 + boss.state.radius) {
              if (boss.applyPassiveChip('static_arc', bossCallbacks)) {
                mutationFx.spawnStaticBolt(b.x, b.y, boss.state.x, boss.state.y);
                audio.playTetherZap();
              }
            }
          }

          if (checkParryCatch(b, player.state, player.state.parryScale)) {
            b._lastParriedSlash = player.state.slashCount;
            player.state.parryBufferTimer = 0;
            const newTier = Math.min(3, b.tier + 1);
            const lockRes = computeParryRedirectAngle(
              input,
              player.state,
              b,
              boss.state,
              ui.settings.rallyAssist,
              {
                enemies,
                gates: arena.getActiveGates(),
                pillars: arena.getActivePillars(),
                excludedIds: twinLockedIds,
              }
            );
            const redirectAngle = lockRes.angle;
            if (lockRes.lockedId !== null) twinLockedIds.add(lockRes.lockedId);

            const overrideSpeed = boss.state.active && boss.state.alive
              ? Math.max(TIER_CONFIG[newTier].speed, BOSS_CONFIG.rallySpeeds[Math.min(3, boss.state.rallyCount)])
              : null;

            const isManualDashParry = player.state.dashParryWindow > 0;
            const prevChain = player.state.parryChain;
            player.onParrySuccess(redirectAngle);
            roomParryCount += 1;
            const pAltar = altarMgr.getActiveBonuses(rng.isDaily());
            if (pAltar.redlineCap && prevChain >= 8 && prevChain < 10) {
              player.state.parryChain = prevChain + 1;
              player.state.bestParryChain = Math.max(player.state.bestParryChain, player.state.parryChain);
            }
            if (pAltar.eternalRally && player.state.parryChain >= 5 && mutationFx.mageOrbs) {
              const eRad = PARRY_CONFIG.catchRadius * player.state.parryScale * 1.35;
              mutationFx.spawnShockRing(player.state.x, player.state.y, eRad, COLORS.coreAccent);
              for (let mi = mutationFx.mageOrbs.length - 1; mi >= 0; mi--) {
                const mo = mutationFx.mageOrbs[mi];
                if (Math.hypot(mo.x - player.state.x, mo.y - player.state.y) <= eRad) {
                  mutationFx.mageOrbs.splice(mi, 1);
                }
              }
            }
            if (pAltar.counterweight && roomParryCount % 3 === 0) {
              player.state.dashCooldown = Math.max(0, player.state.dashCooldown - 0.4);
              if (mutationFx.mageOrbs) {
                const cRad = PARRY_CONFIG.catchRadius * player.state.parryScale;
                for (let mi = mutationFx.mageOrbs.length - 1; mi >= 0; mi--) {
                  const mo = mutationFx.mageOrbs[mi];
                  if (Math.hypot(mo.x - player.state.x, mo.y - player.state.y) <= cRad) {
                    mutationFx.mageOrbs.splice(mi, 1);
                  }
                }
              }
            }
            if (player.state.parryChain === 3) {
              ui.showBannerToast('COMBO x3 // SHIELD BREAK');
            } else if (player.state.parryChain === 5) {
              ui.showBannerToast('COMBO x5 // +2 SHARDS');
              spawnShardsBurst(player.state.x, player.state.y, 2, 0xF5B841);
            } else if (player.state.parryChain === 8) {
              ui.showBannerToast('COMBO x8 // MAX SURGE');
            }
            if (isManualDashParry) {
              player.resetDashCooldown();
              player.state.dashParryWindow = 0;
            }
            grantUnlocksWithToast({ parryChain: player.state.parryChain, dashParry: isManualDashParry });
            handleStyleGain(isManualDashParry ? 'dash_parry' : 'parry');
            if (b.isBlinkVolley || (boss.state.active && boss.state.phase === 3 && b.hostileToPlayer)) {
              handleStyleGain('hijack_counter');
            }
            floorChalk.markAction('parry');
            bCtrl.redirectOnParry(redirectAngle, newTier, overrideSpeed, isManualDashParry);
            slowmoBudget = SLOWMO_CONFIG.maxBudget;
            addScore(50 * newTier, false);

            const dirX = Math.cos(redirectAngle);
            const dirY = Math.sin(redirectAngle);
            const tierCfg = TIER_CONFIG[newTier];

            sparks.spawnBurst(b.x, b.y, dirX, dirY, 20, tierCfg.color, 1.8);
            fx.triggerParryImpact(b.x, b.y, isManualDashParry ? 3 : newTier, dirX, dirY, isManualDashParry);
            if (isManualDashParry) {
              cutFrameLayer.trigger(b.x, b.y, redirectAngle, 'slash', 0.065);
              audio.playCutFrame();
              triggerCameraZoom(1.04);
              audio.playDashParry();
              addScore(150 * getScoreMultiplier(), true);
              ui.showBannerToast('DASH PARRY · RESET');
            } else {
              audio.playParry(newTier, player.state.parryChain);
            }
            if (mutMgr.hasSynergy('railgun_parry')) {
              const rail = castAimRay(b.x, b.y, redirectAngle, b.radius, allSegments);
              const ex = rail ? rail.hitX : b.x + Math.cos(redirectAngle) * 700;
              const ey = rail ? rail.hitY : b.y + Math.sin(redirectAngle) * 700;
              mutationFx.spawnTetherWire(b.x, b.y, ex, ey);
              sliceEnemiesAlongSegment(b.x, b.y, ex, ey, 22);
              bCtrl.upgradeTier(3);
              audio.playStaticArc?.();
            }
            if (mutMgr.hasSynergy('bullet_mirage')) {
              const mirAngle = Math.PI - redirectAngle;
              mutationFx.spawnPrismPhantom(b.x, b.y, mirAngle, true);
            }
            if (mutMgr.hasSynergy('coin_shotgun') && roomShardsPicked >= 3) {
              const coins = Math.min(12, Math.floor(roomShardsPicked / 3));
              for (let ci = 0; ci < coins; ci++) {
                const spreadA = redirectAngle + ((ci - (coins - 1) * 0.5) * 0.10);
                mutationFx.spawnGlassShard(b.x, b.y, spreadA);
              }
            }
            if (mutMgr.hasSynergy('detonator_rally') && mutationFx.phantomMines) {
              for (let mi = mutationFx.phantomMines.length - 1; mi >= 0; mi--) {
                const m = mutationFx.phantomMines[mi];
                mutationFx.spawnShockRing(m.x, m.y, 110, 0xFB7185);
                for (let ei = enemies.length - 1; ei >= 0; ei--) {
                  const e = enemies[ei];
                  if (e && e.alive && Math.hypot(e.x - m.x, e.y - m.y) <= 110) killEnemy(e, false);
                }
                mutationFx.phantomMines.splice(mi, 1);
              }
            }
            hookBus.emit('onParry', buildHookCtx({ bullet: b, bulletCtrl: bCtrl, parrySuccess: true, newTier, redirectAngle }));
          }

          const substeps = stepBulletPhysics(
            b,
            simDt,
            allSegments,
            enemies,
            {
              comboShieldBreak: player.state.parryChain >= 3,
              prismCdMult: altarMgr.getActiveBonuses(rng.isDaily()).prismCdMult || 1.0,
              gates: arena.getActiveGates(),
              slits: arena.getActiveSlits(),
              kegs: arena.getActiveKegs(),
              prisms: arena.getActivePrisms(),
              onSlitWarp: (srcSlit, destSlit) => {
                sparks.spawnBurst(srcSlit.x, srcSlit.y, srcSlit.nx, srcSlit.ny, 10, 0x38BDF8, Math.PI * 2);
                sparks.spawnBurst(destSlit.x, destSlit.y, destSlit.nx, destSlit.ny, 10, COLORS.coreAccent, Math.PI * 2);
                audio.playBlinkSwap();
                handleStyleGain('trick_shot');
                if (mutMgr.hasMutation('rift_overcharge') && b.tier < 3) {
                  const roLv = mutMgr.getLevel('rift_overcharge');
                  bCtrl.upgradeTier(roLv >= 3 ? 3 : b.tier + 1);
                }
                if (mutMgr.hasMutation('refraction_slit')) {
                  const outA = Math.atan2(destSlit.ny, destSlit.nx);
                  mutationFx.spawnGlassShard(destSlit.x, destSlit.y, outA + Math.PI * 0.5);
                  mutationFx.spawnGlassShard(destSlit.x, destSlit.y, outA - Math.PI * 0.5);
                }
                if (mutMgr.hasMutation('rift_step')) {
                  const rsLv = mutMgr.getLevel('rift_step');
                  const refund = rsLv >= 3 ? 1.0 : (rsLv >= 2 ? 0.75 : 0.45);
                  player.state.dashCooldown = Math.max(0, player.state.dashCooldown - player.state.dashMaxCooldown * refund);
                }
                if (mutMgr.hasSynergy('short_circuit')) {
                  mutationFx.spawnTetherWire(srcSlit.x, srcSlit.y, destSlit.x, destSlit.y);
                  for (const e of enemies) {
                    if (!e.alive || e.spawningTimer > 0) continue;
                    const dx = destSlit.x - e.x;
                    const dy = destSlit.y - e.y;
                    const d = Math.hypot(dx, dy) || 1;
                    if (d <= 220) {
                      e.x += (dx / d) * 48;
                      e.y += (dy / d) * 48;
                    }
                  }
                }
                if (mutMgr.hasSynergy('hall_of_mirrors')) {
                  const outA = Math.atan2(destSlit.ny, destSlit.nx);
                  for (const sl of arena.getActiveSlits()) {
                    mutationFx.spawnPrismPhantom(sl.x + sl.nx * 14, sl.y + sl.ny * 14, Math.atan2(sl.ny, sl.nx), true);
                  }
                  mutationFx.spawnGlassShard(destSlit.x, destSlit.y, outA);
                }
                if (!slitBonusUsedThisRoom && altarMgr.getActiveBonuses(rng.isDaily()).riftMomentum) {
                  slitBonusUsedThisRoom = true;
                  player.state.parryChain += 1;
                  ui.showBannerToast('RIFT MOMENTUM // +1 CHAIN');
                }
              },
              onKegDetonate: (keg) => detonateKeg(keg),
              onKegIgnite: (keg) => {
                keg.armed = true;
                keg.fuseTimer = 0.45;
                sparks.spawnBurst(keg.cx, keg.cy, 0, -1, 8, COLORS.tier3, Math.PI * 2);
                audio.playShieldClang();
              },
              onPrismTrigger: (prism, trigB) => {
                const baseA = Math.atan2(trigB.vy, trigB.vx);
                const off = (28 * Math.PI) / 180;
                mutationFx.spawnPhantomShard(prism.cx, prism.cy, baseA - off);
                mutationFx.spawnPhantomShard(prism.cx, prism.cy, baseA + off);
                sparks.spawnBurst(prism.cx, prism.cy, 0, -1, 14, 0x38BDF8, Math.PI * 2);
                audio.playPrismSplit();
                handleStyleGain('trick_shot');
              },
              onRoninDeflect: (ronin, hitB, bRadius) => {
                const toPlayer = Math.atan2(player.state.y - ronin.y, player.state.x - ronin.x);
                const pushDist = ronin.radius + bRadius + 6;
                hitB.x = ronin.x + Math.cos(toPlayer) * pushDist;
                hitB.y = ronin.y + Math.sin(toPlayer) * pushDist;
                bCtrl.redirectOnParry(toPlayer, 1, 620, false);
                hitB.hostileToPlayer = true;
                hitB.hostileBounces = 0;
                hitB.parryGraceTimer = 0;
                sparks.spawnBurst(hitB.x, hitB.y, Math.cos(toPlayer), Math.sin(toPlayer), 14, COLORS.coreAccent, 1.5);
                fx.triggerShortHitStop(0.04);
                audio.playRoninDeflect();
              },
              onGateCross: (gate, crossB) => {
                crossB.gateCooldown = 0.45;
                handleStyleGain('trick_shot');
                if (crossB.tier < 3) {
                  bCtrl.upgradeTier(crossB.tier + 1);
                  if (crossB.tier === 3) crossB.parryGraceTimer = 0.22;
                } else {
                  addScore(75, false);
                }
                arena.triggerGateFlash(gate.id);
                sparks.spawnBurst(crossB.x, crossB.y, 0, -1, 14, 0x67E8F9, Math.PI * 2);
                audio.playGateOvercharge();
              },
              onPillarShatter: (pillarId) => {
                const pos = arena.shatterPillar(pillarId);
                if (pos) {
                  handleStyleGain('trick_shot');
                  const pilAltar = altarMgr.getActiveBonuses(rng.isDaily());
                  if (pilAltar.mintPressShards > 0) {
                    spawnShardsBurst(pos.cx, pos.cy, pilAltar.mintPressShards, 0xF5B841);
                  }
                  if (pilAltar.pillarCoverRank > 0 && mutationFx.mageOrbs) {
                    for (let mi = mutationFx.mageOrbs.length - 1; mi >= 0; mi--) {
                      const mo = mutationFx.mageOrbs[mi];
                      if (Math.hypot(mo.x - pos.cx, mo.y - pos.cy) <= 150) {
                        mutationFx.mageOrbs.splice(mi, 1);
                      }
                    }
                  }
                  for (let k = 0; k < 6; k++) {
                    mutationFx.spawnGlassShard(pos.cx, pos.cy, (k / 6) * Math.PI * 2);
                  }
                  arena.stampCraterScar(pos.cx, pos.cy, app.renderer);
                  sparks.spawnBurst(pos.cx, pos.cy, 0, -1, 16, COLORS.coreAccent, Math.PI * 2);
                  fx.triggerWallBounce(0, 1);
                  audio.playPillarShatter();
                }
              },
              onPillarPing: (_pillarId, hx, hy) => {
                sparks.spawnBurst(hx, hy, 0, -1, 6, COLORS.coreAccent, 1.5);
                audio.playShieldClang();
              },
              onWallBounce: (wallX, wallY, seg) => {
                b.bounces += 1;
                bCtrl.triggerBounceSquash();
                if (b.hostileToPlayer) {
                  b.hostileBounces += 1;
                  if (b.hostileBounces >= 2) {
                    if (boss.state.active) boss.state.rallyCount = 0;
                    if (boss.state.active && boss.state.phase === 3) {
                      b.hostileToPlayer = false;
                      bCtrl.upgradeTier(2);
                    } else {
                      bCtrl.coolHostileToSafe();
                    }
                  }
                } else if (activeDecrees.includes('volatility') && b.tier === 2) {
                  b.volatileBounces = (b.volatileBounces || 0) + 1;
                  if (b.volatileBounces >= 3) {
                    bCtrl.markVolatileHostile();
                  }
                }
                const col = b.hostileToPlayer
                  ? COLORS.hostileOrange
                  : TIER_CONFIG[b.tier].color;
                arena.triggerWallFlash(wallX, wallY, seg, col);
                arena.stampWallGouge(wallX, wallY, seg.nx, seg.ny, b.tier, app.renderer);
                arena.kickWallSegment(seg, b.tier);
                if (b.tier >= 2) audio.playWallRecoil(b.tier);
                if (b.tier >= 3) fx.triggerHaptic('wallRecoil');
                sparks.spawnBurst(wallX, wallY, seg.nx, seg.ny, b.tier === 3 ? 12 : 9, col);
                fx.triggerWallBounce(seg.nx, seg.ny);
                audio.playBounce(b.tier);
                if (mutMgr.hasSynergy('tesla_cage')) {
                  voltCagePts.push({ x: wallX, y: wallY });
                  if (voltCagePts.length > 3) voltCagePts.shift();
                  if (voltCagePts.length === 3) {
                    const [p0, p1, p2] = voltCagePts;
                    mutationFx.spawnTetherWire(p0.x, p0.y, p1.x, p1.y);
                    mutationFx.spawnTetherWire(p1.x, p1.y, p2.x, p2.y);
                    mutationFx.spawnTetherWire(p2.x, p2.y, p0.x, p0.y);
                    const minX = Math.min(p0.x, p1.x, p2.x);
                    const maxX = Math.max(p0.x, p1.x, p2.x);
                    const minY = Math.min(p0.y, p1.y, p2.y);
                    const maxY = Math.max(p0.y, p1.y, p2.y);
                    for (let ei = enemies.length - 1; ei >= 0; ei--) {
                      const e = enemies[ei];
                      if (e && e.alive && e.x >= minX && e.x <= maxX && e.y >= minY && e.y <= maxY) {
                        killEnemy(e, false);
                      }
                    }
                  }
                }
                if (mutMgr.hasSynergy('thunderkeg')) {
                  let nearE = null;
                  let nearD = 180;
                  for (const e of enemies) {
                    if (!e.alive || e.spawningTimer > 0) continue;
                    const d = Math.hypot(e.x - wallX, e.y - wallY);
                    if (d < nearD) { nearD = d; nearE = e; }
                  }
                  if (nearE) {
                    mutationFx.spawnArcLightning(wallX, wallY, nearE.x, nearE.y, '#FB923C');
                    const kx = nearE.x;
                    const ky = nearE.y;
                    killEnemy(nearE, false);
                    arena.addDynamicKeg({ id: `tk_${Date.now()}_${Math.random()}`, cx: kx, cy: ky, r: 16 });
                    for (const k of arena.getActiveKegs()) {
                      if (!k.detonated) { k.armed = true; k.fuseTimer = 0.08; }
                    }
                  }
                }
                if (mutMgr.hasSynergy('midas_circuit')) {
                  const coinPts = inkShards.getPositions ? inkShards.getPositions() : [];
                  for (const cp of coinPts) {
                    mutationFx.spawnArcLightning(wallX, wallY, cp.x, cp.y, '#F5B841');
                    for (let ei = enemies.length - 1; ei >= 0; ei--) {
                      const e = enemies[ei];
                      if (e && e.alive && Math.hypot(e.x - cp.x, e.y - cp.y) <= 95) killEnemy(e, false);
                    }
                  }
                }
                hookBus.emit('onBounce', buildHookCtx({
                  bullet: b,
                  bulletCtrl: bCtrl,
                  bouncePoint: { x: wallX, y: wallY },
                  bounceNormal: { x: seg.nx, y: seg.ny },
                }));
              },
              onVexCapture: (vex) => {
                vex.capturedBullet = true;
                vex.holdTimer = vex.isApex ? 0.48 : ENEMY_TYPES.VEX.holdDuration;
                bCtrl.captureByVex(vex);
                sparks.spawnBurst(vex.x, vex.y, 0, 1, 10, COLORS.hostileOrange, Math.PI * 2);
                audio.playVexCatch();
              },
              onShieldDeflect: (_aegis, hitX, hitY, nx, ny) => {
                sparks.spawnBurst(hitX, hitY, nx, ny, 14, COLORS.bronzeBevel, 1.6);
                fx.triggerWallBounce(-nx, -ny);
                audio.playShieldClang();
              },
              onEnemyKill: (enemy, isShieldShatter) => killEnemy(enemy, isShieldShatter, true),
              onBossHit: () => boss.handleBulletHit(bCtrl, player.state, allSegments, bossCallbacks),
            },
            boss.state
          );
          if (b.active) totalStepCount = Math.max(totalStepCount, substeps);

          if (mutMgr.hasSynergy('blood_contract')) {
            const bladeCount = Math.min(6, Math.floor(runInkShards / 25));
            for (let k = 0; k < bladeCount; k++) {
              const a = elapsed * 5.2 + (k * Math.PI * 2) / Math.max(1, bladeCount);
              const bx = player.state.x + Math.cos(a) * 44;
              const by = player.state.y + Math.sin(a) * 44;
              orbitalsList.push({ x: bx, y: by, angle: a + Math.PI * 0.5 });
              for (let j = enemies.length - 1; j >= 0; j--) {
                const e = enemies[j];
                if (e && e.alive && Math.hypot(e.x - bx, e.y - by) <= 14 + e.radius) {
                  killEnemy(e, e.type === 'AEGIS');
                }
              }
              if (mutationFx.mageOrbs) {
                for (let mi = mutationFx.mageOrbs.length - 1; mi >= 0; mi--) {
                  const mo = mutationFx.mageOrbs[mi];
                  if (Math.hypot(mo.x - bx, mo.y - by) <= 16) mutationFx.mageOrbs.splice(mi, 1);
                }
              }
            }
          }
          if (hasOrbitals && b.active && !b.capturedBy) {
            const count = activeCtrls.length === 2 ? 1 : 2;
            const orbitR = hasSolar ? Math.min(42, 25 * b.radiusScale) : 25;
            for (let k = 0; k < count; k++) {
              const a = elapsed * 7.5 + k * Math.PI;
              const ox = b.x + Math.cos(a) * orbitR;
              const oy = b.y + Math.sin(a) * orbitR;
              orbitalsList.push({ x: ox, y: oy, angle: a + Math.PI * 0.5 });
              if (boss.state.active && boss.state.alive && Math.hypot(boss.state.x - ox, boss.state.y - oy) <= 10 + boss.state.radius) {
                boss.applyPassiveChip('hex_orbit', bossCallbacks, 0.25);
              }
              for (let j = 0; j < enemies.length; j++) {
                const e = enemies[j];
                if (!e.alive || e.spawningTimer > 0) continue;
                if (Math.hypot(e.x - ox, e.y - oy) <= 10 + e.radius) {
                  if (e.type !== 'AEGIS' || hasSolar) {
                    killEnemy(e, e.type === 'AEGIS');
                  }
                }
              }
            }
          }
        }
        mutationFx.renderCrownOrbitals(orbitalsList, hasSolar);
        lastSubsteps = totalStepCount;

        stepSecondaryProjectiles(
          mutationFx,
          simDt,
          allSegments,
          enemies,
          {
            hasShatterPrism: mutMgr.hasFamilyResonance('PRISM', 4),
            hasTeslaFence: mutMgr.hasSynergy('tesla_fence'),
            hasSingularityMine: mutMgr.hasSynergy('singularity_mine'),
            isYanking,
            gravityTarget: activeStates.find((b) => b.active) || player.state,
            kegs: arena.getActiveKegs(),
            prisms: arena.getActivePrisms(),
            onPrismSplitOrb: (prism) => {
              sparks.spawnBurst(prism.cx, prism.cy, 0, -1, 12, 0x38BDF8, Math.PI * 2);
              audio.playPrismSplit();
            },
            onKegDetonate: (keg) => detonateKeg(keg),
            onSecondaryKill: (enemy, isShieldShatter) => killEnemy(enemy, isShieldShatter),
            onBossPassiveChip: (sourceKey, amt) => boss.applyPassiveChip(sourceKey, bossCallbacks, amt),
            onMineDetonate: (m) => {
              mutationFx.spawnShockRing(m.x, m.y, m.blastRadius, m.isSingularity ? 0xA78BFA : 0xFB7185);
              sparks.spawnBurst(m.x, m.y, 0, -1, m.isSingularity ? 20 : 12, m.isSingularity ? 0xA78BFA : 0xFB7185, Math.PI * 2);
              audio.playMineDetonate();
            },
          },
          boss.state
        );

        if (boss.state.active) {
          boss.update(simDt, elapsed, player.state, bullet, allSegments, bossCallbacks);
          if (
            boss.state.executeState === 'STAGGER_EXECUTE' &&
            player.state.dashTimer > 0 &&
            Math.hypot(player.state.x - boss.state.x, player.state.y - boss.state.y) < boss.state.radius + 28
          ) {
            boss.confirmExecute(bossCallbacks);
          }
          if (!run.roomClearSafe && checkBossCleaveHit(boss.state, player.state)) {
            applyPlayerDamage({ label: boss.state.archetype === 'rift_warden' ? 'RIFT SHEAR' : 'ARBITER CLEAVE', x: player.state.x, y: boss.state.cleaveY });
          }
          if (!run.roomClearSafe && checkBossInkWaveHit(boss.state, player.state)) {
            applyPlayerDamage({ label: 'CRESCENT WAVE', x: player.state.x, y: player.state.y });
          }
          if (!run.roomClearSafe && checkBossChalkLineHit(boss.state, player.state)) {
            applyPlayerDamage({ label: boss.state.archetype === 'rift_warden' ? 'SLIT GRID' : 'CHALK LINE', x: player.state.x, y: player.state.y });
          }
          if (!run.roomClearSafe && checkBossRiftTearHit(boss.state, player.state)) {
            applyPlayerDamage({ label: 'RIFT TEAR', x: player.state.x, y: player.state.y });
          }
        }

        const enemyDt = (mutMgr.hasMutation('volatile_core') && anyBulletActive) ? simDt * 1.12 : simDt;
        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (!e.alive) {
            enemies.splice(i, 1);
            continue;
          }
          const eAltar = altarMgr.getActiveBonuses(rng.isDaily());
          if (!e.isDummy) {
            updateEnemyAI(e, enemies, player.state, bullet.state, allSegments, enemyDt, elapsed, {
            slits: arena.getActiveSlits(),
            beamDampenerSec: eAltar.beamDampenerSec || 0,
            crucibleWardSec: eAltar.crucibleWardSec || 0,
            onRiftBladeBlink: (entry, dest) => {
              sparks.spawnBurst(entry.x, entry.y, entry.nx, entry.ny, 10, 0x38BDF8, Math.PI * 2);
              sparks.spawnBurst(dest.x, dest.y, dest.nx, dest.ny, 10, COLORS.coreAccent, Math.PI * 2);
              audio.playBlinkSwap();
            },
            onMageFire: (mage, ang) => {
              mutationFx.spawnMageOrb(mage.x, mage.y, ang, 260, true);
              audio.playFire();
            },
            onCruciblePulse: (cruc) => {
              sparks.spawnBurst(cruc.pulseX, cruc.pulseY, 0, -1, 18, COLORS.tier3, Math.PI * 2);
              audio.playKegBlast();
            },
            onLanceCharge: () => audio.playLanceCharge(),
            onLanceFire: () => {
              audio.playLanceFire();
              arena.stampBeamScar(e.x, e.y, e.beamEndX, e.beamEndY, app.renderer);
              if (e.exitBeam) {
                arena.stampBeamScar(e.exitBeam.x1, e.exitBeam.y1, e.exitBeam.x2, e.exitBeam.y2, app.renderer);
              }
              for (const k of arena.getActiveKegs()) {
                if (k.detonated) continue;
                const kr = (k.r || 16) + 6;
                if (pointToSegmentDistSq(k.cx, k.cy, e.x, e.y, e.beamEndX, e.beamEndY) <= kr * kr) {
                  detonateKeg(k);
                } else if (e.exitBeam && pointToSegmentDistSq(k.cx, k.cy, e.exitBeam.x1, e.exitBeam.y1, e.exitBeam.x2, e.exitBeam.y2) <= kr * kr) {
                  detonateKeg(k);
                }
              }
            },
            onVexRelease: (_vex, angle, overrideSpeed) => {
              let released = false;
              for (const bCtrl of getActiveBulletCtrls()) {
                if (bCtrl.state.capturedBy === _vex) {
                  bCtrl.releaseFromVex(angle, overrideSpeed);
                  released = true;
                }
              }
              if (!released) bullet.releaseFromVex(angle, overrideSpeed);
              audio.playFire();
            },
          });
          }
        }

        separateEnemies(enemies, allSegments);
        const voidZones = arena.getActiveVoids();
        if (voidZones.length > 0) {
          if (player.state.dashTimer <= 0) {
            resolveCircleVoidZones(player.state, voidZones);
          }
          for (const e of enemies) {
            if (e && e.alive && !e.isDummy) resolveCircleVoidZones(e, voidZones);
          }
        }

        if (isColdOpen) {
          const dummyAlive = enemies.some((e) => e && e.alive);
          if (coldOpenStep === 0 && !player.state.isLoaded) {
            coldOpenStep = 1;
            ui.showBannerToast('STEP 2 // TAP SPACE IN RING TO PARRY');
          } else if (coldOpenStep === 1 && player.state.parryChain >= 1) {
            coldOpenStep = 2;
            ui.showBannerToast('STEP 3 // HIT THE DUMMY TARGET');
          } else if (coldOpenStep <= 2 && !dummyAlive) {
            coldOpenStep = 3;
            roomDoors.open([{
              slot: 'center',
              x: 270,
              y: 26,
              w: 152,
              h: 46,
              id: 'mutation',
              label: 'ENTER ROOM 01',
              sub: 'DASH THROUGH TO BEGIN',
              color: 0x38BDF8,
              cssColor: '#38BDF8',
            }]);
            ui.showBannerToast('STEP 4 // CTRL / O TO DASH THROUGH DOOR');
          }
          if (coldOpenStep === 3) {
            const entered = roomDoors.update(rawDt, elapsed, player.state.x, player.state.y);
            if (entered) {
              isColdOpen = false;
              try { localStorage.setItem(COLD_OPEN_KEY, '1'); } catch {}
              roomDoors.close();
              startRoom(0);
              return;
            }
          }
        }

        for (const k of arena.getActiveKegs()) {
          if (k.detonated) continue;
          if (Math.abs(k.vx || 0) > 1 || Math.abs(k.vy || 0) > 1) {
            k.cx += (k.vx || 0) * simDt;
            k.cy += (k.vy || 0) * simDt;
            const hitWall =
              k.cx <= ARENA_BOUNDS.minX + (k.r || 16) ||
              k.cx >= ARENA_BOUNDS.maxX - (k.r || 16) ||
              k.cy <= ARENA_BOUNDS.minY + (k.r || 16) ||
              k.cy >= ARENA_BOUNDS.maxY - (k.r || 16);
            if (hitWall) {
              k.vx = 0;
              k.vy = 0;
              detonateKeg(k);
              continue;
            }
          }
          if (k.armed) {
            k.fuseTimer -= simDt;
            if (k.fuseTimer <= 0) detonateKeg(k);
          }
        }

        // The Ram smashing Fracture Pillars & shoving Crimson Kegs during charge
        for (const e of enemies) {
          if (!e || !e.alive || e.type !== 'RAM' || e.aiState !== 'charge') continue;
          for (const p of [...arena.getActivePillars()]) {
            if (Math.hypot(e.x - p.cx, e.y - p.cy) <= e.radius + (p.r || 24) + 6) {
              arena.shatterPillar(p.id);
              arena.stampCraterScar(p.cx, p.cy, app.renderer);
              sparks.spawnBurst(p.cx, p.cy, 0, -1, 16, COLORS.coreAccent, Math.PI * 2);
              audio.playPillarShatter();
              e.stunTimer = 1.1;
              e.aiState = 'recover';
              e.aiTimer = 1.1;
              e.vx = 0;
              e.vy = 0;
              e.hp = Math.max(0, (e.hp || 1) - 1);
              if (e.hp <= 0) killEnemy(e, true);
              break;
            }
          }
          if (!e.alive || e.aiState !== 'charge') continue;
          for (const k of arena.getActiveKegs()) {
            if (k.detonated) continue;
            if (Math.hypot(e.x - k.cx, e.y - k.cy) <= e.radius + (k.r || 16) + 8) {
              const ang = Number.isFinite(e.chargeAngle) ? e.chargeAngle : e.facing;
              k.vx = Math.cos(ang) * 440;
              k.vy = Math.sin(ang) * 440;
              k.cx += Math.cos(ang) * 18;
              k.cy += Math.sin(ang) * 18;
              k.armed = true;
              k.fuseTimer = Math.max(k.fuseTimer || 0.6, 0.6);
              audio.playShieldClang();
            }
          }
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
          const e = enemies[i];
          if (!e.alive) {
            enemies.splice(i, 1);
            continue;
          }
          e.rig.updateVisuals(e, 0, elapsed);

          if (!run.roomClearSafe && checkLanceBeamHit(e, player.state)) {
            applyPlayerDamage({ label: e.isApex ? 'APEX LANCE' : 'LANCE RAIL', x: player.state.x, y: player.state.y });
          }

          if (!run.roomClearSafe && checkSlitSniperBeamHit(e, player.state)) {
            applyPlayerDamage({ label: 'SLIT-SNIPER RAIL', x: player.state.x, y: player.state.y });
          }

          if (!run.roomClearSafe && checkCruciblePulseHit(e, player.state)) {
            applyPlayerDamage({ label: 'CRUCIBLE PULSE', x: e.pulseX, y: e.pulseY });
          }

          if (!run.roomClearSafe && checkPlayerEnemyContact(player.state, e)) {
            const pdx = e.x - player.state.x;
            const pdy = e.y - player.state.y;
            const pDist = Math.hypot(pdx, pdy) || 1;
            e.x += (pdx / pDist) * 18;
            e.y += (pdy / pDist) * 18;
            const cLabel = e.isApex ? `APEX ${e.type}` : `${e.type} COLLISION`;
            applyPlayerDamage({ label: cLabel, x: e.x, y: e.y });
          }
        }

        if (!run.roomClearSafe) {
          if (mutationFx.mageOrbs && player.state.dashTimer <= 0 && player.state.parryActiveTimer <= 0) {
            for (let i = mutationFx.mageOrbs.length - 1; i >= 0; i--) {
              const o = mutationFx.mageOrbs[i];
              const hitR = player.state.radius + o.radius;
              const odx = o.x - player.state.x;
              const ody = o.y - player.state.y;
              if (odx * odx + ody * ody <= hitR * hitR) {
                mutationFx.mageOrbs.splice(i, 1);
                applyPlayerDamage({ label: 'PRISM-MAGE ORB', x: o.x, y: o.y });
              }
            }
          }
          if (gameState === 'COMBAT' && (player.state.isHot || Math.hypot(player.state.vx, player.state.vy) > 120)) {
          stepPlayerProjectile(
            player.state,
            simDt,
            {
              segments: allSegments,
              enemies,
              mageOrbs: mutationFx.mageOrbs || [],
              kegs: arena.getActiveKegs(),
              prisms: arena.getActivePrisms(),
              warpSlits: arena.getActiveSlits(),
              boss: boss.state,
              wallWhipMult: 1 + (combatAltarBonuses.wallWhipPct || 0),
              wideClashBonus: (combatAltarBonuses.wideClashRank || 0) * 14,
              slitSurgeMult: 1 + (combatAltarBonuses.slitSurgePct || 0),
            },
            {
              onWallBounce: (p, seg) => {
                arena.triggerWallFlash(p.x, p.y, seg, COLORS.wallEdge);
                sparks.spawnBurst(p.x, p.y, seg.nx, seg.ny, 10, COLORS.laserSight);
                audio.playBounce(1);
                handleStyleGain('bank_hit');
                hookBus.emit('onWallBounce', buildHookCtx({ x: p.x, y: p.y, seg }));
              },
              onSlitWarp: (p) => {
                sparks.spawnBurst(p.x, p.y, 0, 0, 12, COLORS.laserSight, Math.PI * 2);
                handleStyleGain('trick_shot');
              },
              onPrismSplit: (p, prism) => {
                const baseA = Math.atan2(p.vy, p.vx);
                mutationFx.spawnPrismPhantom(prism.x, prism.y, baseA + 0.35, true);
                mutationFx.spawnPrismPhantom(prism.x, prism.y, baseA - 0.35, true);
                sparks.spawnBurst(prism.x, prism.y, 0, 0, 14, COLORS.laserSight, Math.PI * 2);
                handleStyleGain('trick_shot');
              },
              onKegHit: (p, keg) => {
                detonateKeg(keg);
              },
              onWireCut: (p) => {
                audio.playPlayerHurt();
                sparks.spawnBurst(p.x, p.y, 0, 0, 10, COLORS.tier3, Math.PI * 2);
              },
              onClash: (p, target, kind) => {
                player.refillBreath(1.0);
                p.chainVelocity = Math.min(6, (p.chainVelocity || 0) + 1);
                p.hotTimer = Math.max(p.hotTimer, 1.25);
                fx.triggerHitStop(0.055);
                audio.playParry(2, p.chainVelocity);
                handleStyleGain('parry');
                sparks.spawnBurst(target.x, target.y, 0, 0, 16, COLORS.coreAccent, Math.PI * 2);
                if (kind === 'fencer') {
                  killEnemy(target, false);
                }
              },
              onEnemyDeflect: (p, en) => {
                audio.playShieldClang();
                sparks.spawnBurst(en.x, en.y, 0, 0, 10, COLORS.bronzeShield, Math.PI * 2);
              },
              onEnemyHit: (p, en) => {
                killEnemy(en, en.type === 'BASTION' || en.type === 'AEGIS');
                player.refillBreath(0.35 + (combatAltarBonuses.killGaspPct || 0));
                p.chainVelocity = Math.min(6, (p.chainVelocity || 0) + 1);
                p.hotTimer = Math.max(p.hotTimer, 1.15);
                audio.playEnemyKill();
                handleStyleGain(en.isApex ? 'apex_kill' : 'kill');
              },
              onBossHit: (p) => {
                boss.handlePlayerHit(p, bossCallbacks);
              },
            }
          );
        }

        for (const bCtrl of activeCtrls) {
            const b = bCtrl.state;
            if (checkHostileBulletHit(b, player.state)) {
              if (boss.state.active) boss.state.rallyCount = 0;
              const bounceAway = Math.atan2(b.y - player.state.y, b.x - player.state.x);
              bCtrl.redirectOnParry(bounceAway, boss.state.active && boss.state.phase === 3 ? 2 : 1);
              const hLabel = boss.state.active ? 'ARBITER VOLLEY' : (b.volatileBounces >= 3 ? 'VOLATILE ROUND' : 'VEX RETURN');
              applyPlayerDamage({ label: hLabel, x: b.x, y: b.y });
            } else if (checkTier3SelfHit(b, player.state)) {
              player.state.parryChain = 0;
              const bounceAway = Math.atan2(b.y - player.state.y, b.x - player.state.x);
              bCtrl.redirectOnParry(bounceAway, boss.state.active && boss.state.phase === 3 ? 2 : 1);
              applyPlayerDamage({ label: 'CROWN SELF-HIT', x: b.x, y: b.y });
            }
          }
        }

        // Live [ ] Target-Lock Bracket (non-boss rooms while bullet in flight)
        let liveLockTarget = null;
        if (gameState === 'COMBAT' && !player.state.isLoaded && !boss.state.active) {
          const refB = activeStates.find((b) => b.active) || activeStates[0];
          liveLockTarget = findParryLockTarget(
            player.state,
            refB,
            enemies,
            arena.getActiveGates(),
            arena.getActivePillars(),
            player.state.moveAngle
          );
          player.state.lockedTargetAngle = liveLockTarget ? liveLockTarget.angle : null;
          const distB = refB?.active ? Math.hypot(refB.x - player.state.x, refB.y - player.state.y) : Infinity;
          const pReady = distB <= PARRY_CONFIG.catchRadius * player.state.parryScale;
          mutationFx.renderLockBracket(liveLockTarget, pReady, refB?.tier || 1);
        } else {
          player.state.lockedTargetAngle = null;
          mutationFx.renderLockBracket(null, false, 1);
        }
        dbg.renderAimDebug(player.state, liveLockTarget);

        if (gameState === 'COMBAT' && (player.state.isHot || Math.hypot(player.state.vx, player.state.vy) > 120)) {
          stepPlayerProjectile(
            player.state,
            simDt,
            {
              segments: allSegments,
              enemies,
              mageOrbs: mutationFx.mageOrbs || [],
              kegs: arena.getActiveKegs(),
              prisms: arena.getActivePrisms(),
              warpSlits: arena.getActiveSlits(),
              boss: boss.state,
              wallWhipMult: 1 + (combatAltarBonuses.wallWhipPct || 0),
              wideClashBonus: (combatAltarBonuses.wideClashRank || 0) * 14,
              slitSurgeMult: 1 + (combatAltarBonuses.slitSurgePct || 0),
            },
            {
              onWallBounce: (p, seg) => {
                arena.triggerWallFlash(p.x, p.y, seg, COLORS.wallEdge);
                sparks.spawnBurst(p.x, p.y, seg.nx, seg.ny, 10, COLORS.laserSight);
                audio.playBounce(1);
                handleStyleGain('bank_hit');
                hookBus.emit('onWallBounce', buildHookCtx({ x: p.x, y: p.y, seg }));
              },
              onSlitWarp: (p) => {
                sparks.spawnBurst(p.x, p.y, 0, 0, 12, COLORS.laserSight, Math.PI * 2);
                handleStyleGain('trick_shot');
              },
              onPrismSplit: (p, prism) => {
                const baseA = Math.atan2(p.vy, p.vx);
                mutationFx.spawnPrismPhantom(prism.x, prism.y, baseA + 0.35, true);
                mutationFx.spawnPrismPhantom(prism.x, prism.y, baseA - 0.35, true);
                sparks.spawnBurst(prism.x, prism.y, 0, 0, 14, COLORS.laserSight, Math.PI * 2);
                handleStyleGain('trick_shot');
              },
              onKegHit: (p, keg) => {
                detonateKeg(keg);
              },
              onWireCut: (p) => {
                audio.playPlayerHurt();
                sparks.spawnBurst(p.x, p.y, 0, 0, 10, COLORS.tier3, Math.PI * 2);
              },
              onClash: (p, target, kind) => {
                player.refillBreath(1.0);
                p.chainVelocity = Math.min(6, (p.chainVelocity || 0) + 1);
                p.hotTimer = Math.max(p.hotTimer, 1.25);
                fx.triggerHitStop(0.055);
                audio.playParry(2, p.chainVelocity);
                handleStyleGain('parry');
                sparks.spawnBurst(target.x, target.y, 0, 0, 16, COLORS.coreAccent, Math.PI * 2);
                if (kind === 'fencer') {
                  killEnemy(target, false);
                }
              },
              onEnemyDeflect: (p, en) => {
                audio.playShieldClang();
                sparks.spawnBurst(en.x, en.y, 0, 0, 10, COLORS.bronzeShield, Math.PI * 2);
              },
              onEnemyHit: (p, en) => {
                killEnemy(en, en.type === 'BASTION' || en.type === 'AEGIS');
                player.refillBreath(0.35 + (combatAltarBonuses.killGaspPct || 0));
                p.chainVelocity = Math.min(6, (p.chainVelocity || 0) + 1);
                p.hotTimer = Math.max(p.hotTimer, 1.15);
                audio.playEnemyKill();
                handleStyleGain(en.isApex ? 'apex_kill' : 'kill');
              },
              onBossHit: (p) => {
                boss.handlePlayerHit(p, bossCallbacks);
              },
            }
          );
        }

        for (const bCtrl of activeCtrls) {
          bCtrl.updateVisuals(simDt, elapsed);
        }
        mutationFx.render(simDt, elapsed);
        const sAltar = altarMgr.getActiveBonuses(rng.isDaily());
        const dashMag = (sAltar.shardPullRank >= 1 && player.state.dashTimer > 0) ? 2.0 : 1.0;
        const magMult = (sAltar.shardMagnetMult || 1.0) * (sAltar.gildedStyle && getStyleSnapshot().rankIndex >= 3 ? 2.0 : 1.0) * dashMag;
        if (sAltar.shardPullRank >= 2 && enemies.length > 0 && enemies.length < 3) {
          inkShards.magnetAll();
        }
        inkShards.update(simDt, player.state.x, player.state.y, elapsed, (val) => addInkShards(val), 92 * magMult);
        arena.renderProps(simDt, elapsed);
        arena.updateWallFlashes(simDt);
        arena.updateWallRecoil(realDt);
        sparks.update(simDt);
        dustPool.update(simDt);
      }

      floorChalk.update(
        gameState === 'COMBAT' && currentRoomIndex === 0 && loopCount === 1,
        inputCtrl.state.mode === 'touch',
        realDt
      );
      arena.renderBackdropMotion(elapsed, boss.state.y, boss.state.phase, boss.state.archetype, getStyleSnapshot().rank);
      const showHands = gameState === 'TITLE' || (gameState === 'COMBAT' && loopCount === 1 && currentRoomIndex === 0 && roomElapsedSec <= 1.5) || gameState === 'VICTORY';
      const vMode = gameState === 'VICTORY' ? (victoryIsTrueClear ? 'climb' : 'release') : 'none';
      thresholdHands.update(realDt, showHands, getTotalDrain(), altarMgr.isEnabled(), elapsed, vMode);
      const isQuietHeartbeat = gameState === 'TITLE' || ui.isAltarOpen() || (gameState === 'COMBAT' && currentDoorType === 'shrine' && roomElapsedSec < 4.5) || gameState === 'BOSS_DEFEAT';
      audio.updateHeartbeat(realDt, isQuietHeartbeat && !holdingSlowMo, altarMgr.isEnabled() ? getTotalDrain() : 0);
      const styleDecayMult = altarMgr.getActiveBonuses(rng.isDaily()).styleDecayMult || 1.0;
      ui.updateStyleHud(updateStyleRank(realDt, gameState === 'COMBAT' && !run.roomClearSafe, styleDecayMult));

      // Single Source of Truth for Wave Advance & Room Clear (immune to hitStop / timeScale)
      if (gameState === 'COMBAT' && roomDef && !roomDef.isBoss && roomHasSpawned) {
        const hasNextWave = currentWaveIndex + 1 < roomDef.waves.length;
        const alive = enemies.filter((e) => e && e.alive && !e.dead && (e.hp === undefined || e.hp > 0)).length;
        if (!run.roomClearPending) {
          if (hasNextWave && alive <= 1) {
            currentWaveIndex += 1;
            spawnWave(roomDef.waves[currentWaveIndex], roomDef.layout);
          } else if (!hasNextWave && alive === 0) {
            run.roomClearPending = true;
            engageRoomClearSafe();
            inkShards.magnetAll();
            run.roomClearTimer = 0.55;
            audio.playWaveClear();
            cutFrameLayer.trigger(player.state.x, player.state.y, player.state.moveAngle || 0, 'slash', 0.065);
            audio.playCutFrame();
            triggerCameraZoom(1.04);
          }
        }
      }

      if (gameState === 'COMBAT' && run.roomClearPending) {
        run.roomClearTimer -= realDt;
        if (run.roomClearTimer <= 0) {
          run.roomClearPending = false;
          run.roomClearTimer = 0;
          gameState = 'ROOM_CLEAR';
          onRoomCleared(currentRoomIndex + 1);
        }
      }

      cutFrameLayer.update(realDt);
      roomTransLayer.update(realDt);

      // Camera Micro-Zoom Punch & Soft Bullet Lead (zero lead on GAME_OVER)
      cameraZoom += (1.0 - cameraZoom) * Math.min(1, 14 * rawDt);
      if (Math.abs(cameraZoom - 1.0) < 0.0005) cameraZoom = 1.0;
      const refB = bullet.state.active ? bullet.state : (bullet2.state.active ? bullet2.state : null);
      const leadX = gameState !== 'GAME_OVER' && refB ? Math.max(-8, Math.min(8, (refB.x - 270) * -0.032)) : 0;
      const leadY = gameState !== 'GAME_OVER' && refB ? Math.max(-8, Math.min(8, (refB.y - 480) * -0.02)) : 0;
      applyCameraTransform(leadX, leadY);

      dbg.renderHitboxes(player.state, bullet.state, enemies, allSegments, mutationFx, player.state.parryScale, boss.state, arena.getActiveGates(), []);

      const showLaser = gameState === 'COMBAT' && player.state.alive && (Boolean(input.isHolding) || (player.state.isLoaded && input.isAiming));
      if (showLaser) {
        const rayResult = castPlayerAimRay(
          player.state.x,
          player.state.y,
          player.state.aimAngle,
          player.state.radius,
          allSegments,
          enemies,
          (combatAltarBonuses.secondSightRank || 0) > 0
        );
        aimLaser.update(true, rayResult, elapsed);
      } else {
        aimLaser.update(false, null, elapsed);
      }

      joystickVisual.update(
        Boolean(inputCtrl.joystick?.active),
        inputCtrl.joystick?.originX || 0,
        inputCtrl.joystick?.originY || 0,
        inputCtrl.joystick?.dx || 0,
        inputCtrl.joystick?.dy || 0,
        rawDt
      );

      frameCounter += 1;
      fpsTimer += rawDt;
      let fpsOut = null;
      if (fpsTimer >= 0.25) {
        fpsOut = Math.round(frameCounter / fpsTimer);
        frameCounter = 0;
        fpsTimer = 0;
      }
      syncHud(fpsOut, lastSubsteps);
      } catch (err) {
        showCrashGuardBanner(err);
        console.error('Ticker error:', err);
      }
    });
  } catch (err) {
    showBootError(canvasFrame, err);
  }
}

bootstrap().catch((err) => {
  showBootError(document.getElementById('canvas-frame'), err);
});
