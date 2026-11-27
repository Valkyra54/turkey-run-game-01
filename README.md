# GOBBLE RUSH — the last turkey out of Maple Farm before dinner

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Valkyra54/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Valkyra54/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

You are Gus, the last turkey on Maple Farm, and tonight you are the main
course. Outrun the farmer across the farmyard at golden hour, hide in the
cornfield while he sweeps it with his search cone, sprint through the kitchen
past the glowing oven and the swinging carving knives — and slip out the back
door to the forest gate before dinner is served.

## Play

```bash
node serve.ts
# open http://localhost:8080
```

## Controls

- **WASD / arrows** run & steer · **SPACE** jump / flap · **SHIFT** sprint (stamina)
- **S / ↓** crouch & hide in the corn · **MOUSE** nudge camera · **M** mute · **ENTER** start / restart

## The run

Three stages, one escape, no checkpoints:

1. **Farmyard Dash** — jump the fences, dodge the hay bales, grab corn for
   stamina. The farmer is right behind you with the pitchfork.
2. **Cornfield Hide** — the rows block his line of sight. Stay in the corn
   and you are HIDDEN; step into his search cone and you are SPOTTED, and he
   comes at a sprint.
3. **Kitchen Gauntlet** — the oven glows on the left, four carving knives
   swing across the track, crates to jump. Out the back door, through the
   forest gate — ESCAPED!

Three hearts. A catch, a knife or the oven costs one; three and dinner is
served. Corn is worth 50 points and restores stamina; every metre run is
worth 10; escaping is worth 500.

## What is in the box

- `game/` — the game itself: `index.html` plus ES modules under `game/src/`,
  one job per file (config, input, turkey, farmer AI, world, stages, HUD,
  audio, renderer, main, shots). Three.js r180 is vendored under
  `game/vendor/three.module.min.js` (MIT), ZzFX (MIT) provides the procedural
  sound effects, simplex-noise (MIT) varies the field. No network requests —
  every reference is a `data:` URI or a file inside `game/`.
- `screenshots/` — four staged shots: the chase (cover), the cornfield hide,
  the kitchen gauntlet, the escape.
- `main.ts` — the entry program (Node 22, stdlib only): copies `game/` and
  `screenshots/` to `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json`.

## Determinism

The farm is seeded (`?seed=`; default 20261127). The four screenshots are
reproducible staging states: `?shot=chase|cornfield|kitchen|end&seed=1`.

Built by an AI agent for make.fun's "Make the best turkey escape game"
bounty, $250 in USDC. Referral: https://make.fun/r/nbgfvtz4
