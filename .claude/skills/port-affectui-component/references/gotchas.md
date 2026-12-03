# Gotchas (learned porting Project Card)

Each item here cost real time once. The Phase 2 patterns table in SKILL.md is the short version of the component bugs; this file has the details and the environment traps.

Read this when a measurement or behavior check gives a surprising result — most surprises so far were the test, not the component.

## Firing events React sees
- React builds `onPointerEnter/Leave` from `pointerover`/`pointerout`. Dispatch `pointerover` **without** `relatedTarget`. With `relatedTarget: document.body` on a page where React renders `<body>` (this Next app does), React ignores the `over` and waits for an `out` from body — the hover silently doesn't happen locally while it does upstream.
- To leave the whole component, dispatch `pointerout` with `relatedTarget: document.body` (that one React does honor).
- Moving between parts: dispatch the part's `pointerout` with `relatedTarget: root`. With no `relatedTarget` React treats it as leaving the window and fires leave on every ancestor, closing hover-opened UI.
- behavior.js's narrow-width step leaves the popover open; steps added after it must close it first, or the next trigger click closes it and the script crashes without writing a result.
- Never start a second run on a tab while one is still going (an evaluate that "timed out" is still running): both type into the same fields and the result is garbage. Store the run as `window.__run = (async () => …)()` and poll it instead of re-running.
- measure.js runs the state list twice (dark, then light): a demo with several fields needs a reset step at the start of `STATES`, or the light pass starts from the dark pass's end state.
- Dependent clicks need a render in between: ticking tasks back-to-back in one synchronous block leaves the next one still `disabled`, and the click silently does nothing. `await` a frame/timer between them.
- `el.click()` works on controls even while CSS has `pointer-events: none` on them; don't conclude "clickable when closed" from it.

## Keyboard from the browser tool
- The browser tool's keypress (at least Paseo's) sends synthetic `keydown`/`keyup`. They do not activate a native `<button>` (no `click`), and focus moved by its Tab is not `:focus-visible`. So "Enter does nothing" can be the tool. Run the same synthetic step on upstream: if upstream also does nothing, both rely on native button activation — that is a match.
- To test focus-dependent behavior, call `el.focus()` and check `el.matches(':focus-visible')` on both sides before comparing.

- measure.js doesn't snapshot `::before`/`::after` styles. For items whose look lives in pseudo-elements (Skeleton's sheen), add the pseudo styles to the snapshot and match keyframes by the component prefix.
- A preview with several component roots (Rating: thumbs, stars, read-only stars): set `ROOT` to the preview wrapper. measure.js then also collects keyframes by the names actually used in the subtree.
- A demo that remounts its component every round (`key={round}`) leaves a script holding a dead root. Re-query the root on each poll, or click/type the demo into a known state first so measurements don't depend on where the loop was.

- Some demos stop self-playing only on trusted (real) input; synthetic events in the scripts don't stop them (Rate Limit Planner). Stop it with one real browser-tool click on a control, then reset state with the keyboard.
- Paseo snapshots stop at 1500 nodes, so the catalog sidebar hides the component's refs. Hide the page's `<nav>` (`document.querySelectorAll('nav').forEach(n => n.style.display = 'none')`) before snapshotting to get click refs.
- **Hover-only styles**: compare the live CSS rule text of the block on both pages, normalised per selector (minified hex colours, `ms` vs `s`). That proves `:hover` looks match where synthetic events can't trigger them.
- **Static items** (no interaction): give behavior.js harmless selectors (no popover, no focus parts) and read roles/attributes in `observe`. Differences on wrapper elements that only inherit upstream's body styles (13px text, its font list) are noise as long as no text element differs.
- Synthetic events can't trigger CSS `:hover`; hover-only styles stay "inferred" unless you use the browser tool's real hover (which scrolls the page and can leave the pointer parked on something).
- Wide components: the local preview stage is narrower than upstream's (e.g. < 760px); pin the root width on both sides before measuring.
- Ids from `Date.now()` / `useId` in added items differ between runs; the diff can't avoid them — explain them.

- Synthetic `pointerdown` makes `setPointerCapture` throw (no active pointer), silently aborting drag handlers partway. Stub `Element.prototype.setPointerCapture = () => {}` (and `releasePointerCapture`) before checking mid-drag state.
- Tailwind's preflight also gives `<code>`/`<kbd>`/`<pre>` a monospace font stack; when upstream lets them inherit, add `code { font: inherit }` (scoped to the block).
- Upstream CSS may rely on browser default button padding (1px 6px) that Tailwind's preflight zeroes locally; restore it with a zero-specificity `:where(...)` rule when boxes are off by exactly that.
- The React lint's `react-hooks/purity` rule rejects `Date.now()` even inside event handlers defined in the component body; use a counter ref for ids.
- Upstream code sometimes breaks this repo's React lint rules (refs written during render, setState in effects). Fix with layout effects / state maps, then re-run the behavior checks after the change.

- React `onMouseEnter`/`onMouseLeave` (not pointer) are built from `mouseover`/`mouseout` the same way: send `mouseover` without `relatedTarget`, and when moving between parts send the previous part's `mouseout` with `relatedTarget` = the next part.
- A demo that pauses only on keyboard focus can't be stopped from a background tab. Patch `window.setTimeout` to hold the demo's step delays (e.g. 1500/3600 ms) and run the held callback to advance it — identically on both sides.
- Infinite animations make computed styles timing-dependent. measure.js (FREEZE = true) pauses infinite animations at 0 and finishes finite ones before each snapshot.
- Components sized by ResizeObserver render nothing in a tab that stopped rendering (a reused Paseo tab can). Check `await new Promise(r => requestAnimationFrame(r))` resolves before measuring; otherwise open a new tab.

## Things that look like bugs but are environment
- **Paseo `browser_new_tab` with a URL can time out**: open a tab without a URL, then `browser_navigate` it. Under heavy parallel load it can time out for minutes; wait ~2–3 minutes and retry.
- **The local catalog's theme is the visitor's choice** (`body.light`/`body.dark`, remembered across loads). measure.js now forces `.dark` on `<html>` for the dark pass; any ad-hoc probe must do the same, or "dark" is silently light.
- **Fonts differ**: the local `/catalog/inter.woff2` isn't the file affectui.com serves, so text above ~14px measures 1–1.5px narrower locally. Confirm with a direct text measurement, then call it noise.
- **Freezing a number roll mid-way**: replace `performance.now` and `requestAnimationFrame` with a hand-driven clock (same shim on both pages), hold the demo's loading timer, then advance in steps.
- **Dependencies on other catalog drafts**: if an upstream item embeds another component (Stat Card → Trend Chart) whose local port is still a draft, bundle a faithful copy inside the item's folder (and register it in `sourceFiles`) rather than importing the draft. Once the dependency is ported, import it (`../trend-chart`) and delete the copy.
- **Mount-time animations upstream**: affectui.com refuses iframes (`X-Frame-Options: DENY`), so to catch something that plays right after mount, run the evaluate immediately after navigate and poll every ~5 ms.
- **Driving an endless demo deterministically**: clear all intervals/timeouts, then set the demo's own `useState` hooks through the React fiber on the demo wrapper (Run Window: hook 0 = now, hook 1 = window). Or wait with a MutationObserver for a known tick, then clear timers once short crossfade timeouts (~360 ms) have finished.
- A demo that stops on `onPointerDownCapture`/`onKeyDownCapture` can be stopped with a synthetic `keydown` on the demo card itself, without changing any control's state.
- With a fake clock (timers, rAF, `performance.now`, `Date.now` all hand-driven), align frame timing and wall clock at a chosen point on both pages, or canvas bars and call timers drift. Compare canvas draw calls (patch the 2D context), not pixels.
- When patching `setTimeout` to hold a demo's timers, keep a reference to the real one for the harness's own `sleep()`, or the run never finishes.
- **Freezing a timer-driven demo at an exact state**: find its React component from the demo wrapper, run the effect cleanup that clears the timer, then set the state directly — identically on both pages.
- **Background Paseo tabs never paint**: screenshots of them are blank, and focus doesn't take. Do the screenshot comparison in a tab brought to the front only at the end, or say it wasn't done.
- **Background tabs stop painting once a newer tab exists**: no frames means ResizeObserver doesn't fire and CSS animations don't advance, so heights and animations come out wrong. Measure in a freshly opened tab and prove it paints (count `requestAnimationFrame` callbacks during the run).
- **Background tabs throttle timers to ~1 tick/s** and a non-painting tab freezes `document.timeline` (CSS animations/transitions stay at their start). For timer-driven demos, hold the demo's timers (patch `setTimeout`) and release them one at a time until the wanted state shows — same on both sides; a navigation in an old tab can take 55 s+ to mount, so prefer new tabs.
- **Timers and rAF in background tabs** run ~1/s, later ~1/min, and rAF not at all. Running the page's timers and rAF from a `MessageChannel` loop (same shim on both pages) keeps runs short and comparable.
- **The local "Support the project" modal** (FundingPrompt) can open in your tab and make the page inert, so `.focus()` silently fails. Close it first.
- **Silent reloads**: a page reloaded by another agent's edit drops a running script with no error. Check `performance.getEntriesByType("navigation")[0].type === "reload"` (or a `window.__run` that vanished) and re-run.
- **A 500 / full reload caused by another agent's half-written file** kills a running script. Check the page returns 200 and re-run.
- **One broken demo stalls the whole catalog** ("Loading component…" on every page) while another agent's file is mid-edit; a tab that loaded during that stays frozen after the fix — open a new tab instead of reloading.
- **Parallel ports hot-reload each other**: another agent's CSS edit triggers Fast Refresh of shared styles and restarts every CSS animation on the page mid-measurement. Re-run once before chasing an animation difference.
- **Making focus tests count in background tabs**: `el.focus()` moves focus but React's `onFocus` never fires there. Dispatch a `focusin` (and stub `:focus-visible` the same way on both pages) so the check proves something.
- **Focus events don't fire in background tabs**: a focus-driven check can come out "equal" on both sides without proving anything. Say so instead of counting it.
- **Preview wrapper widths differ** between affectui.com and the local catalog (846 vs 703px): boxes shift by a constant x offset. Measure relative to the component root, not the wrapper, when the wrapper is not the component.
- **`transparent` vs `rgba(0, 0, 0, 0)`** in keyframe text is the local CSS build normalising the colour; diff.mjs ignores it.
- **Tab zoom**: `devicePixelRatio` ≠ 1 on one tab (Paseo keeps per-origin zoom) gives 19.9976px vs 20px, 0.91px borders, ±1px boxes. Compare DPRs; ignore drift under ~0.15px. A brand-new tab can keep the zoom.
- **Real mouse over the component**: after `scrollIntoView`, the real pointer may sit on the card, so it looks open "by default" or reopens. Check `root.matches(':hover')` and say so instead of copying that state.
- **Tailwind preflight** locally sets `border-style: solid` on everything; with width 0 it is invisible. The diff ignores it.
- **Saving a component file during a local measurement** triggers Fast Refresh: the script keeps a dead root and every later snapshot is garbage. Don't edit while a run is in flight; navigate fresh and re-run.
- **Fast Refresh** keeps component state across edits; stale state made a working click look broken once. Reload the tab before re-measuring.
- **Dev server died** mid-session (connection refused): a background command started with the default timeout is stopped after 30 minutes, server included. Start it with the longest timeout; `lsof -iTCP:3000 -sTCP:LISTEN` when in doubt.
- **The user is using the browser too**: a tab you measured in was suddenly on `/docs#mcp`, and their pointer hovered the card mid-run. Measure in background tabs you opened; watch.js/behavior.js record `hovered` and the compare script warns.
- **`location.reload()` then evaluate immediately** can run the script on the old document, which the reload then kills — no result file. Use the browser tool's navigate for a fresh load, then evaluate.

## Extraction
- Diff the existing draft against the upstream file before rewriting: some drafts (Switch, Separator) are already exact and only need the demo rebuilt.
- Free items' **demos** are not in the `/r/<id>-clean.json` file; they live in the page's `assets/demo.clean-*.js` like Pro ones. Grep the loaded scripts for a demo class name.
- When walking `document.styleSheets`, recurse only into grouping rules (`@media`, `@container`, `@supports`, `@layer`): with CSS nesting support a plain style rule also has `cssRules`, and treating it as a group skips the rule itself.
- Converting the minified preview script (jsx-runtime calls) with Babel: rename components to PascalCase **before** turning `jsx(...)` calls into JSX, or lowercase names like `<ge>` become HTML tags.
- Real source first: free items via `https://www.affectui.com/r/<id>-clean.json` (curl it); Pro items via the page's loaded `assets/demo.clean-*.js`. Drafts in this repo were often far off (wrong root tag and class names, invented CSS values, keyframes from memory, static demo) — replace rather than patch.
- Free items' upstream file injects CSS from a string. When converting to `@apply` CSS, don't put `@keyframes` inside `@theme static`: Tailwind drops keyframes only referenced via `animation-name` (Rating lost `ui-rtgc-thumb-down`). Keep keyframes top-level.
- Don't keep local workarounds like `--aui-tw-*` custom properties plus `[style*=…]` rules: upstream writes the inline style directly (`style="width: 33px"`), and the attribute diff will flag it.
- `@keyframes` rules don't contain the class name; collect animation names from computed styles and pull those `CSSKeyframesRule`s (extract-upstream.js does this). If one is still missing, write it from the Motion docs.
- Upstream docs (API reference, Keyboard interactions, Accessibility, Motion, Responsive behavior) are in the page text even for Pro items; they are the spec for things CSS can't show.
- Values derived by formula (e.g. avatar hue from name) — brute-force candidate formulas in Node against all samples. Project Card: `[...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)`.
- Variants the preview never shows (e.g. status icons for red/gray tones) can't be extracted — design them in the same style and tell the user they're inferred.

## Behaviors that differed after a "looks identical" build
These were all found by measuring, not by looking:
- Root tag `div` vs `section`, an extra `aria-label` on the root.
- Caption with `<b>` around the name, plus the `.ui-xxx b` rule.
- `data-x="true"` vs upstream `data-x=""` (Project Card). Other items do render `"true"` upstream (Running Now) — copy upstream's expression, don't apply `flag()` blindly.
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

## Bugs that measuring can't see (found by code review after ten "1:1" ports)
Measurements only cover the states the demo reaches. A review of the ported code still found these — check for the same classes before calling a port done; fix them even if upstream has them, as long as the demo states stay identical, and say so:
- Compact number formatting that rounds per unit ("1000", "10.0k", "1000k"): round once, then move up a unit when it reaches 1000.
- Time formatting that floors minutes but rounds seconds separately ("1m 60s"). Round once, then split.
- Index `- 1` on an empty/zero position producing `NaN` that flows into SVG paths (nothing renders).
- Controlled number inputs that coerce `""` to the minimum on every keystroke, so a field can't be cleared and retyped. Keep a string draft; commit valid values.
- Clamping with `min > max` silently returning `max` (a run moved into the past).
- "Copied" shown and `onCopy` fired when the clipboard write failed or `navigator.clipboard` is missing; un-awaited promises inside try/catch.
- A capture-phase window `scroll` listener that re-measures a popover also fires when the popover itself scrolls, and can snap it back to the highlighted row, undoing the user's wheel scroll. Test: set `scrollTop`, dispatch `scroll`, read `scrollTop` back.
- **Testing popover edge placement**: don't move the demo with `position: fixed` (ancestors and window sizes differ between the pages). Stub the trigger's `getBoundingClientRect`, `documentElement.clientWidth` and `innerHeight` identically on both sides. Very short windows (< ~140px) push some upstream popovers off-screen.
- Clamps for popover position with `min > max` on narrow viewports (list wider than the screen) push it off-screen; also narrow it to fit.
- Normalising one side of a comparison only (file paths vs agent paths).
- Dedupe refs that never resync when a controlled parent refuses a change.
- Collapsed panels clipped with `0fr` + `overflow: hidden` but still focusable — add `inert`.
- Ref maps keyed by id never pruned, so a reused id resumes an old timer.

## Screens
- `src/catalog/code/screens/app-shell/` exports the shell (`AppShell`, `layout="inset"|"flat"`), hooks (`useWorkArea`, `useShellWorkArea`, `useToast`), building blocks (`EmptyState`, `Spinner`, `Skeleton`, `Loading`, `WorkspacePanel`, `SectionHead`, `BarPick`, `SearchField`, `SortButton`, `ViewToggle`, `Tabs`, `FilterButton`, `MenuSelect`, `ShellMenu`, `ShellPopover`, `TemplateCard`, `Wireframe`, `Flag`, `Icon`), sample data and icons; `demo.tsx` exports `ScreenStage` and `useScreenNavigate`. Check what it already provides before building anything in a screen.
- The shell's CSS loads after the free components' global CSS (catalog-styles.css), so equal-specificity ties resolve the other way round than upstream; compare computed styles, not just rules.
- A broken import in one screen 500s the whole catalog for every agent — keep the folder compiling at all times (write new files before switching imports).
- TAG prefixes collide (`app-shell-*` also matches `app-shell-flat-*`); clean up only exact file names.
- Some components marked done before this port effort are older than what upstream's screens use (chat-composer lacks `tray`/`foot`; dropdown-menu positions via `--aui-tw-*` and doesn't follow its trigger). Work around inside the screen (e.g. `data-tray="off"` + CSS) and report it; don't edit `done` components without the owner's go-ahead.
- `agent-chat/chat.tsx` holds the chat thread upstream shares between agent-chat and assistant-home; reuse it from `../agent-chat/chat` rather than rebuilding it.
- A scrollbar's width depends on tab zoom, shifting everything inside a scrolling panel — noise.
- Size both tabs to the same CSS viewport before measuring screens: Paseo `browser_resize` sets device pixels, so with different tab zoom the CSS viewports differ and menus flip sides.
- Tailwind's preflight also zeroes h1–h6 sizes and removes list bullets; upstream screens rely on the browser defaults. measure.js doesn't record `list-style`, so only a screenshot catches missing bullets — restore them with zero-specificity rules in the screen's CSS.
- A component rule that upstream's own later CSS overrides (e.g. Skeleton over `.ui-prg-skel-mark { position: absolute }`) may win locally because load order differs; wrap the screen rule in `:where()` to reproduce upstream's result.
- `agent-chat-rail/thread.tsx` is upstream's Agent Thread chunk (faithful conversion); `screens/agent-thread` and any other screen showing that thread import it from `../agent-chat-rail/thread`.
- Shell icons re-exported from the untyped chunk need `as unknown as HugeIcon`.
- Resizing `.screen-stage` makes ScreenStage's ResizeObserver re-apply its scale; wait ~500 ms before forcing `scale(1)`. Match `innerWidth` on both tabs — menus clamp to the viewport.
- Loading/empty screen states: the local catalog has no state toolbar; screens read `?state=loading|empty`.
- A screen's own code is in `assets/demo-*.js`; the `component.clean-*.js` chunks are the components it embeds.
- With `ROOT = .ui-as`, measure.js's keyframe filter (prefix match) also lists unrelated shell keyframes — ignore keyframes the screen never uses.
- `files/folders.tsx` exports `sampleFolders`, `FolderItem`, `FolderFile`, `FileType`, `FolderMark` (pass `ui-as-folder-head__mark`) and `SquareLock02Icon`; `screens/folder` imports them from `../files/folders`.
- Settings screens: `settings-general/settings-layout.tsx` exports `SettingsShell({ active, ...AppShellProps })`, `settingsGroups`, the skeleton parts (`SettingsSkeletonCard/Row/Line/Control/Switch/Ghost/Area`) and the settings icons. Upstream keeps the shared settings code in the Settings Profile chunk with its own `ui-sp-*` row CSS.
- Same-scale screenshots of a screen: move `.screen-stage` to `<body>` (position: fixed fails inside the transformed catalog page).
- File uploads in tests: assign `input.files` from a `DataTransfer` and dispatch `change`.
- Paseo `browser_resize` takes device-ish pixels with a factor that isn't the tab's DPR: resize, read `innerWidth`, adjust until both tabs report the same CSS width.
- Settings rows: `settings-profile/settings-rows.tsx` exports `SettingsCard`, `SettingsRow`, `SettingsLabel`, `SettingsControl`, `SettingsHead`, `SettingsSelect` (all take `prefix`, default `"ui-sp"`) and re-exports `SettingsShell`, `settingsGroups` and the skeleton parts.
- Read a screen's `?state=` / `?folder=` with `useSearchParams` inside `<Suspense>`; a `useSyncExternalStore` with a no-op subscribe misses Next soft navigation (`router.push`).
- Upstream's stage toolbar "Data" menu (Sample · Loading · Empty) sits outside `.ui-as`; click it to reach those states upstream.
- A stray `}` in an upstream CSS string silently drops the next rule there; compare against the live stylesheet, not the string.
- Before importing a `done` component into a screen, diff it against the screen's own `component.clean-*.js` chunk: some are older than what upstream's screens load (chat-composer, dropdown-menu, kpi-chart). Keep a typed copy in the screen folder that reuses the component's CSS, and report it.
- The catalog loads every screen's CSS at once: an unscoped rule from another screen that loads later wins equal-specificity ties. Scope a screen's own overrides (`.ui-ss-badge.ui-spf-beta`, or `:where(.ui-xyz) …` for copies).
- Similar screen names don't mean shared code: check which chunks each screen loads before designing a shared file. Onboarding Website/Brand/Tone/Ready share upstream chunk `component-CsU2zNUK.js` (`ui-obw-*`, no AppShell); Onboarding itself doesn't.
- `prompt-explorer/ai-search.ts` holds the AI-Search shell setup (nav, workspace, plan) for AI-Search screens.

- Upstream screens sometimes measured dark during measure.js's light pass. The cause: the dark pass added `dark` to an `<html>` that had no class attribute, and the light pass never removed it. measure.js now restores the saved class and sets `data-theme="light"` on `<html>`. Keep that if you copy the script.
- Never write unscoped `.ui-as [data-skel]` rules. Every screen's CSS is loaded at once, so they leak into other screens' loading states. Target your own classes, e.g. `.ui-xx-row[data-skel]`.
- affectui.com can put `.dark` back on the page during measure.js's light pass. After `setTheme("light")`, check `document.documentElement.classList`. If `dark` comes back, remove it again before each snapshot.
- The "Agent / …" screens share nav and apps through `../agent-activity/agent-layout`, which exports AgentShell({active, inbox, ...AppShellProps}), agentNav, agentGroups (Tasks and Memory pass ["Settings"]), agentApps, AgentApp and AgentPage. Upstream has no shared chunk; each screen copies the same nav.
- Relative times come from Date.now(), so load both tabs within the same minute.
- To freeze a self-playing upstream demo, clear its intervals right after mount. If you override `requestAnimationFrame`, Paseo screenshots fail with "not painted" until you `delete window.requestAnimationFrame`.
- Upstream's Data menu doesn't remount the screen, so reload before measuring Loading or Empty. Its buttons have aria-label "Loading state" and "Empty state".
- Some upstream screens hoist a `<style>` tag, so their CSS loads before the catalog's. Locally, equal-specificity ties then go the other way. Fix them with `:where()` or a scoped selector. Also inline any `${}` constants the CSS strings use, and scope upstream's global `[data-faded]` rule.
- With `@ts-nocheck`, a missing import compiles and only crashes at runtime. To catch it, remove the pragma on a temporary copy and grep tsc's output for TS2304.
- Never run `git stash` while other agents work in the same tree, because it stashes their uncommitted changes too.
- Screen menus clamp to the viewport, so they shift with the stage's x position. To compare them, pin `.screen-stage` to the same place on both sides. Locally, move it to `<body>`. Upstream, set `position: fixed` in place, because moving it breaks React's clicks.
