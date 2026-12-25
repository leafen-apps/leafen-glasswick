// The music, played from what is written here; there are no files. One small
// tune runs through all of it, the lantern's: it is raised (a fifth up), it
// flickers (one step over), and it holds. The words below are notes: "d4:2" is
// a D two steps long, "_" a rest, "+" a chord, "|" only for the eye. In front of
// them may stand: "^12" higher by so many half steps, "*2" slower, "<" growing,
// ">" fading, "/1:0121" the chords broken up, step by step (* is all of it).
const title = {
  a: "d4:2 a4:3 bb4:1 a4:2 | g4:2 f4:2 e4:4 | d4:2 a4:3 c5:1 bb4:2 | a4:8 | d4:2 a4:3 bb4:1 a4:2 | d5:3 c5:1 a4:4 | bb4:2 a4:2 g4:2 e4:2 | d4:8",
  aBass: "d2:8 | g2:4 c3:4 | bb2:8 | a2:8 | d2:8 | f2:8 | g2:4 a2:4 | d2:8",
  aChords: "f3+a3+d4:8 | g3+bb3+d4:4 g3+c4+e4:4 | f3+bb3+d4:8 | e3+a3+d4:4 e3+a3+c#4:4 | f3+a3+d4:8 | f3+a3+c4:8 | g3+bb3+d4:4 g3+a3+c#4:4 | f3+a3+d4:8",
  aOver: "f5:8 | bb5:4 g5:4 | f5:4 d5:4 | e5:8 | f5:8 | a5:4 f5:4 | g5:2 d5:2 e5:2 c#5:2 | d5:8",
  b: "c5:3 a4:1 f5:4 | e5:3 d5:1 c5:4 | d5:3 c5:1 a4:4 | bb4:2 a4:2 g4:4 | d5:3 bb4:1 g5:4 | f5:2 e5:2 d5:4 | bb4:2 d5:2 c#5:4 | a4:8",
  bBass: "f2:8 | e2:8 | d2:8 | bb2:4 c3:4 | g2:8 | bb2:8 | g2:4 a2:4 | a2:8",
  bChords: "a3+c4+f4:8 | g3+c4+e4:8 | f3+a3+d4:8 | f3+bb3+d4:4 g3+c4+e4:4 | g3+bb3+d4:8 | f3+bb3+d4:8 | g3+bb3+d4:4 e3+a3+c#4:4 | e3+a3+d4:4 e3+a3+c#4:4",
  // The dark of the last fight: the flicker alone, climbing.
  n: "a4:3 bb4:1 a4:4 | bb4:3 c5:1 bb4:4 | c5:3 d5:1 c5:4 | d5:8 | eb5:3 d5:1 bb4:4 | a4:3 g4:1 f4:4 | eb4:4 g4:4 | a4:8",
  nBass: "d2:8 | eb2:8 | f2:8 | bb2:8 | eb2:8 | d2:8 | eb2:8 | a2:8",
  nChords: "f3+a3+d4:8 | g3+bb3+eb4:8 | f3+a3+c4:8 | f3+bb3+d4:8 | g3+bb3+eb4:8 | f3+a3+d4:8 | g3+bb3+eb4:8 | e3+a3+c#4:8",
};
const deep = {
  a: "g4:2 d5:3 eb5:1 | d5:6 | c5:2 bb4:1 a4:3 | bb4:3 g4:3 | eb4:2 bb4:3 c5:1 | a4:3 d4:3 | eb5:2 d5:1 c5:2 a4:1 | g4:6",
  aBass: "g2:6 | bb2:6 | f2:6 | eb2:6 | c3:6 | d3:6 | c3:3 d3:3 | g2:6",
  aChords: "g3+bb3+d4:6 | f3+bb3+d4:6 | f3+a3+c4:6 | g3+bb3+eb4:6 | g3+bb3+eb4:6 | f#3+a3+d4:6 | g3+c4+eb4:3 f#3+a3+d4:3 | g3+bb3+d4:6",
  aOver: "bb5:6 | f5:6 | a5:3 f5:3 | g5:6 | g5:3 eb5:3 | f#5:6 | g5:3 f#5:3 | g5:6",
  b: "c5:3 eb5:3 | d5:4 bb4:2 | bb4:3 g5:3 | f5:4 c5:2 | eb5:2 d5:1 c5:3 | bb4:2 a4:1 g4:3 | c5:3 a4:3 | f#4:3 a4:3",
  bBass: "c3:6 | g2:6 | eb2:6 | f2:6 | c3:6 | bb2:6 | a2:6 | d3:6",
  bChords: "g3+c4+eb4:6 | g3+bb3+d4:6 | g3+bb3+eb4:6 | a3+c4+f4:6 | g3+c4+eb4:6 | g3+bb3+d4:6 | g3+c4+eb4:6 | f#3+a3+d4:6",
};
const iron = {
  a: "d4:2 a4:3 bb4:1 a4:2 | g4:3 f4:1 eb4:4 | f4:2 c5:3 d5:1 c5:2 | bb4:3 a4:1 g4:4 | eb4:2 bb4:3 c5:1 bb4:2 | a4:3 g4:1 f4:4 | g4:2 f4:2 eb4:2 c4:2 | d4:8",
  aBass: "d2:8 | eb2:8 | f2:8 | g2:8 | eb2:8 | f2:8 | c2:8 | d2:8",
  aChords: "f3+a3+d4:8 | g3+bb3+eb4:8 | f3+a3+c4:8 | g3+bb3+d4:8 | g3+bb3+eb4:8 | f3+a3+d4:8 | g3+c4+eb4:8 | f3+a3+d4:8",
  aOver: "f5:8 | eb5:4 bb4:4 | a5:8 | g5:4 d5:4 | g5:8 | f5:4 d5:4 | eb5:4 g5:4 | a5:8",
  b: "a4:6 bb4:2 | g4:8 | c5:6 d5:2 | bb4:8 | f5:6 eb5:2 | d5:3 c5:1 bb4:4 | c5:4 g4:4 | a4:8",
  bBass: "d2:8 | eb2:8 | f2:8 | g2:8 | bb2:8 | g2:8 | c3:8 | d3:8",
  bChords: "f3+a3+d4:8 | g3+bb3+eb4:8 | a3+c4+f4:8 | g3+bb3+d4:8 | f3+bb3+d4:8 | g3+bb3+d4:8 | g3+c4+eb4:8 | f3+a3+d4:8",
};
const sky = {
  a: "a4:2 e5:3 f5:1 e5:4 | d5:4 c5:2 b4:4 | a4:2 e5:3 g5:1 e5:4 | d5:4 e5:6 | a4:2 e5:3 f5:1 e5:4 | a5:4 g5:2 e5:4 | f5:3 e5:1 d5:2 b4:4 | a4:10",
  aBass: "a2:10 | g2:10 | c3:10 | g2:4 e2:6 | f2:10 | c3:10 | d3:6 e3:4 | a2:10",
  aChords: "a3+c4+e4:10 | g3+b3+d4:10 | g3+c4+e4:10 | g3+b3+d4:4 g3+b3+e4:6 | a3+c4+f4:10 | g3+c4+e4:10 | a3+d4+f4:6 g3+b3+e4:4 | a3+c4+e4:10",
  aOver: "c6:10 | b5:6 g5:4 | g5:10 | b5:10 | a5:10 | c6:6 g5:4 | a5:6 g5:4 | e5:10",
  b: "c6:4 a5:2 e5:4 | b5:4 g5:2 d5:4 | a5:4 e5:2 c5:4 | g5:4 e5:2 b4:4 | f5:3 g5:1 a5:6 | g5:3 a5:1 b5:6 | c6:4 b5:2 a5:4 | e5:10",
  bBass: "f2:10 | g2:10 | a2:10 | e2:10 | f2:10 | g2:10 | a2:10 | e2:10",
  bChords: "a3+c4+f4:10 | g3+b3+d4:10 | a3+c4+e4:10 | g3+b3+e4:10 | a3+c4+f4:10 | b3+d4+g4:10 | c4+e4+a4:10 | a3+b3+e4:6 g3+b3+e4:4",
};
const dark = {
  // It never holds: the last note is missing, till the third time.
  a: "_:4 d4:2 a4:3 bb4:7 | _:4 g4:2 f4:2 | eb4:8 | _:2 d4:2 a4:3 c5:1 | bb4:8 | _:4 a4:4 | _:8",
  b: "_:8 | a4:3 bb4:1 g4:4 | _:8 | g4:3 a4:1 f4:4 | _:8 | f4:3 g4:1 eb4:4 | _:8 | d4:8",
  c: "_:4 d4:4 | a4:6 bb4:2 | a4:8 | _:8 | f4:2 c5:3 d5:1 c5:2 | bb4:4 g4:4 | eb4:4 c4:4 | d4:8",
  bass: "d2+a2:16 | eb2+bb2:16 | g2+d3:16 | d2+a2:16", bassC: "d2+a2:32 | f2+c3:8 | g2+d3:8 | c2+g2:8 | d2+a2:8", air: "a5:14 _:2 | g5:14 _:2 | bb5:14 _:2 | a5:14 _:2", airC: "f5:16 | d5:14 _:2 | a5:8 | g5:8 | g5:8 | a5:8",
};
const hunt = {
  a: "c5:4 g5:5 a5:1 g5:4 | f5:4 eb5:3 d5:7 | c5:4 g5:5 bb5:1 a5:4 | g5:14 | eb5:4 f5:3 g5:7 | f5:4 d5:3 bb4:7 | eb5:4 d5:3 c5:3 bb4:4 | c5:14",
  aBass: "c2:14 | bb2:14 | f2:14 | g2:14 | eb2:14 | bb2:14 | f2:7 g2:7 | c2:14",
  aChords: "g3+c4+eb4:14 | f3+bb3+d4:14 | a3+c4+f4:14 | g3+bb3+d4:14 | g3+bb3+eb4:14 | f3+bb3+d4:14 | a3+c4+eb4:7 g3+bb3+d4:7 | g3+c4+eb4:14",
  b: "c5:2 d5:2 eb5:3 g5:7 | f5:2 eb5:2 d5:3 bb4:7 | c5:2 d5:2 eb5:3 a5:7 | bb5:4 a5:3 g5:7 | eb5:2 f5:2 g5:3 c6:7 | bb5:2 a5:2 g5:3 f5:7 | g5:2 f5:2 eb5:3 d5:7 | c5:14",
  bBass: "c2:14 | bb2:14 | f2:14 | g2:14 | c2:14 | bb2:14 | g2:14 | c2:14",
  bChords: "g3+c4+eb4:14 | f3+bb3+d4:14 | a3+c4+f4:14 | g3+bb3+d4:14 | g3+c4+eb4:14 | f3+bb3+d4:14 | g3+bb3+d4:14 | g3+c4+eb4:14",
};
const face = {
  a: "a4:2 e5:3 f5:1 e5:2 | d5:3 c5:1 bb4:4 | a4:2 e5:3 g5:1 f5:2 | e5:8 | a5:3 g5:1 f5:4 | g5:3 f5:1 e5:4 | f5:2 e5:2 d5:2 bb4:2 | a4:8",
  aBass: "a2:8 | bb2:8 | f2:8 | a2:8 | f2:8 | c3:8 | bb2:8 | a2:8",
  aChords: "a3+c4+e4:8 | bb3+d4+f4:8 | a3+c4+f4:8 | a3+c4+e4:8 | a3+c4+f4:8 | g3+c4+e4:8 | bb3+d4+f4:8 | a3+c4+e4:8",
  b: "d5:3 e5:1 f5:4 | d5:6 bb4:2 | e5:3 f5:1 g5:4 | f5:6 c5:2 | d5:3 f5:1 bb5:4 | a5:4 g5:2 e5:2 | f5:2 d5:2 bb4:4 | e5:8",
  bBass: "d2:8 | g2:8 | c3:8 | f2:8 | bb2:8 | a2:8 | bb2:8 | a2:8",
  bChords: "a3+d4+f4:8 | g3+bb3+d4:8 | g3+c4+e4:8 | a3+c4+f4:8 | bb3+d4+f4:8 | a3+c4+e4:8 | bb3+d4+f4:8 | a3+c4+e4:8",
  c: "a4:2 e5:3 f5:1 e5:2 | bb4:2 f5:3 g5:1 f5:2 | c5:2 g5:3 a5:1 g5:2 | d5:2 a5:3 bb5:1 a5:2 | g5:2 f5:2 d5:2 bb4:2 | c5:2 d5:2 e5:2 g5:2 | f5:4 bb4:4 | a4:8",
  cBass: "a2:8 | bb2:8 | c3:8 | d3:8 | g2:8 | c3:8 | bb2:8 | a2:8",
  cChords: "a3+c4+e4:8 | bb3+d4+f4:8 | c4+e4+g4:8 | a3+d4+f4:8 | g3+bb3+d4:8 | g3+c4+e4:8 | bb3+d4+f4:8 | a3+c4+e4:8",
};
const fire = {
  a: "f4:2 c5:3 d5:1 | c5:6 | bb4:2 a4:1 g4:3 | a4:4 f4:2 | d4:2 a4:3 bb4:1 | a4:3 g4:3 | bb4:2 a4:1 g4:2 e4:1 | f4:6",
  aBass: "f2:6 | a2:6 | c3:6 | d3:6 | bb2:6 | a2:3 c3:3 | c3:6 | f2:6",
  aChords: "a3+c4+f4:6 | a3+c4+f4:6 | g3+bb3+e4:6 | f3+a3+d4:6 | f3+bb3+d4:6 | f3+a3+c4:3 g3+c4+e4:3 | g3+bb3+e4:6 | f3+a3+c4:6",
  aOver: "a5:6 | f5:6 | e5:6 | f5:6 | f5:6 | c5:3 e5:3 | g5:3 e5:3 | f5:6",
  b: "d5:4 c5:1 bb4:1 | c5:4 a4:2 | bb4:4 a4:1 g4:1 | a4:6 | d5:3 f5:3 | e5:1 d5:1 c5:4 | bb4:2 g4:2 e4:2 | g4:6",
  bBass: "bb2:6 | a2:6 | g2:6 | d3:6 | bb2:6 | a2:6 | c3:6 | c3:6",
  bChords: "f3+bb3+d4:6 | f3+a3+c4:6 | g3+bb3+d4:6 | f3+a3+d4:6 | f3+bb3+d4:6 | f3+a3+c4:6 | g3+bb3+e4:6 | g3+c4+e4:6",
};
const wares = {
  a: "g4:4 d5:2 | e5:2 d5:4 | c5:2 bb4:2 a4:2 | bb4:4 g4:2 | a4:2 bb4:2 c5:2 | d5:4 a4:2 | bb4:2 g4:2 e4:2 | a4:6 | "
    + "g4:4 d5:2 | e5:2 d5:4 | f5:2 e5:2 d5:2 | c5:4 a4:2 | bb4:2 c5:2 d5:2 | a4:4 f4:2 | g4:2 a4:2 f4:2 | g4:6",
  aBass: "g2:6 | g2:6 | f2:6 | g2:6 | f2:6 | d3:6 | c3:6 | d3:6 | g2:6 | c3:6 | bb2:6 | f2:6 | g2:6 | d3:6 | f2:6 | g2:6",
  aChords: "g3+bb3+d4:6 | g3+bb3+e4:6 | a3+c4+f4:6 | g3+bb3+d4:6 | a3+c4+f4:6 | f3+a3+d4:6 | g3+bb3+e4:6 | f3+a3+d4:6 | "
    + "g3+bb3+d4:6 | g3+c4+e4:6 | f3+bb3+d4:6 | f3+a3+c4:6 | g3+bb3+d4:6 | f3+a3+d4:6 | a3+c4+f4:6 | g3+bb3+d4:6",
  b: "d5:4 c5:2 | bb4:4 f4:2 | g4:2 a4:2 bb4:2 | c5:6 | e5:4 d5:2 | c5:4 a4:2 | bb4:2 a4:2 g4:2 | a4:6 | "
    + "d5:4 c5:2 | bb4:4 g4:2 | c5:2 bb4:2 a4:2 | g4:4 e4:2 | f4:2 g4:2 a4:2 | bb4:2 c5:2 d5:2 | e5:4 c5:2 | a4:6",
  bBass: "bb2:6 | d3:6 | g2:6 | f2:6 | c3:6 | f2:6 | g2:6 | d3:6 | bb2:6 | g2:6 | f2:6 | c3:6 | d3:6 | g2:6 | c3:6 | d3:6",
  bChords: "f3+bb3+d4:6 | f3+bb3+d4:6 | g3+bb3+d4:6 | a3+c4+f4:6 | g3+c4+e4:6 | a3+c4+f4:6 | g3+bb3+d4:6 | f3+a3+d4:6 | "
    + "f3+bb3+d4:6 | g3+bb3+d4:6 | a3+c4+f4:6 | g3+c4+e4:6 | f3+a3+d4:6 | g3+bb3+d4:6 | g3+c4+e4:6 | f3+a3+d4:6",
};
const odd = {
  a: "e4:2 b4:3 c5:1 b4:2 | a4:3 g4:1 f4:4 | e4:2 b4:3 d5:1 c5:2 | b4:8 | c5:3 d5:1 e5:4 | d5:3 c5:1 a4:4 | g4:2 a4:2 f4:4 | e4:8",
  aBass: "e2:8 | f2:8 | a2:8 | e2:8 | a2:8 | d3:8 | f2:8 | e2:8",
  aChords: "g3+b3+e4:8 | a3+c4+f4:8 | a3+c4+e4:8 | g3+b3+e4:8 | a3+c4+e4:8 | a3+d4+f4:8 | a3+c4+f4:8 | g3+b3+e4:8",
  b: "b4:3 c5:1 b4:4 | _:8 | f5:3 e5:1 c5:4 | _:8 | d5:3 e5:1 d5:4 | b4:8 | c5:2 a4:2 f4:4 | b4:8",
  bBack: "_:8 | a5:3 g5:1 f5:4 | _:8 | f5:3 e5:1 d5:4 | _:8 | g5:3 a5:1 g5:4 | _:8 | e5:8",
  bBass: "e2:8 | f2:8 | f2:8 | d2:8 | g2:8 | e2:8 | f2:8 | e2:8",
  bChords: "g3+b3+e4:8 | a3+c4+f4:8 | a3+c4+f4:8 | a3+d4+f4:8 | g3+b3+d4:8 | g3+b3+e4:8 | a3+c4+f4:8 | g3+b3+e4:8",
};
// A piece: how long a step is, how many are in a bar, how loud it is, who plays
// (instrument, loudness, left or right), and its parts in order. A part is so
// many bars, what each one plays and how strong it is; a short line goes round till the part is
// over. Of a list, the first is played the first time round, then the next.
const pieces = {
  title: { step: .44, bar: 8, loud: 1, calm: true,
    band: { sing: ["felt", 1, -.1], high: ["glass", .5, .3], bow: ["bow", .31, 0], air: ["organ", .3, -.2], arp: ["felt", .34, .25], over: ["viol", .32, .2], toll: ["bell", .3, -.3] }, form: [
    [4, { bow: "d2+a2:16 | d2+bb2:8 | d2+a2:8", high: ["d5:2 a5:3 bb5:1 a5:2 | _:8 | f5:2 e5:2 d5:4 | _:8", "_:8 | d5:2 a5:3 bb5:1 a5:2 | _:8 | f5:2 e5:2 d5:4"], toll: "d3:32" }, .75],
    [8, { sing: title.a, bow: title.aBass, arp: "/2:0121 " + title.aChords, air: ["", "< " + title.aChords] }, .85],
    [8, { sing: [title.b, ""], over: ["", title.b], bow: title.bBass, arp: "/1:01210121 " + title.bChords, air: title.bChords, high: ["", "/4:.2 ^12 " + title.bChords] }, .95],
    [8, { sing: title.a, high: ["^12 " + title.a, ""], over: title.aOver, bow: title.aBass, air: title.aChords, arp: "/1:01210121 " + title.aChords, toll: "d3:32" }],
    [4, { bow: "g2+d3:8 | d2+a2:8 | bb2+f3:4 a2+e3:4 | d2+a2:8", air: "> g3+bb3+d4:8 | f3+a3+d4:8 | f3+bb3+d4:4 e3+a3+c#4:4 | f3+a3+d4:8", sing: "bb4:3 a4:1 g4:4 | a4:3 g4:1 f4:4 | d4:4 e4:4 | d4:8" }, .75],
  ] },
  act1: { step: .42, bar: 6, loud: 1.1, calm: true,
    band: { sing: ["felt", .95, -.15], low: ["viol", .5, .1], bow: ["bow", .34, 0], air: ["organ", .3, .2], arp: ["pluck", .26, .3], drip: ["drop", .5, -.5], over: ["glass", .32, .4] }, form: [
    [4, { bow: "g2+d3:12 | eb2+bb2:6 | d2+a2:6", drip: "_:4 d6:5 g5:9 bb5:6", low: "g3:2 d4:3 eb4:1 | d4:6 | bb3:6 | a3:6" }, .75],
    [8, { sing: deep.a, bow: deep.aBass, drip: "_:5 d6:13 _:4 g5:8 _:6", air: ["", deep.aChords] }, .85],
    [8, { low: deep.a, arp: "/1:012101 " + deep.aChords, bow: deep.aBass, over: ["", deep.aOver], air: "> " + deep.aChords }, .9],
    [8, { sing: deep.b, low: ["", "^-12 " + deep.b], bow: deep.bBass, air: deep.bChords, drip: "_:10 a5:8 _:3 d6:9 _:6" }, .9],
    [8, { sing: [deep.a, "^12 " + deep.a], over: deep.aOver, arp: "/1:0.2.1. " + deep.aChords, bow: deep.aBass, air: deep.aChords }],
    [4, { bow: "g2+d3:6 | f2+c3:6 | eb2+bb2:6 | d2+a2:6", sing: "bb4:6 | a4:4 f4:2 | g4:6 | f#4:6", arp: "> /1:012101 g3+bb3+d4:6 | f3+a3+c4:6 | g3+bb3+eb4:6 | f#3+a3+d4:6" }, .75],
  ] },
  act1fight: { step: .205, bar: 6, loud: .94,
    band: { sing: ["viol", .5, .1], felt: ["felt", .75, -.15], run: ["pluck", .5, -.3], arp: ["pluck", .32, .35], chug: ["chug", .5, 0], bow: ["bow", .25, 0], air: ["organ", .26, .2], drum: ["drum", .7, 0], over: ["glass", .3, .4] }, form: [
    [8, { run: "/1:0.0100 g2:24 | eb2:12 | d3:12", drum: "d2:3 a2:2 a2:1", felt: ["_:24 g4:2 d5:3 eb5:1 | d5:6 | _:6 | f#4:6", "g4:2 d5:3 eb5:1 | d5:6 | _:24 | a4:6 | f#4:6"], bow: "< g2+d3:24 | eb2+bb2:12 | d2+a2:12" }, .7],
    [16, { run: "/1:0.0100 *2 " + deep.aBass, felt: "*2 " + deep.a, drum: "d2:3 a2:2 a2:1", air: "< *2 " + deep.aChords, chug: "/3:0. *2 " + deep.aBass }, .8],
    [16, { sing: "*2 " + deep.b, chug: "/1:0.0010 *2 " + deep.bBass, arp: "/1:012101 *2 " + deep.bChords, drum: "d2:3 a2:2 a2:1 | d2:2 a2:1 a2:3", bow: "*2 " + deep.bBass }, .92],
    [16, { sing: "*2 " + deep.a, over: "*2 " + deep.aOver, chug: "/1:0.0010 *2 " + deep.aBass, run: "/1:0.0100 *2 " + deep.aBass, arp: ["", "/1:210121 *2 " + deep.aChords], air: "*2 " + deep.aChords, drum: "d2:2 a2:1 d2:2 a2:1 | d2:3 a2:1 a2:1 a2:1" }, 1.05],
    [8, { chug: "/1:0..0.. g2:24 | f2:12 | d2:12", drum: "d2:6", felt: "bb4:6 a4:6 g4:12 | a4:6 c5:6 | a4:6 f#4:6", arp: "> /1:012101 g3+bb3+d4:24 | f3+a3+c4:12 | f#3+a3+d4:12" }, .65],
  ] },
  act2: { step: .43, bar: 8, loud: 1, calm: true,
    band: { sing: ["felt", .9, -.1], low: ["viol", .5, .15], bow: ["bow", .34, 0], air: ["organ", .28, .2], hit: ["iron", .24, .45], toll: ["bell", .32, -.35], arp: ["pluck", .3, -.3], over: ["organ", .24, -.2] }, form: [
    [2, { bow: "d2+a2:16", hit: "_:6 a4:1 d5:9", toll: "d3:16" }, .8],
    [8, { sing: iron.a, bow: iron.aBass, hit: "_:14 a4:1 d5:17", toll: "d3:32 | bb2:32" }, .9],
    [8, { low: iron.b, bow: iron.bBass, arp: "/1:0.1.2.1. " + iron.bChords, hit: ["_:7 d5:25", "_:7 d5:9 _:6 a4:1 d5:9"], air: ["", iron.bChords] }, .95],
    [8, { sing: [iron.a, "^12 " + iron.a], low: ["^-12 " + iron.a, ""], over: iron.aOver, bow: iron.aBass, air: iron.aChords, arp: "/2:0121 " + iron.aChords, toll: "d3:32 | bb2:32", hit: "_:30 a4:1 d5:1" }, 1.05],
    [4, { bow: "g2+d3:8 | eb2+bb2:8 | c2+g2:8 | d2+a2:8", sing: "bb4:8 | g4:3 a4:1 g4:4 | eb4:8 | d4:8", hit: "_:14 a4:1 d5:17", air: "> g3+bb3+d4:8 | g3+bb3+eb4:8 | g3+c4+eb4:8 | a3+d4:8" }, .75],
  ] },
  act2fight: { step: .235, bar: 8, loud: .84,
    band: { sing: ["viol", .5, .1], felt: ["felt", .75, -.1], chug: ["chug", .6, 0], run: ["pluck", .42, -.3], arp: ["pluck", .3, .35], bow: ["bow", .25, 0], air: ["organ", .28, .2], hit: ["iron", .3, .4], drum: ["drum", .8, 0], toll: ["bell", .3, -.3] }, form: [
    [4, { chug: "d2:1 d2:1 _:1 d2:1 eb2:1 d2:1 _:1 c2:1", drum: "d2:3 d2:3 a2:2", hit: "_:6 a4:1 d5:1", toll: "d3:32", felt: ["", "_:16 | d4:2 a4:3 bb4:1 a4:2 | g4:3 f4:1 eb4:4"] }, .7],
    [8, { felt: iron.a, chug: "/1:00.010.0 " + iron.aBass, drum: "d2:3 d2:3 a2:2", hit: "_:14 a4:1 d5:1", bow: "< " + iron.aBass }, .8],
    [8, { sing: iron.a, felt: "^12 " + iron.a, chug: "/1:00.010.0 " + iron.aBass, arp: "/1:01210121 " + iron.aChords, drum: "d2:3 d2:3 a2:1 a2:1", hit: "_:6 d5:2", air: iron.aChords }, .95],
    [8, { sing: iron.b, run: "/1:0.100.10 " + iron.bBass, air: iron.bChords, drum: "d2:4 a2:4", bow: iron.bBass, hit: "_:7 d5:9", arp: ["", "/2:.1.2 ^12 " + iron.bChords] }, .9],
    [8, { sing: iron.aOver, felt: iron.a, air: iron.aChords, chug: "/1:00100100 " + iron.aBass, arp: "/1:01210121 " + iron.aChords, drum: "d2:2 a2:1 d2:3 a2:1 a2:1", hit: "a4:3 d5:3 a4:2", toll: "d3:32" }, 1.08],
    [4, { chug: "/1:00...0.. g2:8 | eb2:8 | c2:8 | d2:8", drum: "d2:6 a2:2", hit: "_:6 a4:1 d5:1", sing: "d5:8 | bb4:8 | g4:3 f4:1 eb4:4 | d4:8", bow: "g2+d3:8 | eb2+bb2:8 | c2+g2:8 | d2+a2:8" }, .7],
  ] },
  act3: { step: .35, bar: 10, loud: 1.2, calm: true,
    band: { sing: ["glass", .8, -.15], felt: ["felt", .6, .1], thin: ["viol", .35, .2], bow: ["bow", .26, 0], air: ["organ", .28, -.2], arp: ["pluck", .22, .35], toll: ["bell", .16, -.4] }, form: [
    [2, { air: "e4+b4:10 | e4+a4:10", bow: "a2+e3:20", toll: "a4:20" }, .8],
    [8, { sing: sky.a, air: sky.aChords, bow: ["", sky.aBass], toll: "a4:40" }, .9],
    [8, { sing: [sky.b, ""], felt: ["", sky.b], thin: "> " + sky.bChords.replace(/\S+\+(\S+:)/g, "$1"), bow: sky.bBass, arp: "/2:01210 " + sky.bChords }],
    [8, { felt: [sky.a, ""], thin: ["", sky.a], sing: sky.aOver, bow: sky.aBass, air: sky.aChords, arp: "/2:02120 ^12 " + sky.aChords, toll: "a4:40" }],
    [3, { air: "> a3+c4+f4:10 | g3+b3+d4:10 | a3+c4+e4:10", bow: "f2+c3:10 | g2+d3:10 | a2+e3:10", sing: "a5:4 c6:6 | b5:4 g5:6 | a5:10" }, .75],
  ] },
  act3fight: { step: .2, bar: 10, loud: .95,
    band: { sing: ["viol", .42, .1], glass: ["glass", .6, -.2], chug: ["chug", .46, 0], run: ["pluck", .42, -.35], arp: ["pluck", .3, .35], bow: ["bow", .22, 0], air: ["organ", .26, -.2], drum: ["drum", .6, 0], toll: ["bell", .16, -.4] }, form: [
    [4, { run: "/1:0.10.10.1. a2:20 | f2:10 | e2:10", arp: "< /1:0.12.10.2. ^12 a3+c4+e4:20 | a3+c4+f4:10 | g3+b3+e4:10", drum: "d2:3 a2:3 a2:2 a2:2", toll: "a4:40", glass: ["", "_:20 a4:2 e5:3 f5:1 e5:4 | _:10"] }, .7],
    [8, { glass: sky.a, run: "/1:0.10.10.1. " + sky.aBass, drum: "d2:3 a2:3 a2:2 a2:2", bow: "< " + sky.aBass, arp: "/1:..2..1..2. " + sky.aChords }, .8],
    [8, { sing: sky.b, chug: "/1:0..0..0.0. " + sky.bBass, arp: "/1:0121012101 " + sky.bChords, air: sky.bChords, drum: "d2:3 d2:3 a2:2 a2:2" }, .95],
    [8, { sing: sky.a, glass: sky.aOver, chug: "/1:0.00.00.0. " + sky.aBass, run: "/1:0.10.10.1. " + sky.aBass, arp: "/1:0121012101 ^12 " + sky.aChords, air: sky.aChords, drum: "d2:3 d2:3 a2:2 a2:1 a2:1", toll: "a4:40" }, 1.08],
    [8, { glass: ["^12 " + sky.a, sky.b], sing: ["", sky.bChords.replace(/\S+\+(\S+:)/g, "$1")], bow: [sky.aBass, sky.bBass], run: ["/1:0..1...... " + sky.aBass, "/1:0..1...... " + sky.bBass], drum: "d2:10", air: ["> " + sky.aChords, "> " + sky.bChords] }, .7],
  ] },
  act4: { step: .5, bar: 8, loud: 1.1, calm: true,
    band: { sing: ["glass", .95, -.1], felt: ["felt", .9, .1], bow: ["bow", .37, 0], air: ["organ", .12, .25], toll: ["bell", .22, -.3], low: ["viol", .32, .1] }, form: [
    [8, { bow: dark.bass, sing: dark.a, air: ["", dark.air], toll: "d3:64" }, .85],
    [8, { bow: dark.bass, felt: [dark.b, ""], sing: ["", "^12 " + dark.b], air: dark.air }, .9],
    [8, { bow: dark.bassC, felt: dark.c, low: ["", dark.c], air: dark.airC, toll: "d3:64" }],
  ] },
  act4fight: { step: .27, bar: 8, loud: .94,
    band: { sing: ["viol", .4, .1], glass: ["glass", .6, -.2], felt: ["felt", .7, .1], chug: ["chug", .55, 0], bow: ["bow", .31, 0], air: ["organ", .22, .25], drum: ["drum", .8, 0], toll: ["bell", .3, -.3], run: ["pluck", .4, -.3] }, form: [
    [8, { bow: dark.bass, drum: "d2:1 a2:7", glass: dark.a, chug: "/1:0....... d2:16 | eb2:16 | g2:16 | d2:16", toll: "d3:64" }, .7],
    [8, { bow: dark.bass, drum: "d2:1 a2:3 d2:1 a2:3", chug: "/1:0..0..0. d2:16 | eb2:16 | g2:16 | d2:16", felt: dark.b, glass: ["", "_:4 ^12 " + dark.b.replace(/ \S+$/, " d4:4")], air: dark.air }, .8],
    [8, { bow: dark.bassC, sing: dark.c, chug: "< /1:00.00.00 d2:32 | f2:8 | g2:8 | c2:8 | d2:8", drum: "d2:3 a2:1 d2:3 a2:1", run: "/1:0.1.0.1. d3:32 | f3:8 | g3:8 | c3:8 | d3:8", air: dark.airC }, .95],
    [8, { bow: iron.aBass, sing: iron.a, glass: "^12 " + iron.a, chug: "/1:00100100 " + iron.aBass, drum: "d2:3 a2:3 d2:1 a2:1", air: iron.aChords, toll: "d3:32 | bb2:32" }, 1.08],
    [4, { bow: "g2+d3:8 | eb2+bb2:8 | d2+a2:16", drum: "d2:1 a2:7", glass: "bb4:3 a4:1 g4:4 | _:8 | d4:2 a4:3 bb4:3 | _:8", air: "> d5:16 a5:16" }, .7],
  ] },
  elite: { step: .185, bar: 7, loud: .72,
    band: { sing: ["viol", .46, .1], felt: ["felt", .7, -.1], chug: ["chug", .6, 0], run: ["pluck", .44, -.3], arp: ["pluck", .32, .35], bow: ["bow", .22, 0], air: ["organ", .26, .2], drum: ["drum", .8, 0], hit: ["iron", .18, .4], glass: ["glass", .36, .3] }, form: [
    [8, { chug: "/1:0.0.00. c2:28 | bb2:14 | g2:14", drum: "d2:2 a2:2 d2:3", run: "< /1:0.1.01. c3:28 | bb2:14 | g2:14", felt: ["", "_:28 c4:4 g4:5 a4:1 g4:4 | d4:14"] }, .7],
    [16, { felt: hunt.a, chug: "/1:0.0.00. " + hunt.aBass, drum: "d2:2 a2:2 d2:2 a2:1", bow: "< " + hunt.aBass, arp: "/1:0.1.2.. " + hunt.aChords }, .85],
    [16, { sing: hunt.b, run: "/1:0.1.01. " + hunt.bBass, chug: "/1:0...0.. " + hunt.bBass, arp: "/1:0121012 " + hunt.bChords, drum: "d2:2 a2:2 a2:3", air: hunt.bChords }, .95],
    [16, { sing: hunt.a, felt: "^-12 " + hunt.a, glass: "/7:1 ^12 " + hunt.aChords, chug: "/1:0.0.000 " + hunt.aBass, arp: "/1:0121012 " + hunt.aChords, drum: "d2:2 a2:1 a2:1 d2:2 a2:1", hit: "_:11 d5:3", air: hunt.aChords }, 1.08],
    [8, { chug: "/1:0...... c2:14 | bb2:14 | f2:14 | g2:14", bow: "c3+g3:14 | bb2+f3:14 | f2+c3:14 | g2+d3:14", glass: "c5:4 g5:5 a5:1 g5:4 | f5:4 eb5:3 d5:7 | c5:4 a5:10 | g5:7 d5:7", drum: "d2:4 a2:3" }, .75],
  ] },
  boss: { step: .27, bar: 8, loud: .8,
    band: { sing: ["viol", .46, .1], low: ["viol", .4, -.1], felt: ["felt", .7, -.15], chug: ["chug", .62, 0], bow: ["bow", .31, 0], air: ["organ", .34, .15], drum: ["drum", .9, 0], toll: ["bell", .45, -.3], arp: ["pluck", .3, .35], hit: ["iron", .2, .4] }, form: [
    [4, { toll: "a2:16", bow: "a2+e3:32", drum: "d2:3 d2:3 a2:2", chug: "< a2:3 a2:3 bb2:2", low: ["", "_:16 | a3:2 e4:3 f4:1 e4:2 | d4:3 c4:1 bb3:4"] }, .75],
    [8, { low: "^-12 " + face.a, felt: face.a, chug: "/1:0..0..0. " + face.aBass, bow: face.aBass, drum: "d2:3 d2:3 a2:2", toll: "a2:32 | f2:32" }, .9],
    [8, { sing: face.b, air: face.bChords, chug: "/1:0.00.00. " + face.bBass, arp: "/1:01210121 " + face.bChords, drum: "d2:3 a2:1 d2:2 a2:2", bow: "< " + face.bBass }, .95],
    [8, { sing: face.a, felt: "^12 " + face.a, air: face.aChords, chug: "/1:0.00.000 " + face.aBass, bow: face.aBass, drum: "d2:3 d2:3 a2:1 a2:1", toll: "a2:32 | f2:32", hit: "_:6 d5:2", arp: ["", "/2:0121 " + face.aChords] }, 1.08],
    [8, { air: "^12 " + face.bChords, bow: face.bBass, felt: face.b, drum: "d2:8", chug: "/1:0....... " + face.bBass, toll: "_:32 a2:32", arp: ["", "/2:.1.2 " + face.bChords] }, .75],
  ] },
  bosshalf: { step: .205, bar: 8, loud: .8,
    band: { sing: ["viol", .5, .12], low: ["viol", .34, -.15], felt: ["felt", .7, -.15], chug: ["chug", .62, 0], bow: ["bow", .25, 0], air: ["organ", .32, .15], drum: ["drum", .9, 0], toll: ["bell", .4, -.3], arp: ["pluck", .34, .35], hit: ["iron", .24, .4] }, form: [
    [4, { chug: "a2:1 a2:1 _:1 a2:1 a2:1 _:1 bb2:1 g2:1", drum: "d2:3 d2:3 a2:1 a2:1", toll: "a2:32", sing: "< a4:16 | bb4:16", hit: "_:6 a4:1 d5:1" }, .75],
    [8, { sing: face.a, low: "^-12 " + face.a, chug: "/1:00.00.00 " + face.aBass, arp: "/1:01210121 " + face.aChords, drum: "d2:3 d2:3 a2:1 a2:1", bow: face.aBass }, .92],
    [8, { sing: face.c, chug: "/1:00100100 " + face.cBass, air: "< " + face.cChords, drum: "d2:2 a2:1 d2:2 a2:1 a2:2", hit: "_:6 d5:2", arp: ["", "/1:0.1.2.1. ^12 " + face.cChords], felt: face.c }],
    [8, { felt: face.b, low: face.bChords.replace(/(\S+)\+\S+\+\S+:/g, "$1:"), chug: "/1:0..0..0. " + face.bBass, arp: "/1:21012101 " + face.bChords, drum: "d2:3 a2:3 a2:2", toll: "a2:64", bow: face.bBass }, .8],
    [8, { sing: face.b, felt: "^-12 " + face.b, chug: "/1:00.00.00 " + face.bBass, air: "< " + face.bChords, arp: "/1:21012101 " + face.bChords, drum: "d2:2 a2:1 d2:2 a2:1 a2:1 a2:1" }, .95],
    [8, { sing: face.c, low: "^-12 " + face.c, chug: "/1:00100100 " + face.cBass, air: face.cChords, arp: "/1:01210121 ^12 " + face.cChords, drum: "d2:2 a2:1 d2:2 a2:1 d2:1 a2:1", hit: "_:3 a4:3 d5:2", toll: "a2:32" }, 1.1],
    [4, { chug: "a2:3 a2:3 bb2:2", drum: "d2:8", bow: "a2+e3:32", felt: "_:4 e5:3 f5:1 | e5:8 | d5:3 c5:1 bb4:4 | a4:8", toll: "a2:32" }, .75],
  ] },
  last: { step: .225, bar: 8, loud: .72,
    band: { sing: ["viol", .5, .12], glass: ["glass", .6, .3], felt: ["felt", .75, -.15], chug: ["chug", .6, 0], bow: ["bow", .29, 0], air: ["organ", .32, .15], drum: ["drum", .9, 0], toll: ["bell", .42, -.3], arp: ["pluck", .34, .35], low: ["viol", .34, -.15] }, form: [
    [4, { bow: "d2+a2:16 | eb2+bb2:8 | d2+a2:8", toll: "d3:32", drum: "d2:1 a2:7", glass: "_:4 d5:2 a5:2 | bb5:8 | _:8 | _:8", chug: "< /1:0..0.... d2:16 | eb2:8 | d2:8" }, .7],
    [8, { sing: title.n, chug: "/1:00.00.00 " + title.nBass, drum: "d2:3 d2:3 a2:2", bow: title.nBass, air: "< " + title.nChords }, .88],
    [8, { felt: title.a, low: "^-12 " + title.a, chug: "/1:0..0..0. " + title.aBass, arp: "/1:01210121 " + title.aChords, drum: "d2:3 a2:3 a2:2", toll: "d3:64", bow: title.aBass }, .85],
    [8, { sing: title.b, air: title.bChords, arp: "/1:01210121 ^12 " + title.bChords, chug: "/1:0.00.00. " + title.bBass, drum: "d2:3 a2:1 d2:2 a2:2", bow: title.bBass, felt: ["", title.b] }, .95],
    [8, { sing: title.n, low: "^-12 " + title.n, chug: "/1:00100100 " + title.nBass, arp: "/1:21012101 " + title.nChords, air: title.nChords, drum: "d2:2 a2:1 d2:2 a2:1 a2:1 a2:1", toll: "d3:64" }],
    [8, { sing: "^12 " + title.a, felt: title.a, low: "^-12 " + title.aOver, air: title.aChords, chug: "/1:00100100 " + title.aBass, arp: "/1:01210121 " + title.aChords, drum: "d2:3 d2:3 a2:1 a2:1", bow: title.aBass, toll: "d3:32" }, 1.12],
    [4, { glass: ["^12 d4:2 a4:3 bb4:1 a4:2 | _:8 | g4:2 f4:2 e4:4 | d4:8", "^12 d4:2 a4:3 bb4:1 a4:2 | _:8 | f4:2 g4:2 e4:4 | a4:8"], bow: "> d2+a2:16 | g2+d3:4 a2+e3:4 | d2+a2:8", drum: "d2:1 a2:7" }, .75],
  ] },
  rest: { step: .4, bar: 6, loud: 1, calm: true,
    band: { sing: ["felt", 1, -.1], arp: ["pluck", .34, .3], bow: ["bow", .26, 0], air: ["organ", .3, .15], over: ["viol", .32, .2], high: ["glass", .32, -.3] }, form: [
    [8, { sing: fire.a, arp: "/1:0121.1 " + fire.aChords, bow: ["", fire.aBass] }, .85],
    [8, { sing: fire.a, arp: "/1:012101 " + fire.aChords, bow: fire.aBass, over: fire.aOver, air: ["", fire.aChords] }, .95],
    [8, { sing: [fire.b, ""], over: ["", fire.b], arp: ["/1:0.1.2. " + fire.bChords, "/1:012101 " + fire.bChords], bow: fire.bBass, air: fire.bChords, high: ["", "/6:2 ^12 " + fire.bChords] }],
    [8, { high: "^12 " + fire.a, sing: "/3:01 " + fire.aChords, bow: fire.aBass, air: fire.aChords, over: ["", fire.a] }, .95],
    [4, { sing: "d4:2 a4:3 bb4:1 | a4:6 | g4:3 e4:3 | f4:6", bow: "bb2+f3:6 | a2+f3:6 | c3+g3:6 | f2+c3:6", arp: "> /1:012101 f3+bb3+d4:6 | f3+a3+c4:6 | g3+bb3+e4:6 | f3+a3+c4:6" }, .75],
  ] },
  shop: { step: .275, bar: 6, loud: 1, calm: true,
    band: { sing: ["pluck", 1, -.1], bass: ["pluck", .7, 0], pah: ["pluck", .22, .3], low: ["viol", .5, .15], air: ["organ", .22, -.2], felt: ["felt", .7, -.15], high: ["glass", .3, .35], drum: ["drum", .28, 0] }, form: [
    [4, { bass: "g2:6 | g2:6 | c3:6 | d3:6", pah: "/2:.** g3+bb3+d4:12 | g3+c4+e4:6 | f3+a3+d4:6" }, .8],
    [16, { sing: wares.a, bass: wares.aBass, pah: "/2:.** " + wares.aChords, air: ["", "> " + wares.aChords] }, .95],
    [16, { low: wares.b, bass: wares.bBass, pah: "/1:.0121. " + wares.bChords, high: ["", "/6:2 ^12 " + wares.bChords], drum: "d2:4 a2:2" }],
    [16, { felt: wares.a, high: ["^12 " + wares.a, ""], low: ["", wares.aChords.replace(/\S+\+(\S+:)/g, "$1")], bass: wares.aBass, pah: ["/2:.** " + wares.aChords, "/1:.0121. " + wares.aChords], air: wares.aChords, drum: "d2:4 a2:2" }],
    [4, { bass: "eb3:6 | d3:6 | c3:6 | d3:6", pah: "/2:.** g3+bb3+eb4:6 | f3+bb3+d4:6 | g3+c4+e4:6 | f3+a3+d4:6", sing: "bb4:4 g4:2 | f4:6 | g4:2 e4:2 c4:2 | d4:6" }, .8],
  ] },
  event: { step: .43, bar: 8, loud: 1.15, calm: true,
    band: { sing: ["glass", .75, -.15], felt: ["felt", .75, .15], bow: ["bow", .31, 0], air: ["organ", .34, .1], toll: ["bell", .28, -.35], arp: ["pluck", .24, .35], low: ["viol", .38, .1] }, form: [
    [2, { air: "< e3+b3:8 | f3+c4:8", bow: "e2+b2:8 | f2+c3:8", toll: "e3:16" }, .8],
    [8, { felt: [odd.a, ""], low: ["", odd.a], air: odd.aChords, bow: odd.aBass, sing: ["", "/4:.2 ^12 " + odd.aChords] }, .95],
    [8, { sing: odd.b, felt: odd.bBack, bow: odd.bBass, arp: "/2:0.1. " + odd.bChords, air: ["", "> " + odd.bChords] }, .9],
    [8, { sing: "^12 " + odd.a, low: "^-12 " + odd.a, air: odd.aChords, bow: odd.aBass, arp: "/1:0.2.1.2. " + odd.aChords, toll: "e3:64" }],
  ] },
  won: { step: .3, bar: 8, loud: 1, once: true,
    band: { sing: ["felt", 1, -.1], high: ["glass", .5, .3], bow: ["bow", .31, 0], air: ["organ", .34, .1], arp: ["pluck", .34, .3], over: ["viol", .26, .15] }, form: [
    [4, { sing: "d4:2 a4:3 b4:1 a4:2 | d5:3 e5:1 f#5:4 | g5:2 f#5:2 e5:2 c#5:2 | d5:8", high: "_:16 | ^12 b4:4 a4:4 | d5:2 a5:3 b5:1 a5:2", bow: "d2+a2:8 | b2+f#3:8 | g2+d3:4 a2+e3:4 | d2+a2:8", over: "_:8 | b4:4 d5:4 | b4:4 a4:4 | f#4:8",
      air: "< f#3+a3+d4:8 | f#3+b3+d4:8 | g3+b3+d4:4 g3+a3+c#4:4 | f#3+a3+d4:8", arp: "/1:01210121 f#3+a3+d4:8 | f#3+b3+d4:8 | g3+b3+d4:4 g3+a3+c#4:4 | f#3+a3+d4:8" }],
  ] },
  lost: { step: .36, bar: 8, loud: 1, once: true,
    band: { sing: ["felt", 1, -.1], high: ["glass", .4, .3], bow: ["bow", .34, 0], air: ["organ", .3, .1], toll: ["bell", .4, -.3] }, form: [
    [3, { sing: "d4:2 a4:3 bb4:1 g4:2 | f4:3 e4:1 c#4:4 | d4:8", bow: "d2+a2:6 g2+d3:2 | bb2+f3:4 a2+e3:4 | d2+a2:8", air: "> f3+a3+d4:6 g3+bb3+d4:2 | f3+bb3+d4:4 e3+a3+c#4:4 | f3+a3+d4:8", toll: "d3:24", high: "_:18 d5:2 a5:4" }],
  ] },
};

// The words into notes: when, how long, which keys (69 is the A of 440), how loud.
const scale = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const keyOf = (word) => { const [, name, bent, high] = word.match(/^([a-g])([b#]?)(\d)$/); return 12 + high * 12 + scale[name] + (bent === "b" ? -1 : bent === "#" ? 1 : 0); };
const known = new Map();
function read(line) {
  if (known.has(line)) return known.get(line);
  let up = 0, slow = 1, swell = 0, broken = null, at = 0; const notes = [];
  for (const word of line.split(/\s+/)) {
    if (!word || word === "|") continue;
    if (word[0] === "^") { up = +word.slice(1); continue; }
    if (word[0] === "*") { slow = +word.slice(1); continue; }
    if (word === "<" || word === ">") { swell = word === "<" ? 1 : -1; continue; }
    if (word[0] === "/") { const [step, way] = word.slice(1).split(":"); broken = { step: +step, way }; continue; }
    const [name, count] = word.split(":"), long = count * slow;
    if (name !== "_") {
      const keys = name.split("+").map((each) => keyOf(each) + up);
      if (!broken) notes.push({ at, long, keys });
      else for (let i = 0; i * broken.step < long; i++) {
        // A long chord goes round the figure from its own start.
        const which = broken.way[i % broken.way.length];
        if (which === "*") notes.push({ at: at + i * broken.step, long: broken.step, keys });
        else if (which !== ".") notes.push({ at: at + i * broken.step, long: broken.step, keys: [keys[which % keys.length] + 12 * Math.floor(which / keys.length)] });
      }
    }
    at += long;
  }
  const all = { notes, long: at, swell }; known.set(line, all); return all;
}
// All the notes of one part, in order.
function partOf(piece, n, round) {
  const [bars, lines, level = 1] = piece.form[n], whole = bars * piece.bar, notes = [];
  for (const [who, lineOr] of Object.entries(lines)) {
    const line = Array.isArray(lineOr) ? lineOr[round % lineOr.length] : lineOr; if (!line) continue;
    const { notes: own, long, swell } = read(line);
    for (let from = 0; from < whole; from += long) for (const note of own) {
      const at = from + note.at; if (at >= whole) break;
      const far = at / whole, beat = at % piece.bar === 0 ? 1.12 : at % 2 === 0 ? 1 : .88;
      notes.push({ at, long: Math.min(note.long, whole - at), keys: note.keys, who, loud: level * beat * (swell > 0 ? .35 + .65 * far : swell < 0 ? 1 - .7 * far : 1) });
    }
  }
  return { whole, notes: notes.sort((a, b) => a.at - b.at) };
}

// Struck and plucked things are worked out once, every fourth key, and played
// faster or slower for the keys between. Each: [how high, how loud, how long].
const struck = {
  glass: { long: 2.6, rise: .002, of: [[1, 1, 1.5], [2.71, .2, .5], [5.15, .06, .16]] },
  bell: { long: 4.5, rise: .003, of: [[.5, .3, 3], [1, .8, 2.6], [1.19, .3, 1.6], [1.5, .22, 1.2], [2, .4, 1.1], [2.74, .16, .6], [3.76, .08, .3]] },
  iron: { long: 1.6, rise: .001, of: [[1, .5, .7], [1.47, .5, .5], [2.09, .4, .42], [2.56, .3, .3], [3.39, .22, .2], [4.6, .12, .1]], dust: .25 },
};
const LOUD = .075, RATE = 22050, hertz = (key) => 440 * 2 ** ((key - 69) / 12);
function strike(name, key) {
  let real = hertz(key), seed = key * 7919 + 1; const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
  const make = (long) => new Float32Array(Math.floor(long * RATE));
  let data;
  if (name === "pluck") {
    // A string: a handful of noise that runs round and round and wears off.
    const round = Math.round(RATE / real - .5), wire = new Float32Array(round); real = RATE / (round + .5); data = make(2.2);
    let soft = 0, mean = 0; for (let i = 0; i < round; i++) wire[i] = chance();
    // Twice around with a soft finger, so that its end meets its start.
    for (let i = 0; i < round * 4; i++) { soft += (wire[i % round] - soft) * .45; if (i >= round) wire[i % round] = soft; }
    for (const each of wire) mean += each / round; for (let i = 0; i < round; i++) wire[i] -= mean;
    const worn = Math.min(.9995, .001 ** (1 / (real * (real < 200 ? 2.2 : 1.5))));
    for (let i = 0, p = 0; i < data.length; i++) { const next = (p + 1) % round; data[i] = wire[p]; wire[p] = worn * (wire[p] + wire[next]) / 2; p = next; }
  } else if (name === "drum") {
    data = make(.6); let turn = 0, skin = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / RATE; turn += real * (1 + .7 * Math.exp(-t / .022)) / RATE; skin += (chance() - skin) * .12;
      data[i] = Math.sin(turn * 2 * Math.PI) * Math.exp(-t / .11) + .4 * Math.sin(turn * 3.18 * Math.PI) * Math.exp(-t / .05) + skin * .9 * Math.exp(-t / .018);
    }
  } else if (name === "drop") {
    data = make(.5); let turn = 0; for (let i = 0; i < data.length; i++) { const t = i / RATE; turn += real * (1 - .35 * Math.exp(-t / .014)) / RATE; data[i] = Math.sin(turn * 2 * Math.PI) * Math.exp(-t / .07); }
  } else {
    let { long, of, dust = 0, rise } = struck[name] ?? {};
    // The felt piano: a soft hammer, high parts that go first, a little thud.
    if (name === "felt") { long = 3.4; rise = .006; dust = .10; of = []; const wide = (220 / real) ** .45; for (let n = 1; n < 12 && real * n < 5200; n++) of.push([n * Math.sqrt(1 + .0004 * n * n), Math.abs(Math.sin(n * .42)) / n ** 1.35, 1.15 * wide / (1 + .4 * (n - 1))]); }
    data = make(long);
    for (const [high, loud, lasts] of of) {
      const w = 2 * Math.PI * real * high / RATE; if (w > 2.9) continue;
      const r = Math.exp(-1 / (lasts * RATE)), k = 2 * r * Math.cos(w), rr = r * r; let one = loud * Math.sin(w), two = 0;
      for (let i = 0; i < data.length; i++) { data[i] += two; const next = k * one - rr * two; two = one; one = next; }
    }
    if (dust) { let soft = 0; for (let i = 0; i < 1500; i++) { soft += (chance() - soft) * (name === "iron" ? .8 : .12); data[i] += soft * dust * 3 * Math.exp(-i / 260); } }
  }
  const up = (struck[name]?.rise ?? { felt: .006, pluck: .003 }[name] ?? .002) * RATE, down = .08 * RATE; let most = 0;
  for (let i = 0; i < data.length; i++) { data[i] *= Math.min(1, i / up, (data.length - i) / down); most = Math.max(most, Math.abs(data[i])); }
  for (let i = 0; i < data.length; i++) data[i] /= most;
  return { data, real };
}

export function openMusic(audio, out, wet) {
  const MOST = 24, AHEAD = .2, FADE = 1.2, voices = new Set(), made = new Map(), left = {};
  let now = null, going = [], timer = 0, todo = [];
  const all = audio.createGain(), under = audio.createBiquadFilter(), room = audio.createGain(); all.gain.value = LOUD; room.gain.value = .8;
  under.type = "highpass"; under.frequency.value = 58; under.Q.value = .6; all.connect(under); under.connect(out); under.connect(room).connect(wet);
  // A far wall, for the long tails.
  const far = audio.createDelay(1), back = audio.createGain(), dull = audio.createBiquadFilter(), some = audio.createGain();
  far.delayTime.value = .41; back.gain.value = .38; dull.type = "lowpass"; dull.frequency.value = 1500; some.gain.value = .26;
  under.connect(some).connect(far).connect(dull).connect(out); dull.connect(back).connect(far); dull.connect(room);
  const breath = audio.createBuffer(1, RATE * 2, RATE), air = breath.getChannelData(0); for (let i = 0; i < air.length; i++) air[i] = Math.random() * 2 - 1;
  const pipe = audio.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .42, .3, .1, .08, .05, 0, .03]));

  function voice(t, end, sources, gain, extra = []) {
    // Too many at once: the one nearest its end makes room.
    if (voices.size >= MOST) { let first = null; for (const each of voices) if (each.t < audio.currentTime - .12 && (!first || each.end < first.end)) first = each; if (first) quiet(first, .03); }
    const one = { t, end, sources, gain }; voices.add(one);
    sources[0].onended = () => { voices.delete(one); gain.disconnect(); for (const each of [...sources, ...extra]) each.disconnect(); };
    return one;
  }
  function quiet(one, long = .04) {
    voices.delete(one); const t = audio.currentTime;
    one.gain.gain.cancelScheduledValues(t); one.gain.gain.setTargetAtTime(0, t, long / 4);
    for (const each of one.sources) try { each.stop(t + long * 2); } catch { /* it has ended */ }
  }
  const cut = new Set(["felt", "glass", "bell", "iron", "pluck", "drum", "drop"]), rootOf = (name, key) => name === "drum" ? key : Math.round(key / 4) * 4, idOf = (name, key) => name + rootOf(name, key);
  function sample(name, key) {
    const root = rootOf(name, key), id = idOf(name, key);
    if (!made.has(id)) { const { data, real } = strike(name, root), buffer = audio.createBuffer(1, data.length, RATE); buffer.copyToChannel(data, 0); made.set(id, { buffer, real }); }
    return made.get(id);
  }
  const hit = (name, much, lasts, soften) => (to, key, t, long, loud) => {
    const { buffer, real } = sample(name, key), one = audio.createBufferSource(), gain = audio.createGain(), rate = hertz(key) / real;
    one.buffer = buffer; one.playbackRate.value = rate; gain.gain.value = loud * much * (soften ? Math.min(1, (330 / hertz(key)) ** soften) : 1);
    const end = Math.min(t + buffer.duration / rate, t + long + lasts);
    // A note rings on after its time, then a hand is laid on it.
    gain.gain.setValueAtTime(gain.gain.value, t); gain.gain.setTargetAtTime(0, Math.max(t + .02, end - .5), .1);
    one.connect(gain).connect(to); one.start(t); one.stop(end); voice(t, end, [one], gain);
  };
  const strings = (much, rise, fall, bright, apart, falls) => (to, key, t, long, loud, sway) => {
    const f = hertz(key), pass = audio.createBiquadFilter(), gain = audio.createGain(), end = t + Math.max(long, rise), stop = end + fall;
    pass.type = "lowpass"; pass.Q.value = .5; const top = Math.min(3200, bright + f * 2.2);
    if (falls) { pass.frequency.setValueAtTime(top * 1.5, t); pass.frequency.setTargetAtTime(top * .4, t, .06); } else pass.frequency.value = top;
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(loud * much, t + rise);
    if (falls) gain.gain.setTargetAtTime(0, t + rise, falls); else gain.gain.setTargetAtTime(0, end, fall / 6);
    const two = [-apart, apart].map((cents) => {
      const one = audio.createOscillator(); one.type = "sawtooth"; one.frequency.value = f; one.detune.value = cents; if (sway && !falls) sway.connect(one.detune); one.connect(pass); one.start(t); one.stop(stop); return one;
    });
    pass.connect(gain).connect(to); voice(t, stop, two, gain, [pass]);
  };
  const play1 = {
    felt: hit("felt", 1.6, 1.6, .25), glass: hit("glass", 1.15, 1.8, .5), bell: hit("bell", 1, 3), iron: hit("iron", 1, 1), pluck: hit("pluck", 1.5, .55, .2), drum: hit("drum", 1.1, .5), drop: hit("drop", 1, .4),
    bow: strings(.85, .5, 1.1, 480, 5), viol: strings(.8, .11, .4, 900, 6), chug: strings(1, .012, .25, 700, 7, .075),
    organ: (to, key, t, long, loud) => {
      const f = hertz(key), one = audio.createOscillator(), wind = audio.createBufferSource(), mouth = audio.createBiquadFilter();
      const much = audio.createGain(), gain = audio.createGain(), end = t + Math.max(long, .4), stop = end + .8;
      one.setPeriodicWave(pipe); one.frequency.value = f; one.detune.value = (key % 5) - 2; wind.buffer = breath; wind.loop = true; mouth.type = "bandpass"; mouth.frequency.value = f * 2; mouth.Q.value = 5; much.gain.value = .55;
      gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(loud * .45, t + .35); gain.gain.setTargetAtTime(0, end, .14);
      one.connect(gain); wind.connect(mouth).connect(much).connect(gain); gain.connect(to);
      one.start(t); wind.start(t, Math.random()); one.stop(stop); wind.stop(stop); voice(t, stop, [one, wind], gain, [mouth, much]);
    },
  };
  // What the piece will strike is worked out ahead, one at each tick, so that no picture waits for it.
  function ready(piece, round) {
    todo = [];
    piece.form.forEach((_, n) => { for (const note of partOf(piece, n, round).notes) { const name = piece.band[note.who][0]; if (cut.has(name)) for (const key of note.keys) todo.push([name, key]); } });
    const seen = new Set(); todo = todo.filter(([name, key]) => { const id = idOf(name, key); if (made.has(id) || seen.has(id)) return false; seen.add(id); return true; });
  }
  // One piece on its way: its place is the part, the note in it and the round.
  function begin(name) {
    const piece = pieces[name], was = left[name], t = audio.currentTime + .06, gain = audio.createGain(), seats = {}, sway = audio.createGain(), swing = audio.createOscillator();
    swing.frequency.value = 5.1; sway.gain.value = 6; swing.connect(sway); swing.start();
    for (const [who, [, loud, side]] of Object.entries(piece.band)) {
      const seat = audio.createGain(), pan = audio.createStereoPanner(); seat.gain.value = loud * piece.loud; pan.pan.value = side; seat.connect(pan).connect(gain); seats[who] = seat;
    }
    gain.connect(all); gain.gain.value = piece.once ? 1 : 0; if (!piece.once) gain.gain.setTargetAtTime(1, t, (piece.calm ? FADE : .4) / 4);
    const one = { name, piece, gain, seats, sway, swing, n: was?.n ?? 0, round: was?.round ?? 0, over: false };
    one.part = partOf(piece, one.n, one.round); const from = was?.at ?? 0; one.next = Math.max(0, one.part.notes.findIndex((note) => note.at >= from)); one.start = t - from * piece.step; ready(piece, one.round); return one;
  }
  // Where it is, to go on from there: the bar it is in. A fight begins anew, but
  // with the other round.
  function keep(one) {
    if (one.piece.once) return;
    if (!one.piece.calm) { left[one.name] = { n: 0, at: 0, round: one.round + 1 }; return; }
    const at = Math.floor((audio.currentTime - one.start) / one.piece.step / one.piece.bar) * one.piece.bar;
    // The notes ahead may be of the next part already, which has not begun.
    left[one.name] = { n: one.n, round: one.round, at: Math.max(0, at) };
  }
  function write(one, t) {
    const { piece } = one;
    for (;;) {
      if (one.over) return;
      const note = one.part.notes[one.next];
      const at = one.start + (note ? note.at : one.part.whole) * piece.step;
      if (at > t + AHEAD) return;
      // The page was held up: go on from here rather than play all of it at once.
      if (at < t - .05) one.start += t - at;
      if (!note) {
        one.start += one.part.whole * piece.step; one.next = 0; one.n++;
        if (one.n === piece.form.length) { if (piece.once) { one.over = true; one.gone = t + 5; return; } one.n = 0; one.round++; }
        one.part = partOf(piece, one.n, one.round); continue;
      }
      one.next++;
      const sing = play1[piece.band[note.who][0]], late = Math.random() * (piece.calm ? .012 : .004);
      for (const key of note.keys) sing(one.seats[note.who], key, Math.max(t, at) + late, note.long * piece.step, note.loud * (.94 + Math.random() * .12), one.sway);
    }
  }
  const clear = (one) => { one.swing.onended = () => { for (const each of [one.gain, one.sway, ...Object.values(one.seats)]) each.disconnect(); }; one.swing.stop(audio.currentTime + .2); };
  function tick() {
    const t = audio.currentTime;
    if (todo.length) sample(...todo.shift());
    if (now) { write(now, t); if (now.over && t > now.gone) { clear(now); now = null; } }
    going = going.filter((one) => { if (t < one.gone) return true; clear(one); return false; });
    if (!now && !going.length) { clearInterval(timer); timer = 0; }
  }
  function leave() {
    if (!now) return;
    const t = audio.currentTime; keep(now); now.gain.gain.cancelScheduledValues(t); now.gain.gain.setTargetAtTime(0, t, FADE / 4); now.gone = t + FADE * 1.5; going.push(now); now = null;
  }
  return {
    play(name) {
      if (now?.name === name || !pieces[name]) return;
      leave(); now = begin(name); tick(); timer ||= setInterval(tick, 60);
    },
    hush: leave,
    // Down for about a second, under something great.
    duck() { const t = audio.currentTime; all.gain.cancelScheduledValues(t); all.gain.setTargetAtTime(LOUD * .35, t, .04); all.gain.setTargetAtTime(LOUD, t + .8, .3); },
    stop() {
      if (now) { keep(now); going.push(now); now = null; }
      for (const one of [...voices]) quiet(one); for (const one of going) clear(one); going = []; clearInterval(timer); timer = 0;
    },
  };
}
