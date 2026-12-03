async () => {
  // Watch the preview WITHOUT touching it, to find self-playing choreography (Project Card: opens ~1.2 s after
  // mount, flips every 3.4 s). Then hover it once and keep watching, to learn whether touching stops it.
  // Evaluate on a freshly loaded page, upstream and local; results POST to receiver.mjs as <TAG>-watch-up / -local; compare with `node scripts/compare.mjs watch <TAG>`.
  // The call times out after ~15 s while the page keeps running: poll /tmp/affect-compare for the file.
  // ---- edit here -----------------------------------------------------------------------------------------
  const TAG = "pcc"; // short unique id for this item: result files are <TAG>-up.json / <TAG>-local.json etc.
  const ROOT = ".ui-pcc";
  const UNTOUCHED_MS = 15000; // at least two full cycles of whatever you suspect
  const TOUCHED_MS = 8000;
  // What to record on every change: attributes of the root plus a few parts that show the choreography.
  const read = (root) => ({
    attrs: [...root.attributes].filter((a) => a.name.startsWith("data-") || a.name.startsWith("aria-")).map((a) => `${a.name}=${a.value}`).join(" "),
    caption: root.querySelector(".ui-pcc__caption")?.textContent ?? "",
    hot: [...root.querySelectorAll("[data-hot],[data-on],[aria-pressed='true'],[aria-checked='true']")].map((e) => (e.getAttribute("class") || e.tagName).split(" ")[0]).join(","),
  });
  // ----------------------------------------------------------------------------------------------------------
  const name = `${TAG}-watch-${location.host.includes("affectui") ? "up" : "local"}`;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 100 && !document.querySelector(ROOT); i++) await sleep(50);
  const root = document.querySelector(ROOT);
  const t0 = performance.now();
  const log = [];
  let last = "";
  const poll = window.setInterval(() => {
    const now = JSON.stringify(read(root));
    if (now !== last) {
      // `wall` lets you check for a wall-clock phase: transitions landing on the same `Date.now() % period`.
      log.push({ t: Math.round(performance.now() - t0), wall: Date.now(), hovered: root.matches(":hover"), ...JSON.parse(now) });
      last = now;
    }
  }, 20);
  await sleep(UNTOUCHED_MS);
  log.push({ t: Math.round(performance.now() - t0), event: "HOVER" });
  root.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
  await sleep(TOUCHED_MS / 2);
  log.push({ t: Math.round(performance.now() - t0), event: "LEAVE" });
  root.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, pointerType: "mouse", relatedTarget: document.body }));
  await sleep(TOUCHED_MS / 2);
  window.clearInterval(poll);
  const res = await fetch(`http://127.0.0.1:3999/?name=${name}`, { method: "POST", body: JSON.stringify(log) });
  return `${name}: ${await res.text()} (${log.length} changes)`;
}
