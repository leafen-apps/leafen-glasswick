// Cards and keepsakes that do the same and differ only in numbers:  node tests/alike.mjs
import { tower } from "../ui/rules/rules.js";
const bare = (is) => JSON.stringify(is, (key, value) => Array.isArray(value) && value[0] === "hit" ? ["hit", value[1], value[2] === 1 ? "once" : value[2], value[3]] : typeof value === "number" ? 0 : value);
export function alike(things, of) {
  const all = {};
  for (const [name, is] of Object.entries(things)) (all[of(is)] ??= []).push(name);
  return Object.values(all).filter((names) => names.length > 1);
}
export const cards = () => alike(tower.cards, ({ do: does, once, fleeting, keeps, first, held, stuck, when, kind, lights }) => bare({ does, once, fleeting, keeps, first, held, stuck, when, kind, lights }));
export const keeps = () => alike(tower.keeps, ({ on, do: does, does: more_, more, start, every, once, uses, if: cond }) => bare({ on, does, more_, more, start, every, once, uses, cond }));
if (process.argv[1] === new URL(import.meta.url).pathname) { for (const each of cards()) console.log("cards", each.join(" ")); for (const each of keeps()) console.log("keeps", each.join(" ")); }
