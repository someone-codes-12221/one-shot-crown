# ONE-SHOT CROWN — Living Architecture & Rules (`v1.7.0`)

## 1. Tech Stack & Strict Invariants
- **Runtime:** Pure ES Modules served directly from `index.html` (zero build step, GitHub Pages ready with `./` relative paths and `.nojekyll`).
- **Importmap (`index.html`):**
  - `pixi.js`: `https://esm.sh/pixi.js@8`
  - `pixi-filters`: `https://esm.sh/pixi-filters@6?external=pixi.js`
  - `gsap`: `https://esm.sh/gsap@3`
  - `tone`: `https://esm.sh/tone@15`
- **PixiJS v8 Rules:** Zero v7 syntax (`beginFill`, `endFill`, `lineStyle`, `app.view`, children inside `Graphics`). Clear dynamic `Graphics` with `g.clear()` before shape-first chaining. `RenderTexture` uses `PIXI.RenderTexture.create(...)` and `app.renderer.render({ container, target, clear })`.
- **Mobile 60 FPS Filter Rule:** `worldContainer.filters` MUST return to `null` after impact frames, `ShockwaveFilter`, or `RGBSplitFilter` finish, and MUST be `null` on `GAME_OVER`.
- **Tone.js Monotonic Scheduler:** Every synth trigger in `src/audio.js` routes through `getSafeAudioTime()` (`WeakMap` per synth), and `src/music.js` uses `Tone.getTransport()` with per-voice timestamps and clean `.stop(0)`/`.dispose()`.

## 2. Core Combat & Movement (`v1.4.0`)
- **Arena:** `540×960` logical playfield with chamfered octagon walls, `RenderTexture` persistent Ink-Scar Floor (`floorRT`), and spring-loaded visual wall recoil on Tier 2/3 bounces (`stiffness = 520`, `damping = 26`).
- **Snappy Movement & Heading:** `55 * dt` acceleration, instant counter-strafe velocity zeroing (`dot(vel, inputDir) < 0`), `42 * dt` stop damping (`< 12 px/s` snaps to `0`), same-frame `player.moveAngle` snap with `40ms` PC WASD diagonal-release grace.
- **Sniper-Cone Parry (`±26°`):** Zero Parry RNG. Live `[ ]` lock bracket tracks enemies/props; `90ms` parry input buffer.
- **Phase Dash (`Left Ctrl` / `O` / Mobile Right-Flick):** `3.5s` cooldown with `0.11s` manual Dash-Parry window (resets dash cooldown on hit + triggers `65ms` B&W Impact Cut-Frame).
- **The Arbiter (Room 10 Rework):**
  - Posture pools: `P1: 6.0`, `P2: 7.5`, `P3: 9.0` (+loop/Sovereign scaling).
  - Phase 1: 4 flank anchors + `130px` Crescent Ink Wave (`340 px/s`).
  - Phase 2: `arbiter_mirror_pillars` + `±62°` Directional Guard (`1.75 rad/s`; Heavy T2/T3 or Dash-Parry staggers guard).
  - Phase 3: Drops pillars, Blink-Volley hijack (`0.42s` hold), 2 crisscrossing Chalk Execution Lines (`0.85s` warn -> lethal slash + `floorRT` scorch).
  - Crit multipliers: `BANK ×1.5`, `DASH CRIT ×2`, `HIJACK ×2`.
  - Interactive `[ EXECUTE ]` (`1.8s`, `0.45x` timeScale): finish via primary bullet hit OR Phase Dash through boss (`0.11s` B&W Cut-Frame + `1.055x` zoom).

## 3. Content & UI
- **Midnight Zine UI:** `border-radius: 0`, `Archivo Black` / `Silkscreen` / `IBM Plex Mono`, 0-blur hard offset shadows, unboxed floating HUD, Greed Deals after Rooms 3 & 6, Death-Frame Autopsy overlay, `180ms` diagonal ink-panel room transitions.
- **Systems:** 4 Crowns (`iron`, `twin`, `heavy`, `glass`), 5 Cursed Decrees, 18 Mutations + 9 Duo Synergies, Milestone Drafts (`[2, 5, 8]`), Daily Seed (`YYYY-MM-DD`), Endless Overdrive (`Loop 2+`), `localStorage` Records.
- **Debug Console (49 Commands):** Backtick (`` ` ``) terminal with `scar`, `cutframe`, `bossphase`, `bossexecute` (`v1.4.0`), `palette` (`v1.4.5`), `dossier` (`v1.5.0`), `style` (`v1.5.1`), and `act1` (`v1.6.0`).
- **Act I Identity & Synergy Curve (`v1.6.0`):** `ACT1_ROOMS` 3-beat arc (`R01–R10`, `I–X` floor Roman watermark, `#room-title-banner` `1.15s` non-blocking stamp), Act I cadence (`Drafts: R2/4/6/8`, `Greed: R3/5/7`), and deterministic Synergy-partner weighting (`65%` R4, `85%` R6/R8). - **Act I Props & Ronin (`v1.7.0`):** Crimson Kegs (`118px` player-safe blast, non-recursive `0.08s` chain fuse, Lance beam / T2+ / banked T1 / Phantom Shard detonation), Split Prisms (`3.0s` CD, isolated `phantomShards[]` max 12, `±28°`), and The Ronin (`±75°` straight-T1 blade deflect with anti-trap pushout + `0.35s` CD, Enemy Dossier entry). **Deploy Rule:** Manual-only (`do NOT git push` unless explicitly authorized).
- **Live Style Rank (`v1.5.1`):** Isolated `src/styleRank.js` (`C → B → A → S → CROWN`, `0–650`, `1.4s` grace, combat-only decay, `1.00x–1.75x` score multiplier, inline `#hud-style-badge` + `PEAK STYLE` on Victory/Game Over). - **Act I Props & Ronin (`v1.7.0`):** Crimson Kegs (`118px` player-safe blast, non-recursive `0.08s` chain fuse, Lance beam / T2+ / banked T1 / Phantom Shard detonation), Split Prisms (`3.0s` CD, isolated `phantomShards[]` max 12, `±28°`), and The Ronin (`±75°` straight-T1 blade deflect with anti-trap pushout + `0.35s` CD, Enemy Dossier entry). **Deploy Rule:** Manual-only (`do NOT git push` unless explicitly authorized).
- **Enemy Dossier & PWA (`v1.5.0`):** `src/dossier.js` + `records.js` (`dossier` kills/deaths/encountered) rendered in the Records drawer (`RUN RECORDS` | `ENEMY DOSSIER` tabs); `sw.js` (`oneshot-crown-v1.5.0`) with relative `./` subpath precache and `localhost` auto-unregister. - **Act I Props & Ronin (`v1.7.0`):** Crimson Kegs (`118px` player-safe blast, non-recursive `0.08s` chain fuse, Lance beam / T2+ / banked T1 / Phantom Shard detonation), Split Prisms (`3.0s` CD, isolated `phantomShards[]` max 12, `±28°`), and The Ronin (`±75°` straight-T1 blade deflect with anti-trap pushout + `0.35s` CD, Enemy Dossier entry). **Deploy Rule:** Manual-only (`do NOT git push` unless explicitly authorized).
- **Room-Clear & Camera State (`v1.4.2`–`v1.4.4`):** Unscaled `realDt` (`<= 0.05`) `run.roomClearPending`/`run.roomClearSafe`/`run.roomClearTimer` state machine, `app.ticker` `try/catch` -> `showCrashGuardBanner`, and zero-pivot `applyCameraTransform()` (`worldContainer.pivot` always `0, 0`).
- **Zine Print Palettes & Room 1 Chalk (`v1.4.5`):** 4 unlockable themes (`obsidian`, `papercut`, `acid`, `gilded`) in `src/palettes.js` synced across CSS tokens and PixiJS arena/backdrop, plus diegetic Room 1 Loop 1 floor chalk hints (`createFloorChalkLayer`).
