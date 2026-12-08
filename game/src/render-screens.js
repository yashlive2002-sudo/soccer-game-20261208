// Full-screen cards: the title and match setup menu, the goal banner, half time, the
// full-time report and the pause card with the controls.
import { SCREEN, CHAIN } from './config.js';
import { CLUBS, PLAYER_COUNT } from './clubs.js';
import { STADIUMS, WEATHERS } from './stadiums.js';
import { CALL_COUNT } from './commentary.js';
import { MATCH } from './config.js';
import { MODES, panel, roundRect, crest, formatClock } from './render-hud.js';
import { playerOfTheMatch } from './match.js';

const CENTER = SCREEN.width / 2;

export const MENU_ROWS = ['mode', 'home', 'away', 'stadium', 'weather', 'length', 'start'];

export function menuValue(menu, row) {
  switch (row) {
    case 'mode': return MODES[menu.mode];
    case 'home': return CLUBS[menu.home].name;
    case 'away': return CLUBS[menu.away].name;
    case 'stadium': return `${STADIUMS[menu.stadium].name} (${STADIUMS[menu.stadium].time})`;
    case 'weather': return WEATHERS[menu.weather].name;
    case 'length': return `${MATCH.lengths[menu.length]} min match (90 on the clock)`;
    default: return 'KICK OFF';
  }
}

const LABELS = { mode: 'MODE', home: 'YOUR CLUB', away: 'RIVAL', stadium: 'STADIUM', weather: 'WEATHER', length: 'LENGTH', start: '' };

/** The title: name, the one idea, the setup menu and all eight clubs. Fills menu.hits for clicks. */
export function drawTitle(ctx, menu, time) {
  const g = ctx.createLinearGradient(0, 0, 0, SCREEN.height);
  g.addColorStop(0, 'rgba(10,12,18,0.82)');
  g.addColorStop(0.5, 'rgba(10,12,18,0.55)');
  g.addColorStop(1, 'rgba(10,12,18,0.86)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 66px Georgia, serif';
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillText('CHAINSTRIKE CUP', CENTER + 3, 66);
  const tg = ctx.createLinearGradient(0, 30, 0, 100);
  tg.addColorStop(0, '#fff1b8');
  tg.addColorStop(1, '#f2a83a');
  ctx.fillStyle = tg;
  ctx.fillText('CHAINSTRIKE CUP', CENTER, 62);
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillStyle = '#f6ead0';
  ctx.fillText(`Pass to charge the chain — ${CHAIN.max} links make a CHAIN STRIKE: +${Math.round(CHAIN.max * CHAIN.powerPerLink * 100)}% power, ${Math.round(CHAIN.max * CHAIN.accuracyPerLink * 100)}% truer, harder to save`, CENTER, 112);

  menu.hits = [];
  const mx = 70;
  const my = 150;
  panel(ctx, mx, my, 560, 420, 0.82);
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('MATCH SETUP   ↑↓ choose · ←→ change · Enter / click', mx + 22, my + 26);
  MENU_ROWS.forEach((row, i) => {
    const y = my + 66 + i * 50;
    const active = menu.row === i;
    if (row === 'start') {
      ctx.fillStyle = active ? '#ffd23f' : '#e0a83a';
      roundRect(ctx, mx + 140, y - 20, 280, 44, 8);
      ctx.fill();
      ctx.fillStyle = '#1a1206';
      ctx.font = 'bold 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(`KICK OFF ▶  ${MODES[menu.mode]}`, mx + 280, y + 2);
      menu.hits.push({ x: mx + 140, y: y - 20, w: 280, h: 44, row: i, delta: 0 });
      return;
    }
    if (active) {
      ctx.fillStyle = 'rgba(255,210,63,0.16)';
      roundRect(ctx, mx + 12, y - 20, 536, 40, 6);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#c9c2b0';
    ctx.font = 'bold 12px Verdana, sans-serif';
    ctx.fillText(LABELS[row], mx + 26, y);
    ctx.fillStyle = active ? '#ffd23f' : '#8d8676';
    ctx.font = 'bold 20px Verdana, sans-serif';
    ctx.fillText('◀', mx + 140, y);
    ctx.fillText('▶', mx + 520, y);
    menu.hits.push({ x: mx + 130, y: y - 18, w: 34, h: 36, row: i, delta: -1 });
    menu.hits.push({ x: mx + 508, y: y - 18, w: 34, h: 36, row: i, delta: 1 });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(menuValue(menu, row), mx + 340, y);
    if (row === 'home' || row === 'away') crest(ctx, CLUBS[row === 'home' ? menu.home : menu.away], mx + 190, y, 13);
  });

  const cx = 660;
  panel(ctx, cx, my, 550, 420, 0.82);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 13px Verdana, sans-serif';
  ctx.fillText(`THE ${CLUBS.length} CLUBS · ${PLAYER_COUNT} NAMED PLAYERS`, cx + 20, my + 26);
  CLUBS.forEach((club, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = cx + 20 + col * 268;
    const y = my + 66 + row * 92;
    const chosen = i === menu.home || i === menu.away;
    if (chosen) {
      ctx.fillStyle = 'rgba(255,210,63,0.13)';
      roundRect(ctx, x - 8, y - 30, 258, 84, 6);
      ctx.fill();
    }
    crest(ctx, club, x + 18, y - 2, 18);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillText(club.name, x + 44, y - 14);
    ctx.fillStyle = '#c9c2b0';
    ctx.font = 'italic 11px Georgia, serif';
    ctx.fillText(`“${club.motto}”`, x + 44, y + 3);
    ctx.font = '10px Verdana, sans-serif';
    ctx.fillText(`Press ${bar(club.style.press)}  Tempo ${bar(club.style.tempo)}`, x + 44, y + 19);
    ctx.fillText(`Star: #${club.squad[5][1]} ${club.squad[5][0]}`, x + 44, y + 34);
  });

  panel(ctx, 70, 586, 1140, 86, 0.82);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 12px Verdana, sans-serif';
  ctx.fillText('CONTROLS', 90, 606);
  ctx.fillStyle = '#f0e8d6';
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillText('WASD / arrows move · Shift sprint (uses stamina) · Mouse aims · Left click: pass to the team-mate you aim at', 90, 628);
  ctx.fillText('Right click or E: lofted ball to the cursor · Hold Space: charge a shot, release to strike · Without the ball: Space tackles,', 90, 648);
  ctx.fillText('Q calls a team-mate to press, Tab switches player · P or Esc pauses', 90, 666);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#c9c2b0';
  ctx.fillText(`${STADIUMS.length} stadiums · ${WEATHERS.length} weathers · ${CALL_COUNT} commentary calls`, 1196, 606);
  ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 4);
  ctx.globalAlpha = 1;
}

function bar(v) {
  const n = Math.round(v * 5);
  return '■'.repeat(n) + '□'.repeat(5 - n);
}

export function drawGoalBanner(ctx, show) {
  const b = show.banner;
  if (!b) return;
  const t = b.age;
  const slide = Math.min(1, t * 4);
  const y = 190;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (3.4 - t) * 2);
  ctx.fillStyle = b.color;
  ctx.fillRect(0, y - 52, SCREEN.width * slide, 104);
  ctx.fillStyle = b.trim;
  ctx.fillRect(0, y - 52, SCREEN.width * slide, 5);
  ctx.fillRect(0, y + 47, SCREEN.width * slide, 5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pulse = 1 + Math.sin(t * 10) * 0.03;
  ctx.translate(CENTER, y - 12);
  ctx.scale(pulse, pulse);
  ctx.font = 'bold 64px Georgia, serif';
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.lineWidth = 7;
  ctx.strokeText(b.title, 0, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(b.title, 0, 0);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = Math.min(1, (3.4 - t) * 2);
  ctx.font = 'bold 18px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(b.sub, CENTER, y + 32);
  ctx.restore();
}

function statRows(world) {
  const [a, b] = world.teams;
  const total = a.stats.possession + b.stats.possession || 1;
  return [
    ['Possession', `${Math.round((a.stats.possession / total) * 100)}%`, `${Math.round((b.stats.possession / total) * 100)}%`, a.stats.possession / total],
    ['Shots (on target)', `${a.stats.shots} (${a.stats.onTarget})`, `${b.stats.shots} (${b.stats.onTarget})`, share(a.stats.shots, b.stats.shots)],
    ['Passes completed', `${a.stats.passes}/${a.stats.passTries}`, `${b.stats.passes}/${b.stats.passTries}`, share(a.stats.passes, b.stats.passes)],
    ['Longest chain', `x${a.bestChain}`, `x${b.bestChain}`, share(a.bestChain, b.bestChain)],
    ['Chain goals (3+ links)', `${a.stats.chainGoals}`, `${b.stats.chainGoals}`, share(a.stats.chainGoals, b.stats.chainGoals)],
    ['Tackles won', `${a.stats.tackles}`, `${b.stats.tackles}`, share(a.stats.tackles, b.stats.tackles)],
    ['Saves', `${a.stats.saves}`, `${b.stats.saves}`, share(a.stats.saves, b.stats.saves)],
    ['Corners', `${a.stats.corners}`, `${b.stats.corners}`, share(a.stats.corners, b.stats.corners)],
  ];
}

function share(x, y) {
  return x + y === 0 ? 0.5 : x / (x + y);
}

/** Half time and full time: score, scorers, the stats side by side. */
export function drawReport(ctx, world, final) {
  ctx.fillStyle = 'rgba(8,10,14,0.72)';
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  const [a, b] = world.teams;
  const x = 240;
  const w = 800;
  panel(ctx, x, 70, w, 560, 0.92);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(final ? 'FULL TIME' : 'HALF TIME', CENTER, 112);
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillStyle = '#c9c2b0';
  ctx.fillText(`${world.stadium.name} · ${world.weather.name} · ${formatClock(world)}`, CENTER, 144);
  crest(ctx, a.club, x + 60, 200, 28);
  crest(ctx, b.club, x + w - 60, 200, 28);
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(a.club.name, x + 200, 186, 200);
  ctx.fillText(b.club.name, x + w - 200, 186, 200);
  ctx.font = 'bold 60px Georgia, serif';
  ctx.fillText(`${a.score}–${b.score}`, CENTER, 200);
  ctx.font = '12px Verdana, sans-serif';
  ctx.fillStyle = '#e8e2d4';
  const scorers = (team) => world.goals.filter((g) => g.team === team).map((g) => `${g.own ? 'OG ' : ''}${g.name.split(' ').pop()} ${g.minute}'${g.links >= 3 ? ' ⛓' + g.links : ''}`).join(', ') || '—';
  ctx.fillText(scorers(a), x + 200, 214, 210);
  ctx.fillText(scorers(b), x + w - 200, 214, 210);
  const rows = statRows(world);
  rows.forEach(([label, av, bv, frac], i) => {
    const y = 270 + i * 38;
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x + 150, y + 8, w - 300, 8);
    ctx.fillStyle = a.club.shirt;
    ctx.fillRect(x + 150, y + 8, (w - 300) * frac, 8);
    ctx.fillStyle = b.club.shirt;
    ctx.fillRect(x + 150 + (w - 300) * frac, y + 8, (w - 300) * (1 - frac), 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(av, x + 50, y + 6);
    ctx.textAlign = 'right';
    ctx.fillText(bv, x + w - 50, y + 6);
    ctx.textAlign = 'center';
    ctx.font = '12px Verdana, sans-serif';
    ctx.fillStyle = '#c9c2b0';
    ctx.fillText(label, CENTER, y - 4);
  });
  const star = playerOfTheMatch(world);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillStyle = '#ffd23f';
  if (star) ctx.fillText(`Player of the match: #${star.number} ${star.name} (${star.team.club.short}) · ${star.goals} goals · ${star.passes} passes · ${star.tackles} tackles · ${star.saves} saves`, CENTER, 584);
  ctx.font = '13px Verdana, sans-serif';
  ctx.fillStyle = '#e8e2d4';
  ctx.fillText(final ? 'Enter: rematch · Esc: back to the menu' : 'Changing ends — tired legs make way for the bench', CENTER, 610);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(8,10,14,0.6)';
  ctx.fillRect(0, 0, SCREEN.width, SCREEN.height);
  panel(ctx, 390, 250, 500, 170, 0.92);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 36px Georgia, serif';
  ctx.fillText('PAUSED', CENTER, 300);
  ctx.font = '14px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('P: resume · Esc: quit to the menu', CENTER, 350);
  ctx.fillText('Chain tip: three quick passes before you shoot.', CENTER, 380);
}
