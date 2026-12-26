/* TallyTote discount calculations. Kept separate so the math can be tested without a browser. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.TallyToteDiscounts = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function normalizePercent(value) {
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0 || number > 100) {
      throw new RangeError('Discount percentage must be between 0 and 100.');
    }
    return Math.round((number + Number.EPSILON) * 100) / 100;
  }

  function discountedPrice(price, percent) {
    if (price === null || price === undefined || price === '') return null;
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount < 0) return null;
    const discount = normalizePercent(percent ?? 0);
    return Math.round((amount * (100 - discount) / 100 + Number.EPSILON) * 100) / 100;
  }

  function effectivePrice(item) {
    return discountedPrice(item && item.price, item && item.discountPercent);
  }

  function totalOf(items) {
    const cents = (Array.isArray(items) ? items : []).reduce((sum, item) => {
      const value = effectivePrice(item);
      return sum + (value === null ? 0 : Math.round(value * 100));
    }, 0);
    return cents / 100;
  }

  function applyDiscount(items, selectedIds, percent) {
    if (!Array.isArray(items)) throw new TypeError('Items must be an array.');
    const discount = normalizePercent(percent);
    const selected = new Set(Array.from(selectedIds || [], String));
    return items.map(item => {
      if (!selected.has(String(item.id)) || effectivePrice(item) === null) return item;
      return { ...item, discountPercent: discount };
    });
  }

  return Object.freeze({ normalizePercent, discountedPrice, effectivePrice, totalOf, applyDiscount });
});
