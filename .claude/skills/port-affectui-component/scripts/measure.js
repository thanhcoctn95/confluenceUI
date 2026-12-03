async () => {
  // Measurement harness. Copy, edit ROOT and STATES, then evaluate the SAME function on the upstream tab and the
  // local tab. Each run walks the component through STATES in dark and light theme, snapshots every element under
  // the root after each step, and POSTs the result to scripts/receiver.mjs as <TAG>-up.json / <TAG>-local.json.
  // The evaluate call will usually time out (~15 s) while the page keeps running: poll for the file instead.
  // ---- edit here -----------------------------------------------------------------------------------------
  const TAG = "pcc"; // short unique id for this item: result files are <TAG>-up.json / <TAG>-local.json etc.
  const ROOT = ".ui-pcc"; // the component's root block class
  // Each step gets the helpers and runs after the previous one; a snapshot is taken after each step.
  // Steps run in order, so undo what a step changed when the next one needs a clean slate.
  const STATES = [
    ["closed", async () => {}],
    ["hoverOpen", async ({ root, hover }) => { hover(root); }],
    ["popoverOpen", async ({ q }) => { q(".ui-pcc__status").click(); }],
    ["popoverClosed", async ({ q }) => { q(".ui-pcc__status").click(); }],
    ["hoverPerson", async ({ q, hover }) => { hover(q(".ui-pcc__member", 0)); }],
    ["hoverRow", async ({ q, hover, unhover }) => { unhover(q(".ui-pcc__member", 0)); hover(q(".ui-pcc__task", 3)); }],
    ["toggled", async ({ q, unhover }) => { unhover(q(".ui-pcc__task", 3)); q(".ui-pcc__task", 3).click(); }],
    ["closedAgain", async ({ root, q, leave }) => { q(".ui-pcc__task", 3).click(); leave(root); }],
  ];
  const SETTLE_MS = 900; // longer than the component's slowest transition
  const FREEZE = true; // before each snapshot: pause infinite animations at 0, finish finite ones
  // ----------------------------------------------------------------------------------------------------------

  const name = `${TAG}-${location.host.includes("affectui") ? "up" : "local"}`;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 40 && !document.querySelector(ROOT); i++) await sleep(250);
  await sleep(800);
  const root = document.querySelector(ROOT);
  root.scrollIntoView({ block: "center" });

  // React emulates enter/leave from pointerover/pointerout. Without relatedTarget React treats the pointer as
  // coming from outside the page, so this works whether or not <body> is React-rendered.
  const hover = (el) => {
    el.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    el.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
  };
  // Leaving a part: the pointer moves back onto the component root, like a real mouse moving between parts.
  // (A pointerout without relatedTarget means "left the window" and React would also leave every ancestor.)
  const unhover = (el) => {
    el.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse", relatedTarget: el === root ? document.body : root }));
    el.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
  };
  // Leaving the whole component: the pointer moves to <body>.
  const leave = (el) => {
    el.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse", relatedTarget: document.body }));
    el.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));
  };
  const key = (el, k) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  const q = (sel, i = 0) => root.querySelectorAll(sel)[i];

  const PROPS = ["display", "position", "padding", "margin", "gap", "font-family", "font-size", "font-weight", "line-height", "letter-spacing", "color", "background-color", "background-image", "border-radius", "box-shadow", "border-top-width", "border-top-color", "opacity", "transform", "stroke", "stroke-width", "fill", "stroke-dasharray", "stroke-dashoffset", "pointer-events", "cursor", "white-space", "overflow", "text-overflow", "z-index", "transition", "animation-name", "visibility", "text-align", "font-variant-numeric", "grid-template-rows", "max-width", "max-height", "flex", "align-items", "justify-content", "outline-style"];
  const snap = () => {
    if (FREEZE) {
      for (const a of root.getAnimations({ subtree: true })) {
        try {
          if (a.effect?.getComputedTiming().iterations === Infinity) { a.pause(); a.currentTime = 0; } else a.finish();
        } catch { /* already finished or not finishable */ }
      }
    }
    const rr = root.getBoundingClientRect();
    return [...root.querySelectorAll("*"), root].map((el) => {
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      const attrs = {};
      for (const a of el.attributes) if (!["id", "aria-controls", "aria-labelledby", "aria-describedby", "class"].includes(a.name)) attrs[a.name] = a.value;
      const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join("").trim();
      const style = {};
      for (const p of PROPS) style[p] = cs.getPropertyValue(p);
      return { tag: el.tagName.toLowerCase(), cls: el.getAttribute("class") || "", attrs, text, rect: [r.x - rr.x, r.y - rr.y, r.width, r.height].map((v) => Math.round(v * 2) / 2), style };
    });
  };

  // Themes: the component reads `.dark` / `[data-theme="dark"]` on any ancestor.
  const ancestors = [document.documentElement, document.body];
  for (let p = root.parentElement; p; p = p.parentElement) ancestors.push(p);
  const saved = ancestors.map((el) => [el, el.getAttribute("class"), el.getAttribute("data-theme")]);
  // Force each theme explicitly: the local catalog keeps the visitor's choice (body.light / body.dark), so the
  // page's own state may be light; relying on it would make the "dark" pass a second light pass.
  const setTheme = (theme) => {
    for (const [el, cls, dt] of saved) {
      if (theme === "dark") {
        cls === null ? el.removeAttribute("class") : el.setAttribute("class", cls);
        dt === null ? el.removeAttribute("data-theme") : el.setAttribute("data-theme", dt);
        if (el === document.documentElement) el.classList.add("dark");
      } else {
        // Restore from the saved value: the dark pass may have added `dark` to an element that had no class.
        cls === null ? el.removeAttribute("class") : el.setAttribute("class", cls.split(" ").filter((c) => c !== "dark").join(" "));
        if (dt === "dark") el.setAttribute("data-theme", "light");
        if (el === document.documentElement) el.setAttribute("data-theme", "light");
      }
    }
  };

  // Keyframes the component uses: compared too, since computed styles only show the animation name.
  const block = ROOT.replace(/^\./, "");
  // Names used anywhere in the subtree (covers a wrapper ROOT with several components) plus the block's own.
  const used = new Set();
  for (const el of [root, ...root.querySelectorAll("*")]) for (const n of getComputedStyle(el).animationName.split(",")) if (n.trim() !== "none") used.add(n.trim());
  const keyframes = {};
  const walk = (rules) => { for (const r of rules) { if (r instanceof CSSKeyframesRule) { if (r.name.startsWith(block) || used.has(r.name)) keyframes[r.name] = r.cssText.replace(/\s+/g, " "); } else if (r.cssRules) walk(r.cssRules); } };
  for (const sheet of document.styleSheets) { try { walk(sheet.cssRules); } catch { /* cross-origin */ } }

  const results = { meta: { dpr: devicePixelRatio, url: location.href, startedHovered: root.matches(":hover"), keyframes } };
  // Previews may animate themselves until touched (Project Card opens/closes every 3.4 s). Touch it once so
  // every snapshot is deterministic.
  hover(root);
  await sleep(300);
  leave(root);
  await sleep(SETTLE_MS);
  for (const theme of ["dark", "light"]) {
    setTheme(theme);
    await sleep(400);
    const states = {};
    for (const [stateName, step] of STATES) {
      await step({ root, q, hover, unhover, leave, key, sleep });
      await sleep(SETTLE_MS);
      states[stateName] = snap();
    }
    results[theme] = states;
    leave(root);
    await sleep(SETTLE_MS);
  }
  setTheme("dark");
  const res = await fetch(`http://127.0.0.1:3999/?name=${name}`, { method: "POST", body: JSON.stringify(results) });
  return `${name}: ${await res.text()}`;
}
