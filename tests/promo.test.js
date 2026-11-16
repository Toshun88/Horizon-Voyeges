const assert = require('assert');

// Promo discount calculator
function calculateDiscount(offer, cartAmount) {
  if (cartAmount < offer.minSpend) {
    return { valid: false, error: 'Minimum spend not met', discount: 0 };
  }

  let discount = 0;
  if (offer.discountType === 'PERCENTAGE') {
    discount = Math.min(Math.round((cartAmount * offer.discountValue) / 100), offer.maxDiscount);
  } else {
    discount = Math.min(offer.discountValue, cartAmount);
  }

  return { valid: true, discount };
}

console.log('--- RUNNING PROMO CODE LOGIC TESTS ---');

const bkashOffer = {
  code: 'BKASH15',
  discountType: 'PERCENTAGE',
  discountValue: 15,
  minSpend: 4000,
  maxDiscount: 2000,
};

const amexOffer = {
  code: 'AMEXPREMIUM',
  discountType: 'FIXED',
  discountValue: 3000,
  minSpend: 25000,
  maxDiscount: 3000,
};

// Test 1: Below minimum spend
const belowMin = calculateDiscount(bkashOffer, 2500);
assert.strictEqual(belowMin.valid, false, 'Should decline if below BDT 4,000 min spend');
console.log('✓ Test 1 Passed: Minimum spend threshold enforced');

// Test 2: Percentage discount within cap
const normalDiscount = calculateDiscount(bkashOffer, 5000);
assert.strictEqual(normalDiscount.valid, true);
assert.strictEqual(normalDiscount.discount, 750, '15% of 5,000 should be 750 BDT');
console.log('✓ Test 2 Passed: 15% discount calculated accurately (BDT 750)');

// Test 3: Discount exceeding cap must be clamped to maxDiscount (2000 BDT)
const cappedDiscount = calculateDiscount(bkashOffer, 20000);
assert.strictEqual(cappedDiscount.discount, 2000, 'Discount must be capped at 2,000 BDT');
console.log('✓ Test 3 Passed: Maximum discount ceiling strictly capped at BDT 2,000');

// Test 4: Fixed discount coupon
const fixedRes = calculateDiscount(amexOffer, 30000);
assert.strictEqual(fixedRes.discount, 3000, 'Fixed coupon must deduct 3,000 BDT');
console.log('✓ Test 4 Passed: Fixed bank coupon deducted accurately (BDT 3,000)');

console.log('All promo code logic tests passed successfully!\n');
