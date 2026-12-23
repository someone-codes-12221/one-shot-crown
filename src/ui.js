import gsap from 'gsap';
import { getDraftRoomsForLoop, COLORS } from './config.js';
import { CROWNS, CROWN_ORDER, getCrownDef } from './crowns.js';
import { DECREES, DECREE_ORDER, computeRunScoreMultiplier } from './decrees.js';
import { getReadySynergyForCard, SYNERGIES, SYNERGY_ORDER, findDuoForFamilies } from './synergies.js?v=2.8.1';
import { MUTATIONS, MUTATION_BY_ID, getMutationLevelBreakdown } from './mutations.js?v=2.8.1';
import { FAMILIES, FAMILY_ORDER, getActiveResonances, getFamilyCounts } from './families.js?v=2.8.1';
import { PALETTES, PALETTE_ORDER, getPaletteDef, applyPaletteToDocument } from './palettes.js';
import { DOSSIER_ENTRIES, DOSSIER_ORDER } from './dossier.js';
import { CURRENT_VERSION, PATCH_NOTES } from './changelog.js';
import { ALTAR_ORDER, ALTAR_UPGRADES, ALTAR_SECTORS } from './altar.js?v=2.8.1';
import { createAltarCanvasController } from './altarCanvas.js';
import { MAP_NODE_META } from './actMap.js';

const SEEN_PATCH_KEY = 'osc_seen_patch_version';

const STORAGE_KEYS = {
  rallyAssist: 'osc_rally_assist',
  audioMuted: 'osc_audio_muted',
  musicEnabled: 'osc_music_enabled',
  haptics: 'osc_haptics',
  selectedCrown: 'osc_selected_crown',
  selectedPalette: 'osc_selected_palette',
};

function loadBool(key, defaultVal) {
  try {
    const v = localStorage.getItem(key);
    if (v === null) return defaultVal;
    return v === '1' || v === 'true';
  } catch {
    return defaultVal;
  }
}

function saveBool(key, val) {
  try {
    localStorage.setItem(key, val ? '1' : '0');
  } catch {
    // Ignore storage restriction
  }
}

export function createDraftAndHudUI(callbacks = {}) {
  const titleOverlay = document.getElementById('title-overlay');
  const titlePlayBtn = document.getElementById('title-play-btn');
  const titleDailyBtn = document.getElementById('title-daily-btn');
  const titleDailyMeta = document.getElementById('title-daily-meta');
  const titleRecordsBtn = document.getElementById('title-records-btn');
  const titleOptionsBtn = document.getElementById('title-options-btn');
  const titlePatchBtn = document.getElementById('title-patch-btn');
  const titlePatchNew = document.getElementById('title-patch-new');
  const titlePatchNotesBtn = document.getElementById('title-patch-notes-btn');
  const titlePatchNewBtn = document.getElementById('title-patch-new-btn');
  const modalPatchNotes = document.getElementById('modal-patch-notes');
  const patchNotesList = document.getElementById('patch-notes-list');
  const patchNotesCloseBtn = document.getElementById('patch-notes-close-btn');
  const titleAltarBtn = document.getElementById('title-altar-btn');
  const titleCrownShardsEl = document.getElementById('title-crown-shards');
  const modalAltar = document.getElementById('modal-altar');
  const altarShardsValEl = document.getElementById('altar-shards-val');
  const altarResetBtn = document.getElementById('altar-reset-btn');
  const altarZoomResetBtn = document.getElementById('altar-zoom-reset-btn');
  const altarCanvasEl = document.getElementById('altar-canvas');
  const chiselSectorTagEl = document.getElementById('chisel-sector-tag');
  const chiselRankTallyEl = document.getElementById('chisel-rank-tally');
  const chiselNameEl = document.getElementById('chisel-name');
  const chiselDescEl = document.getElementById('chisel-desc');
  const chiselCarveBtn = document.getElementById('chisel-carve-btn');
  const altarCloseBtn = document.getElementById('altar-close-btn');
  const desktopShardsEl = document.getElementById('desktop-shards');
  const mobileShardsEl = document.getElementById('mobile-shards');
  const desktopGuardBadgeEl = document.getElementById('desktop-guard-badge');
  const mobileGuardBadgeEl = document.getElementById('mobile-guard-badge');
  const goCrownShardsEl = document.getElementById('go-crown-shards');
  const vicCrownShardsEl = document.getElementById('vic-crown-shards');
  const titleControlsHint = document.getElementById('title-controls-hint');

  const recordsOverlay = document.getElementById('records-overlay');
  const recordsCloseBtn = document.getElementById('records-close-btn');
  const recScoreEl = document.getElementById('rec-score');
  const recRoomEl = document.getElementById('rec-room');
  const recChainEl = document.getElementById('rec-chain');
  const recBossTimeEl = document.getElementById('rec-boss-time');
  const recRunsEl = document.getElementById('rec-runs');
  const recDailyEl = document.getElementById('rec-daily');
  const tabRunRecordsBtn = document.getElementById('tab-run-records');
  const tabEnemyDossierBtn = document.getElementById('tab-enemy-dossier');
  const recordsPanelRuns = document.getElementById('records-panel-runs');
  const recordsPanelDossier = document.getElementById('records-panel-dossier');

  const sidebarBestScoreEl = document.getElementById('sidebar-best-score');
  const sidebarBestRoomEl = document.getElementById('sidebar-best-room');
  const sidebarDailyBestEl = document.getElementById('sidebar-daily-best');

  const mobileHudEl = document.getElementById('mobile-hud');
  const mobileBuildBtn = document.getElementById('mobile-build-btn');
  const desktopBuildBtn = document.getElementById('desktop-build-btn');
  const modalBuild = document.getElementById('modal-build');
  const buildModalList = document.getElementById('build-modal-list');
  const buildCloseBtn = document.getElementById('build-close-btn');
  const desktopScoreEl = document.getElementById('desktop-score');
  const desktopMultEl = document.getElementById('desktop-mult');
  const mobileScoreEl = document.getElementById('mobile-score');
  const hudStyleBadgeEl = document.getElementById('hud-style-badge');
  const hudStyleRankEl = document.getElementById('hud-style-rank');
  const hudStyleFillEl = document.getElementById('hud-style-fill');
  const desktopStyleBadgeEl = document.getElementById('desktop-style-badge');
  const gameoverPeakStyleEl = document.getElementById('gameover-peak-style');
  const victoryPeakStyleEl = document.getElementById('victory-peak-style');
  const flawlessToastEl = document.getElementById('flawless-toast');
  const desktopDailyBadge = document.getElementById('desktop-daily-badge');
  const mobileDailyBadge = document.getElementById('mobile-daily-badge');

  const draftOverlay = document.getElementById('draft-overlay');
  const draftSubtitle = document.getElementById('draft-subtitle');
  const draftTitle = document.getElementById('draft-title');
  const draftCardsEl = document.getElementById('draft-cards');
  const desktopMutsEl = document.getElementById('desktop-mutations');
  const godBadgeEl = document.getElementById('god-badge');

  const desktopPacingEl = document.getElementById('desktop-pacing-tag');
  const bannerPacingEl = document.getElementById('room-banner-pacing');

  const bossHudEl = document.getElementById('boss-hud');
  const bossPhaseTagEl = document.getElementById('boss-phase-tag');
  const bossPostureFillEl = document.getElementById('boss-posture-fill');

  // Pause / Options Modal
  const pauseOverlay = document.getElementById('pause-overlay');
  const optRallyBtn = document.getElementById('opt-rally-assist');
  const optAudioBtn = document.getElementById('opt-audio');
  const optMusicBtn = document.getElementById('opt-music');
  const optHapticsBtn = document.getElementById('opt-haptics');
  const pauseResumeBtn = document.getElementById('pause-resume-btn');
  const pauseRestartBtn = document.getElementById('pause-restart-btn');
  const pauseTitleBtn = document.getElementById('pause-title-btn');
  const pausePaletteStrip = document.getElementById('pause-palette-strip');
  const pausePaletteHint = document.getElementById('pause-palette-hint');

  // v1.1.0 Crown, Decrees & Unlock Toast DOM
  const titleCrownStrip = document.getElementById('title-crown-strip');
  const titleCrownDesc = document.getElementById('title-crown-desc');
  const titleMultPill = document.getElementById('title-mult-pill');
  const titleDecreesBtn = document.getElementById('title-decrees-btn');
  const decreesOverlay = document.getElementById('decrees-overlay');
  const decreesListEl = document.getElementById('decrees-list');
  const decreesClearBtn = document.getElementById('decrees-clear-btn');
  const decreesCloseBtn = document.getElementById('decrees-close-btn');
  const desktopCrownTag = document.getElementById('desktop-crown-tag');
  const desktopDecreesTag = document.getElementById('desktop-decrees-tag');
  const desktopRerollsEl = document.getElementById('desktop-rerolls');
  const draftRerollBtn = document.getElementById('draft-reroll-btn');
  const unlockToastEl = document.getElementById('unlock-toast');
  const unlockToastNameEl = document.getElementById('unlock-toast-name');
  const synergyToastEl = document.getElementById('synergy-toast');
  const synergyToastNameEl = document.getElementById('synergy-toast-name');

  // v1.3.0 Greed Deal & Autopsy DOM
  const greedOverlay = document.getElementById('greed-overlay');
  const greedSubtitle = document.getElementById('greed-subtitle');
  const greedCardsEl = document.getElementById('greed-cards');
  const greedPassBtn = document.getElementById('greed-pass-btn');
  const autopsyOverlay = document.getElementById('autopsy-overlay');
  const autopsyRingOuter = document.getElementById('autopsy-ring-outer');
  const autopsyRingInner = document.getElementById('autopsy-ring-inner');
  const autopsyLine = document.getElementById('autopsy-line');
  const autopsyTag = document.getElementById('autopsy-tag');
  const gameoverOverlay = document.getElementById('gameover-overlay');

  // Game Over & Victory Buttons
  const overdriveBtn = document.getElementById('overdrive-btn');
  const goTitleBtn = document.getElementById('go-title-btn');
  const vicTitleBtn = document.getElementById('vic-title-btn');

  const settings = {
    rallyAssist: loadBool(STORAGE_KEYS.rallyAssist, true),
    audioMuted: loadBool(STORAGE_KEYS.audioMuted, false),
    musicEnabled: loadBool(STORAGE_KEYS.musicEnabled, true),
    haptics: loadBool(STORAGE_KEYS.haptics, true),
  };

  let selectedCrownId = 'iron';
  try {
    const savedCrown = localStorage.getItem(STORAGE_KEYS.selectedCrown);
    if (savedCrown && CROWNS[savedCrown]) selectedCrownId = savedCrown;
  } catch {
    selectedCrownId = 'iron';
  }
  let selectedPaletteId = 'obsidian';
  try {
    const savedPalette = localStorage.getItem(STORAGE_KEYS.selectedPalette);
    if (savedPalette && PALETTES[savedPalette]) selectedPaletteId = savedPalette;
  } catch {
    selectedPaletteId = 'obsidian';
  }
  applyPaletteToDocument(selectedPaletteId);
  let activeDecrees = [];
  let decreesOpen = false;
  let unlockMgrRef = null;

  let activeCards = [];
  let onSelectCallback = null;
  let draftOpen = false;
  let greedOpen = false;
  let greedPassCb = null;
  let choosing = false;
  let pauseOpen = false;
  let titleOpen = true;
  let recordsOpen = false;
  let patchNotesOpen = false;
  let altarOpen = false;
  let buildOpen = false;
  let indexOpen = false;
  let indexTab = 'muts';
  let indexFamFilter = 'ALL';
  let indexSearchQuery = '';
  let indexSelectedMutId = null;
  let indexHighlightSynId = null;
  let lastOwnedBuild = [];
  let lastSynergiesBuild = [];
  let lastGetLevelFn = () => 1;
  let altarMgrRef = null;

  const modalIndex = document.getElementById('modal-index');
  const indexCloseBtn = document.getElementById('index-close-btn');
  const indexBodyEl = document.getElementById('index-body');
  const indexDetailEl = document.getElementById('index-detail');
  const indexMutControls = document.getElementById('index-mut-controls');
  const indexFamFilters = document.getElementById('index-fam-filters');
  const indexSearchEl = document.getElementById('index-search');
  const titleIndexBtn = document.getElementById('title-index-btn');
  const draftIndexBtn = document.getElementById('draft-index-btn');
  const pauseIndexBtn = document.getElementById('pause-index-btn');
  const indexTabBtns = document.querySelectorAll('.index-tab-btn');

  function getSeenSets() {
    const rec = unlockMgrRef?.getRecords?.() || {};
    return {
      seenMuts: new Set(Array.isArray(rec.seenMutations) ? rec.seenMutations : []),
      seenSyns: new Set(Array.isArray(rec.seenSynergies) ? rec.seenSynergies : []),
    };
  }

  function renderIndex() {
    if (!indexBodyEl) return;
    indexTabBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.tab === indexTab));
    if (indexMutControls) indexMutControls.classList.toggle('hidden', indexTab !== 'muts');
    if (indexDetailEl) {
      indexDetailEl.classList.add('hidden');
      indexDetailEl.innerHTML = '';
    }

    const ownedIds = lastOwnedBuild.map((m) => m.id);
    const ownedSet = new Set(ownedIds);
    const activeSynSet = new Set(lastSynergiesBuild.map((s) => s.id));
    const { seenMuts, seenSyns } = getSeenSets();

    // Pending pair info (when ownedIds.length % 2 === 1, next pick completes a Combo!)
    const pendingPartnerId = ownedIds.length % 2 === 1 ? ownedIds[ownedIds.length - 1] : null;
    const pendingFam = pendingPartnerId ? MUTATION_BY_ID[pendingPartnerId]?.family : null;

    if (indexTab === 'run') {
      const counts = getFamilyCounts(ownedIds, MUTATION_BY_ID);
      const { active: resList } = getActiveResonances(ownedIds, MUTATION_BY_ID);
      const pipHtml = `<div class="index-pip-bar">${FAMILY_ORDER.map((f) => {
        const c = counts[f] || 0;
        const isRes = c >= 2;
        return `<span class="index-pip ${isRes ? 'is-res' : ''}" style="--fam-col:${FAMILIES[f].color}">${f} ${c}/4${c >= 4 ? ' [MAX]' : (c >= 2 ? ' [RES]' : '')}</span>`;
      }).join('')}</div>`;

      const oneAwayHtml = pendingFam
        ? `<div class="index-row-card" style="--card-col:var(--ink-cyan)"><div class="index-row-top"><span class="index-row-name">NEXT PICK COMPLETES DUO</span><span class="index-stamp is-away">1 AWAY</span></div><div class="index-row-desc">Armed with <strong>${MUTATION_BY_ID[pendingPartnerId]?.name} [${pendingFam}]</strong> — pick any other Family to trigger a Duo!</div></div>`
        : `<div class="index-row-card" style="--card-col:var(--ink-muted)"><div class="index-row-top"><span class="index-row-name">PAIR STATUS</span><span class="index-stamp">${ownedIds.length === 0 ? 'PICK 1 + 2 -> DUO' : 'READY FOR NEXT PAIR'}</span></div><div class="index-row-desc">Every 2 mutations picked form a Cross-Family Duo (1+2, 3+4, 5+6...).</div></div>`;

      const synHtml = lastSynergiesBuild.map((s) => `
        <div class="index-row-card is-active" style="--card-col:${s.color}">
          <div class="index-row-top"><span class="index-row-name">&#9889; ${s.name} (${s.familyPair.join(' + ')})</span><span class="index-stamp is-active">ACTIVE</span></div>
          <div class="index-row-desc">${s.desc}</div>
        </div>
      `).join('');

      const resHtml = resList.map((r) => `
        <div class="index-row-card" style="--card-col:${r.color}">
          <div class="index-row-top"><span class="index-row-name">${r.name}</span><span class="index-stamp is-active">${r.count}/4 SET</span></div>
          <div class="index-row-desc">${r.desc}</div>
        </div>
      `).join('');

      const mutHtml = lastOwnedBuild.length > 0
        ? lastOwnedBuild.map((m) => {
          const lv = lastGetLevelFn(m.id) || 1;
          const rows = getMutationLevelBreakdown(m).map((r) => `<div class="build-lv-row ${r.level <= lv ? 'is-active' : ''}"><span class="build-lv-tag">LV.${r.level}</span>${r.text.replace(/^LV\.\d+:\s*/i, '')}</div>`).join('');
          return `<div class="index-row-card" style="--card-col:${m.color}"><div class="index-row-top"><span class="index-row-name">${m.name} [${m.family}]</span><span class="index-stamp is-active">LV.${lv}</span></div>${rows}</div>`;
        }).join('')
        : `<div class="mut-empty">NO MUTATIONS EQUIPPED YET THIS RUN</div>`;

      indexBodyEl.innerHTML = pipHtml + oneAwayHtml + synHtml + resHtml + mutHtml;
      return;
    }

    if (indexTab === 'muts') {
      if (indexFamFilters) {
        indexFamFilters.innerHTML = ['ALL', ...FAMILY_ORDER].map((f) => {
          const col = f === 'ALL' ? '#F4F4F0' : FAMILIES[f].color;
          return `<button class="index-fam-btn ${indexFamFilter === f ? 'is-active' : ''}" type="button" data-fam="${f}" style="--fam-col:${col}">${f}</button>`;
        }).join('');
        indexFamFilters.querySelectorAll('.index-fam-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            indexFamFilter = btn.dataset.fam || 'ALL';
            indexSelectedMutId = null;
            renderIndex();
          });
        });
      }

      const q = indexSearchQuery.trim().toLowerCase();
      const list = MUTATIONS.filter((m) => {
        if (indexFamFilter !== 'ALL' && m.family !== indexFamFilter) return false;
        if (q && !m.name.toLowerCase().includes(q) && !m.desc.toLowerCase().includes(q) && !m.family.toLowerCase().includes(q)) return false;
        return true;
      });

      indexBodyEl.innerHTML = list.map((m) => {
        const isOwned = ownedSet.has(m.id);
        const isLogged = isOwned || seenMuts.has(m.id);
        const stamp = isOwned ? `<span class="index-stamp is-active">LV.${lastGetLevelFn(m.id) || 1}</span>` : `<span class="index-stamp ${isLogged ? 'is-logged' : ''}">${isLogged ? 'LOGGED' : 'UNSEEN'}</span>`;
        return `
          <div class="index-row-card ${indexSelectedMutId === m.id ? 'is-active' : ''}" data-mut-id="${m.id}" style="--card-col:${m.color}">
            <div class="index-row-top">
              <span class="index-row-name">${m.name} <span class="family-pill" style="--fam-col:${m.color}">${m.family}</span></span>
              ${stamp}
            </div>
            <div class="index-row-desc">${m.desc}</div>
          </div>
        `;
      }).join('');

      indexBodyEl.querySelectorAll('[data-mut-id]').forEach((el) => {
        el.addEventListener('click', () => {
          indexSelectedMutId = el.dataset.mutId;
          renderIndex();
        });
      });

      if (indexSelectedMutId && MUTATION_BY_ID[indexSelectedMutId] && indexDetailEl) {
        const m = MUTATION_BY_ID[indexSelectedMutId];
        const rows = getMutationLevelBreakdown(m).map((r) => `<div class="build-lv-row is-active"><span class="build-lv-tag">LV.${r.level}</span>${r.text.replace(/^LV\.\d+:\s*/i, '')}</div>`).join('');
        const pairs = FAMILY_ORDER.filter((f) => f !== m.family).map((otherF) => findDuoForFamilies(m.family, otherF)).filter(Boolean);
        indexDetailEl.innerHTML = `
          <div class="index-row-top"><span class="index-row-name" style="color:${m.color}">${m.name} // ${m.family}</span><span class="rarity-pill rarity-${m.rarity}">${m.rarity}</span></div>
          ${rows}
          <div class="index-pairs-row">${pairs.map((s) => `<button class="index-pair-pill" type="button" data-jump-syn="${s.id}">+${s.familyPair.find((x) => x !== m.family)} -> ${s.name}</button>`).join('')}</div>
        `;
        indexDetailEl.classList.remove('hidden');
        indexDetailEl.querySelectorAll('[data-jump-syn]').forEach((p) => {
          p.addEventListener('click', () => {
            indexTab = 'syns';
            indexHighlightSynId = p.dataset.jumpSyn;
            renderIndex();
          });
        });
      }
      return;
    }

    if (indexTab === 'syns') {
      const entries = SYNERGY_ORDER.map((id) => {
        const s = SYNERGIES[id];
        const isActive = activeSynSet.has(id);
        const isAway = !isActive && pendingFam && s.familyPair.includes(pendingFam);
        const isLogged = isActive || seenSyns.has(id);
        const rank = isActive ? 0 : (isAway ? 1 : 2);
        return { s, isActive, isAway, isLogged, rank };
      }).sort((a, b) => a.rank - b.rank);

      indexBodyEl.innerHTML = entries.map(({ s, isActive, isAway, isLogged }) => {
        const stamp = isActive
          ? '<span class="index-stamp is-active">ACTIVE</span>'
          : (isAway ? '<span class="index-stamp is-away">1 AWAY</span>' : `<span class="index-stamp ${isLogged ? 'is-logged' : ''}">${isLogged ? 'LOGGED' : 'UNSEEN'}</span>`);
        return `
          <div class="index-row-card ${indexHighlightSynId === s.id || isActive ? 'is-active' : ''}" style="--card-col:${s.color}">
            <div class="index-row-top">
              <span class="index-row-name">[${s.familyPair[0]}] + [${s.familyPair[1]}] &rarr; ${s.name}</span>
              ${stamp}
            </div>
            <div class="index-row-desc"><strong>${s.trigger}:</strong> ${s.desc}</div>
          </div>
        `;
      }).join('');
      return;
    }

    // Tab 4: FAMILIES & GLOSSARY
    const famHtml = FAMILY_ORDER.map((f) => {
      const def = FAMILIES[f];
      return `
        <div class="index-row-card" style="--card-col:${def.color}">
          <div class="index-row-top"><span class="index-row-name" style="color:${def.color}">${def.name}</span><span class="index-stamp">SET BONUS</span></div>
          <div class="index-row-desc">${def.res2Desc}<br/>${def.res4Desc}</div>
        </div>
      `;
    }).join('');
    const glossary = [
      ['PARRY CHAIN x3 SHIELD BREAK', 'Reaching x3+ Parry Chain lets your bullet shatter Aegis & Bulwark shields on contact.'],
      ['GILDED GUARD', 'Single-use golden barrier that absorbs 1 hit without losing HP.'],
      ['VAULT DOOR', 'Crimson exit doorway: harder wave, 2x Ink Shards, and guaranteed Synergy/Upgrade Draft.'],
      ['WALL-WARP SLIT', 'Cyan portal slit on arena walls that teleports bullets & beams to the opposite slit.'],
      ['CRUCIBLE EXPOSED', 'After Crucible fires its shockwave ring, its core opens for 1.25s—hit it then for a kill.'],
      ['PAIRWISE DUOS', 'Pick 1+2 forms Combo #1, Pick 3+4 forms Combo #2, Pick 5+6 forms Combo #3.'],
    ].map(([k, v]) => `
      <div class="index-row-card" style="--card-col:var(--ink-gold)">
        <div class="index-row-top"><span class="index-row-name">${k}</span></div>
        <div class="index-row-desc">${v}</div>
      </div>
    `).join('');
    indexBodyEl.innerHTML = famHtml + `<div class="build-section-label">COMBAT GLOSSARY</div>` + glossary;
  }

  function openIndex(defaultTab = null) {
    if (indexOpen) return;
    indexOpen = true;
    indexTab = defaultTab || (titleOpen ? 'muts' : 'run');
    indexHighlightSynId = null;
    renderIndex();
    modalIndex?.classList.remove('hidden');
    if (!titleOpen && !draftOpen && !pauseOpen) callbacks.onPauseChange?.(true);
  }

  function closeIndex() {
    if (!indexOpen) return;
    indexOpen = false;
    modalIndex?.classList.add('hidden');
    if (!titleOpen && !draftOpen && !pauseOpen) callbacks.onPauseChange?.(false);
  }

  indexTabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      indexTab = btn.dataset.tab || 'muts';
      indexHighlightSynId = null;
      renderIndex();
    });
  });
  indexSearchEl?.addEventListener('input', () => {
    indexSearchQuery = indexSearchEl.value || '';
    renderIndex();
  });
  indexCloseBtn?.addEventListener('click', closeIndex);
  titleIndexBtn?.addEventListener('click', () => openIndex('muts'));
  draftIndexBtn?.addEventListener('click', () => openIndex('run'));
  pauseIndexBtn?.addEventListener('click', () => openIndex('run'));

  function renderBuildModal() {
    if (!buildModalList) return;
    const ownedIdsArr = lastOwnedBuild.map((m) => m.id);
    const { active: resList } = getActiveResonances(ownedIdsArr, MUTATION_BY_ID);
    const resHtml = resList.length > 0
      ? `<div class="build-section-label">FAMILY RESONANCES</div>` +
        resList.map((r) => `
          <div class="build-mut-card" style="--mut-accent:${r.color}">
            <div class="build-mut-head">
              <span class="build-mut-name">${r.name}</span>
              <span class="build-mut-lv">${r.count}/4 SET</span>
            </div>
            <div class="build-lv-row is-active">${r.desc}</div>
          </div>
        `).join('')
      : '';

    const synHtml = lastSynergiesBuild.length > 0
      ? `<div class="build-section-label">ACTIVE DUO SYNERGIES</div>` +
        lastSynergiesBuild.map((s) => `
          <div class="build-mut-card" style="--mut-accent:var(--ink-gold)">
            <div class="build-mut-head">
              <span class="build-mut-name">&#9889; ${s.name}</span>
              <span class="build-mut-lv">SYNERGY</span>
            </div>
            <div class="build-lv-row is-active">${s.desc}</div>
          </div>
        `).join('')
      : '';

    const ownedSet = new Set(lastOwnedBuild.map((m) => m.id));
    const ownedHtml = lastOwnedBuild.length > 0
      ? `<div class="build-section-label">EQUIPPED MUTATIONS (${lastOwnedBuild.length})</div>` +
        lastOwnedBuild.map((m) => {
          const lv = lastGetLevelFn(m.id) || 1;
          const rows = getMutationLevelBreakdown(m).map((r) => `
            <div class="build-lv-row ${r.level <= lv ? 'is-active' : ''}">
              <span class="build-lv-tag">LV.${r.level}</span>${r.text.replace(/^LV\.\d+:\s*/i, '')}
            </div>
          `).join('');
          return `
            <div class="build-mut-card" style="--mut-accent:${m.color}">
              <div class="build-mut-head">
                <span class="build-mut-name">${m.name} <span class="family-pill" style="--fam-color:${m.color}">${m.family || ''}</span></span>
                <span class="build-mut-lv">LV.${lv} / 3</span>
              </div>
              <div class="build-lv-rows">${rows}</div>
            </div>
          `;
        }).join('')
      : `<div class="build-section-label">EQUIPPED MUTATIONS (0)</div><div class="mut-empty">CLEAR ROOMS TO DRAFT MUTATIONS</div>`;

    const unowned = MUTATIONS.filter((m) => !ownedSet.has(m.id));
    const codexHtml = unowned.length > 0
      ? `<div class="build-section-label">LEVEL CODEX (${unowned.length} UNLOCKED IN POOL)</div>` +
        unowned.map((m) => {
          const rows = getMutationLevelBreakdown(m).map((r) => `
            <div class="build-lv-row">
              <span class="build-lv-tag">LV.${r.level}</span>${r.text.replace(/^LV\.\d+:\s*/i, '')}
            </div>
          `).join('');
          return `
            <div class="build-mut-card" style="--mut-accent:${m.color};opacity:0.78">
              <div class="build-mut-head">
                <span class="build-mut-name">${m.name}</span>
                <span class="build-mut-lv">${m.rarity}</span>
              </div>
              <div class="build-lv-rows">${rows}</div>
            </div>
          `;
        }).join('')
      : '';

    buildModalList.innerHTML = resHtml + synHtml + ownedHtml + codexHtml;
  }

  function openBuildModal() {
    if (draftOpen || pauseOpen || buildOpen) return;
    buildOpen = true;
    renderBuildModal();
    modalBuild?.classList.remove('hidden');
    callbacks.onPauseChange?.(true);
  }

  function closeBuildModal() {
    if (!buildOpen) return;
    buildOpen = false;
    modalBuild?.classList.add('hidden');
    callbacks.onPauseChange?.(false);
  }

  mobileBuildBtn?.addEventListener('click', openBuildModal);
  desktopBuildBtn?.addEventListener('click', openBuildModal);
  buildCloseBtn?.addEventListener('click', closeBuildModal);
  modalBuild?.addEventListener('click', (e) => {
    if (e.target === modalBuild) closeBuildModal();
  });

  const altarCanvasCtrl = createAltarCanvasController(altarCanvasEl, {
    onSelect: () => renderChiselTray(),
  });

  function bindAltarManager(mgr) {
    altarMgrRef = mgr;
    altarCanvasCtrl.bindAltarManager(mgr);
    syncAltarHud();
  }

  function syncAltarHud() {
    if (!altarMgrRef) return;
    const st = altarMgrRef.getAltarState();
    if (titleCrownShardsEl) titleCrownShardsEl.textContent = `◆${st.crownShards}`;
    if (altarShardsValEl) altarShardsValEl.textContent = `◆ ${st.crownShards}`;
  }

  function renderChiselTray() {
    if (!altarMgrRef) return;
    syncAltarHud();
    const id = altarCanvasCtrl.getSelected() || ALTAR_ORDER[0];
    const def = ALTAR_UPGRADES[id];
    if (!def) return;
    const rank = altarMgrRef.getRank(id);
    const unlockable = altarMgrRef.isUnlockable(id);
    const isMax = rank >= def.maxRank;
    const nextCost = altarMgrRef.getNextCost(id);
    const canBuy = altarMgrRef.canAfford(id);
    const roman = ['UNCARVED', 'RANK I', 'RANK II', 'RANK III'][rank] || `RANK ${rank}`;
    const secName = ALTAR_SECTORS[def.sector]?.name || def.tag;

    if (chiselSectorTagEl) {
      chiselSectorTagEl.textContent = `${secName} · ${def.tag}`;
      chiselSectorTagEl.style.color = def.color;
    }
    if (chiselRankTallyEl) chiselRankTallyEl.textContent = `${roman} / ${def.maxRank}`;
    if (chiselNameEl) {
      chiselNameEl.textContent = def.name;
      chiselNameEl.style.color = def.color;
    }
    if (chiselDescEl) chiselDescEl.textContent = def.desc(Math.max(1, rank));
    if (chiselCarveBtn) {
      if (isMax) {
        chiselCarveBtn.textContent = 'MAXED';
        chiselCarveBtn.disabled = true;
      } else if (!unlockable) {
        chiselCarveBtn.textContent = 'ADJACENT REQ';
        chiselCarveBtn.disabled = true;
      } else {
        chiselCarveBtn.textContent = `CARVE ◆ ${nextCost}`;
        chiselCarveBtn.disabled = !canBuy;
      }
    }
  }

  chiselCarveBtn?.addEventListener('click', () => {
    if (!altarMgrRef) return;
    const id = altarCanvasCtrl.getSelected();
    const res = altarMgrRef.buyUpgrade(id);
    if (res.ok) {
      altarCanvasCtrl.triggerCarveJuice(id);
      callbacks.onAltarBuy?.(res);
      renderChiselTray();
    }
  });

  altarZoomResetBtn?.addEventListener('click', () => altarCanvasCtrl.resetView());

  const altarBorrowBtn = document.getElementById('altar-borrow-btn');
  const vicTagEl = document.getElementById('vic-tag');
  const vicTitleEl = document.getElementById('vic-title');
  const vicPulseLineEl = document.getElementById('vic-pulse-line');

  altarBorrowBtn?.addEventListener('click', () => {
    if (!altarMgrRef) return;
    altarMgrRef.setEnabled(!altarMgrRef.isEnabled());
    syncBorrowBtn();
  });

  function syncBorrowBtn() {
    if (!altarBorrowBtn || !altarMgrRef) return;
    const on = altarMgrRef.isEnabled();
    altarBorrowBtn.textContent = on ? 'BORROW: ON' : 'BORROW: OFF';
    altarBorrowBtn.style.color = on ? '' : '#38BDF8';
    altarBorrowBtn.style.borderColor = on ? '' : '#38BDF8';
  }

  function setVictoryOutcome(isTrueClear = false) {
    if (isTrueClear) {
      if (vicTagEl) vicTagEl.textContent = 'UNBORROWED CLIMB';
      if (vicTitleEl) vicTitleEl.textContent = 'BOTH OUT';
      if (vicPulseLineEl) vicPulseLineEl.textContent = 'the hands grip the lip and climb beside you.';
    } else {
      if (vicTagEl) vicTagEl.textContent = 'CLIMB COMPLETE';
      if (vicTitleEl) vicTitleEl.textContent = 'CROWN CLAIMED';
      if (vicPulseLineEl) vicPulseLineEl.textContent = 'you made it. i can rest now.';
    }
  }

  function openAltar() {
    altarOpen = true;
    syncBorrowBtn();
    renderChiselTray();
    modalAltar?.classList.remove('hidden');
    altarCanvasCtrl.start();
  }

  function closeAltar() {
    altarOpen = false;
    altarCanvasCtrl.stop();
    modalAltar?.classList.add('hidden');
  }

  titleAltarBtn?.addEventListener('click', openAltar);
  altarCloseBtn?.addEventListener('click', closeAltar);
  modalAltar?.addEventListener('click', (e) => {
    if (e.target === modalAltar) closeAltar();
  });
  altarResetBtn?.addEventListener('click', () => {
    if (!altarMgrRef) return;
    altarMgrRef.refundTree();
    altarCanvasCtrl.setSelected('vitality');
    callbacks.onAltarBuy?.({ ok: true });
    renderChiselTray();
  });

  function updateShardsHud(count = 0) {
    const safe = Math.floor(Number(count) || 0);
    const isDebt = safe < 0;
    if (desktopShardsEl) {
      desktopShardsEl.textContent = isDebt ? `-${Math.abs(safe)} ◆ DEBT` : `◆ ${safe}`;
      desktopShardsEl.style.color = isDebt ? 'var(--ink-crimson)' : '';
    }
    if (mobileShardsEl) {
      mobileShardsEl.textContent = isDebt ? `-${Math.abs(safe)}◆` : `◆${safe}`;
      mobileShardsEl.style.color = isDebt ? 'var(--ink-crimson)' : '';
    }
  }

  function updateGuardHud(count = 0) {
    const has = (Number(count) || 0) > 0;
    desktopGuardBadgeEl?.classList.toggle('hidden', !has);
    mobileGuardBadgeEl?.classList.toggle('hidden', !has);
  }

  function setCrownShardsEarned(earned = 0, total = 0) {
    const text = `+${earned} (◆ ${total})`;
    if (goCrownShardsEl) goCrownShardsEl.textContent = text;
    if (vicCrownShardsEl) vicCrownShardsEl.textContent = text;
    syncAltarHud();
  }

  function syncPatchNewBadge() {
    let seen = '';
    try {
      seen = localStorage.getItem(SEEN_PATCH_KEY) || '';
    } catch {
      seen = '';
    }
    const isUnseen = seen !== CURRENT_VERSION;
    if (titlePatchNew) titlePatchNew.classList.toggle('hidden', !isUnseen);
    if (titlePatchNewBtn) titlePatchNewBtn.classList.toggle('hidden', !isUnseen);
  }
  syncPatchNewBadge();

  function renderPatchNotes() {
    if (!patchNotesList) return;
    patchNotesList.innerHTML = PATCH_NOTES.map((entry, idx) => {
      const isLatest = idx === 0;
      const bullets = (entry.changes || []).map((c) => `<li>${c}</li>`).join('');
      return `
        <div class="patch-entry ${isLatest ? 'is-latest' : ''}">
          <div class="patch-entry-head">
            <span class="patch-ver">${entry.version}${isLatest ? ' <span class="patch-latest-pill">LATEST</span>' : ''}</span>
            <span class="patch-tag">${entry.tag}</span>
          </div>
          <div class="patch-title">${entry.title}</div>
          <ul class="patch-bullets">${bullets}</ul>
        </div>
      `;
    }).join('');
  }

  function openPatchNotes() {
    patchNotesOpen = true;
    renderPatchNotes();
    try {
      localStorage.setItem(SEEN_PATCH_KEY, CURRENT_VERSION);
    } catch { /* guard */ }
    syncPatchNewBadge();
    modalPatchNotes?.classList.remove('hidden');
  }

  function closePatchNotes() {
    patchNotesOpen = false;
    modalPatchNotes?.classList.add('hidden');
  }

  // Auto-detect touch vs PC for Title Controls hint
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (titleControlsHint) {
    titleControlsHint.textContent = isTouchDevice
      ? 'MOBILE: LEFT MOVE · RIGHT DRAG AIM · TAP PARRY · FLICK DASH · HOLD YANK'
      : 'PC: WASD · HOLD SPACE AIM · TAP SPACE PARRY · CTRL/O DASH · SHIFT YANK';
  }

  function syncOptionsUI() {
    if (optRallyBtn) {
      optRallyBtn.textContent = settings.rallyAssist ? 'ON' : 'OFF';
      optRallyBtn.classList.toggle('is-on', settings.rallyAssist);
    }
    if (optAudioBtn) {
      optAudioBtn.textContent = settings.audioMuted ? 'OFF' : 'ON';
      optAudioBtn.classList.toggle('is-on', !settings.audioMuted);
    }
    if (optMusicBtn) {
      optMusicBtn.textContent = settings.musicEnabled ? 'ON' : 'OFF';
      optMusicBtn.classList.toggle('is-on', settings.musicEnabled);
    }
    if (optHapticsBtn) {
      optHapticsBtn.textContent = settings.haptics ? 'ON' : 'OFF';
      optHapticsBtn.classList.toggle('is-on', settings.haptics);
    }
    renderPaletteControls();
  }

  function isPaletteUnlocked(id) {
    if (id === 'obsidian') return true;
    if (!unlockMgrRef?.isPaletteUnlocked) return false;
    return unlockMgrRef.isPaletteUnlocked(id);
  }

  function setSelectedPalette(id) {
    if (!PALETTES[id]) return;
    selectedPaletteId = id;
    try {
      localStorage.setItem(STORAGE_KEYS.selectedPalette, id);
    } catch { /* guard */ }
    applyPaletteToDocument(id);
    renderPaletteControls();
    callbacks.onPaletteChange?.(id);
  }

  function renderPaletteControls() {
    if (!isPaletteUnlocked(selectedPaletteId)) {
      selectedPaletteId = 'obsidian';
      applyPaletteToDocument('obsidian');
    }
    const activeDef = getPaletteDef(selectedPaletteId);
    if (pausePaletteHint) {
      pausePaletteHint.textContent = `${activeDef.name} · ${activeDef.unlockText}`;
    }
    if (!pausePaletteStrip) return;
    pausePaletteStrip.innerHTML = PALETTE_ORDER.map((id) => {
      const p = PALETTES[id];
      const unlocked = isPaletteUnlocked(id);
      const selected = id === selectedPaletteId;
      const swatches = p.swatch.map((c) => `<span class="palette-swatch" style="background:${c}"></span>`).join('');
      return `
        <button type="button"
          class="palette-tab ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}"
          data-palette-id="${id}"
          title="${unlocked ? p.name : 'LOCKED: ' + p.unlockText}">
          <span class="palette-swatches">${swatches}</span>
          <span>${p.shortName}</span>
        </button>
      `;
    }).join('');

    pausePaletteStrip.querySelectorAll('.palette-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-palette-id');
        if (!isPaletteUnlocked(pid)) {
          if (pausePaletteHint) pausePaletteHint.textContent = `LOCKED — ${PALETTES[pid].unlockText}`;
          return;
        }
        setSelectedPalette(pid);
      });
    });
  }

  function setRallyAssist(val) {
    settings.rallyAssist = !!val;
    saveBool(STORAGE_KEYS.rallyAssist, settings.rallyAssist);
    syncOptionsUI();
  }

  function setAudioMuted(val) {
    settings.audioMuted = !!val;
    saveBool(STORAGE_KEYS.audioMuted, settings.audioMuted);
    syncOptionsUI();
    callbacks.onAudioChange?.(settings.audioMuted);
  }

  function setMusicEnabled(val) {
    settings.musicEnabled = !!val;
    saveBool(STORAGE_KEYS.musicEnabled, settings.musicEnabled);
    syncOptionsUI();
    callbacks.onMusicChange?.(settings.musicEnabled);
  }

  function setHaptics(val) {
    settings.haptics = !!val;
    saveBool(STORAGE_KEYS.haptics, settings.haptics);
    syncOptionsUI();
    callbacks.onHapticsChange?.(settings.haptics);
  }

  optRallyBtn?.addEventListener('click', () => setRallyAssist(!settings.rallyAssist));
  optAudioBtn?.addEventListener('click', () => setAudioMuted(!settings.audioMuted));
  optMusicBtn?.addEventListener('click', () => setMusicEnabled(!settings.musicEnabled));
  optHapticsBtn?.addEventListener('click', () => setHaptics(!settings.haptics));
  pauseResumeBtn?.addEventListener('click', () => closePause());
  pauseRestartBtn?.addEventListener('click', () => {
    closePause();
    callbacks.onRestart?.();
  });
  pauseTitleBtn?.addEventListener('click', () => {
    closePause();
    callbacks.onReturnToTitle?.();
  });
  goTitleBtn?.addEventListener('click', () => callbacks.onReturnToTitle?.());
  vicTitleBtn?.addEventListener('click', () => callbacks.onReturnToTitle?.());
  overdriveBtn?.addEventListener('click', () => callbacks.onEnterOverdrive?.());

  titlePlayBtn?.addEventListener('click', () => callbacks.onStartRun?.(false));
  titleDailyBtn?.addEventListener('click', () => callbacks.onStartRun?.(true));
  titleDecreesBtn?.addEventListener('click', () => openDecrees());
  titleRecordsBtn?.addEventListener('click', () => openRecords());
  titleOptionsBtn?.addEventListener('click', () => openPause());
  titlePatchBtn?.addEventListener('click', () => openPatchNotes());
  titlePatchNotesBtn?.addEventListener('click', () => openPatchNotes());
  patchNotesCloseBtn?.addEventListener('click', () => closePatchNotes());
  modalPatchNotes?.addEventListener('click', (e) => {
    if (e.target === modalPatchNotes) closePatchNotes();
  });
  recordsCloseBtn?.addEventListener('click', () => closeRecords());
  decreesCloseBtn?.addEventListener('click', () => closeDecrees());
  decreesClearBtn?.addEventListener('click', () => clearDecrees());

  function isCrownUnlocked(id) {
    if (!unlockMgrRef) return id === 'iron';
    return unlockMgrRef.isCrownUnlocked(id);
  }

  function isDecreeUnlocked(id) {
    if (!unlockMgrRef) return false;
    return unlockMgrRef.isDecreeUnlocked(id);
  }

  function renderCrownAndDecreeControls() {
    if (!isCrownUnlocked(selectedCrownId)) selectedCrownId = 'iron';
    const crown = getCrownDef(selectedCrownId);

    if (titleCrownStrip) {
      titleCrownStrip.innerHTML = CROWN_ORDER.map((id) => {
        const c = CROWNS[id];
        const unlocked = isCrownUnlocked(id);
        const selected = id === selectedCrownId;
        return `
          <button type="button"
            class="crown-card-btn ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}"
            data-crown="${id}"
            style="--crown-color:${c.color}"
            title="${unlocked ? c.name : 'LOCKED: ' + c.unlockText}">
            <span class="crown-dot"></span>
            <span>${c.shortName}</span>
          </button>
        `;
      }).join('');

      titleCrownStrip.querySelectorAll('.crown-card-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cid = btn.getAttribute('data-crown');
          if (!isCrownUnlocked(cid)) {
            if (titleCrownDesc) titleCrownDesc.textContent = `LOCKED — ${CROWNS[cid].unlockText}`;
            return;
          }
          setSelectedCrown(cid);
        });
      });
    }

    if (titleCrownDesc) {
      titleCrownDesc.textContent = crown.desc;
    }

    const mult = computeRunScoreMultiplier(selectedCrownId, activeDecrees, CROWNS);
    if (titleMultPill) {
      titleMultPill.textContent = `MULT ${mult.toFixed(2)}x`;
    }
    if (titleDecreesBtn) {
      titleDecreesBtn.textContent = `DECREES [${activeDecrees.length}/5]`;
    }

    if (decreesListEl) {
      decreesListEl.innerHTML = DECREE_ORDER.map((id) => {
        const d = DECREES[id];
        const unlocked = isDecreeUnlocked(id);
        const active = activeDecrees.includes(id);
        return `
          <button type="button"
            class="decree-item ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}"
            data-decree="${id}">
            <div class="decree-info">
              <div class="decree-name" style="color:${unlocked ? d.color : '#6B748B'}">${d.name}</div>
              <div class="decree-desc">${unlocked ? d.desc : 'LOCKED: ' + d.unlockText}</div>
            </div>
            <span class="decree-state-pill">${unlocked ? (active ? '+0.25x ON' : 'OFF') : 'LOCKED'}</span>
          </button>
        `;
      }).join('');

      decreesListEl.querySelectorAll('.decree-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const did = btn.getAttribute('data-decree');
          if (!isDecreeUnlocked(did)) return;
          toggleDecree(did);
        });
      });
    }
  }

  function setSelectedCrown(id) {
    if (!CROWNS[id]) return false;
    selectedCrownId = id;
    try {
      localStorage.setItem(STORAGE_KEYS.selectedCrown, id);
    } catch {
      // Ignore
    }
    renderCrownAndDecreeControls();
    return true;
  }

  function toggleDecree(id) {
    if (!DECREES[id]) return;
    if (activeDecrees.includes(id)) {
      activeDecrees = activeDecrees.filter((d) => d !== id);
    } else {
      activeDecrees = [...activeDecrees, id];
    }
    renderCrownAndDecreeControls();
  }

  function clearDecrees() {
    activeDecrees = [];
    renderCrownAndDecreeControls();
  }

  function openDecrees() {
    decreesOpen = true;
    renderCrownAndDecreeControls();
    decreesOverlay?.classList.remove('hidden');
  }

  function closeDecrees() {
    decreesOpen = false;
    decreesOverlay?.classList.add('hidden');
  }

  function bindUnlockManager(mgr) {
    unlockMgrRef = mgr;
    renderCrownAndDecreeControls();
  }

  function updateCrownDecreeHud(crownId, decreesArr, isDaily) {
    const c = getCrownDef(crownId);
    const mult = computeRunScoreMultiplier(crownId, decreesArr, CROWNS);
    if (desktopCrownTag) {
      desktopCrownTag.textContent = `${c.name} // ${mult.toFixed(2)}x`;
      desktopCrownTag.style.color = c.color;
    }
    if (desktopDecreesTag) {
      if (isDaily) desktopDecreesTag.textContent = 'DAILY LOCKED (IRON / 0 DECREES)';
      else if (decreesArr.length === 0) desktopDecreesTag.textContent = '0 DECREES ACTIVE';
      else desktopDecreesTag.textContent = decreesArr.map((id) => DECREES[id]?.shortName || id.toUpperCase()).join(' · ');
    }
  }

  function updateRerollsHud(count) {
    if (desktopRerollsEl) desktopRerollsEl.innerHTML = `&#8635; ${count}`;
    if (draftRerollBtn) {
      draftRerollBtn.disabled = count <= 0;
      draftRerollBtn.innerHTML = `&#8635; REROLL [${count}] <span class="reroll-hotkey">[R]</span>`;
    }
  }

  function showSynergyToast(name) {
    if (!synergyToastEl || !synergyToastNameEl) return;
    synergyToastNameEl.textContent = name;
    synergyToastEl.classList.remove('hidden');
    gsap.killTweensOf(synergyToastEl);
    gsap.fromTo(
      synergyToastEl,
      { opacity: 0, y: -18, scale: 0.9 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.28,
        ease: 'back.out(1.7)',
        onComplete: () => {
          gsap.to(synergyToastEl, {
            opacity: 0,
            y: -12,
            delay: 2.3,
            duration: 0.3,
            onComplete: () => synergyToastEl.classList.add('hidden'),
          });
        },
      }
    );
  }

  function showBannerToast(text) {
    if (!flawlessToastEl) return;
    flawlessToastEl.textContent = text;
    flawlessToastEl.classList.remove('hidden');
    gsap.killTweensOf(flawlessToastEl);
    gsap.fromTo(
      flawlessToastEl,
      { opacity: 0, y: -8 },
      {
        opacity: 1,
        y: 0,
        duration: 0.2,
        onComplete: () => {
          gsap.to(flawlessToastEl, {
            opacity: 0,
            y: -6,
            duration: 0.3,
            delay: 1.0,
            onComplete: () => flawlessToastEl.classList.add('hidden'),
          });
        },
      }
    );
  }

  function showUnlockToast(label) {
    if (!unlockToastEl || !unlockToastNameEl) return;
    unlockToastNameEl.textContent = label;
    unlockToastEl.classList.remove('hidden');
    gsap.killTweensOf(unlockToastEl);
    gsap.fromTo(
      unlockToastEl,
      { opacity: 0, y: -16, scale: 0.92 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.25,
        ease: 'back.out(1.6)',
        onComplete: () => {
          gsap.to(unlockToastEl, {
            opacity: 0,
            y: -12,
            delay: 2.1,
            duration: 0.3,
            onComplete: () => unlockToastEl.classList.add('hidden'),
          });
        },
      }
    );
  }

  syncOptionsUI();

  function showTitle() {
    titleOpen = true;
    titleOverlay?.classList.remove('hidden');
    gsap.fromTo(titleOverlay, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' });
    setCombatHudVisible(false);
  }

  function hideTitle(onComplete) {
    if (!titleOpen) {
      onComplete?.();
      return;
    }
    titleOpen = false;
    gsap.to(titleOverlay, {
      opacity: 0,
      y: -16,
      duration: 0.24,
      ease: 'power2.in',
      onComplete: () => {
        titleOverlay?.classList.add('hidden');
        setCombatHudVisible(true);
        onComplete?.();
      },
    });
  }

  function setCombatHudVisible(visible) {
    mobileHudEl?.classList.toggle('hidden', !visible);
    if (!visible) bossHudEl?.classList.add('hidden');
  }

  function setRecordsTab(tab) {
    const isDossier = tab === 'dossier';
    tabRunRecordsBtn?.classList.toggle('active', !isDossier);
    tabEnemyDossierBtn?.classList.toggle('active', isDossier);
    tabRunRecordsBtn?.setAttribute('aria-selected', String(!isDossier));
    tabEnemyDossierBtn?.setAttribute('aria-selected', String(isDossier));
    recordsPanelRuns?.classList.toggle('hidden', isDossier);
    recordsPanelDossier?.classList.toggle('hidden', !isDossier);
  }

  tabRunRecordsBtn?.addEventListener('click', () => setRecordsTab('runs'));
  tabEnemyDossierBtn?.addEventListener('click', () => setRecordsTab('dossier'));

  function renderDossier(dossier = {}) {
    if (!recordsPanelDossier) return;
    recordsPanelDossier.innerHTML = DOSSIER_ORDER.map((key) => {
      const def = DOSSIER_ENTRIES[key];
      const st = dossier[key] || { kills: 0, deaths: 0, encountered: false };
      const seen = !!(st.encountered || st.kills > 0 || st.deaths > 0);
      return `
        <div class="dossier-card ${seen ? '' : 'redacted'}">
          <div class="dossier-icon">${def.iconSvg}</div>
          <div class="dossier-body">
            <div class="dossier-head">
              <span class="dossier-name" style="color:${seen ? def.color : 'var(--ink-muted)'}">${seen ? def.name : 'UNKNOWN THREAT'}</span>
              <span class="dossier-tag">${def.tag}</span>
            </div>
            <div class="dossier-stats">KILLS: ${st.kills} · FATALITIES: ${st.deaths}</div>
            <div class="dossier-note">${seen ? def.counterplay : 'DATA REDACTED // ENCOUNTER IN COMBAT'}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  function openRecords() {
    recordsOpen = true;
    setRecordsTab('runs');
    recordsOverlay?.classList.remove('hidden');
  }

  function closeRecords() {
    recordsOpen = false;
    recordsOverlay?.classList.add('hidden');
  }

  function syncRecords(records) {
    if (titleDailyMeta) {
      titleDailyMeta.textContent = `${records.daily.dateKey} · BEST ${records.daily.bestScore}`;
    }
    if (sidebarBestScoreEl) sidebarBestScoreEl.textContent = String(records.bestScore);
    if (sidebarBestRoomEl) sidebarBestRoomEl.textContent = String(records.bestRoom);
    if (sidebarDailyBestEl) sidebarDailyBestEl.textContent = String(records.daily.bestScore);

    if (recScoreEl) recScoreEl.textContent = String(records.bestScore);
    if (recRoomEl) recRoomEl.textContent = String(records.bestRoom);
    if (recChainEl) recChainEl.textContent = `x${records.bestParryChain}`;
    if (recBossTimeEl) {
      recBossTimeEl.textContent = records.fastestBossClearSec !== null
        ? `${records.fastestBossClearSec.toFixed(1)}s`
        : '--';
    }
    if (recRunsEl) recRunsEl.textContent = `${records.totalRuns} / ${records.bossClears}`;
    if (recDailyEl) recDailyEl.textContent = `${records.daily.bestScore} (${records.daily.dateKey})`;
    renderDossier(records.dossier);
  }

  function setDailyModeBadge(isDaily) {
    desktopDailyBadge?.classList.toggle('hidden', !isDaily);
    mobileDailyBadge?.classList.toggle('hidden', !isDaily);
  }

  function updateScoreHud(score, mult, pop = false) {
    if (desktopScoreEl) desktopScoreEl.textContent = String(score).padStart(5, '0');
    if (mobileScoreEl) mobileScoreEl.textContent = String(score);
    if (desktopMultEl) desktopMultEl.textContent = `${mult.toFixed(2)}x`;
    if (pop && desktopScoreEl) {
      gsap.fromTo(desktopScoreEl, { scale: 1.18 }, { scale: 1, duration: 0.18, ease: 'power2.out' });
    }
  }

  let lastUiStyleRank = '';
  function updateStyleHud(snap) {
    if (!snap) return;
    const rankCls = `hud-style-badge rank-${snap.rank}`;
    if (hudStyleRankEl && hudStyleRankEl.textContent !== snap.rank) {
      hudStyleRankEl.textContent = snap.rank;
    }
    if (hudStyleFillEl) {
      const pct = Math.max(0, Math.min(100, Math.round((snap.progress01 || 0) * 100)));
      hudStyleFillEl.style.width = `${pct}%`;
    }
    if (hudStyleBadgeEl) {
      const rankedUp = snap.rank !== lastUiStyleRank && snap.rankedUp;
      hudStyleBadgeEl.className = rankedUp ? `${rankCls} style-pop` : rankCls;
      if (rankedUp) {
        setTimeout(() => {
          hudStyleBadgeEl?.classList.remove('style-pop');
        }, 160);
      }
    }
    if (desktopStyleBadgeEl) {
      desktopStyleBadgeEl.textContent = snap.rank;
      desktopStyleBadgeEl.className = rankCls;
    }
    lastUiStyleRank = snap.rank;
  }

  function setPeakStyle(peakRank = 'C') {
    if (gameoverPeakStyleEl) gameoverPeakStyleEl.textContent = peakRank;
    if (victoryPeakStyleEl) victoryPeakStyleEl.textContent = peakRank;
  }

  function showFlawlessToast(bonus) {
    if (!flawlessToastEl) return;
    flawlessToastEl.textContent = `FLAWLESS +${bonus}`;
    flawlessToastEl.classList.remove('hidden');
    gsap.killTweensOf(flawlessToastEl);
    gsap.fromTo(
      flawlessToastEl,
      { opacity: 0, y: 10 },
      {
        opacity: 1,
        y: 0,
        duration: 0.2,
        ease: 'power2.out',
        onComplete: () => {
          gsap.to(flawlessToastEl, {
            opacity: 0,
            y: -10,
            duration: 0.3,
            delay: 0.6,
            onComplete: () => flawlessToastEl.classList.add('hidden'),
          });
        },
      }
    );
  }

  function setNewBestBadges(prefix, newBests) {
    const scoreBadge = document.getElementById(`${prefix}-nb-score`);
    const roomBadge = document.getElementById(`${prefix}-nb-room`);
    const chainBadge = document.getElementById(`${prefix}-nb-chain`);
    const timeBadge = document.getElementById(`${prefix}-nb-time`);
    scoreBadge?.classList.toggle('hidden', !(newBests.score || newBests.dailyScore));
    roomBadge?.classList.toggle('hidden', !newBests.room);
    chainBadge?.classList.toggle('hidden', !newBests.chain);
    timeBadge?.classList.toggle('hidden', !newBests.bossTime);
  }

  function setOverdriveButtonLoop(nextLoop) {
    if (overdriveBtn) {
      overdriveBtn.textContent = `ENTER OVERDRIVE (LOOP ${nextLoop})`;
    }
  }

  function openPause() {
    if (draftOpen || pauseOpen) return;
    pauseOpen = true;
    syncOptionsUI();
    pauseOverlay?.classList.remove('hidden');
    callbacks.onPauseChange?.(true);
  }

  function closePause() {
    if (!pauseOpen) return;
    pauseOpen = false;
    pauseOverlay?.classList.add('hidden');
    callbacks.onPauseChange?.(false);
  }

  function selectIndex(idx) {
    if (!draftOpen || choosing) return;
    const cardData = activeCards[idx];
    if (!cardData) return;
    choosing = true;

    const cardEls = draftCardsEl?.querySelectorAll('.draft-card') || [];
    cardEls.forEach((el, i) => {
      if (i === idx) {
        el.style.borderColor = '#F4F4F0';
        gsap.to(el, { scale: 1.04, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' });
      } else {
        gsap.to(el, { opacity: 0.18, y: 12, duration: 0.22, ease: 'power2.in' });
      }
    });

    setTimeout(() => {
      if (draftOverlay) {
        draftOverlay.classList.add('hidden');
        draftOverlay.style.display = 'none';
        draftOverlay.style.pointerEvents = 'none';
      }
      draftOpen = false;
      choosing = false;
      const cb = onSelectCallback;
      onSelectCallback = null;
      cb?.(cardData);
    }, 320);
  }

  let currentDraftOwnedIds = [];
  let currentDraftRerollCb = null;
  let currentDraftRerolls = 0;

  function renderDraftCards(cards, ownedIds) {
    activeCards = cards;
    if (!draftCardsEl) return;
    draftCardsEl.innerHTML = '';

    cards.forEach((card, idx) => {
      const readySyn = getReadySynergyForCard(card.id, ownedIds);
      const partnerName = readySyn
        ? (FAMILIES[readySyn.partnerFamily]?.short || MUTATION_BY_ID[readySyn.partnerId]?.name || '')
        : '';
      const synTagHtml = readySyn && !card.isUpgrade
        ? `<div class="synergy-ready-tag">&#9889; DUO READY // ${readySyn.synergy.name}</div><div class="synergy-partner-sub">+ ${partnerName}</div>`
        : '';
      const upgradeTagHtml = card.isUpgrade
        ? `<div class="draft-upgrade-tag ${card.offerLevel >= 3 ? 'is-max' : ''}">${card.offerLevel >= 4 ? 'LV.4 // MASTERWORK' : (card.offerLevel >= 3 ? 'MAX // LV.3' : 'UPGRADE // LV.2')}</div>`
        : '';
      const famTag = card.family
        ? `<span class="family-pill" style="--fam-color:${FAMILIES[card.family]?.color || card.color}">${card.family}</span>`
        : '';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `draft-card${readySyn && !card.isUpgrade ? ' synergy-ready' : ''}${card.isUpgrade ? ' is-upgrade' : ''}`;
      btn.setAttribute('data-index', `0${idx + 1}`);
      btn.style.setProperty('--card-accent', card.color);
      btn.innerHTML = `
        <span class="card-key-num">${idx + 1}</span>
        <div class="card-icon">${card.iconSvg}</div>
        <div class="card-body">
          ${upgradeTagHtml}
          ${synTagHtml}
          <div class="card-tags">
            ${famTag}
            <span class="rarity-pill rarity-${card.rarity}">${card.rarity}</span>
            <span class="hook-pill">${card.hookTag}</span>
          </div>
          <div class="card-name" style="color:${card.color}">${card.name}</div>
          <div class="card-desc">${card.desc}</div>
        </div>
      `;
      btn.addEventListener('click', () => selectIndex(idx));
      draftCardsEl.appendChild(btn);
    });

    const cardEls = draftCardsEl.querySelectorAll('.draft-card');
    gsap.fromTo(
      cardEls,
      { y: 34, opacity: 0, scale: 0.92 },
      { y: 0, opacity: 1, scale: 1, duration: 0.32, stagger: 0.07, ease: 'back.out(1.4)' }
    );
  }

  function triggerDraftReroll() {
    if (!draftOpen || choosing || currentDraftRerolls <= 0 || !currentDraftRerollCb) return;
    const res = currentDraftRerollCb(activeCards.map((c) => c.id));
    if (!res) return;
    currentDraftRerolls = res.rerolls;
    updateRerollsHud(currentDraftRerolls);
    renderDraftCards(res.cards, currentDraftOwnedIds);
  }

  draftRerollBtn?.addEventListener('click', triggerDraftReroll);

  function onWindowKeyDown(e) {
    if (e.code === 'Tab' && !recordsOpen && !patchNotesOpen && !altarOpen) {
      e.preventDefault();
      if (indexOpen) closeIndex();
      else openIndex(titleOpen ? 'muts' : 'run');
      return;
    }
    if (indexOpen) {
      if (e.key === 'Escape') closeIndex();
      return;
    }
    if (draftOpen && !choosing) {
      if (e.key === '1') selectIndex(0);
      else if (e.key === '2') selectIndex(1);
      else if (e.key === '3') selectIndex(2);
      else if (e.key === '4' && activeCards.length >= 4) selectIndex(3);
      else if (e.code === 'KeyR') triggerDraftReroll();
      return;
    }
    if (altarOpen && e.key === 'Escape') {
      closeAltar();
      return;
    }
    if (titleOpen && !pauseOpen && !recordsOpen && !patchNotesOpen && !altarOpen && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      callbacks.onStartRun?.(false);
    }
  }

  window.addEventListener('keydown', onWindowKeyDown);

  function openDraft(roomNum, cards, onSelect, options = {}) {
    onSelectCallback = onSelect;
    currentDraftOwnedIds = options.ownedIds || [];
    currentDraftRerolls = options.rerolls ?? 0;
    currentDraftRerollCb = options.onReroll || null;
    draftOpen = true;
    choosing = false;

    const titles = {
      2: 'INITIATION DRAFT',
      4: 'FORGE DRAFT',
      5: 'ELITE VAULT DRAFT',
      6: 'SYNERGY VAULT',
      8: 'SANCTUM DRAFT',
    };
    if (draftSubtitle) draftSubtitle.textContent = `ROOM ${String(roomNum).padStart(2, '0')} CLEARED`;
    if (draftTitle) draftTitle.textContent = titles[roomNum] || 'OVERDRIVE DRAFT';

    updateRerollsHud(currentDraftRerolls);
    renderDraftCards(cards, currentDraftOwnedIds);
    if (draftOverlay) {
      draftOverlay.classList.remove('hidden');
      draftOverlay.style.display = '';
      draftOverlay.style.pointerEvents = '';
    }
  }

  function updatePacingHud(roomNum, loopCount = 1) {
    const draftRooms = getDraftRoomsForLoop(loopCount);
    let text = '';
    let mobileText = '';
    let cls = '';

    if (roomNum === 10 || roomNum === 20) {
      text = loopCount >= 2 ? `ACT II BOSS // R${roomNum === 20 ? 20 : loopCount * 10}` : 'BOSS // ROOM 10';
      mobileText = 'BOSS';
      cls = 'is-boss';
    } else if (draftRooms.includes(roomNum)) {
      text = roomNum === 6 && loopCount === 1 ? 'SYNERGY // DRAFT' : (roomNum === 5 ? 'ELITE // RARE DRAFT' : 'DRAFT REWARD');
      mobileText = 'DRAFT';
      cls = 'is-draft';
    } else if (roomNum === 9) {
      text = 'BOSS NEXT: R10';
      mobileText = 'B:R10';
      cls = 'is-boss';
    } else {
      const nextDraft = draftRooms.find((d) => d > roomNum) || 8;
      const pad = String(nextDraft).padStart(2, '0');
      text = `NEXT DRAFT: R${pad}`;
      mobileText = `D:R${pad}`;
    }

    if (desktopPacingEl) {
      desktopPacingEl.textContent = text;
      desktopPacingEl.className = `pacing-tag ${cls}`;
    }
    if (bannerPacingEl) {
      bannerPacingEl.textContent = text;
    }
  }

  function updateBossHud(boss) {
    if (!bossHudEl) return;
    if (!boss.active || !boss.alive) {
      bossHudEl.classList.add('hidden');
      return;
    }
    bossHudEl.classList.remove('hidden');
    const nameEl = bossHudEl.querySelector('.boss-hud-name');
    if (nameEl) {
      nameEl.textContent = boss.archetype === 'rift_warden' ? 'THE RIFT WARDEN' : 'THE ARBITER';
    }
    const phaseLabels = boss.archetype === 'rift_warden'
      ? { 1: 'PHASE I // WARP DUEL', 2: 'PHASE II // RIFT MIRRORS', 3: 'PHASE III // SINGULARITY' }
      : { 1: 'PHASE I // DUEL', 2: 'PHASE II // RICOCHET', 3: 'PHASE III // OVERDRIVE' };
    if (bossPhaseTagEl) bossPhaseTagEl.textContent = phaseLabels[boss.phase] || 'PHASE I';
    if (bossPostureFillEl) {
      const pct = Math.max(0, Math.min(100, (boss.posture / boss.maxPosture) * 100));
      bossPostureFillEl.style.width = `${pct}%`;
      bossPostureFillEl.style.backgroundColor = boss.posture <= 0.6
        ? `#${COLORS.tier3.toString(16).padStart(6, '0')}`
        : `#${COLORS.tier2.toString(16).padStart(6, '0')}`;
    }
  }

  function syncActiveMutations(ownedList, getStatusFn, activeSynergies = [], getLevelFn = () => 1) {
    lastOwnedBuild = Array.isArray(ownedList) ? ownedList : [];
    lastSynergiesBuild = Array.isArray(activeSynergies) ? activeSynergies : [];
    lastGetLevelFn = typeof getLevelFn === 'function' ? getLevelFn : (() => 1);
    if (mobileBuildBtn) {
      mobileBuildBtn.textContent = `MUT ${lastOwnedBuild.length}`;
    }

    if (desktopMutsEl) {
      if (ownedList.length === 0 && activeSynergies.length === 0) {
        desktopMutsEl.innerHTML = '<div class="mut-empty">NONE ACQUIRED</div>';
      } else {
        const synHtml = activeSynergies
          .map((s) => `
            <div class="desktop-synergy-chip">
              <span class="chip-name">&#9889; ${s.name}</span>
              <span class="chip-status">DUO</span>
            </div>
          `)
          .join('');
        const mutHtml = ownedList
          .map((m) => {
            const status = getStatusFn(m.id);
            return `
              <div class="desktop-mut-chip" style="--chip-color:${m.color}">
                <span class="chip-name">${m.name}</span>
                <span class="chip-status">${status}</span>
              </div>
            `;
          })
          .join('');
        desktopMutsEl.innerHTML = synHtml + mutHtml;
      }
    }
  }

  function closeGreed(invokePass = false) {
    if (!greedOpen) return;
    greedOpen = false;
    greedOverlay?.classList.add('hidden');
    const cb = greedPassCb;
    greedPassCb = null;
    if (invokePass) cb?.();
  }

  greedPassBtn?.addEventListener('click', () => closeGreed(true));

  function openGreed(roomNum, deals, onPick, onPass) {
    greedOpen = true;
    greedPassCb = onPass;
    if (greedSubtitle) {
      greedSubtitle.textContent = `BLACK INK OFFER // ROOM ${String(roomNum).padStart(2, '0')} CLEARED`;
    }
    if (greedCardsEl) {
      greedCardsEl.innerHTML = '';
      deals.forEach((deal) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'greed-card';
        btn.innerHTML = `
          <div class="greed-card-title">${deal.name}</div>
          <div class="greed-split">
            <div class="greed-cost">COST: ${deal.costText}</div>
            <div class="greed-payout">PAYOUT: ${deal.payoutText}</div>
          </div>
        `;
        btn.addEventListener('click', () => {
          closeGreed(false);
          onPick?.(deal);
        });
        greedCardsEl.appendChild(btn);
      });
    }
    greedOverlay?.classList.remove('hidden');
  }

  function showAutopsy(fatalInfo) {
    const fx = Math.max(40, Math.min(500, fatalInfo?.x ?? 270));
    const fy = Math.max(60, Math.min(900, fatalInfo?.y ?? 480));
    const label = (fatalInfo?.label || 'FATAL HIT').toUpperCase();

    const tagY = fy < 480 ? Math.min(880, fy + 85) : Math.max(80, fy - 85);
    const tagX = Math.max(115, Math.min(425, fx));

    if (autopsyRingOuter) {
      autopsyRingOuter.setAttribute('cx', String(fx));
      autopsyRingOuter.setAttribute('cy', String(fy));
      gsap.killTweensOf(autopsyRingOuter);
      gsap.fromTo(autopsyRingOuter, { strokeDashoffset: 260 }, { strokeDashoffset: 0, duration: 0.34, ease: 'power2.out' });
    }
    if (autopsyRingInner) {
      autopsyRingInner.setAttribute('cx', String(fx));
      autopsyRingInner.setAttribute('cy', String(fy));
      gsap.killTweensOf(autopsyRingInner);
      gsap.fromTo(autopsyRingInner, { strokeDashoffset: 170 }, { strokeDashoffset: 0, duration: 0.28, delay: 0.08, ease: 'power2.out' });
    }
    if (autopsyLine) {
      autopsyLine.setAttribute('x1', String(fx));
      autopsyLine.setAttribute('y1', String(fy));
      autopsyLine.setAttribute('x2', String(tagX));
      autopsyLine.setAttribute('y2', String(tagY));
      gsap.killTweensOf(autopsyLine);
      gsap.fromTo(autopsyLine, { strokeDashoffset: 160 }, { strokeDashoffset: 0, duration: 0.24, delay: 0.14, ease: 'power2.out' });
    }
    if (autopsyTag) {
      autopsyTag.textContent = `FATAL // ${label}`;
      autopsyTag.style.left = `${(tagX / 540) * 100}%`;
      autopsyTag.style.top = `${(tagY / 960) * 100}%`;
      gsap.killTweensOf(autopsyTag);
      gsap.fromTo(autopsyTag, { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.2, delay: 0.18 });
    }

    autopsyOverlay?.classList.remove('hidden');

    if (gameoverOverlay) {
      gameoverOverlay.classList.remove('dock-top', 'dock-bottom');
      gameoverOverlay.classList.add(fy >= 480 ? 'dock-top' : 'dock-bottom');
    }
  }

  function hideAutopsy() {
    autopsyOverlay?.classList.add('hidden');
    gameoverOverlay?.classList.remove('dock-top', 'dock-bottom');
  }

  const actMapOverlay = document.getElementById('act-map-overlay');
  const actMapSubtitle = document.getElementById('act-map-subtitle');
  const actMapSvg = document.getElementById('act-map-svg');
  const actMapNodesEl = document.getElementById('act-map-nodes');
  let actMapOpen = false;

  function closeActMap() {
    actMapOpen = false;
    actMapOverlay?.classList.add('hidden');
  }

  function openActMap(actMap, loopCount = 1, onSelectNode = null) {
    if (!actMap || !actMapOverlay || !actMapSvg || !actMapNodesEl) return;
    actMapOpen = true;
    const actTitle = loopCount === 1 ? 'ACT I // THE THRESHOLD' : loopCount === 2 ? 'ACT II // THE FRACTURE' : `LOOP ${loopCount}`;
    if (actMapSubtitle) actMapSubtitle.textContent = `${actTitle} — PICK YOUR NEXT NODE`;

    const reachableIds = new Set(actMap.getReachableNextNodes().map((n) => n.id));
    const visitedSet = new Set(actMap.visitedIds || []);
    const rowY = (r) => 92 - (r / 9) * 84; // R01 at bottom (92%), R10 Boss at top (8%)

    let svgHtml = '';
    for (let r = 0; r < actMap.rows.length - 1; r++) {
      for (const n of actMap.rows[r]) {
        const y1 = rowY(n.row);
        for (const nextId of n.nextIds) {
          const target = actMap.getNodeById(nextId);
          if (!target) continue;
          const y2 = rowY(target.row);
          const isReachEdge = n.id === actMap.currentNodeId && reachableIds.has(target.id);
          const isVisitedEdge = visitedSet.has(n.id) && visitedSet.has(target.id);
          const stroke = isReachEdge ? '#38BDF8' : isVisitedEdge ? '#F5B841' : 'rgba(244,244,240,0.22)';
          const width = isReachEdge ? '1.1' : isVisitedEdge ? '0.8' : '0.45';
          const dash = isReachEdge || isVisitedEdge ? '' : 'stroke-dasharray="1.6 1.6"';
          svgHtml += `<line x1="${n.xPct}" y1="${y1}" x2="${target.xPct}" y2="${y2}" stroke="${stroke}" stroke-width="${width}" ${dash} />`;
        }
      }
    }
    actMapSvg.innerHTML = svgHtml;

    actMapNodesEl.innerHTML = '';
    for (let r = 0; r < actMap.rows.length; r++) {
      for (const n of actMap.rows[r]) {
        const meta = MAP_NODE_META[n.type] || MAP_NODE_META.mutation;
        const isCurrent = n.id === actMap.currentNodeId;
        const isVisited = visitedSet.has(n.id);
        const isReachable = reachableIds.has(n.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'act-map-node';
        if (isVisited) btn.classList.add('is-visited');
        if (isCurrent) btn.classList.add('is-current');
        if (isReachable) btn.classList.add('is-reachable');
        btn.style.left = `${n.xPct}%`;
        btn.style.top = `${rowY(n.row)}%`;
        btn.style.setProperty('--node-color', meta.color);
        btn.disabled = !isReachable;
        const rNum = (loopCount - 1) * 10 + n.roomNum;
        const rTag = `R${String(rNum).padStart(2, '0')}`;
        btn.innerHTML = `
          <div class="act-map-node-top"><span>${meta.icon}</span><span>${rTag} ${meta.label}</span></div>
          <div class="act-map-node-sub">${isCurrent ? 'CLEARED' : meta.sub}</div>
        `;
        if (isReachable) {
          btn.addEventListener('click', () => {
            closeActMap();
            onSelectNode?.(n);
          });
        }
        actMapNodesEl.appendChild(btn);
      }
    }

    actMapOverlay.classList.remove('hidden');
  }

  function setGodBadge(visible) {
    godBadgeEl?.classList.toggle('hidden', !visible);
  }

  function destroy() {
    window.removeEventListener('keydown', onWindowKeyDown);
  }

  return {
    settings,
    showTitle,
    hideTitle,
    isTitleOpen: () => titleOpen,
    setCombatHudVisible,
    openRecords,
    closeRecords,
    isRecordsOpen: () => recordsOpen,
    openPatchNotes,
    closePatchNotes,
    isPatchNotesOpen: () => patchNotesOpen,
    bindAltarManager,
    syncAltarHud,
    openAltar,
    closeAltar,
    isAltarOpen: () => altarOpen,
    openBuildModal,
    closeBuildModal,
    isBuildOpen: () => buildOpen,
    openIndex,
    closeIndex,
    isIndexOpen: () => indexOpen,
    openActMap,
    closeActMap,
    isActMapOpen: () => actMapOpen,
    updateShardsHud,
    updateGuardHud,
    setVictoryOutcome,
    setCrownShardsEarned,
    syncRecords,
    setDailyModeBadge,
    updateScoreHud,
    updateStyleHud,
    setPeakStyle,
    updateRerollsHud,
    showFlawlessToast,
    showBannerToast,
    showSynergyToast,
    setNewBestBadges,
    setOverdriveButtonLoop,
    setRallyAssist,
    setAudioMuted,
    setMusicEnabled,
    setHaptics,
    openPause,
    closePause,
    isPauseOpen: () => pauseOpen,
    bindUnlockManager,
    renderCrownAndDecreeControls,
    getSelectedCrown: () => selectedCrownId,
    setSelectedCrown,
    getActiveDecrees: () => [...activeDecrees],
    toggleDecree,
    clearDecrees,
    openDecrees,
    closeDecrees,
    isDecreesOpen: () => decreesOpen,
    updateCrownDecreeHud,
    showUnlockToast,
    openDraft,
    openGreed,
    closeGreed,
    isGreedOpen: () => greedOpen,
    showAutopsy,
    hideAutopsy,
    updatePacingHud,
    updateBossHud,
    syncActiveMutations,
    setGodBadge,
    isDraftOpen: () => draftOpen,
    getSelectedPalette: () => selectedPaletteId,
    setSelectedPalette,
    renderPaletteControls,
    destroy,
  };
}
