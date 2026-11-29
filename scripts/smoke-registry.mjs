import assert from "node:assert/strict";

const origin = process.argv[2] ?? "http://localhost:3000";
const request = (path) => fetch(new URL(path, origin));
async function json(path) {
  const response = await request(path);
  assert.equal(response.status, 200, path);
  return response.json();
}

const [catalog, registry, notice] = await Promise.all([
  json("/catalog/components.json"),
  json("/r/registry.json"),
  request("/catalog/AFFECTUI-LICENSE.txt").then((response) => response.text()),
]);
const free = catalog.filter(({ access }) => access === "free");
assert.ok(free.length > 0);
assert.equal(registry.name, "confluence");
assert.deepEqual(registry.items.map(({ name }) => name).sort(), free.map(({ id }) => id).sort());
assert.match(notice, /MIT License/);

for (const metadata of registry.items) {
  const { name } = metadata;
  const { $schema, files, ...item } = await json(`/r/${name}.json`);
  assert.equal($schema, "https://ui.shadcn.com/schema/registry-item.json");
  assert.deepEqual({ ...item, files: files.map(({ path, type, target }) => ({ path, type, target })) }, metadata);
  const [tsx, css, license] = files;
  assert.equal(tsx.target, `@ui/confluence/${name}.tsx`);
  assert.equal(css.target, `@ui/confluence/${name}.css`);
  assert.ok(tsx.content.includes(`"use client";\n\nimport "./${name}.css";`), name);
  assert.ok(css.content.startsWith('@reference "tailwindcss";'));
  assert.equal(license.content, notice);
}

for (const id of [catalog.find(({ access }) => access === "pro").id, "nonexistent-registry-item"]) {
  const { status } = await request(`/r/${id}.json`);
  assert.equal(status, 404, id);
}

console.log(`Verified ${free.length} installable Free items, styles, MIT notice, and 404s.`);
