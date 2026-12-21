# ONE-SHOT CROWN — Living Architecture & Rules (`v1.4.0`)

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
- **Debug Console (45 Commands):** Backtick (`` ` ``) terminal with `scar`, `cutframe`, `bossphase`, `bossexecute` added in `v1.4.0`.
