const assert = require('assert');

// Price utilities mirroring lib/utils.ts
const BDT_TO_USD = 120;

function toBengaliNumerals(num) {
  const bengaliDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return num.toString().replace(/\d/g, (d) => bengaliDigits[parseInt(d, 10)]);
}

function formatPrice(amountInBdt, currency = 'BDT', locale = 'en') {
  if (currency === 'USD') {
    const usd = Math.ceil(amountInBdt / BDT_TO_USD);
    if (locale === 'bn') return `$ ${toBengaliNumerals(usd)}`;
    return `$ ${usd.toLocaleString('en-US')}`;
  }
  if (locale === 'bn') return `৳ ${toBengaliNumerals(amountInBdt)}`;
  return `৳ ${amountInBdt.toLocaleString('en-BD')}`;
}

function formatDuration(minutes, locale = 'en') {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (locale === 'bn') {
    if (h === 0) return `${toBengaliNumerals(m)} মি.`;
    return `${toBengaliNumerals(h)} ঘণ্টা ${toBengaliNumerals(m)} মি.`;
  }
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

console.log('--- RUNNING PRICING & UTILITY TESTS ---');

// Test 1: BDT Formatting in English
const bdtEn = formatPrice(4500, 'BDT', 'en');
assert.strictEqual(bdtEn.includes('4,500'), true, 'BDT price formatted with commas');
console.log(`✓ Test 1 Passed: BDT formatted: ${bdtEn}`);

// Test 2: BDT Formatting in Bengali
const bdtBn = formatPrice(4500, 'BDT', 'bn');
assert.strictEqual(bdtBn.includes('৪৫০০'), true, 'BDT formatted with Bengali digits');
console.log(`✓ Test 2 Passed: Bengali numerals formatted: ${bdtBn}`);

// Test 3: USD Conversion Rate (120 BDT/USD)
const usdPrice = formatPrice(12000, 'USD', 'en');
assert.strictEqual(usdPrice, '$ 100', '12,000 BDT must equal $100 at 120 rate');
console.log(`✓ Test 3 Passed: Currency conversion verified: ${usdPrice}`);

// Test 4: Duration Formatter
const dur = formatDuration(65, 'en');
assert.strictEqual(dur, '1h 5m', '65 minutes must format to 1h 5m');
console.log(`✓ Test 4 Passed: Duration formatted: ${dur}`);

console.log('All pricing and conversion tests passed successfully!\n');
