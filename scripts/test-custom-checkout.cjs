const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(path, dependencies = {}) {
  const exports = {};
  const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(code, {
    exports, require: name => dependencies[name] || require(name),
    process, Request, Response, File, Uint8Array, URL, Number, FormData,
  });
  return exports;
}

const customization = load('src/lib/customization.ts');
const colors = load('src/lib/shop-colors.ts');
const calls = [];
const route = load('src/app/api/checkout/route.ts', {
  '@/lib/brand': { BRAND: { priceCents: 4999 } },
  '@/lib/shop-colors': colors,
  '@/lib/customization': customization,
  '@/lib/rate-limit': { clientKey: () => 'test', rateLimit: () => true },
  '@/lib/square': {
    getSquareConfig: () => ({ ready: true, locationId: 'test-location' }),
    squareFetch: async (_, init) => {
      calls.push(JSON.parse(init.body));
      return { payment_link: { url: 'https://example.test/checkout' } };
    },
  },
});
function json(body) {
  return new Request('http://localhost/api/checkout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}
function logo(file) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ variant: 'custom', kind: 'logo', quantity: '1', color: 'Green' })) data.set(key, value);
  if (file) data.set('logo', file);
  return new Request('http://localhost/api/checkout', { method: 'POST', body: data });
}

test('standard checkout uses server price, quantity, and selected color', async () => {
  assert.equal((await route.POST(json({ quantity: 2, color: 'Blue', price: 1 }))).status, 200);
  const item = calls.at(-1).order.line_items[0];
  assert.equal(item.base_price_money.amount, 4999);
  assert.equal(item.quantity, '2');
  assert.match(item.name, /Standard.*Blue/);
});
test('mixed-color orders preserve colors and quantities in separate line items', async () => {
  assert.equal((await route.POST(json({ quantity: 3, colors: ['Black', 'Green', 'Black'] }))).status, 200);
  const items = calls.at(-1).order.line_items;
  assert.equal(items.length, 2);
  assert.equal(items[0].metadata.color, 'Black');
  assert.equal(items[0].quantity, '2');
  assert.equal(items[1].metadata.color, 'Green');
  assert.equal(items[1].quantity, '1');
  assert.equal(items.reduce((total, item) => total + Number(item.quantity) * item.base_price_money.amount, 0), 14997);
});
test('per-rack colors must match quantity and use valid color names', async () => {
  for (const body of [
    { quantity: 2, colors: ['Black'] },
    { quantity: 1, colors: ['Unknown'] },
    { quantity: 1, colors: 'Black' },
  ]) assert.equal((await route.POST(json(body))).status, 400);
});
test('20-rack bulk orders preserve every color and full-price total', async () => {
  const colors = Array.from({ length: 20 }, (_, index) => index < 12 ? 'Black' : 'Green');
  assert.equal((await route.POST(json({ quantity: 20, colors }))).status, 200);
  const items = calls.at(-1).order.line_items;
  assert.equal(items.reduce((total, item) => total + Number(item.quantity), 0), 20);
  assert.equal(items.reduce((total, item) => total + Number(item.quantity) * item.base_price_money.amount, 0), 99980);
});
test('100-rack orders are supported at the configured limit', async () => {
  assert.equal((await route.POST(json({ quantity: 100, color: 'Black' }))).status, 200);
  assert.equal(calls.at(-1).order.line_items[0].quantity, '100');
});
test('custom name stores name/font and charges 59.99', async () => {
  const result = await route.POST(json({ variant: 'custom', kind: 'name', name: ' Maverick ', font: 'industry-bold', quantity: 1, color: 'Black' }));
  assert.equal(result.status, 200);
  const item = calls.at(-1).order.line_items[0];
  assert.equal(item.base_price_money.amount, 5999);
  assert.match(item.note, /Maverick.*Industry Bold/);
});
test('cart checkout preserves standard and individually customized lines with server pricing', async () => {
  const result = await route.POST(json({ items: [
    { color: 'Black', quantity: 2, kind: 'standard' },
    { color: 'Green', quantity: 1, kind: 'name', name: 'Maverick', font: 'industry-bold' },
    { color: 'Black', quantity: 1, kind: 'name', name: 'Ace', font: 'industry-book' },
  ] }));
  assert.equal(result.status, 200);
  const items = calls.at(-1).order.line_items;
  assert.equal(items.length, 3);
  assert.equal(items.find(item => item.metadata.customization === 'none').base_price_money.amount, 4999);
  const nameLines = items.filter(item => item.metadata.customization === 'name');
  assert.equal(nameLines.length, 2);
  assert.equal(nameLines.find(item => item.metadata.name === 'Maverick').base_price_money.amount, 5999);
  assert.match(nameLines.find(item => item.metadata.name === 'Ace').note, /Industry Book/);
});
test('cart checkout rejects invalid entries and totals above the rack limit', async () => {
  for (const items of [
    [],
    [{ color: 'Unknown', quantity: 1, kind: 'standard' }],
    [{ color: 'Black', quantity: 1, kind: 'custom' }],
    [{ color: 'Black', quantity: 1, kind: 'name', name: 'Ace', font: 'fake' }],
    [{ color: 'Black', quantity: 100, kind: 'standard' }, { color: 'Green', quantity: 1, kind: 'standard' }],
  ]) assert.equal((await route.POST(json({ items }))).status, 400);
});
test('custom checkout rejects missing choice, invalid name/font, and logo requests', async () => {
  for (const body of [
    { variant: 'custom' },
    { variant: 'custom', kind: 'name', name: ' ', font: 'industry-bold' },
    { variant: 'custom', kind: 'name', name: 'Test', font: 'fake' },
    { variant: 'custom', kind: 'logo' },
  ]) assert.equal((await route.POST(json(body))).status, 400);
});
test('checkout rejects invalid variants, quantities, and colors', async () => {
  for (const body of [{ variant: 'fake' }, { quantity: 1.5 }, { quantity: 0 }, { quantity: 101 }, { color: 'invalid' }]) {
    assert.equal((await route.POST(json(body))).status, 400);
  }
});
test('logo checkout rejects uploaded artwork', async () => {
  assert.equal((await route.POST(logo(new File(['not a png'], 'logo.png', { type: 'image/png' })))).status, 400);
});
test('logo checkout requires approval before creating a payment link', async () => {
  const before = calls.length;
  const result = await route.POST(logo(new File(['%PDF-1.7 test'], 'logo.pdf')));
  assert.equal(result.status, 400);
  assert.match((await result.json()).error, /approved/);
  assert.equal(calls.length, before);
});
