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

  test('add fails for bolt, fleece, and red tee', async ({ inventoryPage }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toBeVisible();

    await inventoryPage.addToCart('sauce-labs-bolt-t-shirt');
    await expect(inventoryPage.addToCartButton('sauce-labs-bolt-t-shirt')).toBeVisible();

    await inventoryPage.addToCart('sauce-labs-fleece-jacket');
    await expect(inventoryPage.addToCartButton('sauce-labs-fleece-jacket')).toBeVisible();

    await inventoryPage.addToCart('test.allthethings()-t-shirt-(red)');
    await expect(inventoryPage.addToCartButton('test.allthethings()-t-shirt-(red)')).toBeVisible();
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
    await checkoutPage.finish();
    // Finish is a no-op — stays on step two.
    await expect(page).toHaveURL(/checkout-step-two\.html/);
    await expect(checkoutPage.title).toHaveText('Checkout: Overview');
  });
});
