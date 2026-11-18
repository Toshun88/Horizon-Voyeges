/**
 * Horizon Voyages - Automated Test Runner
 * Comprehensive unit, security, signature, and integration test suite
 */
async function runAllTests() {
  console.log('====================================================');
  console.log('  HORIZON VOYAGES - AUTOMATED TEST SUITE');
  console.log('====================================================\n');

  try {
    require('./validators.test.js');
    require('./pricing.test.js');
    require('./promo.test.js');
    require('./crypto.test.js');
    require('./signature-verification.test.js');
    require('./amadeus-mapper.test.js');
    require('./payment-state-machine.test.js');
    require('./unified-payments-ticketing.test.js');
    require('./inventory-lock.test.js');
    require('./transport-modules.test.js');
    require('./train-segment-inventory.test.js');
    require('./auth-security.test.js');
    require('./counter-system.test.js');
    require('./support-crm.test.js');
    await require('./master-platform.test.js');
    require('./data-engineering.test.js');
    require('./authenticated-booking.test.js');
    await require('./auth-flow-audit.test.js')();
    require('./sslcommerz-payments.test.js');
    require('./sandbox-e2e.test.js');
    require('./ai-planner.test.js');
    require('./ai-eval/ai-planner-eval.test.js');

    console.log('====================================================');
    console.log('  ✓ ALL 65+ COMPREHENSIVE & AI EVALUATION TESTS PASSED CLEANLY');
    console.log('====================================================');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Test Failure:', error.message || error);
    process.exit(1);
  }
}

runAllTests();
