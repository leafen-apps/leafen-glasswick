// The day's tower is kept wherever it is played, though the server's clock is on another day:  node --test tests/day.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { act, newRun, score } from "../ui/rules/rules.js";
import { openHost } from "./host.mjs";
import { chanceOf, step } from "./players.mjs";

const long = 86400000, noon = Math.floor(Date.now() / long) * long + long / 2, dayAt = (time) => new Date(time).toISOString().slice(0, 10);
/* A server whose clock stands where it is put, and a person whose device says what day it is. */
async function there() {
  const clock = { at: noon }, h = await openHost({ people: { dana: "Dana", minho: "Minho" }, later: () => clock.at - Date.now() });
  const ask = async (action, input, person = "dana") => { const is = await h.run(action, input, person); assert.ok(is.ok, is.message); return is.output; };
  return { clock, ask, data: h.data };
}
function played(day) {
  const run = newRun(day.seed, { climb: day.climb, hero: day.hero, night: day.night, twists: day.twists, pick: false }), chance = chanceOf(day.seed), moves = [];
  while (run.at !== "over") { const move = step(run, "ordinary", chance); act(run, move); moves.push(move); }
  return { run, moves };
}
const begun = (now, today, moves, from = 0) => ({ screen: now.screen, slot: "day", ticket: `day-${now.day.day}`, from, moves, today });
const whole = (h) => h.data.prepare("SELECT day, score, done FROM dailies WHERE person = 'dana'").all().map((row) => ({ ...row }));

for (const [name, off] of [["a day ahead of the server", 1], ["a day behind the server", -1], ["on the server's day", 0]]) test(`a device ${name} climbs its own day's tower, and it is kept`, async () => {
  const h = await there(), today = dayAt(noon + off * long), now = await h.ask("open", { today }); assert.equal(now.day.day, today);
  const { run, moves } = played(now.day), end = await h.ask("save", begun(now, today, moves));
  assert.equal(end.kept, true, end.why); assert.equal(end.standing.day.day, today); assert.equal(end.standing.day.done, true); assert.equal(end.standing.day.score, score(run));
  assert.deepEqual(whole(h), [{ day: today, score: score(run), done: 1 }]);
  assert.ok(end.standing.day.days.at(-1) >= 0, "it is the last of the seven");
  assert.equal(end.standing.day.board.first.length, score(run) > 0 ? 1 : 0);
  // Who is there on the same day has the same tower.
  const other = await h.ask("open", { today }, "minho"); assert.equal(other.day.seed, now.day.seed);
});

test("a clock that is further off is not believed", async () => {
  const h = await there();
  for (const today of [dayAt(noon + 2 * long), dayAt(noon - 2 * long), "2020-01-01", "9999-99-99", "", "x"]) assert.equal((await h.ask("open", { today })).day.day, dayAt(noon), today);
  assert.equal((await h.ask("open", {})).day.day, dayAt(noon), "and one that says nothing has the server's");
});

test("one begun before midnight goes on after it, and counts for its own day", async () => {
  const h = await there(), today = dayAt(noon), now = await h.ask("open", { today }), { run, moves } = played(now.day);
  assert.equal((await h.ask("save", begun(now, today, moves.slice(0, 5)))).kept, true);
  h.clock.at += long; const next = dayAt(noon + long), end = await h.ask("save", begun(now, next, moves.slice(5), 5));
  assert.equal(end.kept, true, end.why); assert.deepEqual(whole(h), [{ day: today, score: score(run), done: 1 }]);
  assert.equal(end.standing.day.day, next); assert.equal(end.standing.day.done, false, "the new day's is still to climb"); assert.notEqual(end.standing.day.climb, "");
});

test("a screen left open past midnight, and one whose first moves come days later, are kept", async () => {
  for (const days of [1, 3]) {
    const h = await there(), now = await h.ask("open", { today: dayAt(noon) }), { run, moves } = played(now.day);
    h.clock.at += days * long; const end = await h.ask("save", begun(now, dayAt(noon + days * long), moves));
    assert.equal(end.kept, true, `${days}: ${end.why}`); assert.deepEqual(whole(h), [{ day: dayAt(noon), score: score(run), done: 1 }]);
  }
});

test("a day isn't climbed twice, nor one that is still to come or long gone", async () => {
  const h = await there(), today = dayAt(noon), now = await h.ask("open", { today }), { moves } = played(now.day);
  await h.ask("save", begun(now, today, ["x"])); const twice = await h.ask("save", begun(now, today, moves)); assert.equal(twice.over, true); assert.equal(whole(h).length, 1);
  for (const off of [2, -9]) assert.equal((await h.ask("save", { ...begun(now, today, moves), ticket: `day-${dayAt(noon + off * long)}` })).why, "day");
});

test("seven days in a row are seven, and are told as the seventh ends", async () => {
  const h = await there(), told = [];
  for (let day = 0; day < 7; day++) { h.clock.at = noon + day * long; const today = dayAt(h.clock.at + long), now = await h.ask("open", { today }), end = await h.ask("save", begun(now, today, played(now.day).moves)); assert.equal(end.kept, true); told.push((end.deeds ?? []).includes("days-7")); }
  assert.deepEqual(told, [false, false, false, false, false, false, true]);
});
