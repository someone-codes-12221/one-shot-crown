# ONE-SHOT CROWN — Launch Handoff (`v1.0.0 — LAUNCH COMPLETE`)

## Status
`v1.0.0 — LAUNCH COMPLETE` — All 6 Milestones delivered and verified.

## Completed Milestones
- **Milestone 1:** 540×960 chamfered arena, procedural matte rigs, sub-stepped CCD ricochet, 1-bounce aim laser, dual-pointerId mobile touch.
- **Milestone 2:** Spring-animated rigs, Parry + 110ms buffer, Tier 1/2/3 escalation, Magnetic Yank, Tier 3 micro-slowmo, hit-stop, B&W negative `ColorMatrixFilter`, `ShockwaveFilter`, Tone.js procedural audio.
- **Milestone 3:** Unified Player rig, `DART`/`AEGIS`/`LANCE`/`VEX` enemies, Rooms 1–9 modular reflector arenas, 3-Heart HP + i-frames.
- **Milestone 4:** Enemy anti-overlap physics, PC Hold-Space aiming, Backtick Debug Console, 6-hook bus, 12 launch mutations, GSAP Draft.
- **Milestone 5:** Vector/Snowball fixes, Milestone Draft Gates (`[2, 5, 8]`), Boss #1 **THE ARBITER** (Room 10, 1.55s intro, 3 phases), Pause/Options menu (`localStorage`), `CROWN CLAIMED` victory.
- **Milestone 6 (`v1.0.0`):**
  - Organic Parry Micro-Spread & Anti-Infinite-Loop Ricochet Guard (pure Bounce #1, Bounce #2+ drift, axis-trap rescue).
  - Live Brutalist Title Screen (autonomous bouncing Crown Bullet) + Deterministic Daily Run (`YYYY-MM-DD` Mulberry32).
  - Scoring, Combo Multiplier (`up to 4.0x`), Flawless bonuses, and `localStorage` Records (`osc_records_v1`) with `NEW BEST` badges.
  - Endless Overdrive Loop (Loop 2+ scaling, `+1 Heart` heal, repeatable Overdrive Boost cards).
  - PWA `manifest.json`, mobile callout/zoom/overscroll lockdown, `visibilitychange`/`blur` auto-pause, Capacitor Haptics bridge, and 26 Debug Console commands.

## Deploying / Packaging
### Web / PWA (GitHub Pages / Netlify)
- Push the project root directly; zero build step is required (`index.html` loads ES modules via `importmap`).

### Android APK via Capacitor
```bash
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/haptics
npx cap init "ONE-SHOT CROWN" "com.oneshotcrown.app" --web-dir .
npx cap add android
npx cap sync android
npx cap open android
```
(In `android/app/src/main/AndroidManifest.xml`, lock `android:screenOrientation="portrait"`.)
