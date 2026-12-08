// The computer players: holding the team's shape, making support runs, pressing the carrier,
// chasing loose balls and, on the ball, choosing between a shot, a pass and a dribble by the
// same readings the HUD shows. Each club's style (tempo, press, risk) tilts those choices.
import { PITCH, STAMINA } from './config.js';
import { SHAPE, movePlayer, steerTo, faceToward } from './players.js';
import { predictBall } from './ball.js';
import { attackGoalX, ownGoalX, bestShotTarget, laneSafety, openness, passOptions, pressure, shotChance } from './tactics.js';
import { passBall, shootBall, clearBall } from './kicks.js';

const L = PITCH.length;
const W = PITCH.width;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/** Where a player stands in the team's shape right now, shifted with the ball and the phase. */
export function shapeSpot(world, p) {
  const team = p.team;
  const s = SHAPE[p.slot];
  const ball = world.ball;
  let x = team.dir === 1 ? s.x : L - s.x;
  let y = s.y;
  if (p.slot !== 0) {
    const attacking = world.possession === team;
    x += (ball.x - L / 2) * 0.5 + (attacking ? team.dir * 8 : -team.dir * 3);
    y += (ball.y - W / 2) * (attacking ? 0.18 : 0.34);
    if (p.role === 'DEF') {
      const limit = L / 2 + team.dir * 12;
      x = team.dir === 1 ? Math.min(x, limit) : Math.max(x, limit);
    }
  }
  return { x: clamp(x, 2.5, L - 2.5), y: clamp(y, 2.5, W - 2.5) };
}

/** Find room to receive: a few spots around the shape spot, scored by space, lane and progress. */
function supportSpot(world, p, carrier) {
  const base = shapeSpot(world, p);
  const team = p.team;
  const opponents = world.teams[1 - team.index].players;
  const goalX = attackGoalX(team);
  let best = base;
  let bestScore = -Infinity;
  for (let i = 0; i < 7; i += 1) {
    const ang = (i / 7) * Math.PI * 2 + world.rng.range(0, 0.8);
    const r = i === 0 ? 0 : world.rng.range(3, 8);
    const cand = { x: clamp(base.x + Math.cos(ang) * r, 3, L - 3), y: clamp(base.y + Math.sin(ang) * r, 3, W - 3) };
    if (p.role === 'FWD') cand.x = clamp(goalX - team.dir * world.rng.range(9, 16), 3, L - 3);
    const lane = carrier ? laneSafety(opponents, carrier.x, carrier.y, cand.x, cand.y) : 0.5;
    const room = openness(opponents, cand);
    const forward = (Math.abs(goalX - base.x) - Math.abs(goalX - cand.x)) / 10;
    const score = lane * 1.1 + room * 0.9 + forward * 0.4;
    if (score > bestScore) { bestScore = score; best = cand; }
  }
  return best;
}

/** The ball carrier's choice: shoot, pass or dribble. */
function carrierThink(world, p, dt) {
  const team = p.team;
  const style = team.club.style;
  const opponents = world.teams[1 - team.index].players;
  const goalX = attackGoalX(team);
  p.decide -= dt;
  const press = pressure(world, p);
  if (p.decide <= 0 || press < 1.6) {
    p.decide = 0.22 + (1 - style.tempo) * 0.45 + world.rng.range(0, 0.2);
    const distGoal = Math.hypot(goalX - p.x, W / 2 - p.y);
    const shot = shotChance(team, opponents, p.x, p.y, team.chain);
    const threshold = 0.3 - style.risk * 0.1 - team.chain * 0.035;
    if (distGoal < 31 && (shot > threshold || (distGoal < 13 && shot > 0.12) || (team.chain >= 4 && shot > 0.14))) {
      const keeper = opponents[0];
      const aim = bestShotTarget(team, keeper, p.x, p.y);
      const power = clamp(0.5 + distGoal / 55 + world.rng.range(-0.08, 0.12), 0.45, 0.98);
      shootBall(world, p, aim.x, aim.y, power);
      return;
    }
    // Once the chain is building, a pass backwards is worth less: the move should go somewhere.
    const builtUp = team.chain >= 2;
    const options = passOptions(world, p)
      .map((o) => ({ ...o, score: o.score + (o.progress > 0.1 ? 0.15 : 0) - (builtUp && o.progress < -0.05 ? 0.35 : 0) }))
      .sort((a, b) => b.score - a.score);
    const best = options[0];
    const held = world.holdTime;
    const passWant = best ? best.score + (press < 2.6 ? 0.35 : 0) + Math.min(0.45, held * 0.15) + style.tempo * 0.1 : -1;
    const ahead = openAhead(world, p);
    const dribbleWant = ahead ? 0.85 + (builtUp ? 0.25 : 0) : 0.2;
    if (p.role === 'DEF' && press < 3 && (!best || best.safety < 0.35)) {
      clearBall(world, p);
      return;
    }
    if (best && best.safety > 0.4 && passWant > dribbleWant) {
      const lofted = best.distance > 20 && best.safety < 0.65;
      passBall(world, p, best.x, best.y, lofted, best.mate);
      return;
    }
    p.runX = team.dir;
    p.runY = (W / 2 - p.y) / 40;
  }
  let dx = p.runX || team.dir;
  let dy = p.runY || 0;
  for (const o of opponents) {
    const ox = p.x - o.x;
    const oy = p.y - o.y;
    const d = Math.hypot(ox, oy);
    if (d < 5 && d > 0.01) {
      dx += (ox / d) * (5 - d) * 0.22;
      dy += (oy / d) * (5 - d) * 0.45;
    }
  }
  if (p.y < 4) dy += 0.6;
  if (p.y > W - 4) dy -= 0.6;
  const sprint = p.stamina > STAMINA.low + 5 && openAhead(world, p);
  movePlayer(p, dt, dx, dy, sprint, world.weather);
}

/** No opponent in a cone ahead of the carrier, out to 7 metres. */
function openAhead(world, p) {
  const opponents = world.teams[1 - p.team.index].players;
  for (const o of opponents) {
    const ox = o.x - p.x;
    const oy = o.y - p.y;
    const along = ox * p.team.dir;
    if (along > 0 && along < 7 && Math.abs(oy) < 2.5 + along * 0.4) return false;
  }
  return true;
}

/** The goalkeeper: angle play, rushing loose balls in the box, diving at shots, distributing. */
function keeperThink(world, gk, dt) {
  const team = gk.team;
  const ball = world.ball;
  const goalX = ownGoalX(team);
  const mid = W / 2;
  const half = PITCH.goalWidth / 2;
  if (ball.owner === gk) {
    gk.decide -= dt;
    movePlayer(gk, dt, 0, 0, false, world.weather);
    faceToward(gk, L / 2, mid);
    if (gk.decide <= 0) {
      const options = passOptions(world, gk).filter((o) => o.safety > 0.35);
      if (options.length > 0) passBall(world, gk, options[0].x, options[0].y, options[0].distance > 18, options[0].mate);
      else clearBall(world, gk);
    }
    return;
  }
  let tx;
  let ty;
  let sprint = false;
  const shot = ball.shot && ball.shot.team !== team ? ball.shot : null;
  const towardGoal = (goalX - ball.x) * ball.vx > 0;
  if (shot && towardGoal && Math.abs(ball.vx) > 2) {
    const t = (goalX - ball.x) / ball.vx;
    const cy = ball.y + ball.vy * t;
    tx = goalX + team.dir * 0.7;
    ty = clamp(cy, mid - half - 0.6, mid + half + 0.6);
    sprint = true;
    if (t < 0.45 && gk.dive <= 0 && Math.abs(cy - gk.y) > 0.9) {
      gk.dive = 0.55;
      gk.diveX = 0;
      gk.diveY = Math.sign(cy - gk.y);
    }
  } else {
    const inBox = Math.abs(ball.x - goalX) < PITCH.boxDepth - 2 && Math.abs(ball.y - mid) < PITCH.boxWidth / 2 - 4;
    const loose = !ball.owner && ball.z < 1.6;
    if (inBox && loose && world.possession !== world.teams[1 - team.index]) {
      const at = predictBall(ball, 0.3, world.weather);
      tx = at.x; ty = at.y; sprint = true;
    } else {
      const bx = ball.x - goalX;
      const by = ball.y - mid;
      const d = Math.hypot(bx, by) || 1;
      const out = clamp(1.2 + (40 - d) * 0.05, 1.2, 3.2);
      tx = goalX + (bx / d) * out;
      ty = clamp(mid + (by / d) * out, mid - half - 0.3, mid + half + 0.3);
    }
  }
  if (gk.dive > 0) {
    gk.dive -= dt;
    gk.y += gk.diveY * 8.5 * dt;
    gk.y = clamp(gk.y, mid - half - 2, mid + half + 2);
    gk.vx = 0; gk.vy = gk.diveY * 8.5;
    return;
  }
  const dir = steerTo(gk, tx, ty, 1.5);
  movePlayer(gk, dt, dir.x, dir.y, sprint, world.weather);
  faceToward(gk, ball.x, ball.y);
}

/** Every computer-run player on both teams, for one step. */
export function updateAI(world, dt, humanPlayer, humanPress) {
  const ball = world.ball;
  for (const team of world.teams) {
    const other = world.teams[1 - team.index];
    const hasBall = world.possession === team && ball.owner && ball.owner.team === team;
    const passTarget = world.pendingPass && world.pendingPass.team === team ? world.pendingPass.to : null;
    const chasers = world.phase === 'play' ? pickChasers(world, team, humanPlayer, humanPress) : [];
    for (const p of team.players) {
      if (p === humanPlayer) continue;
      if (p.slot === 0) { keeperThink(world, p, dt); continue; }
      if (ball.owner === p) {
        if (world.phase === 'play') carrierThink(world, p, dt);
        else movePlayer(p, dt, 0, 0, false, world.weather);
        continue;
      }
      if (p === passTarget && !ball.owner) {
        const at = predictBall(ball, 0.35, world.weather);
        const dir = steerTo(p, at.x, at.y, 1);
        movePlayer(p, dt, dir.x, dir.y, true, world.weather);
        continue;
      }
      const chaseIndex = chasers.indexOf(p);
      if (chaseIndex >= 0) {
        chase(world, p, dt, chaseIndex, other);
        continue;
      }
      let spot;
      if (hasBall) {
        p.runTimer -= dt;
        if (p.runTimer <= 0) {
          p.runTimer = world.rng.range(0.8, 1.6);
          const s = supportSpot(world, p, ball.owner);
          p.runX = s.x; p.runY = s.y;
        }
        spot = { x: p.runX, y: p.runY };
      } else {
        spot = shapeSpot(world, p);
        const mark = markTarget(world, p, other);
        if (mark) {
          const gx = ownGoalX(team);
          spot.x = spot.x * 0.45 + (mark.x + (gx - mark.x) * 0.12) * 0.55;
          spot.y = spot.y * 0.45 + mark.y * 0.55;
        }
      }
      const dir = steerTo(p, spot.x, spot.y, 3);
      const far = Math.hypot(spot.x - p.x, spot.y - p.y) > 9;
      movePlayer(p, dt, dir.x, dir.y, far && p.stamina > 50, world.weather);
      if (Math.hypot(p.vx, p.vy) < 1) faceToward(p, ball.x, ball.y);
    }
  }
}

/** The one or two players of a team who go for the ball. */
function pickChasers(world, team, humanPlayer, humanPress) {
  const ball = world.ball;
  if (ball.owner && ball.owner.team === team) return [];
  if (world.pendingPass && world.pendingPass.team === team && !ball.owner) return [];
  const human = humanPlayer && humanPlayer.team === team ? humanPlayer : null;
  const ranked = team.players
    .filter((p) => p.slot !== 0 && p !== human)
    .map((p) => ({ p, d: Math.hypot(p.x - ball.x, p.y - ball.y) }))
    .sort((a, b) => a.d - b.d)
    .map((r) => r.p);
  if (!human) return ranked.slice(0, team.club.style.press > 0.6 ? 2 : 1);
  // The human chases loose balls (control switches to the nearest); a team-mate covers goal-side,
  // or presses too while the human holds Q.
  if (!ball.owner) return [];
  return humanPress ? ranked.slice(0, 1) : [null, ranked[0]];
}

/** Close down the ball: the first chaser presses and tackles, the second covers goal-side. */
function chase(world, p, dt, index, other) {
  const ball = world.ball;
  const team = p.team;
  let tx;
  let ty;
  if (ball.owner) {
    const c = ball.owner;
    const gx = ownGoalX(team);
    const goalSide = index === 0 ? 0.9 : 3.2;
    const dx = gx - c.x;
    const dy = W / 2 - c.y;
    const d = Math.hypot(dx, dy) || 1;
    tx = c.x + (dx / d) * goalSide;
    ty = c.y + (dy / d) * goalSide;
    if (index === 0 && Math.hypot(c.x - p.x, c.y - p.y) < 1.5 && p.tackleTimer <= 0 && p.stun <= 0) {
      p.tackleTimer = 0.9 - team.club.style.press * 0.35;
      world.tryTackle(p, c);
    }
  } else {
    const t = Math.min(1.2, Math.hypot(ball.x - p.x, ball.y - p.y) / 8);
    const at = predictBall(ball, t, world.weather);
    tx = at.x; ty = at.y;
  }
  const dir = steerTo(p, tx, ty, 0.8);
  const sprint = p.stamina > STAMINA.low && Math.hypot(ball.x - p.x, ball.y - p.y) < 22;
  movePlayer(p, dt, dir.x, dir.y, sprint, world.weather);
  if (sprint) p.stamina = Math.max(0, p.stamina - STAMINA.pressDrain * dt * team.club.style.press);
}

/** The attacker in this defender's area worth staying close to, if any. */
function markTarget(world, p, other) {
  const base = shapeSpot(world, p);
  let best = null;
  let bestD = 9;
  for (const o of other.players) {
    if (o.slot === 0 || o === world.ball.owner) continue;
    const d = Math.hypot(o.x - base.x, o.y - base.y);
    if (d < bestD) { bestD = d; best = o; }
  }
  return best;
}
