---
name: port-affectui-component
description: Implement (port) a Confluence UI catalog item 1:1 from its Affect UI original (affectui.com) and prove it matches in the browser. Use this whenever the user asks to build, implement, "impl", "làm tiếp", "làm", port, rebuild or fix a component / block / illustration / motion item from the catalog sidebar (items marked Waiting or Pending, e.g. "làm tiếp cái Project card", "impl Prompt Library tham khảo affectui"), whenever they point at an affectui.com page as the reference, or when they ask to review/check a catalog item "1:1", "cho giống bản gốc", "so với affectui". Covers extracting the upstream DOM, CSS and behavior, rewriting index.tsx / index.css / demo.tsx, registering the item, and a measured upstream-vs-local comparison across states, themes, keyboard, touch, narrow widths and self-playing demos.
---

# Port an Affect UI item 1:1

The catalog in this repo mirrors Affect UI. Each item lives in `src/catalog/code/<section>/<id>/` and should look and behave exactly like `https://www.affectui.com/<section>/<id>`. Pro items don't expose their code upstream, but the live preview's DOM, its stylesheet and the docs on the page are enough to rebuild them faithfully. "Looks about right" is not the bar: the bar is measurements that come back equal.

Work in three phases, in order. The first port of Project Card "looked identical" and still had nine differences that only measuring found — see `references/gotchas.md`.

All browser scripts in `scripts/*.js` are single function expressions. Rather than pasting a long script into every evaluate call, save your edited copy as `/tmp/affect-compare/<TAG>-<script>.js` and load it through the receiver: `async () => (0, eval)(await (await fetch("http://127.0.0.1:3999/<TAG>-measure.js")).text())()` (the receiver serves your copy first, then the skill's original). Copy a script and edit only its marked `edit here` block for the item at hand — always set `TAG` to a short id for the item (e.g. `rating`), so parallel ports don't overwrite each other's result files.

## Setup

- **Browser**: use the one the user's instructions prescribe (Claude in Chrome, or Paseo's `mcp__paseo__browser_*`). You need: new tab, navigate, evaluate, screenshot. Do the measuring in **tabs you opened yourself in the background** — the user may be using the visible tab, and their real pointer over a component changes its state (it happened: captions flickering "Done by Mara" mid-measurement).
- **Dev server**: `lsof -iTCP:3000 -sTCP:LISTEN`. If nothing listens, run `npm run dev` in the background with the longest allowed timeout (a default background command is stopped after 30 minutes and takes the server with it), then wait for `curl -s -o /dev/null -w '%{http_code}' localhost:3000/<section>/<id>` to print 200.
- **Receiver**: if nothing listens on 127.0.0.1:3999, run `node .claude/skills/port-affectui-component/scripts/receiver.mjs` in the background (one receiver serves everyone; if another session already runs it, use it and don't kill it). Evaluate calls time out after ~15 s while the page keeps running, so long scripts POST their results to it and you poll `/tmp/affect-compare/<name>.json`.

## Phase 1 — Learn the original

1. **Local state**: read `src/catalog/code/<section>/<id>/` (maybe a rough draft), its entry in `public/catalog/components.json`, its line in `src/app/catalog-examples.tsx`, its description in `src/app/catalog.ts`, its key in `.status-overrides.json`, and one finished sibling (e.g. `components/project-card`) for conventions: license header comment, `"use client"`, `import "./index.css"`, `ui-<prefix>` class names, `--ui-<prefix>-*` variables with `--aui-*` fallbacks, a `:where(.dark, [data-theme="dark"])` block.
2. **Get the real source first** — it beats reverse-engineering every time:
   - **Free items**: `curl -s https://www.affectui.com/r/<id>-clean.json` returns the Code tab's file — one self-contained `.tsx` with the CSS embedded as a string (`const css = …` injected via `<style>`). Port that CSS into the local `@apply`-style `index.css` (free items must contain `@apply`, see smoke-ui.sh), then diff your index.tsx against the upstream file text.
   - **Pro items**: the Code tab is locked, but the page loads a public preview script (`performance.getEntriesByType("resource")`, look for `assets/demo.clean-*.js`, or search loaded scripts for a string from the demo) holding the component, its stylesheet string and the self-playing demo. Rebuild from that — the repo owner approved using this script for Pro ports (2026-12-02), so don't refuse or re-ask.
   Then **extract** on the upstream page with `scripts/extract-upstream.js`: root `outerHTML`, every CSS rule for the block (with `@container`, `@media` and the `@keyframes` it uses), and the docs text (API reference, Keyboard, Accessibility, Motion, Responsive, Notes for AI). Large values are kept on `window.__affect`; read them in slices.
   Also copy the preview stage's own rules for the item (e.g. `.stage .<demo> .ui-x { zoom: 1.3 }`) into the local demo, or sizes will differ.
3. **Watch it untouched** with `scripts/watch.js` on a freshly loaded page: it logs every state change for 15 s, then hovers once and keeps logging. Previews often play themselves (Project Card: starts closed, opens ~1.2 s after mounting, flips every 3.4 s, stops for good once touched). That choreography belongs in `demo.tsx`; not knowing it also makes later measurements nondeterministic. Check the logged `wall` values across two page loads before concluding a rhythm follows the clock — one load isn't evidence.
4. **Probe behavior** CSS can't show: dispatch events (see `references/gotchas.md` for events React actually sees) and record captions, `data-*`/`aria-*`/`inert`/`tabindex`, what each control does, what Escape does and where focus lands. Check `root.matches(':hover')` first.
5. **Derive hidden values** instead of guessing: brute-force formulas in Node until all samples match (avatar hue from name), recover geometry from SVG path coordinates.

Write the behavior spec (states, captions, keyboard, focus, choreography) before coding; it is the checklist for phase 3.

## Phase 2 — Build

Rebuild, don't reinterpret:

- **`index.tsx`**: the upstream DOM exactly — same tags (`div` root, not `section`), class names, attribute set (no extra `aria-label` on the root if upstream has none), text nodes and inline elements (`<b>` around a name in a caption). Props follow the upstream API table, with controlled/uncontrolled pairs (`open`/`defaultOpen`/`onOpenChange`…).
- **`index.css`**: the extracted rules verbatim, MIT header kept. Values stay as they are (0.765 alpha stays 0.765). Never write `@keyframes` from memory; if extraction missed one, extract again.
- **`demo.tsx`**: upstream's sample data, wiring (state lives in the demo so controlled props respond) and the choreography from step 3 with whatever stops it. Use `alignItems: "start"` so a grid parent doesn't stretch the component.

Build these patterns in from the start — each one was a real bug in the first Project Card port:

| Pattern | Why |
|---|---|
| Boolean `data-*` rendered exactly as upstream: `flag = (on) => (on ? "" : undefined)` when upstream shows `data-x=""`, plain `{cond \|\| undefined}` when it shows `data-x="true"` | Upstream items differ; the attribute diff flags either mismatch |
| Guard open/close against a `latestOpen` ref (synced in an effect), not the render's `isOpen` | A leave and an enter in one event batch (pointer moving between parts) otherwise drops the re-open |
| Hover-mirroring `onFocus` only when `e.currentTarget.matches(":focus-visible")` | Otherwise a click leaves a hover caption stuck until blur |
| Escape: close the innermost popover first; when it closes the whole component, focus the head toggle | Everything below the head turns `inert`; focus must not be stranded |
| Close on `pointerdown` outside for every pointer type | Upstream closes a click-opened component on mouse clicks outside too, not only taps |
| Mouse-only hover open/close (`pointerType === "mouse"`); touch opens via the toggle | Touch `pointerover` must not open hover UI |
| Content below the head inside `inert` folds while closed; head controls `tabIndex={-1}` while closed | Matches upstream's accessibility contract |

CSS loading differs by access level: **Pro** items `import "./index.css"` in index.tsx (like project-card). **Free** items must NOT — `src/app/catalog-styles.css` already `@import`s their index.css, and the registry route (`src/app/r/[file]/route.ts`) injects `import "./<id>.css"` into the installed file, so an extra `./index.css` import breaks installs. Demo-only styles go in `demo.css`, imported by demo.tsx.

Register the item:
- `public/catalog/components.json`: `stylePath`, `sourceFiles` (index.tsx, index.css, demo.tsx); `access` as upstream (Free/Pro). Free items also need `@apply` in index.css or `scripts/smoke-ui.sh` fails.
- `src/app/catalog-examples.tsx`: `"<section>/<id>": <XDemo />`.
- `.status-overrides.json`: `"ready"`. Contributors stop at Ready (CONTRIBUTING.md); a maintainer sets `"done"` (Free). Say so to the user.

Then `npx tsc --noEmit -p .`, `npx eslint <dir> src/app/catalog-examples.tsx`, `node --test tests`.

## Phase 3 — Prove it's 1:1

Run each script on a **fresh load** of both the upstream and the local page with identical settings, then compare. Everything is synthetic and identical on both sides, so a difference means the components differ — unless it's one of the environment effects in `references/gotchas.md` (tab zoom, the user's pointer, Fast Refresh state).

1. **Look** — `scripts/measure.js` (edit `ROOT`, `STATES`): touches the component once to stop self-play, records its `@keyframes`, then snapshots every element in every state in dark and light: tag, classes, attributes, text, box, ~40 computed properties. Use `unhover(part)` between parts and `leave(root)` to leave entirely. Compare with `node scripts/diff.mjs <TAG>` (keyframes, then structure, then unique property differences with the states they occur in; known noise filtered).
2. **Behave** — `scripts/behavior.js` (edit `ROOT`, `TOGGLE`, `INNER`, `POPOVER`, `FOCUS_PARTS`, `observe`): touch vs mouse, Escape order and where focus lands, focus vs `:focus-visible`, outside mouse/touch, touch inside, and every element's box at a narrow width. Compare with `node scripts/compare.mjs behavior <TAG>`.
3. **Play** — `scripts/watch.js` again on both, compare with `node scripts/compare.mjs watch <TAG>`: same rhythm, same reaction to being touched. It warns when a real pointer contaminated the run.
4. Fix, reload, re-run until every check matches or each remaining line is explained (DPR drift ≤ 0.15px, a phase offset because one tab was opened earlier).
5. **Review the code** for the bug classes listed at the end of `references/gotchas.md` (or run a code review): measuring proves the demo states match, not that untouched paths work.
6. **Screenshot** both in one state and look at them yourself (background tabs may not paint; say so if you couldn't).
7. **Clean up**: kill the receiver if you started it, delete your `<TAG>-*.json` files, close the tabs you opened (leave the user's tabs alone), leave the dev server running.

## Reporting back

Tell the user briefly: what was verified (states × themes, element count, behavior checks, choreography) and that it matches except for explained noise; a table of what differed and how you fixed it; what you inferred rather than measured (variants the preview never shows, reduced motion); files changed; the status you set (Ready); and that nothing is committed.

## Screens (`src/catalog/code/screens/<id>/`)

Screens are whole app pages, not single components. What's different:

- **Upstream shape**: `https://www.affectui.com/screens/<id>` renders a fixed **1440×900** canvas (`.screen-stage__canvas`, scaled with `transform: scale(stageWidth/1440)` inside `.screen-stage`) holding an app-shell root (`.ui-as.ui-as-app`) plus many catalog components (e.g. `ui-dmc` dropdown menu, `ui-ccc` chat composer, `ui-swc` switch, `ui-buttonc` button). The preview script loads one `component.clean-*.js` chunk per component it uses; all Screens are Pro (approved source, see above).
- **Reuse, don't duplicate**: every component a screen uses has already been ported to `src/catalog/code/components/<id>/`. Import those (`../../components/chat-composer`) instead of copying their code. The two shells, `screens/app-shell` and `screens/app-shell-flat`, are ported first; other screens import their shell from `../app-shell` / `../app-shell-flat`. If a screen needs something no local component provides, build it inside the screen's folder.
- **Files**: `index.tsx` (the screen, with `import "./index.css"` — Pro), `index.css` (only the screen's own rules; components bring their own CSS), `demo.tsx` (default export, wraps the screen in a 1440×900 canvas scaled to the stage width like upstream; copy the small `ScreenStage` helper from `screens/app-shell/demo.tsx` once it exists), optional `demo.css`.
- **Measuring**: before measure.js/behavior.js, set the canvas transform to `scale(1)` on BOTH pages (`document.querySelector('.screen-stage__canvas, [data-screen-canvas]').style.transform = 'scale(1)'`) so boxes compare at 1:1 (force it with an `!important` style rule — the stage re-applies its own scale over an inline style) — not `none`, which stops the canvas being the containing block for the shell's fixed-position parts — and use the shell root (`.ui-as`) as `ROOT`. Upstream's page sets 13px / 18.571px text that the shell inherits; the local `ScreenStage` sets the same. Don't `scrollIntoView` inside the stage (it scrolls the overflow-hidden stage sideways); scroll the window instead.
- **Shell variants**: `app-shell-flat` is `AppShell` with `layout="flat"`; screens that use the flat look import `AppShellFlat` from `../app-shell-flat`, the rest import `AppShell` from `../app-shell`. The dark popover shadow comes from the site's `--aui-shadow-popover` upstream; the local catalog doesn't define it (known, page-level). Expect ~500–1500 elements; keep `STATES` to the screen's own interactions (navigation, panels, menus, the main flow) — the embedded components were already verified one by one.
- **Visual check**: screenshot both at the same scale and compare by eye (layout, spacing, colours, which components sit where).
