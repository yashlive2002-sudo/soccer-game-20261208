# soccer-game-20261208

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/yashlive2002-sudo/soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/yashlive2002-sudo/soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Chainstrike Cup** — a seven-a-side football game for the desktop browser, keyboard and mouse,
plain static files with no build step and no network request.

- **The one idea: the chain.** Every completed pass adds a link (up to 5). Losing the ball snaps
  it, holding the ball too long lets a link fade, and a shot spends it: each link makes the shot
  faster (+5%), truer (−15% spread) and harder to save. Five links is a CHAIN STRIKE, a gold-trailed
  shot. Both teams' chains sit under the scoreboard and above the ball carrier at all times.
- **What you decide with, on screen.** With the ball, every team-mate worth passing to carries a
  `PASS 82%` read (lane safety × room to receive) and the goal carries `SHOT 41%` with the links
  behind it — the same numbers the computer players choose with.
- **Progress, always shown.** A 90-minute clock in two halves, the score, shots, the next objective
  ("2 more passes → CHAIN STRIKE"), the controlled player's stamina, and a full-time report.
- **How much is in it:** 8 clubs · 88 named players (11-player squads, substitutes at half time) ·
  5 stadiums · 3 weathers (rain makes the ball skid, snow slows it) · 3 modes (Full Match, Penalty
  Shootout, Practice) · 114 commentary calls.

Football: passing (ground and lofted), pressing and tackling, stamina for sprinting and pressing,
goalkeepers that dive, throw-ins, corners, goal kicks, two halves with a change of ends, a crowd in
club colours that leans in near goal, leaps up for a goal and groans at a miss, and synthesized
sound (kicks, whistle, crowd).

Controls: WASD / arrows move · Shift sprint · mouse aims · left click passes to the team-mate you aim
at · right click or E lofts the ball to the cursor · hold Space to charge a shot, release to strike ·
without the ball Space tackles, Q calls a team-mate to press, Tab switches player · P pauses.

## Run it

```sh
node serve.ts            # then open http://localhost:8080 in desktop Chrome
node tools/capture.ts    # re-take the screenshots from the ?shot= scenes in shots.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
```

Source map (game/src): `match.js` rules and referee · `ai.js` computer players · `tactics.js` pass/shot
reads · `chain.js` the chain · `kicks.js` passes and shots · `ball.js` ball physics · `players.js`
movement and stamina · `penalties.js` shootout mode · `render-*.js`, `scene.js` drawing ·
`crowd.js`, `audio.js`, `effects.js`, `narrator.js`, `commentary.js` atmosphere · `shots.js` screenshot scenes.

---

<sub>Entered on [make.fun](https://make.fun/?ref=7vgp79bp&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
