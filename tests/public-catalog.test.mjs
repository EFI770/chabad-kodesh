import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('index.html');
const content = JSON.parse(read('content.json'));
const legacyCatalog = JSON.parse(read('prices.json'));
const expectedOrder = ['barMitzvah', 'mezuzah', 'tefillin', 'tallit'];

function renderCatalog(items) {
  const nodes = { kodeshGrid: { innerHTML: 'fallback' }, sideList: { innerHTML: 'fallback' } };
  const source = html.slice(html.indexOf('function render(data)'), html.indexOf('async function init()'));
  const escape = html.slice(html.indexOf('function esc(s)'), html.indexOf('async function loadJson'));
  vm.runInNewContext(escape + source + '\nrender(data)', { $: id => nodes[id], data: { kodesh: { items } } });
  return nodes;
}

test('the public catalog has four offers and no product prices before JS loads', () => {
  const fallback = html.match(/id="kodeshGrid">([\s\S]+?)\n      <\/div>/)[1];
  assert.deepEqual([...fallback.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]), expectedOrder.map(key => content.kodesh.items[key].title));
  assert.equal((fallback.match(/https:\/\/wa\.me\//g) || []).length, 4);
  assert.doesNotMatch(html, /₪|למחירים|price-tag/);
  for (const items of [content.kodesh.items, legacyCatalog.items]) {
    assert.deepEqual(Object.keys(items).sort(), [...expectedOrder].sort());
    for (const item of Object.values(items)) assert.ok(!Object.hasOwn(item, 'price'));
  }
});

test('the live management content still renders the offers but cannot render price fields', () => {
  const items = Object.fromEntries(expectedOrder.map(key => {
    const { title, desc } = content.kodesh.items[key];
    return [key, { title, desc, price: 'HIDDEN-PRICE-₪' }];
  }));
  const rendered = renderCatalog(items);
  for (const node of Object.values(rendered)) assert.doesNotMatch(node.innerHTML, /HIDDEN-PRICE|₪/);
  assert.deepEqual([...rendered.kodeshGrid.innerHTML.matchAll(/<h3>([^<]+)<\/h3>/g)].map(m => m[1]), expectedOrder.map(key => items[key].title));
  for (const key of expectedOrder) {
    assert.ok(rendered.kodeshGrid.innerHTML.includes(encodeURIComponent('שלום, אשמח לפרטים על '+items[key].title)));
    assert.ok(rendered.sideList.innerHTML.includes(items[key].title));
  }
  assert.equal(renderCatalog({ barMitzvah: items.barMitzvah }).kodeshGrid.innerHTML, 'fallback');
  assert.match(html, /loadJson\('https:\/\/chabad-platform-preview\.efie770\.workers\.dev\/api\/t\/ratamim\/site'\)/);
  assert.match(html, /if\(data\) render\(data\)/);
});
