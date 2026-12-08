// Keyboard and mouse. Keys are tracked as held and as fresh presses (edges) for menus; the
// mouse position is mapped from the page to the 1280x720 canvas. Space (or F) charges a shot
// while held and fires it on release; the power is how long it was held.
import { SCREEN, SHOT } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const edges = new Set();
  const mouse = { x: SCREEN.width / 2, y: SCREEN.height / 2, left: false, right: false, leftUp: false };
  let chargeStart = -1;
  let released = -1;

  const blocked = new Set(['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
  window.addEventListener('keydown', (e) => {
    if (blocked.has(e.code)) e.preventDefault();
    if (!held.has(e.code)) {
      edges.add(e.code);
      if ((e.code === 'Space' || e.code === 'KeyF') && chargeStart < 0) chargeStart = performance.now();
    }
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    held.delete(e.code);
    if ((e.code === 'Space' || e.code === 'KeyF') && chargeStart >= 0) {
      released = (performance.now() - chargeStart) / 1000;
      chargeStart = -1;
    }
  });
  window.addEventListener('blur', () => { held.clear(); chargeStart = -1; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * SCREEN.width;
    mouse.y = ((e.clientY - r.top) / r.height) * SCREEN.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) mouse.left = true;
    if (e.button === 2) mouse.right = true;
  });

  function axis(neg, pos) {
    return (neg.some((c) => held.has(c)) ? -1 : 0) + (pos.some((c) => held.has(c)) ? 1 : 0);
  }

  return {
    mouse,
    isHeld: (code) => held.has(code),
    /** True once per press. */
    pressed: (code) => edges.has(code),
    clicked: () => mouse.left,
    /** How far a shot is charged, 0..1, while Space is held. */
    charge() {
      if (chargeStart < 0) return 0;
      return Math.min(1, (performance.now() - chargeStart) / 1000 / SHOT.chargeSeconds);
    },
    /** The match input for this frame, with the mouse turned into a point on the pitch by `toWorld`. */
    matchInput(toWorld) {
      const aim = toWorld(mouse.x, mouse.y);
      let moveX = axis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']);
      let moveY = axis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']);
      const len = Math.hypot(moveX, moveY);
      if (len > 1) { moveX /= len; moveY /= len; }
      const shootReleased = released >= 0;
      const power = shootReleased ? Math.max(0.2, Math.min(1, released / SHOT.chargeSeconds)) : 0;
      return {
        moveX, moveY,
        sprint: held.has('ShiftLeft') || held.has('ShiftRight'),
        aimX: aim.x, aimY: aim.y,
        passPressed: mouse.left,
        chipPressed: mouse.right || edges.has('KeyE'),
        shootReleased, power,
        tacklePressed: edges.has('Space'),
        switchPressed: edges.has('Tab'),
        press: held.has('KeyQ'),
      };
    },
    /** Forget this frame's presses and clicks. */
    endFrame() {
      edges.clear();
      mouse.left = false;
      mouse.right = false;
      released = -1;
    },
  };
}
