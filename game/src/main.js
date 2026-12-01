// Lumen Harvest — game loop, states, scoring and collisions. Owns the
// world state, steps it every frame, and hands drawing to render.js.
// States: start -> playing <-> paused, playing -> gameover -> playing.
import { CONFIG } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import {
  distSq, makeBullet, makeEnemy, makeOrb, makeParticle, makePlayer,
  makePopup, updateBullet, updateEnemy, updateOrb, updateParticle, updatePopup,
} from './entities.js';
import { buildWaveQueue, spawnFromQueue, spawnInterval, waveSize } from './waves.js';
import {
  drawBackground, drawBanner, drawBullets, drawEnemy, drawGameOverScreen,
  drawHud, drawOrbs, drawParticles, drawPauseScreen, drawPlayer, drawPopups,
  drawStartScreen,
} from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.WIDTH;
canvas.height = CONFIG.HEIGHT;

const input = new Input(canvas);
const sounds = new SoundBank();

// The world: everything the loop reads and writes.
const state = {
  screen: 'start',       // start | playing | paused | gameover
  score: 0,
  best: 0,
  wave: 1,
  lives: CONFIG.PLAYER_START_LIVES,
  combo: 1,
  comboTimer: 0,
  player: makePlayer(),
  enemies: [],
  bullets: [],
  orbs: [],
  particles: [],
  popups: [],
  waveQueue: [],
  spawnTimer: 0,
  waveBanner: null,      // { text, subtext, timer, duration }
  shake: 0,
  time: 0,
  muted: false,
  staged: false,
};

const urlParams = new URLSearchParams(window.location.search);
const shotParam = urlParams.get('shot');
if (shotParam) state.staged = applyShot(state, shotParam);

// Starfield and embers, generated once and drifted every frame.
const stars = Array.from({ length: 110 }, () => ({
  x: Math.random() * CONFIG.WIDTH,
  y: Math.random() * CONFIG.HEIGHT,
  size: Math.random() < 0.85 ? 1 : 2,
  brightness: 0.4 + Math.random() * 0.6,
  twinkle: 0.6 + Math.random() * 2.2,
  phase: Math.random() * Math.PI * 2,
}));
const embers = Array.from({ length: 26 }, () => ({
  x: Math.random() * CONFIG.WIDTH,
  y: Math.random() * CONFIG.HEIGHT,
  size: 1 + Math.random() * 2.2,
  phase: Math.random() * Math.PI * 2,
  drift: 6 + Math.random() * 14,
}));

function burst(x, y, color, count, speed = 160) {
  for (let i = 0; i < count; i++) {
    state.particles.push(makeParticle(x, y, color, speed));
  }
}

function addScore(points, x, y, label) {
  state.score += points;
  if (x !== undefined) state.popups.push(makePopup(x, y, label ?? `+${points}`));
}

function showBanner(text, subtext, duration = 2.2) {
  state.waveBanner = { text, subtext, timer: duration, duration };
}

function startWave(wave) {
  state.wave = wave;
  state.waveQueue = buildWaveQueue(wave);
  state.spawnTimer = 0.4;
  showBanner(`WAVE ${wave}`, wave === 1 ? 'The gloom-moths are coming' : 'Faster. Hungrier. Brighter.');
}

function startGame() {
  state.score = 0;
  state.wave = 1;
  state.lives = CONFIG.PLAYER_START_LIVES;
  state.combo = 1;
  state.comboTimer = 0;
  state.player = makePlayer();
  state.enemies = [];
  state.bullets = [];
  state.orbs = [];
  state.particles = [];
  state.popups = [];
  state.shake = 0;
  state.screen = 'playing';
  startWave(1);
}

function gameOver() {
  state.screen = 'gameover';
  state.best = Math.max(state.best, state.score);
  sounds.gameOver();
  burst(state.player.x, state.player.y, CONFIG.COLORS.player, 30, 260);
  state.player.alive = false;
}

function loseLife(reason) {
  state.lives -= 1;
  state.combo = 1;
  state.comboTimer = 0;
  state.shake = CONFIG.SHAKE_ON_HIT;
  sounds.playerHit();
  showBanner('HIT!', reason, 1.1);
  burst(state.player.x, state.player.y, CONFIG.COLORS.danger, 22, 220);
  if (state.lives <= 0) {
    gameOver();
    return;
  }
  state.player.invulnerable = CONFIG.INVULNERABLE_TIME;
}

function killEnemy(enemy) {
  enemy.dead = true;
  const points = enemy.score * state.combo;
  addScore(points, enemy.x, enemy.y, `+${points}`);
  burst(enemy.x, enemy.y, enemy.color, CONFIG.PARTICLE_COUNT_KILL);
  burst(enemy.x, enemy.y, CONFIG.COLORS.orb, 4, 90);
  state.shake = Math.max(state.shake, CONFIG.SHAKE_ON_KILL);
  sounds.enemyDown();
  // Half of kills drop a pollen orb; spinners always do.
  if (enemy.enemyKind === 'spinner' || Math.random() < 0.5) {
    state.orbs.push(makeOrb(enemy.x, enemy.y));
  }
}

function collectOrb(orb) {
  orb.dead = true;
  state.combo = Math.min(CONFIG.COMBO_MAX, state.combo + CONFIG.ORB_COMBO_STEP);
  state.comboTimer = CONFIG.COMBO_WINDOW;
  const points = CONFIG.ORB_VALUE * state.combo;
  addScore(points, orb.x, orb.y, `+${points} x${state.combo}`);
  burst(orb.x, orb.y, CONFIG.COLORS.orb, CONFIG.PARTICLE_COUNT_PICKUP, 110);
  sounds.pickup(state.combo);
}

function updatePlaying(dt) {
  const player = state.player;

  // --- Player movement: keyboard steers, mouse glides to the cursor.
  if (input.mouseX !== null && (input.mouseDown || input.isDown(' '))) {
    // Mouse held: glide toward the pointer, quick but not teleporting.
    const dx = input.mouseX - player.x;
    const dy = input.mouseY - player.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.min(dist, CONFIG.PLAYER_SPEED * 1.25 * dt);
    if (dist > 1) {
      player.x += (dx / dist) * step;
      player.y += (dy / dist) * step;
    }
  } else {
    const sx = input.steerX();
    const sy = input.steerY();
    const len = Math.hypot(sx, sy) || 1;
    player.x += (sx / len) * CONFIG.PLAYER_SPEED * dt;
    player.y += (sy / len) * CONFIG.PLAYER_SPEED * dt;
  }
  player.x = Math.max(player.radius, Math.min(CONFIG.WIDTH - player.radius, player.x));
  player.y = Math.max(90, Math.min(CONFIG.HEIGHT - player.radius - 8, player.y));
  player.wingPhase += dt;
  if (player.invulnerable > 0) player.invulnerable -= dt;

  // --- Firing.
  player.fireTimer -= dt;
  if (input.firing() && player.fireTimer <= 0 && player.alive) {
    player.fireTimer = CONFIG.PLAYER_FIRE_INTERVAL;
    state.bullets.push(makeBullet(player.x - 8, player.y - 14, true));
    state.bullets.push(makeBullet(player.x + 8, player.y - 14, true));
    sounds.shoot();
  }

  // --- Wave spawning.
  if (state.waveQueue.length > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const enemy = spawnFromQueue(state.waveQueue, state.wave);
      if (enemy) state.enemies.push(enemy);
      state.spawnTimer = spawnInterval(state.wave);
    }
  } else if (state.enemies.length === 0) {
    // Wave cleared: bank a bonus and roll the next wave in.
    const bonus = CONFIG.WAVE_CLEAR_BONUS * state.wave;
    addScore(bonus, CONFIG.WIDTH / 2, 200, `WAVE BONUS +${bonus}`);
    sounds.waveClear();
    startWave(state.wave + 1);
  }

  // --- Enemies move; spinners and divers shoot back.
  for (const enemy of state.enemies) {
    updateEnemy(enemy, dt, player);
    enemy.shootTimer -= dt;
    if (enemy.shootTimer <= 0 && enemy.y > 0 && enemy.y < CONFIG.HEIGHT * 0.6) {
      enemy.shootTimer = 2.2 + Math.random() * 1.6;
      const bullet = makeBullet(enemy.x, enemy.y + enemy.radius, false);
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const len = Math.hypot(dx, dy) || 1;
      bullet.vx = (dx / len) * CONFIG.ENEMY_BULLET_SPEED * 0.7;
      bullet.vy = Math.abs((dy / len) * CONFIG.ENEMY_BULLET_SPEED) + 60;
      state.bullets.push(bullet);
    }
    if (enemy.y > CONFIG.HEIGHT + 60) enemy.dead = true; // slipped past: no penalty, no points
  }

  // --- Bullets fly.
  for (const bullet of state.bullets) {
    updateBullet(bullet, dt);
    if (bullet.y < -30 || bullet.y > CONFIG.HEIGHT + 30 || bullet.x < -30 || bullet.x > CONFIG.WIDTH + 30) {
      bullet.dead = true;
    }
  }

  // --- Orbs drift down.
  for (const orb of state.orbs) {
    updateOrb(orb, dt);
    if (orb.y > CONFIG.HEIGHT + 20) orb.dead = true;
  }

  // --- Collisions: player bullets vs enemies.
  for (const bullet of state.bullets) {
    if (!bullet.friendly || bullet.dead) continue;
    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      const reach = bullet.radius + enemy.radius;
      if (distSq(bullet, enemy) < reach * reach) {
        bullet.dead = true;
        enemy.health -= 1;
        burst(bullet.x, bullet.y, enemy.color, 4, 80);
        if (enemy.health <= 0) killEnemy(enemy);
        break;
      }
    }
  }

  // --- Collisions: enemy bullets and enemies vs the player; graze bonus.
  if (player.alive && player.invulnerable <= 0) {
    for (const bullet of state.bullets) {
      if (bullet.friendly || bullet.dead) continue;
      const reach = bullet.radius + player.radius;
      const d2 = distSq(bullet, player);
      if (d2 < reach * reach) {
        bullet.dead = true;
        loseLife('An ember-shot found your lantern.');
        break;
      }
      // Near-miss: inside the graze ring, once per bullet.
      if (!bullet.grazed && d2 < CONFIG.GRAZE_RADIUS * CONFIG.GRAZE_RADIUS) {
        bullet.grazed = true;
        addScore(CONFIG.GRAZE_BONUS, bullet.x, bullet.y - 14, `GRAZE +${CONFIG.GRAZE_BONUS}`);
        sounds.graze();
      }
    }
    if (state.screen === 'playing') {
      for (const enemy of state.enemies) {
        if (enemy.dead) continue;
        const reach = enemy.radius + player.radius - 4;
        if (distSq(enemy, player) < reach * reach) {
          enemy.dead = true;
          burst(enemy.x, enemy.y, enemy.color, 12, 180);
          loseLife('A gloom-moth rammed your lantern.');
          break;
        }
      }
    }
  }

  // --- Orbs vs the player.
  if (player.alive) {
    for (const orb of state.orbs) {
      if (orb.dead) continue;
      const reach = orb.radius + player.radius + 6;
      if (distSq(orb, player) < reach * reach) collectOrb(orb);
    }
  }

  // --- Combo timer.
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  // --- Particles, popups, banner, shake.
  for (const p of state.particles) updateParticle(p, dt);
  for (const p of state.popups) updatePopup(p, dt);
  if (state.waveBanner) {
    state.waveBanner.timer -= dt;
    if (state.waveBanner.timer <= 0) state.waveBanner = null;
  }
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 40);

  // Sweep the dead.
  state.enemies = state.enemies.filter((e) => !e.dead);
  state.bullets = state.bullets.filter((b) => !b.dead);
  state.orbs = state.orbs.filter((o) => !o.dead);
  state.particles = state.particles.filter((p) => !p.dead);
  state.popups = state.popups.filter((p) => !p.dead);
}

function update(dt) {
  state.time += dt;
  for (const ember of embers) {
    ember.y += ember.drift * dt;
    ember.x += Math.sin(state.time * 0.5 + ember.phase) * 8 * dt;
    if (ember.y > CONFIG.HEIGHT + 4) {
      ember.y = -4;
      ember.x = Math.random() * CONFIG.WIDTH;
    }
  }

  // Staged screenshot states (?shot=) are frozen tableaus: the background
  // still shimmers, but nothing moves, scores or dies, so the captured
  // frame is exactly the moment shots.js composed.
  if (state.staged) {
    input.endFrame();
    return;
  }

  // Global keys, whatever the screen.
  if (input.wasPressed('m')) {
    state.muted = sounds.toggleMute();
  }
  if (input.wasPressed('r') && (state.screen === 'gameover' || state.screen === 'paused')) {
    startGame();
  }

  if (state.screen === 'start') {
    if (input.wasPressed(' ') || input.wasPressed('Enter') || input.wasClicked()) {
      sounds.resume();
      startGame();
    }
  } else if (state.screen === 'playing') {
    if (input.wasPressed('p') || input.wasPressed('Escape')) {
      state.screen = 'paused';
    } else {
      sounds.resume();
      updatePlaying(dt);
    }
  } else if (state.screen === 'paused') {
    if (input.wasPressed('p') || input.wasPressed('Escape')) state.screen = 'playing';
  } else if (state.screen === 'gameover') {
    if (input.wasPressed(' ') || input.wasPressed('Enter') || input.wasClicked()) {
      startGame();
    }
  }
  input.endFrame();
}

function render() {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, stars, embers, state.time);

  if (state.screen === 'start') {
    drawStartScreen(ctx, state.best);
  } else {
    drawOrbs(ctx, state.orbs, state.time);
    for (const enemy of state.enemies) drawEnemy(ctx, enemy, state.time);
    if (state.player.alive) drawPlayer(ctx, state.player, state.time);
    drawBullets(ctx, state.bullets);
    drawParticles(ctx, state.particles);
    drawPopups(ctx, state.popups);
    drawHud(ctx, state);
    if (state.waveBanner) {
      const alpha = Math.min(1, (state.waveBanner.timer / state.waveBanner.duration) * 2);
      drawBanner(ctx, state.waveBanner.text, state.waveBanner.subtext, alpha);
    }
    if (state.screen === 'paused') drawPauseScreen(ctx);
    if (state.screen === 'gameover') drawGameOverScreen(ctx, state);
  }
  ctx.restore();
}

// Fixed-step loop with a frame cap, so the game plays the same on any
// refresh rate and never spirals after a tab switch.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
