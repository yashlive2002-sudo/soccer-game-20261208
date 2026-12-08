// Penalty Shootout mode: five kicks each, then sudden death. When your club shoots you aim
// with the mouse and hold Space (or the left button) for power; the keeper guesses a side.
// When the rival shoots you are the keeper: W/S or the mouse moves you, click or Space dives.
import { PITCH, SCREEN } from './config.js';
import { CLUBS, surname } from './clubs.js';
import { createRandom } from './random.js';
import { createCamera, toScreen } from './camera.js';
import { drawPitch, drawGoal, drawStandsBase } from './render-pitch.js';
import { panel, crest } from './render-hud.js';

const L = PITCH.length;
const MID = PITCH.width / 2;
const HALF = PITCH.goalWidth / 2;

export const SHOOTOUT_CAMERA = createCamera(30, 640 - (L - 12) * 30, 400 - MID * 30);

export function createShootout(home, away, seed) {
  return {
    rng: createRandom(seed || 5),
    clubs: [CLUBS[home], CLUBS[away]],
    kicks: [[], []],
    turn: 0,
    phase: 'aim',
    timer: 0,
    charge: 0,
    aim: { x: L, y: MID },
    ball: { x: L - PITCH.spot, y: MID, z: 0 },
    flight: null,
    keeper: { y: MID, dive: 0, diveDir: 0 },
    message: 'Aim at the goal, hold Space or the mouse button, release to shoot',
    result: '',
    winner: null,
  };
}

function kicker(so) {
  const club = so.clubs[so.turn];
  const order = [6, 5, 4, 3, 2, 1, 10, 9, 8, 7];
  const index = order[so.kicks[so.turn].length % order.length];
  return { name: club.squad[index][0], number: club.squad[index][1], club };
}

function decided(so) {
  const [a, b] = so.kicks;
  const goals = (k) => k.filter(Boolean).length;
  if (a.length <= 5 && b.length <= 5) {
    const leftA = 5 - a.length;
    const leftB = 5 - b.length;
    if (goals(a) > goals(b) + leftB) return 0;
    if (goals(b) > goals(a) + leftA) return 1;
    if (a.length === 5 && b.length === 5 && goals(a) !== goals(b)) return goals(a) > goals(b) ? 0 : 1;
    return null;
  }
  if (a.length === b.length && goals(a) !== goals(b)) return goals(a) > goals(b) ? 0 : 1;
  return null;
}

function strike(so, ty, tz, power) {
  const spread = 0.35 + (1 - power) * 0.2 + power * power * 0.6;
  const y = ty + so.rng.wobble() * spread;
  const z = Math.max(0.1, tz + so.rng.wobble() * spread * 0.6 + power * 0.4);
  so.flight = { fromY: MID, y, z, t: 0, time: 0.95 - power * 0.45 };
  so.phase = 'flight';
}

/** Input: { aimX, aimY (pitch), held, released, click, left, right }. */
export function stepShootout(so, dt, input, audio) {
  so.timer += dt;
  const k = so.keeper;
  if (so.phase === 'aim') {
    so.aim = { x: L, y: Math.max(MID - HALF - 1.5, Math.min(MID + HALF + 1.5, input.aimY)) };
    if (so.turn === 0) {
      so.charge = input.charge;
      if (input.released) {
        const power = Math.max(0.2, input.power);
        strike(so, so.aim.y, 0.6 + power * 1.2, power);
        k.diveDir = so.rng.chance(0.5) ? -1 : 1;
        if (so.rng.chance(0.35)) k.diveDir = Math.sign(so.aim.y - MID) || 1;
        k.diveAt = so.flight.time * so.rng.range(0.35, 0.7);
        if (audio) audio.kick(power);
      }
    } else {
      so.message = 'You are in goal: W/S or the mouse to shuffle, click or Space to dive toward the cursor';
      k.y += ((input.moveX * 4) * dt);
      if (input.mouseMoved) k.y += (so.aim.y - k.y) * Math.min(1, dt * 3);
      if (so.timer > 1.4) {
        const side = so.rng.chance(0.5) ? -1 : 1;
        const ty = MID + side * so.rng.range(0.6, HALF - 0.3);
        strike(so, ty, so.rng.range(0.3, 2), so.rng.range(0.55, 0.95));
        if (audio) audio.kick(0.8);
      }
    }
    return;
  }
  if (so.phase === 'flight') {
    const f = so.flight;
    f.t += dt;
    const u = Math.min(1, f.t / f.time);
    so.ball.x = L - PITCH.spot + PITCH.spot * u;
    so.ball.y = f.fromY + (f.y - f.fromY) * u;
    so.ball.z = f.z * Math.sin(u * Math.PI * 0.5);
    if (so.turn === 0 && k.dive === 0 && f.t >= k.diveAt) k.dive = 0.01;
    if (so.turn === 1 && k.dive === 0 && (input.click || input.dive)) {
      k.dive = 0.01;
      k.diveDir = Math.sign(so.aim.y - k.y) || 1;
    }
    if (k.dive > 0) {
      k.dive += dt;
      k.y += k.diveDir * 7.5 * dt * (k.dive < 0.45 ? 1 : 0);
    }
    k.y = Math.max(MID - HALF - 1, Math.min(MID + HALF + 1, k.y));
    if (u >= 1) resolveKick(so, audio);
    return;
  }
  if (so.phase === 'result' && so.timer > 1.8) {
    const w = decided(so);
    if (w !== null) { so.phase = 'done'; so.winner = w; so.message = `${so.clubs[w].name} win the shootout!`; return; }
    so.turn = 1 - so.turn;
    so.phase = 'aim';
    so.timer = 0;
    so.ball = { x: L - PITCH.spot, y: MID, z: 0 };
    so.keeper = { y: MID, dive: 0, diveDir: 0 };
    so.message = so.turn === 0 ? 'Your kick: aim at the goal, hold Space or the mouse, release to shoot' : '';
  }
}

function resolveKick(so, audio) {
  const f = so.flight;
  const k = so.keeper;
  let scored;
  if (Math.abs(f.y - MID) > HALF || f.z > PITCH.goalHeight) {
    scored = false;
    so.result = f.z > PITCH.goalHeight ? 'OVER THE BAR!' : 'WIDE!';
  } else if (Math.abs(f.y - k.y) < (k.dive > 0 ? 1.5 : 0.9) && f.z < 2.3) {
    scored = false;
    so.result = 'SAVED!';
  } else {
    scored = true;
    so.result = 'GOAL!';
  }
  so.kicks[so.turn].push(scored);
  so.phase = 'result';
  so.timer = 0;
  if (audio) { if (scored) audio.roar(); else audio.groan(); }
}

export function drawShootout(ctx, so, stadium, crowd) {
  const cam = SHOOTOUT_CAMERA;
  drawStandsBase(ctx, stadium);
  drawPitch(ctx, cam, stadium);
  const k = so.keeper;
  const gk = toScreen(cam, L - 0.6, k.y);
  const keeperClub = so.clubs[1 - so.turn];
  ctx.save();
  ctx.translate(gk.x, gk.y - 18);
  if (k.dive > 0) ctx.rotate(k.diveDir * Math.min(1.2, k.dive * 4));
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(8, 22, 22, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = so.turn === 0 ? '#f06bd0' : '#b7e534';
  ctx.strokeStyle = keeperClub.trim;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e8b98f';
  ctx.beginPath(); ctx.arc(0, -30, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const shooter = kicker(so);
  const sp = toScreen(cam, L - PITCH.spot - 1.2, MID + 0.6);
  ctx.fillStyle = shooter.club.shirt;
  ctx.strokeStyle = shooter.club.trim;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(sp.x, sp.y, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = shooter.club.number;
  ctx.font = 'bold 16px Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(shooter.number), sp.x, sp.y);
  const bg = toScreen(cam, so.ball.x, so.ball.y);
  const ba = toScreen(cam, so.ball.x, so.ball.y, so.ball.z);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(bg.x, bg.y + 2, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(ba.x, ba.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  drawGoal(ctx, cam, 1);
  if (so.phase === 'aim') {
    const a = toScreen(cam, L, so.aim.y, 1.2);
    ctx.strokeStyle = '#ffe34d'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(a.x, a.y, 14, 0, Math.PI * 2); ctx.stroke();
    if (so.turn === 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(sp.x - 40, sp.y + 28, 80, 10);
      ctx.fillStyle = so.charge > 0.85 ? '#ff7a3d' : '#ffd23f'; ctx.fillRect(sp.x - 40, sp.y + 28, 80 * so.charge, 10);
    }
  }
  drawShootoutBoard(ctx, so, shooter);
}

function drawShootoutBoard(ctx, so, shooter) {
  panel(ctx, 340, 8, 600, 92, 0.88);
  for (let t = 0; t < 2; t += 1) {
    const club = so.clubs[t];
    const y = 34 + t * 36;
    crest(ctx, club, 366, y, 13);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff'; ctx.font = 'bold 16px Georgia, serif';
    ctx.fillText(club.name, 390, y);
    const kicks = so.kicks[t];
    const n = Math.max(5, kicks.length);
    for (let i = 0; i < n; i += 1) {
      const x = 620 + i * 26;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = i >= kicks.length ? 'rgba(255,255,255,0.15)' : kicks[i] ? '#6fe08a' : '#ee5b4a';
      ctx.fill();
    }
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffd23f'; ctx.font = 'bold 22px Georgia, serif';
    ctx.fillText(String(kicks.filter(Boolean).length), 924, y);
  }
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  const line = so.phase === 'done' ? so.message : `Kick ${so.kicks[so.turn].length + 1}: #${shooter.number} ${surname(shooter.name)} (${shooter.club.short}) · ${so.message}`;
  panel(ctx, 140, 620, 1000, 34, 0.85);
  ctx.fillText(line, SCREEN.width / 2, 638);
  if (so.phase === 'result' || so.phase === 'done') {
    ctx.font = 'bold 72px Georgia, serif';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 8;
    const text = so.phase === 'done' ? `${so.clubs[so.winner].short} WIN!` : so.result;
    ctx.strokeText(text, SCREEN.width / 2, 330);
    ctx.fillStyle = so.result === 'GOAL!' || so.phase === 'done' ? '#ffd23f' : '#ffffff';
    ctx.fillText(text, SCREEN.width / 2, 330);
  }
}
