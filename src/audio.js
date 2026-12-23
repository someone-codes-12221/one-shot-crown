import * as Tone from 'tone';

const _lastSynthTime = new WeakMap();

function getSafeAudioTime(synth, requestedTime, minGap = 0.014, maxLead = 0.075) {
  const now = Tone.now();
  const base = Math.max(requestedTime ?? now, now);
  const prev = _lastSynthTime.get(synth) ?? -1;
  const safe = Math.max(base, prev + minGap);
  if (safe - now > maxLead) return null;
  _lastSynthTime.set(synth, safe);
  return safe;
}

function safeTrigger(synth, note, dur, requestedTime = null) {
  if (!synth) return;
  try {
    const t = getSafeAudioTime(synth, requestedTime);
    if (t === null) return;
    if (note === null || note === undefined) {
      synth.triggerAttackRelease(dur, t);
    } else {
      synth.triggerAttackRelease(note, dur, t);
    }
  } catch {
    // Guarded against WebAudio / Tone scheduling errors
  }
}

export function createAudioEngine() {
  let unlocked = false;
  let muted = false;
  let yankActive = false;

  let limiter = null;
  let fireMembrane = null;
  let fireNoise = null;
  let bounceSynth = null;
  let whiffNoise = null;
  let parrySub = null;
  let parryClang = null;
  let yankOsc = null;
  let yankGain = null;
  let hurtSub = null;
  let hurtNoise = null;
  let spawnSynth = null;
  let killSynth = null;
  let shieldClang = null;
  let lanceSynth = null;
  let vexSynth = null;
  let clearSynth = null;

  function initSynths() {
    if (limiter) return;
    try {
      limiter = new Tone.Limiter(-3).toDestination();

      fireMembrane = new Tone.MembraneSynth({
        pitchDecay: 0.025,
        octaves: 5,
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.002, decay: 0.09, sustain: 0, release: 0.04 },
      }).connect(limiter);
      fireMembrane.volume.value = -6;

      const fireFilter = new Tone.Filter(1800, 'highpass').connect(limiter);
      fireNoise = new Tone.NoiseSynth({
        noise: { type: 'white' },
        envelope: { attack: 0.001, decay: 0.04, sustain: 0, release: 0.02 },
      }).connect(fireFilter);
      fireNoise.volume.value = -12;

      bounceSynth = new Tone.Synth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.002, decay: 0.065, sustain: 0, release: 0.03 },
      }).connect(limiter);
      bounceSynth.volume.value = -11;

      const whiffFilter = new Tone.Filter({ frequency: 1200, type: 'bandpass', Q: 1.8 }).connect(limiter);
      whiffNoise = new Tone.NoiseSynth({
        noise: { type: 'pink' },
        envelope: { attack: 0.005, decay: 0.085, sustain: 0, release: 0.02 },
      }).connect(whiffFilter);
      whiffNoise.volume.value = -10;

      parrySub = new Tone.MembraneSynth({
        pitchDecay: 0.06,
        octaves: 6,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.002, decay: 0.22, sustain: 0, release: 0.08 },
      }).connect(limiter);
      parrySub.volume.value = -1;

      parryClang = new Tone.FMSynth({
        harmonicity: 3.1,
        modulationIndex: 14,
        oscillator: { type: 'sine' },
        modulation: { type: 'square' },
        envelope: { attack: 0.001, decay: 0.24, sustain: 0, release: 0.08 },
        modulationEnvelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.04 },
      }).connect(limiter);
      parryClang.volume.value = -5;

      const yankFilter = new Tone.Filter(280, 'lowpass').connect(limiter);
      yankGain = new Tone.Gain(0).connect(yankFilter);
      yankOsc = new Tone.Oscillator({ frequency: 110, type: 'sawtooth' }).connect(yankGain);
      yankOsc.start();

      hurtSub = new Tone.MembraneSynth({
        pitchDecay: 0.09,
        octaves: 4,
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.002, decay: 0.28, sustain: 0, release: 0.1 },
      }).connect(limiter);
      hurtSub.volume.value = -2;

      const crunchFilter = new Tone.Filter(520, 'lowpass').connect(limiter);
      hurtNoise = new Tone.NoiseSynth({
        noise: { type: 'brown' },
        envelope: { attack: 0.002, decay: 0.22, sustain: 0, release: 0.06 },
      }).connect(crunchFilter);
      hurtNoise.volume.value = -4;

      spawnSynth = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.02, decay: 0.14, sustain: 0, release: 0.05 },
      }).connect(limiter);
      spawnSynth.volume.value = -16;

      killSynth = new Tone.MembraneSynth({
        pitchDecay: 0.03,
        octaves: 4,
        oscillator: { type: 'square' },
        envelope: { attack: 0.001, decay: 0.11, sustain: 0, release: 0.04 },
      }).connect(limiter);
      killSynth.volume.value = -8;

      shieldClang = new Tone.FMSynth({
        harmonicity: 2.4,
        modulationIndex: 18,
        oscillator: { type: 'triangle' },
        modulation: { type: 'square' },
        envelope: { attack: 0.001, decay: 0.18, sustain: 0, release: 0.05 },
      }).connect(limiter);
      shieldClang.volume.value = -6;

      lanceSynth = new Tone.Synth({
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.01, decay: 0.16, sustain: 0, release: 0.05 },
      }).connect(limiter);
      lanceSynth.volume.value = -10;

      vexSynth = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.005, decay: 0.18, sustain: 0, release: 0.05 },
      }).connect(limiter);
      vexSynth.volume.value = -9;

      clearSynth = new Tone.PolySynth(Tone.Synth).connect(limiter);
      clearSynth.volume.value = -10;
    } catch {
      // Guarded
    }
  }

  async function unlock() {
    if (unlocked) return;
    unlocked = true;
    try {
      await Tone.start();
      initSynths();
    } catch {
      // Guarded
    }
  }

  function onFirstGesture() {
    unlock();
  }

  window.addEventListener('pointerdown', onFirstGesture, { once: true });
  window.addEventListener('keydown', onFirstGesture, { once: true });

  function playFire() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(fireMembrane, 'C2', '16n', now);
      safeTrigger(fireNoise, null, '32n', now);
    } catch { /* guard */ }
  }

  function playBounce(tier) {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const freq = tier === 3 ? 640 : tier === 2 ? 460 : 320;
      safeTrigger(bounceSynth, freq, '32n');
    } catch { /* guard */ }
  }

  function playSlashWhiff() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(whiffNoise, null, '16n');
    } catch { /* guard */ }
  }

  function playParry(tier, chain) {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parrySub, tier >= 3 ? 'C1' : 'G1', '8n', now);
      const semitones = Math.min(12, Math.max(0, chain - 1));
      const baseHz = tier >= 3 ? 660 : 520;
      const clangHz = baseHz * Math.pow(2, semitones / 12);
      safeTrigger(parryClang, clangHz, '8n', now);
    } catch { /* guard */ }
  }

  function setYankActive(active) {
    if (active === yankActive) return;
    yankActive = active;
    if (!unlocked) return;
    try {
      initSynths();
      if (!yankGain) return;
      const target = active && !muted ? 0.08 : 0;
      yankGain.gain.rampTo(target, 0.06);
    } catch { /* guard */ }
  }

  function playPlayerHurt() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(hurtSub, 'E1', '4n', now);
      safeTrigger(hurtNoise, null, '8n', now);
    } catch { /* guard */ }
  }

  function playSpawn() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(spawnSynth, 240, '16n');
    } catch { /* guard */ }
  }

  function playEnemyKill() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(killSynth, 'G2', '16n');
    } catch { /* guard */ }
  }

  function playShieldClang() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(shieldClang, 290, '8n');
    } catch { /* guard */ }
  }

  function playLanceCharge() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(lanceSynth, 440, '16n');
    } catch { /* guard */ }
  }

  function playLanceFire() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(lanceSynth, 880, '16n', now);
      safeTrigger(fireNoise, null, '16n', now);
    } catch { /* guard */ }
  }

  function playVexCatch() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(vexSynth, 580, '16n');
    } catch { /* guard */ }
  }

  function playWaveClear() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(clearSynth, ['C4', 'E4', 'G4', 'B4'], '8n');
    } catch { /* guard */ }
  }

  function playDraftOpen() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(clearSynth, ['D4', 'A4', 'E5'], '8n');
    } catch { /* guard */ }
  }

  function playCardPick() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(bounceSynth, 523.25, '16n', now);
      safeTrigger(bounceSynth, 783.99, '16n', now + 0.055);
    } catch { /* guard */ }
  }

  function playTetherZap() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(lanceSynth, 980, '32n');
    } catch { /* guard */ }
  }

  function playPrismSplit() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(vexSynth, 740, '16n');
    } catch { /* guard */ }
  }

  function playBlinkSwap() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(whiffNoise, null, '16n', now);
      safeTrigger(vexSynth, 620, '16n', now);
    } catch { /* guard */ }
  }

  function playHeal() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(clearSynth, ['E4', 'G#4', 'B4'], '8n');
    } catch { /* guard */ }
  }

  function playMineDetonate() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(killSynth, 'C2', '8n');
    } catch { /* guard */ }
  }

  function playBossIntroSlit() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parrySub, 'D1', '4n', now);
      safeTrigger(lanceSynth, 220, '8n', now);
    } catch { /* guard */ }
  }

  function playBossChevronSnap(i) {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const notes = [330, 440, 587.33];
      safeTrigger(parryClang, notes[i % 3], '16n');
    } catch { /* guard */ }
  }

  function playBossParry(rallyCount) {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parrySub, 'E1', '8n', now);
      const semitones = Math.min(18, Math.max(0, (rallyCount - 1) * 2));
      const hz = 392 * Math.pow(2, semitones / 12);
      safeTrigger(parryClang, hz, '8n', now);
    } catch { /* guard */ }
  }

  function playBossBankTick() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(bounceSynth, 780, '32n');
    } catch { /* guard */ }
  }

  function playBossFeintCharge() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      safeTrigger(vexSynth, 520, '8n');
    } catch { /* guard */ }
  }

  function playBossBlink() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(whiffNoise, null, '16n', now);
      safeTrigger(lanceSynth, 660, '32n', now);
    } catch { /* guard */ }
  }

  function playBossGuardBreak() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parrySub, 'C1', '2n', now);
      safeTrigger(shieldClang, 180, '4n', now);
    } catch { /* guard */ }
  }

  function playBossDefeat() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(hurtSub, 'C1', '2n', now);
      safeTrigger(clearSynth, ['C4', 'G4', 'C5', 'E5'], '4n', now + 0.07);
    } catch { /* guard */ }
  }

  function playSynergyFuse() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(clearSynth, ['D4', 'F#4', 'A4', 'D5'], '4n', now);
      safeTrigger(parryClang, 880, '8n', now + 0.04);
    } catch { /* guard */ }
  }

  function playGateOvercharge() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(vexSynth, 680, '16n', now);
      safeTrigger(bounceSynth, 1020, '16n', now + 0.04);
    } catch { /* guard */ }
  }

  function playPillarShatter() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(hurtSub, 'G1', '8n', now);
      safeTrigger(shieldClang, 420, '16n', now);
    } catch { /* guard */ }
  }

  function playEchoSlash() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(whiffNoise, null, '16n', now);
      safeTrigger(vexSynth, 820, '32n', now);
    } catch { /* guard */ }
  }

  function playGlassNova() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parryClang, 1174.66, '16n', now);
      safeTrigger(vexSynth, 1567.98, '32n', now + 0.03);
    } catch { /* guard */ }
  }

  function playDash() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(whiffNoise, null, '16n', now);
      safeTrigger(vexSynth, 420, '32n', now);
    } catch { /* guard */ }
  }

  function playDashParry() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parrySub, 'B0', '8n', now);
      safeTrigger(parryClang, 1318.51, '8n', now);
      safeTrigger(clearSynth, ['E5', 'B5'], '16n', now + 0.03);
    } catch { /* guard */ }
  }

  function playGreedPick() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(hurtSub, 'D2', '16n', now);
      safeTrigger(bounceSynth, 622.25, '16n', now + 0.035);
    } catch { /* guard */ }
  }

  function playCutFrame() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parrySub, 'F#0', '8n', now);
      safeTrigger(whiffNoise, null, '32n', now);
      safeTrigger(parryClang, 1480, '16n', now + 0.015);
    } catch { /* guard */ }
  }

  function playWallRecoil(tier = 2) {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(hurtSub, tier >= 3 ? 'E1' : 'A1', '16n', now);
      safeTrigger(bounceSynth, tier >= 3 ? 280 : 210, '32n', now + 0.01);
    } catch { /* guard */ }
  }

  function playBossGuardDeflect() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(shieldClang, 310, '16n', now);
      safeTrigger(parryClang, 520, '32n', now + 0.015);
    } catch { /* guard */ }
  }

  function playBossBlinkVolley() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(vexSynth, 987.77, '16n', now);
      safeTrigger(parryClang, 1479.98, '16n', now + 0.03);
    } catch { /* guard */ }
  }

  function playBossExecuteReady() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parrySub, 'D1', '4n', now);
      safeTrigger(clearSynth, ['D4', 'A4', 'D5'], '8n', now + 0.02);
    } catch { /* guard */ }
  }

  function playBossExecuteSlash() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parrySub, 'C0', '2n', now);
      safeTrigger(whiffNoise, null, '16n', now);
      safeTrigger(parryClang, 1760, '4n', now + 0.02);
      safeTrigger(clearSynth, ['D5', 'F#5', 'A5'], '4n', now + 0.05);
    } catch { /* guard */ }
  }

  function playStyleUp(rank = 'B') {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      const pitchMap = { B: 660, A: 880, S: 1174.66, CROWN: 1567.98 };
      const freq = pitchMap[rank] || 660;
      safeTrigger(parryClang, freq, '32n', now);
      if (rank === 'S' || rank === 'CROWN') {
        safeTrigger(clearSynth, rank === 'CROWN' ? ['E5', 'B5'] : ['D5', 'A5'], '16n', now + 0.02);
      }
    } catch { /* guard */ }
  }

  function playKegBlast() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(hurtSub, 'C1', '4n', now);
      safeTrigger(parrySub, 'G0', '8n', now);
      safeTrigger(hurtNoise, null, '8n', now);
    } catch { /* guard */ }
  }

  function playRoninDeflect() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parryClang, 1120, '16n', now);
      safeTrigger(shieldClang, 680, '32n', now + 0.015);
    } catch { /* guard */ }
  }

  function setMuted(nextMuted) {
    muted = !!nextMuted;
    try {
      Tone.getDestination().mute = muted;
      if (muted && yankGain) {
        yankGain.gain.rampTo(0, 0.04);
      }
    } catch { /* guard */ }
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    try {
      Tone.getDestination().mute = muted;
      if (muted && yankGain) {
        yankGain.gain.rampTo(0, 0.04);
      }
    } catch { /* guard */ }
    return muted;
  }

  let heartbeatTimer = 0.6;
  let heartbeatSkipCooldown = 0;

  function updateHeartbeat(dt, isQuiet, drain = 0) {
    if (!isQuiet || muted || !unlocked) return;
    heartbeatTimer -= dt;
    if (heartbeatTimer > 0) return;

    const d = Math.max(0, Number(drain) || 0);
    // 0 -> 72 BPM (0.83s), 25 -> 58 BPM (1.03s), 60 -> 44 BPM (1.36s), 100+ -> 34 BPM (1.76s)
    let bpm = 72;
    if (d >= 100) bpm = 34;
    else if (d >= 60) bpm = 44 + ((100 - d) / 40) * 14;
    else if (d >= 25) bpm = 58 + ((60 - d) / 35) * 14;
    else bpm = 72 - (d / 25) * 14;

    if (d >= 100 && heartbeatSkipCooldown <= 0 && Math.random() < 0.25) {
      heartbeatTimer = 3.0;
      heartbeatSkipCooldown = 1;
      return;
    }
    heartbeatSkipCooldown = 0;
    heartbeatTimer = 60 / Math.max(28, bpm);

    try {
      initSynths();
      const now = Tone.now();
      const freq = d >= 60 ? 45 : 50;
      safeTrigger(hurtSub, freq, '16n', now, 0.22);
      safeTrigger(hurtSub, freq * 0.92, '16n', now + 0.16, 0.14);
    } catch { /* guard */ }
  }

  function playChiselBreath() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(hurtSub, 52, '16n', now, 0.28);
      safeTrigger(whiffNoise, null, '16n', now + 0.02, 0.14);
    } catch { /* guard */ }
  }

  function playPulseDrop() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(parrySub, 'D1', '8n', now, 0.45);
      safeTrigger(hurtSub, 44, '4n', now + 0.04, 0.35);
    } catch { /* guard */ }
  }

  function playWarmSwell() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      safeTrigger(clearSynth, ['C4', 'G4', 'B4', 'D5'], '2n', now, 0.35);
    } catch { /* guard */ }
  }

  function isMuted() {
    return muted;
  }

  function destroy() {
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  }

  return {
    playFire,
    playBounce,
    playSlashWhiff,
    playParry,
    setYankActive,
    playPlayerHurt,
    playSpawn,
    playEnemyKill,
    playShieldClang,
    playLanceCharge,
    playLanceFire,
    playVexCatch,
    playWaveClear,
    playDraftOpen,
    playCardPick,
    playTetherZap,
    playPrismSplit,
    playBlinkSwap,
    playHeal,
    playMineDetonate,
    playBossIntroSlit,
    playBossChevronSnap,
    playBossParry,
    playBossBankTick,
    playBossFeintCharge,
    playBossBlink,
    playBossGuardBreak,
    playBossDefeat,
    playSynergyFuse,
    playGateOvercharge,
    playPillarShatter,
    playEchoSlash,
    playGlassNova,
    playDash,
    playDashParry,
    playGreedPick,
    playCutFrame,
    playWallRecoil,
    playBossGuardDeflect,
    playBossBlinkVolley,
    playBossExecuteReady,
    playBossExecuteSlash,
    playStyleUp,
    playKegBlast,
    playRoninDeflect,
    updateHeartbeat,
    playChiselBreath,
    playPulseDrop,
    playWarmSwell,
    setMuted,
    toggleMute,
    isMuted,
    destroy,
  };
}
