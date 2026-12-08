// The commentary box: every call the ticker can make, by the moment that triggers it.
// {p} is the player on the ball, {q} the other player, {t} the team, {n} the chain count, {k} the keeper.

export const CALLS = {
  kickoff: [
    '{t} roll it back and start to build.',
    'Here we go again, {t} on the ball.',
    '{t} get us under way.',
    'And we are off — {t} kick off.',
    '{p} taps it back, {t} start again.',
    'The whistle goes, {t} have the ball.',
  ],
  pass: [
    "{p} slides it into {q}'s stride.",
    'Tidy touch from {p}, on to {q}.',
    '{p} picks out {q} in space.',
    'One-two feel to it — {p} and {q}.',
    '{p} switches it to {q}.',
    'Crisp ball from {p} into {q}.',
    '{p} finds {q}.',
    '{p} rolls it to {q}.',
    'Neat from {p}, into {q}.',
    '{p} to {q}, simple.',
    '{p} lays it off for {q}.',
    'Square from {p} to {q}.',
  ],
  chain3: [
    'Three links — {t} are finding the gaps.',
    'Look at {t} pass it around, three now.',
    'That is three, the chain meter glowing for {t}.',
    'Three in a row for {t} — the chain is warming up.',
    '{q} makes it three links. {t} are stringing this together.',
    'LINK x3 — {t} keep it moving.',
    'Patient stuff, three passes, chain charging.',
  ],
  chain5: [
    'Five! {t} have strung the full chain together.',
    'The fifth link — {q} can let rip now.',
    'FIVE LINKS! {q} is carrying a CHAIN STRIKE.',
    'The chain is full — {t} have a loaded shot.',
    'LINK x5 — every boot in the stadium is waiting for this.',
    '{p} to {q}, that is five! Chain strike is on.',
  ],
  chainFade: [
    '{p} hesitates and the chain loses a link.',
    'Too slow from {t}, the chain drains.',
    'Held it too long, {p} — a link slips away.',
    '{t} slow it down and the chain cools.',
    'The chain fades while {p} dawdles.',
  ],
  shot: [
    '{p} tries their luck from there!',
    'Snapshot by {p}!',
    '{p} lashes at it!',
    'Low drive from {p}!',
    '{p} shoots!',
    '{p} lets fly!',
    'Here is {p} — strikes!',
    '{p} goes for goal!',
    'A thump from {p}!',
  ],
  chainShot: [
    '{p} unleashes the CHAIN STRIKE!',
    'Five links behind it — {p} rips it!',
    'Chain strike from {p}, look at it fly!',
  ],
  save: [
    'Brilliant reflexes from {k}!',
    '{k} springs across to save!',
    'Strong wrists from {k}, pushed away.',
    '{k} tips it round!',
    'Saved by {k}!',
    '{k} gets down well!',
    'What a stop from {k}!',
    '{k} beats it away.',
    'Fingertips — {k} keeps it out.',
  ],
  catch: [
    'Safe hands, {k}.',
    '{k} smothers it.',
    '{k} gathers it comfortably.',
    'Straight at {k}, who holds on.',
    '{k} claims it.',
  ],
  miss: [
    'Into the stand from {p}!',
    '{p} skies it — the crowd ducks.',
    'So close from {p}, it whistles past.',
    '{p} snatches at it and it flies wide.',
    'Over the bar from {p}! The crowd groans.',
    'Wide! {p} will want that back.',
    'Ooh — {p} drags it past the post.',
    'Just off target from {p}.',
  ],
  goal: [
    '{p} wheels away — {t} score!',
    'Back of the net! {p} for {t}!',
    '{p} slots it home!',
    'What a finish from {p}!',
    'GOAL! {p} scores for {t}!',
    'IN! {p} finds the net!',
    'GOAL for {t} — {p} with the finish!',
    '{p}! It is in! {t} celebrate!',
  ],
  chainGoal: [
    'The chain pays off — {n} links and {p} smashes it in!',
    'Pass, pass, pass, GOAL! {p} rounds off {n} links.',
    '{t} built it link by link and {p} finished it.',
    'CHAIN STRIKE GOAL! {p} cashes in {n} links!',
    'That is what the chain is for — {p} buries it!',
    '{n} passes, one finish. {p}! Beautiful from {t}.',
  ],
  tackle: [
    '{p} slides in and takes it clean.',
    '{p} hunts {q} down and wins it.',
    'Great timing from {p}.',
    '{p} muscles {q} off the ball.',
    '{p} wins it off {q}.',
    'Strong tackle from {p}.',
    '{p} nicks the ball from {q}.',
    'Good press — {p} takes it.',
  ],
  interception: [
    '{p} anticipates and steals it.',
    'Read like a book — {p} intercepts.',
    '{p} gets a toe to it.',
    '{p} reads it and cuts it out.',
    'Intercepted by {p}.',
    '{p} steps in front of {q}.',
  ],
  throwIn: [
    '{t} take the throw quickly.',
    'Ball out, throw to {t}.',
    'Throw-in to {t}.',
    'Out for a throw, {t} to take.',
  ],
  corner: [
    'Corner kick, {t} send everybody forward.',
    'Flag kick for {t}.',
    'Corner to {t}.',
    '{t} win a corner — bodies in the box.',
  ],
  goalKick: [
    '{k} places it for the goal kick.',
    'Goal kick, {t} reset.',
    'Goal kick to {t}.',
    '{k} will restart with a goal kick.',
  ],
  halfTime: [
    'Half time. {t} lead it.',
    'The whistle blows for half time.',
  ],
  fullTime: [
    'Full time! {t} take it.',
    'That is the final whistle.',
  ],
};

export const CALL_COUNT = Object.values(CALLS).reduce((sum, list) => sum + list.length, 0);

/** One call for the moment `key`, with its names filled in. */
export function makeCall(key, vars, rng) {
  const list = CALLS[key];
  if (!list) return '';
  const line = list[Math.floor(rng.next() * list.length)];
  return line.replace(/\{(\w)\}/g, (_, name) => (vars[name] === undefined ? '' : String(vars[name])));
}
