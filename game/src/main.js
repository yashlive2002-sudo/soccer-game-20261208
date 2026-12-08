// Chainstrike Cup: the app. Title and setup menu over a live computer match, then a Full
// Match, a Penalty Shootout or Practice. A fixed 60 Hz simulation step, drawn every frame
// to a 1280x720 canvas scaled to the window. ?shot=<scene>&seed=<n> draws a screenshot scene.
import { SCREEN, STEP, MATCH } from './config.js';
import { CLUBS } from './clubs.js';
import { STADIUMS, WEATHERS } from './stadiums.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRandom } from './random.js';
import { toWorld, createMatchCamera, followBall } from './camera.js';
import { createMatch, stepMatch } from './match.js';
import { createCrowd, updateCrowd } from './crowd.js';
import { createEffects, updateEffects } from './effects.js';
import { createShow, narrate, ageShow } from './narrator.js';
import { drawMatchScene, excitement } from './scene.js';
import { drawTitle, drawPause, MENU_ROWS } from './render-screens.js';
import { MODES, drawBand } from './render-hud.js';
import { createShootout, stepShootout, drawShootout, SHOOTOUT_CAMERA } from './penalties.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = SCREEN.width;
canvas.height = SCREEN.height;
const status = document.getElementById('status');

function fit() {
  const k = Math.min(window.innerWidth / SCREEN.width, window.innerHeight / SCREEN.height);
  canvas.style.width = `${Math.floor(SCREEN.width * k)}px`;
  canvas.style.height = `${Math.floor(SCREEN.height * k)}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - SCREEN.width * k) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - SCREEN.height * k) / 2)}px`;
}
window.addEventListener('resize', fit);
fit();

const input = createInput(canvas);
const audio = createAudio();
const HINT = 'WASD move · Shift sprint · Click pass · Hold Space shoot · E loft · Q press · Tab switch · P pause';

const app = {
  screen: 'title',
  menu: { row: 6, mode: 0, home: 0, away: 1, stadium: 0, weather: 0, length: 1, hits: [] },
  scene: null,
  shootout: null,
  paused: false,
  demoSeed: 1,
};

function newScene(opts) {
  const world = createMatch(opts);
  return {
    world,
    crowd: createCrowd(world.stadium, CLUBS[opts.home], CLUBS[opts.away], opts.seed),
    cam: createMatchCamera(),
    fx: createEffects(createRandom(opts.seed + 3)),
    show: createShow(),
    time: 0,
  };
}

function newDemo() {
  const m = app.menu;
  app.demoSeed += 1;
  app.scene = newScene({ mode: 'match', home: m.home, away: m.away, stadium: m.stadium, weather: m.weather, realMinutes: 20, humanSide: null, seed: app.demoSeed });
}

function startGame() {
  const m = app.menu;
  app.paused = false;
  if (m.mode === 1) {
    app.shootout = createShootout(m.home, m.away, Date.now() & 0xffff);
    app.screen = 'shootout';
    return;
  }
  app.scene = newScene({
    mode: m.mode === 2 ? 'practice' : 'match', home: m.home, away: m.away, stadium: m.stadium, weather: m.weather,
    realMinutes: MATCH.lengths[m.length], humanSide: 0, seed: (Date.now() & 0xffff) + 1,
  });
  app.screen = 'match';
}

function changeMenu(row, delta) {
  const m = app.menu;
  const wrap = (v, n) => (v + delta + n) % n;
  const name = MENU_ROWS[row];
  if (name === 'mode') m.mode = wrap(m.mode, MODES.length);
  if (name === 'home') { m.home = wrap(m.home, CLUBS.length); if (m.home === m.away) m.home = wrap(m.home, CLUBS.length); }
  if (name === 'away') { m.away = wrap(m.away, CLUBS.length); if (m.away === m.home) m.away = wrap(m.away, CLUBS.length); }
  if (name === 'stadium') m.stadium = wrap(m.stadium, STADIUMS.length);
  if (name === 'weather') m.weather = wrap(m.weather, WEATHERS.length);
  if (name === 'length') m.length = wrap(m.length, MATCH.lengths.length);
  if (name !== 'mode' && name !== 'length' && name !== 'start') newDemo();
}

function updateTitle() {
  const m = app.menu;
  if (input.pressed('ArrowUp') || input.pressed('KeyW')) m.row = (m.row + MENU_ROWS.length - 1) % MENU_ROWS.length;
  if (input.pressed('ArrowDown') || input.pressed('KeyS')) m.row = (m.row + 1) % MENU_ROWS.length;
  if (input.pressed('ArrowLeft') || input.pressed('KeyA')) changeMenu(m.row, -1);
  if (input.pressed('ArrowRight') || input.pressed('KeyD')) changeMenu(m.row, 1);
  if (input.pressed('Enter') || input.pressed('NumpadEnter')) { startGame(); return; }
  if (input.clicked()) {
    const { x, y } = input.mouse;
    for (const h of m.hits) {
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        m.row = h.row;
        if (h.delta === 0) { startGame(); return; }
        changeMenu(h.row, h.delta);
      }
    }
  }
}

function tickScene(scene, matchInput) {
  const { world, crowd, fx, show } = scene;
  stepMatch(world, STEP, matchInput);
  narrate(world, show, crowd, app.screen === 'match' ? audio : null, fx);
  updateCrowd(crowd, STEP, excitement(world), fx.rng);
  followBall(scene.cam, world, STEP);
  updateEffects(fx, STEP, world.weather);
  ageShow(show, STEP);
  scene.time += STEP;
}

function updateMatch(steps) {
  const scene = app.scene;
  if (input.pressed('KeyP') || (input.pressed('Escape') && !app.paused && scene.world.phase !== 'fulltime')) { app.paused = !app.paused; return; }
  if (app.paused) {
    if (input.pressed('Escape')) { app.screen = 'title'; app.paused = false; newDemo(); }
    return;
  }
  if (scene.world.phase === 'fulltime') {
    if (input.pressed('Enter')) startGame();
    else if (input.pressed('Escape')) { app.screen = 'title'; newDemo(); }
  }
  const matchInput = input.matchInput((sx, sy) => toWorld(scene.cam, sx, sy));
  for (let i = 0; i < steps; i += 1) {
    tickScene(scene, matchInput);
    matchInput.passPressed = false;
    matchInput.chipPressed = false;
    matchInput.shootReleased = false;
    matchInput.tacklePressed = false;
    matchInput.switchPressed = false;
  }
  audio.setExcitement(excitement(scene.world));
  const w = scene.world;
  status.textContent = `${w.teams[0].club.short} ${w.teams[0].score} - ${w.teams[1].score} ${w.teams[1].club.short}`;
}

let lastMouse = { x: 0, y: 0 };
function updateShootout(steps) {
  const so = app.shootout;
  if (input.pressed('Escape') || (so.phase === 'done' && (input.pressed('Enter') || input.clicked()))) {
    app.screen = 'title';
    newDemo();
    return;
  }
  const aim = toWorld(SHOOTOUT_CAMERA, input.mouse.x, input.mouse.y);
  const moved = Math.hypot(input.mouse.x - lastMouse.x, input.mouse.y - lastMouse.y) > 0.5;
  lastMouse = { x: input.mouse.x, y: input.mouse.y };
  const m = input.matchInput((sx, sy) => toWorld(SHOOTOUT_CAMERA, sx, sy));
  const frame = {
    aimY: aim.y, moveX: m.moveY,
    charge: input.charge(), released: m.shootReleased, power: m.power,
    click: input.clicked(), dive: input.pressed('Space'), mouseMoved: moved,
  };
  for (let i = 0; i < steps; i += 1) {
    stepShootout(so, STEP, frame, audio);
    frame.released = false; frame.click = false; frame.dive = false;
  }
}

let shot = null;
const params = new URLSearchParams(location.search);
if (params.has('shot')) {
  shot = stageShot(params.get('shot'), Number(params.get('seed') || 1));
  if (shot.screen === 'title') { app.menu = shot.menu; }
}
newDemo();

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (shot) {
    renderShot();
    window.__shotReady = true;
    requestAnimationFrame(frame);
    return;
  }
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 6) { acc -= STEP; steps += 1; }
  if (steps === 6) acc = 0;
  if (input.clicked() || input.pressed('Enter') || input.pressed('Space')) audio.start();
  if (app.screen === 'title') {
    updateTitle();
    for (let i = 0; i < steps && app.screen === 'title'; i += 1) tickScene(app.scene, null);
    if (app.scene.world.phase === 'fulltime') newDemo();
  } else if (app.screen === 'match') updateMatch(steps);
  else if (app.screen === 'shootout') updateShootout(steps);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

function render() {
  if (app.screen === 'shootout') {
    drawShootout(ctx, app.shootout, STADIUMS[app.menu.stadium]);
    drawBand(ctx, 'Esc: menu');
    return;
  }
  const scene = app.scene;
  if (app.screen === 'title') {
    drawMatchScene(ctx, { ...scene, hud: false });
    drawTitle(ctx, app.menu, scene.time);
    drawBand(ctx, '');
    return;
  }
  const team = scene.world.teams[0];
  const aim = toWorld(scene.cam, input.mouse.x, input.mouse.y);
  drawMatchScene(ctx, { ...scene, featured: team.controlled, aim, charge: input.charge(), hint: HINT });
  if (app.paused) drawPause(ctx);
}

function renderShot() {
  if (shot.screen === 'shootout') {
    drawShootout(ctx, shot.shootout, STADIUMS[shot.stadium]);
    drawBand(ctx, 'Penalty Shootout · 5 kicks + sudden death');
    return;
  }
  if (shot.screen === 'title') {
    drawMatchScene(ctx, { ...shot, hud: false });
    drawTitle(ctx, shot.menu, 0);
    drawBand(ctx, '');
    return;
  }
  const f = shot.featured;
  let aim = null;
  if (f && shot.world.ball.owner === f) aim = { x: f.team.dir === 1 ? 96 : 0, y: 28 - 2.2 };
  drawMatchScene(ctx, { ...shot, aim, charge: 0, hint: HINT });
}

requestAnimationFrame(frame);
