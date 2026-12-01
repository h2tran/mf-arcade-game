// Lumen Harvest — tuning constants. One place holds every number the
// designers tweak: speeds, spawn rates, scores and the combo ladder.
export const CONFIG = {
  // Playfield (the canvas is fixed at this size; CSS scales it to fit).
  WIDTH: 960,
  HEIGHT: 720,

  // Player: Luma, the lantern-moth.
  PLAYER_SPEED: 420,          // pixels per second, keyboard
  PLAYER_RADIUS: 16,
  PLAYER_FIRE_INTERVAL: 0.14, // seconds between shots while firing
  PLAYER_BULLET_SPEED: 720,
  PLAYER_BULLET_RADIUS: 5,
  PLAYER_START_LIVES: 3,
  INVULNERABLE_TIME: 2.2,     // seconds of flashing safety after a hit

  // Enemy bullets.
  ENEMY_BULLET_SPEED: 240,
  ENEMY_BULLET_RADIUS: 6,

  // Pollen orbs: the risk/reward pickup.
  ORB_FALL_SPEED: 110,
  ORB_RADIUS: 10,
  ORB_VALUE: 50,              // base points, multiplied by the combo
  ORB_COMBO_STEP: 1,          // combo grows by this per orb caught
  COMBO_MAX: 8,               // combo multiplier caps here
  COMBO_WINDOW: 4.0,          // seconds before the combo resets

  // Scoring.
  SCORE_DRIFTER: 100,
  SCORE_WEAVER: 150,
  SCORE_DIVER: 200,
  SCORE_SPINNER: 300,
  GRAZE_BONUS: 25,            // near-miss on an enemy bullet
  GRAZE_RADIUS: 34,           // inside this, a bullet that misses grazes

  // Waves: each wave spawns faster and tougher than the last.
  WAVE_SPAWN_START: 1.15,     // seconds between spawns in wave 1
  WAVE_SPAWN_MIN: 0.38,       // spawn interval floor at high waves
  WAVE_SPAWN_STEP: 0.09,      // seconds shaved off per wave
  WAVE_SIZE_START: 10,        // enemies in wave 1
  WAVE_SIZE_STEP: 4,          // extra enemies per wave
  WAVE_CLEAR_BONUS: 500,      // flat bonus per wave cleared, times wave
  ENEMY_SPEED_START: 70,
  ENEMY_SPEED_STEP: 9,

  // Feel: shake, particles, popups.
  SHAKE_ON_HIT: 14,           // pixels of screen shake when the player dies
  SHAKE_ON_KILL: 3,
  PARTICLE_COUNT_KILL: 14,
  PARTICLE_COUNT_PICKUP: 8,
  POPUP_RISE: 46,             // pixels a floating score popup climbs
  POPUP_LIFE: 0.9,            // seconds a popup stays visible

  // Palette: deep indigo night, cyan / gold / magenta neon.
  COLORS: {
    background: '#0a0a24',
    backgroundGlow: '#141448',
    star: '#cfe8ff',
    ember: '#ffb347',
    player: '#ffe066',
    playerGlow: '#ff9f1c',
    bullet: '#7df9ff',
    orb: '#ffd166',
    orbGlow: '#ffea00',
    drifter: '#ff5d8f',
    weaver: '#c77dff',
    diver: '#ff6b35',
    spinner: '#4cc9f0',
    enemyBullet: '#ff4d6d',
    hud: '#e8f6ff',
    hudDim: '#8fa8c8',
    danger: '#ff4d6d',
  },
};
