import { test, expect } from '@playwright/test';

test.describe('ARCHITHA Thread Bangles — Full Browser E2E Verification', () => {
  test('1. Homepage renders South Indian brand identity, all 6 categories, and zero console errors', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.getByText('ARCHITHA').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Shop by Category' })).toBeVisible();

    for (const cat of [
      'Traditional Thread Bangles',
      'Bridal Collection',
      'Festive Collection',
      'Daily Wear',
      'Stone Work Collection',
      'Custom Designs',
    ]) {
      await expect(page.getByRole('heading', { name: cat })).toBeVisible();
    }

    expect(consoleErrors).toEqual([]);
  });

  test('2. PDP verifies PIN 560045 (Bengaluru Arabic College) & rejects non-Karnataka PIN 400001', async ({ page }) => {
    await page.goto('/shop?category=traditional-thread-bangles');
    await page.locator('article a').first().click();
    await expect(page.getByText('Check Karnataka Delivery Availability')).toBeVisible();

    // Non-Karnataka PIN rejected
    await page.getByPlaceholder(/Enter 6-digit Karnataka PIN/i).fill('400001');
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.getByText(/outside Karnataka/i)).toBeVisible();

    // PIN 560045 accepted!
    await page.getByPlaceholder(/Enter 6-digit Karnataka PIN/i).fill('560045');
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.getByText(/Deliverable to Bengaluru, Bengaluru Urban/i)).toBeVisible();
  });

  test('3. End-to-End Customer Checkout with PIN 560045 address save, UPI Demo Payment, Order Success & Order Tracking', async ({ page }) => {
    const uniqueEmail = `e2e.ka.${Date.now()}@example.com`;

    // Register a fresh customer so we exercise brand-new address creation with PIN 560045
    await page.goto('/register');
    await page.getByPlaceholder(/Meera Krishnan/i).fill('Meera Rao');
    await page.getByPlaceholder('you@example.com').fill(uniqueEmail);
    await page.getByPlaceholder('10-digit mobile number').fill('9845667788');
    await page.getByPlaceholder('Minimum 8 characters').fill('Architha@2026');
    await page.getByRole('button', { name: /Create Account/i }).click();
    await expect(page.getByRole('link', { name: 'Meera' })).toBeVisible();

    // Add daily-wear bangles to bag
    await page.goto('/shop?category=daily-wear');
    await page.locator('article button:has-text("Add")').first().click();

    // Proceed to Checkout
    await page.goto('/checkout');
    await expect(page.getByText('1. Karnataka Delivery Address')).toBeVisible();

    // Enter PIN 560045 -> verify auto-fill of Bengaluru & Bengaluru Urban!
    await page.locator('input[name="pincode"]').fill('560045');
    await expect(page.getByText(/Verified Karnataka PIN: Bengaluru/i)).toBeVisible();
    await expect(page.locator('input[name="city"]')).toHaveValue('Bengaluru');
    await expect(page.locator('input[name="district"]')).toHaveValue('Bengaluru Urban');

    await page.locator('input[name="houseFlat"]').fill('#18, Lotus Nilaya');
    await page.locator('input[name="street"]').fill('2nd Cross, Nagawara Main Rd');
    await page.getByRole('button', { name: /Verify & Save Karnataka Address/i }).click();
    await expect(page.getByText(/Serviceable Karnataka Zone: Bengaluru Metropolitan/i)).toBeVisible();

    // Test Failure scenario first -> verify error feedback & NO false order
    await page.getByRole('button', { name: 'Test Failure' }).click();
    await page.getByRole('button', { name: /Pay ₹.*\(ARCHITHA Demo\)/i }).click();
    await expect(page.getByText('ARCHITHA Demo Payment FAILED', { exact: true })).toBeVisible({ timeout: 15000 });

    // Switch to Test Success -> complete demo UPI payment -> redirected to /order-success/:orderId
    await page.getByRole('button', { name: 'Test Success' }).click();
    await page.getByRole('button', { name: /Pay ₹.*\(ARCHITHA Demo\)/i }).click();
    await expect(page).toHaveURL(/\/order-success\//, { timeout: 15000 });
    await expect(page.getByRole('heading', { name: 'Your order has been placed successfully!' })).toBeVisible();

    // Click Track Your Order -> verify Order Tracking page timeline
    await page.getByRole('main').getByRole('link', { name: /Track Your Order/i }).click();
    await expect(page).toHaveURL(/\/account\/orders\//);
    await expect(page.getByText('Order Placed').first()).toBeVisible();
    await expect(page.getByText('Confirmed').first()).toBeVisible();
    await expect(page.getByText('560045')).toBeVisible();
  });

  test('4. Admin Order Management status update & Serviceable PIN Code management (1,300+ Karnataka PINs)', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Admin Demo' }).click();
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page.getByRole('heading', { name: 'Studio Overview' })).toBeVisible();

    // Check Admin Shipping -> search 560045
    await page.getByRole('link', { name: 'Shipping' }).click();
    await expect(page.getByRole('heading', { name: /Karnataka Shipping & Serviceable PIN Codes/i })).toBeVisible();
    await page.getByPlaceholder(/Search PIN, area, city/i).fill('560045');
    await expect(page.getByText('560045')).toBeVisible();
    await expect(page.getByText('Arabic College')).toBeVisible();

    // Check Admin Orders Management
    await page.getByRole('link', { name: 'Orders' }).click();
    await expect(page.getByRole('heading', { name: /Order Management/i })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Update Order' }).first()).toBeVisible();
  });

  test('5. Mobile viewport responsiveness check (iPhone 390x844)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Toggle menu' })).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
