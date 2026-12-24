// The hand: cards fanned out, lifted by a touch, slid along to choose and
// dragged up to play. It says which card is meant and where; app.js plays it.
import { cardOf, nowOn } from "./cards.js";
import { make } from "./dom.js";
import { aimed, face } from "./rules/rules.js";

export function openHand(root, on) {
  let hand = [], up = null, drag = null, lay = { w: 390, card: 104, high: 150, bottom: 6, pc: false, left: 0, wide: 390 }, oil = 3, showOil = true, over = -1, has = { might: 0, dim: 0 };
  const armed = () => drag?.armed;

  const spots = () => {
    const seen = hand.filter((one) => !one.gone), n = seen.length;
    const { card, wide, left, pc } = lay;
    const gap = n > 1 ? Math.min(pc ? card * .85 : card * .81, (wide - (pc ? 12 : 26) - card) / (n - 1)) : 0, half = (n - 1) / 2, bend = (pc ? 9 : 7) / Math.max(1, half ** 1.7), fan = Math.min(pc ? 2.1 : 1.4, (pc ? 5 : 3) / Math.max(1, half));
    root.style.setProperty("--seen", `${Math.min(card, gap)}px`);
    const from = left + (wide - (gap * (n - 1) + card)) / 2 + (pc ? 0 : 3), at = seen.indexOf(up);
    seen.forEach((one, i) => {
      const middle = i - (n - 1) / 2, side = at < 0 || drag?.armed ? 0 : i < at ? -1 : i > at ? 1 : 0;
      one.x = from + i * gap + side * (pc ? 34 : 10) * (Math.abs(i - at) === 1 ? 1 : pc ? .7 : .4);
      one.y = Math.abs(middle) ** 1.7 * bend; one.turn = middle * fan; one.tucked = i < n - 1 && gap < card * .8;
      one.narrow = !pc && n > 7;
    });
  };
  function draw() {
    spots();
    hand.forEach((one, i) => {
      if (one.gone) return;
      const { el } = one, lifted = one === up, able = face(one.card).cost <= oil;
      el.classList.toggle("up-now", lifted); el.classList.toggle("poor", !able); el.classList.toggle("narrow", !!one.narrow); el.classList.toggle("tucked", !lifted && !!one.tucked);
      el.classList.toggle("armed", lifted && !!drag?.armed); el.classList.toggle("held", lifted && !!drag?.moving);
      el.style.zIndex = lifted ? 40 : i + 1;
      el.tabIndex = one.here ? 0 : -1;
      let move;
      if (!one.here) return;
      if (lifted && drag?.moving) move = `translate(${drag.x - lay.card / 2}px, ${drag.y - lay.high * .62}px) scale(${drag.armed ? .4 : .96})`;
      else if (lifted) {
        const grow = lay.pc ? 1.5 : 1.06, x = lay.pc ? Math.max(lay.left - 40, Math.min(lay.left + lay.wide - lay.card + 40, one.x)) : one.x;
        move = `translate(${x}px, ${lay.pc ? -lay.high * .30 : -10}px) scale(${grow})`;
      } else move = `translate(${one.x}px, ${one.y}px) rotate(${one.turn}deg)`;
      el.style.transform = move;
    });
  }
  function lift(one) {
    if (one && !one.here) return;
    if (up === one) return;
    up = one; draw();
    on.lift(up ? { index: hand.indexOf(up), card: up.card, el: up.el } : null);
  }
  const nearest = (x) => hand.filter((one) => one.here && !one.gone).reduce((best, one) => !best || Math.abs(one.x + lay.card / 2 - x) < Math.abs(best.x + lay.card / 2 - x) ? one : best, null);
  // The fan is told by the finger's place, not by what lies on top.
  const from = (event) => { const { left, top } = root.getBoundingClientRect(); return [event.clientX - left, event.clientY - top]; };

  root.addEventListener("pointerdown", (event) => {
    const el = event.target.closest(".card"), one = hand.find((each) => each.el === el);
    if (!one?.here || drag || !on.free()) return;
    const [x, y] = from(event);
    drag = { id: event.pointerId, x, y, x0: x, y0: y, was: up === one, at: performance.now(), one, moving: false, armed: false, sliding: false, art: y < one.el.offsetTop + lay.high * .62 };
    try { root.setPointerCapture(event.pointerId); } catch { /* the pointer has gone */ }
    if (!drag.was) lift(one);
    drag.hold = setTimeout(() => { if (drag && !drag.moving && !drag.sliding) { drag.long = true; on.look(one.card); } }, 450);
  });
  root.addEventListener("pointermove", (event) => {
    if (!drag || drag.id !== event.pointerId) { if (event.pointerType === "mouse" && !drag && lay.pc && on.free()) hover(event); return; }
    const [x, y] = from(event), least = event.pointerType === "mouse" ? 5 : 12;
    Object.assign(drag, { x, y });
    const dx = x - drag.x0, dy = y - drag.y0;
    if (!drag.moving && !drag.sliding && Math.hypot(dx, dy) > least) {
      clearTimeout(drag.hold); on.look(null);
      if (Math.abs(dx) > Math.abs(dy) * 1.2 && !lay.pc) drag.sliding = true; else drag.moving = true;
    }
    if (drag.sliding) {
      const one = nearest(x); if (one && one !== up) { lift(one); drag.one = one; }
      if (-dy > 46) { drag.sliding = false; drag.moving = true; }
    }
    if (drag.moving) {
      const was = drag.armed;
      drag.armed = -dy > 70 && y < (lay.pc ? -10 : 0);
      if (was !== drag.armed) on.arm(drag.armed, up?.card);
      if (drag.armed) { const next = on.aim(event.clientX, event.clientY, up.card); if (next !== over) { over = next; on.over(over); } } else if (over >= 0) { over = -1; on.over(-1); }
      draw();
    }
  });
  function drop(event, kept) {
    if (!drag || drag.id !== event.pointerId) return;
    clearTimeout(drag.hold); on.look(null);
    const was = drag; drag = null;
    if (was.moving) {
      over = -1; on.over(-1);
      if (kept && was.armed && up) {
        const target = on.aim(event.clientX, event.clientY, up.card);
        if (target !== null && play(target)) return;
      }
      if (was.armed) on.arm(false, up?.card);
      if (lay.pc || was.armed) lift(null); else draw();
      return;
    }
    if (was.long) { draw(); return; }
    // A second press on the lifted card plays it, where it needs no choosing.
    if (kept && was.was && !was.sliding && performance.now() - was.at < 600 && up) {
      const only = on.only();
      if (!aimed(up.card)) { play(-1); return; }
      if (only >= 0) { play(only); return; }
    }
    draw();
  }
  root.addEventListener("pointerup", (event) => drop(event, true));
  root.addEventListener("pointercancel", (event) => drop(event, false));
  root.addEventListener("contextmenu", (event) => event.preventDefault());
  function hover(event) {
    const el = event.target.closest?.(".card"), one = hand.find((each) => each.el === el);
    if (one?.here && one !== up) lift(one);
  }
  root.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse" && !drag && lay.pc && !on.keep()) lift(null); });

  function play(target) {
    const one = up, index = hand.indexOf(one);
    if (index < 0) return false;
    if (face(one.card).cost > oil) { one.el.classList.remove("no"); void one.el.offsetWidth; one.el.classList.add("no"); on.poor(); draw(); return false; }
    return on.play(index, target);
  }

  return {
    lay(next) { lay = { ...lay, ...next }; root.style.setProperty("--card", `${lay.card}px`); root.style.setProperty("--high", `${lay.high}px`); draw(); },
    oil(n, shown) { oil = n; showOil = shown; for (const one of hand) one.el.querySelector(".orb").hidden = !shown; draw(); },
    /** What the oil that is left still pays for; none of them moves. */
    left(n) { for (const { el, card, gone } of hand) if (!gone) el.classList.toggle("poor", face(card).cost > n); },
    /** What the one who plays them has gained or lost shows on every card. */
    strong(might, dim) { if (might === has.might && !dim === !has.dim) return; has = { might, dim }; for (const { el, card, gone } of hand) if (!gone) nowOn(el, card, has); },
    get has() { return has; },
    get up() { return up ? { index: hand.indexOf(up), card: up.card, el: up.el } : null; },
    get armed() { return !!armed(); },
    get cards() { return hand; },
    lift: (index) => lift(index === null ? null : hand[index] ?? null),
    play,
    /** Takes a card out at once; answers where it was. */
    take(index) {
      const one = hand[index], was = one.el.getBoundingClientRect();
      hand = hand.filter((each) => each !== one);
      one.gone = true; one.el.classList.add("going");
      if (up === one) { up = null; on.lift(null); }
      draw();
      return { el: one.el, box: was, card: one.card };
    },
    /** A card that is coming: it is in the hand, and seen once land() says so. */
    coming(card) {
      const el = cardOf(card, { oil: showOil });
      if (has.might || has.dim) nowOn(el, card, has);
      const one = { card, el, here: false, gone: false, x: 0, y: 0, turn: 0 };
      el.classList.add("away");
      el.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (up === one) { if (!aimed(one.card)) play(-1); else if (on.only() >= 0) play(on.only()); } else lift(one); } });
      hand.push(one); root.append(el);
      return one;
    },
    land(one, x, y, time = 260) {
      if (one.gone) return;
      one.here = true;
      spots();
      const to = `translate(${one.x}px, ${one.y}px) rotate(${one.turn}deg)`;
      one.el.classList.remove("away");
      draw();
      // On its way it lies over others: a press then is meant for the one below.
      one.el.style.pointerEvents = "none"; setTimeout(() => { one.el.style.pointerEvents = ""; }, time * .6);
      one.el.animate([{ transform: `translate(${x}px, ${y}px) scale(.25) rotate(-24deg)`, opacity: .4 }, { transform: `translate(${(x + one.x) / 2}px, ${Math.min(y, one.y) - 60}px) scale(.8) rotate(-8deg)`, opacity: 1, offset: .55 }, { transform: to }], { duration: time, easing: "cubic-bezier(.2,.8,.3,1.12)" });
    },
    /** All of the hand leaves; answers what sweeps it to a place, once it is time. Cards that come meanwhile are the next hand. */
    leave() {
      const old = hand; hand = []; up = null; drag = null; on.lift(null);
      for (const one of old) { one.gone = true; one.el.classList.add("going"); }
      return (x, y) => { for (const { el } of old) el.animate([{ transform: el.style.transform }, { transform: `translate(${x}px, ${y}px) scale(.2) rotate(30deg)`, opacity: .2 }], { duration: 200, easing: "ease-in", fill: "forwards" }).onfinish = () => el.remove(); };
    },
    clear() { for (const one of hand) one.el.remove(); for (const el of root.querySelectorAll(".card")) el.remove(); hand = []; up = null; drag = null; },
    draw,
  };
}
void make;
