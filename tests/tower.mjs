// Writes ui/rules/tower.js from worker/tower.json, the one place of the
// tower's numbers:  node tests/tower.mjs
import { readFileSync, writeFileSync } from "node:fs";
const at = (name) => new URL(`../${name}`, import.meta.url);
export const made = () => `// Made from worker/tower.json by tests/tower.mjs: change it there.\nexport default ${readFileSync(at("worker/tower.json"), "utf8").trim()};\n`;
if (process.argv[1] === new URL(import.meta.url).pathname) writeFileSync(at("ui/rules/tower.js"), made());
