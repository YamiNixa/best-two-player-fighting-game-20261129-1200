// Tiny synthesized sound effects (WebAudio, no audio files).
// Created lazily on the first user gesture so autoplay rules never block.

let ctx = null;

function audioContext() {
  if (ctx) return ctx;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioCtx();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function unlockAudio() {
  const ac = audioContext();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

/** Short oscillator blip: frequency slides from `from` to `to`. */
function blip(from, to, duration, type = 'square', volume = 0.08) {
  const ac = audioContext();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), ac.currentTime + duration);
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  } catch {
    // Sound is garnish; a failed blip never stops the fight.
  }
}

export const sfx = {
  punch() { blip(220, 70, 0.09, 'square', 0.10); },
  kick() { blip(160, 50, 0.13, 'sawtooth', 0.10); },
  block() { blip(520, 420, 0.06, 'triangle', 0.07); },
  special() { blip(180, 720, 0.22, 'sawtooth', 0.09); },
  round() { blip(440, 880, 0.18, 'triangle', 0.10); },
  ko() { blip(320, 40, 0.6, 'sawtooth', 0.12); blip(160, 30, 0.7, 'square', 0.08); },
};
