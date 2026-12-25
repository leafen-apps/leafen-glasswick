// What stands around the stage: bars and signs at the fighters, what the
// lantern would give, the oil, the piles and the top row.
import { make, sign } from "./dom.js";
import { icon } from "./icons.js";
import { floorOf, topOf, gives, heroOf, intent, kindOf, longOf, more, runsOf, tower, vialRoom } from "./rules/rules.js";
import { dress } from "./stage/art.js";
import { keepName, vialName } from "./ways.js";

/** What is shown of a run, taken off it so that it can be shown bit by bit. */
export function takeView(run) {
  const f = run.fight;
  // What the night gives every foe from the start is in their numbers already.
  const from = f ? (f.kind === "event" ? tower.nights[run.night].hit : floorOf(run).might ?? tower.nights[run.night].hit) + more(run, "foemight") : 0;
  return {
    hp: run.hp, most: run.most, coins: run.coins, floor: run.floor, vials: [...run.vials], room: vialRoom(run), keeps: [...run.keeps],
    fight: f && {
      oil: f.oil, guard: f.guard, might: f.might, dim: f.dim, surge: f.surge, firm: f.firm, thorns: f.thorns, frail: f.frail, lamp: f.lamp, drains: drainsOf(run), moths: f.moths, glass: f.glass, tolls: f.tolls.map((toll) => toll.in), sun: f.sun, eye: f.eye, halo: f.halo, always: f.always.length, draw: f.draw.length, spent: f.spent.length, size: f.size, lights: f.lights.map((light) => light.c),
      foes: f.foes.map((foe) => ({ kind: foe.kind, hp: foe.hp, most: foe.most, guard: foe.guard, wound: foe.wound, dim: foe.dim, might: Math.max(0, foe.might - from), thorns: foe.thorns, smoulder: foe.smoulder, asleep: foe.asleep, count: kindOf(foe).count ? kindOf(foe).count - foe.counted : 0, is: foe.hp > 0 ? traitsOf(kindOf(foe)) : [], hard: foe.hard, half: foe.half, move: foe.move, plan: foe.hp > 0 ? intent(foe) : [], more: foe.asleep === 0 && f.shone === 0 && kindOf(foe).idle || 0 })),
    },
  };
}
/* What takes of one's own life with every turn: seen beside one's other signs, and told by the name of what does it. */
export const drainsOf = (run) => run.keeps.flatMap((keep) => {
  const is = tower.keeps[keep], all = (is.does ?? (is.on ? [is] : [])).filter((each) => ["turn", "end"].includes(each.on) && !each.if && !each.every).flatMap((each) => each.do).filter(([op]) => op === "lose");
  return all.length > 0 ? [{ keep, n: all.reduce((sum, [, n]) => sum + n, 0) }] : [];
});
/* What it is besides what it does, as signs: always there under its life, and told in words when pressed. */
const traitsOf = (is) => [
  is.rage && ["star", "fist", is.rage], is.idle && ["sleep", "fist", is.idle], is.wrath && ["skull", "fist", is.wrath], is.hide && ["heart", "", `≤${is.hide}`], is.shy && ["blade", "", `≤${is.shy}`], is.shell && ["shield", "", "∞"], is.split && ["egg", "", "2"],
  ...Object.entries(is.flameeater ?? {}).map(([c, n]) => ["flame", "heart", n, c]), is.last && ["skull", signOf[is.last[0][0]] ?? "blade", is.last[0][1]],
].filter(Boolean);
export const signOf = { hit: "blade", guard: "shield", might: "fist", dim: "dim", thorns: "thorns", shade: "shade", charge: "jaws", call: "egg", frail: "frail", foul: "shade", snuff: "snuff", steal: "coin", give: "card", chain: "link", guardall: "shield", mightall: "fist", heal: "heart", healall: "heart", cleanse: "cleanse", flee: "back", die: "skull" };

export function openHud({ $, stage, say, tell }) {
  const root = $("fighters"), numbers = $("numbers");
  let said = [];
  const people = new Map();
  let measured = 0, room = 2, told = "", shown = null, ahead = null, seen = { statuses: true };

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
      signs.addEventListener("click", (event) => { const which = event.target.closest("[data-sign]"); if (which) tell(which.dataset.sign === "trait" ? "trait" : "sign", which.dataset.sign === "trait" ? key : which.dataset.sign); });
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
    const signs = [["moths", who.moths, "moth"], ["glass", who.glass, "pane"], ...(who.tolls ?? []).slice().sort((a, b) => a - b).slice(0, 4).map((n) => ["tolls", n, "bell"]), ["count", who.count, "glass"], ["drain", (who.drains ?? []).reduce((sum, { n }) => sum - n, 0), "heart"], ["might", who.might, "fist"], ["surge", who.surge, "fist"], ["firm", who.firm, "shield"], ["frail", who.frail, "frail"], ["smoulder", who.smoulder, "smoulder"], ["wound", who.wound, "wound"], ["dim", who.dim, "dim"], ["thorns", who.thorns, "thorns"], ["sun", who.sun, "star"], ["halo", who.halo, "ring"], ["eye", who.eye, "eye"], ["lamp", who.lamp, "drop"], ["always", who.always, "ring"]].filter(([, n]) => n).concat((who.is ?? []).map(([one_, two, n, c]) => ["trait", n, one_, two, c]));
    const text = signs.map(([name, n, mark]) => name + mark + n).join();
    if (text !== one.text) { one.text = text; one.signs.replaceChildren(...signs.map(([name, n, mark, two, c]) => { const each = sign(icon(mark, c ? `c-${c}` : "") + (two ? icon(two) : ""), `st st-${name}`); each.dataset.sign = name; each.append(make("b", "", String(n))); return each; })); one.signs.style.maxWidth = "none"; one.signs.style.transform = one.signsFor = ""; one.signsWide = one.signs.offsetWidth; }
  }
  function plan(key, who, next) {
    const one = people.get(key);
    one.plan.classList.toggle("sleeps", who.asleep > 0); one.plan.classList.toggle("wont", !!next?.wont);
    if (!who.plan) return;
    const steps = who.plan ?? [], big = steps.some((step) => step.op === "hit" && step.n * step.times >= 24) || steps.some((step) => step.op === "charge");
    const text = (who.asleep > 0) + who.move + JSON.stringify(steps) + (who.more ?? "") + (next && next.hp <= 0 ? "x" : "");
    if (text === one.saidPlan) return;
    one.saidPlan = text;
    one.plan.classList.toggle("big", big);
    const parts = steps.map(({ op, n, times, what: which }) => {
      const each = sign(icon(op === "hit" ? "blade" : signOf[op] ?? "sleep"), `p p-${op}`);
      if (op === "hit") { each.append(make("b", "", times > 1 ? `${n}×${times}` : String(n))); if (who.more) each.append(make("b", "small more", `+${who.more}`)); }   // what it gains where the turn ends without a blaze
      else if (["shade", "foul", "snuff", "chain"].includes(op) && n > 1) each.append(make("b", "", `×${n}`)); else if (op === "steal") each.append(make("b", "", String(n))); else if (op === "give" && times > 1) each.append(make("b", "", `×${times}`)); else if (op === "snuff" && which === "all") each.append(make("b", "", "∗")); if (["guard", "might", "thorns", "guardall", "mightall", "heal", "healall"].includes(op) && n > 0) each.append(make("b", "small", String(n))); if (op === "charge" && n > 0) each.append(make("b", "small", `›${n}`)); if (["guardall", "mightall", "healall"].includes(op)) each.classList.add("p-all");
      return each;
    });
    if (steps.length === 0) parts.push(who.asleep > 0 ? sign(icon("sleep"), "p p-sleep") : make("b", "p", "…"));
    one.plan.replaceChildren(...parts); one.planWide = one.plan.offsetWidth;
    one.plan.setAttribute("aria-label", say("plan.is"));
    for (const part of one.plan.children) part.animate([{ opacity: 0, transform: "scale(1.5)" }, { opacity: 1, transform: "none" }], { duration: 200 });
  }

  /* Follows the bodies on the stage. */
  function follow() {
    const { k, foot } = stage.box, bars = new Map(), kk = Math.max(.82, k); // what is written never grows smaller than this
    if (kk !== measured) { measured = kk; for (const one of people.values()) one.planWide = one.plan.offsetWidth, one.signsWide = one.signs.offsetWidth; }
    for (const [key, one] of people) {
      if (!one.body) continue;
      const wide = Math.max(62 * k, Math.min(key === "me" ? 92 * k : 150 * k, one.body.w * .82)), x = Math.min(stage.box.w - wide / 2 - 8 * k, one.body.x);
      bars.set(key, [x - wide / 2, x + wide / 2, x + one.body.w * (one.body.build?.boss ? .45 : .2)]);
    }
    // No two bars touch: whose is whose is seen by the gap between them. Where they are too many for the width, all grow shorter.
    const row = [...bars].filter(([key]) => !(people.get(key).el.classList.contains("dead"))).map(([, each]) => each).sort((a, b) => a[2] - b[2]), apart = 20 * k, edge = stage.box.w - 8 * k;
    const all = row.reduce((sum, [l, r]) => sum + r - l, 0), room = edge - 22 * k - apart * (row.length - 1), much = Math.min(1, room / all);
    for (const each of row) { const [l, r] = each, half = (r - l) / 2 * much; each[0] = (l + r) / 2 - half; each[1] = (l + r) / 2 + half; }
    for (let i = 1; i < row.length; i++) { const over = row[i - 1][1] + apart - row[i][0]; if (over > 0) { row[i][0] += over; row[i][1] += over; } }
    for (let i = row.length - 1, most = edge; i >= 0; i--) { const over = row[i][1] - most; if (over > 0) { row[i][0] -= over; row[i][1] -= over; } most = row[i][0] - apart; }
    const plans = [];
    for (const [key, one] of people) {
      if (!one.body) continue;
      if (one.away && (one.body.clear ?? 1) > .85 && Math.abs(one.body.dx) < one.body.w * .3) one.away = false;
      if (one.awaySaid !== !!one.away) { one.awaySaid = !!one.away; one.el.classList.toggle("away", one.awaySaid); one.plan.classList.toggle("away", one.awaySaid); }
      const s = stage.spot(one.body), [l, r] = bars.get(key), wide = r - l, x = (l + r) / 2;
      one.el.style.width = `${wide}px`;
      // Its signs have the page's width as far as halfway to the next one's bar: in two rows where they are many, and smaller where that isn't enough.
      const nth = row.indexOf(bars.get(key));
      if (nth >= 0 && one.signsWide > 0) {
        const from = nth > 0 ? (row[nth - 1][1] + l) / 2 + 3 * k : 5, to = nth < row.length - 1 ? (r + row[nth + 1][0]) / 2 - 3 * k : stage.box.w - 5, mark = `${one.text} ${Math.round((to - from) / 3)} ${k}`, css = one.signs.style;
        if (one.signsFor !== mark) {
          one.signsFor = mark; css.left = "0";
          for (const by of [1, .9, .8, .7]) { css.maxWidth = `${(to - from) / by}px`; const each = one.signs.firstChild.offsetHeight, tall = one.signs.offsetHeight; one.signsBy = by; one.rows = Math.round(tall / each); one.signsReal = one.signs.offsetWidth * by; if (one.rows < 3) break; }
          if (one.rows > 1) tell("crowd");
        }
        css.transform = `translateX(${Math.max(from, Math.min(l, to - one.signsReal)) - l}px) scale(${one.signsBy})`;
      }
      one.el.style.transform = `translate(${x - wide / 2}px, ${foot + 13 * k + (one.body.back ? 0 : 0)}px)`;
      const half_ = Math.max(26 * kk, (one.planWide ?? 0) / 2), {  lampX, unit } = stage.box, beside = Math.abs(one.body.x - lampX) > 190 * unit, wants = s.top - (one.body.kind === "brood" ? 29 : 37) * kk, top = Math.max(beside ? stage.box.top - 96 * unit : stage.box.top + 30 * unit, wants);
      // Where its head leaves no room above, it is told before its face. Nothing of it is ever off the page.
      const aside = Math.min(1, Math.max(0, (top - wants) / (30 * kk))) * Math.min(Math.max(76 * k, half_ + 12 * kk), Math.max(one.body.w * .46, half_ + one.body.w * .16)), px = Math.max(half_ + 6 * k, Math.min(stage.box.w - half_ - 6 * k, one.body.x - aside));
      plans.push({ one, x: px, y: top, w: one.planWide ?? 0 });
    }
    // Nor do two foes' plans: the one farther back tells its own higher up.
    plans.sort((a, b) => a.x - b.x).forEach((each, i) => { const last = plans[i - 1]; if (last && each.w && last.w && each.x - last.x < (each.w + last.w) / 2 + 9 * kk && Math.abs(each.y - last.y) < 29 * kk) each.y = Math.max(stage.box.top - 96 * stage.box.unit, last.y - 31 * kk); });
    for (const { one, x, y } of plans) one.plan.style.transform = `translate(${x}px, ${y}px) translateX(-50%)`;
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
      if (each.c === "r" && long >= 4) one.append(sign(icon("dim")), make("b", "", "2")); if (each.c === "s" && long >= 4) one.append(sign(icon("blades", "c-r")), make("b", "", String(tower.whole)));
      if (each.c === "s" && heroOf(run).rule === "glass") one.append(sign(icon("pane", "c-g")), make("b", "", String(Math.floor(much / 2))));
      return one;
    });
    strip.replaceChildren(...parts);
    // Where bells hang from the lantern's end it stands clear of the last of them.
    const bells = Math.min(5, view.fight.tolls?.length ?? 0), { unit, w } = stage.box, half = parts.reduce((sum, each) => sum + each.offsetWidth, (parts.length - 1) * 12) / 2, last = (stage.bellAt(bells - 1, bells) + 24) * unit;
    strip.style.translate = bells > 0 ? `${Math.min(w / 2 - half - 8, Math.max(0, last + half))}px 0` : "";
    told = runsOf(lights.map((c) => ({ c }))).filter((each) => ["r", "s", "a"].includes(each.c)).map((each) => { const long = longOf(run, each); return say(`lamp.${each.c}`, { n: gives(run, each) }) + (long >= 4 ? ` ${say(`lamp.${each.c}Whole`, { n: tower.whole })}` : ""); }).join(" ");
  }

  /* What stands along the top gives way by turns where there is little room: the later keepsakes first, then the empty places for vials. */
  const fit = () => {
    const top = $("top"), all = [...$("keeps").querySelectorAll("i")], more = $("keeps").querySelector("b"); if (top.hidden) return;
    const show = (n) => { all.forEach((one, i) => { one.style.display = i < n ? "" : "none"; }); if (more) { more.textContent = `+${all.length - n}`; more.style.display = n < all.length ? "block" : "none"; } };
    top.classList.remove("snug", "close"); $("vials").classList.remove("tight"); let n = Math.min(all.length, Math.max(3, Math.floor((innerWidth - 330) / 32)));
    $("vials").style.setProperty("--wide", "34px"); // the least they take where the rest needs the room
    // How far the last of them reaches past where the menu stands, which never moves.
    const past = () => { const end = $("menu").getBoundingClientRect(), ltr = getComputedStyle(top).direction === "ltr"; return Math.max(...[...top.children].filter((one) => one.id !== "menu" && one.getClientRects().length > 0).map((one) => { const is = one.getBoundingClientRect(); return ltr ? is.right - end.left : end.right - is.left; })); };
    show(n); const over = () => past() > .5;
    while (n > 1 && over()) show(--n);
    if (over()) { $("vials").classList.add("tight"); while (n < Math.min(3, all.length)) { show(n + 1); if (over()) { show(n); break; } n++; } }
    $("keeps").classList.remove("piled"); if (n > 0 && over()) { show(1); $("keeps").classList.toggle("piled", all.length > 1); }
    if (over()) top.classList.add("close"); if (over()) top.classList.add("snug");
    // What is left over goes to the vials, for a finger to find.
    const vials = $("vials"), seen_ = [...vials.children].filter((one) => one.getClientRects().length > 0); vials.style.setProperty("--wide", "");
    if (seen_.length > 0) vials.style.setProperty("--wide", `${Math.max(25, Math.min(44, Math.floor((vials.clientWidth + $("space").clientWidth - Math.max(0, past())) / seen_.length)))}px`);
  };
  return {
    follow,
    /** What the lantern would do, in words. */
    get told() { return told; },
    /** Which parts there are yet: what wasn't met isn't on the page. */
    parts(next) { seen = { ...seen, ...next }; for (const [name, on] of Object.entries(next)) document.body.classList.toggle(`no-${name}`, !on); },
    get seen() { return seen; },
    draw(run, view, next = null) {
      shown = view; ahead = next;
      $("floor").textContent = view.floor > 0 ? say("floor.of", { n: view.floor, all: topOf(run) }) : "";
      $("coins").lastChild.textContent = view.coins;
      const f = view.fight;
      if (!f) { for (const key of [...people.keys()]) drop(key); what(run, view); return; }
      person("me", stage.bodies.wick, { hp: view.hp, most: view.most, guard: f.guard, might: f.might, surge: f.surge, firm: f.firm, thorns: f.thorns, frail: f.frail, dim: f.dim, sun: f.sun, halo: f.halo, eye: f.eye, lamp: f.lamp, drains: f.drains, moths: f.moths, glass: f.glass, tolls: f.tolls, always: f.always }, next?.me);
      f.foes.forEach((foe, i) => { if (stage.bodies.foes[i]) { person(i, stage.bodies.foes[i], foe, next?.foes?.[i]); plan(i, foe, next?.foes?.[i]); } });
      for (const key of [...people.keys()]) if (key !== "me" && !stage.bodies.foes[key]) drop(key);
      const meGuard = people.get("me"); meGuard.n.textContent = next ? next.guard : f.guard; meGuard.guard.classList.toggle("none", !(next ? next.guard : f.guard)); meGuard.guard.classList.toggle("ahead", !!next && next.guard !== f.guard);
      $("oil-n").textContent = f.oil; $("pot").style.setProperty("--full", Math.min(1, f.oil / 3)); $("pot").classList.toggle("dry", f.oil === 0);
      $("draw-n").textContent = f.draw; $("spent-n").textContent = f.spent;
      what(run, view); follow();
    },
    get view() { return shown; },
    vials(list, slots = room) {
      room = slots; $("vials").style.setProperty("--slots", slots); $("vials").classList.toggle("many", slots > 3);
      $("vials").replaceChildren(...Array.from({ length: slots }, (_, i) => {
        const one = make("button", `vial${list[i] ? "" : " none"}`); 
        if (list[i]) { one.append(dress(make("i"), `vial-${list[i]}`)); one.setAttribute("aria-label", vialName(list[i])); one.addEventListener("click", () => tell("vial", i)); }
        else { one.setAttribute("aria-label", say("vial.none")); one.addEventListener("click", () => tell("novial")); }
        return one;
      })); fit();
    },
    keeps(list) {
      $("keeps").replaceChildren(...list.map((keep) => { const one = dress(make("i"), `keep-${keep}`); one.dataset.keep = keep; one.title = keepName(keep); return one; }), make("b", "", ""));
      $("keeps").hidden = list.length === 0; $("keeps").setAttribute("aria-label", say("keeps")); fit();
    },
    fit,
    /** A number leaps up and is gone. */
    number(x, y, text, name = "", size = 24, drift = 0) {
      // Several at one place in a moment stand one over another, so that no two are read as one.
      const now = stage.clock, { k } = stage.box; said = said.filter((each) => now - each.at < .52);
      // After a great one a small one is smaller still, so that the great one is what is read.
      const near = said.filter((each) => Math.abs(each.x - x) < 80 * k && Math.abs(each.y - y) < 90 * k); if (name !== "mine" && name !== "held" && near.some((each) => each.size > size * 1.25)) size = Math.max(20, size * .8);
      const taken = near.map((each) => each.slot), slot = [0, 1, 2, 3, 4].find((each) => !taken.includes(each)) ?? 0;
      said.push({ x, y, slot, size, at: now }); const tallest = Math.max(size, ...near.map((each) => each.size));
      if (name === "mine" || name === "held") { x += slot % 3 * 40 * k; y -= Math.floor(slot / 3) * 34 * k; } else { x += slot % 2 * 10 * k; y -= slot * Math.max(28, tallest * .98) * k; }
      const half = Math.max(26, size * 1.12 * (.3 * String(text).length + (name === "held" ? .55 : 0)) + 6) * k; { const z = stage.room.zoom ?? 1, at = stage.room.zoomX ?? 0, least = at - (at - half * z) / z, most = at + (stage.box.w - half * z - at) / z; x = Math.max(least, Math.min(most, x)); }
      const one = make("b", `n ${name}`, String(text));
      if (name === "held") one.prepend(sign(icon("shield"), "at"));
      one.style.cssText = `left:${x}px;top:${y}px;font-size:${size * stage.box.k}px`;
      numbers.append(one);
      one.animate([{ transform: "translate(-50%,-50%) scale(1.55)", opacity: 1 }, { transform: `translate(calc(-50% + ${drift * .3}px),calc(-50% - ${26 * k}px)) scale(1.12)`, opacity: 1, offset: .16, easing: "ease-out" }, { transform: `translate(calc(-50% + ${drift * .6}px),calc(-50% - ${38 * k}px)) scale(1)`, opacity: 1, offset: .55 }, { transform: `translate(calc(-50% + ${drift}px),calc(-50% - ${18 * k}px)) scale(.86)`, opacity: 0 }], { duration: 760, fill: "forwards" }).onfinish = () => one.remove();
    },
    /** What hangs over one is still for a moment. */
    hush(key) { people.get(key)?.plan.animate([{ opacity: 0 }, { opacity: 0, offset: .7 }, { opacity: 1 }], 620); },
    light(index) { for (const [key, one] of people) one.el.classList.toggle("aimed", key === index); },
    /** Who comes in brings what is told of them along: it is seen when they stand there. */
    coming() { for (const one of people.values()) one.away = true; follow(); },
    clear() { for (const key of [...people.keys()]) drop(key); numbers.replaceChildren(); },
  };
}
