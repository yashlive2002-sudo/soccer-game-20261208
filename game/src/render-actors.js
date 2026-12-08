// Players and the ball. A player is a round token in the club's shirt with its trim and shirt
// number, running feet and a shadow; the keepers wear their own kit. The ball rises off its
// shadow with height, and a fast ball draws a trail, gold for a chain strike.
import { toScreen } from './camera.js';
import { CHAIN } from './config.js';

export function drawPlayers(ctx, cam, world, controlled, time) {
  const s = cam.scale;
  const list = world.teams[0].players.concat(world.teams[1].players).slice().sort((a, b) => a.y - b.y);
  for (const p of list) drawPlayer(ctx, cam, p, p === controlled, world.ball.owner === p, time, s);
}

function drawPlayer(ctx, cam, p, isControlled, hasBall, time, s) {
  const c = toScreen(cam, p.x, p.y);
  const r = Math.max(8, s * 0.95);
  const kit = p.slot === 0 ? p.team.keeperKit : p.team.club;
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath(); ctx.ellipse(c.x + r * 0.35, c.y + r * 0.55, r * 1.05, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  if (isControlled) {
    ctx.strokeStyle = '#ffe34d';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(c.x, c.y + r * 0.35, r * 1.55, r * 0.95, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (hasBall) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(c.x, c.y + r * 0.35, r * 1.4, r * 0.85, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const speed = Math.hypot(p.vx, p.vy);
  const stride = Math.sin(time * (6 + speed * 1.6) + p.number) * Math.min(1, speed / 3) * r * 0.55;
  const px = -p.fy;
  const py = p.fx;
  ctx.fillStyle = '#1a1a1a';
  for (const k of [-1, 1]) {
    const fx = c.x + px * r * 0.45 * k + p.fx * stride * k;
    const fy = c.y + py * r * 0.45 * k + p.fy * stride * k + r * 0.2;
    ctx.beginPath(); ctx.arc(fx, fy, r * 0.28, 0, Math.PI * 2); ctx.fill();
  }
  ctx.save();
  ctx.translate(c.x, c.y - r * 0.2);
  if (p.dive > 0) ctx.scale(1, 1.6);
  ctx.fillStyle = kit.shirt;
  ctx.strokeStyle = kit.trim;
  ctx.lineWidth = Math.max(2, r * 0.26);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = kit.trim;
  ctx.beginPath(); ctx.arc(p.fx * r * 0.55, p.fy * r * 0.55, r * 0.42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b98f';
  ctx.beginPath(); ctx.arc(p.fx * r * 0.55, p.fy * r * 0.55, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = kit.number;
  ctx.font = `bold ${Math.round(r * 1.0)}px Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 2.5;
  ctx.strokeText(String(p.number), c.x - p.fx * r * 0.25, c.y - r * 0.2 - p.fy * r * 0.25);
  ctx.fillText(String(p.number), c.x - p.fx * r * 0.25, c.y - r * 0.2 - p.fy * r * 0.25);
  if (p.stamina < 30 && p.slot !== 0) {
    ctx.fillStyle = 'rgba(160,210,255,0.85)';
    ctx.beginPath(); ctx.arc(c.x + r * 0.9, c.y - r * 1.3 + Math.sin(time * 5) * 1.5, r * 0.22, 0, Math.PI * 2); ctx.fill();
  }
}

/** Above the carrier: the chain their team has built, one pip a link. */
export function drawCarrierChain(ctx, cam, world) {
  const owner = world.ball.owner;
  if (!owner) return;
  const links = owner.team.chain;
  const c = toScreen(cam, owner.x, owner.y);
  const r = Math.max(8, cam.scale * 0.95);
  const w = CHAIN.max * 9;
  const x0 = c.x - w / 2 + 4.5;
  const y = c.y - r * 2.6;
  for (let i = 0; i < CHAIN.max; i += 1) {
    ctx.beginPath();
    ctx.arc(x0 + i * 9, y, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = i < links ? (links >= CHAIN.max ? '#ffd23f' : owner.team.club.trim) : 'rgba(0,0,0,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function drawBall(ctx, cam, world, time) {
  const ball = world.ball;
  const s = cam.scale;
  const ground = toScreen(cam, ball.x, ball.y);
  const air = toScreen(cam, ball.x, ball.y, ball.z);
  const r = Math.max(4.5, s * 0.46) * (1 + ball.z * 0.07);
  const strike = ball.shot && ball.shot.strike;
  if (ball.trail.length > 1) {
    for (let i = 1; i < ball.trail.length; i += 1) {
      const a = toScreen(cam, ball.trail[i - 1].x, ball.trail[i - 1].y, ball.trail[i - 1].z);
      const b = toScreen(cam, ball.trail[i].x, ball.trail[i].y, ball.trail[i].z);
      const k = i / ball.trail.length;
      ctx.strokeStyle = strike ? `rgba(255,${180 + 60 * k},60,${k * 0.9})` : `rgba(255,255,255,${k * 0.45})`;
      ctx.lineWidth = r * (strike ? 1.8 : 1.1) * k;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  ctx.fillStyle = `rgba(0,0,0,${Math.max(0.12, 0.35 - ball.z * 0.04)})`;
  ctx.beginPath(); ctx.ellipse(ground.x + 1.5, ground.y + 1.5, r * (1 + ball.z * 0.05), r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  if (strike) {
    const g = ctx.createRadialGradient(air.x, air.y, 0, air.x, air.y, r * 4);
    g.addColorStop(0, 'rgba(255,220,90,0.8)');
    g.addColorStop(1, 'rgba(255,160,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(air.x, air.y, r * 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = world.weather.ball;
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(air.x, air.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#222';
  for (let i = 0; i < 3; i += 1) {
    const a = ball.spin + (i * Math.PI * 2) / 3;
    ctx.beginPath(); ctx.arc(air.x + Math.cos(a) * r * 0.5, air.y + Math.sin(a) * r * 0.5, r * 0.26, 0, Math.PI * 2); ctx.fill();
  }
}
