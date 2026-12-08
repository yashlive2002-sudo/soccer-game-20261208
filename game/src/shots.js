// The screenshot scenes behind ?shot=match|goal|fulltime|title|penalties. Each plays real
// computer-against-computer football forward from a seed with the game's own rules until the
// moment it wants (a chain attack, a goal, the final whistle), so every frame is the game's own.
import { STEP } from './config.js';
import { createMatch, stepMatch } from './match.js';
import { createCrowd, updateCrowd } from './crowd.js';
import { createMatchCamera, followBall } from './camera.js';
import { createEffects, updateEffects } from './effects.js';
import { createShow, narrate, ageShow } from './narrator.js';
import { excitement } from './scene.js';
import { createRandom } from './random.js';
import { CLUBS } from './clubs.js';
import { attackGoalX, passOptions } from './tactics.js';
import { createShootout } from './penalties.js';

function setup(opts) {
  const world = createMatch({ mode: 'match', realMinutes: 4, humanSide: null, ...opts });
  const crowd = createCrowd(world.stadium, CLUBS[opts.home], CLUBS[opts.away], opts.seed);
  const fx = createEffects(createRandom(opts.seed + 3));
  const show = createShow();
  return { world, crowd, fx, show, time: 0, cam: createMatchCamera() };
}

function advance(scene) {
  const { world, crowd, fx, show } = scene;
  stepMatch(world, STEP, null);
  narrate(world, show, crowd, null, fx);
  updateCrowd(crowd, STEP, excitement(world), fx.rng);
  followBall(scene.cam, world, STEP);
  updateEffects(fx, STEP, world.weather);
  ageShow(show, STEP);
  scene.time += STEP;
}

/** Run until `done(world)` holds, at most `limit` seconds. */
function runUntil(scene, done, limit) {
  for (let i = 0; i < limit / STEP; i += 1) {
    advance(scene);
    if (done(scene.world)) return true;
  }
  return false;
}

export function stageShot(name, seed) {
  if (name === 'goal') {
    const scene = setup({ home: 4, away: 3, stadium: 3, weather: 0, seed });
    let chainGoal = false;
    runUntil(scene, (w) => {
      if (w.phase === 'goal' && w.lastGoal) {
        if (w.lastGoal.links >= 3) { chainGoal = true; return true; }
        if (w.clock > 70) return true;
      }
      return w.phase === 'fulltime';
    }, 400);
    runUntil(scene, () => false, chainGoal ? 0.9 : 0.9);
    followBall(scene.cam, scene.world, null);
    return { screen: 'match', ...scene, featured: scene.world.lastGoal ? scene.world.lastGoal.scorer : null };
  }
  if (name === 'fulltime') {
    const scene = setup({ home: 2, away: 7, stadium: 2, weather: 1, seed, realMinutes: 3 });
    runUntil(scene, (w) => w.phase === 'fulltime', 400);
    followBall(scene.cam, scene.world, null);
    return { screen: 'match', ...scene, featured: null };
  }
  if (name === 'title') {
    const scene = setup({ home: 0, away: 1, stadium: 4, weather: 2, seed, realMinutes: 30 });
    runUntil(scene, () => false, 14);
    return { screen: 'title', ...scene, menu: { row: 6, mode: 0, home: 0, away: 1, stadium: 0, weather: 0, length: 1, hits: [] } };
  }
  if (name === 'penalties') {
    const so = createShootout(5, 6, seed);
    so.kicks = [[true, false, true], [true, true]];
    so.turn = 1;
    so.phase = 'aim';
    return { screen: 'shootout', shootout: so, stadium: 4 };
  }
  const scene = setup({ home: 0, away: 1, stadium: 0, weather: 0, seed });
  const attacking = (w) => {
    const o = w.ball.owner;
    if (!o || w.phase !== 'play' || o.slot === 0) return false;
    const team = o.team;
    const near = Math.abs(attackGoalX(team) - o.x) < 34;
    if (!(team.index === 0 && team.chain >= 3 && near && w.clock > 55)) return false;
    const reads = passOptions(w, o);
    return reads.length >= 3 && reads[0].percent >= 60;
  };
  if (!runUntil(scene, attacking, 240)) runUntil(scene, (w) => w.ball.owner && w.ball.owner.team.index === 0 && w.ball.owner.slot !== 0 && w.phase === 'play', 60);
  followBall(scene.cam, scene.world, null);
    return { screen: 'match', ...scene, featured: scene.world.ball.owner };
}
