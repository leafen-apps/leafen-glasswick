// What plays where, and how often:  node --test tests/sounds.test.mjs
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { after, test } from "node:test";
import { tower } from "../ui/rules/rules.js";
import { openSound, pieceOf, stuffOf, voiceOf } from "../ui/sound.js";
import * as recorded from "../ui/sound/list.js";

const { EFFECTS, MUSIC = {} } = recorded;

const file = (name) => new URL(`../ui/${name}`, import.meta.url), code = readFileSync(file("sound.js"), "utf8"), app = readFileSync(file("app.js"), "utf8"), music = readFileSync(file("music.js"), "utf8");

test("every sound that is asked for is there, and what was not good enough isn't", () => {
  const asked = [...code.matchAll(/"((?:strike|ward|fire|blaze|glass|bell|foe|hurt|oil|gate|whoosh|shield)-[a-z]+|potion|coins|moths|wings|candles)"/g)].map((each) => each[1]);
  assert.ok(asked.length > 30);
  for (const name of [...asked, ...Object.values(voiceOf), ...Object.values(stuffOf).map((stuff) => `strike-${stuff}`)]) assert.ok(EFFECTS[name], name);
  assert.equal(asked.includes("candles"), false);
});
test("every foe has a voice", () => { for (const [name, is] of Object.entries(tower.foes)) if (!is.art) assert.ok(voiceOf[name] || new RegExp(`\\b${name}: `).test(code), name); });
test("every place has its music", () => {
  for (const name of ["title", "won", "lost", "rest", "shop", "event", "elite", "boss", "bosshalf", "last", ...[1, 2, 3, 4].flatMap((n) => [`act${n}`, `act${n}fight`])]) assert.ok(new RegExp(`\\b${name}: `).test(music), name);
  assert.ok(app.includes("sound.songs("));
  for (const [place, piece] of Object.entries(pieceOf)) { assert.ok(new RegExp(`\\b${place}: `).test(music), place); assert.ok(["tower", "battle", "boss"].includes(piece)); }
  for (const [name, is] of Object.entries(MUSIC)) { assert.ok(existsSync(file(`sound/${is.file}`)), name); assert.ok(is.to - is.from > 30, name); assert.ok(Object.values(pieceOf).includes(name), name); }
});

after(() => setTimeout(() => process.exit(), 100));

/* A browser's sound, that only writes down what is asked of it. */
function browser() {
  const files = [], played = [], clock = { now: 0 };
  const some = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const part = () => new Proxy({ connect: (to) => to, disconnect() {}, start() {}, stop() { if (typeof this.onended === "function") this.onended(); }, setPeriodicWave() {} }, { get: (is, key) => (is[key] ??= some()) });
  globalThis.document = { hidden: false, addEventListener() {} };
  globalThis.window = globalThis; globalThis.setInterval = () => 0;
  globalThis.Audio = class { set src(name) { files.push(name); } get src() { return ""; } constructor() { this.paused = true; this.at = 0; } play() { this.paused = false; return Promise.resolve(); } pause() { this.paused = true; } addEventListener(_, does) { does(); } removeAttribute() {} load() {} get currentTime() { return this.at; } set currentTime(at) { this.at = at; played.push([clock.now, at]); } };
  globalThis.AudioContext = class { state = "running"; sampleRate = 8000; destination = {}; get currentTime() { return clock.now; } resume() {} suspend() {} createBuffer(sides, long) { const data = new Float32Array(long); return { getChannelData: () => data, copyToChannel() {}, duration: long / 8000 }; } };
  for (const name of ["Gain", "DynamicsCompressor", "BiquadFilter", "Convolver", "BufferSource", "Oscillator", "StereoPanner", "Delay", "MediaElementSource", "PeriodicWave"]) AudioContext.prototype[`create${name}`] = part;
  return { files, played, clock };
}
test("nothing is fetched while the sound is off, and many blows at once are only a few sounds", () => {
  const is = browser(), sound = openSound();
  sound.music("boss"); sound.hit(2, "shellback"); assert.deepEqual(is.files, []);
  sound.set(true); assert.ok(is.files.some((name) => name.endsWith("effects.mp3")));
  const before = is.played.length; is.clock.now = 5; for (let i = 0; i < 30; i++) { sound.hit(i % 3, "gnawer"); sound.seat("r", 1); sound.glass(1); }
  assert.ok(is.played.length - before <= 3, `${is.played.length - before} at once`);
  is.clock.now = 6; const then = is.played.length; sound.hit(2, "gnawer"); assert.equal(is.played.length - then, 1);
  sound.songs(false); assert.equal(sound.playing, null); assert.equal(sound.on, true);
  sound.set(false); is.clock.now = 7; const off = is.played.length; sound.hit(2); assert.equal(is.played.length, off);
});
