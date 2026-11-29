// Ember Clash — entry point. Wires the canvas, input, audio, engine and
// renderer together, runs the 60 fps loop, and stages deterministic frames
// for screenshots via ?shot=start|play|end (the maker takes real renders of
// the game itself, never edited images).

import { ARENA } from './config.js';
import { CONTROLS } from './config.js';
import { createAudio } from './audio.js';
import { createMatch, startMatch, updateMatch } from './engine.js';
import { createInput } from './input.js';
import { render } from './render.js';
import { centerX, startAttack } from './fighters.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const input = createInput();
const audio = createAudio();
const match = createMatch();

function announce(text) {
  if (status) status.textContent = text;
}

// Screenshot staging: freeze one readable frame per shot so the capture is
// deterministic. These are real game states rendered by the game's own code.
function stageShot(shot) {
  if (shot === 'start') {
    match.screen = 'title';
    match.frozen = true;
    return;
  }
  if (shot === 'play') {
    startMatch(match, 'versus');
    match.screen = 'fight';
    match.banner = '';
    match.bannerFrames = 0;
    match.timer = 47;
    match.p1.hp = 78;
    match.p2.hp = 54;
    match.p1.meter = 62;
    match.p2.meter = 41;
    match.p1.x = 520;
    match.p2.x = 640;
    match.p1.y = ARENA.floorY - match.p1.height;
    match.p2.y = ARENA.floorY - match.p2.height;
    match.p1.facing = 1;
    match.p2.facing = -1;
    // Kira mid-heavy-swing, Bram in hitstun with a spark burst on his chest.
    startAttack(match.p1, 'heavy');
    match.p1.attack.frame = 14;
    match.p2.hitstun = 14;
    match.particles.push(
      { x: centerX(match.p2) - 30, y: match.p2.y + 70, vx: 2, vy: -2, life: 20, maxLife: 24, color: '#ffe14d', size: 9 },
      { x: centerX(match.p2) - 20, y: match.p2.y + 60, vx: -3, vy: -3, life: 18, maxLife: 24, color: '#ff7a1a', size: 7 },
      { x: centerX(match.p2) - 40, y: match.p2.y + 84, vx: 3, vy: 1, life: 22, maxLife: 24, color: '#ffffff', size: 5 },
      { x: centerX(match.p2) - 10, y: match.p2.y + 76, vx: -2, vy: 2, life: 16, maxLife: 24, color: '#ffe14d', size: 6 },
    );
    match.projectiles.push({ x: 900, y: match.p1.y + 66, vx: 9, owner: match.p1, color: match.p1.def.projectileColor, radius: 13, life: 60 });
    match.frozen = true;
    return;
  }
  if (shot === 'end') {
    startMatch(match, 'versus');
    match.p1.wins = 2;
    match.p2.wins = 1;
    match.round = 3;
    match.p1.hp = 34;
    match.p2.hp = 0;
    match.winner = match.p1;
    match.winnerName = match.p1.def.name;
    match.screen = 'matchOver';
    match.banner = '';
    match.bannerFrames = 0;
    match.frozen = true;
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);

// Expose the match for debugging and for the screenshot driver to confirm state.
window.__emberClash = match;

let lastScreen = match.screen;

function tick() {
  // Title / menu keys.
  if (match.screen === 'title') {
    audio.unlock();
    if (input.wasPressed('Digit1') || input.wasPressed('Enter')) { audio.unlock(); startMatch(match, 'versus'); announce('Fight! Kira versus Bram.'); }
    else if (input.wasPressed('Digit2')) { audio.unlock(); startMatch(match, 'cpu'); announce('Fight! Kira versus Bram, computer controlled.'); }
  } else if (match.screen === 'matchOver') {
    if (input.wasPressed('KeyR')) { startMatch(match, match.mode); announce('Rematch!'); }
    else if (input.wasPressed('Escape')) { match.screen = 'title'; match.banner = ''; }
  } else if (match.screen === 'roundEnd' || match.screen === 'intro') {
    if (input.wasPressed('Escape')) { match.screen = 'title'; match.banner = ''; }
  } else if (input.wasPressed('Escape')) {
    match.screen = 'title';
    match.banner = '';
  }

  updateMatch(match, input, CONTROLS, audio);
  render(ctx, match);
  if (match.screen !== lastScreen) {
    lastScreen = match.screen;
    if (match.screen === 'fight') announce('Fight!');
    if (match.screen === 'matchOver') announce(`${match.winnerName} wins the match.`);
  }
  input.endFrame();
  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
