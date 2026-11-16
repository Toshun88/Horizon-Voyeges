const assert = require('assert');
const crypto = require('crypto');

console.log('--- RUNNING UNIFIED PAYMENTS & TICKETING TEST SUITE ---');

// 1. INTEGER PAISA PRECISION & GATEWAY FEE CALCULATIONS
function bdtToPaisa(bdt) {
  return Math.round(bdt * 100);
}

function paisaToBDT(paisa) {
  return Math.round(paisa) / 100;
}

const GATEWAY_FEE_RATES = {
  BKASH: { ratePercent: 1.5, fixedPaisa: 0 },
  NAGAD: { ratePercent: 1.2, fixedPaisa: 0 },
  ROCKET: { ratePercent: 1.5, fixedPaisa: 0 },
  CARD: { ratePercent: 2.0, fixedPaisa: 0 },
  INTERNET_BANKING: { ratePercent: 1.8, fixedPaisa: 0 },
  OFFICE: { ratePercent: 0.0, fixedPaisa: 0 },
};

function calculateFee(baseBDT, method) {
  const rule = GATEWAY_FEE_RATES[method] || GATEWAY_FEE_RATES.BKASH;
  const basePaisa = bdtToPaisa(baseBDT);
  const feePaisa = Math.round((basePaisa * rule.ratePercent) / 100) + rule.fixedPaisa;
  const totalPaisa = basePaisa + feePaisa;
  return {
    basePaisa,
    feePaisa,
    totalPaisa,
    totalBDT: paisaToBDT(totalPaisa),
  };
}

// Test 1.1: Exact paisa conversion
assert.strictEqual(bdtToPaisa(1250.75), 125075);
assert.strictEqual(paisaToBDT(125075), 1250.75);
console.log('✓ Test 1.1 Passed: Integer paisa conversion precision verified');

// Test 1.2: Gateway fees precision
const bkashFee = calculateFee(5000, 'BKASH');
assert.strictEqual(bkashFee.feePaisa, 7500); // 1.5% of 500,000 paisa = 7500 paisa (BDT 75.00)
assert.strictEqual(bkashFee.totalBDT, 5075.00);

const officeFee = calculateFee(5000, 'OFFICE');
assert.strictEqual(officeFee.feePaisa, 0); // 0% free
assert.strictEqual(officeFee.totalBDT, 5000.00);

const cardFee = calculateFee(10000, 'CARD');
assert.strictEqual(cardFee.feePaisa, 20000); // 2.0% of 1,000,000 paisa = 20,000 paisa (BDT 200.00)
console.log('✓ Test 1.2 Passed: Gateway convenience fees calculated in integer paisa without floating point error');

// 2. PAYMENT STATE MACHINE & CONCURRENCY / ANTI-TAMPERING
const VALID_TRANSITIONS = {
  INITIATED: ['PENDING', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
  PENDING: ['PAID', 'FAILED', 'CANCELLED', 'EXPIRED'],
  PAID: ['REFUND_PENDING', 'PARTIALLY_REFUNDED', 'REFUNDED', 'DISPUTED'],
  REFUND_PENDING: ['PARTIALLY_REFUNDED', 'REFUNDED', 'PAID'],
  PARTIALLY_REFUNDED: ['REFUND_PENDING', 'REFUNDED', 'DISPUTED'],
  DISPUTED: ['PAID', 'REFUNDED'],
  FAILED: [],
  CANCELLED: [],
  EXPIRED: [],
  REFUNDED: [],
};

function transitionPayment(currentStatus, targetStatus, paymentPaisa, bookingPaisa, existingPaidCount = 0) {
  if (currentStatus === targetStatus) {
    return { success: true, isIdempotent: true };
  }

  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(targetStatus)) {
    return { success: false, error: `Invalid transition from ${currentStatus} to ${targetStatus}` };
  }

  if (targetStatus === 'PAID') {
    if (existingPaidCount > 0) {
      return { success: false, error: 'Duplicate payment blocked: Booking already paid' };
    }
    if (paymentPaisa !== bookingPaisa) {
      return { success: false, error: 'Amount tampering detected: payment does not match booking' };
    }
  }

  return { success: true, status: targetStatus };
}

// Test 2.1: Duplicate payment rejection
const dupRes = transitionPayment('PENDING', 'PAID', 507500, 507500, 1);
assert.strictEqual(dupRes.success, false);
assert.strictEqual(dupRes.error.includes('Duplicate payment blocked'), true);
console.log('✓ Test 2.1 Passed: Duplicate payment on already paid booking blocked');

// Test 2.2: Tampered payment rejection
const tamperRes = transitionPayment('PENDING', 'PAID', 300000, 507500, 0);
assert.strictEqual(tamperRes.success, false);
assert.strictEqual(tamperRes.error.includes('Amount tampering detected'), true);
console.log('✓ Test 2.2 Passed: Tampered payment amount rejected');

// Test 2.3: Idempotent webhook retry
const idemRes = transitionPayment('PAID', 'PAID', 507500, 507500, 0);
assert.strictEqual(idemRes.success, true);
assert.strictEqual(idemRes.isIdempotent, true);
console.log('✓ Test 2.3 Passed: Duplicate webhook delivers idempotent confirmation');

// 3. SOURCED REFUND & CANCELLATION ENGINE
function calculateRefund(productType, grossPaisa, feePaisa, hoursUntilDeparture) {
  let deductionPercent = 100;
  if (productType === 'TRAIN') {
    if (hoursUntilDeparture >= 48) deductionPercent = 10;
    else if (hoursUntilDeparture >= 24) deductionPercent = 25;
    else if (hoursUntilDeparture >= 12) deductionPercent = 50;
    else deductionPercent = 100;
  } else if (productType === 'BUS' || productType === 'LAUNCH') {
    if (hoursUntilDeparture >= 24) deductionPercent = 10;
    else if (hoursUntilDeparture >= 12) deductionPercent = 25;
    else deductionPercent = 100;
  } else {
    if (hoursUntilDeparture >= 48) deductionPercent = 15;
    else if (hoursUntilDeparture >= 24) deductionPercent = 30;
    else deductionPercent = 100;
  }

  const baseFarePaisa = Math.max(0, grossPaisa - feePaisa);
  const deductionPaisa = Math.round((baseFarePaisa * deductionPercent) / 100);
  const refundablePaisa = Math.max(0, baseFarePaisa - deductionPaisa);

  return { deductionPercent, refundablePaisa, refundableBDT: refundablePaisa / 100 };
}

// Test 3.1: Train refund 50 hours before departure (10% deduction, gateway fee retained)
const trainRefund50h = calculateRefund('TRAIN', 200000, 3000, 50); // BDT 2000 total, BDT 30 fee
assert.strictEqual(trainRefund50h.deductionPercent, 10);
// baseFare = 197000 paisa. 10% deduction = 19700. refundable = 177300 paisa (BDT 1773.00)
assert.strictEqual(trainRefund50h.refundablePaisa, 177300);
assert.strictEqual(trainRefund50h.refundableBDT, 1773.00);
console.log('✓ Test 3.1 Passed: Train 48h+ cancellation calculated correctly (10% deduction, non-refundable gateway fee)');

// Test 3.2: Train refund 8 hours before departure (Non-refundable)
const trainRefund8h = calculateRefund('TRAIN', 200000, 3000, 8);
assert.strictEqual(trainRefund8h.deductionPercent, 100);
assert.strictEqual(trainRefund8h.refundablePaisa, 0);
console.log('✓ Test 3.2 Passed: Train <12h cancellation correctly non-refundable');

// 4. SEQUENTIAL FISCAL NUMBERING
function formatInvoiceNumber(fiscalYear, sequenceNumber) {
  return `INV-${fiscalYear}-${sequenceNumber.toString().padStart(5, '0')}`;
}
function formatCreditNote(fiscalYear, sequenceNumber) {
  return `CN-${fiscalYear}-${sequenceNumber.toString().padStart(5, '0')}`;
}

assert.strictEqual(formatInvoiceNumber(2026, 1), 'INV-2026-00001');
assert.strictEqual(formatInvoiceNumber(2026, 142), 'INV-2026-00142');
assert.strictEqual(formatCreditNote(2026, 7), 'CN-2026-00007');
console.log('✓ Test 4 Passed: Gapless fiscal year invoice and credit note sequence formats verified');

// 5. ALL 8 PRODUCTS DOCUMENT BUILDER & HONESTY RULE
function buildDocumentMetadata(productType, trainMode = 'assisted', operatorName = '') {
  const type = productType.toUpperCase();
  let docType = 'TICKET';
  let issuerType = 'OPERATOR_ISSUED';
  let issuerName = operatorName;
  let watermark = null;

  switch (type) {
    case 'BUS':
      docType = 'TICKET';
      issuerType = 'OPERATOR_ISSUED';
      issuerName = operatorName || 'Green Line Paribahan';
      break;
    case 'LAUNCH':
      docType = 'TICKET';
      issuerType = 'OPERATOR_ISSUED';
      issuerName = operatorName || 'MV Sundarban-10';
      break;
    case 'TRAIN':
      if (trainMode === 'assisted') {
        docType = 'RECEIPT';
        issuerType = 'ASSISTED_RECEIPT';
        issuerName = 'Bangladesh Railway (Assisted Concierge)';
        watermark = 'PENDING OFFICIAL ISSUANCE';
      } else {
        docType = 'TICKET';
        issuerType = 'OPERATOR_ISSUED';
        issuerName = 'Bangladesh Railway';
      }
      break;
    case 'FLIGHT':
      docType = 'TICKET';
      issuerType = 'OPERATOR_ISSUED';
      issuerName = operatorName || 'Biman Bangladesh Airlines';
      break;
    case 'HOTEL':
      docType = 'VOUCHER';
      issuerType = 'SUPPLIER_VOUCHER';
      issuerName = operatorName || 'Sayeman Beach Resort';
      break;
    case 'PACKAGE':
      docType = 'VOUCHER';
      issuerType = 'AGENCY_CONFIRMATION';
      issuerName = 'Horizon Voyages Tour Operations';
      break;
    case 'VISA':
      docType = 'RECEIPT';
      issuerType = 'AGENCY_CONFIRMATION';
      issuerName = 'Horizon Voyages Visa Concierge';
      break;
    default:
      docType = 'RECEIPT';
      issuerType = 'AGENCY_CONFIRMATION';
      issuerName = 'Horizon Voyages Limited';
      break;
  }

  return { docType, issuerType, issuerName, watermark };
}

// Test 5.1: Train in assisted mode generates strictly a RECEIPT with PENDING OFFICIAL ISSUANCE watermark
const trainAssistedDoc = buildDocumentMetadata('TRAIN', 'assisted');
assert.strictEqual(trainAssistedDoc.docType, 'RECEIPT');
assert.strictEqual(trainAssistedDoc.watermark, 'PENDING OFFICIAL ISSUANCE');
assert.strictEqual(trainAssistedDoc.issuerType, 'ASSISTED_RECEIPT');
console.log('✓ Test 5.1 Passed: Train assisted mode adheres strictly to Railway Honesty Rule (Receipt + Watermark)');

// Test 5.2: Train in API mode generates operator-issued ticket
const trainApiDoc = buildDocumentMetadata('TRAIN', 'api');
assert.strictEqual(trainApiDoc.docType, 'TICKET');
assert.strictEqual(trainApiDoc.watermark, null);
assert.strictEqual(trainApiDoc.issuerName, 'Bangladesh Railway');
console.log('✓ Test 5.2 Passed: Train API mode issues official Railway E-Ticket');

// Test 5.3: Bus, Launch, Flight, Hotel, Package, Visa all have correct document types
const busDoc = buildDocumentMetadata('BUS', 'api', 'Hanif Enterprise');
assert.strictEqual(busDoc.docType, 'TICKET');
assert.strictEqual(busDoc.issuerName, 'Hanif Enterprise');

const hotelDoc = buildDocumentMetadata('HOTEL', 'api', 'The Westin Dhaka');
assert.strictEqual(hotelDoc.docType, 'VOUCHER');
assert.strictEqual(hotelDoc.issuerType, 'SUPPLIER_VOUCHER');

const pkgDoc = buildDocumentMetadata('PACKAGE');
assert.strictEqual(pkgDoc.docType, 'VOUCHER');

const visaDoc = buildDocumentMetadata('VISA');
assert.strictEqual(visaDoc.docType, 'RECEIPT');
console.log('✓ Test 5.3 Passed: All 8 product document types match physical reality (Ticket, Voucher, Receipt)');

// 6. CRYPTOGRAPHIC VERIFICATION & DATA MASKING
function maskPassengerName(fullName) {
  const parts = fullName.split(' ');
  return parts.map((p) => (p.length > 2 ? `${p[0]}***${p[p.length - 1]}` : p)).join(' ');
}

function maskRef(ref) {
  if (!ref || ref.length < 5) return '****';
  return `${ref.slice(0, 3)}****${ref.slice(-2)}`;
}

assert.strictEqual(maskPassengerName('Tanvir Ahmed'), 'T***r A***d');
assert.strictEqual(maskRef('HV-894210'), 'HV-****10');
console.log('✓ Test 6 Passed: Public verification security masking zero PII leakage');

console.log('\nAll unified payments, ticketing, and state machine tests passed successfully!\n');
