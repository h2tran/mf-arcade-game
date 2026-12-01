// Lumen Harvest — the moving things: the player, the four enemy kinds,
// bullets, pollen orbs, particles and floating score popups. Plain data
// objects with an update step each; main.js owns the rules between them.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

export function makePlayer() {
  return {
    kind: 'player',
    x: CONFIG.WIDTH / 2,
    y: CONFIG.HEIGHT - 90,
    radius: CONFIG.PLAYER_RADIUS,
    vx: 0,
    vy: 0,
    fireTimer: 0,
    invulnerable: 0,   // seconds of post-hit flashing safety left
    alive: true,
    wingPhase: 0,      // wing-flap animation clock
  };
}

export function makeBullet(x, y, friendly) {
  return {
    kind: friendly ? 'playerBullet' : 'enemyBullet',
    x,
    y,
    radius: friendly ? CONFIG.PLAYER_BULLET_RADIUS : CONFIG.ENEMY_BULLET_RADIUS,
    vy: friendly ? -CONFIG.PLAYER_BULLET_SPEED : CONFIG.ENEMY_BULLET_SPEED,
    vx: 0,
    friendly,
    grazed: false,     // enemy bullets pay a graze bonus once each
    dead: false,
  };
}

export function makeOrb(x, y) {
  return {
    kind: 'orb',
    x,
    y,
    radius: CONFIG.ORB_RADIUS,
    vy: CONFIG.ORB_FALL_SPEED,
    vx: (Math.random() - 0.5) * 30,
    phase: Math.random() * TAU,
    dead: false,
  };
}

export function makeParticle(x, y, color, speed = 120, life = 0.6, size = 3) {
  const angle = Math.random() * TAU;
  const v = speed * (0.4 + Math.random() * 0.8);
  return {
    kind: 'particle',
    x,
    y,
    vx: Math.cos(angle) * v,
    vy: Math.sin(angle) * v,
    color,
    life,
    maxLife: life,
    size: size * (0.6 + Math.random() * 0.8),
    dead: false,
  };
}

export function makePopup(x, y, text, color = '#ffe066') {
  return {
    kind: 'popup',
    x,
    y,
    text,
    color,
    life: CONFIG.POPUP_LIFE,
    maxLife: CONFIG.POPUP_LIFE,
    dead: false,
  };
}

// Enemy kinds, each with its own look, health and movement signature.
export const ENEMY_KINDS = {
  drifter: { score: CONFIG.SCORE_DRIFTER, health: 1, radius: 18, color: CONFIG.COLORS.drifter },
  weaver: { score: CONFIG.SCORE_WEAVER, health: 1, radius: 16, color: CONFIG.COLORS.weaver },
  diver: { score: CONFIG.SCORE_DIVER, health: 2, radius: 17, color: CONFIG.COLORS.diver },
  spinner: { score: CONFIG.SCORE_SPINNER, health: 3, radius: 20, color: CONFIG.COLORS.spinner },
};

export function makeEnemy(kind, x, y, wave) {
  const def = ENEMY_KINDS[kind];
  const speed = CONFIG.ENEMY_SPEED_START + (wave - 1) * CONFIG.ENEMY_SPEED_STEP;
  return {
    kind: 'enemy',
    enemyKind: kind,
    x,
    y,
    radius: def.radius,
    health: def.health,
    score: def.score,
    color: def.color,
    baseSpeed: speed * (kind === 'diver' ? 0.8 : 1),
    t: 0,              // age in seconds; drives sine/spiral motion
    phase: Math.random() * TAU,
    diveState: 0,      // divers: 0 drifting down, 1 swooping at the player
    diveVx: 0,
    diveVy: 0,
    shootTimer: 1.2 + Math.random() * 1.8,
    dead: false,
  };
}

// Per-kind movement, called once a frame with the frame time and the
// player's position (divers and spinners need it to aim their swoop).
export function updateEnemy(enemy, dt, player) {
  enemy.t += dt;
  const speed = enemy.baseSpeed;
  if (enemy.enemyKind === 'drifter') {
    enemy.y += speed * dt;
  } else if (enemy.enemyKind === 'weaver') {
    enemy.y += speed * 0.85 * dt;
    enemy.x += Math.sin(enemy.t * 2.6 + enemy.phase) * 130 * dt;
  } else if (enemy.enemyKind === 'diver') {
    if (enemy.diveState === 0) {
      enemy.y += speed * 0.7 * dt;
      if (enemy.y > 150 && player.alive) {
        // Commit to the swoop: aim at where the player is now.
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const len = Math.hypot(dx, dy) || 1;
        const swoop = speed * 3.4;
        enemy.diveVx = (dx / len) * swoop;
        enemy.diveVy = (dy / len) * swoop;
        enemy.diveState = 1;
      }
    } else {
      enemy.x += enemy.diveVx * dt;
      enemy.y += enemy.diveVy * dt;
    }
  } else if (enemy.enemyKind === 'spinner') {
    enemy.y += speed * 0.6 * dt;
    enemy.x += Math.cos(enemy.t * 3.2 + enemy.phase) * 90 * dt;
  }
  // Keep enemies inside the side walls so they stay on screen.
  if (enemy.x < enemy.radius) enemy.x = enemy.radius;
  if (enemy.x > CONFIG.WIDTH - enemy.radius) enemy.x = CONFIG.WIDTH - enemy.radius;
}

export function updateOrb(orb, dt) {
  orb.phase += dt * 4;
  orb.y += orb.vy * dt;
  orb.x += orb.vx * dt + Math.sin(orb.phase) * 18 * dt;
  if (orb.x < orb.radius) { orb.x = orb.radius; orb.vx = Math.abs(orb.vx); }
  if (orb.x > CONFIG.WIDTH - orb.radius) { orb.x = CONFIG.WIDTH - orb.radius; orb.vx = -Math.abs(orb.vx); }
}

export function updateBullet(bullet, dt) {
  bullet.x += bullet.vx * dt;
  bullet.y += bullet.vy * dt;
}

export function updateParticle(particle, dt) {
  particle.x += particle.vx * dt;
  particle.y += particle.vy * dt;
  particle.vx *= 0.98;
  particle.vy *= 0.98;
  particle.life -= dt;
  if (particle.life <= 0) particle.dead = true;
}

export function updatePopup(popup, dt) {
  popup.y -= (CONFIG.POPUP_RISE / CONFIG.POPUP_LIFE) * dt;
  popup.life -= dt;
  if (popup.life <= 0) popup.dead = true;
}

// Squared distance helper, used by the collision checks in main.js.
export function distSq(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}
