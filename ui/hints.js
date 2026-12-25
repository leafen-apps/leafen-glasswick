// What is told while playing: one line, at the moment it is needed, once in a
// person's life. Nothing waits for it, and nothing new comes twice in a fight.
import { face, intent, kindOf, playable as canPlay, sparkHere } from "./rules/rules.js";

const playable = (run) => run.fight.hand.filter((card) => canPlay(run, card));
const plans = (run, op) => run.fight.foes.some((foe) => foe.hp > 0 && intent(foe).some((step) => step.op === op));
const natured = (run, trait) => run.fight?.foes.find((foe) => foe.hp > 0 && kindOf(foe)[trait]);
const did = (told, t) => told.some((each) => each.t === t);
const played = (told, is) => told.some((each) => each.t === "play" && is(face(each.card)));

export const hints = [
  { key: "drag", when: (run) => run.climb === "first" && run.floor === 1, done: (told) => did(told, "play") },
  { key: "guard", also: true, when: (run) => run.climb === "first" && plans(run, "hit") && run.fight.hand.includes("ward"), done: (told, run) => played(told, (is) => is.c === "s") || did(told, "act") || !!run.fight && !plans(run, "hit") },
  { key: "lantern", when: (run) => run.fight.size > 0, done: (told, run, seen) => did(told, "shine") || seen > 3 },
  { key: "charge", also: true, when: (run) => plans(run, "charge"), done: (told, run) => did(told, "act") || !run.fight || !plans(run, "charge") },
  { key: "oil", when: (run) => run.climb !== "first", done: (told) => did(told, "play") },
  { key: "end", also: true, when: (run) => run.climb !== "first" && playable(run).length === 0, done: (told) => did(told, "end") },
  { key: "join", also: true, when: (run) => { const last = run.fight.lights.at(-1)?.c; return !!last && playable(run).some((card) => face(card).c === last); }, done: (told, run, seen) => seen > 2 && told.some((each) => each.t === "shine" && each.runs.some((one) => one.c !== "k" && one.n > 1)) || seen > 6 },
  { key: "two", when: (run) => playable(run).some((card) => face(card).lights > 1), done: (told) => played(told, (is) => is.lights > 1) || did(told, "end") },
  { key: "gold", also: true, when: (run) => playable(run).some((card) => face(card).c === "a" && face(card).do.some(([op]) => op === "draw" || op === "oil")), done: (told) => played(told, (is) => is.c === "a") || did(told, "end") },
  { key: "white", when: (run) => run.fight.lights.some((light) => light.c === "p") || run.fight.hand.some((card) => face(card).do.some(([op]) => op === "white")), done: (told) => did(told, "shine") || did(told, "end") },
  { key: "shade", when: (run) => run.fight.lights.some((light) => light.c === "k"), done: (told) => did(told, "shine") || did(told, "end") },
  { key: "ask", also: true, when: (run) => !!run.fight.ask, done: (told, run) => !run.fight?.ask },
  { key: "moths", when: (run) => run.fight.moths > 0, done: (told) => did(told, "end") },
  { key: "tolls", when: (run) => run.fight.tolls.length > 0, done: (told) => did(told, "ring") || did(told, "end") },
  { key: "glass", when: (run) => run.fight.glass > 0, done: (told) => did(told, "end") || did(told, "shatter") },
  { key: "snuff", say: ["plan.snuff", { count: 1 }], also: true, when: (run) => run.fight.lights.length > 0 && plans(run, "snuff"), done: (told) => did(told, "end") },
  { key: "frail", say: ["plan.frail"], when: (run) => plans(run, "frail"), done: (told) => did(told, "end") },
  // A foe with a nature of its own asks for another way to burn: it is told as it stands there for the first time.
  { key: "eats", say: (run) => { const [c, n] = Object.entries(kindOf(natured(run, "flameeater")).flameeater)[0]; return ["trait.flameeater", { color: ["color." + c], n, who: natured(run, "flameeater").kind }]; }, also: true, when: (run) => !!natured(run, "flameeater"), done: (told, run) => did(told, "end") || !natured(run, "flameeater") },
  { key: "idle", say: (run) => ["trait.idle", { n: kindOf(natured(run, "idle")).idle, who: natured(run, "idle").kind }], also: true, when: (run) => !!natured(run, "idle"), done: (told, run) => did(told, "end") || !natured(run, "idle") },
  { key: "hide", say: (run) => ["trait.hide", { n: kindOf(natured(run, "hide")).hide, who: natured(run, "hide").kind }], also: true, when: (run) => !!natured(run, "hide"), done: (told, run) => did(told, "end") || !natured(run, "hide") },
  { key: "burden", when: (run) => run.fight.hand.some((card) => face(card).stuck), done: (told) => did(told, "end") },
  { key: "half", also: true, when: (run) => run.fight.foes.some((foe) => foe.half), done: (told) => did(told, "act") },
  { key: "thorns", when: (run) => run.fight.foes.some((foe) => foe.hp > 0 && foe.thorns > 0), done: (told) => did(told, "end") || did(told, "hurt") },
  { key: "dimmed", when: (run) => run.fight.dim > 0, done: (told) => did(told, "end") },
  { key: "foedim", when: (run) => run.fight.foes.some((foe) => foe.hp > 0 && foe.dim > 0), done: (told) => did(told, "play") || did(told, "end") },
  { key: "foeguard", when: (run) => run.fight.foes.some((foe) => foe.hp > 0 && foe.guard > 0), done: (told) => did(told, "play") || did(told, "end") },
  { key: "might", when: (run) => plans(run, "might"), done: (told) => did(told, "end") },
  { key: "wound", when: (run) => run.fight.foes.some((foe) => foe.hp > 0 && foe.wound > 0), done: (told) => did(told, "play") || did(told, "end") },
  { key: "spark", also: true, when: (run) => sparkHere(run), done: (told) => did(told, "end") },
  { key: "vial", when: (run) => run.vials.length > 0, done: (told) => did(told, "drink") || did(told, "end") },
  { key: "dark", also: true, when: (run) => run.fight.turn > 12, done: (told) => did(told, "end") },
];
/** What one who knows games like this is still told: the lantern is new to them too. */
export const known = hints.map((each) => each.key).filter((key) => key !== "lantern" && key !== "join" && key !== "spark");

/** Follows a fight: answers the line to show now, or "". */
export function openHints({ met, keep }) {
  let now = null, news = 0, floor = "", moves = 0;
  return {
    follow(run, told, { settled = true } = {}) {
      // What makes the lantern strong is told again where the fight was over before it was read.
      if (now?.key === "join" && run.at !== "fight" && moves < 3) { now = null; moves = 0; }
      // Who has set three of a colour alight together knows what they do side by side.
      if (!met.has("join") && told.some((each) => each.t === "shine" && each.runs?.some((one) => one.c !== "k" && one.n > 2))) { met.add("join"); keep("join"); if (now?.key === "join") { now = null; moves = 0; } }
      // Who has seen the lantern blaze knows what it does.
      if (told.some((each) => each.t === "shine") && !met.has("lantern") && now?.key !== "lantern") { met.add("lantern"); keep("lantern"); }
      if (now && (now.done(told, run, moves) || run.at !== "fight")) { met.add(now.key); keep(now.key); now = null; moves = 0; }
      if (run.at !== "fight" || !run.fight) return "";
      const here = `${run.seed}.${run.floor}`;
      if (floor !== here) { floor = here; news = 0; }
      if (now && told.length) moves++;
      // A great blow that is coming can't wait for what is told at ease.
      if (now && settled && moves > 0 && now.key !== "charge" && !met.has("charge") && plans(run, "charge")) { now = hints.find((each) => each.key === "charge"); moves = 0; }
      if (!now && settled) {
        const next = hints.find((each) => !met.has(each.key) && (news === 0 || each.also) && each.when(run));
        if (next) { now = next; news++; moves = 0; }
      }
      return now?.key ?? "";
    },
    get now() { return now?.key ?? ""; },
  };
}
