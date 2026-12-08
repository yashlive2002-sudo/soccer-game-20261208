// The match HUD: scoreboard and clock, both teams' chain meters, the controlled player's card
// with stamina, the next objective, the pass and shot reads (PASS 82% / SHOT 41%) around the
// ball carrier, the aim reticle and shot power, the commentary ticker and the bottom band.
import { CHAIN, PITCH, SCREEN, BAND_Y, MATCH } from './config.js';
import { toScreen } from './camera.js';
import { CLUBS, PLAYER_COUNT, surname } from './clubs.js';
import { STADIUMS, WEATHERS } from './stadiums.js';
import { CALL_COUNT } from './commentary.js';
import { chainObjective } from './chain.js';
import { crowdMood } from './crowd.js';
import { attackGoalX, passOptions, shotChance } from './tactics.js';

export const MODES = ['Full Match', 'Penalty Shootout', 'Practice'];

export function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(14,16,22,${alpha})`;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,170,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function crest(ctx, club, x, y, r) {
  ctx.fillStyle = club.shirt;
  ctx.strokeStyle = club.trim;
  ctx.lineWidth = Math.max(2, r * 0.18);
  ctx.beginPath();
  ctx.moveTo(x - r, y - r * 0.8);
  ctx.lineTo(x + r, y - r * 0.8);
  ctx.lineTo(x + r, y + r * 0.1);
  ctx.quadraticCurveTo(x + r * 0.8, y + r * 0.85, x, y + r * 1.1);
  ctx.quadraticCurveTo(x - r * 0.8, y + r * 0.85, x - r, y + r * 0.1);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = club.number;
  ctx.font = `bold ${Math.round(r * 0.62)}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(club.short, x, y - r * 0.05);
}

export function formatClock(world) {
  if (world.mode !== 'match') return 'PRACTICE';
  const total = Math.min(world.clock, MATCH.halfMinutes * 2);
  const m = Math.floor(total);
  const s = Math.floor((total - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function halfLabel(world) {
  if (world.mode !== 'match') return 'NO CLOCK';
  if (world.phase === 'fulltime') return 'FULL TIME';
  if (world.phase === 'halftime') return 'HALF TIME';
  return world.half === 1 ? '1ST HALF · 90 MIN' : '2ND HALF · 90 MIN';
}

/** Chain meter: five links, filled as the team strings passes together. */
export function chainMeter(ctx, team, x, y, alignRight) {
  const links = team.chain;
  const full = links >= CHAIN.max;
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = alignRight ? 'right' : 'left';
  ctx.fillStyle = full ? '#ffd23f' : '#f3e7c9';
  const label = `CHAIN x${links}`;
  const labelW = ctx.measureText(label).width;
  ctx.fillText(label, x, y);
  const start = alignRight ? x - labelW - 8 - CHAIN.max * 17 : x + labelW + 8;
  for (let i = 0; i < CHAIN.max; i += 1) {
    const lx = start + i * 17;
    const on = alignRight ? CHAIN.max - 1 - i < links : i < links;
    ctx.strokeStyle = on ? (full ? '#ffd23f' : team.club.trim) : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(lx + 7, y, 7, 4.2, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawScoreboard(ctx, world) {
  const [home, away] = world.teams;
  const x = 340;
  const w = 600;
  panel(ctx, x, 4, w, 70, 0.86);
  crest(ctx, home.club, x + 26, 30, 15);
  crest(ctx, away.club, x + w - 26, 30, 15);
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(home.club.name.toUpperCase(), x + 46, 24, w / 2 - 146);
  ctx.textAlign = 'right';
  ctx.fillText(away.club.name.toUpperCase(), x + w - 46, 24, w / 2 - 146);
  ctx.fillStyle = '#0b0d12';
  roundRect(ctx, x + w / 2 - 92, 8, 184, 40, 6);
  ctx.fill();
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(String(home.score), x + w / 2 - 72, 29);
  ctx.fillText(String(away.score), x + w / 2 + 72, 29);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 22px "Courier New", monospace';
  ctx.fillText(formatClock(world), x + w / 2, 25);
  ctx.font = 'bold 9px Verdana, sans-serif';
  ctx.fillStyle = '#c9c2b0';
  ctx.fillText(halfLabel(world), x + w / 2, 42);
  chainMeter(ctx, home, x + 48, 56, false);
  chainMeter(ctx, away, x + w - 48, 56, true);
  ctx.font = '10px Verdana, sans-serif';
  ctx.fillStyle = '#c9c2b0';
  ctx.textAlign = 'center';
  ctx.fillText(`Shots ${home.stats.shots}–${away.stats.shots}`, x + w / 2, 62);
}

/** The controlled player's card: name, role, stamina. */
export function drawPlayerCard(ctx, p, world) {
  panel(ctx, 8, 6, 318, 66);
  if (!p) return;
  const club = p.team.club;
  crest(ctx, club, 30, 30, 13);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(`#${p.number} ${p.name.toUpperCase()}`, 52, 22);
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillStyle = '#c9c2b0';
  ctx.fillText(`${p.role} · ${p.goals} G · ${p.passes} passes · ${p.tackles} tackles`, 52, 40);
  const st = p.stamina / 100;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(52, 52, 190, 9);
  ctx.fillStyle = st > 0.5 ? '#6fd36b' : st > 0.3 ? '#f2c14e' : '#ee5b4a';
  ctx.fillRect(52, 52, 190 * st, 9);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px Verdana, sans-serif';
  ctx.fillText(`STAMINA ${Math.round(p.stamina)}%`, 248, 57);
}

/** Top right: what to do next, and where we are playing. */
export function drawObjective(ctx, world, team, crowd) {
  panel(ctx, 954, 6, 318, 66);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 11px Verdana, sans-serif';
  ctx.fillText('NEXT', 966, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px Verdana, sans-serif';
  const text = team ? chainObjective(team.chain) : '';
  wrap(ctx, text, 1004, 20, 260, 15);
  ctx.fillStyle = '#c9c2b0';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillText(`${world.stadium.name} · ${world.weather.name}`, 966, 60);
  if (crowd) {
    const level = crowd.cheer > 0 ? 1 : crowd.groan > 0 ? 0.35 : crowd.excite;
    ctx.textAlign = 'right';
    ctx.fillStyle = level > 0.6 ? '#ffd23f' : '#c9c2b0';
    ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.fillText(`CROWD ${world.stadium.capacity.toLocaleString('en-US')} · ${crowdMood(crowd)}`, 1262, 60);
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i / 8 < level ? (i > 5 ? '#ff7a3d' : '#ffd23f') : 'rgba(255,255,255,0.15)';
      ctx.fillRect(1180 + i * 10, 44, 8, 6);
    }
  }
}

/** The radar: the whole pitch in miniature, every player, the ball and the camera's view. */
export function drawRadar(ctx, world, cam) {
  const k = 2.15;
  const w = PITCH.length * k;
  const h = PITCH.width * k;
  const x0 = SCREEN.width - w - 14;
  const y0 = BAND_Y - h - 12;
  ctx.fillStyle = 'rgba(10,30,14,0.78)';
  ctx.fillRect(x0 - 4, y0 - 4, w + 8, h + 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0, y0, w, h);
  ctx.beginPath(); ctx.moveTo(x0 + w / 2, y0); ctx.lineTo(x0 + w / 2, y0 + h); ctx.stroke();
  ctx.strokeRect(x0, y0 + (h - PITCH.boxWidth * k) / 2, PITCH.boxDepth * k, PITCH.boxWidth * k);
  ctx.strokeRect(x0 + w - PITCH.boxDepth * k, y0 + (h - PITCH.boxWidth * k) / 2, PITCH.boxDepth * k, PITCH.boxWidth * k);
  const vx = Math.max(0, -cam.ox / cam.scale);
  const vy = Math.max(0, -cam.oy / cam.scale);
  ctx.strokeStyle = 'rgba(255,227,77,0.7)';
  ctx.strokeRect(x0 + vx * k, y0 + vy * k, Math.min(PITCH.length - vx, SCREEN.width / cam.scale) * k, Math.min(PITCH.width - vy, BAND_Y / cam.scale) * k);
  for (const team of world.teams) {
    for (const p of team.players) {
      ctx.fillStyle = p.slot === 0 ? team.keeperKit.shirt : team.club.shirt;
      ctx.strokeStyle = team.club.trim;
      ctx.beginPath(); ctx.arc(x0 + p.x * k, y0 + p.y * k, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(x0 + world.ball.x * k, y0 + world.ball.y * k, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.font = 'bold 9px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#c9c2b0';
  ctx.fillText('RADAR', x0, y0 - 9);
}

/** The defender closing down the ball carrier, marked PRESS with the gap in metres. */
export function drawPressTag(ctx, cam, world) {
  const carrier = world.ball.owner;
  if (!carrier) return;
  const opponents = world.teams[1 - carrier.team.index].players;
  let near = null;
  let d = Infinity;
  for (const o of opponents) {
    const dd = Math.hypot(o.x - carrier.x, o.y - carrier.y);
    if (o.slot !== 0 && dd < d) { d = dd; near = o; }
  }
  if (!near || d > 9) return;
  const a = toScreen(cam, near.x, near.y);
  const b = toScreen(cam, carrier.x, carrier.y);
  ctx.strokeStyle = 'rgba(255,90,70,0.85)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([3, 4]);
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.setLineDash([]);
  const ux = (a.x - b.x) / (Math.hypot(a.x - b.x, a.y - b.y) || 1);
  const uy = (a.y - b.y) / (Math.hypot(a.x - b.x, a.y - b.y) || 1);
  tag(ctx, a.x + ux * 52, a.y + uy * 40 + (uy >= 0 ? 8 : -8), `PRESS ${d.toFixed(1)}m`, '#ff7a6b', `${surname(near.name)} · ${Math.round(near.stamina)}% legs`);
}

function wrap(ctx, text, x, y, width, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const next = line ? line + ' ' + w : w;
    if (ctx.measureText(next).width > width && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lineH;
    } else line = next;
  }
  if (line) ctx.fillText(line, x, yy);
}

function readColor(percent) {
  return percent >= 70 ? '#6fe08a' : percent >= 45 ? '#ffd23f' : '#ff7a6b';
}

/** The pass and shot reads around a carrier: the same numbers the computer decides with. */
export function drawReads(ctx, cam, world, carrier, aim) {
  if (!carrier || world.ball.owner !== carrier) return;
  const team = carrier.team;
  const from = toScreen(cam, carrier.x, carrier.y);
  const options = passOptions(world, carrier).slice(0, 4);
  ctx.setLineDash([5, 5]);
  for (const o of options) {
    const to = toScreen(cam, o.x, o.y);
    ctx.strokeStyle = readColor(o.percent);
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
  for (const o of options) {
    const at = toScreen(cam, o.mate.x, o.mate.y);
    tag(ctx, at.x, at.y - 24, `PASS ${o.percent}%`, readColor(o.percent), surname(o.mate.name));
  }
  const opponents = world.teams[1 - team.index].players;
  const chance = Math.round(shotChance(team, opponents, carrier.x, carrier.y, team.chain) * 100);
  const goal = toScreen(cam, attackGoalX(team), PITCH.width / 2);
  const gdx = goal.x - from.x;
  const gdy = goal.y - from.y;
  const gd = Math.hypot(gdx, gdy) || 1;
  const sx = Math.max(70, Math.min(SCREEN.width - 70, from.x + (gdx / gd) * 90));
  const sy = Math.max(110, Math.min(BAND_Y - 60, from.y + (gdy / gd) * 90 - 26));
  ctx.strokeStyle = readColor(chance + 25);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(from.x + (gdx / gd) * 22, from.y + (gdy / gd) * 22); ctx.lineTo(from.x + (gdx / gd) * 60, from.y + (gdy / gd) * 60); ctx.stroke();
  tag(ctx, sx, sy, `SHOT ${chance}%`, readColor(chance + 25), team.chain > 0 ? `+${team.chain} link${team.chain > 1 ? 's' : ''}` : 'no chain');
  if (aim) {
    const a = toScreen(cam, aim.x, aim.y);
    ctx.strokeStyle = '#ffe34d';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(a.x, a.y, 9, 0, Math.PI * 2); ctx.moveTo(a.x - 14, a.y); ctx.lineTo(a.x + 14, a.y); ctx.moveTo(a.x, a.y - 14); ctx.lineTo(a.x, a.y + 14); ctx.stroke();
  }
}

function tag(ctx, x, y, text, color, sub) {
  ctx.font = 'bold 12px Verdana, sans-serif';
  const w = Math.max(ctx.measureText(text).width, sub ? ctx.measureText(sub).width * 0.85 : 0) + 12;
  const h = sub ? 30 : 18;
  ctx.fillStyle = 'rgba(10,12,18,0.85)';
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, sub ? y - 6 : y);
  if (sub) {
    ctx.font = '10px Verdana, sans-serif';
    ctx.fillStyle = '#e8e2d4';
    ctx.fillText(sub, x, y + 8);
  }
}

/** The shot power bar while Space is held. */
export function drawPower(ctx, cam, p, charge) {
  if (!p || charge <= 0) return;
  const c = toScreen(cam, p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(c.x - 22, c.y + 16, 44, 7);
  ctx.fillStyle = charge > 0.85 ? '#ff7a3d' : '#ffd23f';
  ctx.fillRect(c.x - 22, c.y + 16, 44 * charge, 7);
}

export function drawTicker(ctx, show) {
  if (!show.ticker || show.tickerAge > 6) return;
  const alpha = Math.min(1, (6 - show.tickerAge) * 2);
  ctx.globalAlpha = alpha;
  ctx.font = 'italic bold 15px Georgia, serif';
  const w = ctx.measureText(show.ticker).width + 40;
  panel(ctx, SCREEN.width / 2 - w / 2, 604, w, 28, 0.8);
  ctx.fillStyle = '#fff3d6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(show.ticker, SCREEN.width / 2, 618);
  ctx.globalAlpha = 1;
}

/** A chain link just made: a pop over the scoreboard side of that team. */
export function drawChainPop(ctx, show) {
  const pop = show.chainPop;
  if (!pop) return;
  const x = pop.team === 0 ? 470 : 810;
  const y = 92 - pop.age * 10;
  ctx.globalAlpha = Math.max(0, 1 - pop.age / 1.2);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = pop.links >= CHAIN.max ? '#ffd23f' : '#ffffff';
  ctx.strokeStyle = 'rgba(0,0,0,0.7)';
  ctx.lineWidth = 4;
  const text = pop.links >= CHAIN.max ? 'CHAIN STRIKE READY!' : `LINK x${pop.links}`;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.globalAlpha = 1;
}

/** The band along the bottom: what the game holds, and the controls. */
export function drawBand(ctx, hint) {
  ctx.fillStyle = '#0c0e13';
  ctx.fillRect(0, BAND_Y, SCREEN.width, SCREEN.height - BAND_Y);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(0, BAND_Y, SCREEN.width, 2);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('CHAINSTRIKE CUP', 14, BAND_Y + 18);
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  const counts = `${CLUBS.length} CLUBS · ${PLAYER_COUNT} NAMED PLAYERS · ${STADIUMS.length} STADIUMS · ${WEATHERS.length} WEATHERS · ${MODES.length} MODES · ${CALL_COUNT} COMMENTARY CALLS`;
  ctx.fillText(counts, 172, BAND_Y + 18);
  const end = 172 + ctx.measureText(counts).width + 24;
  ctx.textAlign = 'right';
  ctx.font = '11px Verdana, sans-serif';
  ctx.fillStyle = '#c9c2b0';
  if (hint && SCREEN.width - 12 - ctx.measureText(hint).width > end) ctx.fillText(hint, SCREEN.width - 12, BAND_Y + 18);
  else if (hint) ctx.fillText('P pause · Tab switch', SCREEN.width - 12, BAND_Y + 18);
}
