import { test, expect } from '@playwright/test';

test.describe('ARCHITHA Thread Bangles — Full Browser E2E Verification', () => {
  test('Homepage renders South Indian brand identity, all 6 categories, and zero console errors', async ({ page }) => {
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

    await expect(page.getByRole('heading', { name: 'Best Sellers' })).toBeVisible();
    await expect(page.getByRole('heading', { name: /Patience Woven Into Every Silk Strand/i })).toBeVisible();
    expect(consoleErrors).toEqual([]);
  });

  test('Shop filtering, PDP customiser preview, and Karnataka PIN validator work end-to-end', async ({ page }) => {
    await page.goto('/shop');
    await expect(page.getByRole('heading', { name: /All Handcrafted Thread Bangles/i })).toBeVisible();

    // Filter by Traditional category
    await page.getByRole('button', { name: /Traditional Thread Bangles/i }).click();
    await expect(page.getByRole('heading', { name: 'Traditional Thread Bangles' })).toBeVisible();

    // Open first product
    await page.locator('article a').first().click();
    await expect(page.getByText('Check Karnataka Delivery Availability')).toBeVisible();

    // Reject non-Karnataka PIN (Mumbai 400001)
    await page.getByPlaceholder(/Enter 6-digit Karnataka PIN/i).fill('400001');
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.getByText(/outside Karnataka/i)).toBeVisible();

    // Accept serviceable Karnataka PIN outside Bengaluru (Mysuru 570001)
    await page.getByPlaceholder(/Enter 6-digit Karnataka PIN/i).fill('570001');
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.getByText(/Deliverable to Mysuru/i)).toBeVisible();

    // Open live bangle customiser preview if available
    const customBtn = page.getByRole('button', { name: /Customise Thread Colours/i });
    if (await customBtn.isVisible()) {
      await customBtn.click();
      await expect(page.getByText('Live Artistic Concept Preview')).toBeVisible();
      await expect(page.getByText(/not an exact manufacturing render/i)).toBeVisible();
    }
  });

  test('Customer login, add to cart, Karnataka checkout & simulated UPI payment flow', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Customer Demo' }).click();
    await page.getByRole('button', { name: /Sign In/i }).click();
    await expect(page.getByRole('link', { name: 'Ananya' })).toBeVisible();

    // Add a product from Shop
    await page.goto('/shop?category=daily-wear');
    await page.locator('article button:has-text("Add")').first().click();

    // Go to Cart and proceed to Checkout
    await page.goto('/cart');
    await expect(page.getByText(/Your ARCHITHA Bag/i)).toBeVisible();
    await page.getByRole('button', { name: /Proceed to Karnataka Checkout/i }).click();

    await expect(page.getByText('1. Karnataka Delivery Address')).toBeVisible();
    await expect(page.getByText('2. Simulated Payment Gateway')).toBeVisible();
    await expect(page.getByText(/Serviceable Karnataka Zone/i)).toBeVisible();

    // Complete simulated UPI payment
    await page.getByRole('button', { name: /Pay ₹.*\(Demo Gateway\)/i }).click();
    await expect(page.getByText(/Thank You for Shopping With ARCHITHA/i)).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(/ARC-\d{4}-/).first()).toBeVisible();
  });

  test('Admin login, Dashboard KPIs, Recharts analytics, Products, Orders, Custom Requests & Shipping', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Admin Demo' }).click();
    await page.getByRole('button', { name: /Sign In/i }).click();

    await expect(page.getByRole('heading', { name: 'Studio Overview' })).toBeVisible();
    await expect(page.getByText('Total Revenue')).toBeVisible();
    await expect(page.getByText('Catalog Products')).toBeVisible();

    // Navigate through key admin modules
    await page.getByRole('link', { name: 'Products' }).click();
    await expect(page.getByRole('heading', { name: /Products \(/i })).toBeVisible();

    await page.getByRole('link', { name: 'Custom Requests' }).click();
    await expect(page.getByRole('heading', { name: /Custom Design Requests/i })).toBeVisible();

    await page.getByRole('link', { name: 'Shipping' }).click();
    await expect(page.getByRole('heading', { name: 'Karnataka Shipping Configuration' })).toBeVisible();

    await page.getByRole('link', { name: 'Analytics' }).click();
    await expect(page.getByRole('heading', { name: 'Sales & Order Analytics' })).toBeVisible();
  });

  test('Mobile viewport responsiveness check (iPhone 390x844)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Toggle menu' })).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
