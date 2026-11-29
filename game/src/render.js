// Ember Clash — canvas rendering. Draws the stage, both fighters (distinct
// silhouettes and colours), health and meter bars, projectiles, hit sparks,
// round banners and every screen. No images: all art is drawn shapes.

import { ARENA } from './config.js';
import { attackIsActive, centerX } from './fighters.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStage(ctx, frame) {
  // Dusk sky, distant torches, stone floor. The stage never fights the sprites.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.height);
  sky.addColorStop(0, '#1b1030');
  sky.addColorStop(0.55, '#3a1c3f');
  sky.addColorStop(0.8, '#7a2d2d');
  sky.addColorStop(1, '#120a18');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  // Moon.
  ctx.fillStyle = '#ffe9c4';
  ctx.beginPath(); ctx.arc(1060, 110, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1b1030';
  ctx.beginPath(); ctx.arc(1044, 100, 40, 0, Math.PI * 2); ctx.fill();
  // Far pillars.
  ctx.fillStyle = '#241633';
  for (const px of [120, 300, 980, 1140]) {
    ctx.fillRect(px, 300, 46, 320);
    ctx.fillRect(px - 8, 288, 62, 18);
  }
  // Torch flames, flickering.
  for (const tx of [143, 323, 1003, 1163]) {
    const flick = Math.sin(frame * 0.15 + tx) * 4;
    ctx.fillStyle = '#ff8c1a';
    ctx.beginPath(); ctx.ellipse(tx, 272 + flick, 9, 16 + flick, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.ellipse(tx, 276 + flick, 4, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Floor.
  ctx.fillStyle = '#2b2033';
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.fillStyle = '#3a2c44';
  ctx.fillRect(0, ARENA.floorY, ARENA.width, 6);
  ctx.strokeStyle = '#241a2c';
  ctx.lineWidth = 2;
  for (let x = 0; x < ARENA.width; x += 90) {
    ctx.beginPath(); ctx.moveTo(x, ARENA.floorY + 6); ctx.lineTo(x - 30, ARENA.height); ctx.stroke();
  }
  // Centre emblem.
  ctx.strokeStyle = '#4a3550';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, ARENA.floorY + 52, 44, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ff5a2a';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VS', 640, ARENA.floorY + 60);
}

function drawHealthBar(ctx, x, y, w, hp, color, flip, label, meter) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 6); ctx.fill();
  ctx.fillStyle = '#3d0a0a';
  ctx.fillRect(x, y, w, 20);
  const frac = Math.max(0, hp) / 100;
  ctx.fillStyle = hp > 30 ? color : '#ff2e2e';
  const bw = w * frac;
  if (flip) ctx.fillRect(x + w - bw, y, bw, 20);
  else ctx.fillRect(x, y, bw, 20);
  // Meter bar underneath.
  ctx.fillStyle = '#101018';
  ctx.fillRect(x, y + 24, w, 8);
  ctx.fillStyle = '#37c8ff';
  ctx.fillRect(flip ? x + w - w * (meter / 100) : x, y + 24, w * (meter / 100), 8);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(label, flip ? x + w : x, y - 8);
}

function drawFighter(ctx, f, frame) {
  const x = f.x;
  const y = f.y;
  const w = f.width;
  const h = f.height;
  const dir = f.facing;
  const cx = x + w / 2;
  ctx.save();
  // Hit flash.
  if (f.hitstun > 0 && frame % 4 < 2) ctx.globalAlpha = 0.75;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath(); ctx.ellipse(cx, ARENA.floorY + 8, 44, 9, 0, 0, Math.PI * 2); ctx.fill();

  const bob = f.onGround && Math.abs(f.vx) > 0.5 ? Math.sin(f.walkPhase * 2) * 3 : 0;
  const crouch = f.blocking ? 10 : 0;
  const lean = f.attack ? dir * 8 : 0;
  const top = y + crouch - bob * 0.3;

  // Legs.
  ctx.fillStyle = '#1c1426';
  const legSwing = f.onGround && Math.abs(f.vx) > 0.5 ? Math.sin(f.walkPhase * 2) * 10 : 0;
  ctx.fillRect(cx - 20 + legSwing, top + h - 42, 14, 42);
  ctx.fillRect(cx + 6 - legSwing, top + h - 42, 14, 42);
  // Torso — the fighter's colour, with a sash in the accent colour.
  ctx.fillStyle = f.def.color;
  roundRect(ctx, cx - 26, top + 52, 52, 56, 10); ctx.fill();
  ctx.fillStyle = f.def.accent;
  ctx.fillRect(cx - 26, top + 82, 52, 8);
  // Belt.
  ctx.fillStyle = f.def.dark;
  ctx.fillRect(cx - 26, top + 100, 52, 8);
  // Head with a distinct silhouette per fighter.
  ctx.fillStyle = f.def.skin;
  ctx.beginPath(); ctx.arc(cx, top + 32, 19, 0, Math.PI * 2); ctx.fill();
  if (f.def.id === 'kira') {
    // Kira: spiky ember hair and a headband.
    ctx.fillStyle = '#ff5a2a';
    ctx.beginPath();
    ctx.moveTo(cx - 20, top + 26); ctx.lineTo(cx - 26, top + 2); ctx.lineTo(cx - 10, top + 14);
    ctx.lineTo(cx, top - 6); ctx.lineTo(cx + 10, top + 14); ctx.lineTo(cx + 26, top + 2); ctx.lineTo(cx + 20, top + 26);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(cx - 19, top + 20, 38, 5);
  } else {
    // Bram: stone brow and a topknot.
    ctx.fillStyle = '#5b6b7a';
    ctx.fillRect(cx - 19, top + 12, 38, 10);
    ctx.beginPath(); ctx.arc(cx, top + 8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2ec4b6';
    ctx.fillRect(cx - 19, top + 22, 38, 4);
  }
  // Eyes, looking toward the foe.
  ctx.fillStyle = '#111';
  ctx.fillRect(cx + dir * 4 - 3, top + 30, 5, 5);
  ctx.fillRect(cx + dir * 12 - 3, top + 30, 5, 5);

  // Arms and weapon. The arm extends during an active attack — the reach reads.
  const armY = top + 66;
  const isActive = attackIsActive(f);
  const isHeavy = f.attack && f.attack.kind === 'heavy';
  const isSpecial = f.attack && f.attack.kind === 'special';
  const armLen = isActive ? (isHeavy ? 78 : 58) : 30;
  const armX = cx + dir * (18 + armLen / 2);
  ctx.strokeStyle = f.def.skin;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx + dir * 14, armY); ctx.lineTo(cx + dir * (18 + armLen), armY + (isHeavy ? 6 : 0)); ctx.stroke();
  if (f.def.id === 'kira') {
    // Katana: blade along the arm when attacking, sheathed at the hip otherwise.
    ctx.strokeStyle = '#e8ecf2';
    ctx.lineWidth = 5;
    const bx = cx + dir * (18 + armLen);
    ctx.beginPath(); ctx.moveTo(bx, armY); ctx.lineTo(bx + dir * (isActive ? 52 : 20), armY - (isActive ? 8 : 26)); ctx.stroke();
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx - dir * 4, armY + 2); ctx.lineTo(bx + dir * 6, armY - 2); ctx.stroke();
  } else {
    // Bram: a big stone fist.
    ctx.fillStyle = '#8b98a5';
    ctx.beginPath(); ctx.arc(cx + dir * (20 + armLen), armY + (isHeavy ? 6 : 0), isHeavy ? 17 : 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2ec4b6';
    ctx.beginPath(); ctx.arc(cx + dir * (20 + armLen), armY + (isHeavy ? 6 : 0), 6, 0, Math.PI * 2); ctx.fill();
  }
  // Block guard: a translucent shield in front.
  if (f.blocking) {
    ctx.fillStyle = 'rgba(120,200,255,0.35)';
    ctx.strokeStyle = '#9fd8ff';
    ctx.lineWidth = 3;
    roundRect(ctx, cx + dir * 30 - 8, top + 30, 16, 92, 8); ctx.fill(); ctx.stroke();
  }
  // Charging special: glow at the hand.
  if (isSpecial && f.attack.frame < 11) {
    ctx.fillStyle = f.def.projectileColor;
    ctx.globalAlpha = 0.5 + 0.4 * Math.sin(frame * 0.5);
    ctx.beginPath(); ctx.arc(cx + dir * 46, armY, 14, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawHud(ctx, match) {
  drawHealthBar(ctx, 60, 30, 480, match.p1.hp, match.p1.def.color, false, `P1 · ${match.p1.def.name} — ${match.p1.def.title}`, match.p1.meter);
  drawHealthBar(ctx, 740, 30, 480, match.p2.hp, match.p2.def.color, true, `P2 · ${match.p2.def.name} — ${match.p2.def.title}`, match.p2.meter);
  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < match.p1.wins ? '#ffd23e' : '#3a2c44';
    ctx.beginPath(); ctx.arc(560 + i * 22, 44, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < match.p2.wins ? '#ffd23e' : '#3a2c44';
    ctx.beginPath(); ctx.arc(698 - i * 22, 44, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, match.timer)), 640, 58);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = '#c9b8d6';
  ctx.fillText(`ROUND ${match.round} · FIRST TO ${ARENA.roundsToWin}`, 640, 84);
}

function drawBanner(ctx, match) {
  if (!match.banner || match.bannerFrames <= 0) return;
  ctx.save();
  ctx.fillStyle = 'rgba(10,6,16,0.55)';
  ctx.fillRect(0, 290, ARENA.width, 110);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 64px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(match.banner, 640, 368);
  ctx.restore();
}

function drawScreens(ctx, match, frame) {
  if (match.screen === 'title') {
    ctx.fillStyle = 'rgba(8,5,14,0.72)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.fillStyle = '#ff5a2a';
    ctx.font = 'bold 92px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('EMBER CLASH', 640, 210);
    ctx.fillStyle = '#9ff5e8';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('KIRA · EMBER BLADE  vs  BRAM · STONE FIST', 640, 268);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText('A two-player fighting game — best of 3 rounds, first to 2 round wins takes the match.', 640, 320);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Press  1  —  TWO PLAYERS    ·    Press  2  —  VS CPU (P2 is the computer)', 640, 390);
    ctx.fillStyle = '#e8ddf2';
    ctx.font = '19px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('P1  A/D move · W jump · S block · F jab · G heavy · H special (25 meter)', 300, 470);
    ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / special (25 meter)', 300, 502);
    ctx.fillText('Enter — start  ·  R — rematch after a match  ·  Esc — back to title', 300, 534);
    ctx.fillStyle = '#c9b8d6';
    ctx.font = '17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Jab is fast and short. Heavy reaches further and hits harder. Special throws a fireball.', 640, 590);
    ctx.fillText('Block to take only chip damage. Meter builds when you hit, get hit, or block.', 640, 618);
    if (Math.floor(frame / 30) % 2 === 0) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 22px sans-serif';
      ctx.fillText('— PRESS 1 OR 2 TO FIGHT —', 640, 668);
    }
  }
  if (match.screen === 'matchOver') {
    ctx.fillStyle = 'rgba(8,5,14,0.78)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 72px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${match.winnerName} WINS!`, 640, 300);
    const w = match.winner;
    ctx.fillStyle = '#fff';
    ctx.font = '26px sans-serif';
    ctx.fillText(`${w.def.name} · ${w.def.title} — ${w.def.blurb}`, 640, 352);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`Rounds  ${match.p1.wins} — ${match.p2.wins}`, 640, 410);
    ctx.fillStyle = '#9ff5e8';
    ctx.font = '22px sans-serif';
    ctx.fillText('Press R for a rematch, or Esc for the title screen.', 640, 470);
  }
}

export function render(ctx, match) {
  const frame = match.frame;
  ctx.save();
  if (match.shake > 0) ctx.translate((Math.random() - 0.5) * match.shake, (Math.random() - 0.5) * match.shake);
  drawStage(ctx, frame);
  // Projectiles under the fighters.
  for (const p of match.projectiles) {
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 0.45, 0, Math.PI * 2); ctx.fill();
  }
  // P2 first so P1 draws on top when they overlap (and vice versa by facing).
  drawFighter(ctx, match.p2, frame);
  drawFighter(ctx, match.p1, frame);
  // Hit sparks.
  for (const p of match.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (match.screen !== 'title') drawHud(ctx, match);
  drawBanner(ctx, match);
  drawScreens(ctx, match, frame);
  // Controls reminder during a fight.
  if (match.screen === 'fight' || match.screen === 'intro') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('P1: A/D W/S · F jab G heavy H special      P2: ←/→ ↑/↓ · , jab . heavy / special', 640, 706);
  }
}
