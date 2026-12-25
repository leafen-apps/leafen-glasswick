// Every file of the screen can be read as a module:  node --test tests/loads.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

test("no file of the screen has a mistake that would keep all of it from opening", () => {
  const ui = new URL("../ui/", import.meta.url), files = readdirSync(ui, { recursive: true }).filter((name) => name.endsWith(".js"));
  assert.ok(files.length > 10);
  for (const name of files) { const { status, stderr } = spawnSync(process.execPath, ["--input-type=module", "--check", "-"], { input: readFileSync(new URL(name, ui)) }); assert.equal(status, 0, `${name}: ${stderr}`); }
});

test("the stage has no two doings of one name: the later would take the place of the first", () => {
  const lines = readFileSync(new URL("../ui/stage/stage.js", import.meta.url), "utf8").split("\n"), names = lines.map((line) => /^ {4}(?:async )?([a-z]\w*)\(.*\) \{/.exec(line)?.[1]).filter((name) => name && !["if", "for", "while", "switch"].includes(name));
  assert.deepEqual(names.filter((name, i) => names.indexOf(name) !== i), []);
});
