const test = require('node:test');
const assert = require('node:assert/strict');
const { priceOrder, NEW_YEAR_COMBO } = require('../utils/pricing');

const natural = { id: 'natural', name: 'Natural Finish', priceOffset: 0 };
const black = { id: 'black', name: 'Shadow Black', priceOffset: 100 };
const products = {
  regular: { _id: 'regular', name: 'Pro Series Regular Parallettes', basePrice: 1499, colors: [natural, black] },
  mini: { _id: 'mini', name: 'Mini Parallettes', basePrice: 799, colors: [natural, black] },
  shena: { _id: 'shena', name: 'SHENA PUSHUP BOARD', basePrice: 1399, colors: [natural] },
};
const find = async (id) => products[id] || null;
const line = (productId, price, quantity = 1, color = 'Natural Finish') => ({ productId, price, quantity, color });
const price = (items, totalAmount, state = 'Tamil Nadu', now) => priceOrder({ items, totalAmount, state }, find, now);
const combo = [line('regular', 1499), line('shena', 1399), line('mini', 0)];
const changed = { code: 'PRICE_CHANGED', status: 409 };
const invalid = { code: 'INVALID_ORDER', status: 400 };

test('accepts the totals checkout shows', async () => {
  assert.equal((await price([line('mini', 799)], 849)).total, 849);
  assert.equal((await price([line('mini', 899, 2, 'Shadow Black')], 1958, 'Kerala')).units.length, 2);
  assert.deepEqual((await price(combo, 3028)).units.map((u) => u.price), [1499, 1399, 0]);
  assert.equal((await price(combo, 3178, 'Kerala')).total, 3178);
});

test('rejects tampered prices and totals', async () => {
  await assert.rejects(price([line('regular', 1)], 81), changed);
  await assert.rejects(price([line('regular', 1499)], 1), changed);
  await assert.rejects(price([line('regular', 0)], 80), changed);
  await assert.rejects(price([line('regular', 1499, 1, 'Shadow Black')], 1579), changed);
  for (const total of [undefined, null, NaN, '1579', -1]) {
    await assert.rejects(price([line('regular', 1499)], total), changed);
  }
});

test('ignores a product name sent by the browser', async () => {
  const [unit] = (await price([{ ...line('regular', 1499), name: 'Mini' }], 1579)).units;
  assert.equal(unit.name, 'Pro Series Regular Parallettes');
});

test('allows a free Mini only when it has been earned', async () => {
  await assert.rejects(price([line('mini', 0)], 50), changed);
  await assert.rejects(price([line('regular', 1499), line('mini', 0)], 1629), changed);
  await assert.rejects(price([line('regular', 1499), line('shena', 1399), line('mini', 0, 2)], 3078), changed);
});

test('stops free Minis once the offer has ended', async (t) => {
  t.after(() => { NEW_YEAR_COMBO.endsAt = null; });
  NEW_YEAR_COMBO.endsAt = '2027-01-15T23:59:59+05:30';
  await price(combo, 3028, 'Tamil Nadu', Date.parse('2027-01-15T12:00:00+05:30'));
  await assert.rejects(price(combo, 3028, 'Tamil Nadu', Date.parse('2027-01-16T00:00:01+05:30')), changed);
});

test('rejects bad quantities, empty carts and unknown items', async () => {
  for (const quantity of [0, -1, 1.5, '1', undefined, 101]) {
    await assert.rejects(price([{ ...line('mini', 799), quantity }], 849), invalid);
  }
  await assert.rejects(price([], 0), invalid);
  await assert.rejects(price(undefined, 0), invalid);
  await assert.rejects(price([line('gone', 10)], 90), { code: 'PRODUCT_UNAVAILABLE' });
  await assert.rejects(price([line('mini', 799, 1, 'Gold')], 849), { code: 'PRODUCT_UNAVAILABLE' });
});
