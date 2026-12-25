// Joins worker/tower/*.json, the one place of what there is in the tower, into
// worker/tower.json (for the server) and ui/rules/tower.js (for the screen),
// and its words into ui/locales:  node tests/tower.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
const at = (name) => new URL(`../${name}`, import.meta.url), read = (name) => JSON.parse(readFileSync(at(name), "utf8"));

const joined = ["heroes", "cards", "keeps", "vials", "events", "foes", "twists", "acts", "deeds"];
export function join() {
  const all = { ...read("worker/tower/base.json") }, wrong = [];
  for (const kind of joined) all[kind] = { ...all[kind] };
  const files = readdirSync(at("worker/tower")).filter((name) => name.endsWith(".json") && name !== "base.json").sort();
  // The heroes stand in the order they are chosen in.
  const first = ["hero-wick.json", "hero-mora.json", "hero-tobin.json", "hero-isolde.json"];
  for (const name of [...first.filter((each) => files.includes(each)), ...files.filter((each) => !first.includes(each))]) for (const [kind, things] of Object.entries(read(`worker/tower/${name}`))) {
    if (!joined.includes(kind)) { wrong.push(`${name}: ${kind} is not a kind of thing`); continue; }
    for (const [key, is] of Object.entries(things)) { if (all[kind][key]) wrong.push(`${name}: ${kind} ${key} is there already`); all[kind][key] = is; }
  }
  // The floors of a climb of acts, from the rows each act has.
  for (const plan of Object.values(all.climbs)) for (const what of ["rows", "foes"]) if (plan[what]) plan[what] = plan[what].flatMap((each) => plan.acts && typeof each === "string" ? all[what === "rows" ? "rows" : "foesof"][each] : [each]);
  delete all.rows; delete all.foesof;
  // What comes at parts of a foe's life, in the order it comes; and what each is on hard nights.
  const turns = ({ half, at: others, ...is }) => { const list = [...(half ? [{ hp: 50, half: 1, ...half }] : []), ...(others ?? [])].sort((a, b) => b.hp - a.hp); return list.length > 0 ? { ...is, turns: list } : is; };
  all.hards = {};
  for (const [kind, { hard, ...is }] of Object.entries(all.foes)) {
    all.foes[kind] = turns(is);
    if (hard) all.hards[kind] = turns({ ...is, ...hard, moves: { ...is.moves, ...hard.moves } });
  }
  return { all, wrong: [...wrong, ...check(all)] };
}

/* Whether everything is made of what the rules know. */
const ops = "hit guard draw oil heal lose might surge firm thorns wound dim smoulder sap strip add copy fill snuff white tint cleanse now stay make burn throw pick shape free again twice next always power if endturn coins most moth bite glass shatter toll ring".split(" ");
const wayOps = "hp lose heal healall healpart most mostpart coins vials vial polish polishall swap rare cards anycards card keep gain losekeep choose cutburdens fight odds go embers draft heap".split(" ");
const foeOps = "hit guard guardall might mightall heal healall dim shade foul snuff charge thorns call give steal frail chain cleanse flee die".split(" ");
const counts = "r s a p k lit room hand draw spent burnt x wound dim smoulder guard might oil shone blazes played red blue gold foes hurt gone turn deck moths glass tolls keeps".split(" ");
const fights = "fight turn end play play:r play:s play:a shine shine:r shine:s shine:a whole hurt held kill burnt shuffle wounded guarded drink ring shattered won".split(" ");
const onWay = "take floor rest shop event chest polish card boss".split(" ");
const mores = "oil hand size long:r long:s long:a long3 blaze blaze:r blaze:s blaze:a first offer vials price rest coins keepguard keepoil keephand glassmost nodraw norest noshop nopolish nocoins noheal foehp foemight revive shade cold strangers wings strong threefold hunt rares endless two".split(" ");
const whos = ["one", "all", "any", "low"];
function check(all) {
  const wrong = [], bad = (where, what) => wrong.push(`${where}: ${what}`);
  const number = (n, where) => { if (Array.isArray(n) ? n.length !== 3 || !Number.isInteger(n[0]) || !Number.isInteger(n[1]) || !counts.includes(n[2]) : !Number.isInteger(n)) bad(where, `${JSON.stringify(n)} is no number`); };
  const cond = (c, where) => { if (!Array.isArray(c)) return bad(where, `${JSON.stringify(c)} is no condition`); const [what, a, b] = c; if (what === "below" ? !counts.includes(a) || !Number.isInteger(b) : what === "last" ? !"rsapk".includes(a) : what === "will" || what === "half" ? false : what === "joined" ? !Number.isInteger(a) : !counts.includes(what) || !Number.isInteger(a)) bad(where, `${JSON.stringify(c)} is no condition`); };
  const who = (w, where) => { if (!whos.includes(w)) bad(where, `${JSON.stringify(w)} is nobody`); };
  const steps = (does, where) => {
    if (!Array.isArray(does)) return bad(where, "no steps");
    for (const step of does) {
      if (!Array.isArray(step)) { bad(where, `${JSON.stringify(step)} is no step`); continue; }
      const [op, n, a, b] = step, here = `${where} ${op}`;
      if (!ops.includes(op)) { bad(where, `no step ${op}`); continue; }
      if (op === "hit") { number(n, here); number(a, here); who(b, here); }
      if (["wound", "dim", "smoulder", "sap"].includes(op)) { number(n, here); who(a, here); }
      if (["guard", "draw", "oil", "heal", "lose", "might", "surge", "firm", "thorns", "coins", "moth", "glass"].includes(op)) number(n, here);
      if (["twice", "most", "ring", "again", "free", "toll", "shatter"].includes(op) && !Number.isInteger(n)) bad(here, "wants a number");
      if (op === "strip") who(n, here);
      if (op === "shatter") who(a, here);
      if (op === "add" && !("rsapk".includes(n) && (a === undefined || a > 0))) bad(here, "wants a color");
      if (op === "tint" && !((n === "any" || "rsapk".includes(n)) && "rsap".includes(a))) bad(here, "wants two colors");
      if (op === "make") { if (!all.cards[n]) bad(here, `no card ${n}`); number(a, here); if (!["hand", "draw", "spent"].includes(b)) bad(here, `no place ${b}`); }
      if (op === "pick" && !(["spent", "draw", "burnt", "hand"].includes(n) && a > 0 && ["hand", "top", "copy"].includes(b))) bad(here, JSON.stringify(step));
      if ((op === "burn" || op === "throw") && !(Number.isInteger(n) || ["all", "any", "r", "s", "a", "p", "n"].includes(n))) bad(here, JSON.stringify(n));
      if (op === "power" && !(["might", "eye", "sun", "halo", "lamp", "room"].includes(n) && Number.isInteger(a))) bad(here, JSON.stringify(step));
      if (op === "if") { cond(n, here); steps(a, here); if (b) steps(b, here); }
      if (op === "next") steps(n, here);
      if (op === "toll") steps(a, here);
      if (op === "always") { if (!fights.includes(n)) bad(here, `no trigger ${n}`); steps(a, here); if (b?.if) cond(b.if, here); if (b) for (const key of Object.keys(b)) if (!["every", "once", "if"].includes(key)) bad(here, key); }
    }
  };
  const way = (does, where) => {
    if (!Array.isArray(does)) return bad(where, "no steps");
    for (const [op, n, a, b] of does) {
      if (!wayOps.includes(op)) bad(where, `no step ${op}`);
      if (op === "card" && !all.cards[n]) bad(where, `no card ${n}`);
      if (op === "vial" && !all.vials[n]) bad(where, `no vial ${n}`);
      if (op === "gain" && typeof n === "string" && n !== "boss" && !all.keeps[n]) bad(where, `no keepsake ${n}`);
      if (op === "go" && !all.events[n]?.page) bad(where, `no page ${n}`);
      if (op === "odds") { way(a, where); if (b) way(b, where); }
      if (op === "fight") { for (const kind of n) if (!all.foes[kind]) bad(where, `no foe ${kind}`); }
      if (op === "choose" && !["cut", "polish", "copy", "change"].includes(n)) bad(where, `can't choose to ${n}`);
    }
  };
  const foe = (does, is, where) => { for (const [op, n] of does) { if (!foeOps.includes(op)) bad(where, `no step ${op}`); if (op === "call" && !all.foes[n]) bad(where, `no foe ${n}`); if (op === "give" && !all.cards[n]) bad(where, `no card ${n}`); } };
  for (const [name, is] of Object.entries(all.cards)) {
    const where = `card ${name}`;
    if (!["r", "s", "a", "p", "k", "n"].includes(is.c)) bad(where, `color ${is.c}`);
    if (![0, 1, 2, 3, 9].includes(is.tier)) bad(where, `tier ${is.tier}`);
    if (is.hero && !all.heroes[is.hero]) bad(where, `hero ${is.hero}`);
    if (!is.up && !is.kind) bad(where, "can't be polished");
    if (is.up && JSON.stringify({ ...is, ...is.up }) === JSON.stringify(is)) bad(where, "polishing changes nothing");
    for (const each of [is, is.up ?? {}]) { if (each.do) steps(each.do, where); if (each.held) steps(each.held, where); if (each.when) cond(each.when, where); }
  }
  for (const [name, is] of [...Object.entries(all.keeps), ...Object.entries(all.twists)]) {
    const where = `keep ${name}`;
    for (const each of is.does ?? (is.on ? [is] : [])) { if (fights.includes(each.on)) steps(each.do, where); else if (onWay.includes(each.on)) way(each.do, where); else bad(where, `no trigger ${each.on}`); if (each.if) cond(each.if, where); }
    for (const key of Object.keys(is.more ?? {})) if (!mores.includes(key)) bad(where, `more ${key}`);
    if (!is.does && !is.on && !is.more && !is.start) bad(where, "does nothing");
    if (is.start) way(is.start, where);
  }
  for (const [name, is] of Object.entries(all.vials)) { if (!is.auto) steps(is.do, `vial ${name}`); if (![1, 2, 3].includes(is.tier)) bad(`vial ${name}`, "tier"); }
  for (const [name, is] of Object.entries(all.events)) { if (!is.page && !is.acts) bad(`event ${name}`, "in no act"); if (!(is.ways?.length > 0 && is.ways.length < 6)) bad(`event ${name}`, "ways"); for (const each of is.ways ?? []) way(Array.isArray(each) ? each : each.do, `event ${name}`); 
    // One who has nothing left but a breath can still go on from it.
    const free = (each) => Array.isArray(each) && !each.some(([op, n]) => ["hp", "coins"].includes(op) && n < 0);
    if (!(is.ways ?? []).some(free)) bad(`event ${name}`, "no way out for one with nothing"); }
  for (const [name, is] of [...Object.entries(all.foes), ...Object.entries(all.hards)]) {
    const where = `foe ${name}`;
    for (const does of Object.values(is.moves)) foe(does, is, where);
    for (const plan of [is.plan ?? [], is.after ?? [], ...(is.turns ?? []).map((turn) => turn.plan ?? [])]) for (const move of plan) if (!is.moves[move]) bad(where, `no move ${move}`);
    foe([...(is.counted ?? []), ...(is.last ?? []), ...(is.turns ?? []).flatMap((turn) => turn.do ?? [])], is, where);
    if (is.split && !all.foes[is.split]) bad(where, `no foe ${is.split}`);
  }
  for (const group of [...Object.values(all.groups), ...Object.values(all.acts).flatMap((act) => Object.values(act))].flat()) for (const kind of group) if (!all.foes[kind]) bad("groups", `no foe ${kind}`);
  for (const [name, is] of Object.entries(all.heroes)) { for (const card of is.start) if (!all.cards[card]) bad(`hero ${name}`, `no card ${card}`); if (is.keep && !all.keeps[is.keep]) bad(`hero ${name}`, `no keepsake ${is.keep}`); }
  return wrong;
}

/* Written so that it can be read: a thing on each line, and what is still long broken once more. */
const wide = 300;
function kept(is, deep = "") {
  const flat = JSON.stringify(is);
  if (is === null || typeof is !== "object" || (deep !== "" && flat.length <= wide)) return flat;
  const more = `${deep}  `, list = Array.isArray(is);
  const lines = list ? is.map((each) => more + kept(each, more)) : Object.entries(is).map(([key, each]) => `${more}${JSON.stringify(key)}: ${kept(each, more)}`);
  return `${list ? "[" : "{"}\n${lines.join(",\n")}\n${deep}${list ? "]" : "}"}`;
}
export const made = (text) => `// Made from worker/tower/ by tests/tower.mjs: change it there.\nexport default ${text};\n`;
/** Words as they are kept: one to a line, with nothing before it. */
export const lined = (words) => `${JSON.stringify(words, null, 1).replace(/\n +/g, "\n").replace(/^("(?:[^"\\]|\\.)*"): /gm, "$1:")}\n`;
const deep = (to, from) => { for (const [key, is] of Object.entries(from)) if (is && typeof is === "object") { if (typeof to[key] !== "object") to[key] = {}; deep(to[key], is); } else to[key] = is; };

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const { all, wrong } = join();
  if (wrong.length > 0) { console.error(wrong.join("\n")); process.exitCode = 1; }
  const text = kept(all);
  writeFileSync(at("worker/tower.json"), `${text}\n`);
  writeFileSync(at("ui/rules/tower.js"), made(text));
  if (existsSync(at("worker/tower/words"))) for (const name of readdirSync(at("worker/tower/words")).sort()) for (const [code, words] of Object.entries(read(`worker/tower/words/${name}`))) {
    const file = `ui/locales/${code}.json`, had = read(file); deep(had, words);
    writeFileSync(at(file), lined(had));
  }
  console.log(Object.entries(all).filter(([kind]) => joined.includes(kind)).map(([kind, things]) => `${kind} ${Object.keys(things).length}`).join(", "));
}
