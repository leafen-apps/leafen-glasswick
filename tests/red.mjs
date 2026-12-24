// Is there one way that always wins? One who only ever burns red, beside those who weigh what comes:
//   node tests/red.mjs [climb] [night] [climbs]
import { act, face, moves, newRun, tower } from "../ui/rules/rules.js";
import { chanceOf, players, step } from "./players.mjs";
const [climb = "third", night = "0", count = "200", names = "redonly,ordinary,expert"] = process.argv.slice(2);
const colorOf = (run, move) => face(run.fight.hand[+move[1]]).c;
players.redonly = { ...players.red,
  fight(run) {   // red on the weakest, then what is free; blue only where nothing red is left and a blow would kill
    const able = moves(run).filter((move) => move[0] === "p"), red = able.filter((move) => colorOf(run, move) === "r"), free = able.filter((move) => face(run.fight.hand[+move[1]]).cost === 0);
    const weakest = (list) => list.sort((a, b) => (run.fight.foes[+a.split(".")[1]]?.hp ?? 0) - (run.fight.foes[+b.split(".")[1]]?.hp ?? 0) || face(run.fight.hand[+b[1]]).cost - face(run.fight.hand[+a[1]]).cost)[0];
    return red.length ? weakest(red) : free.length ? free[0] : "e";
  } };
for (const who of names.split(",")) {
  const lows = [], lost = []; let won = 0, risen = 0, turns = 0, fights = 0;
  for (let i = 0; i < Number(count); i++) {
    const run = newRun(1000 + i * 7919, { climb, night: Number(night) }), chance = chanceOf(i + 5); let low = 1;
    for (let j = 0; j < 900 && run.at !== "over"; j++) { const was = run.fight, turn = was?.turn; act(run, step(run, who, chance)); low = Math.min(low, run.hp / run.most); if (was && run.at !== "fight") { turns += turn; fights++; } }
    if (run.won) won++; else lost.push(run.floor); lows.push(low); risen += run.risen > 0;
  }
  lows.sort((a, b) => a - b);
  console.log(climb, `night ${night}`, who.padEnd(9), `won ${Math.round(won / count * 100)}%`, `rekindled ${Math.round(risen / count * 100)}%`, `lowest ${[.1, .5, .9].map((p) => Math.round(lows[Math.floor((count - 1) * p)] * 100)).join("/")}%`, `turns a fight ${(turns / fights).toFixed(1)}`);
}
void tower;
