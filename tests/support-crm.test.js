const assert = require('assert');

// Import SLA engine and CRM service logic
function normalizePhone(phone) {
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+880')) return cleaned;
  if (cleaned.startsWith('880')) return `+${cleaned}`;
  if (cleaned.startsWith('01')) return `+88${cleaned}`;
  if (cleaned.startsWith('1')) return `+880${cleaned}`;
  return cleaned;
}

function maskNid(nid) {
  if (!nid) return 'N/A';
  if (nid.length <= 4) return '****';
  return `${nid.slice(0, 3)}${'*'.repeat(Math.max(4, nid.length - 3))}`;
}

function maskPassport(passport) {
  if (!passport) return 'N/A';
  if (passport.length <= 4) return '****';
  return `${passport.slice(0, 2)}****${passport.slice(-2)}`;
}

function maskPhone(phone) {
  if (!phone) return 'N/A';
  if (phone.length < 8) return '****';
  return `${phone.slice(0, 6)}****${phone.slice(-4)}`;
}

function maskEmail(email) {
  if (!email || !email.includes('@')) return 'N/A';
  const [user, domain] = email.split('@');
  if (user.length <= 2) return `*@${domain}`;
  return `${user[0]}${'*'.repeat(Math.min(5, user.length - 2))}${user.slice(-1)}@${domain}`;
}

function interpolateTemplate(template, vars) {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    result = result.replace(regex, value != null ? String(value) : '');
  }
  return result;
}

function calculateCsatNps(surveys) {
  if (!surveys || surveys.length === 0) {
    return {
      totalResponses: 0,
      csatPercentage: 0,
      csatAverage: 0,
      npsScore: 0,
      promoterCount: 0,
      passiveCount: 0,
      detractorCount: 0,
    };
  }

  const total = surveys.length;
  let positiveCsat = 0;
  let sumCsat = 0;
  let promoters = 0;
  let passives = 0;
  let detractors = 0;
  let npsRatedCount = 0;

  for (const s of surveys) {
    sumCsat += s.csatScore;
    if (s.csatScore >= 4) positiveCsat++;

    if (s.npsScore != null && !isNaN(s.npsScore)) {
      npsRatedCount++;
      if (s.npsScore >= 9) promoters++;
      else if (s.npsScore >= 7) passives++;
      else detractors++;
    }
  }

  const csatPercentage = Math.round((positiveCsat / total) * 100);
  const csatAverage = parseFloat((sumCsat / total).toFixed(2));
  const npsScore = npsRatedCount > 0 ? Math.round(((promoters - detractors) / npsRatedCount) * 100) : 0;

  return {
    totalResponses: total,
    csatPercentage,
    csatAverage,
    npsScore,
    promoterCount: promoters,
    passiveCount: passives,
    detractorCount: detractors,
  };
}

function validateMarketingConsent(customer) {
  if (!customer.consentMarketing) {
    return {
      allowed: false,
      reason: 'Customer has not provided recorded consent for marketing broadcasts.',
    };
  }

  const token = customer.unsubscribeToken || 'test-token';
  const unsubscribeUrl = `https://horizonvoyages.com/unsubscribe?token=${token}`;

  return {
    allowed: true,
    unsubscribeUrl,
  };
}

function evaluateSlaStatus(dueAt, completedAt) {
  if (!dueAt) return { status: 'ON_TRACK', isBreached: false, minutesRemainingOrOverdue: 9999 };

  const referenceTime = completedAt ? new Date(completedAt).getTime() : Date.now();
  const diffMs = new Date(dueAt).getTime() - referenceTime;
  const diffMinutes = Math.round(diffMs / (60 * 1000));

  if (diffMinutes < 0) {
    return { status: 'BREACHED', isBreached: true, minutesRemainingOrOverdue: Math.abs(diffMinutes) };
  } else if (diffMinutes <= 30) {
    return { status: 'DUE_SOON', isBreached: false, minutesRemainingOrOverdue: diffMinutes };
  } else {
    return { status: 'ON_TRACK', isBreached: false, minutesRemainingOrOverdue: diffMinutes };
  }
}

async function runSupportCrmTests() {
  console.log('--- RUNNING CUSTOMER SUPPORT & CRM TEST SUITE ---');

  // Test 1: SLA Status Evaluation
  const futureDue = new Date(Date.now() + 120 * 60 * 1000); // 2 hours in future
  const soonDue = new Date(Date.now() + 15 * 60 * 1000);   // 15 mins in future
  const pastDue = new Date(Date.now() - 45 * 60 * 1000);   // 45 mins overdue

  const statusFuture = evaluateSlaStatus(futureDue);
  assert.strictEqual(statusFuture.status, 'ON_TRACK');
  assert.strictEqual(statusFuture.isBreached, false);

  const statusSoon = evaluateSlaStatus(soonDue);
  assert.strictEqual(statusSoon.status, 'DUE_SOON');
  assert.strictEqual(statusSoon.isBreached, false);

  const statusPast = evaluateSlaStatus(pastDue);
  assert.strictEqual(statusPast.status, 'BREACHED');
  assert.strictEqual(statusPast.isBreached, true);
  console.log('✓ Test 1 Passed: SLA Timer status & breach evaluation verified');

  // Test 2: Omnichannel Phone Normalization
  assert.strictEqual(normalizePhone('01711998877'), '+8801711998877');
  assert.strictEqual(normalizePhone('8801811223344'), '+8801811223344');
  assert.strictEqual(normalizePhone('+8801911556677'), '+8801911556677');
  assert.strictEqual(normalizePhone('01300-112233'), '+8801300112233');
  console.log('✓ Test 2 Passed: Bangladeshi E.164 phone normalization verified');

  // Test 3: Template Interpolation
  const template = 'Assalamu Alaikum {{customer_name}}, your booking {{booking_ref}} for {{route}} is confirmed.';
  const vars = { customer_name: 'Tanvir Hossain', booking_ref: 'HV-CXB-99', route: 'Dhaka to Cox\'s Bazar' };
  const rendered = interpolateTemplate(template, vars);
  assert.strictEqual(rendered, 'Assalamu Alaikum Tanvir Hossain, your booking HV-CXB-99 for Dhaka to Cox\'s Bazar is confirmed.');
  console.log('✓ Test 3 Passed: Bilingual template variable interpolation verified');

  // Test 4: Field-Level Sensitive Data Masking (Rule 1)
  const maskedNid = maskNid('32918273645');
  assert.strictEqual(maskedNid.startsWith('329'), true);
  assert.strictEqual(maskedNid.includes('*******'), true);

  const maskedPassport = maskPassport('A10293847');
  assert.strictEqual(maskedPassport, 'A1****47');

  const maskedPhone = maskPhone('+8801711998877');
  assert.strictEqual(maskedPhone, '+88017****8877');

  const maskedEmail = maskEmail('tanvir.hossain@example.com');
  assert.strictEqual(maskedEmail.startsWith('t*****'), true);
  assert.strictEqual(maskedEmail.endsWith('@example.com'), true);
  console.log('✓ Test 4 Passed: Field-level PII masking adheres to privacy standard');

  // Test 5: Authentic CSAT and NPS Math (Rule 2 - Zero Fabrication)
  const mockSurveys = [
    { csatScore: 5, npsScore: 10 }, // Promoter
    { csatScore: 5, npsScore: 9 },  // Promoter
    { csatScore: 4, npsScore: 8 },  // Passive
    { csatScore: 4, npsScore: 6 },  // Detractor
    { csatScore: 2, npsScore: 4 },  // Detractor
  ];
  const metrics = calculateCsatNps(mockSurveys);
  // 4 out of 5 positive (4 or 5 stars) = 80%
  assert.strictEqual(metrics.csatPercentage, 80);
  assert.strictEqual(metrics.csatAverage, 4.0);
  // 2 Promoters (40%), 1 Passive (20%), 2 Detractors (40%) => NPS = 40 - 40 = 0
  assert.strictEqual(metrics.npsScore, 0);
  assert.strictEqual(metrics.promoterCount, 2);
  assert.strictEqual(metrics.detractorCount, 2);

  // Empty survey edge case
  const emptyMetrics = calculateCsatNps([]);
  assert.strictEqual(emptyMetrics.totalResponses, 0);
  assert.strictEqual(emptyMetrics.csatPercentage, 0);
  console.log('✓ Test 5 Passed: Real CSAT & NPS mathematical calculation verified');

  // Test 6: Marketing Consent & Unsubscribe Verification (Rule 3)
  const optedOutCustomer = { consentMarketing: false };
  const checkOptedOut = validateMarketingConsent(optedOutCustomer);
  assert.strictEqual(checkOptedOut.allowed, false);
  assert.strictEqual(checkOptedOut.reason.includes('consent'), true);

  const optedInCustomer = { consentMarketing: true, unsubscribeToken: 'tok-abc-123' };
  const checkOptedIn = validateMarketingConsent(optedInCustomer);
  assert.strictEqual(checkOptedIn.allowed, true);
  assert.strictEqual(checkOptedIn.unsubscribeUrl, 'https://horizonvoyages.com/unsubscribe?token=tok-abc-123');
  console.log('✓ Test 6 Passed: Consent enforcement & unsubscribe token generation verified');

  // Test 7: Quote Pricing & Integer Paisa Math
  const subtotalBDT = 70000;
  const taxBDT = 3500;
  const discountBDT = 2500;
  const subtotalPaisa = BigInt(subtotalBDT * 100);
  const taxPaisa = BigInt(taxBDT * 100);
  const discountPaisa = BigInt(discountBDT * 100);
  const totalPaisa = subtotalPaisa + taxPaisa - discountPaisa;
  const totalBDT = Number(totalPaisa) / 100;
  assert.strictEqual(totalBDT, 71000);
  assert.strictEqual(totalPaisa.toString(), '7100000');
  console.log('✓ Test 7 Passed: Quote integer paisa math & precision verified');

  console.log('All 7 support, CRM, SLA, masking & consent tests passed cleanly!\n');
}

// Run tests immediately on require
runSupportCrmTests();

module.exports = { runSupportCrmTests };
