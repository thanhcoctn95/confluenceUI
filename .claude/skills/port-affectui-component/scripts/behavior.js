async () => {
  // Behavior checks the style harness can't see: Escape order and where focus lands, focus vs hover,
  // touch vs mouse, clicks outside, and the layout at a narrow width. Evaluate the SAME function on the upstream
  // and local tabs (fresh loads); results POST as <TAG>-behavior-up / -local; compare them with
  // `node scripts/compare.mjs behavior <TAG>`. Every step is synthetic on purpose and identical on both sides — a
  // difference means the components differ, not the test.
  // ---- edit here -----------------------------------------------------------------------------------------
  const TAG = "pcc"; // short unique id for this item: result files are <TAG>-up.json / <TAG>-local.json etc.
  const ROOT = ".ui-pcc";
  const TOGGLE = ".ui-pcc__toggle"; // what opens/closes the component (click)
  const INNER = ".ui-pcc__task"; // a focusable that only exists/works while open
  const POPOVER = { trigger: ".ui-pcc__status", item: ".ui-pcc__option", isOpen: (root) => root.querySelector(".ui-pcc__fold--status")?.hasAttribute("data-open") };
  const FOCUS_PARTS = [".ui-pcc__task", ".ui-pcc__member"]; // parts whose hover effect may mirror focus
  const NARROW = 260; // px, below the component's container-query breakpoint
  const isOpen = (root) => root.hasAttribute("data-open");
  // A short readout of everything that hover/focus may change.
  const observe = (root) => ({
    caption: root.querySelector(".ui-pcc__caption")?.textContent ?? "",
    marked: [...root.querySelectorAll("[data-hot],[data-on],[data-off],[data-dim]")].map((e) => (e.getAttribute("class") || e.tagName).split(" ")[0]).join(","),
  });
  // ----------------------------------------------------------------------------------------------------------
  const name = `${TAG}-behavior-${location.host.includes("affectui") ? "up" : "local"}`;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 100 && !document.querySelector(ROOT); i++) await sleep(50);
  await sleep(600);
  const root = document.querySelector(ROOT);
  root.scrollIntoView({ block: "center" });
  const q = (sel, i = 0) => root.querySelectorAll(sel)[i];
  const focusName = () => {
    const a = document.activeElement;
    if (!a || a === document.body) return "body";
    if (!root.contains(a)) return `outside:${a.tagName.toLowerCase()}`;
    return (a.getAttribute("class") || a.tagName).split(" ")[0];
  };
  const keydown = (el, key) => el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  const pointer = (el, type, pointerType, relatedTarget) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType, relatedTarget }));
  const outside = document.querySelector("h1") ?? document.body;
  const state = () => ({ open: isOpen(root), popover: POPOVER ? Boolean(POPOVER.isOpen(root)) : null, focus: focusName(), ...observe(root) });
  const settle = () => sleep(450);
  // Stop self-playing demos, then make sure we start closed.
  const reset = async () => {
    document.activeElement?.blur?.();
    pointer(root, "pointerover", "mouse");
    await sleep(150);
    pointer(root, "pointerout", "mouse", document.body);
    await settle();
    if (isOpen(root)) { q(TOGGLE).click(); await settle(); }
  };
  const r = {};

  await reset();
  r.start = state();

  pointer(root, "pointerover", "touch");
  await settle();
  r.touchOverOpens = state();
  await reset();

  q(TOGGLE).click();
  await settle();
  r.clickToggleOpens = state();
  const inner = q(INNER);
  inner.focus();
  r.innerFocusVisible = inner.matches(":focus-visible");
  keydown(inner, "Escape");
  await settle();
  r.escapeFromInner = state();
  await reset();

  if (POPOVER) {
    q(TOGGLE).click();
    await settle();
    q(POPOVER.trigger).click();
    await settle();
    r.popoverOpens = state();
    const item = q(POPOVER.item);
    item.focus();
    keydown(item, "Escape");
    await settle();
    r.escapeFromPopover = state();
    keydown(document.activeElement && root.contains(document.activeElement) ? document.activeElement : root, "Escape");
    await settle();
    r.secondEscape = state();
    if (!isOpen(root)) { q(TOGGLE).click(); await settle(); }
    q(POPOVER.trigger).focus();
    keydown(q(POPOVER.trigger), "Escape");
    await settle();
    r.escapeFromHeadControl = state();
    await reset();
  }

  q(TOGGLE).click();
  await settle();
  for (const sel of FOCUS_PARTS) {
    const el = q(sel, 1) ?? q(sel);
    el.focus();
    await settle();
    r[`focus ${sel}`] = { focusVisible: el.matches(":focus-visible"), ...state() };
    el.blur();
    await settle();
  }
  pointer(outside, "pointerdown", "mouse");
  await settle();
  r.mouseDownOutsideCloses = state();
  await reset();

  q(TOGGLE).click();
  await settle();
  pointer(q(INNER), "pointerdown", "touch");
  await settle();
  r.touchInsideKeepsOpen = state();
  pointer(outside, "pointerdown", "touch");
  await settle();
  r.touchOutsideCloses = state();
  await reset();

  // Narrow: boxes and display of every element relative to the root.
  const width = root.style.width;
  root.style.width = `${NARROW}px`;
  q(TOGGLE).click();
  if (POPOVER) q(POPOVER.trigger).click();
  await sleep(900);
  const rr = root.getBoundingClientRect();
  r.narrow = [...root.querySelectorAll("*")].map((el) => {
    const b = el.getBoundingClientRect();
    const display = getComputedStyle(el).display;
    const cls = (el.getAttribute("class") || el.tagName.toLowerCase()).split(" ")[0];
    return display === "none" ? `${cls} hidden` : `${cls} ${[b.x - rr.x, b.y - rr.y, b.width, b.height].map((v) => Math.round(v)).join(",")}`;
  });
  root.style.width = width;
  await reset();

  r.meta = { dpr: devicePixelRatio, startedHovered: root.matches(":hover") };
  const res = await fetch(`http://127.0.0.1:3999/?name=${name}`, { method: "POST", body: JSON.stringify(r) });
  return `${name}: ${await res.text()}`;
}
