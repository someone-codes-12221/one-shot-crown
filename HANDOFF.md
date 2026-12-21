# ONE-SHOT CROWN — Handoff (`HANDOFF.md`)

## Current State: `v1.3.0` (Local Commit — Not Pushed)
Midnight Zine & Precision Combat Edition is complete and verified locally.

### What Was Added in `v1.3.0`
1. **Midnight Zine UI Overhaul (`index.html`, `style.css`, `src/ui.js`):** `Archivo Black` + `Silkscreen` + `IBM Plex Mono`, `0px` border-radius, hard `0-blur` offset shadows, halftone dot strips, unboxed floating combat HUD, zine Draft slips, and skewed `-4deg` Boss Cut-In.
2. **Sniper-Cone Parry (`±26°`, Zero Parry RNG, `90ms` Buffer, `[ ]` Brackets):** Deterministic enemy/prop lock-on with Twin Crown dual-lock and live corner brackets (`src/physics.js`, `src/sprites.js`).
3. **Phase Dash & Manual Dash-Parry (`src/input.js`, `src/entities.js`, `src/mutations.js`):** `Left Ctrl`/`O` on PC and right-half fast flick on Mobile (`0.18s` phase, `3.5s` CD, auto-hiding overhead bar, `0.11s` manual Dash-Parry cooldown reset, `ricochet_blade` reworked into **BLADE PHASE**).
4. **Round-End Immunity (`roomClearSafe`):** Eliminates post-clear deaths from lingering bullets, beams, or Vex returns.
5. **Mid-Run Greed Deals (`src/greed.js`):** 6 Black Ink pacts offered deterministically after Rooms 3 & 6.
6. **Death-Frame Freeze & Red-Circle Autopsy:** Freezes the exact death frame (`filters = null`), animates a crimson SVG circle + `FATAL // <CAUSE>` tag, and docks the Game Over slip in the opposite half.
7. **5 New Debug Console Commands (41 total):** `dash`, `greed`, `autopsy`, `aimdebug`, `clearroom`.

### Verification Run
- ES module import/export audit (`IMPORT_AUDIT_ISSUES: 0`) & DOM ID audit (`runtime-error-text` is dynamically created).
- `node --check` on all `src/*.js` (`SYNTAX_OK`), zero PixiJS v7 syntax (`PIXI_V8_OK`), valid `manifest.json` (`MANIFEST_OK`).
- **Note:** Committed locally on `main`; `git push` was intentionally NOT run.
