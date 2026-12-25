// What a screen says was lost, where another one went on: only what is truly gone.
import assert from "node:assert/strict";
import { test } from "node:test";

// The page around the screen: it keeps words for the browser and asks a server that can be cut off.
const heard = [], browser = new Map(), server = { cut: false, plays: { run: null }, asked: [] };
const answers = {
  remember: ({ key, text }) => { browser.set(key, text); return { ok: true, kept: true }; }, recall: ({ key }) => ({ ok: true, text: browser.get(key) }),
  action({ action, input }) {
    if (server.cut) return { ok: false, error: "unreachable", message: "" };
    server.asked.push(action);
    if (action === "open") return { ok: true, output: { screen: "s", tickets: [], plays: structuredClone(server.plays) } };
    if (action === "look") return { ok: true, output: { elsewhere: false, standing: { plays: {} } } };
    const was = server.plays.run?.moves.split(" ") ?? []; server.plays.run = { ticket: input.ticket, moves: [...was.slice(0, input.from), ...input.moves].join(" ") };
    return { ok: true, output: { kept: true } };
  },
};
const parent = { postMessage(asked) {
  const data = asked.leafen === "hello" ? { leafen: "context", can: {} } : { leafen: "result", id: asked.id, ...answers[asked.leafen]?.(asked) };
  queueMicrotask(() => { for (const does of heard) does({ source: parent, data }); });
} };
Object.assign(globalThis, { addEventListener(what, does) { if (what === "message") heard.push(does); }, parent, document: { addEventListener() {}, hidden: false, documentElement: {} } });
const { goneOf, openKeeper, today } = await import("../ui/shared/keep.js");

test("a screen that was behind loses nothing; one that went another way loses what it had alone", () => {
  const there = { ticket: "t", moves: ["a", "b", "c", "d"] };
  for (const [ticket, moves, lost] of [["t", ["a", "b"], 0], ["t", ["a", "b", "c", "d"], 0], ["t", ["a", "x", "y"], 2], ["t", [], 0], ["other", ["a", "b"], 2]]) assert.equal(goneOf({ ticket, moves }, there), lost, moves.join());
});

const until = async (is) => { for (let i = 0; i < 200 && !is(); i++) await new Promise((done) => setTimeout(done, 5)); assert.ok(is(), String(is)); };
test("what is done alone is kept through a closing, and sent as soon as the server is there again", async () => {
  const told = [], open = async () => { const one = openKeeper({ slots: ["run"], fields: ["ticket"], heard: (news) => told.push(news) }); await one.start(); return one; };
  const first = await open(); first.begin("run", { ticket: "t" }); first.move("run", "a"); await until(() => first.unsent("run").length === 0);
  server.cut = true; first.move("run", "b"); first.move("run", "c"); await until(() => first.cut);
  assert.deepEqual(first.unsent("run"), ["b", "c"]);
  // Closed and opened again without a server: all is there.
  const again = await open(); assert.deepEqual(again.plays.run.moves, ["a", "b", "c"]); assert.equal(again.cut, true); assert.deepEqual(again.unsent("run"), ["b", "c"]);
  again.move("run", "d"); server.cut = false; again.retry();
  await until(() => !again.cut && again.unsent("run").length === 0);
  assert.equal(server.plays.run.moves, "a b c d"); assert.ok(!told.some((news) => news.lost > 0 || news.refused));
});

test("the day is the one it is here", () => {
  assert.equal(today(new Date(2026, 0, 5, 0, 1)), "2026-01-05"); assert.equal(today(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
});

test("what ended on another screen isn't played on here as if it were kept", async () => {
  const told = [], was = answers.action, one = openKeeper({ slots: ["run"], fields: ["ticket"], heard: (news) => told.push(news) });
  server.cut = false; server.plays.run = null; browser.clear(); await one.start(); one.begin("run", { ticket: "late" });
  let sent = null; answers.action = (asked) => { if (asked.action !== "save") return was(asked); sent = asked.input; return { ok: true, output: { kept: true, over: true, standing: { plays: {} } } }; };
  one.move("run", "a"); await until(() => told.some((news) => news.refused)); answers.action = was;
  assert.equal(one.plays.run, null); assert.equal(told.find((news) => news.refused).lost, 1); assert.equal(sent.today, today());
});
