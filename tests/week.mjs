// Lives a week with the tower, as people of three skills do, one day after another
// through the built worker, and says what each day was like:
//   node tests/week.mjs <beginner|ordinary|able> [lives] [first] [file to write the last life's kept data to]
// They take what is new first, go back to what they won with, and climb a harder night once one is won (an able one three at a time).
import { writeFileSync } from "node:fs";
import { act, moves, nameOf, newRun, tower } from "../ui/rules/rules.js";
import { openHost } from "./host.mjs";
import { chanceOf, step } from "./players.mjs";

const [who = "ordinary", lives = "1", first = "0", keep = ""] = process.argv.slice(2), days = 7;
const perDay = { beginner: 250, ordinary: 375, able: 500 }[who];   // moves in 25 minutes, by how long one thinks
const lessons = ["first", "second", "third", "fourth"], heroes = Object.keys(tower.heroes);

async function live(life) {
  let day = 0; const host = await openHost({ later: () => (day - days) * 86400000 }), ask = async (action, input = {}) => { const is = await host.run(action, input, "dana"); if (!is.ok) throw new Error(is.message); return is.output; };
  const chance = chanceOf(9000 + life * 104729), taken = new Set(), good = new Map(), best = Object.fromEntries(heroes.map((hero) => [hero, { tried: 0, won: 0, night: 0 }])), told = [], climbs = [], offers = {};
  let on = null, was = { found: 0, deeds: 0 };
  // What is new draws the hand, and then what one has won with.
  const choose = (run) => {
    const usual = step(run, who, chance), names = run.at === "cards" ? run.offer : run.at === "keep" ? run.given : null; if (!names || names.length === 0) return usual;
    const sort = run.at === "cards" ? "c" : "k", can = new Set(moves(run)), pick = (at) => (at >= 0 && can.has(`${sort}${at}`) ? `${sort}${at}` : null), roll = chance();
    if (roll < .30) return pick(names.findIndex((name) => !taken.has(nameOf(name)))) ?? usual;
    if (roll < .55) return pick(names.map((name, i) => [good.get(nameOf(name)) ?? 0, i]).sort((a, b) => b[0] - a[0]).filter(([n]) => n > 0)[0]?.[1] ?? -1) ?? usual;
    return usual;
  };
  for (day = 0; day < days; day++) {
    let left = perDay; const now = await ask("open"), tickets = now.tickets; let screen = now.screen; const is = { day: day + 1, moves: 0, ended: 0, won: 0, forks: 0, crises: 0, floors: 0, dailies: 0, night: 0, heroes: new Set() }; let dayLeft = day > 0 && !now.day.done, learned = now.learned;
    while (left > 0) {
      if (!on) {
        if (learned < 4) on = { slot: "run", climb: lessons[learned], hero: "wick", night: 0 };
        else if (dayLeft && chance() < .6) { on = { slot: "day", climb: now.day.climb, hero: now.day.hero, night: now.day.night, twists: now.day.twists ?? [], ticket: `day-${now.day.day}`, seed: now.day.seed, day: now.day.day }; dayLeft = false; is.dailies++; }
        else {
          const fresh = heroes.filter((hero) => best[hero].tried === 0), hero = fresh.length > 0 && chance() < .6 ? fresh[0] : heroes.map((name) => [best[name].won / (best[name].tried + 1) + chance() * .4, name]).sort((a, b) => b[0] - a[0])[0][1];
          on = { slot: "run", climb: climbs.filter((each) => each.climb === "full").length === 0 || chance() < .15 ? "full" : "tower", hero, night: best[hero].night };
        }
        if (on.slot === "run") { if (tickets.length === 0) { const again = await ask("open"); tickets.push(...again.tickets); screen = again.screen; } const ticket = tickets.shift(); Object.assign(on, { ticket: ticket.ticket, seed: ticket.seed, free: on.climb === "tower" || on.climb === "full" }); }
        on.run = newRun(on.seed, { climb: on.climb, hero: on.hero, night: on.night, twists: on.twists ?? [], pick: !!on.free }); on.sent = 0; on.made = []; on.low = false;
      }
      const { run } = on; is.heroes.add(on.hero);
      while (left > 0 && run.at !== "over") {
        const list = moves(run); if (run.at !== "fight" && list.length > 2) is.forks++;
        const move = choose(run), at = run.at, names = at === "cards" ? run.offer : at === "keep" ? run.given : [], low = run.hp * 4 <= run.most, floor = run.floor;
        const picked = "ck".includes(move[0]) && move.length > 1 ? nameOf(names[+move.slice(1)] ?? "") : ""; if (picked) taken.add(picked);
        if (at === "cards" || at === "keep") for (const name of names) { const each = offers[nameOf(name)] ??= [0, 0]; each[0]++; each[1] += nameOf(name) === picked; }
        act(run, move); on.made.push(move); left--; is.moves++; is.floors += run.floor > floor;
        if (low && !on.low) { is.crises++; on.low = true; } if (run.hp * 2 > run.most) on.low = false;
      }
      const answer = await ask("save", { screen, slot: on.slot, ticket: on.ticket, climb: on.climb, hero: on.hero, night: on.night, twists: (on.twists ?? []).join(","), free: !!on.free, ...(on.day ? { day: on.day } : {}), from: on.sent, moves: on.made.slice(on.sent) });
      if (!answer.kept) throw new Error(`refused: ${answer.why} ${on.slot} ${on.climb}`); on.sent = on.made.length;
      if (run.at !== "over") break;
      is.ended++; is.won += run.won; is.night = Math.max(is.night, on.night); climbs.push({ climb: on.climb, hero: on.hero, night: on.night, won: run.won, floor: run.floor, moves: on.made.length, day, slot: on.slot, deck: [...new Set(run.deck.map(nameOf))], keeps: run.keeps });
      if (lessons.includes(on.climb)) { if (answer.standing) learned = answer.standing.learned; }
      else if (on.slot === "run") { const own = best[on.hero]; own.tried++; if (run.won) { own.won++; if (who !== "beginner" || own.won > 1) own.night = Math.min(20, on.night + (who === "able" ? 3 : 1)); for (const name of [...run.deck.map(nameOf), ...run.keeps]) good.set(name, (good.get(name) ?? 0) + 1); } }
      on = null;
    }
    const book = await ask("book"); is.met = book.found.length - was.found; is.all = book.found.length; is.deeds = book.deeds.length - was.deeds; is.deedsAll = book.deeds.length; was = { found: book.found.length, deeds: book.deeds.length }; is.heroes = [...is.heroes]; told.push(is);
  }
  return { life, told, climbs, best, offers, data: host.data };
}
const all = [];
for (let i = 0; i < Number(lives); i++) { const { data, ...is } = await live(Number(first) + i); all.push(is); if (keep && i === Number(lives) - 1) { writeFileSync(keep, new Uint8Array(0)); data.exec(`VACUUM INTO '${keep}.db'`); } }
if (process.env.JSON) console.log(JSON.stringify(all));
else {
  const mid = (list) => list.sort((a, b) => a - b)[list.length >> 1], sum = (list) => list.reduce((a, b) => a + b, 0);
  console.log(`${who}, ${all.length} lives, ${perDay} moves a day`);
  for (let d = 0; d < days; d++) { const list = all.map((each) => each.told[d]); console.log(`day ${d + 1}: met ${mid(list.map((is) => is.met))} (all ${mid(list.map((is) => is.all))}), deeds ${mid(list.map((is) => is.deeds))} (all ${mid(list.map((is) => is.deedsAll))}), ended ${(sum(list.map((is) => is.ended)) / list.length).toFixed(1)}, won ${Math.round(100 * sum(list.map((is) => is.won)) / Math.max(1, sum(list.map((is) => is.ended))))}%, floors ${mid(list.map((is) => is.floors))}, forks per 100 ${(100 * sum(list.map((is) => is.forks)) / sum(list.map((is) => is.moves))).toFixed(1)}, close calls ${(sum(list.map((is) => is.crises)) / list.length).toFixed(1)}, nothing new ${list.filter((is) => is.met + is.deeds === 0).length}`); }
}
