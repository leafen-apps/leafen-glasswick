// What stands around the stage: bars and signs at the fighters, what the
// lantern would give, the oil, the piles and the top row.
import { make, sign } from "./dom.js";
import { icon } from "./icons.js";
import { floorOf, floorsOf, gives, intent, longOf, runsOf, tower } from "./rules/rules.js";
import { dress } from "./stage/art.js";

/** What is shown of a run, taken off it so that it can be shown bit by bit. */
export function takeView(run) {
  const f = run.fight;
  // What the night gives every foe from the start is in their numbers already.
  const from = f ? (floorOf(run).might ?? tower.nights[run.night].hit) + (run.twist === "bright" ? 2 : 0) : 0;
  return {
    hp: run.hp, most: run.most, coins: run.coins, floor: run.floor, vials: [...run.vials], keeps: [...run.keeps],
    fight: f && {
      oil: f.oil, guard: f.guard, might: f.might, dim: f.dim, sun: f.sun, eye: f.eye, halo: f.halo, draw: f.draw.length, spent: f.spent.length, size: f.size, lights: f.lights.map((light) => light.c),
      foes: f.foes.map((foe) => ({ kind: foe.kind, hp: foe.hp, most: foe.most, guard: foe.guard, wound: foe.wound, dim: foe.dim, might: Math.max(0, foe.might - from), thorns: foe.thorns, half: foe.half, move: foe.move, plan: foe.hp > 0 ? intent(foe) : [] })),
    },
  };
}
const signOf = { guard: "shield", might: "fist", dim: "dim", thorns: "thorns", shade: "shade", charge: "jaws", call: "egg" };

export function openHud({ $, stage, say, tell }) {
  const root = $("fighters"), numbers = $("numbers");
  let said = [];
  const people = new Map();
  let told = "", shown = null, ahead = null, seen = { statuses: true };

  const fighter = (key) => {
    let one = people.get(key);
    if (!one) {
      const fill = make("i", "fill"), trail = make("i", "trail"), lose = make("i", "lose"), hp = make("b", "hp"), guard = sign(icon("shield"), "guard"), n = make("b");
      guard.append(n);
      const bar = make("div", "bar", trail, fill, lose, make("i", "half")), signs = make("div", "signs"), plan = make("button", "plan");
      const el = make("div", key === "me" ? "fighter me" : "fighter", bar, hp, guard, signs);
      root.append(el, plan);
      one = { el, plan, fill, trail, lose, hp, guard, n, signs, last: -1, text: "", saidPlan: "" };
      plan.addEventListener("click", () => tell("plan", key));
      signs.addEventListener("click", (event) => { const which = event.target.closest("[data-sign]"); if (which) tell("sign", which.dataset.sign); });
      guard.addEventListener("click", () => tell("sign", "guard"));
      people.set(key, one);
    }
    return one;
  };
  const drop = (key) => { const one = people.get(key); if (one) { one.el.remove(); one.plan.remove(); people.delete(key); } };

  function person(key, body, who, next) {
    const one = fighter(key), dead = who.hp <= 0;
    one.body = body;
    one.el.classList.toggle("dead", dead); one.plan.classList.toggle("dead", dead || !who.plan);
    const part = Math.max(0, who.hp / who.most);
    one.fill.style.transform = `scaleX(${part})`;
    if (one.last !== who.hp) { one.trail.style.transform = `scaleX(${part})`; one.last = who.hp; }
    one.el.classList.toggle("low", key === "me" && who.hp * 3 <= who.most);
    one.el.classList.toggle("boss", stage.bodies.foes.includes(body) && !!body?.build.boss);
    one.guard.classList.toggle("none", !(who.guard > 0)); one.n.textContent = who.guard;
    const after = next ? next.hp : who.hp, lost = who.hp - after;
    one.lose.style.transform = `translateX(${after / who.most * 100}%) scaleX(${Math.max(0, lost) / who.most})`;
    one.lose.classList.toggle("on", lost > 0);
    one.hp.innerHTML = "";
    one.hp.append(String(who.hp)); if (lost > 0) one.hp.append(make("em", "", after <= 0 ? "" : ` ${after}`)); if (lost > 0 && after <= 0) one.hp.append(sign(icon("skull"), "sk"));
    one.el.classList.toggle("doomed", key !== "me" && lost > 0 && after <= 0);
    const signs = [["might", who.might, "fist"], ["wound", who.wound, "wound"], ["dim", who.dim, "dim"], ["thorns", who.thorns, "thorns"], ["sun", who.sun, "star"], ["halo", who.halo, "ring"], ["eye", who.eye, "eye"]].filter(([, n]) => n);
    const text = signs.map(([name, n]) => name + n).join();
    if (text !== one.text) { one.text = text; one.signs.replaceChildren(...signs.map(([name, n, mark]) => { const each = sign(icon(mark), `st st-${name}`); each.dataset.sign = name; each.append(make("b", "", String(n))); return each; })); }
  }
  function plan(key, who, next) {
    const one = people.get(key);
    if (!who.plan) return;
    const steps = who.plan ?? [], big = steps.some((step) => step.op === "hit" && step.n * step.times >= 24) || steps.some((step) => step.op === "charge");
    const text = who.move + JSON.stringify(steps) + (next && next.hp <= 0 ? "x" : "");
    if (text === one.saidPlan) return;
    one.saidPlan = text;
    one.plan.classList.toggle("big", big);
    const parts = steps.map(({ op, n, times }) => {
      const each = sign(icon(op === "hit" ? "blade" : signOf[op] ?? "sleep"), `p p-${op}`);
      if (op === "hit") each.append(make("b", "", times > 1 ? `${n}×${times}` : String(n)));
      else if (op === "shade" && n > 1) each.append(make("b", "", `×${n}`));
      return each;
    });
    if (steps.length === 0) parts.push(sign(icon("sleep"), "p p-sleep"));
    one.plan.replaceChildren(...parts);
    one.plan.setAttribute("aria-label", say("plan.is"));
    for (const part of one.plan.children) part.animate([{ opacity: 0, transform: "scale(1.5)" }, { opacity: 1, transform: "none" }], { duration: 200 });
  }

  /* Follows the bodies on the stage. */
  function follow() {
    const { k, foot } = stage.box, bars = new Map();
    for (const [key, one] of people) {
      if (!one.body) continue;
      const wide = Math.max(62 * k, Math.min(key === "me" ? 92 * k : 150 * k, one.body.w * .82)), x = Math.min(stage.box.w - wide / 2 - 8 * k, one.body.x);
      bars.set(key, [x - wide / 2, x + wide / 2]);
    }
    // No two bars touch: whose is whose is seen by the gap between them.
    const row = [...bars].filter(([key]) => !(people.get(key).el.classList.contains("dead"))).map(([, each]) => each).sort((a, b) => a[0] - b[0]), apart = 22 * k;
    for (let i = 1; i < row.length; i++) { const over = row[i - 1][1] + apart - row[i][0]; if (over > 0) { const a = Math.max(0, Math.min(over, row[i - 1][1] - row[i - 1][0] - 58 * k)) * .5, first = Math.max(a, 0); row[i - 1][1] -= first; row[i][0] += Math.min(over - first, Math.max(0, row[i][1] - row[i][0] - 50 * k)); } }
    for (const [key, one] of people) {
      if (!one.body) continue;
      const s = stage.spot(one.body), [l, r] = bars.get(key), wide = r - l, x = (l + r) / 2;
      one.el.style.width = `${wide}px`;
      one.el.style.transform = `translate(${x - wide / 2}px, ${foot + 13 * k + (one.body.back ? 0 : 0)}px)`;
      const px = Math.min(stage.box.w - 34 * k, one.body.x), { lampX, unit } = stage.box, beside = Math.abs(px - lampX) > 190 * unit, top = Math.max(beside ? stage.box.top - 96 * unit : stage.box.top + 30 * unit, s.top - (one.body.kind === "brood" ? 27 : 34) * k);
      one.plan.style.transform = `translate(${px}px, ${top}px) translateX(-50%)`;
    }
  }

  function what(run, view) {
    // What the lantern would give if it shone now.
    const strip = $("gives"), lights = ahead?.lights ?? view.fight?.lights ?? [];
    const show = view.fight && view.fight.size > 0 && lights.length > 0;
    if (show && !run.fight) return; // it was the last blow: what stood there stays till the fire is out
    strip.classList.toggle("on", !!show); strip.classList.toggle("ahead", !!ahead?.shines);
    if (!show) return;
    const parts = runsOf(lights.map((c) => ({ c }))).filter((each) => each.c !== "k").map((each) => {
      const much = gives(run, each), long = longOf(run, each), one = make("span", `g c-${each.c}${long >= 4 ? " whole" : ""}`);
      one.append(sign(icon(each.c === "r" ? "blades" : each.c === "s" ? "shield" : "card")), make("b", "", String(much)));
      if (each.c === "a" && long > 1) one.append(sign(icon("drop")), make("b", "", long >= 4 ? "2" : "1"));
      if (each.c === "r" && long >= 4) one.append(sign(icon("dim")), make("b", "", "2")); if (each.c === "s" && long >= 4) one.append(sign(icon("blades", "c-r")), make("b", "", "22"));
      return one;
    });
    strip.replaceChildren(...parts);
    told = runsOf(lights.map((c) => ({ c }))).filter((each) => ["r", "s", "a"].includes(each.c)).map((each) => { const long = longOf(run, each); return say(`lamp.${each.c}`, { n: gives(run, each) }) + (long >= 4 ? ` ${say(`lamp.${each.c}Whole`)}` : ""); }).join(" ");
  }

  return {
    follow,
    /** What the lantern would do, in words. */
    get told() { return told; },
    /** Which parts there are yet: what wasn't met isn't on the page. */
    parts(next) { seen = { ...seen, ...next }; for (const [name, on] of Object.entries(next)) document.body.classList.toggle(`no-${name}`, !on); },
    get seen() { return seen; },
    draw(run, view, next = null) {
      shown = view; ahead = next;
      $("floor").textContent = view.floor > 0 ? say("floor.of", { n: view.floor, all: floorsOf(run) }) : "";
      $("coins").lastChild.textContent = view.coins;
      const f = view.fight;
      if (!f) { for (const key of [...people.keys()]) drop(key); what(run, view); return; }
      person("me", stage.bodies.wick, { hp: view.hp, most: view.most, guard: f.guard, might: f.might, dim: f.dim, sun: f.sun, halo: f.halo, eye: f.eye }, next?.me);
      f.foes.forEach((foe, i) => { if (stage.bodies.foes[i]) { person(i, stage.bodies.foes[i], foe, next?.foes?.[i]); plan(i, foe, next?.foes?.[i]); } });
      for (const key of [...people.keys()]) if (key !== "me" && !stage.bodies.foes[key]) drop(key);
      const meGuard = people.get("me"); meGuard.n.textContent = next ? next.guard : f.guard; meGuard.guard.classList.toggle("none", !(next ? next.guard : f.guard)); meGuard.guard.classList.toggle("ahead", !!next && next.guard !== f.guard);
      $("oil-n").textContent = f.oil; $("pot").style.setProperty("--full", Math.min(1, f.oil / 3)); $("pot").classList.toggle("dry", f.oil === 0);
      $("draw-n").textContent = f.draw; $("spent-n").textContent = f.spent;
      what(run, view); follow();
    },
    get view() { return shown; },
    vials(list, slots = 2) {
      $("vials").replaceChildren(...Array.from({ length: slots }, (_, i) => {
        const one = make("button", `vial${list[i] ? "" : " none"}`); one.disabled = !list[i];
        if (list[i]) { one.append(dress(make("i"), `vial-${list[i]}`)); one.setAttribute("aria-label", say(`vial.${list[i]}`)); one.addEventListener("click", () => tell("vial", i)); }
        return one;
      }));
    },
    keeps(list) {
      $("keeps").replaceChildren(...list.map((keep) => { const one = dress(make("i"), `keep-${keep}`); one.dataset.keep = keep; return one; }), ...[2, 3].filter((most) => list.length > most).map((most) => make("b", `past${most}`, `+${list.length - most}`)));
      $("keeps").hidden = list.length === 0; $("keeps").setAttribute("aria-label", say("keeps"));
    },
    /** A number leaps up and is gone. */
    number(x, y, text, name = "", size = 24, drift = 0) {
      // Several at one place in a moment stand side by side.
      const now = stage.clock, { k } = stage.box; said = said.filter((each) => now - each.at < .52);
      const taken = said.filter((each) => Math.abs(each.x - x) < 40 * k && Math.abs(each.y - y) < 60 * k).map((each) => each.slot), slot = [0, 1, 2, 3, 4].find((each) => !taken.includes(each)) ?? 0;
      said.push({ x, y, slot, at: now });
      if (name === "mine" || name === "held") { x += slot % 3 * 40 * k; y -= Math.floor(slot / 3) * 34 * k; } else { x += [0, 40, -40, 78, -76][slot] * k; y -= slot * 6 * k; }
      x = Math.max(26 * k, Math.min(stage.box.w - 26 * k, x));
      const one = make("b", `n ${name}`, String(text));
      if (name === "held") one.prepend(sign(icon("shield"), "at"));
      one.style.cssText = `left:${x}px;top:${y}px;font-size:${size * stage.box.k}px`;
      numbers.append(one);
      one.animate([{ transform: "translate(-50%,-50%) scale(1.55)", opacity: 1 }, { transform: `translate(calc(-50% + ${drift * .3}px),calc(-50% - ${26 * k}px)) scale(1.12)`, opacity: 1, offset: .16, easing: "ease-out" }, { transform: `translate(calc(-50% + ${drift * .6}px),calc(-50% - ${38 * k}px)) scale(1)`, opacity: 1, offset: .55 }, { transform: `translate(calc(-50% + ${drift}px),calc(-50% - ${18 * k}px)) scale(.86)`, opacity: 0 }], { duration: 760, fill: "forwards" }).onfinish = () => one.remove();
    },
    /** What hangs over one is still for a moment. */
    hush(key) { people.get(key)?.plan.animate([{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], 620); },
    light(index) { for (const [key, one] of people) one.el.classList.toggle("aimed", key === index); },
    clear() { for (const key of [...people.keys()]) drop(key); numbers.replaceChildren(); },
  };
}
