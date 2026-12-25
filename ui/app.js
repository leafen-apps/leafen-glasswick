// Glasswick's screen. The rules (rules/) are played here at once; the stage
// (stage/) and show.js show what came of a move; shared/keep.js sends it on.
import { cardName, cardText, keepFit, speak } from "./cards.js";
import { $, make, press, sign } from "./dom.js";
import { openHand } from "./hand.js";
import { hints, known, openHints } from "./hints.js";
import { covers, place } from "./notes.js";
import { drainsOf, openHud, takeView } from "./hud.js";
import { icon } from "./icons.js";
import { context, recall, remember, words } from "./leafen.js";
import { act, actOf, aimed, aimsVial, askable, can, cards, costOf, embers, face, floorsOf, topOf, holds, intent, kindOf, newRun, playable, score, shineOf, tower, twistsFor, vialRoom, waysOf } from "./rules/rules.js";
import { heroes, lessons, openScreens, twistArt } from "./screens.js";
import { openShow } from "./show.js";
import { openSound } from "./sound.js";
import { pagesOf } from "./book.js";
import { openKeeper, today } from "./shared/keep.js";
import { bring, dress, fetchAll, filesOf, painted } from "./stage/art.js";
import { openStage } from "./stage/stage.js";
import { foeTraits, keepName, keepText, nightName, nightText, planText, speakWays, twistText, vialName, vialText, wayText } from "./ways.js";

const say = await words();
speak(say); speakWays(say);
for (const [id, key] of [["menu", "menu.title"], ["pot", "pot"], ["draw", "pile.draw"], ["spent", "pile.spent"]]) $(id).setAttribute("aria-label", say(key));
document.title = say("name");
$("menu").innerHTML = icon("menu"); $("menu").append(sign(icon("wick"), "cut"));
$("end").firstChild.textContent = say("end");

const stage = openStage($("stage")), sound = openSound();
let run = null, slot = "run", picked = { hero: "wick", night: 0, climb: tower.climbs.tower ? "tower" : "full" }, own = { hero: "wick", night: 0, climb: "tower", twists: [], seed: "" }, settings = { sound: true }, vial = -1, sure = false, lastBlow = null, brightest = null, busy = false, timer = 0, at = "title", entering = false, pale = false, lifted = null, box = { top: 48 };
const met = new Set();

let crowded = false; // whether someone in this fight has had two rows of signs
/* How the page is laid out: what is above and below has its size, and the stage takes the rest. */
function lay() {
  const w = innerWidth, style = getComputedStyle(document.documentElement), probe = make("div"); probe.style.cssText = "position:fixed;visibility:hidden;padding:var(--safe-t) 0 var(--safe-b)"; document.body.append(probe);
  const made = getComputedStyle(probe), safeT = parseFloat(made.paddingTop) || 0, safeB = parseFloat(made.paddingBottom) || 0; probe.remove(); void style;
  const h = innerHeight, high = h - safeT - safeB, pc = w > h && w >= 560 || w >= 1100, short = pc && high < 640, small = !pc && high < 720;
  const great = pc ? Math.max(1, Math.min(2.6, high / 860, w / 1450)) : 1, // on a very large screen everything grows with it
    s = pc ? Math.min(1.35 * great, Math.max(.52, high / 800)) : Math.max(1, Math.min(1.55, w / 420, high / 844)); // on a tablet held upright, all of the phone's is larger
  const top = pc ? Math.max(44, 56 * s) : small ? 44 : 48, lamp = pc ? 112 * s : small ? 74 : 92 * s, gives_ = pc ? 28 * s : small ? 20 : 24 * s, controls = pc ? Math.max(48, 60 * s) : small ? 52 : 58;
  const card = pc ? 138 * s : small ? 90 : high >= 780 ? 110 * s : 104, handHigh = card * 1.5, learning = run && lessons.includes(run.climb) && !pc ? 40 : 0;
  const controlsTop = safeT + high - (pc ? handHigh - 14 * s : handHigh + 8 + 14) - (pc ? controls * .55 : controls);
  const stageTop = safeT + top + lamp + gives_, line = pc || !crowded && controlsTop - 70 - learning - stageTop - 34 < 1.56 * 212 * s ? 0 : 26, // a second row of signs has a place of its own, where there is room for it or need of it
    foot = controlsTop - (pc ? 52 * s : 44) - line - learning, body = foot - (pc ? safeT + top + 40 * s : stageTop + 34); // on a wide page the foes stand beside the lantern, not under it
  const bare = !pc && run?.fight && !run.fight.size ? 1.16 : 1; // where no lantern hangs yet, they stand larger
  const u = bare * Math.max(84, Math.min((pc ? 285 : 212) * s, body / 1.56)), k = Math.max(.62, Math.min(1.35 * great, u / 185));
  const wide = pc ? Math.min(w, high * 1.78) : w, left = (w - wide) / 2, slots = run?.fight?.size || 4, unit = lamp / 92, gap = Math.min((w - 26) / slots, pc ? 62 * s : (small ? 46 : 56 * s) * (slots > 4 && w < 380 ? .9 : 1));
  box = { top: safeT + top, w, h, hint: learning ? controlsTop - 39 : controlsTop - (pc ? 34 : 38) };
  document.body.classList.toggle("pc", pc); document.body.classList.toggle("short", short);
  const root = document.documentElement.style;
  for (const [name, value] of Object.entries({ "--top-h": `${top}px`, "--gives-t": `${safeT + top + lamp - 3}px`, "--controls-t": `${controlsTop}px`, "--strip-t": `${controlsTop - 6}px`, "--hint-t": `${learning ? controlsTop - 39 : controlsTop - (pc ? 34 : 38)}px` })) root.setProperty(name, value);
  root.setProperty("--k-size", String(Math.max(.82, k))); root.setProperty("--great", String(great)); document.body.classList.toggle("great", great > 1.05);
  stage.lay({ w, h, foot, end: foot + (pc ? 130 * s : 96), u, k, wickX: pc ? left + wide * .25 : Math.max(w * .205, u * .47), from: left + wide * (pc ? .42 : .395), to: left + wide * (pc ? .93 : .985), lampX: w / 2, lampY: safeT + top + 9 * unit, unit, gap, top: safeT + top + lamp });
  hand.lay({ w, card, high: handHigh, pc, left: pc ? Math.max(252 * s, short ? 190 : 250, w / 2 - 420 * s) : 0, wide: pc ? Math.min(w - Math.max(470 * s, short ? 340 : 455), 840 * s) : w });
  hud.follow(); hud.fit();
  if (run?.fight && stage.bodies.foes.some(Boolean)) placeHint($("hint"));
}

const hud = openHud({ $, stage, say, tell(what, which) {
  if (what === "crowd") { if (!crowded) { crowded = true; if (!document.body.classList.contains("pc")) requestAnimationFrame(lay); } return; }
  if (what === "vial") return chooseVial(which);
  if (what === "novial") return toast(say("vial.none"));
  if (what === "sign" && which === "drain") return toast(drainsOf(run).map(({ keep }) => `${keepName(keep)}. ${keepText(keep)}`).join("\n"));
  if (what === "sign") return toast(say(`sign.${which}`));
  if (what === "trait") { const foe = run?.fight?.foes[which]; if (foe) toast(`${say(`foe.${foe.kind}`)}: ${foeTraits(kindOf(foe))}`); return; }
  if (what === "plan") {
    if (aiming()) { choose(which); return; }
    const foe = show.view.fight?.foes[which]; if (!foe) return;
    toast([`${say(`foe.${foe.kind}`)}.`, foe.asleep > 0 ? say("plan.sleep") : foe.plan?.length ? planText(foe.plan) : "", foeTraits(kindOf(foe))].filter(Boolean).join(" "));
  }
} });

const open = () => !!run?.fight && !keeper.stopped && $("sheet").hidden, free = () => open() && !busy && !entering;
// A card played a moment too early is played as soon as it can be.
let early = null;
function catchUp() {
  const one = early; early = null;
  if (!one || !free()) return;
  const index = hand.cards.indexOf(one.card);
  if (index >= 0 && performance.now() - one.at < 2500) { hand.lift(index); hand.play(one.target); }
}
const only = () => { const up = run?.fight?.foes.flatMap((foe, i) => foe.hp > 0 ? [i] : []) ?? []; return up.length === 1 ? up[0] : -1; };
let at_ = -1; // the foe a card is held over
const aiming = () => (hand.up && aimed(hand.up.card)) || (vial >= 0 && aimsVial(run.vials[vial]));

const hand = openHand($("hand"), {
  free: open, only,
  asks: () => !!run?.fight?.ask, cost: (card) => run?.fight ? costOf(run, card) : face(card).cost, pick: (index) => free() && move(`h${index}`),
  able(card, index, oil) { const f = run?.fight, is = face(card); if (f?.ask) return f.ask.from === "hand" && askable(run, index); return !is.stuck && (is.x || (f ? costOf(run, card) : is.cost) <= oil) && (!is.when || !f || holds(run, is.when)); },
  lift(up) { lifted = up; if (up) early = null; $("finger").hidden = true; if (up) { sound.lift(); vial = -1; markVial(); calmEnd(); } strip(); foretell(); },
  look() { /* the lifted card's words are in the strip already */ },
  arm(on) { if (on) sound.arm(); stage.wake(); },
  aim(x, y, card) { if (!aimed(card)) return -1; return under(x, y, true); },
  over: (index) => { at_ = index ?? -1; hud.light(index); foretell(); },
  poor(card) { const is = card && face(card); if (is?.stuck || (is?.when && !holds(run, is.when))) { toast(cardText(card, hand.has)); return; } toast(say("hint.oil")); $("pot").classList.remove("shake"); void $("pot").offsetWidth; $("pot").classList.add("shake"); },
  play: (index, target) => { if (!free()) { early = { card: hand.cards[index], target, at: performance.now() }; return false; } const card = run.fight.hand[index]; return move(`p${index}${aimed(card) ? `.${target}` : ""}`); },
});
const show = openShow({ stage, hud, hand, sound, $, on: {
  ahead, big: () => { if (navigator.userActivation?.hasBeenActive && settings.sound) navigator.vibrate?.(30); }, rekindled: () => toast(risen()), settled, lay: () => lay(),
  isCharge: (kind, name) => tower.foes[kind]?.moves[name]?.[0]?.[0] === "charge", mended: () => toast(risen()),
} });
const screens = openScreens({ $, say, move, sound, app: { title, tell: (text) => toast(text), unfold: () => unfold(), deck: (of) => sheet("deck", of), book: openBook, sound: setSound, get heard() { return !!settings.sound; }, get box() { return box; } } });
const teller = openHints({ met, keep: (key) => keeper.tell([key]) });
stage.each = () => { if (run?.fight || stage.bodies.foes.some(Boolean)) hud.follow(); };

/* Which foe is there, on the page. near: one close by will do. */
function under(x, y, near) {
  let best = null, least = near ? 90 : 0;
  const { k } = stage.box, count = only();
  if (near && count >= 0 && y < hand_top()) return count;
  stage.bodies.foes.forEach((one, i) => {
    if (!one || run.fight?.foes[i]?.hp <= 0) return;
    const s = stage.spot(one), dx = Math.max(0, Math.abs(x - one.x) - one.w * .42 - 12 * k), dy = Math.max(0, s.top - 40 * k - y, y - stage.box.foot - 40 * k), far = Math.hypot(dx, dy);
    if (far <= least && (best === null || far < least || Math.abs(x - one.x) < Math.abs(x - stage.bodies.foes[best].x))) { best = i; least = far; }
  });
  return best;
}
const hand_top = () => $("hand").getBoundingClientRect().top;
$("stage").addEventListener("pointerdown", (event) => {
  if (!run?.fight) return;
  const foe = aiming() ? under(event.clientX, event.clientY, false) : null;
  if (foe !== null) { choose(foe); return; }
  if (run.fight.ask) return;
  // The lifted card's upper part stands over the stage; a press there is the card's own.
  if (vial >= 0) { vial = -1; markVial(); strip(); }
  // As a foe is pressed for a blow, the one who plays is pressed for what is for himself.
  if (hand.up && !aimed(hand.up.card) && vial < 0) { const me = stage.bodies.wick, s = me && stage.spot(me); if (s && Math.abs(event.clientX - me.x) < me.w * .5 + 14 * stage.box.k && event.clientY > s.top - 20 * stage.box.k && event.clientY < stage.box.foot + 40 * stage.box.k) { hand.play(-1); return; } }
  hand.lift(null);
  // A press on the lantern says what it would do.
  if (hud.told && run.fight.lights.length > 0 && event.clientY < $("gives").getBoundingClientRect().bottom + 6 && Math.abs(event.clientX - stage.box.lampX) < 150) toast(hud.told);
});
function choose(foe) {
  if (run.fight.foes[foe]?.hp <= 0) return;
  if (vial >= 0) { const which = vial; vial = -1; markVial(); strip(); move(`q${which}.${foe}`); return; }
  hand.play(foe);
}

/* What would come of the card held up, tried on a copy. */
function ahead() {
  if (!run?.fight) return null;
  const f = run.fight, now = takeView(run).fight, blows = (foes) => foes.reduce((sum, foe) => sum + (foe.hp > 0 ? foe.plan.reduce((all, step) => all + (step.op === "hit" ? step.n * step.times : 0), 0) : 0), 0);
  const after = (hp, guard, foes, glass = f.glass) => ({ hp: Math.max(0, hp - Math.max(0, blows(foes) - guard - glass)) });
  // The turn is ended on the copy, so that whoever falls to a thorn or an ember before striking is counted out.
  const later = (one, or) => { const lost = structuredClone(one), told = lost.fight?.ask ? null : act(lost, "e"); if (!told) return or; const hp = Math.max(0, one.hp - told.reduce((sum, each) => sum + (each.t === "hurt" ? each.lost ?? 0 : 0), 0));
    // Who would fall before the blow it has shown: that blow is not one to be afraid of.
    return { hp, wont: hp > 0 ? one.fight.foes.map((foe, i) => foe.hp > 0 && !(foe.asleep > 0) && intent(foe).some((step) => step.op === "hit") && !told.some((each) => each.t === "hurt" && each.foe === i) && !(lost.fight?.foes[i]?.hp > 0)) : [] }; };
  const what = hand.up ? { card: hand.up } : null;
  if (!what || f.ask || !playable(run, what.card.card)) { if (show.waiting > 0) return null; const me = later(run, after(run.hp, f.guard, now.foes)); return { me, guard: f.guard, foes: me.wont?.map((wont, i) => (wont ? { hp: 0, wont } : { hp: now.foes[i].hp })) }; }
  const target = !aimed(what.card.card) ? "" : only() >= 0 ? `.${only()}` : "";
  const several = aimed(what.card.card) && only() < 0;
  const tries = several ? f.foes.map((foe, i) => foe.hp > 0 && (at_ < 0 || at_ === i || !f.foes[at_]) ? `.${i}` : null) : [target];
  let foes = now.foes.map((foe) => ({ hp: foe.hp })), rest = null, shone = null;
  for (const to of tries) {
    if (to === null) continue;
    const copy = structuredClone(run), told = act(copy, `p${what.card.index}${to}`);
    if (!told) continue;
    // The last blow of a floor may already have led to the next: who stands there is not yet of any concern.
    const view = told.some((each) => each.t === "cleared") ? null : takeView(copy).fight, whom = several ? Number(to.slice(1)) : -1;
    shone ??= told.find((each) => each.t === "shine");
    if (view) { view.foes.forEach((foe, i) => { if (foes[i] && (!several || i === whom || shone)) foes[i] = { hp: Math.min(foes[i].hp, foe.hp) }; }); rest ??= { hp: copy.hp, guard: view.guard, glass: view.glass, foes: view.foes, lights: view.lights, me: later(copy, after(copy.hp, view.guard, view.foes, view.glass)) }; } else if (several) foes[whom] = { hp: 0 }; else foes = foes.map(() => ({ hp: 0 }));
  }
  const lights = shone ? shone.lights.map((light) => light.c) : rest?.lights;
  rest?.me.wont?.forEach((wont, i) => { if (wont && foes[i]?.hp > 0) foes[i].wont = true; });
  return { foes, guard: rest?.guard ?? f.guard, me: rest ? rest.me : { hp: run.hp }, lights: lights && lights.length ? lights : undefined, shines: !!shone };
}
function foretell() {
  if (!run?.fight) return;
  const next = ahead();
  const have = show.view.fight?.lights ?? [];
  stage.lantern.ghosts = hand.up && show.waiting === 0 && next?.lights ? next.lights.slice(have.length) : [];
  stage.wake(); show.draw();
}

/* The words of the card held up, or of the vial. */
function strip() {
  const box_ = $("strip"), up = hand.up, pc = document.body.classList.contains("pc") && !document.body.classList.contains("short"); // on a lying phone too a card is read on a leaf of its own
  const ask = run?.fight?.ask?.from === "hand" ? run.fight.ask : null, on = vial >= 0 || ask || (up && !pc);
  document.body.classList.toggle("asks", !!ask);
  box_.hidden = !on; $("controls").classList.toggle("under", !!on && vial < 0); // a vial is told higher up, clear of these
  if (!on) return;
  if (ask) {
    const able = up && askable(run, up.index), does = make("button", "go small", say("ask.do")); does.disabled = !able; does.addEventListener("click", () => hand.up && hand.play(-1));
    box_.replaceChildren(make("div", "", make("h3", "", say(`ask.${ask.op === "pick" ? ask.to : ask.op}`, { count: ask.n })), up && !pc ? `${cardName(up.card)}. ${cardText(ask.op === "shape" && able ? `${up.card}+` : up.card, hand.has)}` : ""), does);
    box_.style.justifyContent = "space-between"; box_.classList.remove("bad"); return;
  }
  if (vial >= 0) {
    const which = run.vials[vial], auto = !!tower.vials[which].auto, pour = make("button", "plain", say("vial.pour")); pour.addEventListener("click", () => { const i = vial; vial = -1; markVial(); strip(); move(`d${i}`); });
    const one = make("button", "go", say("vial.drink")); Object.assign(one.style, { minWidth: "110px", minHeight: "46px", fontSize: "17px", padding: "4px 18px", pointerEvents: "auto" });
    one.addEventListener("click", () => { const i = vial; vial = -1; markVial(); strip(); move(`q${i}`); });
    box_.replaceChildren(make("div", "", make("h3", "", vialName(which)), `${vialText(which)}${aimsVial(which) && only() < 0 ? ` ${say("vial.aim")}` : ""}`), pour, ...(auto ? [] : aimsVial(which) ? only() < 0 ? [] : [press(one.cloneNode(true), () => choose(only()))] : [one]));
    box_.style.justifyContent = "space-between"; box_.classList.remove("bad");
    return;
  }
  const cost = costOf(run, up.card); box_.style.justifyContent = "";
  box_.classList.toggle("bad", !playable(run, up.card));
  const learning = run.climb === "first" && !aimed(up.card), words_ = make("div", "", make("h3", "", cardName(up.card)), learning ? `${cardText(up.card, hand.has)} ${say("press")}` : cardText(up.card, hand.has));
  box_.replaceChildren(...(hud.seen.oil ? [sign(`${icon("drop")}<b>${cost}</b>`, "need")] : []), words_);
}
function chooseVial(i) {
  if (run && !run.fight && run.at !== "over") { const which = run.vials[i]; sheet("vial", i); void which; return; }
  if (!free() || run.fight.ask) return; hand.lift(null); vial = vial === i ? -1 : i; markVial(); strip(); if (vial >= 0) sound.lift(); }
const markVial = () => [...$("vials").children].forEach((one, i) => one.classList.toggle("lit", i === vial));

/* Moves */
/* All are on the same tower of the day, once. What the server hasn't heard of could still be thrown away and tried otherwise,
   so without it that tower goes on for so many floors: the one under way and these, and never stops within a fight. */
const floorsAlone = 3, tooFar = () => slot === "day" && keeper.unsent("day").filter((each) => each[0] === "g").length >= floorsAlone;
function move(what) {
  if (keeper.stopped || !run || busy) return false;
  if (!can(run, what)) return false;
  if (what[0] === "g" && tooFar()) { toast(say("waiting")); keeper.retry(); return false; }
  const fighting = !!run.fight, taken = what[0] === "p" ? hand.take(Number(what.slice(1).split(".")[0])) : null;
  if (what === "e") calmEnd();
  clearTimeout(timer);
  const shown = what === "e" ? run.fight?.foes.reduce((sum, foe) => sum + (foe.hp > 0 && !(foe.asleep > 0) ? intent(foe).reduce((all, step) => all + (step.op === "hit" ? step.n * step.times : 0), 0) : 0), 0) : 0, met_ = !fighting && meeting(what), told = act(run, what);
  if (run.at === "over") bestBefore = bestOf(run); // the server's answer will have this climb in it
  keeper.move(slot, what, run.at === "over");
  remembers(told, shown);
  $("finger").hidden = true; stage.lantern.ghosts = [];
  if (fighting) {
    const end = told.findIndex((each) => each.t === "cleared" || each.t === "lost" || each.t === "left"), cleared = end >= 0;
    // What is won after the last blow is told once the fight has been seen out.
    after = cleared ? [...told.slice(0, end).filter((each) => each.t === "spark"), ...told.slice(end + 1)] : [];
    const { block } = show.tell(cleared ? [...told.slice(0, end + 1), ...after.filter((each) => each.t === "heal")] : told, cleared ? { ...run, fight: null } : run, taken);
    // The foes' turn, and what ends a fight, are waited for; anything else can be gone on from at once.
    busy = block; hint(told, false);
    if (cleared) hud.parts({ end: false });
  } else if (!met_ || !cameOf(met_, told)) { between(told, what[0]); arrive(); }
  if (run?.fight && fighting) { hand.oil(run.fight.oil, hud.seen.oil); strip(); drawEnd(); }
  return true;
}
function remembers(told, shown = 0) {
  let taken = 0, held = 0, who = -1;
  for (const each of told) {
    if (each.t === "fight") lastBlow = null;
    if (each.t === "hurt") { taken += each.n; held += each.held; if (each.foe >= 0) who = each.foe; }
    if (each.t === "shine") brightest = { lights: each.lights.map((light) => light.c), was: brightest };
    if (each.t === "whole" && !met.has(`whole-${each.c}`) && !told.some((one) => one.t === "cleared")) { const here = `${run.seed}.${run.floor}`; stage.later(.9, () => { if (here !== `${run.seed}.${run.floor}` || run.at !== "fight" || !run.fight?.foes.some((foe) => foe.hp > 0)) return; met.add(`whole-${each.c}`); keeper.tell([`whole-${each.c}`]); toast(say(`lamp.${each.c}Whole`, { n: tower.whole })); }); }
    if (each.t === "shone") { if (each.light < run.best || each.light === 0) brightest = brightest?.was ?? null; else brightest.was = null; }
  }
  // One may fall before the last of the blows that were shown: they are told as they were shown.
  if (run.at === "over" && !run.won) taken = Math.max(taken, shown);
  if (taken > 0 && who >= 0 && show.view?.fight?.foes[who]) lastBlow = { by: show.view?.fight?.foes[who]?.kind, at: who, n: taken, held };
}
/* What came between fights is told in a line. */
function between(told, by = "", quiet = false) {
  const lines = [], chose = "ckbwv".includes(by) && by !== "";
  for (const each of told) {
    if (each.t === "fight") break;
    if (each.t === "polish") lines.push(say("got.polish", { name: cardName(each.card.replace("+", "")) }));
    if (each.t === "coins" && each.n > 0) { sound.coin(); if (by !== "e") lines.push(say("got.coins", { count: each.n })); } // after a fight they have flown to where they are counted
    if (each.t === "vial" && !chose) lines.push(say("got.vial", { name: vialName(each.vial) }));
    if (each.t === "card" || each.t === "keep") sound.card();
    if (each.t === "card" && !chose) lines.push(wayText([["card", each.card]]));
    if (each.t === "keep" && !chose) lines.push(`${keepName(each.keep)}. ${keepText(each.keep)}`);
    if (each.t === "losekeep") lines.push(say("got.losekeep", { name: keepName(each.keep) }));
    if (each.t === "cut" && each.card && by !== "t") lines.push(say("got.cut", { name: cardName(each.card) }));
    if (each.t === "hurt" && each.lost > 0) { sound.hurt(false); lines.push(wayText([["lose", each.lost]])); }
    if (each.t === "heal" && each.n > 0 && by !== "r" && by !== "s") { sound.heal(); lines.push(wayText([["heal", each.n]])); }
    if (each.t === "spark") { sound.star(); lines.push(say("spark.have", { n: each.n })); }
    if (each.t === "rekindled") lines.push(risen());
    if (each.t === "place") { sound.gate(); actName(each.act); }
  }
  if (quiet) return;
  if (lines.length > 0) toast(lines.slice(0, 5).join("\n"));
}
/* What comes of a meeting is seen in the room where it was, a little longer than a moment, or till a press; then the way goes on. */
let metAt = "";
function meeting(what) {
  if (run.at === "event") metAt = run.event; else if (run.at !== "choose") metAt = "";
  const luck = run.at === "event" && what[0] === "o" && waysOf(run)[Number(what.slice(1))]?.do.some(([op]) => op === "odds");
  return metAt && { event: metAt, luck };
}
function cameOf({ event, luck }, told) {
  if (["over", "fight", "choose"].includes(run.at) || told.some((each) => each.t === "fight")) return false;
  const list = [];
  for (const each of told) {
    const { t, n } = each;
    if (t === "coins" && n !== 0) list.push({ pic: "part-coin", text: n > 0 ? say("got.coins", { count: n }) : wayText([["coins", n]]), bad: n < 0 });
    if (t === "hurt" && each.lost > 0) list.push({ pic: "act-blood", text: wayText([["lose", each.lost]]), bad: true });
    if (t === "heal" && n > 0) list.push({ pic: "act-heal", text: wayText([["heal", n]]) });
    if (t === "most" && n && !told.some((other) => other.keep && tower.keeps[other.keep]?.on === "take" && tower.keeps[other.keep].do?.some(([op, by]) => op === "most" && by === n))) list.push({ pic: "act-meal", text: wayText([["most", n]]), bad: n < 0 });
    if (t === "vial") list.push({ pic: `vial-${each.vial}`, text: say("got.vial", { name: vialName(each.vial) }) });
    if (t === "card") list.push({ card: each.card, text: wayText([["card", each.card]]), bad: face(each.card).kind === "burden" });
    if (t === "polish") list.push({ card: each.card.endsWith("+") ? each.card : `${each.card}+`, text: say("got.polish", { name: cardName(each.card.replace("+", "")) }) });
    if (t === "keep") list.push({ pic: `keep-${each.keep}`, name: keepName(each.keep), text: keepText(each.keep) });
    if (t === "losekeep") list.push({ pic: `keep-${each.keep}`, text: say("got.losekeep", { name: keepName(each.keep) }), bad: true });
    if (t === "cut" && each.card) list.push({ card: each.card, text: say("got.cut", { name: cardName(each.card) }), bad: true });
    if (t === "rekindled") list.push({ pic: "act-ember", text: risen() });
  }
  if (luck && list.length === 0) list.push({ pic: "sign-event", text: wayText([]), bad: true });
  if (list.length === 0) return false;
  const one = run; busy = true; topRow(); $("toast").classList.remove("on"); toastStays = false; between(told, "", true); placed(event);
  screens.came(event, list).then(() => { if (run !== one || at !== "run") return; busy = false; arrive(); });
  return true;
}
/* A new part of the tower is named as one comes into it. */
function actName(act) {
  const one = $("act"); one.replaceChildren(make("small", "", say("act.n", { n: act })), make("b", "", say(`act.${act}`))); one.classList.remove("on"); void one.offsetWidth; one.classList.add("on");
}
/* What is asked for in the middle of a card: from the hand in the hand, from a pile on a sheet. */
function asking() { const ask = run?.fight?.ask; strip(); drawEnd(); if (ask) { hand.lift(null); hand.draw(); if (ask.from !== "hand") sheet("ask"); } }
function settled(all) {
  if (!all || !run) return;
  busy = false;
  if (!run.fight || run.at !== "fight" || stage.bodies.foes.every((one) => !one) || entering) { leaveFight(); return; }
  if (show.view.fight?.foes !== undefined && run.at === "fight") {
    if (run.fight.ask) { hint([], true); asking(); return; }
    hint([], true); drawEnd(); foretell(); catchUp();
    sound.mood(true, run.hp * 3 <= run.most); tune();
    // Where every card is always played, the turn ends by itself.
    if (run.climb === "first" && run.fight.hand.length === 0) timer = setTimeout(() => { if (run?.fight && run.fight.hand.length === 0) move("e"); }, 450);
  }
}
let gone = "", bestBefore, after = [];
/* The best so far of the same kind: the day's towers are counted by themselves, and one's own way nowhere. This climb is in it from now on, also where the server can't be reached. */
function bestOf(ended) {
  const { standing } = keeper, of = slot === "day" ? standing?.day : slot === "run" ? standing?.records.climbs?.[ended.climb] : null, was = of?.best;
  if (was !== undefined) of.best = Math.max(was, score(ended));
  return was;
}
function leaveFight() {
  const mark = `${run.ticket}.${run.floor}.${run.at}.${run.moves}`;
  if (gone === mark) return; gone = mark;
  const coins = run.coins - (Number($("coins").lastChild.textContent) || 0);
  void coins; const won = after; after = []; if (run.at !== "over") between(won, "e");
  arrive();
}

/* Goes to where the run is. */
function arrive() {
  at = "run"; $("title").hidden = true; $("top").hidden = false;
  const climb = run.climb, late = !lessons.slice(0, 3).includes(climb);
  hud.parts({ coins: late || climb === "third", vials: late, oil: climb !== "first", end: climb !== "first", piles: late });
  topRow();
  if (run.at === "fight") { screens.hide(); if (!run.fight || run.fight.turn <= 1) { if (!toastStays) $("toast").classList.remove("on"); } enter(); return; }
  document.body.classList.remove("in-fight"); hud.fit();
  $("fight").hidden = true; sound.mood(false, false); tune(); hand.clear(); hint([], false); stage.lantern.ghosts = [];
  stage.foes([]); if (run.at !== "over" || !run.won) { stage.stand(null); stage.tween(stage.lantern, { there: 0 }, .3); } else stage.later(.45, () => { stage.stand(null); stage.lantern.there = 0; }); stage.room.dangerTo = 0; stage.tween(stage.room, { dusk: { map: .5, twist: .05, cards: .35 }[run.at] ?? .55 }, .3);
  if (run.at === "over") {
    document.body.classList.remove("fallen"); stage.room.gone = 0;
    const mine = bestBefore, learnt = lessons.slice(0, 3).includes(climb), ended = run, from = slot; let lit = null;
    ending = { won: run.won, hero: run.hero };
    if (run.won) {
      // The great lantern is lit, and its light reaches further with every greater tower. Only then is it counted.
      const how = ["first", "second", "third", "fourth", "full", "tower"]; sound.won();
      lit = stage.summit(stage.has(`won-${ended.hero}`) ? `won-${ended.hero}` : "won", ended.hero || "wick", Math.max(0, how.indexOf(climb)) / 5, [.15, .32, .56][how.indexOf(climb)] ?? 1);
    }
    else {
      // His lantern lies on the stair, and he is gone. Now and then its wick remembers.
      const own = fallen(ended.hero);
      stage.go(own, { only: true, level: own.startsWith("lost") ? 1 : .6, time: 1.2 }); stage.tween(stage.room, { dusk: 0 }, .8);
      if (own.startsWith("lost")) for (let i = 0; i < 40; i++) stage.later(1.2 + i * 1.5, () => { if (!stage.room.art?.name.startsWith("lost")) return; const { x, y } = stage.ember(); stage.flare(9, x + 6, y - 60, 90, 150, 2.6, { one: [.30, .36, .38], clear: .5, move: (p) => ({ x: x + 6 + p * 14, y: y - 40 - p * 90 }) }); if (i % 4 === 1) stage.spark(x, y, 3, { color: [1, .5, .16], speed: 16, up: 34, life: 1.6, size: 1.8 }); });
    }
    // Again means by the same one and on the same night, on whatever device it was chosen.
    if (from === "run" && !lessons.includes(climb) && (picked.hero !== ended.hero || picked.night !== ended.night || picked.climb !== climb)) { Object.assign(picked, { hero: ended.hero, night: ended.night, climb }); settings.picked = picked; keepSettings(); }
    const next = async () => { if (diving) return; await ticketed(); return again(); }, again = () => ended.slot === "own" || slot === "own" ? begin("own") : begin("run", nextClimb(ended));
    screens.over(run, { slot: from, best: mine, last: { ...(lastBlow ?? {}), lights: brightest?.lights }, next, lit }); void learnt;
    screens.deeds(done); // the server has often told them before this is shown
    run = null;
    $("top").hidden = true;
    return;
  }
  if (!placed()) backdrop();
  screens[run.at](run); counter();
}
let ending = null; // how the last climb ended, while that is told
const fallen = (hero) => {
  const all = [`lost-${hero}`, "lost", "title"].map((name) => innerWidth > innerHeight * .8 ? `${name}-wide` : name), want = all.find(painted), now = all.find((name) => stage.has(name)) ?? "title";
  // One that isn't here yet is seen as soon as it is.
  if (now !== want) void fetchAll([want]).then(() => { if (ending && !run && at !== "title" && stage.room.art?.name === now && stage.has(want) && fallen(hero) === want) stage.go(want, { only: true, level: 1, time: 0 }); });
  return now;
};
// A lesson not won is climbed again as it was; the last of them is the tower itself.
const nextClimb = (ended) => !ended.won && ended.climb in { first: 1, second: 1, third: 1 } ? ended.climb : ({ first: "second", second: "third", third: "fourth", fourth: "full" })[ended.climb] ?? ended.climb;
function topRow() {
  $("floor").textContent = run.floor > 0 ? say("floor.of", { n: run.floor, all: topOf(run) }) : "";
  $("coins").lastChild.textContent = run.coins;
  $("life").innerHTML = icon("heart"); $("life").append(make("b", "", String(run.hp), make("span", "of-most", `/${run.most}`)));
  hud.vials(run.vials, vialRoom(run)); hud.keeps(run.keeps);
}
const acts = { 1: "flood", 2: "cage", 3: "star", 4: "night" };
const stageName = () => { const own = tower.climbs[run.climb].acts && `stage-${acts[actOf(run, Math.max(1, run.floor)).act]}${innerWidth < innerHeight ? "-tall" : ""}`; if (own && painted(own)) return pale && painted(`${own}-pale`) ? `${own}-pale` : own; const all = floorsOf(run), f = Math.max(1, run.floor); return `stage-${all < 10 ? (run.climb === "first" ? "low" : f > all - 2 ? "mid" : "low") : f <= 4 ? "low" : f <= 8 ? "mid" : "top"}${innerWidth < innerHeight ? "-tall" : ""}${pale ? "-pale" : ""}`; };
/* A place by the way fills a phone's whole screen; on a wide page it stands beside what is chosen. */
const placeOf = () => ({ keep: "place-chest", rest: painted(`place-rest-${run?.hero}-tall`) ? `place-rest-${run.hero}` : "place-rest", shop: "place-shop", event: `place-${tower.events[run?.event]?.art ?? run?.event}` })[run?.at];
function placed(event = "") {
  const place = event ? `place-${tower.events[event].art ?? event}` : placeOf(); if (!place || !painted(`${place}-tall`) || document.body.classList.contains("pc")) return false;
  stage.go(`${place}-tall`, { only: true, level: pale ? 1.12 : 1, time: .5, slide: run.at === "shop" ? .175 : 0 }); stage.tween(stage.room, { dusk: 0 }, .3); requestAnimationFrame(counter); return true;
}
/* The chandler's counter stands where the cards begin, however many wares there are. */
function counter() {
  const row = run?.at === "shop" && !document.body.classList.contains("pc") && document.querySelector("#panel.shop .three > div"); if (!row) return;
  const tall = Math.min(1, innerHeight / innerWidth / 1.5), top = (row.offsetTop + row.offsetParent.getBoundingClientRect().top) / innerHeight;
  stage.room.slide = Math.max(0, Math.min(.175, .555 - (1 - tall) / 2 - top * tall));
}
/* What is gone on with first: what was played last, where there is more than one. */
const firstOf = (plays) => [settings.last, "run", "day", "own"].find((which) => plays[which]);
let choosing = false; // whether one is being chosen for another climb, over the one under way
const whoStands = () => { const which = firstOf(keeper.plays); return which && !choosing ? keeper.plays[which].hero || "wick" : picked.hero; };
/** The painting behind the first screen: who is chosen to climb stands in it, once there is a choice. */
const coverWant = () => { const wide = innerWidth > innerHeight * .8 ? "-wide" : "", own = `choose-${whoStands()}${wide}`; return (keeper.standing?.learned ?? 0) >= 4 && painted(own) ? own : `title${wide}`; };
const coverOf = () => { const want = coverWant(); return stage.has(want) || !want.startsWith("choose") ? want : `title${want.endsWith("-wide") ? "-wide" : ""}`; };
/* Two who stand in the same place change one into the other. Any other picture comes out of the dark: shown through each other, there would be two of them. */
function cover(name = coverOf(), time = .5) {
  const { room } = stage, was = room.art?.name ?? "", kin = (one) => /^choose-.*?(-wide)?$/.exec(one)?.[1] ?? (one.startsWith("choose-") ? "tall" : one);
  if (was === name || kin(was) === kin(name)) { stage.go(name, coverUp()); return; }
  stage.go(name, { ...coverUp(), time: 0 }); if (time > 0) { room.level = 0; stage.tween(room, { level: 1 }, time); }
}
/** What is played where one is. */
function tune() {
  if (!run) return sound.music("title");
  if (run.at === "over") return sound.music(run.won ? "won" : "lost");
  if (run.at === "twist") return sound.music("title");
  if (["rest", "shop", "event"].includes(run.at)) return sound.music(run.at);
  const f = run.at === "fight" && run.fight, act = `act${Math.min(4, Math.max(1, actOf(run, Math.max(1, run.floor)).act))}`;
  if (!f) return sound.music(act);
  if (f.kind === "boss") return sound.music(act === "act4" ? "last" : f.foes.some((foe) => foe.half) ? "bosshalf" : "boss");
  sound.music(f.kind === "elite" && act !== "act4" ? "elite" : `${act}fight`);
}
// Where one may choose who climbs, on a phone, the choosing stands under their feet and not before them.
const coverUp = () => ({ only: true, level: 1, slide: innerWidth <= innerHeight * .8 && ((keeper.standing?.learned ?? 0) >= 4 || firstOf(keeper.plays)) && coverOf().startsWith("title") ? .26 : 0 });
// Unfolded, it needs the room: the picture goes up, so that who climbs is still seen whole over it.
const unfold = () => { const slide = coverUp().slide + (innerWidth <= innerHeight * .8 && $("title").classList.contains("open") ? .11 : 0); stage.tween(stage.room, { slide }, .3); };
/* Whoever is chosen stands there as soon as the picture has come. */
const standThere = () => {
  const want = coverWant();
  if (!want.startsWith("choose")) return;
  void fetchAll([want]).then(() => { if (!run && !$("title").hidden && coverWant() === want && stage.room.art?.name !== want) { const { slide } = stage.room, near = stage.room.art?.name.startsWith("choose"); cover(); if (near) stage.room.slide = slide; unfold(); } });
};
/* At the foot of the tower stands whoever climbs it. */
const footOf = (hero) => { const wide = innerWidth > innerHeight * .8 ? "-wide" : "", own = `choose-${hero}${wide}`; return hero !== "wick" && painted(own) ? own : `title${wide}`; };
const backdrop = (time = .7) => run?.at === "twist" ? stage.go(footOf(run.hero), { only: true, level: .6, slide: footOf(run.hero).startsWith("choose") && innerWidth <= innerHeight * .8 ? -.24 : 0, time }) : stage.go(stageName(), { level: .74, time });
/* The page was turned: every picture has one for a page held upright and one for a page on its side. */
function turned() {
  if (!$("panel").hidden && $("panel").classList.contains("came")) { if (!placed(metAt)) backdrop(0); return; }
  if (run) { if (run.at === "map") screens.map(run); if (!placed()) backdrop(0); return; }
  if (at === "title") { if (stage.room.art) cover(coverOf(), 0); standThere(); unfold(); return; }
  if (ending?.won) stage.room.slide = innerWidth < innerHeight * .8 ? .20 : 0; else if (ending) { const own = fallen(ending.hero); stage.go(own, { only: true, level: own.startsWith("lost") ? 1 : .6, time: 0 }); }
}

function enter(again = false) {
  const f = run.fight;
  entering = true; busy = true; vial = -1; sure = crowded = false;
  document.body.classList.add("in-fight"); $("fight").hidden = false; hint([], false); Object.assign(stage.lantern, { hot: 0, surge: 0 });
  lay();
  backdrop(); stage.tween(stage.room, { dusk: 0, hue: [1, 1, 1] }, .5);
  // The two ways it can end, for the one who climbs now.
  if (run.hero !== "wick") fetchAll([`lost-${run.hero}${innerWidth > innerHeight * .8 ? "-wide" : ""}`, ...(run.floor * 2 > floorsOf(run) ? [`won-${run.hero}`] : [])]);
  if (!stage.bodies.wick) { stage.stand(run.hero ?? "wick"); const { wick } = stage.bodies; wick.dx = -stage.box.u * .9; stage.tween(wick, { dx: 0 }, .5); }
  const { wick } = stage.bodies; Object.assign(wick, { turn: 0, dy: 0, clear: 1, drain: 0 }); stage.pose(wick, "");
  const size = f.size; stage.lantern.slots = size;
  if (size > 0 && stage.lantern.there < .5) { stage.lantern.there = 0; stage.tween(stage.lantern, { there: 1 }, .7, undefined, .1); }
  if (size === 0) stage.lantern.there = 0;
  hand.clear(); lifted = null; strip(); // nor is a card of the last fight still told of
  show.set({ ...run, fight: { ...f, hand: [] } });
  hand.oil(f.oil, hud.seen.oil);
  stage.bodies.foes.forEach((one, i) => { if (!one) return; one.dx = stage.box.u * 1.3; one.clear = 0; stage.tween(one, { dx: 0 }, .45, undefined, .1 + i * .08); stage.tween(one, { clear: 1 }, .3, undefined, .1 + i * .08); });
  hud.coming(); show.set_hand?.(); dealFrom();
  drawEnd(); sound.mood(true, run.hp * 3 <= run.most); tune(); void again;
}
function dealFrom() {
  const cards = [...run.fight.hand], one = run;
  stage.later(.4, () => {
    if (run !== one || !run.fight) return;
    const held = cards.map((card) => hand.coming(card));
    held.forEach((each, i) => stage.later(i * .07, () => { const p = $("draw").getBoundingClientRect(), h = $("hand").getBoundingClientRect(); hand.land(each, p.left - h.left, p.top - h.top); sound.draw(i); }));
    hand.oil(run.fight.oil, hud.seen.oil);
    stage.later(held.length * .07 + .12, () => { if (run !== one) return; entering = false; busy = false; hint([], true); drawEnd(); if (run.fight?.ask) { asking(); return; } foretell(); catchUp(); });
  });
}

/* The end of a turn */
function drawEnd() {
  $("fight").setAttribute("aria-busy", busy || entering);
  if (!run?.fight) return;
  const able = run.fight.hand.some((card) => playable(run, card));
  $("end").classList.toggle("ready", !able && !busy && !run.fight.ask); $("end").disabled = busy || !!run.fight.ask;
  // What goes on from the last flame is raised a little, till joining is known.
  const last = run.fight.lights.at(-1)?.c, tell = teller.now === "join";
  hand.cards.forEach((one) => one.el.classList.toggle("joins", tell && face(one.card).c === last && playable(run, one.card)));
}
/* The lantern is lit again: whether it will be once more is told too. */
const risen = () => say("rekindled") + (tower.climbs[run?.climb]?.revive === 2 ? ` ${say("rekindledLast")}` : "");
/* Whether it asks before a turn ends with something left to play: as one chose, or while one learns. */
const asksFirst = () => settings.ask ?? (!!run && lessons.includes(run.climb));
function calmEnd() { if (!sure) return; sure = false; $("end").classList.remove("sure"); $("end").firstChild.textContent = say("end"); }
$("end").addEventListener("click", () => {
  if (!free() || run.fight.ask) return;
  if (asksFirst() && !sure && run.fight.hand.some((card) => playable(run, card))) { sure = true; $("end").classList.add("sure"); $("end").firstChild.textContent = say("endSure"); return; }
  move("e");
});
$("pot").addEventListener("click", () => toast(say("sign.oil")));
$("draw").addEventListener("click", () => sheet("pile", [...run.fight.draw].sort(), say("pile.draw")));
$("spent").addEventListener("click", () => sheet("pile", [...run.fight.spent].sort(), say("pile.spent")));
$("menu").addEventListener("click", () => sheet("menu"));
$("keeps").addEventListener("click", () => sheet("keeps"));
$("gives").addEventListener("click", () => sheet("help"));

let hintLook = 0;
/* A line, where something is new */
function hint(told, settled_) {
  const key = run ? teller.follow(run, told, { settled: settled_ }) : "";
  const line = $("hint"); if (key) { const { say: how } = hints.find((each) => each.key === key), [word, more] = (typeof how === "function" ? how(run) : how) ?? [`hint.${key}`]; if (Array.isArray(more?.color)) more.color = say(...more.color); line.textContent = `${more?.who ? `${say(`foe.${more.who}`)}: ` : ""}${say(word, more ?? { n: blowOf() })}`; } if (key) placeHint(line); line.classList.toggle("on", !!key);
  // Foes come in and change their plans under it: it makes way for them.
  clearInterval(hintLook); if (key) hintLook = setInterval(() => { if (run?.fight?.size && !$("fight").hidden && covers(line)) placeHint(line); }, 250);
  if (key === "drag" && settled_) finger(); else $("finger").hidden = true;
  drawEnd();
}
/* The line hangs under the lantern, or beside it on a wide page, clear of the foes. Where no lantern is yet it lies under the stage. */
function placeHint(line) {
  const css = line.style;
  if (!run.fight.size) { css.top = `${box.hint}px`; css.left = css.maxWidth = ""; return; }
  place(line, overStage(true));
}
/* Where a word may stand in a fight: in the middle, or at a side where a foe reaches high; on a wide page a hint keeps beside the lantern, over the one who climbs. */
function overStage(aside = false) {
  const { w, lampX, unit, top } = stage.box, pc = document.body.classList.contains("pc"), room = lampX - 150 * unit, half = pc ? Math.min(460 * Math.max(1, unit / 1.6), room - 16) : Math.max(156, w * .44);
  const middle = { x: w / 2, most: Math.min(560 * Math.max(1, unit / 1.6), w - 20) }, left = { x: pc ? room / 2 + 6 : 8 + half / 2, most: half }, right = { x: w - left.x, most: half };
  const soft = [stage.bodies.wick, ...stage.bodies.foes].filter(Boolean).map((one) => stage.spot(one)).map((is) => ({ left: is.x - is.w * .4, right: is.x + is.w * .4, top: is.top, bottom: is.foot }));
  return { near: pc ? box.top + 6 : top + 28, from: pc ? box.top + 6 : top + 24, to: box.hint + 34, ways: pc && (aside || document.body.classList.contains("short")) ? [left, right] : [middle, left, right], soft, more: pc ? [{ left: lampX - 145 * unit, right: lampX + 145 * unit, top: 0, bottom: top }] : [] };
}
/* What is long to read would be a tall leaf at a side, before whoever stands there: on a phone it goes over the page's whole width, up to where the lantern hangs. */
function low(is) { const { w, lampX, unit, top } = stage.box; return { ...is, near: top + 4, from: box.top + 4, ways: [{ x: w / 2, most: w - 12 }], soft: !run.fight.lights.length ? is.soft : [...is.soft, { left: lampX - 145 * unit, right: lampX + 145 * unit, top: box.top, bottom: top - 24 * unit }] }; }
const blowOf = () => show.view?.fight?.foes.flatMap((foe) => foe.plan ?? []).filter((step) => step.op === "hit").reduce((sum, step) => sum + step.n * step.times, 0) ?? 0;
function finger() {
  const one = hand.cards[1] ?? hand.cards[0], foe = stage.bodies.foes.find(Boolean); if (!one || !foe) return;
  const from = one.el.getBoundingClientRect(), to = stage.spot(foe), f = $("finger"); f.hidden = false;
  const x = from.left + from.width / 2 - 23, y = from.top + from.height * .4 - 23;
  const ghost = one.el.cloneNode(true); ghost.removeAttribute("style"); ghost.className = one.el.className.replace(/\b(tucked|narrow|up-now|joins)\b/g, ""); ghost.setAttribute("aria-hidden", "true"); ghost.tabIndex = -1; f.replaceChildren(ghost);
  f.getAnimations().forEach((each) => each.cancel());
  f.animate([{ transform: `translate(${x}px,${y}px) scale(1.4)`, opacity: 0 }, { transform: `translate(${x}px,${y}px) scale(1)`, opacity: 1, offset: .18 }, { transform: `translate(${to.x - 23}px,${to.y - 23}px) scale(1)`, opacity: 1, offset: .62 }, { transform: `translate(${to.x - 23}px,${to.y - 23}px) scale(1.5)`, opacity: 0, offset: .74 }, { opacity: 0, transform: `translate(${to.x - 23}px,${to.y - 23}px) scale(1.5)` }], { duration: 2400, iterations: Infinity, delay: 300, fill: "backwards" });
}
const done = [];   // deeds done on this climb
let doneOf = ""; // and which it is
let toastTimer = 0, toastLook = 0;
let toastStays = false;
function toast(text, stays = false) {
  // What must be read isn't put away by what comes in the same moment.
  if (toastStays && $("toast").classList.contains("on")) { const now = $("toast").textContent; text = now.includes(text) ? now : `${now}\n${text}`; stays = true; }
  toastStays = stays;
  const one = $("toast"), long = !document.body.classList.contains("pc") && text.length > (/[\u1100-\ud7af\u3040-\u9fff]/.test(text) ? 34 : 70); one.textContent = text; one.classList.toggle("long", long);
  const put = () => {
    if (run?.fight && !$("fight").hidden) return place(one, long ? low(overStage()) : overStage());
    // Where cards are chosen the place of the scroll is free until one is.
    const free = document.querySelector("#panel.cards .told-of:not(:has(h3))");
    if (free) { const at = free.getBoundingClientRect(), z = one.currentCSSZoom || 1; Object.assign(one.style, { left: `${(at.left + at.width / 2) / z}px`, maxWidth: `${at.width / z}px` }); one.style.top = `${(at.top + Math.max(0, (at.height - one.offsetHeight * z) / 2)) / z}px`; return; }
    const from = box.top + 8; place(one, { near: from, from, to: innerHeight - 10, ways: [[.5, 560], [.5, innerWidth * .4], [.75, innerWidth * .46], [.25, innerWidth * .46]].map(([x, most]) => ({ x: innerWidth * x, most: Math.min(560, most, innerWidth - 24) })) });
  };
  // The page may be another one in a moment, and the foes have other plans: it makes way.
  put(); requestAnimationFrame(() => requestAnimationFrame(put)); clearInterval(toastLook); toastLook = setInterval(() => { if (covers(one)) put(); }, 200);
  one.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => { one.classList.remove("on"); toastStays = false; clearInterval(toastLook); }, 1600 + text.length * 38); }

/* What covers all for a while */
function sheet(what, of, title_) {
  const root = $("sheet"), shut = () => { root.hidden = true; root.replaceChildren(); }, paper = make("div", "paper"), close = make("button", "shut", ...sign(icon("close")).childNodes);
  close.setAttribute("aria-label", say("close")); close.addEventListener("click", shut);
  root.onclick = (event) => { if (event.target === root) shut(); };
  const link = (text, does) => { const one = make("button", "switch", make("span", "", text), sign(icon("back"), "turned")); one.lastChild.style.transform = "scaleX(-1)"; one.addEventListener("click", does); return one; };
  const toggle = (text, is, does) => { const one = make("button", "switch", make("span", "", text), sign(icon("flame"), "is")); one.setAttribute("aria-pressed", is); one.addEventListener("click", () => { const now = one.getAttribute("aria-pressed") !== "true"; one.setAttribute("aria-pressed", now); does(now); }); return one; };
  /* How loud, under what turns it on and off. Its sound is heard as it is let go. */
  const slide = (key, name) => { const one = Object.assign(make("input", "loud"), { type: "range", min: 5, max: 100, step: 5, value: settings[key] ?? 100 }), look = () => one.style.setProperty("--at", `${(one.value - 5) / 95 * 100}%`); one.setAttribute("aria-label", name); look(); one.addEventListener("input", () => { settings[key] = Number(one.value); look(); setLoud(); }); one.addEventListener("change", () => { keepSettings(); sound.press(); }); return one; };
  const parts = {
    menu: () => [make("h2", "", say("menu.title")), ...(keeper.cut ? [make("p", "is-cut", sign(icon("wick"), "cut"), say("cut"))] : []), toggle(say("sound"), !!settings.sound, setSound), slide("loud", say("sound")), toggle(say("menu.music"), !settings.quiet, (on) => { settings.quiet = !on; sound.songs(on); keepSettings(); }), slide("tunes", say("menu.music")), toggle(say("menu.sure"), asksFirst(), (on) => { settings.ask = on; keepSettings(); }), toggle(say("menu.fast"), !!settings.fast, (on) => { settings.fast = on; stage.pace(on ? 1.5 : 1); keepSettings(); }), link(say("help.title"), () => sheet("help")), link(say("book.title"), openBook),
      ...(run && run.at !== "over" ? [link(say("deck.see", { count: run.deck.length }), () => sheet("deck", run)), link(say("menu.leave"), () => { shut(); title(); }), link(say("menu.give"), () => sheet("give"))] : [link(say("records.more"), () => sheet("records"))])],
    give: () => [make("h2", "", say("menu.give")), make("p", "", say(run && lessons.includes(run.climb) ? "menu.giveLesson" : "menu.giveLine")), go_(say("menu.giveUp"), () => { shut(); busy = false; giveUp(); })],
    help: () => [make("h2", "", say("help.title")), make("p", "", say("help.lantern")), shineTable(), make("p", "", say("help.embers", { n: embers })), make("dl", "", ...["guard", "oil", "might", "wound", "dim", "thorns", "white", "shade", "charge", "smoulder", "frail", ...({ moths: ["moths"], glass: ["glass"], tolls: ["tolls"] }[tower.heroes[run?.hero ?? picked.hero]?.rule] ?? [])].flatMap((key) => [make("dt", "", sign(icon({ guard: "shield", oil: "drop", might: "fist", white: "flame", charge: "jaws", moths: "moth", glass: "pane", tolls: "bell" }[key] ?? key), { guard: "c-s", oil: "c-a", white: "c-p", shade: "c-k", charge: "c-a", wound: "c-r", might: "c-r", smoulder: "c-a", moths: "c-m", glass: "c-g", tolls: "c-b", frail: "c-s" }[key] ?? "")), make("dd", "", say(`sign.${key}`))]))],
    deck: () => [make("h2", "", say("deck.title", { count: of.deck.length })), toldLine(), screens.deckGrid(of, { chose: (card) => { paper.querySelector(".told-of").replaceChildren(make("h3", "", cardName(card)), make("span", "", cardText(card))); } })],
    pile: () => [make("h2", "", `${title_} · ${of.length}`), toldLine(), screens.deckGrid({ deck: of }, { chose: (card) => paper.querySelector(".told-of").replaceChildren(make("h3", "", cardName(card)), make("span", "", cardText(card))) })],
    keeps: () => [make("h2", "", say("keeps")), ...run.keeps.map((keep) => { const pic = dress(make("i"), `keep-${keep}`); return make("div", "keep-row", pic, make("span", "", make("b", "", keepName(keep)), make("small", "", keepText(keep)))); }), ...run.twists.map((twist) => make("div", "keep-row", dress(make("i"), twistArt[twist]), make("span", "", make("b", "", say(`twist.${twist}.name`)), make("small", "", twistText(twist)))))],
    vial: () => { const which = run.vials[of], pour = go_(say("vial.pour"), () => { shut(); move(`d${of}`); }); return [make("h2", "", vialName(which)), dress(make("i", "vial-big"), `vial-${which}`), make("p", "", vialText(which)), pour]; },
    ask: () => {
      const { ask } = run.fight, foot = make("div", "bar-foot"); let chosen = -1; const does = go_(say("ask.do"), () => { if (chosen >= 0) { shut(); move(`h${chosen}`); } }); does.disabled = true; foot.append(does);
      return [make("h2", "", say(`ask.${ask.op === "pick" ? ask.to : ask.op}`, { count: ask.n })), toldLine(), screens.deckGrid({ deck: run.fight[ask.from] }, { takes: (i) => askable(run, i), chose: (card, i) => { chosen = i; does.disabled = false; paper.querySelector(".told-of").replaceChildren(make("h3", "", cardName(card)), make("span", "", cardText(card, hand.has))); } }), foot];
    },
    own: () => {
      const keepOwn = () => { settings.own = own; keepSettings(); }, chips = (list, key, name) => make("div", "chips", ...list.map((each) => { const one = make("button", "", name(each)), is = () => { const on = key === "twists" ? own.twists.includes(each) : own[key] === each; one.setAttribute("aria-pressed", on); }; is(); one.addEventListener("click", () => { if (key === "twists") own.twists = own.twists.includes(each) ? own.twists.filter((other) => other !== each) : [...own.twists, each]; else own[key] = each; sound.press(); for (const other of one.parentNode.children) other.dispatchEvent(new Event("look")); keepOwn(); }); one.addEventListener("look", is); return one; }));
      const said = make("p", "said"), range = Object.assign(make("input", ""), { type: "range", min: 0, max: tower.nights.length - 1, value: own.night }), number = make("b", ""), step = (by) => { const one = make("button", "step", by < 0 ? "−" : "+"); one.addEventListener("click", () => { own.night = Math.max(0, Math.min(tower.nights.length - 1, own.night + by)); range.value = own.night; sound.press(); tell(); keepOwn(); }); return one; }, less = step(-1), more = step(1);
      const tell = () => { number.textContent = nightName(own.night); said.textContent = nightText(own.night); less.disabled = own.night === 0; more.disabled = own.night >= tower.nights.length - 1; less.setAttribute("aria-label", say("night.less")); more.setAttribute("aria-label", say("night.more")); range.style.setProperty("--at", `${own.night / (tower.nights.length - 1) * 100}%`); };
      range.setAttribute("aria-label", say("night.pick")); range.addEventListener("input", () => { own.night = Number(range.value); tell(); keepOwn(); }); tell();
      const seed = Object.assign(make("input", ""), { type: "text", inputMode: "numeric", maxLength: 10, value: own.seed, placeholder: say("own.any") }); seed.setAttribute("aria-label", say("own.seed"));
      seed.addEventListener("input", () => { seed.value = seed.value.replace(/\D/g, ""); own.seed = seed.value === "" ? "" : String(Math.min(4294967295, Number(seed.value))); keepOwn(); });
      const twists = make("div", "", ...Object.keys(tower.twists).map((twist) => { const one = toggle("", own.twists.includes(twist), (on) => { own.twists = Object.keys(tower.twists).filter((each) => each === twist ? on : own.twists.includes(each)); keepOwn(); }); one.classList.add("choice"); one.prepend(dress(make("i", "pic"), twistArt[twist])); one.children[1].append(make("b", "", say(`twist.${twist}.name`)), make("small", "", twistText(twist))); return one; })); twists.className = "choices"; const fit = () => [...twists.children].forEach((one, i) => { one.hidden = !twistsFor(own.climb).includes(Object.keys(tower.twists)[i]); }); fit();
      const whose = chips(heroes(), "hero", (hero) => say(`hero.${hero}.name`)), far = chips(["tower", "full"], "climb", (climb) => say(`climb.${climb}`)); whose.className = "faces"; far.className = "far"; far.addEventListener("click", fit);
      [...whose.children].forEach((one, i) => { one.className = "face"; one.prepend(dress(make("i"), `face-${heroes()[i]}`)); });
      return [make("h2", "", say("own.title")), make("p", "", say("own.line")), whose, far, make("div", "night-row", less, number, more), range, said, twists, make("label", "seed", make("span", "", say("own.seed")), seed), make("div", "bar-foot", go_(say("title.climb"), () => { shut(); start("own", "", true); }))];
    },
    records: () => { const is = keeper.standing?.records; if (!is) return [make("h2", "", say("records.more")), make("p", "", say("cut"))]; const wipe = link(say("records.clear"), () => { if (wipe.dataset.sure) { ask("clear", {}); shut(); return; } wipe.dataset.sure = 1; wipe.firstChild.textContent = say("records.clearSure"); });
      return [make("h2", "", say("records.more")), screens.stats(keeper.standing), toggle(say("records.nameless"), is.nameless, (out) => ask("name", { out }).then((kept) => { if (!kept && !root.hidden) sheet("records"); })), wipe]; },
  };
  parts.book = () => pagesOf({ say, book: of, heroes: heroes(), tab: title_, again: (way) => { Object.assign(own, way); settings.own = own; keepSettings(); sheet("own"); } });
  const toldLine = () => make("div", "told-of", say("deck.line"));
  if (what === "ask") root.onclick = null;
  // Only what is written rolls: the frame stays, and so does the button at its foot.
  const all = parts[what](), foot = all.filter((el) => el?.classList?.contains("bar-foot")), named = all[0]?.localName === "h2" ? [all[0], ...all.filter((el) => el?.classList?.contains("tabs"))] : [], roll = make("div", "roll", ...all.filter((el) => el && !foot.includes(el) && !named.includes(el)));
  paper.classList.toggle("book", what === "book");
  paper.append(...(what === "ask" ? [] : [close]), ...named, roll, ...foot); root.replaceChildren(paper); root.hidden = false; paper.tabIndex = -1; paper.focus({ preventScroll: true });
}
async function openBook() { try { sheet("book", await keeper.read("book")); } catch { toast(say("cut")); } }
const go_ = (text, does) => { const one = make("button", "go", text); one.style.alignSelf = "center"; one.addEventListener("click", does); return one; };
function shineTable() {
  const shine = shineOf(run ?? { hero: picked.hero }), table = make("table", "shines"), row = (tag, cells) => make("tr", "", ...cells.map((each) => { const one = make(tag, ""); one.append(each); return one; }));
  const mark = (name, c) => sign(icon(name), `c-${c}`);
  // Whose light it is: each who climbs burns otherwise.
  const picture_ = (name) => { const one = dress(make("i", "whose"), name); one.title = say(`hero.${run?.hero ?? picked.hero}.name`); return one; };
  table.append(row("th", [picture_(`face-${run?.hero ?? picked.hero}`), "1", "2", "3", "4", "5"]), row("td", [mark("blades", "r"), ...shine.r.slice(1, 6).map(String)]), row("td", [mark("shield", "s"), ...shine.s.slice(1, 6).map(String)]), row("td", [mark("card", "a"), ...shine.a.slice(1, 6).map((n, i) => { const cell = make("span", "both", String(n)); if (i > 0) cell.append(sign(`${icon("drop", "c-a")}${i > 2 ? 2 : 1}`)); return cell; })]));
  return table;
}
const ask = (action, input) => keeper.ask(action, input).then(() => { if (at === "title" || action === "clear") title(); return true; }).catch(() => toast(say("cut")));
/* The ear hears by steps that grow: half way is a quarter as strong. */
const setLoud = () => sound.loud(((settings.loud ?? 100) / 100) ** 2, ((settings.tunes ?? 100) / 100) ** 2);
function setSound(on) { sound.set(on); settings.sound = on; keepSettings(); }
const keepSettings = () => void remember("settings", settings).catch(() => undefined);
function giveUp() { const one = run; if (!one) return; show.set({ ...one, fight: null }); if (move("x") && run) arrive(); }

/* Beginning, going on, and the title */
const rebuilt = (play) => { const one = newRun(play.seed, { climb: play.climb, hero: play.hero || "wick", night: play.night, twists: play.twists ? play.twists.split(",") : play.twist ? [play.twist] : [], pick: play.free }); for (const each of play.moves) if (!act(one, each)) return null; one.ticket = play.ticket; return one; };
function goOn(which) { const play = keeper.plays[which], one = rebuilt(play); if (!one) return false; if (doneOf !== play.ticket) { doneOf = play.ticket; done.length = 0; } slot = which; run = one; if (one.at === "over") { keeper.plays[which] = null; run = null; return false; } if (settings.last !== which) { settings.last = which; keepSettings(); } lastBlow = brightest = null; busy = entering = false; hud.clear(); arrive(); return true; }
function begin(which, climb = "full") {
  slot = which; screens.hide();
  if (which === "day") {
    const { day } = keeper.standing; if (keeper.cut) { toast(say("cut")); return; }
    keeper.begin("day", { ticket: `day-${day.day}`, seed: day.seed, climb: day.climb ?? "full", hero: day.hero ?? "wick", night: day.night ?? 0, twist: "", twists: (day.twists ?? []).join(","), free: false, day: day.day });
  } else {
    const ticket = keeper.tickets[0]; if (!ticket) { title(); toast(say("cut")); return; }
    const whole = climb === "full" || climb === "tower";
    if (which === "own") keeper.begin("own", { ticket: ticket.ticket, seed: own.seed === "" ? ticket.seed : Number(own.seed), climb: own.climb, hero: own.hero, night: own.night, twist: "", twists: own.twists.filter((twist) => twistsFor(own.climb).includes(twist)).join(","), free: false, day: "" });
    else keeper.begin("run", { ticket: ticket.ticket, seed: ticket.seed, climb, hero: whole ? picked.hero : "wick", night: whole ? picked.night : 0, twist: "", twists: "", free: whole, day: "" });
  }
  goOn(which);
}
let diving = false, dived = false;
/* What is begun needs a ticket. Where few are left and the server is there, more are asked for. */
async function ticketed() {
  if (keeper.tickets.length > 1 || keeper.cut) return true;
  diving = true; await keeper.again(); diving = false;
  return !keeper.stopped;
}
async function start(which, climb, anew = false) {
  if (keeper.stopped || diving) return; sound.press(); screens.fold();
  if (which !== "day" && !(await ticketed())) return;
  // What can't be begun without the server is told at the door, and not behind it.
  if ((anew || !keeper.plays[which]) && (which === "day" ? keeper.cut : !keeper.tickets[0])) { toast(say("cut")); keeper.retry(); return; }
  // Midnight has gone by, or nobody has asked for this day yet: the day's tower is another one now.
  if (which === "day" && !keeper.plays.day && (keeper.standing.day.day !== today() || !keeper.standing.day.climb)) { diving = true; const there = await keeper.again(); diving = false; if (!there) { toast(say("cut")); return; } if (at !== "title" || keeper.plays.day || keeper.standing.day.done || !keeper.standing.day.climb) { if (at === "title") title(); return; } }
  // The deck the last tower was won with: one of it comes along, also where it was won before this screen was opened.
  const before = tower.climbs[keeper.plays[which]?.climb ?? climb]?.bring; if (which === "run" && before && !screens.carries() && !keeper.cut) { diving = true; const kept = await keeper.read("book").catch(() => null); diving = false; screens.carry(kept?.past.find((each) => each.won && each.climb === before)?.deck ?? []); if (at !== "title") return; }
  // In by the door: the first time slowly, after that at once.
  diving = true; const time = stage.dive(dived ? .34 : .75); dived = true;
  if (time > 0) { $("title").classList.add("gone"); await new Promise((done) => stage.later(time, done)); }
  diving = false; $("title").classList.remove("gone"); if (at !== "title") return;
  if (time > 0) { document.body.classList.add("veiled"); stage.later(time * .4 + .15, () => document.body.classList.remove("veiled")); }
  stage.surface(); $("top").classList.add("late"); setTimeout(() => $("top").classList.remove("late"), 1400);
  if (keeper.plays[which] && !anew) { if (goOn(which)) return; if (which !== "own") { title(); return; } }
  begin(which, climb);
}
/* What was begun by rules that are gone can't be gone on with: it ends as it stood, before it is offered. */
function endLost(which) { keeper.move(which, "x", true); toast(say("cannot"), true); }
function title() {
  if (!toastStays) $("toast").classList.remove("on");
  if (at !== "title") { choosing = false; stage.wipe(); } at = "title"; run = null;
  const plays = { ...keeper.plays };
  for (const which of ["run", "day", "own"]) if (plays[which]) { const one = rebuilt(plays[which]); if (!one && which !== "own" && !keeper.stopped) endLost(which); plays[which] = one && one.at !== "over" ? { ...plays[which], view: { floor: Math.max(1, one.floor), all: topOf(one), hp: one.hp } } : null; } busy = entering = false; clearTimeout(timer); show.leave();
  screens.hide(); $("fight").hidden = true; $("top").hidden = true; hud.clear(); hand.clear(); vial = -1; markVial(); strip(); document.body.classList.remove("in-fight");
  stage.foes([]); stage.stand(null); stage.lantern.there = 0; stage.empty(); Object.assign(stage.room, { dangerTo: 0, danger: 0, hue: [1, 1, 1] }); stage.tween(stage.room, { gone: 0 }, .01);
  document.body.classList.remove("fallen"); // who left while the light went out finds the next climb as it is
  // Who stands there is waited for a moment, rather than that another is seen first.
  if (stage.has(coverWant()) || stage.room.art) cover(); else setTimeout(() => { if (at === "title" && !stage.room.art) cover(); }, 2500);
  standThere(); stage.tween(stage.room, { dusk: 0 }, .3); sound.mood(false, false); sound.music("title");
  // The day's that ended while the server couldn't be reached is done all the same.
  let { standing } = keeper; const did = standing && !standing.day.done && keeper.ended.find((each) => each.ticket === `day-${standing.day.day}`);
  if (did) { const one = rebuilt(did); standing = { ...standing, day: { ...standing.day, done: true, score: one ? score(one) : 0 } }; }
  if (standing) screens.title({ standing, plays, first: firstOf(plays), picked, setPicked: (more) => { Object.assign(picked, more); for (const key of ["hero", "night"]) if (key in more) own[key] = more[key]; settings.own = own; settings.picked = picked; keepSettings(); if (more.hero) { choosing = true; standThere(); } }, start, sheet, skip() { keeper.tell(["*", ...known]); for (const key of known) met.add(key); if (keeper.standing) keeper.standing.learned = 4; begin("run", "full"); toast(say("title.skipped")); } });
}

const keeper = openKeeper({ slots: ["run", "day", "own"], anew: ["own"], fields: ["ticket", "seed", "climb", "hero", "night", "twist", "twists", "free", "day"], heard(news) {
  if (news.cut !== undefined) { document.body.classList.toggle("alone", news.cut); $("menu").setAttribute("aria-label", news.cut ? `${say("menu.title")}. ${say("cut")}` : say("menu.title")); }
  if (news.standing) for (const key of news.standing.met ?? []) met.add(key);
  // Who has climbed often needs no first words, though nothing says they were told.
  if (news.standing?.learned >= 4 && news.standing.records?.runs >= 4) for (const key of [...known, "lantern", "join"]) met.add(key);
  if (news.deeds) { done.push(...news.deeds); if (screens.shown) screens.deeds(done); }
  if (news.lost > 0) toast(news.refused && news.refused !== "other" ? say("cannot") : say("lost", { count: news.lost }), true);
  if (news.changed) toast(news.changed.map(({ slot, climb, score, again }) => { const name = slot === "day" ? say("day.title") : slot === "own" ? say("own.title") : lessons.includes(climb) ? "" : say(`climb.${climb}`); return `${name && `${name}: `}${say(again ? "changedDay" : "changed", { score })}`; }).join("\n"), true);
  if (news.elsewhere) { const root = $("sheet"); root.onclick = null; root.replaceChildren(make("div", "paper", make("h2", "", say("elsewhere.title")), make("div", "roll", make("p", "", say("elsewhere.line")), go_(say("elsewhere.here"), async () => { const on = at === "run", which = slot; root.hidden = true; root.replaceChildren(); await keeper.again(); if (!on || !keeper.plays[which] || !goOn(which)) { title(); if (on && !keeper.plays[which]) toast(say("cannot"), true); } })))); root.hidden = false; }
  if ((news.plays && at === "run" && run && !same()) || (news.refused && at === "run")) title();
  else if (news.standing && at === "title" && $("sheet").hidden) title();
} });
/* The first screen left open past midnight shows the new day. */
let dayHere = today();
setInterval(() => { if (dayHere === today() || at !== "title" || document.hidden || keeper.cut || keeper.stopped || !$("sheet").hidden) return; dayHere = today(); void keeper.refresh(); }, 20000);
/* Whether what is played here is what the keeper has. */
const same = () => { const play = keeper.plays[slot]; return play && play.ticket === run.ticket && play.moves.length === run.moves; };

function theme(is) { pale = is === "light"; document.documentElement.dataset.theme = pale ? "light" : "dark"; stage.tween(stage.room, { pale: pale ? 1 : 0 }, .01); if (run && !placed()) backdrop(); }
const dark = matchMedia("(prefers-color-scheme: dark)");
theme(dark.matches ? "dark" : "light");
context.then((is) => { if (is.theme) theme(is.theme); });
addEventListener("message", (event) => { if (event.source === parent && event.data?.leafen === "context" && event.data.theme) theme(event.data.theme); });
// What lies under a sheet can't be reached while it is open.
new MutationObserver(() => { for (const id of ["top", "title", "panel", "fight"]) $(id).inert = !$("sheet").hidden; }).observe($("sheet"), { attributes: true, attributeFilter: ["hidden"] });
dark.addEventListener("change", () => theme(dark.matches ? "dark" : "light"));
new ResizeObserver(() => lay()).observe(document.documentElement);
keepFit($("panel"), $("sheet"), $("title"));
addEventListener("resize", () => { lay(); stage.settled(); turned(); strip(); });

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const { key } = event, low = key.toLowerCase();
  if (key === "Escape") { if (run?.fight?.ask && run.fight.ask.from !== "hand" && !$("sheet").hidden) return; if (!$("sheet").hidden && !keeper.stopped) $("sheet").replaceChildren(), $("sheet").hidden = true; else { hand.lift(null); vial = -1; markVial(); strip(); } return; }
  if (!free()) return;
  if (/^[1-9]$/.test(key)) { hand.lift(Number(key) - 1); event.preventDefault(); } else if (low === "e") $("end").click(); else if ("qwrty".includes(low)) { const which = "qwrty".indexOf(low); if (run.vials[which]) chooseVial(which); } else if (low === "d") $("draw").click();
  else if (key === "ArrowLeft" || key === "ArrowRight") {
    if (!aiming()) return; const up = run.fight.foes.flatMap((foe, i) => foe.hp > 0 ? [i] : []); aimAt = up[(up.indexOf(aimAt) + (key === "ArrowRight" ? 1 : up.length - 1) + up.length) % up.length]; hud.light(aimAt); event.preventDefault();
  } else if (key === "Enter" && document.activeElement === document.body) { if (!run.fight.ask && aiming()) { const to = run.fight.foes[aimAt]?.hp > 0 ? aimAt : only(); if (to >= 0) choose(to); hud.light(-1); } else if (hand.up) hand.play(-1); }
});
let aimAt = -1;

lay();
fetchAll(["title", "title-wide", "card-slash", "card-slash-2", "card-slash-3", "card-ward", "frame-red-tall", "frame-blue-tall", "wick"]);
const kept = await recall("settings").catch(() => undefined);
if (kept) { settings = { ...settings, ...kept }; Object.assign(picked, settings.picked ?? { night: settings.night ?? 0 }); Object.assign(own, settings.own); if (!tower.climbs[picked.climb]) picked.climb = "full"; picked.night = Math.min(picked.night, tower.nights.length - 1); }
sound.songs(!settings.quiet); setLoud(); stage.pace(settings.fast ? 1.5 : 1);
// Sounds are on from the first press on, unless they were turned off; and that press may be the one that turns them off.
const firstPress = (event) => { if (event.target?.closest?.(".corner .bell")) return; for (const each of ["pointerup", "keydown"]) removeEventListener(each, firstPress, true); if (settings.sound) sound.set(true); };
for (const each of ["pointerup", "keydown"]) addEventListener(each, firstPress, true);
// Who has been here before is met by whoever they climb with, which is known in a moment.
if (!settings.last && !settings.picked) stage.go(innerWidth > innerHeight * .8 ? "title-wide" : "title", { only: true, level: 1, time: .01 });
await keeper.start();
if (!keeper.standing) { $("title").hidden = false; $("title").replaceChildren(make("div", "cover", screens.nameOn(say("name")), make("div", "gap"), make("p", "where", say("cut")))); }
title();
// The rest comes while the first screen is looked at.
const tall = innerWidth < innerHeight ? "-tall" : "";
const soon = ["wick-strike", "wick-swing", "wick-wind", "wick-guard", "wick-hurt", "wick-mid", "wick-rise", "wick-cast", "wick-take", "wick-weary", "wick-brace", "wick-lean", "wick-look", "wick-hat", "wick-shield", "wick-parry", "wick-slide", "wick-plunge", "wick-gust1", "wick-gust2", "wick-ease", "wick-lookup", "wick-peer", "wick-strap", "rays-1", "rays-2", "wall-1", "wall-2", "wall-3", ...[1, 2, 3, 4].flatMap((n) => [`shard-${n}`, `rock-${n}`]), "feather-1", "feather-2", "splinter-1", "splinter-2", "wisp-1", "wisp-2", "wisp-3", `stage-low${tall}`, `stage-low${tall}-pale`, "fore-low-left", "fore-low-right", "stroke-1", "stroke-2", "stroke-3", "ring-1", "ring-2", "smoke-1", "smoke-2", ...[1, 2, 3, 4, 5, 7, 8].map((n) => `fire-${n}`), "lantern-roof", "lantern-base", "lantern-cup", "lantern-side", "chain", "part-vines", "part-rail", "gnawer", "gnawer-strike", "gnawer-sleep", "gnawer-hurt", "mirejaw", "mirejaw-breath", "mirejaw-strike", "mirejaw-hurt"];
await fetchAll(soon.filter((name) => !name.includes("stage") || name.endsWith("-pale") === pale));
if ((keeper.standing?.learned ?? 0) >= 4) { const side = innerWidth > innerHeight * .8 ? ["-wide", ""] : ["", "-wide"]; await fetchAll([`choose-${whoStands()}${side[1]}`]); for (const each of side) await fetchAll(Object.keys(tower.heroes).map((hero) => `choose-${hero}${each}`)); }
await fetchAll([`stage-low${tall}-lit`, tall ? "lost" : "lost-wide"]);
await fetchAll(["raven-sit", "raven-look", "raven-up", "raven-low", ...["mid", "top"].flatMap((name) => [`stage-${name}${tall}${pale ? "-pale" : ""}`, `stage-${name}${tall}-lit`, `fore-${name}-left`, `fore-${name}-right`])]);
for (const kind of ["shellback", "ragwing", "briar", "veil", "coil", "antlered", "nighteater", "nightbrood", "nightveil"]) await fetchAll([kind, `${kind}-strike`, `${kind}-hurt`]);
for (const kind of ["nighteater", "nightbrood", "nightveil"]) await fetchAll([`${kind}-half`, `${kind}-half-breath`, `${kind}-half-strike`, `${kind}-half-roar`, `${kind}-half-down`]);
await fetchAll(["antlered-land", "antlered-down", "antlered-left", "antlered-knee", "antlered-touch", "antlered-lie2", "briar-hurt2", ...["nighteater", "nightbrood", "nightveil"].flatMap((kind) => [`${kind}-crack1`, `${kind}-crack2`, `${kind}-swell`]), "coil-down", "coil-left", "crack-1", "nighteater-gape", "nighteater-lunge", "nighteater-snap", "antlered-back", "antlered-sink", "veil-back", "nighteater-shed", "nighteater-stomp", "nightbrood-shed", "nightveil-shed"]);
// And what is drawn by the page itself, so that nothing is missing once the line is cut.
const drawn = [...Object.keys(cards).map((name) => `card-${name}`), "card-back", "frame-gold-tall", "part-plank", ...["fight", "elite", "event", "shop", "chest", "rest", "nighteater", "nightbrood", "nightveil"].map((name) => `sign-${name}`), "map", ...["shop", "rest", "chest", ...new Set(Object.entries(tower.events).map(([name, is]) => is.art ?? name))].map((name) => `place-${name}-tall`), "map-sky", ...["heal", "polish", "bank", "cut", "copy", "meal", "blood", "years", "walk", "vials"].map((name) => `act-${name}`), ...Object.keys(tower.keeps).map((name) => `keep-${name}`), ...Object.keys(tower.vials).map((name) => `vial-${name}`)];
const pictures = [];
for (const name of filesOf(drawn)) pictures.push(await bring(name));
await fetchAll(["won"]);
// Last, what is seen when the page is turned.
const other = tall ? "" : "-tall";
for (const name of [...["low", "mid", "top", ...Object.values(acts)].map((name) => `stage-${name}${other}${pale ? "-pale" : ""}`), ...["", ...Object.keys(tower.heroes).map((hero) => `-${hero}`)].map((hero) => `lost${hero}${tall ? "-wide" : ""}`)].filter(painted)) pictures.push(await bring(name));
