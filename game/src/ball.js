// The ball: rolls on the grass with friction, flies with height (z) under gravity and bounces,
// and sticks to the foot of whoever owns it. A fast ball leaves a trail the renderer draws.
import { BALL, PLAYER } from './config.js';

export function createBall() {
  return {
    x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
    owner: null,
    lastTouch: null,
    lastPlayer: null,
    shot: null,
    spin: 0,
    trail: [],
    inNet: false,
  };
}

export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}

/** Put the ball at rest on a spot. */
export function placeBall(ball, x, y) {
  ball.x = x; ball.y = y; ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.owner = null;
  ball.shot = null;
  ball.trail.length = 0;
  ball.inNet = false;
}

/** Keep the ball at its owner's feet, just ahead of where they face. */
export function carryBall(ball) {
  const p = ball.owner;
  ball.x = p.x + p.fx * PLAYER.dribbleOffset;
  ball.y = p.y + p.fy * PLAYER.dribbleOffset;
  ball.z = 0;
  ball.vx = p.vx; ball.vy = p.vy; ball.vz = 0;
  ball.spin += Math.hypot(p.vx, p.vy) * 0.02;
}

/** Send the ball off with a velocity; it leaves its owner. */
export function launchBall(ball, vx, vy, vz) {
  ball.owner = null;
  ball.vx = vx; ball.vy = vy; ball.vz = vz;
  ball.trail.length = 0;
}

/** One physics step for a free ball. */
export function stepBall(ball, dt, weather) {
  if (ball.owner) {
    carryBall(ball);
    return;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const speed = ballSpeed(ball);
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= BALL.gravity * dt;
    ball.z += ball.vz * dt;
    const drag = Math.exp(-BALL.airDrag * dt);
    ball.vx *= drag; ball.vy *= drag;
    if (ball.z <= 0) {
      ball.z = 0;
      if (ball.vz < -1.6) {
        ball.vz = -ball.vz * BALL.bounce * weather.bounce;
        ball.vx *= 0.86; ball.vy *= 0.86;
      } else ball.vz = 0;
    }
  } else if (speed > 0) {
    const friction = Math.exp(-BALL.groundFriction * weather.friction * dt);
    const after = Math.max(0, speed * friction - BALL.rollDecel * weather.friction * dt);
    const k = speed > 0 ? after / speed : 0;
    ball.vx *= k; ball.vy *= k;
  }
  ball.spin += speed * dt * 0.6;
  if (speed > 13 || ball.z > 0.6) {
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (ball.trail.length > 14) ball.trail.shift();
  } else if (ball.trail.length > 0) ball.trail.shift();
}

/** Where a free ball will be after `t` seconds, ignoring bounces: what chasers run toward. */
export function predictBall(ball, t, weather) {
  if (ball.owner) return { x: ball.x, y: ball.y };
  const k = BALL.groundFriction * (ball.z > 0.3 ? 0.1 : weather.friction);
  const travel = k > 0 ? (1 - Math.exp(-k * t)) / k : t;
  return { x: ball.x + ball.vx * travel, y: ball.y + ball.vy * travel };
}
