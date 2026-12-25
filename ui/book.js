// The book: what was met in the tower, the deeds done, and the climbs that lie
// behind, each with its deck and its keepsakes. The server keeps it.
import { cardName, cardOf, cardText } from "./cards.js";
import { make, sign } from "./dom.js";
import { signOf } from "./hud.js";
import { icon } from "./icons.js";
import { cards, tower } from "./rules/rules.js";
import { dress, portrait } from "./stage/art.js";
import { foeTraits, keepName, keepText, nightName, twistText, vialName, vialText } from "./ways.js";

const tabs = ["cards", "keeps", "vials", "foes", "deeds", "past"];
const order = "rsapkn";
const foes = Object.entries(tower.foes).filter(([, is]) => !is.art).map(([name]) => name);

/* What it may do, by the same signs that stand over its head. How much life it has differs with the climb, the floor and the night. */
const doesOf = (foe) => { const all = [...new Set(Object.values(foe.moves).flat().map(([op]) => op).filter((op) => signOf[op]))]; return make("span", "does", ...all.map((op) => sign(icon(signOf[op]), `p p-${op}`))); };
/* The last floors lie above the whole tower's own top: who came there is told so. */
const floorText = (say, { climb, floor, won }) => { const plan = tower.climbs[climb], all = (plan?.rows ?? []).length, beyond = plan?.sparks && (floor > all - plan.acts.at(-1)[1] || (floor === all - plan.acts.at(-1)[1] && !won)); return say("over.floors", { n: beyond ? say("floor.of", { n: floor, all }) : say("floor.of", { n: floor, all: plan?.sparks ? all - plan.acts.at(-1)[1] : all || plan?.floors?.length || floor }) }); };

/** The parts of a sheet that shows the book: its title, what turns the pages, the page, and where a card of it is read. */
export function pagesOf({ say, book, heroes, tab = "cards", again }) {
  const found = new Set(book.found), hold = make("div", "page"), line = make("p", "of"), row = make("div", "chips tabs"), foot = make("div", "bar-foot reads");
  let whose = heroes[0];
  const count = (n, all) => { line.textContent = say("book.of", { n, all }); };
  const chip = (text, on, does, className = "") => { const one = make("button", className, text); one.setAttribute("aria-pressed", on); one.addEventListener("click", does); return one; };
  const told = () => make("div", "told-of", say("deck.line"));
  const nothing = (key) => make("p", "", say(`book.none.${key}`));
  const grid = (names, tell) => {
    const all = make("div", "deck");
    all.append(...names.map((name) => { const one = cardOf(name), tells = () => tell.replaceChildren(make("h3", "", cardName(name)), make("span", "", cardText(name)), ...(cards[name]?.up ? [make("small", "", `+ ${cardText(`${name}+`)}`)] : [])); one.addEventListener("click", () => { for (const each of all.children) each.classList.toggle("chosen", each === one); tells(); }); one.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse" && !all.querySelector(".chosen")) tells(); }); return one; }));
    return all;
  };
  /* What isn't met yet: its shape alone, in the dark, so that a page is never bare. */
  const yet = (names, shape) => { if (names.length === 0) return []; const all = make("div", "yet", ...names.map(shape)); all.setAttribute("aria-hidden", "true"); return [all]; };
  const rowOf = (pic, name, text) => make("div", "keep-row", pic, make("span", "", make("b", "", name), text && make("small", "", text)));
  const pages = {
    cards() {
      const of = { ...Object.fromEntries(heroes.map((hero) => [hero, (is) => is.hero === hero])), any: (is) => !is.hero && !is.kind, burden: (is) => !!is.kind };
      const mine = Object.keys(cards).filter((name) => of[whose](cards[name])), have = mine.filter((name) => found.has(name));
      have.sort((a, b) => order.indexOf(cards[a].c) - order.indexOf(cards[b].c) || cards[a].tier - cards[b].tier);
      count(have.length, mine.length); const tell = told();
      const who = make("div", "chips", ...Object.keys(of).map((each) => chip(heroes.includes(each) ? say(`hero.${each}.name`) : say(`book.${each}`), whose === each, () => { whose = each; draw(); })));
      if (have.length > 0) foot.replaceChildren(tell);
      return [who, line, have.length > 0 ? grid(have, tell) : nothing("cards"), ...yet(mine.filter((name) => !found.has(name)), () => dress(make("i", "back-of"), "card-back"))];
    },
    keeps() {
      const all = Object.keys(tower.keeps), have = all.filter((name) => found.has(name)).sort((a, b) => tower.keeps[a].tier - tower.keeps[b].tier); count(have.length, all.length);
      return [line, ...(have.length > 0 ? have.map((name) => rowOf(dress(make("i"), `keep-${name}`), keepName(name), keepText(name))) : [nothing("keeps")]), ...yet(all.filter((name) => !found.has(name)), (name) => dress(make("i"), `keep-${name}`))];
    },
    vials() {
      const all = Object.keys(tower.vials), have = all.filter((name) => found.has(name)); count(have.length, all.length);
      return [line, ...(have.length > 0 ? have.map((name) => rowOf(dress(make("i"), `vial-${name}`), vialName(name), vialText(name))) : [nothing("vials")]), ...yet(all.filter((name) => !found.has(name)), (name) => dress(make("i"), `vial-${name}`))];
    },
    foes() {
      const met = new Set([...found].map((name) => tower.foes[name]?.art ?? name)), have = foes.filter((name) => met.has(name)); count(have.length, foes.length);
      return [line, ...(have.length > 0 ? have.map((name) => { const one = rowOf(portrait(name), say(`foe.${name}`), foeTraits(tower.foes[name])); one.classList.add("foe-row"); one.lastChild.children[0].after(doesOf(tower.foes[name])); return one; }) : [nothing("foes")]), ...yet(foes.filter((name) => !found.has(name)), portrait)];
    },
    deeds() {
      const all = Object.keys(tower.deeds), did = new Set(book.deeds); count(all.filter((name) => did.has(name)).length, all.length);
      return [line, ...[...all.filter((name) => did.has(name)), ...all.filter((name) => !did.has(name))].map((name) => { const one = rowOf(sign(icon("flame"), "flame"), say(`deed.${name}.name`), say(`deed.${name}.text`)); one.classList.add("deed"); one.classList.toggle("did", did.has(name)); if (did.has(name)) one.setAttribute("aria-label", `${say("book.did")}: ${one.textContent}`); return one; })];
    },
    past() {
      if (book.past.length === 0) return [nothing("past"), ...yet([1, 2, 3, 4, 5], () => make("div", "blank"))];
      return book.past.map((is) => { const one = make("button", "keep-row past", dress(make("i", "round"), `face-${is.hero}`), make("span", "", make("b", "", whole(is) ? `${is.score}` : towerOf(is), is.won ? sign(icon("star"), "c-a") : ""), make("small", "", [...(whole(is) ? [nightName(is.night), towerOf(is)] : [say(`hero.${is.hero}.name`)]), is.slot === "day" ? say("day.title") : is.slot === "own" ? say("own.title") : ""].filter(Boolean).join(" · ")), make("small", "", is.won ? say("over.top") : `${floorText(say, is)}${is.foe ? ` · ${say(`foe.${is.foe}`)}` : ""}`))); one.addEventListener("click", () => { hold.className = "page"; hold.replaceChildren(...behind(is)); hold.parentNode?.scrollTo?.(0, 0); }); return one; });
    },
  };
  // The first towers are told by how high they are.
  const whole = (is) => is.climb === "tower" || is.climb === "full", towerOf = (is) => whole(is) ? say(`climb.${is.climb}`) : say("floor.of", { n: is.floor, all: tower.climbs[is.climb]?.rows?.length ?? tower.climbs[is.climb]?.floors?.length ?? is.floor });
  /* One of the climbs behind. */
  function behind(is) {
    const back = make("button", "plain", say("back")), tell = told(); back.addEventListener("click", draw); foot.replaceChildren(tell);
    const twists = is.twists.filter((each) => tower.twists[each]);
    const go = make("button", "plain", say("book.again")); go.addEventListener("click", () => again({ hero: is.hero, climb: is.climb, night: is.night, twists, seed: String(is.seed) }));
    return [back, make("h3", "", `${say(`hero.${is.hero}.name`)}${whole(is) ? ` · ${is.score}` : ""}`), make("p", "", [nightName(is.night), towerOf(is), is.won ? say("over.top") : floorText(say, is), say("over.quick", { count: is.turns })].join(" · ")),
      ...twists.map((twist) => make("p", "", make("b", "", say(`twist.${twist}.name`)), ` · ${twistText(twist)}`)), make("p", "of", `${say("own.seed")}: ${is.seed}`), ...(whole(is) ? [go] : []),
      make("h3", "", say("deck.title", { count: is.deck.length })), grid(is.deck.filter((card) => cards[card.replace("+", "")]).sort((a, b) => order.indexOf(cards[a.replace("+", "")].c) - order.indexOf(cards[b.replace("+", "")].c) || a.localeCompare(b)), tell),
      make("h3", "", say("keeps")), ...is.keeps.filter((keep) => tower.keeps[keep]).map((keep) => rowOf(dress(make("i"), `keep-${keep}`), keepName(keep), keepText(keep)))];
  }
  function draw() {
    [...row.children].forEach((one, i) => one.setAttribute("aria-pressed", tabs[i] === tab));
    hold.className = `page${tab === "cards" ? "" : " two"}`; foot.replaceChildren(); hold.replaceChildren(...pages[tab]()); hold.parentNode?.scrollTo?.(0, 0);
  }
  row.append(...tabs.map((each) => chip(say(`book.tabs.${each}`), each === tab, () => { tab = each; draw(); }))); draw();
  return [make("h2", "", say("book.title")), row, hold, foot];
}
