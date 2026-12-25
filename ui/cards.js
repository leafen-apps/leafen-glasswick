// A card as it is seen: its painting, its oil, its color's mark, and what it
// does as signs and numbers. Its words come only where it is held up.
import { dress } from "./stage/art.js";
import { make, sign } from "./dom.js";
import { icon } from "./icons.js";
import { cards, face, nameOf } from "./rules/rules.js";

let say = (key) => key;
export const speak = (words) => { say = words; };
export const cardName = (card) => say(`card.${nameOf(card)}`) + (card.endsWith("+") ? "\u00a0+" : "");

/* The signs of each step: what is drawn, and its number. A number may be a sum: so much, and so much more for each of something. */
const flame = (c) => `<i class="c-${c}">${icon("flame")}</i>`;
const counted = { r: flame("r"), s: flame("s"), a: flame("a"), p: flame("p"), k: flame("k"), lit: icon("flame"), room: icon("ring"), hand: icon("card"), draw: icon("card"), spent: icon("card"), burnt: icon("burn"), deck: icon("card"), x: icon("drop", "c-a"), oil: icon("drop", "c-a"), wound: icon("wound", "c-r"), dim: icon("dim", "c-k"), smoulder: icon("smoulder", "c-a"), guard: icon("shield", "c-s"), might: icon("fist", "c-r"), shone: icon("star", "c-a"), blazes: icon("star", "c-a"), played: icon("card", "c-a"), red: icon("r", "c-r"), blue: icon("s", "c-s"), gold: icon("a", "c-a"), foes: icon("skull"), hurt: icon("heart", "c-h"), gone: icon("heart", "c-h"), turn: icon("glass"), moths: icon("moth", "c-m"), glass: icon("pane", "c-g"), tolls: icon("bell", "c-b") };
const sum = (n) => !Array.isArray(n) ? [n] : [n[0] || "", counted[n[2]] ?? icon("star"), `×${n[1]}`].filter((part) => part !== "");
const to = (who) => who === "all" ? icon("blades", "tiny") : "";
const signs = {
  hit: ([, n, times, who]) => Array.isArray(n) ? [icon(who === "all" ? "blades" : "blade", "c-r"), ...sum(n)] : [icon(who === "all" ? "blades" : "blade", "c-r"), Array.isArray(times) ? `${n}×${times[0] ? `(${times[0]}+` : ""}` : times > 1 ? `${n}×${times}` : n, ...(Array.isArray(times) ? [...sum([0, times[1], times[2]]).filter((part) => part !== "×1"), ...(times[0] ? [")"] : [])] : [])],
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
  moth: ([, n]) => [icon("moth", "c-m"), ...sum(n)], bite: ([, n]) => [icon("moth", "c-m") + icon("blade", "c-r"), ...(n > 1 || Array.isArray(n) ? ["×", ...sum(n)] : [])], glass: ([, n]) => [icon("pane", "c-g"), ...sum(n)], shatter: ([, times, who]) => [icon("pane", "c-g") + icon(who === "all" ? "blades" : "blade", "c-r"), ...(times > 1 ? [`×${times}`] : [])], ring: ([, n]) => [icon("bell", "c-b"), `−${n}`], toll: ([, turns]) => [icon("bell", "c-b"), `${turns}:`],
  next: () => [icon("glass", "small"), "›"], always: ([, on, , more = {}]) => [icon("ring", "c-a small") + when(on), more.every ? `${more.every}›` : "›"], if: ([, cond]) => [...asked(cond), "?"], else: () => ["/"], endturn: () => [icon("sleep")], coins: ([, n]) => [icon("coin", "c-a"), n], most: ([, n]) => [icon("heart", "c-h ringed"), n],
  power: ([, what, n]) => ({ might: [icon("fist", "c-r ringed"), n], sun: [icon("star", "c-a small") + icon("blades", "c-r"), n], halo: [icon("star", "c-a small") + icon("shield", "c-s"), n], eye: [icon("card", "c-a ringed"), n], lamp: [icon("drop", "c-a ringed"), n], room: [icon("flame", "c-p ringed"), `+${n}`] })[what],
};
/* What sets a lasting card off, and what a card asks for, as signs. */
const whens = { shine: icon("star", "c-a"), whole: icon("star", "c-a"), shattered: icon("pane", "c-g"), ring: icon("bell", "c-b"), turn: icon("glass"), end: icon("sleep"), play: icon("card"), kill: icon("skull"), hurt: icon("heart", "c-h"), held: icon("shield", "c-s"), wounded: icon("wound", "c-r"), burnt: icon("burn", "c-r"), shuffle: icon("card") };
const when = (on) => { const [what, c] = on.split(":"); return what === "play" && c ? icon(c, `c-${c}`) : (whens[what] ?? icon("star")) + (c ? icon(c, `c-${c}`) : ""); };
function asked([what, a, b]) {
  if (what === "below") return a === "" ? [] : [counted[a] ?? icon("star"), b === 1 ? "0" : `<${b}`];
  if (what === "last") return [flame(a)];
  if (what === "joined") return [icon("link"), a];
  if (what === "will") return [icon("blade", "c-r")];
  if (what === "half") return [icon("heart", "c-h"), "½"];
  return [counted[what] ?? icon("star"), ...(a > 1 ? [a] : [])];
}
/* What waits or depends is told by its sign, and what comes of it after. */
const within = { toll: 2, next: 1, always: 2, if: 2 };
const spread = (does) => does.flatMap((step) => [step, ...(within[step[0]] ? spread(step[within[step[0]]] ?? []) : []), ...(step[0] === "if" && step[3]?.length ? [["else"], ...spread(step[3])] : [])]);
/** What a blow of its takes off now, with what the one who plays it has gained or lost. */
export const liveDoes = (does, might, dim) => might || dim ? does.map((step) => ["hit", "again", "hitwounds", "hitlights"].includes(step[0]) && !Array.isArray(step[1]) ? [step[0], dim ? Math.floor((step[1] + might) * 3 / 4) : step[1] + might, ...step.slice(2)] : step) : does;
/* Where a card is small, what matters most of it is told large, one thing or two (and that it blazes at once), and three dots stand for the rest. */
const minor = new Set(["snuff", "throw", "burn", "coins", "pick", "strip", "cleanse", "white", "stay", "free", "shape", "ring", "endturn"]);
function chief(does) {
  const plain = does.filter(([op]) => !within[op]), some = [...plain].sort((a, b) => (b[0] === "now") - (a[0] === "now") || minor.has(a[0]) - minor.has(b[0])).slice(0, plain.some(([op]) => op === "now") ? 3 : 2), first = does[0];
  if (plain.length > 0) return new Set(some);
  return new Set([first, ...(first[within[first[0]]] ?? []).slice(0, 1)]);
}
/** What it does, as signs. before: the card before it was polished, whose lower numbers make these gold. A card has room for four: more is told in words where it is held up. */
export function signsOf(does, before, plain = does, now = null) {
  const row = make("span", "does"), all = spread(does), flat = spread(plain), old = before && spread(before), room = 6;
  const many = all.length > room, main = all.length > 2 ? chief(does) : null;
  all.slice(0, many ? room - 1 : room).forEach((step, i) => {
    const total = now && Array.isArray(step[1]) && !within[step[0]] ? now(step[1]) : null;
    const parts = signs[step[0]]?.(total === null ? step : [step[0], total, ...step.slice(2)]) ?? [icon("star")], shift = flat[i]?.[1] === step[1] || typeof step[1] !== "number" ? "" : step[1] > flat[i][1] ? "more" : "less", was = old?.[i]?.[0] === step[0] ? signs[step[0]](old[i]) : null;
    const one = make("span", within[step[0]] ? "do leads" : "do");
    parts.forEach((part, j) => one.append(typeof part === "string" && part.includes("<") ? sign(part, "sg") : make("b", shift && j === 1 ? shift : was && String(was[j]) !== String(part) ? "better" : "", String(part))));
    if (step[0] === "now") one.classList.add("blazes");
    if (main && !main.has(step)) one.classList.add("lesser");
    row.append(one);
  });
  if (many) row.append(make("span", "do rest", "…"));
  // How wide they are, in letters' heights, so that they fit where only a part of the card is seen.
  const wideOf_ = (one) => [...one.childNodes].reduce((sum, part) => sum + (part.nodeName === "B" ? part.textContent.length * .56 : part.children?.length > 1 ? 1.7 : part.nodeName === "#text" ? .6 : 1) + .06, .22), wide = [...row.children].map(wideOf_), all_ = wide.reduce((a, b) => a + b, 0);
  row.classList.toggle("two", all_ > 5.4); row.style.setProperty("--units", (all_ > 5.4 ? Math.max(...wide, all_ * .6) : all_).toFixed(2));
  if (all.length > 2) row.classList.add("many");
  if (main) {
    const few = [...row.children].filter((one) => !one.matches(".lesser, .rest"));
    // Two that are too long to be large side by side: the first alone.
    if (few.length > 1 && !few[0].matches(".leads") && few.reduce((sum, one) => sum + wideOf_(one), 0) > 5.3) few.pop().classList.add("lesser");
    row.classList.add("brief"); row.style.setProperty("--few", (few.reduce((sum, one) => sum + wideOf_(one), .75)).toFixed(2));
    few.at(-1).after(sign("<i></i><i></i><i></i>", "do dots"));
  }
  return row;
}

/* What it does, in words. A step's words are its own; what holds other steps puts theirs after a colon. */
const count = (what) => say(`count.${what}`);
let nowIs = null;   // what a sum comes to at this moment, while a card in the hand is told
const words = (n) => { const all = nowIs && Array.isArray(n) ? nowIs(n) : null; return all === null ? plainWords(n) : `${plainWords(n)} = ${all}`; };
const plainWords = (n) => !Array.isArray(n) ? n : n[0] ? say("say.plus", { n: n[0], a: n[1], what: count(n[2]) }) : say("say.per", { a: n[1], what: count(n[2]) });
export function ifText([what, a, b]) {
  if (what === "below") return a === "" ? "" : b === 1 ? say(`cond.no.${a}`) : say(`cond.few.${a}`, { n: b });
  if (what === "last") return say("cond.last", { color: say(`color.${a}`) });
  if (what === "joined") return say("cond.joined", { n: a });
  if (what === "will" || what === "half") return say(`cond.${what}`);
  return a === 1 ? say(`cond.one.${what}`) : say(`cond.at.${what}`, { count: a });
}
const whoKey = { all: "All", any: "Any", low: "Low" };
function stepText(step, then = "") {
  const [op, n, a, who] = step;
  // So much for each of something, and nothing besides, is told from what is counted.
  if (Array.isArray(n) && typeof n[0] === "number" && n[0] === 0 && op !== "if") return say("say.each", { what: count(n[2]), do: stepText([op, n[1], a, who]) });
  if (op === "hit" && Array.isArray(a) && a[0] === 0) return say("say.each", { what: count(a[2]), do: stepText([op, n, a[1], who]) });
  switch (op) {
    case "bite": if (Array.isArray(n) || n > 1) return timesSaid(say("do.biteTimes", { times: words(n) })); break;
    case "surge": if (then) return say("do.surgeThen", { n: words(n) }); break;
    case "twice": if (then) return say("do.twiceThen", { count: n }); break;
    case "hit": return timesSaid(say(`do.hit${whoKey[who] ?? ""}${Array.isArray(a) || a > 1 ? "Times" : ""}`, { n: words(n), times: words(a) }));
    case "wound": case "dim": case "smoulder": case "sap": return say(`do.${op}${whoKey[a] ?? ""}`, { n: words(n), count: Array.isArray(n) ? 2 : n });
    case "strip": return say(`do.strip${whoKey[n] ?? ""}`);
    case "power": return say(`do.${n}Always`, { n: a, count: a });
    case "hitlights": case "guardlights": return say(`do.${op}`, { n, a, color: say(`color.${who}`) });
    case "might": return typeof n === "number" && n < 0 ? say("do.mightLess", { n: -n }) : say("do.might", { n: words(n) });
    case "oil": case "firm": case "coins": if (n < 0) return say(`do.${op}Less`, { n: -n }); break;
    case "add": return (a ?? 1) > 1 ? say("do.addMany", { n: a, color: say(`color.${n}`) }) : say("do.add", { color: say(`color.${n}`) });
    case "fill": return n && n !== "a" ? say("do.fillWith", { color: say(`color.${n}`) }) : say("do.fill");
    case "snuff": return n === "all" ? say("do.snuffAll") : n > 1 ? say("do.snuffMany", { n }) : say("do.snuff");
    case "tint": return n === "any" ? say("do.tintAll", { color: say(`color.${a}`) }) : say("do.tint", { from: say(`color.${n}`), color: say(`color.${a}`) });
    case "make": return say(`do.make${{ hand: "Hand", draw: "Draw", spent: "Spent" }[who]}`, { card: cardName(n), n: words(a) });
    case "burn": case "throw": return n === "all" ? say(`do.${op}All`) : n === "any" ? say(`do.${op}Any`) : typeof n === "string" ? say(`do.${op}Color`, { color: say(`color.${n}`) }) : say(`do.${op}`, { count: n });
    case "pick": return say(`do.pick${{ hand: "Hand", top: "Top", copy: "Copy" }[who]}`, { pile: say(`pile.name.${n}`), n: a });
    case "shape": return say(n === "all" ? "do.shapeAll" : "do.shape");
    case "free": return then ? say("do.freeThen", { count: n }) : a ? say("do.freeColor", { count: n, color: say(`color.${a}`) }) : say("do.free", { count: n });
    case "shatter": return say(`do.shatter${a === "all" ? "All" : ""}${n > 1 ? "Times" : ""}`, { times: n });
    case "toll": return say("say.toll", { count: n, do: textOf(a, "then") });
    case "next": return say("say.next", { do: textOf(n, "then") });
    case "always": return say("say.always", { do: triggerText(n, a, who) });
    case "if": return say("say.if", { if: ifText(n), do: textOf(a) }) + (who?.length ? ` ${say("say.else", { do: textOf(who) })}` : "");
  }
  if (Array.isArray(n) && (op === "draw" || op === "moth")) return say(`do.${op}Sum`, { n: words(n) });
  return say(`do.${op}`, { n: words(n), a, count: Array.isArray(n) ? 2 : n });
}
export const triggerText = (on, does, more = {}) => {
  const time = say(`on.${on.replace(":", "_")}`), what = { on: more.if ? say("say.onIf", { on: time, if: ifText(more.if) }) : time, do: textOf(does), n: more.every };
  return say(more.every ? "say.every" : more.once ? "say.onceTurn" : "say.on", what);
};
const capital = (text) => text && text[0].toLocaleUpperCase(globalThis.document?.documentElement.lang || undefined) + text.slice(1);
export function textOf(does, then = "") {
  // The same white flame twice is two white flames.
  const plain = []; for (const step of does) { const last = plain.at(-1); if (step[0] === "add" && last?.[0] === "add" && last[1] === step[1]) plain[plain.length - 1] = ["add", step[1], (last[2] ?? 1) + (step[2] ?? 1)]; else plain.push(step); }
  // What waits or depends stands on a line of its own, so that where it ends is seen.
  if (does.length > 1 && does.every((step) => String(step) === String(does[0])) && ["gain", "anycards"].includes(does[0][0])) return say("say.repeated", { n: does.length, do: stepText(does[0], then) });
  const told = plain.map((step, i) => capital(step[0] === "if" && i > 0 && !step[3]?.length ? say("say.ifAlso", { if: ifText(step[1]), do: textOf(step[2]) }) : stepText(step, then)));
  return then || plain.length < 2 ? told.join(" ") : told.reduce((all, one, i) => all + (i === 0 ? "" : within[plain[i][0]] || within[plain[i - 1][0]] ? "\n" : " ") + one, "");
}
export function cardText(card, { might = 0, dim = 0 } = {}) {
  const is = face(card), raw = cards[is.name];
  // What the card itself is stands apart from what waits or goes on, so that neither is read into the other.
  const waits = is.held?.length > 0 || is.do.some(([op]) => within[op]);
  const its = [raw.kind === "burden" && raw.stuck ? say("card.stuck") : "", is.when ? say("say.when", { if: ifText(is.when) }) : "", raw.cost === "x" ? say("card.x") : "", raw.c === "p" && raw.do.length === 0 ? say("sign.white") : "", textOf(liveDoes(is.do, might, dim)), is.held?.length ? say("say.held", { do: textOf(is.held) }) : ""], self = [
    is.c === "n" ? (raw.stuck ? "" : say("card.unlit")) : is.lights > 1 ? say("card.lights", { count: is.lights }) : "", is.first ? say("card.first") : "", is.keeps ? say("card.keeps") : "", is.once ? say("card.once") : "", is.fleeting ? say("card.fleeting") : ""], one = (all) => all.filter(Boolean).join(" ");
  return [one(its), one(self)].filter(Boolean).join(waits ? "\n" : " ").replace(/ (?=\d+[.,]?(?:\s|$))/g, "\u00a0");
}

/* What it is besides what it does: gone after one use, stays in the hand, does something while it is there. */
function small(is, row) {
  if (is.once) row.append(sign(icon("glass"), "do once"));
  if (row.matches(".brief") && (is.once || is.keeps || is.held?.length)) row.style.setProperty("--few", (Number(row.style.getPropertyValue("--few")) + 1).toFixed(2));
  if (is.keeps || is.held?.length) { const one = sign(icon("hand"), "do stays"); if (is.held?.length) one.append(...signsOf(is.held).firstChild.childNodes); row.append(one); }
}
/** Its numbers as they are at this moment. */
export function nowOn(el, card, has) {
  const is = face(card), live = liveDoes(is.do, has.might, has.dim);
  if (is.do.length === 0) return;
  // A hit that grows with something is told as it would be now, might and dimness with it.
  // Only of its first step: what comes before another changes it. (Null: not known yet.)
  const now = has.now && ((n) => { const all = live[0][1] === n && !within[live[0][0]] ? has.now(n) : null; return all === null ? null : live[0][0] === "hit" ? has.dim ? Math.floor((all + has.might) * 3 / 4) : all + has.might : all; });
  const row = signsOf(live, is.up ? cards[is.name].do : null, is.do, now), text = el.querySelector(".text");
  small(is, row);
  el.querySelector(".does").replaceWith(row);
  nowIs = now; const told = cardText(card, has); nowIs = null;
  if (text) text.textContent = told;
  el.setAttribute("aria-label", `${cardName(card)}. ${say("oil", { count: is.cost })}. ${told}`);
}

/* Wherever a card lies, all its signs stand inside their field: smaller where they are many. (In the hand, where a part of it is hidden, hand.js sees to it.) */
const spills = (does) => does.scrollWidth > does.clientWidth + 1 || does.scrollHeight > does.clientHeight + 1;
export function fitIn(root) {
  let list = [...root.querySelectorAll(".card > .does")].filter((does) => does.clientWidth > 0);
  for (const does of list) does.style.setProperty("--fit", 1);
  for (let by = .92; by > .44 && (list = list.filter(spills)).length > 0; by -= .08) for (const does of list) does.style.setProperty("--fit", by.toFixed(2));
}
/** Does so for every card that comes into these places, and again when the page is turned or the letters have come. */
export function keepFit(...roots) {
  let waits = false; const look = () => { waits = false; for (const root of roots) fitIn(root); }, soon = () => { if (!waits) { waits = true; requestAnimationFrame(look); } };
  for (const root of roots) new MutationObserver((all) => { if (all.some((each) => [...each.addedNodes].some((one) => one.matches?.(".card, .does") || one.querySelector?.(".card")))) soon(); }).observe(root, { childList: true, subtree: true });
  addEventListener("resize", soon); document.fonts?.addEventListener("loadingdone", soon);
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
  const wide = Math.max(1, ...name.split(/\s+/).map((word) => pen.measureText(word).width / 100)) * (/[^\u0000-\u024f]/.test(name) ? 1.16 : 1.02);
  if (document.fonts.status === "loaded") widths.set(name, wide);
  return wide;
}
/* Where the word for "times" stands behind its number, what is added to the number comes after the word. */
function timesSaid(text) { return text.replace(/ ?\(([^()]*)\)\s?(번씩|번|回|次)/, (_, more_, word) => `${word} (${more_}${/\d$/.test(more_) ? word.slice(0, 1) : ""})`); }
function nameOn(card) {
  const name = cardName(card), plus = card.endsWith("+"), words = (plus ? name.slice(0, -2) : name).split(" "), last = make("span", "word", words.pop(), plus && make("span", "plus", "\u00a0+"));
  // The mark of a polished card stays with the last word. Words of a script that would break anywhere stay whole: the hand makes them smaller where they are too wide.
  const el = make("span", `name${/[\uAC00-\uD7A3]/.test(name) ? " whole" : ""}`, make("span", "words", ...words.flatMap((word) => [make("span", "word", word), " "]), last));
  el.style.setProperty("--wide", wideOf(name).toFixed(2));
  // Where a line may break anywhere, a word still stays whole where the card is narrow, if it is a short one.
  if (free.test(name)) el.style.setProperty("--word", Math.max(2.2, Math.min(4.4, Math.max(...name.split(/\s+/).map((word) => word.length))) * 1.02).toFixed(2));
  return el;
}
/** The card itself. oil: whether its cost is shown; text: with its words under it. */
export function cardOf(card, { oil = true, text = false, tag = "button" } = {}) {
  const is = face(card), one = make(tag, `card k-${is.c} tier${is.tier}${is.up ? " up" : ""}${is.do.some(([op]) => op === "power" || op === "always") ? " lasts" : ""}`);
  one.dataset.card = card;
  const shown = dress(make("span", "art"), `card-${is.name}${is.name === "slash" ? ["", "-2", "-3"][turn++ % 3] : ""}`);
  const face_ = signsOf(is.do, is.up ? cards[is.name].do : null);
  if (is.do.length === 0) face_.append(sign(icon(is.c === "n" ? "shade" : "flame"), `do c-${is.c === "n" ? "k" : is.c}`));
  small(is, face_);
  const orb = make("span", "orb", make("b", "", cards[is.name].cost === "x" ? "×" : String(is.cost))); orb.hidden = !oil || !!cards[is.name].stuck;
  const marks = sign(is.c === "n" ? "" : icon(is.c).repeat(Math.min(5, is.lights)), "marks");
  one.append(shown, make("span", "frame"), orb, marks, nameOn(card), face_);
  if (text) { const told = cardText(card); one.append(make("span", `text${told.length > (/[\u1100-\ud7af\u3040-\u9fff]/.test(told) ? 34 : 58) ? " long" : ""}`, told)); }
  if (tag === "button") one.setAttribute("aria-label", `${cardName(card)}. ${oil ? `${say("oil", { count: is.cost })}. ` : ""}${cardText(card)}`);
  return one;
}
