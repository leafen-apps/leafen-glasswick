// Puts the news of this version, one text file for each language, into the manifest.
// node tests/news.mjs <folder with en.txt, ko.txt, ...>
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
const at = new URL("../leafen-service-app.json", import.meta.url), raw = readFileSync(at, "utf8"), app = JSON.parse(raw), folder = process.argv[2];
app.changes = Object.fromEntries(Object.keys(app.description).map((lang) => [lang, readFileSync(`${folder}/${lang}.txt`, "utf8").trim()]));
const long = Object.entries(app.changes).filter(([, text]) => [...text].length > 2000).map(([lang]) => lang);
if (long.length) throw new Error(`too long: ${long}`);
if (readdirSync(folder).filter((name) => name.endsWith(".txt")).length !== Object.keys(app.changes).length) throw new Error("a language is missing or too many");
writeFileSync(at, JSON.stringify(app, null, raw.match(/\n(\s+)"/)[1]) + "\n");
console.log(Object.keys(app.changes).length, "languages");
