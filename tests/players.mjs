// Plays climbs by itself, as a beginner, an ordinary player and an expert
// would, to measure the tower:  node tests/players.mjs [climbs] [night] [who,who]
// None of them knows the order of the cards to come.
import { act, aimed, can, cards, face, gives, intent, lanternSize, mapOf, moves, newRun, runsOf, score, tower, ways } from "../ui/rules/rules.js";

export const chanceOf = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const copy = (run) => structuredClone(run);
/** The harm the foes have shown they are about to do. */
export const coming = (run) => run.fight.foes.reduce((sum, foe) => sum + (foe.hp > 0 ? intent(foe).reduce((all, each) => all + (each.op === "hit" ? each.n * each.times : 0), 0) : 0), 0);

export const w = { hp: 16, foe: 30, foehp: 4, wound: 5, dim: 12, might: 25, thorns: 8, sun: 9, halo: 10, eye: 35, r: 12, s: 11, a: 11 };
const plain = { ...w };
/* How good things stand in a fight, to one who sees what the lantern holds. */
export function worthOf(run, { lantern = true } = {}) {
  if (run.at === "over") return run.won ? 1e5 : -1e5;
  if (run.at !== "fight") return 5000 + run.hp * 12;
  const f = run.fight, harm = Math.max(0, coming(run) - f.guard);
  if (harm >= run.hp) return -20000 - harm;
  let v = (run.hp - harm) * w.hp + Math.min(f.guard, coming(run)) * 0.5 ;
  if (harm > run.hp * 0.7) v -= 150;
  for (const foe of f.foes) if (foe.hp > 0) v -= w.foe + foe.hp * w.foehp + foe.guard * 1.5 - Math.min(foe.wound, 12) * w.wound - Math.min(foe.dim, 3) * w.dim;
  const long = f.foes.reduce((sum, foe) => sum + foe.hp, 0) / 60;
  v += (f.might * w.might + f.thorns * w.thorns + f.sun * w.sun + f.halo * w.halo + f.eye * w.eye) * Math.min(3, long);
  if (lantern && f.size) for (const each of runsOf(f.lights)) v += { r: w.r, s: w.s, a: w.a, p: 9, k: -2 }[each.c] * [0, 0.7, 2.8, 7, 12][Math.min(4, each.n)] * (0.4 + 0.6 * f.lights.length / f.size);
  v += f.oil * 2 + f.hand.length;
  return v;
}

const say = (card) => { const is = face(card); return is; };
function greedy(run, chance, sight) {
  const f = run.fight;
  let best = "e", most = worthOf(run, sight);
  for (const move of moves(run)) {
    if (move === "e" || move[0] === "x" || (move[0] === "q" && run.hp > run.most * 0.4)) continue;
    const next = copy(run);
    if (sight.lantern === false) { next.fight.size = 0; next.fight.lights = []; }
    next.fight.draw.sort(() => chance() - 0.5);
    act(next, move);
    const v = worthOf(next, sight) + (say(run.fight.hand[+move[1]] ?? "slash").do.some(([op]) => op === "draw") ? 15 : 0);
    if (v > most) { most = v; best = move; }
  }
  return best;
}
function search(run, chance, wide = 14, deep = 9, sight) {
  const worth = (at) => worthOf(at, sight);
  const start = copy(run);
  if (sight?.lantern === false) { start.fight.size = 0; start.fight.lights = []; }
  start.fight.draw.sort(() => chance() - 0.5);
  start.fight.s = Math.floor(chance() * 4294967296);
  let edge = [{ run: start, first: "e", v: worth(start) }], best = edge[0];
  for (let depth = 0; depth < deep; depth++) {
    const next = new Map();
    for (const at of edge) {
      const tried = new Set();
      for (const move of moves(at.run)) {
        if (move === "e" || (move[0] === "q" && run.hp > run.most * 0.5 && !run.fight.elite && run.floor < 10)) continue;
        const same = move[0] === "p" ? at.run.fight.hand[+move[1]] + move.slice(2) : move;
        if (tried.has(same)) continue;
        tried.add(same);
        const to = copy(at.run);
        act(to, move);
        let v = worth(to);
        if (move[0] === "q") v -= 60;
        const each = { run: to, first: depth ? at.first : move, v }, name = v.toFixed(2) + (to.fight?.hand.length ?? "");
        if (!next.has(name)) next.set(name, each);
        if (v > best.v) best = each;
      }
    }
    edge = [...next.values()].filter((each) => each.run.at === "fight").sort((a, b) => b.v - a.v).slice(0, wide);
    if (edge.length === 0) break;
  }
  return best.first;
}

/* What an expert thinks of a card, for the deck there is. */
export const liking = { whiteflame: 8.2, mist: 8.1, echo: 8, quickguard: 7.6, spark: 7.5, pinchout: 7.5, halo: 7.5, flurry: 7.2, oildrop: 7, afterglow: 7.2, moonwater: 7, clearsight: 7, sunfire: 6.8, highnoon: 6.8, reddawn: 7.2, deepwell: 6.8, shadowfeast: 6.7, mark: 6.7, hightide: 6.9, irondoor: 6.4, emberrain: 6.4, rime: 6.2, longflame: 6.2, notch: 5.8, backdraft: 6.2, kindle: 6.3, bluehour: 6.2, fallingstar: 6, wardrum: 6, sweep: 5.6, reopen: 5.4, heavyblow: 5.4 };
function fancy(run, name) {
  const mine = run.deck.map((card) => face(card));
  const same = mine.filter((is) => is.c === cards[name].c).length / mine.length;
  let v = (liking[name] ?? 3) + same * 2;
  const has = (...names) => mine.filter((is) => names.includes(is.name)).length;
  if (["flurry", "emberrain"].includes(name)) v += has("wardrum", "kindle", "mark", "rime");
  if (name === "reopen") v += has("mark", "rime", "notch") - 1;
  if (["sunfire", "halo"].includes(name)) v += has("spark", "quickguard", "whiteflame", "oildrop", "bleach");
  return v - Math.max(0, mine.length - 17);
}

export const players = {
  beginner: {
    fight(run, chance) {
      const able = moves(run).filter((move) => move[0] === "p");
      if (able.length === 0) return "e";
      const f = run.fight, harm = coming(run) - f.guard;
      if (run.hp < 18 && run.vials.length > 0 && chance() < 0.5) { const drink = moves(run).filter((move) => move[0] === "q"); if (drink.length) return drink[0]; }
      if (chance() < 0.55) {
        const blue = able.filter((move) => face(f.hand[+move[1]]).c === "s"), red = able.filter((move) => face(f.hand[+move[1]]).c === "r");
        if (harm > 5 && blue.length) return blue[0];
        if (red.length) return red.sort((a, b) => (f.foes[+a[3]]?.hp ?? 0) - (f.foes[+b[3]]?.hp ?? 0))[0];
      }
      return able[Math.floor(chance() * able.length)];
    },
    card: (run, chance) => chance() < 0.1 ? "c" : `c${Math.floor(chance() * run.offer.length)}`,
    rest: (run) => run.hp < run.most * 0.75 ? "r" : null, elite: 0, care: 0,
  },
  ordinary: { fight: (run, chance) => chance() < 0.1 ? players.beginner.fight(run, chance) : greedy(run, chance, { lantern: true }), card: choose(3), rest: (run) => run.hp < run.most * 0.6 ? "r" : null, elite: 0.55, care: 1 },
  // The same one, who doesn't know that there is a lantern.
  unlit: { fight: (run, chance) => chance() < 0.1 ? players.beginner.fight(run, chance) : greedy(run, chance, { lantern: false }), card: choose(3), rest: (run) => run.hp < run.most * 0.6 ? "r" : null, elite: 0.55, care: 1 },
  expert: { fight: (run, chance) => search(run, chance), card: choose(0.5), rest: (run) => run.hp < run.most * 0.5 ? "r" : null, elite: 0.7, care: 1 },
  blind: { fight: (run, chance) => search(run, chance, 14, 9, { lantern: false }), card: choose(0.5), rest: (run) => run.hp < run.most * 0.5 ? "r" : null, elite: 0.7, care: 1 },
  // Plays as an expert and takes any card, to measure the cards.
  drifter: { fight: (run, chance) => search(run, chance, 6, 7), card: (run, chance) => `c${Math.floor(chance() * run.offer.length)}`, rest: (run) => run.hp < run.most * 0.5 ? "r" : null, elite: 0.6, care: 1 },
};
function choose(loose) {
  return (run, chance) => {
    const all = run.offer.map((name, i) => ({ i, v: fancy(run, name) + (chance() - 0.5) * loose })).sort((a, b) => b.v - a.v);
    return all[0].v < 3.5 ? "c" : `c${all[0].i}`;
  };
}
const sensible = choose(0.5);
/* Experts each set on one kind of deck: they take what it wants first, then what is good in any. */
export const kinds = {
  red: ["reddawn", "emberrain", "afterglow", "kindle", "echo", "longflame", "whiteflame", "spark", "wardrum", "fallingstar", "sweep", "heavyblow"],
  blue: ["hightide", "deepwell", "bluehour", "quickguard", "mist", "irondoor", "shadowfeast", "pinchout", "halo", "backdraft", "moonwater", "rime"],
  gold: ["sunfire", "halo", "bleach", "oildrop", "whiteflame", "highnoon", "clearsight", "echo", "spark", "quickguard", "mark", "bluehour"],
  wounds: ["mark", "rime", "flurry", "emberrain", "reopen", "kindle", "wardrum", "whiteflame", "spark", "clearsight", "echo", "mist"],
};
for (const [kind, wanted] of Object.entries(kinds)) players[kind] = { ...players.expert, wanted, keeps: { red: ["ruby", "needle", "whetstone"], blue: ["sapphire", "bell", "greatlantern"], gold: ["amber", "whitewax", "longwick"], wounds: ["needle", "whetstone", "ruby"] }[kind], w: ["red", "wounds"].includes(kind) ? { hp: 14, foehp: 5 } : {}, card: (run, chance) => {
  const all = run.offer.map((name, i) => ({ i, v: wanted.includes(name) ? 20 - wanted.indexOf(name) - run.deck.filter((card) => card.startsWith(name)).length * 3 : 0 })).sort((a, b) => b.v - a.v);
  return all[0].v ? `c${all[0].i}` : run.offer.some((name) => liking[name] >= 7) || run.deck.length < 14 ? sensible(run, chance) : "c";
} };
const polishFirst = ["wardrum", "emberrain", "highnoon", "sunfire", "clearsight", "echo", "hightide", "reddawn", "kindle", "flurry", "notch", "mark", "slash", "ward", "breath"];

export function step(run, who, chance) {
  const is = players[who], some = (list) => list[Math.floor(chance() * list.length)], all = () => moves(run).filter((move) => move !== "x");
  switch (run.at) {
    case "fight": return is.fight(run, chance);
    case "cards": return is.card(run, chance);
    case "twist": return `z${Math.floor(chance() * run.offer.length)}`;
    case "keep": { const mine = is.keeps ? run.given.findIndex((name) => is.keeps.includes(name)) : -1; return `k${mine >= 0 ? mine : Math.floor(chance() * run.given.length)}`; }
    case "map": {
      const map = mapOf(run), floor = map[run.path.length];
      const v = (lane) => ({ elite: run.hp > run.most * is.elite && is.elite ? 3 : -5, rest: run.hp < run.most * 0.6 ? 4 : 1, shop: run.coins > 80 ? 3 : 0.5, event: 1.5, fight: run.hp > run.most * 0.5 ? 2 : 0 }[floor[lane].kind] ?? 0) + chance() * 2;
      return `g${is.care ? ways(run).map((lane) => [v(lane), lane]).sort((a, b) => b[0] - a[0])[0][1] : some(ways(run))}`;
    }
    case "rest": {
      const now = is.rest(run);
      if (now) return now;
      const can = all().filter((move) => move[0] === "u");
      if (!can.length) return "r";
      if (is.care && chance() < 0.4) return "s";
      if (!is.care) return some(can);
      const rank = (move) => { const at = polishFirst.indexOf(run.deck[+move.slice(1)]); return at < 0 ? 8.5 : at; };
      return can.sort((a, b) => rank(a) - rank(b))[0];
    }
    case "shop": {
      if (!is.care) return chance() < 0.4 ? "n" : some(all());
      const buy = all();
      for (const kind of ["w", "b", "v", "t"]) {
        let some = buy.filter((move) => move[0] === kind);
        if (kind === "b") some = some.filter((move) => fancy(run, run.shop.cards[+move[1]].name) > 7);
        if (kind === "t") some = some.filter((move) => ["slash", "ward"].includes(run.deck[+move.slice(1)]));
        if (some.length) return some[0];
      }
      return "n";
    }
    case "choose": {
      const list = all();
      if (!is.care) return some(list);
      const mine = (move) => run.deck[+move.slice(1)];
      if (run.choose === "cut") return list.find((move) => ["slash", "ward"].includes(mine(move))) ?? list[0];
      if (run.choose === "polish") return list.sort((a, b) => (polishFirst.indexOf(mine(a)) + 99) % 99 - (polishFirst.indexOf(mine(b)) + 99) % 99)[0];
      return list.sort((a, b) => (liking[mine(b)] ?? 0) - (liking[mine(a)] ?? 0))[0];
    }
    case "event": { const list = all().filter((move) => run.hp > 25 || !tower.events[run.event][+move[1]].some(([op]) => op === "hp")); return some(list.length ? list : all()); }
  }
}
export function climb(seed, who, given = {}, seen) {
  Object.assign(w, plain, players[who].w);
  const run = newRun(seed, given), chance = chanceOf(seed ^ 0x5bd1e995);
  for (let i = 0; run.at !== "over" && i < 4000; i++) {
    const move = step(run, who, chance), before = seen ? copy(run) : null;
    const told = act(run, move);
    if (!told) throw new Error(`${who} can't ${move} at ${run.at}`);
    seen?.(run, move, told, before);
  }
  return run;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const count = Number(process.argv[2] ?? 200), night = Number(process.argv[3] ?? 0);
  for (const who of process.argv[4]?.split(",") ?? ["beginner", "unlit", "ordinary", "expert"]) {
    const n = !["beginner", "unlit", "ordinary"].includes(who) ? Math.ceil(count / 4) : count, floors = {}, kills = {};
    let won = 0, moved = 0, turns = 0; const long = [0, 0, 0, 0, 0]; const scores = [], light = [];
    for (let i = 0; i < n; i++) {
      let last = "";
      const run = climb(1000 + i * 7919, who, { night }, (now, move, told) => { for (const each of told) if (each.t === "shine") for (const one of each.runs) if (one.c !== "k") long[Math.min(4, one.n)]++; if (now.fight) last = now.fight.foes.map((foe) => foe.kind).join("+"); });
      won += run.won; moved += run.moves; turns += run.turns; scores.push(score(run)); light.push(run.best);
      if (!run.won) { floors[run.floor] = (floors[run.floor] ?? 0) + 1; kills[last] = (kills[last] ?? 0) + 1; }
    }
    const at = (list, part) => list.sort((a, b) => a - b)[Math.floor((list.length - 1) * part)];
    console.log(who.padEnd(9), `won ${(won / n * 100).toFixed(0)}%`, `moves ${(moved / n).toFixed(0)}`, `turns ${(turns / n).toFixed(0)}`, `score ${at(scores, .1)}/${at(scores, .5)}/${at(scores, .9)}`, `best light ${at(light, .1)}/${at(light, .5)}/${at(light, .9)}`, `runs of 2/3/4+ ${long.slice(2).map((all) => (all / n).toFixed(1)).join("/")}`, "lost at", JSON.stringify(floors), JSON.stringify(Object.fromEntries(Object.entries(kills).sort((a, b) => b[1] - a[1]).slice(0, 6))));
  }
}
