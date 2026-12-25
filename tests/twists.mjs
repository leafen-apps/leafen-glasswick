// How each twist of the day's tower changes it:  node tests/twists.mjs [who] [climbs]
import { score, tower } from "../ui/rules/rules.js";
import { climb } from "./players.mjs";
const [who = "ordinary", count = "60", night = "0"] = process.argv.slice(2);
for (const twist of ["", ...Object.keys(tower.twists)]) {
  const all = Array.from({ length: Number(count) }, (_, i) => climb(300 + i * 7919, who, { twists: twist ? [twist] : [], night: Number(night) }));
  console.log((twist || "none").padEnd(7), who, `night ${night}`, `won ${Math.round(100 * all.filter((run) => run.won).length / all.length)}%`, `floors ${all.map((run) => run.won ? 10 : run.floor - 1).sort((a, b) => a - b)[Math.floor(all.length / 10)]}+`, `score ${all.map(score).sort((a, b) => a - b)[all.length >> 1]}`);
}
