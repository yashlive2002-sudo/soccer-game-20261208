// The referee and the rules: kick-offs, the clock and two halves, possession and touches,
// tackles, saves, goals, throw-ins, corners and goal kicks, substitutions at half time and the
// final whistle. The human's player is steered here from the input; everyone else by ai.js.
import { BALL, MATCH, PITCH, PLAYER, KEEPER_KITS, STAMINA } from './config.js';
import { CLUBS, ON_PITCH } from './clubs.js';
import { STADIUMS, WEATHERS } from './stadiums.js';
import { createRandom } from './random.js';
import { createBall, placeBall, stepBall, ballSpeed, launchBall } from './ball.js';
import { SHAPE, createPlayer, movePlayer, faceToward } from './players.js';
import { addLink, breakChain, resetChain, tickChain } from './chain.js';
import { attackGoalX, ownGoalX, nearestTo, passOptions } from './tactics.js';
import { passBall, shootBall } from './kicks.js';
import { updateAI } from './ai.js';

const L = PITCH.length;
const W = PITCH.width;

function createTeam(index, clubIndex, practiceKeeperOnly) {
  const club = CLUBS[clubIndex];
  const team = {
    index, club, clubIndex,
    keeperKit: KEEPER_KITS[index],
    dir: index === 0 ? 1 : -1,
    players: [], bench: [],
    score: 0, chain: 0, chainTimer: 0, bestChain: 0,
    controlled: null,
    stats: { shots: 0, onTarget: 0, passes: 0, passTries: 0, possession: 0, tackles: 0, saves: 0, chainGoals: 0, corners: 0 },
  };
  const count = practiceKeeperOnly ? 1 : ON_PITCH;
  for (let slot = 0; slot < count; slot += 1) team.players.push(createPlayer(team, slot, slot));
  for (let i = ON_PITCH; i < club.squad.length; i += 1) team.bench.push(i);
  resetChain(team);
  return team;
}

/**
 * A new match. opts: mode ('match' or 'practice'), home and away club indexes, stadium and weather
 * indexes, realMinutes (the length of the whole match in real minutes), humanSide (0, 1 or null
 * for computer against computer) and seed.
 */
export function createMatch(opts) {
  const world = {
    opts,
    mode: opts.mode,
    rng: createRandom(opts.seed || 7),
    stadium: STADIUMS[opts.stadium],
    weather: WEATHERS[opts.weather],
    teams: [],
    ball: createBall(),
    phase: 'kickoff',
    phaseTimer: 0,
    clock: 0,
    half: 1,
    minutesPerSecond: 90 / ((opts.realMinutes || 4) * 60),
    events: [],
    goals: [],
    pendingPass: null,
    possession: null,
    holdTime: 0,
    restart: null,
    time: 0,
    firstKickoff: null,
    lastGoal: null,
    humanSide: opts.humanSide,
  };
  world.teams.push(createTeam(0, opts.home, false));
  world.teams.push(createTeam(1, opts.away, opts.mode === 'practice'));
  world.tryTackle = (tackler, carrier) => tryTackle(world, tackler, carrier, 0);
  world.firstKickoff = world.teams[0];
  startKickoff(world, world.teams[0]);
  return world;
}

export function allPlayers(world) {
  return world.teams[0].players.concat(world.teams[1].players);
}

/** Line both teams up in their own halves; the kicking team's striker stands on the ball. */
function startKickoff(world, team) {
  for (const t of world.teams) {
    for (const p of t.players) {
      const s = SHAPE[p.slot];
      const depth = Math.min(s.x * 0.82, L / 2 - 2.5);
      p.x = t.dir === 1 ? depth : L - depth;
      p.y = s.y;
      p.vx = 0; p.vy = 0; p.fx = t.dir; p.fy = 0;
      p.dive = 0; p.lunge = 0; p.stun = 0; p.cool = 0;
    }
  }
  placeBall(world.ball, L / 2, W / 2);
  const taker = team.players.find((p) => p.slot === 6) || team.players[0];
  taker.x = L / 2 - team.dir * 0.9;
  taker.y = W / 2;
  const mate = team.players.find((p) => p.slot === 4);
  if (mate) { mate.x = L / 2 - team.dir * 6; mate.y = W / 2 + 2; }
  world.ball.owner = taker;
  world.possession = team;
  world.pendingPass = null;
  world.phase = 'kickoff';
  world.restart = { type: 'kickoff', team, taker, wait: MATCH.kickoffPause };
  for (const t of world.teams) resetChain(t);
  if (world.humanSide !== null && world.humanSide !== undefined) {
    const human = world.teams[world.humanSide];
    human.controlled = human === team ? taker : nearestTo(human.players.filter((p) => p.slot !== 0), L / 2, W / 2);
  }
  world.events.push({ type: 'kickoff', team, player: taker });
}

/** A dead-ball restart: the taker stands on the ball until they play it. */
function startRestart(world, type, team, x, y) {
  const ball = world.ball;
  placeBall(ball, x, y);
  let taker;
  if (type === 'goalKick') taker = team.players[0];
  else taker = nearestTo(team.players.filter((p) => p.slot !== 0), x, y) || team.players[0];
  taker.x = x + (x < 1 ? -0.7 : x > L - 1 ? 0.7 : 0);
  taker.y = y + (y < 1 ? -0.7 : y > W - 1 ? 0.7 : 0);
  taker.vx = 0; taker.vy = 0;
  faceToward(taker, L / 2, W / 2);
  ball.owner = taker;
  taker.decide = MATCH.restartDelay + 0.5;
  world.possession = team;
  world.pendingPass = null;
  world.phase = 'restart';
  world.restart = { type, team, taker, wait: MATCH.restartDelay };
  if (type === 'corner') team.stats.corners += 1;
  const human = world.humanSide === null || world.humanSide === undefined ? null : world.teams[world.humanSide];
  if (human === team) human.controlled = taker;
  world.events.push({ type, team, player: taker });
}

/** A tackle attempt: success knocks the ball loose, failure leaves the tackler off balance. */
export function tryTackle(world, tackler, carrier, bonus) {
  const ball = world.ball;
  if (ball.owner !== carrier) return false;
  const d = Math.hypot(tackler.x - ball.x, tackler.y - ball.y);
  if (d > PLAYER.tackleReach) return false;
  const chance = 0.4 + bonus + (tackler.stamina - carrier.stamina) / 260 + tackler.team.club.style.press * 0.1 - (carrier.slot === 0 ? 0.3 : 0);
  if (world.rng.chance(chance)) {
    launchBall(ball, tackler.fx * 4 + world.rng.wobble() * 2, tackler.fy * 4 + world.rng.wobble() * 2, 0);
    ball.lastTouch = tackler.team;
    ball.lastPlayer = tackler;
    carrier.stun = 0.55;
    carrier.cool = 0.55;
    tackler.tackles += 1;
    tackler.team.stats.tackles += 1;
    world.pendingPass = null;
    world.events.push({ type: 'tackle', player: tackler, victim: carrier });
    return true;
  }
  tackler.stun = 0.45;
  return false;
}

function gainPossession(world, p) {
  const ball = world.ball;
  const team = p.team;
  const pass = world.pendingPass;
  ball.owner = p;
  ball.lastTouch = team;
  ball.lastPlayer = p;
  ball.shot = null;
  ball.z = 0;
  p.touches += 1;
  p.decide = 0.12 + world.rng.range(0, 0.25);
  if (world.possession && world.possession !== team) breakChain(world.possession);
  if (pass && pass.team === team && pass.from !== p) {
    team.stats.passes += 1;
    pass.from.passes += 1;
    const links = addLink(team);
    world.events.push({ type: 'pass', player: pass.from, receiver: p, links, team });
  } else if (pass && pass.team !== team) {
    world.events.push({ type: 'interception', player: p, victim: pass.from });
  }
  world.possession = team;
  world.pendingPass = null;
  world.holdTime = 0;
}

/** The keeper meets a shot: save (catch or parry) or be beaten. */
function keeperMeetsShot(world, gk, reach, d) {
  const ball = world.ball;
  const shot = ball.shot;
  shot.rolled = true;
  const speed = ballSpeed(ball);
  let chance = 0.88 - Math.max(0, speed - 20) * 0.015 - shot.saveMalus * 0.6 - (d / reach) * 0.2 + (gk.dive > 0 ? 0.06 : 0);
  chance = Math.max(0.12, Math.min(0.92, chance));
  if (!world.rng.chance(chance)) {
    gk.cool = 0.6;
    return;
  }
  gk.saves += 1;
  gk.team.stats.saves += 1;
  shot.team.stats.onTarget += 1;
  if (speed < 20.5 && ball.z < 2) {
    gainPossession(world, gk);
    gk.decide = 1.2;
    world.events.push({ type: 'catch', keeper: gk, shooter: shot.shooter });
    return;
  }
  ball.vx = -ball.vx * 0.22 + gk.team.dir * 3;
  ball.vy = (world.rng.chance(0.5) ? 1 : -1) * world.rng.range(4, 9);
  ball.vz = 2.6;
  ball.shot = null;
  ball.lastTouch = gk.team;
  ball.lastPlayer = gk;
  gk.cool = 0.5;
  world.pendingPass = null;
  world.events.push({ type: 'save', keeper: gk, shooter: shot.shooter });
}

/** Who, if anyone, touches a free ball this step. */
function resolveTouches(world) {
  const ball = world.ball;
  if (ball.owner || ball.z > BALL.keeperHeight) return;
  const speed = ballSpeed(ball);
  let best = null;
  let bestD = Infinity;
  let bestReach = 1;
  for (const team of world.teams) {
    for (const p of team.players) {
      if (p.cool > 0 || p.stun > 0.3) continue;
      const keeperInBox = p.slot === 0 && Math.abs(p.x - ownGoalX(team)) < PITCH.boxDepth && Math.abs(p.y - W / 2) < PITCH.boxWidth / 2;
      if (ball.shot && ball.shot.team === team && speed > 12) continue;
      const reach = keeperInBox ? PLAYER.keeperReach + (p.dive > 0 ? 0.8 : 0) : PLAYER.reach + (p.lunge > 0 ? 0.4 : 0);
      const maxZ = keeperInBox ? BALL.keeperHeight : BALL.controlHeight;
      if (ball.z > maxZ) continue;
      const d = Math.hypot(p.x - ball.x, p.y - ball.y);
      if (d < reach && d < bestD) { best = p; bestD = d; bestReach = reach; }
    }
  }
  if (!best) return;
  const p = best;
  if (p.slot === 0 && ball.shot && ball.shot.team !== p.team && !ball.shot.rolled) {
    keeperMeetsShot(world, p, bestReach, bestD);
    return;
  }
  const fromOpponent = ball.lastTouch && ball.lastTouch !== p.team;
  if (speed > 17 && p.slot !== 0 && fromOpponent && !world.rng.chance(0.25)) {
    ball.vx = -ball.vx * 0.3 + world.rng.wobble() * 5;
    ball.vy = ball.vy * 0.3 + world.rng.wobble() * 5;
    ball.vz = Math.max(ball.vz, 1.5);
    ball.lastTouch = p.team;
    ball.lastPlayer = p;
    if (ball.shot) world.events.push({ type: 'block', player: p, shooter: ball.shot.shooter });
    ball.shot = null;
    world.pendingPass = null;
    p.cool = 0.35;
    return;
  }
  gainPossession(world, p);
}

function scoreGoal(world, team) {
  const ball = world.ball;
  const scorer = ball.lastPlayer;
  const own = scorer && scorer.team !== team;
  const links = ball.shot && ball.shot.team === team ? ball.shot.links : 0;
  team.score += 1;
  if (ball.shot && ball.shot.team === team) team.stats.onTarget += 1;
  if (links >= 3) team.stats.chainGoals += 1;
  if (scorer && !own) scorer.goals += 1;
  const goal = { team, scorer, name: scorer ? scorer.name : '—', own, minute: Math.max(1, Math.ceil(world.clock)), links };
  world.goals.push(goal);
  world.lastGoal = goal;
  world.phase = 'goal';
  world.phaseTimer = MATCH.goalPause;
  world.pendingPass = null;
  ball.inNet = true;
  for (const t of world.teams) resetChain(t);
  world.events.push({ type: 'goal', team, player: scorer, links, own });
}

/** The ball left the pitch: goal, corner, goal kick or throw-in. */
function checkBallOut(world) {
  const ball = world.ball;
  if (ball.x < 0 || ball.x > L) {
    const atRight = ball.x > L;
    const scoring = world.teams.find((t) => attackGoalX(t) === (atRight ? L : 0));
    const defending = world.teams[1 - scoring.index];
    if (Math.abs(ball.y - W / 2) < PITCH.goalWidth / 2 && ball.z < PITCH.goalHeight) {
      scoreGoal(world, scoring);
      return;
    }
    if (ball.shot) world.events.push({ type: 'miss', player: ball.shot.shooter, high: ball.z >= PITCH.goalHeight });
    const gx = atRight ? L : 0;
    if (ball.lastTouch === defending) startRestart(world, 'corner', scoring, gx, ball.y < W / 2 ? 0.4 : W - 0.4);
    else startRestart(world, 'goalKick', defending, gx + defending.dir * 5, W / 2);
    return;
  }
  if (ball.y < 0 || ball.y > W) {
    const team = ball.lastTouch ? world.teams[1 - ball.lastTouch.index] : world.teams[0];
    startRestart(world, 'throwIn', team, Math.max(2, Math.min(L - 2, ball.x)), ball.y < 0 ? 0 : W);
  }
}

/** Keep the opponents back from a dead ball. */
function holdOffOpponents(world) {
  const r = world.restart;
  const ball = world.ball;
  for (const p of world.teams[1 - r.team.index].players) {
    const dx = p.x - ball.x;
    const dy = p.y - ball.y;
    const d = Math.hypot(dx, dy);
    if (d < MATCH.restartDistance && d > 0.01) {
      p.x = ball.x + (dx / d) * MATCH.restartDistance;
      p.y = ball.y + (dy / d) * MATCH.restartDistance;
    }
    if (r.type === 'kickoff') {
      const own = r.team.dir === 1 ? Math.max(p.x, L / 2 + 0.5) : Math.min(p.x, L / 2 - 0.5);
      p.x = own;
    }
  }
}

/** A computer taker plays the restart: a short pass, or a cross for a corner. */
function takeRestartForAI(world) {
  const r = world.restart;
  const taker = r.taker;
  if (taker.slot === 0 && r.type === 'goalKick') return;
  const options = passOptions(world, taker);
  if (r.type === 'corner') {
    const gx = attackGoalX(r.team);
    passBall(world, taker, gx - r.team.dir * world.rng.range(6, 11), W / 2 + world.rng.range(-6, 6), true, null);
    return;
  }
  const pick = options.find((o) => o.safety > 0.3) || options[0];
  if (pick) passBall(world, taker, pick.x, pick.y, r.type === 'throwIn', pick.mate);
}

/** Half time: change ends, rest legs, bring on the two most tired players. */
function changeEnds(world) {
  for (const team of world.teams) {
    team.dir = -team.dir;
    const tired = team.players.filter((p) => p.slot !== 0 && p.stamina < 75).sort((a, b) => a.stamina - b.stamina).slice(0, 2);
    for (const off of tired) {
      if (team.bench.length === 0) break;
      const squadIndex = team.bench.shift();
      const on = createPlayer(team, off.slot, squadIndex);
      team.players[team.players.indexOf(off)] = on;
      world.events.push({ type: 'sub', team, on, off });
    }
    for (const p of team.players) p.stamina = Math.min(STAMINA.max, p.stamina + 35);
  }
  world.half = 2;
  startKickoff(world, world.teams[1 - world.firstKickoff.index]);
}

/** The best team-mate to pass to in the direction the human aims. */
export function pickPassTarget(world, p, aimX, aimY) {
  const ax = aimX - p.x;
  const ay = aimY - p.y;
  const al = Math.hypot(ax, ay) || 1;
  let best = null;
  let bestScore = -Infinity;
  for (const o of passOptions(world, p)) {
    const cos = ((o.x - p.x) * ax + (o.y - p.y) * ay) / (o.distance * al);
    if (cos < 0.55) continue;
    const score = cos * 1.2 + o.percent / 250 - o.distance / 150;
    if (score > bestScore) { bestScore = score; best = o; }
  }
  return best;
}

/** The human's player for this step: auto-switching, movement, passing, shooting, tackling. */
function updateHuman(world, input, dt) {
  const team = world.teams[world.humanSide];
  const ball = world.ball;
  const outfield = team.players.filter((p) => p.slot !== 0);
  if (ball.owner && ball.owner.team === team) team.controlled = ball.owner;
  else if (world.pendingPass && world.pendingPass.team === team && world.pendingPass.to) team.controlled = world.pendingPass.to;
  else if (!ball.owner && world.phase === 'play') {
    const near = nearestTo(outfield, ball.x, ball.y);
    const cur = team.controlled;
    if (!cur || cur.slot === 0 || Math.hypot(near.x - ball.x, near.y - ball.y) + 3 < Math.hypot(cur.x - ball.x, cur.y - ball.y)) team.controlled = near;
  }
  const holding = ball.owner && ball.owner.team === team;
  if (!holding && (input.switchPressed || input.passPressed)) {
    const others = outfield.filter((p) => p !== team.controlled);
    team.controlled = nearestTo(others, ball.x, ball.y) || team.controlled;
  }
  const p = team.controlled;
  if (!p) return null;
  const dead = world.phase !== 'play' && ball.owner === p;
  if (dead) movePlayer(p, dt, 0, 0, false, world.weather);
  else movePlayer(p, dt, input.moveX, input.moveY, input.sprint, world.weather);
  if (ball.owner === p) {
    if (Math.hypot(input.moveX, input.moveY) < 0.1) faceToward(p, input.aimX, input.aimY);
    const waiting = world.restart && world.phase !== 'play' && world.restart.wait > 0;
    if (waiting) return p;
    if (input.passPressed) {
      const target = pickPassTarget(world, p, input.aimX, input.aimY);
      if (target) passBall(world, p, target.x, target.y, false, target.mate);
      else passBall(world, p, input.aimX, input.aimY, false, null);
    } else if (input.chipPressed || (input.shootReleased && world.phase !== 'play')) {
      const mate = nearestTo(team.players, input.aimX, input.aimY, p);
      const near = mate && Math.hypot(mate.x - input.aimX, mate.y - input.aimY) < 7 ? mate : null;
      passBall(world, p, input.aimX, input.aimY, true, near);
    } else if (input.shootReleased) {
      shootBall(world, p, input.aimX, input.aimY, input.power);
    }
  } else if (input.tacklePressed && p.stun <= 0 && p.lunge <= 0) {
    faceToward(p, ball.x, ball.y);
    p.lunge = 0.22;
    p.lungeTackle = true;
    p.stamina = Math.max(0, p.stamina - 5);
  }
  if (p.lungeTackle && ball.owner && ball.owner.team !== team) {
    if (tryTackle(world, p, ball.owner, 0.18)) p.lungeTackle = false;
  }
  if (p.lunge <= 0 && p.lungeTackle) {
    p.lungeTackle = false;
    p.stun = Math.max(p.stun, 0.25);
  }
  return p;
}

/** One fixed step of the match. `input` is the human's input, or null. */
export function stepMatch(world, dt, input) {
  world.time += dt;
  const ball = world.ball;
  if (world.phase === 'fulltime') return;
  if (world.phase === 'goal') {
    world.phaseTimer -= dt;
    stepBall(ball, dt, world.weather);
    const depth = PITCH.goalDepth - 0.3;
    if (ball.x < -depth || ball.x > L + depth) { ball.x = Math.max(-depth, Math.min(L + depth, ball.x)); ball.vx = 0; ball.vy *= 0.5; }
    if (ball.x < 0 || ball.x > L) {
      const side = PITCH.goalWidth / 2 - 0.3;
      if (Math.abs(ball.y - W / 2) > side) { ball.y = W / 2 + Math.sign(ball.y - W / 2) * side; ball.vy = -ball.vy * 0.3; }
      ball.z = Math.min(ball.z, PITCH.goalHeight - 0.3);
    }
    celebrate(world, dt);
    if (world.phaseTimer <= 0) {
      if (world.mode === 'match' && world.clock >= MATCH.halfMinutes * 2) finish(world);
      else if (world.mode === 'match' && world.half === 1 && world.clock >= MATCH.halfMinutes) startHalfTime(world);
      else startKickoff(world, world.teams[1 - world.lastGoal.team.index]);
    }
    return;
  }
  if (world.phase === 'halftime') {
    world.phaseTimer -= dt;
    if (world.phaseTimer <= 0) changeEnds(world);
    return;
  }

  const human = world.humanSide === null || world.humanSide === undefined ? null : updateHuman(world, input || EMPTY_INPUT, dt);
  updateAI(world, dt, human, input ? input.press : false);

  if (world.phase === 'kickoff' || world.phase === 'restart') {
    const r = world.restart;
    r.wait -= dt;
    holdOffOpponents(world);
    if (ball.owner !== r.taker) world.phase = 'play';
    else {
      const humanTaker = human === r.taker;
      if (r.wait <= 0 && !humanTaker) takeRestartForAI(world);
      else if (humanTaker && r.wait < -5) takeRestartForAI(world);
      if (ball.owner !== r.taker) world.phase = 'play';
    }
  }

  stepBall(ball, dt, world.weather);
  if (world.phase === 'play') {
    resolveTouches(world);
    checkBallOut(world);
  }
  if (ball.shot) ball.shot.age += dt;
  if (world.pendingPass && !ball.owner) {
    world.pendingPass.age += dt;
    if (world.pendingPass.age > 3.5) world.pendingPass = null;
  }
  if (ball.owner) world.holdTime += dt;
  for (const team of world.teams) {
    const holding = ball.owner && ball.owner.team === team;
    if (tickChain(team, dt, holding)) world.events.push({ type: 'chainFade', team, player: ball.owner });
  }
  if (world.possession) world.possession.stats.possession += dt;

  if (world.mode === 'match' && world.phase !== 'goal') {
    world.clock += dt * world.minutesPerSecond;
    if (world.half === 1 && world.clock >= MATCH.halfMinutes && world.phase === 'play') {
      world.clock = MATCH.halfMinutes;
      startHalfTime(world);
    } else if (world.half === 2 && world.clock >= MATCH.halfMinutes * 2 && world.phase === 'play') {
      world.clock = MATCH.halfMinutes * 2;
      finish(world);
    }
  }
}

const EMPTY_INPUT = { moveX: 0, moveY: 0, sprint: false, aimX: L / 2, aimY: W / 2, passPressed: false, chipPressed: false, shootReleased: false, power: 0, tacklePressed: false, switchPressed: false, press: false };

function startHalfTime(world) {
  world.phase = 'halftime';
  world.phaseTimer = MATCH.halfTimePause;
  world.ball.owner = null;
  world.events.push({ type: 'halfTime' });
}

function finish(world) {
  world.phase = 'fulltime';
  world.ball.owner = null;
  world.events.push({ type: 'fullTime' });
}

/** After a goal: the scorers gather round the scorer, the others walk back. */
function celebrate(world, dt) {
  const goal = world.lastGoal;
  for (const team of world.teams) {
    for (const p of team.players) {
      let tx;
      let ty;
      if (team === goal.team && goal.scorer && !goal.own) {
        const s = goal.scorer;
        if (p === s) {
          tx = attackGoalX(team) - team.dir * 6; ty = s.y < W / 2 ? 3 : W - 3;
        } else { tx = s.x - team.dir * 1.5; ty = s.y + (p.slot - 3) * 0.9; }
      } else {
        tx = team.dir === 1 ? Math.min(p.x, L / 2 - 4) : Math.max(p.x, L / 2 + 4);
        ty = p.y;
      }
      const dx = tx - p.x;
      const dy = ty - p.y;
      const d = Math.hypot(dx, dy);
      movePlayer(p, dt, d > 0.3 ? dx / Math.max(d, 2) : 0, d > 0.3 ? dy / Math.max(d, 2) : 0, team === goal.team, world.weather);
    }
  }
}

/** For the full-time card: the player who did the most. */
export function playerOfTheMatch(world) {
  let best = null;
  let bestScore = -1;
  for (const team of world.teams) {
    for (const p of team.players) {
      const score = p.goals * 5 + p.passes * 0.4 + p.tackles * 0.8 + p.saves * 1.5 + (team.score > world.teams[1 - team.index].score ? 1 : 0);
      if (score > bestScore) { bestScore = score; best = p; }
    }
  }
  return best;
}
