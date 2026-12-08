// Screen effects: rain and snow, goal confetti, the camera shake of a big strike.
import { SCREEN } from './config.js';

export function createEffects(rng) {
  return { rng, drops: [], confetti: [], shake: 0 };
}

export function addConfetti(fx, colors, count = 140) {
  const r = fx.rng;
  for (let i = 0; i < count; i += 1) {
    fx.confetti.push({
      x: r.range(160, 1120), y: r.range(-120, 0), vx: r.range(-40, 40), vy: r.range(60, 180),
      spin: r.range(0, 6), color: colors[i % colors.length], life: r.range(2.5, 4),
    });
  }
}

export function updateEffects(fx, dt, weather) {
  const r = fx.rng;
  if (weather.particles === 'rain') {
    while (fx.drops.length < 220) fx.drops.push({ x: r.range(0, SCREEN.width + 200), y: r.range(-SCREEN.height, 0), v: r.range(700, 950) });
    for (const d of fx.drops) {
      d.y += d.v * dt; d.x -= d.v * 0.25 * dt;
      if (d.y > SCREEN.height) { d.y = r.range(-60, 0); d.x = r.range(0, SCREEN.width + 200); }
    }
  } else if (weather.particles === 'snow') {
    while (fx.drops.length < 260) fx.drops.push({ x: r.range(0, SCREEN.width), y: r.range(-SCREEN.height, SCREEN.height), v: r.range(30, 70), s: r.range(1.2, 3.2), p: r.range(0, 6) });
    for (const d of fx.drops) {
      d.y += d.v * dt; d.p += dt; d.x += Math.sin(d.p) * 12 * dt;
      if (d.y > SCREEN.height) { d.y = -5; d.x = r.range(0, SCREEN.width); }
    }
  } else fx.drops.length = 0;
  for (const c of fx.confetti) { c.x += c.vx * dt; c.y += c.vy * dt; c.spin += dt * 6; c.life -= dt; }
  fx.confetti = fx.confetti.filter((c) => c.life > 0 && c.y < SCREEN.height);
  fx.shake = Math.max(0, fx.shake - dt * 18);
}

export function drawWeather(ctx, fx, weather) {
  if (weather.tint) {
    ctx.fillStyle = weather.tint;
    ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  }
  if (weather.particles === 'rain') {
    ctx.strokeStyle = 'rgba(200,220,255,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const d of fx.drops) { ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 4, d.y + 16); }
    ctx.stroke();
  } else if (weather.particles === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const d of fx.drops) { ctx.beginPath(); ctx.arc(d.x, d.y, d.s, 0, Math.PI * 2); ctx.fill(); }
  }
}

export function drawConfetti(ctx, fx) {
  for (const c of fx.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.spin);
    ctx.fillStyle = c.color;
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}
