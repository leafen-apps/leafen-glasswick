// Everything between the fights: the title, the map, what is won and chosen,
// and the end. Each draws itself from the run and answers with a move.
import { cardName, cardOf, cardText } from "./cards.js";
import { make, press, sign, wait } from "./dom.js";
import { icon } from "./icons.js";
import { climbedOf, actOf, bossOf, can, face, floorsOf, topOf, leaves, mapOf, more, runsOf, score, tower, ways, waysOf, bankedOf, lanternSize } from "./rules/rules.js";
import { drawRanking, drawResults } from "./shared/ranking.js";
import { dress, painted, portrait } from "./stage/art.js";
import { keepName, keepText, needText, nightName, nightText, twistText, vialName, vialText, wayText } from "./ways.js";

const picture = (name, className = "pic") => dress(make("i", className), name);
const nth = [...tower.nights.keys()];
/** The climbs that teach, one after another. */
/* All the steps by which one who may go to the open places of a floor comes to a place above. */
function waysTo(map, from, open, floor, lane) {
  const up = new Set(open.map((to) => `${from}.${to}`)), steps = [];
  for (let at = from; at < floor; at++) map[at].forEach((spot, i) => { if (up.has(`${at}.${i}`)) for (const to of spot.to) { up.add(`${at + 1}.${to}`); steps.push([at, i, to]); } });
  const back = new Set([`${floor}.${lane}`]), found = [];
  for (const [at, i, to] of steps.reverse()) if (back.has(`${at + 1}.${to}`)) { back.add(`${at}.${i}`); found.push(`${at}.${i}.${to}`); }
  return found;
}
export const lessons = ["first", "second", "third", "fourth"];
let carried = []; // the deck a learning climb was won with
export const heroes = () => Object.keys(tower.heroes ?? { wick: 1 });

export function openScreens({ $, say, move, sound, app }) {
  const panel = $("panel");
  function show(name, ...inside) {
    panel.className = name; panel.hidden = false;
    panel.replaceChildren(make("div", "in", ...inside)); panel.scrollTop = 0;
    panel.style.animation = "none"; void panel.offsetWidth; panel.style.animation = "";
  }
  /* The lighting of the great lantern is seen before anything is written over it; a press brings all of it about at once. */
  async function seen(lit) {
    if (!lit) return;
    const one = panel.firstChild; panel.classList.add("unseen"); let does; const pressed = new Promise((done) => { does = () => { lit.end(); done(); }; });
    addEventListener("pointerdown", does); addEventListener("keydown", does);
    await Promise.race([wait(lit.time), pressed]); removeEventListener("pointerdown", does); removeEventListener("keydown", does);
    if (panel.firstChild !== one) return;
    // The press that hurried it is not one on what comes up under the finger.
    panel.style.animation = "none"; void panel.offsetWidth; panel.style.animation = "come .6s ease-out both"; panel.classList.remove("unseen"); panel.classList.add("fresh"); setTimeout(() => panel.classList.remove("fresh"), 350);
  }
  const hide = () => { panel.hidden = true; panel.replaceChildren(); };
  const head = (title, line) => [make("h2", "", title), line && make("p", "line", line)];
  /* The cards it makes, which are told with it. */
  const madeBy = (card) => { const found = new Set(), look = (step) => { if (!Array.isArray(step)) return; if (step[0] === "make" && tower.cards[step[1]]) found.add(step[1]); step.forEach(look); }; look(face(card).do); return [...found].filter((each) => each !== card); };
  const choice = ({ pic, mark, name, text, cost, run, does, able = true }) => {
    const words = make("span", "", make("b", "", name), text && make("small", "", text)), one = make("button", "choice", pic && picture(pic), mark && sign(icon(mark), "i-hold"), words);
    if (mark) one.querySelector(".i-hold").replaceWith(...sign(icon(mark)).children);
    if (cost !== undefined) one.append(make("span", `cost${run && cost > run.coins ? " dear" : ""}`, String(cost)));
    one.disabled = !able; one.addEventListener("click", () => { sound.press(); does(); });
    return one;
  };
  const go = (text, does) => press(make("button", "go", text), () => { sound.press(); does(); });
  const plain = (text, does) => press(make("button", "plain", text), does);
  const tellOf = (card) => { const is = face(card), box = make("div", "told-of", make("h3", "", cardName(card)), make("span", "", cardText(card))); void is; return box; };

  const bossSign = (kind) => painted(`sign-${kind}`) ? `sign-${kind}` : "sign-nighteater";
  /* The ember that lies where one may rest, or in a chest. */

  /** Any of the deck, to look through or to choose from. */
  function deckGrid(run, { takes = null, chose = null } = {}) {
    const grid = make("div", "deck");
    run.deck.map((card, i) => ({ card, i })).sort((a, b) => face(a.card).c.localeCompare(face(b.card).c) || a.card.localeCompare(b.card)).forEach(({ card, i }) => {
      const one = cardOf(card), able = !takes || takes(i);
      one.classList.toggle("cant", !able);
      one.addEventListener("click", () => { if (!able) { one.classList.remove("no"); void one.offsetWidth; one.classList.add("no"); sound.press(); app.tell(say("choose.not")); return; } for (const each of grid.children) each.classList.toggle("chosen", each === one); sound.lift(); chose?.(card, i, one); });
      grid.append(one);
    });
    return grid;
  }
  function chooseCard(run, what, { back, does }) {
    // How many are still to be chosen, this one with them.
    const next = run.todo[0], left = 1 + (next?.[0] === "choose" && next[1] === what ? next[2] ?? 1 : 0);
    const foot = make("div", "bar-foot"), line = say(`choose.${what}Line`);
    const grid = deckGrid(run, {
      takes: (i) => can({ ...run, at: "choose", choose: what }, `h${i}`),
      chose: (card, i) => foot.replaceChildren(...(what === "polish" ? [make("div", "pair", cardOf(card, { tag: "span" }), "›", cardOf(`${card}+`, { tag: "span" })), make("p", "line", cardText(`${card}+`))] : [tellOf(card)]), go(say(`choose.${what}`), () => does(i)), ...(back ? [plain(say("back"), back)] : [])),
    });
    if (back) foot.append(plain(say("back"), back));
    show("choose", ...head(say(`choose.${what}`), !back && left > 1 ? `${line} ${say("choose.left", { count: left })}` : line), grid, foot);
  }

  /* The name in amber glass; the point of its i is a flame. */
  function nameOn(name) {
    const one = make("h1", ""), i = name.indexOf("i"); one.setAttribute("aria-label", name);
    if (i < 0) { one.append(make("span", "glass", name)); return one; }
    const flame = make("span", "point"); flame.append(...sign(icon("flame")).childNodes);
    const stem = make("span", "stem", make("span", "glass", "\u0131"), flame);
    // Wax has run down from where it burns.
    const wax = make("span", "wax"); wax.innerHTML = `<svg viewBox="0 0 60 40"><path d="M2 4C10 1 20 3 28 2S50 1 58 4c1 3-1 5-4 5-2 0-2 4-3 9-1 4-5 4-5 0 0-5 0-9-3-9-2 0-3 6-3 16 0 6 1 11-3 11s-4-5-3-11c0-9 0-15-3-15-3-1-3 3-4 8 0 4-5 4-5-1 0-4 0-7-4-7s-3 0-3 3c0 4-4 4-4 0 0-3-4-4-3-10z"/></svg>`; stem.append(wax);
    one.append(make("span", "glass", name.slice(0, i)), stem, make("span", "glass", name.slice(i + 1)));
    for (const each of one.children) each.setAttribute("aria-hidden", "true");
    return one;
  }
  /* Who it was, and how little or much it had left. */
  function fellTo(run, last) {
    if (!last?.by || run.hp > 0) return null;
    const foe = run.fight?.foes[last.at], told = make("span", "", make("b", "", say("over.by", { foe: say(`foe.${last.by}`), n: last.n, held: last.held })));
    if (foe?.kind === last.by && foe.hp > 0) { const fill = make("i", "fill"); fill.style.width = `${Math.max(2, foe.hp / foe.most * 100)}%`; told.append(make("div", "left", make("span", "bar", fill), make("b", "", say("floor.of", { n: foe.hp, all: foe.most })))); }
    return make("div", "fell", portrait(tower.foes[last.by].art ?? last.by), told);
  }
  /* The greatest blaze, with the flames it was made of. */
  function blazeRow(run, last, n) {
    const said = make("span", "", say("over.light", { n: run.best }));
    if (last?.lights) { const lamp = sign(runsOf(last.lights.map((c) => ({ c }))).flatMap((each) => Array(each.n).fill(`<span class="c-${each.c}">${icon("flame")}</span>`)).join(""), "lamp"); lamp.setAttribute("aria-hidden", "true"); said.append(lamp); }
    return make("div", "", said, n === undefined ? null : make("b", "", String(n)));
  }
  /* The best of each kind, the day's towers by themselves; under them all that was climbed, on any of them. */
  function stats({ records, day }) {
    const stat = (n, name) => make("div", "", make("b", "", n ? String(n) : "–"), make("small", "", name)), best = (n, name) => stat(n, `${say("records.best")} · ${say(name)}`);
    return make("div", "", make("div", "stats bests", best(records.climbs?.tower?.best ?? records.best, "climb.tower"), best(records.climbs?.full?.best, "climb.full"), best(day?.best, "day.title")), make("div", "stats", stat(records.runs, say("records.runs")), stat(records.wins, say("records.wins"))));
  }
  const screens = {
    hide,
    get shown() { return !panel.hidden; },
    /* The way up, all of it seen from the start. */
    map(run) {
      const whole = mapOf(run), open = ways(run), { act, before, floors: all } = actOf(run, Math.min(floorsOf(run), run.path.length + 1)), map = whole.slice(before, before + all), w = innerWidth, h = innerHeight - app.box.top, sparks = tower.climbs[run.climb].sparks && topOf(run) !== "∞";
      const box = make("div", "tower"), wide = Math.max(Math.min(w, 330), Math.min(w * 1.02, 560, h * .6)), high = Math.max(wide * (all > 6 ? 2 : 1.3), all * 58 / .8);
      Object.assign(box.style, { width: `${wide}px`, height: `${high}px` });
      const place = (floor, lane) => { const lanes = map[floor].length, step = high * .79 / (all - 1); const seedy = ((run.seed >> (floor * 3 + lane)) % 5 - 2) * 4; return [wide * (.5 + (lane - (lanes - 1) / 2) * (lanes > 3 ? .222 : .26)) + (lanes === 1 ? 0 : seedy), high * .912 - floor * step - (floor === all - 1 ? Math.min(step * .12, 12) + (all > 10 ? 14 : 0) : 0) + (lanes === 1 ? 0 : seedy * -.7)]; };
      let paths = ""; const trail = [];
      map.forEach((row, floor) => row.forEach((spot, lane) => { for (const to of map[floor + 1] ? spot.to : []) { const at_ = floor + before, [x, y] = place(floor, lane), [x2, y2] = place(floor + 1, to), gone = run.path[at_] === lane && run.path[at_ + 1] === to; if (gone) trail.push([x, y, x2, y2]); const able = run.path.length === at_ + 1 && run.path[at_] === lane; paths += `<path data-way="${floor}.${lane}.${to}" class="${gone ? "gone" : able ? "can" : ""}" d="M${x} ${y - 22}Q${x} ${(y + y2) / 2} ${x2} ${y2 + 22}"/>`; } }));
      // The way that was climbed is one line, up from the floor below, as light has run along it.
      const first = place(0, run.path[before] ?? 0), went = run.path.length > before ? `M${first[0]} ${first[1] + 24}L${first[0]} ${first[1]}${trail.map(([x, y, x2, y2]) => `C${x} ${(y + y2) / 2} ${x2} ${(y + y2) / 2} ${x2} ${y2}`).join("")}` : "";
      box.insertAdjacentHTML("beforeend", `<svg class="paths" viewBox="0 0 ${wide} ${high}">${paths}${["shine", "glow", "core"].map((name) => `<path class="trail ${name}" d="${went}"/>`).join("")}</svg>`);
      const cold = more(run, "cold") > 0; // a chest stands where one would have rested
      map.forEach((row, floor) => row.forEach((is, lane) => {
        const at_ = floor + before, [x, y] = place(floor, lane), able = at_ === run.path.length && open.includes(lane), gone = run.path[at_] === lane, spot = is.kind === "rest" && cold ? { ...is, kind: "chest" } : is;
        const one = make(able ? "button" : "span", `at ${spot.kind}${able ? " can" : ""}${gone ? " gone" : ""}${gone && at_ === run.path.length - 1 ? " here" : ""}${at_ < run.path.length && !gone ? " missed" : ""}`, picture(spot.kind === "boss" ? bossSign(bossOf(run, act)) : `sign-${spot.kind}`, ""));
        if (sparks && act < 4 && !run.sparks.includes(act) && at_ >= run.path.length && ["elite", "boss"].includes(spot.kind)) one.append(sign(icon("ember"), "spark"));
        Object.assign(one.style, { left: `${x}px`, top: `${y}px` });
        if (able) { one.setAttribute("aria-label", say(`place.${spot.kind}`)); one.addEventListener("click", () => { sound.step(); move(`g${lane}`); }); } else { one.title = say(`place.${spot.kind}`); one.addEventListener("click", () => { panel.querySelector(".map-line").textContent = say(`place.${spot.kind}`); }); }
        if (gone) one.append(picture("sign-candle", "lit"));
        // Every way up to a place is lit while one points at it, and to what is touched.
        const lit = (on) => { for (const each of box.querySelectorAll(".paths .way")) each.classList.remove("way"); if (on) for (const key of waysTo(map, run.path.length - before, open, floor, lane)) box.querySelector(`[data-way="${key}"]`)?.classList.add("way"); };
        if (at_ > run.path.length) { one.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") lit(true); }); one.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") lit(false); }); one.addEventListener("click", () => lit(true)); }
        box.append(one);
      }));
      box.dataset.act = act; if (painted(`map-${act}`)) box.style.setProperty("--map", `url("${new URL(`./art/map-${act}.webp`, import.meta.url).href}")`);
      const line_ = make("p", "map-line", tower.climbs[run.climb].acts ? make("b", "", `${say(`act.${act}`)}. `) : "", run.path.length === 0 ? say("map.first") : say(open.length > 1 ? "map.next" : "map.only"), sparks && run.sparks.length > 0 ? ` ${say("spark.have", { n: run.sparks.length })}` : "");
      show("map", box, line_);
      // Where it can't be seen whole, it stands at where one is.
      if (high > h + 4) { panel.classList.add("long"); panel.scrollTop = place(Math.max(0, run.path.length - before - 1), 0)[1] - h * .62; }
    },
    twist(run) {
      show("twist", ...head(say("twist.title"), say("twist.line")), make("div", "choices", ...run.offer.map((twist, i) => choice({ pic: twistArt[twist], name: say(`twist.${twist}.name`), text: twistText(twist), does: () => move(`z${i}`) }))));
    },
    /* One of three. */
    cards(run) {
      const told = make("div", "told-of", make("span", "", say("cards.line"))), take = go(say("cards.take"), () => { if (chosen >= 0) move(`c${chosen}`); }), row = make("div", "three");
      let chosen = -1; take.disabled = true;
      // At the foot of the next tower: those of the cards taken in the last one, or three of what was there.
      const along = run.floor === 0 && tower.climbs[run.climb].bring, own = along ? run.offer.map((_, i) => i).filter((i) => carried.includes(run.offer[i])) : null, three = along && own.length === 0 ? ["r", "s", "a"].map((c, n) => { const all = run.offer.map((_, i) => i).filter((i) => !run.offer[i].endsWith("+") && face(run.offer[i]).c === c); return all[(run.seed + n) % all.length]; }) : own;
      run.offer.forEach((card, i) => {
        if (along && !three.includes(i)) return;
        const one = cardOf(card), place = make("div", "one", one, make("small", "", cardText(card)));
        place.addEventListener("click", () => { if (chosen === i) { move(`c${i}`); return; } chosen = i; sound.lift(); for (const each of row.children) { each.classList.toggle("chosen", each === place); each.firstChild.classList.toggle("chosen", each === place); } const is = face(card), same = run.deck.filter((each) => face(each).c === is.c).length; told.replaceChildren(make("h3", "", cardName(card)), make("span", "does-it", cardText(card)), make("small", "", say("cards.have", { count: same, color: say(`color.${is.c}`) }) + (is.c === "a" && lessons.includes(run.climb) ? ` ${say("lamp.a", { n: 1 })}` : ""))); const out = leaves(run, card); if (out >= 0) told.append(make("small", "", say("cards.trade", { card: cardName(run.deck[out]) }))); told.append(...madeBy(card).map((made) => make("small", "", `${cardName(made)}: ${cardText(made)}`))); take.disabled = false; });
        row.append(place);
      });
      if (row.children.length > 3) row.classList.add("wide", ...(row.children.length === 4 ? ["four"] : []));
      show("cards", ...head(say(along ? "cards.bring" : "cards.title")), row, make("div", "bar-foot", told, take, can(run, "c") ? plain(say("cards.none"), () => move("c")) : null));
      sound.card();
    },
    keep(run) {
      show("keep", picture("place-chest-tall", "scene"), ...head(say("keep.title")), make("div", "choices", ...run.given.map((keep, i) => choice({ pic: `keep-${keep}`, name: keepName(keep), text: keepText(keep), does: () => move(`k${i}`) }))), lessons.includes(run.climb) ? null : plain(say("keep.none"), () => move("k")));
      sound.keep();
    },
    rest(run) {
      // Who can't rest is told what it was that took it.
      const closed = (what) => { const twist = run.twists.find((each) => tower.twists[each].more?.[what]), keep = run.keeps.find((each) => tower.keeps[each].more?.[what]); return `${twist ? `${say(`twist.${twist}.name`)}: ` : keep ? `${keepName(keep)}: ` : ""}${say(`more.${what}`)}`; };
      const rows = [choice({ pic: "act-heal", name: say("rest.heal"), able: can(run, "r"), text: can(run, "r") ? say("rest.healText", { n: Math.min(run.most - run.hp, Math.floor(run.most * Math.max(0, 30 + more(run, "rest") - (tower.climbs[run.climb].start ? 0 : tower.nights[run.night].cold ?? 0)) / 100)), hp: run.hp, most: run.most }) : closed("norest"), does: () => { sound.rest(); move("r"); } }),
        choice({ pic: "act-polish", name: say("rest.polish"), text: more(run, "nopolish") ? closed("nopolish") : say("rest.polishText"), able: run.deck.some((_, i) => can(run, `u${i}`)), does: () => chooseCard(run, "polish", { back: () => screens.rest(run), does: (i) => { sound.polish(); move(`u${i}`); } }) })];
      if (!lessons.slice(0, 3).includes(run.climb)) rows.push(choice({ pic: "act-bank", name: say("rest.bank"), text: `${say("way.heal", { n: Math.min(run.most - run.hp, Math.floor(run.most / 10)) })} ${say("way.embers", { count: Math.min(bankedOf(run), lanternSize(run) - 1) })}`, does: () => { sound.rest(); move("s"); } }));
      show("rest", picture(painted(`place-rest-${run.hero}-tall`) ? `place-rest-${run.hero}-tall` : "place-rest-tall", "scene"), ...head(say("rest.title")), make("div", "choices", ...rows));
    },
    shop(run) {
      const { shop } = run, told = make("div", "told-of quiet", make("span", "", say("shop.line"))), row = make("div", "three"); row.style.setProperty("--card", "min(21vw, 20vh, 138px)");
      // Nothing is bought at the first press: what it is comes with its price, and that buys it.
      const offer = (name, text, buy) => { told.classList.remove("quiet"); told.classList.add("sells"); told.replaceChildren(make("div", "", make("h3", "", name), make("span", "", text)), buy); };
      // Under a mouse it is told what a card does before it is pressed.
      const glance = (one, name) => one.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse" && !panel.querySelector(".chosen")) offer(cardName(name), cardText(name), ""); });
      const short = (cost) => cost > run.coins ? make("b", "lacks", say("way.needCoins", { n: cost })) : null;
      const sold = (sort, make_) => (item, i) => { if (!item.cost) return null; const { pic, name, text } = make_(item.name), able = can(run, `${sort}${i}`), one = choice({ pic, name, text, cost: item.cost, run, does: () => { for (const each of panel.querySelectorAll(".chosen")) each.classList.remove("chosen"); one.classList.add("chosen"); sound.lift(); const buy = go(say("shop.buy", { n: item.cost }), () => { sound.coin(); move(`${sort}${i}`); }); offer(name, text, short(item.cost) ?? (able ? buy : make("b", "lacks", say("vial.full")))); } }); one.classList.toggle("dim", !able); return one; };
      shop.cards.forEach((item, i) => {
        const box = make("div", "", cardOf(item.name), make("span", `cost${item.cost > run.coins ? " dear" : ""}`, item.cost ? String(item.cost) : "·"));
        Object.assign(box.style, { display: "grid", justifyItems: "center", gap: "4px" }); const price = box.lastChild; Object.assign(price.style, { display: "inline-flex", gap: "4px", font: "800 17px var(--cut)" });
        const one = box.firstChild;
        if (!item.cost) { box.style.visibility = "hidden"; }
        glance(one, item.name);
        one.addEventListener("click", () => { for (const each of panel.querySelectorAll(".chosen")) each.classList.remove("chosen"); one.classList.add("chosen"); sound.lift(); const buy = go(say("shop.buy", { n: item.cost }), () => { sound.coin(); move(`b${i}`); }); buy.disabled = !can(run, `b${i}`); offer(cardName(item.name), cardText(item.name), short(item.cost) ?? buy); });
        row.append(box);
      });
      const goods = [
        ...shop.keeps.map(sold("w", (name) => ({ pic: `keep-${name}`, name: keepName(name), text: keepText(name) }))),
        ...shop.vials.map(sold("v", (name) => ({ pic: `vial-${name}`, name: vialName(name), text: vialText(name) }))),
        shop.cut ? choice({ pic: "act-cut", name: say("shop.cut"), text: say("shop.cutText"), cost: shop.cut, run, able: shop.cut > run.coins || run.deck.some((_, i) => can(run, `t${i}`)), does: () => shop.cut > run.coins ? offer(say("shop.cut"), say("shop.cutText"), short(shop.cut)) : chooseCard(run, "cut", { back: () => screens.shop(run), does: (i) => { sound.coin(); move(`t${i}`); } }) }) : null,
      ].filter(Boolean);
      if (shop.cut > run.coins) goods.at(-1).classList.add("dim");
      goods.sort((a, b) => a.matches(".dim, :disabled") - b.matches(".dim, :disabled"));
      // Only the wares roll: what one of them is, and the way out, stay in sight.
      const rolled = panel.classList.contains("shop") ? Math.max(panel.querySelector(".wares")?.scrollTop ?? 0, panel.querySelector(".choices2")?.scrollTop ?? 0) : 0, wares = make("div", "wares", row, make("div", "choices choices2", ...goods));
      show("shop", picture("place-shop-tall", "scene"), ...head(say("shop.title")), wares, told, make("div", "bar-foot", go(say("shop.leave"), () => move("n"))));
      panel.classList.toggle("many", shop.cards.length > 4); panel.classList.toggle("few", goods.length < 2); panel.classList.toggle("trio", shop.cards.length < 4 && goods.length < 3); panel.classList.toggle("quad", shop.cards.length === 4 && goods.length < 2); row.classList.toggle("five", shop.cards.length === 5); wares.scrollTop = rolled; wares.querySelector(".choices2").scrollTop = rolled;
      // What lies farther down shows itself small at the edge until one has gone there.
      const below = make("button", "farther", ...goods.slice(0, 5).map((one) => one.querySelector(".pic")?.cloneNode(true)).filter(Boolean), sign(icon("back"), "turn"));
      below.tabIndex = -1; below.setAttribute("aria-hidden", "true"); below.addEventListener("click", () => wares.scrollBy({ top: wares.clientHeight * .7, behavior: "smooth" })); wares.append(below);
      const look = () => { // held upright it has a row of its own under the wares, so that it hides none of them
        const upright = !document.body.classList.contains("pc"); if (upright && below.parentNode === wares) wares.after(below); else if (!upright && below.parentNode !== wares) wares.append(below);
        below.classList.toggle("off", goods.length === 0 || wares.scrollHeight - wares.scrollTop - wares.clientHeight < 40); };
      wares.addEventListener("scroll", look); look(); new ResizeObserver(look).observe(wares);
    },
    event(run) {
      const { event } = run, rows = waysOf(run).map((way, i) => choice({ pic: picOf(way.do), name: say(`event.${event}.${i}`), text: [needText(way.need, way.do), wayText(way.do)].filter(Boolean).join(" "), able: can(run, `o${i}`), does: () => { sound.press(); move(`o${i}`); } }));
      const page = tower.events[event].art ?? event; show("event", picture(`place-${page}-tall`, "scene"), ...head(say(`event.${event}.name`), say(`event.${event}.line`)), make("div", "choices", ...rows));
    },
    /* What came of a meeting, shown where it was: one thing after another. */
    came(event, list) {
      const page = tower.events[event].art ?? event, rows = list.slice(0, 5).map(({ pic, card, name, text, bad }, i) => {
        const seen_ = card ? cardOf(card, { tag: "div" }) : picture(pic, "pic"), one = make("div", `got${bad ? " bad" : ""}`, seen_, make("span", "", name && make("b", "", name), text)); one.style.setProperty("--nth", i); return one; });
      show("event came", picture(`place-${page}-tall`, "scene"), make("h2", "", say(`event.${event}.name`)), make("div", `gots n${rows.length}`, ...rows)); panel.setAttribute("role", "status");
      return new Promise((done) => {
        const end = (press_) => { clearTimeout(timer); removeEventListener("pointerdown", end); removeEventListener("keydown", end); panel.removeAttribute("role"); done(); void press_; };
        // What has more to read stays longer.
        const timer = setTimeout(end, Math.min(3600, 1150 + rows.length * 250 + list.reduce((sum, { text }) => sum + text.length, 0) * 14));
        setTimeout(() => { addEventListener("pointerdown", end); addEventListener("keydown", end); }, 120);
      });
    },
    nameOn, carries: () => carried.length > 0, carry(deck) { carried = [...deck]; },
    choose(run) { chooseCard(run, run.choose, { does: (i) => { if (run.choose === "polish") sound.polish(); move(`h${i}`); } }); },

    stats,
    /* The end of a climb. */
    async over(run, { slot, best, last, next, lit }) {
      const learnt = lessons.slice(0, 3).includes(run.climb), plan = tower.climbs[run.climb];
      if (run.won && tower.climbs[run.climb].start) carried = [...run.deck];
      if (learnt) {
        show(run.won ? "over won" : "over", ...head(say(run.won ? `over.${run.climb}` : "over.lost"), say(run.won ? `over.${run.climb}Line` : run.climb === "fourth" ? "over.fourthLost" : "over.lessonLost")), run.won ? null : fellTo(run, last), run.won || run.best === 0 ? null : make("div", "sum", blazeRow(run, last)), go(say(run.won ? "over.higher" : run.climb === "fourth" ? "title.climb" : "over.again"), next), plain(say("over.title"), () => app.title()));
        if (run.won) await seen(lit);
        return;
      }
      // A climb to learn by isn't counted, and so shows no score.
      const lesson = lessons.includes(run.climb), total = score(run), count = make("p", "count", "0"), night = tower.nights[run.night], climbed = climbedOf(run);
      const lines = [[say("over.floors", { n: say("floor.of", { n: climbed, all: topOf(run) }) }), climbed * 100], [say("over.light", { n: run.best }), Math.min(run.best, plan.light ?? 150) * 2]];
      if (run.sparks.length > 0) lines.push([say("over.sparks", { n: run.sparks.length }), run.sparks.length * 100]);
      if (run.won) lines.push([say("over.top"), run.floor > 50 ? 2000 : 500], [say("over.life", { n: run.hp }), Math.floor(run.hp * 600 / Math.max(1, run.most))], [say("over.quick", { count: run.turns }), Math.max(0, (plan.par ?? 60) - run.turns) * 10]);
      if (run.night > 0) lines.push([nightName(run.night), `×${night.pay / 100}`]);
      const sum = make("div", "sum", ...lines.map(([name, n], i) => i === 1 ? blazeRow(run, last, n) : make("div", "", make("span", "", name), make("b", "", String(n)))));
      // Told against climbs of the same kind alone, and which those are.
      const told = best === undefined || total === best ? "" : total > best ? say("over.newBest") : say("over.toBest", { n: best - total }), against = told && `${say(slot === "day" ? "day.title" : `climb.${run.climb}`)} · ${told}`;
      show(run.won ? "over won" : "over", ...head(run.won ? say("over.won") : say("over.lost"), run.won ? say(run.climb === "tower" ? `over.end.${run.hero}` : "over.wonLine") : run.climb === "fourth" ? say("over.fourthLost") : ""), run.won ? null : fellTo(run, last), lesson ? null : count, lesson || !against ? null : make("p", "line", against), lesson ? run.won || run.best === 0 ? null : make("div", "sum", blazeRow(run, last)) : sum,
        go(slot === "day" ? say("over.title") : say(run.climb !== "fourth" ? "over.again" : run.won ? "over.higher" : "title.climb"), slot === "day" ? () => app.title() : next), slot === "day" ? null : plain(say("over.title"), () => app.title()), plain(say("deck.see", { count: run.deck.length }), () => app.deck(run)));
      // The great lantern is seen before it is counted.
      if (run.won) await seen(lit);
      let left = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 24;
      panel.addEventListener("pointerdown", () => { left = 0; }, { once: true });
      for (let i = 1; i <= 24 && left > 0; i++) { count.textContent = Math.round(total * i / 24); await wait(.045); }
      count.textContent = total;
    },
    deckGrid,
    /** The deeds done on the way, told at the climb's end: the last three, and how many more the book has. */
    deeds(done) {
      if (!panel.classList.contains("over") || done.length === 0) return;
      const box = panel.querySelector(".deeds") ?? make("div", "deeds"); box.replaceChildren(make("h3", "", say("over.deeds"), done.length > 3 && make("small", "", ` +${done.length - 3}`)), ...done.slice(-3).reverse().map((name) => make("p", "", make("b", "", say(`deed.${name}.name`)), ` · ${say(`deed.${name}.text`)}`)));
      if (!box.parentNode) panel.querySelector(".sum")?.after(box);
    },

    /** What there is to choose on the first screen is folded in again. */
    fold() { unfolded = false; },

    /* The first screen. */
    title({ standing, plays, first, picked, setPicked, start: goes, skip, sheet }) {
      const start = (...what) => { unfolded = false; goes(...what); };
      const root = $("title"), learned = standing?.learned ?? 0, going = plays[first], full = learned >= 4, cover = make("div", "cover"), climb = lessons[learned] ?? "full";
      root.hidden = false; root.scrollTop = 0; root.classList.remove("open");
      const main = go(say(going ? "title.go" : "title.climb"), () => going ? start(first) : start("run", climb === "full" ? picked.climb : climb));
      cover.append(nameOn(say("name")), make("p", "sub", say("tagline")), make("div", "gap"), main);
      const nameOf = { run: "", day: `${say("day.title")} · `, own: `${say("own.title")} · ` };
      if (going) cover.append(make("p", "where", nameOf[first] + say("title.where", going.view)));
      // Whatever else is under way comes after it, quietly; and all there is to choose is folded in one.
      for (const which of ["run", "day", "own"]) if (plays[which] && which !== first) cover.append(plain(which === "own" ? say("own.go", plays.own.view) : `${which === "run" && ["tower", "full"].includes(plays.run.climb) ? `${say(`climb.${plays.run.climb}`)} · ` : nameOf[which]}${say("title.go")}`, () => start(which)));
      if (full && !plays.run) cover.append(chooser(picked, setPicked, () => sheet("own"), () => start("run", picked.climb), going));
      else if (full && !plays.own) cover.append(plain(say("own.title"), () => sheet("own")));
      if (learned === 0 && !going) cover.append(plain(say("title.skip"), skip));
      const corner = make("div", "corner"), quiet = press(sign(icon(app.heard ? "sound" : "mute")), () => undefined), bell = make("button", "bell", ...quiet.childNodes);
      bell.setAttribute("aria-label", say("sound")); bell.setAttribute("aria-pressed", app.heard);
      bell.addEventListener("click", () => { app.sound(!app.heard); bell.innerHTML = icon(app.heard ? "sound" : "mute"); bell.setAttribute("aria-pressed", app.heard); });
      const more = make("button", "", ...sign(icon("menu")).childNodes); more.append(sign(icon("wick"), "cut")); more.setAttribute("aria-label", say("menu.title")); more.addEventListener("click", () => sheet("menu"));
      corner.append(bell, more);
      root.replaceChildren(cover, corner);
      // That there is more below is seen without looking for it.
      if (full && standing) { const down = make("button", "down", say("day.title"), sign(icon("back"))); down.addEventListener("click", () => root.querySelector(".below")?.scrollIntoView({ behavior: "smooth" })); root.append(down); root.onscroll = () => down.classList.toggle("gone", root.scrollTop > 60); }
      if (full && standing) root.append(make("div", "below", dayBox(standing, plays, start), weekBox(standing, picked.climb), recordBox(standing, sheet)));
      app.unfold();
    },
  };

  /* Who climbs, on which night, and how far: remembered, so that it is asked once. */
  let unfolded = false;
  function chooser(picked, setPicked, own, starts, begin) {
    const fold = make("button", "fold"), hold = make("div", "who"), faces = make("div", "faces"), line = make("p", "where"), number = make("b", ""), told = make("p", "where");
    const names = heroes();
    // Folded, it says what is chosen; and where another climb is under way, that this is a new one.
    const draw = () => {
      fold.replaceChildren(picture(`face-${picked.hero}`, "tiny"), make("span", "", begin && make("b", "", say("title.climb")), [names.length > 1 && say(`hero.${picked.hero}.name`), tower.climbs.tower && say(`climb.${picked.climb}`), nightName(picked.night)].filter(Boolean).join(" · ")), sign(icon("back"), "turn"));
      for (const one of faces.children) { const on = one.dataset.hero === picked.hero; one.classList.toggle("on", on); one.setAttribute("aria-pressed", on); }
      if (names.length > 1) line.replaceChildren(make("b", "", say(`hero.${picked.hero}.name`)), ` · ${say(`hero.${picked.hero}.line`)}`);
      number.textContent = nightName(picked.night); told.textContent = nightText(picked.night);
      less.disabled = picked.night === 0; more.disabled = picked.night >= nth.length - 1;
      less.setAttribute("aria-label", nightName(Math.max(0, picked.night - 1))); more.setAttribute("aria-label", nightName(Math.min(nth.length - 1, picked.night + 1)));
      for (const one of far.children) { const on = one.dataset.climb === picked.climb; one.classList.toggle("on", on); one.setAttribute("aria-pressed", on); }
    };
    const pick = (what) => { sound.press(); setPicked(what); draw(); };
    faces.append(...names.map((hero) => { const one = make("button", "face", picture(`face-${hero}`)); one.dataset.hero = hero; one.setAttribute("aria-label", say(`hero.${hero}.name`)); one.addEventListener("click", () => pick({ hero })); return one; }));
    const step = (by) => { const one = make("button", "step", by < 0 ? "−" : "+"); one.addEventListener("click", () => pick({ night: Math.max(0, Math.min(nth.length - 1, picked.night + by)) })); return one; };
    const less = step(-1), more = step(1), far = make("div", "far");
    if (tower.climbs.tower) far.append(...["tower", "full"].map((climb) => { const one = make("button", "", say(`climb.${climb}`)); one.dataset.climb = climb; one.addEventListener("click", () => pick({ climb })); return one; }));
    if (names.length > 1) hold.append(faces, line);
    if (tower.climbs.tower) hold.append(far);
    hold.append(make("div", "night-row", less, number, more), told);
    const climbs = go(say("title.climb"), starts); climbs.classList.toggle("twin", !begin); hold.append(climbs); // twin: the great button above says the same, where both are seen
    if (tower.climbs.tower) hold.append(plain(say("own.title"), own));
    const open = () => { fold.setAttribute("aria-expanded", unfolded); hold.hidden = !unfolded; $("title").classList.toggle("open", unfolded); };
    fold.addEventListener("click", () => { sound.press(); unfolded = !unfolded; open(); app.unfold(); const all = fold.parentNode; if (innerWidth <= innerHeight * .8) $("title").scrollTo({ top: 0, behavior: "smooth" }); else if (unfolded) all.scrollIntoView({ block: all.offsetHeight > innerHeight - 80 ? "start" : "nearest", behavior: "smooth" }); });
    draw(); open(); return make("div", "folds", fold, hold);
  }

  function dayBox(standing, plays, start) {
    // One begun on another day is told as it was that day.
    const going = plays.day, old = going && going.day !== standing.day.day, day = old ? { ...standing.day, hero: going.hero, twists: `${going.twists ?? ""}`.split(",").filter(Boolean), twist: going.twist } : standing.day, box = make("section", "box");
    const days = make("div", "seven", ...day.days.map((floors) => { const one = sign(icon("flame"), ""), hold = make("i", floors < 0 ? "none" : "", ...one.childNodes, make("b", "", floors < 0 ? "–" : String(floors))); if (floors >= 0) hold.style.opacity = .45 + .55 * Math.min(1, floors / 40); return hold; }));
    box.append(make("h2", "", say("day.title"), make("small", "", old ? say("day.of", { day: new Intl.DateTimeFormat(say.language, { month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${going.day}T00:00:00Z`)) }) : say("day.once"))), ...(day.hero && heroes().length > 1 ? [make("p", "", make("b", "", say(`hero.${day.hero}.name`)))] : []), ...(day.twists?.length ? day.twists : [day.twist]).map((twist) => make("p", "", make("b", "", say(`twist.${twist}.name`)), ` · ${twistText(twist)}`)), days);
    if (going) box.append(go(say("title.go"), () => start("day")));
    else if (!day.done) box.append(go(say("day.climb"), () => start("day")));
    else box.append(make("p", "", say("day.done", { score: day.score })));
    const list = make("ol", "ranks");
    if (day.board.first?.length > 0) { drawRanking(list, boardOf(day.board), say); box.append(list); }
    if (day.yesterday) box.append(make("p", "line", say("day.yesterday", { name: `\u2068${day.yesterday.name || say(day.yesterday.mine ? "you" : "nameless")}\u2069`, score: day.yesterday.score })));
    return box;
  }
  const boardOf = (board) => ({ week: board.first ?? [], mine: board.mine });
  /* The whole tower and the short one are counted apart, and looked at one at a time. */
  function weekBox({ records }, climb) {
    const box = make("section", "box", make("h2", "", say("week.title"), make("small", "", say("week.fresh")))), hold = make("div"), far = make("div", "far");
    const show = (which) => {
      for (const one of far.children) { const on = one.dataset.climb === which; one.classList.toggle("on", on); one.setAttribute("aria-pressed", on); }
      const week = records.climbs?.[which]?.week ?? records.week, first = week.first ?? []; hold.replaceChildren();
      if (first.length > 0) { const list = make("ol", "ranks"); drawRanking(list, boardOf(week), say); hold.append(list); }
      // Which of the two is empty is said too, or the press seems to have done nothing.
      else hold.append(make("p", "none", make("b", "", say(`climb.${which}`)), make("span", "", say("week.none"))));
      if (first.length < 3 && records.together > 0) hold.append(make("p", "", say("week.together", { count: records.together })));
    };
    if (records.climbs) { far.append(...["tower", "full"].map((which) => { const one = make("button", "", say(`climb.${which}`)); one.dataset.climb = which; one.addEventListener("click", () => { sound.press(); show(which); }); return one; })); box.append(far); }
    box.append(hold); show(climb === "full" ? "full" : "tower");
    return box;
  }
  function recordBox(standing, sheet) {
    const { records } = standing;
    const box = make("section", "box", make("h2", "", say("records.title")), stats(standing));
    if (heroes().length > 1 && records.heroes) box.append(make("div", "by-hero", ...heroes().map((hero) => make("span", "", picture(`face-${hero}`, "tiny"), make("b", "", String(records.heroes[hero]?.wins ?? 0)), make("small", "", records.heroes[hero]?.wins ? nightName(records.heroes[hero].night) : "–")))));
    if (records.last.length > 1) { box.append(make("p", "quiet", say("records.last"))); const list = make("ul", "last"); drawResults(list, records.last.map((each) => each.score)); box.append(list); }
    box.append(plain(say("book.title"), app.book), plain(say("records.more"), () => sheet("records")));
    return box;
  }
  const picOf = (does) => {
    const [op, n] = does[0] ?? [""], all = does.map(([what]) => what); if (all.includes("fight")) return "sign-fight"; if (op === "coins" && n < 0) return does[1] ? picOf(does.slice(1)) : "part-coin"; if (op === "choose" && n === "change") return "act-copy"; const last = does.at(-1)?.[0];
    if (op === "hp") return "act-blood"; if (last === "rare") return "act-years"; if (op === "choose") return `act-${n}`;
    return { coins: "part-coin", vials: "act-vials", vial: "act-vials", heal: "act-heal", healall: "act-heal", healpart: "act-heal", most: "act-meal", polish: "act-polish", polishall: "act-polish", keep: "sign-chest", gain: "sign-chest", card: "part-pile", cards: "part-pile", anycards: "part-pile", rare: "act-years", swap: "act-copy", cutburdens: "act-cut", losekeep: "act-blood", embers: "act-bank", odds: "sign-event" }[op] ?? "act-walk";
  };
  return screens;
}
export const twistArt = { gift: "sign-chest", small: "keep-smalllantern", great: "keep-greatlantern", shaded: "sign-nightveil", thin: "keep-lowcandle", bright: "sign-rest", mixed: "part-pile", cold: "keep-frozenhearth", strangers: "part-pile", wide: "sign-fight", bargain: "act-blood", hurried: "vial-oil", brittle: "sign-elite", salve: "act-heal", sharp: "act-polish", purse: "part-coin",
  twotops: "sign-duskkeeper", hotblood: "act-meal", cellar: "act-vials", market: "sign-shop", pack: "keep-heavysatchel", thrifty: "vial-oil", fullhands: "card-back", shutdoors: "sign-chest", rednight: "vial-redink", bluenight: "vial-bluewater", narrow: "act-cut", fellows: "part-pile", shortwick: "sign-candle", wings: "act-walk", strongcompany: "sign-elite",
  threes: "act-copy", hunt: "sign-chest", treasures: "act-polish", drafted: "part-paper", heap: "part-pile", eggshell: "vial-mend", endless: "act-years" };
