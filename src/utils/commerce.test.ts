import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotals,
  calculateSubtotal,
  canCustomerCancelOrder,
  canCustomerSubmitPayment,
  evaluateCoupon,
  filterAndSortProducts,
  formatCurrency,
  generateId,
  getDiscountPercent,
  getEffectivePrice,
  isValidSafeImageUrl,
  sanitizeText,
  slugify,
} from './commerce';

test('getEffectivePrice uses salePrice only when valid and lower than price', () => {
  assert.equal(getEffectivePrice(1000, 750), 750);
  assert.equal(getEffectivePrice(1000, 0), 1000);
  assert.equal(getEffectivePrice(1000, 1200), 1000);
  assert.equal(getEffectivePrice(1000, undefined), 1000);
});

test('getDiscountPercent computes rounded savings', () => {
  assert.equal(getDiscountPercent(2000, 1500), 25);
  assert.equal(getDiscountPercent(2000, 2000), 0);
  assert.equal(getDiscountPercent(0, 0), 0);
});

test('calculateSubtotal sums quantities safely', () => {
  const total = calculateSubtotal([
    { productId: 'p1', title: 'A', imageURL: '', categoryId: 'c1', unitPrice: 1200, regularPrice: 1500, quantity: 2 },
    { productId: 'p2', title: 'B', imageURL: '', categoryId: 'c1', unitPrice: 800, regularPrice: 800, quantity: 1 },
  ]);
  assert.equal(total, 3200);
});

test('evaluateCoupon handles percentage, fixed, expired, minSpend, and usage limits', () => {
  const now = new Date('2026-06-01T00:00:00Z');
  const pct = evaluateCoupon(
    { code: 'SAVE10', discountType: 'percentage', discountValue: 10, usageLimit: 10, usedCount: 1, isActive: true, expiryDate: '2027-01-01' },
    2000,
    now
  );
  assert.equal(pct.valid, true);
  assert.equal(pct.discount, 200);

  const fixed = evaluateCoupon(
    { code: 'FLAT500', discountType: 'fixed', discountValue: 500, minSpend: 1000, usageLimit: 5, usedCount: 0, isActive: true },
    1200,
    now
  );
  assert.equal(fixed.valid, true);
  assert.equal(fixed.discount, 500);

  const expired = evaluateCoupon(
    { code: 'OLD', discountType: 'fixed', discountValue: 100, usageLimit: 5, usedCount: 0, isActive: true, expiryDate: '2025-01-01' },
    1200,
    now
  );
  assert.equal(expired.valid, false);

  const maxed = evaluateCoupon(
    { code: 'FULL', discountType: 'percentage', discountValue: 20, usageLimit: 3, usedCount: 3, isActive: true },
    1200,
    now
  );
  assert.equal(maxed.valid, false);

  const lowSpend = evaluateCoupon(
    { code: 'MIN2K', discountType: 'fixed', discountValue: 300, minSpend: 2000, usageLimit: 10, usedCount: 0, isActive: true },
    1500,
    now
  );
  assert.equal(lowSpend.valid, false);
});

test('calculateOrderTotals caps discount at subtotal', () => {
  const totals = calculateOrderTotals(
    [{ productId: 'p1', title: 'Pack', imageURL: '', categoryId: 'c1', unitPrice: 500, regularPrice: 500, quantity: 1 }],
    { code: 'MEGA', discountType: 'fixed', discountValue: 999, usageLimit: 10, usedCount: 0, isActive: true }
  );
  assert.equal(totals.subtotal, 500);
  assert.equal(totals.discount, 500);
  assert.equal(totals.total, 0);
});

test('filterAndSortProducts filters by search, category, offers, and sorts accurately', () => {
  const sample = [
    { productId: 'p1', title: 'Obsidian UI Kit', description: 'Figma templates', categoryId: 'templates', price: 3000, salePrice: 2000, isFeatured: true, isPopular: true, isActive: true, tags: ['ui'], createdAtMs: 10 },
    { productId: 'p2', title: 'Volcanic Wallpaper 4K', description: 'Dark desktop', categoryId: 'wallpapers', price: 800, isFeatured: false, isPopular: false, isActive: true, tags: ['4k'], createdAtMs: 30 },
    { productId: 'p3', title: 'Inactive Asset', description: 'Hidden', categoryId: 'templates', price: 500, isFeatured: true, isActive: false, createdAtMs: 50 },
  ];

  assert.equal(filterAndSortProducts(sample, {}).length, 2);
  assert.equal(filterAndSortProducts(sample, { onlyOffers: true })[0].productId, 'p1');
  assert.equal(filterAndSortProducts(sample, { categoryId: 'wallpapers' })[0].productId, 'p2');
  assert.equal(filterAndSortProducts(sample, { search: 'figma' })[0].productId, 'p1');
  assert.equal(filterAndSortProducts(sample, { sort: 'price-asc' })[0].productId, 'p2');
  assert.equal(filterAndSortProducts(sample, { sort: 'newest' })[0].productId, 'p2');
});

test('order state helpers and sanitization enforce safe boundaries', () => {
  assert.equal(canCustomerCancelOrder('Pending'), true);
  assert.equal(canCustomerCancelOrder('Awaiting Payment'), true);
  assert.equal(canCustomerCancelOrder('Completed'), false);
  assert.equal(canCustomerSubmitPayment('Payment Under Review'), false);

  assert.equal(isValidSafeImageUrl('https://example.com/img.png'), true);
  assert.equal(isValidSafeImageUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isValidSafeImageUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeImageUrl('data:text/html;base64,abc'), false);

  assert.equal(sanitizeText('  hello world  ', 5), 'hello');
  assert.equal(slugify('Gaming Accessories & Gear!'), 'gaming-accessories-gear');
  assert.equal(formatCurrency(2500), 'PKR 2,500');
  assert.match(generateId('ORD'), /^ORD-[A-Z0-9]+-[A-Z0-9]+$/);
});
