// The chain, Chainstrike Cup's one idea: every completed pass adds a link (up to five), losing
// the ball breaks it, holding the ball too long lets a link fade, and a shot spends it. The more
// links behind a shot, the harder and straighter it flies and the harder it is to save.
import { CHAIN } from './config.js';

export function resetChain(team) {
  team.chain = 0;
  team.chainTimer = CHAIN.fadeSeconds;
}

/** A pass reached a team-mate: one more link. Returns the new count. */
export function addLink(team) {
  team.chain = Math.min(CHAIN.max, team.chain + 1);
  team.chainTimer = CHAIN.fadeSeconds;
  team.bestChain = Math.max(team.bestChain, team.chain);
  return team.chain;
}

/** The other side touched the ball: the chain snaps. */
export function breakChain(team) {
  const had = team.chain;
  resetChain(team);
  return had;
}

/** Holding the ball counts down; at zero one link fades. Returns true when a link was lost. */
export function tickChain(team, dt, holding) {
  if (team.chain === 0 || !holding) return false;
  team.chainTimer -= dt;
  if (team.chainTimer > 0) return false;
  team.chain -= 1;
  team.chainTimer = CHAIN.fadeSeconds;
  return true;
}

/** What `links` links do to a shot. */
export function chainBoost(links) {
  return {
    speed: 1 + links * CHAIN.powerPerLink,
    spread: Math.max(0.2, 1 - links * CHAIN.accuracyPerLink),
    saveMalus: links * CHAIN.savePerLink,
    strike: links >= CHAIN.max,
  };
}

/** The next goal the player is shown: how many passes until the full chain, and what it gives. */
export function chainObjective(links) {
  if (links >= CHAIN.max) return 'CHAIN STRIKE READY · shoot for +' + Math.round(CHAIN.max * CHAIN.powerPerLink * 100) + '% power';
  const left = CHAIN.max - links;
  return `${left} more pass${left === 1 ? '' : 'es'} → CHAIN STRIKE (+${Math.round(CHAIN.max * CHAIN.powerPerLink * 100)}% power, ${Math.round(CHAIN.max * CHAIN.accuracyPerLink * 100)}% truer)`;
}
