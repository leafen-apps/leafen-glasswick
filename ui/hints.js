// What is told while playing: one line, at the moment it is needed, once in a
// person's life. Nothing waits for it, and nothing new comes twice in a fight.
import { face, intent } from "./rules/rules.js";

const playable = (run) => run.fight.hand.filter((card) => face(card).cost <= run.fight.oil);
const plans = (run, op) => run.fight.foes.some((foe) => foe.hp > 0 && intent(foe).some((step) => step.op === op));
const did = (told, t) => told.some((each) => each.t === t);
const played = (told, is) => told.some((each) => each.t === "play" && is(face(each.card)));

export const hints = [
  { key: "drag", when: (run) => run.climb === "first" && run.floor === 1, done: (told) => did(told, "play") },
  { key: "guard", also: true, when: (run) => run.climb === "first" && plans(run, "hit") && run.fight.hand.includes("ward"), done: (told) => played(told, (is) => is.c === "s") || did(told, "act") },
  { key: "lantern", when: (run) => run.fight.size > 0, done: (told, run, seen) => did(told, "shine") || seen > 3 },
  { key: "charge", also: true, when: (run) => plans(run, "charge"), done: (told, run) => did(told, "act") || !run.fight || !plans(run, "charge") },
  { key: "oil", when: (run) => run.climb !== "first", done: (told) => did(told, "play") },
  { key: "end", also: true, when: (run) => run.climb !== "first" && playable(run).length === 0, done: (told) => did(told, "end") },
  { key: "join", also: true, when: (run) => { const last = run.fight.lights.at(-1)?.c; return !!last && playable(run).some((card) => face(card).c === last); }, done: (told) => told.some((each) => each.t === "shine" && each.runs.some((one) => one.c !== "k" && one.n > 1)) },
  { key: "two", when: (run) => playable(run).some((card) => face(card).lights > 1), done: (told) => played(told, (is) => is.lights > 1) || did(told, "end") },
  { key: "gold", when: (run) => playable(run).some((card) => face(card).c === "a"), done: (told) => played(told, (is) => is.c === "a") || did(told, "end") },
  { key: "white", when: (run) => run.fight.lights.some((light) => light.c === "p") || run.fight.hand.some((card) => face(card).do.some(([op]) => op === "white")), done: (told) => did(told, "shine") || did(told, "end") },
  { key: "shade", when: (run) => run.fight.lights.some((light) => light.c === "k"), done: (told) => did(told, "shine") || did(told, "end") },
  { key: "half", also: true, when: (run) => run.fight.foes.some((foe) => foe.half), done: (told) => did(told, "act") },
  { key: "thorns", when: (run) => run.fight.foes.some((foe) => foe.hp > 0 && foe.thorns > 0), done: (told) => did(told, "end") || did(told, "hurt") },
  { key: "dimmed", when: (run) => run.fight.dim > 0, done: (told) => did(told, "end") },
  { key: "foeguard", when: (run) => run.fight.foes.some((foe) => foe.hp > 0 && foe.guard > 0), done: (told) => did(told, "play") || did(told, "end") },
  { key: "might", when: (run) => plans(run, "might"), done: (told) => did(told, "end") },
  { key: "wound", when: (run) => run.fight.foes.some((foe) => foe.hp > 0 && foe.wound > 0), done: (told) => did(told, "play") || did(told, "end") },
  { key: "vial", when: (run) => run.vials.length > 0, done: (told) => did(told, "drink") || did(told, "end") },
  { key: "dark", also: true, when: (run) => run.fight.turn > 12, done: (told) => did(told, "end") },
];
/** What one who knows games like this is still told: the lantern is new to them too. */
export const known = hints.map((each) => each.key).filter((key) => key !== "lantern" && key !== "join");

/** Follows a fight: answers the line to show now, or "". */
export function openHints({ met, keep }) {
  let now = null, news = 0, floor = "", moves = 0;
  return {
    follow(run, told, { settled = true } = {}) {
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
