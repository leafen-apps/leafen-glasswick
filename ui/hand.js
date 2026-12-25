// The hand: cards fanned out, lifted by a touch, slid along to choose and
// dragged up to play. It says which card is meant and where; app.js plays it.
import { cardOf, nowOn } from "./cards.js";
import { make } from "./dom.js";
import { aimed, face } from "./rules/rules.js";

export function openHand(root, on) {
  let held = null, hand = [], up = null, drag = null, lay = { w: 390, card: 104, high: 150, bottom: 6, pc: false, left: 0, wide: 390 }, oil = 3, showOil = true, over = -1, has = { might: 0, dim: 0, now: null, key: "" };
  const asks = () => on.asks?.() ?? false, cost = (card) => on.cost?.(card) ?? face(card).cost, able = (one, left = oil) => on.able ? on.able(one.card, hand.indexOf(one), left) : face(one.card).cost <= left;
  const armed = () => drag?.armed;

  // More than six on a phone stand in two rows, each smaller: the first behind, of which the upper part is seen with all it says, the rest before it.
  let rows = null;
  function twoRows(seen) {
    const wide = lay.card * .74, high = lay.high * .74, back = Math.floor(seen.length / 2), front = lay.high - high + 6;
    rows = { wide, high, front }; root.style.setProperty("--card", `${wide}px`);
    for (const [row, y] of [[seen.slice(0, back), -10], [seen.slice(back), front]]) {
      const n = row.length, gap = n > 1 ? Math.min(wide * 1.03, (lay.wide - 14 - wide) / (n - 1)) : wide, from = lay.left + (lay.wide - gap * (n - 1) - wide) / 2 + 2;
      root.style.setProperty("--seen", `${Math.min(wide, gap)}px`);
      row.forEach((one, i) => { const middle = i - (n - 1) / 2; Object.assign(one, { x: from + i * gap, y: y + Math.abs(middle) ** 1.7 * 1.2, turn: middle * .8, narrow: false, back: y < 0, tucked: i < n - 1 && gap < wide * .86 }); });
    }
  }
  const spots = () => {
    const seen = hand.filter((one) => !one.gone), n = seen.length;
    if (!lay.pc && n > 6) { twoRows(seen); return; }
    if (rows) { rows = null; root.style.setProperty("--card", `${lay.card}px`); }
    for (const one of seen) one.back = false;
    const { card, wide, left, pc } = lay;
    const gap = n > 1 ? Math.min(pc ? card * .85 : card * .81, (wide - (pc ? 12 : 26) - card) / (n - 1)) : card, half = (n - 1) / 2, bend = (pc ? 9 : 7) / Math.max(1, half ** 1.7), fan = Math.min(pc ? 2.1 : 1.4, (pc ? 5 : 3) / Math.max(1, half));
    root.style.setProperty("--seen", `${Math.min(card, gap)}px`);
    const at = seen.indexOf(up), apart = !pc && at >= 0 && at < n - 1 && !drag?.armed && !drag?.moving, room = apart ? Math.max(gap, card * 1.06 + 2) : gap;
    // On a phone the fan opens at the one that is up: it lies whole between the others, each of which still shows its edge. The last goes on past the page's side.
    const from = left + (wide - (gap * (n - 1) + (apart ? Math.min(card, gap) + room - gap : card))) / 2 + (pc ? 0 : apart ? -2 : 3);
    seen.forEach((one, i) => {
      const middle = i - (n - 1) / 2, side = at < 0 || !pc || drag?.armed ? 0 : i < at ? -1 : i > at ? 1 : 0;
      one.x = from + i * gap + side * 34 * (Math.abs(i - at) === 1 ? 1 : .7) + (!apart ? 0 : i > at ? room - gap : i === at ? card * .03 : 0);
      one.y = Math.abs(middle) ** 1.7 * bend; one.turn = middle * fan; one.tucked = (i < n - 1 || apart) && gap < card * .97;
      one.narrow = !pc && n > 6;
    });
  };
  function draw() {
    spots();
    hand.forEach((one, i) => {
      if (one.gone) return;
      const { el } = one, lifted = one === up, asked = asks();
      el.classList.toggle("up-now", lifted); el.classList.toggle("poor", !able(one)); el.classList.toggle("asked", asked && able(one)); costOn(one); el.classList.toggle("narrow", !!one.narrow); el.classList.toggle("back", !lifted && !!one.back); el.classList.toggle("tucked", !lifted && !!one.tucked);
      el.classList.toggle("armed", lifted && !!drag?.armed); el.classList.toggle("held", lifted && !!drag?.moving);
      el.style.zIndex = lifted ? 40 : i + 1;
      el.tabIndex = one.here ? 0 : -1;
      let move;
      if (!one.here) return;
      if (lifted && drag?.moving) { const size = drag.size ?? .96, { wide, high } = rows ?? { wide: lay.card, high: lay.high }; move = `translate(${drag.x - wide / 2}px, ${drag.y + lay.high * .38 * size / .96 - high}px) scale(${size * lay.card / wide})`; }
      else if (lifted && rows) {
        // One of those behind comes up before them, no higher than the words over the hand; the lower part of the others stays in reach.
        const grow = one.back ? 1.16 : 1.32, over_ = rows.wide * (grow - 1) / 2;
        move = `translate(${Math.max(lay.left + over_ + 2, Math.min(lay.left + lay.wide - rows.wide - over_ - 2, one.x))}px, ${one.back ? rows.high * .16 : rows.front - 4}px) scale(${grow})`;
      }
      else if (lifted) {
        const grow = lay.pc ? document.body.classList.contains("short") ? 1.16 : 1.32 : 1.06, x = lay.pc ? Math.max(lay.left - 40, Math.min(lay.left + lay.wide - lay.card + 40, one.x)) : one.x;
        move = `translate(${x}px, ${lay.pc ? 0 : -4}px) scale(${grow})`;
      } else move = `translate(${one.x}px, ${one.y}px) rotate(${one.turn}deg)`;
      el.style.transform = move;
      fit(one);
    });
  }
  /* All the signs stand inside their card, or in the part of it that is seen: smaller where they are many. */
  function fit(one) {
    const does = one.el.querySelector(".does"); if (!does) return;
    const key = `${one.el.className.match(/tucked|narrow|back/g) ?? ""} ${rows?.wide ?? lay.card} ${root.style.getPropertyValue("--seen")} ${does.textContent}`;
    if (one.fits === key) return;
    named(one.el);
    let by = 1; does.style.setProperty("--fit", by);
    if (does.clientWidth === 0) return;
    while (by > .5 && (does.scrollWidth > does.clientWidth + 1 || does.scrollHeight > does.clientHeight + 1)) does.style.setProperty("--fit", by = Math.round((by - .08) * 100) / 100);
    one.fits = key;
  }
  /* Its name too stands whole in the part that is seen, each word in one piece. */
  function named(el) {
    const name = el.querySelector(".name"), words = name?.firstChild; if (!words?.matches?.(".words") || name.clientWidth === 0) return;
    const over_ = () => Math.max(words.scrollWidth, words.offsetWidth) > name.clientWidth + 1 || words.offsetHeight > name.clientHeight + 1, free_ = !/[\u0E00-\u0EFF\u1000-\u109F\u1780-\u17FF\u3040-\u9FFF]/.test(name.textContent);
    // Letters that go on without a gap may part anywhere; of the others a word is parted only where it would grow too small.
    let by = 1; name.style.setProperty("--named", by); name.classList.toggle("whole", free_);
    // One line is the finest, where it takes only a little off the letters.
    words.style.whiteSpace = free_ ? "nowrap" : "";
    while (by > .84 && over_()) name.style.setProperty("--named", by = Math.round((by - .04) * 100) / 100);
    if (!over_()) return;
    words.style.whiteSpace = ""; name.style.setProperty("--named", by = 1);
    while (by > .7 && over_()) name.style.setProperty("--named", by = Math.round((by - .05) * 100) / 100);
    if (free_ && over_() && !/[\uAC00-\uD7A3]/.test(name.textContent)) { name.classList.remove("whole"); name.style.setProperty("--named", by = 1); }
    while (by > .6 && over_()) name.style.setProperty("--named", by = Math.round((by - .05) * 100) / 100);
  }
  // Measured again when the letters have come: till then others stood in for them.
  document.fonts?.addEventListener?.("loadingdone", () => { for (const one of hand) if (!one.gone) { one.fits = ""; fit(one); } });
  /* What it costs now: some cards are free for a while. */
  function costOn({ el, card }) { const now = cost(card), was = face(card).cost, orb = el.querySelector(".orb b"); if (!orb || face(card).x) return; const text = String(now); if (orb.textContent !== text) orb.textContent = text; orb.parentNode.classList.toggle("freed", now < was); }
  function lift(one) {
    if (one && !one.here) return;
    if (up === one) return;
    up = one; draw();
    on.lift(up ? { index: hand.indexOf(up), card: up.card, el: up.el } : null);
  }
  /* The fan opens and shuts under the finger, so what it has come to is told by how far it went: from the card it began on, the way that is left to a side holds all the others there. */
  const slidTo = ({ x, y, x0, one }) => {
    if (rows) { const row = hand.filter((each) => each.here && !each.gone && each.back === y < rows.front); return row.reduce((best, each) => !best || Math.abs(each.x + rows.wide / 2 - x) < Math.abs(best.x + rows.wide / 2 - x) ? each : best, null); }
    const seen = hand.filter((each) => each.here && !each.gone), at = seen.indexOf(one), right = x > x0, others = right ? seen.length - 1 - at : at;
    const step = Math.max(12, Math.min(40, (right ? lay.left + lay.wide - 12 - x0 : x0 - lay.left - 12) / (others + .3)));
    return seen[Math.max(0, Math.min(seen.length - 1, at + Math.round((x - x0) / step)))];
  };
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
      // Who goes straight up at a slant, toward a foe at the side, holds the card they took; the fan is leafed through by going flat.
      if (Math.abs(dx) > 34 && -dy < Math.abs(dx) * .3) drag.flat = true;
      const one = drag.flat || -dy < Math.abs(dx) * .3 ? slidTo(drag) : drag.one; if (one && one !== up) lift(one);
      if (-dy > (drag.flat ? 46 : 24)) { drag.sliding = false; drag.moving = true; }
    }
    if (drag.moving) {
      const was = drag.armed;
      drag.armed = -dy > 70 && y < (lay.pc ? -10 : 0);
      if (was !== drag.armed) { on.arm(drag.armed, up?.card); shrink(drag); }
      if (drag.armed) { const next = on.aim(event.clientX, event.clientY, up.card); if (next !== over) { over = next; on.over(over); } } else if (over >= 0) { over = -1; on.over(-1); }
      draw();
    }
  });
  /* Over the foes a card grows small, so that they are seen; not all at once, and under the finger. */
  function shrink(it) {
    const from_ = it.size ?? .96, to = it.armed ? .5 : .96, began = performance.now();
    const next = (now) => { if (drag !== it || (it.armed ? .5 : .96) !== to) return; const p = Math.min(1, Math.max(0, (now - began) / 120)); it.size = from_ + (to - from_) * p * (2 - p); draw(); if (p < 1) requestAnimationFrame(next); };
    requestAnimationFrame(next);
  }
  function drop(event, kept) {
    if (!drag || drag.id !== event.pointerId) return;
    clearTimeout(drag.hold); on.look(null);
    const was = drag; drag = null;
    if (was.moving) {
      over = -1; on.over(-1);
      if (kept && was.armed && up) {
        const target = asks() ? -1 : on.aim(event.clientX, event.clientY, up.card);
        if (target !== null && play(target)) return;
      }
      if (was.armed) on.arm(false, up?.card);
      if (lay.pc || was.armed) lift(null); else draw();
      return;
    }
    held = up;
    if (was.long) { draw(); return; }
    // A second press on the lifted card plays it, where it needs no choosing.
    if (kept && was.was && !was.sliding && up) {
      const only = on.only();
      if (asks() || !aimed(up.card)) { play(-1); return; }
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
  root.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse" && !drag && lay.pc && held !== up) lift(null); });

  function play(target) {
    const one = up, index = hand.indexOf(one);
    if (index < 0) return false;
    if (asks()) { if (able(one)) return on.pick(index); one.el.classList.remove("no"); void one.el.offsetWidth; one.el.classList.add("no"); return false; }
    if (!able(one)) { one.el.classList.remove("no"); void one.el.offsetWidth; one.el.classList.add("no"); on.poor(one.card); draw(); return false; }
    return on.play(index, target);
  }

  /* It is another card from now on, at the same place. */
  function recast(one, card) {
    const el = cardOf(card, { oil: showOil, text: true }); el.className += [...one.el.classList].filter((name) => ["away", "narrow", "tucked", "back"].includes(name)).map((name) => ` ${name}`).join(""); el.style.cssText = one.el.style.cssText;
    if (has.might || has.dim || has.now) nowOn(el, card, has);
    one.el.replaceWith(el); Object.assign(one, { card, el }); keys(one); el.animate([{ filter: "brightness(2.6)" }, { filter: "brightness(1)" }], 420); return one;
  }
  const keys = (one) => one.el.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); if (up === one) { if (asks() || !aimed(one.card)) play(-1); else if (on.only() >= 0) play(on.only()); } else lift(one); } });
  return {
    lay(next) { lay = { ...lay, ...next }; rows = null; root.style.setProperty("--card", `${lay.card}px`); root.style.setProperty("--high", `${lay.high}px`); draw(); },
    oil(n, shown) { oil = n; showOil = shown; for (const one of hand) one.el.querySelector(".orb").hidden = !shown; draw(); },
    /** What the oil that is left still pays for; none of them moves. */
    left(n) { for (const one of hand) if (!one.gone) one.el.classList.toggle("poor", !able(one, n)); },
    /** What the one who plays them has gained or lost shows on every card. */
    strong(might, dim, now, key) { if (might === has.might && !dim === !has.dim && key === has.key) return; has = { might, dim, now, key }; for (const one of hand) if (!one.gone) { nowOn(one.el, one.card, has); one.fits = ""; fit(one); } },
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
    /** One leaves the hand by itself: burned away, or thrown to where x and y are. */
    lose(index, how, x = 0, y = 0) {
      const one = hand[index]; if (!one) return () => undefined;
      hand = hand.filter((each) => each !== one); one.gone = true; one.el.classList.add("going"); if (up === one) { up = null; on.lift(null); }
      return () => {
        const was = one.el.getBoundingClientRect(); draw();
        const home = one.el.style.transform || "none";
        one.el.classList.toggle("burning", how === "burn");
        one.el.animate(how === "burn" ? [{ transform: home, opacity: 1, filter: "brightness(1)" }, { transform: `${home} translateY(-24px)`, opacity: .9, filter: "brightness(2) sepia(.8)", offset: .4 }, { transform: `${home} translateY(-46px) scale(.8)`, opacity: 0, filter: "brightness(.2)" }] : [{ transform: home }, { transform: `translate(${x}px, ${y}px) scale(.2) rotate(30deg)`, opacity: .2 }], { duration: how === "burn" ? 380 : 260, easing: "ease-in", fill: "forwards" }).onfinish = () => one.el.remove();
        return was;
      };
    },
    /** A card flies from a place on the page to one by the hand, and is gone: it went into a pile. */
    fling(card, fromX, fromY, x, y) { const el = cardOf(card, { oil: showOil, tag: "span" }), h = root.getBoundingClientRect(); el.classList.add("going"); el.style.zIndex = 60; root.append(el); el.animate([{ transform: `translate(${fromX - h.left - lay.card / 2}px, ${fromY - h.top - lay.high / 2}px) scale(.2)`, opacity: 0 }, { transform: `translate(${lay.left + lay.wide / 2 - lay.card / 2}px, ${-lay.high * .9}px) scale(1)`, opacity: 1, offset: .45 }, { transform: `translate(${lay.left + lay.wide / 2 - lay.card / 2}px, ${-lay.high * .9}px) scale(1)`, opacity: 1, offset: .7 }, { transform: `translate(${x}px, ${y}px) scale(.2) rotate(20deg)`, opacity: .3 }], { duration: 640, easing: "ease-in-out", fill: "forwards" }).onfinish = () => el.remove(); },
    /** The hand is what it is: whatever was missed on the way is put right. */
    same(cards) {
      if (hand.length === cards.length && hand.every((one, i) => one.card === cards[i])) return;
      const old = [...hand];
      hand = cards.map((card) => { const at = old.findIndex((one) => one.card === card); if (at >= 0) return old.splice(at, 1)[0]; const like = old.findIndex((one) => `${one.card}+` === card); if (like >= 0) { const [one] = old.splice(like, 1); return recast(one, card); } const el = cardOf(card, { oil: showOil, text: true }), one = { card, el, here: true, gone: false, x: 0, y: 0, turn: 0 }; keys(one); root.append(el); return one; });
      for (const one of old) { one.gone = true; one.el.remove(); if (up === one) { up = null; on.lift(null); } }
      draw();
    },
    /** A card that is coming: it is in the hand, and seen once land() says so. */
    coming(card) {
      const el = cardOf(card, { oil: showOil, text: true });
      if (has.might || has.dim || has.now) nowOn(el, card, has);
      const one = { card, el, here: false, gone: false, x: 0, y: 0, turn: 0 };
      el.classList.add("away");
      keys(one);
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
    leave(kept = []) {
      const old = hand.filter((_, i) => !kept.includes(i)); hand = hand.filter((_, i) => kept.includes(i)); up = null; drag = null; on.lift(null);
      for (const one of old) { one.gone = true; one.el.classList.add("going"); }
      return (x, y) => { for (const { el } of old) el.animate([{ transform: el.style.transform }, { transform: `translate(${x}px, ${y}px) scale(.2) rotate(30deg)`, opacity: .2 }], { duration: 200, easing: "ease-in", fill: "forwards" }).onfinish = () => el.remove(); };
    },
    clear() { for (const one of hand) one.el.remove(); for (const el of root.querySelectorAll(".card")) el.remove(); hand = []; up = null; drag = null; },
    draw,
  };
}
void make;
