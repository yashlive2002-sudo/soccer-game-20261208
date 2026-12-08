// A player on the pitch: position, facing, stamina and the timers for kicks, tackles and dives.
// Movement is steering toward a wanted velocity; sprinting is faster and burns stamina, and a
// tired player is slower and less accurate.
import { PITCH, PLAYER, STAMINA } from './config.js';

export const ROLES = ['GK', 'DEF', 'DEF', 'MID', 'MID', 'MID', 'FWD'];

/** Formation spots for a team attacking to the right, in metres: a 2-3-1 in front of the keeper. */
export const SHAPE = [
  { x: 4, y: 28 },
  { x: 21, y: 17 }, { x: 21, y: 39 },
  { x: 39, y: 10 }, { x: 36, y: 28 }, { x: 39, y: 46 },
  { x: 55, y: 28 },
];

export function createPlayer(team, slot, squadIndex) {
  const [name, number] = team.club.squad[squadIndex];
  return {
    team, slot, squadIndex, role: ROLES[slot], name, number,
    x: 0, y: 0, vx: 0, vy: 0, fx: team.dir, fy: 0,
    stamina: STAMINA.max,
    cool: 0, stun: 0, lunge: 0,
    dive: 0, diveX: 0, diveY: 0,
    decide: 0, runTimer: 0, runX: 0, runY: 0,
    tackleTimer: 0,
    goals: 0, passes: 0, shots: 0, tackles: 0, saves: 0, touches: 0,
  };
}

/** The player's top speed right now: sprinting or not, how tired, what the weather does. */
export function topSpeed(p, sprint, weather) {
  const base = sprint && p.stamina > 4 ? PLAYER.sprint : PLAYER.jog;
  const legs = 0.72 + 0.28 * Math.min(1, p.stamina / 55);
  const stunned = p.stun > 0 ? 0.35 : 1;
  return base * legs * stunned * weather.playerSpeed;
}

/**
 * Move toward a wanted direction (dx, dy, length up to 1) at jog or sprint pace. Burns stamina
 * when sprinting, recovers it otherwise, and turns the player to face where they go.
 */
export function movePlayer(p, dt, dx, dy, sprint, weather) {
  const len = Math.hypot(dx, dy);
  const scale = len > 1 ? 1 / len : 1;
  const speed = topSpeed(p, sprint, weather);
  const wantX = dx * scale * speed;
  const wantY = dy * scale * speed;
  const ax = wantX - p.vx;
  const ay = wantY - p.vy;
  const a = Math.hypot(ax, ay);
  const maxA = PLAYER.accel * dt;
  if (a > maxA) {
    p.vx += (ax / a) * maxA;
    p.vy += (ay / a) * maxA;
  } else {
    p.vx = wantX; p.vy = wantY;
  }
  if (p.lunge > 0) {
    p.lunge -= dt;
    p.vx = p.fx * PLAYER.sprint * 1.25;
    p.vy = p.fy * PLAYER.sprint * 1.25;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(-PITCH.goalDepth, Math.min(PITCH.length + PITCH.goalDepth, p.x));
  p.y = Math.max(-1.5, Math.min(PITCH.width + 1.5, p.y));
  const moving = Math.hypot(p.vx, p.vy);
  if (moving > 0.5) {
    p.fx = p.vx / moving;
    p.fy = p.vy / moving;
  }
  const running = sprint && len > 0.3;
  if (running) p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain * dt);
  else p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.regen * dt * (moving < 2 ? 1.6 : 1));
  p.cool = Math.max(0, p.cool - dt);
  p.stun = Math.max(0, p.stun - dt);
  p.tackleTimer = Math.max(0, p.tackleTimer - dt);
}

/** A direction (length 0..1) that walks a player to a point, slowing as they arrive. */
export function steerTo(p, tx, ty, arrive = 3) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.15) return { x: 0, y: 0 };
  const k = Math.min(1, d / arrive);
  return { x: (dx / d) * k, y: (dy / d) * k };
}

/** Turn to face a point without moving. */
export function faceToward(p, tx, ty) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d > 0.01) { p.fx = dx / d; p.fy = dy / d; }
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
