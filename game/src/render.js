// Lumen Harvest — canvas drawing: the night background, every sprite,
// the HUD, and the start / pause / game-over screens. All art is drawn
// in code with paths and gradients; no image files are loaded.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;
const C = CONFIG.COLORS;

// A fixed starfield plus drifting embers, drawn behind everything.
export function drawBackground(ctx, stars, embers, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
  gradient.addColorStop(0, C.background);
  gradient.addColorStop(0.6, '#101034');
  gradient.addColorStop(1, C.backgroundGlow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  for (const star of stars) {
    const twinkle = 0.45 + 0.45 * Math.sin(time * star.twinkle + star.phase);
    ctx.globalAlpha = twinkle * star.brightness;
    ctx.fillStyle = C.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  for (const ember of embers) {
    const glow = 0.25 + 0.35 * Math.abs(Math.sin(time * 0.8 + ember.phase));
    ctx.globalAlpha = glow;
    ctx.fillStyle = C.ember;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Luma, the lantern-moth: a glowing lantern body, flapping wings and a
// soft halo. Flashes transparent while invulnerable after a hit.
export function drawPlayer(ctx, player, time) {
  if (player.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) return;
  const { x, y } = player;
  const flap = Math.sin(time * 18 + player.wingPhase) * 0.5;

  // Halo.
  const halo = ctx.createRadialGradient(x, y, 4, x, y, 46);
  halo.addColorStop(0, 'rgba(255, 224, 102, 0.45)');
  halo.addColorStop(1, 'rgba(255, 224, 102, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, 46, 0, TAU);
  ctx.fill();

  // Wings: two sweeping arcs that flap with time.
  ctx.fillStyle = 'rgba(255, 159, 28, 0.85)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x, y - 4);
    ctx.quadraticCurveTo(x + side * 26, y - 22 - flap * 10, x + side * 34, y + 2 - flap * 6);
    ctx.quadraticCurveTo(x + side * 22, y + 14, x, y + 8);
    ctx.closePath();
    ctx.fill();
  }

  // Lantern body: a warm rounded teardrop with glowing ribs.
  const body = ctx.createLinearGradient(x, y - 16, x, y + 16);
  body.addColorStop(0, '#fff3b0');
  body.addColorStop(0.55, C.player);
  body.addColorStop(1, C.playerGlow);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x, y - 16);
  ctx.quadraticCurveTo(x + 12, y - 4, x + 9, y + 8);
  ctx.quadraticCurveTo(x + 5, y + 16, x, y + 16);
  ctx.quadraticCurveTo(x - 5, y + 16, x - 9, y + 8);
  ctx.quadraticCurveTo(x - 12, y - 4, x, y - 16);
  ctx.closePath();
  ctx.fill();

  // Antennae with glowing tips.
  ctx.strokeStyle = C.player;
  ctx.lineWidth = 2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 4, y - 14);
    ctx.quadraticCurveTo(x + side * 10, y - 24, x + side * 14, y - 26);
    ctx.stroke();
    ctx.fillStyle = C.orbGlow;
    ctx.beginPath();
    ctx.arc(x + side * 14, y - 26, 2.5, 0, TAU);
    ctx.fill();
  }
}

// Gloom-moths: dark winged shapes with a neon rim and a glowing core,
// one silhouette per kind so the threat reads at a glance.
export function drawEnemy(ctx, enemy, time) {
  const { x, y, radius, color, enemyKind } = enemy;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, radius * 2.1);
  glow.addColorStop(0, color);
  glow.addColorStop(0.35, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.1, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;

  const spin = enemyKind === 'spinner' ? time * 2.4 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.fillStyle = '#1b1030';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;

  if (enemyKind === 'drifter') {
    // Wide flat wings, slow and heavy.
    wingPair(ctx, radius, 0.9);
  } else if (enemyKind === 'weaver') {
    // Narrow swept wings with a forked tail.
    wingPair(ctx, radius * 0.8, 0.5);
    ctx.beginPath();
    ctx.moveTo(-4, radius * 0.6);
    ctx.lineTo(0, radius * 1.3);
    ctx.lineTo(4, radius * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemyKind === 'diver') {
    // Arrowhead: pointed nose, swept-back wings.
    ctx.beginPath();
    ctx.moveTo(0, -radius * 1.1);
    ctx.lineTo(radius, radius * 0.7);
    ctx.lineTo(0, radius * 0.3);
    ctx.lineTo(-radius, radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Spinner: four-bladed pinwheel.
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(radius * 0.9, -radius * 0.5, radius * 1.15, 0);
      ctx.quadraticCurveTo(radius * 0.5, radius * 0.4, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();

  // Glowing core and eyes: the nearest threat stays bright.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.32, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - radius * 0.28, y - radius * 0.18, 2.2, 0, TAU);
  ctx.arc(x + radius * 0.28, y - radius * 0.18, 2.2, 0, TAU);
  ctx.fill();

  // Health pips for the tougher kinds.
  if (enemy.health > 1) {
    ctx.fillStyle = color;
    for (let i = 0; i < enemy.health; i++) {
      ctx.fillRect(x - enemy.health * 5 + i * 10 + 2, y + radius + 6, 6, 3);
    }
  }
}

function wingPair(ctx, radius, sweep) {
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * radius * 1.3, -radius * sweep, side * radius * 1.5, radius * 0.4);
    ctx.quadraticCurveTo(side * radius * 0.8, radius * 0.7, 0, radius * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function drawBullets(ctx, bullets) {
  for (const bullet of bullets) {
    if (bullet.friendly) {
      ctx.fillStyle = C.bullet;
      ctx.shadowColor = C.bullet;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius * 0.45, 0, TAU);
      ctx.fill();
    } else {
      ctx.fillStyle = C.enemyBullet;
      ctx.shadowColor = C.enemyBullet;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffd6de';
      ctx.beginPath();
      ctx.arc(bullet.x, bullet.y, bullet.radius * 0.4, 0, TAU);
      ctx.fill();
    }
  }
}

// Pollen orbs: pulsing gold suns with a bright core.
export function drawOrbs(ctx, orbs, time) {
  for (const orb of orbs) {
    const pulse = 1 + 0.18 * Math.sin(time * 5 + orb.phase);
    const r = orb.radius * pulse;
    const glow = ctx.createRadialGradient(orb.x, orb.y, 1, orb.x, orb.y, r * 2.4);
    glow.addColorStop(0, 'rgba(255, 234, 0, 0.8)');
    glow.addColorStop(1, 'rgba(255, 234, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, r * 2.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = C.orb;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fffbe6';
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, r * 0.5, 0, TAU);
    ctx.fill();
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawPopups(ctx, popups) {
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
  for (const popup of popups) {
    ctx.globalAlpha = Math.min(1, (popup.life / popup.maxLife) * 1.6);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
}

// The HUD: SCORE big at top center, WAVE top-left, LIVES as lantern
// icons top-right, combo meter under the score when it is live.
export function drawHud(ctx, state) {
  const pad = 18;
  ctx.textBaseline = 'alphabetic';

  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = C.hudDim;
  ctx.fillText('WAVE', pad, 34);
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = C.hud;
  ctx.fillText(String(state.wave), pad, 64);

  // Score, top center, big.
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = C.hudDim;
  ctx.fillText('SCORE', CONFIG.WIDTH / 2, 26);
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(state.score).padStart(6, '0'), CONFIG.WIDTH / 2, 64);
  if (state.combo > 1) {
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.orb;
    ctx.fillText(`COMBO x${state.combo}`, CONFIG.WIDTH / 2, 90);
  }

  // Lives as little lantern icons, top-right.
  ctx.textAlign = 'right';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = C.hudDim;
  ctx.fillText('LIVES', CONFIG.WIDTH - pad, 26);
  for (let i = 0; i < state.lives; i++) {
    const lx = CONFIG.WIDTH - pad - 14 - i * 30;
    const ly = 52;
    const g = ctx.createLinearGradient(lx, ly - 10, lx, ly + 10);
    g.addColorStop(0, '#fff3b0');
    g.addColorStop(1, C.playerGlow);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 10);
    ctx.quadraticCurveTo(lx + 8, ly - 2, lx + 6, ly + 6);
    ctx.quadraticCurveTo(lx + 3, ly + 11, lx, ly + 11);
    ctx.quadraticCurveTo(lx - 3, ly + 11, lx - 6, ly + 6);
    ctx.quadraticCurveTo(lx - 8, ly - 2, lx, ly - 10);
    ctx.closePath();
    ctx.fill();
  }

  // Mute state, bottom-right, small.
  ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = C.hudDim;
  ctx.fillText(state.muted ? 'M — SOUND OFF' : 'M — SOUND ON', CONFIG.WIDTH - pad, CONFIG.HEIGHT - 14);
}

function overlayPanel(ctx, title, titleColor, lines, footer) {
  ctx.fillStyle = 'rgba(6, 6, 26, 0.72)';
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = titleColor;
  ctx.shadowColor = titleColor;
  ctx.shadowBlur = 26;
  ctx.fillText(title, CONFIG.WIDTH / 2, 240);
  ctx.shadowBlur = 0;
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = C.hud;
  let y = 300;
  for (const line of lines) {
    ctx.fillText(line, CONFIG.WIDTH / 2, y);
    y += 34;
  }
  if (footer) {
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.orb;
    ctx.fillText(footer, CONFIG.WIDTH / 2, y + 26);
  }
}

export function drawStartScreen(ctx, best) {
  overlayPanel(
    ctx,
    'LUMEN HARVEST',
    '#ffe066',
    [
      'You are Luma, a lantern-moth. The gloom-moths are eating the night.',
      'Blast them, catch the glowing pollen they drop, and build your combo.',
      '',
      'MOVE  —  Arrows / WASD / Mouse      SHOOT  —  Space / Hold mouse',
      'P — Pause      M — Sound on/off      R — Restart',
      '',
      'Graze enemy bullets for bonus points. Three lanterns. No mercy after dark.',
    ],
    best > 0 ? `BEST  ${best}` : 'PRESS SPACE OR CLICK TO BEGIN',
  );
}

export function drawPauseScreen(ctx) {
  overlayPanel(ctx, 'PAUSED', C.hud, ['Take a breath. The moths will wait.'], 'PRESS P TO RESUME');
}

export function drawGameOverScreen(ctx, state) {
  overlayPanel(
    ctx,
    'GAME OVER',
    C.danger,
    [
      `The light goes out on wave ${state.wave}.`,
      '',
      'FINAL SCORE',
    ],
    null,
  );
  // Final score, huge, under the panel text.
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = C.orb;
  ctx.shadowBlur = 24;
  ctx.fillText(String(state.score), CONFIG.WIDTH / 2, 470);
  ctx.shadowBlur = 0;
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = C.hud;
  ctx.fillText(`WAVE REACHED  ${state.wave}      BEST  ${state.best}`, CONFIG.WIDTH / 2, 512);
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = C.orb;
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', CONFIG.WIDTH / 2, 566);
}

// A short banner across the middle: wave cleared, wave incoming, HIT!.
export function drawBanner(ctx, text, subtext, alpha) {
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = 'bold 46px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = C.orb;
  ctx.shadowBlur = 20;
  ctx.fillText(text, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 10);
  ctx.shadowBlur = 0;
  if (subtext) {
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = C.hud;
    ctx.fillText(subtext, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 28);
  }
  ctx.globalAlpha = 1;
}
