// Where a word said in passing may stand: never on what the foes are about to
// do, on a button, or on what is being read; and rather beside a face than on it.
const solid = {
  fight: "#fighters .plan:not(:empty), #fighters .bar, #fighters .signs > *, #gives > *, #controls > *, #hand .card, #top > *, #strip",
  panel: "#top > *, #panel button, #panel h2, #panel .line, #panel .card, #panel .one small, #panel .told-of",
  title: "#title button, #title h1, #title p",
  sheet: "#sheet .paper",
};
const seen = (el) => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight ? r : null; };
const shared = (a, b, air = 0) => Math.max(0, Math.min(a.right, b.right + air) - Math.max(a.left, b.left - air)) * Math.max(0, Math.min(a.bottom, b.bottom + air) - Math.max(a.top, b.top - air));

/** What stands on the page now, that nothing may cover. */
export function inTheWay() {
  const open = (id) => { const el = document.getElementById(id); return el && !el.hidden; };
  const where = open("sheet") ? "sheet" : open("title") ? "title" : open("panel") ? "panel" : "fight";
  return [...document.querySelectorAll(solid[where])].map(seen).filter(Boolean);
}
export const covers = (one) => { const at = one.getBoundingClientRect(); return inTheWay().some((each) => shared(at, each) > 0); };

/** Puts it as near to a height as there is room. ways: the middle and the greatest width of each column it may stand in, the best first; soft: what it had better not cover; more: what it must not, though it is only drawn. */
export function place(one, { near, from, to, ways, soft = [], more = [] }) {
  const zoom = document.body.classList.contains("great") ? Number(getComputedStyle(document.documentElement).getPropertyValue("--great")) || 1 : 1;
  const hard = [...inTheWay(), ...more], css = one.style; let best = null;
  ways.forEach(({ x, most }, n) => {
    css.maxWidth = `${most / zoom}px`; css.left = "50%";
    const w = one.offsetWidth * zoom, h = one.offsetHeight * zoom, left = Math.max(6, Math.min(innerWidth - 6 - w, x - w / 2)), all = w * h;
    for (let top = from; top + h <= to; top += 6) {
      const at = { left, right: left + w, top, bottom: top + h };
      const cost = Math.abs(top - near) + n * 30 + hard.reduce((sum, each) => sum + (shared(at, each, 3) > 0 ? 2000 + 9000 * shared(at, each, 3) / all : 0), 0) + soft.reduce((sum, each) => sum + 160 * shared(at, each) / all, 0);
      if (!best || cost < best.cost) best = { cost, top, x: left + w / 2, most };
    }
  });
  if (!best) return;
  css.maxWidth = `${best.most / zoom}px`; css.left = `${best.x / zoom}px`; css.top = `${best.top / zoom}px`; css.bottom = "auto";
}
