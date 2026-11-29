// Ember Clash — tiny synthesized sound effects via WebAudio. No audio files:
// every sound is an oscillator burst created at play time, so the game stays
// fully offline and file-free. Audio starts only after a user gesture.

export function createAudio() {
  let ctx = null;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const audio = ensure();
    if (!audio) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audio.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + dur);
    gain.gain.setValueAtTime(vol, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  }

  return {
    unlock() { ensure(); },
    swing() { tone(320, 0.08, 'square', 0.08, 140); },
    hit() { tone(180, 0.12, 'sawtooth', 0.16, 60); },
    heavyHit() { tone(110, 0.2, 'sawtooth', 0.22, 40); },
    block() { tone(520, 0.06, 'triangle', 0.1, 380); },
    ko() { tone(90, 0.6, 'sawtooth', 0.22, 30); },
    round() { tone(660, 0.12, 'triangle', 0.12); setTimeout(() => tone(880, 0.18, 'triangle', 0.12), 130); },
  };
}
