// What the built worker keeps and what it refuses:  node --test tests/worker.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { act, climbedOf, newRun, score, tower } from "../ui/rules/rules.js";
import { openHost, steps } from "./host.mjs";
import { chanceOf, step } from "./players.mjs";

const people = { dana: "Dana", minho: "Minho", ayla: "Ayla" };
/* Plays to the end, or till enough moves are made. */
function play(seed, { climb = "full", hero = "wick", night = 0, twists = [], free = ["full", "tower"].includes(climb) && twists.length === 0, who = "ordinary", most = 9999 } = {}) {
  const run = newRun(seed, { climb, hero, night, twists, pick: free }), chance = chanceOf(seed), made = [];
  while (run.at !== "over" && made.length < most) { const move = step(run, who, chance); act(run, move); made.push(move); }
  return { run, moves: made };
}
async function host(before) {
  const is = await openHost({ people, before });
  const ask = async (action, input, person = "dana") => { const answer = await is.run(action, input, person); assert.ok(answer.ok, answer.message); return answer.output; };
  const open = async (person) => { const now = await ask("open", {}, person); return { now, save: (more) => ask("save", { screen: now.screen, slot: "run", climb: "full", night: 0, from: 0, moves: [], ...more }, person) }; };
  return { ...is, ask, open };
}

test("a climb is kept move by move and goes on where it was", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets, { moves } = play(one.seed);
  // The seed is any: what is done by luck in the first fight is told beside.
  const plain = ({ deeds, ...rest }) => rest;
  assert.equal(now.tickets.length, 5);
  assert.deepEqual(plain(await save({ ticket: one.ticket, moves: moves.slice(0, 6) })), { kept: true, made: 6 });
  assert.deepEqual(plain(await save({ ticket: one.ticket, from: 6, moves: moves.slice(6, 10) })), { kept: true, made: 10 });
  // Sent twice, as when only the answer was lost: kept once.
  assert.deepEqual(plain(await save({ ticket: one.ticket, from: 6, moves: moves.slice(6, 12) })), { kept: true, made: 12 });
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
  assert.equal((await save({ ticket: one.ticket, from: 4, moves: Array(6100).fill("e") })).why, "moves");
  assert.equal((await h.ask("look", { screen: now.screen })).standing.plays.run.moves, moves.slice(0, 4).join(" "));
});

test("a score is the worker's own, counts once, and is ranked", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one, two] = now.tickets, { run, moves } = play(one.seed, { who: "expert" });
  const end = await save({ ticket: one.ticket, moves, score: 999999 });
  assert.equal(end.standing.records.climbs.full.best, score(run));
  assert.deepEqual(end.standing.records.climbs.full.week.first, [{ place: 1, name: "Dana", score: score(run), mine: true }]);
  const twice = await save({ ticket: one.ticket, moves });
  assert.equal(twice.kept, true); assert.equal(twice.standing.records.runs, 1);
  assert.equal((await save({ ticket: "made-up", moves: ["z0"] })).why, "ticket");
  const other = await h.open("minho");
  assert.equal((await other.save({ ticket: two.ticket, moves: ["z0"] })).why, "ticket", "another person's");
  assert.equal(other.now.records.climbs.full.week.first[0].name, "Dana");
  assert.equal(JSON.stringify(other.now).includes("dana"), false, "nobody's ID is told");
});

test("a name can be left out of the rankings, and put back", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets;
  await save({ ticket: one.ticket, moves: play(one.seed, { who: "expert" }).moves });
  assert.equal((await h.ask("name", { out: true })).records.nameless, true);
  assert.equal((await h.open("minho")).now.records.climbs.full.week.first[0].name, "");
  await h.ask("name", { out: false });
  assert.equal((await h.open("minho")).now.records.climbs.full.week.first[0].name, "Dana");
});

test("the day's tower is the same for all, and climbed once", async () => {
  const h = await host(), dana = await h.open("dana"), minho = await h.open("minho"), { day } = dana.now;
  const same = ({ seed, climb, hero, night, twists }) => ({ seed, climb, hero, night, twists });
  assert.deepEqual(same(day), same(minho.now.day));
  assert.deepEqual([day.climb, day.night, new Set(day.twists).size], ["tower", 0, 3]);
  assert.ok(day.twists.every((twist) => tower.twists[twist]) && tower.heroes[day.hero]);
  const { run, moves } = play(day.seed, day), ticket = `day-${day.day}`;
  assert.equal((await dana.save({ slot: "day", ticket: "day-2020-01-01", moves })).why, "day");
  assert.equal((await dana.save({ slot: "day", ticket, moves: moves.slice(0, 5) })).kept, true);
  const mid = await h.open("dana"); assert.equal(mid.now.plays.day.moves, moves.slice(0, 5).join(" "));
  const end = await mid.save({ slot: "day", ticket, from: 5, moves: moves.slice(5) });
  assert.equal(end.standing.day.done, true); assert.equal(end.standing.day.score, score(run)); assert.equal(end.standing.day.best, score(run));
  // Begun again it is only told that it has ended, and what it came to stays.
  assert.equal((await mid.save({ slot: "day", ticket, moves: moves.slice(0, 5) })).standing.day.score, score(run));
  assert.equal((await h.ask("look", { screen: mid.now.screen })).standing.plays.day, null);
  for (const { best, week } of [end.standing.records, ...Object.values(end.standing.records.climbs)]) assert.deepEqual([best, week.first.length], [0, 0], "it is in no other ranking");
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
    assert.deepEqual([end.standing.records.runs, end.standing.records.climbs.full.week.first.length], [0, 0]);
    // They have no top to have reached, and so give no deed that asks for one.
    assert.deepEqual((await h.ask("book", {})).deeds.filter((name) => tower.deeds[name].when === "top"), []);
  }
  // But the book tells of them and of who was met there.
  const book = await h.ask("book", {});
  assert.ok(["first", "second", "third", "fourth"].every((climb) => book.past.some((past) => past.climb === climb))); assert.ok(book.found.includes("sleeper"));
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
  assert.deepEqual([after.records.climbs.full.best, after.records.runs, after.plays.run, after.records.last.length], [0, 0, null, 0]);
  assert.deepEqual(after.records.climbs.full.week.first.map((each) => each.name), ["Minho"]);
});

test("a climb of older rules ends as it stood", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets, { moves } = play(one.seed, { who: "expert", most: 60 });
  await save({ ticket: one.ticket, moves });
  h.data.exec("UPDATE climbs SET rules = 0");
  const after = (await h.open("dana")).now;
  assert.equal(after.changed.length, 1); assert.equal(after.plays.run, null); assert.equal(after.records.runs, 1);
});

test("another version's climb isn't played on, nor is it broken", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one, two] = now.tickets, { moves } = play(one.seed);
  await save({ ticket: one.ticket, moves: moves.slice(0, 5) });
  await save({ slot: "own", ticket: two.ticket, moves: play(two.seed, { free: false, most: 5 }).moves });
  h.data.exec("UPDATE climbs SET rules = 1");
  assert.deepEqual(await save({ ticket: one.ticket, from: 5, moves: moves.slice(5, 6) }), { kept: false, why: "rules", made: 0 });
  const after = (await h.open("dana")).now;
  assert.deepEqual([after.plays.run, after.plays.own, after.records.runs], [null, null, 1]);
});

test("a climb that can't be played again can be given up, and is in nobody's way", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets, { moves } = play(one.seed);
  await save({ ticket: one.ticket, moves: moves.slice(0, 5) });
  h.data.exec("UPDATE climbs SET moves = 'p0 p0 p0', mark = '', marked = 0");
  assert.equal((await save({ ticket: one.ticket, from: 3, moves: ["e"] })).kept, false);
  const end = await save({ ticket: one.ticket, from: 3, moves: ["x"] });
  assert.deepEqual([end.kept, end.over, end.standing.plays.run], [true, true, null]);
});

test("a floor whose fight is won counts, though one leaves before going on", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets, whole = play(one.seed).moves, run = newRun(one.seed, { climb: "full", pick: true }), moves = [];
  for (const move of whole) { if (run.floor === 1 && run.at !== "fight" && run.at !== "map") break; act(run, move); moves.push(move); }
  assert.deepEqual([run.floor, run.at === "over"], [1, false]);
  act(run, "x"); moves.push("x");
  const { records } = (await save({ ticket: one.ticket, moves })).standing;
  assert.deepEqual([climbedOf(run), records.together, records.last[0].score], [1, 1, score(run)]);
});

test("the whole tower is ranked apart from the short one, with any hero and on any night", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one, two] = now.tickets, hero = Object.keys(tower.heroes).at(-1);
  const short = play(one.seed), long = play(two.seed, { climb: "tower", hero, night: 3 });
  await save({ ticket: one.ticket, moves: short.moves });
  assert.equal((await save({ ticket: two.ticket, climb: "tower", hero: "nobody", moves: long.moves })).why, "moves");
  assert.equal((await save({ ticket: two.ticket, climb: "tower", hero, night: 99, moves: long.moves })).why, "moves");
  const { records } = (await save({ ticket: two.ticket, climb: "tower", hero, night: 3, twists: "gift", seed: 5, moves: long.moves })).standing;
  assert.deepEqual([records.best, records.climbs.tower.best, records.climbs.full.best], [score(long.run), score(long.run), score(short.run)]);
  assert.deepEqual([records.week.mine?.score, records.climbs.full.week.mine?.score], [score(long.run), score(short.run)].map((n) => n || undefined));
  assert.deepEqual(records.last.map((each) => [each.climb, each.hero]), [["tower", hero], ["full", "wick"]]);
  assert.equal(records.together, [short.run, long.run].reduce((sum, run) => sum + (score(run) ? run.won ? run.floor : run.floor - 1 : 0), 0));
});

test("wins are counted for each hero, with the highest night of them", async () => {
  const h = await host(), { save, now } = await h.open("dana"), wins = [];
  let ticket = 0;
  for (let i = 0; i < 5 && wins.length < 2; i++) { const one = now.tickets[ticket++], { run, moves } = play(one.seed, { night: i ? 1 : 0, who: "expert" }); if (run.won) wins.push(run.night); await save({ ticket: one.ticket, night: run.night, moves }); }
  const { records } = (await h.open("dana")).now;
  assert.deepEqual([records.wins, records.heroes.wick], [wins.length, { wins: wins.length, night: Math.max(0, ...wins) }]);
});

test("one's own way is kept and goes on, and counts nowhere", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one, two, three] = now.tickets, twists = Object.keys(tower.twists).slice(1, 5), hero = Object.keys(tower.heroes).at(-1);
  const own = { slot: "own", climb: "tower", hero, night: 2, twists: twists.join(",") }, { moves, run } = play(12345, { ...own, twists, free: false });
  for (const wrong of [{ climb: "first" }, { climb: "" }, { twists: "gift,gift" }, { twists: "nothing" }, { seed: -1 }, { seed: 4294967296 }, { hero: "nobody" }, { night: -1 }]) assert.equal((await save({ ...own, ticket: one.ticket, seed: 12345, moves: [], ...wrong })).why, "moves", JSON.stringify(wrong));
  assert.deepEqual(await save({ ...own, ticket: one.ticket, seed: 12345, moves: moves.slice(0, 9) }), { kept: true, made: 9 });
  const again = await h.open("dana"), { slot, ...is } = own;
  assert.deepEqual(again.now.plays.own, { ...is, ticket: one.ticket, seed: 12345, free: false, day: "", moves: moves.slice(0, 9).join(" ") });
  const end = await again.save({ ...own, ticket: one.ticket, seed: 12345, from: 9, moves: moves.slice(9) });
  assert.equal(run.at, "over");
  assert.deepEqual([end.kept, end.standing.plays.own, end.standing.records.runs, end.standing.records.best, end.standing.records.together, end.standing.records.last, end.standing.records.heroes], [true, null, 0, 0, 0, [], {}]);
  assert.equal(h.data.prepare("SELECT (SELECT count(*) FROM results) + (SELECT count(*) FROM bests) + (SELECT count(*) FROM weekly) AS n").get().n, 0);
  // Its end sent again, as when only the answer was lost.
  assert.equal((await again.save({ ...own, ticket: one.ticket, seed: 12345, moves })).kept, true);
  // Another may be begun in place of one not ended, with the ticket's seed where none is given.
  await again.save({ ...own, ticket: two.ticket, moves: play(two.seed, { ...own, twists, free: false, most: 4 }).moves });
  assert.equal((await again.save({ ...own, climb: "full", ticket: three.ticket, instead: `${two.ticket}:4:`, seed: 7, moves: play(7, { ...own, climb: "full", twists, free: false, most: 4 }).moves })).kept, true);
  assert.deepEqual([(await h.open("dana")).now.plays.own.seed], [7]);
  assert.equal((await again.save({ ...own, ticket: "made-up", seed: 7, moves: [] })).why, "elsewhere");
});

/* One who can't fall has a climb as long as there are. */
function longest(seed) {
  const run = newRun(seed, { climb: "tower", twists: [] }), chance = chanceOf(seed), made = [];
  while (run.at !== "over" && made.length < 6000) { const move = step(run, "beginner", chance); act(run, move); made.push(move); }
  return { run, moves: made };
}
test("what was begun without a line on one screen takes nothing from what another is on", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one, two, three, four] = now.tickets, own = { slot: "own", climb: "tower", hero: "wick", night: 0, twists: "" };
  const there = async () => (await h.ask("look", { screen: now.screen })).standing.plays;
  const pc = play(two.seed, { climb: "tower", free: false, most: 20 }).moves;
  assert.equal((await save({ ...own, ticket: two.ticket, moves: pc })).kept, true);
  // Given up long ago on the other: it is over, and that is all.
  const old = play(one.seed, { climb: "tower", free: false, most: 4 }).moves;
  assert.equal((await save({ ...own, ticket: one.ticket, moves: [...old, "x"] })).over, true);
  assert.equal((await there()).own.moves, pc.join(" "));
  // Still going on there: refused, unless it was begun in place of this one.
  const next = play(three.seed, { climb: "tower", free: false, most: 4 }).moves;
  assert.equal((await save({ ...own, ticket: three.ticket, moves: next })).why, "other");
  assert.equal((await there()).own.moves, pc.join(" "));
  // Begun in place of what was known there, and that has gone on here since: this one stays.
  assert.equal((await save({ ...own, ticket: three.ticket, moves: next, instead: `${two.ticket}:12:zz` })).why, "other");
  assert.equal((await save({ ...own, ticket: three.ticket, moves: [...next, "x"], instead: `${two.ticket}:12:zz` })).over, true);
  assert.equal((await there()).own.moves, pc.join(" "));
  next.splice(0, next.length, ...play(four.seed, { climb: "tower", free: false, most: 4 }).moves);
  assert.equal((await save({ ...own, ticket: four.ticket, moves: next, instead: `gone:3:,${two.ticket}:12:${pc.slice(12).join("_")}_e` })).kept, true);
  assert.equal((await there()).own.moves, next.join(" "));
  // A whole climb ended without a line counts, beside the one under way.
  const again = (await h.open("dana")), [five, six] = again.now.tickets, whole = play(six.seed);
  await again.save({ ticket: five.ticket, moves: play(five.seed, { most: 6 }).moves });
  const end = await again.save({ ticket: six.ticket, moves: whole.moves });
  assert.equal(end.standing.records.climbs.full.best, score(whole.run)); assert.equal(end.standing.plays.run.ticket, five.ticket);
});

test("a climb of the whole tower is kept in parts, and goes on from where it was", async () => {
  // The longest of some, so that it goes on over many floors.
  const { seed, moves, run } = Array.from({ length: 40 }, (_, seed) => ({ seed, ...longest(seed) })).sort((a, b) => b.moves.length - a.moves.length)[0];
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets, own = { slot: "own", climb: "tower", ticket: one.ticket, seed };
  for (let from = 0; from < moves.length; from += 37) assert.equal((await save({ ...own, from, moves: moves.slice(from, from + 37) })).made, Math.min(moves.length, from + 37), `after ${from}`);
  assert.equal(run.at, "over"); assert.equal((await h.open("dana")).now.plays.own, null);
  // Many small saves come to the same as one: the same floor and score are kept.
  const [two, three] = now.tickets.slice(1), stop = moves.length - 2, kept = async (parts, ticket) => { const again = await h.open("dana"); let from = 0; for (const to of parts) { await again.save({ ...own, ticket, from, moves: moves.slice(from, to) }); from = to; } return h.data.prepare("SELECT score, floors, moves, mark, marked FROM climbs WHERE slot = 'own'").get(); };
  assert.deepEqual(await kept([11, 50, 51, 52, 90, stop], two.ticket), await kept([stop], three.ticket));
});

test("what was kept before heroes came is kept on", async () => {
  const { DatabaseSync } = await import("node:sqlite"), old = new DatabaseSync(":memory:");
  steps(old, 0, 1);
  old.exec(`INSERT INTO players (person, best, runs, wins, learned, met) VALUES ('dana', 900, 3, 1, 4, 'drag'); INSERT INTO weeks VALUES ('2026-12-21', 'dana', 900, 12);
    INSERT INTO results (ticket, person, score, floor, won) VALUES ('a', 'dana', 900, 10, 1), ('day-2026-12-22', 'dana', 300, 3, 0); INSERT INTO days VALUES ('2026-12-23', 5, 'gift');
    INSERT INTO climbs VALUES ('dana', 'run', 't', 1, 'full', 0, '', 1, '', 1, 'z0 g0', 100, 1)`);
  steps(old, 1);
  assert.deepEqual({ ...old.prepare("SELECT * FROM bests").get() }, { person: "dana", climb: "full", hero: "wick", best: 900, runs: 3, wins: 1, night: 0 });
  assert.deepEqual(old.prepare("SELECT climb FROM results ORDER BY id").all().map((each) => each.climb), ["full", "day"]);
  assert.deepEqual({ ...old.prepare("SELECT climb, score, floors FROM weekly").get() }, { climb: "full", score: 900, floors: 12 });
  assert.deepEqual({ ...old.prepare("SELECT hero, climb, twist FROM days").get() }, { hero: "wick", climb: "full", twist: "gift" });
  assert.equal(old.prepare("SELECT hero FROM climbs").get().hero, "wick");
});

test("what 1.0.0 kept goes on: records, names, what was learned; a climb under way counts as it stood", async () => {
  const was = readFileSync(new URL("kept-1.0.0.sql", import.meta.url), "utf8"), h = await host(was);
  const all = (table) => h.data.prepare(`SELECT * FROM ${table}`).all();
  assert.deepEqual(all("weekly").map(({ climb, person, score, floors }) => [climb, person, score, floors]), [["full", "dana", 3854, 20], ["full", "minho", 974, 9]]);
  const { now, save } = await h.open("dana");
  assert.equal(now.learned, 4);
  assert.equal(now.records.climbs.full.best, 3854); assert.equal(now.records.climbs.tower.best, 0);
  assert.equal(now.records.wins, 2); assert.equal(now.records.heroes.wick.wins, 2);
  assert.deepEqual(now.changed.map(({ slot, climb, again }) => [slot, climb, !!again]), [["run", "full", false], ["day", "full", false]], "each is told");
  assert.ok(now.changed[0].score > 0); assert.deepEqual([now.plays.run, now.plays.day], [null, null]);
  assert.equal(now.records.runs, 4, "the two under way as well"); assert.equal(all("climbs").filter((each) => each.person === "dana").length, 0);
  // The tickets given then still begin a climb.
  const ticket = /INTO tickets .*?, '([^']+)', 'dana', (\d+)/.exec(was), { moves } = play(Number(ticket[2]), { most: 12 });
  assert.equal((await save({ ticket: ticket[1], moves })).kept, true);
  assert.equal((await h.open("dana")).now.plays.run.moves, moves.join(" "));
  const minho = (await h.open("minho")).now;
  assert.equal(minho.records.nameless, true); assert.equal(minho.records.climbs.full.best, 974); assert.equal(minho.changed, undefined);
  // One who was learning begins that climb again, and has lost nothing learned.
  const ayla = (await h.open("ayla")).now;
  assert.equal(ayla.learned, 1); assert.equal(ayla.plays.run, null); assert.equal(ayla.records.runs, 0);
});

test("the day's tower that was under way in 1.0.0 can be climbed again that day, and both are told", async () => {
  const today = new Date().toISOString().slice(0, 10), h = await host(readFileSync(new URL("kept-1.0.0.sql", import.meta.url), "utf8").replaceAll("2026-12-24", today));
  const { now, save } = await h.open("dana"), { day } = now;
  assert.deepEqual([day.day, day.done, day.score, now.plays.day, now.plays.run], [today, false, 0, null, null]);
  assert.deepEqual(now.changed.map(({ slot, again }) => [slot, !!again]), [["run", false], ["day", true]], "each is told, and which can be climbed again");
  assert.equal(now.records.runs, 3, "the day's is not counted as one that ended");
  assert.equal(h.data.prepare("SELECT count(*) AS n FROM dailies WHERE person = 'dana'").get().n, 0);
  assert.equal(h.data.prepare("SELECT count(*) AS n FROM results WHERE ticket = ?").get(`day-${today}`).n, 0);
  const run = newRun(day.seed, { climb: day.climb, hero: day.hero, night: day.night, twists: day.twists, pick: false }), chance = chanceOf(day.seed), moves = [];
  while (run.at !== "over") { const move = step(run, "ordinary", chance); act(run, move); moves.push(move); }
  const input = { slot: "day", ticket: `day-${today}` };
  assert.equal((await save({ ...input, moves: moves.slice(0, 5) })).kept, true);
  const again = (await h.open("dana")).now;
  assert.equal(again.changed, undefined, "it is told once"); assert.equal(again.plays.day.moves, moves.slice(0, 5).join(" "));
  const end = await h.ask("save", { ...input, screen: again.screen, from: 5, moves: moves.slice(5) });
  assert.deepEqual([end.over, end.standing.day.done, end.standing.day.score], [true, true, score(run)]);
});

test("the end of a climb is told", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one] = now.tickets, { moves } = play(one.seed);
  assert.equal((await save({ ticket: one.ticket, moves: moves.slice(0, 9) })).over, undefined);
  assert.equal((await save({ ticket: one.ticket, from: 9, moves: moves.slice(9) })).over, true);
});

test("nobody without an account is kept anything of", async () => {
  const h = await host();
  assert.equal((await h.run("open", {}, null)).ok, false);
  assert.equal((await h.run("save", "no", "dana")).ok, false);
});

test("the book keeps what was met, the deeds and the climbs behind", async () => {
  const h = await host(), { now, save } = await h.open("dana"), [one, two] = now.tickets;
  assert.deepEqual(await h.ask("book", {}), { found: [], deeds: [], past: [] });
  const { run, moves } = play(one.seed, { who: "expert" }), told = [];
  for (let at = 0; at < moves.length; at += 40) told.push(...((await save({ ticket: one.ticket, from: at, moves: moves.slice(at, at + 40) })).deeds ?? []));
  const book = await h.ask("book", {});
  for (const card of run.deck) assert.ok(book.found.includes(card.replace("+", "")), card);
  assert.equal(new Set(book.found).size, book.found.length, "each once");
  for (const name of book.found) assert.ok(tower.cards[name] || tower.keeps[name] || tower.vials[name] || tower.foes[name], name);
  assert.deepEqual(book.deeds, told); assert.ok(book.deeds.every((name) => tower.deeds[name]));
  assert.equal(book.past.length, 1);
  const [past] = book.past;
  assert.equal(past.score, score(run)); assert.equal(past.won, run.won); assert.deepEqual(past.deck, run.deck); assert.deepEqual(past.keeps, run.keeps); assert.equal(past.seed, one.seed);
  // One's own way is in the book, but no deed is done on it; and another's book is their own.
  const own = play(two.seed, { free: false, most: 5 });
  await save({ slot: "own", ticket: two.ticket, moves: [...own.moves, "x"] });
  const after = await h.ask("book", {}); assert.equal(after.past[0].slot, "own"); assert.deepEqual(after.deeds, book.deeds);
  assert.equal((await h.ask("book", {}, "minho")).found.length, 0);
  await h.ask("clear", {});
  const clear = await h.ask("book", {}); assert.deepEqual([clear.past, clear.deeds], [[], []]);
});

test("a deed is told once, and each can be measured", async () => {
  const h = await host(), { now, save } = await h.open("dana"), all = [];
  for (const each of now.tickets) all.push(...((await save({ ticket: each.ticket, moves: play(each.seed, { who: "expert" }).moves })).deeds ?? []));
  assert.ok(all.length > 0); assert.equal(new Set(all).size, all.length);
});
test("one who has few tickets left is given more with what is saved", async () => {
  const { now, save } = await (await host()).open("dana"), [one] = now.tickets;
  const { tickets } = await save({ ticket: one.ticket, moves: play(one.seed, { most: 3 }).moves, tickets: 3 });
  assert.equal(tickets.length, 3); assert.equal((await save({ ticket: one.ticket, from: 3, moves: ["x"] })).tickets, undefined);
  assert.equal((await save({ ticket: tickets[0].ticket, moves: play(tickets[0].seed, { most: 3 }).moves, tickets: 999 })).tickets.length, 5);
});
