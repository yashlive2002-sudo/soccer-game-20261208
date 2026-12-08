// The ground: striped grass, every marking of the pitch (halfway line, centre circle, both
// penalty areas, six-yard boxes, spots, arcs and corner arcs), advertising boards, the stands
// and two goals drawn with posts, crossbar and net so a ball in the air reads against them.
import { PITCH, SCREEN } from './config.js';
import { toScreen } from './camera.js';

const L = PITCH.length;
const W = PITCH.width;

export function drawStandsBase(ctx, stadium) {
  const g = ctx.createLinearGradient(0, 0, 0, SCREEN.height);
  g.addColorStop(0, shade(stadium.stand, 0.75));
  g.addColorStop(0.5, stadium.stand);
  g.addColorStop(1, shade(stadium.stand, 0.7));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let y = 3; y < SCREEN.height; y += 7) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(SCREEN.width, y); ctx.stroke();
  }
}

/** Darken (k < 1) or lighten (k > 1) a #rrggbb colour. */
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * k));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * k));
  const b = Math.min(255, Math.round((n & 255) * k));
  return `rgb(${r},${g},${b})`;
}

export function drawPitch(ctx, cam, stadium) {
  const s = cam.scale;
  const run = 2.6;
  const tl = toScreen(cam, -run, -run);
  ctx.fillStyle = stadium.track;
  ctx.fillRect(tl.x - 6, tl.y - 6, (L + run * 2) * s + 12, (W + run * 2) * s + 12);
  const stripes = 14;
  for (let i = -1; i <= stripes; i += 1) {
    const x0 = Math.max(-run, (i * L) / stripes);
    const x1 = Math.min(L + run, ((i + 1) * L) / stripes);
    if (x1 <= x0) continue;
    const a = toScreen(cam, x0, -run);
    ctx.fillStyle = (i + 14) % 2 === 0 ? stadium.grassA : stadium.grassB;
    ctx.fillRect(a.x, a.y, (x1 - x0) * s + 0.5, (W + run * 2) * s);
  }
  drawBoards(ctx, cam, stadium, run);

  ctx.strokeStyle = stadium.line;
  ctx.lineWidth = Math.max(1.5, s * 0.16);
  ctx.globalAlpha = 0.9;
  const rect = (x, y, w, h) => {
    const a = toScreen(cam, x, y);
    ctx.strokeRect(a.x, a.y, w * s, h * s);
  };
  const circle = (x, y, r, a0 = 0, a1 = Math.PI * 2) => {
    const c = toScreen(cam, x, y);
    ctx.beginPath(); ctx.arc(c.x, c.y, r * s, a0, a1); ctx.stroke();
  };
  const dot = (x, y) => {
    const c = toScreen(cam, x, y);
    ctx.beginPath(); ctx.arc(c.x, c.y, Math.max(2, s * 0.25), 0, Math.PI * 2); ctx.fillStyle = stadium.line; ctx.fill();
  };
  rect(0, 0, L, W);
  const h1 = toScreen(cam, L / 2, 0);
  const h2 = toScreen(cam, L / 2, W);
  ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke();
  circle(L / 2, W / 2, PITCH.circle);
  dot(L / 2, W / 2);
  for (const side of [0, 1]) {
    const x = side === 0 ? 0 : L - PITCH.boxDepth;
    rect(x, (W - PITCH.boxWidth) / 2, PITCH.boxDepth, PITCH.boxWidth);
    const sx = side === 0 ? 0 : L - PITCH.sixDepth;
    rect(sx, (W - PITCH.sixWidth) / 2, PITCH.sixDepth, PITCH.sixWidth);
    const spotX = side === 0 ? PITCH.spot : L - PITCH.spot;
    dot(spotX, W / 2);
    const arc = Math.acos((PITCH.boxDepth - PITCH.spot) / 7);
    if (side === 0) circle(spotX, W / 2, 7, -arc, arc);
    else circle(spotX, W / 2, 7, Math.PI - arc, Math.PI + arc);
  }
  circle(0, 0, 1, 0, Math.PI / 2);
  circle(L, 0, 1, Math.PI / 2, Math.PI);
  circle(0, W, 1, -Math.PI / 2, 0);
  circle(L, W, 1, Math.PI, Math.PI * 1.5);
  ctx.globalAlpha = 1;
  for (const [x, y] of [[0, 0], [L, 0], [0, W], [L, W]]) {
    const c = toScreen(cam, x, y);
    ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y - s * 1.4); ctx.stroke();
    ctx.fillStyle = '#ffcc33';
    ctx.beginPath(); ctx.moveTo(c.x, c.y - s * 1.4); ctx.lineTo(c.x + s * 0.8, c.y - s * 1.15); ctx.lineTo(c.x, c.y - s * 0.9); ctx.fill();
  }
}

function drawBoards(ctx, cam, stadium, run) {
  const s = cam.scale;
  const top = toScreen(cam, -run, -run);
  const bottom = toScreen(cam, -run, W + run);
  const width = (L + run * 2) * s;
  const hgt = Math.max(8, s * 0.95);
  ctx.font = `bold ${Math.round(hgt * 0.72)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const y of [top.y - hgt, bottom.y]) {
    ctx.fillStyle = stadium.boards;
    ctx.fillRect(top.x, y, width, hgt);
    const n = stadium.sponsors.length * 2;
    for (let i = 0; i < n; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? stadium.boardText : '#ffffff';
      ctx.fillText(stadium.sponsors[i % stadium.sponsors.length], top.x + ((i + 0.5) * width) / n, y + hgt / 2 + 0.5);
    }
  }
}

/** One goal: `side` 0 is the left goal, 1 the right. Drawn after the players so the frame sits over them. */
export function drawGoal(ctx, cam, side) {
  const s = cam.scale;
  const lift = PITCH.goalHeight * 0.85 * s;
  const gx = side === 0 ? 0 : L;
  const back = side === 0 ? -PITCH.goalDepth : L + PITCH.goalDepth;
  const y0 = W / 2 - PITCH.goalWidth / 2;
  const y1 = W / 2 + PITCH.goalWidth / 2;
  const a = toScreen(cam, gx, y0);
  const b = toScreen(cam, gx, y1);
  const c = toScreen(cam, back, y0);
  const d = toScreen(cam, back, y1);
  const backLift = lift * 0.55;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y - lift); ctx.lineTo(b.x, b.y - lift); ctx.lineTo(d.x, d.y - backLift); ctx.lineTo(c.x, c.y - backLift);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  const meshes = 10;
  for (let i = 0; i <= meshes; i += 1) {
    const t = i / meshes;
    const ty = a.y + (b.y - a.y) * t;
    const by = c.y + (d.y - c.y) * t;
    ctx.beginPath(); ctx.moveTo(a.x, ty - lift); ctx.lineTo(c.x, by - backLift); ctx.lineTo(c.x, by); ctx.stroke();
  }
  for (let i = 0; i <= 4; i += 1) {
    const t = i / 4;
    const x = a.x + (c.x - a.x) * t;
    const l = lift + (backLift - lift) * t;
    ctx.beginPath(); ctx.moveTo(x, a.y + (c.y - a.y) * t - l); ctx.lineTo(x, b.y + (d.y - b.y) * t - l); ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(2.5, s * 0.3);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(a.x, a.y - lift); ctx.lineTo(b.x, b.y - lift); ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y - backLift); ctx.lineTo(d.x, d.y - backLift); ctx.lineTo(d.x, d.y);
  ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.moveTo(b.x, b.y); ctx.lineTo(d.x, d.y);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

/** Warm evening light, or floodlight glows in the corners. */
export function drawLighting(ctx, stadium) {
  if (stadium.floodlights) {
    for (const [x, y] of [[60, 40], [1220, 40], [60, 680], [1220, 680]]) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, 420);
      g.addColorStop(0, 'rgba(255,250,225,0.20)');
      g.addColorStop(1, 'rgba(255,250,225,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
      ctx.fillStyle = 'rgba(255,255,240,0.95)';
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.fillStyle = stadium.light;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
}
