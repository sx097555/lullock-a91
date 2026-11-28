// Keyboard and mouse for a slow puzzle: Left / Right turn the chosen
// piece at a gentle pace, clicking a piece chooses it, dragging turns
// it, and Space or a click begins the night.
export const ACTION_BEGIN = 1;

export function createInput(canvas) {
  let held = 0;
  let begin = false;
  let dragX = null;
  let dragDelta = 0;
  let picked = -1;

  window.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') { held = -1; event.preventDefault(); }
    else if (event.key === 'ArrowRight') { held = 1; event.preventDefault(); }
    else if (event.key === ' ' || event.key === 'Enter') { begin = true; event.preventDefault(); }
  });
  window.addEventListener('keyup', (event) => {
    if ((event.key === 'ArrowLeft' && held === -1) || (event.key === 'ArrowRight' && held === 1)) held = 0;
  });
  canvas.addEventListener('pointerdown', (event) => {
    dragX = event.clientX;
    dragDelta = 0;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (dragX === null) return;
    dragDelta += event.clientX - dragX;
    dragX = event.clientX;
  });
  canvas.addEventListener('pointerup', (event) => {
    const moved = Math.abs(dragDelta);
    if (moved < 6) picked = pickIndex(event);
    dragX = null;
    dragDelta = 0;
  });

  // The renderer's piece hit test is registered by main.js; the input
  // only records the click point, the game decides which piece it was.
  let hitTest = null;
  function pickIndex(event) {
    if (!hitTest) return -1;
    return hitTest(event.clientX, event.clientY);
  }

  return {
    setHitTest(fn) { hitTest = fn; },
    direction() { return held; },
    takeDrag() { const d = dragDelta; dragDelta = 0; return d; },
    takePicked() { const p = picked; picked = -1; return p; },
    takeBegin() { const b = begin; begin = false; return b; },
  };
}
