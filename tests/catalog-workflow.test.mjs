import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readJson = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));

test("every catalog item has a valid workflow status in the tracked JSON", () => {
  const catalog = readJson("../public/catalog/components.json");
  const statuses = readJson("../.status-overrides.json");
  const valid = new Set(["waiting", "pending", "ready", "done"]);

  for (const { section, id } of catalog) {
    const key = `${section}/${id}`;
    assert.ok(valid.has(statuses[key]), `Missing or invalid status for ${key}`);
  }
});
