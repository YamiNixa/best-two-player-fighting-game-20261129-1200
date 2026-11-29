// Fighter definitions: two original fighters with distinct silhouettes,
// reach and recovery. All numbers are in game units (pixels / frames at 60fps).

export const FIGHTER_DEFS = {
  kestrel: {
    id: 'kestrel',
    name: 'KESTREL',
    title: 'The Ember Swift',
    color: '#e8492f',      // crimson gi
    accent: '#ffb347',     // amber headband + scarf
    skin: '#e8b98a',
    pants: '#2b2f4a',
    height: 168,
    width: 56,
    walkSpeed: 4.4,
    jumpPower: 13.5,
    // Lean striker: fast jab, quick recovery, shorter reach.
    moves: {
      punch:   { range: 78,  damage: 6,  startup: 5,  active: 3, recovery: 11, knockback: 3,  label: 'Ember Jab' },
      kick:    { range: 102, damage: 9,  startup: 9,  active: 4, recovery: 17, knockback: 6,  label: 'Rising Knee' },
      special: { range: 128, damage: 14, startup: 15, active: 5, recovery: 26, knockback: 11, label: 'Falcon Rush', meterCost: 50 },
    },
  },
  boulder: {
    id: 'boulder',
    name: 'BOULDER',
    title: 'The Mountain Guard',
    color: '#2f9e8f',      // teal armor
    accent: '#ffd23f',     // gold belt + shoulder trim
    skin: '#c98d5f',
    pants: '#3a2f28',
    height: 178,
    width: 76,
    walkSpeed: 3.1,
    jumpPower: 12.0,
    // Heavy guard: slow swings, long reach, big damage, long recovery.
    moves: {
      punch:   { range: 86,  damage: 9,  startup: 9,  active: 4, recovery: 19, knockback: 6,  label: 'Stone Fist' },
      kick:    { range: 122, damage: 12, startup: 13, active: 4, recovery: 24, knockback: 9,  label: 'Quake Kick' },
      special: { range: 150, damage: 18, startup: 20, active: 6, recovery: 34, knockback: 14, label: 'Quake Slam', meterCost: 50 },
    },
  },
};

/** Build a live fighter from a definition, placed at x facing `facing`. */
export function createFighter(def, x, facing) {
  return {
    def,
    name: def.name,
    x,
    y: 0,                 // feet offset above ground; 0 = standing on ground
    vx: 0,
    vy: 0,
    facing,               // 1 = faces right, -1 = faces left
    hp: 100,
    maxHp: 100,
    meter: 0,             // 0..100, builds on landing / taking hits
    wins: 0,
    state: 'idle',        // idle | walk | jump | punch | kick | special | block | hit | ko
    stateTime: 0,         // frames spent in current state
    attackId: 0,          // increments each swing so one swing hits once
    attackHit: false,     // this swing already connected
    specialCooldown: 0,   // frames until special is usable again
    flash: 0,             // white hit-flash frames
    onGround: true,
  };
}

/** The move table entry for a fighter's named attack. */
export function getMove(fighter, moveName) {
  return fighter.def.moves[moveName];
}

/** Total frames an attack lasts: startup + active + recovery. */
export function moveDuration(move) {
  return move.startup + move.active + move.recovery;
}
