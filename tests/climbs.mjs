// Plays climbs of every kind and keeps their moves, with a short sum of what
// each move left, in tests/climbs.json: worker/rules_test.go plays them again.
//   node tests/climbs.mjs
import { writeFileSync } from "node:fs";
import { act, moves, newRun, score, tower } from "../ui/rules/rules.js";
import { chanceOf, step } from "./players.mjs";

/* A number that differs where anything that matters does. */
export function sum(run) {
  const f = run.fight, foes = f?.foes.map((foe) => [foe.kind, foe.hp, foe.guard, foe.wound, foe.dim, foe.might, foe.thorns, foe.smoulder, foe.asleep, foe.counted, foe.loot, foe.hp > 0 ? foe.move : ""].join(",")) ?? [];
  const text = [run.at, run.floor, run.hp, run.most, run.coins, run.deck.join(","), run.keeps.join(","), run.vials.join(","), run.offer.join(","), run.given.join(","), run.event, run.choose, run.turns, run.shines, run.best, score(run), run.sparks.join(","), run.todo.length,
    run.shop ? [...run.shop.cards, ...run.shop.keeps, ...run.shop.vials].map((ware) => `${ware.name}${ware.cost}`).join(",") + run.shop.cut : "",
    f ? [f.turn, f.oil, f.guard, f.might, f.dim, f.sun, f.eye, f.halo, f.nextCards, f.nextOil, f.firm, f.surge, f.frail, f.lamp, f.moths, f.glass, f.twice, f.hurts, f.free.length, f.nexts.length, f.always.length, f.tolls.map((toll) => toll.in).join(","), f.ask ? `${f.ask.op}${f.ask.from}${f.ask.n}` : "", f.burnt.join(","), f.lights.map((light) => light.c).join(""), f.hand.join(","), f.draw.join(","), f.spent.join(","), ...foes].join(";") : ""].join("|");
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
  return h;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const kept = [], kinds = Object.keys(tower.climbs), heroes = Object.keys(tower.heroes), twists = Object.keys(tower.twists);
  for (let i = 0; i < 260; i++) {
    const climb = kinds[Math.min(i % 10, 5)], own = climb === "full" || climb === "tower", hero = own ? heroes[i % heroes.length] : "wick", night = own ? i * 8 % tower.nights.length : 0, free = climb === "full" && i % 4 === 0, turned = own && !free ? [twists[i % twists.length], ...(i % 3 ? [] : [twists[(i + 5) % twists.length], twists[(i + 9) % twists.length]])] : [];
    const run = newRun((i + 1) * 2654435761 >>> 0, { climb, hero, night, twists: turned, pick: free }), chance = chanceOf(i), made = [], sums = [sum(run)];
    // So that long climbs are seen to the top, some begin with more life than anyone has.
    if (climb === "tower" && i % 2) { run.hp = run.most = 900; sums[0] = sum(run); }
    // Half by players, half by whatever can be done, so that every corner is met.
    while (run.at !== "over" && made.length < 4000) {
      const able = moves(run), any = i % 3 === 0 && chance() < 0.7, wise = able.filter((move) => move !== "x" && move[0] !== "d"), move = any && wise.length ? wise[Math.floor(chance() * wise.length)] : step(run, i % 3 === 1 ? "ordinary" : "beginner", chance);
      if (!act(run, move)) throw new Error(`can't ${move} at ${run.at} in ${i}`);
      made.push(move); sums.push(sum(run));
    }
    kept.push({ seed: run.seed, climb, hero, night, twists: turned, free, long: climb === "tower" && i % 2 === 1, moves: made.join(" "), sums, score: score(run) });
  }
  writeFileSync(new URL("climbs.json", import.meta.url), `[\n${kept.map((each) => JSON.stringify(each)).join(",\n")}\n]\n`);
}
