// The renderer: a calm night sky, the puzzle in the middle, and the
// scene dimming as the pieces settle. Text is drawn after the dimming
// layer so it stays readable to the end. No images, no fonts from the
// network: canvas shapes and the system font stack only.
import { CONFIG } from './config.js';
import { angleDiff } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATHE = 'breathe';

const TAU = Math.PI * 2;

function centre(canvas) {
  return { cx: canvas.width * 0.42, cy: canvas.height * 0.54 };
}

function drawPuzzle(ctx, state, cx, cy) {
  const TAU2 = Math.PI * 2;
  for (let i = 0; i < state.pieces.length; i += 1) {
    const p = state.pieces[i];
    const rot = p.angle - p.target;
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = CONFIG.glow;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(cx, cy, p.r, 0, TAU2);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = state.selected === i ? 0.95 : 0.75;
    ctx.strokeStyle = p.locked ? CONFIG.accent : CONFIG.glow;
    ctx.lineWidth = state.selected === i ? 18 : 14;
    ctx.shadowColor = CONFIG.glow;
    ctx.shadowBlur = p.locked ? 16 : 8;
    const segs = [[-70, 10], [50, 130], [170, 250]];
    for (const [a0, a1] of segs) {
      ctx.beginPath();
      ctx.arc(cx, cy, p.r, ((a0 * Math.PI) / 180) + rot, ((a1 * Math.PI) / 180) + rot);
      ctx.stroke();
    }
    ctx.restore();
    const gx = cx + Math.cos(-Math.PI / 2) * p.r;
    const gy = cy + Math.sin(-Math.PI / 2) * p.r;
    ctx.save();
    ctx.globalAlpha = p.locked ? 1 : 0.45;
    ctx.fillStyle = p.locked ? '#ffffff' : CONFIG.accent;
    ctx.beginPath();
    ctx.arc(gx, gy - 16, p.locked ? 5 : 3.5, 0, TAU2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#f5f2df';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, TAU2);
  ctx.fill();
  ctx.restore();
}


function pickPiece(x, y, state, cx, cy) {
  const d = Math.hypot(x - cx, y - cy);
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < state.pieces.length; i += 1) {
    const dd = Math.abs(d - state.pieces[i].r);
    if (dd < bestD) { bestD = dd; best = i; }
  }
  return bestD < 26 ? best : -1;
}


export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function drawSky(state, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, CONFIG.skyTop);
    g.addColorStop(1, CONFIG.skyBot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (const s of state.stars) {
      const tw = 0.25 + 0.55 * Math.abs(Math.sin(state.time * 0.4 + s.tw));
      ctx.globalAlpha = tw * (1 - state.progress * 0.6);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // A small crescent moon keeps the night legible as it darkens.
    const mx = w * 0.86;
    const my = h * 0.2;
    ctx.fillStyle = 'rgba(240, 238, 220, 0.85)';
    ctx.beginPath();
    ctx.arc(mx, my, 22, 0, TAU);
    ctx.fill();
    ctx.fillStyle = CONFIG.skyTop;
    ctx.beginPath();
    ctx.arc(mx + 9, my - 5, 19, 0, TAU);
    ctx.fill();
  }

  function drawDim(state, screen, w, h) {
    let alpha = 0.08;
    if (screen === SCREEN_PLAY) alpha = 0.12 + 0.58 * state.progress;
    else if (screen === SCREEN_BREATHE) alpha = 0.78;
    ctx.fillStyle = `rgba(3, 5, 14, ${alpha})`;
    ctx.fillRect(0, 0, w, h);
  }

  function drawHud(state, screen, w, h) {
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = CONFIG.text;
    ctx.globalAlpha = 0.95;
    ctx.font = '300 30px Georgia, serif';
    ctx.fillText(CONFIG.title, 36, 52);
    ctx.globalAlpha = 0.65;
    ctx.font = '15px Georgia, serif';
    ctx.fillText('Lullock · a slow bedtime puzzle', 36, 78);
    if (screen === SCREEN_TITLE) {
      ctx.globalAlpha = 0.8;
      ctx.font = '17px Georgia, serif';
      ctx.fillText('Press Space or click to begin the night.', 36, h - 64);
      ctx.globalAlpha = 0.6;
      ctx.font = '15px Georgia, serif';
      ctx.fillText(CONFIG.hint, 36, h - 36);
    } else if (screen === SCREEN_PLAY) {
      ctx.globalAlpha = 0.75;
      ctx.font = '15px Georgia, serif';
      ctx.fillText(CONFIG.hint, 36, h - 36);
      const settled = state.pieces.filter((p) => p.locked).length;
      const total = state.pieces.length;
      ctx.globalAlpha = 0.85;
      ctx.font = '15px Georgia, serif';
      ctx.fillText(`settled ${settled} of ${total} · the night grows darker and quieter`, w - 430, h - 36);
    }
    ctx.globalAlpha = 1;
  }

  function drawBreathe(state, w, h) {
    const cx = w / 2;
    const cy = h / 2 - 10;
    const cycle = CONFIG.breatheIn + CONFIG.breatheOut;
    const t = state.breatheT % cycle;
    const breathingIn = t < CONFIG.breatheIn;
    const phase = breathingIn ? t / CONFIG.breatheIn : (t - CONFIG.breatheIn) / CONFIG.breatheOut;
    const grow = breathingIn ? phase : 1 - phase;
    const radius = 58 + 62 * (0.5 - 0.5 * Math.cos(grow * Math.PI));
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = CONFIG.glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = CONFIG.glow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = CONFIG.text;
    ctx.font = '300 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(breathingIn ? 'Breathe in…' : 'Breathe out…', cx, cy + 8);
    ctx.globalAlpha = 0.7;
    ctx.font = '15px Georgia, serif';
    ctx.fillText('the puzzle is settled · good night', cx, cy + radius + 44);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
  }

  return {
    draw(state, screen) {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      drawSky(state, w, h);
      const { cx, cy } = centre(canvas);
      drawPuzzle(ctx, state, cx, cy);
      drawDim(state, screen, w, h);
      if (screen === SCREEN_BREATHE) drawBreathe(state, w, h);
      else drawHud(state, screen, w, h);
    },
    pick(x, y, state) {
      const { cx, cy } = centre(canvas);
      return pickPiece(x, y, state, cx, cy);
    },
  };
}
