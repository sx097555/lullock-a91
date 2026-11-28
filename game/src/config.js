// Lullock entry configuration: Aurora Rings. One slow rotating puzzle:
// turn the pieces gently, the scene dims and quiets as they settle, and
// the night ends on a short breathing cue. No score, no timer, no fail.
export const STEP = 1 / 60;
export const CONFIG = {
  title: 'Aurora Rings',
  mech: 'rings',
  kind: 'turn',
  stepSize: 0,
  rotSpeed: 0.32,
  skyTop: '#0b1f2a',
  skyBot: '#02040a',
  glow: '#7df0c0',
  accent: '#a8f5d6',
  text: '#dcefe8',
  breatheIn: 4,
  breatheOut: 6,
  freq: 174.61,
  hint: 'Drag slowly, or use Left / Right to turn the glowing ring. Click a ring to choose it.',
};
