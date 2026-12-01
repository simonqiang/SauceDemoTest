import { test, expect } from '../../fixtures/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('error_user observed broken behavior', () => {
  test.beforeEach(async ({ loginPage, inventoryPage }) => {
    await loginPage.goto();
    await loginPage.login('error_user');
    await expect(inventoryPage.inventoryList).toBeVisible();
  });

  test('sort shows broken alert and leaves order unchanged', async ({ inventoryPage, page }) => {
    const before = await inventoryPage.productNames();

    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toContain('Sorting is broken');
      await dialog.accept();
    });

    await inventoryPage.sortBy('za');
    await expect(await inventoryPage.productNames()).toEqual(before);
  });

  test('inventory images are not the 404 dog asset', async ({ inventoryPage }) => {
    const images = inventoryPage.page.locator('[data-test^="inventory-item-"][data-test$="-img"]');
    await expect(images).toHaveCount(6);
    for (const img of await images.all()) {
      await expect(img).not.toHaveAttribute('src', /sl-404/);
    }
  });

  test('add fails for bolt, fleece, and red tee; bike light and onesie work', async ({
    inventoryPage,
    page,
  }) => {
    await page.evaluate(() => localStorage.removeItem('cart-contents'));
    await inventoryPage.goto();

    await inventoryPage.addToCart('sauce-labs-bike-light');
    await expect(inventoryPage.removeButton('sauce-labs-bike-light')).toBeVisible();
    await inventoryPage.addToCart('sauce-labs-onesie');
    await expect(inventoryPage.removeButton('sauce-labs-onesie')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('2');
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBe('[0,2]');

    await inventoryPage.addToCart('sauce-labs-bolt-t-shirt');
    await expect(inventoryPage.addToCartButton('sauce-labs-bolt-t-shirt')).toBeVisible();

    await inventoryPage.addToCart('sauce-labs-fleece-jacket');
    await expect(inventoryPage.addToCartButton('sauce-labs-fleece-jacket')).toBeVisible();

    await inventoryPage.addToCart('test.allthethings()-t-shirt-(red)');
    await expect(inventoryPage.addToCartButton('test.allthethings()-t-shirt-(red)')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('2');
  });

  test('inventory Remove fails and button stays Remove', async ({ inventoryPage, page }) => {
    await page.evaluate(() => localStorage.removeItem('cart-contents'));
    await inventoryPage.goto();
    await inventoryPage.addToCart('sauce-labs-backpack');
    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('1');

    await inventoryPage.removeFromCart('sauce-labs-backpack');
    // Live 2026-12-01: Remove fails; button stays Remove, badge/storage unchanged.
    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toBeVisible();
    await expect(inventoryPage.addToCartButton('sauce-labs-backpack')).toHaveCount(0);
    await expect(inventoryPage.cartBadge).toHaveText('1');
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBe('[4]');
  });

  test('detail page Add fails for bolt', async ({ inventoryPage, productPage, page }) => {
    await page.evaluate(() => localStorage.removeItem('cart-contents'));
    await inventoryPage.goto();
    await productPage.goto(1);
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.name).toHaveText('Sauce Labs Bolt T-Shirt');

    await productPage.addToCartClick();
    await expect(productPage.addToCart).toBeVisible();
    await expect(productPage.remove).toHaveCount(0);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBeNull();
  });

  test('last name stays empty but Continue still reaches overview', async ({
    page,
    inventoryPage,
    cartPage,
    checkoutPage,
  }) => {
    await page.evaluate(() => localStorage.setItem('cart-contents', '[4]'));
    await inventoryPage.goto();
    await inventoryPage.openCart();
    await cartPage.checkoutClick();

    await checkoutPage.firstName.fill('Test');
    await checkoutPage.lastName.fill('User');
    await expect(checkoutPage.lastName).toHaveValue('');
    await expect(checkoutPage.firstName).toHaveValue('Test');
    await checkoutPage.postalCode.fill('00000');
    await checkoutPage.continue();

    await expect(page).toHaveURL(/checkout-step-two\.html/);
    await expect(checkoutPage.title).toHaveText('Checkout: Overview');
  });

  test('cart page Remove works', async ({ inventoryPage, cartPage, page }) => {
    await page.evaluate(() => localStorage.setItem('cart-contents', '[4]'));
    await inventoryPage.goto();
    await inventoryPage.openCart();
    await expect(cartPage.itemName('Sauce Labs Backpack')).toBeVisible();
    await expect(cartPage.inventoryItems).toHaveCount(1);

    await cartPage.removeItem('sauce-labs-backpack');
    await expect(cartPage.inventoryItems).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBe('[]');
  });

  test('finish does nothing on overview (checkout stuck)', async ({
    page,
    inventoryPage,
    cartPage,
    checkoutPage,
  }) => {
    await page.evaluate(() => localStorage.setItem('cart-contents', '[4]'));
    await inventoryPage.goto();
    await inventoryPage.openCart();
    await cartPage.checkoutClick();

    await checkoutPage.firstName.fill('Test');
    // Last name input ignores typing for error_user; Continue still advances.
    await checkoutPage.lastName.fill('User');
    await checkoutPage.postalCode.fill('00000');
    await checkoutPage.continue();

    await expect(checkoutPage.title).toHaveText('Checkout: Overview');
    await expect(checkoutPage.subtotalLabel).toHaveText('Item total: $29.99');
    await expect(checkoutPage.taxLabel).toHaveText('Tax: $2.40');
    await expect(checkoutPage.totalLabel).toHaveText('Total: $32.39');
    await checkoutPage.finish();
    // Finish is a no-op — stays on step two.
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    await expect(checkoutPage.title).toHaveText('Checkout: Overview');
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
