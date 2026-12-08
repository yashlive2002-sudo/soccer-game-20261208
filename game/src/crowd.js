// The crowd in the stands: thousands of fans in their club's colours, seated on terraces around
// the pitch (home fans at the left end, away fans at the right). They lean in when the ball nears
// a goal, leap up with arms raised when their side scores, and sink at a near miss.
import { PITCH } from './config.js';
import { createRandom } from './random.js';

const L = PITCH.length;
const W = PITCH.width;
const GAP = 0.85;

/** The terraces, in pitch metres: along both touchlines and behind both goals. */
export function standAreas() {
  return [
    { x0: -17, x1: L + 17, y0: -14, y1: -4.4 },
    { x0: -17, x1: L + 17, y0: W + 4.4, y1: W + 14 },
    { x0: -17, x1: -5, y0: -4.4, y1: W + 4.4 },
    { x0: L + 5, x1: L + 17, y0: -4.4, y1: W + 4.4 },
  ];
}

export function createCrowd(stadium, homeClub, awayClub, seed = 11) {
  const rng = createRandom(seed);
  const seats = [];
  const neutral = ['#d9cbb0', '#9b8f7d', '#6e6a66', '#c4b59c', '#e8e0cf'];
  const skin = ['#f1c9a5', '#d9a47c', '#b07a52', '#7a4e33', '#e8b98f'];
  for (const a of standAreas()) {
    let row = 0;
    for (let y = a.y0 + GAP / 2; y < a.y1; y += GAP, row += 1) {
      for (let x = a.x0 + GAP / 2 + (row % 2) * (GAP / 2); x < a.x1; x += GAP) {
        if (rng.chance(0.07)) continue;
        const side = x < L / 2 ? 0 : 1;
        const club = side === 0 ? homeClub : awayClub;
        const roll = rng.next();
        const color = roll < 0.52 ? club.shirt : roll < 0.7 ? club.trim : rng.pick(neutral);
        seats.push({ x, y, color, head: rng.pick(skin), side, phase: rng.range(0, Math.PI * 2) });
      }
    }
  }
  return { seats, stadium, excite: 0, cheer: -1, cheerSide: 0, cheerTime: 0, groan: 0, flashes: [] };
}

export function cheer(crowd, side) {
  crowd.cheer = 3.2;
  crowd.cheerSide = side;
}

export function groan(crowd) {
  crowd.groan = 1.4;
}

/** The crowd's mood in words, for the HUD. */
export function crowdMood(crowd) {
  if (crowd.cheer > 0) return 'ROARING';
  if (crowd.groan > 0) return 'GROANING';
  if (crowd.excite > 0.6) return 'ON ITS FEET';
  if (crowd.excite > 0.3) return 'BUZZING';
  return 'HUMMING';
}

export function updateCrowd(crowd, dt, excitement, rng) {
  crowd.excite += (excitement - crowd.excite) * Math.min(1, dt * 2);
  crowd.cheer = Math.max(-1, crowd.cheer - dt);
  crowd.groan = Math.max(0, crowd.groan - dt);
  crowd.cheerTime += dt;
  const flashRate = crowd.cheer > 0 ? 60 : crowd.excite * 6;
  if (crowd.seats.length > 0 && rng.next() < flashRate * dt) {
    const seat = crowd.seats[Math.floor(rng.next() * crowd.seats.length)];
    crowd.flashes.push({ x: seat.x, y: seat.y, life: 0.18 });
  }
  for (const f of crowd.flashes) f.life -= dt;
  crowd.flashes = crowd.flashes.filter((f) => f.life > 0);
}

/** Every fan on screen: shoulders in the club colour and a head; scorers' fans jump, arms up. */
export function drawCrowd(ctx, crowd, cam, width, height) {
  const s = cam.scale;
  const t = crowd.cheerTime;
  const body = 0.33 * s;
  const head = 0.16 * s;
  for (const seat of crowd.seats) {
    const x = cam.ox + seat.x * s;
    let y = cam.oy + seat.y * s;
    if (x < -10 || x > width + 10 || y < -10 || y > height + 10) continue;
    const jumping = crowd.cheer > 0 && seat.side === crowd.cheerSide;
    if (jumping) y -= Math.abs(Math.sin(t * 10 + seat.phase)) * 0.45 * s;
    else y -= Math.max(0, Math.sin(t * 3 + seat.phase)) * crowd.excite * 0.12 * s - (crowd.groan > 0 ? 0.08 * s : 0);
    ctx.fillStyle = seat.color;
    ctx.beginPath(); ctx.ellipse(x, y + head * 0.9, body, body * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    if (jumping) {
      ctx.fillRect(x - body - 1, y - head * 2.2, 2, head * 2.2);
      ctx.fillRect(x + body - 1, y - head * 2.2, 2, head * 2.2);
    }
    ctx.fillStyle = seat.head;
    ctx.beginPath(); ctx.arc(x, y - head * 0.2, head, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,240,0.95)';
  for (const f of crowd.flashes) {
    ctx.beginPath();
    ctx.arc(cam.ox + f.x * s, cam.oy + f.y * s, 3 + f.life * 12, 0, Math.PI * 2);
    ctx.fill();
  }
}
