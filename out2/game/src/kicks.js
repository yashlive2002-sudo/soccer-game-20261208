// Striking the ball: ground passes, lofted passes and shots. A pass is weighted to arrive at
// a team-mate's feet; a lofted ball is given the lift to land on its spot; a shot rises with its
// power and spends the chain, which makes it faster and straighter.
import { BALL, SHOT } from './config.js';
import { launchBall } from './ball.js';
import { chainBoost, resetChain } from './chain.js';

function tiredness(p) {
  return 1 - Math.min(1, p.stamina / 60);
}

/** Pass along the ground (or lofted) toward a point, meant for `intended` (may be null). */
export function passBall(world, p, tx, ty, lofted, intended) {
  const ball = world.ball;
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const error = world.rng.wobble() * (0.025 + tiredness(p) * 0.05 + (lofted ? 0.03 : 0));
  const angle = Math.atan2(dy, dx) + error;
  let speed;
  let vz = 0;
  if (lofted) {
    speed = Math.max(11, Math.min(26, d * 0.9 + 6));
    vz = (BALL.gravity * (d / speed)) / 2;
  } else {
    const k = BALL.groundFriction * world.weather.friction;
    speed = Math.max(8, Math.min(25, d * k + 4 + BALL.rollDecel));
  }
  launchBall(ball, Math.cos(angle) * speed, Math.sin(angle) * speed, vz);
  ball.lastTouch = p.team;
  ball.lastPlayer = p;
  p.cool = 0.3;
  p.team.stats.passTries += 1;
  world.pendingPass = { team: p.team, from: p, to: intended, lofted, age: 0 };
  world.events.push({ type: 'kick', power: Math.min(1, speed / 25), player: p });
}

/** Shoot toward (tx, ty) with power 0..1. The chain the team built goes into this shot. */
export function shootBall(world, p, tx, ty, power) {
  const ball = world.ball;
  const team = p.team;
  const links = team.chain;
  const boost = chainBoost(links);
  const spread = (SHOT.baseSpread + tiredness(p) * 0.07 + power * power * 0.04) * boost.spread;
  const angle = Math.atan2(ty - ball.y, tx - ball.x) + world.rng.wobble() * spread;
  const speed = (SHOT.minSpeed + (SHOT.maxSpeed - SHOT.minSpeed) * power) * boost.speed;
  const vz = Math.max(0.3, 1.1 + power * 4.1 + world.rng.wobble() * 1.3 * boost.spread);
  launchBall(ball, Math.cos(angle) * speed, Math.sin(angle) * speed, vz);
  ball.lastTouch = team;
  ball.lastPlayer = p;
  ball.shot = { team, shooter: p, links, strike: boost.strike, saveMalus: boost.saveMalus, rolled: false, age: 0 };
  p.cool = 0.4;
  p.shots += 1;
  team.stats.shots += 1;
  world.pendingPass = null;
  resetChain(team);
  world.events.push({ type: 'shot', player: p, links, power });
}

/** Hoof it clear: a high ball up the pitch, away from danger. */
export function clearBall(world, p) {
  const tx = p.x + p.team.dir * 30;
  const ty = p.y + world.rng.range(-12, 12);
  passBall(world, p, tx, Math.max(4, Math.min(52, ty)), true, null);
}
