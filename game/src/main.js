// Boot and the one loop: the world advances in fixed 1/60 s steps and
// the renderer paints what is there. Screens: title, play, breathing.
// ?seed=N fixes the night sky. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and
// sets window.__shotReady for a screenshot.
import { CONFIG, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createSound } from './audio.js';
import { createRenderer, SCREEN_BREATHE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  sound.setCalm(world.state.progress, scene.screen === SCREEN_BREATHE);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  input.setHitTest((x, y) => renderer.pick(x, y, world.state));
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let announcedBreathe = false;

  function startNight() {
    sound.start();
    world.reset();
    screen = SCREEN_PLAY;
    announce(`${CONFIG.title}. Turn the pieces slowly. No rush.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (input.takeBegin() && screen === SCREEN_TITLE) startNight();
    const picked = input.takePicked();
    if (picked >= 0 && screen === SCREEN_PLAY) world.select(picked);
    if (screen === SCREEN_TITLE) {
      while (accumulator >= STEP) { world.drift(STEP); accumulator -= STEP; }
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        const events = world.step(STEP, input.direction(), input.takeDrag());
        accumulator -= STEP;
        if (events.settled) sound.chime();
        if (events.complete) {
          screen = SCREEN_BREATHE;
          announce('All settled. Breathe in slowly, and breathe out. Good night.');
          announcedBreathe = true;
        }
      }
      sound.setCalm(world.state.progress, false);
    } else if (screen === SCREEN_BREATHE) {
      while (accumulator >= STEP) { world.breatheStep(STEP); accumulator -= STEP; }
      sound.setCalm(1, true);
    }
    if (screen === SCREEN_BREATHE && !announcedBreathe) announcedBreathe = true;
    renderer.draw(world.state, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      // The night waits: nothing advances while the tab is hidden.
      last = performance.now();
      accumulator = 0;
    }
  });

  announce(`${CONFIG.title}. A slow bedtime puzzle. Press Space or click to begin.`);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
