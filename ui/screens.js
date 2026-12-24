// Everything between the fights: the title, the map, what is won and chosen,
// and the end. Each draws itself from the run and answers with a move.
import { cardName, cardOf, cardText } from "./cards.js";
import { make, press, sign, wait } from "./dom.js";
import { icon } from "./icons.js";
import { bossOf, can, face, floorsOf, mapOf, nameOf, runsOf, score, tower, ways } from "./rules/rules.js";
import { drawRanking, drawResults } from "./shared/ranking.js";
import { dress } from "./stage/art.js";

const picture = (name, className = "pic") => dress(make("i", className), name);
const nth = [...tower.nights.keys()];

export function openScreens({ $, say, move, sound, app }) {
  const panel = $("panel");
  function show(name, ...inside) {
    panel.className = name; panel.hidden = false;
    panel.replaceChildren(make("div", "in", ...inside)); panel.scrollTop = 0;
    panel.style.animation = "none"; void panel.offsetWidth; panel.style.animation = "";
  }
  const hide = () => { panel.hidden = true; panel.replaceChildren(); };
  const head = (title, line) => [make("h2", "", title), line && make("p", "line", line)];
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

  /** Any of the deck, to look through or to choose from. */
  function deckGrid(run, { takes = null, chose = null } = {}) {
    const grid = make("div", "deck");
    run.deck.map((card, i) => ({ card, i })).sort((a, b) => face(a.card).c.localeCompare(face(b.card).c) || a.card.localeCompare(b.card)).forEach(({ card, i }) => {
      const one = cardOf(card), able = !takes || takes(i);
      one.classList.toggle("cant", !able);
      one.addEventListener("click", () => { if (!able) return; for (const each of grid.children) each.classList.toggle("chosen", each === one); sound.lift(); chose?.(card, i, one); });
      grid.append(one);
    });
    return grid;
  }
  function chooseCard(run, what, { back, does }) {
    const foot = make("div", "bar-foot"), line = say(`choose.${what}Line`);
    const grid = deckGrid(run, {
      takes: (i) => can({ ...run, at: "choose", choose: what }, `h${i}`),
      chose: (card, i) => foot.replaceChildren(...(what === "polish" ? [make("div", "pair", cardOf(card, { tag: "span" }), "›", cardOf(`${card}+`, { tag: "span" })), make("p", "line", cardText(`${card}+`))] : [tellOf(card)]), go(say(`choose.${what}`), () => does(i))),
    });
    if (back) foot.append(plain(say("back"), back));
    show("choose", ...head(say(`choose.${what}`), line), grid, foot);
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
  const screens = {
    hide,
    get shown() { return !panel.hidden; },
    /* The way up, all of it seen from the start. */
    map(run) {
      const map = mapOf(run), open = ways(run), all = floorsOf(run), w = innerWidth, h = innerHeight - app.box.top;
      const box = make("div", "tower"), wide = Math.max(Math.min(w, 330), Math.min(w * 1.02, 560, h * .5)), high = wide * 2;
      Object.assign(box.style, { width: `${wide}px`, height: `${high}px` });
      const place = (floor, lane) => { const lanes = map[floor].length, step = high * .80 / (all - 1); const seedy = ((run.seed >> (floor * 3 + lane)) % 5 - 2) * 3; return [wide * (lanes === 1 ? .5 : [.24, .5, .76][lane]) + (lanes === 1 ? 0 : seedy), high * .925 - floor * step - (floor === all - 1 ? step * .12 : 0) + (lanes === 1 ? 0 : seedy * .5)]; };
      let paths = "";
      map.forEach((row, floor) => row.forEach((spot, lane) => { for (const to of spot.to) { const [x, y] = place(floor, lane), [x2, y2] = place(floor + 1, to), gone = run.path[floor] === lane && run.path[floor + 1] === to, able = run.path.length === floor + 1 && run.path[floor] === lane; paths += `<path class="${gone ? "gone" : able ? "can" : ""}" d="M${x} ${y - 22}Q${x} ${(y + y2) / 2} ${x2} ${y2 + 22}"/>`; } }));
      box.insertAdjacentHTML("beforeend", `<svg class="paths" viewBox="0 0 ${wide} ${high}">${paths}</svg>`);
      map.forEach((row, floor) => row.forEach((spot, lane) => {
        const [x, y] = place(floor, lane), able = floor === run.path.length && open.includes(lane), gone = run.path[floor] === lane;
        const one = make(able ? "button" : "span", `at ${spot.kind}${able ? " can" : ""}${gone ? " gone" : ""}${gone && floor === run.path.length - 1 ? " here" : ""}${floor < run.path.length && !gone ? " missed" : ""}`, picture(`sign-${spot.kind === "boss" ? bossOf(run) : spot.kind}`, ""));
        Object.assign(one.style, { left: `${x}px`, top: `${y}px` });
        if (able) { one.setAttribute("aria-label", say(`place.${spot.kind}`)); one.addEventListener("click", () => { sound.step(); move(`g${lane}`); }); } else { one.title = say(`place.${spot.kind}`); one.addEventListener("click", () => { panel.querySelector(".map-line").textContent = say(`place.${spot.kind}`); }); }
        box.append(one);
      }));
      show("map", box, make("p", "map-line", run.path.length === 0 ? say("map.first") : say(open.length > 1 ? "map.next" : "map.only")));
      // Where it can't be seen whole, it stands at where one is.
      if (high > h + 4) { panel.classList.add("long"); panel.scrollTop = place(Math.max(0, run.path.length - 1), 0)[1] - h * .62; }
    },
    twist(run) {
      show("twist", ...head(say("twist.title"), say("twist.line")), make("div", "choices", ...run.offer.map((twist, i) => choice({ pic: twistArt[twist], name: say(`twist.${twist}.name`), text: say(`twist.${twist}.text`), does: () => move(`z${i}`) }))));
    },
    /* One of three. */
    cards(run) {
      const told = make("div", "told-of", make("span", "", say("cards.line"))), take = go(say("cards.take"), () => { if (chosen >= 0) move(`c${chosen}`); }), row = make("div", "three");
      let chosen = -1; take.disabled = true;
      run.offer.forEach((card, i) => {
        const one = cardOf(card);
        one.addEventListener("click", () => { if (chosen === i) { move(`c${i}`); return; } chosen = i; sound.lift(); for (const each of row.children) each.classList.toggle("chosen", each === one); const is = face(card), same = run.deck.filter((each) => face(each).c === is.c).length; told.replaceChildren(make("h3", "", cardName(card)), make("span", "", cardText(card)), make("small", "", say("cards.have", { count: same, color: say(`color.${is.c}`) }) + (is.c === "a" && run.climb !== "full" ? ` ${say("lamp.a", { n: 1 })}` : ""))); take.disabled = false; });
        row.append(one);
      });
      show("cards", ...head(say("cards.title")), row, told, take, plain(say("cards.none"), () => move("c")));
      sound.card();
    },
    keep(run) {
      show("keep", picture("place-chest-tall", "scene"), ...head(say("keep.title")), make("div", "choices", ...run.given.map((keep, i) => choice({ pic: `keep-${keep}`, name: say(`keep.${keep}.name`), text: say(`keep.${keep}.text`), does: () => move(`k${i}`) }))));
      sound.keep();
    },
    rest(run) {
      const rows = [choice({ pic: "act-heal", name: say("rest.heal"), text: say("rest.healText", { n: Math.min(run.most - run.hp, Math.floor(run.most * 3 / 10)), hp: run.hp, most: run.most }), does: () => { sound.rest(); move("r"); } }),
        choice({ pic: "act-polish", name: say("rest.polish"), text: say("rest.polishText"), able: run.deck.some((card) => !card.endsWith("+")), does: () => chooseCard(run, "polish", { back: () => screens.rest(run), does: (i) => { sound.polish(); move(`u${i}`); } }) })];
      if (["fourth", "full"].includes(run.climb)) rows.push(choice({ pic: "act-bank", name: say("rest.bank"), text: say("rest.bankText", { n: Math.floor(run.most / 10) }), does: () => { sound.rest(); move("s"); } }));
      show("rest", picture("place-rest-tall", "scene"), ...head(say("rest.title")), make("div", "choices", ...rows));
    },
    shop(run) {
      const { shop } = run, told = make("div", "told-of quiet", make("span", "", say("shop.line"))), row = make("div", "three"); row.style.setProperty("--card", "min(21vw, 20vh, 138px)");
      shop.cards.forEach((item, i) => {
        const box = make("div", "", cardOf(item.name), make("span", `cost${item.cost > run.coins ? " dear" : ""}`, item.cost ? String(item.cost) : "·"));
        Object.assign(box.style, { display: "grid", justifyItems: "center", gap: "4px" }); const price = box.lastChild; Object.assign(price.style, { display: "inline-flex", gap: "4px", font: "800 17px var(--cut)" });
        const one = box.firstChild;
        if (!item.cost) { box.style.visibility = "hidden"; }
        one.addEventListener("click", () => { for (const each of row.querySelectorAll(".card")) each.classList.toggle("chosen", each === one); sound.lift(); const buy = go(say("shop.buy", { n: item.cost }), () => { sound.coin(); move(`b${i}`); }); buy.disabled = !can(run, `b${i}`); told.classList.remove("quiet"); told.classList.add("sells"); told.replaceChildren(make("div", "", make("h3", "", cardName(item.name)), make("span", "", cardText(item.name))), buy); });
        row.append(box);
      });
      const goods = [
        ...shop.keeps.map((item, i) => item.cost ? choice({ pic: `keep-${item.name}`, name: say(`keep.${item.name}.name`), text: say(`keep.${item.name}.text`), cost: item.cost, run, able: can(run, `w${i}`), does: () => { sound.coin(); move(`w${i}`); } }) : null),
        ...shop.vials.map((item, i) => item.cost ? choice({ pic: `vial-${item.name}`, name: say(`vial.${item.name}`), text: say(`vial.${item.name}Text`), cost: item.cost, run, able: can(run, `v${i}`), does: () => { sound.coin(); move(`v${i}`); } }) : null),
        shop.cut ? choice({ pic: "act-cut", name: say("shop.cut"), text: say("shop.cutText"), cost: shop.cut, run, able: shop.cut <= run.coins && run.deck.length > 5, does: () => chooseCard(run, "cut", { back: () => screens.shop(run), does: (i) => { sound.coin(); move(`t${i}`); } }) }) : null,
      ].filter(Boolean).sort((a, b) => a.disabled - b.disabled);
      show("shop", picture("place-shop-tall", "scene"), ...head(say("shop.title")), row, told, make("div", "choices choices2", ...goods), make("div", "bar-foot", go(say("shop.leave"), () => move("n"))));
    },
    event(run) {
      const { event } = run, rows = tower.events[event].map((does, i) => choice({ pic: picOf(does), name: say(`event.${event}.${i}`), text: say(`event.${event}.${i}Text`), able: can(run, `o${i}`), does: () => { sound.press(); move(`o${i}`); } }));
      show("event", picture(`place-${event}-tall`, "scene"), ...head(say(`event.${event}.name`), say(`event.${event}.line`)), make("div", "choices", ...rows));
    },
    choose(run) { chooseCard(run, run.choose, { does: (i) => { if (run.choose === "polish") sound.polish(); move(`h${i}`); } }); },

    /* The end of a climb. */
    async over(run, { slot, best, last, next }) {
      const learnt = ["first", "second", "third"].includes(run.climb);
      if (learnt) {
        show("over", ...head(say(`over.${run.climb}`), say(`over.${run.climb}Line`)), go(say("over.higher"), next), plain(say("over.title"), () => app.title()));
        return;
      }
      const total = score(run), count = make("p", "count", "0"), night = tower.nights[run.night], climbed = run.won ? run.floor : Math.max(0, run.floor - 1);
      const lines = [[say("over.floors", { n: climbed }), climbed * 100], [say("over.light", { n: run.best }), Math.min(run.best, 150) * 2]];
      if (run.won) lines.push([say("over.top"), 500], [say("over.life", { n: run.hp }), run.hp * 10], [say("over.quick", { count: run.turns }), Math.max(0, 60 - run.turns) * 10]);
      if (run.night > 0) lines.push([say(`night.${run.night}`), `×${night.pay / 100}`]);
      const sum = make("div", "sum", ...lines.map(([name, n]) => make("div", "", make("span", "", name), make("b", "", String(n)))));
      const against = total > best ? say("over.newBest") : best > 0 ? say("over.toBest", { n: best - total }) : "";
      const lamp = last?.lights ? sign(runsOf(last.lights.map((c) => ({ c }))).flatMap((each) => Array(each.n).fill(`<span class="c-${each.c}">${icon("flame")}</span>`)).join(""), "lamp") : null;
      if (lamp) { lamp.style.fontSize = "30px"; lamp.setAttribute("aria-hidden", "true"); }
      show(run.won ? "over won" : "over", ...head(run.won ? say("over.won") : say("over.lost"), run.won ? say("over.wonLine") : last?.by ? say("over.by", { foe: say(`foe.${last.by}`), n: last.n, held: last.held }) : ""), lamp, count, make("p", "line", against), sum,
        go(slot === "day" ? say("over.title") : say("over.again"), slot === "day" ? () => app.title() : next), slot === "day" ? null : plain(say("over.title"), () => app.title()), plain(say("deck.see", { count: run.deck.length }), () => app.deck(run)));
      // The great lantern is seen before it is counted.
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (run.won && !still) { panel.style.animation = "come .6s 1.9s ease-out both"; await wait(2); }
      let left = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 24;
      panel.addEventListener("pointerdown", () => { left = 0; }, { once: true });
      for (let i = 1; i <= 24 && left > 0; i++) { count.textContent = Math.round(total * i / 24); await wait(.045); }
      count.textContent = total;
    },
    deckGrid,

    /* The first screen. */
    title({ standing, plays, night, setNight, start, skip, sheet }) {
      const root = $("title"), learned = standing?.learned ?? 0, going = plays.run, full = learned >= 4, cover = make("div", "cover"), climb = ["first", "second", "third", "fourth"][learned] ?? "full";
      root.hidden = false; root.scrollTop = 0;
      const main = go(say(going ? "title.go" : "title.climb"), () => start("run", climb));
      cover.append(nameOn(say("name")), make("p", "sub", say("tagline")), make("div", "gap"), main);
      if (going) cover.append(make("p", "where", say("title.where", going.view)));
      else if (full) {
        const row = make("div", "nights", ...nth.map((n) => { const one = make("button", `night${n === night ? " on" : ""}`, sign(icon("flame").repeat(n + 1), "lamps"), make("span", "", say(`night.${n}`))); one.setAttribute("aria-pressed", n === night); one.addEventListener("click", () => { setNight(n); sound.press(); for (const each of row.children) { each.classList.toggle("on", each === one); each.setAttribute("aria-pressed", each === one); } line.textContent = say(`night.${n}Text`); }); return one; }));
        const line = make("p", "where", say(`night.${night}Text`));
        cover.append(row, line);
      }
      if (learned === 0 && !going) cover.append(plain(say("title.skip"), skip));
      const corner = make("div", "corner"), quiet = press(sign(icon(sound.on ? "sound" : "mute")), () => undefined), bell = make("button", "", ...quiet.childNodes);
      bell.setAttribute("aria-label", say("sound")); bell.setAttribute("aria-pressed", sound.on);
      bell.addEventListener("click", () => { app.sound(!sound.on); bell.innerHTML = icon(sound.on ? "sound" : "mute"); bell.setAttribute("aria-pressed", sound.on); });
      const more = make("button", "", ...sign(icon("menu")).childNodes); more.setAttribute("aria-label", say("menu.title")); more.addEventListener("click", () => sheet("menu"));
      corner.append(bell, more);
      root.replaceChildren(cover, corner);
      if (full && standing) root.append(make("div", "below", dayBox(standing, plays, start), weekBox(standing), recordBox(standing, sheet)));
    },
  };

  function dayBox(standing, plays, start) {
    const { day } = standing, going = plays.day, box = make("section", "box");
    const days = make("div", "seven", ...day.days.map((floors) => { const one = sign(icon("flame"), ""), hold = make("i", floors < 0 ? "none" : "", ...one.childNodes, make("b", "", floors < 0 ? "–" : String(floors))); if (floors >= 0) hold.style.opacity = .45 + floors * .055; return hold; }));
    box.append(make("h2", "", say("day.title"), make("small", "", say("day.once"))), make("p", "", make("b", "", say(`twist.${day.twist}.name`)), ` · ${say(`twist.${day.twist}.text`)}`), days);
    if (going) box.append(go(say("title.go"), () => start("day")));
    else if (!day.done) box.append(go(say("day.climb"), () => start("day")));
    else box.append(make("p", "", say("day.done", { score: day.score })));
    const list = make("ol", "ranks");
    if (day.board.first?.length > 0) { drawRanking(list, boardOf(day.board), say); box.append(list); }
    if (day.yesterday) box.append(make("p", "line", say("day.yesterday", { name: day.yesterday.name || say(day.yesterday.mine ? "you" : "nameless"), score: day.yesterday.score })));
    return box;
  }
  const boardOf = (board) => ({ week: board.first ?? [], mine: board.mine });
  function weekBox({ records }) {
    const box = make("section", "box", make("h2", "", say("week.title"), make("small", "", say("week.fresh")))), first = records.week.first ?? [];
    if (first.length >= 3) { const list = make("ol", "ranks"); drawRanking(list, boardOf(records.week), say); box.append(list); } else {
      if (first.length > 0) { const list = make("ol", "ranks"); drawRanking(list, boardOf(records.week), say); box.append(list); }
      box.append(make("p", "", say("week.together", { count: records.together })));
    }
    return box;
  }
  function recordBox({ records }, sheet) {
    const stat = (n, name) => make("div", "", make("b", "", String(n)), make("small", "", name));
    const box = make("section", "box", make("h2", "", say("records.title")), make("div", "stats", stat(records.best, say("records.best")), stat(records.runs, say("records.runs")), stat(records.wins, say("records.wins"))));
    if (records.last.length > 0) { const list = make("ul", "last"); drawResults(list, records.last.map((each) => each.score)); box.append(list); }
    box.append(plain(say("records.more"), () => sheet("records")));
    return box;
  }
  const picOf = (does) => {
    const [op, n] = does[0] ?? [""], last = does.at(-1)?.[0];
    if (op === "hp") return "act-blood"; if (last === "rare") return "act-years"; if (op === "choose") return `act-${n}`;
    return { coins: "part-coin", vials: "act-vials", heal: "act-heal", most: "act-meal" }[op] ?? "act-walk";
  };
  void nameOf;
  return screens;
}
export const twistArt = { gift: "sign-chest", small: "keep-smalllantern", great: "keep-greatlantern", shaded: "sign-nightveil", thin: "vial-mend", bright: "sign-rest", mixed: "part-pile", cold: "keep-whitewax" };
