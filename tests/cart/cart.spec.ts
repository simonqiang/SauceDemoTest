import { test, expect } from '../../fixtures/test';

test.describe('Cart', () => {
  test.beforeEach(async ({ page, inventoryPage }) => {
    // Fresh cart for each test (storageState may carry session, not cart — clear LS anyway).
    await inventoryPage.goto();
    await page.evaluate(() => localStorage.removeItem('cart-contents'));
    await inventoryPage.goto();
  });

  test('lists added item and supports remove', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.addToCart('sauce-labs-bike-light');
    await inventoryPage.openCart();

    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.itemName('Sauce Labs Bike Light')).toBeVisible();
    await expect(cartPage.inventoryItems).toHaveCount(1);

    await cartPage.removeItem('sauce-labs-bike-light');
    await expect(cartPage.inventoryItems).toHaveCount(0);
  });

  test('continue shopping returns to inventory', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.openCart();
    await cartPage.continueShoppingClick();
    await expect(inventoryPage.inventoryList).toBeVisible();
  });

  test('checkout with empty cart is allowed', async ({ inventoryPage, cartPage, checkoutPage }) => {
    await inventoryPage.openCart();
    await cartPage.checkoutClick();
    await expect(checkoutPage.title).toHaveText('Checkout: Your Information');
  });

  test('cart rows have quantity 1 and title link opens product detail', async ({
    inventoryPage,
    cartPage,
    productPage,
    page,
  }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.addToCart('sauce-labs-bike-light');
    await inventoryPage.openCart();
    await expect(cartPage.inventoryItems).toHaveCount(2);
    await expect(page.getByTestId('item-quantity')).toHaveText(['1', '1']);

    await page.getByTestId('item-4-title-link').click();
    await expect(page).toHaveURL(/inventory-item\.html\?id=4/);
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.name).toHaveCount(1);
    await expect(productPage.name).toHaveText('Sauce Labs Backpack');
  });
});
