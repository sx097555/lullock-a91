# Aurora Rings — Lullock

A slow bedtime puzzle for the make.fun bounty
[Lullock: the bedtime puzzle that dims you to sleep](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).

One session is one slow rotating puzzle: turn the pieces gently and the
night settles with them. The scene gradually dims, the soft pad quiets,
and the session closes on a short breathing cue. There is no score, no
timer, no fail state and no fast action — the whole point is a calm wind
down before sleep.

## How to play

Drag slowly, or use Left / Right to turn the glowing ring. Click a ring to choose it.

As the pieces settle into place, the sky darkens and the sound fades.
When every piece rests, a breathing circle appears: breathe in as it
grows, breathe out as it shrinks. Then sleep well.

## How to open it

Serve the `game/` folder with any static HTTP server and open
`index.html` in desktop Chrome. For example:

```sh
cd game && python3 -m http.server 8080
```

Then open http://localhost:8080 in Chrome. No install, no network: every
file the game loads lives under `game/`, and its sound is synthesised
live with WebAudio.

## Files

- `game/index.html` — the page; `game/src/` holds the game, one file per
  job: `config.js` (tuning), `world.js` (the puzzle), `render.js` (the
  night sky), `audio.js` (the soft pad), `input.js` (keyboard and mouse),
  `shots.js` (the three screenshot scenes), `main.js` (boot and loop).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `screenshots/` — three real renders of the game: start, play, end.
- `LICENSE` — MIT.

Aurora Rings is an original game: its own idea, art, sounds and names.
