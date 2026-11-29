// Lantern Clash — input. Two players share one keyboard, and each
// side also gets clickable on-screen buttons, so the game plays with
// keyboard and mouse. Keys are edge-triggered for attacks (one press,
// one move) and level-triggered for walk and block.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', kick: 'Period', special: 'Slash',
};

const held = new Set();
const pressed = new Set(); // edge-triggered, consumed by the game loop

window.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  if (!e.repeat) pressed.add(e.code);
  held.add(e.code);
});
window.addEventListener('keyup', (e) => held.delete(e.code));
window.addEventListener('blur', () => { held.clear(); pressed.clear(); });

/** Read one player's intent for this frame. `keys` is P1_KEYS or P2_KEYS. */
export function readPlayer(keys) {
  const intent = {
    move: 0, // -1 left, +1 right
    jump: false,
    block: held.has(keys.block),
    jab: false,
    kick: false,
    special: false,
  };
  if (held.has(keys.left)) intent.move -= 1;
  if (held.has(keys.right)) intent.move += 1;
  if (pressed.has(keys.jump)) intent.jump = true;
  if (pressed.has(keys.jab)) intent.jab = true;
  if (pressed.has(keys.kick)) intent.kick = true;
  if (pressed.has(keys.special)) intent.special = true;
  return intent;
}

/** Mouse/touch buttons call this to inject the same intents as keys. */
export function injectButton(code) {
  pressed.add(code);
  held.add(code);
  setTimeout(() => held.delete(code), 120);
}

export function endFrame() {
  pressed.clear();
}

/** One-off keys the match loop polls: Enter starts, R restarts, C toggles CPU. */
export function wasPressed(code) {
  return pressed.has(code);
}
