// A keepsake that does something to one card asks which, once the hand of the turn is there.
import assert from "node:assert/strict";
import { test } from "node:test";
import { act, can, moves, newRun, tower } from "../ui/rules/rules.js";

const asking = ([op, n]) => ((op === "burn" || op === "throw") && typeof n === "number") || op === "pick" || (op === "shape" && n !== "all");
const doesOf = (is) => is.does ?? (is.on ? [is] : []);

function fightWith(keep, turn) {
  const run = newRun(77, { climb: "full", hero: "wick", night: 0 }); run.hp = run.most = 900; run.keeps.push(keep);
  while (run.at !== "fight") act(run, moves(run).find((move) => move !== "x"));
  for (const foe of run.fight.foes) foe.hp = foe.most = 9000;
  const told = []; while (run.fight.turn < turn) { while (run.fight.ask) told.push(...act(run, "h0")); told.push(...act(run, "e")); }
  return { run, told };
}

test("a card to polish as the turn begins is chosen by hand", () => {
  const { run, told } = fightWith("polishingrag", 2), f = run.fight;
  assert.deepEqual({ ...f.ask }, { op: "shape", from: "hand", n: 1, to: "" }); assert.equal(told.at(-1).t, "ask"); assert.equal(f.hand.length, 5);
  assert.ok(!can(run, "e") && !can(run, "p0") && !can(run, "p0.0")); assert.ok(can(run, "h2"));
  const card = f.hand[2]; act(run, "h2"); assert.equal(f.hand[2], `${card}+`); assert.equal(f.ask, null); assert.equal(f.job, null); assert.ok(can(run, "e"));
});

test("a card to copy is chosen by hand, once a fight, and what comes with it is there", () => {
  const { run } = fightWith("mirrorshard", 2), f = run.fight;
  assert.equal(f.ask.op, "pick"); assert.equal(f.free.length, 1);
  const card = f.hand[3]; act(run, "h3"); assert.equal(f.hand.length, 6); assert.equal(f.hand.at(-1), card); assert.equal(f.ask, null);
  act(run, "e"); assert.equal(f.ask, null);
});

test("two that ask in one turn ask one after the other, and nobody is said to have drunk", () => {
  const { run } = fightWith("polishingrag", 1), f = run.fight; run.keeps.push("mirrorshard");
  act(run, "e"); assert.equal(f.ask.op, "shape"); act(run, "h0"); assert.equal(f.ask.op, "pick");
  const told = act(run, "h0"); assert.equal(f.ask, null); assert.ok(!told.some((each) => each.t === "fired"));
});

test("nothing that needs a choice is done where nobody can be asked", () => {
  for (const [name, is] of [...Object.entries(tower.keeps), ...Object.entries(tower.twists)]) for (const each of doesOf(is)) {
    const inside = (does) => does.flatMap((step) => step[0] === "if" ? inside([...step[2], ...(step[3] ?? [])]) : [step]);
    if (["take", "floor", "rest", "shop", "event", "chest", "polish", "card", "boss"].includes(each.on)) continue;
    if (inside(each.do).some(asking)) assert.ok(["turn", "fight"].includes(each.on), name);
  }
});
