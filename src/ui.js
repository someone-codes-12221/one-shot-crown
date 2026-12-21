import gsap from 'gsap';
import { DRAFT_ROOMS, COLORS } from './config.js';

const STORAGE_KEYS = {
  rallyAssist: 'osc_rally_assist',
  audioMuted: 'osc_audio_muted',
  haptics: 'osc_haptics',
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
  const titleControlsHint = document.getElementById('title-controls-hint');

  const recordsOverlay = document.getElementById('records-overlay');
  const recordsCloseBtn = document.getElementById('records-close-btn');
  const recScoreEl = document.getElementById('rec-score');
  const recRoomEl = document.getElementById('rec-room');
  const recChainEl = document.getElementById('rec-chain');
  const recBossTimeEl = document.getElementById('rec-boss-time');
  const recRunsEl = document.getElementById('rec-runs');
  const recDailyEl = document.getElementById('rec-daily');

  const sidebarBestScoreEl = document.getElementById('sidebar-best-score');
  const sidebarBestRoomEl = document.getElementById('sidebar-best-room');
  const sidebarDailyBestEl = document.getElementById('sidebar-daily-best');

  const mobileHudEl = document.getElementById('mobile-hud');
  const mobileMutsEl = document.getElementById('mobile-mutations');
  const desktopScoreEl = document.getElementById('desktop-score');
  const desktopMultEl = document.getElementById('desktop-mult');
  const mobileScoreEl = document.getElementById('mobile-score');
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
  const mobilePacingEl = document.getElementById('mobile-pacing-tag');
  const bannerPacingEl = document.getElementById('room-banner-pacing');

  const bossHudEl = document.getElementById('boss-hud');
  const bossPhaseTagEl = document.getElementById('boss-phase-tag');
  const bossPostureFillEl = document.getElementById('boss-posture-fill');

  // Pause / Options Modal
  const pauseOverlay = document.getElementById('pause-overlay');
  const optRallyBtn = document.getElementById('opt-rally-assist');
  const optAudioBtn = document.getElementById('opt-audio');
  const optHapticsBtn = document.getElementById('opt-haptics');
  const pauseResumeBtn = document.getElementById('pause-resume-btn');
  const pauseRestartBtn = document.getElementById('pause-restart-btn');
  const pauseTitleBtn = document.getElementById('pause-title-btn');

  // Game Over & Victory Buttons
  const overdriveBtn = document.getElementById('overdrive-btn');
  const goTitleBtn = document.getElementById('go-title-btn');
  const vicTitleBtn = document.getElementById('vic-title-btn');

  const settings = {
    rallyAssist: loadBool(STORAGE_KEYS.rallyAssist, true),
    audioMuted: loadBool(STORAGE_KEYS.audioMuted, false),
    haptics: loadBool(STORAGE_KEYS.haptics, true),
  };

  let activeCards = [];
  let onSelectCallback = null;
  let draftOpen = false;
  let choosing = false;
  let pauseOpen = false;
  let titleOpen = true;
  let recordsOpen = false;

  // Auto-detect touch vs PC for Title Controls hint
  const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  if (titleControlsHint) {
    titleControlsHint.textContent = isTouchDevice
      ? 'LEFT THUMB MOVE · RIGHT DRAG AIM · TAP PARRY · HOLD YANK'
      : 'WASD MOVE · HOLD SPACE AIM/FIRE · TAP SPACE PARRY · SHIFT YANK';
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
    if (optHapticsBtn) {
      optHapticsBtn.textContent = settings.haptics ? 'ON' : 'OFF';
      optHapticsBtn.classList.toggle('is-on', settings.haptics);
    }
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

  function setHaptics(val) {
    settings.haptics = !!val;
    saveBool(STORAGE_KEYS.haptics, settings.haptics);
    syncOptionsUI();
    callbacks.onHapticsChange?.(settings.haptics);
  }

  optRallyBtn?.addEventListener('click', () => setRallyAssist(!settings.rallyAssist));
  optAudioBtn?.addEventListener('click', () => setAudioMuted(!settings.audioMuted));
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
  titleRecordsBtn?.addEventListener('click', () => openRecords());
  titleOptionsBtn?.addEventListener('click', () => openPause());
  recordsCloseBtn?.addEventListener('click', () => closeRecords());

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
    mobileMutsEl?.classList.toggle('hidden', !visible);
    if (!visible) bossHudEl?.classList.add('hidden');
  }

  function openRecords() {
    recordsOpen = true;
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
      draftOverlay?.classList.add('hidden');
      draftOpen = false;
      choosing = false;
      const cb = onSelectCallback;
      onSelectCallback = null;
      cb?.(cardData);
    }, 320);
  }

  function onWindowKeyDown(e) {
    if (draftOpen && !choosing) {
      if (e.key === '1') selectIndex(0);
      else if (e.key === '2') selectIndex(1);
      else if (e.key === '3') selectIndex(2);
      return;
    }
    if (titleOpen && !pauseOpen && !recordsOpen && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      callbacks.onStartRun?.(false);
    }
  }

  window.addEventListener('keydown', onWindowKeyDown);

  function openDraft(roomNum, cards, onSelect) {
    activeCards = cards;
    onSelectCallback = onSelect;
    draftOpen = true;
    choosing = false;

    const titles = {
      2: 'INITIATION DRAFT',
      5: 'ELITE VAULT DRAFT',
      8: 'SANCTUM DRAFT',
    };
    if (draftSubtitle) draftSubtitle.textContent = `ROOM ${String(roomNum).padStart(2, '0')} CLEARED`;
    if (draftTitle) draftTitle.textContent = titles[roomNum] || 'OVERDRIVE DRAFT';

    if (!draftCardsEl) return;
    draftCardsEl.innerHTML = '';

    cards.forEach((card, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'draft-card';
      btn.style.setProperty('--card-accent', card.color);
      btn.innerHTML = `
        <span class="card-key-num">${idx + 1}</span>
        <div class="card-icon">${card.iconSvg}</div>
        <div class="card-body">
          <div class="card-tags">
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

    draftOverlay?.classList.remove('hidden');

    const cardEls = draftCardsEl.querySelectorAll('.draft-card');
    gsap.fromTo(
      cardEls,
      { y: 40, opacity: 0, scale: 0.92 },
      { y: 0, opacity: 1, scale: 1, duration: 0.34, stagger: 0.08, ease: 'back.out(1.4)' }
    );
  }

  function updatePacingHud(roomNum, loopCount = 1) {
    let text = '';
    let mobileText = '';
    let cls = '';

    if (roomNum === 10) {
      text = loopCount > 1 ? `L${loopCount} BOSS // R${loopCount * 10}` : 'BOSS // ROOM 10';
      mobileText = 'BOSS';
      cls = 'is-boss';
    } else if (DRAFT_ROOMS.includes(roomNum)) {
      text = roomNum === 5 ? 'ELITE // RARE DRAFT' : 'DRAFT REWARD';
      mobileText = 'DRAFT';
      cls = 'is-draft';
    } else if (roomNum === 9) {
      text = 'BOSS NEXT: R10';
      mobileText = 'B:R10';
      cls = 'is-boss';
    } else {
      const nextDraft = DRAFT_ROOMS.find((d) => d > roomNum) || 8;
      const pad = String(nextDraft).padStart(2, '0');
      text = `NEXT DRAFT: R${pad}`;
      mobileText = `D:R${pad}`;
    }

    if (desktopPacingEl) {
      desktopPacingEl.textContent = text;
      desktopPacingEl.className = `pacing-tag ${cls}`;
    }
    if (mobilePacingEl) {
      mobilePacingEl.textContent = mobileText;
      mobilePacingEl.className = `mobile-pacing-tag ${cls}`;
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
    const phaseLabels = { 1: 'PHASE I // DUEL', 2: 'PHASE II // RICOCHET', 3: 'PHASE III // OVERDRIVE' };
    if (bossPhaseTagEl) bossPhaseTagEl.textContent = phaseLabels[boss.phase] || 'PHASE I';
    if (bossPostureFillEl) {
      const pct = Math.max(0, Math.min(100, (boss.posture / boss.maxPosture) * 100));
      bossPostureFillEl.style.width = `${pct}%`;
      bossPostureFillEl.style.backgroundColor = boss.posture <= 0.6
        ? `#${COLORS.tier3.toString(16).padStart(6, '0')}`
        : `#${COLORS.tier2.toString(16).padStart(6, '0')}`;
    }
  }

  function syncActiveMutations(ownedList, getStatusFn) {
    if (desktopMutsEl) {
      if (ownedList.length === 0) {
        desktopMutsEl.innerHTML = '<div class="mut-empty">NONE ACQUIRED</div>';
      } else {
        desktopMutsEl.innerHTML = ownedList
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
      }
    }

    if (mobileMutsEl) {
      mobileMutsEl.innerHTML = ownedList
        .map((m) => {
          const short = m.name.split(' ')[0].slice(0, 5);
          return `<span class="mobile-mut-badge" style="border-color:${m.color};color:${m.color}">${short}</span>`;
        })
        .join('');
    }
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
    syncRecords,
    setDailyModeBadge,
    updateScoreHud,
    showFlawlessToast,
    setNewBestBadges,
    setOverdriveButtonLoop,
    setRallyAssist,
    setAudioMuted,
    setHaptics,
    openPause,
    closePause,
    isPauseOpen: () => pauseOpen,
    openDraft,
    updatePacingHud,
    updateBossHud,
    syncActiveMutations,
    setGodBadge,
    isDraftOpen: () => draftOpen,
    destroy,
  };
}
