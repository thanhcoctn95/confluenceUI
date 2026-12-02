async () => {
  // Evaluate this whole function on an affectui.com item page (pass the file contents as the function).
  // Returns the preview root's HTML, every CSS rule for it (incl. @container/@media and the @keyframes it uses)
  // and the docs text. Everything is also stashed on window.__affect so large results can be read in slices,
  // e.g. `() => window.__affect.css.slice(0, 7000)`.
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // The component root is the outermost element whose class is a bare `ui-<prefix>` block name.
  let root = null;
  for (let i = 0; i < 40 && !root; i++) {
    root = [...document.querySelectorAll("main [class]")].find((el) =>
      [...el.classList].some((c) => /^ui-[a-z0-9]+$/.test(c)) && !el.parentElement.closest("[class*='ui-']"));
    if (!root) await sleep(250);
  }
  if (!root) return { error: "No ui-* root found in the preview" };
  const block = [...root.classList].find((c) => /^ui-[a-z0-9]+$/.test(c));

  // Keyframes used anywhere in the subtree (rules for @keyframes never contain the class name).
  const keyframes = new Set();
  for (const el of [root, ...root.querySelectorAll("*")]) {
    for (const name of getComputedStyle(el).animationName.split(",")) if (name.trim() !== "none") keyframes.add(name.trim());
  }

  const out = [];
  const walk = (rules, depth) => {
    for (const rule of rules) {
      if (rule instanceof CSSKeyframesRule) {
        if (keyframes.has(rule.name) || rule.name.includes(block)) out.push(rule.cssText);
      } else if (rule.cssRules && !rule.selectorText) {
        const start = out.length;
        walk(rule.cssRules, depth + 1);
        const inner = out.splice(start);
        if (inner.length) out.push(`${rule.cssText.split("{")[0].trim()} {\n${inner.join("\n")}\n}`);
      } else if (rule.cssText && rule.cssText.includes(block)) {
        out.push(rule.cssText);
      }
    }
  };
  for (const sheet of document.styleSheets) {
    try { walk(sheet.cssRules, 0); } catch { /* cross-origin sheet */ }
  }

  const text = (document.querySelector("main") ?? document.body).innerText;
  const docsStart = text.indexOf("When to use");
  const docs = docsStart >= 0 ? text.slice(docsStart, text.indexOf("Related", docsStart) > 0 ? text.indexOf("Related", docsStart) : undefined) : "";

  window.__affect = {
    block,
    rootTag: root.tagName.toLowerCase(),
    html: root.outerHTML,
    css: out.join("\n"),
    keyframes: [...keyframes],
    docs,
    hovered: root.matches(":hover"),
  };
  const { html, css } = window.__affect;
  return { block, rootTag: window.__affect.rootTag, hovered: window.__affect.hovered, keyframes: [...keyframes], htmlLength: html.length, cssLength: css.length, docsLength: docs.length, htmlStart: html.slice(0, 3000) };
}
