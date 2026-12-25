// What keepsakes, vials, twists, nights and the ways of a meeting do, told in
// words from the steps they are made of, so that no word says other than what is.
import { cardName, ifText, textOf, triggerText } from "./cards.js";
import { tower } from "./rules/rules.js";

let say = (key) => key;
export const speakWays = (words) => { say = words; };
export const keepName = (keep) => say(`keep.${keep}.name`);
export const vialName = (vial) => say(`vial.${vial}.name`);
export const nightName = (night) => say("night.name", { n: night + 1 });

/* One step of what happens on the way. */
function wayStep([op, n, a, b]) {
  switch (op) {
    case "hp": return say("way.hp", { n: -n });
    case "lose": return say("way.hp", { n });
    case "most": return n < 0 ? say("way.mostLess", { n: -n }) : say("way.most", { n });
    case "coins": return n < 0 ? say("way.pay", { count: -n }) : say("way.coins", { count: n });
    case "vial": return say("way.named", { name: vialName(n) });
    case "card": return a > 1 ? say("way.cardMany", { name: cardName(n), n: a }) : say("way.card", { name: cardName(n) });
    case "cards": return say(n === 3 ? "way.rare" : n === 2 ? "way.cards2" : "way.cards");
    case "keep": return say(n === "boss" ? "way.keepBoss" : "way.keep");
    case "gain": return n === "boss" ? say("way.gainBoss") : typeof n === "string" ? `${say("way.named", { name: keepName(n) })} ${keepText(n)}` : say("way.gain", { count: n ?? 1 });
    case "choose": return say({ polish: "way.choosePolish", cut: "way.cut", copy: "way.copy", change: "way.change" }[n], { count: a ?? 1 });
    case "fight": return say("way.fight", { names: n.map((kind) => say(`foe.${kind}`)).join(", ") });
    case "odds": return `${say("way.odds", { n, do: wayText(a) })} ${b?.length ? say("way.oddsElse", { do: wayText(b) }) : ""}`.trim();
    case "draft": case "heap": case "vials": case "polish": case "swap": case "embers": return say(`way.${op}`, { count: n });
  }
  return say(`way.${op}`, { n });
}
export function wayText(does) {
  if (does.length > 1 && ["anycards", "gain"].includes(does[0][0]) && does.every((step) => String(step) === String(does[0]))) return say("say.repeated", { n: does.length, do: wayText([does[0]]) });
  if (does.length === 0) return say("way.nothing");
  const plain = []; for (const step of does) { const last = plain.at(-1); if (step[0] === "card" && last?.[0] === "card" && last[1] === step[1]) plain[plain.length - 1] = ["card", step[1], (last[2] ?? 1) + 1]; else plain.push(step); }
  return plain.map(wayStep).join(" ");
}
/** What a way of a meeting asks for, where it asks for something. */
export const needText = (need, does = []) => !need || need[0] === "coins" && does.some(([op, n]) => op === "coins" && -n === need[1]) ? "" : say(`way.need${need[0][0].toUpperCase()}${need[0].slice(1)}`, { n: need[1] });

/* What is changed for good. */
export function moreText(more = {}) {
  const left = { ...more }, parts = [];
  if (left["blaze:r"] && left["blaze:r"] === left["blaze:s"]) { left.blaze = (left.blaze ?? 0) + left["blaze:r"]; delete left["blaze:r"]; delete left["blaze:s"]; }
  for (const [key, n] of Object.entries(left)) {
    const [what, c] = key.split(":"), color = c && say(`color.${c}`), less = n < 0, many = Math.abs(n);
    const told = say(`more.${what === "blaze" && c ? "blazeOf" : what}${less ? "Less" : ""}`, { n: many, count: many, color });
    parts.push(c ? told.charAt(0).toLocaleUpperCase(globalThis.document?.documentElement.lang || undefined) + told.slice(1) : told); // a color may stand first
  }
  return parts.join(" ");
}
const onWay = new Set(["take", "floor", "rest", "shop", "event", "chest", "polish", "card", "boss"]);
function whenText({ on, do: does, every, once, uses, fightly, if: cond }) {
  if (on === "take") return wayText(does);
  if (!onWay.has(on) && !uses && !fightly) return triggerText(on, does, { every, once, if: cond });
  const time = say(`on.${on.replace(":", "_")}`), said = { on: cond ? say("say.onIf", { on: time, if: ifText(cond) }) : time, do: onWay.has(on) ? wayText(does) : textOf(does), n: every, count: uses };
  return say(uses ? "say.uses" : fightly ? "say.onceFight" : every ? "say.every" : "say.on", said);
}
const doesOf = (is) => is.does ?? (is.on ? [is] : []);
const whole = (is) => [is.start ? wayText(is.start) : "", moreText(is.more), ...doesOf(is).map(whenText)].filter(Boolean).join(" ");
export const keepText = (keep) => whole(tower.keeps[keep]);
/** Where all it gives is a keepsake, what that does says it all. */
export const twistText = (twist) => { const is = tower.twists[twist], [first, more] = is.start ?? []; return first?.[0] === "gain" && !more && tower.keeps[first[1]] ? [keepText(first[1]), whole({ ...is, start: null })].filter(Boolean).join(" ") : whole(is); };
export const vialText = (vial) => { const is = tower.vials[vial]; return is.auto ? say("vial.auto", { n: is.life }) : textOf(is.do); };

/** What a night adds to the one before it. */
export function nightText(night) {
  if (night === 0) return say("night.gentle");
  const is = tower.nights[night], was = tower.nights[night - 1], adds = Object.keys(is).filter((key) => key !== "pay" && is[key] !== was[key]);
  const more = night > 1 ? ` ${say("night.all", { n: night - 1 })}` : "";
  return adds.map((key) => key === "scant" ? `${say("rest.bank")}: ${say("way.embers", { count: 2 - is.scant })}` : say(`night.adds.${key}${key === "hard" ? is[key] : ""}`, { n: key === "hp" || key === "hit" || key === "deepens" ? is[key] - (was[key] ?? 0) : is[key] })).join(" ") + more;
}

/* What a foe is besides what it does. */
export function foeTraits(is) {
  const parts = [];
  for (const key of ["rage", "idle", "hide", "shy", "wrath"]) if (is[key]) parts.push(say(`trait.${key}`, { n: is[key] }));
  for (const key of ["shell", "split"]) if (is[key]) parts.push(say(`trait.${key}`));
  for (const [c, n] of Object.entries(is.flameeater ?? {})) parts.push(say("trait.flameeater", { color: say(`color.${c}`), n }));
  if (is.count) parts.push(say("trait.count", { n: is.count, do: planText(is.counted.map(([op, n, times]) => ({ op, n, times: times ?? 1, what: typeof n === "string" ? n : "" }))) }));
  if (is.last) parts.push(say("trait.last", { do: planText(is.last.map(([op, n, times]) => ({ op, n, times: times ?? 1, what: typeof n === "string" ? n : "" }))) }));
  return parts.join(" ");
}
/** What it is about to do, in words. */
export const planText = (plan) => plan.map(({ op, n, times, what }) => {
  if (op === "hit") return say(times > 1 ? "plan.hits" : "plan.hit", { n, times });
  if (op === "snuff" && what === "all") return say("plan.snuffAll");
  if (op === "give") return say("plan.give", { count: times || 1, name: cardName(what) });
  if (["guard", "might", "dim", "thorns", "charge"].includes(op) && n > 0) return say(`plan.${op}By`, { n });
  return say(`plan.${op}`, { n, count: typeof n === "number" ? n : 1 });
}).join(" ");
