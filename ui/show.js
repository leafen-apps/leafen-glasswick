// Shows what came of a move: the rules are done at once, and this plays it out
// over the next moments, one move after another. All times are in seconds.
import { icon } from "./icons.js";
import { sign } from "./dom.js";
import { face, longOf, much, runsOf, tower } from "./rules/rules.js";
import { colors, deep, ease, isBoss, strikeOf } from "./stage/stage.js";
import { takeView } from "./hud.js";

const ways = {
  heavy: ["heavyblow", "reddawn", "longflame"], sweep: ["sweep", "emberrain"], star: ["fallingstar"], many: ["flurry"],
};
const wayOf = (name) => Object.keys(ways).find((way) => ways[way].includes(name)) ?? "light";
const gold = [1, .75, .25], blue = colors.s, red = colors.r, hot = [1, .86, .5], ice = [.80, .93, 1], ash = [.45, .42, .42], fire = [1, .40, .09], heart = [1, .93, .70], cold = [.86, .96, 1], stone = [.52, .50, .49], pale = [.92, .90, .84], soot = [.20, .16, .15];
const tall = ["fire-1", "fire-2", "fire-3"], broad = ["fire-4", "fire-5"], low = ["fire-7", "fire-8"], strokes = ["stroke-1", "stroke-2", "stroke-3"];

export function openShow({ stage, hud, hand, sound, $, on }) {
  let theirsKind = "", summit = false, lit_ = "r", free = 0, run = null, view = null, waiting = 0, mark = 0;
  const box = () => stage.box;
  // What was still to come of a fight that was left is dropped: none of it belongs to where one is now.
  let seat = 0;
  const at = (time, does) => { const mine = seat; stage.later(Math.max(0, time - stage.clock), () => { if (mine === seat) does(); }); };
  const wick = () => stage.bodies.wick, foeAt = (i) => stage.bodies.foes[i];
  /* What the page is told to show may be there already: then nothing is added twice. */
  const gain = (key, n) => { if (view.fight && !view.fight.done) view.fight[key] += n; };
  const pileAt = (id) => { const p = $(id).getBoundingClientRect(), h = $("hand").getBoundingClientRect(); return [p.left - h.left, p.top - h.top]; };
  const draw = () => { if (view.fight) { const f = run?.fight, live = f && waiting === 0; $("hand").classList.toggle("unlit", !!live && f.lights.length === 0); hand.strong(view.fight.might + view.fight.surge, view.fight.dim, live ? (n) => run?.fight && ["r", "s", "a", "p", "lit", "room", "tolls", "moths", "glass", "guard", "foes", "burnt", "blazes", "hurt", "gone", "deck", "keeps", "turn"].includes(n[2]) ? much(run, n) : null : hand.has.now, live ? [f.lights.map((light) => light.c).join(""), f.guard, f.moths, f.glass, f.tolls.length, f.spent.length, f.burnt.length, f.draw.length, f.hand.length, f.blazes, f.turn, run.hp, ...f.foes.flatMap((foe) => [foe.hp > 0, foe.wound, foe.dim, foe.smoulder])].join() : hand.has.key); } hud.draw(run, view, waiting === 0 ? on.ahead() : null); };
  const joins = (lights) => {
    const all = runsOf(lights.map((c) => ({ c }))), out = lights.map(() => ({}));
    for (const each of all) for (let i = each.at; i < each.at + each.n - 1; i++) out[i].join = each.c !== "k";
    return out;
  };
  const fires = (grow) => stage.fires(view.fight?.lights ?? [], joins(view.fight?.lights ?? []), grow);
  const heat = () => { const lights = view.fight?.lights ?? [], left = (view.fight?.size ?? 4) - lights.length; stage.tween(stage.lantern, { hot: lights.length && left === 1 ? .55 : 0, tremble: lights.length && left === 1 ? .7 : 0 }, .3); };
  const danger = () => {
    const near = !!view.fight && view.fight.foes.some((foe) => foe.hp > 0) && view.hp * 3 <= view.most, w = wick(); stage.room.dangerTo = near ? (view.fight.guard >= 8 ? .06 : .34) : 0;
    if (w && w.weary !== near) { w.weary = near; if (near) stage.art(`${w.look}-down`); if (w.pose === "" || w.pose === "weary") stage.pose(w, stage.restOf(w)); }
  };

  /* Fire, as it is painted: it stands on the floor, as high as told, and as wide as it is drawn. */
  const blazeAt = (names, x_, high, time, more = {}) => { const x = more.foot && !more.airy && more.one !== blue ? Math.max(x_, box().from + high * .10) : x_; const rise_ = more.foot && time > .5 ? { rise: .13 / time } : {}, seed = Math.floor(Math.random() * names.length), list = [...names.slice(seed), ...names.slice(0, seed)]; return stage.paints(list, x, 0, high * stage.shapeOf(list[0]) * (more.wide ?? 1), high, time, { foot: box().foot + 4 * box().k, loop: .085, rise: .30, one: fire, two: heart, flip: Math.random() < .5, ...rise_, ...more }); };
  const puff = (x, y, size, time, after = 0, more = {}) => stage.paints([Math.random() < .5 ? "smoke-1" : "smoke-2"], x, y, size, size, time, { after, one: soot, two: [.34, .28, .25], wild: 1.4, clear: .8, move: (p) => ({ x: x + Math.sin(p * 2 + x) * size * .12, y: y - size * 1.1 * ease.out(p), clear: .8 * Math.min(1, p * 6) * (1 - p) }), ...more });
  /* A thread of smoke where a candle died. */
  const wisp = (x, y, high, time) => stage.paints([["wisp-1", "wisp-2", "wisp-3"][Math.floor(Math.random() * 3)]], x, y - high / 2, high * stage.shapeOf("wisp-1"), high, time, { one: [.40, .43, .46], two: [.66, .68, .68], wild: .5, rise: .35, keep: true, clear: .42, move: (p) => ({ y: y - high * (.5 + .16 * p), clear: .42 * Math.min(1, p * 5) * (1 - p) }) });
  /* A brush stroke along the way a blow goes: dark red under it, white where it cuts. */
  const cut = (x, y, long, turn, time, more = {}) => {
    const high = long / Math.max(1.6, stage.shapeOf("stroke-1"));
    stage.paints(strokes, x - long * .04, y + high * .10, long * 1.08, high, time * 1.35, { keep: true, turn, along: .34, one: deep.r, two: fire, clear: .85, wild: .16, ...more });
    stage.paints(strokes, x, y, long, high, time, { keep: true, turn, along: .30, one: fire, two: [1, .97, .82], wild: .07, ...more });
  };

  // What flies off each when it is struck.
  const matter = { gnawer: [.42, .38, .40], shellback: [.80, .74, .58], ragwing: [.20, .19, .24], mirejaw: [.30, .38, .28], briar: [.52, .36, .22], veil: [.46, .38, .56], antlered: [.92, .86, .68], coil: [.46, .40, .38], ferryman: [.44, .33, .24], nighteater: [.50, .47, .44], nightbrood: [.72, .66, .56], nightveil: [.34, .30, .42] };
  const pieces = { // which painted pieces fly off each when struck: how large, whether they float, and in what tint
    ragwing: [["feather-1", "feather-2"], 24, true, [.9, .85, .7]], briar: [["splinter-1", "splinter-2"], 26, false, [.95, .80, .52]], antlered: [["splinter-1", "feather-2"], 28, false, [.9, .72, .56]], shellback: [["rock-3", "shard-2"], 22, false, [.8, .74, .68]], gnawer: [["rock-1", "rock-3"], 18, false, [.62, .52, .56]],
    nighteater: [["rock-1", "rock-2", "rock-3"], 26, false, [.75, .66, .70]], nightbrood: [["shard-4", "rock-3"], 24, false, [.72, .50, .50]], nightveil: [["feather-2", "feather-1"], 28, true, [.6, .58, .74]], veil: [["feather-2"], 24, true, [.6, .55, .72]],
  };
  const matter2 = { ferryman: [.30, .62, .52], briar: [.92, .52, .60], antlered: [.36, .42, .26], nightbrood: [.80, .36, .42], nightveil: [.40, .72, .50] };

  /* Blows */
  const grade = (lost, more = 0) => Math.min(2, (lost >= 30 ? 2 : lost >= 12 ? 1 : 0) + more);
  function struck(i, { n, held, lost, hp }, { more = 0, last = true, by = "card" } = {}) {
    const one = foeAt(i), foe = view.fight?.foes[i];
    if (!one || !foe) return;
    foe.hp = hp; if (!view.fight.done) foe.guard = Math.max(0, foe.guard - held);
    if (by === "light") { one.lit = stage.clock; one.shade = Math.max(one.shade, .85); stage.tween(one, { shade: 0 }, .3, ease.in, .10); }
    const s = stage.spot(one), g = grade(lost, more), dead = hp === 0, k = box().k, big = dead ? 2 : g;
    if (lost > 0) {
      if (big > 0 || one.asleep) hud.hush(i); // what it lost isn't read as one with what it plans
      if ((!one.asleep || dead) && (by !== "thorns" || one.pose !== "strike")) stage.pose(one, "hurt", [.16, .24, .34][big]);
      Object.assign(one, { flash: 1, flare: by === "light" ? (lit_ === "s" ? ice : hot) : [1, .93, .84] });
      stage.tween(one, { flash: .5 }, .028, ease.line); stage.tween(one, { flash: 0 }, .16, ease.out, .032);
      const far = Math.min([8, 15, 26][big] * k * (one.build.boss ? .55 : 1), Math.max(3 * k, box().w - 4 * k - one.x - one.w * .42));
      one.dx = far; one.lean = [.03, .07, .12][big]; one.squash = [.03, .07, .12][big] + (one.asleep ? .15 : 0);
      stage.tween(one, { dx: 0, lean: 0, squash: 0 }, [.26, .38, .52][big], ease.over, [.05, .08, .12][big]);
      const color = by === "vial" ? hot : red;
      stage.spark(s.x - s.w * .12, s.y, [9, 24, 56][big], { color, speed: [150, 240, 380][big], up: 70, toward: 0, spread: 2.4, life: [.4, .6, .9][big], size: [2.4, 3.2, 4][big], ash: big === 2 ? .3 : .1 });
      stage.flare(0, s.x - s.w * .22, s.y, box().u * [.45, .62, .85][big], box().u * [.45, .62, .85][big], .12, { one: hot, clear: .9, layer: 0 });
      const crumbs = { speed: [150, 220, 320][big], up: 130, toward: -.3, spread: 1.9, life: [.7, .9, 1.2][big], size: [2.6, 3.4, 4.2][big], fall: 620 };
      stage.spark(s.x - s.w * .16, s.y, [5, 11, 22][big], { ...crumbs, color: matter[one.look] ?? soot }); if (matter2[one.look]) stage.spark(s.x - s.w * .16, s.y, [3, 6, 12][big], { ...crumbs, color: matter2[one.look], fall: 260 });
      const torn = pieces[one.look]; if (torn) stage.fling(torn[0], s.x - s.w * .16, s.y, [2, 4, 7][big], { speed: 260, up: 170, size: torn[1], light: torn[2], tone: torn[3], life: torn[2] ? 2.2 : 1.6, high: s.tall * .2 });
      // Splinters of fire, of no two lengths, the way the blow goes on.
      if (by === "card") [[0, 1], [-.34, .52], [.30, .66], [.62, .34]].slice(0, 2 + big).forEach(([turn, much], i) => { const long = box().u * [.46, .60, .84][big] * much, a = -.18 + turn; stage.later(.045 + i * .012, () => cut(s.x + Math.cos(a) * long * .62, s.y + Math.sin(a) * long * .62, long, a, .15, { wild: .04, clear: .8 })); });
      if (big > 0 && by !== "light") stage.flare(1, s.x, s.y, s.tall * [0, 1.1, 1.9][big], s.tall * [0, 1.1, 1.9][big], .3, { one: red, two: hot, clear: .6, layer: 0 });
      hud.number(Math.min(box().w - [24, 32, 50][big] * k, s.x + Math.min(s.w * .34, 46 * k) + (Math.random() - .5) * 14 * k), Math.max(s.top + s.tall * .28, 150 * k), dead ? Math.max(lost, n - held) : lost, big === 2 ? "huge" : "", [26, 34, 50][big], 14 * k);
      if (last) { stage.later(.030, () => stage.freeze([.05, .075, .11][big])); if (big > 0) stage.shake([0, 3, 7][big], [0, .12, .22][big]); }
      sound.hit(big, one.look);
    } else { sound.block(true); }
    if (held > 0) {
      shellOf(s.x, s.foot, Math.max(s.w, s.tall) * 1.08, .28);
      stage.spark(s.x - s.w * .3, s.y, 6, { color: ice, speed: 130, toward: Math.PI, spread: 1.6, life: .35 });
      if (lost === 0) hud.number(s.x, s.y, 0, "held", 24);
    }
  }
  // How far he steps so that the hook, and not the pole, meets the one he strikes.
  const stepTo = (one, what) => { const { wickX, u, k } = box(), hooks = hooksOf(); return one ? Math.max(-14 * k, Math.min(30 * k, one.x - one.w * .06 - wickX - hooks[what][0] * u)) : 26 * k; };
  // Where the hook of his pole is, by his height, before his middle and over the floor.
  const his = { wind: [-.28, .88], mid: [.48, .14], swing: [.40, .09], strike: [.47, .50] };
  // The others' weapons, by their own pictures: how far across and down it the end is.
  const ends = {
    mora: { wind: [.33, .22], swing: [.85, .83], strike: [.79, .47] }, tobin: { wind: [.25, .11], swing: [.86, .82], strike: [.93, .46] }, isolde: { wind: [.30, .13], swing: [.92, .80], strike: [.96, .42] },
  };
  const hooksOf = () => {
    const w = wick(), theirs = ends[w?.look], idle = theirs && stage.art(w.look); if (!idle?.ready) return his;
    const [l, t, r, b] = idle.part, much = w.tall / (b - t) / box().u, out = {};
    for (const [name, [x, y]] of Object.entries(theirs)) { const piece = stage.art(`${w.look}-${name}`); if (!piece.ready) return his; out[name] = [(x - (l + r) / 2) * much, (piece.part[3] - y) * much]; }
    return out;
  };
  /* The way the hook goes, from behind him over his head to where it stops: fire hangs on it all along. */
  function arc(to, time, broad_, step) {
    const { wickX, foot, u, k } = box(), hooks = hooksOf(), mid = [.04, .44], [ax, ay] = [hooks.wind[0] - mid[0], hooks.wind[1] - mid[1]], [bx, by] = [hooks[to][0] - mid[0], hooks[to][1] - mid[1]];
    const far = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by)) * 1.02, size = far * 2.5 * u, from = Math.atan2(ay, ax) - .25, till = Math.atan2(by, bx), x = wickX + step + mid[0] * u, y = foot - mid[1] * u;
    for (const [more, one, two, clear, late] of [[1.55, deep.r, fire, .8, 0], [1, fire, [1, .97, .82], 1, 0]]) stage.flare(20, x, y, size, size, time * (more > 1 ? 1.25 : 1), { arts: [strokes[more > 1 ? 1 : 0]].map((name) => stage.art(name)), bend: [from, till, 1 / 1.25, broad_ * more], along: .20, wild: .05, fade: false, after: late, one, two, clear });
    const hx = wickX + step + hooks[to][0] * u, hy = foot - hooks[to][1] * u;
    stage.flare(0, hx, hy, u * .30, u * .30, .34, { one: [1, .56, .20], clear: .75, after: .07 }); blazeAt(low, hx, u * .10, .34, { foot: hy + u * .05, airy: true, after: .07, clear: .9 });
    for (let i = 0; i < 6; i++) { const t = i / 5, turn = from + (till - from) * t; stage.later(.03 + t * .05, () => stage.spark(x + Math.cos(turn) * size * .40, y - Math.sin(turn) * size * .40, 4, { color: fire, speed: 120, toward: -turn + 1.57, spread: .8, up: 10, life: .45, size: 2.6 })); }
    return [hx, hy];
  }
  function stroke(i, way, j, of) {
    const one = foeAt(i); if (!one) return;
    const s = stage.spot(one), { foot, u } = box(); if (!one.build.float) s.y = Math.max(s.top + s.tall * .3, Math.min(s.y, foot - u * .50)); s.x -= s.w * .10;
    if (way === "many") { const size = Math.min(s.tall, u * 1.1) * 1.05 * (j === of - 1 ? 1.4 : 1); cut(s.x, s.y, size, [-.7, .5, -.2, .9, -1.1, .2][j % 6], .17); return; }
    // It goes round with the pole; from the hook's end the fire leaps on into the one it hits.
    const low_ = way === "heavy" || !one.build.float && s.tall < u * .75, [hx, hy] = arc(low_ ? "swing" : "strike", way === "heavy" ? .42 : .32, way === "heavy" ? .50 : .36, stepTo(one, low_ ? "swing" : "strike"));
    const tx = s.x + Math.min(s.w * .10, u * .12), ty = low_ ? Math.max(s.y, foot - s.tall * .5) : s.y, away = Math.hypot(tx - hx, ty - hy);
    if (tx > hx + u * .12) { const long = Math.max(u * .42, away * 1.12), turn = Math.max(-1.0, Math.min(.5, Math.atan2(ty - hy, tx - hx))); stage.later(.055, () => cut(hx + Math.cos(turn) * long * .5, hy + Math.sin(turn) * long * .5, long, turn, way === "heavy" ? .24 : .16, { wild: .12 })); }
  }
  // A foe that does something to itself: it shrinks together, then opens.
  function gather(one, rise, lean) {
    stage.tween(one, { squash: .16, lean: .07, dy: 5 * box().k }, .12, ease.out);
    stage.later(.13, () => { stage.tween(one, { squash: -.13, lean, dy: rise }, .13, ease.over); });
    stage.later(.42, () => { stage.tween(one, { squash: 0, lean: 0, dy: 0 }, .3, ease.both); });
  }
  const swing = (way, t0, low, aim) => {
    const w = wick(), k = box().k;
    if (way === "heavy" || way === "star") {
      const pull = way === "star" ? .20 : .14;
      at(t0 + .02, () => { stage.pose(w, "wind"); stage.tween(w, { dx: -13 * k, squash: .07, lean: -.05 }, pull, ease.out); });
      at(t0 + .02 + pull, () => { stage.pose(w, way === "star" ? "strike" : "swing", .30); stage.tween(w, { dx: 30 * k, squash: -.03, lean: .08 }, .05, ease.out); });
      at(t0 + .30, () => stage.tween(w, { dx: 0, squash: 0, lean: 0 }, .28, ease.both));
    } else if (way === "sweep") {
      at(t0 + .02, () => { stage.pose(w, "wind"); stage.tween(w, { dx: -8 * k, lean: -.05 }, .09); });
      at(t0 + .11, () => { stage.pose(w, "swing", .30); stage.tween(w, { dx: 22 * k, lean: .06 }, .10); sound.swing(1); });
      at(t0 + .34, () => stage.tween(w, { dx: 0, lean: 0 }, .22, ease.both));
    } else {
      const many = way === "many";
      at(t0 + .005, () => { stage.pose(w, "wind"); stage.tween(w, { dx: -11 * k, lean: -.06, squash: .06 }, .08); });
      at(t0 + .095, () => { sound.swing(0); stage.tween(w, { lean: .02, squash: 0 }, .03, ease.line); });
      at(t0 + .112, () => { stage.pose(w, low ? "swing" : "strike", many ? .42 : .26); stage.tween(w, { dx: stepTo(aim, low ? "swing" : "strike"), lean: .06, squash: -.03 }, .04); });
      at(t0 + (many ? .50 : .34), () => stage.tween(w, { dx: 0, lean: 0, squash: 0 }, .34, ease.both));
    }
  };

  /* A card burns up and becomes flames that fly to the lantern. */
  function burn(taken, c, t0) {
    const { el, box: was } = taken;
    at(t0, () => {
      el.classList.add("burning", `k-${c}`);
      const x = was.left + was.width / 2, y = was.top + was.height * .4;
      el.animate([{ transform: el.style.transform, opacity: 1, filter: "brightness(1)" }, { transform: `${el.style.transform} translateY(-30px) scale(.72)`, opacity: .9, filter: "brightness(2.2)", offset: .5 }, { transform: `${el.style.transform} translateY(-54px) scale(.12)`, opacity: 0, filter: "brightness(4)" }], { duration: 130, easing: "ease-in", fill: "forwards" }).onfinish = () => el.remove();
      stage.spark(x, y, 16, { color: colors[c], speed: 130, up: 110, life: .5, size: 3, wide: was.width * .6, high: was.height * .5 });
      sound.play(c);
      taken.from = [x, y - 30];
    });
  }
  function fly(from, index, c, time, land) {
    const to = stage.cup(index, view.fight?.size), [x0, y0] = from ?? [box().wickX, box().foot - box().u * .6], k = box().k, midX = (x0 + to.x) / 2 + (x0 < to.x ? -40 : 40) * k, midY = Math.min(y0, to.y) - 10 * k;
    const place = (t) => { const e = ease.both(t) * .5 + t * .5; return { x: (1 - e) ** 2 * x0 + 2 * e * (1 - e) * midX + e * e * to.x, y: (1 - e) ** 2 * y0 + 2 * e * (1 - e) * midY + e * e * (to.y - 16 * k) }; };
    const color = colors[c] ?? colors.p;
    const shot = stage.flare(13, x0, y0, 118 * k, 50 * k, time, { one: color, two: hot, clear: 1.3, fade: false, move: place });
    for (let i = 1; i < 5; i++) stage.later(time * i / 5, () => { const p = place(i / 5); stage.spark(p.x, p.y, 4, { color, speed: 40, up: 10, life: .35, size: 2.6 }); });
    stage.later(time, land);
    return shot;
  }

  /* He draws himself back while all goes dark, drives the hook into the floor as the fire comes down, holds out against its wind, and then his strength goes. */
  function callFire(t, long) {
    const k = box().k, u = box().u, w = wick(), hold = .50 + long * .05; if (!w) return;
    at(t - .20, () => { stage.pose(w, "cast"); w.mark = null; stage.tween(w, { lean: -.09, squash: .05, dx: -5 * k }, .18, ease.out); stage.tween(w, { lean: -.12 }, .07, ease.line, .18); });
    at(t + .05, () => { stage.pose(w, "plunge"); w.mark = null; w.rushed = 1; stage.tween(w, { lean: .04, squash: .07, dx: 12 * k }, .05, ease.in); const x = box().wickX + u * .45, y = box().foot; stage.later(.04, () => { stage.flare(0, x, y, u * .5, u * .22, .4, { one: fire, clear: 1.6 }); stage.spark(x, y, 16, { color: hot, speed: 210, toward: -1.2, spread: 1.6, up: 60, life: .5, size: 2.6 }); stage.flare(9, x, y, u * .8, u * .20, .6, { one: [.30, .26, .24], layer: 0 }); }); });
    at(t + .16, () => stage.tween(w, { dx: -9 * k, lean: -.03, squash: .02 }, .12, ease.out));
    for (let i = 0, n = Math.round(hold / .10); i < n; i++) at(t + .19 + i * .10, () => { stage.pose(w, i % 2 ? "gust2" : "gust1"); w.mark = null; w.rushed = .25; w.dx = -9 * k + (i % 2 ? 1.5 : -1.5) * k; });
    at(t + .19 + hold, () => { stage.pose(w, "ease", .34); w.rushed = .3; w.squash = -.02; stage.tween(w, { squash: .03, dx: -3 * k, lean: 0 }, .32, ease.both); });
    at(t + .55 + hold, () => stage.tween(w, { squash: 0, lean: 0, dx: 0 }, .30, ease.both));
  }

  /* The blaze. runs: what burns side by side; hits: what each does as it lands. */
  function blaze(lights, runs, t, long) {
    const k = box().k, unit = box().unit, dark = [0, 0, .20, .55, .70, .76][long], breath = [0, 0, .05, .12, .15, .17][long];
    const loud = runs.reduce((best, each) => (each.c !== "k" && each.long > (best?.long ?? 0) ? each : best), null);
    if (long >= 3) {
      const calls = loud?.c === "r" && stage.has("wick-plunge") && stage.has("wick-gust1") && wick()?.look === "wick";
      if (calls) callFire(t, long); else at(t - .02, () => { const w = wick(); if (!w) return; const c = loud?.c; stage.pose(w, c === "a" ? "take" : "cast", c === "a" ? 1.35 + long * .05 : c === "s" ? .30 : .80 + long * .06); stage.tween(w, { squash: -.05, lean: -.04, dx: 0 }, .16, ease.over); });
      if (loud?.c === "s") at(t + .28, () => { const w = wick(); if (!w) return; stage.pose(w, "guard", .55); stage.tween(w, { squash: .06, lean: 0 }, .10, ease.out); if (stage.has("wick-lookup")) stage.later(.55, () => { if (w.pose !== "guard" && w.pose !== "" && w.pose !== "weary") return; stage.pose(w, "lookup", .85); w.rushed = 0; w.squash = .05; stage.tween(w, { squash: -.02 }, .5, ease.both); stage.later(.35, () => { const s = stage.spot(w); stage.flare(9, s.x + s.w * .30, s.top + s.tall * .20, 44 * k, 26 * k, .9, { one: [.40, .47, .52], move: (p) => ({ x: s.x + s.w * .30 + 26 * k * ease.out(p), y: s.top + s.tall * .20 - 8 * k * p }) }); }); }); });
      if (!calls) at(t + 1.05, () => { const w = wick(); if (w) stage.tween(w, { squash: 0, lean: 0, dx: 0 }, .30, ease.both); });
    }
    // First all goes dark, and the flames draw together.
    if (breath) at(t - breath, () => { stage.tween(stage.room, { dusk: dark }, breath * .9, ease.out); stage.tween(stage.lantern, { tremble: 2.4, pull: long >= 3 ? 1 : .3 }, breath, ease.in); });
    at(t, () => {
      const x = box().lampX, y = box().lampY + 42 * unit, c = loud?.c ?? "k", lit = c === "r" ? fire : colors[c]; lit_ = c;
      sound.blaze(runs.filter((each) => each.c !== "k"), long);
      stage.freeze([0, 0, .03, .05, .07, .08][long]);
      stage.shake([0, 0, 2, 5, 9, 12][long], [0, 0, .15, .25, .42, .5][long]);
      stage.lantern.surge = [.1, .2, .4, .9, 1.2, 1.3][long]; stage.tween(stage.lantern, { pull: 0 }, .02); stage.lantern.burst = lit;
      stage.lantern.lift = [0, 0, 1, 3, 7, 9][long] * unit; stage.lantern.hot = 0; stage.lantern.dark = long >= 3 ? 1 : 0;
      stage.tween(stage.lantern, { surge: 0 }, .20 + long * .05, ease.out); stage.tween(stage.lantern, { lift: 0, tremble: 0 }, .35, ease.over);
      stage.tween(stage.lantern, { dark: 0 }, .35, ease.both, .12 + long * .05);
      // Those who stand there are black against it for a moment.
      if (long >= 3) { stage.room.shade = 1; stage.tween(stage.room, { shade: 0 }, .26, ease.in, .05); stage.room.edge = .85; stage.tween(stage.room, { edge: 0 }, .55, ease.both, .10); }
      stage.tween(stage.room, { dusk: 0 }, .32 + long * .10, ease.in);
      const { w, h } = box(), size = [150, 190, 290, 0, 0, 0][long] * k, wide = [0, 0, 0, .86, 1.25, 1.4][long] * Math.min(w, h * .8);
      if (long < 3) stage.flare(0, x, y, size, size, .35 + long * .08, { one: lit, clear: [.5, .6, .7][long] });
      else {
        stage.flare(16, x, y, wide, wide, [0, 0, 0, .42, .60, .68][long], { one: lit, two: c === "s" ? cold : heart, layer: 1, fade: false });
        const run = Math.min(w * 1.5, h) * [0, 0, 0, .7, 1.05, 1.15][long];
        stage.paints(["ring-1", "ring-2"], x, y, run, run, .27, { one: lit, two: c === "s" ? cold : heart, keep: true, wild: .12, layer: 1, move: (p) => { const by = run * (.12 + .88 * ease.out(p)); return { w: by, h: by, clear: 1 - p * p }; } });
      }
      if (long >= 4) { on.big(c); for (let i = 0; i < 3; i++) puff(x + (i - 1) * 60 * unit, y + 10 * unit, 150 * unit, .8, .18 + i * .06); }
      stage.spark(x, y, [4, 10, 30, 70, 190, 300][long], { color: lit, speed: [90, 120, 190, 280, 440, 500][long], up: 60, life: [.4, .5, .7, 1, 1.5, 1.8][long], size: [2.4, 2.6, 3, 3.2, 3.6, 4][long], wide: box().gap * lights.length, fall: 150 });
      for (let i = 0; i < lights.length; i++) if (lights[i] === "k") stage.flare(9, stage.cup(i).x, stage.cup(i).y - 20 * unit, 80 * unit, 80 * unit, .8, { one: [.16, .10, .22] });
      view.fight.lights = []; stage.empty(); draw();
    });
    runs.forEach((each, i) => { const when = t + i * .18; at(when, () => comes(each)); });
    return t + (runs.length - 1) * .18;
  }
  function comes({ c, long }) {
    const { k, foot, w, u, lampX, lampY, from, wickX, unit, h } = box(), y = lampY + 44 * unit;
    if (c === "r") {
      // It falls out of the lantern onto the foes, and never touches the one who lit it.
      const there_ = stage.bodies.foes.filter((one) => one && !one.gone), high = [0, .42, .62, .95, 1.35, 1.6][long] * u, many = there_.length > 1, less = many ? .70 : 1, thin = many ? .78 : 1;
      // While it burns nothing hangs over them; among several one sees who stands in it.
      if (long >= 2) stage.bodies.foes.forEach((one, i) => { if (one && !one.gone) hud.hush(i); });
      if (long >= 2) there_.forEach((one, n) => { for (let i = 0; i < Math.min(4, long); i++) { const s = stage.spot(one), bow = (i - 1.5) * 26 * k; stage.flare(13, lampX, y, (140 - i * 10) * k, 54 * k, .13, { after: i * .022 + n * .02, one: fire, two: hot, clear: 1.2, fade: false, move: (t) => ({ x: lampX + (s.x - lampX) * t + bow * Math.sin(t * 3.14), y: y + (s.foot - s.tall * .25 - y) * ease.in(t) }) }); } });
      if (there_.length) stage.later(.10, () => { const list = there_.map((one) => stage.spot(one).x), mid = list.reduce((a, b) => a + b, 0) / list.length; stage.glow(mid, foot - high * .35, [0, .16, .36, .62, .95, 1.05][long], [1, .50, .17], (long >= 3 ? 1.30 : .55) + long * .12); });
      there_.forEach((one, n) => {
        const s = stage.spot(one), foot = s.foot + 5 * k, wide = Math.min(s.w, u * 1.5), late = .09 + n * .05, over = one.build.float ? .72 : 1;
        // Behind it the great dark tongues, highest in the middle; over it the orange; low before it the bright ones.
        if (long >= 3) for (const [dx, tall_] of long >= 4 ? [[-.42, .74], [.05, 1.28], [.46, .82]] : [[-.22, .90], [.26, 1.05]]) blazeAt(tall, s.x + dx * wide, Math.max(high, s.tall * .72) * tall_, .98 + long * .08, { foot, after: late + Math.abs(dx) * .10, one: [.62, .05, .03], two: [.95, .26, .05], layer: 0, loop: .13, wild: .8, flip: n % 2 === 1 });
        blazeAt(broad, s.x - wide * .04, high * .62 * over * less, (long >= 3 ? .76 : .46) + long * .07, { foot, after: late + (long >= 3 ? .16 : .02), loop: .085, flip: n % 2 === 1, two: [1, .90, .58], clear: thin });
        if (long >= 3) { blazeAt(tall, s.x + (n % 2 ? .24 : -.26) * wide, high * .78 * less, .84 + long * .06, { foot, after: late + .20, clear: .92 * thin }); }
        // Small ones before and behind each other seat it on the floor, and the floor gives it back.
        if (long >= 2) [[-.50, -7, .62], [.46, -5, .70], [-.22, 1, 1], [.24, 4, 1.05], [.02, 9, .85], [-.38, 11, .55], [.40, 12, .5]].slice(0, long >= 4 ? 7 : long + 1).forEach(([dx, down, much], i) => blazeAt(low, s.x + dx * wide, u * (.15 + long * .022) * much, (long >= 3 ? 1.35 : .46) + long * .10, { foot: foot + down * k, after: late + (long >= 3 && down >= -4 ? .17 : .03) + Math.abs(dx) * .14 + i * .012, one: down < 0 ? fire : [1, .55, .13], two: down < 0 ? [1, .72, .30] : [1, .95, .74], loop: .06, layer: down < -4 ? 0 : 2 }));
        if (long >= 3) { stage.flare(0, s.x, foot + 10 * k, wide * 1.5, u * .20, 1.0 + long * .16, { one: [1, .55, .16], clear: 1.1, after: late, layer: 0 }); stage.flare(0, s.x, foot + 6 * k, wide * 1.1, u * .12, 1.9, { one: [.85, .16, .03], clear: .7, after: late + .55 + long * .08, layer: 0 }); }
        if (long >= 3) for (let i = 0; i < long - 1; i++) puff(s.x + (i - (long - 2) / 2) * wide * .42, s.foot - high * .75, u * (.42 + long * .06), 1.2, late + .42 + i * .09);
        stage.flare(0, s.x, s.foot + 4 * k, wide * 1.7, u * .30, .5 + long * .16, { one: fire, clear: .55 + long * .08, after: late, layer: 0 });
      });
      if (long >= 4) for (let i = 0; i < 9; i++) stage.later(.15 + i * .1, () => stage.spark(from + (w - from) * Math.random(), foot, 7, { color: red, up: 130, speed: 30, life: 1.1, size: 2.6, wide: 90 * k, fall: -20 }));
    }
    if (c === "s") {
      const streams = long >= 3 ? 7 : long;
      for (let i = 0; i < streams; i++) { const bow = (i - (streams - 1) / 2) * 46 * k; stage.flare(13, lampX, y, (150 - i * 8) * k, 62 * k, .24, { after: i * .035, one: blue, two: ice, clear: 1.4, move: (t) => ({ x: lampX + bow * Math.sin(t * 3.14) * .8 + (wickX - lampX) * ease.in(t), y: y + (foot - u * .5 - y) * ease.in(t) }), fade: false }); }
      stage.later(.20, () => stage.glow(wickX + u * .5, foot - u * .3, [0, .14, .28, .46, .62, .68][long], [.28, .56, 1], .9 + long * .15));
      if (long >= 3) stage.later(.22, () => { blazeAt(tall, wickX - u * .16, u * 1.7, .8, { one: blue, two: cold, layer: 0, loop: .12 }); blazeAt(tall, wickX + u * .22, u * 1.35, .7, { one: blue, two: cold, layer: 0, after: .06, loop: .11 }); for (let i = 0; i < 6; i++) stage.later(i * .07, () => stage.spark(wickX, foot, 9, { color: ice, up: 210, speed: 40, life: .9, size: 2.6, wide: u * .8, fall: -30 })); });
      stage.later(.2, () => {
        const size = [0, 1.12, 1.18, 1.24, 1.32, 1.36][long] * u;
        dome(size, .60 + long * .12, .60 + long * .05); for (const [dx, down] of long >= 3 ? [[-.34, 2], [0, 8], [.34, 3]] : [[0, 4]]) blazeAt(low, wickX + dx * u, u * (.12 + long * .012), .5 + long * .1, { foot: foot + down * k, one: blue, two: cold, loop: .07 });
        if (long >= 3) { stage.flare(1, wickX, foot, size * 1.7, size * .34, .6, { one: blue, two: ice, layer: 0 }); }
        stage.spark(wickX, foot - u * .5, 8 + long * 9, { color: ice, speed: 150, up: 60, life: .7, size: 2.4, wide: u * .6, high: u * .7 });
      });
    }
    if (c === "a") {
      const pile = $("draw").getBoundingClientRect(), pot = $("pot").getBoundingClientRect(), ends = [...Array(long).fill(pile), ...Array(long > 1 ? 1 : 0).fill(pot)];
      // It comes down into the lantern held up for it, flame after flame, and from there to where it is kept.
      const taken = long >= 3, hx = wickX + u * .16, hy = foot - u * .80, gap_ = taken ? .075 : 0;
      if (taken) for (let i = 0; i < long; i++) {
        const bow = (i - (long - 1) / 2) * 60 * k;
        stage.flare(13, lampX, y, 116 * k, 46 * k, .20, { after: i * gap_, one: gold, two: hot, clear: 1.4, fade: false, move: (t) => ({ x: lampX + (hx - lampX) * t + Math.sin(t * 3.14) * bow, y: y + (hy - y) * ease.in(t) }) });
        stage.later(i * gap_ + .20, () => { const w_ = wick(); if (!w_) return; w_.flash = .55 + i * .1; w_.flare = [1, .84, .48]; stage.tween(w_, { flash: 0 }, .26, ease.line); stage.flare(0, hx, hy, u * (.26 + i * .05), u * (.26 + i * .05), .30, { one: [1, .86, .5], clear: 1.5 }); stage.glow(hx + u * .3, hy, .30 + i * .10, [1, .72, .26], .5); stage.spark(hx, hy, 9, { color: gold, up: 90, speed: 80, life: .6, size: 2.3 }); });
      }
      if (taken) stage.later(long * gap_ + .24, () => {
        // Full: it holds its breath, opens like a fan, and a wave of gold runs along the floor and wakes the dead candles by the wall.
        const w_ = wick(); if (w_) stage.tween(w_, { squash: -.05 }, .10, ease.over), stage.later(.6, () => stage.tween(w_, { squash: 0 }, .4, ease.both));
        stage.glow(hx + u * .3, hy, .85, [1, .74, .28], 1.0); stage.shake(3, .2);
        fan(hx, hy, h); stage.flare(0, hx, hy, u * .24, u * .24, .22, { one: [1, .92, .66], clear: 1.5 });
        for (const side of [1, -1]) { stage.flare(0, hx, foot + 5 * k, 10, u * .16, .62, { one: gold, layer: 0, fade: false, move: (p) => ({ x: hx + side * p * w, w: u * (.6 + p * 1.2), clear: 1.7 * (1 - p * .6) }) }); for (let i = 1; i < 9; i++) stage.later(i * .062, () => stage.spark(hx + side * w * i / 9, foot + 2 * k, 7, { color: i % 2 ? gold : hot, up: 150, speed: 40, life: .8, size: 2.4, wide: u * .5, fall: 60 })); }
        for (const [n, { x: cx, y: cy, caged }] of stage.wicks().sort((a, b) => Math.hypot(a.x - hx, a.y - hy) - Math.hypot(b.x - hx, b.y - hy)).entries()) { const tall = (caged ? 22 : 17) * k, after = .10 + n * .08; stage.flare(19, cx, cy - (caged ? 0 : tall * .45), tall * .62, tall, 1.9, { one: [1, .62, .18], two: [1, .95, .75], layer: 0, after, clear: 1 }); stage.flare(0, cx, cy, (caged ? 150 : 90) * k, (caged ? 150 : 90) * k, 1.9, { one: [1, .6, .2], layer: 0, after, clear: caged ? .5 : .32 }); }
        for (let i = 0; i < 7; i++) stage.later(i * .10, () => stage.spark(w * .5, foot - u * 1.1, 10, { color: i % 2 ? gold : hot, speed: 26, up: -8, life: 1.7, size: 2.5, wide: w * .95, high: u * 1.2, fall: 46 }));
        // One ribbon for each card, bent down to the hand; the oil falls into its pot.
        const seats_ = $("hand").getBoundingClientRect(), many = Math.max(1, tower.shine.a[long]);
        for (let i = 0; i < many; i++) { const tx = seats_.left + seats_.width * (.5 + (i - (many - 1) / 2) * .13), ty = seats_.top + seats_.height * .35, bend = (i - (many - 1) / 2) * 40 * k; stage.flare(13, hx, hy, 170 * k, 40 * k, .34, { after: i * .10, one: gold, two: hot, clear: 1.5, fade: false, move: (t) => ({ x: hx + (tx - hx) * ease.both(t) + Math.sin(t * 3.14) * (60 * k + bend), y: hy + (ty - hy) * ease.in(t) - Math.sin(t * 3.14) * 46 * k }) }); stage.later(i * .10 + .33, () => { stage.flare(0, tx, ty, 150 * k, 190 * k, .34, { one: gold, clear: .9 }); stage.spark(tx, ty, 9, { color: gold, up: 80, speed: 90, life: .5, size: 2.4, wide: 60 * k }); }); }
      });
      const [fx, fy] = taken ? [hx, hy] : [lampX, y];
      ends.forEach((to, i) => { const tx = to.left + to.width / 2, ty = to.top + to.height / 2, bow = (i - ends.length / 2) * 34 * k, late = taken ? .24 + Math.min(i, long - 1) * gap_ : 0; stage.flare(13, fx, fy, 88 * k, 36 * k, .24 + i * .02, { after: late, one: gold, two: hot, clear: 1.5, fade: false, move: (t) => ({ x: fx + (tx - fx) * t + Math.sin(t * 3.14) * bow, y: fy + (ty - fy) * ease.in(t) - Math.sin(t * 3.14) * 24 * k }) }); });
      stage.later(taken ? .24 + (long - 1) * gap_ + .24 : .3, () => { badge(pile.left + pile.width / 2, pile.top + pile.height * .55, "card", tower.shine.a[long]); if (long > 1) badge(pot.left + pot.width / 2, pot.top + pot.height * .55, "drop", long > 3 ? 2 : 1); });
      if (long >= 3) for (let i = 0; i < 6; i++) stage.later(i * .12, () => stage.spark(from + (w - from) * (Math.random() - .2), y + 20 * k, 12 + long * 4, { color: gold, speed: 30, up: -10, life: .9, size: 2.6, wide: w * .5, high: 260 * k, fall: 90 }));
    }
  }

  /* Rays out of the lantern he holds up: two layers that turn against each other, drawn back into it before it is lowered. */
  function fan(x, y, h) {
    const at_ = (much, spin) => (p) => { const open = p < .22 ? ease.out(p / .22) : p > .80 ? 1 - ease.in((p - .80) / .20) : 1, w = wick(), dx = w?.dx ?? 0; return { x: x + dx, w: Math.max(2, h * much * open), h: Math.max(2, h * much * open), turn: spin * p, clear: .9 * Math.min(1, open * 1.3) }; };
    const with_ = () => ({ x: x + (wick()?.dx ?? 0) }); void at_;
    stage.flare(21, x, y, h * 1.5, h * 1.5, .62, { one: gold, two: hot, layer: 0, fade: false, move: with_ });
    // What it was: drops of golden wax and glowing ash, that sway down for a while.
    const { w, k, u } = box(); for (let i = 0; i < 12; i++) stage.later(.10 + i * .05, () => { stage.spark(x + (Math.random() - .3) * w * .5, y - u * (.1 + Math.random() * .5), 4, { color: i % 3 ? gold : hot, speed: 24, up: 6, life: 1.8, size: 2.8, wide: w * .3, high: u * .3, fall: 58 }); }); void k;
  }

  /* A dome of blue flame about the one who climbs. hit: how hard it is struck, if it is. */
  function dome(size, time, clear, hit = 0) {
    const { wickX, foot, from } = box();
    stage.flare(5, wickX, foot - size * .5, Math.min(size * .98, (from - wickX) * 2.35), size, time, { one: blue, two: ice, clear, more: [hit, 0], ...(hit ? {} : { move: (p) => { const by = 1 + .06 * Math.sin(Math.min(1, p * time / .30) * 3.14); return { h: size * by, y: foot - size * by * .5 }; } }) });
  }
  function hurtMe(event, big, nth = 0) {
    const theirs_ = event.of ?? 1;
    const { held, lost, hp } = event, w = wick(), k = box().k; if (!w) return; const s = stage.spot(w);
    view.hp = hp; const broke = event.broke ?? 0; if (view.fight && !view.fight.done) { view.fight.guard = Math.max(0, view.fight.guard - held); view.fight.glass = Math.max(0, view.fight.glass - broke); }
    if (broke > 0) { stage.fling(["shard-1", "shard-2", "shard-3", "shard-4"], s.x + s.w * .4, s.y, 8 + Math.min(14, broke), { speed: 360, up: 160, toward: 0, spread: 2.2, size: 17, fall: 1000, tone: [.86, 1.05, 1.1], clear: .7, uneven: true, life: .7, high: s.tall * .7 }); sound.glass(); badge(Math.max(46 * k, s.x), s.top + 26 * k, "pane", -broke); stage.company({ glass: view.fight?.glass ?? 0 }); }
    if (held > 0) {
      if (lost === 0) stage.pose(w, "guard", .30); sound.block(lost === 0);
      if (lost > 0) stage.fling(["shard-1", "shard-2", "shard-3", "shard-4"], s.x + s.w * .35, s.y, 13, { speed: 330, up: 90, toward: Math.PI, spread: 3.0, size: 19, fall: 1300, tone: [.62, .84, 1.2], clear: .42, uneven: true, life: .42, high: s.tall * .7 });
      if (lost > 0) for (let i = 0; i < 9; i += 2) { const turn = -1.45 + i * .27; stage.spark(s.x + Math.cos(turn) * s.tall * .44, s.y + s.tall * .10 + Math.sin(turn) * s.tall * .56, 2, { color: blue, speed: 520, toward: Math.PI + turn * .6, spread: 1.2, life: .30, size: 1.7, wide: s.w * .22, high: s.tall * .14 }); }
      else {
        // It gives where it is struck, rings run out from there, and each blow leaves its mark on it.
        const size = s.tall * 1.14, cx = box().wickX + Math.min(size * .98, (box().from - box().wickX) * 2.35) * .40, cy = box().foot - size * .46;
        dome(size, .42, 1.25, 1);
        for (let i = 0; i < 2; i++) stage.paints(["ring-1", "ring-2"], cx, cy, 9, 9, .30, { after: i * .08, one: blue, two: ice, keep: true, wild: .08, move: (p) => { const by = size * (.10 + (.42 + i * .16) * ease.out(p)); return { w: by * .62, h: by, clear: (1 - p) * 1.1 }; } });
        if (nth > 0) stage.paints(["crack-1"], cx - size * .13, cy, size * .26, size * .30, .40, { one: ice, two: [1, 1, 1], keep: true, wild: 0, turn: nth * 1.3 });
        // Nothing came through, but it was struck: the page stops for a blink, and it slides back on its heels.
        const back = Math.min(8 + held * .35, 20) * k; stage.later(.02, () => stage.freeze(held >= 10 ? .07 : .045)); stage.shake(held >= 10 ? 5 : 3, .16); stage.tween(w, { dx: -Math.min(back, Math.max(5 * k, box().wickX - box().u * .5)), lean: -.04 }, .06, ease.out); stage.later(.10, () => { stage.dust(w, .5); stage.tween(w, { dx: 0, lean: 0 }, .34, ease.both); });
      }
      stage.spark(s.x + s.w * .4, s.y, 10, { color: ice, speed: 180, toward: 0, spread: 2, life: .4 });
      hud.number(Math.max(40 * k, box().wickX - s.w * .12), s.top + 4 * k, held, "held", 24);
    }
    if (lost > 0) {
      const heavy = big || lost * 5 >= view.most;
      const held_ = theirs_ > 2 && nth === 1 && stage.has("wick-parry"), slid = theirs_ > 2 && nth === theirs_ - 1 && stage.has("wick-slide");
      stage.pose(w, held_ ? "parry" : slid ? "slide" : "hurt", slid ? .55 : theirs_ > 1 ? .42 : heavy ? .32 : .24); Object.assign(w, { flash: .9, flare: [1, .92, .82], dy: theirs_ > 2 && nth === 1 ? -13 * k : 0, dx: -Math.min(heavy ? 32 * k : [14, 6, 14][nth % 3] * k, Math.max(4 * k, box().wickX - box().u * .50)), lean: held_ || slid ? 0 : heavy ? -.12 : -.07 });
      if (held_) { w.dy = 0; w.squash = .09; stage.tween(w, { squash: 0 }, .3, ease.over); }
      if (slid) { w.dx = 16 * k; stage.tween(w, { dx: -Math.min(30 * k, Math.max(8 * k, box().wickX - box().u * .5)) }, .26, ease.out); for (let i = 0; i < 6; i++) stage.later(i * .04, () => { const at_ = stage.spot(w); stage.flare(9, at_.x + (.30 - i * .07) * s.tall, s.foot, s.tall * .30, s.tall * .13, .55, { one: [.40, .34, .29], layer: 2 }); stage.spark(at_.x - s.tall * .36, s.foot - 3 * k, 4, { color: [1, .70, .30], speed: 170, toward: Math.PI, spread: .5, up: 60, life: .35, size: 2, fall: 500 }); }); stage.later(.30, () => stage.tween(w, { dx: 0 }, .34, ease.both)); }
      stage.tween(w, { flash: .4 }, .028, ease.line); stage.tween(w, { flash: 0 }, .16, ease.out, .032); { const c_ = stage.spot(w); stage.flare(0, c_.x + c_.w * .34, c_.y, c_.tall * .55, c_.tall * .55, .22, { one: [1, .20, .07], clear: .42 }); stage.spark(c_.x, c_.y, 5, { color: [.30, .06, .07], speed: 210, toward: Math.PI, spread: 1.0, up: 60, life: .9, size: 5, ash: 1, fall: 300 }); stage.spark(c_.x - c_.w * .22, c_.foot - c_.tall * .33, 8, { color: [1, .62, .2], speed: 170, toward: Math.PI, spread: 1.2, up: 70, life: .6, size: 2.2 }); } if (!slid) stage.tween(w, { dx: 0, dy: 0, lean: 0 }, .32, ease.over);
      stage.room.danger = theirs_ > 1 && !big ? .08 : heavy ? .40 : .24;
      stage.shake(big ? 12 : heavy ? 9 : 4, heavy ? .3 : .18); stage.later(.030, () => stage.freeze(big ? .12 : heavy ? .10 : theirs_ > 2 ? .03 : .055)); if (heavy && !stage.calm()) { const z = stage.room.zoom; stage.tween(stage.room, { zoom: z * 1.035 }, .05, ease.out); stage.tween(stage.room, { zoom: z }, .30, ease.both, .10); }
      stage.spark(s.x, s.y, heavy ? 34 : 14, { color: red, speed: 220, toward: Math.PI, spread: 2.4, life: .6, ash: .3 });
      if (heavy) { stage.rock(-.05); stage.dust(w, 1); }
      hud.number(Math.max(40 * k, box().wickX - s.w * .12), s.top + 4 * k, lost, "mine", heavy ? 44 : 32);
      sound.hurt(heavy);
    }
    danger();
  }
  /* The page draws near while they strike: the picture and what is written over it together. */
  let nearNow = 1;
  function near(z, x, y, time = .25, how = "cubic-bezier(.65,0,.35,1)") {
    if (stage.calm()) z = 1;
    if (z === 1 && nearNow === 1) return;
    if (nearNow === 1) Object.assign(stage.room, { zoomX: x, zoomY: y });
    nearNow = z; stage.tween(stage.room, z === 1 ? { zoom: 1 } : { zoom: z, zoomX: x, zoomY: y }, time, ease.both);
    // Bars and signs go along with those they belong to, at their own size, and never off the page.
    for (const one of $("fighters").children) {
      if (one.classList.contains("dead")) continue;
      one.style.transition = `translate ${time}s ${how}, opacity .3s`;
      if (z === 1) { one.style.translate = ""; continue; }
      const [left_ = 0, top_ = 0] = (one.style.transform.match(/-?[\d.]+(?=px)/g) ?? []).map(Number), wide = one.offsetWidth, l = one.classList.contains("plan") ? left_ - wide / 2 : left_, dx = (l + wide / 2 - x) * (z - 1), dy = (top_ + $("fighters").offsetTop - y) * (z - 1);
      const w_ = box().w, badge_ = one.querySelector(".guard:not(.none)") ? 26 : 8;
      one.style.translate = `${Math.max(Math.min(0, badge_ - l), Math.min(Math.max(0, w_ - 8 - l - wide), dx))}px ${dy}px`;
    }
    for (const id of ["numbers", "gives"]) { const one = $(id), top = one.offsetTop; one.style.transition = `transform ${time}s ${how}, transform-origin ${time}s ${how}, opacity .15s`; if (z !== 1) one.style.transformOrigin = `${x}px ${y - top}px`; one.style.transform = z === 1 ? "" : `scale(${z})`; }
    document.body.classList.toggle("theirs", z !== 1);
  }
  const nearFoes = () => { const { w, h, foot, lampY, unit } = box(); if (w < h) near(stage.bodies.foes.filter((one) => one && !one.gone).length > 1 ? 1.07 : 1.13, w * .5, lampY + 20 * unit, .28); else near(1.08, w * .5, foot, .28); };
  const stays = ["antlered", "coil"];   // what is worth more than the rest goes down slowly, and leaves something behind
  const slowly = (one) => !!one && (one.build.boss || stays.includes(one.look));
  // Where the light of each lies as they kneel: from their middle and from the floor, by their height.
  const goesOut = { wick: [-.13, .16], mora: [.42, .80], tobin: [.27, .47], isolde: [.48, .04] };
  function fall(i) {
    const one = foeAt(i); if (!one || one.gone) return;
    one.gone = true; const s = stage.spot(one), k = box().k, boss = one.build.boss, great = slowly(one), aside = great && box().w < box().h ? box().w * .11 : 9 * k, sinks = one.look === "antlered" && stage.has("antlered-sink") ? .62 : .40, burnt = !great && one.lit && stage.clock - one.lit < .5 && stage.bodies.foes.filter(Boolean).length > 1, start = great ? 1.62 : burnt ? .40 : .05, time = great ? (boss ? 1.1 : .85) : .7, tall_ = boss && one.look === "firstdark"; // so tall that it goes on sinking where it lies
    if (great) {
      // Struck for the last time it hangs a moment, then its knees give, and its lights go out one by one.
      if (boss) one.half = true;
      stage.pose(one, "hurt"); one.shade = .8; stage.tween(one, { shade: 0 }, .5, ease.in, .06);
      stage.later(.14, () => { if (one.look === "antlered" && stage.has("antlered-knee")) { stage.pose(one, "knee"); one.rushed = .2; } if (boss) { stage.tween(one, { squash: .26, lean: .05, dx: aside }, sinks - .14, ease.in); stage.later(sinks - .24, () => stage.dust(one, 1.5)); } else stage.tween(one, { squash: .05, dx: aside }, .26, ease.in); if (wick()) stage.tween(wick(), { dx: -Math.min(40 * k, Math.max(6 * k, box().wickX - box().u * .42)) }, .7, ease.both, .3); });
      stage.later(.10, () => stage.quench(.32));
      for (let i = 0; i < 3; i++) puff(s.x + (i - 1) * s.w * .34, s.foot - s.tall * .30, s.tall * .62, 1.3, .10 + i * .05, { one: [.62, .36, .20], two: [.95, .66, .38], clear: .55, layer: 0 });
      if (one.look === "antlered" && stage.has("antlered-sink")) stage.later(.30, () => { stage.pose(one, "sink"); one.rushed = .25; one.shade = .75; stage.tween(one, { shade: .35, squash: .04 }, .32, ease.in); });
      stage.later(sinks, () => { stage.pose(one, one.look === "antlered" && stage.has("antlered-lie2") ? "lie2" : "down"); one.squash = tall_ ? .16 : boss ? .14 : -.05; stage.tween(one, { squash: tall_ ? .22 : .06, lean: 0 }, .12, ease.in); });
      stage.later(sinks + .12, () => { if (tall_) stage.tween(one, { squash: .34 }, 1.5, ease.both); else stage.tween(one, { squash: 0 }, .4, ease.over); if (!boss) stage.tween(one, { shade: 0 }, .25); stage.shake(boss ? 9 : 5, .28); if (boss) shudder(1.4); for (const side of [-1, 1]) for (let i = 0; i < 3; i++) stage.flare(9, s.x, s.foot, s.w * .5, s.tall * .13, .75, { one: [.30, .28, .26], layer: i % 2 ? 2 : 0, after: i * .03, move: (p) => ({ x: s.x + side * (s.w * .30 + (30 + i * 28) * k * ease.out(p)), w: s.w * (.35 + .35 * p) }) }); });
      const lights = one.look === "antlered" ? [[-.30, .62], [.28, .60], [-.16, .72], [.18, .74], [-.04, .80], [.06, .70]] : boss ? [[-.2, .5], [.1, .62], [.3, .4], [0, .3]] : [[-.1, .4], [.15, .3]];
      lights.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).forEach(([dx, up], n) => stage.later(.80 + n * .13 + (n === lights.length - 1 ? .28 : 0), () => { wisp(s.x + dx * s.w, s.foot - up * s.tall * .55, box().u * (.42 + n % 3 * .08), 1.5); stage.spark(s.x + dx * s.w, s.foot - up * s.tall * .8, 2, { color: hot, up: 40, speed: 20, life: .4, size: 2 }); sound.snuff?.(); }));
      stage.tween(one, { inner: 0 }, .7, ease.line, .7);
    }
    // One lies there and grows cold: its color goes, the last light in its ribs gutters out, and the room is darker for it.
    const cold = one.look === "antlered" && stage.has("antlered-lie2");
    if (cold) {
      const rib = [s.x + aside + s.w * .10, s.foot - s.tall * .16];
      for (const [when_, much, time_] of [[.52, 1.1, .5], [1.05, .8, .22], [1.34, .95, .16], [1.62, .55, .34]]) stage.later(when_, () => stage.flare(0, ...rib, s.w * .42, s.tall * .24, time_, { one: [1, .42, .12], two: hot, clear: much, layer: 2 }));
      stage.tween(one, { drain: 1 }, 1.5, ease.both, .55); stage.tween(one, { shade: .42 }, 1.0, ease.both, 1.0);
      stage.tween(stage.room, { level: .52 }, .8, ease.both, .7); stage.later(start + time, () => stage.tween(stage.room, { level: .74 }, 1.2, ease.both));
    } else stage.tween(one, { burn: 1 }, time, ease.line, start);
    const slot = one, steps = boss ? 14 : great ? 10 : 7, high = great ? s.tall * .62 : s.tall;
    // Black flakes with burning edges, blown up toward the lantern.
    for (let j = 0; j < steps; j++) stage.later(start + j * time / steps, () => { stage.spark(s.x, s.foot - high * j / steps, great ? 20 : 9, { color: fire, speed: 60, up: 80, life: great ? 1.5 : 1, size: 2.6, wide: s.w * .8, high: s.tall * .12, fall: -46, ash: .72 }); });
    if (great) stage.later(start + time * .9, () => { stage.lantern.surge = Math.max(stage.lantern.surge, 1.1); stage.tween(stage.lantern, { surge: summit ? .85 : 0 }, 1.0); stage.flare(0, box().lampX, box().lampY + 40 * box().unit, 260 * k, 260 * k, .7, { one: gold, clear: .8 }); });
    for (let j = 0; j < (great ? 11 : 4); j++) stage.later(start + .15 + j * .07, () => { const x0 = s.x + (Math.random() - .5) * s.w * .5, y0 = s.foot - high * (.2 + j * .08), cup = stage.cup(Math.floor(Math.random() * Math.max(1, stage.lantern.slots))), tx = cup.x, ty = cup.y; stage.flare(13, x0, y0, 62 * k, 26 * k, .55, { one: fire, two: hot, clear: 1, fade: false, move: (t) => ({ x: x0 + (tx - x0) * ease.both(t) + Math.sin(t * 3.14) * (j - 3) * 14 * k, y: y0 + (ty - y0) * ease.in(t) - Math.sin(t * 3.14) * 30 * k }) }); });
    sound.fall(boss);
    stage.later(start + time + .05, () => { const at_ = stage.bodies.foes.indexOf(slot); if (great && !boss) stage.leave(slot.look, s.x + aside, s.foot, s.tall); if (at_ >= 0) { stage.drop(at_); if (view.fight) draw(); } });
  }
  /* A great moment has the page to itself: no line of words lies over it. */
  let grandTill = 0;
  const grand = (long) => { grandTill = Math.max(grandTill, stage.clock + long); document.body.classList.add("grand"); stage.later(long, () => { if (stage.clock >= grandTill - .02) document.body.classList.remove("grand"); }); };
  const mine = (what, n, color = gold) => { const s = stage.spot(wick()); hud.number(s.x, s.top + 6, sign(icon(what), "").innerHTML ? "" : n, "", 1); void color; badge(s.x, s.top + 10 * box().k, what, n); };
  let rangAt = -9;
  const lately = [];
  function badge(x, y, what, n, size = 22) {
    // Two that come at once stand one over the other, and none goes off the page.
    x = Math.max(28 * box().k, Math.min(box().w - 28 * box().k, x));
    const now = performance.now(); while (lately.length && now - lately[0].at > 700) lately.shift();
    const under = lately.filter((one) => Math.abs(one.x - x) < 90 && Math.abs(one.y - y) < one.high + size * .9).at(-1);
    if (under) y = under.y - under.high * .5 - size * .9;
    lately.push({ at: now, x, y, high: size * 1.1 });
    const one = document.createElement("b"); one.className = `n sign st-${what}`; one.innerHTML = icon(what); if (n) one.append(n > 0 ? `+${n}` : String(n));
    one.style.cssText = `left:${x}px;top:${y}px;font-size:${size * box().k}px`; $("numbers").append(one);
    one.animate([{ transform: "translate(-50%,-20%) scale(.6)", opacity: 0 }, { transform: "translate(-50%,-70%) scale(1.15)", opacity: 1, offset: .25 }, { transform: "translate(-50%,-90%) scale(1)", opacity: 1, offset: .7 }, { transform: "translate(-50%,-150%) scale(.9)", opacity: 0 }], { duration: 850, fill: "forwards" }).onfinish = () => one.remove();
  }
  // Moths called, a bell hung, glass blown: each has a way of doing its own.
  const own_ = () => { const w = wick(); if (w && w.look !== "wick" && stage.has(`${w.look}-own`) && ["", "weary", "guard"].includes(w.pose)) { stage.pose(w, "own", .62); w.squash = .04; stage.tween(w, { squash: 0 }, .22, ease.over); } };
  const shellOf = (x, foot, size, time) => { stage.flare(5, x, foot - size * .5, size * .92, size, time, { one: blue, two: ice, clear: .62, more: [0, 0], move: (p) => { const by = .84 + .16 * ease.out(Math.min(1, p * 2.4)); return { h: size * by, y: foot - size * by * .5 }; } }); blazeAt(low, x, size * .16, time, { foot: foot + 4 * box().k, one: deep.s, two: ice, clear: .7, layer: 0 }); };
  // Two painted hoops of fire that rise from the feet to the brow, one after the other.
  const hoops = (x, foot, wide, high, color, time = .45) => { for (const i of [0, 1]) stage.paints(["ring-1", "ring-2"], x, foot, 9, 9, time, { after: i * .08, one: color, two: hot, keep: true, wild: .1, layer: 0, move: (p) => { const e = ease.out(p), w_ = wide * (1.15 - .30 * e); return { y: foot - high * .92 * e, w: w_, h: w_ * .34, clear: .9 * Math.min(1, p * 6) * (1 - p) ** .7 }; } }); };
  const ring = (time = .45) => { const { wickX, foot, u } = box(); hoops(wickX, foot, u * .85, u, gold, time); stage.spark(wickX, foot - u * .3, 14, { color: gold, up: 120, speed: 60, life: .7, size: 2.3, wide: u * .6 }); };

  const drawn = (list, t) => list.forEach((one, i) => at(t + i * .07, () => { const p = $("draw").getBoundingClientRect(), h = $("hand").getBoundingClientRect(); hand.land(one, p.left - h.left, p.top - h.top); sound.draw(i); if (view.fight) { view.fight.draw = Math.max(0, view.fight.draw - 1); $("draw-n").textContent = view.fight.draw; } }));

  /** Plays one move's telling out. taken: the card that left the hand. after: the run once it was made. */
  function tell(told, after, taken) {
    run = after; mark++;
    const next = takeView(after), mine_ = mark, k = box().k; summit = after.at === "over" && !!after.won;
    let t = Math.max(stage.clock, free), t0 = t, contact = t, seat = 0, seats = 0, hits = 0, end = t, me = "", way = "light", blow = t, theirs = null, blowAt = 0, rung = t, broken = t, gone_ = 0, last = t, struckN = 0, kept_ = 0, block = false;
    waiting++;
    const f = view.fight;
    const foesHits = told.filter((each) => each.t === "hit" && each.by === "card").length;
    const lightsIn = [...(f?.lights ?? [])];
    let coming = [], base = t, shining = null;
    const flush = () => { if (coming.length) { const list = coming; coming = []; drawn(list, base); end = Math.max(end, base + (list.length - 1) * .07 + .26); base += list.length * .07; } };
    const bossHit = (kind) => isBoss(kind);
    for (const each of told) {
      if (each.t !== "draw") flush();
      switch (each.t) {
        case "play": {
          me = face(each.card).name; way = wayOf(me);
          const strikesOut = foesHits > 0;
          contact = t0 + (strikesOut ? { light: .18, many: .18, heavy: .21, sweep: .21, star: .52 }[way] : .08);
          seat = t0 + (way === "star" ? .60 : way === "heavy" ? .32 : strikesOut ? .34 : .20);
          if (taken) burn(taken, face(each.card).c, t0);
          at(t0, () => { if (view.fight) view.fight.oil -= each.cost ?? face(each.card).cost; draw(); if (view.fight) hand.left(view.fight.oil); });
          if (strikesOut) { const aim = foeAt(each.target); swing(way, t0, aim && !aim.build.float && aim.tall < box().u * .75, aim); } else at(t0 + .03, () => { stage.pose(wick(), "guard", .34); stage.tween(wick(), { squash: .04 }, .08); stage.later(.12, () => stage.tween(wick(), { squash: 0 }, .25, ease.over)); });
          if (me === "sweep") at(contact - .05, () => { const { from, w, foot, u } = box(); cut((from + w) / 2 - 10 * k, foot - u * .42, (w - from) * 1.25, .04, .26); cut((from + w) / 2 + 10 * k, foot - u * .22, (w - from) * 1.1, -.03, .30, { after: .04 }); });
          if (me === "emberrain") for (let i = 0; i < 3; i++) at(contact - .1 + i * .1, () => { const { from, w, u, foot } = box(); stage.spark((from + w) / 2, foot - u * 1.5, 40, { color: red, speed: 200, toward: 1.8, spread: .5, life: .6, size: 3.4, wide: w - from, fall: 500, up: 0 }); });
          if (me === "fallingstar") { at(t0 + .05, () => { stage.tween(stage.room, { dusk: .55 }, .18); sound.star(); }); at(t0 + .30, () => { const s = stage.spot(foeAt(each.target) ?? wick()); const { w } = box(); stage.flare(0, w * .1, 0, 150 * k, 150 * k, .22, { one: hot, clear: 2, fade: false, move: (p) => ({ x: s.x - 200 * k + 200 * k * p, y: s.y - 420 * k + 420 * k * p * p }) }); }); at(contact, () => { stage.tween(stage.room, { dusk: 0 }, .5); const s = stage.spot(foeAt(each.target) ?? wick()); for (const dx of [-.2, .18]) blazeAt(tall, s.x + dx * s.w, s.tall * 1.5, .7, { one: dx < 0 ? deep.r : fire, two: dx < 0 ? fire : heart, layer: dx < 0 ? 0 : 2 }); blazeAt(broad, s.x, s.tall * .7, .6); stage.flare(1, s.x, s.foot, s.w * 4, s.w * .8, .6, { one: red, two: hot, layer: 0 }); stage.shake(9, .35); }); }
          if (me === "heavyblow" || me === "reddawn") at(contact, () => { const s = stage.spot(foeAt(each.target) ?? wick()); stage.spark(s.x, s.foot, 30, { color: hot, up: 260, speed: 90, life: .7, size: 3.4, wide: s.w * .7, ash: .7 }); stage.flare(1, s.x, s.foot, s.w * 2, s.w * .4, .35, { one: red, two: hot, layer: 0 }); });
          if (me === "longflame") at(t0 + .06, () => { const c = stage.cup(0), { wickX, foot, u } = box(); stage.flare(0, c.x, c.y, 70 * k, 70 * k, .14, { one: red, clear: 1.6, fade: false, move: (p) => ({ x: c.x + (wickX + 20 * k - c.x) * p, y: c.y + (foot - u * .6 - c.y) * p }) }); });
          if (me === "mark") at(contact, () => { const s = stage.spot(foeAt(each.target) ?? wick()); stage.flare(1, s.x, s.foot, s.w * 1.8, s.w * .45, .6, { one: gold, two: hot, layer: 0 }); });
          base = contact; end = Math.max(contact, seat - .1); last = contact;
          break;
        }
        case "drink": {
          contact = t0 + .25; seat = t0 + .36; base = contact; end = contact; me = each.vial;
          at(t0, () => { view.vials = [...next.vials]; hud.vials(view.vials, view.room); sound.drink(); const { wickX, foot, u } = box(), s = each.target >= 0 && foeAt(each.target) ? stage.spot(foeAt(each.target)) : { x: wickX, y: foot - u * .5 }; const from = [wickX, foot - u * .7]; stage.flare(0, ...from, 40 * k, 40 * k, .25, { one: hot, clear: 1.4, fade: false, move: (p) => ({ x: from[0] + (s.x - from[0]) * p, y: from[1] + (s.y - from[1]) * p - Math.sin(p * 3.14) * 50 * k }) }); });
          if (me === "fire") at(contact, () => { const s = stage.spot(foeAt(each.target) ?? wick()); blazeAt(tall, s.x + s.w * .1, s.tall * 1.3, .6, { one: deep.r, two: fire, layer: 0 }); blazeAt(broad, s.x, s.tall * .8, .55); blazeAt(low, s.x, s.tall * .3, .6, { one: [1, .62, .16], two: [1, .98, .82] }); });
          break;
        }
        case "hit": {
          let when;
          if (each.by === "light" && shining) { when = shining.at(each); if (shining.cold) at(when - .16, () => { const s = foeAt(each.foe) && stage.spot(foeAt(each.foe)), { lampX, lampY, unit } = box(); if (s) stage.flare(13, lampX, lampY + 60 * unit, 96 * k, 34 * k, .17, { one: blue, two: cold, clear: 1.4, fade: false, move: (p) => ({ x: lampX + (s.x - lampX) * p, y: lampY + 60 * unit + (s.y - lampY - 60 * unit) * ease.in(p) }) }); }); }
          else if (each.by === "card") { when = way === "many" ? contact + hits * .075 : me === "emberrain" ? contact + Math.floor(hits / Math.max(1, f.foes.filter((foe) => foe.hp > 0).length)) * .1 + each.foe * .02 : contact + (way === "sweep" ? each.foe * .04 : hits * .05); const j = hits, w = way; if (w !== "sweep" && w !== "star") at(when - .092, () => stroke(each.foe, w, j, foesHits)); hits++; }
          else if (each.by === "moth") { when = Math.max(theirs ? blow : contact, last) + .16; at(when - .28, () => { const s = foeAt(each.foe) && stage.spot(foeAt(each.foe)); if (s) stage.dart(s.x, s.y, each.n); }); }
          else if (each.by === "bell") when = rung + .19 + struckN * .03;
          else if (each.by === "glass") { when = broken + .16 + hits++ * .05; }
          else if (each.by === "smoulder") { when = (theirs ? Math.max(blow, last) : last) + .10; at(when, () => { const foe = view.fight?.foes[each.foe], one = foeAt(each.foe); if (foe && !view.fight.done) foe.smoulder = Math.max(0, foe.smoulder - 1); if (one) { const s = stage.spot(one); blazeAt(low, s.x, s.tall * .30, .55, { foot: s.foot, one: [.9, .30, .06], two: [1, .8, .4] }); } }); blow = when + .16; }
          else if (each.by === "keep") {
            // From what he carries a thread of gold goes to each it strikes.
            when = (theirs ? Math.max(blow, last) : Math.max(contact, last)) + (kept_++ ? .05 : .20);
            at(when - .17, () => { const one = foeAt(each.foe), s = one && stage.spot(one), row = $("keeps"), from = row.getBoundingClientRect(); if (!s) return; const x = from.left + Math.min(from.width / 2, 60), y = from.top + from.height / 2; stage.flare(13, x, y, 88 * k, 28 * k, .17, { one: gold, two: hot, clear: 1.3, fade: false, move: (p) => ({ x: x + (s.x - x) * p, y: y + (s.y - y) * ease.in(p) }) }); row.animate([{ filter: "brightness(1)" }, { filter: "brightness(1.9)", transform: "scale(1.12)" }, { filter: "brightness(1)" }], 320); });
          }
          else when = theirs ? Math.max(blow, last) + .04 : Math.max(contact, last);
          const lastOne = ++struckN === told.filter((one) => one.t === "hit").length || each.by === "light";
          at(when, () => { struck(each.foe, each, { more: way === "heavy" || way === "star" ? 1 : 0, last: lastOne && (each.by !== "light" || each.big), by: each.by }); draw(); });
          last = when; end = Math.max(end, when + .05); base = Math.max(base, when);
          break;
        }
        case "broken": at(last + .02, () => { const foe = view.fight?.foes[each.foe]; if (foe) foe.hp = 0; fall(each.foe); }); end = Math.max(end, last + .1); break;
        case "wake": at(last + .02, () => { const one = foeAt(each.foe), foe = view.fight?.foes[each.foe]; if (one?.asleep) { one.asleep = false; stage.later(.2, () => stage.pose(one, "")); } if (foe) foe.asleep = 0; draw(); }); break;
        case "fled": { const when = Math.max(blow, last) + .15; at(when, () => { const one = foeAt(each.foe), foe = view.fight?.foes[each.foe]; if (foe) foe.hp = 0; if (!one) return; one.gone = true; stage.tween(one, { dx: box().w * .7, lean: .16 }, .55, ease.in); stage.tween(one, { clear: 0 }, .25, ease.line, .32); stage.dust(one, 1); stage.later(.6, () => { const i = stage.bodies.foes.indexOf(one); if (i >= 0) stage.drop(i); if (view.fight) draw(); }); draw(); }); blow = when + .5; last = when; end = Math.max(end, when + .5); break; }
        case "stole": { const when = Math.max(blow, last) + .12; at(when, () => { view.coins = Math.max(0, view.coins - each.n); const from = $("coins").getBoundingClientRect(), one = foeAt(each.foe); if (one) { const s = stage.spot(one); for (let i = 0; i < 6; i++) stage.flare(13, from.left + 12, from.top + 12, 50 * k, 20 * k, .5, { after: i * .04, one: gold, two: hot, clear: 1.3, fade: false, move: (p) => ({ x: from.left + 12 + (s.x - from.left - 12) * ease.both(p), y: from.top + 12 + (s.y - from.top - 12) * ease.in(p) }) }); badge(s.x, s.y, "coin", each.n); } sound.coin(); draw(); }); blow = when + .3; last = when; end = Math.max(end, when + .4); break; }
        case "coins": at(last + .05, () => { if (view.fight?.done) return; view.coins += each.n; badge(...(() => { const c = $("coins").getBoundingClientRect(); return [c.left + 20, c.bottom + 26 * k]; })(), "coin", each.n); sound.coin(); draw(); }); break;
        case "gave": { const when = Math.max(blow, last) + .10; at(when, () => { const one = foeAt(each.foe); if (!one) return; const s = stage.spot(one), [x, y] = pileAt("spent"); hand.fling(each.card, s.x, s.y, x, y); sound.draw(1); stage.later(.42, () => { gain("spent", 1); draw(); }); }); blow = when + .16; last = when; end = Math.max(end, when + .45); break; }
        case "chained": case "frail": { const when = Math.max(blow, last) + .06; at(when, () => { if (each.t === "frail") gain("frail", each.n); const w = wick(); if (!w) return; const s = stage.spot(w); w.drain = .8; stage.tween(w, { drain: 0 }, .7); stage.flare(1, s.x, s.foot, s.w * 1.8, s.w * .4, .5, { one: colors.k, two: [.7, .6, .9], layer: 0 }); badge(s.x, s.y, each.t === "frail" ? "frail" : "link", each.n); sound.dim(); draw(); }); blow = when + .22; blowAt = 0; last = when; end = Math.max(end, when + .2); break; }
        case "cleansed": { const when = Math.max(blow, last) + .06; at(when, () => { const foe = view.fight?.foes[each.foe], one = foeAt(each.foe); if (!foe || !one) return; Object.assign(foe, { wound: 0, dim: 0, smoulder: 0 }); one.drain = 0; gather(one, 0, -.05); const s = stage.spot(one); stage.flare(1, s.x, s.foot, s.w * 1.8, s.w * .4, .5, { one: ice, two: hot, layer: 0 }); stage.spark(s.x, s.y, 16, { color: ice, up: 120, speed: 70, life: .7, wide: s.w }); badge(s.x, s.y, "cleanse", 0); sound.heal(); draw(); }); blow = when + .3; last = when; break; }
        case "strip": at(Math.max(contact, last), () => { const foe = view.fight?.foes[each.foe], one = foeAt(each.foe); if (!foe || !one) return; foe.guard = 0; const s = stage.spot(one); stage.fling(["shard-1", "shard-2", "shard-3"], s.x, s.y, 9, { speed: 260, up: 120, size: 17, tone: [.62, .84, 1.2], clear: .5, life: .5, fall: 1100, uneven: true }); sound.block(true); draw(); }); break;
        case "counted": { const when = last + .16; at(when, () => { const one = foeAt(each.foe); if (one) { gather(one, -12 * k, -.08); stage.flare(0, one.x, stage.spot(one).y, one.w * 1.2, one.w * 1.2, .4, { one: gold, clear: .8 }); } sound.bell?.(0); }); last = when; blow = Math.max(blow, when + .1); end = Math.max(end, when + .3); break; }
        case "stirred": { const when = Math.max(end, last) + .15; at(when, () => { const one = foeAt(each.foe); if (!one) return; stage.pose(one, "roar", .6); gather(one, -10 * k, -.10); stage.shake(6, .35); shudder(1); stage.tween(one, { inner: 3 }, .15); stage.tween(one, { inner: .5 }, .6, ease.both, .2); sound.foe(one.look, "wind"); }); last = when + .3; blow = last; end = Math.max(end, when + .6); break; }

        /* What the heroes have of their own */
        case "moths": { const when = shining ? shining.now(.12) : Math.max(contact, theirs ? blow : 0); at(when, () => { if (!view.fight) return; const was = view.fight.moths; view.fight.moths = each.now; if (each.n > 0) own_(); stage.company({ moths: each.now }); const s = stage.spot(wick()); if (each.n > 0) badge(s.x, s.top + 8 * k, "moth", each.n); else if (was > each.now) for (let i = 0; i < Math.min(8, was - each.now); i++) { const m = stage.moth(each.now + i); stage.later(i * .02, () => { stage.flare(19, m.x, m.y, 20 * k, 34 * k, .4, { one: fire, two: hot }); stage.spark(m.x, m.y, 4, { color: fire, up: 60, speed: 50, life: .5, size: 2.2, ash: .5 }); }); } draw(); }); end = Math.max(end, when); break; }
        case "bites": at(Math.max(contact, last), () => sound.moths?.()); break;
        case "glass": { const when = shining ? shining.now(.34) : contact; at(when, () => { if (!view.fight) return; view.fight.glass = each.now; if (each.n > 0) own_(); stage.company({ glass: each.now }); const s = stage.spot(wick()); badge(s.x + s.w * .2, s.y, "pane", each.n); stage.spark(s.x, s.y, 10, { color: ice, up: 70, speed: 70, life: .7, size: 2.2, wide: s.w, high: s.tall * .6 }); sound.glass?.(.5); draw(); }); end = Math.max(end, when); break; }
        case "shatter": { broken = hits ? Math.max(contact, last) : contact; at(broken, () => { if (view.fight) view.fight.glass = 0; stage.company({ glass: 0 }); const { wickX, foot, u } = box(); stage.fling(["shard-1", "shard-2", "shard-3", "shard-4"], wickX + u * .30, foot - u * .55, 16 + Math.min(20, each.n), { speed: 900, up: 60, toward: -.05, spread: .55, size: 24, fall: 300, tone: [.9, 1.08, 1.12], clear: .8, uneven: true, life: .5, high: u * .6 }); stage.freeze(.05); stage.shake(5, .2); sound.glass?.(1); draw(); }); last = broken; end = Math.max(end, broken + .2); break; }
        case "toll": at(Math.max(contact, last), () => { own_(); if (view.fight && !view.fight.done) view.fight.tolls = [...view.fight.tolls, each.n]; stage.company({ tolls: view.fight?.tolls ?? [] }); badge(box().lampX - 96 * box().unit, box().lampY + 104 * box().unit, "bell", each.n); sound.bell?.(.3); draw(); }); break;
        case "nearer": { rung = Math.max(shining ? last : contact, last) + .04; at(rung, () => { if (view.fight && !view.fight.done) view.fight.tolls = view.fight.tolls.map((n) => n - each.n).filter((n) => n > 0); stage.company({ tolls: view.fight?.tolls ?? [], sway: 1 }); draw(); }); last = rung; break; }
        case "ring": { rung = Math.max(rung, last) + .10; at(rung, () => { const { lampX, lampY, unit, h } = box(), y = lampY + 92 * unit; if (stage.clock - rangAt > .5) stage.paints(["ring-1", "ring-2"], lampX, y, 9, 9, .5, { one: gold, two: hot, keep: true, wild: .05, layer: 0, move: (p) => { const by = h * (.05 + .46 * ease.out(p)); return { w: by * 1.5, h: by * .42, clear: (1 - p) * .5 }; } }); rangAt = stage.clock; stage.flare(0, lampX, y, 120 * unit, 90 * unit, .24, { one: gold, clear: .7, layer: 0 }); stage.rock(.05); stage.shake(3, .25); sound.bell?.(1); }); last = rung; contact = rung; end = Math.max(end, rung + .25); break; }
        case "stayed": { const when = Math.max(last, t0) + .04; at(when, () => { if (!view.fight) return; view.fight.lights = [each.c]; fires(); draw(); }); lightsIn.push(each.c); break; }
        case "surge": case "firm": case "thorns": at(contact, () => { gain(each.t, each.n); mine({ surge: "fist", firm: "shield", thorns: "thorns" }[each.t], each.n); ring(.35); sound.might(); draw(); }); break;
        case "freed": case "twice": case "later": at(contact, () => { mine({ freed: "drop", twice: "twice", later: "glass" }[each.t], 0); ring(.3); if (view.fight) hand.draw(); }); break;
        case "fired": at(theirs ? Math.max(blow, last) : Math.max(contact, last), () => { const one = $("keeps").querySelector(`[data-keep="${each.keep}"]`) ?? $("keeps"); one.animate([{ scale: 1, filter: "brightness(1)" }, { scale: 1.6, filter: "brightness(1.9)" }, { scale: 1, filter: "brightness(1)" }], 420); }); break;
        case "most": at(last, () => { view.most += view.fight?.done ? 0 : each.n; draw(); }); break;

        /* Cards that come and go by themselves */
        case "made": if (each.to === "hand") { flush(); const one = hand.coming(each.card), when = contact; at(when, () => { const s = stage.spot(wick()), h = $("hand").getBoundingClientRect(); hand.land(one, s.x - h.left, s.y - h.top); sound.draw(0); }); } else at(contact, () => { const s = stage.spot(wick()), [x, y] = pileAt(each.to); hand.fling(each.card, s.x, s.y, x, y); stage.later(.42, () => { gain(each.to, 1); draw(); }); }); end = Math.max(end, contact + .3); break;
        case "picked": {
          if (each.from === "hand" && each.to !== "copy") { const go = hand.lose(each.at, "throw", ...pileAt("draw")); at(contact, () => { go(); gain("draw", 1); draw(); }); break; }
          if (each.to === "top") { at(contact, () => { if (each.from === "spent") { gain("spent", -1); gain("draw", 1); } const [x, y] = pileAt("spent"), [x2, y2] = pileAt("draw"), h = $("hand").getBoundingClientRect(); hand.fling(each.card, x + h.left, y + h.top, x2, y2); draw(); }); break; }
          const one = hand.coming(each.card), from = pileAt(each.from === "draw" ? "draw" : "spent");
          at(contact, () => { hand.land(one, ...from); if (each.to !== "copy") gain(each.from === "draw" ? "draw" : each.from === "spent" ? "spent" : "played", -1); sound.draw(0); draw(); }); end = Math.max(end, contact + .28); break;
        }
        case "burnt": case "thrown": { if (!(each.at >= 0)) break; const go = hand.lose(each.at, each.t === "burnt" ? "burn" : "throw", ...pileAt("spent")), when = contact + gone_++ * .06; at(when, () => { const was = go(); if (each.t === "burnt" && was) { stage.spark(was.left + was.width / 2, was.top + was.height * .4, 14, { color: fire, speed: 90, up: 120, life: .6, size: 2.8, wide: was.width * .7, high: was.height * .6, ash: .4 }); sound.play("r"); } else { sound.draw(2); gain("spent", 1); } draw(); }); end = Math.max(end, when + .2); break; }
        case "shaped": at(contact, () => { if (after.fight) hand.same(after.fight.hand); sound.polish(); }); break;
        case "heldcard": { const i = hand.cards.findIndex((one) => one.card === each.card), el = hand.cards[i]?.el; at(Math.max(contact, last) + .05, () => el?.animate([{ filter: "brightness(1)", translate: "0 0" }, { filter: "brightness(1.8)", translate: "0 -22px" }, { filter: "brightness(1)", translate: "0 0" }], 360)); last = Math.max(contact, last) + .12; break; }
        case "swept": { const left_ = hand.cards.length - each.kept.length, sweep = hand.leave(each.kept), when = Math.max(t0, last + .02); at(when, () => { sweep(...pileAt("spent")); gain("spent", left_); hand.draw(); draw(); }); blow = when + .18; end = Math.max(end, blow); last = Math.max(last, when); break; }
        case "ask": at(Math.max(contact, last), () => { stage.tween(stage.room, { dusk: .3 }, .2); sound.card(); }); end = Math.max(end, contact); break;

        case "guard": { const when = shining ? shining.now(.22) : contact, soft = !!shining; at(when, () => { gain("guard", each.n); const { wickX, foot, u } = box(); if (!soft) { shellOf(wickX, foot, u * (each.n >= 15 ? 1.5 : 1.22), each.n >= 15 ? .52 : .40); sound.guard(); } badge(Math.max(46 * k, wickX - u * .12), foot - u * 1.0, "shield", each.n, each.n >= 15 ? 38 : 22); draw(); }); end = Math.max(end, when); break; }
        case "light": {
          const from = taken?.from, theirsNow = theirs, i = each.at, time = .13, when = theirsNow ? Math.max(blow + .28, t) : seat + seats * .07;
          lightsIn.push(each.c); seats++;
          at(when - time, () => fly(theirsNow ? (() => { const s = stage.spot(foeAt(theirsNow.foe) ?? wick()); return [s.x, s.y]; })() : taken?.from ?? from, i, each.c, time, () => {}));
          at(when, () => {
            if (!view.fight) return;
            if (view.fight.lights.length <= i) view.fight.lights.push(each.c); fires(); heat(); draw();
            const cup = stage.cup(i), run_ = runsOf(view.fight.lights.map((c) => ({ c }))).at(-1), n = run_.c === "k" ? 0 : run_.n, color = colors[each.c], unit = box().unit;
            stage.flare(0, cup.x, cup.y - 18 * unit, (90 + n * 45) * unit, (90 + n * 45) * unit, .28, { one: color, clear: .8 + n * .25 });
            stage.spark(cup.x, cup.y - 14 * unit, 6 + n * 7, { color, up: 90, speed: 80, life: .5, size: 2.3 });
            if (n >= 2) stage.lantern.surge = Math.max(stage.lantern.surge, .05 * n), stage.tween(stage.lantern, { surge: 0 }, .3);
            if (n >= 3) { stage.flare(7, box().lampX, cup.y - 18 * unit, 420 * unit, 420 * unit, .5, { one: color, two: hot, clear: .5 }); stage.shake(1.5, .12); }
            sound.seat(each.c, n);
          });
          if (theirsNow) blow = when + .1; base = Math.max(base, when); end = Math.max(end, when);
          last = Math.max(last, when);
          if (!theirsNow) t = when;
          break;
        }
        case "snuff": if (theirs) contact = Math.max(blow, last) + .08; at(contact, () => { if (!view.fight) return; stage.out(each.at); const c = stage.cup(each.at); stage.flare(9, c.x, c.y - 24 * box().unit, 60 * k, 80 * k, .7, { one: ash }); stage.later(.16, () => { if (view.fight) { view.fight.lights.length = Math.min(view.fight.lights.length, each.at); fires(); heat(); draw(); } }); sound.snuff(); }); if (theirs) { blow = contact + .12; last = contact; } seat = Math.max(seat, contact + .22); lightsIn.length = each.at; break;
        case "turned": if (theirs) { contact = Math.max(blow, last) + .06; blow = contact + .08; last = contact; } at(contact, () => { if (!view.fight) return; view.fight.lights[each.at] = each.c; fires(); const c = stage.cup(each.at); stage.flare(0, c.x, c.y - 18 * box().unit, 130 * box().unit, 130 * box().unit, .3, { one: colors[each.c], clear: 1.3 }); sound.seat(each.c, 1); draw(); }); lightsIn[each.at] = each.c; break;
        case "shine": {
          const runs = each.runs.map((one) => ({ ...one, long: longOf(after, one) })), long = Math.max(1, ...runs.filter((one) => one.c !== "k").map((one) => one.long));
          const when = Math.max(last, theirs ? blow : 0, t0) + .02 + [0, 0, .05, .09, .13, .16][long];
          const lights = each.lights.map((light) => light.c);
          blaze(lights, runs, when, long);
          let at_ = 0; const order = runs.filter((one) => one.c !== "k"); let lastC = null;
          shining = {
            cold: !runs.some((one) => one.c === "r"),
            at: (hit) => { const j = Math.max(0, runs.findIndex((one, n) => n >= at_ && one.c === "r")); hit.big = long >= 3; const { from, w } = box(), body = foeAt(hit.foe); return when + (j < 0 ? 0 : j) * .18 + (runs.some((one) => one.c === "r") ? (long >= 3 ? .19 : .10) : .34) + (body ? Math.max(0, (body.x - from) / (w - from)) * .10 : 0); },
            now: (more) => when + Math.max(0, runs.indexOf(order[0])) * .18 + more,
          }; void lastC;
          base = when + (long >= 3 && order.every((one) => one.c === "a") ? .30 + long * .075 : .16); last = when + .2; end = Math.max(end, when + (runs.length - 1) * .18 + .22); lightsIn.length = 0; t = when + .16; seat = when + .26; seats = 0; if (theirs) blow = when + .3;
          break;
        }
        case "shone": shining = null; break;
        case "whole": grand(1.5); break;
        case "wound": case "dim": case "smoulder": { const when = shining ? last : Math.max(contact, last); at(when, () => { const foe = view.fight?.foes[each.foe], one = foeAt(each.foe); if (!foe || !one) return; const s = stage.spot(one); if (each.t === "wound") { foe.wound = each.now; stage.flare(11, s.x - s.w * .05, s.y, s.w * .55, s.tall * .8, .7, { one: red, two: hot }); sound.wound(); } else if (each.t === "smoulder") { foe.smoulder = each.now; blazeAt(low, s.x, s.tall * .22, .5, { foot: s.foot, one: [.9, .3, .06] }); puff(s.x, s.y, s.tall * .5, .8); sound.wound(); } else { if (!view.fight.done) foe.dim += each.n; one.drain = 1; stage.tween(one, { drain: .45 }, .6); stage.flare(9, s.x, s.foot - s.tall * .2, s.w, s.tall * .5, .5, { one: [.2, .18, .28] }); sound.dim(); } badge(s.x + s.w * .3, s.y, each.t, each.n); draw(); }); end = Math.max(end, when); break; }
        case "oil": { const when = shining ? shining.now(.3) : contact; at(when, () => { gain("oil", each.n); $("pot").classList.remove("pour"); void $("pot").offsetWidth; $("pot").classList.add("pour"); sound.oil(); draw(); }); end = Math.max(end, when); break; }
        case "might": at(contact, () => { gain("might", each.n); mine("fist", each.n); ring(.35); sound.might(); draw(); }); break;
        case "power": at(contact, () => { gain(each.key === "room" ? "size" : each.key, each.n); if (each.key === "room" && view.fight) { stage.lantern.slots = view.fight.size; stage.lantern.surge = .6; stage.tween(stage.lantern, { surge: 0 }, .5); on.lay?.(); } ring(.5); sound.might(); draw(); }); break;
        case "foeheal": { const when = shining ? last + .1 : theirs ? Math.max(blow, last) + .06 : last + .05; at(when, () => { const foe = view.fight?.foes[each.foe], one = foeAt(each.foe); if (!foe || !one) return; foe.hp = each.hp; const s = stage.spot(one); badge(s.x, s.y, "heart", each.n); stage.spark(s.x, s.y, 14, { color: [.6, 1, .6], up: 90, speed: 40, life: .8, size: 2.4, wide: s.w * .7, high: s.tall * .5, fall: -10 }); gather(one, 0, -.03); sound.heal(); draw(); }); if (theirs) { blow = when + .28; blowAt = 0; } last = when; end = Math.max(end, when + .2); break; }
        case "heal": at(theirs || shining ? last : contact, () => { view.hp = each.hp; if (each.n > 0 && wick()) { const s = stage.spot(wick()); badge(s.x, s.top + 14 * k, "heart", each.n); stage.spark(s.x, s.y, 14, { color: [1, .5, .55], up: 90, speed: 40, life: .9, size: 2.6, wide: s.w * .7, high: s.tall * .5, fall: -10 }); sound.heal(); } danger(); draw(); }); break;
        case "shuffle": at(base, () => { $("draw").animate([{ rotate: "0deg" }, { rotate: "-12deg" }, { rotate: "9deg" }, { rotate: "0deg" }], 260); if (view.fight) { view.fight.draw = view.fight.spent + view.fight.draw; view.fight.spent = 0; draw(); } sound.shuffle(); }); break;
        case "draw": { const one = hand.coming(each.card); coming.push(one); break; }
        case "wait": at(last, () => { const p = $("pot").getBoundingClientRect(); stage.flare(0, p.left + p.width / 2, p.top - 8, 60 * k, 60 * k, .8, { one: gold, clear: 1.2 }); }); break;

        /* The foes' turn */
        case "end": {
          block = true;
          at(t0, () => { if (view.fight) { if (view.fight.dim > 0) view.fight.dim--; if (view.fight.frail > 0) view.fight.frail--; view.fight.surge = 0; } stage.tween(stage.room, { level: .66, lift: 1 }, .3); nearFoes(); sound.end(); draw(); });
          blow = t0 + .18; end = blow; last = blow;
          break;
        }
        case "act": {
          const foe = f.foes[each.foe] ?? next.fight?.foes[each.foe], kind = foe?.kind ?? "gnawer", [wind, reach, home, how] = strikeOf(kind);
          const plan = after.fight || true ? told.slice(told.indexOf(each) + 1) : [], stop = plan.findIndex((one) => ["act", "turn", "half", "cleared", "lost"].includes(one.t)), own = plan.slice(0, stop < 0 ? plan.length : stop);
          const blows = own.filter((one) => one.t === "hurt" && one.foe === each.foe).length;
          const body = foeAt(each.foe), loosed = body?.charged, start = blow + (blowAt ? .20 : 0), pull = loosed ? .45 : wind;
          const beat = bossHit(kind) ? .35 : .17, long_ = bossHit(kind) && blows > 2 ? .26 : 0;
          at(start, () => { theirsKind = kind; });
          theirs = { foe: each.foe, kind, loosed, i: 0, beat, start: 0, blows };
          at(start, () => { const one = foeAt(each.foe); if (one) { one.charged = false; if (one.asleep && !((next.fight ?? f).foes[each.foe]?.asleep > 0)) { one.asleep = false; stage.pose(one, ""); } if (view.fight?.foes[each.foe]) view.fight.foes[each.foe].guard = 0; } });
          if (blows > 0) {
            theirs.mouth = kind === "nighteater" && stage.has(body?.half ? "nighteater-half-lunge" : "nighteater-lunge"); const mouth = theirs.mouth;
            at(start, () => { const one = foeAt(each.foe); if (!one) return; one.front = true; const his = view.fight?.foes[each.foe]; if (his) { his.plan = null; draw(); } if (bossHit(kind)) stage.tween(stage.room, { dusk: .4 }, pull); if (mouth) { stage.pose(one, "gape"); inhale(one, pull); } stage.tween(one, { dx: how === "stay" ? -Math.max(0, one.x - one.w * .5 - box().wickX - box().u * .24) * .5 : 34 * k, squash: how === "dive" ? -.08 : bossHit(kind) ? .10 : .15, lean: .11, dy: how === "dive" ? -26 * k : 0, swell: loosed ? .22 : 0 }, pull, ease.out); sound.foe(one.look, "wind");
              // Drawn all the way back it trembles, and then it lets go.
              if (!stage.calm()) for (let n = 0; n < 5; n++) stage.tween(one, { turn: n === 4 ? 0 : (n % 2 ? -1 : 1) * (.010 + n * .003) }, .028, ease.line, Math.max(0, pull - .15) + n * .03); });
            at(start + pull, () => { const one = foeAt(each.foe); if (!one) return; const boss_strike = bossHit(kind); if (mouth) stage.pose(one, "lunge"); else stage.pose(one, "strike", reach + beat * (blows - 1) + (boss_strike ? .24 : .30) + long_); one.reach = 0; const { wickX, u } = box(), kept = !bossHit(kind) && own.some((hurt) => hurt.t === "hurt" && hurt.lost === 0 && hurt.held > 0) ? u * .30 : 0, boss_ = bossHit(kind), room_ = Math.max(10 * k, one.x - stage.reachOf(one, mouth ? "lunge" : "strike") - wickX - kept - u * (mouth ? -.06 : boss_ ? .20 : .06)); one.front = 1; if (boss_ && wick()) wick().front = 2; stage.tween(one, { dx: -room_ * (loosed ? 1.08 : 1), squash: -.05, lean: -.10, dy: how === "leap" ? -10 * k : how === "dive" ? box().u * .20 : 0, turn: how === "dive" ? .16 : 0, swell: 0 }, reach, ease.in); if (how === "stay") claw(one, kind, reach); for (const other of stage.bodies.foes) if (other && other !== one && !other.gone && other.x < one.x && !bossHit(kind)) { const room = Math.min(box().w - other.x - other.w * .42, one.x - other.x); if (room > 0) { stage.tween(other, { dx: room, lean: .05 }, reach + .04, ease.out); stage.later(reach + beat * (blows - 1) + .26, () => stage.tween(other, { dx: 0, lean: 0 }, .24, ease.both)); } } });
            blow = start + pull + reach; blowAt = blow; theirs.start = blow;
            const done = blow + (blows - 1) * beat + long_; theirs.last = done;
            for (let j = 1; j < blows; j++) {
              const late = j === blows - 1 ? long_ : 0;
              if (late) at(blow + j * beat, () => { const one = foeAt(each.foe); if (!one) return; stage.tween(one, { inner: 3.2, lean: .13, dy: -20 * k, swell: .08 }, .18, ease.out); stage.tween(stage.room, { dusk: .58 }, .2); });
              at(blow + j * beat + late - beat * .68, () => { const one = foeAt(each.foe); if (!one) return; one.reach ||= one.dx; if (bossHit(kind)) stage.pose(one, mouth ? "gape" : ""); stage.tween(one, { dx: one.reach * (bossHit(kind) ? .30 : .8) + (bossHit(kind) ? 10 * k : 0), dy: bossHit(kind) ? -12 * k : one.dy, squash: .05, lean: .08 }, beat * .4, ease.out); });
              at(blow + j * beat + late - beat * .20, () => { const one = foeAt(each.foe); if (!one) return; if (bossHit(kind)) { if (mouth) stage.pose(one, "lunge"); else stage.pose(one, "strike", beat + .14); one.dy = 0; } stage.tween(one, { dx: one.reach * 1.04, squash: -.09, lean: -.10, swell: 0 }, beat * .20, ease.in); });
            }
            at(done + .15, () => { const one = foeAt(each.foe), boss_kind = bossHit(kind); if (one) { if (mouth) stage.later(home * .5, () => { if (one.pose === "snap" || one.pose === "stomp") stage.pose(one, "", 0); }); const falls = boss_kind ? 0 : .16, home_ = home * (boss_kind ? 1 : 1.25);
              if (falls) { stage.tween(one, { dy: 0, turn: 0, lean: .02 }, .08, ease.in); stage.later(.08, () => { if (one.gone) return; if (!one.build.float) { for (const side of [-1, 1]) stage.flare(9, one.x + one.dx, box().foot, one.w * .7, one.tall * .22, .55, { one: [.40, .38, .35], layer: 2, move: (p) => ({ x: one.x + one.dx + side * one.w * (.25 + .35 * p) }) }); stage.spark(one.x + one.dx, box().foot, 10, { color: [.42, .38, .34], up: 60, speed: 110, life: .5, size: 2.8, wide: one.w * .7, fall: 200, ash: .4 }); } stage.tween(one, { squash: .13 }, .06, ease.out); stage.tween(one, { squash: -.03 }, home_ * .6, ease.both, .08); stage.tween(one, { squash: 0 }, .16, ease.both, .08 + home_ * .6); }); stage.later(falls, () => stage.tween(one, { dx: 0, lean: 0 }, home_, ease.out)); }
              else stage.tween(one, { dx: 0, dy: 0, squash: 0, lean: 0, turn: 0 }, home_, ease.both);
              stage.later(falls + home_, () => { one.front = 0; if (wick()) wick().front = .5; }); } if (bossHit(kind)) stage.tween(stage.room, { dusk: 0 }, .3); });
          } else { blow = start; blowAt = 0; at(start, () => { const his = view.fight?.foes[each.foe]; if (his) { his.plan = null; draw(); } }); }
          last = blow; end = Math.max(end, blow);
          break;
        }
        case "hurt": {
          if (each.foe < 0 || !theirs) { const when = theirs ? blow : Math.max(contact, last) + .24; at(when, () => { if (each.foe >= 0 && foeAt(each.foe)) { const s = stage.spot(foeAt(each.foe)); stage.spark(s.x - s.w * .4, s.y, 9, { color: [.9, .8, .6], speed: 260, toward: Math.PI, spread: .5, life: .3 }); } hurtMe(each, false); draw(); }); last = when; end = Math.max(end, when); break; }
          const theirs_n = theirs.blows, theirs_kind = theirs.kind, mouth = theirs.mouth, biter = theirs.foe, j = theirs.i++, when = Math.max(blow, j === theirs.blows - 1 && theirs.last ? theirs.last : theirs.start + j * theirs.beat), big = theirs.loosed || each.n >= 26 || (theirs.blows > 2 && theirs.i === theirs.blows), boss = bossHit(theirs.kind);
          if (boss) at(when - .03, () => { const { wickX, foot, u } = box(); if (mouth) { const one = foeAt(biter), greatest = big || theirs_n > 1 && j === theirs_n - 1; if (one) { const stomps = greatest && !one.half && stage.has("nighteater-stomp"); stage.pose(one, stomps ? "stomp" : "snap"); one.squash = .03; if (stomps) stage.tween(one, { dx: one.reach * 1.04 + u * .24 }, .02, ease.line); stage.fling(["rock-1", "rock-2", "rock-3"], wickX + u * .30, foot - u * .52, 5, { speed: 240, up: 170, size: greatest ? 20 : 15, tone: [.72, .66, .62], life: 1.1, high: u * .16 }); stage.flare(0, wickX + u * .30, foot - u * .50, u * .34, u * .16, .13, { one: [1, .56, .2], clear: 1.1 }); if (greatest) { for (const n of [0, 1]) stage.paints(["crack-1"], wickX + u * (.35 + n * .5), foot + 4 * k, u * 1.0, u * .30, .9, { one: deep.r, two: [1, .62, .2], wild: 0, clear: .8 }); stage.fling(["rock-3", "rock-1"], wickX + u * .5, foot, 7, { speed: 260, up: 300, size: 18, tone: [.7, .62, .64], life: 1.6 }); } stage.freeze(greatest ? .13 : .065); stage.spark(wickX, foot - u * .5, greatest ? 34 : 12, { color: [.5, .47, .44], speed: greatest ? 300 : 190, up: 90, life: .8, size: 4.2, wide: u * .5, high: u * .3, ash: .75, fall: 480 }); if (greatest) { const { h } = box(); const { w, lampY, unit } = box(); if (w < h) { near(1.30, w * .34, lampY + 20 * unit + (foot - lampY) * .10, .06, "ease-out"); stage.later(.34, nearFoes); } else { near(1.2, wickX + u * .6, foot, .06, "ease-out"); stage.later(.34, nearFoes); } stage.tween(one, { inner: 3 }, .04); stage.tween(one, { inner: .5 }, .5, ease.both, .1); } } }
             else for (const n of [-1, 0, 1]) cut(wickX + u * (.08 + n * .13), foot - u * (.54 - n * .05), u * (big ? 1.15 : .85), [2.0, 1.15, 1.6][j % 3], .20, { after: (n + 1) * .018 }); stage.flare(9, wickX + u * .3, foot, u * 1.5, u * .34, .5, { one: [.30, .26, .24], layer: 0 }); stage.spark(wickX + u * .3, foot, 14, { color: [.6, .5, .42], up: 170, speed: 90, life: .5, size: 2.6, wide: u * .8, ash: .6 }); stage.shake([5, 7, 12][big ? 2 : Math.min(j, 1)], big ? .34 : .2); shudder(big ? 1.8 : 1 + j * .2); });
          if (theirs.kind && strikeOf(theirs.kind)[3] === "dive") at(when, () => { const { wickX, foot, u } = box(); stage.spark(wickX + u * .34, foot - u * .62, 16, { color: [.16, .14, .12], speed: 190, up: 60, life: .9, size: 5, ash: 1 }); });
          if (each.lost === 0 && each.held > 0) {
            at(when - .06, () => { const w = wick(); if (w) { stage.pose(w, "guard", .36); stage.tween(w, { squash: .05 }, .06); stage.later(.2, () => stage.tween(w, { squash: 0 }, .25, ease.over)); } });
            if (!boss && strikeOf(theirs.kind)[3] !== "stay") at(when + .03, () => { const one = foeAt(biter); if (!one) return; const flies = one.build.float; stage.tween(one, { dx: one.dx + 50 * k, dy: (one.dy ?? 0) - (flies ? 30 : 12) * k, turn: flies ? .9 : .14, lean: .10 }, .16, ease.out); const s = stage.spot(one); stage.spark(s.x - s.w * .3, s.y, 8, { color: matter[one.look] ?? [.5, .45, .4], speed: 120, up: 60, life: .9, size: 3, fall: 260 }); });
          }
          at(when, () => { hurtMe({ ...each, of: theirs_n }, big, j); draw(); });
          // The glass that broke flies back at the one who struck.
          if (each.broke > 0) { broken = when; hits = 0; at(when + .04, () => { const one = foeAt(biter); if (!one) return; const { wickX, foot, u } = box(), to = stage.spot(one); for (let i = 0; i < 4; i++) stage.flare(13, wickX + u * .3, foot - u * .55, 40 * k, 13 * k, .13, { after: i * .015, one: [.70, .92, 1], two: [1, 1, 1], clear: 1.2, fade: false, move: (p) => ({ x: wickX + u * .3 + (to.x - to.w * .2 - wickX - u * .3) * p, y: foot - u * .55 + (to.y + (i - 1.5) * 12 * k - foot + u * .55) * p }) }); }); }
          last = when; end = Math.max(end, when); blowAt = when; blow = when;
          break;
        }
        case "foeguard": case "foemight": case "foethorns": {
          const when = theirs ? Math.max(blow, last) + (theirs.i ? .16 : .06) : last + .05;
          at(when, () => { const foe = view.fight?.foes[each.foe], one = foeAt(each.foe); if (!foe || !one) return; const s = stage.spot(one); const adds = !view.fight.done; if (each.t === "foeguard") { if (adds) foe.guard += each.n; gather(one, 0, .05); shellOf(s.x, s.foot, Math.max(s.w, s.tall) * 1.12, .42); badge(s.x, s.y, "shield", each.n); sound.guard(); } else if (each.t === "foemight") { if (adds) foe.might += each.n; gather(one, -20 * k, -.12); stage.tween(one, { swell: .16, inner: 2 }, .14); stage.later(.34, () => stage.tween(one, { swell: 0, inner: .5 }, .4)); if (one.build.float) stage.flare(0, s.x, s.y, s.w * 1.5, s.w * 1.5, .5, { one: red, clear: .8, layer: 0 }); else hoops(s.x, s.foot, s.w * 1.25, s.tall, red); stage.spark(s.x, s.foot, 16, { color: red, up: 120, speed: 60, life: .6, wide: s.w }); badge(s.x, s.y, "fist", each.n); sound.might(); } else { if (adds) foe.thorns += each.n; gather(one, 0, -.06); badge(s.x, s.y, "thorns", each.n); sound.wound(); } draw(); });
          if (theirs) { blow = when + .34; blowAt = 0; } last = when; end = Math.max(end, when + .3);
          break;
        }
        case "dimmed": { const soon = theirs && theirs.i === 0 && theirs.blows > 0, when = soon ? Math.max(theirs.start, blow) + .15 : Math.max(blow, last) + .06; at(when, () => { gain("dim", each.n); const w = wick(); w.drain = 1; stage.tween(w, { drain: .4 }, .6); const s = stage.spot(w); badge(s.x, s.y, "dim", each.n); sound.dim(); draw(); }); if (soon) break; blow = when + .22; blowAt = 0; last = when; break; }
        case "called": { const when = blow + .06; at(when, () => { const one = stage.call(each.foe, each.kind); view.fight.foes[each.foe] = next.fight?.foes[each.foe] ? { ...next.fight.foes[each.foe] } : { kind: each.kind, hp: 22, most: 22, guard: 0, plan: [], move: "a" }; one.small = .1; one.dy = -box().u * .8; stage.tween(one, { dy: 0 }, .3, ease.in); stage.later(.3, () => { stage.tween(one, { small: 1 }, .3, ease.over); const s = stage.spot(one); stage.spark(s.x, s.foot, 20, { color: [.9, .5, .4], up: 90, speed: 120, life: .5 }); sound.hit(0); }); draw(); }); blow = when + .5; blowAt = 0; last = when; end = Math.max(end, when + .5); break; }
        case "half": {
          const when = Math.max(end, last) + .25; block = true;
          at(when - .24, () => { near(1, 0, 0, .22); grand(2.6); }); at(when, () => half(each.foe));
          at(when + 2.25, () => { const foe = view.fight?.foes[each.foe]; if (foe && next.fight) Object.assign(foe, next.fight.foes[each.foe]); draw(); });
          t = when + 2.8; blow = t; last = t; end = t; base = t;
          break;
        }
        case "eclipse": { lightsIn.length = 0; if (told.some((one) => one.t === "half")) break; const when = Math.max(theirs ? blow : contact, last) + .10; at(when, () => { if (!view.fight) return; const n = view.fight.lights.length; for (let i = 0; i < n; i++) { stage.out(i); const c = stage.cup(i); stage.flare(9, c.x, c.y - 20 * box().unit, 80 * k, 100 * k, .7, { one: ash }); } view.fight.lights = []; stage.later(.2, () => { stage.empty(); heat(); }); stage.tween(stage.room, { dusk: .5 }, .12); stage.tween(stage.room, { dusk: 0 }, .5, ease.both, .2); sound.snuff(); draw(); }); blow = when + .35; last = when; end = Math.max(end, when + .3); break; }
        case "rekindled": { const when = last + .3; block = true; at(when, () => { stage.tween(stage.room, { dusk: .8 }, .25); sound.snuff(); }); at(when + .7, () => { stage.tween(stage.room, { dusk: 0 }, .5); view.hp = each.hp; const s = stage.spot(wick()); blazeAt(tall, s.x - s.w * .1, s.tall * 1.5, .9, { one: gold, two: hot, layer: 0 }); blazeAt(broad, s.x, s.tall * .6, .8, { one: gold, two: hot, layer: 0 }); stage.spark(s.x, s.y, 50, { color: gold, up: 160, speed: 120, life: 1 }); badge(s.x, s.top, "heart", each.hp); sound.heal(); on.rekindled(); danger(); draw(); }); last = when + 1.2; blow = last; end = last; break; }
        case "turn": {
          const when = theirs ? Math.max(blow, last) + .30 : t;
          at(when - .2, () => near(1, 0, 0, .3));
          at(when, () => {
            if (!next.fight) return;
            const lights = view.fight?.lights ?? [];
            view = { ...next, fight: { ...next.fight, done: true, lights, draw: next.fight.draw + told.filter((one) => one.t === "draw").length } };
            stage.tween(stage.room, { level: .74, lift: 0 }, .3);
            next.fight.foes.forEach((foe, i) => { const one = foeAt(i); if (!one || foe.hp <= 0) return; const charge = foe.plan?.some((step) => step.op === "charge"); one.drain = foe.dim > 0 ? .45 : 0; void charge; });
            fires(); stage.company({ moths: next.fight.moths, glass: next.fight.glass, tolls: next.fight.tolls }); draw(); sound.turn();
            // What each will do next is said when the numbers of the last blows have gone.
            next.fight.foes.forEach((foe, i) => { if (foe.hp > 0) hud.hush(i); });
          });
          base = when + .02; last = when; end = when; theirs = null; blow = when;
          break;
        }
        case "fight": case "floor": break;
        case "cleared": { const lastly = told.filter((one) => one.t === "broken").some((one) => slowly(foeAt(one.foe))), when = Math.max(last, end) + (lastly ? 1.75 : .05); stage.later(Math.max(0, last - stage.clock), () => { if (lastly) stage.freeze(.12); if (summit) stage.later(.45, () => { if (wick()) document.body.classList.add("fallen"); }); stage.ease(lastly ? .40 : .34, lastly ? .26 : .22); const w = wick(); if (w && (w.pose === "strike" || w.pose === "swing") && lastly) stage.pose(w, w.pose, .5); }); at(when + .15, () => { stage.fires([], []); stage.empty(); near(1, 0, 0, .4); heat(); if (view.fight) view.fight.lights = []; draw(); sound.won();
          // The last of them gives its fire to the lantern, and there it stays.
          if (summit) { document.body.classList.add("fallen"); stage.tween(stage.lantern, { hot: 1 }, .7, ease.both); stage.glow(box().lampX, box().lampY, .55, [1, .62, .24], 2.4); }
          // What was won goes where it is kept.
          const more = next.coins - view.coins, to = $("coins").getBoundingClientRect(), { from, w, foot, u } = box(), x0 = (from + w) / 2, y0 = foot - u * .2;
          if (more > 0 && to.width > 0) { const tx = to.left + 12, ty = to.top + to.height / 2; for (let i = 0; i < 6; i++) stage.flare(13, x0, y0, 54 * k, 20 * k, .5, { after: i * .05, one: gold, two: hot, clear: 1.3, fade: false, move: (p) => ({ x: x0 + (tx - x0) * ease.both(p) + Math.sin(p * 3.14) * (i - 2.5) * 22 * k, y: y0 + (ty - y0) * ease.both(p) }) }); stage.later(.5, () => { view.coins = next.coins; draw(); $("coins").animate([{ scale: 1 }, { scale: 1.45, filter: "brightness(1.5)" }, { scale: 1 }], 380); hud.number(tx + 26 * k, ty + 74 * k, `+${more}`, "coin", 26); }); }
          if (next.vials.length > view.vials.length) stage.later(.55, () => { view.vials = [...next.vials]; hud.vials(view.vials, view.room); const one = $("vials").children[view.vials.length - 1], b = one?.getBoundingClientRect(); one?.animate([{ scale: 2.2, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 320, easing: "ease-in" }); if (b) stage.spark(b.left + b.width / 2, b.top + b.height / 2, 18, { color: gold, speed: 90, up: 20, life: .7, size: 2.4 }); });
        }); end = when + 1.25; last = when; block = true; break; }
        case "lost": { const falls = wick(); stage.art(`${wick()?.look ?? "wick"}-down`); at(last + .1, () => { near(1, 0, 0, .5); grand(4); const w = wick(); if (!w || w !== falls) return; stage.pose(w, "hurt"); w.fallen = true; document.body.classList.add("fallen");
          // Struck, then down on the knees, then the light he carries goes out.
          stage.tween(w, { lean: -.10, dx: -16 * k, squash: .05 }, .16, ease.out);
          stage.later(.34, () => { stage.pose(w, "down"); w.rushed = .3; w.dy = 0; stage.tween(w, { lean: 0, squash: .10, turn: 0 }, .12, ease.in); stage.tween(w, { squash: .03 }, .30, ease.both, .12); stage.dust(w, 1.1); stage.shake(5, .2); });
          stage.later(.55, () => { const s = stage.spot(w), [dx, up] = goesOut[w.look] ?? goesOut.wick; for (const wait of [0, .17]) stage.flare(0, s.x + dx * s.tall, s.foot - up * s.tall, 90 * k, 80 * k, .13, { after: wait, one: w.look === "isolde" ? [.6, .8, 1] : fire, clear: 1, layer: 2 }); });
          stage.later(.95, () => { sound.snuff(); const s = stage.spot(w), [dx, up] = goesOut[w.look] ?? goesOut.wick, x_ = s.x + dx * s.tall; for (const i of [0, 1, 2]) stage.flare(9, x_, s.foot - up * s.tall, 40 * k, 70 * k, 1.1, { after: i * .16, one: [.42, .46, .48], clear: .8, move: (p) => ({ x: x_ + Math.sin(p * 4 + i) * 8 * k, y: s.foot - s.tall * (up + .10 + .55 * p) }) }); stage.tween(w, { shade: .75, squash: .06 }, .6, ease.both); });
          stage.tween(stage.room, { gone: .62 }, .7); stage.later(.95, () => { if (wick() === falls) stage.tween(stage.room, { gone: .93 }, .6, ease.in); }); stage.tween(stage.lantern, { there: .97 }, 1); stage.empty(); if (view.fight) view.fight.lights = []; sound.lost(); }); end = last + 1.95; block = true; break; }
        default: break;
      }
      // One who drew breath swells till its next turn.
      if (each.t === "act") { const plan = foePlan(each.move, f.foes[each.foe]?.kind, after); if (plan === "charge") { const when = blow + .02; at(when, () => { const one = foeAt(each.foe); if (one) { one.charged = true; stage.pose(one, "breath"); stage.tween(one, { swell: .16 }, .5); inhale(one, 1.1); sound.foe(one.look, "breath"); } }); blow = when + .3; last = when; end = when + .3; } }
    }
    flush();
    if (after.fight) hand.same(after.fight.hand);
    free = Math.max(free, block ? end : Math.min(end, Math.max(contact, last) + .04));
    const over = end + (told.some((each) => each.t === "cleared" || each.t === "lost") ? 0 : .03);
    at(over, () => {
      waiting--;
      // Whoever was thrown out of place while the last of it was told comes home.
      if (waiting === 0) for (const one of stage.bodies.foes) if (one && !one.gone && (Math.abs(one.dx) > 1 || Math.abs(one.dy ?? 0) > 1)) stage.later(.45, () => { if (waiting === 0 && !one.gone) stage.tween(one, { dx: 0, dy: 0, turn: 0, lean: 0, squash: 0 }, .28, ease.both); });
      if (mark === mine_) { const lights = after.fight?.lights.map((light) => light.c) ?? []; view = { ...next }; if (after.fight) { stage.fires(lights, joins(lights)); stage.company({ moths: next.fight.moths, glass: next.fight.glass, tolls: next.fight.tolls }); heat(); if (!after.fight.ask && told.some((each) => ["picked", "thrown", "burnt", "shaped"].includes(each.t))) stage.tween(stage.room, { dusk: 0 }, .3); } draw(); danger(); }
      stage.hurry(waiting >= 3 ? 2.4 : waiting === 2 ? 1.6 : 1);
      on.settled(waiting === 0);
    });
    stage.hurry(waiting >= 3 ? 2.4 : waiting === 2 ? 1.6 : 1);
    return { block, until: over };
  }
  const foePlan = (move, kind, after) => { void after; return on.isCharge(kind, move) ? "charge" : ""; };
  function inhale(one, time) { const s = stage.spot(one), { u } = box(); const x = s.x - s.w * .16, y = s.top + s.tall * .34; stage.flare(12, x, y, u * 2.2, u * 1.5, time, { one: [.75, .55, .35], clear: 1, layer: 0 });
    // Dust and sparks go in with the air.
    for (let i = 0; i < 12; i++) { const turn = 2.2 + Math.random() * 2.2, far = u * (.6 + Math.random() * .6), size = (7 + Math.random() * 9) * box().k; stage.flare(0, x, y, size, size, Math.min(.5, time * .7), { after: Math.random() * time * .5, one: i % 3 ? [.42, .36, .30] : [1, .62, .26], clear: .9, layer: 0, move: (p) => { const to = 1 - ease.in(p), a = turn + p * .8; return { x: x + Math.cos(a) * far * to, y: y + Math.sin(a) * far * to * .7 }; } }); } }
  /* The whole room feels a boss's blow: dust along the floor, grit from above, the lantern on its chains. */
  function shudder(much) {
    const { foot, u, w, wickX, lampX, lampY, unit, k } = box();
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) stage.flare(9, wickX, foot, u * (.5 + i * .15) * much, u * .20 * much, .5, { one: [.27, .25, .23], layer: i % 2 ? 2 : 0, after: i * .03, move: (p) => ({ x: wickX + side * u * (.25 + i * .35 + p * .75 * much) }) });
    for (let i = 0; i < 4; i++) stage.later(i * .11, () => stage.spark(w * (.15 + Math.random() * .7), lampY * .4, 5 * much, { color: [.45, .43, .40], speed: 12, up: 0, life: 1.1, size: 2.6, wide: 80 * k, fall: 520, ash: .5 }));
    stage.spark(lampX, lampY + 60 * unit, 4, { color: [1, .6, .2], speed: 30, up: 0, life: .5, size: 2, wide: 120 * unit });
    stage.rock((Math.random() < .5 ? -1 : 1) * .045 * much);
  }
  function claw(one, kind, reach) { const { wickX, foot, u } = box(); stage.later(reach * .6, () => { if (kind === "briar") stage.flare(11, wickX + u * .1, foot - u * .45, u, u * 1.1, .3, { one: [.45, .32, .2], two: [.9, .5, .55] }); else for (const n of [-1, 0, 1]) cut(wickX + u * (.10 + n * .14), foot - u * (.66 - n * .06), u * .8, 1.9, .22, { after: (n + 1) * .02, one: [.42, .34, .78], two: [.92, .88, 1] }); }); void one; }
  const windows = { nighteater: [[.55, .38], [.73, .44], [.88, .48]], nightbrood: [[.52, .58], [.66, .62], [.60, .78]], nightveil: [[.42, .40], [.46, .55], [.44, .72]] };
  function half(i) {
    const one = foeAt(i); if (!one) return;
    const s = stage.spot(one), lights = view.fight.lights.length, { k, u, unit } = box(), holes = (windows[one.look] ?? [[.40, .42], [.58, .50], [.50, .66]]).map(([x, y]) => [s.x - s.w * .5 + x * s.w, s.foot - s.tall * (1 - y)]);
    const quiet = $("fighters"); quiet.animate([{ opacity: 1 }, { opacity: 0, offset: .1 }, { opacity: 0, offset: .88 }, { opacity: 1 }], 2750);
    sound.half();
    // One light after another goes out, till only what it swallowed is seen.
    for (let j = 0; j < Math.max(lights, 1); j++) stage.later(j * .10, () => { if (j < lights) { stage.out(j); const c = stage.cup(j); stage.flare(9, c.x, c.y - 20 * unit, 80 * k, 100 * k, .7, { one: ash }); } });
    stage.tween(stage.room, { dusk: .95, shade: 1 }, .50, ease.in); inhale(one, .6);
    const drawnIn = stage.has(`${one.look}-crack2`) && stage.has(`${one.look}-swell`), green = one.look === "nightveil", inside = green ? [.35, 1, .55] : fire, heart_ = green ? [.86, 1, .88] : heart;
    Object.assign(stage.room, { zoomX: s.x, zoomY: s.foot - s.tall * .4 }); if (!stage.calm()) stage.tween(stage.room, { zoom: 1.12 }, .6, ease.both, .25);
    // It cracks: first its lights go out and thin lines run from them.
    stage.later(.46, () => { if (drawnIn) { stage.pose(one, "crack1"); one.rushed = 0; } else stage.tween(one, { crack: .5 }, .1); stage.shake(3, .25); sound.hit(0); stage.spark(s.x, s.y, 8, { color: soot, speed: 120, up: 40, life: .7, size: 4, wide: s.w * .5, ash: 1, fall: 600 }); });
    // Then what it swallowed breaks out of one hole after another, each harder than the last.
    stage.later(.82, () => { if (drawnIn) { stage.pose(one, "crack2"); one.rushed = 0; } else stage.tween(one, { crack: 1 }, .1); });
    holes.forEach(([x, y], n) => stage.later(.84 + n * .12, () => {
      stage.shake([3, 5, 8][n], .20); sound.hit(n); stage.tween(one, { dx: [4, -5, 7][n] * k }, .04); stage.tween(one, { dx: 0 }, .08, ease.out, .04);
      stage.flare(16, x, y, u * (.7 + n * .25), u * (.7 + n * .25), .30, { one: inside, two: heart_, fade: false });
      blazeAt(tall, x, u * (.36 + n * .10), .62, { foot: y + u * .14, wild: 1.3, rise: .16, airy: true, one: inside, two: heart_ });
      stage.fling(["shard-1", "shard-2", "shard-3"], x, y, 5, { speed: 380, up: 260, size: 20, tone: green ? [.7, 1.1, .8] : [1.3, 1.05, .6], life: 1.6 }); stage.fling(["rock-1", "rock-3"], x, y, 2, { speed: 220, up: 220, size: 30, tone: [.75, .66, .7], life: 2.4 });
      stage.spark(x, y, 14, { color: inside, speed: 330, up: 160, life: .8, size: 3.2, fall: 640 });
    }));
    // It draws itself in, swollen with it; for a blink nothing moves.
    stage.later(1.22, () => { if (drawnIn) { stage.pose(one, "swell"); one.rushed = .4; } Object.assign(one, { squash: -.06, small: .97 }); stage.tween(one, { squash: .10, small: 1.05 }, .33, ease.in); stage.tween(one, { nudge: [.012, 0, -.012, 0, .01, 0, -.01, 0, 0, 0] }, .06, ease.both, .2); stage.flare(12, s.x, s.y, u * 2.6, u * 2.0, .34, { one: inside, clear: .9 }); stage.tween(stage.room, { dusk: .985 }, .3); });
    stage.later(1.57, () => stage.freeze(.13));
    stage.later(1.58, () => {
      if (view.fight) view.fight.lights = []; stage.empty(); heat();
      const sheds = stage.has(`${one.look}-shed`); if (sheds) stage.pose(one, "shed"); one.half = true; one.charged = false; one.nudge = new Array(10).fill(0); if (sheds) stage.later(.24, () => { stage.pose(one, "roar", .95); one.rushed = .5; one.squash = .05; stage.tween(one, { squash: -.06 }, .16, ease.over); }); else stage.pose(one, "roar", .85);
      for (const [when_, much] of [[.34, 2.6], [.72, 3.4]]) { stage.tween(one, { inner: much, lean: .07 }, .12, ease.out, when_); stage.tween(one, { inner: .8, lean: .03 }, .24, ease.both, when_ + .13); } stage.tween(one, { lean: 0 }, .3, ease.both, 1.12); one.rushed = .5; one.crack = 0; Object.assign(one, { small: 1.10, squash: -.07 });
      stage.tween(one, { small: 1.03, squash: 0 }, .20, ease.out); stage.tween(one, { nudge: [.02, -.012, -.02, -.012, .012, 0, 0, 0, 0, 0] }, .10, ease.both, .15); stage.tween(one, { nudge: [-.02, .01, .02, .01, -.012, 0, 0, 0, 0, 0] }, .12, ease.both, .30); stage.tween(one, { nudge: new Array(10).fill(0), small: 1 }, .25, ease.both, .50);
      stage.tween(stage.room, { shade: .38 }, .10, ease.out); stage.tween(stage.room, { shade: 0 }, .55, ease.both, .42); stage.tween(stage.room, { dusk: .30, hue: one.build.hue ?? [1, 1, 1], storm: 1 }, .25); stage.shake(12, .6); shudder(1.8);
      // The fire stands behind it, so that all of its outline is seen.
      // None of it goes up behind the lantern, whose foot would cut it off in a line.
      const { lampX, lampY, gap } = box(), under = s.foot - lampY - 112 * unit, held_ = gap * stage.lantern.slots / 2 + 24 * unit;
      for (const dx of [-.34, .30]) blazeAt(broad, s.x + dx * s.w, Math.min(s.tall * (dx < 0 ? .78 : .95), Math.abs(s.x + dx * s.w - lampX) < s.w * .45 + held_ ? under : Infinity), .95, { foot: s.foot, layer: 0, one: green ? [.10, .5, .28] : deep.r, two: green ? inside : fire, after: dx < 0 ? 0 : .05, w: s.w * .9 });
      stage.flare(0, s.x, s.foot, s.w * 2.4, u * .8, 1.3, { one: inside, clear: 1.1, layer: 0 }); stage.flare(0, s.x, s.y, s.tall * 2.2, s.tall * 2.2, .9, { one: green ? [.1, .5, .28] : deep.r, clear: .8, layer: 0 });
      for (let i = 0; i < 2; i++) stage.paints(["ring-1", "ring-2"], s.x - s.w * .30, s.foot - s.tall * .72, 9, 9, .5, { after: i * .12, one: green ? inside : [1, .42, .14], two: heart_, keep: true, wild: .1, layer: 0, move: (p) => { const by = u * (.3 + 2.2 * ease.out(p)); return { w: by, h: by, clear: (1 - p) * .8 }; } });
      // Pieces of its hide and of the windows fly past, the greatest of them before the eye.
      const hide = one.look === "nighteater" ? ["rock-1", "rock-2", "rock-3", "rock-4"] : one.look === "nightbrood" ? ["shard-4", "rock-2", "shard-2"] : ["feather-2", "feather-1", "splinter-1"];
      stage.fling(hide, s.x, s.foot - s.tall * .55, 12, { speed: 420, up: 320, size: 34, tone: [.80, .70, .76], life: 3.4, wide: s.w * .4 }); stage.fling(hide, s.x - s.w * .30, s.foot - s.tall * .35, 3, { speed: 980, up: 900, toward: Math.PI + .9, spread: .5, size: 70, tone: [.34, .28, .33], life: .55, fall: 900 });
      stage.spark(s.x, s.y, 70, { color: inside, speed: 360, up: 120, life: 1.3, size: 3.2, ash: .35 }); sound.foe(one.look, "wind");
      const w = wick(); stage.glow(s.x + s.w * .2, s.y, .62, green ? [.12, .8, .4] : [1, .40, .12], .9);
      for (let i = 0; i < 5; i++) stage.flare(9, s.x, s.foot, u, u * .24, .55, { one: [.36, .29, .24], layer: i % 2 ? 2 : 0, after: i * .02, move: (p) => ({ x: s.x - (s.x + u) * ease.out(p) * (1 - i * .10), w: u * (.6 + p) }) });
      stage.tween(stage.lantern, { dark: .8 }, .10); stage.tween(stage.lantern, { dark: 0 }, .7, ease.both, .35); stage.rock(.09);
      if (w) { if (stage.has("wick-shield")) stage.pose(w, "shield", .82); stage.tween(w, { dx: -12 * k, lean: -.05 }, .10); stage.tween(w, { dx: 0, lean: 0 }, .5, ease.both, .66); }
    });
    stage.later(2.35, () => { stage.tween(stage.room, { dusk: 0 }, .5); stage.tween(stage.room, { zoom: 1 }, .45, ease.both); });
  }

  return {
    tell,
    /** Shows a run as it stands, at once: on coming back, or into a new fight. */
    set(next) {
      seat++; near(1, 0, 0, .01); run = next; view = takeView(next); waiting = 0; mark++; free = stage.clock; stage.hurry(1);
      const f = next.fight; hand.clear();
      if (f) {
        stage.foes(f.foes.map((foe) => foe.hp > 0 ? foe.kind : null));
        f.foes.forEach((foe, i) => { const one = foeAt(i); if (!one) return; one.half = !!foe.half; one.crack = one.shade = 0; one.asleep = foe.asleep > 0 || (foe.kind === "sleeper" && f.turn === 1); one.charged = false; stage.pose(one, one.asleep ? "sleep" : ""); if (foe.half) stage.tween(stage.room, { hue: one.build.hue ?? [1, 1, 1] }, .1); });
        stage.company({ moths: f.moths, glass: f.glass, tolls: f.tolls.map((toll) => toll.in) }); stage.empty(); stage.fires(f.lights.map((light) => light.c), joins(f.lights.map((light) => light.c))); heat();
      }
      hud.vials(view.vials, view.room); hud.keeps(view.keeps); danger(); draw();
    },
    /** Deals the hand as a fight begins. */
    deal(after = .3) { const list = run.fight.hand.map((card) => hand.coming(card)); drawn(list, stage.clock + after); free = stage.clock + after; view.fight.draw += list.length; draw(); },
    /** The fight is left as it stands. */
    leave() { seat++; waiting = 0; mark++; stage.hurry(1); },
    draw, get view() { return view; }, get waiting() { return waiting; }, get free() { return free; }, badge,
    charge(i) { const one = foeAt(i); if (one) { one.charged = true; stage.pose(one, "breath"); stage.tween(one, { swell: .16 }, .5); } },
  };
}
