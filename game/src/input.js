// Keyboard input: two players share one keyboard.
// P1: A/D move, W jump, S block, F punch, G kick, H special.
// P2: Arrow keys move/jump/block, Comma punch, Period kick, Slash special.
// Enter / click starts the game and rematches. Escape returns to the menu.

export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'Comma',
  kick: 'Period',
  special: 'Slash',
};

const PREVENT_DEFAULT = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Slash',
]);

/** Tracks held keys and edge-triggered presses (consumed once per press). */
export function createInput() {
  const held = new Set();
  const pressed = new Set();
  const input = {
    held,
    /** True only on the frame the key went down; call consumePress to clear. */
    wasPressed(code) {
      return pressed.has(code);
    },
    consumePress(code) {
      pressed.delete(code);
    },
    isHeld(code) {
      return held.has(code);
    },
    attach() {
      window.addEventListener('keydown', (event) => {
        if (PREVENT_DEFAULT.has(event.code)) event.preventDefault();
        if (!event.repeat) pressed.add(event.code);
        held.add(event.code);
      });
      window.addEventListener('keyup', (event) => {
        held.delete(event.code);
      });
      window.addEventListener('blur', () => {
        held.clear();
      });
    },
  };
  return input;
}

/** Read a player's held movement + pressed attacks from the key map. */
export function readPlayerInput(input, keyMap) {
  const out = {
    move: 0,          // -1 left, +1 right
    jump: false,      // edge-triggered
    block: false,     // held
    punch: false,     // edge-triggered
    kick: false,
    special: false,
  };
  if (input.isHeld(keyMap.left)) out.move -= 1;
  if (input.isHeld(keyMap.right)) out.move += 1;
  if (input.isHeld(keyMap.block)) out.block = true;
  if (input.wasPressed(keyMap.jump)) { out.jump = true; input.consumePress(keyMap.jump); }
  if (input.wasPressed(keyMap.punch)) { out.punch = true; input.consumePress(keyMap.punch); }
  if (input.wasPressed(keyMap.kick)) { out.kick = true; input.consumePress(keyMap.kick); }
  if (input.wasPressed(keyMap.special)) { out.special = true; input.consumePress(keyMap.special); }
  return out;
}
