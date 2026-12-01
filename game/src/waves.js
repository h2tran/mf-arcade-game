// Lumen Harvest — wave patterns and escalation. A wave is a deck of
// enemy kinds dealt in shuffled order; each wave is bigger, faster and
// richer in the tougher kinds than the last, so the patterns stay
// readable while the pressure climbs.
import { CONFIG } from './config.js';
import { makeEnemy } from './entities.js';

// Which kinds may appear, and how heavily each is weighted, per wave.
export function waveComposition(wave) {
  const kinds = ['drifter'];
  if (wave >= 2) kinds.push('weaver');
  if (wave >= 3) kinds.push('diver');
  if (wave >= 4) kinds.push('spinner');
  const weights = { drifter: 5, weaver: 3, diver: 2, spinner: 2 };
  // Later waves tilt the deck toward the tougher kinds.
  if (wave >= 5) { weights.diver += 1; weights.spinner += 1; }
  if (wave >= 7) { weights.weaver += 1; weights.diver += 1; weights.spinner += 1; }
  return { kinds, weights };
}

export function waveSize(wave) {
  return CONFIG.WAVE_SIZE_START + (wave - 1) * CONFIG.WAVE_SIZE_STEP;
}

export function spawnInterval(wave) {
  return Math.max(
    CONFIG.WAVE_SPAWN_MIN,
    CONFIG.WAVE_SPAWN_START - (wave - 1) * CONFIG.WAVE_SPAWN_STEP,
  );
}

// Build the wave's spawn queue: kinds shuffled, so each wave reads as a
// mixed formation rather than one kind at a time.
export function buildWaveQueue(wave) {
  const { kinds, weights } = waveComposition(wave);
  const size = waveSize(wave);
  const totalWeight = kinds.reduce((sum, k) => sum + weights[k], 0);
  const queue = [];
  for (let i = 0; i < size; i++) {
    let roll = Math.random() * totalWeight;
    let picked = kinds[0];
    for (const kind of kinds) {
      roll -= weights[kind];
      if (roll <= 0) { picked = kind; break; }
    }
    queue.push(picked);
  }
  // Shuffle so the wave never arrives in kind blocks.
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  return queue;
}

// Spawn one enemy from the queue at a random x along the top edge.
export function spawnFromQueue(queue, wave) {
  const kind = queue.shift();
  if (!kind) return null;
  const margin = 40;
  const x = margin + Math.random() * (CONFIG.WIDTH - margin * 2);
  return makeEnemy(kind, x, -30, wave);
}
