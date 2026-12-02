// Compare behavior.js or watch.js results from the upstream and local tabs.
//   node compare.mjs behavior <TAG>   -> /tmp/affect-compare/<TAG>-behavior-up.json vs <TAG>-behavior-local.json
//   node compare.mjs watch <TAG>      -> /tmp/affect-compare/<TAG>-watch-up.json vs <TAG>-watch-local.json
import { readFileSync } from "node:fs";

const kind = process.argv[2] ?? "behavior";
const tag = process.argv[3] ? `${process.argv[3]}-` : "";
const dir = "/tmp/affect-compare";
const up = JSON.parse(readFileSync(`${dir}/${tag}${kind}-up.json`, "utf8"));
const local = JSON.parse(readFileSync(`${dir}/${tag}${kind}-local.json`, "utf8"));

// Numbers may drift by a pixel when one tab is zoomed.
const same = (a, b) => {
  if (typeof a === "string" && typeof b === "string") {
    const na = a.match(/-?\d+(\.\d+)?/g), nb = b.match(/-?\d+(\.\d+)?/g);
    if (na && nb && na.length === nb.length && a.replace(/-?\d+(\.\d+)?/g, "#") === b.replace(/-?\d+(\.\d+)?/g, "#")) {
      return na.every((x, i) => Math.abs(Number(x) - Number(nb[i])) <= 1);
    }
  }
  return JSON.stringify(a) === JSON.stringify(b);
};

if (kind === "behavior") {
  console.log("meta up:", JSON.stringify(up.meta), " local:", JSON.stringify(local.meta));
  if (up.meta?.startedHovered || local.meta?.startedHovered) console.log("! a real mouse pointer was over the component – rerun with the pointer elsewhere");
  let differences = 0;
  for (const key of new Set([...Object.keys(up), ...Object.keys(local)])) {
    if (key === "meta") continue;
    const a = up[key], b = local[key];
    if (Array.isArray(a) && Array.isArray(b)) {
      const bad = a.map((x, i) => (same(x, b[i]) ? null : `   #${i} up: ${x}\n   #${i} local: ${b[i]}`)).filter(Boolean);
      if (a.length !== b.length) bad.unshift(`   length ${a.length} vs ${b.length}`);
      if (bad.length) { differences++; console.log(`✗ ${key}\n${bad.join("\n")}`); } else console.log(`✓ ${key}`);
    } else if (a && b && typeof a === "object") {
      const bad = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !same(a[k], b[k]));
      if (bad.length) { differences++; console.log(`✗ ${key}\n${bad.map((k) => `   ${k}: up ${JSON.stringify(a[k])}  local ${JSON.stringify(b[k])}`).join("\n")}`); }
      else console.log(`✓ ${key}  ${JSON.stringify(a)}`);
    } else if (!same(a, b)) { differences++; console.log(`✗ ${key}: up ${JSON.stringify(a)}  local ${JSON.stringify(b)}`); }
    else console.log(`✓ ${key}: ${JSON.stringify(a)}`);
  }
  console.log(differences ? `\n${differences} check(s) differ` : "\nAll behavior checks match");
} else {
  // Watch: compare the sequence of states (timing aside), then the rhythm.
  const describe = (log) => {
    const states = log.filter((e) => !e.event);
    const events = log.filter((e) => e.event);
    const untouched = states.filter((e) => e.t < (events[0]?.t ?? Infinity));
    const gaps = untouched.slice(1).map((e, i) => e.t - untouched[i].t);
    return { states, events, untouched, gaps };
  };
  const A = describe(up), B = describe(local);
  for (const [label, d] of [["upstream", A], ["local", B]]) {
    const at = d.untouched.find((e) => e.hovered);
    if (at) console.log(`! ${label}: a real mouse pointer was over the component from t=${at.t} ms – everything after that is not "untouched". Move the pointer away and rerun.`);
  }
  const strip = ({ t, wall, hovered, ...rest }) => JSON.stringify(rest);
  for (const [label, d, log] of [["upstream", A, up], ["local", B, local]]) {
    console.log(`\n${label}: ${d.untouched.length} changes while untouched; gaps (ms): ${d.gaps.join(", ") || "none"}`);
    for (const e of log) console.log(`  ${String(e.t).padStart(6)}  ${e.event ?? strip(e)}${e.wall ? `   wall%gap≈${d.gaps[1] ? e.wall % d.gaps[1] : "-"}` : ""}`);
  }
  const selfPlays = (d) => d.untouched.length > 1;
  console.log(`\nself-playing: upstream ${selfPlays(A)}, local ${selfPlays(B)}`);
  const period = (d) => (d.gaps.length ? Math.round(d.gaps.slice(1).reduce((s, g) => s + g, 0) / Math.max(1, d.gaps.length - 1)) : null);
  console.log(`typical gap: upstream ${period(A)} ms, local ${period(B)} ms`);
  const afterTouch = (d) => d.states.filter((e) => e.t > (d.events[0]?.t ?? Infinity)).map(strip);
  console.log(`after touching: upstream ${JSON.stringify(afterTouch(A))}\n                local    ${JSON.stringify(afterTouch(B))}`);
}
