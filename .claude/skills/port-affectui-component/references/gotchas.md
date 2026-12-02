# Gotchas (learned porting Project Card)

Each item here cost real time once. The Phase 2 patterns table in SKILL.md is the short version of the component bugs; this file has the details and the environment traps.

Read this when a measurement or behavior check gives a surprising result — most surprises so far were the test, not the component.

## Firing events React sees
- React builds `onPointerEnter/Leave` from `pointerover`/`pointerout`. Dispatch `pointerover` **without** `relatedTarget`. With `relatedTarget: document.body` on a page where React renders `<body>` (this Next app does), React ignores the `over` and waits for an `out` from body — the hover silently doesn't happen locally while it does upstream.
- To leave the whole component, dispatch `pointerout` with `relatedTarget: document.body` (that one React does honor).
- Moving between parts: dispatch the part's `pointerout` with `relatedTarget: root`. With no `relatedTarget` React treats it as leaving the window and fires leave on every ancestor, closing hover-opened UI.
- `el.click()` works on controls even while CSS has `pointer-events: none` on them; don't conclude "clickable when closed" from it.

## Keyboard from the browser tool
- The browser tool's keypress (at least Paseo's) sends synthetic `keydown`/`keyup`. They do not activate a native `<button>` (no `click`), and focus moved by its Tab is not `:focus-visible`. So "Enter does nothing" can be the tool. Run the same synthetic step on upstream: if upstream also does nothing, both rely on native button activation — that is a match.
- To test focus-dependent behavior, call `el.focus()` and check `el.matches(':focus-visible')` on both sides before comparing.

## Things that look like bugs but are environment
- **Tab zoom**: `devicePixelRatio` ≠ 1 on one tab (Paseo keeps per-origin zoom) gives 19.9976px vs 20px, 0.91px borders, ±1px boxes. Compare DPRs; ignore drift under ~0.15px. A brand-new tab can keep the zoom.
- **Real mouse over the component**: after `scrollIntoView`, the real pointer may sit on the card, so it looks open "by default" or reopens. Check `root.matches(':hover')` and say so instead of copying that state.
- **Tailwind preflight** locally sets `border-style: solid` on everything; with width 0 it is invisible. The diff ignores it.
- **Fast Refresh** keeps component state across edits; stale state made a working click look broken once. Reload the tab before re-measuring.
- **Dev server died** mid-session (connection refused): a background command started with the default timeout is stopped after 30 minutes, server included. Start it with the longest timeout; `lsof -iTCP:3000 -sTCP:LISTEN` when in doubt.
- **The user is using the browser too**: a tab you measured in was suddenly on `/docs#mcp`, and their pointer hovered the card mid-run. Measure in background tabs you opened; watch.js/behavior.js record `hovered` and the compare script warns.
- **`location.reload()` then evaluate immediately** can run the script on the old document, which the reload then kills — no result file. Use the browser tool's navigate for a fresh load, then evaluate.

## Extraction
- `@keyframes` rules don't contain the class name; collect animation names from computed styles and pull those `CSSKeyframesRule`s (extract-upstream.js does this). If one is still missing, write it from the Motion docs.
- Upstream docs (API reference, Keyboard interactions, Accessibility, Motion, Responsive behavior) are in the page text even for Pro items; they are the spec for things CSS can't show.
- Values derived by formula (e.g. avatar hue from name) — brute-force candidate formulas in Node against all samples. Project Card: `[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)`.
- Variants the preview never shows (e.g. status icons for red/gray tones) can't be extracted — design them in the same style and tell the user they're inferred.

## Behaviors that differed after a "looks identical" build
These were all found by measuring, not by looking:
- Root tag `div` vs `section`, an extra `aria-label` on the root.
- Caption with `<b>` around the name, plus the `.ui-xxx b` rule.
- `data-x="true"` vs upstream `data-x=""`.
- Escape that closes the component must move focus back to the head toggle (the focused child turned inert).
- Focus mirrors hover only for keyboard focus (`:focus-visible`), otherwise a click leaves a hover caption stuck.
- Outside **mouse** clicks close a click-opened component too, not only touch.
- `@keyframes` written from memory (4px / scale 0.6) instead of upstream's (3px / 0.8) — computed styles only expose the animation *name*, so only comparing keyframe bodies catches it (measure.js now records them).
- A leave and an enter in the same event batch: a `setOpen(next)` guard like `if (next === isOpen) return` reads the stale render value and drops the re-open. Compare against a ref holding the latest requested value (sync the ref in an effect; the React lint forbids writing refs during render).
- The upstream preview played itself (starts closed, opens ~1.2 s after mount, flips every 3.4 s, stops for good after the first touch); the first local demo was static. A first guess that the rhythm followed the wall clock came from a single page load — a second load landed on a different phase. Check two loads.
- Escape that closes the whole component focuses the head toggle **always**, even when focus had already fallen to `<body>` (found by behavior.js; the first fix only refocused when focus was inside).

## Catalog wiring
- `scripts/smoke-ui.sh` asserts: free items have `stylePath` = `index.css` containing `@apply`, and a preview entry in `catalog-examples.tsx`; pro items with no `sourceFiles` must have empty source.
- `CatalogDetail` only shows the light/dark preview switch for a hard-coded list of items; that's page chrome, not part of the port.
