const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

test('launch screen has an independent four-second dismiss timer', () => {
  assert.match(html, /setTimeout\(dismissLaunchScreen,\s*4000\)/);
  assert.match(html, /animation:\s*launch-timeout\s+4s\s+linear\s+forwards/);
  assert.match(html, /@keyframes\s+launch-timeout/);
  assert.doesNotMatch(html, /setTimeout\(\(\)\s*=>\s*splash\.classList\.add\('is-gone'\),\s*5000\)/);
});

test('missing optional discount asset cannot abort app startup', () => {
  assert.match(html, /window\.TallyToteDiscounts\s*\|\|\s*\(\(\)\s*=>/);
  assert.doesNotMatch(html, /if\s*\(!discountMath\)\s*throw/);
});

test('service worker cache was bumped to refresh installed app shell', () => {
  assert.match(sw, /tallytote-shell-v7-future-clear/);
  assert.match(sw, /purchase-intelligence\.js/);
  assert.match(sw, /purchase-model\.json/);
});


test('fresh PWA identity is wired into the page and manifest assets exist', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  assert.match(html, /icon-192\.png/);
  assert.match(html, /Local intelligence ready/);
  assert.equal(manifest.theme_color, '#071a2c');
  for (const file of ['icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png']) {
    assert.ok(fs.statSync(path.join(root, file)).size > 100, `${file} should exist and be non-empty`);
  }
});

test('ambiguous combined totals are not silently written onto the final item', () => {
  assert.match(html, /parsed\.billTotal/);
  assert.match(html, /Add each item’s price separately/);
});


test('history summary keeps readable text on its dark card', () => {
  assert.match(html, /\.summary-card \.stat-value \{ color:#f6fdff; \}/);
});
