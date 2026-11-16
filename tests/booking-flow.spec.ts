import { test, expect } from '@playwright/test';

test.describe('Horizon Voyages E2E Booking Flow', () => {
  test('Complete flight search, checkout, bKash payment simulation, and e-ticket generation', async ({ page }) => {
    // 1. Visit homepage
    await page.goto('/');
    await expect(page).toHaveTitle(/Horizon Voyages/);

    // 2. Check header navigation links & logo
    await expect(page.locator('header')).toBeVisible();
    await expect(page.getByText('Flights')).toBeVisible();
    await expect(page.getByText('Hotels')).toBeVisible();

    // 3. Search for Flights (Dhaka to Cox's Bazar)
    await page.getByRole('button', { name: /Search Flights/i }).click();

    // 4. Assert Results page loaded
    await page.waitForURL(/\/flights/);
    await expect(page.getByText(/available flights/i)).toBeVisible();

    // 5. Select first flight card and click "Book Flight"
    const bookButtons = page.getByRole('button', { name: /Book Flight/i });
    await expect(bookButtons.first()).toBeVisible();
    await bookButtons.first().click();

    // 6. Assert redirected to unified checkout
    await page.waitForURL(/\/booking/);
    await expect(page.getByText(/Passenger \/ Guest Details/i)).toBeVisible();

    // 7. Fill Traveler information
    await page.getByPlaceholder(/First Name/i).first().fill('Tanvir');
    await page.getByPlaceholder(/Last Name/i).first().fill('Ahmed');
    await page.getByPlaceholder(/name@example.com/i).first().fill('traveler@horizonvoyages.com');
    await page.getByPlaceholder(/\+880/i).first().fill('+8801819123456');

    // Continue to Review
    await page.getByRole('button', { name: /Continue to Review/i }).click();

    // 8. Review Step & Promo code input
    await expect(page.getByText(/Price Breakdown/i)).toBeVisible();
    const promoInput = page.getByPlaceholder(/BKASH15/i);
    await promoInput.fill('HORIZONFLY');
    await page.getByRole('button', { name: /Apply Code/i }).click();

    // Proceed to Payment
    await page.getByRole('button', { name: /Proceed to Payment/i }).click();

    // 9. Payment Step (bKash Wallet)
    await expect(page.getByText(/Select Payment Method/i)).toBeVisible();
    await page.getByRole('button', { name: /bKash Wallet/i }).click();

    // Trigger Payment
    await page.getByRole('button', { name: /Pay ৳/i }).click();

    // 10. Confirmation & E-Ticket
    await expect(page.getByText(/Booking Confirmed & Guaranteed/i)).toBeVisible({ timeout: 10000 });
    await expect(page.getByText(/PNR \/ Booking Reference/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /Print E-Ticket/i })).toBeVisible();
  });
});
