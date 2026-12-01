import { test, expect } from '../../fixtures/test';
import { FAKE_CHECKOUT } from '../../pages/CheckoutPage';

test.use({ storageState: { cookies: [], origins: [] } });

/**
 * performance_glitch_user adds ~5s delays on login, sort, and back navigation.
 * Timeouts are raised only in this file so the rest of the suite stays fast.
 */
test.describe('performance_glitch_user observed delays', () => {
  test.describe.configure({ timeout: 60_000 });

  test.beforeEach(async ({ loginPage, inventoryPage }) => {
    await loginPage.goto();
    await loginPage.loginAs('performance_glitch_user', { timeout: 20_000 });
    await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });
  });

  test('login eventually reaches inventory (~5s delay)', async ({ inventoryPage }) => {
    // Login performed in beforeEach; assert we stayed on inventory.
    await expect(inventoryPage.inventoryList).toBeVisible();
    await expect(inventoryPage.title).toHaveText('Products');
  });

  test('sort eventually applies after ~5s main-thread block', async ({ inventoryPage }) => {
    const before = await inventoryPage.productNames();
    await inventoryPage.sortSelect.selectOption('za', { timeout: 20_000 });
    await expect(inventoryPage.activeOption).toHaveText('Name (Z to A)', { timeout: 20_000 });
    const after = await inventoryPage.productNames();
    expect(after).toEqual([...before].sort((a, b) => b.localeCompare(a)));
  });

  test('Back to products from detail is slow (~5s)', async ({ inventoryPage, productPage, page }) => {
    await inventoryPage.titleLink(4).click();
    await expect(page).toHaveURL(/inventory-item\.html\?id=4/);
    await expect(productPage.backToProducts).toBeVisible();

    await productPage.backToProducts.click({ timeout: 20_000 });
    await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/inventory\.html/);
  });

  test('full checkout completes and Back Home is slow (~5s)', async ({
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

    await checkoutPage.backHome.click({ timeout: 20_000 });
    await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
  });
});
