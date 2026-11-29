// Rendering: canvas 2D drawing of the arena, HUD, fighters, sparks and
// screens. All art is procedural — no image files. Canvas is 1280 x 720.

import { GROUND_Y } from './combat.js';

const W = 1280;
const H = 720;

/** Dusk rooftop arena: sky, ember sun, skyline, rooftop floor, braziers. */
export function drawArena(ctx, time) {
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#1a1033');
  sky.addColorStop(0.55, '#57204a');
  sky.addColorStop(1, '#c65a2e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y + 4);

  // Ember sun
  const sun = ctx.createRadialGradient(960, 300, 10, 960, 300, 150);
  sun.addColorStop(0, 'rgba(255, 190, 90, 0.95)');
  sun.addColorStop(0.4, 'rgba(255, 120, 60, 0.55)');
  sun.addColorStop(1, 'rgba(255, 120, 60, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(780, 120, 360, 360);
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.arc(960, 300, 52, 0, Math.PI * 2);
  ctx.fill();

  // Far skyline
  ctx.fillStyle = '#241636';
  drawSkyline(ctx, 0, 430, [90, 140, 70, 170, 110, 150, 80, 130, 160, 90, 120]);
  // Near skyline
  ctx.fillStyle = '#170e26';
  drawSkyline(ctx, 0, 500, [120, 80, 150, 100, 180, 90, 140, 110, 170, 95, 130, 85]);
  // Windows
  ctx.fillStyle = 'rgba(255, 200, 110, 0.5)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % 1240 + 20;
    const y = 470 + ((i * 67) % 60);
    ctx.fillRect(x, y, 5, 7);
  }

  // Rooftop floor
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  floor.addColorStop(0, '#3d2b3f');
  floor.addColorStop(1, '#241a2e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let x = 0; x < W; x += 80) ctx.fillRect(x, GROUND_Y + 8, 2, H - GROUND_Y - 8);
  ctx.fillStyle = 'rgba(255, 180, 90, 0.25)';
  ctx.fillRect(0, GROUND_Y, W, 3);

  // Braziers at both edges
  drawBrazier(ctx, 40, GROUND_Y, time);
  drawBrazier(ctx, W - 40, GROUND_Y, time);
}

function drawSkyline(ctx, x0, base, heights) {
  let x = x0;
  for (const h of heights) {
    ctx.fillRect(x, base - h, 100, h);
    x += 112;
  }
}

function drawBrazier(ctx, x, base, time) {
  const flick = Math.sin(time / 130 + x) * 3;
  ctx.fillStyle = '#1c1420';
  ctx.fillRect(x - 14, base - 34, 28, 34);
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath();
  ctx.moveTo(x - 10, base - 34);
  ctx.quadraticCurveTo(x + flick, base - 62, x + 8, base - 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.moveTo(x - 5, base - 34);
  ctx.quadraticCurveTo(x - flick, base - 50, x + 5, base - 34);
  ctx.closePath();
  ctx.fill();
}

/** Health bars, names, round pips, timer and meter bars. */
export function drawHud(ctx, p1, p2, timeLeft, roundNumber) {
  drawHealthBar(ctx, 40, 26, 500, 26, p1, false);
  drawHealthBar(ctx, 740, 26, 500, 26, p2, true);
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText(p1.name, 290, 78);
  ctx.fillText(p2.name, 990, 78);
  // Round-win pips
  drawPips(ctx, 40, 84, p1.wins);
  drawPips(ctx, 1240, 84, p2.wins);
  // Timer
  ctx.fillStyle = '#141021';
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 44, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), 640, 55);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('ROUND ' + roundNumber, 640, 92);
  // Meter bars
  drawMeter(ctx, 40, 100, 220, p1);
  drawMeter(ctx, 1020, 100, 220, p2);
  drawMeterLabel(ctx, 40, 'left', p1);
  drawMeterLabel(ctx, 1240, 'right', p2);
}

function drawMeterLabel(ctx, x, align, fighter) {
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = align;
  if (fighter.meter >= 100) {
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('SPECIAL READY', x, 128);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText('SPECIAL ' + Math.floor(fighter.meter) + '%', x, 128);
  }
}

function drawHealthBar(ctx, x, y, w, h, fighter, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const frac = Math.max(0, fighter.hp / fighter.maxHp);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#ffcf3f');
  grad.addColorStop(0.5, '#ff9a3c');
  grad.addColorStop(1, '#e8492f');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w * (1 - frac), y, w * frac, h);
  else ctx.fillRect(x, y, w * frac, h);
  // Damage flash edge
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function drawPips(ctx, x, y, wins) {
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 22, y, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? '#ffd23f' : 'rgba(255,255,255,0.18)';
    ctx.fill();
    ctx.strokeStyle = '#ffb347';
    ctx.stroke();
  }
}

function drawMeter(ctx, x, y, w, fighter) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, 12);
  ctx.fillStyle = '#12333a';
  ctx.fillRect(x, y, w, 8);
  const frac = fighter.meter / 100;
  ctx.fillStyle = frac >= 1 ? '#ffd23f' : '#2f9e8f';
  ctx.fillRect(x, y, w * frac, 8);
}

/** One fighter, drawn procedurally facing right before the facing flip. */
export function drawFighter(ctx, fighter, time) {
  const def = fighter.def;
  const h = def.height;
  const flash = fighter.flash > 0;
  const body = flash ? '#ffffff' : def.color;
  const accent = flash ? '#ffffff' : def.accent;
  const skin = flash ? '#ffffff' : def.skin;
  const pants = flash ? '#ffffff' : def.pants;

  ctx.save();
  ctx.translate(fighter.x, GROUND_Y - fighter.y);
  ctx.scale(fighter.facing, 1);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, def.width * 0.7, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (fighter.state === 'ko') {
    drawKnockedOut(ctx, body, pants, skin, h);
    ctx.restore();
    return;
  }

  const bob = fighter.state === 'idle' ? Math.sin(time / 300 + fighter.x) * 2 : 0;
  const lean = fighter.state === 'hit' ? -0.25 : fighter.state === 'walk' ? 0.08 : 0;
  ctx.rotate(lean);

  const hipY = -h * 0.48 + bob;
  const shoulderY = -h * 0.82 + bob;
  const headY = -h * 0.94 + bob;

  drawLegs(ctx, fighter, pants, skin, hipY, h, time);
  drawTorso(ctx, fighter, body, accent, hipY, shoulderY, h);
  drawHead(ctx, fighter, skin, accent, headY, h);
  drawArms(ctx, fighter, body, skin, shoulderY, h, time);

  // Special aura
  if (fighter.state === 'special') {
    ctx.strokeStyle = 'rgba(255, 210, 63, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -h * 0.55, h * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawLegs(ctx, fighter, pants, skin, hipY, h, time) {
  const t = time / 160;
  let frontBend = 0;
  let backBend = 0;
  let frontLift = 0;
  if (fighter.state === 'walk') {
    frontBend = Math.sin(t) * 14;
    backBend = Math.sin(t + Math.PI) * 14;
  } else if (fighter.state === 'jump') {
    frontBend = -18;
    backBend = 22;
    frontLift = -14;
  } else if (fighter.state === 'kick') {
    // Front leg extended: drawn in drawArms' place below via leg line.
    drawLimb(ctx, 0, hipY, 66, hipY + 6, pants, 13);
    drawLimb(ctx, -6, hipY, -16, 0, pants, 13);
    return;
  }
  drawLimb(ctx, 4, hipY, 14 + frontBend, frontLift, pants, 13);
  drawLimb(ctx, -6, hipY, -14 + backBend, 0, pants, 13);
}

function drawTorso(ctx, fighter, body, accent, hipY, shoulderY, h) {
  const wide = fighter.def.id === 'boulder';
  const w = wide ? 58 : 34;
  ctx.fillStyle = body;
  roundRect(ctx, -w / 2, shoulderY, w, hipY - shoulderY + 4, 8);
  ctx.fill();
  // Belt / sash
  ctx.fillStyle = accent;
  ctx.fillRect(-w / 2, hipY - 8, w, 8);
  if (wide) {
    // Shoulder pads
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-w / 2 + 2, shoulderY + 8, 12, 0, Math.PI * 2);
    ctx.arc(w / 2 - 2, shoulderY + 8, 12, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Flowing scarf trailing behind
    ctx.strokeStyle = accent;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 4, shoulderY + 6);
    ctx.quadraticCurveTo(-w / 2 - 26, shoulderY + 14, -w / 2 - 44, shoulderY + 4);
    ctx.stroke();
  }
}

function drawHead(ctx, fighter, skin, accent, headY, h) {
  const r = fighter.def.id === 'boulder' ? 17 : 15;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(4, headY, r, 0, Math.PI * 2);
  ctx.fill();
  if (fighter.def.id === 'kestrel') {
    // Headband + tails
    ctx.fillStyle = accent;
    ctx.fillRect(-r + 2, headY - r + 2, r * 2, 6);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r + 2, headY - r + 4);
    ctx.lineTo(-r - 22, headY - r - 6);
    ctx.moveTo(-r + 2, headY - r + 4);
    ctx.lineTo(-r - 18, headY - r + 12);
    ctx.stroke();
    // Hair spike
    ctx.fillStyle = '#2b1d16';
    ctx.beginPath();
    ctx.moveTo(-8, headY - r + 2);
    ctx.lineTo(2, headY - r - 12);
    ctx.lineTo(12, headY - r + 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Topknot + jaw guard
    ctx.fillStyle = '#1c1420';
    ctx.beginPath();
    ctx.arc(4, headY - r + 2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(-r + 6, headY + r - 6, r * 2 - 6, 5);
  }
  // Eye
  ctx.fillStyle = '#141021';
  ctx.fillRect(10, headY - 4, 4, 4);
}

function drawArms(ctx, fighter, body, skin, shoulderY, h, time) {
  const wide = fighter.def.id === 'boulder';
  const armW = wide ? 13 : 10;
  const st = fighter.state;
  if (st === 'punch') {
    // Front arm fully extended, back arm guarding
    drawLimb(ctx, 6, shoulderY + 8, 62, shoulderY + 2, skin, armW);
    drawLimb(ctx, -6, shoulderY + 8, -14, shoulderY + 26, body, armW);
  } else if (st === 'kick') {
    // Arms swing back for balance
    drawLimb(ctx, 6, shoulderY + 8, -10, shoulderY + 30, body, armW);
    drawLimb(ctx, -6, shoulderY + 8, -18, shoulderY + 20, skin, armW);
  } else if (st === 'special') {
    // Both arms thrust forward
    drawLimb(ctx, 6, shoulderY + 6, 68, shoulderY - 2, skin, armW);
    drawLimb(ctx, -4, shoulderY + 14, 58, shoulderY + 16, skin, armW);
  } else if (st === 'block') {
    // Forearms crossed in front of the chest
    drawLimb(ctx, 6, shoulderY + 8, 26, shoulderY + 26, skin, armW);
    drawLimb(ctx, -6, shoulderY + 8, 18, shoulderY + 32, skin, armW);
  } else if (st === 'hit') {
    // Arms flung up
    drawLimb(ctx, 6, shoulderY + 8, 22, shoulderY - 22, skin, armW);
    drawLimb(ctx, -6, shoulderY + 8, -14, shoulderY - 26, skin, armW);
  } else {
    // Guard: front fist up, back fist at chin
    const sway = Math.sin(time / 280) * 2;
    drawLimb(ctx, 6, shoulderY + 8, 20, shoulderY + 22 + sway, skin, armW);
    drawLimb(ctx, -6, shoulderY + 8, -8, shoulderY + 26 - sway, body, armW);
  }
}

function drawKnockedOut(ctx, body, pants, skin, h) {
  // Lying flat on the floor, head to the left
  ctx.fillStyle = pants;
  roundRect(ctx, -h * 0.42, -12, h * 0.42, 20, 8);
  ctx.fill();
  ctx.fillStyle = body;
  roundRect(ctx, -h * 0.05, -16, h * 0.42, 24, 8);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(-h * 0.46, -6, 13, 0, Math.PI * 2);
  ctx.fill();
  // X eyes
  ctx.strokeStyle = '#141021';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-h * 0.46 - 5, -11); ctx.lineTo(-h * 0.46 + 1, -5);
  ctx.moveTo(-h * 0.46 + 1, -11); ctx.lineTo(-h * 0.46 - 5, -5);
  ctx.stroke();
}

function drawLimb(ctx, x1, y1, x2, y2, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Hit sparks: bright star bursts that fade over ~24 frames. */
export function drawSparks(ctx, sparks) {
  for (const p of sparks) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * alpha + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Big centered banner text with a dark outline. */
export function drawBanner(ctx, text, subtext, color = '#ffd23f') {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 96px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.strokeText(text, W / 2, H / 2 - 10);
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, H / 2 - 10);
  if (subtext) {
    ctx.font = 'bold 30px sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(subtext, W / 2, H / 2 + 44);
    ctx.fillStyle = '#fff';
    ctx.fillText(subtext, W / 2, H / 2 + 44);
  }
  ctx.restore();
}

/** Title / start screen with the full control scheme. */
export function drawMenu(ctx, time) {
  drawArena(ctx, time);
  ctx.fillStyle = 'rgba(10, 8, 20, 0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 92px sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('EMBER CLASH', W / 2, 150);
  ctx.fillText('EMBER CLASH', W / 2, 150);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('A two-player rooftop brawl — first to win 2 rounds takes the match', W / 2, 196);

  // Fighter cards
  drawFighterCard(ctx, 300, 250, 'KESTREL', 'The Ember Swift', '#e8492f', 'Fast jab · quick recovery');
  drawFighterCard(ctx, 980, 250, 'BOULDER', 'The Mountain Guard', '#2f9e8f', 'Long reach · heavy hits');
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('VS', W / 2, 330);

  // Controls
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#e8492f';
  ctx.fillText('PLAYER 1 — KESTREL', 190, 470);
  ctx.fillStyle = '#2f9e8f';
  ctx.fillText('PLAYER 2 — BOULDER', 740, 470);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  const p1 = ['A / D — move', 'W — jump', 'S — block (hold)', 'F — punch', 'G — kick', 'H — special (needs full meter)'];
  const p2 = ['← / → — move', '↑ — jump', '↓ — block (hold)', ', — punch', '. — kick', '/ — special (needs full meter)'];
  p1.forEach((line, i) => ctx.fillText(line, 190, 500 + i * 28));
  p2.forEach((line, i) => ctx.fillText(line, 740, 500 + i * 28));

  ctx.textAlign = 'center';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = Math.floor(time / 500) % 2 === 0 ? '#ffd23f' : '#fff';
  ctx.fillText('Press ENTER or click to fight', W / 2, 690);
}

function drawFighterCard(ctx, x, y, name, title, color, note) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x - 160, y - 40, 320, 150);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(x - 160, y - 40, 320, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(name, x, y + 8);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 19px sans-serif';
  ctx.fillText(title, x, y + 38);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = '#cccccc';
  ctx.fillText(note, x, y + 66);
}

/** Match-end screen: the winner's name and the rematch prompt. */
export function drawMatchEnd(ctx, winnerName, time) {
  ctx.fillStyle = 'rgba(10, 8, 20, 0.6)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText(winnerName, W / 2, 320);
  ctx.fillText(winnerName, W / 2, 320);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('WINS THE MATCH', W / 2, 380);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = Math.floor(time / 500) % 2 === 0 ? '#ffd23f' : '#fff';
  ctx.fillText('Press ENTER for a rematch — or ESC for the menu', W / 2, 460);
}
