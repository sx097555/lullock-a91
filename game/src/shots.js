// The screenshot scenes behind ?shot=start|play|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot that turns each piece toward its resting
// place at the same gentle pace a player uses, so the frame is what a
// short session really looks like and the same seed always gives the
// same frame.
import { STEP } from './config.js';
import { SCREEN_BREATHE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 34;
const BREATHE_SECONDS = 7;

/** Turn every piece toward its resting place, stopping once the puzzle
 * is `target` settled (or after `seconds`, whichever comes first), so
 * the play scene shows the session part-way through, not finished. */
function autopilot(world, seconds, target) {
  const steps = Math.round(seconds / STEP);
  for (let index = 0; index < steps; index += 1) {
    const settled = world.autopilotStep(STEP);
    if (settled || world.state.progress >= target) break;
  }
}

export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.drift(STEP);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'end') {
    autopilot(world, 240, 1);
    for (let index = 0; index < BREATHE_SECONDS / STEP; index += 1) world.breatheStep(STEP);
    return { screen: SCREEN_BREATHE };
  }
  autopilot(world, 120, 0.55);
  return { screen: SCREEN_PLAY };
}
