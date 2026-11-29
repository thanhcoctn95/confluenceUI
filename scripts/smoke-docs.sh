#!/usr/bin/env bash
set -euo pipefail

browser() { agent-browser --session "confluence-docs-$$" "$@"; }
trap 'browser close >/dev/null || true' EXIT

origin=${1:-http://localhost:3000}
browser set viewport 1440 900 >/dev/null
browser open "$origin/components" >/dev/null
browser click 'aside a[href="/docs"]' >/dev/null
browser wait --fn 'document.querySelector("main h1")?.textContent === "Introduction"' >/dev/null
browser wait --fn 'document.querySelectorAll("main nav a[href^=\"#\"]").length === 3 && [...document.querySelectorAll("main nav a[href^=\"#\"]")].every(link => document.querySelector(link.hash))' >/dev/null
browser click 'main nav a[href="#installation"]' >/dev/null
browser wait --fn 'location.hash === "#installation" && document.querySelector("#installation").getBoundingClientRect().top < 60' >/dev/null
browser wait --text 'npx shadcn@latest add @confluence/badge' >/dev/null
browser find role button click --name 'Copy install command' >/dev/null
browser wait --text 'Copied to clipboard.' >/dev/null

browser set viewport 320 844 >/dev/null
browser open "$origin/docs" >/dev/null
browser wait --fn 'scrollY === 0 && document.documentElement.scrollWidth <= window.innerWidth' >/dev/null
browser find role button click --name 'Open menu' >/dev/null
browser wait --fn 'document.querySelector("[aria-controls=catalog-sidebar]").getAttribute("aria-expanded") === "true"' >/dev/null
browser click 'aside a[href="#mcp"]' >/dev/null
browser wait --fn 'location.hash === "#mcp" && document.querySelector("#mcp").getBoundingClientRect().top < innerHeight / 2 && document.querySelector("[aria-controls=catalog-sidebar]").getAttribute("aria-expanded") === "false"' >/dev/null

echo "Docs navigation, copy, and mobile checks passed."
