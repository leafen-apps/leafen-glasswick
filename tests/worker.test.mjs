// What the built worker keeps and what it refuses:  node --test tests/worker.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { act, newRun, score, tower } from "../ui/rules/rules.js";
import { openHost } from "./host.mjs";
import { chanceOf, step } from "./players.mjs";

const people = { dana: "Dana", minho: "Minho", ayla: "Ayla" };
/* Plays to the end, or till enough moves are made. */
function play(seed, { climb = "full", night = 0, twist = "", free = climb === "full" && !twist, who = "ordinary", most = 9999 } = {}) {
  const run = newRun(seed, { climb, night, twist, pick: free }), chance = chanceOf(seed), made = [];
  while (run.at !== "over" && made.length < most) { const move = step(run, who, chance); act(run, move); made.push(move); }
  return { run, moves: made };
}
async function host() {
  const is = await openHost({ people });
  const ask = async (action, input, person = "dana") => { const answer = await is.run(action, input, person); assert.ok(answer.ok, answer.message); return answer.output; };
  const open = async (person) => { const now = await ask("open", {}, person); return { now, save: (more) => ask("save", { screen: now.screen, slot: "run", climb: "full", night: 0, from: 0, moves: [], ...more }, person) }; };
  return { ...is, ask, open };
}

test("a climb is kept move by move and goes on where it was", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets, { moves } = play(one.seed);
  assert.equal(now.tickets.length, 5);
  assert.deepEqual(await save({ ticket: one.ticket, moves: moves.slice(0, 6) }), { kept: true, made: 6 });
  assert.deepEqual(await save({ ticket: one.ticket, from: 6, moves: moves.slice(6, 10) }), { kept: true, made: 10 });
  // Sent twice, as when only the answer was lost: kept once.
  assert.deepEqual(await save({ ticket: one.ticket, from: 6, moves: moves.slice(6, 12) }), { kept: true, made: 12 });
  const again = await h.open("dana");
  assert.equal(again.now.plays.run.moves, moves.slice(0, 12).join(" "));
  assert.equal(again.now.plays.run.seed, one.seed);
});

test("a move that can't be made is refused, and nothing of it is kept", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets, { moves } = play(one.seed);
  await save({ ticket: one.ticket, moves: moves.slice(0, 4) });
  for (const wrong of [["p99"], ["zz"], [""], ["c7"], ["p-1"], ["p0.9"], ["e", "n"], ["aaaaaaaaaaaaaaaaaaaa"]]) assert.equal((await save({ ticket: one.ticket, from: 4, moves: wrong })).kept, false, wrong.join());
  assert.equal((await save({ ticket: one.ticket, from: 9, moves: moves.slice(9, 10) })).why, "moves", "with a gap before it");
  assert.equal((await save({ ticket: one.ticket, from: 0, moves: ["x"] })).why, "moves", "another past");
  assert.equal((await save({ ticket: one.ticket, from: 4, moves: Array(1600).fill("e") })).why, "moves");
  assert.equal((await h.ask("look", { screen: now.screen })).standing.plays.run.moves, moves.slice(0, 4).join(" "));
});

test("a score is the worker's own, counts once, and is ranked", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one, two] = now.tickets, { run, moves } = play(one.seed, { who: "expert" });
  const end = await save({ ticket: one.ticket, moves, score: 999999 });
  assert.equal(end.standing.records.best, score(run));
  assert.deepEqual(end.standing.records.week.first, [{ place: 1, name: "Dana", score: score(run), mine: true }]);
  const twice = await save({ ticket: one.ticket, moves });
  assert.equal(twice.kept, true); assert.equal(twice.standing.records.runs, 1);
  assert.equal((await save({ ticket: "made-up", moves: ["z0"] })).why, "ticket");
  const other = await h.open("minho");
  assert.equal((await other.save({ ticket: two.ticket, moves: ["z0"] })).why, "ticket", "another person's");
  assert.equal(other.now.records.week.first[0].name, "Dana");
  assert.equal(JSON.stringify(other.now).includes("dana"), false, "nobody's ID is told");
});

test("a name can be left out of the rankings, and put back", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets;
  await save({ ticket: one.ticket, moves: play(one.seed, { who: "expert" }).moves });
  assert.equal((await h.ask("name", { out: true })).records.nameless, true);
  assert.equal((await h.open("minho")).now.records.week.first[0].name, "");
  await h.ask("name", { out: false });
  assert.equal((await h.open("minho")).now.records.week.first[0].name, "Dana");
});

test("the day's tower is the same for all, and climbed once", async () => {
  const h = await host(), dana = await h.open("dana"), minho = await h.open("minho"), { day } = dana.now;
  assert.deepEqual([day.seed, day.twist], [minho.now.day.seed, minho.now.day.twist]);
  assert.ok(tower.twists.includes(day.twist));
  const { run, moves } = play(day.seed, { twist: day.twist, who: "expert" }), ticket = `day-${day.day}`;
  assert.equal((await dana.save({ slot: "day", ticket: "day-2020-01-01", moves })).why, "day");
  assert.equal((await dana.save({ slot: "day", ticket, moves: moves.slice(0, 5) })).kept, true);
  const mid = await h.open("dana"); assert.equal(mid.now.plays.day.moves, moves.slice(0, 5).join(" "));
  const end = await mid.save({ slot: "day", ticket, from: 5, moves: moves.slice(5) });
  assert.equal(end.standing.day.done, true); assert.equal(end.standing.day.score, score(run));
  // Begun again it is only told that it has ended, and what it came to stays.
  assert.equal((await mid.save({ slot: "day", ticket, moves: moves.slice(0, 5) })).standing.day.score, score(run));
  assert.equal((await h.ask("look", { screen: mid.now.screen })).standing.plays.day, null);
  assert.equal(end.standing.records.week.first.length, 0, "it isn't in the week's ranking");
  if (score(run) > 0) assert.equal((await h.open("minho")).now.day.board.first[0].score, score(run));
});

test("where two screens are open, the later goes on", async () => {
  const h = await host(), first = await h.open("dana"), [one] = first.now.tickets, { moves } = play(one.seed);
  await first.save({ ticket: one.ticket, moves: moves.slice(0, 3) });
  const later = await h.open("dana");
  assert.deepEqual(await first.save({ ticket: one.ticket, from: 3, moves: moves.slice(3, 4) }), { kept: false, why: "elsewhere", made: 0 });
  assert.equal((await h.ask("look", { screen: first.now.screen })).elsewhere, true);
  assert.equal((await later.save({ ticket: one.ticket, from: 3, moves: moves.slice(3, 4) })).kept, true);
});

test("learning climbs open what comes next, and are in no ranking", async () => {
  const h = await host(), { now, save } = await h.open("dana");
  let ticket = 0;
  for (const [at, climb] of ["first", "second", "third", "fourth"].entries()) {
    let end = null;
    for (; ticket < 5 && !end; ticket++) { const one = now.tickets[ticket], { run, moves } = play(one.seed, { climb, who: "expert" }); const is = await save({ ticket: one.ticket, climb, moves }); if (run.won || climb === "fourth") end = is; }
    assert.equal(end.standing.learned, at + 1);
    assert.deepEqual([end.standing.records.runs, end.standing.records.week.first.length], [0, 0]);
  }
});

test("what was told stays told, and one who knows can skip", async () => {
  const h = await host(); await h.open("dana");
  await h.ask("learned", { met: ["drag", "guard", "drag", "<b>", "x".repeat(40)] });
  assert.deepEqual((await h.open("dana")).now.met, ["drag", "guard"]);
  await h.ask("learned", { met: [], all: true });
  assert.equal((await h.open("dana")).now.learned, 4);
});

test("clearing takes away the results and the climbs, and only one's own", async () => {
  const h = await host();
  for (const who of ["dana", "minho"]) { const { now, save } = await h.open(who); await save({ ticket: now.tickets[0].ticket, moves: play(now.tickets[0].seed, { who: "expert" }).moves }); await save({ ticket: now.tickets[1].ticket, moves: ["z0"] }); }
  const after = await h.ask("clear", {});
  assert.deepEqual([after.records.best, after.records.runs, after.plays.run, after.records.last.length], [0, 0, null, 0]);
  assert.deepEqual(after.records.week.first.map((each) => each.name), ["Minho"]);
});

test("a climb of older rules ends as it stood", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets, { moves } = play(one.seed, { who: "expert", most: 60 });
  await save({ ticket: one.ticket, moves });
  h.data.exec("UPDATE climbs SET rules = 0");
  const after = (await h.open("dana")).now;
  assert.ok(after.changed); assert.equal(after.plays.run, null); assert.equal(after.records.runs, 1);
});

test("nobody without an account is kept anything of", async () => {
  const h = await host();
  assert.equal((await h.run("open", {}, null)).ok, false);
  assert.equal((await h.run("save", "no", "dana")).ok, false);
});
