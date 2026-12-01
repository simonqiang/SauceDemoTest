import { test, expect } from '../../fixtures/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('problem_user observed broken behavior', () => {
  test.beforeEach(async ({ loginPage, inventoryPage }) => {
    await loginPage.goto();
    await loginPage.login('problem_user');
    await expect(inventoryPage.inventoryList).toBeVisible();
  });

  test('inventory images all resolve to the 404 dog asset', async ({ inventoryPage }) => {
    const images = inventoryPage.page.locator('[data-test^="inventory-item-"][data-test$="-img"]');
    await expect(images).toHaveCount(6);
    for (const img of await images.all()) {
      await expect(img).toHaveAttribute('src', /sl-404/);
    }
  });

  test('sort select snaps back to A–Z without changing order', async ({ inventoryPage }) => {
    const before = await inventoryPage.productNames();
    await inventoryPage.sortBy('za');
    await expect(inventoryPage.activeOption).toHaveText('Name (A to Z)');
    await expect(await inventoryPage.productNames()).toEqual(before);
  });

  test('add works only for backpack, bike light, and onesie', async ({ inventoryPage }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toBeVisible();

    await inventoryPage.addToCart('sauce-labs-bike-light');
    await expect(inventoryPage.removeButton('sauce-labs-bike-light')).toBeVisible();

    await inventoryPage.addToCart('sauce-labs-onesie');
    await expect(inventoryPage.removeButton('sauce-labs-onesie')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('3');

    // These adds do nothing for problem_user.
    await inventoryPage.addToCart('sauce-labs-bolt-t-shirt');
    await expect(inventoryPage.addToCartButton('sauce-labs-bolt-t-shirt')).toBeVisible();

    await inventoryPage.addToCart('sauce-labs-fleece-jacket');
    await expect(inventoryPage.addToCartButton('sauce-labs-fleece-jacket')).toBeVisible();

    await inventoryPage.addToCart('test.allthethings()-t-shirt-(red)');
    await expect(inventoryPage.addToCartButton('test.allthethings()-t-shirt-(red)')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('3');
  });

  test('product title links open id+1 (wrong product)', async ({ inventoryPage, productPage, page }) => {
    // Backpack (id 4) → Fleece Jacket (id 5)
    await inventoryPage.titleLink(4).click();
    await expect(page).toHaveURL(/inventory-item\.html\?id=5/);
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.name).toHaveCount(1);
    await expect(productPage.name).toHaveText('Sauce Labs Fleece Jacket');
    await productPage.back();
    await expect(inventoryPage.inventoryList).toBeVisible();

    // Fleece Jacket (id 5) → id 6 ITEM NOT FOUND
    await inventoryPage.titleLink(5).click();
    await expect(page).toHaveURL(/inventory-item\.html\?id=6/);
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.name).toHaveCount(1);
    await expect(productPage.name).toHaveText('ITEM NOT FOUND');
  });

  test('remaining title links open id+1 (bike/bolt/onesie/red tee)', async ({
    inventoryPage,
    productPage,
    page,
  }) => {
    const cases: Array<{ fromId: number; toId: number; expectedName: string }> = [
      { fromId: 0, toId: 1, expectedName: 'Sauce Labs Bolt T-Shirt' },
      { fromId: 1, toId: 2, expectedName: 'Sauce Labs Onesie' },
      { fromId: 2, toId: 3, expectedName: 'Test.allTheThings() T-Shirt (Red)' },
      { fromId: 3, toId: 4, expectedName: 'Sauce Labs Backpack' },
    ];

    for (const { fromId, toId, expectedName } of cases) {
      await inventoryPage.goto();
      await expect(inventoryPage.inventoryList).toBeVisible();
      await inventoryPage.titleLink(fromId).click();
      await expect(page).toHaveURL(new RegExp(`inventory-item\\.html\\?id=${toId}`));
      await expect(productPage.backToProducts).toBeVisible();
      await expect(productPage.name).toHaveCount(1);
      await expect(productPage.name).toHaveText(expectedName);
    }
  });

  test('inventory Remove does nothing', async ({ inventoryPage, page }) => {
    await page.evaluate(() => localStorage.removeItem('cart-contents'));
    await inventoryPage.goto();
    await inventoryPage.addToCart('sauce-labs-backpack');
    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('1');

    await inventoryPage.removeFromCart('sauce-labs-backpack');
    // Remove is a no-op: button stays Remove, badge and storage unchanged.
    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toBeVisible();
    await expect(inventoryPage.addToCartButton('sauce-labs-backpack')).toHaveCount(0);
    await expect(inventoryPage.cartBadge).toHaveText('1');
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBe('[4]');
  });

  test('detail page Add does nothing for bolt', async ({ inventoryPage, productPage, page }) => {
    await page.evaluate(() => localStorage.removeItem('cart-contents'));
    await inventoryPage.goto();
    await productPage.goto(1); // Sauce Labs Bolt T-Shirt
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.name).toHaveText('Sauce Labs Bolt T-Shirt');
    await expect(productPage.addToCart).toBeVisible();

    await productPage.addToCartClick();
    await expect(productPage.addToCart).toBeVisible();
    await expect(productPage.remove).toHaveCount(0);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBeNull();
  });

  test('direct detail for backpack shows correct image (not inventory 404)', async ({
    productPage,
  }) => {
    // Use goto(id), not title click — title link id 4 still opens id 5 for problem_user.
    await productPage.goto(4);
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.name).toHaveText('Sauce Labs Backpack');
    await expect(productPage.price).toHaveText('$29.99');
    await expect(productPage.itemImage('sauce-labs-backpack')).not.toHaveAttribute(
      'src',
      /sl-404/,
    );
  });

  test('cart page shows backpack and Remove clears cart', async ({
    inventoryPage,
    cartPage,
    page,
  }) => {
    await page.evaluate(() => localStorage.setItem('cart-contents', '[4]'));
    await inventoryPage.goto();
    await inventoryPage.openCart();

    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.itemName('Sauce Labs Backpack')).toBeVisible();
    await expect(cartPage.inventoryItems).toHaveCount(1);
    await expect(cartPage.inventoryItems.getByTestId('inventory-item-price')).toHaveText('$29.99');
    await expect(cartPage.checkout).toBeVisible();

    await cartPage.removeItem('sauce-labs-backpack');
    await expect(cartPage.inventoryItems).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBe('[]');
    await expect(inventoryPage.cartBadge).toHaveCount(0);
  });

  test('checkout cannot complete because last name overwrites first name', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
  }) => {
    await inventoryPage.openCart();
    // May already have items from earlier cart LS of this session; ensure at least checkout reachable.
    await cartPage.checkoutClick();

    await checkoutPage.firstName.fill('Test');
    // Typing into Last Name overwrites First Name with the last character; Last Name stays empty.
    await checkoutPage.lastName.pressSequentially('User');
    await expect(checkoutPage.firstName).toHaveValue('r');
    await expect(checkoutPage.lastName).toHaveValue('');
    await checkoutPage.postalCode.fill('00000');
    await checkoutPage.continue();
    await expect(checkoutPage.error).toHaveText('Error: Last Name is required');
  });
});
