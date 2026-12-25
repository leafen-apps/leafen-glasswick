// The rules, apart from drawing. worker/rules.go plays by the same ones, and
// tests/climbs.json holds the two to each other: change both or neither.
// All numbers are whole. A run is plain data; act() takes one move and tells
// what came of it, step by step, for the screen to show. What cards, keepsakes,
// foes and meetings do is data, in worker/tower: its README says what each
// step means.
import tower from "./tower.js";

export { tower };
/** Goes up with every change of the rules or of a number, here and in worker/rules.go. */
export const version = 2;
export const cards = tower.cards;
const handful = 9, crowd = 5, fewest = 5, swarm = 99, chain = 300;   // cards in a hand, foes in a fight, cards in a deck that can still be cut, moths, triggers in one move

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
/* So many parts of n; never below nothing. */
const part = (n, much, of) => n > 0 ? Math.floor(n * much / of) : 0;

/* Cards. A card in a deck is its name, with a + once polished. */
export const nameOf = (card) => card.replace("+", "");
export function face(card) {
  const name = nameOf(card), base = cards[name], up = card.endsWith("+") ? base.up ?? {} : {}, cost = up.cost ?? base.cost ?? 0;
  return {
    name, up: card.endsWith("+"), c: base.c, tier: base.tier, kind: base.kind ?? "", stuck: base.stuck === 1, x: base.cost === "x",
    cost: cost === "x" ? 0 : cost, lights: base.c === "n" ? 0 : base.lights ?? Math.max(1, base.cost === "x" ? 0 : base.cost ?? 0),
    once: (up.once ?? base.once) === 1, fleeting: (up.fleeting ?? base.fleeting) === 1, keeps: (up.keeps ?? base.keeps) === 1, first: (up.first ?? base.first) === 1,
    do: up.do ?? base.do ?? [], held: up.held ?? base.held ?? [], when: up.when ?? base.when ?? null,
  };
}
const whoAt = { hit: 3, wound: 2, dim: 2, smoulder: 2, sap: 2, strip: 1, shatter: 2 };
const aims = (does) => does.some((step) => step[0] === "again" || (whoAt[step[0]] && step[whoAt[step[0]]] === "one") || (step[0] === "if" && (aims(step[2]) || aims(step[3] ?? []))) || (step[0] === "toll" && aims(step[2])));
/** Whether a card is put on one foe. */
export const aimed = (card) => aims(face(card).do);
export const aimsVial = (vial) => aims(tower.vials[vial].do ?? []);
const lasts = (does) => does.some(([op]) => op === "power" || op === "always");
const canPolish = (card) => !card.endsWith("+") && !!cards[card].up;

/* What a climb is made of. */
const planOf = (run) => tower.climbs[run.climb];
export const heroOf = (run) => tower.heroes[run.hero];
const nightOf = (run) => tower.nights[run.night];
/** Which act a floor lies in, and how many floors came before that act. */
export function actOf(run, floor = run.floor) {
  let before = roundOf(run, floor) * around(run);
  for (const [act, floors] of planOf(run).acts ?? []) { if (floor <= before + floors) return { act, before, floors }; before += floors; }
  return { act: 1, before: 0, floors: (planOf(run).rows ?? planOf(run).floors).length };
}
const rowsOf = (run) => planOf(run).rows;
/* Without a top the parts below the last come round again and again, and each time all in them is stronger. */
const around = (run) => { const { acts } = planOf(run); return acts && more(run, "endless") ? acts.slice(0, -1).reduce((sum, [, floors]) => sum + floors, 0) : 0; };
/** The same as it is told: a tower without a top says so. */
export const topOf = (run) => around(run) ? "∞" : floorsOf(run);
export const roundOf = (run, floor = run.floor) => { const n = around(run); return n > 0 ? Math.floor((Math.max(1, floor) - 1) / n) : 0; };
/** How high it goes: the last act opens only to one who brings all three embers. */
export const floorsOf = (run) => { if (around(run)) return Infinity; const plan = planOf(run), all = (plan.rows ?? plan.floors).length; return plan.sparks && run.sparks.length < 3 ? all - plan.acts.at(-1)[1] : all; };

/** What keepsakes and twists change for good, added up. */
export function more(run, what) {
  let sum = 0;
  for (const keep of run.keeps) sum += tower.keeps[keep].more?.[what] ?? 0;
  for (const twist of run.twists) sum += tower.twists[twist].more?.[what] ?? 0;
  return sum;
}

/** The twists that change anything there: the short tower has one boss alone, and its top. */
export const twistsFor = (climb) => Object.keys(tower.twists).filter((twist) => climb === "tower" || !tower.twists[twist].more?.two && !tower.twists[twist].more?.endless);

/** Begins a climb. pick lets a twist be chosen, of three. */
export function newRun(seed, { climb = "full", hero = "wick", night = 0, twists = [], pick: free = false } = {}) {
  const plan = tower.climbs[climb], is = tower.heroes[hero];
  const hp = plan.hp ?? is.hp;
  const run = {
    seed: seed >>> 0, climb, hero, night, twists: [], path: [], floor: 0, at: "", hp, most: hp, coins: plan.coins ?? 0, deck: [...plan.start ?? is.start], keeps: [], vials: [],
    offer: [], shown: [], given: [], todo: [], back: "", shop: null, event: "", choose: "", last: [], embers: 0, sparks: [], risen: 0, cuts: 0, luck: 0, tally: {}, within: [], fight: null, turns: 0, shines: 0, best: 0, moves: 0, won: false,
  };
  if (!plan.start && is.keep) run.keeps.push(is.keep);
  const told = [];
  if (free) { const three = twistsFor(climb).filter((twist) => !tower.twists[twist].own); shuffle(three, { s: mix(seed, 1) }); run.offer = three.slice(0, 3); run.at = "twist"; return run; }
  // One of the cards of the climb before comes along into the next.
  if (plan.bring) { const last = tower.climbs[plan.bring], names = last.pool ?? last.cards; run.offer = [...names, ...names.map((name) => `${name}+`)]; }
  for (const twist of twists) turnTo(run, twist, told);
  // A deck of another kind is laid out before anything is added to it.
  const first = (step) => step[0] === "heap" ? 0 : step[0] === "draft" ? 1 : 2; run.todo.sort((a, b) => first(a) - first(b));
  onward(run, told);
  return run;
}
/* What a twist changes from the start. */
function turnTo(run, twist, told) {
  run.twists.push(twist);
  run.todo.push(...tower.twists[twist].start ?? []);
}

/* The map. */
let drawn = { key: "", map: null };
/** The tower's map: for each floor what its places are, and which of the next floor's each leads to. */
export function mapOf(run) {
  const n = around(run), rounds = n > 0 ? Math.floor(run.path.length / n) + 1 : 1, strong = more(run, "strong"), key = `${run.climb}.${run.seed}.${n && rounds}.${strong}`;
  if (drawn.key === key) return drawn.map;
  const map = []; for (let round = 0; round < rounds; round++) map.push(...mapFor(run, n > 0 ? rowsOf(run).slice(0, n) : rowsOf(run), round, strong));
  if (n > 0) for (let floor = n; floor <= map.length; floor += n) map[floor - 1][0].to = [0, 1, 2, 3];
  drawn = { key, map };
  return map;
}
function mapFor(run, rows, round, strong) {
  const chance = { s: round > 0 ? mix(run.seed, 2, round) : mix(run.seed, 2) }, plan_ = planOf(run);
  const map = rows.map((each) => { const kinds = [...(Array.isArray(each[0]) ? pick(each, chance) : each)]; shuffle(kinds, chance); return kinds.map((kind) => ({ kind, to: [] })); });
  map.forEach((row, floor) => {
    const next = map[floor + 1];
    if (!next) return;
    if (next.length === 1) { for (const place of row) place.to = [0]; return; }
    if (row.length === 1) { row[0].to = next.map((_, lane) => lane); return; }
    row.forEach((place, lane) => { place.to = [lane]; });
    for (let lane = 0; lane < row.length - 1; lane++) {
      const way = plan_.across ? 1 + roll(chance, 4) : roll(chance, 5);          // one way across between two lanes, so that no two cross
      if (way === 1 || way === 2) row[lane].to.push(lane + 1);
      if (way === 3 || way === 4) row[lane + 1].to.unshift(lane);
    }
  });
  // Some places of a fight are a strong foe's, from the sixth floor of each part.
  if (strong > 0) { const other = { s: mix(run.seed, 13, round) }; map.forEach((row, floor) => row.forEach((place) => { if (place.kind === "fight" && floor % 16 >= 5 && roll(other, 100) < strong) place.kind = "elite"; })); }
  return map;
}
/** The lanes that can be gone to from here. */
export function ways(run) {
  if (run.at !== "map") return [];
  const map = mapOf(run);
  if (more(run, "wings") > 0 && map[run.path.length]) return map[run.path.length].map((_, lane) => lane);
  return run.path.length === 0 ? map[0].map((_, lane) => lane) : map[run.path.length - 1][run.path.at(-1)].to;
}
const groupsOf = (run, key, act = actOf(run).act) => (planOf(run).acts ? tower.acts[act][key] : undefined) ?? tower.groups[key];
/** Who waits at the top of an act: known from the start. */
export function bossGroup(run, act = actOf(run, Math.max(1, run.floor)).act, second = 0) { const all = groupsOf(run, "boss", act); return all[(mix(run.seed, 8, act) + second) % all.length]; }
export const bossOf = (run, act) => bossGroup(run, act).find((kind) => tower.foes[kind].turns?.some((turn) => turn.half)) ?? bossGroup(run, act)[0];
/** What the floor being played is. */
export const floorOf = (run) => rowsOf(run) ? { at: mapOf(run)[run.floor - 1][run.path.at(-1)].kind, ...planOf(run).all, without: planOf(run).without?.[run.floor] } : planOf(run).floors[run.floor - 1];

/* A climb is kept up to 6,000 moves; this leaves room for a last fight. */
const endlessMoves = 5600;
/* On the way. What is still to be done there waits in todo; a choice stops it, and its answer goes on with it. */
function onward(run, told) {
  for (;;) {
    if (run.given.length > 0) { run.at = "keep"; return; }
    if (run.offer.length > 0) { run.at = "cards"; return; }
    if (run.choose) { if (run.deck.some((_, at) => takes(run, run.choose, at))) { run.at = "choose"; return; } run.choose = ""; }
    if (run.todo.length === 0) break;
    const [op] = run.todo[0];
    wayStep(run, run.todo.shift(), told);
    if (run.hp <= 0 && !run.fight) { run.hp = 0; if (!saved(run, told)) { run.at = "over"; told.push({ t: "lost" }); return; } }
    if (run.fight || op === "go") return;
  }
  if (run.back) { run.at = run.back; return; }
  run.event = ""; run.shop = null;
  if (run.floor > 0 && run.floor === floorsOf(run)) { run.at = "over"; run.won = true; told.push({ t: "won" }); return; }
  // What has no top ends where no more of it can be kept.
  if (around(run) && run.moves >= endlessMoves) { run.at = "over"; run.won = true; told.push({ t: "won" }); return; }
  if (rowsOf(run)) { run.at = "map"; return; }
  arrive(run, told);
}
/* The chance of this place. Several of one place's draws differ by how much was drawn before. */
const wayChance = (run, what) => ({ s: mix(run.seed, what, run.floor, run.moves) });

function wayStep(run, [op, n, a, b], told) {
  const chance = wayChance(run, 7);
  switch (op) {
    case "hp": case "lose": { const lost = op === "hp" ? -n : n; run.hp -= Math.min(run.hp, lost); told.push({ t: "hurt", n: lost, held: 0, lost, hp: run.hp, foe: -1 }); break; }
    case "heal": heal(run, n, told); break;
    case "healall": heal(run, run.most, told); break;
    case "healpart": heal(run, part(run.most, n, 100), told); break;
    case "most": growMost(run, n, told); break;
    case "mostpart": run.most = Math.max(1, part(run.most, n, 100)); run.hp = Math.min(run.hp, run.most); told.push({ t: "most", n: 0 }); break;
    case "coins": gainCoins(run, n, told); break;
    case "vials": for (let i = 0; i < n; i++) takeVial(run, pickVial(run, chance), told); break;
    case "vial": takeVial(run, n, told); break;
    case "polish": for (let i = 0; i < n; i++) { const left = run.deck.flatMap((card, at) => canPolish(card) ? [at] : []); if (left.length > 0) polish(run, pick(left, chance), told); } break;
    case "polishall": run.deck = run.deck.map((card) => canPolish(card) ? `${card}+` : card); break;
    case "swap": for (let i = 0; i < n; i++) {   // some of the first cards are others
      const firsts = run.deck.flatMap((card, at) => cards[nameOf(card)].tier === 0 ? [at] : []);
      if (firsts.length > 0) run.deck[pick(firsts, chance)] = offerOf(run, chance, tower.odds.fight, 1)[0];
    } break;
    case "rare": run.offer = offerOf(run, chance, tower.odds.boss, 3); break;
    case "cards": run.offer = offerOf(run, chance, n ? [1, 2, 3].map((tier) => tier === n ? 100 : 0) : tower.odds.fight, 3); break;
    case "anycards": run.offer = offerOf(run, chance, [0, 100, 0], 3, true); break;
    case "card": gainCard(run, n, told); break;
    case "keep": run.given = keepOffer(run, chance, n === "boss" ? "boss" : "chest", 3); break;
    case "gain": if (typeof n === "string" && n !== "boss") takeKeep(run, n, told); else for (let i = 0; i < (n === "boss" ? 1 : n ?? 1); i++) { const [keep] = keepOffer(run, chance, n === "boss" ? "boss" : "chest", 1); if (keep) takeKeep(run, keep, told); } break;
    case "losekeep": { const left = run.keeps.filter((keep) => tower.keeps[keep].tier > 0); if (left.length > 0) { const keep = pick(left, chance); run.keeps = run.keeps.filter((each) => each !== keep); told.push({ t: "losekeep", keep }); } break; }
    case "choose": if ((a ?? 1) > 1) run.todo.unshift(["choose", n, a - 1]); run.choose = n; break;
    case "cutburdens": { const left = run.deck.filter((card) => face(card).kind !== "burden"); if (left.length < run.deck.length) { run.deck = left; told.push({ t: "cut", card: "" }); } break; }
    case "fight": begin(run, n, a ?? "event", told); break;
    case "odds": run.todo.unshift(...(roll(chance, 100) < n ? a : b ?? [])); break;
    case "go": run.event = n; run.at = "event"; break;
    case "draft": if (!run.twists.some((twist) => tower.twists[twist].start?.[0][0] === "heap")) run.deck = []; run.todo.unshift(...Array.from({ length: n }, () => ["cards"])); break;
    case "heap": run.deck = []; for (let i = 0; i < n; i++) run.deck.push(...offerOf(run, chance, tower.odds.fight, 1)); break;
    case "embers": run.embers = n; told.push({ t: "embers" }); break;
  }
}
/* What keepsakes do on the way. */
function fireWay(run, on, told) {
  if (run.within.includes(on)) return;   // what it did can't set it off again
  run.within.push(on);
  // Keepsakes first, then the rules of this climb.
  for (const [keep, is] of [...run.keeps.map((keep) => [keep, tower.keeps[keep]]), ...run.twists.map((twist) => [twist, tower.twists[twist]])]) for (const [i, each] of doesOf(is).entries()) {
    if (each.on !== on || !counts(run, `${keep}${i}`, each)) continue;
    told.push({ t: "fired", keep });
    for (const step of each.do) wayStep(run, step, told);
  }
  run.within.pop();
}
const doesOf = (is) => is.does ?? (is.on ? [is] : []);
/* Whether what comes each so many times, or only so many times, comes now. */
function counts(run, key, { every, uses }) {
  if (!every && !uses) return true;
  const n = (run.tally[key] ?? 0) + 1;
  if (uses && n > uses) return false;
  run.tally[key] = every ? n % every : n;
  return !every || n % every === 0;
}
function takeKeep(run, keep, told) {
  run.keeps.push(keep);
  told.push({ t: "keep", keep });
  for (const each of doesOf(tower.keeps[keep])) if (each.on === "take") run.todo.unshift(...each.do);
}
/** In the first towers a card that is taken stands in the place of a plain one: which of the deck it is, or -1. */
export function leaves(run, card) {
  if (!planOf(run).trade) return -1;
  const many = (name) => run.deck.filter((each) => each === name).length, own = { r: "slash", s: "ward" }[cards[nameOf(card)].c];
  const name = own && many(own) > 0 ? own : many("ward") > many("slash") ? "ward" : "slash";
  return run.deck.indexOf(name);
}
function gainCard(run, card, told) { run.deck.push(card); told.push({ t: "card", card }); fireWay(run, "card", told); }
function gainCoins(run, n, told) {
  if (n > 0) { if (more(run, "nocoins")) return; n += part(n, Math.max(-100, more(run, "coins")), 100) || 0; }
  n = Math.max(n, -run.coins); run.coins += n; told.push({ t: "coins", n });
}
function growMost(run, n, told) { run.most = Math.max(1, run.most + n); if (n > 0) run.hp += n; run.hp = Math.min(run.hp, run.most); told.push({ t: "most", n }); }
export const vialRoom = (run) => Math.max(1, (planOf(run).vials ?? 2) + more(run, "vials") );
function pickVial(run, chance) {
  const at = roll(chance, 100), tier = at < 60 ? 1 : at < 88 ? 2 : 3, own = planOf(run).vialsof ?? Object.keys(tower.vials).filter((vial) => (tower.vials[vial].hero ?? run.hero) === run.hero), all = own.filter((vial) => planOf(run).vialsof || tower.vials[vial].tier === tier);
  return pick(all.length > 0 ? all : own, chance);
}
function takeVial(run, vial, told) { if (run.vials.length < vialRoom(run)) { run.vials.push(vial); told.push({ t: "vial", vial }); } }

/* What one finds on a floor: where nobody knows what waits, now and then it is a fight, a chest or a shop. */
function found(run) {
  const floor = floorOf(run); if (floor.at !== "event" || !planOf(run).acts) return floor;
  const at = roll({ s: mix(run.seed, 14, run.floor) }, 100);
  return { ...floor, at: at < 9 && foesOn(run) ? "fight" : at < 14 ? "chest" : at < 18 ? "shop" : "event" };
}
const foesOn = (run) => { const { foes } = planOf(run), n = around(run); return foes[n > 0 ? (run.floor - 1) % n : run.floor - 1]; };
function arrive(run, told) {
  run.floor++; run.back = "";
  const chance = { s: mix(run.seed, 6, run.floor) }, { act, before } = actOf(run), floor = found(run);
  told.push({ t: "floor", floor: run.floor, kind: floor.at });
  if (run.floor === before + 1 && run.floor > 1) told.push({ t: "place", act });
  fireWay(run, "floor", told);
  switch (floor.at) {
    case "rest": if (more(run, "cold")) { chest(run, chance, told); break; } fireWay(run, "rest", told); run.at = "rest"; return;
    case "chest": chest(run, chance, told); break;
    case "shop": if (more(run, "noshop")) break; fireWay(run, "shop", told); stock(run, chance); run.at = "shop"; run.back = "shop"; return;
    case "event": {
      fireWay(run, "event", told);
      const open = Object.keys(tower.events).filter((name) => { const is = tower.events[name]; return !is.page && (planOf(run).events?.includes(name) ?? (is.acts ?? [1]).includes(Math.min(3, act))) && (!is.when || wayHolds(run, is.when)); });
      const left = open.filter((name) => !run.last.includes(name));
      run.event = pick(left.length > 0 ? left : open, chance);
      run.last.push(run.event);
      run.at = "event"; return;
    }
    default: {
      let group = floor.group ?? (floor.at === "boss" ? bossGroup(run) : undefined);
      if (!group) {
        const from = groupsOf(run, floor.at === "fight" ? foesOn(run) : elitesOf(run) ?? floor.at), left = from.filter((each) => !run.last.includes(each.join("+")));
        group = pick(left.length > 0 ? left : from, chance);
        run.last.push(group.join("+"));
      }
      begin(run, group, floor.at, told); return;
    }
  }
  onward(run, told);
}
const elitesOf = (run) => { const { elites } = planOf(run); return typeof elites === "object" ? elites[run.floor] : elites; };
function chest(run, chance, told) { fireWay(run, "chest", told); run.given = keepOffer(run, chance, "chest", 3); }
/** What a way of a meeting asks for. */
export function wayHolds(run, [what, k]) {
  if (what === "coins") return run.coins >= k;
  if (what === "hp") return run.hp >= k;
  if (what === "keeps") return run.keeps.filter((keep) => tower.keeps[keep].tier > 0).length >= k;
  if (what === "burdens") return run.deck.some((card) => face(card).kind === "burden");
  if (what === "vials") return run.vials.length >= k;
  return true;
}
/** The ways of the meeting one is at: what each asks and does. */
export const waysOf = (run) => tower.events[run.event].ways.map((way) => Array.isArray(way) ? { do: way } : way);

/* Offers. */
function keepOffer(run, chance, from, count) {
  const only = planOf(run).keeps, free = (keep) => { const is = tower.keeps[keep]; return !run.keeps.includes(keep) && (is.hero ?? run.hero) === run.hero && !(is.not ?? []).some((other) => run.keeps.includes(other)); };
  const all = (only ?? Object.keys(tower.keeps)).filter(free), offer = [];
  const odds = { chest: [50, 34, 16], boss: null, shop: null }[from];
  for (let tries = 0; offer.length < count && tries < 60; tries++) {
    const at = odds && !only ? roll(chance, 100) : 0, tier = from === "boss" ? 4 : from === "shop" ? 5 : at < odds[0] ? 1 : at < odds[0] + odds[1] ? 2 : 3;
    const left = all.filter((keep) => !offer.includes(keep) && (only || tower.keeps[keep].tier === tier));
    if (left.length > 0) offer.push(pick(left, chance));
  }
  return offer;
}
/* Which cards of a tier can come. any: those that are nobody's. */
const cardsOf = (run, tier, any) => planOf(run).cards?.filter((name) => cards[name].tier === tier) ?? Object.keys(cards).filter((name) => { const is = cards[name]; return is.tier === tier && !is.kind && (any ? !is.hero : is.hero === run.hero || (more(run, "strangers") > 0 && !!is.hero)); });
function offerOf(run, chance, odds, count, any = false) {
  const offer = [];
  for (let tries = 0; offer.length < count && tries < 90; tries++) {
    const luck = odds[2] < 100 && odds[2] > 0 ? run.luck : 0, at = roll(chance, 100), tier = at < odds[2] + luck ? 3 : at < odds[2] + luck + odds[1] ? 2 : 1;
    const strange = any || (!planOf(run).cards && tier > 1 && roll(chance, 100) < tower.odds.any), list = cardsOf(run, tier, strange);
    if (list.length === 0) continue;
    const name = pick(list, chance), chanceUp = tower.odds.polished[planOf(run).acts ? actOf(run, Math.max(1, run.floor)).act - 1 : 0];
    // Where one learns, what was offered once comes again only when there is nothing newer.
    if (offer.some((card) => nameOf(card) === name) || (planOf(run).cards && tries < 60 && run.shown.includes(name))) continue;
    if (luck || odds[2] < 100) run.luck = tier === 3 ? 0 : tier === 1 ? Math.min(20, run.luck + 1) : run.luck;
    offer.push(chanceUp > 0 && tier < 3 && canPolish(name) && roll(chance, 100) < chanceUp ? `${name}+` : name);
  }
  return offer;
}
function cardOffer(run, chance, kind) {
  const floor = floorOf(run), { pool } = planOf(run), count = Math.max(1, 3 + more(run, "offer"));
  if (floor.offer) return [...floor.offer];
  const named = planOf(run).offers?.[run.floor]; if (named) return shownNow(run, named.filter((name) => !run.deck.some((card) => nameOf(card) === name)));
  if (pool) return poolOf(run, chance, 3);
  const offer = offerOf(run, chance, more(run, "rares") ? tower.odds.boss : tower.odds[kind] ?? tower.odds.fight, count);
  if (planOf(run).cards) shownNow(run, offer.map(nameOf));
  return offer;
}
/* What was offered once comes again only when there is nothing newer. */
function shownNow(run, names) { run.shown = [...run.shown, ...names]; return names; }
function poolOf(run, chance, count) {
  const all = planOf(run).pool.filter((name) => !run.deck.some((card) => nameOf(card) === name)), fresh = all.filter((name) => !run.shown.includes(name)), left = fresh.length >= count ? fresh : all; shuffle(left, chance);
  // One of each color first, so that none is learned alone.
  const first = left.filter((name, i) => left.findIndex((other) => cards[other].c === cards[name].c) === i);
  return shownNow(run, [...first, ...left.filter((name) => !first.includes(name))].slice(0, count));
}
function stock(run, chance) {
  const { prices } = tower, plan = planOf(run), [own, strange, keeps, vials] = plan.stock ?? [4, 0, 2, 2], simple = !!plan.start;
  const much = Math.max(20, 100 + more(run, "price")), cost = (n) => part(simple ? n : part(n, 90 + roll(chance, 21), 100), much, 100);
  const names = plan.pool ? poolOf(run, chance, own) : [...offerOf(run, chance, tower.odds.shop, own), ...(strange ? offerOf(run, chance, [0, 70, 30], strange, true) : [])];
  const found = keeps === 0 ? [] : keepOffer(run, chance, "chest", simple ? keeps : keeps - 1), special = simple || keeps === 0 ? [] : keepOffer(run, chance, "shop", 1);
  run.shop = {
    cards: names.map((name) => ({ name, cost: cost(prices.card[cards[nameOf(name)].tier]) })),
    keeps: [...found, ...special].map((name) => ({ name, cost: cost(prices.keep[tower.keeps[name].tier]) })),
    vials: Array.from({ length: vials }, () => pickVial(run, chance)).map((name) => ({ name, cost: cost(prices.vial[tower.vials[name].tier]) })),
    cut: part(prices.cut + run.cuts * prices.cutmore, much, 100),
  };
  // The first shop anyone sees has cards alone, and one of them can be paid.
  if (plan.novials) { run.shop.cut = 0; run.shop.cards[0].cost = Math.min(run.shop.cards[0].cost, Math.max(1, run.coins)); }
}

/* A fight. kind: "fight", "elite", "boss", or "event" for one met by the way. */
function begin(run, group, kind, told) {
  const floor = kind === "event" ? { at: "event" } : floorOf(run), night = nightOf(run), size = floor.lantern === 0 ? 0 : lanternSize(run);
  const f = run.fight = {
    s: mix(run.seed, 4, run.floor, run.at === "fight" ? 1 : 0), kind, second: 0, turn: 0, shone: 0, blazes: 0, mixed: 0, due: [], theirs: 0, ending: 0,
    oil: 0, guard: 0, might: 0, surge: 0, firm: 0, thorns: 0, dim: 0, frail: 0, sun: 0, eye: 0, halo: 0, lamp: 0, moths: 0, glass: 0, stay: 0, twice: 0, hurts: 0, fired: 0,
    played: 0, red: 0, blue: 0, gold: 0, nextCards: 0, nextOil: 0, size, free: [], nexts: [], always: [], tolls: [], did: {}, within: [], job: null, ask: null,
    draw: [], hand: [], spent: [], burnt: [], lights: [], foes: [],
  };
  const chance = { s: mix(run.seed, 3, run.floor, run.moves) };
  for (const each of group) f.foes.push(newFoe(run, each, kind, floor, chance));
  if (floor.order) f.draw = [...floor.order].reverse();
  else {
    f.draw = run.deck.filter((card) => card !== floor.without); shuffle(f.draw, f);
    const first = f.draw.filter((card) => face(card).first); if (first.length > 0) f.draw = [...f.draw.filter((card) => !face(card).first), ...first];
  }
  run.at = "fight";
  told.push({ t: "fight", group });
  if (size) {
    for (; run.embers > 0; run.embers--) if (f.lights.length < size - 1) f.lights.push({ c: "p", card: "" });
    const shades = kind === "boss" && night.gloom ? night.gloom : more(run, "shade") > 0 || (kind !== "event" && run.floor - actOf(run).before >= (night.shade ?? 99)) ? 1 : 0;
    for (let i = 0; i < shades && f.lights.length < size - 1; i++) f.lights.push({ c: "k", card: "" });
  }
  startTurn(run, told);
}
export const lanternSize = (run) => Math.max(2, Math.min(7, (planOf(run).start ? 4 : heroOf(run).size ?? 4) + more(run, "size")));

/* What a foe is, on this night. */
export const kindOf = (foe) => (foe.hard ? tower.hards[foe.kind] : undefined) ?? tower.foes[foe.kind];
function newFoe(run, kind, how, floor, chance) {
  const night = nightOf(run), hard = (night.hard ?? 0) > ({ elite: 1, boss: 2 }[how] ?? 0) ? 1 : 0, is = kindOf({ kind, hard }), [least, most] = is.hp;
  let hp = part(least + (chance ? roll(chance, most - least + 1) : 0), floor.ease ?? night.hp, 100);
  if (how === "elite") hp = part(hp, (planOf(run).early?.[run.floor] ?? 100) + (night.elite ?? 0), 100);
  if (how === "boss") hp = part(hp, 100 + (night.boss ?? 0), 100);
  const round = roundOf(run);
  hp = Math.max(1, part(part(hp, 100 + more(run, "foehp"), 100), 100 + 80 * round, 100));
  return {
    kind, hard, hp, most: hp, guard: (is.shell ?? 0) + (night.guard ?? 0), wound: 0, dim: 0, smoulder: 0, might: (floor.might ?? night.hit) + more(run, "foemight") + 4 * round, thorns: is.thorns ?? 0,
    step: chance && !floor.order && !floor.set ? firstStep(is, chance) : 0, phase: 0, half: 0, asleep: is.sleep ?? 0, took: 0, counted: 0, loot: 0, prev: "", same: 0, move: "",
  };
}
const turnsOf = (foe) => kindOf(foe).turns ?? [];
function aim(run, foe) {
  if (foe.asleep > 0) { foe.move = ""; return; }
  const is = kindOf(foe), turn = foe.phase > 0 ? turnsOf(foe)[foe.phase - 1] : null, plan = turn?.plan ?? (foe.step >= is.plan?.length && is.after ? is.after : is.plan);
  if (is.odds && !turn?.plan) {
    // By chance, but never the same three times on end.
    const all = Object.entries(is.odds).filter(([name]) => !(foe.same >= 2 && name === foe.prev));
    let at = roll(run.fight, all.reduce((sum, [, n]) => sum + n, 0)), next = all[0][0];
    if (foe.step === 0 && is.open) next = is.open; else for (const [name, n] of all) { if (at < n) { next = name; break; } at -= n; }
    foe.same = next === foe.prev ? foe.same + 1 : 1; foe.prev = next; foe.move = next;
    return;
  }
  foe.move = plan[foe.step % plan.length];
}
/* Any place in what it does by turns, but never right after it drew breath, nor as it runs. */
function firstStep(is, chance) {
  if (is.odds || is.sleep) return 0;
  const all = is.plan.map((_, i) => i).filter((i) => i === 0 || !["charge", "call"].includes(is.moves[is.plan[i - 1]][0]?.[0])).filter((i) => is.moves[is.plan[i]][0]?.[0] !== "flee");
  return pick(all, chance);
}
/** What a foe is about to do: its steps, with the numbers as they will be. */
export function intent(foe) {
  if (!foe.move) return [];
  return kindOf(foe).moves[foe.move].map(([op, n, times]) => op === "hit" ? { op, n: hitBy(foe, n), times: times ?? 1 } : op === "charge" ? { op, n: afterBreath(foe), times: 1 } : { op, n: typeof n === "number" ? n : 0, times: 1, what: typeof n === "string" ? n : "" });
}
/** How hard the blow is that a deep breath is drawn for. */
function afterBreath(foe) {
  const plan = (foe.phase > 0 ? turnsOf(foe)[foe.phase - 1]?.plan : null) ?? kindOf(foe).plan, next = plan && kindOf(foe).moves[plan[(foe.step + 1) % plan.length]];
  return (next ?? []).reduce((sum, [op, n, times]) => op === "hit" ? sum + (n + foe.might) * (times ?? 1) : sum, 0);
}
const dimmed = (n, dim) => dim > 0 ? part(n, 3, 4) : Math.max(0, n);
const hitBy = (foe, n) => dimmed(n + foe.might, foe.dim);
const standing = (run) => run.fight.foes.filter((foe) => foe.hp > 0);

function startTurn(run, told) {
  const f = run.fight, floor = f.kind === "event" ? {} : floorOf(run);
  f.turn++; run.turns++;
  Object.assign(f, { shone: 0, played: 0, red: 0, blue: 0, gold: 0, twice: 0, free: [], mixed: 0, ending: 0, guard: Math.min(f.guard, more(run, "keepguard")) });
  f.oil = Math.max(0, (more(run, "keepoil") ? f.oil : 0) + 3 + more(run, "oil") + f.lamp + f.nextOil - (f.turn === 1 ? nightOf(run).damp ?? 0 : 0));
  const cards_ = (floor.hand ?? 5) + more(run, "hand") + f.eye + f.nextCards + (f.turn === 1 ? more(run, "first") : 0);
  f.nextCards = 0; f.nextOil = 0;
  // A fight can't be drawn out: past some turns the dark deepens, and all that is in it grows.
  if (f.turn > (planOf(run).deepens?.[f.kind] ?? tower.deepens) - (nightOf(run).deepens ?? 0)) for (const foe of standing(run)) mightFoe(run, foe, 2, told);
  for (const foe of standing(run)) { foe.took = 0; aim(run, foe); }
  told.push({ t: "turn", turn: f.turn });
  if (planOf(run).trade) mingle(f, Math.max(1, cards_));
  draw(run, Math.max(1, cards_), told, true);
  f.mixed = 0;
  // On windy nights a flame goes out now and then.
  const { gust } = nightOf(run); if (gust && f.turn % gust === 0 && f.lights.length > 0) { f.lights = f.lights.slice(0, -1); told.push({ t: "snuff", at: f.lights.length }); }
  if (f.tolls.length > 0) nearer(run, 1, told);
  const nexts = f.nexts; f.nexts = [];
  for (const does of nexts) resolve(run, does, {}, told);
  const later = [];
  if (f.turn === 1) fire(run, "fight", told, later);
  fire(run, "turn", told, later);
  if (f.due.length > 0) halve(run, told);
  // What a keepsake asks for as the turn begins is asked once all of the hand is there.
  if (later.length === 0 || standing(run).length === 0 || run.hp <= 0) return;
  f.job = { card: "", steps: later, on: { target: -1, x: 0, strong: false, by: "keep", adds: [], card: "" }, lights: 0 };
  work(run, told);
}

/* In the first towers no hand comes that is all but one color: the lowest of those gives way to the next of another. */
function mingle(f, count) {
  const from = f.draw.length - count; if (from <= 0) return;
  const top = f.draw.slice(from).map((card) => face(card).c), same = top.find((c) => top.filter((each) => each === c).length >= Math.max(3, count - 1));
  if (!same) return;
  const out = from + top.indexOf(same);
  for (let at = from - 1; at >= 0; at--) if (face(f.draw[at]).c !== same) { [f.draw[at], f.draw[out]] = [f.draw[out], f.draw[at]]; return; }
}
function draw(run, count, told, start = false) {
  const f = run.fight;
  if (!start && more(run, "nodraw")) return;
  if (f.theirs) { f.nextCards += count; told.push({ t: "wait", cards: count, oil: 0 }); return; }   // in the foes' turn it waits for the next of one's own
  for (let i = 0; i < count && f.hand.length < handful; i++) {
    if (f.draw.length === 0) {
      // Once in a turn, so that no hand goes round for ever.
      if (f.spent.length === 0 || f.mixed > 0) return;
      f.draw = f.spent; f.spent = []; f.mixed++;
      shuffle(f.draw, f);
      told.push({ t: "shuffle" });
      fire(run, "shuffle", told);
      if (f.draw.length === 0 || f.hand.length >= handful) return;   // what that set off may have drawn them
    }
    const card = f.draw.pop();
    f.hand.push(card);
    told.push({ t: "draw", card });
  }
}
function pour(run, n, told) { const f = run.fight; if (f.theirs) { f.nextOil += n; told.push({ t: "wait", cards: 0, oil: n }); } else { f.oil = Math.max(0, f.oil + n); told.push({ t: "oil", n }); } }
function guardUp(run, n, told) { if (n <= 0) return; run.fight.guard += n; told.push({ t: "guard", n, now: run.fight.guard }); fire(run, "guarded", told); }
function heal(run, n, told) { if (more(run, "noheal")) return; const got = Math.max(0, Math.min(n, run.most - run.hp)); run.hp += got; told.push({ t: "heal", n: got, hp: run.hp }); }
function mightFoe(run, foe, n, told) { foe.might += n; told.push({ t: "foemight", foe: run.fight.foes.indexOf(foe), n }); }
function burnAway(run, card, told, at = -1) { run.fight.burnt.push(card); told.push({ t: "burnt", card, at }); fire(run, "burnt", told); }

/* Blows. by: "card", "light", "vial", "keep", "bell", "moth", "glass", "thorns", "smoulder" */
function strike(run, foe, n, told, by) {
  const f = run.fight;
  if (foe.hp <= 0) return 0;
  const is = kindOf(foe), at = f.foes.indexOf(foe), plain = by === "moth" || by === "smoulder";
  let whole = Math.max(0, n) + (plain ? 0 : foe.wound);
  if (is.shy && !plain) whole = Math.min(whole, is.shy);
  const held = by === "smoulder" ? 0 : Math.min(foe.guard, whole);
  let lost = Math.min(foe.hp, whole - held);
  if (is.hide) lost = Math.min(lost, Math.max(0, is.hide - foe.took));
  foe.guard -= held; foe.hp -= lost; foe.took += lost;
  told.push({ t: "hit", foe: at, n: whole, held, lost, hp: foe.hp, by });
  const down = foe.hp === 0;   // what its thorns bring about can fell it too, and it falls once
  if (foe.thorns > 0 && by === "card") hurt(run, foe.thorns, told, at);
  if (foe.asleep > 0 && lost > 0 && foe.hp > 0) { foe.asleep = 0; foe.step = 0; told.push({ t: "wake", foe: at }); }
  if (down) fell(run, foe, at, told);
  else if (foe.hp > 0) { const next = turnsOf(foe)[foe.phase]; if (next && foe.hp * 100 <= foe.most * next.hp && !f.due.includes(at)) f.due.push(at); }
  return lost;
}
/* What comes of a foe's fall. */
function fell(run, foe, at, told) {
  const f = run.fight, is = kindOf(foe), great = (each) => turnsOf(each).some((turn) => turn.half);
  told.push({ t: "broken", foe: at });
  if (foe.loot > 0) { run.coins += foe.loot; told.push({ t: "coins", n: foe.loot }); foe.loot = 0; }
  for (const step of is.last ?? []) foeStep(run, foe, at, step, told);
  const wrath = nightOf(run).wrath ?? 0;
  for (const each of standing(run)) { const more = (kindOf(each).wrath ?? 0) + wrath; if (more) mightFoe(run, each, more, told); }
  if (is.split) for (let i = 0; i < 2; i++) call(run, foe, is.split, told);
  if (great(foe) && !standing(run).some(great)) for (const each of standing(run)) { each.hp = 0; told.push({ t: "broken", foe: f.foes.indexOf(each) }); }
  fire(run, "kill", told);
}
/* What comes at a part of its life, once what brought it there is over, so that a lantern about to shine still does. */
function halve(run, told) {
  const f = run.fight;
  while (f.due.length > 0) {
    const at = f.due.shift(), foe = f.foes[at];
    for (let next = turnsOf(foe)[foe.phase]; foe.hp > 0 && next && foe.hp * 100 <= foe.most * next.hp; next = turnsOf(foe)[foe.phase]) {
      foe.phase++; foe.step = 0; foe.asleep = 0;
      if (next.half) foe.half = 1;
      told.push({ t: next.half ? "half" : "stirred", foe: at });
      for (const step of next.do ?? []) if (foe.hp > 0) foeStep(run, foe, at, step, told);
    }
    if (foe.hp > 0) aim(run, foe);
  }
}
function hurt(run, n, told, foe) {
  const f = run.fight, held = Math.min(f.guard, n), broke = Math.min(f.glass, n - held), lost = Math.min(run.hp, n - held - broke);
  f.guard -= held; f.glass -= broke; run.hp -= lost;
  told.push({ t: "hurt", n, held, broke, lost, hp: run.hp, foe });
  if (broke > 0 && f.foes[foe]?.hp > 0) strike(run, f.foes[foe], broke, told, "glass");
  if (lost > 0) { f.hurts++; if (run.hp > 0) fire(run, "hurt", told); } else if (n > 0) fire(run, "held", told);
}

/* The lantern. */
function put(run, c, card, told) {
  const f = run.fight;
  if (!f.size || standing(run).length === 0 || run.hp <= 0) return;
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
/** How long a run counts as, with what makes its color's longer. */
export const longOf = (run, { c, n }) => Math.min(5, n + (n > 1 ? more(run, `long:${c}`) : 0) + (n === 3 && more(run, "long3") > 0 ? 1 : 0));
export const shineOf = (run) => heroOf(run).shine ?? tower.shine;
/** What a run of the lantern gives as it shines. */
export function gives(run, { c, n }) {
  if (c === "k") return 0;
  let much = shineOf(run)[c][longOf(run, { c, n })];
  if (c !== "a") much = part(much, 100 + more(run, "blaze") + more(run, `blaze:${c}`) - (nightOf(run).spill ?? 0), 100);
  if (c === "r" && run.fight) much = dimmed(much + run.fight.might + run.fight.surge + Math.ceil(run.fight.moths / 2), run.fight.dim);
  return much;
}
/** So little life goes out by itself after a red blaze. */
export const embers = 3;
function shine(run, told) {
  const f = run.fight, lights = f.lights, runs = runsOf(lights), much = runs.map((each) => gives(run, each));
  told.push({ t: "shine", runs, lights });
  f.lights = []; f.shone++; f.blazes++; run.shines++;
  if (f.stay) { f.stay = 0; f.lights = [lights.at(-1)]; told.push({ t: "stayed", c: f.lights[0].c }); }
  if (f.moths > 0) { const n = Math.ceil(f.moths / 2); f.moths -= n; told.push({ t: "moths", n: -n, now: f.moths }); }
  let light = 0, whole = false;
  runs.forEach((each, i) => {
    const long = longOf(run, each);
    if (each.c === "r") for (const foe of standing(run)) light += strike(run, foe, much[i], told, "light");
    if (each.c === "s") { guardUp(run, much[i], told); light += much[i]; if (heroOf(run).rule === "glass") blow(run, Math.floor(much[i] / 2), told); }
    if (each.c === "a") { draw(run, much[i], told); if (long > 1) pour(run, long >= 4 ? 2 : 1, told); }
    if (each.c !== "k") for (const foe of standing(run)) { const n = kindOf(foe).flameeater?.[each.c]; if (n) healFoe(run, foe, n * each.n, told); }
    // Four of one color give something of their own.
    if (each.c !== "k" && long >= 4) {
      whole = true;
      told.push({ t: "whole", c: each.c });
      if (each.c === "r") for (const foe of standing(run)) dimIt(run, foe, 2, told);
      if (each.c === "s") for (const foe of standing(run)) light += strike(run, foe, tower.whole, told, "light");
    }
    if (each.c !== "k") fire(run, `shine:${each.c}`, told);
  });
  if (f.sun) for (const foe of standing(run)) light += strike(run, foe, f.sun, told, "light");
  if (f.halo) { guardUp(run, f.halo, told); light += f.halo; }
  run.best = Math.max(run.best, light);
  // Whom a red blaze leaves with next to no life burns out.
  if (runs.some((each) => each.c === "r")) for (const foe of standing(run)) if (foe.hp > 0 && foe.hp <= embers) strike(run, foe, foe.hp + foe.guard, told, "light");
  for (const foe of standing(run)) if (kindOf(foe).rage) mightFoe(run, foe, kindOf(foe).rage, told);
  if (nightOf(run).soot && runs.some((each) => each.c === "k")) for (const foe of standing(run)) healFoe(run, foe, nightOf(run).soot, told);
  told.push({ t: "shone", light });
  // The ember of a part goes to one whose blaze ends the fight with a strong foe or a boss.
  if (sparkHere(run) && standing(run).length === 0) { run.sparks = [...run.sparks, actOf(run).act]; told.push({ t: "spark", n: run.sparks.length }); }
  if (f.tolls.length > 0) nearer(run, 1, told);
  fire(run, "shine", told);
  if (whole) fire(run, "whole", told);
}

/* What the heroes have of their own. */
function moths(run, n, told) { const f = run.fight; f.moths = Math.max(0, Math.min(swarm, f.moths + n)); told.push({ t: "moths", n, now: f.moths }); }
function bite(run, told, times = 1) {
  const f = run.fight, bites = f.moths * times;
  if (bites === 0 || standing(run).length === 0) return;
  const up = standing(run), on = up.map(() => 0);
  for (let i = 0; i < bites; i++) on[roll(f, up.length)]++;
  told.push({ t: "bites", n: bites });
  up.forEach((foe, i) => { if (on[i] > 0) strike(run, foe, on[i], told, "moth"); });
}
export const glassMost = (run) => 30 + more(run, "glassmost");
function blow(run, n, told) { const f = run.fight, got = Math.max(0, Math.min(n, glassMost(run) - f.glass)); if (got === 0) return; f.glass += got; told.push({ t: "glass", n: got, now: f.glass }); }
/* All bells come nearer; those whose time it is sound together. */
function nearer(run, n, told) {
  const f = run.fight;
  for (const toll of f.tolls) toll.in -= n;
  told.push({ t: "nearer", n });
  const now = f.tolls.filter((toll) => toll.in <= 0);
  if (now.length === 0) return;
  f.tolls = f.tolls.filter((toll) => toll.in > 0);
  for (const toll of now) {
    told.push({ t: "ring", card: toll.card, all: now.length });
    resolve(run, toll.do, { target: toll.target, strong: true, by: "bell" }, told);
    fire(run, "ring", told);
  }
  if (now.length > 1) for (const foe of standing(run)) dimIt(run, foe, 1, told);
}

/* What is done to foes. */
function dimIt(run, foe, n, told) { if (foe.hp > 0 && n > 0) { foe.dim += n; told.push({ t: "dim", foe: run.fight.foes.indexOf(foe), n }); } }
function woundIt(run, foe, n, told) { if (foe.hp > 0 && n > 0) { foe.wound += n; told.push({ t: "wound", foe: run.fight.foes.indexOf(foe), n, now: foe.wound }); fire(run, "wounded", told); } }
function smoulderIt(run, foe, n, told) { if (foe.hp > 0 && n > 0) { foe.smoulder += n; told.push({ t: "smoulder", foe: run.fight.foes.indexOf(foe), n, now: foe.smoulder }); } }
function healFoe(run, foe, n, told) { const got = Math.min(n, foe.most - foe.hp); if (foe.hp > 0 && got > 0) { foe.hp += got; told.push({ t: "foeheal", foe: run.fight.foes.indexOf(foe), n: got, hp: foe.hp }); } }

/* Counts and conditions. on: { target, x } */
export function countOf(run, what, on = {}) {
  const f = run.fight, foe = f.foes[on.target ?? -1];
  switch (what) {
    case "r": case "s": case "a": case "p": case "k": return f.lights.filter((light) => light.c === what).length;
    case "lit": return f.lights.length;
    case "room": return f.size - f.lights.length;
    case "hand": case "draw": case "spent": case "burnt": case "foes": case "tolls": return what === "foes" ? standing(run).length : f[what].length;
    case "x": return on.x ?? 0;
    case "wound": case "dim": case "smoulder": return foe?.[what] ?? 0;
    case "guard": case "might": case "oil": case "shone": case "blazes": case "played": case "red": case "blue": case "gold": case "moths": case "glass": case "turn": return f[what];
    case "hurt": return f.hurts;
    case "gone": return Math.floor((run.most - run.hp) / 10);
    case "deck": return run.deck.length;
    case "keeps": return run.keeps.length;
  }
  return 0;
}
/** A number, or so much and so much more for each of something. */
export const much = (run, n, on) => Array.isArray(n) ? n[0] + n[1] * countOf(run, n[2], on) : n;
export function holds(run, [what, a, b], on = {}) {
  const f = run.fight;
  if (what === "below") return countOf(run, a, on) < b;
  if (what === "joined") return runsOf(f.lights).some((each) => each.c !== "k" && each.n >= a);
  if (what === "last") return f.lights.at(-1)?.c === a;
  if (what === "will") return (f.foes[on.target ?? -1] ? [f.foes[on.target]] : f.foes).some((foe) => foe.hp > 0 && intent(foe).some((step) => step.op === "hit"));
  if (what === "half") return run.hp * 2 <= run.most;
  return countOf(run, what, on) >= a;
}

/* Does steps. on: target: whom "one" means; x: the oil spent; strong: whether might, dim and firm count; by: what strikes.
   Flames they light wait in adds till the rest is done. */
function resolve(run, does, on, told) {
  const all = { target: -1, x: 0, strong: false, by: "keep", adds: [], ...on };
  for (const step of does) perform(run, step, all, told);
  kindle(run, all.adds, "", told);
}
function perform(run, step, on, told) {
  if (on.later && asks(step)) { on.later.push(step); return; }
  const f = run.fight, [op, n, a, b] = step;
  const aimedAt = f.foes[on.target]?.hp > 0 ? f.foes[on.target] : null, low = () => standing(run).reduce((best, foe) => !best || foe.hp < best.hp ? foe : best, null);
  // Whom it is for. One aimed at that has fallen is passed by; what no one aimed is for the weakest.
  const those = (who) => { const up = standing(run); if (up.length === 0) return []; if (who === "all") return up; if (who === "any") return [pick(up, f)]; if (who === "low" || on.target < 0) return [low()]; return aimedAt ? [aimedAt] : []; };
  const blow_ = (foe, n) => strike(run, foe, on.strong ? dimmed(n + f.might + f.surge, f.dim) : n, told, on.by);
  switch (op) {
    case "hit": { const n_ = much(run, n, on), times = much(run, a, on); for (let i = 0; i < times; i++) for (const foe of those(b)) blow_(foe, n_); break; }
    case "again": if (f.shone > 0) for (const foe of those("one")) blow_(foe, n); break;
    case "guard": { const n_ = much(run, n, on); guardUp(run, on.strong ? f.frail > 0 ? part(n_ + f.firm, 3, 4) : n_ + f.firm : n_, told); break; }
    case "draw": draw(run, much(run, n, on), told); break;
    case "oil": { const n_ = much(run, n, on); if (n_) pour(run, n_, told); break; }
    case "heal": heal(run, much(run, n, on), told); break;
    case "lose": { const lost = Math.min(run.hp, much(run, n, on)); run.hp -= lost; told.push({ t: "hurt", n: lost, held: 0, broke: 0, lost, hp: run.hp, foe: -1 }); if (lost > 0) { f.hurts++; if (run.hp > 0) fire(run, "hurt", told); } break; }
    case "might": case "surge": case "firm": case "thorns": { const n_ = much(run, n, on); if (n_) { f[op] += n_; told.push({ t: op, n: n_ }); } break; }
    case "wound": case "dim": case "smoulder": case "sap": { const n_ = much(run, n, on); for (const foe of those(a)) { if (op === "wound") woundIt(run, foe, n_, told); else if (op === "dim") dimIt(run, foe, n_, told); else if (op === "smoulder") smoulderIt(run, foe, n_, told); else mightFoe(run, foe, -n_, told); } break; }
    case "strip": for (const foe of those(n)) if (foe.guard > 0) { foe.guard = 0; told.push({ t: "strip", foe: f.foes.indexOf(foe) }); } break;
    case "add": on.adds.push(["add", n, a ?? 1]); break;
    case "copy": on.adds.push(["copy"]); break;
    case "fill": on.adds.push(["fill", n ?? "a"]); break;
    case "snuff": for (let i = n === "all" ? f.lights.length : n ?? 1; i > 0 && f.lights.length > 0; i--) { f.lights.pop(); told.push({ t: "snuff", at: f.lights.length }); } break;
    case "white": case "cleanse": case "tint": f.lights.forEach((light, i) => {
      const to = op === "white" ? (i === f.lights.length - 1 ? "p" : light.c) : op === "cleanse" ? (light.c === "k" ? "s" : light.c) : n === "any" || light.c === n ? a : light.c;
      if (to !== light.c) { light.c = to; told.push({ t: "turned", at: i, c: to }); }
    }); break;
    case "now": if (f.lights.length > 0) shine(run, told); break;
    case "stay": f.stay = 1; break;
    case "make": { const n_ = much(run, a, on); for (let i = 0; i < n_; i++) { const to = b === "hand" && f.hand.length < handful ? "hand" : b === "draw" ? "draw" : "spent"; if (to === "draw") f.draw.splice(roll(f, f.draw.length + 1), 0, n); else f[to].push(n); told.push({ t: "made", card: n, to }); } break; }
    case "burn": case "throw": {
      // What asks nobody: all, one by chance, a color; and all that ask where there is nobody to ask.
      const rid = (card, at) => { if (op === "burn") burnAway(run, card, told, at); else { f.spent.push(card); told.push({ t: "thrown", card, at }); } }, gone = (at) => rid(f.hand.splice(at, 1)[0], at);
      if (n === "all") { const hand = f.hand; f.hand = []; for (let i = hand.length - 1; i >= 0; i--) rid(hand[i], i); }   // what comes in their place stays
      else if (n === "any" || typeof n === "number") { for (let i = n === "any" ? 1 : n; i > 0 && f.hand.length > 0; i--) gone(roll(f, f.hand.length)); }
      else for (let i = f.hand.length - 1; i >= 0; i--) if (i < f.hand.length && face(f.hand[i]).c === n) gone(i);
      break;
    }
    case "pick": for (let i = a; i > 0 && f[n].length > 0; i--) picked(run, n, roll(f, f[n].length), b, told); break;
    case "shape": if (n === "all") f.hand = f.hand.map((card) => canPolish(card) ? `${card}+` : card); else { const left = f.hand.flatMap((card, at) => canPolish(card) ? [at] : []); if (left.length > 0) f.hand[pick(left, f)] += "+"; } told.push({ t: "shaped" }); break;
    case "free": f.free.push({ n, c: a ?? "" }); told.push({ t: "freed", n }); break;
    case "twice": f.twice += n; told.push({ t: "twice", n }); break;
    case "next": f.nexts.push(n); told.push({ t: "later" }); break;
    case "always": f.always.push({ on: n, do: a, ...(b ?? {}), n: 0, turn: 0 }); told.push({ t: "power", key: "always", n: 1 }); break;
    case "power": if (n === "room") f.size = Math.min(7, f.size + a); else f[n] += a; told.push({ t: "power", key: n, n: a }); break;
    case "if": for (const each of holds(run, n, on) ? a : b ?? []) perform(run, each, on, told); break;
    case "endturn": f.ending = 1; break;
    case "coins": gainCoins(run, much(run, n, on), told); break;
    case "most": growMost(run, n, told); break;
    case "moth": moths(run, much(run, n, on), told); break;
    case "bite": bite(run, told, much(run, n, on)); break;
    case "glass": blow(run, much(run, n, on), told); break;
    case "shatter": { const n_ = f.glass; if (n_ === 0) break; f.glass = 0; told.push({ t: "shatter", n: n_ }); for (let i = 0; i < n; i++) for (const foe of those(a)) strike(run, foe, n_, told, "glass"); fire(run, "shattered", told); break; }
    case "toll": f.tolls.push({ in: n, do: a, target: on.target, card: on.card ?? "" }); told.push({ t: "toll", n, card: on.card ?? "" }); break;
    case "ring": nearer(run, n, told); break;
  }
}
/* A card chosen from a pile comes to where it is wanted. */
function picked(run, from, at, to, told) {
  const f = run.fight, card = f[from][at];
  if (to !== "top" && f.hand.length >= handful) return;
  if (to !== "copy") f[from].splice(at, 1);
  if (to === "top") f.draw.push(card); else f.hand.push(card);
  told.push({ t: "picked", card, from, to, at });
}
function kindle(run, adds, card, told) {
  const f = run.fight;
  for (const [op, c, n] of adds) {
    if (standing(run).length === 0 || run.hp <= 0) return;
    if (op === "add") for (let i = 0; i < n; i++) put(run, c, card, told);
    if (op === "copy") put(run, f.lights.length > 1 ? f.lights.at(-2).c : "p", card, told);
    if (op === "fill") for (let i = f.size - f.lights.length; i > 0; i--) put(run, c, card, told);
  }
}

/* What keepsakes, twists and lasting cards do when something happens. What a trigger did can't set it off again, and where many set off each other it ends somewhere. */
function fire(run, on, told, later = null) {
  const f = run.fight;
  if (f.within.includes(on)) return;
  f.within.push(on);
  const go = (key, each, keep) => {
    if (each.on !== on || f.fired >= chain || standing(run).length === 0 && on !== "won") return;
    if (each.once && f.did[key] === f.turn) return;
    if (each.fightly && f.did[key]) return;
    if (each.if && !holds(run, each.if)) return;
    if (!counts(run, key, each)) return;
    if (each.once || each.fightly) f.did[key] = f.turn;
    if (keep) told.push({ t: "fired", keep });
    f.fired++;
    resolve(run, each.do, { later }, told);
  };
  for (const keep of [...run.keeps]) doesOf(tower.keeps[keep]).forEach((each, i) => go(`${keep}${i}`, each, keep));
  for (const twist of run.twists) doesOf(tower.twists[twist]).forEach((each, i) => go(`${twist}${i}`, each, ""));
  for (const each of [...f.always]) {
    if (each.on !== on || f.fired >= chain || (standing(run).length === 0 && on !== "won") || (each.once && each.turn === f.turn) || (each.if && !holds(run, each.if))) continue;
    each.n++; each.turn = f.turn;
    if (each.every && each.n % each.every !== 0) continue;
    f.fired++;
    resolve(run, each.do, {}, told);
  }
  f.within.pop();
}

/* Playing a card. */
const freeFor = (run, card) => { const is = face(card); return is.cost > 0 ? run.fight.free.find((each) => each.n > 0 && (!each.c || each.c === is.c)) : undefined; };
/** What a card in hand costs now. */
export const costOf = (run, card) => { const is = face(card); return is.x ? run.fight?.oil ?? 0 : run.fight && freeFor(run, card) ? 0 : is.cost; };
/** Whether a card in hand could be played, had it a foe to go to. */
export function playable(run, card) { const is = face(card), f = run.fight; return !is.stuck && !f.ask && (is.x || costOf(run, card) <= f.oil) && (!is.when || holds(run, is.when)); }

function play(run, index, target, told) {
  const f = run.fight, card = f.hand[index], is = face(card), free = freeFor(run, card), cost = costOf(run, card);
  f.hand.splice(index, 1);
  f.oil -= cost;
  if (free) free.n--;
  told.push({ t: "play", card, index, target, cost });
  const twice = f.twice > 0; if (twice) f.twice--;
  f.job = { card, steps: twice ? [...is.do, ...is.do] : [...is.do], on: { target, x: is.x ? cost : 0, strong: true, by: "card", adds: [], card }, lights: is.x && is.c !== "n" && cards[is.name].lights === undefined ? Math.max(1, cost) : is.lights };
  work(run, told);
}
const asks = ([op, n]) => ((op === "burn" || op === "throw") && typeof n === "number") || op === "pick" || (op === "shape" && n !== "all");
/* Goes on with what is being played, till it is done or asks for a choice. */
function work(run, told) {
  const f = run.fight, { job } = f;
  while (job.steps.length > 0) {
    const step = job.steps.shift(), [op, n, a, b] = step;
    if (op === "if") { job.steps.unshift(...(holds(run, n, job.on) ? a : b ?? [])); continue; }
    if (!asks(step)) { perform(run, step, job.on, told); continue; }
    if (standing(run).length === 0 || run.hp <= 0) continue;
    const ask = op === "pick" ? { op, from: n, n: a, to: b } : { op, from: "hand", n: op === "shape" ? 1 : n, to: "" };
    const left = f[ask.from].filter((card) => op !== "shape" || canPolish(card)).length;
    if (left === 0 || (op === "pick" && ask.to !== "top" && f.hand.length >= handful)) continue;
    // Where there is nothing to choose, it is done.
    if (left <= ask.n && ask.from === "hand" && op !== "pick" && op !== "shape") { perform(run, [op, "all"], job.on, told); continue; }
    ask.n = Math.min(ask.n, left);
    f.ask = ask; told.push({ t: "ask", ...ask });
    return;
  }
  f.job = null;
  const { card } = job;
  if (!card) { kindle(run, job.on.adds, "", told); if (job.on.by === "vial") fire(run, "drink", told); return after(run, told); }
  const is = face(card), c = is.c, name = { r: "red", s: "blue", a: "gold" }[c];
  if (lasts(is.do)) told.push({ t: "gone", card }); else if (is.once) burnAway(run, card, told); else f.spent.push(card);
  // Its light comes last, so that the lantern follows what the card did.
  kindle(run, [...(job.lights > 0 ? [["add", c, job.lights]] : []), ...job.on.adds], card, told);
  f.played++; if (name) f[name]++;
  if (standing(run).length > 0 && run.hp > 0) {
    fire(run, "play", told); if (name) fire(run, `play:${c}`, told);
    for (const foe of standing(run)) { const { count, counted } = kindOf(foe); if (count && foe.hp > 0 && foe.asleep === 0 && ++foe.counted >= count) { foe.counted = 0; const at = f.foes.indexOf(foe); told.push({ t: "counted", foe: at }); for (const step of counted) if (foe.hp > 0) foeStep(run, foe, at, step, told); } }
  }
  after(run, told);
}
function after(run, told) {
  const f = run.fight;
  if (f.due.length > 0) halve(run, told);
  if (settle(run, told)) return;
  if (f.ending) endTurn(run, told);
}
/** Which cards the choice being asked for can fall on. */
export const askable = (run, at) => { const { ask } = run.fight; return at in run.fight[ask.from] && (ask.op !== "shape" || canPolish(run.fight[ask.from][at])); };
function answer(run, at, told) {
  const f = run.fight, { ask } = f;
  if (ask.op === "pick") picked(run, ask.from, at, ask.to, told);
  else if (ask.op === "shape") { f.hand[at] += "+"; told.push({ t: "shaped", at }); }
  else { const [card] = f.hand.splice(at, 1); if (ask.op === "burn") burnAway(run, card, told, at); else { f.spent.push(card); told.push({ t: "thrown", card, at }); } }
  if (--ask.n > 0 && f[ask.from].length > 0 && !(ask.op === "pick" && ask.to !== "top" && f.hand.length >= handful)) { told.push({ t: "ask", ...ask }); return; }
  f.ask = null;
  work(run, told);
}

function endTurn(run, told) {
  const f = run.fight;
  f.ending = 0;
  told.push({ t: "end" });
  fire(run, "end", told);
  if (f.moths > 0) bite(run, told, f.lights.filter((light) => light.c !== "k").length);
  for (const card of [...f.hand]) if (face(card).held.length > 0 && run.hp > 0) { told.push({ t: "heldcard", card }); resolve(run, face(card).held, {}, told); }
  const hand = f.hand, stays = (card) => !face(card).fleeting && (face(card).keeps || more(run, "keephand") > 0); f.hand = [];
  told.push({ t: "swept", kept: hand.flatMap((card, at) => stays(card) ? [at] : []) });
  for (const card of hand) { const is = face(card); if (is.fleeting) burnAway(run, card, told); else if (is.keeps || more(run, "keephand")) f.hand.push(card); else f.spent.push(card); }
  if (f.dim > 0) f.dim--;
  if (f.frail > 0) f.frail--;
  f.surge = 0;
  if (f.due.length > 0) halve(run, told);
  if (settle(run, told)) return;
  f.theirs = 1;
  foesAct(run, told);
  f.theirs = 0;
  if (f.due.length > 0) halve(run, told);
  if (!settle(run, told)) { startTurn(run, told); settle(run, told); }
}
function foesAct(run, told) {
  const f = run.fight;
  for (const foe of [...f.foes]) {
    const at = f.foes.indexOf(foe), is = kindOf(foe);
    if (foe.hp <= 0 || at < 0 || run.hp <= 0) continue;
    if (!is.shell) foe.guard = 0;
    if (foe.smoulder > 0) { strike(run, foe, foe.smoulder, told, "smoulder"); foe.smoulder--; if (foe.hp <= 0) continue; }
    if (is.idle && f.shone === 0 && foe.asleep === 0) mightFoe(run, foe, is.idle, told);
    told.push({ t: "act", foe: at, move: foe.move });
    if (foe.asleep > 0) foe.asleep--;
    else if (foe.move) { for (const step of is.moves[foe.move]) { if (foe.hp <= 0 || run.hp <= 0) break; foeStep(run, foe, at, step, told); } foe.step++; }
    if (foe.dim > 0) foe.dim--;
    foe.wound = part(foe.wound, 2, 3);
  }
}
/* One thing a foe does, in its turn, at a part of its life, by count, or as it falls. */
function foeStep(run, foe, at, [op, n, times], told) {
  const f = run.fight;
  switch (op) {
    case "hit": { const dead = foe.hp <= 0; for (let i = 0; i < (times ?? 1) && run.hp > 0 && (dead || foe.hp > 0); i++) { hurt(run, hitBy(foe, n), told, at); if (f.thorns > 0) strike(run, foe, f.thorns, told, "thorns"); } break; }
    case "guard": foe.guard += n; told.push({ t: "foeguard", foe: at, n }); break;
    case "guardall": for (const each of standing(run)) { each.guard += n; told.push({ t: "foeguard", foe: f.foes.indexOf(each), n }); } break;
    case "might": mightFoe(run, foe, n, told); break;
    case "mightall": for (const each of standing(run)) mightFoe(run, each, n, told); break;
    case "heal": healFoe(run, foe, n, told); break;
    case "healall": for (const each of standing(run)) healFoe(run, each, n, told); break;
    case "thorns": foe.thorns += n; told.push({ t: "foethorns", foe: at, n }); break;
    case "cleanse": Object.assign(foe, { wound: 0, dim: 0, smoulder: 0 }); told.push({ t: "cleansed", foe: at }); break;
    case "dim": f.dim += n; told.push({ t: "dimmed", n }); break;
    case "frail": f.frail += n; told.push({ t: "frail", n }); break;
    case "chain": f.nextCards -= n; told.push({ t: "chained", n }); break;
    case "shade": for (let i = 0; i < n; i++) put(run, "k", "", told); break;
    case "foul": for (let i = f.lights.length - 1, left = n; i >= 0 && left > 0; i--) if (f.lights[i].c !== "k") { f.lights[i].c = "k"; left--; told.push({ t: "turned", at: i, c: "k" }); } break;
    case "snuff": if (n === "all") { f.lights = []; told.push({ t: "eclipse" }); } else for (let i = n; i > 0 && f.lights.length > 0; i--) { f.lights.pop(); told.push({ t: "snuff", at: f.lights.length }); } break;
    case "call": call(run, foe, n, told); break;
    case "give": for (let i = 0; i < (times ?? 1); i++) { f.spent.push(n); told.push({ t: "gave", card: n, foe: at }); } break;
    case "steal": { const took = Math.min(run.coins, n); if (took > 0) { run.coins -= took; foe.loot += took; told.push({ t: "stole", foe: at, n: took }); } break; }
    case "flee": foe.hp = 0; told.push({ t: "fled", foe: at }); break;
    case "die": foe.hp = 0; told.push({ t: "broken", foe: at }); break;
  }
}
function call(run, foe, kind, told) {
  const f = run.fight, free = f.foes.findIndex((each) => each.hp <= 0), put_ = free >= 0 ? free : f.foes.length < crowd ? f.foes.length : -1;
  if (put_ < 0) return;
  const young = newFoe(run, kind, "fight", {}, null);
  young.might = Math.max(young.might, foe.might); young.guard = 0;
  f.foes[put_] = young; aim(run, young);
  told.push({ t: "called", foe: put_, kind });
}

/* What keeps one from falling, once. */
function saved(run, told) {
  const vial = run.vials.findIndex((name) => tower.vials[name].auto === "fall");
  if (vial >= 0) { const [name] = run.vials.splice(vial, 1); run.hp = Math.max(1, part(run.most, tower.vials[name].life, 100)); told.push({ t: "rekindled", hp: run.hp, vial: name }); return true; }
  const keep = run.keeps.find((name) => tower.keeps[name].more?.revive && !run.tally[`${name}!`]);
  if (keep) { run.tally[`${keep}!`] = 1; run.hp = Math.max(1, part(run.most, tower.keeps[keep].more.revive, 100)); told.push({ t: "rekindled", hp: run.hp, keep }); return true; }
  const again = planOf(run).revive;   // 1: always, 2: once
  if (!again || (again === 2 && run.risen > 0)) return false;
  run.risen++;
  run.hp = part(run.most, 1, 2);
  told.push({ t: "rekindled", hp: run.hp });
  return true;
}
/* Answers whether the fight is over. */
function settle(run, told) {
  if (run.hp <= 0 && !saved(run, told)) { run.at = "over"; told.push({ t: "lost" }); return true; }
  if (standing(run).length > 0) return false;
  const f = run.fight, chance = { s: mix(run.seed, 5, run.floor, f.second) }, { kind } = f, { act, before, floors } = actOf(run);
  told.push({ t: "cleared" });
  fire(run, "won", told);
  run.hp = Math.max(1, run.hp);   // nobody falls to what they won by
  // On the darkest nights another waits behind the last.
  if (kind === "boss" && more(run, "two") && act === 3 && !f.second) { begin(run, bossGroup(run, act, 1), "boss", told); run.fight.second = 1; return true; }
  run.fight = null;
  const last = run.floor === floorsOf(run);
  if (rowsOf(run) && !last) {
    const [least, most] = tower.coins[kind], n = least + roll(chance, most - least + 1);
    gainCoins(run, kind === "event" ? n : part(n, 100 - (planOf(run).start ? 0 : nightOf(run).poor ?? 0), 100), told);
    if (!planOf(run).novials && roll(chance, 100) < 35 && run.vials.length < vialRoom(run)) takeVial(run, pickVial(run, chance), told);
  }
  if (last || kind === "event") { onward(run, told); return true; }
  if (kind === "boss") {
    fireWay(run, "boss", told);
    heal(run, part(run.most - run.hp, 100 - (nightOf(run).weary ?? 0), 100), told);
    run.given = keepOffer(run, chance, "boss", 3);
  } else if (kind === "elite" && rowsOf(run)) run.given = keepOffer(run, chance, "chest", 3);
  if (kind === "fight" && more(run, "hunt")) run.given = keepOffer(run, chance, "chest", 1);
  if (run.given.length === 0 || kind !== "fight") run.offer = cardOffer(run, chance, kind);
  void before; void floors;
  onward(run, told);
  return true;
}

function polish(run, at, told) { run.deck[at] += "+"; told.push({ t: "polish", card: run.deck[at] }); fireWay(run, "polish", told); }
/** Whether a deck's card can be cut, polished, copied or changed for another. */
export const takes = (run, what, at) => at in run.deck && (what === "polish" ? canPolish(run.deck[at]) : what === "copy" ? face(run.deck[at]).kind !== "burden" : what === "cut" ? run.deck.length > fewest : true);
function change(run, what, at, told) {
  if (what === "polish") polish(run, at, told);
  if (what === "cut") told.push({ t: "cut", card: run.deck.splice(at, 1)[0] });
  if (what === "copy") gainCard(run, run.deck[at], told);
  if (what === "change") {
    const [card] = run.deck.splice(at, 1), chance = wayChance(run, 10), tier = Math.max(1, Math.min(3, face(card).tier)), all = cardsOf(run, face(card).kind ? 1 : tier, false).filter((name) => name !== nameOf(card));
    const to = pick(all, chance);
    told.push({ t: "cut", card }); gainCard(run, card.endsWith("+") && canPolish(to) ? `${to}+` : to, told);
  }
}
/** How many white flames the embers banked at a rest light. */
export const bankedOf = (run) => 2 - (nightOf(run).scant ?? 0);
/** Whether a fight as strong as this still has an ember to give, for the way into the last act. */
export const sparkHere = (run) => !!planOf(run).sparks && !around(run) && ["elite", "boss"].includes(run.fight?.kind) && actOf(run).act < 4 && !run.sparks.includes(actOf(run).act);

/* Moves, as they are kept and sent: a letter and up to two numbers.
   p card.foe, q vial.foe, d vial to pour away, e end the turn, h card chosen; g lane; c card (c alone: none); k keepsake (k alone: none);
   r rest, u card to polish, s bank the embers, z twist; b card, w keepsake, v vial, t card to cut: in the shop; n leave it;
   o option; h card chosen; x give up. */
/** Whether a move can be made now. */
export function can(run, move) {
  const found = /^([a-z])(?:(0|[1-9]\d?)(?:\.(\d))?)?$/.exec(move);
  if (!found) return false;
  const what = found[1], a = found[2] === undefined ? -1 : Number(found[2]), b = found[3] === undefined ? -1 : Number(found[3]);
  const bare = a < 0, single = a >= 0 && b < 0;
  if (what === "x") return bare && run.at !== "over";
  if (what === "d") return single && a < run.vials.length && run.at !== "over" && !run.fight?.ask;
  switch (run.at) {
    case "fight": {
      const f = run.fight;
      if (f.ask) return what === "h" && single && askable(run, a);
      if (what === "e") return bare;
      if (bare) return false;
      if (what === "p" && a < f.hand.length && playable(run, f.hand[a])) return aimed(f.hand[a]) ? f.foes[b]?.hp > 0 : single;
      if (what === "q" && a < run.vials.length && !tower.vials[run.vials[a]].auto) return aimsVial(run.vials[a]) ? f.foes[b]?.hp > 0 : single;
      return false;
    }
    case "twist": return what === "z" && single && a < run.offer.length;
    case "map": return what === "g" && single && ways(run).includes(a);
    case "cards": return what === "c" && ((bare && run.deck.length >= fewest) || (single && a < run.offer.length));
    case "keep": return what === "k" && (bare || (single && a < run.given.length));
    case "rest": return (what === "r" && bare && !more(run, "norest")) || (what === "s" && bare) || (what === "u" && single && !more(run, "nopolish") && takes(run, "polish", a));
    case "shop": {
      if (what === "n") return bare;
      if (!single) return false;
      if (what === "t") return run.shop.cut > 0 && run.shop.cut <= run.coins && takes(run, "cut", a);
      const item = { b: run.shop.cards, w: run.shop.keeps, v: run.shop.vials }[what]?.[a];
      return !!item && item.cost > 0 && item.cost <= run.coins && (what !== "v" || run.vials.length < vialRoom(run));
    }
    case "event": {
      const way = single && what === "o" ? waysOf(run)[a] : undefined;
      return !!way && (!way.need || wayHolds(run, way.need)) && bears(run, way.do);
    }
    case "choose": return what === "h" && single && takes(run, run.choose, a);
  }
  return false;
}

/* A way that might take the last of one's life, or more coins than there are, is shut: by chance too. */
const bears = (run, does) => does.every(([op, n, a, b]) => op === "hp" ? run.hp + n > 0 : op === "coins" ? run.coins + n >= 0 : op === "odds" ? bears(run, a) && bears(run, b ?? []) : true);

/** Makes one move and answers what came of it, or null where it can't be made. */
export function act(run, move) {
  if (!can(run, move)) return null;
  const told = [], [a, b] = move.length > 1 ? move.slice(1).split(".").map(Number) : [-1, -1];
  run.moves++;
  if (run.fight) run.fight.fired = 0;
  switch (move[0]) {
    case "x": run.done = run.at !== "fight"; run.at = "over"; run.fight = null; told.push({ t: "left" }); break;
    case "p": play(run, a, b ?? -1, told); break;
    case "q": {
      const [vial] = run.vials.splice(a, 1), f = run.fight;
      told.push({ t: "drink", vial, target: b ?? -1 });
      f.job = { card: "", steps: [...tower.vials[vial].do], on: { target: b ?? -1, x: 0, strong: false, by: "vial", adds: [], card: "" }, lights: 0 };
      work(run, told);
      break;
    }
    case "d": told.push({ t: "poured", vial: run.vials.splice(a, 1)[0] }); break;
    case "e": endTurn(run, told); break;
    case "g": run.path.push(a); arrive(run, told); break;
    case "k": { const keep = a >= 0 ? run.given[a] : ""; run.given = []; if (keep) takeKeep(run, keep, told); onward(run, told); break; }
    case "c": { const card = a >= 0 ? run.offer[a] : ""; run.offer = []; if (card) { const at = leaves(run, card); if (at >= 0) run.deck.splice(at, 1); for (let i = run.floor > 0 ? more(run, "threefold") : 0; i >= 0; i--) gainCard(run, card, told); } onward(run, told); break; }
    case "r": heal(run, part(run.most, Math.max(0, 30 + more(run, "rest") - (planOf(run).start ? 0 : nightOf(run).cold ?? 0)), 100), told); onward(run, told); break;
    case "s": heal(run, part(run.most, 1, 10), told); run.embers = bankedOf(run); told.push({ t: "embers" }); onward(run, told); break;
    case "u": polish(run, a, told); onward(run, told); break;
    case "z": { const twist = run.offer[a]; run.offer = []; turnTo(run, twist, told); told.push({ t: "twist", twist }); onward(run, told); break; }
    case "b": { const item = run.shop.cards[a]; pay(run, item); gainCard(run, item.name, told); onward(run, told); break; }
    case "w": { const item = run.shop.keeps[a]; pay(run, item); takeKeep(run, item.name, told); onward(run, told); break; }
    case "v": { const item = run.shop.vials[a]; pay(run, item); takeVial(run, item.name, told); break; }
    case "t": run.coins -= run.shop.cut; run.shop.cut = 0; run.cuts++; change(run, "cut", a, told); break;
    case "n": run.back = ""; onward(run, told); break;
    case "o": { const way = waysOf(run)[a]; run.todo.push(...way.do); onward(run, told); break; }
    case "h": {
      if (run.fight) { answer(run, a, told); break; }
      const what = run.choose; run.choose = ""; change(run, what, a, told); onward(run, told); break;
    }
  }
  // A fight can be over as it begins, and one can fall on the way.
  while (run.at === "fight" && !run.fight.ask && settle(run, told));
  if (run.hp <= 0 && run.at !== "over" && !saved(run, told)) { run.at = "over"; told.push({ t: "lost" }); }
  return told;
}
function pay(run, item) { run.coins -= item.cost; item.cost = 0; }

/** The floor one stands on counts once nothing is left to be fought there. */
export const climbedOf = (run) => run.won || run.done || (run.at !== "fight" && run.at !== "over") ? run.floor : Math.max(0, run.floor - 1);
/** Floors climbed, the light of the best shine, and at the top what is left of life and how few turns it took. */
export function score(run) {
  const plan = planOf(run), par = plan.par ?? 60, climbed = climbedOf(run);
  const base = climbed * 100 + Math.min(run.best, plan.light ?? 150) * 2 + run.sparks.length * 100 + (run.won ? (run.floor > 50 ? 2000 : 500) + part(run.hp * 600, 1, Math.max(1, run.most)) + Math.max(0, par - run.turns) * 10 : 0);
  return Math.floor(base * nightOf(run).pay / 100);
}
/** Every move that can be made. */
export function moves(run) {
  if (run.at === "over") return [];
  const all = ["e", "c", "k", "r", "s", "n"], f = run.fight, foes = f?.foes.length ?? 0;
  const list = (what, count) => { for (let a = 0; a < count; a++) all.push(`${what}${a}`); };
  if (f) {
    if (f.ask) list("h", f[f.ask.from].length);
    else for (const [what, count, does] of [["p", f.hand.length, (a) => aimed(f.hand[a])], ["q", run.vials.length, (a) => aimsVial(run.vials[a])]]) for (let a = 0; a < count; a++) { if (does(a)) for (let b = 0; b < foes; b++) all.push(`${what}${a}.${b}`); else all.push(`${what}${a}`); }
  } else { for (const what of "gckwvobz") list(what, 9); for (const what of "uth") list(what, run.deck.length); }
  return all.filter((move) => can(run, move));
}
