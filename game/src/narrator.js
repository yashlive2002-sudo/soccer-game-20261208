// Turns what happened in a match step (world.events) into what you see and hear: the
// commentary ticker, the goal banner, the crowd's reaction, sounds, confetti and shake.
import { makeCall } from './commentary.js';
import { surname } from './clubs.js';
import { cheer, groan } from './crowd.js';
import { addConfetti } from './effects.js';
import { CHAIN } from './config.js';

export function createShow() {
  return { ticker: '', tickerAge: 99, banner: null, chainPop: null };
}

function say(show, world, key, vars) {
  show.ticker = makeCall(key, vars, world.rng);
  show.tickerAge = 0;
}

function name(p) {
  return p ? surname(p.name) : '';
}

/** Play out every event of the last step, then clear them. */
export function narrate(world, show, crowd, audio, fx) {
  for (const e of world.events) {
    switch (e.type) {
      case 'kickoff':
        say(show, world, 'kickoff', { t: e.team.club.name, p: name(e.player) });
        if (audio) audio.whistle(false);
        break;
      case 'kick':
        if (audio) audio.kick(e.power);
        break;
      case 'pass': {
        const vars = { p: name(e.player), q: name(e.receiver), t: e.team.club.name, n: e.links };
        if (e.links === CHAIN.max) { say(show, world, 'chain5', vars); if (audio) audio.cheer(); }
        else if (e.links === 3) say(show, world, 'chain3', vars);
        else say(show, world, 'pass', vars);
        show.chainPop = { team: e.team.index, links: e.links, age: 0 };
        break;
      }
      case 'chainFade':
        say(show, world, 'chainFade', { p: name(e.player), t: e.team.club.name });
        break;
      case 'shot':
        say(show, world, e.links >= CHAIN.max ? 'chainShot' : 'shot', { p: name(e.player) });
        if (audio) audio.kick(1);
        fx.shake = e.links >= CHAIN.max ? 6 : 2;
        crowd.excite = Math.min(1, crowd.excite + 0.4);
        break;
      case 'save':
        say(show, world, 'save', { k: name(e.keeper) });
        groan(crowd);
        if (audio) audio.groan();
        break;
      case 'catch':
        say(show, world, 'catch', { k: name(e.keeper) });
        break;
      case 'block':
        say(show, world, 'tackle', { p: name(e.player), q: name(e.shooter) });
        break;
      case 'miss':
        say(show, world, 'miss', { p: name(e.player) });
        groan(crowd);
        if (audio) audio.groan();
        break;
      case 'goal': {
        const team = e.team;
        const vars = { p: name(e.player), t: team.club.name, n: e.links };
        say(show, world, e.links >= 3 && !e.own ? 'chainGoal' : 'goal', vars);
        show.banner = {
          title: e.links >= CHAIN.max && !e.own ? 'CHAIN STRIKE GOAL!' : 'GOAL!',
          sub: `${e.own ? 'Own goal by ' + name(e.player) : name(e.player)} · ${team.club.name} · ${e.links} link${e.links === 1 ? '' : 's'} behind it`,
          color: team.club.shirt, trim: team.club.trim, age: 0,
        };
        cheer(crowd, team.index);
        addConfetti(fx, [team.club.shirt, team.club.trim, '#ffffff']);
        fx.shake = 8;
        if (audio) { audio.net(); audio.roar(); audio.whistle(false); }
        break;
      }
      case 'tackle':
        say(show, world, 'tackle', { p: name(e.player), q: name(e.victim) });
        break;
      case 'interception':
        say(show, world, 'interception', { p: name(e.player), q: name(e.victim) });
        break;
      case 'throwIn':
        say(show, world, 'throwIn', { t: e.team.club.name });
        if (audio) audio.whistle(false);
        break;
      case 'corner':
        say(show, world, 'corner', { t: e.team.club.name });
        if (audio) audio.whistle(false);
        break;
      case 'goalKick':
        say(show, world, 'goalKick', { t: e.team.club.name, k: name(e.player) });
        break;
      case 'halfTime': {
        const [a, b] = world.teams;
        const lead = a.score === b.score ? 'Nobody' : (a.score > b.score ? a : b).club.name;
        if (a.score === b.score) { show.ticker = `Half time — all square at ${a.score}-${b.score}.`; show.tickerAge = 0; } else say(show, world, 'halfTime', { t: lead });
        if (audio) audio.whistle(true);
        break;
      }
      case 'fullTime': {
        const [a, b] = world.teams;
        const lead = a.score === b.score ? 'Honours even —' : (a.score > b.score ? a : b).club.name;
        if (a.score === b.score) { show.ticker = `Full time — honours even at ${a.score}-${b.score}.`; show.tickerAge = 0; } else say(show, world, 'fullTime', { t: lead });
        if (audio) { audio.whistle(true); audio.roar(); }
        break;
      }
      case 'sub':
        show.ticker = `${e.team.club.short} change: ${e.on.name} (#${e.on.number}) on for ${e.off.name}.`;
        show.tickerAge = 0;
        break;
      default:
        break;
    }
  }
  world.events.length = 0;
}

export function ageShow(show, dt) {
  show.tickerAge += dt;
  if (show.banner) { show.banner.age += dt; if (show.banner.age > 3.4) show.banner = null; }
  if (show.chainPop) { show.chainPop.age += dt; if (show.chainPop.age > 1.2) show.chainPop = null; }
}
