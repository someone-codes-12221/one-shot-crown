# ONE-SHOT CROWN — Handoff (`v1.8.0`)

## Current State
- **Version:** `v1.8.0 (The Ram Mid-Boss, Act II, Wall-Warp Slits & The Rift Warden)`
- **Branch:** `main` (**manual-only deploy rule**: do NOT run `git push` or deploy unless explicitly authorized; **patch-notes rule**: every future version bump MUST prepend its changes to `src/changelog.js` and update `CURRENT_VERSION`).
- **Verified:** All 27 ES modules + `sw.js` pass `node --check`, case-sensitive import/export resolution, `index.html` DOM ID matching, `worldContainer.pivot` `(0, 0)` regression check, and PixiJS v8 compliance. All 50 Debug Console commands preserved (`act2 <11..20>`, `spawn ram`).

## Key Updates in `v1.8.0`
- **Room 5 Mid-Boss (`THE RAM`):** Added `RAM` enemy (`4 HP`, armored front bounce vs straight T1, telegraphed wall-to-wall charges that smash Fracture Pillars & shove Crimson Kegs) and `ram` Dossier entry.
- **Act II (`R11–R20`, Loop 2+):** Added `ACT2_ROOMS` with paired **Wall-Warp Slits** across `R11–R19` (`0.22s` anti-loop CD) and Boss #2 **The Rift Warden** on `R20` (`rift_warden` Dossier entry, faster warp-volleys, `act2 <11..20>` debug command).

## Key Updates in `v1.7.1`
- `src/synergies.js`, `src/mutations.js`: Hardened `getReadySynergyForCard(cardId, ownedIds)` with `Array.isArray` null-safety and verified import in `src/mutations.js` (`rollDraftCards`).
- `src/changelog.js`, `index.html`, `style.css`, `src/ui.js`, `src/main.js`, `sw.js`: Added `CURRENT_VERSION` & `PATCH_NOTES` (`v1.7.1` down to `v1.0.0`), Title `#title-patch-btn` with `NEW` badge (`osc_seen_patch_version`), `#modal-patch-notes` modal, and `sw.js` `oneshot-crown-v1.7.1` precaching `./src/changelog.js`.

## Key Updates in `v1.7.0`
- **Crimson Kegs:** Placed in Act I `R05/R08/R09` and Loop 2+; player-safe `118px` blast, instant on T2+/banked T1/Phantom Shard/Lance beam, `0.45s` fuse on unbanked T1, non-recursive `0.08s` chain fuse, `playKegBlast()`.
- **Split Prisms:** Placed in Act I `R04/R06/R08` and Loop 2+; `3.0s` cooldown, spawns 2 isolated `phantomShards[]` (`±28°`, max 12, 1 wall bounce, `1.4s` life), `playPrismSplit()`.
- **The Ronin:** Introduced in `R05/R07/R08/R09` and Loop 2+; mid-range pacing, `±75°` straight-T1 blade deflect with anti-trap pushout + `playRoninDeflect()`, countered by T2/3, banked T1/flank, Phantom Shards, or Kegs; added to `src/dossier.js`.

## Key Updates in `v1.6.0`
- `src/arenas.js`, `src/sprites.js`, `index.html`, `style.css`, `src/main.js`: Added `ACT1_ROOMS` 3-beat Act I arc (`R01–R10`), `I–X` floor Roman watermark (`setRoomRoman`), and `1.15s` non-blocking `#room-title-banner` (`R04 // CROSSFIRE`).
- `src/config.js`, `src/mutations.js`, `src/ui.js`, `src/main.js`: Switched Act I to Drafts on `R2/4/6/8` & Greed Deals on `R3/5/7` (synced with HUD `D:R0X`), added deterministic Synergy-partner weighting (`65%` R4, `85%` R6/R8), and registered `act1 <1..10>` debug command (49 total).

## Key Updates in `v1.5.1`
- `src/styleRank.js`, `src/main.js`, `src/audio.js`, `src/ui.js`, `index.html`, `style.css`, `sw.js`: Added Live Style Rank (`C`..`CROWN`, `0–650` meter, `1.4s` grace, `1.00x–1.75x` score multiplier, `playStyleUp`, inline `#hud-style-badge`, `PEAK STYLE` on end screens, `style` debug command -> 48 total, `sw.js` `oneshot-crown-v1.5.1-style`).

## Key Updates in `v1.5.0`
- `src/dossier.js`, `src/records.js`, `src/ui.js`, `index.html`, `style.css`, `src/main.js`: Added persistent Enemy Dossier (`dart`, `aegis`, `lance`, `vex`, `apex`, `arbiter`) with `RUN RECORDS` | `ENEMY DOSSIER` tabs in Records, kill/fatality/encounter tracking, and `dossier <unlockall|reset>` debug command (47 total).
- `sw.js`, `src/main.js`, `manifest.json`: Added GitHub Pages subpath-safe Service Worker (`oneshot-crown-v1.5.0`, relative `./` paths, network-first for docs/code, scoped `oneshot-crown-` cache cleanup).

## Key Updates in `v1.4.5`
- `src/palettes.js`, `src/records.js`, `src/ui.js`, `src/sprites.js`, `style.css`, `index.html`: Added 4 unlockable Midnight Zine print palettes (`obsidian`, `papercut`, `acid`, `gilded`), `data-palette` CSS token switching, PixiJS arena/backdrop recoloring, and Options 4-tab selector.
- `src/sprites.js`, `src/main.js`: Added `createFloorChalkLayer()` diegetic Room 1 Loop 1 onboarding prompts (auto-detect PC vs Touch, fade on action).
- `src/fx.js`, `src/audio.js`, `src/main.js`: Added targeted haptic vibration patterns (`parry`, `dashParry`, `wallRecoil`, `hurt`, `bossExecute`), balanced parry/clang gains, and registered `palette` debug command (46 total).

## Key Files Updated in `v1.4.0`
- `src/audio.js`: Added `playCutFrame`, `playWallRecoil`, `playBossGuardDeflect`, `playBossBlinkVolley`, `playBossExecuteReady`, `playBossExecuteSlash` (monotonic `safeTrigger`).
- `src/entities.js`: Snappy `55*dt` / `42*dt` movement, counter-strafe zeroing, `40ms` diagonal-release grace, Phase Dash `1.38x/0.68x` squash-stretch, `bouncesSinceParry` / `isDashParried` / `isBlinkVolley` tracking.
- `src/sprites.js`: Persistent `floorRT` (`RenderTexture`) ink scars, spring-loaded wall recoil, Tier 1/2/3 calligraphic bullet trails, enemy squash/stretch/smears, `createCutFrameLayer`, `createRoomTransitionLayer`.
- `src/arenas.js`: Added `arbiter_mirror_pillars` layout.
- `src/boss.js` & `src/bossVisuals.js`: Complete 3-Phase Arbiter rework (Flank anchors + Crescent Ink Wave, Directional Guard + Mirror Pillars, Blink-Volley + Chalk Execution Lines, `BANK ×1.5` / `DASH CRIT ×2` / `HIJACK ×2`, `1.8s` `STAGGER_EXECUTE` finisher).
- `src/physics.js`: `bouncesSinceParry` tracking, `checkBossInkWaveHit`, `checkBossChalkLineHit`.
- `src/main.js`: Camera micro-zoom (`1.04–1.055x`), soft bullet lead (`±8px`, `0` on `GAME_OVER`), `180ms` ink-panel transitions, 4 new debug commands (`scar`, `cutframe`, `bossphase`, `bossexecute` -> 45 total).
