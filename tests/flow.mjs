// Measures how a climb goes from turn to turn:  node tests/flow.mjs [who] [night] [climb] [climbs] [picture.svg]
// Danger is the harm the foes have shown against the life there is, before a card is played.
import { writeFileSync } from "node:fs";
import { cards, face, floorsOf } from "../ui/rules/rules.js";
import { climb, coming } from "./players.mjs";

const [who = "ordinary", night = "0", way = "full", count = "150", picture] = process.argv.slice(2);
const at = (list, part) => list.length ? [...list].sort((a, b) => a - b)[Math.floor((list.length - 1) * part)] : 0;
const spread = (list) => `${at(list, .1)}/${at(list, .5)}/${at(list, .9)}`;
const all = [];
for (let i = 0; i < Number(count); i++) {
  const line = [], fights = []; let turn = -1, revived = 0, joined = 0, runs = 0;
  const run = climb(500 + i * 7919, who, { night: Number(night), climb: way }, (now, move, told) => {
    for (const each of told) { if (each.t === "rekindled") revived++; if (each.t === "shine") for (const one of each.runs) { runs++; if (one.n > 1) joined++; } if (each.t === "fight") fights.push({ floor: now.floor, turns: 0, group: each.group.join("+"), hp: now.hp }); }
    if (now.fight && fights.length === 0) fights.push({ floor: now.floor, turns: 0, group: "", hp: now.hp });
    if (now.fight && now.turns !== turn) { turn = now.turns; fights.at(-1).turns++; line.push({ floor: now.floor, hp: now.hp / now.most, danger: Math.min(1, coming(now) / now.hp) }); }
    if (told.some((each) => each.t === "cleared")) fights.at(-1).left = now.hp;
  });
  // Low: less than a third of life, or harm shown for more than half of it. Out of it: under a third shown with half of life, or a fight over.
  let mid = 0, low = 0, was = false, first = -1;
  line.forEach((each, index) => { const is = each.danger > 0.5 || each.hp < 0.33; if (is && !was) { low++; if (each.floor >= 4 && each.floor <= 8) mid++; if (first < 0) first = index + 1; } was = is; });
  const deck = run.deck.map(face), many = { r: 0, s: 0, a: 0, p: 0 }; for (const is of deck) if (is.tier > 0) many[is.c]++;
  const names = deck.map((is) => is.name), whole = many.r + many.s + many.a + many.p || 1;
  const kind = names.filter((n) => ["mark", "rime", "reopen", "flurry", "emberrain"].includes(n)).length >= 3 ? "wounds" : many.r / whole > 0.5 ? "red" : many.s / whole > 0.5 ? "blue" : (many.a + many.p) / whole > 0.45 ? "gold" : "mixed";
  all.push({ run, line, fights, low, mid, first, revived, joined, runs, kind });
}
console.log(`${who}, night ${night}, ${way}: won ${(all.filter((a) => a.run.won).length / all.length * 100).toFixed(0)}% of ${all.length}; moves ${spread(all.map((a) => a.run.moves))}; turns ${spread(all.map((a) => a.run.turns))}`);
console.log(" low times", spread(all.map((a) => a.low)), " on floors 4 to 8", spread(all.map((a) => a.mid)), " first at turn", spread(all.filter((a) => a.first > 0).map((a) => a.first)), " rekindled", all.reduce((s, a) => s + a.revived, 0) / all.length);
const lows = all.reduce((s, a) => s + a.low, 0), lost = all.filter((a) => !a.run.won).length;
console.log(` came through ${(100 * (1 - lost / lows)).toFixed(0)}% of them; joined runs ${(100 * all.reduce((s, a) => s + a.joined, 0) / all.reduce((s, a) => s + a.runs, 0)).toFixed(0)}%; won with ${all.reduce((s, a) => s + (a.run.won ? a.run.hp / a.run.most : 0), 0) / all.filter((a) => a.run.won).length * 100 | 0}% of life`);
const floors = floorsOf(all[0].run), told = [];
for (let floor = 1; floor <= floors; floor++) {
  const turns = all.flatMap((a) => a.fights.filter((f) => f.floor === floor).map((f) => f.turns)), danger = all.flatMap((a) => a.line.filter((l) => l.floor === floor).map((l) => l.danger)), hp = all.flatMap((a) => a.line.filter((l) => l.floor === floor).slice(0, 1).map((l) => l.hp));
  const mean = (l) => l.length ? Math.round(100 * l.reduce((s, x) => s + x, 0) / l.length) : "-";
  told.push(`${floor}: turns ${at(turns, .5)}, life ${mean(hp)}%, danger ${mean(danger)}%, lost ${all.filter((a) => a.run.floor === floor && !a.run.won).length}`);
}
console.log(" " + told.join("\n "));
const kinds = {}; for (const a of all) { const k = kinds[a.kind] ??= [0, 0]; k[0]++; k[1] += a.run.won; }
console.log(" decks", Object.entries(kinds).map(([k, [n, w]]) => `${k} ${n} (won ${(100 * w / n).toFixed(0)}%)`).join(", "));
if (picture) {
  const some = [.15, .5, .85].map((part) => all[Math.floor(all.length * part)]), wide = 900, tall = 150;
  const drawn = some.map((a, i) => {
    const x = (n) => 40 + n * (wide - 60) / Math.max(1, a.line.length - 1), y = (v) => 30 + i * tall + (1 - v) * (tall - 50);
    const marks = a.line.flatMap((l, n) => n && a.line[n - 1].floor !== l.floor ? [`<path d="M${x(n - .5)} ${y(1)}V${y(0)}" stroke="#ccc"/><text x="${x(n - .4)}" y="${y(1) - 3}" font-size="10" fill="#777">${l.floor}</text>`] : []);
    return `${marks.join("")}<path d="M${a.line.map((l, n) => `${x(n)} ${y(l.hp)}`).join("L")}" fill="none" stroke="#2a78b8" stroke-width="2"/><path d="M${a.line.map((l, n) => `${x(n)} ${y(l.danger)}`).join("L")}" fill="none" stroke="#c4412f" stroke-width="2"/><text x="40" y="${y(1) - 14}" font-size="12">${who}, ${a.run.won ? "won" : `lost at ${a.run.floor}`}</text>`;
  });
  writeFileSync(picture, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wide} ${3 * tall + 20}" font-family="sans-serif"><rect width="100%" height="100%" fill="#fff"/>${drawn.join("")}<text x="${wide - 330}" y="14" font-size="12"><tspan fill="#2a78b8">life left</tspan>, <tspan fill="#c4412f">harm shown against it</tspan>, floor by floor</text></svg>`);
}
