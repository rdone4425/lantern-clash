// Lantern Clash — sound. Everything is synthesized with WebAudio:
// no audio files, no network, nothing to download. The context is
// created on the first user gesture; in a headless browser it simply
// stays silent instead of throwing.
let ctx = null;
let musicTimer = null;

function audio() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = audio();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  startMusic();
}

function tone(freq, dur, type, vol, slideTo) {
  const c = audio();
  if (!c) return;
  try {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  } catch { /* silent in headless runs */ }
}

function noise(dur, vol, lowpass) {
  const c = audio();
  if (!c) return;
  try {
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  } catch { /* silent */ }
}

export const sfx = {
  jab() { noise(0.08, 0.25, 1800); tone(220, 0.07, 'square', 0.12, 90); },
  kick() { noise(0.14, 0.35, 900); tone(140, 0.12, 'square', 0.18, 55); },
  special() { tone(520, 0.25, 'sawtooth', 0.14, 1400); noise(0.2, 0.15, 3000); },
  block() { tone(880, 0.06, 'triangle', 0.2); tone(1320, 0.05, 'triangle', 0.1); },
  hit() { noise(0.1, 0.3, 1200); tone(180, 0.1, 'square', 0.16, 70); },
  jump() { tone(300, 0.12, 'sine', 0.1, 620); },
  ko() { tone(98, 0.7, 'sawtooth', 0.22, 49); noise(0.5, 0.3, 500); },
  round() { tone(523, 0.12, 'triangle', 0.2); setTimeout(() => tone(784, 0.2, 'triangle', 0.2), 130); },
};

// A slow pentatonic pluck loop, quiet under the fight. One timer,
// one note at a time, so it never gets in the way.
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440];
let musicStep = 0;
function startMusic() {
  if (musicTimer || !audio()) return;
  musicTimer = setInterval(() => {
    if (!ctx || ctx.state !== 'running') return;
    musicStep++;
    if (musicStep % 2 === 0) {
      const note = SCALE[Math.floor(Math.random() * SCALE.length)];
      tone(note, 0.5, 'triangle', 0.045);
    }
  }, 420);
}
