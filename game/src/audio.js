// Starfall Prospector — all sounds are synthesized with WebAudio, so the game
// ships no audio files and makes no network request. A short blip for UI, a
// two-note chime for a survey, a rising arpeggio for the completed survey,
// and a soft filtered hum while thrusting. Mute silences everything.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    thrustNodes: null,
  };

  function ensure() {
    if (audio.ctx) return audio.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
    return audio.ctx;
  }

  /** Resume the context on the first user gesture (browsers block audio before one). */
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  function tone(freq, dur, type, gain, when = 0) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    /** True once a context exists (after the first gesture). */
    get ready() { return !!audio.ctx; },
    setMuted(m) { audio.muted = m; if (m) this.stopThrust(); },
    click() { tone(660, 0.07, 'square', 0.05); },
    surveyStart() { tone(523, 0.12, 'sine', 0.09); tone(784, 0.14, 'sine', 0.09, 0.09); },
    surveyDone() {
      tone(523, 0.1, 'triangle', 0.1);
      tone(659, 0.1, 'triangle', 0.1, 0.08);
      tone(784, 0.16, 'triangle', 0.11, 0.16);
      tone(1047, 0.22, 'sine', 0.08, 0.24);
    },
    refuel() { tone(392, 0.1, 'sine', 0.07); tone(494, 0.12, 'sine', 0.07, 0.08); },
    lowFuel() { tone(220, 0.18, 'sawtooth', 0.05); tone(185, 0.2, 'sawtooth', 0.05, 0.15); },
    complete() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, i * 0.11));
    },
    startThrust() {
      if (audio.muted || audio.thrustNodes) return;
      const ctx = ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 240;
      const g = ctx.createGain();
      g.gain.value = 0.0;
      g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 0.15);
      osc.connect(filt).connect(g).connect(ctx.destination);
      osc.start();
      audio.thrustNodes = { osc, g };
    },
    stopThrust() {
      if (!audio.thrustNodes || !audio.ctx) return;
      const { osc, g } = audio.thrustNodes;
      audio.thrustNodes = null;
      g.gain.linearRampToValueAtTime(0.0001, audio.ctx.currentTime + 0.12);
      osc.stop(audio.ctx.currentTime + 0.2);
    },
  };
}
