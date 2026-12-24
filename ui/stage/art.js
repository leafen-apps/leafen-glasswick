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
function sheetOf(name) {
  if (!sheets.has(name)) sheets.set(name, new Promise((done) => { const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => done(img); img.onerror = () => done(null); img.src = at(name); }));
  return sheets.get(name);
}

function measure(img) {
  const wide = 96, high = Math.max(1, Math.round(wide * img.height / img.width));
  const flat = document.createElement("canvas"); flat.width = wide; flat.height = high;
  const pen = flat.getContext("2d", { willReadFrequently: true });
  pen.drawImage(img, 0, 0, wide, high);
  let part = [wide, high, 0, 0];
  try {
    const { data } = pen.getImageData(0, 0, wide, high);
    for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) if (data[(y * wide + x) * 4 + 3] > 60) part = [Math.min(part[0], x), Math.min(part[1], y), Math.max(part[2], x + 1), Math.max(part[3], y + 1)];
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
      one.came = sheetOf(sheet).then((all) => {
        if (!all) return one;
        const img = document.createElement("canvas"); img.width = w; img.height = h; img.getContext("2d").drawImage(all, x, y, w, h, 0, 0, w, h);
        return Object.assign(one, { img, w, h, part: measure(img), ready: true });
      });
      return one;
    }
    if (!alone.has(name)) { one.came = Promise.resolve(one); return one; }
    const img = new Image();
    img.crossOrigin = "anonymous";
    one.came = new Promise((done) => {
      img.onload = () => { Object.assign(one, { img, w: img.width, h: img.height, part: measure(img), ready: true }); done(one); };
      img.onerror = () => done(one);
    });
    img.src = at(name);
  }
  return one;
}
export const fetchAll = (names) => Promise.all(names.map((name) => art(name).came));
