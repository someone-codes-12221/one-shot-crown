import * as Tone from 'tone';

const MUSIC_STORAGE_KEY = 'osc_music_enabled';

function loadMusicEnabled() {
  try {
    const raw = localStorage.getItem(MUSIC_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false';
  } catch {
    return true;
  }
}

function saveMusicEnabled(val) {
  try {
    localStorage.setItem(MUSIC_STORAGE_KEY, val ? 'true' : 'false');
  } catch {
    // Ignore restricted storage
  }
}

// Shared Crown Leitmotif across all tracks:
// D minor: D4, F4, A4, G4, E4, F4, D4, C4 (plus Phrygian/raised tension in Boss)
const TITLE_MELODY = ['D4', null, 'F4', null, 'A4', null, 'G4', 'E4', 'F4', null, 'D4', null, 'C4', null, 'A3', null];
const TITLE_BASS = ['D2', null, null, null, 'Bb1', null, null, null, 'G1', null, null, null, 'A1', null, null, null];

const COMBAT_BASS = ['D2', 'D2', 'F2', 'D2', 'D2', 'D2', 'G2', 'F2', 'Bb1', 'Bb1', 'C2', 'Bb1', 'A1', 'A1', 'E2', 'A1'];
const COMBAT_LEAD = ['D4', null, 'F4', 'A4', null, 'G4', 'F4', 'E4', 'F4', null, 'D4', null, 'C4', 'D4', 'E4', null];
const COMBAT_ARP  = ['D5', 'F5', 'A5', 'F5', 'D5', 'F5', 'A5', 'G5', 'Bb4', 'D5', 'F5', 'D5', 'A4', 'C#5', 'E5', 'A5'];

// Boss Phase 1-2 (D minor 156 BPM)
const BOSS_BASS_DM = ['D2', 'D2', 'D3', 'D2', 'F2', 'F2', 'G2', 'A2', 'Bb1', 'Bb1', 'Bb2', 'Bb1', 'A1', 'A1', 'E2', 'A1'];
const BOSS_LEAD_DM = ['D4', 'F4', 'A4', null, 'Bb4', 'A4', 'G4', 'F4', 'E4', 'G4', 'F4', 'E4', 'D4', 'C#4', 'A3', null];
const BOSS_ARP_DM  = ['D5', 'A4', 'F4', 'A4', 'D5', 'A4', 'Bb4', 'A4', 'G4', 'E4', 'C#5', 'E4', 'A4', 'E5', 'C#5', 'A4'];

// Boss Phase 3 Key Change (+2 semitones -> E minor 164 BPM)
const BOSS_BASS_EM = ['E2', 'E2', 'E3', 'E2', 'G2', 'G2', 'A2', 'B2', 'C2', 'C2', 'C3', 'C2', 'B1', 'B1', 'F#2', 'B1'];
const BOSS_LEAD_EM = ['E4', 'G4', 'B4', null, 'C5', 'B4', 'A4', 'G4', 'F#4', 'A4', 'G4', 'F#4', 'E4', 'D#4', 'B3', null];
const BOSS_ARP_EM  = ['E5', 'B4', 'G4', 'B4', 'E5', 'B4', 'C5', 'B4', 'A4', 'F#4', 'D#5', 'F#4', 'B4', 'F#5', 'D#5', 'B4'];

// Victory (D Major warm triumphant 120 BPM)
const VICTORY_MELODY = ['D4', null, 'F#4', null, 'A4', null, 'D5', null, 'C#5', null, 'B4', 'A4', 'F#4', null, 'E4', null];
const VICTORY_BASS   = ['D2', null, 'A2', null, 'G2', null, 'D3', null, 'A2', null, 'E2', null, 'D2', null, 'A1', null];

export function createMusicEngine() {
  let unlocked = false;
  let enabled = loadMusicEnabled();
  let currentTrack = 'none'; // 'none' | 'title' | 'combat' | 'boss' | 'boss3' | 'victory'
  let overdriveActive = false;
  let muffled = false;
  let tabHidden = false;
  let bossPhase = 1;

  let nodesReady = false;
  let musicFilter = null;
  let musicGain = null;
  let limiter = null;

  let bassSynth = null;
  let leadSynth = null;
  let arpSynth = null;
  let padSynth = null;
  let drumSynth = null;

  let activeSequences = [];
  let voiceLastTime = new WeakMap();

  function safeVoice(synth, note, dur, time) {
    if (!synth || !note) return;
    try {
      const prev = voiceLastTime.get(synth) ?? -1;
      if (time < prev + 0.004) return;
      voiceLastTime.set(synth, time);
      synth.triggerAttackRelease(note, dur, time);
    } catch {
      // Guarded against Tone monotonic errors
    }
  }

  function getTransport() {
    return Tone.getTransport ? Tone.getTransport() : Tone.Transport;
  }

  function ensureNodes() {
    if (nodesReady) return true;
    try {
      limiter = new Tone.Limiter(-3).toDestination();
      musicGain = new Tone.Gain(enabled && !tabHidden ? 0.24 : 0).connect(limiter);
      musicFilter = new Tone.Filter(muffled ? 620 : 18000, 'lowpass').connect(musicGain);

      bassSynth = new Tone.MonoSynth({
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.01, decay: 0.16, sustain: 0.35, release: 0.12 },
        filterEnvelope: { attack: 0.01, decay: 0.18, sustain: 0.25, release: 0.1, baseFrequency: 110, octaves: 2.2 }
      }).connect(musicFilter);
      bassSynth.volume.value = -7;

      leadSynth = new Tone.Synth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.012, decay: 0.18, sustain: 0.3, release: 0.25 }
      }).connect(musicFilter);
      leadSynth.volume.value = -6;

      arpSynth = new Tone.Synth({
        oscillator: { type: 'square' },
        envelope: { attack: 0.005, decay: 0.08, sustain: 0.08, release: 0.08 }
      }).connect(musicFilter);
      arpSynth.volume.value = -13;

      padSynth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 0.25, decay: 0.4, sustain: 0.55, release: 0.8 }
      }).connect(musicFilter);
      padSynth.volume.value = -12;

      drumSynth = new Tone.MembraneSynth({
        pitchDecay: 0.03,
        octaves: 4,
        envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.05 }
      }).connect(musicFilter);
      drumSynth.volume.value = -9;

      nodesReady = true;
      return true;
    } catch {
      return false;
    }
  }

  function clearSequences() {
    for (const seq of activeSequences) {
      try {
        seq.stop(0);
        seq.dispose();
      } catch {
        // Ignore dispose errors
      }
    }
    activeSequences = [];
    voiceLastTime = new WeakMap();
  }

  function applyGainState() {
    if (!nodesReady || !musicGain) return;
    try {
      const target = enabled && !tabHidden ? 0.24 : 0;
      musicGain.gain.rampTo(target, 0.08);
    } catch {
      // Ignore audio ramp errors
    }
  }

  function applyFilterState() {
    if (!nodesReady || !musicFilter) return;
    try {
      musicFilter.frequency.rampTo(muffled ? 620 : 18000, 0.18);
    } catch {
      // Ignore filter errors
    }
  }

  function buildTrack(trackName) {
    if (!unlocked || !enabled) return;
    if (!ensureNodes()) return;

    const transport = getTransport();
    try {
      transport.stop();
      transport.position = 0;
    } catch {
      // Ignore transport reset errors
    }
    clearSequences();

    if (trackName === 'none') return;

    try {
      if (trackName === 'title') {
        transport.bpm.value = 106;
        const seqMel = new Tone.Sequence((time, note) => {
          safeVoice(leadSynth, note, '8n', time);
        }, TITLE_MELODY, '8n').start(0);

        const seqBass = new Tone.Sequence((time, note) => {
          safeVoice(bassSynth, note, '4n', time);
        }, TITLE_BASS, '8n').start(0);

        const seqPad = new Tone.Sequence((time, idx) => {
          if (idx === 0) safeVoice(padSynth, ['D3', 'F3', 'A3'], '2n', time);
          else if (idx === 8) safeVoice(padSynth, ['Bb2', 'D3', 'F3'], '2n', time);
        }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], '8n').start(0);

        activeSequences.push(seqMel, seqBass, seqPad);
      } else if (trackName === 'combat') {
        transport.bpm.value = 134;
        const seqBass = new Tone.Sequence((time, note) => {
          safeVoice(bassSynth, note, '16n', time);
        }, COMBAT_BASS, '8n').start(0);

        const seqLead = new Tone.Sequence((time, note) => {
          safeVoice(leadSynth, note, '8n', time);
        }, COMBAT_LEAD, '8n').start(0);

        const seqArp = new Tone.Sequence((time, note) => {
          if (overdriveActive) safeVoice(arpSynth, note, '16n', time);
        }, COMBAT_ARP, '16n').start(0);

        const seqDrum = new Tone.Sequence((time, step) => {
          if (step === 0 || step === 4) safeVoice(drumSynth, 'D1', '16n', time);
        }, [0, 1, 2, 3, 4, 5, 6, 7], '8n').start(0);

        activeSequences.push(seqBass, seqLead, seqArp, seqDrum);
      } else if (trackName === 'boss' || trackName === 'boss3') {
        const isPhase3 = trackName === 'boss3';
        transport.bpm.value = isPhase3 ? 164 : 156;
        const bassNotes = isPhase3 ? BOSS_BASS_EM : BOSS_BASS_DM;
        const leadNotes = isPhase3 ? BOSS_LEAD_EM : BOSS_LEAD_DM;
        const arpNotes  = isPhase3 ? BOSS_ARP_EM : BOSS_ARP_DM;
        const kickPitch = isPhase3 ? 'E1' : 'D1';

        const seqBass = new Tone.Sequence((time, note) => {
          safeVoice(bassSynth, note, '16n', time);
        }, bassNotes, '8n').start(0);

        const seqLead = new Tone.Sequence((time, note) => {
          safeVoice(leadSynth, note, '16n', time);
        }, leadNotes, '8n').start(0);

        const seqArp = new Tone.Sequence((time, note) => {
          safeVoice(arpSynth, note, '16n', time);
        }, arpNotes, '16n').start(0);

        const seqDrum = new Tone.Sequence((time, step) => {
          if (step % 2 === 0) safeVoice(drumSynth, kickPitch, '16n', time);
        }, [0, 1, 2, 3, 4, 5, 6, 7], '8n').start(0);

        activeSequences.push(seqBass, seqLead, seqArp, seqDrum);
      } else if (trackName === 'victory') {
        transport.bpm.value = 120;
        const seqMel = new Tone.Sequence((time, note) => {
          safeVoice(leadSynth, note, '4n', time);
        }, VICTORY_MELODY, '8n').start(0);

        const seqBass = new Tone.Sequence((time, note) => {
          safeVoice(bassSynth, note, '4n', time);
        }, VICTORY_BASS, '8n').start(0);

        const seqPad = new Tone.Sequence((time, idx) => {
          if (idx === 0) safeVoice(padSynth, ['D3', 'F#3', 'A3'], '2n', time);
          else if (idx === 8) safeVoice(padSynth, ['A2', 'C#3', 'E3'], '2n', time);
        }, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], '8n').start(0);

        activeSequences.push(seqMel, seqBass, seqPad);
      }

      transport.start('+0.03');
    } catch {
      // Never halt gameplay if Tone fails
    }
  }

  return {
    get enabled() {
      return enabled;
    },
    get currentTrack() {
      return currentTrack;
    },
    async unlock() {
      if (unlocked) return true;
      try {
        await Tone.start();
        unlocked = true;
        ensureNodes();
        applyGainState();
        applyFilterState();
        if (currentTrack !== 'none' && enabled) {
          buildTrack(currentTrack);
        }
        return true;
      } catch {
        return false;
      }
    },
    setEnabled(val) {
      enabled = !!val;
      saveMusicEnabled(enabled);
      applyGainState();
      if (!enabled) {
        try {
          const transport = getTransport();
          transport.stop();
        } catch {
          // Ignore
        }
        clearSequences();
      } else if (unlocked && currentTrack !== 'none') {
        buildTrack(currentTrack);
      }
      return enabled;
    },
    setTrack(name) {
      const normalized = name || 'none';
      if (normalized === currentTrack && activeSequences.length > 0) return;
      currentTrack = normalized;
      if (normalized !== 'boss' && normalized !== 'boss3') {
        bossPhase = 1;
      }
      if (unlocked && enabled) {
        buildTrack(currentTrack);
      }
    },
    setOverdrive(active) {
      overdriveActive = !!active;
    },
    setBossPhase(phase) {
      bossPhase = phase;
      if (phase >= 3 && currentTrack === 'boss') {
        currentTrack = 'boss3';
        if (unlocked && enabled) {
          buildTrack('boss3');
        }
      }
    },
    setMuffled(val) {
      muffled = !!val;
      applyFilterState();
    },
    setTabHidden(hidden) {
      tabHidden = !!hidden;
      applyGainState();
    },
    playGameOverCadence() {
      if (!unlocked || !enabled) return;
      try {
        const transport = getTransport();
        transport.stop();
        clearSequences();
        currentTrack = 'none';
        ensureNodes();
        const now = Tone.now();
        leadSynth.triggerAttackRelease('F4', '8n', now + 0.02);
        leadSynth.triggerAttackRelease('E4', '8n', now + 0.22);
        leadSynth.triggerAttackRelease('D4', '2n', now + 0.44);
      } catch {
        // Ignore
      }
    },
    stop() {
      currentTrack = 'none';
      try {
        const transport = getTransport();
        transport.stop();
      } catch {
        // Ignore
      }
      clearSequences();
    }
  };
}
