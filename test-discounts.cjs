const test = require('node:test');
const assert = require('node:assert/strict');
const discounts = require('./discount.js');

test('12.70% discount calculates a rounded final price', () => {
  assert.equal(discounts.discountedPrice(100, 12.70), 87.30);
  assert.equal(discounts.discountedPrice(199.99, 12.7), 174.59);
});

test('unknown prices stay unknown and do not affect totals', () => {
  assert.equal(discounts.discountedPrice(null, 12.7), null);
  assert.equal(discounts.totalOf([{ price: 100, discountPercent: 10 }, { price: null }]), 90);
});

test('discount applies only to selected purchases', () => {
  const source = [
    { id: 'a', price: 100, discountPercent: 0 },
    { id: 'b', price: 200, discountPercent: 0 },
    { id: 'c', price: null, discountPercent: 0 }
  ];
  const result = discounts.applyDiscount(source, ['b', 'c'], 12.7);
  assert.equal(result[0].discountPercent, 0);
  assert.equal(result[1].discountPercent, 12.7);
  assert.equal(result[2], source[2]);
  assert.equal(discounts.totalOf(result), 274.60);
});

test('zero percent clears an existing discount', () => {
  const result = discounts.applyDiscount([{ id: 'a', price: 80, discountPercent: 25 }], ['a'], 0);
  assert.equal(result[0].discountPercent, 0);
  assert.equal(discounts.totalOf(result), 80);
});

test('invalid discount percentages are rejected', () => {
  assert.throws(() => discounts.normalizePercent(-0.01), RangeError);
  assert.throws(() => discounts.normalizePercent(100.01), RangeError);
  assert.throws(() => discounts.normalizePercent('not a number'), RangeError);
});
