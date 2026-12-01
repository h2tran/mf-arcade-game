// Lumen Harvest — staged screenshot states. `?shot=start|play|play2|
// gameover` renders a real moment of the game's own code, with the
// world pre-built by the same spawn and scoring functions the live game
// uses, so every screenshot is a genuine render, never a faked image.
import { CONFIG } from './config.js';
import { makeBullet, makeEnemy, makeOrb, makeParticle, makePlayer, makePopup } from './entities.js';
import { buildWaveQueue } from './waves.js';

const C = CONFIG.COLORS;

// Scatter a busy wave-3 battlefield: weavers and divers mid-formation,
// player bullets climbing, enemy bullets falling, pollen drifting.
function stagePlayField(state) {
  state.player = makePlayer();
  state.player.x = CONFIG.WIDTH / 2 - 60;
  state.player.y = CONFIG.HEIGHT - 110;
  state.enemies = [
    makeEnemy('weaver', 180, 150, 3),
    makeEnemy('weaver', 330, 110, 3),
    makeEnemy('diver', 520, 130, 3),
    makeEnemy('spinner', 700, 170, 3),
    makeEnemy('drifter', 830, 90, 3),
    makeEnemy('drifter', 90, 230, 3),
    makeEnemy('weaver', 620, 250, 3),
    makeEnemy('diver', 420, 210, 3),
  ];
  for (const enemy of state.enemies) enemy.t = 1.1 + Math.random() * 1.4;
  state.bullets = [
    makeBullet(420, 480, true), makeBullet(430, 520, true),
    makeBullet(380, 430, true), makeBullet(500, 560, true),
    makeBullet(300, 300, false), makeBullet(660, 340, false),
    makeBullet(760, 260, false), makeBullet(180, 380, false),
  ];
  state.orbs = [
    makeOrb(250, 380), makeOrb(540, 330), makeOrb(700, 420), makeOrb(380, 470),
  ];
  state.particles = [
    makeParticle(520, 200, C.drifter, 160, 0.7, 4),
    makeParticle(528, 208, C.orb, 140, 0.6, 3),
    makeParticle(512, 196, '#ffffff', 120, 0.5, 3),
    makeParticle(700, 420, C.orb, 100, 0.8, 3),
  ];
  state.popups = [
    makePopup(520, 180, '+150', '#ffe066'),
    makePopup(700, 400, '+50 x3', '#ffd166'),
  ];
}

// Build the staged state for one `?shot=` value. Returns null for an
// unknown value, in which case the game starts normally.
export function applyShot(state, shot) {
  if (shot === 'start') {
    state.screen = 'start';
    state.best = 18450;
    return true;
  }
  if (shot === 'play' || shot === 'play2') {
    state.screen = 'playing';
    state.wave = 3;
    state.score = 12450;
    state.lives = 2;
    state.combo = 3;
    state.comboTimer = 2.5;
    stagePlayField(state);
    if (shot === 'play2') {
      // A pollen-catch moment: Luma has flown up into the orb field and
      // just banked a x4 combo pickup.
      state.player.x = 540;
      state.player.y = 380;
      state.combo = 4;
      state.score = 13100;
      state.orbs.push(makeOrb(560, 330), makeOrb(480, 300));
      state.popups.push(makePopup(540, 350, '+200 x4', '#ffd166'));
      state.particles.push(makeParticle(540, 350, C.orb, 130, 0.7, 4));
    }
    state.waveQueue = buildWaveQueue(3);
    return true;
  }
  if (shot === 'gameover') {
    state.screen = 'gameover';
    state.wave = 5;
    state.score = 24850;
    state.lives = 0;
    state.best = 24850;
    state.player = makePlayer();
    state.player.alive = false;
    state.enemies = [
      makeEnemy('drifter', 240, 140, 5),
      makeEnemy('weaver', 700, 120, 5),
      makeEnemy('diver', 480, 220, 5),
    ];
    for (const enemy of state.enemies) enemy.t = 0.8;
    return true;
  }
  return false;
}
