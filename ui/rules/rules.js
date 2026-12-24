// The rules, apart from drawing. worker/rules.go plays by the same ones, and
// tests/climbs.json holds the two to each other: change both or neither.
// All numbers are whole. A run is plain data; act() takes one move and tells
// what came of it, step by step, for the screen to show.
import tower from "./tower.js";

export { tower };
/** Goes up with every change of the rules or of a number, here and in worker/rules.go. */
export const version = 1;
export const cards = tower.cards;

/* Chance: one stream for each purpose, so that how a fight went changes no offer. */
export function mix(seed, ...parts) {
  let h = seed >>> 0;
  for (const part of parts) {
    h = Math.imul(h ^ part, 0x9e3779b1) >>> 0;
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
  }
  return h;
}
function roll(state, below) {
  state.s = (state.s + 0x6d2b79f5) >>> 0;
  let t = state.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) % below;
}
function shuffle(list, chance) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = roll(chance, i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
}
const pick = (list, chance) => list[roll(chance, list.length)];

/* A card in a deck is its name, with a + once polished. */
export const nameOf = (card) => card.replace("+", "");
export function face(card) {
  const name = nameOf(card), base = cards[name], up = card.endsWith("+") ? base.up : {};
  return { name, up: card.endsWith("+"), c: base.c, lights: Math.max(1, base.cost), tier: base.tier, once: base.once === 1, cost: up.cost ?? base.cost, do: up.do ?? base.do };
}
/** Whether a card is put on one foe. */
export const aimed = (card) => face(card).do.some(([op, , , who], _, all) =>
  (op === "hit" && who === "one") || ["hitwounds", "hitlights"].includes(op) || (["wound", "dim"].includes(op) && all.find((each) => each[0] === op)[2] === "one"));

export function newRun(seed, { climb = "full", night = 0, twist = "", pick: free = false } = {}) {
  const plan = tower.climbs[climb], chance = { s: mix(seed, 1) };
  const run = {
    seed: seed >>> 0, climb, night, twist, path: [], floor: 0, at: "", hp: plan.hp, most: plan.hp, coins: 0, deck: [...plan.start], keeps: [], vials: [],
    offer: [], given: [], shop: null, event: "", choose: "", last: "", embers: 0, risen: 0, fight: null, turns: 0, shines: 0, best: 0, moves: 0, won: false,
  };
  if (free) { const three = [...tower.twists]; shuffle(three, chance); run.offer = three.slice(0, 3); run.at = "twist"; return run; }
  turnTo(run, twist, chance);
  climbOn(run, []);
  return run;
}

/* What a twist changes from the start. */
function turnTo(run, twist, chance) {
  run.twist = twist;
  if (twist === "thin") run.hp = run.most = 42;
  if (twist === "small") run.keeps.push("smalllantern");
  if (twist === "great") run.keeps.push("greatlantern");
  if (twist === "gift") run.keeps.push(keepOffer(run, chance)[0]);
  if (twist === "mixed") {
    run.hp = run.most = 46;
    run.deck = run.deck.slice(0, 3).concat(run.deck.slice(4, 7));
    for (const c of ["r", "s", "a", "rsa"[roll(chance, 3)]]) run.deck.push(pick(Object.keys(cards).filter((name) => cards[name].tier > 0 && cards[name].c === c), chance));
  }
}

const rowsOf = (run) => tower.climbs[run.climb].rows;
export const floorsOf = (run) => (tower.climbs[run.climb].rows ?? tower.climbs[run.climb].floors).length;
export const lanternSize = (run) => run.keeps.includes("smalllantern") ? 3 : run.keeps.includes("greatlantern") ? 5 : 4;

/** The tower's map: for each floor what its places are, and which of the next floor's each leads to. */
export function mapOf(run) {
  const chance = { s: mix(run.seed, 2) }, rows = rowsOf(run);
  const map = rows.map((each) => { const kinds = [...(Array.isArray(each[0]) ? pick(each, chance) : each)]; shuffle(kinds, chance); return kinds.map((kind) => ({ kind, to: [] })); });
  map.forEach((row, floor) => {
    const next = map[floor + 1];
    if (!next) return;
    if (next.length === 1) { for (const place of row) place.to = [0]; return; }
    row.forEach((place, lane) => { place.to = [lane]; });
    for (let lane = 0; lane < 2; lane++) {
      const way = roll(chance, 5);          // one way across between two lanes, so that no two cross
      if (way === 1 || way === 2) row[lane].to.push(lane + 1);
      if (way === 3 || way === 4) row[lane + 1].to.unshift(lane);
    }
  });
  return map;
}
/** The lanes that can be gone to from here. */
export function ways(run) {
  if (run.at !== "map") return [];
  const map = mapOf(run);
  return run.path.length === 0 ? map[0].map((_, lane) => lane) : map[run.path.length - 1][run.path.at(-1)].to;
}
/** Which of its faces the night wears at the top: known from the start. */
export const bossOf = (run) => tower.climbs[run.climb].last ?? tower.groups.boss[mix(run.seed, 8) % tower.groups.boss.length][0];
/** What the floor being played is. */
export const floorOf = (run) => rowsOf(run) ? { at: mapOf(run)[run.floor - 1][run.path.at(-1)].kind, ...tower.climbs[run.climb].all, without: tower.climbs[run.climb].without?.[run.floor] } : tower.climbs[run.climb].floors[run.floor - 1];

function climbOn(run, told) {
  run.offer = []; run.given = []; run.shop = null; run.event = ""; run.choose = "";
  if (run.floor === floorsOf(run)) { run.at = "over"; run.won = true; told.push({ t: "won" }); return; }
  if (rowsOf(run)) { run.at = "map"; return; }
  arrive(run, told);
}

const elitesOf = (run) => { const { elites } = tower.climbs[run.climb]; return typeof elites === "object" ? elites[run.floor] : elites; };
function arrive(run, told) {
  run.floor++;
  const floor = floorOf(run), chance = { s: mix(run.seed, 6, run.floor) };
  told.push({ t: "floor", floor: run.floor, kind: floor.at });
  switch (floor.at) {
    case "rest": if (run.twist === "cold") giveKeeps(run, chance, told); else run.at = "rest"; break;
    case "chest": giveKeeps(run, chance, told); break;
    case "shop": stock(run, chance); run.at = "shop"; break;
    case "event": {
      const seen = run.last.split(" "), left = Object.keys(tower.events).filter((name) => !seen.includes(name));
      run.event = pick(left, chance);
      run.last += ` ${run.event}`;
      run.at = "event";
      break;
    }
    default: {
      let group = floor.group ?? (floor.at === "boss" ? [bossOf(run)] : undefined);
      if (!group) {
        const from = floor.at === "fight" ? tower.climbs[run.climb].foes[run.floor - 1] : elitesOf(run) ?? floor.at;
        const seen = run.last.split(" "), left = tower.groups[from].filter((each) => !seen.includes(each.join("+")));
        group = pick(left.length > 0 ? left : tower.groups[from], chance);
        run.last += ` ${group.join("+")}`;
      }
      begin(run, group, floor.at === "elite" ? 1 : 0, told);
    }
  }
}

function keepOffer(run, chance) {
  const sized = run.keeps.includes("smalllantern") || run.keeps.includes("greatlantern");
  const left = tower.keeps.filter((keep) => !run.keeps.includes(keep) && !(sized && (keep === "smalllantern" || keep === "greatlantern")));
  shuffle(left, chance);
  return left.slice(0, 3);
}
function giveKeeps(run, chance, told) { run.given = keepOffer(run, chance); toReward(run, told); }

function offerOf(chance, odds, count) {
  const offer = [];
  while (offer.length < count) {
    const at = roll(chance, 100), tier = at < odds[0] ? 1 : at < odds[0] + odds[1] ? 2 : 3;
    const name = pick(Object.keys(cards).filter((each) => cards[each].tier === tier), chance);
    if (!offer.includes(name)) offer.push(name);
  }
  return offer;
}
function cardOffer(run, chance, elite) {
  const floor = floorOf(run), { pool } = tower.climbs[run.climb];
  if (floor.offer) return [...floor.offer];
  if (pool) return poolOf(run, chance, 3);
  return offerOf(chance, tower.tiers[elite], 3);
}

function poolOf(run, chance, count) { const left = tower.climbs[run.climb].pool.filter((name) => !run.deck.includes(name)); shuffle(left, chance);
  // One of each color first, so that none is learned alone.
  const first = left.filter((name, i) => left.findIndex((other) => cards[other].c === cards[name].c) === i); return [...first, ...left.filter((name) => !first.includes(name))].slice(0, count); }

const vials = Object.keys(tower.vials);
function stock(run, chance) {
  const { prices } = tower;
  run.shop = {
    cards: (tower.climbs[run.climb].pool ? poolOf(run, chance, 4) : offerOf(chance, [45, 40, 15], 4)).map((name) => ({ name, cost: prices.card[cards[name].tier] })),
    keeps: keepOffer(run, chance).slice(0, 2).map((name) => ({ name, cost: prices.keep })),
    vials: tower.climbs[run.climb].novials ? [] : [0, 0].map(() => ({ name: pick(vials, chance), cost: prices.vial })),
    cut: prices.cut,
  };
  // The first shop anyone sees has cards alone, and one of them can be paid.
  if (tower.climbs[run.climb].novials) { run.shop.keeps = []; run.shop.cut = 0; run.shop.cards[0].cost = Math.min(run.shop.cards[0].cost, Math.max(1, run.coins)); }
}

/* A fight. */
function begin(run, group, elite, told) {
  const floor = floorOf(run), night = tower.nights[run.night], chance = { s: mix(run.seed, 3, run.floor) };
  const f = run.fight = {
    s: mix(run.seed, 4, run.floor), elite, turn: 0, shone: 0, mixed: 0, due: -1, oil: 0, guard: 0, might: 0, dim: 0,
    thorns: 0, sun: 0, eye: 0, halo: 0, theirs: 0, nextCards: 0, nextOil: 0, size: floor.lantern === 0 ? 0 : lanternSize(run),
    draw: [], hand: [], spent: [], lights: [], foes: [],
  };
  f.foes = group.map((kind) => {
    const foe = tower.foes[kind], [least, most] = foe.hp;
    let hp = Math.floor((least + roll(chance, most - least + 1)) * (floor.ease ?? night.hp) / 100);
    if (elite) hp = Math.floor(hp * (tower.climbs[run.climb].early?.[run.floor] ?? 100) / 100);
    if (run.twist === "shaded") hp = Math.floor(hp * 90 / 100);
    return { kind, hp, most: hp, guard: night.guard ?? 0, wound: 0, dim: 0, might: (floor.might ?? night.hit) + (run.twist === "bright" ? 2 : 0), thorns: foe.thorns ?? 0, step: floor.order || floor.set ? 0 : firstStep(foe, chance), half: 0, move: "" };
  });
  if (floor.order) f.draw = [...floor.order].reverse(); else { f.draw = run.deck.filter((card) => card !== floor.without); shuffle(f.draw, f); }
  if (run.keeps.includes("whetstone")) f.might = 1;
  run.at = "fight";
  told.push({ t: "fight", group });
  if (run.keeps.includes("whitewax")) f.lights.push({ c: "p", card: "" });
  if (run.keeps.includes("greatlantern")) f.lights.push({ c: "p", card: "" }, { c: "p", card: "" });
  for (; run.embers > 0; run.embers--) if (f.lights.length < f.size - 1) f.lights.push({ c: "p", card: "" });
  if ((run.twist === "shaded" || run.floor >= (night.shade ?? 99)) && f.lights.length < f.size - 1) f.lights.push({ c: "k", card: "" });
  startTurn(run, told);
  if (run.keeps.includes("bluecloak")) guardUp(run, 8, told);
}

const planOf = (foe) => { const of = tower.foes[foe.kind]; return foe.half ? of.half.plan : foe.step >= of.plan.length && of.after ? of.after : of.plan; };
function aim(foe) { const plan = planOf(foe); foe.move = plan[foe.step % plan.length]; }

/* Any place in what it does by turns, but never right after it drew breath. */
function firstStep(foe, chance) {
  const all = foe.plan.map((_, i) => i).filter((i) => i === 0 || foe.moves[foe.plan[i - 1]][0]?.[0] !== "charge");
  return pick(all, chance);
}

/** What a foe is about to do: its steps, with the numbers as they will be. */
export function intent(foe) {
  return tower.foes[foe.kind].moves[foe.move].map(([op, n, times]) => op === "hit" ? { op, n: hitBy(foe, n), times } : { op, n: n ?? 0, times: 1 });
}
const dimmed = (n, dim) => dim > 0 ? Math.floor(n * 3 / 4) : n;
const hitBy = (foe, n) => dimmed(n + foe.might, foe.dim);

function startTurn(run, told) {
  const f = run.fight;
  f.turn++; run.turns++; f.shone = 0;
  f.guard = 0;
  f.oil = 3 + (f.turn === 1 && run.keeps.includes("longwick") ? 1 : 0) + f.nextOil;
  const more = f.nextCards;
  f.nextCards = 0; f.nextOil = 0;
  // A fight can't be drawn out: past the twelfth turn the dark deepens, and all that is in it grows.
  if (f.turn > (tower.nights[run.night].deepens ?? tower.deepens)) for (const foe of standing(run)) { foe.might += 2; told.push({ t: "foemight", foe: f.foes.indexOf(foe), n: 2 }); }
  for (const foe of f.foes) if (foe.hp > 0) aim(foe);
  told.push({ t: "turn", turn: f.turn });
  const floor = floorOf(run);
  f.mixed = 0;
  draw(run, (floor.hand ?? 5) + f.eye + more + (f.turn === 1 && run.keeps.includes("longwick") ? 1 : 0), told);
  f.mixed = 0;
}

function draw(run, count, told) {
  const f = run.fight;
  for (let i = 0; i < count && f.hand.length < 9; i++) {
    if (f.draw.length === 0) {
      // Once in a turn, so that no hand goes round for ever.
      if (f.spent.length === 0 || f.mixed > 0) return;
      f.draw = f.spent; f.spent = []; f.mixed++;
      shuffle(f.draw, f);
      told.push({ t: "shuffle" });
    }
    const card = f.draw.pop();
    f.hand.push(card);
    told.push({ t: "draw", card });
  }
}

function guardUp(run, n, told) { run.fight.guard += n; told.push({ t: "guard", n, now: run.fight.guard }); }
const standing = (run) => run.fight.foes.filter((foe) => foe.hp > 0);

function strike(run, foe, n, told, by) {
  const f = run.fight;
  if (foe.hp <= 0) return;
  const whole = n + foe.wound, held = Math.min(foe.guard, whole), lost = Math.min(foe.hp, whole - held);
  foe.guard -= held; foe.hp -= lost;
  const at = f.foes.indexOf(foe);
  told.push({ t: "hit", foe: at, n: whole, held, lost, hp: foe.hp, by });
  if (foe.thorns > 0 && by === "card") hurt(run, foe.thorns, told, at);
  if (foe.hp === 0) {
    told.push({ t: "broken", foe: at });
    if (tower.foes[foe.kind].half) for (const each of standing(run)) { each.hp = 0; told.push({ t: "broken", foe: f.foes.indexOf(each) }); }
  }
  else if (tower.foes[foe.kind].half && !foe.half && foe.hp * 2 <= foe.most) {
    foe.half = 1; f.due = at;
  }
  return lost;
}

/* What comes of the night's half once what brought it there is over, so that a lantern about to shine still does. */
function halve(run, told) {
  const f = run.fight, at = f.due, foe = f.foes[at];
  f.due = -1;
  if (!foe || foe.hp <= 0) return;
  foe.step = 0;
  told.push({ t: "half", foe: at });
  for (const [op, k] of tower.foes[foe.kind].half.do) {
    if (op === "eclipse") { f.lights = []; told.push({ t: "eclipse" }); } else if (op === "might") foe.might += k;
  }
  aim(foe);
}

function hurt(run, n, told, foe) {
  const f = run.fight, held = Math.min(f.guard, n), lost = Math.min(run.hp, n - held);
  f.guard -= held; run.hp -= lost;
  told.push({ t: "hurt", n, held, lost, hp: run.hp, foe });
}

function put(run, c, card, told) {
  const f = run.fight;
  if (!f.size) return;
  f.lights.push({ c, card });
  told.push({ t: "light", c, card, at: f.lights.length - 1 });
  if (f.lights.length >= f.size) shine(run, told);
}

/** The lantern's runs of one color. A white one takes the color before it, or after it where it is first, and burns gold where it has neither; a shade parts them. */
export function runsOf(lights) {
  const colors = lights.map((light) => light.c);
  for (let i = 0; i < colors.length; i++) if (colors[i] === "p" && i > 0 && colors[i - 1] !== "k") colors[i] = colors[i - 1];
  for (let i = colors.length - 2; i >= 0; i--) if (colors[i] === "p" && colors[i + 1] !== "k") colors[i] = colors[i + 1];
  for (let i = 0; i < colors.length; i++) if (colors[i] === "p") colors[i] = "a";
  const runs = [];
  colors.forEach((c, at) => {
    const last = runs.at(-1);
    if (last && last.c === c && last.at + last.n === at) last.n++; else runs.push({ c, at, n: 1 });
  });
  return runs;
}
const lens = { r: "ruby", s: "sapphire", a: "amber" };
/** How long a run counts as, with the lens of its color. */
export const longOf = (run, { c, n }) => Math.min(5, n + (n > 1 && run.keeps.includes(lens[c]) ? 1 : 0) + (n === 3 && run.keeps.includes("smalllantern") ? 1 : 0));
/** What a run of the lantern gives as it shines. */
export function gives(run, { c, n }) {
  if (c === "k") return 0;
  const long = longOf(run, { c, n });
  let much = tower.shine[c][long];
  if (run.twist === "bright" && c !== "a") much = Math.floor(much * 3 / 2);
  if (c === "r" && run.fight) much = dimmed(much + run.fight.might, run.fight.dim);
  return much;
}

function shine(run, told) {
  const f = run.fight, runs = runsOf(f.lights);
  told.push({ t: "shine", runs, lights: f.lights });
  f.lights = [];
  f.shone++; run.shines++;
  let light = 0;
  for (const each of runs) {
    const much = gives(run, each);
    if (each.c === "r") for (const foe of standing(run)) light += strike(run, foe, much, told, "light") ?? 0;
    if (each.c === "r" && run.keeps.includes("needle")) for (const foe of standing(run)) woundIt(run, foe, 2, told);
    if (each.c === "s") { guardUp(run, much, told); light += much; }
    if (each.c === "a") {
      const long = longOf(run, each), oil = long >= 4 ? 1 + tower.whole.a[1] : long > 1 ? 1 : 0;
      // In the foes' turn it waits for the next of one's own.
      if (f.theirs) { f.nextCards += much; f.nextOil += oil; told.push({ t: "wait", cards: much, oil }); } else { draw(run, much, told); if (oil) pour(run, oil, told); }
    }
    // Four of one color give something of their own.
    if (each.c !== "k" && longOf(run, each) >= 4) {
      told.push({ t: "whole", c: each.c });
      if (each.c === "r") for (const foe of standing(run)) dimIt(run, foe, tower.whole.r[1], told);
      if (each.c === "s") for (const foe of standing(run)) light += strike(run, foe, tower.whole.s[1], told, "light") ?? 0;
    }
  }
  if (f.sun) for (const foe of standing(run)) light += strike(run, foe, f.sun, told, "light") ?? 0;
  if (f.halo) { guardUp(run, f.halo, told); light += f.halo; }
  if (f.shone === 1 && run.keeps.includes("bell")) { guardUp(run, 4, told); light += 4; }
  run.best = Math.max(run.best, light);
  for (const foe of standing(run)) if (tower.foes[foe.kind].rage) { foe.might += tower.foes[foe.kind].rage; told.push({ t: "foemight", foe: f.foes.indexOf(foe), n: tower.foes[foe.kind].rage }); }
  told.push({ t: "shone", light });
}
function dimIt(run, foe, n, told) { if (foe.hp > 0) { foe.dim += n; told.push({ t: "dim", foe: run.fight.foes.indexOf(foe), n }); } }
function pour(run, n, told) { run.fight.oil += n; told.push({ t: "oil", n }); }
function woundIt(run, foe, n, told) { if (foe.hp > 0) { foe.wound += n; told.push({ t: "wound", foe: run.fight.foes.indexOf(foe), n, now: foe.wound }); } }

export function play(run, index, target, told) {
  const f = run.fight, card = f.hand[index], is = face(card);
  f.hand.splice(index, 1);
  f.oil -= is.cost;
  told.push({ t: "play", card, index, target });
  const adds = perform(run, is.do, target, card, true, told);
  if (!is.once && !is.do.some(([op]) => op === "power")) f.spent.push(card);
  // Its light comes last, so that the lantern follows what the card did.
  kindle(run, [...Array(is.lights).fill(["add", is.c]), ...adds], card, told);
  if (f.due >= 0) halve(run, told);
}

/* Does what a card or a vial says, and answers the lights it adds. */
function perform(run, does, target, card, dims, told) {
  const f = run.fight, at = f.foes[target] ?? null, adds = [];
  const those = (who) => who === "one" ? [at] : standing(run);
  const hit = (foe, n) => strike(run, foe, dims ? dimmed(n + f.might, f.dim) : n, told, dims ? "card" : "vial");
  for (const [op, n, a, who] of does) {
    if (op === "hit") for (let i = 0; i < a; i++) for (const foe of those(who)) hit(foe, n);
    else if (op === "again") { if (f.shone > 0) hit(at, n); }
    else if (op === "hitwounds") hit(at, n + a * at.wound);
    else if (op === "hitlights") hit(at, n + a * f.lights.filter((light) => light.c === who).length);
    else if (op === "snuff") { if (f.lights.length > 0) { f.lights.pop(); told.push({ t: "snuff", at: f.lights.length }); } }
    else if (op === "white" || op === "cleanse") f.lights.forEach((light, i) => {
      const to = op === "white" ? (i === f.lights.length - 1 ? "p" : light.c) : light.c === "k" ? "s" : light.c;
      if (to !== light.c) { light.c = to; told.push({ t: "turned", at: i, c: to }); }
    });
    else if (op === "now") { if (f.lights.length > 0) shine(run, told); }
    else if (op === "guard") guardUp(run, n, told);
    else if (op === "guardlights") guardUp(run, n + a * f.lights.filter((light) => light.c === who).length, told);
    else if (op === "draw") draw(run, n, told);
    else if (op === "oil") pour(run, n, told);
    else if (op === "might") { f.might += n; told.push({ t: "might", n }); }
    else if (op === "heal") heal(run, n, told);
    else if (op === "wound") for (const foe of those(a)) woundIt(run, foe, n, told);
    else if (op === "dim") for (const foe of those(a)) dimIt(run, foe, n, told);
    else if (op === "power") { f[n] += a; told.push({ t: "power", key: n, n: a }); }
    else adds.push([op, n]);
  }
  return adds;
}

function kindle(run, adds, card, told) {
  const f = run.fight;
  for (const [op, c] of adds) {
    if (standing(run).length === 0 || run.hp === 0) return;
    if (op === "add") put(run, c, card, told);
    if (op === "copy") put(run, f.lights.length > 1 ? f.lights.at(-2).c : "p", card, told);
    if (op === "fill") while (f.lights.length > 0) put(run, "a", card, told);
  }
}

function heal(run, n, told) { const got = Math.min(n, run.most - run.hp); run.hp += got; told.push({ t: "heal", n: got, hp: run.hp }); }

function foesAct(run, told) {
  const f = run.fight;
  for (const foe of [...f.foes]) {
    if (foe.hp <= 0) continue;
    const at = f.foes.indexOf(foe);
    foe.guard = 0;
    told.push({ t: "act", foe: at, move: foe.move });
    for (const [op, n, times] of tower.foes[foe.kind].moves[foe.move]) {
      if (foe.hp <= 0 || run.hp <= 0) break;
      if (op === "hit") for (let i = 0; i < times && run.hp > 0 && foe.hp > 0; i++) {
        hurt(run, hitBy(foe, n), told, at);
        if (f.thorns) strike(run, foe, f.thorns, told, "thorns");
      }
      if (op === "guard") { foe.guard += n; told.push({ t: "foeguard", foe: at, n }); }
      if (op === "call") for (const kind of [n]) {
        const free = f.foes.findIndex((each) => each.hp <= 0 && each.kind === kind), young = { kind, hp: tower.foes[kind].hp[0], most: tower.foes[kind].hp[0], guard: 0, wound: 0, dim: 0, might: foe.might, thorns: 0, step: 0, half: 0, move: "" };
        const put = free >= 0 ? free : f.foes.length < 3 ? f.foes.length : -1;
        if (put >= 0) { f.foes[put] = young; aim(young); told.push({ t: "called", foe: put, kind }); }
      }
      if (op === "might") { foe.might += n; told.push({ t: "foemight", foe: at, n }); }
      if (op === "thorns") { foe.thorns += n; told.push({ t: "foethorns", foe: at, n }); }
      if (op === "dim") { f.dim += n; told.push({ t: "dimmed", n }); }
      if (op === "shade") for (let i = 0; i < n && standing(run).length > 0; i++) put(run, "k", "", told);
    }
    foe.step++;
    if (foe.dim > 0) foe.dim--;
    foe.wound = Math.floor(foe.wound * 2 / 3);
  }
}

function settle(run, told) {
  const f = run.fight;
  if (run.hp <= 0) {
    const again = tower.climbs[run.climb].revive;   // 1: always, 2: once
    if (!again || (again === 2 && run.risen > 0)) { run.at = "over"; told.push({ t: "lost" }); return true; }
    run.risen++;
    run.hp = Math.floor(run.most / 2);
    told.push({ t: "rekindled", hp: run.hp });
  }
  if (standing(run).length > 0) return false;
  told.push({ t: "cleared" });
  if (run.keeps.includes("bread")) heal(run, 5, told);
  if (run.twist === "thin") heal(run, 8, told);
  const chance = { s: mix(run.seed, 5, run.floor) }, elite = f.elite;
  run.fight = null;
  if (rowsOf(run) && run.floor < floorsOf(run)) {
    const [least, most] = tower.coins[elite ? "elite" : "fight"], n = least + roll(chance, most - least + 1);
    run.coins += n;
    told.push({ t: "coins", n });
    if (!tower.climbs[run.climb].novials && roll(chance, 100) < 35 && run.vials.length < 2) takeVial(run, pick(vials, chance), told);
  }
  run.given = elite && rowsOf(run) && run.floor < floorsOf(run) ? keepOffer(run, chance) : [];
  run.offer = run.floor === floorsOf(run) ? [] : cardOffer(run, chance, elite);
  toReward(run, told);
  return true;
}
function takeVial(run, vial, told) { if (run.vials.length < 2) { run.vials.push(vial); told.push({ t: "vial", vial }); } }
function toReward(run, told) {
  if (run.given.length > 0) run.at = "keep";
  else if (run.offer.length > 0) run.at = "cards";
  else climbOn(run, told);
}

/* What an event's choice does. A card to be chosen comes last. */
function happen(run, does, told) {
  const chance = { s: mix(run.seed, 7, run.floor) };
  for (const [op, n] of does) {
    if (op === "hp") { run.hp += n; told.push({ t: "hurt", n: -n, held: 0, lost: -n, hp: run.hp, foe: -1 }); }
    if (op === "heal") heal(run, n, told);
    if (op === "most") { run.most += n; if (n > 0) run.hp += n; run.hp = Math.min(run.hp, run.most); told.push({ t: "most", n }); }
    if (op === "coins") { run.coins += n; told.push({ t: "coins", n }); }
    if (op === "vials") for (let i = 0; i < n; i++) takeVial(run, pick(vials, chance), told);
    if (op === "polish") for (let i = 0; i < n; i++) {
      const left = run.deck.flatMap((card, at) => card.endsWith("+") ? [] : [at]);
      if (left.length > 0) polish(run, pick(left, chance), told);
    }
    if (op === "rare") { run.offer = offerOf(chance, [0, 0], 3); run.at = "cards"; return; }
    if (op === "keep") { giveKeeps(run, chance, told); return; }
    if (op === "choose") { run.choose = n; run.at = "choose"; return; }
  }
  climbOn(run, told);
}
function polish(run, at, told) { run.deck[at] += "+"; told.push({ t: "polish", card: run.deck[at] }); }
const fewest = 5;
/** Whether a deck's card can be cut, polished or copied. */
export const takes = (run, what, at) => at in run.deck && (what === "polish" ? !run.deck[at].endsWith("+") : what === "cut" ? run.deck.length > fewest : true);
function change(run, what, at, told) {
  if (what === "polish") polish(run, at, told);
  if (what === "cut") told.push({ t: "cut", card: run.deck.splice(at, 1)[0] });
  if (what === "copy") { run.deck.push(run.deck[at]); told.push({ t: "card", card: run.deck[at] }); }
}

/* Moves, as they are kept and sent: a letter and up to two numbers.
   p card.foe, q vial.foe, e end the turn; g lane; c card (c alone: none); k keepsake;
   r rest, u card to polish, s bank the embers; z twist; b card, w keepsake, v vial, t card to cut: in the shop; n leave it;
   o option; h card chosen; x give up. */
/** Whether a move can be made now. */
export function can(run, move) {
  const found = /^([a-z])(?:(0|[1-9]\d?)(?:\.(\d))?)?$/.exec(move);
  if (!found) return false;
  const what = found[1], a = found[2] === undefined ? -1 : Number(found[2]), b = found[3] === undefined ? -1 : Number(found[3]);
  const bare = a < 0, single = a >= 0 && b < 0;
  if (what === "x") return bare && run.at !== "over";
  switch (run.at) {
    case "fight": {
      const f = run.fight;
      if (what === "e") return bare;
      const [from, does] = what === "p" ? [f.hand, () => aimed(f.hand[a])] : what === "q" ? [run.vials, () => aimsVial(run.vials[a])] : [[], null];
      if (bare || a >= from.length || (what === "p" && face(f.hand[a]).cost > f.oil)) return false;
      return does() ? f.foes[b]?.hp > 0 : single;
    }
    case "twist": return what === "z" && single && a < run.offer.length;
    case "map": return what === "g" && single && ways(run).includes(a);
    case "cards": return what === "c" && (bare || (single && a < run.offer.length));
    case "keep": return what === "k" && single && a < run.given.length;
    case "rest": return ((what === "r" || what === "s") && bare) || (what === "u" && single && takes(run, "polish", a));
    case "shop": {
      if (what === "n") return bare;
      if (!single) return false;
      if (what === "t") return run.shop.cut > 0 && run.shop.cut <= run.coins && takes(run, "cut", a);
      const item = { b: run.shop.cards, w: run.shop.keeps, v: run.shop.vials }[what]?.[a];
      return !!item && item.cost > 0 && item.cost <= run.coins && (what !== "v" || run.vials.length < 2);
    }
    case "event": {
      const does = single && what === "o" ? tower.events[run.event][a] : undefined;
      return !!does && does.every(([op, n]) => op !== "hp" || run.hp + n > 0);
    }
    case "choose": return what === "h" && single && takes(run, run.choose, a);
  }
  return false;
}
export const aimsVial = (vial) => tower.vials[vial][0][3] === "one";

/** Makes one move and answers what came of it, or null where it can't be made. */
export function act(run, move) {
  if (!can(run, move)) return null;
  const told = [], [a, b] = move.length > 1 ? move.slice(1).split(".").map(Number) : [-1, -1];
  run.moves++;
  switch (move[0]) {
    case "x": run.at = "over"; run.fight = null; told.push({ t: "left" }); break;
    case "p": play(run, a, b ?? -1, told); settle(run, told); break;
    case "q": {
      const vial = run.vials.splice(a, 1)[0];
      told.push({ t: "drink", vial, target: b ?? -1 });
      kindle(run, perform(run, tower.vials[vial], b ?? -1, "", false, told), "", told);
      if (run.fight.due >= 0) halve(run, told);
      settle(run, told);
      break;
    }
    case "e": {
      const f = run.fight;
      f.spent.push(...f.hand); f.hand = [];
      told.push({ t: "end" });
      if (f.dim > 0) f.dim--;
      f.theirs = 1;
      foesAct(run, told);
      f.theirs = 0;
      if (f.due >= 0) halve(run, told);
      if (!settle(run, told)) startTurn(run, told);
      break;
    }
    case "g": run.path.push(a); arrive(run, told); break;
    case "k": run.keeps.push(run.given[a]); told.push({ t: "keep", keep: run.given[a] }); run.given = []; toReward(run, told); break;
    case "c": if (a >= 0) { run.deck.push(run.offer[a]); told.push({ t: "card", card: run.offer[a] }); } climbOn(run, told); break;
    case "r": heal(run, Math.floor(run.most * 3 / 10), told); climbOn(run, told); break;
    case "s": heal(run, Math.floor(run.most / 10), told); run.embers = 2; told.push({ t: "embers" }); climbOn(run, told); break;
    case "z": { const twist = run.offer[a]; run.offer = []; turnTo(run, twist, { s: mix(run.seed, 9) }); told.push({ t: "twist", twist }); climbOn(run, told); break; }
    case "u": polish(run, a, told); climbOn(run, told); break;
    case "b": { const item = run.shop.cards[a]; pay(run, item); run.deck.push(item.name); told.push({ t: "card", card: item.name }); break; }
    case "w": { const item = run.shop.keeps[a]; pay(run, item); run.keeps.push(item.name); told.push({ t: "keep", keep: item.name }); break; }
    case "v": { const item = run.shop.vials[a]; pay(run, item); takeVial(run, item.name, told); break; }
    case "t": run.coins -= run.shop.cut; run.shop.cut = 0; change(run, "cut", a, told); break;
    case "n": climbOn(run, told); break;
    case "o": happen(run, tower.events[run.event][a], told); break;
    case "h": change(run, run.choose, a, told); climbOn(run, told); break;
  }
  return told;
}
function pay(run, item) { run.coins -= item.cost; item.cost = 0; }

/** Floors climbed, the light of the best shine, and at the top what is left of life and how few turns it took. */
export function score(run) {
  const climbed = run.won ? run.floor : Math.max(0, run.floor - 1);
  const base = climbed * 100 + Math.min(run.best, 150) * 2 + (run.won ? 500 + run.hp * 10 + Math.max(0, 60 - run.turns) * 10 : 0);
  return Math.floor(base * tower.nights[run.night].pay / 100);
}
/** Every move that can be made. */
export function moves(run) {
  if (run.at === "over") return [];
  const all = ["e", "c", "r", "s", "n"], foes = run.fight?.foes.length ?? 0;
  for (const what of "gckwvoqpbuthz") for (let a = 0; a < Math.max(3, run.deck.length, 9); a++) {
    all.push(`${what}${a}`);
    if (what === "p" || what === "q") for (let b = 0; b < foes; b++) all.push(`${what}${a}.${b}`);
  }
  return all.filter((move) => can(run, move));
}
