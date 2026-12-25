// Plays climbs by itself, as a beginner, an ordinary player and an expert
// would, to measure the tower:  node tests/players.mjs [climbs] [night] [who,who]
// None of them knows the order of the cards to come.
import { act, can, face, intent, mapOf, moves, nameOf, newRun, runsOf, score, shineOf, tower, ways, waysOf } from "../ui/rules/rules.js";

export const chanceOf = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), seed | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const copy = (run) => structuredClone(run);
/** The harm the foes have shown they are about to do. */
export const coming = (run) => run.fight.foes.reduce((sum, foe) => sum + (foe.hp > 0 ? intent(foe).reduce((all, each) => all + (each.op === "hit" ? each.n * each.times : 0), 0) : 0), 0);

/* A copy to think with. What never changes while one thinks is shared. */
const plainCopy = (value) => { if (Array.isArray(value)) { const list = value.slice(); for (let i = 0; i < list.length; i++) if (list[i] && typeof list[i] === "object") list[i] = plainCopy(list[i]); return list; } const to = {}; for (const key in value) { const is = value[key]; to[key] = is && typeof is === "object" ? plainCopy(is) : is; } return to; };
const thought = (run) => {
  const f = run.fight, foes = f.foes.map((foe) => ({ ...foe }));
  return { ...run, deck: run.deck.slice(), vials: run.vials.slice(), keeps: run.keeps.slice(), tally: { ...run.tally }, todo: [], given: [], offer: [],
    fight: { ...f, foes, draw: f.draw.slice(), hand: f.hand.slice(), spent: f.spent.slice(), burnt: f.burnt.slice(), lights: f.lights.map((light) => ({ ...light })), free: f.free.map((each) => ({ ...each })), nexts: f.nexts.slice(), always: f.always.map((each) => ({ ...each })), tolls: f.tolls.map((toll) => ({ ...toll })), did: { ...f.did }, within: [], due: f.due.slice(), job: f.job && plainCopy(f.job), ask: f.ask && { ...f.ask } } };
};

/* What steps are worth, by and large: a hit of one is one. */
const usual = { r: 1.2, s: 1.2, a: 0.8, p: 0.3, k: 0.2, lit: 2, room: 2.2, hand: 3, draw: 8, spent: 6, burnt: 2, x: 2.5, wound: 4, dim: 1, smoulder: 5, guard: 9, might: 2.5, oil: 1, shone: 0.6, blazes: 4, played: 2, red: 0.8, blue: 0.8, gold: 0.6, foes: 1.6, hurt: 3, gone: 2, turn: 4, deck: 24, moths: 5, glass: 10, tolls: 1.6, keeps: 8 };
const n_ = (n) => Array.isArray(n) ? n[0] + n[1] * (usual[n[2]] ?? 1) : typeof n === "number" ? n : 1;
const often = { fight: 0, turn: 5, end: 5, play: 16, "play:r": 6, "play:s": 6, "play:a": 4, shine: 5, "shine:r": 3, "shine:s": 3, "shine:a": 2, whole: 1.5, hurt: 3, held: 4, kill: 1, burnt: 2, shuffle: 1.5, wounded: 5, guarded: 8, drink: 0.4, ring: 4, shattered: 1.5, won: 1 };
export function stepsWorth(does) {
  let v = 0;
  for (const [op, n, a, b] of does ?? []) switch (op) {
    case "hit": v += n_(n) * n_(a) * (b === "all" ? 1.5 : b === "any" ? 0.9 : 1); break;
    case "again": v += n * 0.5; break;
    case "guard": v += n_(n) * 1.05; break;
    case "draw": v += n_(n) * 5; break; case "oil": v += n_(n) * 7; break; case "heal": v += n_(n) * 2; break; case "lose": v -= n_(n) * 1.6; break;
    case "might": v += n_(n) * 8; break; case "surge": v += n_(n) * 2.5; break; case "firm": v += n_(n) * 7; break; case "thorns": v += n_(n) * 4; break;
    case "wound": v += n_(n) * 1.7 * (a === "all" ? 1.5 : 1); break; case "dim": v += n_(n) * 4 * (a === "all" ? 1.5 : 1); break; case "smoulder": v += n_(n) * 2.2 * (a === "all" ? 1.5 : 1); break; case "sap": v += n_(n) * 6; break; case "strip": v += 4; break;
    case "add": v += 3.5 * (a ?? 1); break; case "copy": v += 4; break; case "fill": v += 8; break; case "snuff": v -= n === "all" ? 6 : 2.5 * (n ?? 1); break; case "white": case "cleanse": v += 3; break; case "tint": v += 4; break; case "now": v += 3; break; case "stay": v += 3; break;
    case "make": v += n_(a) * (tower.cards[n]?.kind === "burden" || ["soot", "cobweb", "cinder"].includes(n) ? -4 : 5); break;
    case "burn": case "throw": v += n === "all" ? -4 : op === "burn" ? 1 : -2; break; case "pick": v += a * 5; break; case "shape": v += n === "all" ? 8 : 3; break; case "free": v += n * 7; break; case "twice": v += n * 9; break;
    case "next": v += stepsWorth(n) * 0.8; break; case "toll": v += stepsWorth(a) * (n > 2 ? 0.75 : 0.85); break;
    case "always": v += stepsWorth(a) * (b?.once ? Math.min(4, often[n]) : often[n]) / (b?.every ?? 1) * (b?.if ? 0.6 : 1) * 0.7; break;
    case "power": v += a * { might: 9, eye: 18, sun: 6, halo: 4, lamp: 24, room: 4 }[n]; break;
    case "if": v += stepsWorth(a) * 0.65 + stepsWorth(b) * 0.35; break; case "endturn": v -= 5; break;
    case "coins": v += n_(n) * 0.2; break; case "most": v += n * 3; break;
    case "moth": v += n_(n) * 3; break; case "bite": v += n_(n) * 5; break; case "glass": v += n_(n) * 1.4; break; case "shatter": v += 8 * n * (a === "all" ? 1.4 : 1); break; case "ring": v += n * 4; break;
  }
  return v;
}

export const w = { hp: 16, foe: 30, foehp: 4, wound: 5, dim: 12, might: 25, thorns: 8, sun: 9, halo: 10, eye: 35, r: 12, s: 11, a: 11, moths: 7, glass: 4.5, firm: 18, lamp: 45, toll: 3.6, tollguard: 4.5 };
const plain = { ...w }, worths = new Map();
const lasting = (does) => { let v = worths.get(does); if (v === undefined) worths.set(does, v = stepsWorth(does)); return v; };
const bellsOf = (run) => 1 + 32 * run.deck.filter((card) => tower.cards[nameOf(card)].do.some(([op]) => op === "toll")).length / run.deck.length;
const shielding = (does) => does.reduce((sum, [op, n]) => sum + (op === "guard" ? n_(n) : 0), 0);
/* How good things stand in a fight, to one who sees what the lantern holds. */
export function worthOf(run, { lantern = true } = {}) {
  if (run.at === "over") return run.won ? 1e5 : -1e5;
  if (run.at !== "fight") return 5000 + run.hp * 12 + run.vials.length * 30;
  const f = run.fight, bites = f.moths * f.lights.filter((light) => light.c !== "k").length, harm = Math.max(0, coming(run) - f.guard - f.glass), scale = 60 / Math.max(60, run.most * 1);
  if (harm >= run.hp) return -20000 - harm;
  let v = (run.hp - harm) * w.hp + Math.min(f.guard, coming(run)) * 0.5;
  if (harm > run.hp * 0.7) v -= 150;
  let all = 0, left = bites;
  for (const foe of f.foes) if (foe.hp > 0) {
    all += foe.hp;
    v -= w.foe + foe.hp * w.foehp + foe.guard * 1.5 - Math.min(foe.wound, 12) * w.wound - Math.min(foe.dim, 3) * w.dim - Math.min(foe.smoulder * (foe.smoulder + 1) / 2, foe.hp) * 2.6;
  }
  v += Math.min(left, all) * w.foehp * 0.8;
  const long = all / 60;
  v += (f.might * w.might + f.thorns * w.thorns + f.sun * w.sun + f.halo * w.halo + f.eye * w.eye + f.firm * w.firm + f.lamp * w.lamp) * Math.min(3, long);
  // How often bells ring lies in how many of the deck's cards are bells.
  const bells = f.always.length > 0 ? bellsOf(run) : 0;
  for (const each of f.always) v += (Math.max(4, lasting(each.do) * (each.do[0][0] === "ring" ? bells / 3 : 1)) + (each.on === "ring" || each.on === "turn" || each.on === "end" ? shielding(each.do) * 2 : 0)) * (each.on === "ring" ? (each.once ? Math.min(6, bells) : bells) : often[each.on] ?? 2) / 4 / (each.every ?? 1) * Math.min(3, long) * 1.3;
  for (const does of f.nexts) v += lasting(does) * 2.5 + shielding(does) * w.tollguard;
  // A bell is a promise: its guard will hold a whole blow, which a point of life tells better than a point of a foe's; and one for a foe about to fall is lost.
  for (const toll of f.tolls) v += (lasting(toll.do) * w.toll + shielding(toll.do) * w.tollguard) / (1 + 0.08 * toll.in) * (toll.target >= 0 && !(f.foes[toll.target]?.hp > 0) && toll.do.every((step) => step.includes("one")) ? 0 : 1);
  if (f.tolls.length > 1) { const at = {}; for (const toll of f.tolls) at[toll.in] = (at[toll.in] ?? 0) + 1; for (const n of Object.values(at)) if (n > 1) v += w.dim * 0.7 * f.foes.filter((foe) => foe.hp > 0).length; }
  v += f.moths * w.moths * Math.min(2, long) + (f.glass - Math.max(0, Math.min(f.glass, coming(run) - f.guard)) * 0.4) * w.glass;
  if (lantern && f.size) { const size = shineOf(run); for (const each of runsOf(f.lights)) v += { r: w.r, s: w.s, a: w.a, p: 9, k: -2 }[each.c] * (each.c === "k" ? 1 : [0, 0.7, 2.8, 7, 12, 15][Math.min(5, each.n)] * (size[each.c][3] / tower.shine[each.c][3])) * (0.4 + 0.6 * f.lights.length / f.size); }
  if (f.ask) v += 6;
  void scale;
  v += f.oil * 2 + f.hand.length + run.vials.length * 25;
  return v;
}

const mayAsk = (move) => move[0] === "p" || move[0] === "q" || move[0] === "h";
function greedy(run, chance, sight) {
  const f = run.fight, able = moves(run).filter((move) => mayAsk(move) && !(move[0] === "q" && run.hp > run.most * 0.4 && f.kind === "fight"));
  let best = f.ask ? able[Math.floor(chance() * able.length)] : "e", most = f.ask ? -Infinity : worthOf(run, sight);
  const tried = new Set();
  for (const move of able) {
    const same = move[0] === "p" ? f.hand[+move.slice(1).split(".")[0]] + (move.split(".")[1] ?? "") : move;
    if (tried.has(same)) continue; tried.add(same);
    const next = thought(run);
    if (sight.lantern === false) { next.fight.size = 0; next.fight.lights = []; }
    next.fight.draw.sort(() => chance() - 0.5);
    act(next, move);
    const v = worthOf(next, sight) + (move[0] === "p" && face(f.hand[+move.slice(1).split(".")[0]]).do.some(([op]) => op === "draw") ? 15 : 0);
    if (v > most) { most = v; best = move; }
  }
  return best;
}
function search(run, chance, wide = 14, deep = 9, sight) {
  const worth = (at) => worthOf(at, sight), start = thought(run);
  if (sight?.lantern === false) { start.fight.size = 0; start.fight.lights = []; }
  start.fight.draw.sort(() => chance() - 0.5);
  start.fight.s = Math.floor(chance() * 4294967296);
  const none = run.fight.ask ? moves(run).filter((move) => move[0] === "h")[0] : "e", hold = run.fight.kind === "fight" && run.hp > run.most * 0.5;
  let edge = [{ run: start, first: none, v: run.fight.ask ? -Infinity : worth(start) }], best = edge[0];
  for (let depth = 0; depth < deep; depth++) {
    const next = new Map();
    for (const at of edge) {
      const tried = new Set();
      for (const move of moves(at.run)) {
        if (!mayAsk(move) || (move[0] === "q" && hold)) continue;
        const same = move[0] === "p" ? at.run.fight.hand[+move.slice(1).split(".")[0]] + (move.split(".")[1] ?? "") : move[0] === "h" ? `h${at.run.fight[at.run.fight.ask.from][+move.slice(1)]}` : move;
        if (tried.has(same)) continue;
        tried.add(same);
        const to = thought(at.run);
        act(to, move);
        const v = worth(to), each = { run: to, first: depth ? at.first : move, v }, name = v.toFixed(2) + (to.fight?.hand.length ?? "");
        if (!next.has(name)) next.set(name, each);
        if (v > best.v && !to.fight?.ask) best = each;
      }
    }
    edge = [...next.values()].filter((each) => each.run.at === "fight").sort((a, b) => b.v - a.v).slice(0, wide);
    if (edge.length === 0) break;
  }
  return best.first;
}

/* What an expert thinks of a card, for the deck there is. */
export const liking = { whiteflame: 8.2, mist: 8.1, echo: 8, quickguard: 7.6, spark: 7.5, pinchout: 7.5, halo: 7.5, flurry: 7.2, oildrop: 7, afterglow: 7.2, moonwater: 7, clearsight: 7, sunfire: 6.8, highnoon: 6.8, reddawn: 7.2, deepwell: 6.8, shadowfeast: 6.7, mark: 6.7, hightide: 6.9, irondoor: 6.4, emberrain: 6.4, rime: 6.2, longflame: 6.2, notch: 5.8, backdraft: 6.2, kindle: 6.3, bluehour: 6.2, fallingstar: 6, wardrum: 6, sweep: 5.6, reopen: 5.4, heavyblow: 5.4 };
Object.assign(liking, { // Mora's
  longsleep: 8.0, nightmilk: 7.9, moonfilm: 7.9, moonrise: 7.7, mothmantle: 7.4, cocoon: 7.4, twinpale: 7.3, twinshadow: 7.3, wholeblaze: 7.3, healdust: 7.3, manywings: 7.2, keptflame: 7.1, nightlight: 7.1, readbylight: 6.9, steadyhand: 6.9, wingstorm: 6.8, wingwall: 6.8, tallflame: 6.8, shutters: 6.7, borrowoil: 6.7, steadyoil: 6.7, wingbeat: 6.7, stirash: 6.6, sparkrain: 6.6, longnight: 6.6, heavycloak: 6.6, nestwall: 6.6, chokedust: 6.5, hoodlamp: 6.5, intofire: 6.5, bareroom: 6.5, fanembers: 6.5, warmash: 6.5, oilput: 6.4, widerlamp: 6.4, eyedust: 6.4, mothqueen: 6.4, mothcharm: 6.4, cinderpinch: 6.4, singedwing: 6.4, downlining: 6.4, dustveil: 6.3, wholebite: 6.3, stillhands: 6.3, lure: 6.2, comeback: 6.2, burningwings: 6.1, longburn: 6.1, ashsweep: 6.1, tippedoil: 6.1, lowburn: 6.1, ashgarden: 6.0, dampcloth: 6.0, evenhand: 6.0, darkcall: 6.0, sortthrough: 6.0, lampswing: 6.0, gnawclean: 6.0, singedhand: 5.9, pinchwick: 5.9, coalpoke: 5.9, beforeburst: 5.9, goldpollen: 5.7, moltendrip: 5.7, unlitblade: 5.6, brightedge: 5.6, sweetsmoke: 5.4, wingcut: 5.4, shakelamp: 5.4, porchlight: 5.4, sugarwater: 5.4, doublewick: 5.3, wingedflame: 5.3, foundagain: 5.1,
});
Object.assign(liking, { // Tobin's, from tests/worth.mjs
  shoulderin: 7.1, tinbell: 7.1, bronzewall: 6.7, leanin: 6.4, handoverhand: 6.3, lowhum: 6.2, muffledbell: 6.2, doorsill: 6.2, deepbell: 6.1, waxrag: 6.0, cuppedear: 6.0, sheepbells: 6.0, widestance: 6.0, thinbell: 6.0, windchime: 5.9, slowstep: 5.7, chalkmark: 5.6, ironhead: 5.5, widearc: 5.5, clapper: 5.4, barerope: 5.3, waitingblow: 5.3, crackedbell: 5.2, backswing: 5.1, towerwalls: 8.1, eveningbell: 7.3, moonbell: 7.2, slowoil: 7.2, twinbells: 7.1, oldknees: 7.1, bellskirt: 6.8, wetrope: 6.8, pullrope: 6.7, wearythem: 6.7, twohands: 6.6, ringingears: 6.5, countstrokes: 6.4, underbell: 6.3, errand: 6.3, heldhammer: 6.2, middaybell: 6.2, nailhail: 6.2, struckbronze: 6.1, samehour: 6.0, breakframe: 6.0, pound: 5.9, rustbell: 5.9, coldiron: 5.9, splinterbell: 5.8, bellwatch: 5.8, towerbell: 5.7, ropeburn: 5.7, plumbweight: 5.6, secondblow: 5.5, lightyoke: 5.5, polishbronze: 5.3, stoppedhour: 8.1, lullaby: 7.9, goldenhour: 7.7, longpeal: 7.6, secondpeal: 7.3, goldtongue: 7.2, nightbell: 7.1, alltogether: 7.0, unhurried: 6.8, tirelesshand: 6.8, thirteenth: 6.5, bareyoke: 6.5, castanew: 6.5, fallenbell: 6.3, swayingyoke: 6.2, fullswing: 6.1, greatbell: 6.0, outsideknock: 5.9,
});
// Isolde's, measured by one who takes any card.
Object.assign(liking, { knockloose: 6.7, splinters: 5.8, glowingend: 5.7, barehands: 5.3, swingpipe: 5.5, cinderthrow: 6.3, sparkspit: 7.1, openstance: 5.7, setdown: 5.9, scorchmark: 5.3, thinpane: 7.2, gatherglass: 6.3, doublewall: 7, startover: 6.3, steamcloud: 6.8, lowstool: 6.3, slowcooling: 6.6, foldedcloth: 8, deepbreath: 6.8, burntfinger: 7.1, feedfurnace: 6.8, sweepup: 6.2, handfulsand: 6.8, sparkseed: 6.2, quicktap: 6.7, leanonglass: 5.3, secondgather: 5.7, feverblow: 5.4, openfurnace: 6, moltenpour: 6.3, fancoals: 6.5, fulltoburst: 7.2, jaggededge: 5, feverheat: 6.3, whitehot: 6.4, brightshards: 5.5, sharprim: 6, bigbubble: 7.8, annealed: 6.9, safebehind: 6.7, sealcrack: 7, shelfrow: 7, quench: 6.7, bluntit: 6.9, steadyhands: 6.6, sitdown: 7, meltagain: 7.3, fetchback: 5.2, wincing: 6.7, savebreath: 7.7, eyeforit: 6.9, scrapbucket: 5.8, goldrim: 6.7, heatcrack: 6.5, leftglow: 6.6, clearcast: 7.2, greatcrash: 5.6, lastheat: 6.8, livingfurnace: 5.6, blowandbreak: 6.8, furnacemouth: 6.2, glassheart: 5.8, overblown: 6.6, glasshouse: 7.4, stainedlight: 6.2, manylayers: 6.4, sistershell: 6.4, glassscar: 6.1, neverout: 6, finework: 6.4, allbreath: 6.4, widemouth: 6.6, ringingshards: 6, prismlight: 6.6 });
export function likes(card) {
  const is = face(card);
  if (is.kind === "burden") return -5;
  const guess = 5.4 + (stepsWorth(is.do) + stepsWorth(is.held) - (is.x ? 2.5 : is.cost) * 8.5 + (is.once ? -1 : 0)) / 5;
  return liking[is.name] !== undefined ? liking[is.name] : Math.max(2, Math.min(8.4, guess));
}
/* What each card is for, so that a deck comes to pull one way. */
const themes = new Map();
export function themeOf(card) {
  const name = face(card).name;
  if (themes.has(name)) return themes.get(name);
  const is = face(name), told = JSON.stringify([is.do, is.held, is.when ?? ""]), on = new Set([is.c]);
  for (const [key, find] of Object.entries({ wound: /"wound"/, smoulder: /"smoulder"/, moth: /"moths?"|"bite"/, glass: /"glass"|"shatter/, toll: /"tolls?"|"ring"/, might: /"might"|"surge"|"hit",\d+,[2-9]/, burn: /"burn"|"burnt"/, dim: /"dim"/, thorns: /"thorns"|"held"/, white: /"p"|"tint"|"copy"/, blaze: /"now"|"shine|"blazes"|"shone"/, hurt: /"lose"|"hurt"|"gone"|"half"/, throws: /"throw"/, guard: /"guard"\]?,\[|"firm"|"guarded"/ })) if (find.test(told)) on.add(key);
  themes.set(name, on); return on;
}
function fancy(run, name) {
  const mine = run.deck.map((card) => face(card)), is = face(name);
  const same = mine.filter((each) => each.c === is.c).length / mine.length;
  let v = likes(name) + same * 2 + (is.up ? 0.6 : 0);
  const shared = [...themeOf(name)].filter((theme) => theme.length > 1).map((theme) => mine.filter((each) => themeOf(each.name).has(theme)).length);
  if (shared.length > 0) v += Math.min(1.6, Math.max(...shared) * 0.3);
  const lasts = mine.filter((each) => each.do.some(([op]) => op === "power" || op === "always")).length;
  if (is.do.some(([op]) => op === "power" || op === "always") && lasts > 4) v -= (lasts - 4) * 0.8;
  if (mine.filter((each) => each.name === is.name).length > 1) v -= 0.7;
  return v - Math.max(0, mine.length - (tower.climbs[run.climb].acts ? 24 : 17)) * (tower.climbs[run.climb].acts ? 0.35 : 1);
}

export const players = {
  beginner: {
    fight(run, chance) {
      if (run.fight.ask) { const all = moves(run).filter((move) => move[0] === "h"); return all[Math.floor(chance() * all.length)]; }
      const able = moves(run).filter((move) => move[0] === "p"), f = run.fight, card = (move) => face(f.hand[+move.slice(1).split(".")[0]]);
      if (able.length === 0) return "e";
      const harm = coming(run) - f.guard - f.glass;
      if (run.hp < 18 && run.vials.length > 0 && chance() < 0.5) { const drink = moves(run).filter((move) => move[0] === "q"); if (drink.length) return drink[0]; }
      if (chance() < 0.55) {
        const blue = able.filter((move) => card(move).c === "s"), red = able.filter((move) => card(move).c === "r");
        if (harm > 5 && blue.length) return blue[0];
        if (red.length) return red.sort((a, b) => (f.foes[+a.split(".")[1]]?.hp ?? 0) - (f.foes[+b.split(".")[1]]?.hp ?? 0))[0];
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
  // As an expert, thinking less far, for long climbs.
  able: { fight: (run, chance) => search(run, chance, 5, 7), card: choose(1), rest: (run) => run.hp < run.most * 0.5 ? "r" : null, elite: 0.65, care: 1 },
  blind: { fight: (run, chance) => search(run, chance, 14, 9, { lantern: false }), card: choose(0.5), rest: (run) => run.hp < run.most * 0.5 ? "r" : null, elite: 0.7, care: 1 },
  // Plays as an expert and takes any card, to measure the cards.
  drifter: { fight: (run, chance) => search(run, chance, 5, 7), card: (run, chance) => `c${Math.floor(chance() * run.offer.length)}`, rest: (run) => run.hp < run.most * 0.5 ? "r" : null, elite: 0.6, care: 1 },
};
function choose(loose) {
  return (run, chance) => {
    if (run.offer.length === 0) return "c";
    const all = run.offer.map((name, i) => ({ i, v: fancy(run, name) + (chance() - 0.5) * loose })).sort((a, b) => b.v - a.v);
    return all[0].v < (tower.climbs[run.climb].acts ? 4.6 : 3.5) ? "c" : `c${all[0].i}`;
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
const gain = (card) => stepsWorth(face(`${card}+`).do) - stepsWorth(face(card).do) + (face(card).cost - face(`${card}+`).cost) * 8;
const polishFirst = ["wardrum", "emberrain", "highnoon", "sunfire", "clearsight", "echo", "hightide", "reddawn", "kindle", "flurry", "notch", "mark", "slash", "ward", "breath"];

export function step(run, who, chance) {
  const is = players[who], some = (list) => list[Math.floor(chance() * list.length)], all = () => moves(run).filter((move) => move !== "x"), cutFirst = (card) => face(card).kind === "burden" || (face(card).tier === 0 && !card.endsWith("+"));
  switch (run.at) {
    case "fight": return is.fight(run, chance);
    case "cards": { const move = is.card(run, chance); return can(run, move) ? move : `c${Math.floor(chance() * run.offer.length)}`; }
    case "twist": return `z${Math.floor(chance() * run.offer.length)}`;
    case "keep": { const mine = is.keeps ? run.given.findIndex((name) => is.keeps.includes(name)) : -1; return `k${mine >= 0 ? mine : Math.floor(chance() * run.given.length)}`; }
    case "map": {
      const map = mapOf(run), floor = map[run.path.length];
      const v = (lane) => ({ elite: run.hp > run.most * is.elite && is.elite ? 3 : -5, rest: run.hp < run.most * 0.6 ? 4 : 1, shop: run.coins > 80 ? 3 : 0.5, event: 1.5, fight: run.hp > run.most * 0.5 ? 2 : 0 }[floor[lane].kind] ?? 0) + chance() * 2;
      return `g${is.care ? ways(run).map((lane) => [v(lane), lane]).sort((a, b) => b[0] - a[0])[0][1] : some(ways(run))}`;
    }
    case "rest": {
      const now = is.rest(run);
      if (now && all().includes(now)) return now;
      const can = all().filter((move) => move[0] === "u");
      if (!can.length) return all()[0];
      if (is.care && chance() < 0.4) return "s";
      if (!is.care) return some(can);
      const rank = (move) => { const at = polishFirst.indexOf(run.deck[+move.slice(1)]); return at < 0 ? 8.5 : at; };
      return can.sort((a, b) => rank(a) - rank(b) || gain(run.deck[+b.slice(1)]) - gain(run.deck[+a.slice(1)]))[0];
    }
    case "shop": {
      if (!is.care) return chance() < 0.4 ? "n" : some(all());
      const buy = all();
      for (const kind of ["w", "b", "v", "t"]) {
        let some = buy.filter((move) => move[0] === kind);
        if (kind === "b") some = some.filter((move) => fancy(run, run.shop.cards[+move[1]].name) > 6.6);
        if (kind === "t") some = some.filter((move) => cutFirst(run.deck[+move.slice(1)]));
        if (some.length) return some[0];
      }
      return "n";
    }
    case "choose": {
      const list = all();
      if (!is.care) return some(list);
      const mine = (move) => run.deck[+move.slice(1)];
      if (run.choose === "cut") return list.sort((a, b) => likes(mine(a)) - likes(mine(b)))[0];
      if (run.choose === "polish") return list.sort((a, b) => gain(mine(b)) - gain(mine(a)))[0];
      if (run.choose === "change") return list.sort((a, b) => likes(mine(a)) - likes(mine(b)))[0];
      return list.sort((a, b) => likes(mine(b)) - likes(mine(a)))[0];
    }
    case "event": { const list = all().filter((move) => run.hp > 25 || !waysOf(run)[+move[1]].do.some(([op]) => op === "hp" || op === "fight")); return some(list.length ? list : all()); }
  }
}
export function climb(seed, who, given = {}, seen) {
  Object.assign(w, plain, players[who].w);
  const run = newRun(seed, given), chance = chanceOf(seed ^ 0x5bd1e995);
  for (let i = 0; run.at !== "over" && i < 9000; i++) {
    const move = step(run, who, chance), before = seen ? copy(run) : null;
    const told = act(run, move);
    if (!told) throw new Error(`${who} can't ${move} at ${run.at}`);
    seen?.(run, move, told, before);
  }
  return run;
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const count = Number(process.argv[2] ?? 200), night = Number(process.argv[3] ?? 0), climb_ = process.env.CLIMB ?? "full", heroes = process.env.HERO?.split(",") ?? ["wick"];
  for (const hero of heroes) for (const who of process.argv[4]?.split(",") ?? ["beginner", "unlit", "ordinary", "expert"]) {
    const n = !["beginner", "unlit", "ordinary"].includes(who) ? Math.ceil(count / 4) : count, floors = {}, kills = {};
    let sparks = 0, won = 0, moved = 0, turns = 0; const long = [0, 0, 0, 0, 0]; const scores = [], light = [];
    for (let i = 0; i < n; i++) {
      let last = "";
      const run = climb(1000 + i * 7919, who, { night, hero, climb: climb_ }, (now, move, told) => { for (const each of told) if (each.t === "shine") for (const one of each.runs) if (one.c !== "k") long[Math.min(4, one.n)]++; if (now.fight) last = now.fight.foes.map((foe) => foe.kind).join("+"); });
      won += run.won; sparks += run.sparks.length === 3; moved += run.moves; turns += run.turns; scores.push(score(run)); light.push(run.best);
      if (!run.won) { floors[run.floor] = (floors[run.floor] ?? 0) + 1; kills[last] = (kills[last] ?? 0) + 1; }
    }
    const at = (list, part) => list.sort((a, b) => a - b)[Math.floor((list.length - 1) * part)];
    console.log(hero.padEnd(6), who.padEnd(9), `won ${(won / n * 100).toFixed(0)}%`, `moves ${(moved / n).toFixed(0)}`, `turns ${(turns / n).toFixed(0)}`, `score ${at(scores, .1)}/${at(scores, .5)}/${at(scores, .9)}`, `best light ${at(light, .1)}/${at(light, .5)}/${at(light, .9)}`, `sparks 3: ${sparks}`, `runs of 2/3/4+ ${long.slice(2).map((all) => (all / n).toFixed(1)).join("/")}`, "lost at", JSON.stringify(floors), JSON.stringify(Object.fromEntries(Object.entries(kills).sort((a, b) => b[1] - a[1]).slice(0, 6))));
  }
}
