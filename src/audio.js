import * as Tone from 'tone';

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
      parrySub.volume.value = -2;

      parryClang = new Tone.FMSynth({
        harmonicity: 3.1,
        modulationIndex: 14,
        oscillator: { type: 'sine' },
        modulation: { type: 'square' },
        envelope: { attack: 0.001, decay: 0.24, sustain: 0, release: 0.08 },
        modulationEnvelope: { attack: 0.001, decay: 0.14, sustain: 0, release: 0.04 },
      }).connect(limiter);
      parryClang.volume.value = -7;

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
      fireMembrane?.triggerAttackRelease('C2', '16n', now);
      fireNoise?.triggerAttackRelease('32n', now);
    } catch { /* guard */ }
  }

  function playBounce(tier) {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const freq = tier === 3 ? 640 : tier === 2 ? 460 : 320;
      bounceSynth?.triggerAttackRelease(freq, '32n', Tone.now());
    } catch { /* guard */ }
  }

  function playSlashWhiff() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      whiffNoise?.triggerAttackRelease('16n', Tone.now());
    } catch { /* guard */ }
  }

  function playParry(tier, chain) {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      parrySub?.triggerAttackRelease(tier >= 3 ? 'C1' : 'G1', '8n', now);
      const semitones = Math.min(12, Math.max(0, chain - 1));
      const baseHz = tier >= 3 ? 660 : 520;
      const clangHz = baseHz * Math.pow(2, semitones / 12);
      parryClang?.triggerAttackRelease(clangHz, '8n', now);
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
      hurtSub?.triggerAttackRelease('E1', '4n', now);
      hurtNoise?.triggerAttackRelease('8n', now);
    } catch { /* guard */ }
  }

  function playSpawn() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      spawnSynth?.triggerAttackRelease(240, '16n', Tone.now());
    } catch { /* guard */ }
  }

  function playEnemyKill() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      killSynth?.triggerAttackRelease('G2', '16n', Tone.now());
    } catch { /* guard */ }
  }

  function playShieldClang() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      shieldClang?.triggerAttackRelease(290, '8n', Tone.now());
    } catch { /* guard */ }
  }

  function playLanceCharge() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      lanceSynth?.triggerAttackRelease(440, '16n', Tone.now());
    } catch { /* guard */ }
  }

  function playLanceFire() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      lanceSynth?.triggerAttackRelease(880, '16n', now);
      fireNoise?.triggerAttackRelease('16n', now);
    } catch { /* guard */ }
  }

  function playVexCatch() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      vexSynth?.triggerAttackRelease(580, '16n', Tone.now());
    } catch { /* guard */ }
  }

  function playWaveClear() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      clearSynth?.triggerAttackRelease(['C4', 'E4', 'G4', 'B4'], '8n', now);
    } catch { /* guard */ }
  }

  function playDraftOpen() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      clearSynth?.triggerAttackRelease(['D4', 'A4', 'E5'], '8n', now);
    } catch { /* guard */ }
  }

  function playCardPick() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      bounceSynth?.triggerAttackRelease(523.25, '16n', now);
      bounceSynth?.triggerAttackRelease(783.99, '16n', now + 0.06);
    } catch { /* guard */ }
  }

  function playTetherZap() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      lanceSynth?.triggerAttackRelease(980, '32n', Tone.now());
    } catch { /* guard */ }
  }

  function playPrismSplit() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      vexSynth?.triggerAttackRelease(740, '16n', Tone.now());
    } catch { /* guard */ }
  }

  function playBlinkSwap() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      whiffNoise?.triggerAttackRelease('16n', now);
      vexSynth?.triggerAttackRelease(620, '16n', now);
    } catch { /* guard */ }
  }

  function playHeal() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      clearSynth?.triggerAttackRelease(['E4', 'G#4', 'B4'], '8n', now);
    } catch { /* guard */ }
  }

  function playMineDetonate() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      killSynth?.triggerAttackRelease('C2', '8n', Tone.now());
    } catch { /* guard */ }
  }

  function playBossIntroSlit() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      parrySub?.triggerAttackRelease('D1', '4n', now);
      lanceSynth?.triggerAttackRelease(220, '8n', now);
    } catch { /* guard */ }
  }

  function playBossChevronSnap(i) {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const notes = [330, 440, 587.33];
      parryClang?.triggerAttackRelease(notes[i % 3], '16n', Tone.now());
    } catch { /* guard */ }
  }

  function playBossParry(rallyCount) {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      parrySub?.triggerAttackRelease('E1', '8n', now);
      // +2 semitones per rally hit
      const semitones = Math.min(18, Math.max(0, (rallyCount - 1) * 2));
      const hz = 392 * Math.pow(2, semitones / 12);
      parryClang?.triggerAttackRelease(hz, '8n', now);
    } catch { /* guard */ }
  }

  function playBossBankTick() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      bounceSynth?.triggerAttackRelease(780, '32n', Tone.now());
    } catch { /* guard */ }
  }

  function playBossFeintCharge() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      vexSynth?.triggerAttackRelease(520, '8n', Tone.now());
    } catch { /* guard */ }
  }

  function playBossBlink() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      whiffNoise?.triggerAttackRelease('16n', now);
      lanceSynth?.triggerAttackRelease(660, '32n', now);
    } catch { /* guard */ }
  }

  function playBossGuardBreak() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      parrySub?.triggerAttackRelease('C1', '2n', now);
      shieldClang?.triggerAttackRelease(180, '4n', now);
    } catch { /* guard */ }
  }

  function playBossDefeat() {
    if (muted || !unlocked) return;
    try {
      initSynths();
      const now = Tone.now();
      hurtSub?.triggerAttackRelease('C1', '2n', now);
      clearSynth?.triggerAttackRelease(['C4', 'G4', 'C5', 'E5'], '4n', now + 0.12);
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
    setMuted,
    toggleMute,
    isMuted,
    destroy,
  };
}
