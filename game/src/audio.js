// Soft bedtime sound, synthesised live with WebAudio: two detuned sine
// voices through a low-pass filter, no audio files, no network. The pad
// gets quieter as the puzzle settles, and fades to almost nothing while
// the breathing cue plays. Everything is guarded: if audio is not
// available the game still plays in silence.
import { CONFIG } from './config.js';

export function createSound() {
  let ctx = null;
  let padGain = null;
  let started = false;
  let chimeReady = true;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 640;
      padGain = ctx.createGain();
      padGain.gain.value = 0;
      padGain.connect(filter);
      filter.connect(ctx.destination);
      const base = CONFIG.freq;
      for (const ratio of [1, 1.5]) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = base * ratio;
        osc.detune.value = ratio === 1 ? -4 : 5;
        const voice = ctx.createGain();
        voice.gain.value = 0.5;
        osc.connect(voice);
        voice.connect(padGain);
        osc.start();
      }
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(padGain.gain);
      lfo.start();
      return true;
    } catch {
      ctx = null;
      return false;
    }
  }

  function start() {
    if (started) return;
    if (!ensure()) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      started = true;
    } catch { /* silence is fine */ }
  }

  // progress 0..1 settled, breathing true during the closing cue.
  function setCalm(progress, breathing) {
    if (!started || !padGain || !ctx) return;
    try {
      const target = breathing ? 0.012 : 0.11 * (1 - progress * 0.85);
      padGain.gain.setTargetAtTime(target, ctx.currentTime, 1.2);
    } catch { /* silence is fine */ }
  }

  // A single soft bell when a piece settles into place.
  function chime() {
    if (!started || !ctx || !chimeReady) return;
    chimeReady = false;
    window.setTimeout(() => { chimeReady = true; }, 900);
    try {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 880;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 2.4);
    } catch { /* silence is fine */ }
  }

  return { start, setCalm, chime };
}
