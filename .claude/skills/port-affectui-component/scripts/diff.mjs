// Compare two measure.js results: node diff.mjs <TAG>   (or two explicit paths)
// Prints structure mismatches per state (fix these first: element indices shift), then each unique difference
// with the states it appears in. Known noise is filtered out (see `noise` below).
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const [upPath, localPath] = args.length === 2 ? args : [`/tmp/affect-compare/${args[0] ?? "pcc"}-up.json`, `/tmp/affect-compare/${args[0] ?? "pcc"}-local.json`];
const up = JSON.parse(readFileSync(upPath, "utf8"));
const local = JSON.parse(readFileSync(localPath, "utf8"));
console.log("upstream:", JSON.stringify(up.meta), "\nlocal:   ", JSON.stringify(local.meta));
if (up.meta?.dpr !== local.meta?.dpr) console.log("! devicePixelRatio differs (tab zoom) – expect sub-pixel drift");
if (up.meta?.startedHovered || local.meta?.startedHovered) console.log("! a real mouse pointer was over the component when measuring started");
const kfUp = up.meta?.keyframes ?? {}, kfLocal = local.meta?.keyframes ?? {};
for (const name of new Set([...Object.keys(kfUp), ...Object.keys(kfLocal)])) {
  // Browsers normalise `from` to `0%`; compare after that.
  const norm = (t) => (t ?? "(missing)").replace(/\bfrom\b/g, "0%").replace(/\bto\b/g, "100%").replace(/\btransparent\b/g, "rgba(0, 0, 0, 0)").replace(/\s+/g, " ").trim();
  if (norm(kfUp[name]) !== norm(kfLocal[name])) console.log(`KEYFRAMES ${name}:\n  up:    ${norm(kfUp[name])}\n  local: ${norm(kfLocal[name])}`);
}
delete up.meta;
delete local.meta;

// React useId values differ between apps.
const normId = (v) => String(v ?? "").replace(/_r_[0-9a-z_]*|«[^»]*»|:r[0-9a-z]+:/g, "ID");
// Same text shape and every number within tolerance (zoom rounding).
const close = (a, b, tol = 0.15) => {
  const na = String(a).match(/-?\d*\.?\d+/g), nb = String(b).match(/-?\d*\.?\d+/g);
  if (!na || !nb || na.length !== nb.length) return false;
  if (String(a).replace(/-?\d*\.?\d+/g, "#") !== String(b).replace(/-?\d*\.?\d+/g, "#")) return false;
  return na.every((x, i) => Math.abs(Number(x) - Number(nb[i])) <= tol);
};
const noise = (prop, a, b, el) =>
  (prop === "border-top-color" && el.style["border-top-width"] === "0px") || // Tailwind preflight, invisible
  close(a, b);

const seen = new Map();
let structural = 0;
for (const theme of Object.keys(up)) {
  for (const state of Object.keys(up[theme])) {
    const a = up[theme][state], b = local[theme]?.[state];
    if (!b) { console.log(`[${theme}/${state}] missing in local`); continue; }
    const sa = a.map((e) => `${e.tag}.${e.cls}`), sb = b.map((e) => `${e.tag}.${e.cls}`);
    if (sa.join("|") !== sb.join("|")) {
      structural++;
      const i = sa.findIndex((s, j) => s !== sb[j]);
      const at = i < 0 ? Math.min(sa.length, sb.length) : i;
      console.log(`[${theme}/${state}] STRUCTURE: up ${sa.length} nodes, local ${sb.length}; first mismatch #${at}: up ${sa[at]} (${JSON.stringify(a[at]?.text)}) vs local ${sb[at]} (${JSON.stringify(b[at]?.text)})`);
      continue;
    }
    a.forEach((ea, i) => {
      const eb = b[i];
      const where = `${ea.tag}.${(ea.cls || "").split(" ")[0] || "-"}#${i}`;
      const diffs = [];
      if (ea.text !== eb.text) diffs.push(`text: ${JSON.stringify(ea.text)} vs ${JSON.stringify(eb.text)}`);
      for (const k of new Set([...Object.keys(ea.attrs), ...Object.keys(eb.attrs)])) {
        if (normId(ea.attrs[k]) !== normId(eb.attrs[k]) || (k in ea.attrs) !== (k in eb.attrs)) diffs.push(`@${k}: ${JSON.stringify(ea.attrs[k])} vs ${JSON.stringify(eb.attrs[k])}`);
      }
      if (ea.rect.some((v, j) => Math.abs(v - eb.rect[j]) > 0.5) && ea.style.display !== "none") diffs.push(`box [x,y,w,h]: ${ea.rect} vs ${eb.rect}`);
      for (const p of Object.keys(ea.style)) {
        if (ea.style[p] !== eb.style[p] && !noise(p, ea.style[p], eb.style[p], ea)) diffs.push(`${p}: ${ea.style[p]}  vs  ${eb.style[p]}`);
      }
      for (const d of diffs) {
        const k = `${where}  ${d}`;
        if (!seen.has(k)) seen.set(k, []);
        seen.get(k).push(`${theme}/${state}`);
      }
    });
  }
}
console.log(`\n${structural} state(s) with structure differences, ${seen.size} unique property differences`);
for (const [k, states] of seen) console.log(`${k}   <= ${states.length > 4 ? `${states.length} states` : states.join(", ")}`);
if (!structural && !seen.size) console.log("1:1 – no differences");
