import { test, expect } from '../../fixtures/test';
import { FAKE_CHECKOUT } from '../../pages/CheckoutPage';

test.use({ storageState: { cookies: [], origins: [] } });

/**
 * performance_glitch_user adds ~5s delays on login, sort, and back navigation.
 * Timeouts are raised only in this file so the rest of the suite stays fast.
 */
test.describe('performance_glitch_user observed delays', () => {
  test.describe.configure({ timeout: 60_000 });

  test('login click is slow (>=4s) before inventory appears', async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.goto();
    await loginPage.username.fill('performance_glitch_user');
    await loginPage.password.fill('secret_sauce');
    const t0 = Date.now();
    await loginPage.loginButton.click({ timeout: 20_000 });
    await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });
    expect(Date.now() - t0).toBeGreaterThanOrEqual(4000);
  });

  test.describe('after login', () => {
    test.beforeEach(async ({ loginPage, inventoryPage }) => {
      await loginPage.goto();
      await loginPage.loginAs('performance_glitch_user', { timeout: 20_000 });
      await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });
    });

    test('sort is slow (>=4s) and eventually applies', async ({ inventoryPage }) => {
      const before = await inventoryPage.productNames();
      const t0 = Date.now();
      await inventoryPage.sortSelect.selectOption('za', { timeout: 20_000 });
      await expect(inventoryPage.activeOption).toHaveText('Name (Z to A)', { timeout: 20_000 });
      expect(Date.now() - t0).toBeGreaterThanOrEqual(4000);
      const after = await inventoryPage.productNames();
      expect(after).toEqual([...before].sort((a, b) => b.localeCompare(a)));
    });

    test('Back to products from detail is slow (>=4s)', async ({
      inventoryPage,
      productPage,
      page,
    }) => {
      await inventoryPage.titleLink(4).click();
      await expect(page).toHaveURL(/inventory-item\.html\?id=4/);
      await expect(productPage.backToProducts).toBeVisible();

      const t0 = Date.now();
      await productPage.backToProducts.click({ timeout: 20_000 });
      await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });
      expect(Date.now() - t0).toBeGreaterThanOrEqual(4000);
      await expect(page).toHaveURL(/inventory\.html/);
    });

    test('add-to-cart backpack is fast (<3s)', async ({ inventoryPage, page }) => {
      await page.evaluate(() => localStorage.removeItem('cart-contents'));
      await inventoryPage.goto();
      await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });

      const t0 = Date.now();
      await inventoryPage.addToCart('sauce-labs-backpack');
      await expect(inventoryPage.cartBadge).toHaveText('1');
      expect(Date.now() - t0).toBeLessThan(3000);
    });

    test('full checkout completes and Back Home is slow (>=4s)', async ({
      inventoryPage,
      cartPage,
      checkoutPage,
      page,
    }) => {
      await page.evaluate(() => localStorage.removeItem('cart-contents'));
      await inventoryPage.goto();
      await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });

      await inventoryPage.addToCart('sauce-labs-backpack');
      await inventoryPage.openCart();
      await cartPage.checkoutClick();
      await checkoutPage.fillInformation(FAKE_CHECKOUT);
      await checkoutPage.continue();
      await expect(checkoutPage.title).toHaveText('Checkout: Overview');
      await expect(checkoutPage.totalLabel).toHaveText('Total: $32.39');
      await checkoutPage.finish();
      await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');

      const t0 = Date.now();
      await checkoutPage.backHome.click({ timeout: 20_000 });
      await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });
      expect(Date.now() - t0).toBeGreaterThanOrEqual(4000);
      await expect(page).toHaveURL(/inventory\.html/);
      await expect(inventoryPage.cartBadge).toHaveCount(0);
    });

    test('logout returns to login and clears session cookie', async ({
      inventoryPage,
      loginPage,
      page,
      context,
    }) => {
      expect((await context.cookies()).some((c) => c.name === 'session-username')).toBe(true);
      await inventoryPage.logout();
      await expect(loginPage.loginButton).toBeVisible();
      await expect(page).toHaveURL(/\/$/);
      expect((await context.cookies()).some((c) => c.name === 'session-username')).toBe(false);
      expect(await page.evaluate(() => document.cookie)).not.toContain('session-username');
    });
  });
});
