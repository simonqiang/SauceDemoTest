import { test, expect } from '../../fixtures/test';

test.describe('Inventory', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.goto();
    await expect(inventoryPage.inventoryList).toBeVisible();
  });

  test('shows six products', async ({ inventoryPage }) => {
    await expect(inventoryPage.inventoryItems).toHaveCount(6);
    await expect(inventoryPage.title).toHaveText('Products');
  });

  test('sorts by name and price', async ({ inventoryPage }) => {
    const az = await inventoryPage.productNames();
    expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b)));

    await inventoryPage.sortBy('za');
    await expect(inventoryPage.activeOption).toHaveText('Name (Z to A)');
    const za = await inventoryPage.productNames();
    expect(za).toEqual([...az].sort((a, b) => b.localeCompare(a)));

    await inventoryPage.sortBy('lohi');
    await expect(inventoryPage.activeOption).toHaveText('Price (low to high)');
    const lohi = await inventoryPage.productPrices();
    const lohiNums = lohi.map((p) => Number(p.replace('$', '')));
    expect(lohiNums).toEqual([...lohiNums].sort((a, b) => a - b));

    await inventoryPage.sortBy('hilo');
    await expect(inventoryPage.activeOption).toHaveText('Price (high to low)');
    const hilo = await inventoryPage.productPrices();
    const hiloNums = hilo.map((p) => Number(p.replace('$', '')));
    expect(hiloNums).toEqual([...hiloNums].sort((a, b) => b - a));
  });

  test('add and remove backpack updates cart badge @smoke', async ({ inventoryPage }) => {
    await expect(inventoryPage.cartBadge).toHaveCount(0);
    await inventoryPage.addToCart('sauce-labs-backpack');
    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('1');

    await inventoryPage.removeFromCart('sauce-labs-backpack');
    await expect(inventoryPage.addToCartButton('sauce-labs-backpack')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveCount(0);
  });

  test('logout returns to login', async ({ inventoryPage, loginPage, page }) => {
    await inventoryPage.logout();
    await expect(loginPage.loginButton).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test('burger menu All Items, About href, and Reset App State', async ({
    inventoryPage,
    productPage,
    page,
  }) => {
    await page.evaluate(() => localStorage.removeItem('cart-contents'));
    await inventoryPage.goto();

    // All Items from a product detail returns to inventory.
    await inventoryPage.titleLink(4).click();
    await expect(productPage.backToProducts).toBeVisible();
    await inventoryPage.openMenu();
    await inventoryPage.inventorySidebarLink.click();
    await expect(inventoryPage.inventoryList).toBeVisible();
    await expect(page).toHaveURL(/inventory\.html/);

    // About: assert href only — do not navigate off-site.
    await inventoryPage.openMenu();
    await expect(inventoryPage.aboutLink).toHaveAttribute('href', 'https://saucelabs.com/');
    await inventoryPage.closeMenu();

    // Reset clears storage + badge but leaves a stale Remove button; menu stays open.
    await inventoryPage.addToCart('sauce-labs-backpack');
    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('1');
    await inventoryPage.openMenu();
    await inventoryPage.resetLink.click();

    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBeNull();
    await expect(inventoryPage.cartBadge).toHaveCount(0);
    await expect(inventoryPage.removeButton('sauce-labs-backpack')).toBeVisible();
    await expect(inventoryPage.addToCartButton('sauce-labs-backpack')).toHaveCount(0);
    await expect(inventoryPage.resetLink).toBeVisible();
  });
});
