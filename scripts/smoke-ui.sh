#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const items = JSON.parse(readFileSync('public/catalog/components.json', 'utf8'));
const expected = { components: 162, screens: 51, blocks: 16, illustrations: 31, motion: 8 };
assert.equal(items.length, 268);
assert.equal(new Set(items.map(item => item.codePath)).size, items.length);
for (const [section, count] of Object.entries(expected)) {
  assert.equal(items.filter(item => item.section === section).length, count, section);
}
assert.equal(items.filter(item => item.access === 'free').length, 75);
const examples = readFileSync('src/app/catalog-examples.tsx', 'utf8');
for (const { id, name, section, codePath, access, stylePath, sourceFiles } of items) {
  assert.match(id, /^[a-z0-9-]+$/);
  assert.ok(name.trim());
  assert.equal(codePath, `/catalog/code/${section}/${id}/index.tsx`);
  if (access === 'free') {
    assert.ok(statSync(`src${codePath}`).size > 0, codePath);
    assert.equal(stylePath, `/catalog/code/${section}/${id}/index.css`);
    assert.ok(readFileSync(`src${stylePath}`, 'utf8').includes('@apply'), stylePath);
    assert.ok(examples.includes(`"${section}/${id}":`), `Missing preview: ${section}/${id}`);
  } else {
    assert.equal(access, 'pro');
    if (!sourceFiles) assert.ok(!stylePath && !readFileSync(`src${codePath}`, 'utf8').trim(), `Unexpected Pro source: ${codePath}`);
  }
}
JS

browser() { agent-browser --session "confluence-smoke-$$" "$@" >/dev/null; }
click() { browser find role button click --name "$1"; }
check() {
  agent-browser --session "confluence-smoke-$$" eval "Boolean($1)" | grep -qx true || {
    printf 'Assertion failed: %s\n' "$1" >&2
    exit 1
  }
}

trap 'browser close || true' EXIT
browser set viewport 1440 900
browser open "${1:-http://localhost:3000}/"
check "location.pathname === '/components'"
check "document.querySelectorAll('main article').length === 268"
browser wait --fn "Boolean(document.querySelector('[data-example=\"components/ai-answer\"]'))"
check "document.querySelector('[data-example=\"components/ai-answer\"] > div').getBoundingClientRect().right <= document.querySelector('main article').getBoundingClientRect().right"
check "document.documentElement.scrollWidth <= window.innerWidth"
browser select 'main select[aria-label="Section"]' screens
check "document.querySelectorAll('main article').length === 51"
browser select 'main select[aria-label="Section"]' all
click "Ready 79"
check "document.querySelectorAll('main article').length === 79 && [...document.querySelectorAll('main article')].every(card => card.innerText.split('\\n').includes('Ready'))"
click "Waiting 189"
check "document.querySelectorAll('main article').length === 189 && [...document.querySelectorAll('main article')].every(card => card.innerText.split('\\n').includes('Waiting'))"
check "!document.querySelector('main article button[aria-haspopup=dialog]')"
click "Free 75"
check "document.querySelectorAll('main article').length === 75"
browser fill 'input[type="search"]' "Badge"
check "document.querySelector('main [role=status]').textContent === '1 item'"
click "View code for Badge"
check "document.querySelector('dialog[open] h2').textContent === 'Badge'"
check "getComputedStyle(document.querySelector('dialog')).animationName === 'catalog-in'"
browser set media dark reduced-motion
check "matchMedia('(prefers-reduced-motion: reduce)').matches && getComputedStyle(document.querySelector('dialog')).animationName === 'none'"
browser wait --fn "document.querySelector('dialog pre code')?.textContent.includes('export function Badge')"
click "Tailwind CSS"
browser wait --fn "document.querySelector('dialog pre code')?.textContent.includes('@apply')"
click "Copy code"
browser wait --text "Code copied."
browser press Escape
check "!document.querySelector('dialog').open && document.activeElement.ariaLabel === 'View code for Badge'"
click "Save Badge"
check "document.querySelector('main [aria-label=\"Save Badge\"]')?.getAttribute('aria-pressed') === 'true'"
browser click 'nav[aria-label="Search results"] a[href="/components/badge"]'
browser wait --fn "location.pathname === '/components/badge'"
browser wait --fn "Boolean(document.querySelector('main [data-example=\"components/badge\"]'))"
check "(() => {
  const sidebar = document.querySelector('#catalog-sidebar');
  const dev = sidebar.querySelector('a[href=\"/manager\"]');
  const badge = sidebar.querySelector('a[href=\"/components/badge\"] span[title]');
  const buttons = [...document.querySelectorAll('[aria-label=\"Status for Badge\"] button')];
  return dev
    ? buttons.map(button => button.textContent.trim()).join(',') === 'Waiting,Pending,Ready,Free' && buttons.filter(button => button.getAttribute('aria-pressed') === 'true')[0]?.textContent.trim() === badge?.textContent.trim()
    : ['Waiting', 'Pending', 'Ready', 'Free'].includes(badge?.textContent.trim()) && buttons.length === 0;
})()"
browser reload
browser wait --fn "[...document.querySelectorAll('main button[aria-pressed=true]')].some(button => button.textContent.trim() === 'Save')"
click "Light theme"
check "document.body.classList.contains('light')"
browser click 'nav[aria-label="Library navigation"] a[href="/components"]:last-of-type'
browser wait --fn "document.querySelector('main h1').textContent === 'Saved components'"
check "document.querySelectorAll('main article').length === 1"
for width in 390 320; do
  browser set viewport "$width" 844
  check "document.documentElement.scrollWidth <= window.innerWidth"
done
click "Open menu"
check "document.querySelector('#catalog-sidebar').getAttribute('aria-modal') === 'true' && document.querySelector('main').inert"
check "document.activeElement.getAttribute('aria-label') === 'Close menu'"
browser press Control+k
check "document.activeElement.type === 'search'"
browser press Escape
check "!document.querySelector('main').inert && document.activeElement.getAttribute('aria-label') === 'Open menu'"
echo "Catalog smoke checks passed."
