// Shared by games, with nothing of this one in it: keeps what is being played on
// the server, move by move, and goes on without it when it can't be reached.
//
// A play is { ticket, …what it began with, moves: [], sent }. There is one in
// each slot. What the server has always wins; what couldn't be sent waits in
// the browser, those that ended before all others.
import { recall, remember, run as asked } from "../leafen.js";

/* An answer that never comes is one that failed: what was sent is sent again. */
const patience = 20;
const run = (action, input) => { let late; return Promise.race([asked(action, input), new Promise((_, no) => { late = setTimeout(() => no(new Error("No answer.")), patience * 1000); })]).finally(() => clearTimeout(late)); };

const name = "kept";

export function openKeeper({ slots, fields, heard }) {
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
      if (here) lost += here.ticket === there.ticket ? here.moves.length - here.moves.findIndex((move, at) => move !== there.moves[at]) : here.moves.length;
      mine.plays[slot] = there;
    }
    return lost;
  }

  async function open() {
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
  function later() { clearTimeout(timer); timer = setTimeout(() => { if (stopped) return; if (screen) send(); else open(); }, wait * 1000); wait = Math.min(60, wait * 2); }

  async function send() {
    if (busy || stopped || !screen) return;
    clearTimeout(timer);
    const slot = slots.find((each) => mine.plays[each] && mine.plays[each].sent < mine.plays[each].moves.length);
    const one = mine.ended[0] ?? (slot && mine.plays[slot]);
    if (!one && mine.toTell.length === 0) return;
    busy = true;
    try {
      if (mine.toTell.length > 0) { const told = [...mine.toTell]; await run("learned", { met: told.filter((each) => each !== "*"), all: told.includes("*") }); mine.toTell = mine.toTell.filter((each) => !told.includes(each)); }
      if (one) {
        const ended = one === mine.ended[0], into = ended ? one.slot : slot, from = one.sent, moves = one.moves.slice(from);
        const answer = await run("save", { ...Object.fromEntries(fields.map((field) => [field, one[field]])), screen, slot: into, from, moves });
        online(true); wait = 3;
        if (answer.kept) {
          one.sent = from + moves.length;
          if (ended) mine.ended.shift();
          if (answer.standing) { take(answer.standing, false); heard({ standing: answer.standing, ended: one }); }
        } else if (answer.why === "elsewhere") { stopped = true; heard({ elsewhere: true }); } else {
          // It can't go on as it is here: the server's is what stays.
          if (ended) mine.ended.shift(); else mine.plays[slot] = null;
          leave(); busy = false;
          heard({ refused: answer.why, slot: into, lost: moves.length });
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
    try { const { elsewhere, standing } = await run("look", { screen }); if (elsewhere) { stopped = true; heard({ elsewhere: true }); } else { mine.standing = standing; heard({ standing }); } } catch { online(false); later(); }
  });

  return {
    async start() {
      const was = await recall(name).catch(() => undefined);
      if (was?.plays) Object.assign(mine, was);
      const reached = await open();
      if (!reached && mine.standing) heard({ standing: mine.standing, plays: mine.plays, lost: 0 });
      return reached || !!mine.standing;
    },
    /** Goes on here, where another screen had taken over. */
    again: () => open(),
    get plays() { return mine.plays; }, get cut() { return cut; }, get stopped() { return stopped; }, get tickets() { return mine.tickets; }, get standing() { return mine.standing; },
    begin(slot, play) { mine.tickets = mine.tickets.filter((each) => each.ticket !== play.ticket); mine.plays[slot] = { ...play, moves: [], sent: 0 }; leave(); return mine.plays[slot]; },
    move(slot, move, over) {
      const one = mine.plays[slot]; one.moves.push(move);
      if (over) { mine.ended.push({ ...one, slot }); mine.plays[slot] = null; }
      leave(); send();
    },
    /** How many moves the server hasn't yet. */
    ahead: (slot) => { const one = mine.plays[slot]; return one ? one.moves.length - one.sent : 0; },
    tell(what) { mine.toTell.push(...what); leave(); send(); },
    async ask(action, input) { const standing = await run(action, input); mine.standing = standing; if (action === "clear") { for (const slot of slots) mine.plays[slot] = null; mine.ended = []; } leave(); heard({ standing }); },
    refresh: async () => { try { const { standing } = await run("look", { screen }); mine.standing = standing; heard({ standing }); } catch { online(false); } },
  };
}
