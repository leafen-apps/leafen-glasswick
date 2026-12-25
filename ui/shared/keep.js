// Shared by games, with nothing of this one in it: keeps what is being played on
// the server, move by move, and goes on without it when it can't be reached.
//
// A play is { ticket, …what it began with, moves: [], sent }. There is one in
// each slot. What the server has always wins; what couldn't be sent waits in
// the browser, those that ended before all others.
import { recall, remember, run as asked } from "../leafen.js";

/* An answer that never comes is one that failed: what was sent is sent again. */
const patience = 20;
/* What is kept here is shown after so many seconds, whether or not the server has answered; and it is tried again at least this often. */
const soon = 4, seldom = 20;
/** The day it is here, as "2026-12-21": the server's clock may be on another. */
export const today = (now = new Date()) => [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const run = (action, input) => { let late; return Promise.race([asked(action, { ...input, today: today() }), new Promise((_, no) => { late = setTimeout(() => no(new Error("No answer.")), patience * 1000); })]).finally(() => clearTimeout(late)); };

const name = "kept";

/** How many of the moves made here are lost where the server has this: none where it only went on from them. */
export function goneOf(here, there) {
  const parts = here.ticket === there.ticket ? here.moves.findIndex((move, at) => move !== there.moves[at]) : 0;
  return parts < 0 ? 0 : here.moves.length - parts;
}

/** The plays this one was begun in place of: how many moves of each the server had, and those it wasn't known to have. */
const knownOf = (play) => new Map((play?.instead ?? "").split(",").filter(Boolean).map((each) => each.split(":")).map(([ticket, sent, more]) => [ticket, { sent: Number(sent), more: more ? more.split("_") : [] }]));
/** Whether what the server has of one is no more than was known of it. */
const givesWay = (there, known) => { const past = known ? there.moves.slice(known.sent) : null; return !!past && past.every((move, at) => known.more[at] === move); };

/** In the slots named by `anew` a play may be begun in place of the one before: `instead` tells which those were and what of each was known here ("ticket:12:p1_e"), so that nothing begun or gone on with on another screen is lost by it. */
export function openKeeper({ slots, anew = [], fields, heard }) {
  const mine = { plays: Object.fromEntries(slots.map((slot) => [slot, null])), ended: [], tickets: [], standing: null, toTell: [] };
  let screen = "", busy = false, stopped = false, wait = 3, timer = 0, cut = false;
  const leave = () => void remember(name, { plays: mine.plays, ended: mine.ended, tickets: mine.tickets, standing: mine.standing, toTell: mine.toTell }).catch(() => undefined);
  const begun = (from) => from && { ...Object.fromEntries(fields.map((field) => [field, from[field]])), moves: from.moves ? from.moves.split(" ") : [], sent: from.moves ? from.moves.split(" ").length : 0 };

  function online(yes) { if (cut === !yes) return; cut = !yes; heard({ cut }); }

  /* Takes in how things stand on the server, and answers how many moves made here are lost by it. */
  function take(now, whole) {
    mine.standing = now;
    let lost = 0;
    if (!whole) return 0;
    for (const slot of slots) {
      const there = begun(now.plays[slot]), here = mine.plays[slot];
      if (!there) { if (here && here.sent > 0) { lost += here.moves.length - here.sent; mine.plays[slot] = null; } continue; }
      if (here && here.ticket === there.ticket && there.moves.every((move, at) => here.moves[at] === move)) { here.sent = there.moves.length; continue; }
      // One that ended here and wasn't sent yet is the same one, further on.
      const done = mine.ended.find((each) => each.slot === slot && each.ticket === there.ticket);
      if (done && there.moves.every((move, at) => done.moves[at] === move)) { done.sent = there.moves.length; mine.plays[slot] = here && here.ticket !== there.ticket ? here : null; continue; }
      // Begun here in place of that one, which the server hasn't heard of yet.
      if (here && here.sent === 0 && givesWay(there, knownOf(here).get(there.ticket))) continue;
      if (here) lost += goneOf(here, there);
      mine.plays[slot] = there;
    }
    return lost;
  }

  /* Asked for twice at once it is one: each opening makes the one before it an older screen. */
  let opening = null;
  const open = () => opening ??= reach().finally(() => { opening = null; });
  async function reach() {
    // What is being saved now is this screen's: it is answered first.
    for (let i = 0; busy && i < 100; i++) await new Promise((done) => setTimeout(done, 50));
    stopped = false;
    try {
      const now = await run("open", {});
      online(true); wait = 3;
      screen = now.screen;
      const { tickets, screen: _, changed, ...standing } = now;
      mine.tickets = tickets ?? [];
      const lost = take(standing, true);
      leave();
      heard({ standing, plays: mine.plays, lost, changed });
      send();
      return true;
    } catch { online(false); later(); return false; }
  }
  function later() { clearTimeout(timer); timer = setTimeout(() => { if (stopped) return; if (screen) send(); else open(); }, wait * 1000); wait = Math.min(seldom, wait * 2); }

  /* Whether the server is there, and this is still the screen that goes on. */
  async function look() {
    try { const { elsewhere, standing } = await run("look", { screen }); online(true); wait = 3; if (elsewhere) { stopped = true; heard({ elsewhere: true }); } else { mine.standing = standing; heard({ standing }); } return true; } catch { online(false); later(); return false; }
  }

  /* A new play needs a ticket: more come with what is saved, so that there are some in hand when the line is lost. */
  const inHand = 3, full = 5;

  async function send() {
    if (busy || stopped || !screen) return;
    clearTimeout(timer);
    const slot = slots.find((each) => mine.plays[each] && mine.plays[each].sent < mine.plays[each].moves.length);
    const one = mine.ended[0] ?? (slot && mine.plays[slot]);
    if (!one && mine.toTell.length === 0) { if (cut) void look(); return; }
    busy = true;
    try {
      if (mine.toTell.length > 0) { const told = [...mine.toTell]; await run("learned", { met: told.filter((each) => each !== "*"), all: told.includes("*") }); mine.toTell = mine.toTell.filter((each) => !told.includes(each)); }
      if (one) {
        const ended = one === mine.ended[0], into = ended ? one.slot : slot, from = one.sent, moves = one.moves.slice(from);
        const answer = await run("save", { ...Object.fromEntries(fields.map((field) => [field, one[field]])), screen, slot: into, from, moves, ...(one.instead ? { instead: one.instead } : {}), ...(mine.tickets.length < inHand ? { tickets: full - mine.tickets.length } : {}) });
        if (answer.tickets) mine.tickets.push(...answer.tickets);
        online(true); wait = 3;
        if (answer.kept) {
          one.sent = from + moves.length;
          if (answer.deeds) heard({ deeds: answer.deeds });
          if (ended) mine.ended.shift();
          // It ended on another screen already: what is played on here would never be kept.
          else if (answer.over) { mine.plays[slot] = null; mine.standing = answer.standing; leave(); busy = false; heard({ refused: "other", slot: into, lost: one.moves.length }); return void open(); }
          if (answer.standing) { take(answer.standing, false); heard({ standing: answer.standing, ended: one }); }
        } else if (answer.why === "elsewhere") { stopped = true; heard({ elsewhere: true }); } else {
          // It can't go on as it is here: the server's is what stays.
          if (ended) mine.ended.shift(); else mine.plays[slot] = null;
          leave(); busy = false;
          // Where the server has it otherwise, it was gone on with on another screen.
          heard({ refused: answer.climb ? "other" : answer.why, slot: into, lost: moves.length });
          return void open();
        }
      }
      leave(); busy = false;
      send();
    } catch { busy = false; online(false); later(); }
  }

  addEventListener("online", () => { wait = 3; if (screen) send(); else open(); });
  document.addEventListener("visibilitychange", async () => {
    if (document.hidden || !screen || stopped) return;
    if (await look()) void send();
  });

  return {
    async start() {
      const was = await recall(name).catch(() => undefined);
      if (was?.plays) Object.assign(mine, was);
      // Where there is something to go on from, it doesn't wait for a line that is slow or gone.
      const reached = await (mine.standing ? Promise.race([open(), new Promise((done) => setTimeout(() => done(false), soon * 1000))]) : open());
      if (!reached) online(false);
      if (!reached && mine.standing) heard({ standing: mine.standing, plays: mine.plays, lost: 0 });
      return reached || !!mine.standing;
    },
    /** Goes on here, where another screen had taken over. */
    again: () => open(),
    get plays() { return mine.plays; }, get cut() { return cut; }, get stopped() { return stopped; }, get tickets() { return mine.tickets; }, get standing() { return mine.standing; },
    begin(slot, play) { mine.tickets = mine.tickets.filter((each) => each.ticket !== play.ticket); let instead = "";
      if (anew.includes(slot)) {
        const was = mine.plays[slot] ?? mine.ended.findLast((each) => each.slot === slot), there = mine.standing?.plays?.[slot], known = knownOf(was);
        // What was heard of the server a while ago may be less than what is known of it here.
        const have = there && known.get(there.ticket), n = there ? begun(there).sent : 0; if (there && !(have && have.sent + have.more.length >= n)) known.set(there.ticket, { sent: n, more: [] });
        if (was) known.set(was.ticket, { sent: was.sent, more: was.moves.slice(was.sent) });
        instead = [...known].slice(-8).map(([ticket, { sent, more }]) => `${ticket}:${sent}:${more.join("_")}`).join(",");
      }
      mine.plays[slot] = { ...play, moves: [], sent: 0, ...(instead ? { instead } : {}) }; leave(); return mine.plays[slot]; },
    move(slot, move, over) {
      const one = mine.plays[slot]; one.moves.push(move);
      if (over) { mine.ended.push({ ...one, slot }); mine.plays[slot] = null; }
      leave(); send();
    },
    /** The moves the server hasn't yet. */
    unsent: (slot) => { const one = mine.plays[slot]; return one ? one.moves.slice(one.sent) : []; },
    /** Those that ended here, which the server hasn't heard of yet. */
    get ended() { return mine.ended; },
    /** Tries the server now, and not when it would be time again. */
    retry() { if (!cut || busy) return; wait = 3; clearTimeout(timer); if (screen) void send(); else void open(); },
    tell(what) { mine.toTell.push(...what); leave(); send(); },
    async ask(action, input) { const standing = await run(action, input); mine.standing = standing; if (action === "clear") { for (const slot of slots) mine.plays[slot] = null; mine.ended = []; } leave(); heard({ standing }); },
    /** Reads something of the person's that isn't kept here. */
    read: (action, input = {}) => run(action, input),
    refresh: async () => { try { const { standing } = await run("look", { screen }); mine.standing = standing; heard({ standing }); } catch { online(false); } },
  };
}
