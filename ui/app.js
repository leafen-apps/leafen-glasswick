// Glasswick's screen. The rules (rules/) are played here at once; the stage
// (stage/) and show.js show what came of a move; shared/keep.js sends it on.
import { cardName, cardText, speak } from "./cards.js";
import { $, make, press, sign } from "./dom.js";
import { openHand } from "./hand.js";
import { hints, known, openHints } from "./hints.js";
import { openHud, takeView } from "./hud.js";
import { icon } from "./icons.js";
import { context, recall, remember, words } from "./leafen.js";
import { act, aimed, aimsVial, bossOf, can, cards, face, floorsOf, gives, longOf, newRun, tower, version } from "./rules/rules.js";
import { openScreens } from "./screens.js";
import { openShow } from "./show.js";
import { openSound } from "./sound.js";
import { openKeeper } from "./shared/keep.js";
import { at as pictureAt, dress, fetchAll, filesOf } from "./stage/art.js";
import { openStage } from "./stage/stage.js";

const say = await words();
speak(say);
for (const [id, key] of [["menu", "menu.title"], ["pot", "pot"], ["draw", "pile.draw"], ["spent", "pile.spent"]]) $(id).setAttribute("aria-label", say(key));
document.title = say("name");
$("menu").innerHTML = icon("menu"); $("cut").innerHTML = icon("wick"); $("cut").title = say("cut");
$("end").firstChild.textContent = say("end");

const stage = openStage($("stage")), sound = openSound();
let run = null, slot = "run", night = 0, settings = { sure: true, sound: false }, vial = -1, sure = false, lastBlow = null, brightest = null, busy = false, timer = 0, at = "title", entering = false, pale = false, lifted = null, box = { top: 48 };
const met = new Set();

/* How the page is laid out: what is above and below has its size, and the stage takes the rest. */
function lay() {
  const w = innerWidth, style = getComputedStyle(document.documentElement), probe = make("div"); probe.style.cssText = "position:fixed;visibility:hidden;padding:var(--safe-t) 0 var(--safe-b)"; document.body.append(probe);
  const made = getComputedStyle(probe), safeT = parseFloat(made.paddingTop) || 0, safeB = parseFloat(made.paddingBottom) || 0; probe.remove(); void style;
  const h = innerHeight, high = h - safeT - safeB, pc = w > h && w >= 560 || w >= 1100, short = pc && high < 640, small = !pc && high < 720;
  const s = pc ? Math.min(1.35, Math.max(.52, high / 800)) : Math.max(1, Math.min(1.55, w / 420, high / 844)); // on a tablet held upright, all of the phone's is larger
  const top = pc ? Math.max(44, 56 * s) : small ? 44 : 48, lamp = pc ? 112 * s : small ? 74 : 92 * s, gives_ = pc ? 28 * s : small ? 20 : 24 * s, controls = pc ? Math.max(48, 60 * s) : small ? 52 : 58;
  const card = pc ? 138 * s : small ? 90 : high >= 780 ? 110 * s : 104, handHigh = card * 1.5, learning = run && run.climb !== "full" && !pc ? 40 : 0;
  const controlsTop = safeT + high - (pc ? handHigh - 14 * s : handHigh - 6 + 14) - (pc ? controls * .55 : controls);
  const stageTop = safeT + top + lamp + gives_, foot = controlsTop - (pc ? 52 * s : 44) - learning, body = foot - (pc ? safeT + top + 40 * s : stageTop + 34); // on a wide page the foes stand beside the lantern, not under it
  const bare = !pc && run?.fight && !run.fight.size ? 1.16 : 1; // where no lantern hangs yet, they stand larger
  const u = bare * Math.max(84, Math.min((pc ? 285 : 212) * s, body / 1.56)), k = Math.max(.62, Math.min(1.35, u / 185));
  const wide = pc ? Math.min(w, high * 1.78) : w, left = (w - wide) / 2, slots = run?.fight?.size || 4, unit = lamp / 92, gap = pc ? 62 * s : (small ? 46 : 56 * s) * (slots > 4 && w < 380 ? .9 : 1);
  box = { top: safeT + top, w, h, hint: learning ? controlsTop - 39 : controlsTop - (pc ? 34 : 38) };
  document.body.classList.toggle("pc", pc); document.body.classList.toggle("short", short);
  const root = document.documentElement.style;
  for (const [name, value] of Object.entries({ "--top-h": `${top}px`, "--gives-t": `${safeT + top + lamp - 3}px`, "--controls-t": `${controlsTop}px`, "--strip-t": `${controlsTop - 6}px`, "--hint-t": `${learning ? controlsTop - 39 : controlsTop - (pc ? 34 : 38)}px` })) root.setProperty(name, value);
  root.setProperty("--k-size", String(Math.max(.82, k)));
  stage.lay({ w, h, foot, end: foot + (pc ? 130 * s : 96), u, k, wickX: pc ? left + wide * .25 : Math.max(w * .205, u * .47), from: left + wide * (pc ? .42 : .395), to: left + wide * (pc ? .93 : .985), lampX: w / 2, lampY: safeT + top + 9 * unit, unit, gap, top: safeT + top + lamp });
  hand.lay({ w, card, high: handHigh, pc, left: pc ? Math.max(252 * s, w / 2 - 420 * s) : 0, wide: pc ? Math.min(w - 470 * s, 840 * s) : w });
  hud.follow();
}

const hud = openHud({ $, stage, say, tell(what, which) {
  if (what === "vial") return chooseVial(which);
  if (what === "sign") return toast(say(`sign.${which}`));
  if (what === "plan") {
    if (aiming()) { choose(which); return; }
    const plan = show.view.fight?.foes[which]?.plan ?? [];
    toast(plan.length ? plan.map(({ op, n, times }) => say(op === "hit" && times > 1 ? "plan.hits" : `plan.${op}`, { n, times, count: n })).join(" ") : say("plan.none"));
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
const aiming = () => (hand.up && aimed(hand.up.card)) || (vial >= 0 && aimsVial(run.vials[vial]));

const hand = openHand($("hand"), {
  free: open, only, keep: () => false,
  lift(up) { lifted = up; if (up) early = null; $("finger").hidden = true; if (up) { sound.lift(); vial = -1; markVial(); calmEnd(); } strip(); foretell(); },
  look() { /* the lifted card's words are in the strip already */ },
  arm(on) { if (on) sound.arm(); stage.wake(); },
  aim(x, y, card) { if (!aimed(card)) return -1; return under(x, y, true); },
  over: (index) => hud.light(index),
  poor() { $("pot").classList.remove("shake"); void $("pot").offsetWidth; $("pot").classList.add("shake"); },
  play: (index, target) => { if (!free()) { early = { card: hand.cards[index], target, at: performance.now() }; return false; } const card = run.fight.hand[index]; return move(`p${index}${aimed(card) ? `.${target}` : ""}`); },
});
const show = openShow({ stage, hud, hand, sound, $, on: {
  ahead, big: () => { if (navigator.userActivation?.hasBeenActive && settings.sound) navigator.vibrate?.(30); }, rekindled: () => toast(say("rekindled")), settled,
  isCharge: (kind, name) => tower.foes[kind]?.moves[name]?.[0]?.[0] === "charge",
} });
const screens = openScreens({ $, say, move, sound, app: { title, deck: (of) => sheet("deck", of), sound: setSound, get box() { return box; } } });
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
  // The lifted card's upper part stands over the stage; a press there is the card's own.
  if (vial >= 0) { vial = -1; markVial(); strip(); }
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
  const after = (hp, guard, foes) => ({ hp: Math.max(0, hp - Math.max(0, blows(foes) - guard)) });
  const what = hand.up ? { card: hand.up } : null;
  if (!what || face(what.card.card).cost > f.oil) return show.waiting > 0 ? null : { me: after(run.hp, f.guard, now.foes), guard: f.guard };
  const target = !aimed(what.card.card) ? "" : only() >= 0 ? `.${only()}` : "";
  const several = aimed(what.card.card) && only() < 0;
  const tries = several ? f.foes.map((foe, i) => foe.hp > 0 ? `.${i}` : null) : [target];
  let foes = now.foes.map((foe) => ({ hp: foe.hp })), rest = null, shone = null;
  for (const to of tries) {
    if (to === null) continue;
    const copy = structuredClone(run), told = act(copy, `p${what.card.index}${to}`);
    if (!told) continue;
    const view = takeView(copy).fight, whom = several ? Number(to.slice(1)) : -1;
    shone ??= told.find((each) => each.t === "shine");
    if (view) { view.foes.forEach((foe, i) => { if (foes[i] && (!several || i === whom || shone)) foes[i] = { hp: Math.min(foes[i].hp, foe.hp) }; }); rest ??= { hp: copy.hp, guard: view.guard, foes: view.foes, lights: view.lights }; } else if (several) foes[whom] = { hp: 0 }; else foes = foes.map(() => ({ hp: 0 }));
  }
  const lights = shone ? shone.lights.map((light) => light.c) : rest?.lights;
  return { foes, guard: rest?.guard ?? f.guard, me: rest ? after(rest.hp, rest.guard, rest.foes) : { hp: run.hp }, lights: lights && lights.length ? lights : undefined, shines: !!shone };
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
  const box_ = $("strip"), up = hand.up, pc = document.body.classList.contains("pc");
  const on = vial >= 0 || (up && !pc);
  box_.hidden = !on; $("controls").classList.toggle("under", !!on);
  if (!on) return;
  if (vial >= 0) {
    const which = run.vials[vial], one = make("button", "go", say("vial.drink")); Object.assign(one.style, { minWidth: "110px", minHeight: "46px", fontSize: "17px", padding: "4px 18px", pointerEvents: "auto" });
    one.addEventListener("click", () => { const i = vial; vial = -1; markVial(); strip(); move(`q${i}`); });
    box_.replaceChildren(make("div", "", make("h3", "", say(`vial.${which}`)), say(aimsVial(which) && only() < 0 ? "vial.aim" : `vial.${which}Text`)), ...(aimsVial(which) ? only() < 0 ? [] : [press(one.cloneNode(true), () => choose(only()))] : [one]));
    box_.style.justifyContent = "space-between"; box_.classList.remove("bad");
    return;
  }
  const { cost } = face(up.card); box_.style.justifyContent = "";
  box_.classList.toggle("bad", cost > run.fight.oil);
  const learning = run.climb === "first" && !aimed(up.card), words_ = make("div", "", make("h3", "", cardName(up.card)), learning ? `${cardText(up.card, hand.has)} ${say("press")}` : cardText(up.card, hand.has));
  box_.replaceChildren(...(hud.seen.oil ? [sign(`${icon("drop")}<b>${cost}</b>`, "need")] : []), words_);
}
function chooseVial(i) { if (!free()) return; hand.lift(null); vial = vial === i ? -1 : i; markVial(); strip(); if (vial >= 0) sound.lift(); }
const markVial = () => [...$("vials").children].forEach((one, i) => one.classList.toggle("lit", i === vial));

/* Moves */
function move(what) {
  if (keeper.stopped || !run || busy) return false;
  if (slot === "day" && keeper.ahead("day") >= 3) { toast(say("waiting")); return false; }
  if (!can(run, what)) return false;
  const fighting = !!run.fight, taken = what[0] === "p" ? hand.take(Number(what.slice(1).split(".")[0])) : null;
  if (what === "e") calmEnd();
  clearTimeout(timer);
  const told = act(run, what);
  if (run.at === "over") bestBefore = keeper.standing?.records.best ?? 0; // the server's answer will have this climb in it
  keeper.move(slot, what, run.at === "over");
  remembers(told);
  $("finger").hidden = true; stage.lantern.ghosts = [];
  if (fighting) {
    const cut = told.findIndex((each) => each.t === "floor" || each.t === "coins" || each.t === "vial" || each.t === "won"), cleared = told.some((each) => each.t === "cleared" || each.t === "lost" || each.t === "left");
    const { block } = show.tell(cleared && cut >= 0 ? told.slice(0, cut) : told, cleared ? { ...run, fight: null } : run, taken);
    // The foes' turn, and what ends a fight, are waited for; anything else can be gone on from at once.
    busy = block; hint(told, false);
    if (cleared) hud.parts({ end: false });
    void cut;
  } else { between(told); arrive(); }
  if (run.fight && fighting) { hand.oil(run.fight.oil, hud.seen.oil); drawEnd(); }
  return true;
}
function remembers(told) {
  let taken = 0, held = 0, who = -1;
  for (const each of told) {
    if (each.t === "hurt") { taken += each.n; held += each.held; if (each.foe >= 0) who = each.foe; }
    if (each.t === "shine") brightest = { lights: each.lights.map((light) => light.c), was: brightest };
    if (each.t === "whole" && !met.has(`whole-${each.c}`)) { const here = `${run.seed}.${run.floor}`; stage.later(.9, () => { if (here !== `${run.seed}.${run.floor}` || run.at !== "fight" || !run.fight?.foes.some((foe) => foe.hp > 0)) return; met.add(`whole-${each.c}`); keeper.tell([`whole-${each.c}`]); toast(say(`lamp.${each.c}Whole`)); }); }
    if (each.t === "shone") { if (each.light < run.best || each.light === 0) brightest = brightest?.was ?? null; else brightest.was = null; }
  }
  if (taken > 0 && who >= 0) lastBlow = { by: show.view?.fight?.foes[who]?.kind, n: taken, held };
}
/* What came between fights is told in a line. */
function between(told) {
  for (const each of told) {
    if (each.t === "polish") toast(say("got.polish", { name: cardName(each.card.replace("+", "")) }));
    if (each.t === "coins") { sound.coin(); toast(say("got.coins", { count: each.n })); }
    if (each.t === "vial") toast(say("got.vial", { name: say(`vial.${each.vial}`) }));
    if (each.t === "card" || each.t === "keep") sound.card();
  }
}
function settled(all) {
  if (!all || !run) return;
  busy = false;
  if (!run.fight || run.at !== "fight" || stage.bodies.foes.every((one) => !one) || entering) { leaveFight(); return; }
  if (show.view.fight?.foes !== undefined && run.at === "fight") {
    hint([], true); drawEnd(); foretell(); catchUp();
    sound.mood(true, run.hp * 3 <= run.most);
    // Where every card is always played, the turn ends by itself.
    if (run.climb === "first" && run.fight.hand.length === 0) timer = setTimeout(() => { if (run?.fight && run.fight.hand.length === 0) move("e"); }, 450);
  }
}
let gone = "", bestBefore = 0;
function leaveFight() {
  const mark = `${run.ticket}.${run.floor}.${run.at}.${run.moves}`;
  if (gone === mark) return; gone = mark;
  const coins = run.coins - (Number($("coins").lastChild.textContent) || 0);
  if (run.at !== "over" && coins > 0) { sound.coin(); toast(say("got.coins", { count: coins })); }
  arrive();
}

/* Goes to where the run is. */
function arrive() {
  at = "run"; $("title").hidden = true; $("top").hidden = false;
  const climb = run.climb, late = climb === "fourth" || climb === "full";
  hud.parts({ coins: late || climb === "third", vials: late, oil: climb !== "first", end: climb !== "first", piles: late });
  topRow();
  if (run.at === "fight") { screens.hide(); enter(); return; }
  document.body.classList.remove("in-fight");
  $("fight").hidden = true; sound.mood(false, false); hand.clear(); hint([], false); stage.lantern.ghosts = [];
  stage.foes([]); stage.stand(null); stage.tween(stage.lantern, { there: 0 }, .3); stage.room.dangerTo = 0; stage.tween(stage.room, { dusk: { map: .5, twist: .05, cards: .35 }[run.at] ?? .55 }, .3);
  if (run.at === "over") {
    const mine = bestBefore, learnt = ["first", "second", "third"].includes(climb), ended = run, from = slot;
    if (run.won) {
      // The wick catches, light fills the glass, and gold runs out over the clouds. Only then is it counted.
      stage.go("won", { only: true, level: .34, time: .6 }); stage.tween(stage.room, { dusk: 0 }, .3); sound.won();
      stage.later(.45, () => stage.tween(stage.room, { level: .62 }, .25)); stage.later(.75, () => stage.tween(stage.room, { level: 1.25 }, .6)); stage.later(1.45, () => stage.tween(stage.room, { level: 1.04 }, 1.2)); if (innerWidth < innerHeight * .8) stage.later(1.9, () => { if (stage.room.art?.name === "won") stage.tween(stage.room, { slide: .20 }, 1.1, (t) => t * t * (3 - 2 * t)); });
      for (let i = 0; i < 60; i++) stage.later(.8 + i * .28, () => { if (stage.room.only) stage.spark(innerWidth * Math.random(), innerHeight * Math.random() * .5, 3, { color: [1, .72, .3], speed: 14, up: -6, life: 3.2, size: 2.4, wide: innerWidth * .4, fall: 14 }); });
    }
    else {
      // His lantern lies on the stair, and he is gone. Now and then its wick remembers.
      const wide = innerWidth > innerHeight * .8, own = stage.has(wide ? "lost-wide" : "lost") ? wide ? "lost-wide" : "lost" : wide ? "title-wide" : "title";
      stage.go(own, { only: true, level: own.startsWith("lost") ? 1 : .6, time: 1.2 }); stage.tween(stage.room, { dusk: 0 }, .8);
      if (own.startsWith("lost")) for (let i = 0; i < 40; i++) stage.later(1.2 + i * 1.5, () => { if (stage.room.art?.name !== own) return; const { x, y } = stage.ember(); stage.flare(9, x + 6, y - 60, 90, 150, 2.6, { one: [.30, .36, .38], clear: .5, move: (p) => ({ x: x + 6 + p * 14, y: y - 40 - p * 90 }) }); if (i % 4 === 1) stage.spark(x, y, 3, { color: [1, .5, .16], speed: 16, up: 34, life: 1.6, size: 1.8 }); });
    }
    const next = () => { night = Math.min(night, 3); begin("run", nextClimb(ended)); };
    screens.over(run, { slot: from, best: mine, last: { ...(lastBlow ?? {}), lights: brightest?.lights }, next }); void learnt;
    run = null;
    $("top").hidden = true;
    return;
  }
  if (!placed()) backdrop();
  screens[run.at](run);
}
const nextClimb = (ended) => ({ first: "second", second: "third", third: "fourth", fourth: "full" })[ended.climb] ?? "full";
function topRow() {
  $("floor").textContent = run.floor > 0 ? say("floor.of", { n: run.floor, all: floorsOf(run) }) : "";
  $("coins").lastChild.textContent = run.coins;
  $("life").innerHTML = icon("heart"); $("life").append(make("b", "", `${run.hp}/${run.most}`));
  hud.vials(run.vials); hud.keeps(run.keeps);
}
const stageName = () => { const all = floorsOf(run), f = Math.max(1, run.floor); return `stage-${all < 10 ? (run.climb === "first" ? "low" : f > all - 2 ? "mid" : "low") : f <= 4 ? "low" : f <= 8 ? "mid" : "top"}${innerWidth < innerHeight ? "-tall" : ""}${pale ? "-pale" : ""}`; };
/* A place by the way fills a phone's whole screen; on a wide page it stands beside what is chosen. */
const placeOf = () => ({ keep: "place-chest", rest: "place-rest", shop: "place-shop", event: `place-${run?.event}` })[run?.at];
function placed() {
  const place = placeOf(); if (!place || document.body.classList.contains("pc")) return false;
  stage.go(`${place}-tall`, { only: true, level: pale ? 1.12 : 1, time: .5 }); stage.tween(stage.room, { dusk: 0 }, .3); return true;
}
const backdrop = () => run?.at === "twist" ? stage.go(innerWidth > innerHeight * .8 ? "title-wide" : "title", { only: true, level: .6 }) : stage.go(stageName(), { level: .74 });

function enter(again = false) {
  const f = run.fight;
  entering = true; busy = true; vial = -1; sure = false;
  document.body.classList.add("in-fight"); $("fight").hidden = false; hint([], false);
  lay();
  backdrop(); stage.tween(stage.room, { dusk: 0, hue: [1, 1, 1] }, .5);
  if (!stage.bodies.wick) { stage.stand("wick"); const { wick } = stage.bodies; wick.dx = -stage.box.u * .9; stage.tween(wick, { dx: 0 }, .5); }
  const { wick } = stage.bodies; Object.assign(wick, { turn: 0, dy: 0, clear: 1, drain: 0 }); stage.pose(wick, "");
  const size = f.size; stage.lantern.slots = size;
  if (size > 0 && stage.lantern.there < .5) { stage.lantern.there = 0; stage.tween(stage.lantern, { there: 1 }, .7, undefined, .1); }
  if (size === 0) stage.lantern.there = 0;
  hand.clear();
  show.set({ ...run, fight: { ...f, hand: [] } });
  hand.oil(f.oil, hud.seen.oil);
  stage.bodies.foes.forEach((one, i) => { if (!one) return; one.dx = stage.box.u * 1.3; one.clear = 0; stage.tween(one, { dx: 0 }, .45, undefined, .1 + i * .08); stage.tween(one, { clear: 1 }, .3, undefined, .1 + i * .08); });
  show.set_hand?.(); dealFrom();
  drawEnd(); sound.mood(true, run.hp * 3 <= run.most); void again;
}
function dealFrom() {
  const cards = [...run.fight.hand], one = run;
  stage.later(.4, () => {
    if (run !== one || !run.fight) return;
    const held = cards.map((card) => hand.coming(card));
    held.forEach((each, i) => stage.later(i * .07, () => { const p = $("draw").getBoundingClientRect(), h = $("hand").getBoundingClientRect(); hand.land(each, p.left - h.left, p.top - h.top); sound.draw(i); }));
    hand.oil(run.fight.oil, hud.seen.oil);
    stage.later(held.length * .07 + .12, () => { if (run !== one) return; entering = false; busy = false; hint([], true); drawEnd(); foretell(); catchUp(); });
  });
}

/* The end of a turn */
function drawEnd() {
  $("fight").setAttribute("aria-busy", busy || entering);
  if (!run?.fight) return;
  const able = run.fight.hand.some((card) => face(card).cost <= run.fight.oil);
  $("end").classList.toggle("ready", !able && !busy); $("end").disabled = busy;
  // What goes on from the last flame is raised a little, till joining is known.
  const last = run.fight.lights.at(-1)?.c, tell = teller.now === "join";
  hand.cards.forEach((one) => one.el.classList.toggle("joins", tell && face(one.card).c === last && face(one.card).cost <= run.fight.oil));
}
let asked = 0;   // it asks once in a climb: later, oil that is left was meant to be
function calmEnd() { if (!sure) return; sure = false; $("end").classList.remove("sure"); $("end").firstChild.textContent = say("end"); }
$("end").addEventListener("click", () => {
  if (!free()) return;
  if (settings.sure && !sure && asked !== run.seed && run.fight.hand.some((card) => face(card).cost <= run.fight.oil)) { sure = true; asked = run.seed; $("end").classList.add("sure"); $("end").firstChild.textContent = say("endSure"); return; }
  move("e");
});
$("pot").addEventListener("click", () => toast(say("sign.oil")));
$("draw").addEventListener("click", () => sheet("pile", [...run.fight.draw].sort(), say("pile.draw")));
$("spent").addEventListener("click", () => sheet("pile", [...run.fight.spent].sort(), say("pile.spent")));
$("menu").addEventListener("click", () => sheet("menu"));
$("keeps").addEventListener("click", () => sheet("keeps"));
$("gives").addEventListener("click", () => sheet("help"));

/* A line, where something is new */
function hint(told, settled_) {
  const key = run ? teller.follow(run, told, { settled: settled_ }) : "";
  const line = $("hint"); if (key) line.textContent = say(`hint.${key}`, { n: blowOf() }); if (key) placeHint(line); line.classList.toggle("on", !!key);
  if (key === "drag" && settled_) finger(); else $("finger").hidden = true;
  drawEnd();
}
/* The line hangs under the lantern; beside a foe that reaches so high it keeps to the side of the one who climbs. Where no lantern is yet it lies under the stage. */
function placeHint(line) {
  const css = line.style, { u } = stage.box, foes = stage.bodies.foes.filter(Boolean), top = stage.box.top + 24;
  if (!run.fight.size) { css.top = `${box.hint}px`; css.left = css.maxWidth = ""; return; }
  if (document.body.classList.contains("pc")) { const room = stage.box.lampX - 150 * stage.box.unit; css.top = `${box.top + 6}px`; css.left = `${room / 2 + 6}px`; css.maxWidth = `${Math.min(460, room - 16)}px`; return; }
  const low = Math.min(...foes.map((one) => stage.spot(one).top)) - 40, left = Math.min(...foes.map((one) => one.x - one.w * .5)), beside = low < top + 62;
  css.top = `${top}px`;
  css.left = beside ? `${Math.max(left / 2, 84)}px` : ""; css.maxWidth = beside ? `${Math.max(150, Math.min(left - 12, u * 3))}px` : "";
}
const blowOf = () => show.view?.fight?.foes.flatMap((foe) => foe.plan).filter((step) => step.op === "hit").reduce((sum, step) => sum + step.n * step.times, 0) ?? 0;
function finger() {
  const one = hand.cards[1] ?? hand.cards[0], foe = stage.bodies.foes.find(Boolean); if (!one || !foe) return;
  const from = one.el.getBoundingClientRect(), to = stage.spot(foe), f = $("finger"); f.hidden = false;
  const x = from.left + from.width / 2 - 23, y = from.top + from.height * .4 - 23;
  const ghost = one.el.cloneNode(true); ghost.removeAttribute("style"); ghost.className = one.el.className.replace(/\b(tucked|narrow|up-now|joins)\b/g, ""); ghost.setAttribute("aria-hidden", "true"); ghost.tabIndex = -1; f.replaceChildren(ghost);
  f.getAnimations().forEach((each) => each.cancel());
  f.animate([{ transform: `translate(${x}px,${y}px) scale(1.4)`, opacity: 0 }, { transform: `translate(${x}px,${y}px) scale(1)`, opacity: 1, offset: .18 }, { transform: `translate(${to.x - 23}px,${to.y - 23}px) scale(1)`, opacity: 1, offset: .62 }, { transform: `translate(${to.x - 23}px,${to.y - 23}px) scale(1.5)`, opacity: 0, offset: .74 }, { opacity: 0, transform: `translate(${to.x - 23}px,${to.y - 23}px) scale(1.5)` }], { duration: 2400, iterations: Infinity, delay: 300, fill: "backwards" });
}
let toastTimer = 0;
function toast(text) { const one = $("toast"); one.textContent = text; one.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => one.classList.remove("on"), 1600 + text.length * 38); }

/* What covers all for a while */
function sheet(what, of, title_) {
  const root = $("sheet"), shut = () => { root.hidden = true; root.replaceChildren(); }, paper = make("div", "paper"), close = make("button", "shut", ...sign(icon("close")).childNodes);
  close.setAttribute("aria-label", say("close")); close.addEventListener("click", shut);
  root.onclick = (event) => { if (event.target === root) shut(); };
  const link = (text, does) => { const one = make("button", "switch", make("span", "", text), sign(icon("back"), "turned")); one.lastChild.style.transform = "scaleX(-1)"; one.addEventListener("click", does); return one; };
  const toggle = (text, is, does) => { const one = make("button", "switch", make("span", "", text), sign(icon("flame"), "is")); one.setAttribute("aria-pressed", is); one.addEventListener("click", () => { const now = one.getAttribute("aria-pressed") !== "true"; one.setAttribute("aria-pressed", now); does(now); }); return one; };
  const parts = {
    menu: () => [make("h2", "", say("menu.title")), toggle(say("sound"), sound.on, setSound), toggle(say("menu.sure"), settings.sure, (on) => { settings.sure = on; keepSettings(); }), link(say("help.title"), () => sheet("help")),
      ...(run && run.at !== "over" ? [link(say("deck.see", { count: run.deck.length }), () => sheet("deck", run)), link(say("menu.leave"), () => { shut(); title(); }), link(say("menu.give"), () => sheet("give"))] : [link(say("records.title"), () => sheet("records"))])],
    give: () => [make("h2", "", say("menu.give")), make("p", "", say("menu.giveLine")), go_(say("menu.giveUp"), () => { shut(); busy = false; giveUp(); })],
    help: () => [make("h2", "", say("help.title")), make("p", "", say("help.lantern")), shineTable(), make("dl", "", ...["guard", "oil", "might", "wound", "dim", "thorns", "white", "shade", "charge"].flatMap((key) => [make("dt", "", sign(icon({ guard: "shield", oil: "drop", might: "fist", white: "flame", charge: "jaws" }[key] ?? key), { guard: "c-s", oil: "c-a", white: "c-p", shade: "c-k", charge: "c-a", wound: "c-r", might: "c-r" }[key] ?? "")), make("dd", "", say(`sign.${key}`))]))],
    deck: () => [make("h2", "", say("deck.title", { count: of.deck.length })), toldLine(), screens.deckGrid(of, { chose: (card) => { paper.querySelector(".told-of").replaceChildren(make("h3", "", cardName(card)), make("span", "", cardText(card))); } })],
    pile: () => [make("h2", "", `${title_} · ${of.length}`), toldLine(), screens.deckGrid({ deck: of }, { chose: (card) => paper.querySelector(".told-of").replaceChildren(make("h3", "", cardName(card)), make("span", "", cardText(card))) })],
    keeps: () => [make("h2", "", say("keeps")), ...run.keeps.map((keep) => { const pic = dress(make("i"), `keep-${keep}`); return make("div", "keep-row", pic, make("span", "", make("b", "", say(`keep.${keep}.name`)), make("small", "", say(`keep.${keep}.text`)))); })],
    records: () => { const is = keeper.standing?.records; if (!is) return [make("h2", "", say("records.title")), make("p", "", say("cut"))]; const wipe = link(say("records.clear"), () => { if (wipe.dataset.sure) { ask("clear", {}); shut(); return; } wipe.dataset.sure = 1; wipe.firstChild.textContent = say("records.clearSure"); });
      return [make("h2", "", say("records.title")), make("div", "stats", ...[["best", is.best], ["runs", is.runs], ["wins", is.wins]].map(([key, n]) => make("div", "", make("b", "", String(n)), make("small", "", say(`records.${key}`))))), toggle(say("records.nameless"), is.nameless, (out) => ask("name", { out })), wipe]; },
  };
  const toldLine = () => make("div", "told-of", say("deck.line"));
  paper.append(close, ...parts[what]()); root.replaceChildren(paper); root.hidden = false; close.focus({ preventScroll: true });
}
const go_ = (text, does) => { const one = make("button", "go", text); one.style.alignSelf = "center"; one.addEventListener("click", does); return one; };
function shineTable() {
  const table = make("table", "shines"), row = (tag, cells) => make("tr", "", ...cells.map((each) => { const one = make(tag, ""); one.append(each); return one; }));
  const mark = (name, c) => sign(icon(name), `c-${c}`);
  table.append(row("th", ["", "1", "2", "3", "4"]), row("td", [mark("blades", "r"), ...tower.shine.r.slice(1, 5).map(String)]), row("td", [mark("shield", "s"), ...tower.shine.s.slice(1, 5).map(String)]), row("td", [mark("card", "a"), ...tower.shine.a.slice(1, 5).map((n, i) => `${n}${i > 0 ? ` +${i > 2 ? 2 : 1}` : ""}`)]));
  void gives; void longOf;
  return table;
}
const ask = (action, input) => keeper.ask(action, input).then(() => { if (at === "title" || action === "clear") title(); }).catch(() => toast(say("cut")));
function setSound(on) { sound.set(on); settings.sound = on; keepSettings(); }
const keepSettings = () => void remember("settings", settings).catch(() => undefined);
function giveUp() { const one = run; if (!one) return; show.set({ ...one, fight: null }); if (move("x") && run) arrive(); }

/* Beginning, going on, and the title */
const rebuilt = (play) => { const one = newRun(play.seed, { climb: play.climb, night: play.night, twist: play.twist, pick: play.free }); for (const each of play.moves) if (!act(one, each)) return null; one.ticket = play.ticket; return one; };
function goOn(which) { const play = keeper.plays[which], one = rebuilt(play); if (!one) return false; slot = which; run = one; if (one.at === "over") { keeper.plays[which] = null; run = null; return false; } lastBlow = brightest = null; busy = entering = false; hud.clear(); arrive(); return true; }
function begin(which, climb = "full") {
  slot = which; screens.hide();
  if (which === "day") {
    const { day } = keeper.standing; if (keeper.cut) { toast(say("cut")); return; }
    keeper.begin("day", { ticket: `day-${day.day}`, seed: day.seed, climb: "full", night, twist: day.twist, free: false, day: day.day });
  } else {
    const ticket = keeper.tickets[0]; if (!ticket) { toast(say("cut")); title(); return; }
    keeper.begin("run", { ticket: ticket.ticket, seed: ticket.seed, climb, night: climb === "full" ? night : 0, twist: "", free: climb === "full", day: "" });
  }
  goOn(which);
}
let diving = false, dived = false;
async function start(which, climb) {
  if (keeper.stopped || diving) return; sound.press();
  // In by the door: the first time slowly, after that at once.
  diving = true; const time = stage.dive(dived ? .34 : .75); dived = true;
  if (time > 0) { $("title").classList.add("gone"); await new Promise((done) => stage.later(time, done)); }
  diving = false; $("title").classList.remove("gone"); if (at !== "title") return;
  stage.surface(); $("top").classList.add("late"); setTimeout(() => $("top").classList.remove("late"), 1400);
  if (keeper.plays[which] && goOn(which)) return; begin(which, climb);
}
function title() {
  at = "title"; run = null; busy = entering = false; clearTimeout(timer);
  screens.hide(); $("fight").hidden = true; $("top").hidden = true; hud.clear(); hand.clear(); document.body.classList.remove("in-fight");
  stage.foes([]); stage.stand(null); stage.lantern.there = 0; stage.empty(); Object.assign(stage.room, { dangerTo: 0, danger: 0, hue: [1, 1, 1] });
  stage.go(innerWidth > innerHeight * .8 ? "title-wide" : "title", { only: true, level: 1 }); stage.tween(stage.room, { dusk: 0 }, .3); sound.mood(false, false);
  const plays = { ...keeper.plays };
  for (const which of ["run", "day"]) if (plays[which]) { const one = rebuilt(plays[which]); plays[which] = one && one.at !== "over" ? { ...plays[which], view: { floor: Math.max(1, one.floor), all: floorsOf(one), hp: one.hp } } : null; }
  if (keeper.standing) screens.title({ standing: keeper.standing, plays, night, setNight: (n) => { night = n; settings.night = n; keepSettings(); }, start, sheet, skip() { keeper.tell(["*", ...known]); for (const key of known) met.add(key); if (keeper.standing) keeper.standing.learned = 4; begin("run", "full"); } });
}

const keeper = openKeeper({ slots: ["run", "day"], fields: ["ticket", "seed", "climb", "night", "twist", "free", "day"], heard(news) {
  if (news.cut !== undefined) $("cut").hidden = !news.cut;
  if (news.standing) for (const key of news.standing.met ?? []) met.add(key);
  if (news.lost > 0) toast(say("lost", { count: news.lost }));
  if (news.changed) toast(say("changed", { score: news.changed.score }));
  if (news.elsewhere) { const root = $("sheet"); root.onclick = null; root.replaceChildren(make("div", "paper", make("h2", "", say("elsewhere.title")), make("p", "", say("elsewhere.line")), go_(say("elsewhere.here"), async () => { root.hidden = true; root.replaceChildren(); await keeper.again(); title(); }))); root.hidden = false; }
  if ((news.plays && at === "run" && run && !same()) || (news.refused && at === "run")) title();
  else if (news.standing && at === "title" && $("sheet").hidden) title();
} });
/* Whether what is played here is what the keeper has. */
const same = () => { const play = keeper.plays[slot]; return play && play.ticket === run.ticket && play.moves.length === run.moves; };

function theme(is) { pale = is === "light"; document.documentElement.dataset.theme = pale ? "light" : "dark"; stage.tween(stage.room, { pale: pale ? 1 : 0 }, .01); if (run && !placed()) backdrop(); }
const dark = matchMedia("(prefers-color-scheme: dark)");
theme(dark.matches ? "dark" : "light");
context.then((is) => { if (is.theme) theme(is.theme); });
addEventListener("message", (event) => { if (event.source === parent && event.data?.leafen === "context" && event.data.theme) theme(event.data.theme); });
dark.addEventListener("change", () => theme(dark.matches ? "dark" : "light"));
new ResizeObserver(() => lay()).observe(document.documentElement);
addEventListener("resize", () => { lay(); if (run?.at === "map") screens.map(run); else if (run && !run.fight && run.at !== "over" && !placed()) backdrop(); });

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const { key } = event, low = key.toLowerCase();
  if (key === "Escape") { if (!$("sheet").hidden && !keeper.stopped) $("sheet").replaceChildren(), $("sheet").hidden = true; else { hand.lift(null); vial = -1; markVial(); strip(); } return; }
  if (!free()) return;
  if (/^[1-9]$/.test(key)) { hand.lift(Number(key) - 1); event.preventDefault(); } else if (low === "e") $("end").click(); else if (low === "q" || low === "w") { if (run.vials[low === "q" ? 0 : 1]) chooseVial(low === "q" ? 0 : 1); } else if (low === "d") $("draw").click();
  else if (key === "ArrowLeft" || key === "ArrowRight") {
    if (!aiming()) return; const up = run.fight.foes.flatMap((foe, i) => foe.hp > 0 ? [i] : []); aimAt = up[(up.indexOf(aimAt) + (key === "ArrowRight" ? 1 : up.length - 1) + up.length) % up.length]; hud.light(aimAt); event.preventDefault();
  } else if (key === "Enter" && document.activeElement === document.body) { if (aiming()) { const to = run.fight.foes[aimAt]?.hp > 0 ? aimAt : only(); if (to >= 0) choose(to); hud.light(-1); } else if (hand.up) hand.play(-1); }
});
let aimAt = -1;

lay();
fetchAll(["title", "title-wide", "card-slash", "card-slash-2", "card-slash-3", "card-ward", "frame-red-tall", "frame-blue-tall", "wick"]);
const kept = await recall("settings").catch(() => undefined);
if (kept) { settings = { ...settings, ...kept }; night = settings.night ?? 0; }
if (settings.sound) addEventListener("pointerdown", () => sound.set(true), { once: true });
stage.go(innerWidth > innerHeight * .8 ? "title-wide" : "title", { only: true, level: 1, time: .01 });
await keeper.start();
if (!keeper.standing) { $("title").hidden = false; $("title").replaceChildren(make("div", "cover", make("h1", "", say("name")), make("div", "gap"), make("p", "where", say("cut")))); }
title();
// The rest comes while the first screen is looked at.
const tall = innerWidth < innerHeight ? "-tall" : "";
const soon = ["wick-strike", "wick-swing", "wick-wind", "wick-guard", "wick-hurt", "wick-mid", "wick-rise", "wick-cast", "wick-take", "wick-weary", "wick-brace", "wick-lean", "wick-look", "wick-hat", "wick-shield", "wick-parry", "wick-slide", "wick-plunge", "wick-gust1", "wick-gust2", "wick-ease", "wick-lookup", "wick-peer", "wick-strap", "rays-1", "rays-2", "wall-1", "wall-2", "wall-3", ...[1, 2, 3, 4].flatMap((n) => [`shard-${n}`, `rock-${n}`]), "feather-1", "feather-2", "splinter-1", "splinter-2", "wisp-1", "wisp-2", "wisp-3", `stage-low${tall}`, `stage-low${tall}-pale`, "fore-low-left", "fore-low-right", "stroke-1", "stroke-2", "stroke-3", "ring-1", "ring-2", "smoke-1", "smoke-2", ...[1, 2, 3, 4, 5, 7, 8].map((n) => `fire-${n}`), "lantern-roof", "lantern-base", "lantern-cup", "lantern-side", "chain", "part-vines", "part-rail", "gnawer", "gnawer-strike", "gnawer-sleep", "gnawer-hurt", "mirejaw", "mirejaw-breath", "mirejaw-strike", "mirejaw-hurt"];
await fetchAll(soon.filter((name) => !name.includes("stage") || name.endsWith("-pale") === pale));
await fetchAll([`stage-low${tall}-lit`, tall ? "lost" : "lost-wide"]);
await fetchAll(["raven-sit", "raven-look", "raven-up", "raven-low", ...["mid", "top"].flatMap((name) => [`stage-${name}${tall}${pale ? "-pale" : ""}`, `stage-${name}${tall}-lit`, `fore-${name}-left`, `fore-${name}-right`])]);
for (const kind of ["shellback", "ragwing", "briar", "veil", "coil", "antlered", "nighteater", "nightbrood", "nightveil"]) await fetchAll([kind, `${kind}-strike`, `${kind}-hurt`]);
for (const kind of ["nighteater", "nightbrood", "nightveil"]) await fetchAll([`${kind}-half`, `${kind}-half-breath`, `${kind}-half-strike`, `${kind}-half-roar`, `${kind}-half-down`]);
await fetchAll(["antlered-land", "antlered-down", "antlered-left", "antlered-knee", "antlered-touch", "antlered-lie2", "briar-hurt2", ...["nighteater", "nightbrood", "nightveil"].flatMap((kind) => [`${kind}-crack1`, `${kind}-crack2`, `${kind}-swell`]), "coil-down", "coil-left", "crack-1", "nighteater-gape", "nighteater-lunge", "nighteater-snap", "antlered-back", "antlered-sink", "veil-back", "nighteater-shed", "nighteater-stomp", "nightbrood-shed", "nightveil-shed"]);
void hints; void version; void bossOf;
// And what is drawn by the page itself, so that nothing is missing once the line is cut.
const drawn = [...Object.keys(cards).map((name) => `card-${name}`), "card-back", "frame-gold-tall", "part-plank", ...["fight", "elite", "event", "shop", "chest", "rest", "nighteater", "nightbrood", "nightveil"].map((name) => `sign-${name}`), "map", ...["shop", "rest", "chest", ...Object.keys(tower.events)].map((name) => `place-${name}-tall`), "map-sky", ...["heal", "polish", "bank", "cut", "copy", "meal", "blood", "years", "walk", "vials"].map((name) => `act-${name}`), ...tower.keeps.map((name) => `keep-${name}`), ...Object.keys(tower.vials).map((name) => `vial-${name}`)];
const pictures = [];
for (const name of filesOf(drawn)) await new Promise((done) => { const img = new Image(); img.onload = img.onerror = done; img.src = pictureAt(name); pictures.push(img); });
await fetchAll(["won"]);
