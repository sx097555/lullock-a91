// The puzzle world: a set of pieces, each with an angle, a goal and a
// resting angle. Turning a piece is always slow. Progress is how many
// pieces rest near their home angle; as it grows the scene dims and the
// sound quiets (the renderer and the sound read state.progress). When
// every piece rests, the session moves to the breathing cue.
import { CONFIG, STEP } from './config.js';

const TAU = Math.PI * 2;
const LOCK_TOL = 0.09;

export function angleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function buildPieces(rand) {
  const radii = [62, 102, 142];
  return radii.map((r, i) => {
    const target = (rand() - 0.5) * 2.4;
    return { angle: target + (rand() - 0.5) * 3.6, goal: 0, target, r, chimed: false, justSettled: false, locked: false };
  }).map((p) => { p.goal = p.angle; return p; });
}


export function createWorld(rand) {
  const pieces = buildPieces(rand);
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({ x: rand(), y: rand() * 0.75, r: 0.6 + rand() * 1.5, tw: rand() * TAU });
  }
  const initial = pieces.map((p) => ({ ...p }));
  const state = {
    pieces, stars, progress: 0, time: 0, breatheT: 0,
    selected: 0, complete: false,
  };
  let prevDir = 0;
  let dragAcc = 0;

  function refresh() {
    let sum = 0;
    let allLocked = true;
    for (const p of state.pieces) {
      const d = Math.abs(angleDiff(p.angle, p.target));
      p.locked = d < LOCK_TOL;
      if (!p.locked) allLocked = false;
      if (p.locked && !p.chimed) { p.chimed = true; p.justSettled = true; }
      sum += 1 - Math.min(1, d / 0.6);
    }
    state.progress = state.pieces.length ? sum / state.pieces.length : 0;
    if (allLocked && state.pieces.length > 0) state.complete = true;
  }

  function ease(dt) {
    for (const p of state.pieces) {
      const d = angleDiff(p.goal, p.angle);
      p.angle += d * Math.min(1, dt * 5);
      if (Math.abs(angleDiff(p.goal, p.angle)) < 0.002) p.angle = p.goal;
    }
  }

  function collectEvents() {
    let settled = false;
    for (const p of state.pieces) {
      if (p.justSettled) { settled = true; p.justSettled = false; }
    }
    return settled;
  }

  return {
    state,
    reset() {
      state.pieces = initial.map((p) => ({ ...p, chimed: false, justSettled: false, locked: false }));
      state.progress = 0;
      state.time = 0;
      state.breatheT = 0;
      state.selected = 0;
      state.complete = false;
      prevDir = 0;
      dragAcc = 0;
      refresh();
    },
    select(index) {
      if (index >= 0 && index < state.pieces.length) state.selected = index;
    },
    drift(dt) {
      state.time += dt;
    },
    step(dt, dir, dragPx) {
      if (state.complete) return { settled: false, complete: true };
      state.time += dt;
      const p = state.pieces[state.selected];
      if (p) {
        if (CONFIG.kind === 'step') {
          if (dir !== 0 && prevDir === 0) p.goal += dir * CONFIG.stepSize;
          dragAcc += dragPx;
          while (Math.abs(dragAcc) >= 70) {
            p.goal += Math.sign(dragAcc) * CONFIG.stepSize;
            dragAcc -= Math.sign(dragAcc) * 70;
          }
        } else {
          p.goal += dir * CONFIG.rotSpeed * dt + dragPx * 0.0016;
        }
      }
      prevDir = dir;
      ease(dt);
      refresh();
      return { settled: collectEvents(), complete: state.complete };
    },
    autopilotStep(dt) {
      if (state.complete) return true;
      state.time += dt;
      for (const p of state.pieces) {
        const d = angleDiff(p.target, p.goal);
        if (Math.abs(d) < 0.02) continue;
        if (CONFIG.kind === 'step') {
          p._acc = (p._acc || 0) + dt;
          if (p._acc > 0.45) {
            p._acc = 0;
            p.goal += Math.sign(d) * Math.min(CONFIG.stepSize, Math.abs(d));
          }
        } else {
          p.goal += Math.sign(d) * Math.min(Math.abs(d), CONFIG.rotSpeed * dt);
        }
      }
      ease(dt);
      refresh();
      collectEvents();
      return state.complete;
    },
    breatheStep(dt) {
      state.breatheT += dt;
      state.time += dt;
    },
  };
}
