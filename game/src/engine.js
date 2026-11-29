// Ember Clash — match engine. Owns the fight: movement, jumping, blocking,
// attacks and their hitboxes, projectiles, hitstop, particles, the round timer,
// best-of-3 rounds, KO and the match winner. Rendering lives in render.js.

import { ARENA, MOVES, PHYSICS } from './config.js';
import { attackIsActive, attackIsDone, attackMove, attackReach, centerX, createFighter, resetFighterForRound, startAttack } from './fighters.js';

export function createMatch() {
  const match = {
    screen: 'title', // title | intro | fight | roundEnd | matchOver
    mode: 'versus', // versus (2P) or cpu (P2 is AI)
    p1: createFighter('kira', 1, 380),
    p2: createFighter('bram', 2, 820),
    timer: ARENA.roundTime,
    timerFrames: 0,
    round: 1,
    banner: '',
    bannerFrames: 0,
    hitstop: 0,
    shake: 0,
    projectiles: [],
    particles: [],
    winner: null,
    winnerName: '',
    frame: 0,
    frozen: false, // screenshot mode: draw a staged frame without advancing
  };
  return match;
}

export function startMatch(match, mode) {
  match.mode = mode;
  match.round = 1;
  match.p1.wins = 0;
  match.p2.wins = 0;
  match.winner = null;
  match.winnerName = '';
  startRound(match);
}

export function startRound(match) {
  resetFighterForRound(match.p1, 380);
  resetFighterForRound(match.p2, 820);
  match.timer = ARENA.roundTime;
  match.timerFrames = 0;
  match.projectiles = [];
  match.particles = [];
  match.hitstop = 0;
  match.shake = 0;
  match.screen = 'intro';
  match.banner = `ROUND ${match.round}`;
  match.bannerFrames = 90;
}

function spawnSparks(match, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 6;
    match.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 14 + Math.floor(Math.random() * 10),
      maxLife: 24,
      color,
      size: 3 + Math.random() * 5,
    });
  }
}

function applyHit(match, attacker, defender, move, damage, audio) {
  const blocked = defender.blocking && defender.onGround && defender.facing === -attacker.facing;
  if (blocked) {
    defender.hp = Math.max(0, defender.hp - 1);
    defender.blockstun = 10;
    defender.meter = Math.min(100, defender.meter + 6);
    spawnSparks(match, centerX(defender) - defender.facing * 30, defender.y + 70, '#9fd8ff', 6);
    audio.block();
    return;
  }
  defender.hp = Math.max(0, defender.hp - damage);
  defender.hitstun = move.kind === 'heavy' ? 20 : 13;
  defender.attack = null;
  defender.vx = attacker.facing * move.knockback;
  defender.meter = Math.min(100, defender.meter + 5);
  attacker.meter = Math.min(100, attacker.meter + move.meterGain);
  match.hitstop = move.kind === 'heavy' ? 7 : 4;
  match.shake = move.kind === 'heavy' ? 9 : 5;
  spawnSparks(match, centerX(defender) - defender.facing * 34, defender.y + 74, '#ffe14d', move.kind === 'heavy' ? 16 : 10);
  if (move.kind === 'heavy') audio.heavyHit(); else audio.hit();
}

function tryMeleeHit(match, attacker, defender, audio) {
  if (!attacker.attack || attacker.hasHit || !attackIsActive(attacker)) return;
  const move = attackMove(attacker);
  const reach = attackReach(attacker);
  const ax = centerX(attacker) + attacker.facing * reach;
  const dx = centerX(defender);
  const gap = Math.abs(dx - ax);
  const verticalOverlap = Math.abs((defender.y + defender.height / 2) - (attacker.y + attacker.height / 2)) < 110;
  if (gap < 62 && verticalOverlap) {
    attacker.hasHit = true;
    const dmg = attacker.attack.kind === 'jab' ? attacker.def.jabDamage : attacker.def.heavyDamage;
    applyHit(match, attacker, defender, { ...move, kind: attacker.attack.kind }, dmg, audio);
  }
}

function updateFighter(match, f, foe, keys, input, audio, isCpu) {
  // Stun locks the fighter out of acting.
  if (f.hitstun > 0) { f.hitstun--; f.attack = null; }
  if (f.blockstun > 0) f.blockstun--;
  const busy = f.attack !== null || f.hitstun > 0 || f.blockstun > 0;

  // Face the opponent, always.
  f.facing = centerX(foe) >= centerX(f) ? 1 : -1;

  // Blocking: hold block on the ground, standing still.
  f.blocking = !busy && f.onGround && input.isHeld(keys.block);

  if (!busy) {
    let dir = 0;
    if (input.isHeld(keys.left)) dir -= 1;
    if (input.isHeld(keys.right)) dir += 1;
    if (f.blocking) dir = 0;
    f.vx = dir * f.def.speed;
    if (dir !== 0) f.walkPhase += 0.25;
    if (f.onGround && input.wasPressed(keys.jump) && !f.blocking) {
      f.vy = f.def.jump;
      f.onGround = false;
    }
    if (input.wasPressed(keys.jab)) { startAttack(f, 'jab'); audio.swing(); }
    else if (input.wasPressed(keys.heavy)) { startAttack(f, 'heavy'); audio.swing(); }
    else if (input.wasPressed(keys.special) && f.meter >= MOVES.special.meterCost) {
      f.meter -= MOVES.special.meterCost;
      startAttack(f, 'special');
      audio.swing();
    }
  } else {
    f.vx *= 0.7;
  }

  // Attack clock and the special's projectile launch.
  if (f.attack) {
    f.attack.frame++;
    if (f.attack.kind === 'special' && f.attack.frame === MOVES.special.startup && !f.hasHit) {
      f.hasHit = true;
      match.projectiles.push({
        x: centerX(f) + f.facing * 46,
        y: f.y + 66,
        vx: f.facing * 9,
        owner: f,
        color: f.def.projectileColor,
        radius: 13,
        life: 90,
      });
    }
    if (attackIsDone(f)) f.attack = null;
  }

  // Physics.
  f.vy += PHYSICS.gravity;
  f.x += f.vx;
  f.y += f.vy;
  if (f.y + f.height >= ARENA.floorY) { f.y = ARENA.floorY - f.height; f.vy = 0; f.onGround = true; }
  if (f.x < ARENA.leftWall) f.x = ARENA.leftWall;
  if (f.x + f.width > ARENA.rightWall) f.x = ARENA.rightWall - f.width;

  // Bodies may not pass through each other.
  const overlap = Math.min(f.x + f.width, foe.x + foe.width) - Math.max(f.x, foe.x);
  if (overlap > 0 && Math.abs((f.y + f.height) - (foe.y + foe.height)) < 60) {
    const push = overlap / 2 + 0.5;
    if (centerX(f) < centerX(foe)) { f.x -= push; foe.x += push; } else { f.x += push; foe.x -= push; }
  }
}

// Very small CPU brain: walk toward P1, block sometimes, attack in range.
function cpuKeys(match, input) {
  const cpu = match.p2;
  const foe = match.p1;
  const dist = Math.abs(centerX(foe) - centerX(cpu));
  const keys = { left: 'CpuLeft', right: 'CpuRight', jump: 'CpuJump', block: 'CpuBlock', jab: 'CpuJab', heavy: 'CpuHeavy', special: 'CpuSpecial' };
  const held = new Set();
  const pressed = new Set();
  if (match.frame % 7 === 0) {
    if (dist > 130) held.add(centerX(foe) < centerX(cpu) ? 'CpuLeft' : 'CpuRight');
    else if (Math.random() < 0.12) held.add('CpuBlock');
    if (dist < 120 && Math.random() < 0.3) pressed.add(Math.random() < 0.6 ? 'CpuJab' : 'CpuHeavy');
    if (dist > 300 && cpu.meter >= MOVES.special.meterCost && Math.random() < 0.2) pressed.add('CpuSpecial');
    if (Math.random() < 0.03) pressed.add('CpuJump');
  }
  return {
    keys,
    input: {
      isHeld: (c) => held.has(c),
      wasPressed: (c) => pressed.has(c),
      endFrame() {},
    },
  };
}

function updateProjectiles(match, audio) {
  for (const p of match.projectiles) {
    p.x += p.vx;
    p.life--;
    const foe = p.owner === match.p1 ? match.p2 : match.p1;
    const hit = Math.abs(p.x - centerX(foe)) < 52 && p.y > foe.y - 10 && p.y < foe.y + foe.height + 10;
    if (hit) {
      applyHit(match, p.owner, foe, { ...MOVES.special, kind: 'special' }, p.owner.def.id === 'kira' ? 10 : 10, audio);
      p.life = 0;
    }
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0 && p.x > 0 && p.x < ARENA.width);
}

function endRound(match, audio) {
  let roundWinner = null;
  if (match.p1.hp <= 0 && match.p2.hp <= 0) roundWinner = match.p1.hp >= match.p2.hp ? match.p1 : match.p2;
  else if (match.p1.hp <= 0) roundWinner = match.p2;
  else if (match.p2.hp <= 0) roundWinner = match.p1;
  else roundWinner = match.p1.hp >= match.p2.hp ? match.p1 : match.p2;
  roundWinner.wins++;
  match.winner = roundWinner;
  match.winnerName = roundWinner.def.name;
  match.screen = 'roundEnd';
  match.banner = roundWinner.wins >= ARENA.roundsToWin ? `${roundWinner.def.name} WINS THE MATCH` : `${roundWinner.def.name} TAKES ROUND ${match.round}`;
  match.bannerFrames = 150;
  audio.ko();
}

export function updateMatch(match, input, keys, audio) {
  if (match.frozen) return;
  match.frame++;
  if (match.shake > 0) match.shake--;
  if (match.hitstop > 0) { match.hitstop--; return; }

  // Particles always drift.
  for (const p of match.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life--; }
  match.particles = match.particles.filter((p) => p.life > 0);

  if (match.screen === 'intro') {
    if (--match.bannerFrames <= 0) { match.screen = 'fight'; match.banner = 'FIGHT!'; match.bannerFrames = 40; audio.round(); }
    return;
  }
  if (match.screen === 'roundEnd') {
    if (--match.bannerFrames <= 0) {
      if (match.winner && match.winner.wins >= ARENA.roundsToWin) { match.screen = 'matchOver'; }
      else { match.round++; startRound(match); }
    }
    return;
  }
  if (match.screen !== 'fight') return;

  // Round timer, one second per 60 frames.
  if (++match.timerFrames >= 60) { match.timerFrames = 0; match.timer--; }

  const cpu = match.mode === 'cpu' ? cpuKeys(match, input) : null;
  updateFighter(match, match.p1, match.p2, keys.p1, input, audio, false);
  if (cpu) updateFighter(match, match.p2, match.p1, cpu.keys, cpu.input, audio, true);
  else updateFighter(match, match.p2, match.p1, keys.p2, input, audio, false);

  tryMeleeHit(match, match.p1, match.p2, audio);
  tryMeleeHit(match, match.p2, match.p1, audio);
  updateProjectiles(match, audio);

  if (match.p1.hp <= 0 || match.p2.hp <= 0 || match.timer <= 0) endRound(match, audio);
}
