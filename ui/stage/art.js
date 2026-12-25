// The paintings: each is fetched once, and measured for where in it the drawn
// body stands, so that feet meet the floor whatever the frame around them.
import { alone, bodies, grids } from "./pictures.js";

const held = new Map(), sheets = new Map();

export const at = (name) => new URL(`../art/${name}.webp`, import.meta.url).href;
/** Whether there is such a painting at all. */
export const painted = (name) => name in bodies || name in grids || alone.has(name);
/** Puts a painting on a part of the page, wherever it lies. */
export function dress(el, name) {
  const spot = grids[name];
  if (!spot) { el.style.backgroundImage = alone.has(name) ? `url("${at(name)}")` : "none"; el.classList.toggle("unpainted", !alone.has(name)); return el; }
  const [sheet, col, row, cols, rows] = spot, part = (i, of) => of > 1 ? `${i / (of - 1) * 100}%` : "0%";
  Object.assign(el.style, { backgroundImage: `url("${at(sheet)}")`, backgroundSize: `${cols * 100}% ${rows * 100}%`, backgroundPosition: `${part(col, cols)} ${part(row, rows)}`, backgroundRepeat: "no-repeat" });
  return el;
}
/** The files these paintings lie in, each once. */
export const filesOf = (names) => [...new Set(names.filter(painted).map((name) => grids[name]?.[0] ?? bodies[name]?.[0] ?? name))];
/** A foe's painting for the page: it is cut from its sheet as it comes. */
export function portrait(name) {
  const one = document.createElement("canvas"), spot = bodies[name]; one.className = "portrait";
  if (!spot) { one.classList.add("unpainted"); return one; }
  const [sheet, x, y, w, h] = spot, wide = Math.min(w, 180); one.width = wide; one.height = Math.round(h * wide / w);
  void sheetOf(sheet).then((all) => { if (all) one.getContext("2d").drawImage(all, x, y, w, h, 0, 0, one.width, one.height); });
  return one;
}
const come = new Map();
/* What a cut line kept from the page is asked for again: the letters and all that the page itself draws. */
let mending = 0;
function mend() {
  clearTimeout(mending); mending = setTimeout(() => {
    const was = document.querySelector('link[rel="stylesheet"]'), again = was.cloneNode(); again.onload = () => was.remove(); was.after(again);
    for (const one of document.querySelectorAll('[style*="url("]')) { const pic = one.style.backgroundImage; one.style.backgroundImage = "none"; void one.offsetWidth; one.style.backgroundImage = pic; }
  }, 300);
}
/** A picture's file. Where the line is cut it is asked for again, later and later, till it comes. */
export const bring = (name) => new Promise((done) => {
  let tries = 0;
  const ask = () => { const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => { if (tries > 0) mend(); done(img); }; img.onerror = () => { if (++tries > 60) done(null); else setTimeout(ask, Math.min(6000, 400 * 2 ** tries)); }; img.src = at(name); };
  ask();
});
function sheetOf(name) {
  if (!sheets.has(name)) sheets.set(name, bring(name).then((img) => { if (img) come.set(name, img); return img; }));
  return sheets.get(name);
}

function measure(img, least = 60) {
  const wide = 96, high = Math.max(1, Math.round(wide * img.height / img.width));
  const flat = document.createElement("canvas"); flat.width = wide; flat.height = high;
  const pen = flat.getContext("2d", { willReadFrequently: true });
  pen.drawImage(img, 0, 0, wide, high);
  let part = [wide, high, 0, 0];
  try {
    const { data } = pen.getImageData(0, 0, wide, high);
    for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) if (data[(y * wide + x) * 4 + 3] > least) part = [Math.min(part[0], x), Math.min(part[1], y), Math.max(part[2], x + 1), Math.max(part[3], y + 1)];
  } catch { part = [0, 0, wide, high]; }
  return part[2] > part[0] ? [part[0] / wide, part[1] / high, part[2] / wide, part[3] / high] : [0, 0, 1, 1];
}

/** A painting by its name: { img, w, h, part, ready }. It is empty till it came. */
export function art(name) {
  let one = held.get(name);
  if (!one) {
    one = { name, img: null, w: 1, h: 1, part: [0, 0, 1, 1], ready: false, tex: null };
    held.set(name, one);
    if (name in bodies) {
      const [sheet, x, y, w, h] = bodies[name];
      const cut = (all) => {
        if (!all) return one;
        const img = document.createElement("canvas"); img.width = w; img.height = h; img.getContext("2d").drawImage(all, x, y, w, h, 0, 0, w, h);
        return Object.assign(one, { img, w, h, part: measure(img), ready: true });
      };
      // From a sheet that is here already it is cut at once: a pose is never a moment late.
      if (come.has(sheet)) { cut(come.get(sheet)); one.came = Promise.resolve(one); } else one.came = sheetOf(sheet).then(cut);
      return one;
    }
    if (!alone.has(name)) { one.came = name in grids ? sheetOf(grids[name][0]).then(() => one) : Promise.resolve(one); return one; }
    one.came = bring(name).then((img) => img ? Object.assign(one, { img, w: img.width, h: img.height, part: measure(img, /^(smoke|wisp)/.test(name) ? 4 : 60), ready: true }) : one);
  }
  return one;
}
export const fetchAll = (names) => Promise.all(names.map((name) => art(name).came));
