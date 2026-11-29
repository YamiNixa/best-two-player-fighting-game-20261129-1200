// Combat: movement, attacks, hit detection, blocking, knockback,
// hitstop and sparks. Pure logic over fighter objects; rendering lives
// in render.js. Runs at a fixed 60 ticks per second.

import { getMove, moveDuration } from './fighters.js';

export const GRAVITY = 0.7;
export const GROUND_Y = 620;   // canvas y of the arena floor
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_TIME = 60;  // seconds per round

/** One hit spark / particle for the impact effect. */
export function createSpark(x, y, color, count = 10) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 5;
    parts.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 14 + Math.random() * 10,
      maxLife: 24,
      color,
      size: 2 + Math.random() * 3,
    });
  }
  return parts;
}

/**
 * Advance one fighter for a tick. Returns a combat event or null:
 * { type: 'hit', attacker, defender, move, blocked } when an attack lands.
 */
export function updateFighter(fighter, foe, input, sparks, events) {
  fighter.stateTime += 1;
  if (fighter.flash > 0) fighter.flash -= 1;
  if (fighter.specialCooldown > 0) fighter.specialCooldown -= 1;

  // Face the foe while free to act.
  if (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'block') {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  const busy =
    fighter.state === 'punch' || fighter.state === 'kick' || fighter.state === 'special' ||
    fighter.state === 'hit' || fighter.state === 'ko';

  if (!busy && fighter.state !== 'block') {
    // --- movement ---
    if (input.move !== 0) {
      fighter.state = 'walk';
      fighter.vx = input.move * fighter.def.walkSpeed;
    } else {
      fighter.state = 'idle';
      fighter.vx = 0;
    }
    if (input.jump && fighter.onGround) {
      fighter.vy = -fighter.def.jumpPower;
      fighter.onGround = false;
      fighter.state = 'jump';
    }
    if (input.block && fighter.onGround) {
      fighter.state = 'block';
      fighter.vx = 0;
    }
    // --- attacks ---
    if (input.punch) startAttack(fighter, 'punch');
    else if (input.kick) startAttack(fighter, 'kick');
    else if (input.special && fighter.meter >= fighter.def.moves.special.meterCost && fighter.specialCooldown === 0) {
      startAttack(fighter, 'special');
    }
  }

  // --- attack active window: one hit check per swing ---
  if ((fighter.state === 'punch' || fighter.state === 'kick' || fighter.state === 'special') && !fighter.attackHit) {
    const move = getMove(fighter, fighter.state);
    if (fighter.stateTime > move.startup && fighter.stateTime <= move.startup + move.active) {
      const hit = tryHit(fighter, foe, move, sparks, events);
      if (hit) fighter.attackHit = true;
    }
  }

  // --- attack ends when its frames run out ---
  if (fighter.state === 'punch' || fighter.state === 'kick' || fighter.state === 'special') {
    const move = getMove(fighter, fighter.state);
    if (fighter.stateTime >= moveDuration(move)) {
      fighter.state = fighter.onGround ? 'idle' : 'jump';
      fighter.stateTime = 0;
    }
  }
  if (fighter.state === 'hit' && fighter.stateTime >= 12) {
    fighter.state = 'idle';
    fighter.stateTime = 0;
  }

  // --- physics ---
  fighter.vy += GRAVITY;
  fighter.x += fighter.vx;
  fighter.y += fighter.vy;
  if (fighter.y >= 0) {
    fighter.y = 0;
    fighter.vy = 0;
    fighter.onGround = true;
    if (fighter.state === 'jump') fighter.state = 'idle';
  } else {
    fighter.onGround = false;
  }

  // --- arena bounds + body push-apart so fighters never overlap ---
  const half = fighter.def.width / 2;
  fighter.x = Math.max(ARENA_LEFT + half, Math.min(ARENA_RIGHT - half, fighter.x));
  const gap = (fighter.def.width + foe.def.width) / 2 - 4;
  const dx = foe.x - fighter.x;
  if (Math.abs(dx) < gap && fighter.y === 0 && foe.y === 0) {
    const push = (gap - Math.abs(dx)) / 2;
    fighter.x -= Math.sign(dx || 1) * push;
    foe.x += Math.sign(dx || 1) * push;
  }
}

function startAttack(fighter, moveName) {
  fighter.state = moveName;
  fighter.stateTime = 0;
  fighter.vx = 0;
  fighter.attackId += 1;
  fighter.attackHit = false;
  if (moveName === 'special') {
    fighter.meter -= fighter.def.moves.special.meterCost;
    fighter.specialCooldown = 180; // 3 seconds before the next special
  }
}

/** A swing connects when the foe's body is inside the attack's reach arc. */
function tryHit(attacker, defender, move, sparks, events) {
  const reach = move.range;
  const front = attacker.x + attacker.facing * (attacker.def.width / 2);
  const defenderNear = defender.x - defender.facing * (defender.def.width / 2);
  const defenderFar = defender.x + defender.facing * (defender.def.width / 2);
  const inFront = attacker.facing === 1
    ? defenderNear <= front + reach && defenderFar >= front
    : defenderFar >= front - reach && defenderNear <= front;
  const heightOk = Math.abs(attacker.y - defender.y) < 120;
  if (!inFront || !heightOk) return false;

  const blocked = defender.state === 'block' && defender.facing === -attacker.facing;
  const impactX = attacker.x + attacker.facing * (attacker.def.width / 2 + Math.min(reach, 70));
  const impactY = GROUND_Y - attacker.y - attacker.def.height * 0.62;

  if (blocked) {
    defender.hp = Math.max(1, defender.hp - 1); // chip damage, never a K.O. by chip
    defender.x += attacker.facing * 4;
    sparks.push(...createSpark(impactX, impactY, '#7fb7ff', 8));
    events.push({ type: 'blocked', attacker, defender, move });
  } else {
    defender.hp = Math.max(0, defender.hp - move.damage);
    defender.x += attacker.facing * move.knockback;
    defender.state = defender.hp <= 0 ? 'ko' : 'hit';
    defender.stateTime = 0;
    defender.flash = 6;
    attacker.meter = Math.min(100, attacker.meter + 14);
    defender.meter = Math.min(100, defender.meter + 7);
    sparks.push(...createSpark(impactX, impactY, '#ffd23f', 14));
    events.push({ type: 'hit', attacker, defender, move, blocked: false });
  }
  return true;
}

/** Advance spark particles one tick; drop the dead ones. */
export function updateSparks(sparks) {
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.25;
    p.life -= 1;
    if (p.life <= 0) sparks.splice(i, 1);
  }
}
