// What each card of a hero is worth, measured: climbs by one who takes any
// card, and how much higher those with it came than those without.
//   node tests/worth.mjs <hero> [climbs] [climb] [night]
import { act, cards, face, newRun, nameOf, tower } from "../ui/rules/rules.js";
import { chanceOf, step } from "./players.mjs";
const [, , hero = "wick", count = "300", climb = "tower", night = "0"] = process.argv, seen = {}, all = [], turns = [];
for (let i = 0; i < Number(count); i++) {
  const run = newRun(5000 + i * 7919, { hero, climb, night: Number(night) }), chance = chanceOf(i + 77), drew = {}, used = {};
  while (run.at !== "over") for (const told of act(run, step(run, "drifter", chance))) { if (told.t === "draw") drew[nameOf(told.card)] = (drew[nameOf(told.card)] ?? 0) + 1; if (told.t === "play") used[nameOf(told.card)] = (used[nameOf(told.card)] ?? 0) + 1; }
  const got = run.won ? run.floor : run.floor - 1; all.push(got); turns.push(run.turns);
  for (const name of new Set(Object.keys(drew))) { const is = seen[name] ??= { with: [], drew: 0, used: 0 }; is.with.push(got); is.drew += drew[name]; is.used += used[name] ?? 0; }
}
const mean = (list) => list.reduce((sum, n) => sum + n, 0) / list.length, whole = mean(all);
console.log(`${hero}: ${count} climbs, came to floor ${whole.toFixed(1)} on average, ${mean(turns).toFixed(0)} turns`);
const rows = Object.keys(cards).filter((name) => cards[name].hero === hero || !cards[name].hero).map((name) => { const is = seen[name]; return { name, tier: cards[name].tier, c: face(name).c, n: is?.with.length ?? 0, lift: is ? mean(is.with) - whole : 0, used: is ? is.used / is.drew : 0 }; });
for (const row of rows.sort((a, b) => b.lift - a.lift)) console.log(row.name.padEnd(14), `tier ${row.tier} ${row.c}`, `in ${String(row.n).padStart(4)}`, `floors ${row.lift >= 0 ? "+" : ""}${row.lift.toFixed(1)}`.padEnd(14), `played ${(row.used * 100).toFixed(0)}% of draws`);
void tower;
