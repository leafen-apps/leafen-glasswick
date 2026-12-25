import test from "node:test"; import assert from "node:assert/strict";
import { hints, openHints } from "../ui/hints.js"; import { act, newRun, tower } from "../ui/rules/rules.js"; import { chanceOf, step } from "./players.mjs";

// Goes up a tower till a foe of that kind stands there.
const until = (climb, kind) => { for (let seed = 1; seed < 400; seed++) { const run = newRun(seed, { climb, hero: "wick", night: 0 }), chance = chanceOf(seed); while (run.at !== "over" && !(run.at === "fight" && run.fight.foes[0].kind === kind)) act(run, step(run, "able", chance)); if (run.at === "fight") return run; } throw new Error(`${kind} was not met`); };

test("what a foe of its own nature asks for is told once, as it stands there", () => {
  const own = ["eats", "idle", "hide"], met = new Set(hints.map((each) => each.key).filter((key) => !own.includes(key)));
  for (const [climb, kind, key, word, n] of [["second", "firemoth", "eats", "trait.flameeater", 7], ["third", "youngstoker", "idle", "trait.idle", 3], ["third", "youngbox", "hide", "trait.hide", 22]]) {
    const run = until(climb, kind), teller = openHints({ met, keep() {} });
    assert.equal(teller.follow(run, []), key); const [said, more] = hints.find((each) => each.key === key).say(run); assert.equal(said, word); assert.equal(more.n, n);
    teller.follow(run, [{ t: "end" }]); assert.ok(met.has(key));
  }
  assert.ok(tower.foes.firemoth.flameeater.r > 0);
});
