// Sunset Ridge GP — tiny WebAudio sound kit: engine hum tied to speed,
// a countdown beep, a lap chime and a finish fanfare. All synthesised, no files.

export function createSoundKit() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;

  function ensure() {
    if (ctx) return true;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engineOsc = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineGain.gain.value = 0;
      engineOsc.connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function beep(freq, seconds, type = 'square', volume = 0.08, when = 0) {
    if (!ensure()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, ctx.currentTime + when);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + when);
    osc.stop(ctx.currentTime + when + seconds);
  }

  return {
    unlock() { ensure(); },
    setEngine(speedRatio, drifting) {
      if (!ctx || !engineOsc) return;
      engineOsc.frequency.value = 55 + speedRatio * 165 + (drifting ? 22 : 0);
      engineGain.gain.value = 0.012 + speedRatio * 0.02;
    },
    countdown(final) { beep(final ? 880 : 440, final ? 0.34 : 0.14); },
    lap() { beep(660, 0.12, 'triangle', 0.09); beep(990, 0.18, 'triangle', 0.09, 0.1); },
    fanfare() {
      [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.22, 'triangle', 0.1, i * 0.13));
    },
    scrape() { beep(140, 0.08, 'sawtooth', 0.05); },
  };
}
