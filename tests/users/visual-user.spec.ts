import { test, expect } from '../../fixtures/test';

test.use({ storageState: { cookies: [], origins: [] } });

/** Catalog prices in inventory A–Z name order. */
const CATALOG_AZ = ['$29.99', '$9.99', '$15.99', '$49.99', '$7.99', '$15.99'] as const;

test.describe('visual_user observed broken behavior', () => {
  test('inventory prices and layout are broken; checkout uses real price', async ({
    loginPage,
    inventoryPage,
    productPage,
    cartPage,
    checkoutPage,
    page,
    browser,
  }) => {
    await loginPage.goto();
    await loginPage.login('visual_user');
    await expect(inventoryPage.inventoryList).toBeVisible();

    const prices = await inventoryPage.productPrices();
    expect(prices).toHaveLength(6);
    expect(prices).not.toEqual([...CATALOG_AZ]);

    await inventoryPage.goto();
    await expect(inventoryPage.inventoryList).toBeVisible();
    const pricesAfterGoto = await inventoryPage.productPrices();
    expect(pricesAfterGoto).not.toEqual(prices);
    expect(pricesAfterGoto).not.toEqual([...CATALOG_AZ]);

    // Backpack image is the dog 404 on inventory for visual_user.
    await expect(inventoryPage.itemImage('sauce-labs-backpack')).toHaveAttribute('src', /sl-404/);

    // Direct detail shows the real backpack image (not sl-404).
    await productPage.goto(4);
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.name).toHaveText('Sauce Labs Backpack');
    await expect(productPage.price).toHaveText('$29.99');
    await expect(productPage.itemImage('sauce-labs-backpack')).not.toHaveAttribute('src', /sl-404/);

    await inventoryPage.goto();
    await expect(inventoryPage.inventoryList).toBeVisible();

    // Layout classes (DOM, not screenshots).
    const names = page.getByTestId('inventory-item-name');
    await expect(names.filter({ hasText: 'Sauce Labs Bolt T-Shirt' })).toHaveClass(/align_right/);
    await expect(names.filter({ hasText: 'Sauce Labs Fleece Jacket' })).toHaveClass(/align_right/);
    await expect(names.filter({ hasText: 'Sauce Labs Backpack' })).not.toHaveClass(/align_right/);
    await expect(names.filter({ hasText: 'Sauce Labs Bike Light' })).not.toHaveClass(/align_right/);
    await expect(names.filter({ hasText: 'Sauce Labs Onesie' })).not.toHaveClass(/align_right/);
    await expect(names.filter({ hasText: 'Test.allTheThings() T-Shirt (Red)' })).not.toHaveClass(
      /align_right/,
    );

    await expect(
      inventoryPage.addToCartButton('test.allthethings()-t-shirt-(red)'),
    ).toHaveClass(/btn_inventory_misaligned/);
    await expect(inventoryPage.addToCartButton('sauce-labs-backpack')).not.toHaveClass(
      /btn_inventory_misaligned/,
    );
    await expect(inventoryPage.addToCartButton('sauce-labs-bike-light')).not.toHaveClass(
      /btn_inventory_misaligned/,
    );

    // Same-viewport cart icon comparison vs standard_user (no magic coordinates).
    const visualCartBox = await inventoryPage.cartLink.boundingBox();
    expect(visualCartBox).toBeTruthy();

    const standard = await browser.newContext();
    try {
      const standardPage = await standard.newPage();
      await standardPage.goto('https://www.saucedemo.com/');
      await standardPage.locator('[data-test=username]').fill('standard_user');
      await standardPage.locator('[data-test=password]').fill('secret_sauce');
      await standardPage.locator('[data-test=login-button]').click();
      await expect(standardPage.locator('[data-test=inventory-list]')).toBeVisible();

      const standardNames = standardPage.locator('[data-test=inventory-item-name]');
      await expect(standardNames.filter({ hasText: 'Sauce Labs Bolt T-Shirt' })).not.toHaveClass(
        /align_right/,
      );
      await expect(standardNames.filter({ hasText: 'Sauce Labs Fleece Jacket' })).not.toHaveClass(
        /align_right/,
      );
      await expect(
        standardPage.locator('[data-test="add-to-cart-test.allthethings()-t-shirt-(red)"]'),
      ).not.toHaveClass(/btn_inventory_misaligned/);

      const standardCartBox = await standardPage
        .locator('[data-test=shopping-cart-link]')
        .boundingBox();
      expect(standardCartBox).toBeTruthy();
      expect(visualCartBox!.x).toBeLessThan(standardCartBox!.x - 50);
      expect(visualCartBox!.y).toBeGreaterThan(standardCartBox!.y);
    } finally {
      await standard.close();
    }

    await page.evaluate(() => localStorage.setItem('cart-contents', '[4]'));
    await inventoryPage.goto();
    await expect(inventoryPage.cartBadge).toHaveText('1');
    await inventoryPage.openCart();
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.inventoryItems).toHaveCount(1);
    await expect(cartPage.itemName('Sauce Labs Backpack')).toBeVisible();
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
