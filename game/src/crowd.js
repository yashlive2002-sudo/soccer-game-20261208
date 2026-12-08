// The crowd in the stands: thousands of seated fans in their club's colours. They lean in when
// the ball nears a goal, leap up when their side scores, and hold their heads at a near miss.
import { createRandom } from './random.js';

/** Fill the given screen rectangles with fans: home fans on the left end, away on the right. */
export function createCrowd(stadium, homeClub, awayClub, areas, seed = 11) {
  const rng = createRandom(seed);
  const seats = [];
  const neutral = ['#d9cbb0', '#9b8f7d', '#6e6a66', '#c4b59c', '#e8e0cf'];
  for (const area of areas) {
    for (let y = area.y + 3; y < area.y + area.h - 2; y += area.gap) {
      for (let x = area.x + 3 + ((y / area.gap) % 2) * (area.gap / 2); x < area.x + area.w - 2; x += area.gap) {
        if (rng.chance(0.08)) continue;
        const side = x < 640 ? 0 : 1;
        const club = side === 0 ? homeClub : awayClub;
        const roll = rng.next();
        const color = roll < 0.5 ? club.shirt : roll < 0.68 ? club.trim : rng.pick(neutral);
        seats.push({ x, y, color, side, phase: rng.range(0, Math.PI * 2), size: area.size * rng.range(0.8, 1.15) });
      }
    }
  }
  return { seats, stadium, excite: 0, cheer: -1, cheerSide: 0, cheerTime: 0, groan: 0, flashes: [] };
}

/** The match view's stands: above, below and behind both goals. */
export function matchStandAreas() {
  return [
    { x: 0, y: 0, w: 1280, h: 64, gap: 7, size: 2.6 },
    { x: 0, y: 652, w: 1280, h: 34, gap: 7, size: 2.6 },
    { x: 0, y: 64, w: 128, h: 588, gap: 7, size: 2.6 },
    { x: 1152, y: 64, w: 128, h: 588, gap: 7, size: 2.6 },
  ];
}

export function cheer(crowd, side) {
  crowd.cheer = 3.2;
  crowd.cheerSide = side;
}

export function groan(crowd) {
  crowd.groan = 1.4;
}

export function updateCrowd(crowd, dt, excitement, rng) {
  crowd.excite += (excitement - crowd.excite) * Math.min(1, dt * 2);
  crowd.cheer = Math.max(-1, crowd.cheer - dt);
  crowd.groan = Math.max(0, crowd.groan - dt);
  crowd.cheerTime += dt;
  const flashRate = crowd.cheer > 0 ? 40 : crowd.excite * 4;
  if (crowd.seats.length > 0 && rng.next() < flashRate * dt) {
    const seat = crowd.seats[Math.floor(rng.next() * crowd.seats.length)];
    crowd.flashes.push({ x: seat.x, y: seat.y, life: 0.18 });
  }
  for (const f of crowd.flashes) f.life -= dt;
  crowd.flashes = crowd.flashes.filter((f) => f.life > 0);
}

export function drawCrowd(ctx, crowd) {
  const t = crowd.cheerTime;
  for (const s of crowd.seats) {
    let lift = Math.sin(t * 3 + s.phase) * crowd.excite * 1.2;
    if (crowd.cheer > 0 && s.side === crowd.cheerSide) lift = -Math.abs(Math.sin(t * 11 + s.phase)) * 4;
    if (crowd.groan > 0) lift += 1;
    ctx.fillStyle = s.color;
    ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2 + lift, s.size, s.size);
    if (crowd.cheer > 0 && s.side === crowd.cheerSide && s.phase < 0.9) {
      ctx.fillRect(s.x - s.size / 2 - 1, s.y - s.size * 1.6 + lift, 1.4, s.size);
      ctx.fillRect(s.x + s.size / 2, s.y - s.size * 1.6 + lift, 1.4, s.size);
    }
  }
  ctx.fillStyle = 'rgba(255,255,240,0.95)';
  for (const f of crowd.flashes) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3 + f.life * 10, 0, Math.PI * 2);
    ctx.fill();
  }
}
