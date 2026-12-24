// A card as it is seen: its painting, its oil, its color's mark, and what it
// does as signs and numbers. Its words come only where it is held up.
import { dress } from "./stage/art.js";
import { make, sign } from "./dom.js";
import { icon } from "./icons.js";
import { cards, face, nameOf } from "./rules/rules.js";

let say = (key) => key;
export const speak = (words) => { say = words; };
export const cardName = (card) => say(`card.${nameOf(card)}`) + (card.endsWith("+") ? " +" : "");

/* The signs of each step: what is drawn, and its number. A number may be a sum: so much, and so much more for each of something. */
const flame = (c) => `<i class="c-${c}">${icon("flame")}</i>`;
const counted = { r: flame("r"), s: flame("s"), a: flame("a"), p: flame("p"), k: flame("k"), lit: icon("flame"), room: icon("ring"), hand: icon("card"), draw: icon("card"), spent: icon("card"), burnt: icon("burn"), deck: icon("card"), x: icon("drop", "c-a"), oil: icon("drop", "c-a"), wound: icon("wound", "c-r"), dim: icon("dim", "c-k"), smoulder: icon("smoulder", "c-a"), guard: icon("shield", "c-s"), might: icon("fist", "c-r"), shone: icon("star", "c-a"), blazes: icon("star", "c-a"), played: icon("card", "c-a"), red: icon("r", "c-r"), blue: icon("s", "c-s"), gold: icon("a", "c-a"), foes: icon("skull"), hurt: icon("heart", "c-h"), gone: icon("heart", "c-h"), turn: icon("glass"), moths: icon("moth", "c-m"), glass: icon("pane", "c-g"), tolls: icon("bell", "c-b") };
const sum = (n) => !Array.isArray(n) ? [n] : [n[0] || "", counted[n[2]] ?? icon("star"), `×${n[1]}`].filter((part) => part !== "");
const to = (who) => who === "all" ? icon("blades", "tiny") : "";
const signs = {
  hit: ([, n, times, who]) => Array.isArray(n) ? [icon(who === "all" ? "blades" : "blade", "c-r"), ...sum(n)] : [icon(who === "all" ? "blades" : "blade", "c-r"), Array.isArray(times) ? `${n}×` : times > 1 ? `${n}×${times}` : n, ...(Array.isArray(times) ? sum(times) : [])],
  again: ([, n]) => [icon("star", "c-a small") + icon("blade", "c-r"), n],
  hitwounds: ([, n, a]) => [icon("blade", "c-r"), n, icon("wound", "c-r"), `×${a}`],
  hitlights: ([, n, a, c]) => [icon("blade", "c-r"), n, flame(c), `×${a}`],
  guard: ([, n]) => [icon("shield", "c-s"), ...sum(n)],
  guardlights: ([, n, a, c]) => [icon("shield", "c-s"), n, flame(c), `×${a}`],
  snuff: ([, n]) => [icon("snuff"), ...(n > 1 ? [n] : n === "all" ? ["∗"] : [])], white: () => [icon("white", "c-p")], cleanse: () => [icon("cleanse", "c-s")], now: () => [icon("star", "c-a")], stay: () => [icon("star", "c-a small") + icon("flame")],
  tint: ([, from, c]) => [from === "any" ? icon("flame") : flame(from), "›", flame(c)],
  draw: ([, n]) => [icon("card", "c-a"), ...sum(n)], oil: ([, n]) => [icon("drop", "c-a"), ...sum(n)], might: ([, n]) => [icon("fist", "c-r"), ...sum(n)], surge: ([, n]) => [icon("fist", "c-r"), ...sum(n)], heal: ([, n]) => [icon("heart", "c-h"), ...sum(n)], lose: ([, n]) => [icon("heart", "c-h"), `−${n}`], firm: ([, n]) => [icon("shield", "c-s ringed"), `+${n}`], thorns: ([, n]) => [icon("thorns", "c-r"), ...sum(n)],
  wound: ([, n, who]) => [icon("wound", "c-r") + to(who), ...sum(n)], dim: ([, n, who]) => [icon("dim", "c-k") + to(who), ...sum(n)], smoulder: ([, n, who]) => [icon("smoulder", "c-a") + to(who), ...sum(n)], sap: ([, n, who]) => [icon("fist", "c-k") + to(who), `−${n}`], strip: ([, who]) => [icon("shield", "c-k") + to(who)],
  add: ([, c, n]) => [flame(c), ...(n > 1 ? [n] : [])], copy: () => [icon("flame", "c-p"), "×2"], fill: ([, c]) => [icon("fill", `c-${c ?? "a"}`)],
  make: ([, card, n]) => [icon("card", `c-${cards[card]?.c ?? "p"} ringed`), ...sum(n)], burn: ([, n]) => [icon("burn", "c-r"), ...(n > 1 ? [n] : [])], throw: ([, n]) => [icon("throw"), ...(n > 1 ? [n] : [])], pick: ([, , n]) => [icon("pick", "c-a"), ...(n > 1 ? [n] : [])], shape: () => [icon("up", "c-a")], free: ([, n]) => [icon("drop", "c-k"), n > 1 ? `0×${n}` : "0"], twice: ([, n]) => [icon("twice", "c-a"), ...(n > 1 ? [n] : [])],
  moth: ([, n]) => [icon("moth", "c-m"), ...sum(n)], glass: ([, n]) => [icon("pane", "c-g"), ...sum(n)], shatter: ([, times, who]) => [icon("pane", "c-g") + icon(who === "all" ? "blades" : "blade", "c-r"), ...(times > 1 ? [`×${times}`] : [])], ring: ([, n]) => [icon("bell", "c-b"), `−${n}`], toll: ([, turns]) => [icon("bell", "c-b"), `${turns}:`],
  next: () => [icon("glass", "small"), "›"], always: () => [icon("ring", "c-a"), "›"], if: () => ["?"], endturn: () => [icon("sleep")], coins: ([, n]) => [icon("coin", "c-a"), n], most: ([, n]) => [icon("heart", "c-h ringed"), n],
  power: ([, what, n]) => ({ might: [icon("fist", "c-r ringed"), n], sun: [icon("star", "c-a small") + icon("blades", "c-r"), n], halo: [icon("star", "c-a small") + icon("shield", "c-s"), n], eye: [icon("card", "c-a ringed"), n], lamp: [icon("drop", "c-a ringed"), n], room: [icon("flame", "c-p ringed"), `+${n}`] })[what],
};
/* What waits or depends is told by its sign, and what comes of it after. */
const within = { toll: 2, next: 1, always: 2, if: 2 };
const spread = (does) => does.flatMap((step) => [step, ...(within[step[0]] ? spread(step[within[step[0]]] ?? []) : [])]);
/** What a blow of its takes off now, with what the one who plays it has gained or lost. */
export const liveDoes = (does, might, dim) => might || dim ? does.map((step) => ["hit", "again", "hitwounds", "hitlights"].includes(step[0]) && !Array.isArray(step[1]) ? [step[0], dim ? Math.floor((step[1] + might) * 3 / 4) : step[1] + might, ...step.slice(2)] : step) : does;
/** What it does, as signs. before: the card before it was polished, whose lower numbers make these gold. A card has room for four: more is told in words where it is held up. */
export function signsOf(does, before, plain = does) {
  const row = make("span", "does"), all = spread(does), flat = spread(plain), old = before && spread(before), room = 4;
  const many = all.length > room;
  all.slice(0, many ? room - 1 : room).forEach((step, i) => {
    const parts = signs[step[0]]?.(step) ?? [icon("star")], shift = flat[i]?.[1] === step[1] || typeof step[1] !== "number" ? "" : step[1] > flat[i][1] ? "more" : "less", was = old?.[i]?.[0] === step[0] ? signs[step[0]](old[i]) : null;
    const one = make("span", within[step[0]] ? "do leads" : "do");
    parts.forEach((part, j) => one.append(typeof part === "string" && part.includes("<") ? sign(part, "sg") : make("b", shift && j === 1 ? shift : was && String(was[j]) !== String(part) ? "better" : "", String(part))));
    row.append(one);
  });
  if (many) row.append(make("span", "do rest", "…"));
  if (all.length > 2) row.classList.add("many");
  return row;
}

/* What it does, in words. A step's words are its own; what holds other steps puts theirs after a colon. */
const count = (what) => say(`count.${what}`);
const words = (n) => !Array.isArray(n) ? n : n[0] ? say("say.plus", { n: n[0], a: n[1], what: count(n[2]) }) : say("say.per", { a: n[1], what: count(n[2]) });
export function ifText([what, a, b]) {
  if (what === "below") return a === "" ? "" : b === 1 ? say("cond.none", { what: count(a) }) : say("cond.below", { what: count(a), n: b });
  if (what === "last") return say("cond.last", { color: say(`color.${a}`) });
  if (what === "joined") return say("cond.joined", { n: a });
  if (what === "will" || what === "half") return say(`cond.${what}`);
  if (what === "shone" && a === 1) return say("cond.blazed");
  return say("cond.atleast", { what: count(what), n: a });
}
const whoKey = { all: "All", any: "Any", low: "Low" };
function stepText(step) {
  const [op, n, a, who] = step;
  switch (op) {
    case "hit": return say(`do.hit${whoKey[who] ?? ""}${Array.isArray(a) || a > 1 ? "Times" : ""}`, { n: words(n), times: words(a) });
    case "wound": case "dim": case "smoulder": case "sap": return say(`do.${op}${whoKey[a] ?? ""}`, { n: words(n), count: Array.isArray(n) ? 2 : n });
    case "strip": return say(`do.strip${whoKey[n] ?? ""}`);
    case "power": return say(`do.${n}Always`, { n: a, count: a });
    case "hitlights": case "guardlights": return say(`do.${op}`, { n, a, color: say(`color.${who}`) });
    case "might": return typeof n === "number" && n < 0 ? say("do.mightLess", { n: -n }) : say("do.might", { n: words(n) });
    case "add": return (a ?? 1) > 1 ? say("do.addMany", { n: a, color: say(`color.${n}`) }) : say("do.add", { color: say(`color.${n}`) });
    case "fill": return n && n !== "a" ? say("do.fillWith", { color: say(`color.${n}`) }) : say("do.fill");
    case "snuff": return n === "all" ? say("do.snuffAll") : n > 1 ? say("do.snuffMany", { n }) : say("do.snuff");
    case "tint": return n === "any" ? say("do.tintAll", { color: say(`color.${a}`) }) : say("do.tint", { from: say(`color.${n}`), color: say(`color.${a}`) });
    case "make": return say(`do.make${{ hand: "Hand", draw: "Draw", spent: "Spent" }[who]}`, { card: cardName(n), n: words(a) });
    case "burn": case "throw": return n === "all" ? say(`do.${op}All`) : n === "any" ? say(`do.${op}Any`) : typeof n === "string" ? say(`do.${op}Color`, { color: say(`color.${n}`) }) : say(`do.${op}`, { count: n });
    case "pick": return say(`do.pick${{ hand: "Hand", top: "Top", copy: "Copy" }[who]}`, { pile: say(`pile.name.${n}`), n: a });
    case "shape": return say(n === "all" ? "do.shapeAll" : "do.shape");
    case "free": return a ? say("do.freeColor", { count: n, color: say(`color.${a}`) }) : say("do.free", { count: n });
    case "shatter": return say(`do.shatter${a === "all" ? "All" : ""}${n > 1 ? "Times" : ""}`, { times: n });
    case "toll": return say("say.toll", { count: n, do: textOf(a) });
    case "next": return say("say.next", { do: textOf(n) });
    case "always": return say("say.always", { do: triggerText(n, a, who) });
    case "if": return say("say.if", { if: ifText(n), do: textOf(a) }) + (who?.length ? ` ${say("say.else", { do: textOf(who) })}` : "");
  }
  return say(`do.${op}`, { n: words(n), a, count: Array.isArray(n) ? 2 : n });
}
const triggerText = (on, does, more = {}) => {
  const what = { on: say(`on.${on.replace(":", "_")}`), do: (more.if ? say("say.if", { if: ifText(more.if), do: textOf(does) }) : textOf(does)), n: more.every };
  return say(more.every ? "say.every" : more.once ? "say.onceTurn" : "say.on", what);
};
export function textOf(does) { return does.map(stepText).join(" "); }
export function cardText(card, { might = 0, dim = 0 } = {}) {
  const is = face(card), raw = cards[is.name];
  return [raw.kind === "burden" && raw.stuck ? say("card.stuck") : "", is.when ? say("say.when", { if: ifText(is.when) }) : "", raw.cost === "x" ? say("card.x") : "", textOf(liveDoes(is.do, might, dim)), is.held?.length ? say("say.held", { do: textOf(is.held) }) : "",
    is.c === "n" ? (raw.stuck ? "" : say("card.unlit")) : is.lights > 1 ? say("card.lights", { count: is.lights }) : "", is.first ? say("card.first") : "", is.keeps ? say("card.keeps") : "", is.once ? say("card.once") : "", is.fleeting ? say("card.fleeting") : ""].filter(Boolean).join(" ");
}

/** Its numbers as they are at this moment. */
export function nowOn(el, card, has) {
  const is = face(card), live = liveDoes(is.do, has.might, has.dim);
  if (is.do.length === 0) return;
  const row = signsOf(live, is.up ? cards[is.name].do : null, is.do), text = el.querySelector(".text");
  if (is.once) row.append(sign(icon("glass"), "do once"));
  el.querySelector(".does").replaceWith(row);
  if (text) text.textContent = cardText(card, has);
  el.setAttribute("aria-label", `${cardName(card)}. ${say("oil", { count: is.cost })}. ${cardText(card, has)}`);
}

// The one there are most of has three pictures.
let turn = 0;
/** Its name, which knows how wide its longest word is, so that no word is broken where there is little room. */
const free = /[\u0E00-\u0EFF\u1000-\u109F\u1780-\u17FF\u3040-\u9FFF\uAC00-\uD7A3]/, widths = new Map();   // free: letters between which a line may end
let pen = null;
export function wideOf(name) {
  if (free.test(name)) return 2.2;
  if (widths.has(name)) return widths.get(name);
  pen ??= document.createElement("canvas").getContext("2d");
  pen.font = `800 100px ${getComputedStyle(document.documentElement).getPropertyValue("--cut") || "serif"}`;
  const wide = Math.max(1, ...name.split(/\s+/).map((word) => pen.measureText(word).width / 100)) * 1.02;
  if (document.fonts.status === "loaded") widths.set(name, wide);
  return wide;
}
function nameOn(card) {
  const name = cardName(card), el = make("span", "name", name);
  el.style.setProperty("--wide", wideOf(name).toFixed(2));
  return el;
}
/** The card itself. oil: whether its cost is shown; text: with its words under it. */
export function cardOf(card, { oil = true, text = false, tag = "button" } = {}) {
  const is = face(card), one = make(tag, `card k-${is.c} tier${is.tier}${is.up ? " up" : ""}${is.do.some(([op]) => op === "power" || op === "always") ? " lasts" : ""}`);
  one.dataset.card = card;
  const shown = dress(make("span", "art"), `card-${is.name}${is.name === "slash" ? ["", "-2", "-3"][turn++ % 3] : ""}`);
  const face_ = signsOf(is.do, is.up ? cards[is.name].do : null);
  if (is.do.length === 0) face_.append(sign(icon(is.c === "n" ? "shade" : "flame"), `do c-${is.c === "n" ? "k" : is.c}`));
  if (is.once) face_.append(sign(icon("glass"), "do once"));
  const orb = make("span", "orb", make("b", "", cards[is.name].cost === "x" ? "×" : String(is.cost))); orb.hidden = !oil || !!cards[is.name].stuck;
  const marks = sign(is.c === "n" ? "" : icon(is.c).repeat(Math.min(5, is.lights)), "marks");
  one.append(shown, make("span", "frame"), orb, marks, nameOn(card), face_);
  if (text) one.append(make("span", "text", cardText(card)));
  if (tag === "button") one.setAttribute("aria-label", `${cardName(card)}. ${oil ? `${say("oil", { count: is.cost })}. ` : ""}${cardText(card)}`);
  return one;
}
