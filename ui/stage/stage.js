// The stage: the place, those who stand in it, the lantern and all that flares.
// It knows nothing of the rules; show.js tells it what to do and when.
//
// Its clock runs apart from the page's, so that a blow can hold it still for a
// moment and a hurry can make it run.
import tower from "../rules/tower.js";
import { art, painted } from "./art.js";
import { openFlat } from "./flat.js";
import { openPaint } from "./paint.js";

const hex = (text) => [1, 3, 5].map((at) => parseInt(text.slice(at, at + 2), 16) / 255);
export const colors = {
  r: hex("#ff5426"), s: hex("#3f9dff"), a: hex("#ffb92e"), p: hex("#fff0d8"), k: hex("#6a3fa8"),
};
const deep = { r: hex("#c81c06"), s: hex("#1546c8"), a: hex("#c86a04"), p: hex("#c9a87c"), k: hex("#1c1230") };
const kinds = { r: 0, s: 1, a: 2, p: 3, k: 4 };

/* How each stands and breathes: height and width by Wick's height, off the floor, and
   breath: seconds, how much, sway, wave. aside: how much of its place its body fills. */
const builds = {
  wick: { tall: 1, wide: .75, every: 3.2, breath: .025, sway: .013, wave: .0030, side: 1 },
  gnawer: { tall: .60, wide: 1.0, every: 1.15, breath: .030, sway: .012, wave: 0 },
  shellback: { tall: .70, wide: 1.0, every: 5, breath: .028, sway: .004, wave: 0 },
  ragwing: { tall: .66, wide: .95, float: .36, flap: 1, every: 1.6, breath: .034, sway: .03, wave: .006 },
  mirejaw: { tall: .95, wide: 1.35, every: 3.6, breath: .032, sway: .005, wave: 0 },
  briar: { tall: 1.12, wide: .8, every: 2.9, breath: .010, sway: .018, wave: .0065 },
  veil: { tall: 1.34, wide: .7, every: 3.8, breath: .012, sway: .022, wave: .009 },
  antlered: { tall: 1.48, wide: 1.25, every: 3.6, breath: .017, sway: .005, wave: 0 },
  coil: { tall: 1.28, wide: 1.0, every: 2.8, breath: .014, sway: .014, wave: .004 },
  ferryman: { tall: 1.42, wide: 1.25, every: 4.2, breath: .014, sway: .014, wave: 0 },
  nighteater: { tall: 1.62, wide: 1.86, every: 4.4, breath: .017, sway: .003, wave: 0, boss: true, hue: [.98, .95, .80] },
  nightbrood: { tall: 1.52, wide: 1.8, every: 3.0, breath: .016, sway: .006, wave: .0025, boss: true, hue: [1.0, .84, .84] },
  nightveil: { tall: 1.66, wide: 1.5, every: 4.8, breath: .010, sway: .012, wave: .007, boss: true, hue: [.90, .84, 1.06] },
};
/* What hangs loose on each, or moves by itself: its middle and reach by its drawn body, how
   far across and up, how late, how often. habit: what it does now and then, each step a push
   on some of them for so long. */
const loose = {
  wick: { limbs: [[.08, .41, .17, .11, .064, .038, 1.3, 3.7], [.27, .35, .12, .06, .012, .007, .4, 2.9], [.38, .90, .36, .09, .034, .006, 1.5, 2.73], [.13, .74, .14, .13, .042, .006, .7, 2.42], [.42, .25, .26, .11, .0040, .0085, .55, 1.96]], habit: [[[4, .006, .012], [0, .02, -.012]], [[4, -.004, 0], [3, .022, 0]], []], },
  gnawer: { limbs: [[.18, .72, .25, .20, 0, .008, 0, 2.7], [.55, .12, .34, .16, .004, .004, .5, 5.4], [.16, .34, .20, .14, 0, .006, 1.2, 5.4]], habit: [[[0, -.022, .034], [2, 0, -.014]], [[0, .012, -.012]], [[0, -.016, .026]], [[0, .008, -.010]], []], quick: .15 },
  shellback: { limbs: [[.12, .58, .17, .17, .002, .007, 0, 1.26], [.35, .68, .30, .09, .002, .005, .8, 1.26], [.72, .66, .26, .10, .002, .005, 1.6, 1.26]], habit: [[[0, .045, .010]], [[0, .045, .010]], [[0, -.012, -.006]], []], quick: .4 },
  ragwing: { limbs: [[.60, .86, .26, .20, .022, .010, .8, 3.9], [.86, .56, .16, .22, .018, .012, 1.4, 3.9], [.18, .33, .20, .10, .002, .010, 0, 3.9]], habit: [[[2, -.03, .03]], [[2, .01, -.02]], []], quick: .16 },
  mirejaw: { limbs: [[.36, .72, .26, .18, .006, .016, 0, 1.75], [.32, .22, .34, .16, 0, .005, .7, 1.75], [.82, .40, .20, .26, .002, .006, 1.3, 1.75]], habit: [[[0, -.012, .040], [1, 0, -.018]], [[0, .006, -.020], [1, 0, .012]], []], quick: .28 },
  briar: { limbs: [[.42, .10, .42, .10, .012, .004, 0, 2.17], [.12, .62, .22, .16, .018, .005, .9, 2.17], [.86, .62, .22, .16, .018, .005, 1.7, 2.17]], habit: [[[0, -.034, .014]], [[1, -.030, -.026], [0, -.034, .014]], []], quick: .4 },
  veil: { limbs: [[.52, .90, .56, .12, .020, .002, 1.4, 1.65], [.80, .52, .24, .28, .016, .002, .8, 1.65], [.20, .62, .24, .11, .008, .012, .3, 1.65], [.28, .08, .30, .10, .006, .004, 0, 1.65]], habit: [[[2, -.030, -.055], [3, -.018, .012]], [[2, -.034, -.040]], []], quick: .6 },
  antlered: { limbs: [[.56, .20, .50, .20, .007, .004, .2, 1.75], [.12, .36, .18, .11, .003, .006, 0, 1.75], [.50, .62, .36, .13, .006, .003, 1.3, 2.6], [.92, .62, .12, .14, .014, .004, 1.8, 2.6]], habit: [[[1, -.012, .036], [0, -.030, .030]], [[1, .012, -.026], [0, .022, -.020]], [[1, -.004, .010], [0, -.008, .008]], []], quick: .26 },
  coil: { limbs: [[.28, .07, .34, .10, .018, .006, 0, 2.24], [.70, .16, .24, .12, .006, .004, .6, 2.24], [.30, .42, .34, .09, .005, .003, 1.2, 2.24]], habit: [[[0, .03, -.012]], [[0, -.075, .012]], [[0, -.02, 0]], []], quick: .15 },
  ferryman: { limbs: [[.08, .06, .16, .14, .008, .006, 0, 1.5], [.42, .28, .20, .14, .003, .006, .4, 1.5], [.72, .52, .10, .24, .016, .003, 1.2, 1.8], [.95, .66, .08, .13, .022, .004, .7, 2.4]], habit: [[[1, -.020, .014]], [[1, .012, -.006], [0, .014, .010]], [[3, .03, 0]], []], quick: .4 },
  nighteater: { limbs: [[.22, .58, .20, .11, .002, .013, .2, 1.43], [.18, .20, .26, .15, .002, .006, 0, 1.43], [.80, .55, .24, .24, .001, .004, 1.4, 1.43]], habit: [[[0, -.006, .040], [1, 0, -.016]], [[0, .004, -.020], [1, 0, .008]], []], quick: .45 },
  nightbrood: { limbs: [[.60, .66, .18, .20, .008, .014, .5, 2.1], [.14, .36, .15, .13, .005, .006, 0, 2.1], [.04, .84, .10, .22, .001, .002, 0, 2.1], [.20, .84, .08, .22, .001, .002, 1, 2.1]], habit: [[[2, -.012, -.050]], [[2, 0, 0], [3, -.012, -.050]], [[1, -.024, .016]], []], quick: .2 },
  nightveil: { limbs: [[.72, .13, .30, .16, .022, .010, .6, 1.31], [.50, .90, .56, .12, .015, .002, 1.4, 1.31], [.84, .50, .18, .32, .014, .003, .9, 1.31], [.30, .12, .20, .13, .003, .004, 0, 1.31]], habit: [[[3, -.020, .016], [0, .030, -.012]], []], quick: .7 },
};
/* One whose way of standing isn't written above stands by its kind of body. A foe's line may say how tall it is by Wick's height, and in what light its half is. */
const bodyOf = {
  stand: { tall: 1.12, wide: .8, every: 3.0, breath: .016, sway: .012, wave: .003 }, crawl: { tall: .66, wide: 1.05, every: 1.9, breath: .028, sway: .008, wave: 0 },
  fly: { tall: .66, wide: .95, float: .36, flap: 1, every: 1.6, breath: .032, sway: .028, wave: .006 }, float: { tall: 1.0, wide: .8, float: .16, every: 3.6, breath: .014, sway: .022, wave: .008 },
  swarm: { tall: .56, wide: .8, float: .22, every: 1.3, breath: .030, sway: .030, wave: .008 }, great: { tall: 1.36, wide: 1.2, every: 3.6, breath: .016, sway: .006, wave: .002 },
};
const looseOf = {
  stand: [[.50, .14, .34, .14, .008, .006, 0, 2.2], [.50, .88, .44, .12, .012, .002, 1.2, 1.9], [.18, .55, .18, .16, .010, .006, .7, 2.2]], crawl: [[.18, .60, .22, .20, .002, .009, 0, 2.4], [.55, .20, .34, .16, .003, .005, .6, 3.1], [.82, .60, .20, .20, .004, .006, 1.2, 2.4]],
  fly: [[.60, .84, .26, .20, .020, .010, .8, 3.9], [.86, .50, .16, .22, .016, .012, 1.4, 3.9]], float: [[.50, .90, .50, .13, .020, .003, 1.4, 1.7], [.24, .50, .22, .18, .012, .006, .5, 1.7], [.78, .50, .22, .18, .014, .006, 1, 1.7]],
  swarm: [[.30, .40, .26, .26, .014, .014, 0, 3.7], [.70, .60, .26, .26, .014, .014, 1.6, 4.3]], great: [[.24, .30, .22, .16, .004, .008, 0, 1.6], [.70, .20, .30, .18, .006, .006, .8, 1.6], [.50, .86, .46, .12, .004, .003, 1.4, 1.6]],
};
const isHero = (kind) => kind === "wick" || kind in (tower.heroes ?? {});
const kindOf = (kind) => { const foe = tower.foes[kind]; return foe?.half && !foe.body ? "great" : foe?.body ?? "stand"; };
/* Where there is no painting of one yet, another stands in for it. */
const standIn = { stand: "briar", crawl: "gnawer", fly: "ragwing", float: "veil", swarm: "ragwing", great: "mirejaw" };
const lords = new Set(Object.values(tower.acts).flatMap((act) => (act.boss ?? []).flat())), huesOf = { greatcage: [1.02, .88, .78], houndmaster: [1.0, .80, .80], coldfurnace: [.80, .94, 1.08], blindmoon: [.90, .94, 1.08], duskkeeper: [1.02, .86, .92], dawnkeeper: [1.04, .96, .84], glassqueen: [.84, 1.0, 1.02], darklamp: [.90, .84, 1.0], firstdark: [.86, .80, 1.06], nightling: [1.5, 1.55, 1.9] };
/* These have legs, or none to fly with: whatever their kind, they are on the ground. */
const grounded = { leechling: { sway: .02 }, sackling: { tall: .62, sway: .014 }, inmate: { tall: .74, sway: .010, wave: .002 }, redstork: { tall: 1.06, wide: .8, flap: 0, every: 2.9, breath: .016, sway: .012 }, cagebird: { tall: .86, sway: .014, wave: 0 }, elderowl: { tall: .84, float: .62 }, middleowl: { tall: .74 }, youngowl: { tall: .66 } };
const buildOf = (look, kind) => {
  if (isHero(look)) return builds.wick;
  const foe = tower.foes[kind] ?? {}, own = foe.art ?? kind; if (builds[own]) return builds[own];
  const body = kindOf(kind), boss = lords.has(kind) && !!foe.turns?.some((turn) => turn.half);
  return builds[own] = { ...bodyOf[body], ...(boss ? { tall: 1.58, wide: 1.6, boss: true, hue: huesOf[kind] ?? [.96, .90, .92] } : {}), ...(foe.tall ? { tall: foe.tall } : {}), ...(foe.hue || huesOf[kind] && !boss ? { hue: foe.hue ?? huesOf[kind] } : {}), ...(grounded[own] ? { float: 0, ...grounded[own] } : {}) };
};
const looseIn = (look, kind) => loose[isHero(look) ? "wick" : look] ?? (loose[look] = { limbs: looseOf[kindOf(kind)], habit: [[[0, -.014, .020]], [[1, .012, -.012]], []], quick: .3 });
export const lookOf = (kind) => { const look = tower.foes[kind]?.art ?? kind; return painted(look) ? look : isHero(look) ? "wick" : standIn[kindOf(kind)]; };
/* Drawing back, then to the blow, then home: seconds. And how far it goes, by its own way. */
const strikes = {
  gnawer: [.31, .06, .24, "leap"], shellback: [.35, .08, .32, "ram"], ragwing: [.31, .06, .26, "dive"], mirejaw: [.36, .08, .36, "leap"],
  briar: [.32, .06, .28, "stay"], veil: [.34, .07, .32, "stay"], antlered: [.37, .09, .40, "ram"], coil: [.31, .05, .24, "whip"], ferryman: [.39, .07, .36, "whip"],
};
const heavy = [.44, .12, .40, "fall"];
const strikeBody = { stand: strikes.briar, crawl: strikes.gnawer, fly: strikes.ragwing, float: strikes.veil, swarm: strikes.ragwing, great: strikes.antlered };
export const strikeOf = (kind) => strikes[lookOf(kind)] ?? (isBoss(kind) ? heavy : strikeBody[kindOf(kind)]);
export const isBoss = (kind) => !!buildOf(lookOf(kind), kind).boss;

export const ease = {
  in: (t) => t * t * t, out: (t) => 1 - (1 - t) ** 3, both: (t) => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, line: (t) => t,
  over: (t) => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
  spring: (t) => 1 - Math.cos(t * 9.4) * Math.exp(-t * 5.2) * (1 - t),
};

/* Where the light is in each place by the way. */
const placeLights = Object.fromEntries(Object.entries({ rest: [.39, .46], shop: [.52, .21], chest: [.5, .40], well: [.5, .22], statue: [.5, .15], forge: [.44, .22], peddler: [.31, .185], travellers: [.5, .51], mirror: [.5, .24] }).map(([name, at]) => [`place-${name}-tall`, at]));
for (const hero of ["wick", "mora", "tobin", "isolde"]) placeLights[`place-rest-${hero}-tall`] = placeLights["place-rest-tall"];

/* Where the light each carries is in every pose: across and down what is drawn of it, and how bright it is held there. None where it isn't seen. */
const handLights = {
  "wick": [.11, .72], "wick-brace": [.56, .8], "wick-cast": [.45, .63], "wick-down": [.36, .82, .5], "wick-ease": [.33, .64], "wick-guard": [.92, .24, 1.2], "wick-gust1": [.5, .58], "wick-gust2": [.53, .64], "wick-hat": [.56, .65], "wick-hurt": [.285, .68], "wick-lean": [.46, .71], "wick-look": [.9, .39, 1.5], "wick-lookup": [.575, .61], "wick-mid": [.4, .6], "wick-parry": [.45, .65], "wick-peer": [.905, .21, 1.5], "wick-plunge": [.545, .67], "wick-rise": [.45, .68], "wick-shield": [.615, .67], "wick-slide": [.57, .65], "wick-strap": [.57, .59], "wick-strike": [.34, .59], "wick-swing": [.32, .6], "wick-take": [.91, .23, 1.4], "wick-weary": [.455, .64, .7], "wick-wind": [.67, .76],
  "mora": [.88, .18], "mora-care": [.86, .185, 1.4], "mora-cast": [.93, .17], "mora-down": [.93, .19, .5], "mora-guard": [.9, .19], "mora-hurt": [.92, .235], "mora-look": [.785, .17], "mora-mid": [.895, .44], "mora-own": [.27, .18], "mora-plunge": [.925, .19], "mora-strike": [.78, .35], "mora-swing": [.915, .83], "mora-take": [.85, .185, 1.4], "mora-up": [.89, .155], "mora-weary": [.9, .18, .7], "mora-wind": [.09, .19],
  "isolde": [.92, .03], "isolde-care": [.925, .03], "isolde-cast": null, "isolde-down": [.96, .92, .5], "isolde-guard": null, "isolde-hurt": null, "isolde-look": [.925, .03], "isolde-mid": [.91, .66], "isolde-own": [.86, .16, 1.3], "isolde-plunge": [.95, .935], "isolde-strike": [.92, .235], "isolde-swing": [.91, .79], "isolde-take": [.81, .1], "isolde-up": [.92, .03], "isolde-weary": [.885, .32, .7], "isolde-wind": [.04, .035],
};

export function openStage(canvas) {
  const paint = openPaint(canvas) ?? openFlat(canvas);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let clock = 0, last = 0, speed = 1, rush = 1, pace = 1, held = 0, slow = null, wake = 0, ratio = 0, late = 0, counted = 0, dead = false;
  let box = { w: 390, h: 844, foot: 520, end: 600, u: 180, wickX: 82, from: 150, to: 390, lampX: 195, lampY: 60, gap: 56, unit: 1, k: 1 };
  let left = null; const bits = [];
  const jobs = [], moves = [], effects = [], sparks = [];
  const room = { art: null, was: null, mixed: 1, hue: [1, 1, 1], pale: 0, level: .8, dusk: 0, danger: 0, dangerTo: 0, flash: 0, flare: [1, 1, 1], edge: 0, shake: 0, shakeFor: 0, shakeAt: -9, shown: 1, shade: 0, gone: 0, zoom: 1, zoomX: 0, zoomY: 0, only: false, heat: 0, front: true, glow: 0, glowX: 0, glowY: 0, glowC: [1, .52, .16], storm: 0, lift: 0, slide: 0, filled: 1, dawn: 0, dawnTo: 1 };
  const lantern = { slots: 0, there: 0, fires: [], surge: 0, tremble: 0, hot: 0, lift: 0, swing: 0, ghosts: [], pull: 0, dark: 0, rockAt: -9, rock: 0, burst: [1, .45, .12] };
  const calm = () => still.matches;

  /* Time */
  const later = (after, does) => { jobs.push({ at: clock + after, does }); jobs.sort((a, b) => a.at - b.at); wake = 0; };
  function tween(what, to, time, how = ease.out, after = 0) {
    const go = () => { if (!what) return; // it may have left the page by then
      for (const key of Object.keys(to)) { if (to[key] === undefined) continue; const other = moves.findIndex((each) => each.what === what && each.key === key); if (other >= 0) moves.splice(other, 1); moves.push({ what, key, from: what[key], to: to[key], at: clock, time, how }); }
    };
    if (after > 0) later(after, go); else go();
    wake = 0;
  }

  /* What light each carries: where, by his height, how great, of what color. */
  const lights_ = { wick: { at: [-.19, .33], much: .40, color: [1, .55, .18] }, mora: { at: [.21, .815], much: .30, color: [1, .56, .46] }, tobin: { at: [.10, .55], much: 0, color: [1, .55, .18] }, isolde: { at: [.20, .985], much: .16, color: [.62, .82, 1] } };
  /* Those who stand there */
  const bodies = { wick: null, foes: [] };
  /* And where it is as this one stands now, whatever it does with it: held low, at the belt, over its head. Where a pose shows none, there is none. */
  function handOf(one, its) {
    const at_ = { x: (one?.x ?? box.wickX) + (one?.dx ?? 0) + box.u * its.at[0], y: box.foot - box.u * its.at[1], lit: 1 }; if (!one) return at_;
    const mixed = calm() ? 1 : ease.both(Math.min(1, (clock - one.poseAt) / (one.mix ?? .060))), piece = mixed < .5 && one.wasArt?.ready ? one.wasArt : one.art, first = art(one.look); if (!piece?.ready || !first.ready) return at_;
    const held_ = handLights[piece.name]; if (held_ === null) return { ...at_, lit: 0 }; if (!held_) return at_;
    const [l, t, r, b] = piece.part, idle = first.part, size = one.tall * one.small / Math.max(.05, idle[3] - idle[1]) / Math.max(piece.w, piece.h), x = (l + held_[0] * (r - l) - (idle[0] + idle[2]) / 2) * piece.w * size * one.stretch * (1 + one.squash * .8), up = (b - t) * (1 - held_[1]) * piece.h * size * (1 - one.squash), high = one.tall * one.small, tall_ = up / high;
    const c = Math.cos(one.turn), s = Math.sin(one.turn), x_ = x + one.lean * high * Math.max(0, tall_) ** 1.4, y_ = -up;
    return { x: one.x + one.dx + x_ * c - y_ * s, y: box.foot + one.dy - (one.back ?? 0) + x_ * s + y_ * c, lit: held_[2] ?? 1 };
  }
  const newBody = (kind) => {
    const look = lookOf(kind), build = buildOf(look, kind);
    const one = { kind, look, build, x: 0, w: 0, tall: 0, pose: "", was: "", poseAt: -9, dx: 0, dy: 0, lean: 0, squash: 0, turn: 0, flash: 0, flare: [1, 1, 1], burn: 0, drain: 0, clear: 1, swell: 0, inner: .5, seed: Math.random() * 9, small: 1, stretch: 1, gone: false, half: false, asleep: false, charged: false, weary: false, shade: 0, crack: 0, nudge: new Array(10).fill(0), rushed: 1, soon: 0 };
    pose(one, "");
    if (!one.art.ready) one.art.came.then(place);
    return one;
  };
  /* The other heroes have fewer poses than Wick: what he would do is done in the nearest of theirs. */
  const near = { shield: "guard", parry: "guard", slide: "guard", brace: "guard", lookup: "guard", gust1: "cast", gust2: "plunge", lean: "hurt", down: "weary", rise: "mid" };
  const nameOf = (one, what) => {
    if (one.look !== "wick" && isHero(one.look)) { const his = painted(`${one.look}-${what}`) ? what : near[what] ?? what; return his && painted(`${one.look}-${his}`) ? `${one.look}-${his}` : one.look; }
    const name = what === "hurt" && one.look === "briar" && art("briar-hurt2").ready ? "briar-hurt2" : one.look + (one.half && !what.startsWith("half") ? (what === "hurt" ? "-half" : what ? `-half-${what}` : "-half") : what ? `-${what}` : "");
    return painted(name) || isHero(one.look) ? name : one.half && painted(`${one.look}-half`) ? `${one.look}-half` : one.look;
  };
  function pose(one, what, time = 0) {
    if (!one || one.fallen && what !== "down") return;
    const name = nameOf(one, what);
    const next = art(name);
    if (what === "down" && isHero(one.look) && !next.ready) { one.rushed = .3; one.wasArt = one.art; one.art = art(`${one.look}-weary`); one.poseAt = clock; next.came?.then(() => { if (one.fallen && next.ready) { one.wasArt = one.art; one.art = next; one.pose = what; one.poseAt = clock; } }); return; }
    // What hasn't come yet isn't shown as nothing: one stands as one stood.
    if (one.art?.ready && !next.ready) { next.came?.then(() => {}); return; }
    if (one.art === next) { if (time > 0) hold(one, what, time); return; }
    one.rushed = ({ strike: 1, mid: 1, wind: .9, hurt: 1, swing: .8 })[what] ?? .3;
    // Coming back to itself takes longer than striking, and gives a little under it.
    const back_ = !isHero(one.look) && !calm() && (what === "" || what === "rise" || what === "mid") && !["", "wind", undefined].includes(one.pose);
    one.settles = back_ ? .13 : 0;
    const was_ = one.pose; one.wasArt = one.art ?? next; one.art = next; one.pose = what; one.mix = ["idle", "care", "up"].includes(was_) && what === restOf(one) ? .45 : back_ ? .15 : .060; one.poseAt = clock - (what === "hurt" ? .060 : 0); // struck, it is there at once and sharp
    if (time > 0) hold(one, what, time);
  }
  const hold = (one, what, time) => { const mark = one.mark = {}; later(time, () => { if (one.mark !== mark || one.gone) return; 
    // What struck comes up slowly; what reared up comes down with all its weight.
    if (one.fallen) return;
    if (isHero(one.kind) && (what === "strike" || what === "swing")) { pose(one, "rise", .21); one.squash = .05; tween(one, { squash: 0 }, .19); return; }
    if (isHero(one.kind) && what === "take" && !one.gone) { pose(one, restOf(one)); one.squash = .04; tween(one, { squash: 0 }, .25, ease.over); return; }
    if (isHero(one.kind) && what === "cast" && art("wick-brace").ready) { pose(one, "brace", .22); one.squash = -.03; tween(one, { squash: .045 }, .07, ease.in); later(.07, () => tween(one, { squash: 0 }, .2, ease.over)); dust(one, .7); return; }
    if (isHero(one.kind) && what === "hurt" && art("wick-lean").ready) { pose(one, "lean", .24); one.squash = .05; tween(one, { squash: 0 }, .24, ease.over); return; }
    if (isHero(one.kind) && (what === "brace" || what === "lean" || what === "shield" || what === "parry" || what === "slide")) { if (one.look === "wick") { pose(one, "rise", .17); tween(one, { squash: 0 }, .17); } else { pose(one, restOf(one)); one.squash = .05; tween(one, { squash: 0 }, .17, ease.out); } return; }
    if (what === "strike" && ["veil", "antlered"].includes(one.look) && art(`${one.look}-back`).ready) { pose(one, "back", .26); one.rushed = .3; one.squash = .05; tween(one, { squash: -.02 }, .10, ease.out); tween(one, { squash: 0 }, .16, ease.both, .10); if (!one.build.float && one.build.tall > .9) { dust(one, .9); shake(3, .14); } return; }
    if (what === "hurt" && one.look === "antlered" && art("antlered-touch").ready) { pose(one, "touch", .13); one.rushed = .4; one.squash = -.05; tween(one, { squash: .03 }, .12, ease.in); return; }
    if (what === "hurt" && one.look === "antlered" || what === "touch") { pose(one, "land", .24); one.squash = -.03; tween(one, { squash: .05 }, .07, ease.in); later(.07, () => tween(one, { squash: 0 }, .2, ease.over)); dust(one, 1); return; }
    pose(one, restOf(one)); one.squash = .08; tween(one, { squash: 0 }, .32, ease.over); if (what === "hurt") { if (one.build.tall > .9 && !one.build.float) dust(one, .5); if (!calm()) { const from_ = one.nudge ?? new Array(10).fill(0), whip = from_.map((v, i) => i % 2 ? .02 : -.035); tween(one, { nudge: whip }, .10, ease.out); tween(one, { nudge: whip.map((v) => -v * .45) }, .16, ease.both, .10); tween(one, { nudge: new Array(10).fill(0) }, .22, ease.both, .26); if (!one.build.boss) { tween(one, { dx: -5 * box.k }, .09, ease.out); tween(one, { dx: 0 }, .18, ease.both, .09); } } } }); };
  const dust = (one, much) => { const s = spot(one); for (const side of [-1, 1]) flare(9, s.x + side * s.w * .3, s.foot, s.w * .7 * much, s.tall * .16 * much, .5, { one: [.26, .24, .22], layer: 0, move: (p) => ({ x: s.x + side * s.w * (.3 + .25 * p) }) }); };
  const restOf = (one) => one.asleep ? "sleep" : one.charged ? "breath" : one.weary && art("wick-weary").ready ? "weary" : "";
  // How wide each is, by its own painting.
  const wideOf = (one) => { const piece = art(one.look); if (!piece.ready) return one.build.wide; const [l, t, r, b] = piece.part; return one.build.tall * (r - l) * piece.w / ((b - t) * piece.h); };
  const place = () => {
    const { u, to, w } = box, pair = bodies.foes.filter((one) => one?.build.boss).length > 1, from = box.from + (pair && box.w > box.h ? w * .06 : 0);
    if (bodies.wick) Object.assign(bodies.wick, { x: box.wickX, tall: u, w: u * .72 });
    const some = bodies.foes.filter(Boolean);
    if (some.length === 0) return;
    const lords_ = some.filter((one) => one.build.boss), boss = lords_.length === 1 ? lords_[0] : null; // two of them share the room as others do
    const list = some.filter((one) => one !== boss);
    const size = (one) => one.kind === "brood" ? .56 : one.kind === "kennelhound" && box.w < box.h ? .64 : 1;
    if (boss) {
      const wide = u * wideOf(boss), k = Math.max(.70, Math.min(1, (to - from) * 1.04 / wide)), at = Math.max(from + wide * k * .50, to - wide * k * (list.length ? .42 : .50));
      settle(boss, at, u * boss.build.tall * k, wide * k);
      // The small ones stand before it, side by side in what is free, or in front of its feet.
      const each = list.map((one) => u * wideOf(one) * size(one)), all = each.reduce((a, b) => a + b, 0), free = Math.max(u * .50 * list.length, at - wide * k * .30 - from), less = Math.max(.62, Math.min(1, free / all)), step = Math.min(free / Math.max(1, list.length), u * 1.1);
      list.forEach((one, i) => { settle(one, Math.min(from + (i + .5) * step, box.w - each[i] * less * .5 - 6 * box.k), u * one.build.tall * size(one) * less, each[i] * less); one.back = (i % 2 ? -3 : -15) * box.k; });
      return;
    }
    const wide = list.reduce((sum, one) => sum + u * wideOf(one) * size(one), 0) + (list.length - 1) * u * .06, two = lords_.length > 1;
    const k = Math.min(1, Math.max(two ? box.w < box.h ? .66 : .74 : .58, (to - from) * (two ? 1.10 : 1) / wide)), rest = Math.max(0, (to - from) - wide * k) / (list.length + 1), tight = Math.min(1, (to - from) / (wide * k));
    let x = from + rest;
    const each = list.map((one) => u * wideOf(one) * size(one) * k), span = to - from - (each[0] + each.at(-1)) / 2;
    list.forEach((one, i) => {
      const wideOne = each[i];
      settle(one, two && box.w < box.h ? (i ? box.w - wideOne * .46 : from + wideOne * .36) : tight < 1 ? from + each[0] / 2 + span * i / (list.length - 1 || 1) : x + wideOne * tight / 2, u * one.build.tall * size(one) * k, wideOne);
      one.back = tight < 1 && i % 2 === 1 ? (two ? 22 : 14) * box.k : 0;
      x += wideOne * tight + u * .06 * k + rest;
    });
    void w;
  };
  let snap = false;
  const settle = (one, x, tall, w) => {
    if (one.x === 0 || calm() || snap) { one.x = x; for (let i = moves.length - 1; i >= 0; i--) if (moves[i].what === one && moves[i].key === "x") moves.splice(i, 1); } else if (Math.abs(one.x - x) > 1) tween(one, { x }, .4, ease.both);
    // None reaches up behind the lantern: who would is a little smaller.
    const under = Math.abs(x - box.lampX) < w * .5 + box.gap * 2.4 + 30 * box.unit && box.w > box.h, most_ = box.foot - (one.back ?? 0) - box.top - 34 * box.k - (one.build.float ?? 0) * box.u, by = under ? Math.min(1, most_ / tall) : 1;
    one.tall = tall * by; one.w = w * by;
  };
  /** Where one stands: its middle, its head and its feet, on the page. */
  // One that sleeps sits on the floor, and rises when it wakes.
  const highOf = (one) => one.high ??= one.asleep ? 0 : 1;
  const spot = (one) => {
    const lift = (one.build.float ?? 0) * highOf(one) * box.u * one.small;
    return { x: one.x + one.dx, y: box.foot - lift - one.tall * .5, top: box.foot - lift - one.tall * one.small, foot: box.foot - (one.back ?? 0), w: one.w, tall: one.tall };
  };

  /** How far before its middle a blow of its reaches. */
  const reachOf = (one, what = "strike") => {
    const idle = art(one.look), piece = art(nameOf(one, what));
    if (!idle.ready || !piece.ready) return one.w * .5;
    return one.tall / Math.max(.05, idle.part[3] - idle.part[1]) * piece.w / Math.max(piece.w, piece.h) * (.5 - piece.part[0]);
  };

  /* Sparks and flares */
  const { most } = paint;
  function spark(x, y, much, { color = colors.r, speed: fast = 120, up = 40, spread = Math.PI * 2, toward = 0, life = .7, size = 3, fall = 160, ash = 0, wide = 0, high = 0 } = {}) {
    if (calm()) much = Math.min(much, 4);
    const k = box.k;
    for (let i = 0; i < much; i++) {
      if (sparks.length >= most - 80) sparks.shift();
      const angle = toward + (Math.random() - .5) * spread, v = fast * k * (.25 + Math.random() * .9), dark = Math.random() < ash;
      sparks.push({ x: x + (Math.random() - .5) * wide, y: y + (Math.random() - .5) * high, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - up * k * Math.random(), fall: dark ? -14 : fall * k, drag: dark ? 1.6 : 1.2, age: 0, life: life * (.5 + Math.random()), size: size * k * (.5 + Math.random()) * (dark ? 1.7 : 1), color: dark ? [.10, .09, .10] : color, dark, turn: Math.random() * 6, drift: Math.random() * 6 });
    }
  }
  /** Painted pieces knocked off something: they fly, fall and lie there. light: they float down as feathers do. */
  function fling(names, x, y, much, { speed: fast = 260, up = 180, spread = Math.PI * 2, toward = 0, life = 1.4, size = 26, fall = 900, light: float_ = false, tone = [1, 1, 1], layer = 2, wide = 0, high = 0, after = 0, clear = 1, uneven = false } = {}) {
    if (calm()) return;
    const k = box.k; if (bits.length > 70) bits.splice(0, much);
    for (let i = 0; i < much; i++) {
      const pic = art(names[i % names.length]), angle = toward + (Math.random() - .5) * spread, v = fast * k * (.35 + Math.random() * .8); if (!pic.ready) continue;
      bits.push({ pic, x: x + (Math.random() - .5) * wide, y: y + (Math.random() - .5) * high, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - up * k * (.4 + Math.random() * .8), fall: float_ ? 110 * k : fall * k, drag: float_ ? 2.2 : .5, light: float_, spin: (Math.random() - .5) * (float_ ? 3 : 16), turn: Math.random() * 6.28, seed: Math.random() * 6, age: -after, life: life * (.7 + Math.random() * .6), w: size * k * (uneven ? [2.1, 1.2, 1.1, .5, .45, .4][i % 6] : .55 + Math.random() * .8), clear, tone, layer, floor: box.foot + (2 + Math.random() * 16) * k });
    }
    wake = 0;
  }
  const flare = (kind, x, y, w, h, time, more = {}) => {
    const one = { kind, x, y, w, h, time, at: clock + (more.after ?? 0), seed: Math.random() * 20, turn: 0, one: colors.r, two: [1, .9, .6], clear: 1, layer: 2, ...more };
    effects.push(one); wake = 0;
    return one;
  };
  const shake = (much, time = .2) => { if (!calm() && much * box.k >= room.shake * Math.max(0, 1 - (clock - room.shakeAt) / room.shakeFor)) Object.assign(room, { shake: much * box.k, shakeFor: time, shakeAt: clock }); };
  const freeze = (time) => { if (!calm()) held = Math.max(held, time); };
  /** Something painted that burns, cuts or drifts: its pictures, one after another. x and y: the middle; foot: it stands there instead. */
  const paints = (names, x, y, w, h, time, more = {}) => flare(20, x, more.foot === undefined ? y : more.foot - h / 2, w, h, time, { arts: names.map(art), fade: false, one: colors.r, two: [1, .93, .72], ...more });
  /** What burns on the floor is soon gone. */
  const quench = (time) => { for (const each of effects) if (each.arts && each.foot !== undefined && clock >= each.at) { const left_ = each.at + each.time - clock; if (left_ > time) each.time = clock - each.at + time; } else if (each.arts && each.foot !== undefined) each.time = Math.min(each.time, time * 1.5); };
  const shapeOf = (name) => { const piece = art(name); if (!piece.ready) return 1; const [l, t, r, b] = piece.part; return (r - l) * piece.w / ((b - t) * piece.h); };
  /** The lantern sways on its chains. */
  const rock = (much) => { if (!calm()) Object.assign(lantern, { rock: much, rockAt: clock }); };
  const blink = (color, much) => { if (!calm()) { room.flash = much; room.flare = color; tween(room, { flash: 0 }, .16, ease.line); } };

  /* The lantern: where its cups are. */
  const cup = (i, slots = lantern.slots) => ({ x: box.lampX + (i - (slots - 1) / 2) * box.gap, y: box.lampY + 58 * box.unit });
  let warm = .07;
  const light = () => {
    let sum = [0, 0, 0], n = 0;
    for (const fire of lantern.fires) if (fire.c !== "k") { const c = colors[fire.c]; sum = sum.map((v, i) => v + c[i] * fire.height); n += fire.height; }
    const idle = [1, .52, .20], mix = Math.min(1, n * .42), much = calm() || lantern.slots === 0 ? 1 : (warm += (Math.min(1.12, .07 + n * .27) - warm) * .055);
    return idle.map((v, i) => (v * (1 - mix) + (n > 0 ? sum[i] / n : 0) * mix) * much);
  };

  /* What keeps company with the one who climbs: moths that circle the nearest light, and glass that hangs about in the air. */
  const bellAt = (i, all) => i * (all > 3 ? 21 : 28) - 114; // where each bell hangs, from the middle of the lantern
  const with_ = { moths: 0, glass: 0, tolls: [], swayAt: -9, near: 0 };
  function moth(i) {
    const { wick } = bodies, { u, wickX, foot, lampX, lampY, unit } = box, t = calm() ? 0 : clock, seed = i * 2.399, far = .30 + (i * .618 % 1) * .34, fast = (.7 + (i * .377 % 1) * .6) * (i % 2 ? 1 : -1);
    const x0 = (wick?.x ?? wickX) + (wick?.dx ?? 0) + u * .06, y0 = foot - u * .74, x1 = lampX, y1 = lampY + 52 * unit, to = with_.near * (.55 + .35 * (i * .271 % 1));
    const a = seed + t * fast, wide = u * far * (1 + to * .9), high = u * far * (.62 - to * .22);
    return { x: x0 + (x1 - x0) * to + Math.cos(a) * wide + Math.sin(t * 2.7 + seed) * u * .04, y: y0 + (y1 - y0) * to + Math.sin(a * 1.31) * high + Math.sin(t * 5.1 + seed * 2) * u * .025, front: Math.sin(a) > 0, turn: Math.sin(a) * .5, beat: Math.sin(t * 21 + seed * 5) };
  }
  function companions(sx, sy) {
    const list = [], { wick } = bodies, { u, k } = box; if (!wick || room.only || wick.clear < .5) return list;
    const lit = lantern.fires.filter((fire) => fire.c !== "k").length; with_.near += (Math.min(1, lit * .34) - with_.near) * .03;
    const dim = 1 - room.shade * .7, wings = [art("moth-1"), art("moth-2")], drawn_ = wings[0].ready && wings[1].ready;
    for (let i = 0; i < Math.min(24, with_.moths); i++) {
      const m = moth(i), layer = m.front ? 2 : 0;
      list.push({ kind: 0, layer, x: m.x + sx, y: m.y + sy, w: 26 * k, h: 26 * k, part: 0, seed: 0, one: [1, .80, .52], two: [1, .95, .8], clear: .34 * dim });
      if (drawn_) list.push({ kind: 0, pic: wings[m.beat > 0 ? 0 : 1], layer, x: m.x + sx, y: m.y + sy, w: u * .105 * (.85 + (i * .73 % 1) * .4), turn: m.turn, tone: [dim, dim, dim], clear: 1 });
      else list.push({ kind: 0, layer, x: m.x + sx, y: m.y + sy, w: (7 + 5 * Math.abs(m.beat)) * k, h: 7 * k, part: 0, seed: 0, one: [1, .93, .78], two: [1, 1, .95], clear: 1.5 * dim });
    }
    const panes = Math.min(9, Math.ceil(with_.glass / 3)), time = calm() ? 0 : clock;
    for (let i = 0; i < panes; i++) {
      const pic = art(`shard-${i % 4 + 1}`); if (!pic.ready) continue;
      const a = i / panes * 6.283 + time * .35, x = wick.x + wick.dx + Math.cos(a) * u * .43, y = box.foot - u * (.52 + .13 * Math.sin(a * 2 + i)) + Math.sin(time * 1.3 + i) * 3 * k, front = Math.sin(a) > 0;
      list.push({ kind: 0, pic, layer: front ? 2 : 0, x: x + sx, y: y + sy, w: u * (.12 + (i * .41 % 1) * .07) * (front ? 1.1 : .85), turn: a * .4 + i, tone: [.86 * dim, 1.06 * dim, 1.12 * dim], clear: front ? .82 : .5 });
    }
    const bells = with_.tolls, hung = art("bell-1");
    if (hung.ready && lantern.there > .5) [...bells].sort((a, b) => a - b).slice(0, 5).forEach((n, i, all) => {
      const gone = clock - with_.swayAt, turn = Math.sin(time * 1.1 + i) * .05 + (gone < 1.6 ? Math.sin(gone * 9) * .3 * Math.exp(-gone * 2) : 0), x = box.lampX + bellAt(i, all.length) * box.unit, y = box.lampY + 96 * box.unit; // under the lantern's end, clear of what it gives
      list.push({ kind: 0, pic: hung, layer: 0, x: x + Math.sin(-turn) * 16 * box.unit + sx * .4, y: y + sy * .4, w: 34 * box.unit * (n === 1 ? 1.12 : 1), turn, tone: n === 1 ? [1.25, 1.1, .9] : [.9, .9, .9], clear: 1 });
    });
    return list;
  }

  /* A frame */
  function step(passed) {
    clock += passed;
    while (jobs.length > 0 && jobs[0].at <= clock) jobs.shift().does();
    for (let i = moves.length - 1; i >= 0; i--) {
      const m = moves[i], t = Math.min(1, (clock - m.at) / Math.max(m.time, .001));
      const { from, to } = m;
      m.what[m.key] = Array.isArray(from) ? from.map((v, j) => v + (to[j] - v) * m.how(t)) : from + (to - from) * m.how(t);
      if (t >= 1) moves.splice(moves.indexOf(m), 1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += passed;
      if (s.age >= s.life) { sparks.splice(i, 1); continue; }
      const drag = Math.exp(-s.drag * passed);
      s.vx *= drag; s.vy = s.vy * drag + s.fall * passed;
      s.x += (s.vx + Math.sin(clock * 2.2 + s.drift) * 9 * box.k) * passed; s.y += s.vy * passed;
      if (s.fall > 0 && !room.only && s.y > box.foot + 14 * box.k) { s.y = box.foot + 14 * box.k; s.vy *= -.3; s.vx *= .6; }
    }
    // What was knocked off flies, falls, bounces and lies there a while.
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.age += passed; if (b.age < 0) continue; if (b.age >= b.life) { bits.splice(i, 1); continue; }
      const drag = Math.exp(-b.drag * passed); b.vx *= drag; b.vy = b.vy * drag + b.fall * passed; b.x += (b.vx + (b.light ? Math.sin(clock * 3.2 + b.seed) * 34 * box.k : 0)) * passed; b.y += b.vy * passed; b.turn += b.spin * passed * (b.light ? Math.sin(clock * 2.6 + b.seed) : 1);
      const floor_ = b.floor; if (b.y > floor_) { b.y = floor_; if (b.vy > 90 * box.k && !b.light) { b.vy *= -.32; b.vx *= .55; b.spin *= -.5; } else { b.vy = 0; b.vx *= .8; b.spin = 0; b.fall = 0; } }
    }
    for (let i = effects.length - 1; i >= 0; i--) if (clock - effects[i].at > effects[i].time) effects.splice(i, 1);
    // The air is never empty.
    if (!calm() && sparks.length < 60 && Math.random() < passed * (room.only ? 9 : 5)) {
      const low = Math.random() < .5;
      sparks.push({ x: Math.random() * box.w, y: low ? box.foot + 10 : box.foot * Math.random(), vx: (Math.random() - .3) * 9, vy: low ? -14 - Math.random() * 22 : -3, fall: -3, drag: .1, age: 0, life: 3 + Math.random() * 4, size: (low ? 1.5 : 1.1) * box.k * (1 + Math.random()), color: low ? [1, .42, .12] : room.pale ? [1, 1, 1] : [.50, .55, .52], dim: low ? .9 : .30, turn: 0, drift: Math.random() * 6, air: true });
    }
    // Each has its own way when nothing is asked of it.
    if (!calm()) for (const one of [bodies.wick, ...bodies.foes]) {
      if (!one || one.gone || one.pose !== "" || one.asleep) continue;
      if (one.soon === 0) one.soon = clock + 1.5 + Math.random() * 4;
      if (clock < one.soon) continue;
      if (isHero(one.look) && jobs.length > 0) { one.soon = clock + 2; continue; }
      if (one.look === "wick" && Math.random() < .72) { const what = ["look", "hat", "peer", "strap"].filter((name) => name !== one.lastly && art(`wick-${name}`).ready).sort(() => Math.random() - .5)[0] ?? "look"; one.lastly = what; if (art(`wick-${what}`).ready) { pose(one, what, { look: 2.0, peer: 2.2, strap: 1.4 }[what] ?? 1.2); one.rushed = 0; one.squash = .02; tween(one, { squash: 0 }, .3, ease.over); one.soon = clock + 7 + Math.random() * 5; continue; } }
      // The others at ease: the heroes see to what is theirs, the great ones do what they do when nobody comes.
      const ways = (isHero(one.look) ? ["look", "care", "up"] : ["idle"]).filter((name) => painted(`${one.look}${one.half ? "-half" : ""}-${name}`));
      if (one.look !== "wick" && ways.length && Math.random() < .7) {
        const other = ways.filter((name) => name !== one.lastly), what = other[Math.floor(Math.random() * other.length)] ?? ways[0], long = isHero(one.look) ? 1.9 : 2.8; one.lastly = what;
        pose(one, what, long); if (one.pose === what) { one.rushed = 0; one.mix = .45; one.squash = .015; tween(one, { squash: -.012 }, long * .45, ease.both, .1); tween(one, { squash: 0 }, long * .4, ease.both, long * .55); one.soon = clock + long + 5 + Math.random() * 5; continue; }
      }
      const { habit, quick = .5 } = looseIn(one.look, one.kind), seat = { t: 0 }; one.soon = clock + 4 + Math.random() * 3.5 + habit.length * quick;
      habit.forEach((push) => { const to = new Array(10).fill(0); for (const [i, x, y] of push) { to[i * 2] = x; to[i * 2 + 1] = y; } tween(one, { nudge: to }, quick * 1.15, ease.both, seat.t); seat.t += quick; });
      // The great ones rear up slowly now and then, and settle again; what burns in them comes up with it.
      if (one.build.boss && Math.random() < .7) { tween(one, { squash: -.030, lean: -.020 }, .7, ease.both); tween(one, { squash: .022, lean: .034 }, .5, ease.both, .85); tween(one, { squash: 0, lean: 0 }, .9, ease.both, 1.5); const was_ = one.inner; tween(one, { inner: was_ + 1.1 }, .7, ease.both, .1); tween(one, { inner: was_ }, 1.0, ease.both, 1.1); }
      if (one.look === "antlered") later(quick, () => { const s = spot(one); spark(s.x - s.w * .1, s.top + s.tall * .1, 3, { color: [.75, .68, .55], speed: 14, up: 0, life: 1, size: 2, wide: s.w * .7, fall: 220, ash: .4 }); });
      if (one.look === "gnawer" || one.look === "nighteater") later(quick, () => { const s = spot(one); spark(s.x - s.w * .34, s.y + s.tall * .1, 4, { color: [.4, .36, .33], speed: 20, up: 0, life: .7, size: 2.2, wide: s.w * .2, fall: 260, ash: .8 }); });
    }
    // One that sleeps blows the dust before its nose as it breathes out, and its dreams rise one by one.
    if (!calm() && !room.only) for (const one of bodies.foes) {
      if (!one?.asleep || one.gone || clock < (one.snore ?? 0)) continue; one.snore = clock + 3.5; const s = spot(one), k = box.k;
      spark(s.x - s.w * .46, s.foot - 7 * k, 12, { color: [.62, .56, .48], speed: 70, toward: Math.PI, spread: .7, up: 10, life: 1.3, size: 2.2, wide: 8 * k, fall: -6 });
      flare(9, s.x - s.w * .5, s.foot - 6 * k, 60 * k, 26 * k, 1.1, { one: [.30, .28, .27], move: (p) => ({ x: s.x - s.w * .5 - 34 * k * ease.out(p), w: (40 + 60 * p) * k, h: (18 + 22 * p) * k }) });
    }
    room.danger += (room.dangerTo - room.danger) * Math.min(1, passed * 4);
  }

  function scene() {
    const { w, h, foot, end, k } = box, time = clock;
    const s = Math.max(0, 1 - (clock - room.shakeAt) / Math.max(room.shakeFor, .01)), amount = room.shake * s * s;
    const sx = Math.sin(clock * 91) * amount, sy = Math.cos(clock * 77) * amount * .7;
    // The painting's floor, a fifth from its bottom, lies under their feet.
    const drift_ = calm() ? 0 : Math.sin(time * .70) * k;
    const own = /stage-(low|mid|top|flood|cage|star|night)-tall/.exec(room.art?.name ?? "")?.[1], shape = own && room.art.ready ? room.art.w / room.art.h : 16 / 9, line = own ? (own === "low" ? .700 : .765) : .785, high = Math.max(foot / line, w / shape * 1.04), wide = high * shape;
    const crop = room.only ? ((c) => [c[0], c[1] + room.slide, c[2], c[3]])(cover(room.art, w, h)) : [.5 - w / wide / 2 - (sx * .3 + drift_ * 2) / wide, line - foot / high - sy * .3 / high, w / wide, h / high];
    const lampColor = light(), n = lantern.fires.filter((fire) => fire.c !== "k").reduce((sum, fire) => sum + fire.height, 0);
    const flicker = calm() ? 1 : 1 + Math.sin(time * 9.1) * .012 + Math.sin(time * 23.7) * .010;
    const level = (room.level + n * .062 + lantern.surge * .30) * flicker;
    const base = foot;
    const drawn = [], shadows = [];
    const all = [bodies.wick, ...bodies.foes].filter((one) => one && one.clear > .01 && one.burn < 1);
    all.sort((a, b) => Number(a.front || 0) - Number(b.front || 0) || (b.back ?? 0) - (a.back ?? 0) || (a.build.boss ? -1 : 0) - (b.build.boss ? -1 : 0));
    for (const one of all) {
      const mixed = calm() ? 1 : ease.both(Math.min(1, (clock - one.poseAt) / (one.mix ?? .060))), piece = mixed < .5 && one.wasArt?.ready ? one.wasArt : one.art, first = art(one.look + (one.half ? "-half" : "")), idle = (first.ready ? first : piece).part;
      // Each pose stands on its own feet; one in the air keeps its place there.
      const part = !piece.ready ? idle : one.build.float ? [idle[0], idle[1], idle[2], one.high < 1 ? piece.part[3] + (idle[3] - piece.part[3]) * one.high : idle[3]] : [idle[0], piece.part[1], idle[2], piece.part[3]];
      const scale = one.tall * one.small / Math.max(.05, idle[3] - idle[1]);
      const to_ = one.asleep ? 0 : 1; one.high = calm() ? to_ : highOf(one) + (to_ - highOf(one)) * .09;
      const float = (one.build.float ?? 0) * one.high * box.u, bob = float > 1 && !calm() ? Math.sin(time * 1.9 + one.seed) * 9 * k : 0;
      const beat = calm() ? 0 : 1, phase = time * 6.283 / (one.weary ? 1.4 : one.asleep ? 3.5 : one.half && one.build.boss ? one.build.every * .6 : one.build.every) + one.seed;
      const wide_ = scale * piece.w / Math.max(piece.w, piece.h) * one.stretch, out = one === bodies.wick && Math.abs(one.dx) < box.u * .6 && !["strike", "swing"].includes(one.pose) ? Math.max(0, wide_ * .5 - one.x - one.dx - 5 * k) : 0;
      one.kept = (one.kept ?? out) + (out - (one.kept ?? out)) * (calm() ? 1 : .22); // thrown back, he stays on the page
      const x = one.x + one.dx + one.kept + (one.pose === "land" ? one.tall * .15 : 0) + sx * .6, y = base - float * one.small + one.dy - bob - (one.back ?? 0) + sy * .6;
      const facing = one.build.side ?? -1;
      drawn.push({
        art: one.art, was: one.wasArt, mixed, flap: one.build.flap && !calm() && one.pose !== "strike" ? Math.sin(time * 7.5 + one.seed * 3) * (.8 + .2 * Math.sin(time * 1.3 + one.seed)) : 0, x, y, w: scale * piece.w / Math.max(piece.w, piece.h) * one.stretch, h: scale * piece.h / Math.max(piece.w, piece.h), part,
        stir: [(one.asleep ? .062 : one.build.breath * (one.build.boss ? 1.55 : 1)) * beat, one.build.sway * beat, one.build.wave * beat, one.swell], pose: [one.lean, one.squash + (one.settles ? one.settles * Math.sin(Math.PI * Math.min(1, (clock - one.poseAt) / .34)) : 0), one.turn, 1], time: phase,
        flash: one.flash, flare: one.flare, burn: one.burn, drain: one.drain, grey: 0, clear: one.clear, inner: one.inner * (.8 + .3 * Math.sin(phase * .7)) + one.swell * 2.5, shade: Math.max(one.shade, room.shade), crack: one.crack, rushed: one.rushed, ...limbsOf(one), side: facing === 1 ? .8 : -.8,
      });
      const low = Math.max(.35, 1 - (float * one.small + bob - one.dy) / (box.u * 1.3));
      if (room.glow > .03 && !one.build.float) { const away = x < room.glowX ? -1 : 1, near = Math.max(.25, 1 - Math.abs(x - room.glowX) / w), long = one.tall * (1.0 + .15 * Math.sin(time * 41)) * near; shadows.push({ kind: 6, layer: 0, x: x + away * long * .52, y: base + 5 * k - (one.back ?? 0), w: long * 1.5, h: Math.max(12, one.w * .20), part: 0, seed: 0, one: [0, 0, 0], two: [0, 0, 0], clear: Math.min(1, room.glow * 1.5) * one.clear * (1 - one.burn) }); }
      shadows.push({ kind: 6, layer: 0, x, y: base + (one.build.float ? 3 : 0) * k - (one.back ?? 0), w: one.w * 1.12 * low * one.small, h: Math.max(12, one.w * .17) * low, part: 0, seed: 0, one: [0, 0, 0], two: [0, 0, 0], clear: one.clear * (1 - one.burn) * low * 1.25 });
    }
    if (left) {
      const { piece, idle } = left, unit_ = left.high / Math.max(.05, idle.part[3] - idle.part[1]) / Math.max(piece.w, piece.h), w_ = piece.w * unit_, h_ = piece.h * unit_;
      drawn.push({ art: piece, was: piece, mixed: 1, flap: 0, x: left.x + sx * .6, y: left.foot + 4 * k, w: w_, h: h_, part: piece.part, stir: [0, 0, 0, 0], pose: [0, 0, 0, 1], time: 0, flash: 0, flare: [1, 1, 1], burn: 0, drain: left.cold ? 1 : 0, grey: 0, clear: left.cold ? 1 : Math.min(1, (clock - left.at) * 5), inner: left.cold ? 0 : .3, shade: Math.max(room.shade, left.cold ? .42 : 0), crack: 0, rushed: 0, limbs: 0, limb: none, loose: none, nudge: none.slice(0, 10), side: -.8 });
      shadows.push({ kind: 6, layer: 0, x: left.x, y: left.foot + 4 * k, w: w_ * .8, h: 14 * k, part: 0, seed: 0, one: [0, 0, 0], two: [0, 0, 0], clear: 1 }); if (!left.cold) shadows.push({ kind: 0, layer: 0, x: left.x, y: left.foot - 6 * k, w: box.u * 1.3 * flicker, h: box.u * .5, part: 0, seed: 0, one: [1, .5, .16], two: [1, .8, .5], clear: .5 });
    }
    const flares = [...shadows, ...effects.filter((each) => clock >= each.at).map((each) => {
      const age = clock - each.at, part = Math.min(1, age / each.time), more = each.move?.(part) ?? {};
      if (each.kind === 13 && each.move) { const a = each.move(Math.max(0, part - .03)), b = each.move(Math.min(1, part + .03)); more.turn = Math.atan2(b.y - a.y, b.x - a.x); }
      const fade = each.fade === false ? 1 : each.kind === 0 || each.kind === 7 ? (1 - part) ** 1.7 : 1 - Math.max(0, part - .55) / .45;
      return { ...each, x: each.x + sx * .6, y: each.y + sy * .6, part, age, ...more, more: each.more, clear: (more.clear ?? each.clear) * fade };
    })];
    if (!room.only) for (const b of bits) if (b.age >= 0) flares.push({ kind: 0, pic: b.pic, layer: b.layer, x: b.x + sx * .8, y: b.y + sy * .8, w: b.w, turn: b.turn, tone: b.tone.map((v) => v * (1 - room.shade * .7)), clear: b.clear * Math.min(1, (b.life - b.age) * 5) });
    flares.push(...companions(sx * .6, sy * .6));
    // The small lantern in his hand is alight too, and so is the cage on Mora's staff; where no other hangs, it lights the place.
    const { wick } = bodies, its = lights_[wick?.look] ?? lights_.wick, hand_ = handOf(wick, its);
    if (wick && !room.only && wick.clear > .5 && hand_.lit) { const dim_ = (1 - room.shade * .85) * (1 - Math.min(1, room.dusk) * .7) * (1 - wick.drain) * hand_.lit, glow = (size, clear, layer) => flares.push({ kind: 0, layer, x: hand_.x + sx * .6, y: hand_.y + sy * .6, w: box.u * size * flicker, h: box.u * size * flicker, part: 0, seed: 0, one: its.color, two: [1, .8, .5], clear: clear * dim_ }); if (its.much > 0) glow(its.much, .5, 2); if (lantern.slots === 0) glow(2.4, .42, 0); }
    const lift = lantern.lift, lampX = box.lampX + sx * .4 + Math.sin(time * .9) * .8 * k + (lantern.tremble > 0 && !calm() ? Math.sin(time * 61) * lantern.tremble * k : 0), lampY = box.lampY + sy * .4 - (1 - lantern.there) * 190 * box.unit - lift;
    seen = crop;
    return {
      w, h, foot, end, time, pale: room.pale, level: calm() ? Math.min(level, 1.2) : level, dusk: Math.max(room.dusk, room.gone), danger: room.danger, flash: room.flash, flare: room.flare, edge: room.edge, zoom: [room.zoomX / w, room.zoomY / h, room.zoom], bare: lantern.slots === 0 && !room.only ? 1 : 0, storm: room.storm, dawnTo: room.dawnTo, filled: room.filled, dawn: room.only && whose(room.art?.name) === "won" ? room.dawn : -1, lift: room.lift, veins: room.art && bodies.foes.some((one) => one?.crack > 0) ? art("crack-1") : null,
      glow: { x: room.glowX, y: room.glowY, color: room.glowC, much: room.glow * (calm() ? 1 : .94 + .05 * Math.sin(time * 53) + .04 * Math.sin(time * 31)) }, bloom: room.pale ? .62 : .95,
      lamp: room.only ? alone(crop) : lantern.slots === 0 ? { ...hand_, color: lampColor } : { x: lampX, y: lampY + 44 * box.unit, color: lampColor },
      place: { ledge: own || room.only ? null : ledgeOf(), fired: fired(), art: room.art, was: room.was, mixed: room.was ? room.mixed : 1, crop, hue: room.hue, alone: room.only ? 1 : 0, own: own ? 1 : 0, ready: room.art?.ready ? 1 : 0 },
      bodies: room.only ? [] : drawn, effects: flares,
      lantern: lantern.slots > 0 && lantern.there > .01 && !room.only ? lanternScene(lampX, lampY, time) : null,
      sparks: sparks.map((s) => {
        const t = s.age / s.life, fast = Math.hypot(s.vx, s.vy), a = (s.air ? Math.min(1, s.age * 1.5) * (s.dim ?? 1) : 1) * Math.min(1, (1 - t) * 2.2);
        const long = s.dark ? s.size : Math.max(s.size, Math.min(s.size * 7, fast * .045)), angle = s.dark ? s.turn + time : Math.atan2(s.vy, s.vx);
        return { x: s.x + sx * .8, y: s.y + sy * .8, long, wide: s.size, r: s.color[0], g: s.color[1], b: s.color[2], a: s.dark ? -a * .8 : a, c: Math.cos(angle), s: Math.sin(angle) };
      }),
      far: room.only ? raven(crop, time) : [], front: room.only ? [] : !room.front ? [] : fronts(sx, sy, time),
    };
  }
  // Where the light is in each picture that stands by itself.
  const lights = { title: [.29, .757], "title-wide": [.396, .79], won: [.66, .33], lost: [.335, .425], "lost-wide": [.641, .533], "lost-mora": [.287, .458], "lost-tobin": [.315, .475], "lost-isolde": [.31, .437], "lost-mora-wide": [.62, .613], "lost-tobin-wide": [.562, .72], "lost-isolde-wide": [.60, .578] }, whose = (name = "") => name.replace(/^(won|lost)-(mora|tobin|isolde)/, "$1");
  Object.assign(lights, placeLights);
  const alone = ([x, y, wide, high]) => { const [lx, ly] = lights[room.art?.name] ?? lights[whose(room.art?.name)] ?? [.5, .5], lost_ = room.art?.name.startsWith("lost"), calm_ = lost_ ? .16 + .85 * Math.exp(-(((clock % 6) - 3) ** 2) * 2.2) * (calm() ? .5 : 1) : calm() ? 1 : .9 + .1 * Math.sin(clock * 7) * Math.sin(clock * 3.1); const pane = { title: [.727, .105], "title-wide": [.605, .118] }[room.art?.name]; return { x: (lx - x) / wide * box.w, y: (ly - y) / high * box.h, pane: pane && [(pane[0] - x) / wide * box.w, (pane[1] - y) / high * box.h], color: [1, .55, .2].map((each) => each * calm_ * (room.art?.name.startsWith("place-") ? .28 : 1)) }; };
  // Where the candles, or what may hold a light, are painted in each room.
  const wicks = {
    "stage-low": [[.086, .266], [.106, .272], [.144, .438], [.105, .600], [.122, .600], [.887, .275], [.914, .283], [.856, .442], [.888, .592]],
    "stage-low-tall": [[.074, .268], [.103, .272], [.163, .381], [.095, .509], [.903, .275], [.930, .277], [.845, .381], [.884, .509]],
    "stage-mid": [[.737, .262], [.834, .400], [.785, .512]], "stage-mid-tall": [[.725, .230], [.838, .320], [.783, .415]],
    "stage-top": [[.026, .445], [.052, .505], [.922, .605], [.962, .545]], "stage-top-tall": [[.030, .530], [.062, .560], [.958, .595], [.930, .630]],
  };
  let seen = [0, 0, 1, 1];
  // The floor and the wall below it, where the page is wide: one for each part of the tower. How far down the edge is, in its own widths.
  const edges = { flood: .1385, cage: .1060, star: .0785, night: .1240 };
  const ledgeOf = () => { const where = /stage-(low|mid|top|flood|cage|star|night)/.exec(room.art?.name ?? "")?.[1], name = { low: "flood", mid: "cage", top: "star" }[where] ?? where; if (!name) return null; const one = art(`ledge-${name}`); return one.ready ? { art: one, is: [1, edges[name], one.h / one.w] } : null; };
  const fired = () => { const name = room.art?.name ?? ""; if (room.only || !name.startsWith("stage-")) return null; const one = art(`${name.replace("-pale", "")}-lit`); return one.ready ? one : null; };
  const cover = (piece, w, h) => {
    const wide = piece.w / piece.h, screen = w / h;
    // What lies on the stair is seen whole; the stair goes on below.
    if (whose(piece.name) === "lost" && screen < wide * .9) return [.055, 0, .91, .91 * wide / screen];
    // The great lantern and the one who lit it are seen together; beside them the clouds go on.
    if (whose(piece.name) === "won" && screen * wideWon / wide > 1) { const across = screen * wideWon / wide; return [.985 - across, .195, across, wideWon]; }
    // Who rests sits at the left of the picture, and is seen whole.
    return wide > screen ? [piece.name?.startsWith("place-rest-") && piece.name !== "place-rest-tall" ? 0 : .5 - screen / wide / 2, 0, screen / wide, 1] : [0, (1 - wide / screen) * .5, 1, wide / screen];
  };
  const wideWon = .66, wonLights = { wick: [.285, .757], mora: [.565, .605], tobin: [.36, .715], isolde: [.478, .508] };
  const none = new Array(20).fill(0);
  const limbsOf = (one) => {
    const { limbs } = looseIn(one.look, one.kind), much = calm() ? 0 : one.pose === "" || one.pose === "weary" ? one.build.boss ? 1.6 : 1.2 : .35;
    one.limb ??= [...limbs.flatMap((each) => each.slice(0, 4)), ...none].slice(0, 20);
    return { limbs: limbs.length, limb: one.limb, loose: [...limbs.flatMap(([, , , , x, y, late, often]) => [x * much, y * much, late, often]), ...none].slice(0, 20), nudge: one.nudge };
  };
  /* A raven on the stair by the title: it looks about, flies off, and another comes. */
  const perch = { title: [.735, .703, .052, .22, .46], "title-wide": [.607, .772, .075, .30, .30] };
  function raven([x, y, wide, high], time) {
    const at_ = perch[room.art?.name]; if (!at_) return [];
    const round = (time % 23) / 23 * 23, put = (name, px, py, turn = 0, clear = 1) => { const piece = art(name); if (!piece.ready) return []; const [l, t, r, b] = piece.part, tall = at_[2] / high * box.h * (name.startsWith("raven-s") || name.startsWith("raven-l") ? 1 : 1.25), big = tall / ((art("raven-sit").part[3] - art("raven-sit").part[1]) || 1), w = big * piece.w / Math.max(piece.w, piece.h), h = big * piece.h / Math.max(piece.w, piece.h); return [{ art: piece, x: (px - x) / wide * box.w - (l + r) / 2 * w, y: (py - y) / high * box.h - b * h, w, h, turn, level: .62, clear }]; };
    if (calm()) return put("raven-sit", at_[0], at_[1]);
    if (round < 14) return put(round > 3 && round < 4.6 || round > 7 && round < 7.8 || round > 11 && round < 12.4 ? "raven-look" : "raven-sit", at_[0], at_[1]);
    if (round < 17.5) { const go = (round - 14) / 3.5, flap = Math.sin(round * 17) > 0; return put(flap ? "raven-up" : "raven-low", at_[0] - go * go * .9, at_[1] - Math.sin(go * 1.5) * .42 + (flap ? .003 : 0), 0, 1); }
    if (round < 20) return [];
    const come = (round - 20) / 3, flap = Math.sin(round * 15) > 0; return put(come > .97 ? "raven-sit" : flap ? "raven-up" : "raven-low", at_[0] + (1 - come) ** 2 * .7, at_[1] - (1 - come) ** 1.4 * .34, 0, 1);
  }
  // Dark things nearer than the stage.
  function fronts(sx, sy, time) {
    const { w, foot, k, h } = box, list = [];
    if (w < h) {
      // On a phone they stand at the edges, too near to be sharp.
      const where = /stage-(low|mid|top)/.exec(room.art?.name ?? "")?.[1]; if (!where) return list;
      for (const side of ["left", "right"]) { const piece = art(`fore-${where}-${side}`); if (!piece.ready) continue; const [l, t, r, b] = piece.part, high_ = foot * .74, wide_ = high_ * (r - l) * piece.w / ((b - t) * piece.h), seen = Math.min(wide_, w * .13), top_ = foot - high_ * (side === "left" ? .90 : .97); list.push({ art: piece, crop: [l, t, r - l, b - t], x: (side === "left" ? seen - wide_ : w - seen) + sx * 1.5 + Math.sin(time * .70) * -5 * k, y: top_ + sy * 1.5, w: wide_, h: high_, soft: 2.2, level: room.pale ? .95 : .42, clear: .97 }); }
      return list;
    }
    const vines = art("part-vines"), rail = art("part-rail");
    if (vines.ready) { const wide = Math.max(230 * k, w * .30), high = wide * vines.h / vines.w; list.push({ art: vines, x: -wide * .42 + sx * 1.4 - Math.sin(time * .70) * 5 * k, y: foot + 40 * k - high * .55 + sy * 1.4, w: wide, h: high, level: room.pale ? 1.5 : .8, clear: .96 }); }
    if (rail.ready) { const wide = Math.max(220 * k, w * .28), high = wide * rail.h / rail.w; list.push({ art: rail, x: w - wide * .5 + sx * 1.4 - Math.sin(time * .70) * 5 * k, y: foot + 34 * k - high * .5 + sy * 1.4, w: wide, h: high, level: room.pale ? 1.5 : .8, clear: .96 }); }
    return list;
  }
  function lanternScene(x, y, time) {
    const { unit, gap } = box, { slots } = lantern, wide = gap * slots + 14 * unit;
    const roof = art("lantern-roof"), base = art("lantern-base"), side = art("lantern-side"), chain = art("chain"), holder = art("lantern-cup");
    const glassTop = y + 14 * unit, glassFoot = y + 66 * unit, left = x - wide / 2, right = x + wide / 2;
    const pad = 70 * unit, boxed = [left - pad, glassTop - pad, wide + pad * 2, glassFoot - glassTop + pad * 1.7];
    const behind = [], before = [];
    const heat = lantern.hot, dim = 1 - lantern.dark * .88;
    // Roof and tray are three pieces, so that a wider lantern isn't a stretched one.
    const three = (piece, top, high, level) => {
      if (!piece.ready) return;
      const [l, t, r, b] = piece.part, full = wide + 26 * unit, natural = high * (r - l) * piece.w / ((b - t) * piece.h);
      if (natural >= full) { const hh = high * full / natural; before.push({ art: piece, x: x - full / 2, y: top + (high - hh), w: full, h: hh, crop: [l, t, r - l, b - t], heat, level }); return; }
      const cap = Math.min(natural * .32, full * .4), at = (r - l) * cap / natural, x0 = x - full / 2;
      before.push({ art: piece, x: x0, y: top, w: cap, h: high, crop: [l, t, at, b - t], heat, level }, { art: piece, x: x0 + full - cap, y: top, w: cap, h: high, crop: [r - at, t, at, b - t], heat, level }, { art: piece, x: x0 + cap - .5, y: top, w: full - cap * 2 + 1, h: high, crop: [l + at, t, r - l - at * 2, b - t], heat, level });
    };
    if (chain.ready) {
      const [l, t, r, b] = chain.part, w = 9 * unit, h = w * (b - t) * chain.h / ((r - l) * chain.w);
      for (const at of [-.32, .32]) for (let up = y - 8 * unit; up > -h; up -= h * .985) behind.push({ art: chain, x: x + wide * at - w / 2, y: up - h, w, h, crop: [l, t, r - l, b - t], level: .8 });
    }
    three(roof, y - 18 * unit - lantern.lift * .7, 40 * unit, 1);
    three(base, glassFoot - 5 * unit, 21 * unit, 1);
    if (side.ready) { const [l, t, r, b] = side.part; for (const at of [left - 4 * unit, right - 5 * unit]) before.push({ art: side, x: at, y: glassTop - 4 * unit, w: 9 * unit, h: glassFoot - glassTop + 8 * unit, crop: [l, t, r - l, b - t], heat }); }
    if (holder.ready) { const [l, t, r, b] = holder.part, w = 25 * unit, h = w * (b - t) * holder.h / ((r - l) * holder.w); for (let i = 0; i < slots; i++) { const at = cup(i); before.push({ art: holder, x: at.x + x - box.lampX - w / 2, y: glassFoot - h * .62, w, h, crop: [l, t, r - l, b - t], heat, level: .95 }); } }
    const ghosts = lantern.ghosts.slice(0, 6 - lantern.fires.length).map((c, i) => ({ c, height: .5 + (calm() ? 0 : .07 * Math.sin(time * 7)), seed: i * 3 + 1, join: 0, ghost: true }));
    const fires = [...lantern.fires, ...ghosts].map((fire, i) => ({ kind: kinds[fire.shape ?? fire.c], height: fire.height, seed: fire.seed, joined: fire.join, tint: (fire.tint ?? colors[fire.c]).map((v) => v * (fire.ghost ? .55 : 1)), i }));
    // All of it swings as one, about where it hangs.
    const gone = clock - lantern.rockAt, turn = gone < 2 ? lantern.rock * Math.sin(gone * 6.2) * Math.exp(-gone * 2.1) : 0, c = Math.cos(turn), s = Math.sin(turn), px = x, py = -30 * unit;
    const about = (mx, my) => [px + (mx - px) * c - (my - py) * s, py + (mx - px) * s + (my - py) * c];
    for (const list of [behind, before]) for (const each of list) { each.level = (each.level ?? 1) * dim; if (turn) { const [mx, my] = about(each.x + each.w / 2, each.y + each.h / 2); each.x = mx - each.w / 2; each.y = my - each.h / 2; each.turn = turn; } }
    if (turn) { const [mx, my] = about(boxed[0] + boxed[2] / 2, boxed[1] + boxed[3] / 2); boxed[0] = mx - boxed[2] / 2; boxed[1] = my - boxed[3] / 2; }
    const near = gap * (1 - lantern.pull * .55);
    return { box: boxed, glass: [pad, pad, pad + wide, pad + glassFoot - glassTop], turn, gap: near, base: pad + glassFoot - glassTop - 7 * unit, first: pad + wide / 2 - (slots - 1) / 2 * near, unit, slots, surge: lantern.surge, burst: lantern.burst, fires, behind, before, time };
  }

  function frame(now) {
    if (dead) return;
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const gone = now - last;
    // Where nothing happens, half as often is enough.
    const quiet = moves.length === 0 && bits.length === 0 && effects.length === 0 && jobs.length === 0 && held <= 0;
    if (quiet) { wake += gone < 100 ? gone / 1000 : 0; } else wake = 0;
    if (wake > 3 && gone < 30) return;
    last = now;
    let passed = Math.min(gone / 1000, .05);
    if (gone > 22 && gone < 200 && !quiet) late++;
    if (++counted >= 60) { if (late > 22 && ratio > 1) { ratio = Math.max(1, ratio - .5); } late = 0; counted = 0; }
    if (held > 0) { held -= passed; passed = 0; } else {
      if (slow) { if ((slow.left -= passed) <= 0) slow = null; else passed *= slow.by; }
      passed *= speed;
    }
    step(passed);
    stage.each?.(clock, passed);
    if (room.shown > 0) paint.draw(scene(), ratio || Math.min(2, devicePixelRatio));
  }

  const stage = {
    bodies, lantern, room, tween, later, spark, fling, flare, paints, quench, art, shapeOf, rock, dust, shake, freeze, blink, pose, spot, reachOf, cup, restOf, each: null,
    get clock() { return clock; }, get box() { return box; }, calm,
    /** Sets where things are, in the page's pixels. */
    lay(next) { box = { ...box, ...next }; if (box.w > box.h) for (const name in edges) art(`ledge-${name}`); place(); wake = 0; if (!ratio) ratio = Math.min(2, devicePixelRatio); },
    hurry(by) { rush = by; speed = rush * pace; },
    /** How fast all goes, as one likes it. */
    pace(by) { pace = by; speed = rush * pace; },
    ease(by, time) { if (!calm()) slow = { by, left: time }; },
    /** The places in this room where a light may wake, on the page. */
    wicks: () => { const [x, y, wide, high] = seen, name = room.art?.name ?? ""; return (room.only ? [] : wicks[name.replace("-pale", "")] ?? []).map(([a, b]) => ({ x: (a - x) / wide * box.w, y: (b - y) / high * box.h, caged: name.includes("mid") })).filter((at_) => at_.x > 4 && at_.x < box.w - 4 && at_.y > 30); },
    /** A great fire stands there and lights all: quickly up, slowly down. */
    glow(x, y, much, color, time = .9) { room.glowX = x; room.glowY = y; room.glowC = color; tween(room, { glow: much }, .08, ease.line); tween(room, { glow: 0 }, time, ease.both, .08 + time * .35); },
    has: (name) => art(name).ready,
    /** Where the light is in the picture that stands by itself. */
    ember: () => alone(seen),
    /** Goes to a place. only: a picture alone, with none of the stage before it. */
    kindle(name) { return art(name); },
    go(name, { only = false, hue = [1, 1, 1], level = .74, time = .7, slide = 0 } = {}) {
      const next = art(name), summit_ = (one) => !!one?.name.startsWith("won");
      // The light of the great lantern belongs to the summit alone: every other place is as it was painted. The way out of there is through the dark.
      if (!summit_(next)) { if (summit_(room.art)) { time = Math.max(time, .01); room.art = null; room.level = .02; } Object.assign(room, { filled: 1, dawn: 0, dawnTo: 1 }); for (const what of ["filled", "dawn"]) tween(room, { [what]: room[what] }, .001, ease.line); room.zoom = 1; }
      if (room.art !== next) { room.was = room.only === only && time > 0 ? room.art : null; room.art = next; room.mixed = time > 0 ? 0 : 1; if (time > 0) tween(room, { mixed: 1 }, time, ease.both); }
      room.only = only; room.slide = slide; tween(room, { hue, level }, time);
    },
    /** The end of a climb that was won: night, then the flame leaps from the hand to the great wick, fire climbs the glass, and its light runs out as far as much says (0 to 1).
        fill: how high the fire climbs. The first towers light only a part of it, so that the whole is kept for the whole.
        Gives back how long it is till all is lit, and what brings that about at once. */
    summit(name, hero, much, fill = 1) {
      const { w, h, lampX, lampY } = box, soft = (t) => t * t * (3 - 2 * t), tall = w < h * .8, reach_ = (.34 + .24 * much) * (fill < 1 ? .35 + .5 * fill : 1), bright = 1.02 + .06 * much; let over = false;
      const here = () => !over && room.art?.name === name, at_ = ([x, y]) => { const [l, t, wide, high] = cover(room.art, w, h); return { x: (x - l) / wide * w, y: (y - t - room.slide) / high * h }; };
      const lit = (time) => { tween(room, { filled: fill, dawn: reach_, level: bright, slide: tall ? .20 : 0, zoom: 1, dusk: 0, flash: 0 }, time, soft); };
      // The small lantern swells till there is nothing but its light.
      tween(room, { dusk: 0 }, .1); room.flare = [1.15, .52, .15]; tween(room, { flash: calm() ? .15 : .30 }, .42, (t) => t * t);
      flare(16, lampX, lampY, Math.max(w, h * .6) * 1.7, Math.max(w, h * .6) * 1.7, .55, { one: [1, .66, .24], two: [1, .95, .8], layer: 2, fade: false });
      later(.44, () => { if (over) return; stage.go(name, { only: true, level: .92, time: 0 }); Object.assign(room, { filled: 0, dawn: 0, dawnTo: reach_, dusk: 0, slide: tall ? .10 : .10, zoom: calm() ? 1 : 1.07, zoomX: w * (tall ? .5 : .72), zoomY: h * .7 }); tween(room, { flash: 0 }, .5, (t) => 1 - (1 - t) ** 2); if (calm()) { over = true; lit(.6); } });
      // What burns in the hand leaps to the wick, and draws a line of fire after it.
      later(1.10, () => { if (!here()) return; const a = at_(wonLights[hero] ?? wonLights.wick), size = h * .05; flare(0, a.x, a.y, size * 4, size * 4, .7, { one: [1, .62, .24], clear: .5 }); spark(a.x, a.y, 16, { color: [1, .6, .2], speed: 60, up: 90, life: .8, size: 2.6 }); });
      const way = (p) => { const a = at_(wonLights[hero] ?? wonLights.wick), b = at_([.66, .455]); return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p - Math.sin(p * Math.PI) * h * .13 }; };
      later(1.32, () => { if (!here()) return; const p0 = way(0); flare(13, p0.x, p0.y, h * .15, h * .042, .50, { one: [1, .55, .16], two: [1, .95, .7], clear: 1.4, fade: false, move: (p) => way(soft(p)) }); flare(0, p0.x, p0.y, h * .26, h * .26, .50, { one: [1, .55, .2], clear: .34, fade: false, move: (p) => way(soft(p)) }); for (let i = 0; i < 12; i++) later(i * .04, () => { const { x, y } = way(soft(i / 12)); spark(x, y, 5, { color: [1, .6, .2], speed: 34, up: 20, life: .9, size: 2.4, fall: 60 }); }); });
      // It catches; and for a breath only the wick burns.
      later(1.82, () => { if (!here()) return; const { x, y } = at_([.66, .455]); tween(room, { filled: .14 }, .16, (t) => t); flare(16, x, y, h * .5, h * .5, .34, { one: [1, .6, .2], two: [1, .95, .8], fade: false }); spark(x, y, 26, { color: [1, .62, .22], speed: 190, up: 120, life: .9, size: 2.8 }); shake(3, .2); tween(room, { slide: tall ? .04 : 0 }, 1.1, soft); });
      later(2.16, () => { if (!here()) return; tween(room, { filled: fill }, .80, soft); shake((4 + 4 * much) * fill, .6); });
      later(2.52, () => { if (!here()) return; const { x, y } = at_([.66, .27]); tween(room, { level: bright + .16 }, .5, soft); tween(room, { dawn: reach_ }, 1.25, (t) => 1 - (1 - t) ** 2.4); flare(16, x, y, h * (1 + much), h * (1 + much), .6, { one: [1, .60, .22], two: [1, .92, .7], clear: .7, fade: false }); });
      later(3.10, () => { if (here()) { tween(room, { level: bright }, 1.4, soft); tween(room, { zoom: 1 }, 2.4, soft); } });
      if (tall) later(3.5, () => { if (here()) tween(room, { slide: .20 }, 1.0, soft); });
      // Gold comes down out of the air, and the more the higher the tower was.
      for (let i = 0; i < 70; i++) later(2.7 + i * .26, () => { if (room.art?.name === name && room.only) spark(w * Math.random(), h * Math.random() * .5, 2 + Math.round(4 * much), { color: [1, .72, .3], speed: 14, up: -6, life: 3.2, size: 2.4, wide: w * .4, fall: 14 }); });
      return { time: calm() ? .2 : 3.7, end() { if (over) return; over = true; if (room.art?.name !== name) stage.go(name, { only: true, time: 0 }); Object.assign(room, { dawnTo: reach_ }); lit(.35); } };
    },
    /** Into the picture, toward its door, till the lantern's light fills all. */
    dive(time) {
      if (calm() || !room.only) return 0;
      const door = { title: [.90, .47], "title-wide": [.687, .48] }[room.art?.name] ?? [.5, .5], [x, y0, wide, high] = cover(room.art, box.w, box.h), y = y0 + room.slide, lamp = alone([x, y, wide, high]);
      Object.assign(room, { zoomX: Math.max(0, Math.min(1, (door[0] - x) / wide)) * box.w, zoomY: (door[1] - y) / high * box.h });
      tween(room, { zoom: 1.3 }, time, ease.in); tween(room, { dusk: .55 }, time * .4, ease.in, time * .5);
      // Three walls of painted fire, one behind another, sweep from the lantern up the stair.
      const { w: w_, h: h_ } = box, big = Math.max(w_ * 1.75, h_ * 1.3), high_ = big * 1.45, lean_ = w_ > h_ ? .62 : .34;
      veils.forEach(([name, one, two], n) => paints([name], 0, 0, big, high_, time * .56 + .10, { veil: true, after: time * (.44 + n * .08), one, two, wild: .35, turn: lean_, flip: n === 1, move: (p) => { const go = ease.both(Math.min(1, p * 1.12)), far = high_ * (.98 - go * (1.02 - n * .10)); return { x: w_ * .5 - Math.sin(lean_) * far, y: h_ * .5 + Math.cos(lean_) * far + high_ * .06 }; } }));
      for (let i = 0; i < 9; i++) { const p = (i + 1) / 9, x_ = lamp.x + (room.zoomX - lamp.x) * p, y_ = lamp.y + (room.zoomY - lamp.y) * p ** 2; later(time * (.10 + p * .42), () => { flare(0, x_, y_, box.h * .20, box.h * .085, .55, { one: [1, .58, .20], clear: .30 }); spark(x_, y_, 3, { color: [1, .6, .2], speed: 30, up: 50, life: .6, size: 2 }); }); }
      flare(0, lamp.x, lamp.y, 10, 10, time * 1.1, { one: [1, .58, .20], clear: .5, fade: false, move: (p) => { const by = box.h * (.2 + .4 * p); return { w: by, h: by }; } });
      spark(lamp.x, lamp.y, 40, { color: [1, .55, .18], speed: 150, up: 120, life: time * 1.4, size: 2.6 });
      return time;
    },
    /** And out of that light into the room. */
    surface() {
      if (room.zoom <= 1.01) return; Object.assign(room, { zoom: 1, flash: 0, dusk: .8 }); tween(room, { dusk: 0 }, .7, ease.out, .16);
      for (let i = effects.length - 1; i >= 0; i--) if (effects[i].veil) effects.splice(i, 1);
      // They part in the middle, and burn away to both sides.
      const { w, h } = box, wide = h * 1.62, high = Math.max(w * 1.15, h * .72);
      for (const side of [-1, 1]) veils.forEach(([, one, two], n) => { const [name] = veils[side < 0 ? n : [1, 0, 2][n]], y = h * (.5 + side * [.10, -.13, .05][n]), late = side < 0 ? 0 : .10; paints([name], 0, 0, wide * (side < 0 ? 1 : 1.22), high, .80 - n * .12 + late, { veil: true, one, two, wild: .5, turn: -side * 1.571 + (side < 0 ? .10 : .16), flip: side > 0 === (n === 1), move: (p) => ({ x: w * .5 + side * (high * (.44 - n * .02) + w * .66 * ease.both(Math.min(1, p * 1.05))), y }) }); });
      room.front = false; later(.5, () => { room.front = true; });
      for (let i = 0; i < 5; i++) later(.08 + i * .07, () => { for (const side of [-1, 1]) spark(w * .5 + side * w * (.12 + i * .09), h * .5, 10, { color: [1, .52, .14], speed: 90, up: 60, life: .9, size: 2.6, high: h * .8, fall: -30, ash: .3 }); });
    },
    wake() { wake = 0; },
    company(next) { Object.assign(with_, next); if (next.sway) with_.swayAt = clock; wake = 0; },
    moth,
    /** Moths leave where they circle, strike there, and come back. */
    dart(x, y, n) {
      for (let i = 0; i < Math.min(5, n); i++) {
        const from = moth(i), late = i * .018, pic = art("moth-1"), bow = (i % 2 ? 1 : -1) * (24 + i * 9) * box.k;
        flare(13, from.x, from.y, 46 * box.k, 15 * box.k, .20, { after: late, one: [1, .88, .62], two: [1, 1, .9], clear: 1.1, fade: false, move: (p) => ({ x: from.x + (x - from.x) * p ** 1.6, y: from.y + (y - from.y) * p + Math.sin(p * 3.14) * bow }) });
        if (pic.ready) flare(0, from.x, from.y, box.u * .13, 1, .20, { pic, after: late, tone: [1.1, 1.05, .95], fade: false, move: (p) => ({ x: from.x + (x - from.x) * p ** 1.6, y: from.y + (y - from.y) * p + Math.sin(p * 3.14) * bow }) });
      }
    },
    bellAt,
    /** The page has another shape: all stand at once where they belong in it. */
    settled() { snap = true; place(); snap = false; wake = 0; },
    stand(kind) { bodies.wick = kind ? Object.assign(newBody(kind), { front: .5 }) : null; place(); },
    foes(list) { left = null; room.zoom = 1; room.shade = 0; room.storm = 0; room.lift = 0; Object.assign(with_, { moths: 0, glass: 0, tolls: [] }); bodies.foes = list.map((kind) => kind ? newBody(kind) : null); place(); },
    /** What one leaves behind lies there till the next fight. */
    leave(look, x, foot, tall) { const piece = art(look === "antlered" && art("antlered-lie2").ready ? "antlered-lie2" : `${look}-left`); if (piece.ready) left = { piece, cold: piece.name === "antlered-lie2", x, foot, high: tall, idle: art(look), at: clock }; },
    call(index, kind) { bodies.foes[index] = newBody(kind); place(); return bodies.foes[index]; },
    drop(index) { bodies.foes[index] = null; },
    place,
    /** The lantern's flames as they stand: colors in order, joined where told. */
    fires(list, joins, grow = .2) {
      lantern.fires.length = Math.min(lantern.fires.length, list.length);
      list.forEach((c, i) => {
        const was = lantern.fires[i];
        if (!was) { const fire = lantern.fires[i] = { c, height: 0, seed: Math.random() * 9, join: 0 }; tween(fire, { height: 1 }, grow, ease.spring); } else if (was.c !== c) { was.c = c; was.shape = undefined; was.tint = undefined; was.height = .3; tween(was, { height: 1 }, .25, ease.spring); }
        const fire = lantern.fires[i], join = joins[i]?.join ? 1 : 0;
        if (joins[i]?.as && fire.c === "p") fire.tint = colors.p;
        if (fire.join !== join) tween(fire, { join }, .22, ease.out);
      });
      wake = 0;
    },
    out(i) { const fire = lantern.fires[i]; if (fire) tween(fire, { height: 0 }, .16, ease.in); },
    empty() { lantern.fires = []; wake = 0; },
    /** Nothing of a fight that was left goes on where one is now: neither what flies nor what was still to come. */
    wipe() { jobs.length = effects.length = bits.length = sparks.length = 0; Object.assign(room, { flash: 0, shake: 0, heat: 0, glow: 0 }); wake = 0; },
    stop() { dead = true; },
  };
  requestAnimationFrame((now) => { last = now; frame(now); });
  return stage;
}
const veils = [["wall-1", [.42, .06, .03], [.85, .22, .05]], ["wall-2", [.80, .22, .05], [1, .55, .14]], ["wall-3", [1, .46, .10], [1, .84, .50]]];
export { deep };
