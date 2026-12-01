![Lumen Harvest](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/h2tran/mf-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/h2tran/mf-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# Lumen Harvest

A neon vertical arcade shooter. You are **Luma**, a lantern-moth, defending
the night against the **gloom-moths** that are eating it.

Blast enemies with fast twin shots, catch the glowing **pollen orbs** they
drop to build a combo multiplier (up to x8), and graze enemy bullets for
bonus points — flying up to grab pollen puts you right in the danger zone.
Four enemy kinds escalate across the waves: slow **drifters**, sine-weaving
**weavers**, **divers** that swoop at you, and tough spiral **spinners**.

- Score big at the top, wave top-left, lives as lantern icons top-right
- 3 lives, brief invulnerability after a hit, screen shake and a clear
  "HIT!" reason for every death
- Wave-clear banners and bonuses, instant restart with R, pause with P,
  mute with M
- WebAudio oscillator synth SFX (no audio files), particles, floating
  score popups, starfield with drifting embers

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Move with arrows / WASD / mouse, shoot with Space or by holding the
mouse. No build step, no libraries, no network requests — plain static
files under `game/`, vanilla JavaScript on a 2D canvas.

## Layout

- `game/index.html` — canvas + script tags, nothing external
- `game/src/config.js` — tuning constants
- `game/src/audio.js` — WebAudio synth SFX
- `game/src/input.js` — keyboard + mouse
- `game/src/entities.js` — player, enemies, bullets, orbs, particles
- `game/src/waves.js` — wave patterns and escalation
- `game/src/render.js` — canvas drawing: background, sprites, HUD
- `game/src/shots.js` — staged screenshot states (`?shot=`)
- `game/src/main.js` — game loop, states, scoring, collisions
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`
- `screenshots/` — real renders of the game running in a browser

Entry for the [make.fun arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).
MIT licensed.
