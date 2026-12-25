import { openMusic } from "./music.js";
import { openSounds } from "./shared/sounds.js";
import * as recorded from "./sound/list.js";

const { EFFECTS, MUSIC = {} } = recorded;

/* The great sounds are recorded. The small ones, which have to come at once or rise with what is joined, are made
   here as they are needed. music.js has a tune for a place whose recorded piece is missing. Nothing is told by sound alone. It is on from the first press, and stays off for whoever turned it off. */
/* Whose voice each foe has, and what it is made of. */
const voices = {
  "foe-snarl": "gnawer mirejaw chainhound kennelhound roofbeast glassboar giltrat strongbox wickthief", "foe-shell": "shellback siltcrab hangsack sackling", "foe-shriek": "ragwing cagebird redstork elderowl middleowl youngowl windkite", "foe-wood": "briar chainloom", "foe-ghost": "snuffer veil nightveil smokechild mourner nightling darklamp longeye",
  "foe-stag": "antlered", "foe-swarm": "rustmoth moonmoth leechling nightbrood", "foe-eel": "coldeel coil", "foe-armour": "turnkey warden emptyknight lefthand righthand duskkeeper dawnkeeper starclock tallier inmate sootmonk", "foe-great": "nighteater greatcage houndmaster coldfurnace blindmoon firstdark stoker", "foe-queen": "glassqueen", "glass-shell": "frostmote fallenstar", "bell-small": "bellhusk",
}, made = { glass: "glassqueen glassboar frostmote fallenstar darklamp", stone: "shellback siltcrab turnkey warden emptyknight lefthand righthand greatcage coldfurnace blindmoon starclock strongbox bellhusk inmate chainloom dawnkeeper" };
/* Which recorded piece plays where. A place with none, or whose piece isn't there, has what is written in music.js. */
const pieces = {
  tower: "title act1 act2 act3 act4 rest shop event won lost", battle: "act1fight act2fight act3fight act4fight", boss: "elite boss bosshalf last",
};
const turned = (table) => Object.fromEntries(Object.entries(table).flatMap(([name, all]) => all.split(" ").map((look) => [look, name])));
export const voiceOf = turned(voices), stuffOf = turned(made), pieceOf = turned(pieces);

export function openSound() {
  const files = openSounds({ base: new URL("./sound/", import.meta.url).href, EFFECTS, MUSIC });
  let songs = true;
  let on = false, band = null, wished = null, audio = null, out, wet, bed, noise, beat = 0, tense = false, inFight = false, playing = 0;
  const vary = (n, by = .04) => n * (1 + (Math.random() - .5) * 2 * by);
  function wake() {
    if (audio) return;
    audio = files.context;
    const least = audio.createGain(); least.gain.value = .55; least.connect(files.out);
    out = audio.createGain(); out.connect(least);
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    // A great room of stone.
    const long = Math.floor(audio.sampleRate * 1.3), room = audio.createBuffer(2, long, audio.sampleRate);
    for (let side = 0; side < 2; side++) { const d = room.getChannelData(side); let low = 0; for (let i = 0; i < long; i++) { const t = i / long; low += ((Math.random() * 2 - 1) - low) * (.55 - .42 * t); d[i] = low * (1 - t) ** 3.2; } }
    wet = audio.createConvolver(); wet.buffer = room; const much = audio.createGain(); much.gain.value = .42; wet.connect(much).connect(least);
    bed = audio.createGain(); bed.gain.value = 0; bed.connect(least);
    const wind = audio.createBufferSource(); wind.buffer = noise; wind.loop = true; const low = audio.createBiquadFilter(); low.type = "lowpass"; low.frequency.value = 210; low.Q.value = 2;
    const slow = audio.createOscillator(), by = audio.createGain(); slow.frequency.value = .07; by.gain.value = 90; slow.connect(by).connect(low.frequency); slow.start();
    wind.connect(low).connect(bed); wind.start();
    band = openMusic(audio, out, wet);
  }
  const can = () => on && audio && audio.state === "running" && playing < 40;
  const shape = (gain, at, loud, rise, long) => { gain.gain.setValueAtTime(0.0001, at); gain.gain.linearRampToValueAtTime(loud, at + rise); gain.gain.exponentialRampToValueAtTime(.0001, at + rise + long); };
  const end = (one, at) => { playing++; one.onended = () => { playing--; }; one.stop(at); };
  function tone(from, to, long, loud, { type = "sine", after = 0, rise = .004, dry = 1, echo = .5 } = {}) {
    if (!can()) return;
    const t = audio.currentTime + after, one = audio.createOscillator(), gain = audio.createGain();
    one.type = type; one.frequency.setValueAtTime(from, t); if (to !== from) one.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + long);
    shape(gain, t, loud * dry, rise, long); one.connect(gain); gain.connect(out); if (echo) { const e = audio.createGain(); e.gain.value = echo; gain.connect(e).connect(wet); }
    one.start(t); end(one, t + rise + long + .05);
  }
  function hiss(from, to, long, loud, { type = "bandpass", q = 1, after = 0, rise = .002, echo = .4 } = {}) {
    if (!can()) return;
    const t = audio.currentTime + after, one = audio.createBufferSource(), pass = audio.createBiquadFilter(), gain = audio.createGain();
    one.buffer = noise; one.loop = true; pass.type = type; pass.Q.value = q; pass.frequency.setValueAtTime(from, t); pass.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + rise + long);
    shape(gain, t, loud, rise, long); one.connect(pass).connect(gain); gain.connect(out); if (echo) { const e = audio.createGain(); e.gain.value = echo; gain.connect(e).connect(wet); }
    one.start(t, Math.random()); end(one, t + rise + long + .05);
  }
  const notes = [146.8, 174.6, 220, 293.7, 349.2];
  const bell = (f, loud, after = 0, long = .9) => { tone(f, f, long, loud, { after }); tone(f * 2.76, f * 2.76, long * .5, loud * .35, { after }); tone(f * 5.4, f * 5.4, long * .2, loud * .15, { after }); };
  const pluck = (f, loud, after = 0) => { tone(f, f, .5, loud, { type: "triangle", after }); tone(f * 2, f * 2, .22, loud * .4, { type: "triangle", after }); hiss(f * 6, f * 3, .02, loud * .5, { after, echo: 0 }); };
  const tint = { r: (f, l, a) => { tone(f, f, .5, l * .7, { type: "sawtooth", after: a }); tone(f, f, .6, l, { after: a }); }, s: (f, l, a) => bell(f * 2, l * .7, a), a: pluck, p: (f, l, a) => bell(f * 2, l * .5, a, .5) };
  const foes = {
    ferryman: () => { tone(92, 61, .34, .16, { type: "sawtooth", rise: .08 }); hiss(520, 210, .4, .22, { after: .12, q: 2 }); },
    gnawer: () => { for (let i = 0; i < 3; i++) hiss(2100, 1400, .025, .22, { after: i * .05, q: 5 }); }, shellback: () => hiss(300, 130, .25, .35, { q: 2 }), ragwing: () => { for (let i = 0; i < 2; i++) hiss(700, 260, .09, .24, { after: i * .09 }); },
    mirejaw: () => tone(95, 55, .28, .32, { type: "sawtooth" }), briar: () => { for (let i = 0; i < 3; i++) hiss(3200, 900, .02, .24, { after: i * .04, q: 3 }); }, veil: () => hiss(900, 2200, .3, .14, { q: 6, rise: .1 }), antlered: () => { tone(98, 110, .4, .22, { type: "sawtooth", rise: .08 }); tone(147, 165, .4, .12, { rise: .08 }); }, coil: () => { for (let i = 0; i < 5; i++) hiss(4200, 3100, .02, .16, { after: i * .028, q: 8 }); },
  };
  const each = {
    draw: (i) => hiss(vary(2600 + i * 170), 1500, .05, .07, { q: .8, echo: .1 }), lift: () => hiss(3000, 2200, .02, .035, { echo: 0 }), arm: () => tone(170, 120, .05, .12),
    play: () => hiss(500, 2600, .15, .15, { rise: .03 }), swing: (big) => hiss(big ? 500 : 900, big ? 1700 : 2400, .09, .12, { rise: .02 }),
    hit: (g) => { hiss(vary([2500, 1600, 900][g]), 500, [.01, .02, .05][g], [.35, .5, .7][g]); tone(vary([180, 130, 92][g]), [120, 70, 38][g], [.07, .15, .30][g], [.35, .55, .85][g], { echo: [0, .4, .7][g] }); if (g === 2) { hiss(3800, 700, .45, .12, { after: .03 }); hiss(5200, 5000, .05, .14, { q: 14 }); } },
    block: (all) => { hiss(3300, 2600, .03, .25, { q: 9 }); tone(vary(415), 400, .16, .16, { type: "triangle" }); if (all) bell(880, .13); },
    guard: () => { tone(260, 392, .22, .15, { type: "triangle", rise: .02 }); hiss(1400, 2600, .14, .05); }, might: () => { tone(80, 160, .3, .3, { rise: .04 }); hiss(300, 1300, .22, .12); }, wound: () => hiss(2600, 700, .10, .22, { q: 2 }), dim: () => tone(300, 120, .32, .14, { type: "triangle" }),
    oil: () => { for (let i = 0; i < 3; i++) tone(420 + i * 110, 640 + i * 110, .05, .1, { after: i * .06 }); }, drink: () => { tone(330, 520, .08, .15); tone(400, 660, .08, .14, { after: .09 }); }, heal: () => { bell(523, .08); bell(659, .07, .08); },
    seat: (c, n) => { if (c === "k") { hiss(400, 160, .35, .16); return; } const count = Math.max(1, n); for (let i = 0; i < count; i++) tint[c](notes[i], i === count - 1 ? .19 : .07, i * .012); hiss(700, 2300, .12, .10); },
    snuff: () => hiss(2400, 320, .4, .14), shuffle: () => { for (let i = 0; i < 7; i++) hiss(vary(2500, .2), 1600, .025, .08, { after: i * .03 }); },
    blaze: (runs, long) => {
      const loud = [.1, .16, .26, .42, .62, .72][long];
      tone(70, 32, .25 + long * .14, loud); hiss(300, 1900 + long * 300, .25 + long * .18, loud * .55, { rise: .03 }); if (long >= 3) hiss(160, 90, .7 + long * .1, loud * .8, { type: "lowpass" });
      runs.forEach((run, i) => { for (let n = 0; n < Math.min(5, run.long); n++) tint[run.c]?.(notes[n] * (long >= 4 && n === 0 ? .5 : 1), loud * .45, i * .18 + n * .018); });
      if (bed) { bed.gain.setTargetAtTime(bedLoud() * .5, audio.currentTime, .05); bed.gain.setTargetAtTime(bedLoud(), audio.currentTime + 1.2, .5); }
      if (long >= 3) band?.duck();
    },
    star: () => tone(1500, 160, .46, .16, { rise: .05 }), fall: (boss) => { hiss(2200, 260, boss ? 1.5 : .7, .22); tone(boss ? 110 : 160, 40, boss ? 1.3 : .5, .3); },
    hurt: (heavy) => { hiss(heavy ? 800 : 1300, 300, .05, heavy ? .8 : .5); tone(heavy ? 85 : 120, 36, heavy ? .36 : .18, heavy ? .95 : .6); },
    foe: (look, what) => { if (what === "breath") { hiss(140, 1500, 1, .24, { rise: .9 }); return; } (foes[look] ?? (() => { tone(58, 46, .5, .4, { type: "sawtooth", rise: .1 }); }))(); },
    half: () => { tone(200, 30, .8, .4); hiss(1800, 100, .7, .25); tone(41, 38, 1.4, .6, { after: .8, type: "sawtooth" }); }, end: () => hiss(1700, 700, .16, .09), turn: () => bell(196, .07, 0, 1.1),
    won: () => [0, 2, 3].forEach((n, i) => bell(notes[n] * 2, .13, i * .11, 1.2)), lost: () => [3, 1, 0].forEach((n, i) => tone(notes[n], notes[n] * .94, .9, .16, { after: i * .3, type: "triangle" })),
    glass: (much = 1) => { for (let i = 0; i < 2 + much * 5; i++) bell(vary(2300 + i * 260, .12), .05 + much * .04, i * .018, .25); hiss(5200, 2600, .05 + much * .16, .10 + much * .16, { q: 2 }); },
    moths: () => { for (let i = 0; i < 7; i++) hiss(vary(1500, .2), 900, .03, .08, { after: i * .035, q: 3 }); },
    bell: (much = 1) => { bell(98, .10 + .22 * much, 0, 1 + much * 1.8); bell(147, .05 + .10 * much, .01, .8 + much); },
    coin: () => { for (let i = 0; i < 4; i++) bell(vary(1900, .08), .05, i * .06, .2); }, polish: () => { for (let i = 0; i < 3; i++) { hiss(4200, 3600, .03, .3, { after: i * .22, q: 10 }); bell(700, .1, i * .22, .4); } }, rest: () => { for (let i = 0; i < 8; i++) hiss(vary(1500, .4), 500, .02, .16, { after: i * .09 * Math.random() * 2 }); bell(392, .07, .1); },
    keep: () => { bell(587, .1); bell(880, .08, .1); }, card: () => { hiss(2400, 1400, .07, .12); pluck(293.7, .1, .03); }, step: () => { for (let i = 0; i < 3; i++) hiss(260, 120, .06, .25, { after: i * .16 }); }, press: () => tone(240, 170, .04, .1, { echo: .1 }),
  };
  /* A recorded one. The same never twice within a moment, and no more than three at a time: the small ones give way. */
  const last = {}, begun = [];
  function rec(name, loud = 1, { pitch = 1, side = 0, small = false } = {}) {
    if (!can()) return false;
    const t = audio.currentTime; while (begun.length > 0 && begun[0] < t - .12) begun.shift();
    if (t - (last[name] ?? -9) < .07 || begun.length >= (small ? 2 : 3)) return true;
    if (!files.play(name, { loud, pitch: vary(pitch, .05), side })) return false;
    last[name] = t; begun.push(t); return true;
  }
  const winged = new Set(["ragwing", "redstork", "elderowl", "middleowl", "youngowl", "windkite"]);
  /* With the recorded one first; what is made here comes with it, or stands in for it. */
  const own = { ...each };
  Object.assign(each, {
    dim: () => { rec("wind-ghost", .4, { small: true }); own.dim(); },
    hit: (g, look) => { const stuff = stuffOf[look]; rec(g === 2 ? "strike-heavy" : stuff ? `strike-${stuff}` : g === 1 ? "strike-flesh" : "strike-light", [.4, .6, .85][g], { pitch: stuff === "stone" ? 1.2 : 1 }); own.hit(g); },
    swing: (big) => { rec("whoosh-blade", big ? .55 : .35, { pitch: big ? .85 : 1.15, small: true }) || own.swing(big); },
    block: (all) => { rec(all ? (Math.random() < .4 ? "shield-clang" : "ward-hold") : "ward-break", all ? .6 : .5) || own.block(all); },
    guard: () => { rec("ward-raise", .5, { small: true }); own.guard(); },
    drink: () => { rec("potion", .55) || own.drink(); }, coin: () => { rec("coins", .5) || own.coin(); }, moths: () => { rec("moths", .5, { small: true }) || own.moths(); }, snuff: () => { rec("fire-out", .55, { small: true }) || own.snuff(); },
    oil: () => { rec("oil-pour", .3, { pitch: 1.5, small: true }); own.oil(); }, star: () => { rec("fire-whip", .5); own.star(); },
    seat: (c, n) => { if (c !== "k") rec("fire-catch", .28, { pitch: { r: .92, s: 1.2, a: 1.06, p: 1 }[c] ?? 1, small: true }); own.seat(c, n); },
    glass: (much = 1) => { rec(much >= 1 ? "glass-break" : "glass-shell", much >= 1 ? .55 : .35) || own.glass(much); },
    bell: (much = 1) => { rec(much >= .8 ? "bell-great" : "bell-small", much >= .8 ? .7 : .45); own.bell(much * .6); },
    // The longer the run, the greater the fire: its color is in the notes over it.
    blaze: (runs, long) => { const c = runs.find((run) => run.long === long)?.c; if (long >= 3) { rec(c === "s" ? "blaze-blue" : "blaze-great", long >= 4 ? 1 : .75); } else rec("blaze-small", .4 + long * .12); if (long >= 5) rec("fire-pour", .6); if (long >= 4) files.dip(1.1); own.blaze(runs, long); },
    fall: (boss) => { rec(boss ? "foe-fall" : "foe-burn", boss ? .9 : .4, { pitch: boss ? 1 : 1.6 }) || own.fall(boss); },
    hurt: (heavy) => { if (heavy) rec("hurt-low", .7); own.hurt(heavy); },
    foe: (look, what) => { if (what === "breath") { rec("foe-draw", .6) || own.foe(look, what); return; } const name = voiceOf[look]; if (winged.has(look)) rec("wings", .35, { small: true }); (name && rec(name, .5)) || own.foe(look, what); },
    half: () => { files.dip(2.2); rec("foe-great", .9, { pitch: .85 }); own.half(); }, gate: () => { rec("gate-tower", .6) || own.step(); },
  });
  const bedLoud = () => on ? .16 : 0;
  setInterval(() => {
    if (!can() || document.hidden) return;
    beat++;
    // The heart is quieter where there is music.
    const much = wished ? .65 : 1;
    if (inFight) { tone(52, 40, .22, (tense ? .30 : .13) * much, { echo: .3 }); if (tense) tone(50, 38, .2, .22 * much, { after: .2, echo: .3 }); }
    if (Math.random() < .10) tone(1100 + Math.random() * 500, 800, .05, .035, { echo: 2 });
  }, 1000);
  function tune() {
    const piece = songs && wished && MUSIC[pieceOf[wished]] ? pieceOf[wished] : null; files.music(piece);
    // The same piece, held down and darker, where it gets close: a low life, and the rooms between the fights.
    files.mood(piece === "tower" ? (["rest", "shop", "event"].includes(wished) ? .22 : 0) : tense ? .38 : 0);
    if (!on || !band) return; if (songs && wished && !piece) band.play(wished); else band.hush();
  }
  // (On top of what has getters: copied, they would say for ever what they said at first.)
  return Object.assign({
    get on() { return on; },
    set(yes) { on = yes; if (yes) { files.set(true); wake(); bed.gain.setTargetAtTime(bedLoud(), audio.currentTime, .4); tune(); } else if (audio) { bed.gain.value = 0; band.stop(); files.set(false); } },
    // The piece to play, or none; kept while the sound is off.
    music(name) { wished = name || null; tune(); },
    /** Whether there is music, where there is sound. */
    /** How loud all of it is, and the music in it: 0 to 1. */
    loud(all, music) { files.loud(all, music); },
    songs(yes) { songs = yes; tune(); }, get playing() { return songs ? wished : null; },
    mood(fight, low) { inFight = fight; tense = low; },
  }, Object.fromEntries(Object.entries(each).map(([name, does]) => [name, (...how) => { if (can()) does(...how); }])));
}
