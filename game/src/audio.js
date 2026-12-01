// Lumen Harvest — WebAudio oscillator synth SFX. No audio files: every
// sound is a tiny oscillator envelope built at play time, so the game
// ships no samples and loads nothing over the network.
import { CONFIG } from './config.js';

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.master = null;
  }

  // Created lazily on the first user gesture, so browsers allow playback.
  ensureContext() {
    if (this.context) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.22;
    this.master.connect(this.context.destination);
  }

  resume() {
    this.ensureContext();
    if (this.context && this.context.state === 'suspended') void this.context.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One blip: an oscillator that slides from `fromHz` to `toHz` over
  // `duration` seconds, fading out, through `type`'s waveform.
  blip({ type = 'square', fromHz = 440, toHz = 440, duration = 0.08, volume = 1, delay = 0 } = {}) {
    if (this.muted || !this.context || !this.master) return;
    const now = this.context.currentTime + delay;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(fromHz, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  // A short laser zip when Luma fires.
  shoot() {
    this.blip({ type: 'square', fromHz: 880, toHz: 320, duration: 0.07, volume: 0.35 });
  }

  // A crunchy pop when a gloom-moth bursts.
  enemyDown() {
    this.blip({ type: 'triangle', fromHz: 320, toHz: 60, duration: 0.16, volume: 0.8 });
    this.blip({ type: 'sawtooth', fromHz: 180, toHz: 40, duration: 0.12, volume: 0.4 });
  }

  // A bright two-note chime when pollen is caught; pitch climbs with combo.
  pickup(combo) {
    const base = 520 + Math.min(combo, CONFIG.COMBO_MAX) * 60;
    this.blip({ type: 'sine', fromHz: base, toHz: base, duration: 0.09, volume: 0.7 });
    this.blip({ type: 'sine', fromHz: base * 1.5, toHz: base * 1.5, duration: 0.12, volume: 0.6, delay: 0.06 });
  }

  // A low thud plus a descending wail when Luma is hit.
  playerHit() {
    this.blip({ type: 'sawtooth', fromHz: 220, toHz: 40, duration: 0.35, volume: 0.9 });
    this.blip({ type: 'square', fromHz: 110, toHz: 30, duration: 0.3, volume: 0.5, delay: 0.02 });
  }

  // A rising arpeggio fanfare when a wave is cleared.
  waveClear() {
    [523, 659, 784, 1047].forEach((hz, i) => {
      this.blip({ type: 'triangle', fromHz: hz, toHz: hz, duration: 0.18, volume: 0.6, delay: i * 0.09 });
    });
  }

  // A soft tick for a near-miss graze.
  graze() {
    this.blip({ type: 'sine', fromHz: 1400, toHz: 1800, duration: 0.05, volume: 0.35 });
  }

  // A slow descending game-over phrase.
  gameOver() {
    [392, 330, 262, 196].forEach((hz, i) => {
      this.blip({ type: 'triangle', fromHz: hz, toHz: hz * 0.94, duration: 0.3, volume: 0.55, delay: i * 0.22 });
    });
  }
}
