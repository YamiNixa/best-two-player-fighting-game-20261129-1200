// Ember Clash — game entry point: fixed-timestep loop, round flow
// (menu → round intro → fight → round end → match end) and the
// ?shot= demo hook used to capture deterministic screenshots.

import { createFighter, FIGHTER_DEFS } from './fighters.js';
import { createInput, readPlayerInput, P1_KEYS, P2_KEYS } from './input.js';
import { updateFighter, updateSparks, GROUND_Y, ROUND_TIME } from './combat.js';
import { drawArena, drawHud, drawFighter, drawSparks, drawBanner, drawMenu, drawMatchEnd } from './render.js';
import { sfx, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = createInput();
input.attach();

const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot'); // start | play | end — screenshot hook only

const game = {
  phase: 'menu',        // menu | intro | fight | roundEnd | matchEnd
  phaseTime: 0,         // frames in current phase
  round: 1,
  timeLeft: ROUND_TIME,
  timeAccumulator: 0,   // frames of fight time banked toward one second
  hitstop: 0,           // frozen frames after a clean hit
  frozen: false,        // shot hook: hold one rendered frame
  roundWinner: null,
  roundEndReason: '',
  matchWinner: null,
  p1: createFighter(FIGHTER_DEFS.kestrel, 420, 1),
  p2: createFighter(FIGHTER_DEFS.boulder, 860, -1),
  sparks: [],
};

function announce(text) {
  statusEl.textContent = text;
}

function resetFighters() {
  game.p1 = createFighter(FIGHTER_DEFS.kestrel, 420, 1);
  game.p2 = createFighter(FIGHTER_DEFS.boulder, 860, -1);
  game.p1.wins = game.p2.wins = 0;
  game.sparks = [];
}

function startMatch() {
  resetFighters();
  game.round = 1;
  startRound();
  announce('Round 1. Kestrel versus Boulder.');
}

function startRound() {
  game.p1 = createFighter(FIGHTER_DEFS.kestrel, 420, 1);
  game.p2 = createFighter(FIGHTER_DEFS.boulder, 860, -1);
  // Wins carry across rounds.
  game.p1.wins = winsOf(game.p1);
  game.p2.wins = winsOf(game.p2);
  game.sparks = [];
  game.timeLeft = ROUND_TIME;
  game.timeAccumulator = 0;
  game.phase = 'intro';
  game.phaseTime = 0;
  sfx.round();
}

// Wins are stored on the match object so a fresh fighter keeps them.
let matchWins = { p1: 0, p2: 0 };
function winsOf(fighter) {
  return fighter === game.p1 ? matchWins.p1 : matchWins.p2;
}

function endRound(winner, reason) {
  game.roundWinner = winner;
  game.roundEndReason = reason;
  game.phase = 'roundEnd';
  game.phaseTime = 0;
  if (winner === game.p1) matchWins.p1 += 1;
  else if (winner === game.p2) matchWins.p2 += 1;
  game.p1.wins = matchWins.p1;
  game.p2.wins = matchWins.p2;
  if (reason === 'K.O.') sfx.ko();
  announce(`${reason} — ${winner ? winner.name + ' takes round ' + game.round : 'draw round'}.`);
}

function endMatch(winner) {
  game.matchWinner = winner;
  game.phase = 'matchEnd';
  game.phaseTime = 0;
  announce(`${winner.name} wins the match.`);
}

function handleCombatEvents(events) {
  for (const event of events) {
    if (event.type === 'hit') {
      game.hitstop = 5;
      if (event.move === game.p1.def.moves.special || event.move === game.p2.def.moves.special) sfx.special();
      else if (event.move.damage >= 9) sfx.kick();
      else sfx.punch();
      if (event.defender.hp <= 0) endRound(event.attacker, 'K.O.');
    } else if (event.type === 'blocked') {
      game.hitstop = 2;
      sfx.block();
    }
  }
}

function updateFight() {
  if (game.hitstop > 0) {
    game.hitstop -= 1;
    return;
  }
  const p1Input = readPlayerInput(input, P1_KEYS);
  const p2Input = readPlayerInput(input, P2_KEYS);
  const events = [];
  updateFighter(game.p1, game.p2, p1Input, game.sparks, events);
  updateFighter(game.p2, game.p1, p2Input, game.sparks, events);
  updateSparks(game.sparks);
  handleCombatEvents(events);
  if (game.phase !== 'fight') return; // a K.O. ended the round mid-tick

  // Round timer
  game.timeAccumulator += 1;
  if (game.timeAccumulator >= 60) {
    game.timeAccumulator = 0;
    game.timeLeft -= 1;
  }
  if (game.timeLeft <= 0) {
    const winner = game.p1.hp === game.p2.hp ? null
      : game.p1.hp > game.p2.hp ? game.p1 : game.p2;
    endRound(winner, 'TIME UP');
  }
}

function update() {
  game.phaseTime += 1;
  if (game.phase === 'menu') {
    if (input.wasPressed('Enter') || input.wasPressed('Space')) {
      input.consumePress('Enter');
      input.consumePress('Space');
      unlockAudio();
      matchWins = { p1: 0, p2: 0 };
      startMatch();
    }
  } else if (game.phase === 'intro') {
    if (game.phaseTime >= 75) {
      game.phase = 'fight';
      game.phaseTime = 0;
    }
  } else if (game.phase === 'fight') {
    updateFight();
  } else if (game.phase === 'roundEnd') {
    updateSparks(game.sparks);
    if (game.phaseTime >= 150) {
      if (game.p1.wins >= 2 || game.p2.wins >= 2) {
        endMatch(game.p1.wins >= 2 ? game.p1 : game.p2);
      } else {
        game.round += 1;
        startRound();
      }
    }
  } else if (game.phase === 'matchEnd') {
    if (input.wasPressed('Enter')) {
      input.consumePress('Enter');
      matchWins = { p1: 0, p2: 0 };
      startMatch();
    } else if (input.wasPressed('Escape')) {
      input.consumePress('Escape');
      game.phase = 'menu';
      game.phaseTime = 0;
    }
  }
  if (input.wasPressed('Escape') && game.phase !== 'menu' && game.phase !== 'matchEnd') {
    input.consumePress('Escape');
    game.phase = 'menu';
    game.phaseTime = 0;
  }
}

function render(time) {
  if (game.phase === 'menu') {
    drawMenu(ctx, time);
    return;
  }
  drawArena(ctx, time);
  drawHud(ctx, game.p1, game.p2, game.timeLeft, game.round);
  drawFighter(ctx, game.p2, time);
  drawFighter(ctx, game.p1, time);
  drawSparks(ctx, game.sparks);
  if (game.phase === 'intro') {
    if (game.phaseTime < 45) drawBanner(ctx, 'ROUND ' + game.round, game.p1.name + '  VS  ' + game.p2.name);
    else drawBanner(ctx, 'FIGHT!', '', '#ff5a3c');
  } else if (game.phase === 'roundEnd') {
    const reason = game.roundEndReason;
    drawBanner(ctx, reason, game.roundWinner ? game.roundWinner.name + ' takes the round' : 'Draw round', reason === 'K.O.' ? '#ff3b30' : '#ffd23f');
  } else if (game.phase === 'matchEnd') {
    drawMatchEnd(ctx, game.matchWinner.name, time);
  }
}

// --- screenshot demo hook: deterministic states, frozen after one frame ---
function applyShotMode() {
  if (!shotMode) return;
  if (shotMode === 'start') {
    game.phase = 'menu';
  } else if (shotMode === 'play') {
    matchWins = { p1: 1, p2: 0 };
    startMatch();
    game.p1.wins = 1;
    game.phase = 'fight';
    game.phaseTime = 30;
    game.timeLeft = 47;
    game.p1.hp = 78;
    game.p2.hp = 62;
    game.p1.meter = 64;
    game.p2.meter = 100;
    game.p1.x = 560;
    game.p2.x = 720;
    game.p2.state = 'kick';
    game.p2.stateTime = 13; // mid-swing, leg extended
    game.p1.state = 'block';
    game.p1.stateTime = 5;
    game.sparks.push(...Array.from({ length: 8 }, (_, i) => ({
      x: 640 + (i - 4) * 6, y: 470 - Math.abs(i - 4) * 8,
      vx: (i - 4) * 0.8, vy: -1.5, life: 18, maxLife: 24, color: '#ffd23f', size: 3,
    })));
  } else if (shotMode === 'end') {
    matchWins = { p1: 1, p2: 1 };
    startMatch();
    game.p1.wins = 1;
    game.p2.wins = 1;
    game.round = 3;
    game.p1.hp = 34;
    game.p2.hp = 0;
    game.p2.state = 'ko';
    game.p2.stateTime = 20;
    game.p1.x = 640;
    game.p2.x = 780;
    game.phase = 'roundEnd';
    game.phaseTime = 40;
    game.roundWinner = game.p1;
    game.roundEndReason = 'K.O.';
    game.timeLeft = 23;
  }
  game.frozen = true;
}

canvas.addEventListener('click', () => {
  unlockAudio();
  if (game.phase === 'menu') {
    matchWins = { p1: 0, p2: 0 };
    startMatch();
  } else if (game.phase === 'matchEnd') {
    matchWins = { p1: 0, p2: 0 };
    startMatch();
  }
});

applyShotMode();

// Fixed 60fps timestep; render every animation frame.
let last = performance.now();
let accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(100, now - last);
  last = now;
  accumulator += dt;
  while (accumulator >= 1000 / 60) {
    accumulator -= 1000 / 60;
    if (!game.frozen) update();
  }
  render(now);
}
requestAnimationFrame(frame);
