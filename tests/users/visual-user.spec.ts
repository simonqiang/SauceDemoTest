import { test, expect } from '../../fixtures/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('visual_user observed broken behavior', () => {
  test('inventory prices are unstable; checkout uses real price', async ({
    loginPage,
    inventoryPage,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await loginPage.goto();
    await loginPage.login('visual_user');
    await expect(inventoryPage.inventoryList).toBeVisible();

    const firstPrices = await inventoryPage.productPrices();
    expect(firstPrices).toHaveLength(6);
    // Prices on inventory are random / not the catalog prices for visual_user.
    // At least one should differ from the known standard backpack price after a reload check.
    await page.reload();
    await expect(inventoryPage.inventoryList).toBeVisible();
    const secondPrices = await inventoryPage.productPrices();
    // Either reload changes prices, or they already diverge from standard catalog — both are broken UI.
    const catalog = ['$29.99', '$9.99', '$15.99', '$49.99', '$7.99', '$15.99'];
    const matchesCatalog =
      firstPrices.every((p) => catalog.includes(p)) &&
      secondPrices.every((p) => catalog.includes(p)) &&
      JSON.stringify(firstPrices) === JSON.stringify(secondPrices);
    expect(matchesCatalog).toBe(false);

    // Backpack image is the dog 404 for visual_user.
    await expect(inventoryPage.itemImage('sauce-labs-backpack')).toHaveAttribute('src', /sl-404/);

    await page.evaluate(() => localStorage.setItem('cart-contents', '[4]'));
    await inventoryPage.goto();
    await expect(inventoryPage.cartBadge).toHaveText('1');
    await inventoryPage.openCart();
    // Wait for cart route — inventory also exposes inventory-item-name/price (visual_user random $.
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.inventoryItems).toHaveCount(1);
    await expect(cartPage.itemName('Sauce Labs Backpack')).toBeVisible();
    // Cart / checkout show the real price (not the randomized inventory prices).
    await expect(cartPage.inventoryItems.getByTestId('inventory-item-price')).toHaveText('$29.99');

    await cartPage.checkoutClick();
    await checkoutPage.fillInformation();
    await checkoutPage.continue();
    await expect(checkoutPage.subtotalLabel).toHaveText('Item total: $29.99');
    await expect(checkoutPage.totalLabel).toHaveText('Total: $32.39');
    await checkoutPage.finish();
    await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
  });
});
