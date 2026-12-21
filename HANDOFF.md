# ONE-SHOT CROWN — Handoff (`HANDOFF.md`)

## Current State: `v1.1.0` (Local Commit — Not Pushed)
All Milestone 1–6 systems plus v1.1.0 **Starting Crowns**, **Cursed Decrees**, and **Adaptive Procedural OST** are implemented and verified.

### What Was Added in `v1.1.0`
1. **4 Unlockable Starting Crowns (`src/crowns.js`):**
   - `iron` (default), `twin` (Room 5 clear — dual simultaneous bullets & double-parry), `heavy` (6+ Parry Chain — wrecking ball + reverse Snap-Grapple with `0.22s` Armored Ram Window), `glass` (Room 10 Arbiter clear — 1 Max HP, fires Tier 2 Gold, zero healing).
2. **5 Mix-and-Match Cursed Decrees (`src/decrees.js`):**
   - `haste`, `scarcity`, `fragility`, `volatility`, `sovereign` (`+0.25x` Score Multiplier each; Standard Run only).
3. **Adaptive Procedural OST (`src/music.js`):**
   - Shared D-minor Crown Leitmotif across Title, Combat (+ Overdrive arp layer), Arbiter Boss (+ Phase 3 E-minor key change), Victory (D Major), and Draft/Pause lowpass muffle, with independent `MUSIC` toggle in Options.
4. **Manual-Only GitHub Pages Workflow (`.github/workflows/deploy.yml`):**
   - Triggered strictly via `workflow_dispatch` (never auto-deploys on push).
5. **5 New Debug Console Commands (31 total):** `unlockall`, `lockall`, `crown`, `decree`, `music`.

### Verification Run
- `node --check` on all `src/*.js` files.
- Verified zero PixiJS v7 syntax and strictly `./`-relative paths.
- Validated `manifest.json` JSON.
- **Note:** Committed locally on `main`; `git push` was intentionally NOT run.
