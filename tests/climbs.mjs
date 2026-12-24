// Plays climbs of every kind and keeps their moves, with a short sum of what
// each move left, in tests/climbs.json: worker/rules_test.go plays them again.
//   node tests/climbs.mjs
import { writeFileSync } from "node:fs";
import { act, moves, newRun, score, tower } from "../ui/rules/rules.js";
import { chanceOf, step } from "./players.mjs";

/* A number that differs where anything that matters does. */
export function sum(run) {
  const f = run.fight, foes = f?.foes.map((foe) => [foe.kind, foe.hp, foe.guard, foe.wound, foe.dim, foe.might, foe.thorns, foe.hp > 0 ? foe.move : ""].join(",")) ?? [];
  const text = [run.at, run.floor, run.hp, run.most, run.coins, run.deck.join(","), run.keeps.join(","), run.vials.join(","), run.offer.join(","), run.given.join(","), run.event, run.choose, run.turns, run.shines, run.best, score(run),
    run.shop ? [...run.shop.cards, ...run.shop.keeps, ...run.shop.vials].map((ware) => `${ware.name}${ware.cost}`).join(",") + run.shop.cut : "",
    f ? [f.turn, f.oil, f.guard, f.might, f.dim, f.sun, f.eye, f.halo, f.nextCards, f.nextOil, f.lights.map((light) => light.c).join(""), f.hand.join(","), f.draw.join(","), f.spent.join(","), ...foes].join(";") : ""].join("|");
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const kept = [], kinds = Object.keys(tower.climbs);
  for (let i = 0; i < 150; i++) {
    const climb = kinds[Math.min(i % 9, 4)], night = climb === "full" ? i % 4 : 0, free = climb === "full" && i % 2 === 0, twist = climb === "full" && !free ? tower.twists[i % 8] : "";
    const run = newRun((i + 1) * 2654435761 >>> 0, { climb, night, twist, pick: free }), chance = chanceOf(i), made = [], sums = [sum(run)];
    // Half by players, half by whatever can be done, so that every corner is met.
    while (run.at !== "over") {
      const able = moves(run), move = i % 3 === 0 && chance() < 0.7 ? able[Math.floor(chance() * able.length)] : step(run, i % 3 === 1 ? "ordinary" : "beginner", chance);
      act(run, move); made.push(move); sums.push(sum(run));
    }
    kept.push({ seed: run.seed, climb, night, twist, free, moves: made.join(" "), sums, score: score(run) });
  }
  writeFileSync(new URL("climbs.json", import.meta.url), `[\n${kept.map((each) => JSON.stringify(each)).join(",\n")}\n]\n`);
}
