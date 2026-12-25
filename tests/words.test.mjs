// Every language has every word, with the places and the forms it needs:  node --test tests/words.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const folder = new URL("../ui/locales/", import.meta.url), read = (code) => JSON.parse(readFileSync(new URL(`${code}.json`, folder), "utf8"));
const flat = (node, at = "") => Object.entries(node).flatMap(([key, value]) => (typeof value === "object" ? flat(value, `${at}${key}.`) : [[at + key, value]]));
const places = (word) => [...word.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((each) => each[1]).sort().join();
const english = new Map(flat(read("en"))), form = /_(zero|one|two|few|many|other)$/;
const counted = new Set([...english.keys()].filter((key) => form.test(key)).map((key) => key.replace(form, "")));
export const languages = "en ko ja zh-Hans zh-Hant es fr de pt-BR pt-PT it nl sv da nb fi pl cs sk hu ro el hr sr sl bg uk ru ar he fa ur hi bn ta te mr gu kn pa ml ne si vi th id ms fil my km tr az kk uz sw am af ha".split(" ");

const wanted = process.env.WORDS?.split(",") ?? languages;
test("the languages are all there", () => { const there = readdirSync(folder).map((name) => name.replace(".json", "")); for (const code of wanted) assert.ok(there.includes(code), code); for (const code of there) assert.ok(languages.includes(code), `${code} is not one of them`); });
for (const code of wanted) test(code, () => {
  const own = new Map(flat(read(code))), forms = new Intl.PluralRules(code).resolvedOptions().pluralCategories, wrong = [];
  for (const [key, word] of english) {
    if (form.test(key)) continue;
    if (!own.has(key)) wrong.push(`${key} is missing`);
    else if (places(own.get(key)) !== places(word)) wrong.push(`${key}: ${places(word)} became ${places(own.get(key))}`);
  }
  for (const key of counted) for (const each of forms) {
    const word = own.get(`${key}_${each}`);
    if (word === undefined) wrong.push(`${key}_${each} is missing`);
    // One and two may be said in a word of their own.
    else if (places(word) !== places(english.get(`${key}_other`)) && !["one", "two", "zero"].includes(each)) wrong.push(`${key}_${each}: ${places(word)}`);
  }
  for (const [key, word] of own) {
    const root = key.replace(form, "");
    if (!english.has(key) && !counted.has(root)) wrong.push(`${key} is not a word of the app`);
    if (typeof word !== "string" || word.trim() === "") wrong.push(`${key} is empty`);
    if (/["“”„«»]\s*$/.test(word) && !/["“”„«»].+["“”„«»]/.test(word)) wrong.push(`${key} ends in a stray mark`);
  }
  assert.deepEqual(wrong, []);
});
test("English and Korean say what worker/tower/words says, which is written over them", () => {
  const from = new URL("../worker/tower/words/", import.meta.url), wrong = [];
  for (const name of readdirSync(from)) for (const [code, words] of Object.entries(JSON.parse(readFileSync(new URL(name, from), "utf8")))) {
    const own = new Map(flat(read(code)));
    for (const [key, word] of flat(words)) if (own.get(key) !== word) wrong.push(`${name}: ${code} ${key}`);
  }
  assert.deepEqual(wrong, []);
});
