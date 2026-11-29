// Ember Clash — fighter state. A fighter is plain data plus its pose helpers:
// position, velocity, facing, health, meter, and the current attack's frame clock.
// Combat rules live in engine.js; this file only builds and resets fighters.

import { ARENA, FIGHTERS, MOVES, PHYSICS } from './config.js';

export function createFighter(defId, side, x) {
  const def = FIGHTERS[defId];
  return {
    def,
    side, // 1 = left player, 2 = right player
    x,
    y: ARENA.floorY - PHYSICS.fighterHeight,
    vx: 0,
    vy: 0,
    facing: side === 1 ? 1 : -1,
    width: PHYSICS.fighterWidth,
    height: PHYSICS.fighterHeight,
    hp: 100,
    meter: 30,
    wins: 0,
    onGround: true,
    blocking: false,
    // Attack state: null, or { kind, frame } counting up through startup/active/recovery.
    attack: null,
    hitstun: 0,
    blockstun: 0,
    hasHit: false,
    walkPhase: 0,
  };
}

export function resetFighterForRound(f, x) {
  f.x = x;
  f.y = ARENA.floorY - f.height;
  f.vx = 0;
  f.vy = 0;
  f.hp = 100;
  f.meter = 30;
  f.onGround = true;
  f.blocking = false;
  f.attack = null;
  f.hitstun = 0;
  f.blockstun = 0;
  f.hasHit = false;
  f.facing = f.side === 1 ? 1 : -1;
}

export function startAttack(f, kind) {
  f.attack = { kind, frame: 0 };
  f.hasHit = false;
}

export function attackMove(f) {
  return f.attack ? MOVES[f.attack.kind] : null;
}

// True while the attack is in its active (hitting) frames.
export function attackIsActive(f) {
  if (!f.attack) return false;
  const move = MOVES[f.attack.kind];
  return f.attack.frame >= move.startup && f.attack.frame < move.startup + move.active;
}

export function attackIsDone(f) {
  if (!f.attack) return true;
  const move = MOVES[f.attack.kind];
  return f.attack.frame >= move.startup + move.active + move.recovery;
}

// Horizontal reach of the attack's hitbox, measured from the fighter's chest.
export function attackReach(f) {
  if (!f.attack) return 0;
  return MOVES[f.attack.kind].reach;
}

export function centerX(f) {
  return f.x + f.width / 2;
}
