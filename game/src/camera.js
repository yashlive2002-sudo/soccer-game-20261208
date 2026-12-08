// Pitch metres to screen pixels and back, and the broadcast camera that follows the ball. A ball
// in the air is drawn higher up the screen by its height, with its shadow left on the grass.
import { PITCH, MATCH_VIEW } from './config.js';

export function createCamera(scale, ox, oy) {
  return { scale, ox, oy, cx: PITCH.length / 2, cy: PITCH.width / 2 };
}

export function toScreen(cam, x, y, z = 0) {
  return { x: cam.ox + x * cam.scale, y: cam.oy + y * cam.scale - z * cam.scale * 0.85 };
}

export function toWorld(cam, sx, sy) {
  return { x: (sx - cam.ox) / cam.scale, y: (sy - cam.oy) / cam.scale };
}

export function createMatchCamera() {
  const cam = createCamera(MATCH_VIEW.scale, 0, 0);
  place(cam);
  return cam;
}

function place(cam) {
  cam.ox = MATCH_VIEW.anchorX - cam.cx * cam.scale;
  cam.oy = MATCH_VIEW.anchorY - cam.cy * cam.scale;
}

/**
 * Follow the ball, looking a little ahead of where it travels, and stay over the ground.
 * dt null snaps straight to the target.
 */
export function followBall(cam, world, dt) {
  const ball = world.ball;
  const halfW = MATCH_VIEW.anchorX / cam.scale;
  const halfH = MATCH_VIEW.anchorY / cam.scale;
  const tx = Math.max(halfW - 9, Math.min(PITCH.length + 9 - halfW, ball.x + ball.vx * 0.35));
  const ty = Math.max(halfH - 9, Math.min(PITCH.width + 10 - halfH, ball.y + ball.vy * 0.25));
  const k = dt === null ? 1 : Math.min(1, dt * 3.2);
  cam.cx += (tx - cam.cx) * k;
  cam.cy += (ty - cam.cy) * k;
  place(cam);
}
