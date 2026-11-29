// Ember Clash — tuning and fighter definitions. One clear job: constants only.
// No code here reads the network or the filesystem; everything is plain data.

export const ARENA = {
  width: 1280,
  height: 720,
  floorY: 620,
  leftWall: 60,
  rightWall: 1220,
  roundTime: 60,
  roundsToWin: 2,
};

export const PHYSICS = {
  gravity: 0.9,
  walkSpeed: 4.6,
  jumpSpeed: -15.5,
  fighterWidth: 74,
  fighterHeight: 148,
};

// Attack table: reach in pixels from the attacker's chest, damage, and frame timing.
// Jab is fast and short, heavy is slow with long reach, special throws a projectile.
export const MOVES = {
  jab: { name: 'Jab', reach: 92, damage: 6, startup: 5, active: 4, recovery: 9, knockback: 3, meterGain: 8 },
  heavy: { name: 'Heavy', reach: 118, damage: 12, startup: 13, active: 5, recovery: 17, knockback: 8, meterGain: 12 },
  special: { name: 'Special', reach: 0, damage: 10, startup: 11, active: 3, recovery: 16, knockback: 6, meterCost: 25, meterGain: 0 },
};

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Blade',
    color: '#ff5a2a',
    dark: '#a32e12',
    accent: '#ffb347',
    skin: '#f2c09a',
    speed: 5.1,
    jump: -16.2,
    jabDamage: 6,
    heavyDamage: 11,
    projectileColor: '#ff7a1a',
    projectileName: 'Ember Slash',
    blurb: 'Fast sword strikes, quick feet.',
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'Stone Fist',
    color: '#2ec4b6',
    dark: '#14655e',
    accent: '#9ff5e8',
    skin: '#c9a37e',
    speed: 4.1,
    jump: -14.6,
    jabDamage: 7,
    heavyDamage: 14,
    projectileColor: '#7fe8d8',
    projectileName: 'Stone Shot',
    blurb: 'Slow, heavy, hits like a landslide.',
  },
};

// Keyboard map. P1 on the left hand, P2 on the right hand, both on one keyboard.
export const CONTROLS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', heavy: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'Comma', heavy: 'Period', special: 'Slash' },
};
