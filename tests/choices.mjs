// What each card and keepsake that is offered is worth: whoever is offered some takes any
// of them, or none, and those who took one are set beside those who saw it and left it.
//   node tests/choices.mjs <hero> [climbs] [first] [night] [who fights]
import { act, moves, nameOf, newRun, tower } from "../ui/rules/rules.js";
import { chanceOf, step } from "./players.mjs";
const [hero = "wick", count = "200", first = "0", night = "0", who = "ordinary"] = process.argv.slice(2), seen = {}; let won = 0, floors = 0;
for (let i = Number(first); i < Number(first) + Number(count); i++) {
  const run = newRun(31000 + i * 7919, { hero, climb: "tower", night: Number(night) }), chance = chanceOf(i * 31 + 5), asked = [];
  while (run.at !== "over") {
    const all = run.at === "cards" ? run.offer : run.at === "keep" ? run.given : null; let move = null;
    if (all?.length > 0) {
      const sort = run.at === "cards" ? "c" : "k", can = moves(run).filter((one) => one === sort || (one[0] === sort && all[+one.slice(1)] !== undefined));
      // A lone keepsake is left as often as it is taken.
      if (can.length > 0) { move = sort === "k" && all.length === 1 && can.includes("k") ? (chance() < .5 ? "k" : "k0") : can[Math.floor(chance() * can.length)]; all.forEach((name, n) => asked.push([sort + nameOf(name), move === `${sort}${n}`, run.floor])); }
    }
    act(run, move ?? step(run, who, chance));
  }
  won += run.won; floors += run.floor;
  for (const [name, took, at] of asked) { const is = seen[name] ??= { took: [0, 0, 0], left: [0, 0, 0] }, to = took ? is.took : is.left; to[0]++; to[1] += run.won; to[2] += run.floor - at; }
}
console.log(JSON.stringify({ hero, night: Number(night), who, n: Number(count), won, floors, seen }));
void tower;
