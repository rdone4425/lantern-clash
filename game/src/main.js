// Lantern Clash — bootstrap: canvas sizing, the fixed-timestep loop,
// and the on-screen buttons that let the mouse play too.
import { VIEW_W, VIEW_H } from './config.js';
import { Match } from './match.js';
import { draw } from './render.js';
import { endFrame, injectButton, P1_KEYS, P2_KEYS } from './input.js';
import { unlockAudio } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const match = new Match();
applyShot(match, new URLSearchParams(window.location.search));

// Expose the match for automated play-testing (and curious players).
window.__match = match;

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now) {
  acc += Math.min(100, now - last);
  last = now;
  while (acc >= STEP) {
    match.update();
    endFrame();
    acc -= STEP;
  }
  draw(ctx, match);
  requestAnimationFrame(frame);
}

// First gesture unlocks sound; the game needs no click to start.
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

// On-screen buttons: each side gets jump / jab / sweep / burst / block.
document.querySelectorAll('[data-key]').forEach((btn) => {
  const code = btn.dataset.key;
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    unlockAudio();
    injectButton(code);
  });
});

// Announce round results for screen readers.
setInterval(() => {
  if (!status) return;
  const m = match;
  status.textContent =
    m.phase === 'matchEnd' && m.winner ? `${m.winner.name} wins the match.` :
    m.phase === 'roundEnd' && m.roundWinner ? `${m.roundWinner.name} takes round ${m.round}.` :
    `Ember ${m.p1.hp} health, Boulder ${m.p2.hp} health, ${m.timerText} seconds left.`;
}, 1000);

requestAnimationFrame(frame);
