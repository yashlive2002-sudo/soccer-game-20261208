// Draws one frame of a match: stands and crowd, pitch, players, ball, goals, light and
// weather, then the HUD and any card on top. Used by play, the title's demo match and the
// screenshot scenes alike.
import { PITCH, SCREEN } from './config.js';
import { drawCrowd } from './crowd.js';
import { drawPitch, drawGoal, drawStandsBase, drawLighting } from './render-pitch.js';
import { drawPlayers, drawBall, drawCarrierChain } from './render-actors.js';
import { drawWeather, drawConfetti } from './effects.js';
import { drawScoreboard, drawPlayerCard, drawObjective, drawReads, drawTicker, drawChainPop, drawBand, drawPower, drawRadar, drawPressTag } from './render-hud.js';
import { drawGoalBanner, drawReport } from './render-screens.js';

/** How close the ball is to either goal, 0..1: the crowd's mood. */
export function excitement(world) {
  const b = world.ball;
  const d = Math.min(Math.hypot(b.x, b.y - PITCH.width / 2), Math.hypot(PITCH.length - b.x, b.y - PITCH.width / 2));
  return Math.max(0, Math.min(1, 1 - d / 40));
}

/**
 * view: { world, crowd, show, fx, time, featured (the player whose card and reads show),
 * aim (pitch point or null), charge (0..1), hud (false for the title's backdrop), hint }.
 */
export function drawMatchScene(ctx, view) {
  const { world, crowd, show, fx, time } = view;
  const cam = view.cam;
  ctx.save();
  if (fx.shake > 0) ctx.translate(fx.rng.wobble() * fx.shake, fx.rng.wobble() * fx.shake);
  drawStandsBase(ctx, world.stadium);
  drawCrowd(ctx, crowd, cam, SCREEN.width, SCREEN.height);
  drawPitch(ctx, cam, world.stadium);
  drawPlayers(ctx, cam, world, view.featured, time);
  drawCarrierChain(ctx, cam, world);
  drawBall(ctx, cam, world, time);
  drawGoal(ctx, cam, 0);
  drawGoal(ctx, cam, 1);
  if (view.hud !== false && view.featured && world.phase !== 'goal') drawReads(ctx, cam, world, view.featured, view.aim);
  if (view.hud !== false && world.phase === 'play') drawPressTag(ctx, cam, world);
  drawLighting(ctx, world.stadium);
  drawWeather(ctx, fx, world.weather);
  drawConfetti(ctx, fx);
  ctx.restore();
  if (view.hud === false) return;
  drawScoreboard(ctx, world);
  drawPlayerCard(ctx, view.featured, world);
  drawObjective(ctx, world, view.featured ? view.featured.team : world.teams[0], crowd);
  drawRadar(ctx, world, cam);
  drawPower(ctx, cam, view.featured, view.charge || 0);
  drawChainPop(ctx, show);
  drawTicker(ctx, show);
  drawGoalBanner(ctx, show);
  if (world.phase === 'halftime') drawReport(ctx, world, false);
  if (world.phase === 'fulltime') drawReport(ctx, world, true);
  drawBand(ctx, view.hint || '');
}
