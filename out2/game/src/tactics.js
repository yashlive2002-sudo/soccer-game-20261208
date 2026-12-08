// Reading the pitch: how safe a passing lane is, how open a team-mate is, how good a shot is.
// The computer players decide with these, and the HUD shows the same numbers to the human
// player as PASS 82% / SHOT 41% labels, so both sides play by one reading of the game.
import { PITCH } from './config.js';
import { chainBoost } from './chain.js';

/** The x of the goal a team attacks. */
export function attackGoalX(team) {
  return team.dir === 1 ? PITCH.length : 0;
}

export function ownGoalX(team) {
  return team.dir === 1 ? 0 : PITCH.length;
}

/** Distance from point (px, py) to segment a-b, and how far along it (0..1) the nearest point is. */
function segmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return { d: Math.hypot(px - (ax + dx * t), py - (ay + dy * t)), t };
}

/** 0..1: how likely a ground pass from a to b gets through the opponents. */
export function laneSafety(opponents, ax, ay, bx, by) {
  const length = Math.hypot(bx - ax, by - ay);
  let worst = 0;
  for (const o of opponents) {
    const { d, t } = segmentDistance(o.x, o.y, ax, ay, bx, by);
    const reach = 1.0 + t * length * 0.11;
    const risk = Math.max(0, Math.min(1, 1 - (d - 0.6) / (reach + 1.4)));
    if (risk > worst) worst = risk;
  }
  return 1 - worst;
}

/** 0..1: how much room a player has, by the nearest opponent. */
export function openness(opponents, p) {
  let nearest = Infinity;
  for (const o of opponents) nearest = Math.min(nearest, Math.hypot(o.x - p.x, o.y - p.y));
  return Math.max(0, Math.min(1, (nearest - 1) / 6));
}

/** 0..1: how likely a shot from (x, y) by `team` scores, before the shooter's own skill. */
export function shotChance(team, opponents, x, y, links) {
  const gx = attackGoalX(team);
  const gy = PITCH.width / 2;
  const dist = Math.hypot(gx - x, gy - y);
  const half = PITCH.goalWidth / 2;
  const a1 = Math.atan2(gy - half - y, gx - x);
  const a2 = Math.atan2(gy + half - y, gx - x);
  let opening = Math.abs(a2 - a1);
  if (opening > Math.PI) opening = 2 * Math.PI - opening;
  let chance = Math.max(0, 1.2 - dist / 26) * Math.min(1, opening / 0.38);
  for (const o of opponents) {
    const { d, t } = segmentDistance(o.x, o.y, x, y, gx, gy);
    if (t <= 0.02 || t >= 0.999) continue;
    const width = 0.9 + t * half;
    if (d < width) chance *= o.role === 'GK' ? 0.72 : 0.62;
  }
  const boost = chainBoost(links);
  chance *= 1 + boost.saveMalus * 1.6;
  return Math.max(0.01, Math.min(0.95, chance));
}

/** Where to aim a shot: the corner the keeper covers least. */
export function bestShotTarget(team, keeper, x, y) {
  const gx = attackGoalX(team);
  const mid = PITCH.width / 2;
  const inset = PITCH.goalWidth / 2 - 0.65;
  const low = { x: gx, y: mid - inset };
  const high = { x: gx, y: mid + inset };
  if (!keeper) return Math.abs(y - low.y) > Math.abs(y - high.y) ? low : high;
  return Math.abs(keeper.y - low.y) > Math.abs(keeper.y - high.y) ? low : high;
}

/**
 * Every team-mate the carrier could pass to, best first: lane safety, the receiver's room, how
 * far it moves the ball forward and the shot the receiver would have. `percent` is what the HUD
 * shows: the chance the pass arrives and the receiver keeps it.
 */
export function passOptions(world, carrier) {
  const team = carrier.team;
  const opponents = world.teams[1 - team.index].players;
  const goalX = attackGoalX(team);
  const options = [];
  for (const mate of team.players) {
    if (mate === carrier) continue;
    const d = Math.hypot(mate.x - carrier.x, mate.y - carrier.y);
    if (d < 4 || d > 42) continue;
    const leadX = mate.x + mate.vx * 0.35;
    const leadY = mate.y + mate.vy * 0.35;
    const safety = laneSafety(opponents, carrier.x, carrier.y, leadX, leadY);
    const room = openness(opponents, mate);
    const progress = (Math.abs(goalX - carrier.x) - Math.abs(goalX - mate.x)) / 30;
    const shot = shotChance(team, opponents, mate.x, mate.y, Math.min(5, team.chain + 1));
    const percent = Math.round(Math.max(0.03, Math.min(0.98, safety * (0.55 + 0.45 * room))) * 100);
    let score = safety * 0.7 + room * 0.25 + progress * 0.45 + shot * 0.5 - (d > 30 ? 0.15 : 0);
    if (mate.role === 'GK') score -= 0.5;
    options.push({ mate, x: leadX, y: leadY, safety, room, progress, shot, percent, score, distance: d });
  }
  options.sort((a, b) => b.score - a.score);
  return options;
}

/** The nearest player of a list to a point, skipping any in `skip`. */
export function nearestTo(list, x, y, skip = null) {
  let best = null;
  let bestD = Infinity;
  for (const p of list) {
    if (p === skip) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

/** How hard the carrier is pressed: the nearest opponent's distance. */
export function pressure(world, carrier) {
  const opp = world.teams[1 - carrier.team.index].players;
  const near = nearestTo(opp, carrier.x, carrier.y);
  return near ? Math.hypot(near.x - carrier.x, near.y - carrier.y) : Infinity;
}
