import { test, expect } from '../../fixtures/test';

test.describe('Product detail', () => {
  test('opens backpack detail and returns to inventory', async ({ inventoryPage, productPage, page }) => {
    await inventoryPage.goto();
    await inventoryPage.titleLink(4).click();
    // SPA updates the URL before the inventory list unmounts — wait for detail chrome.
    await expect(page).toHaveURL(/inventory-item\.html\?id=4/);
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.name).toHaveText('Sauce Labs Backpack');
    await expect(productPage.price).toHaveText('$29.99');
    await expect(productPage.addToCart).toBeVisible();

    await productPage.back();
    await expect(inventoryPage.inventoryList).toBeVisible();
  });

  test('handles red t-shirt slug with special characters', async ({ inventoryPage, productPage, page }) => {
    await inventoryPage.goto();
    await inventoryPage.addToCart('test.allthethings()-t-shirt-(red)');
    await expect(inventoryPage.removeButton('test.allthethings()-t-shirt-(red)')).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveText('1');

    await inventoryPage.titleLink(3).click();
    await expect(page).toHaveURL(/inventory-item\.html\?id=3/);
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.name).toHaveCount(1);
    await expect(productPage.name).toHaveText('Test.allTheThings() T-Shirt (Red)');
    await expect(productPage.itemImage('test.allthethings()-t-shirt-(red)')).toBeVisible();
    await expect(productPage.remove).toBeVisible();
  });

  test('unknown product id shows ITEM NOT FOUND', async ({ productPage }) => {
    await productPage.goto(99);
    await expect(productPage.name).toHaveText('ITEM NOT FOUND');
    await expect(productPage.price).toHaveText('$√-1');
    await expect(productPage.addToCart).toBeVisible();
  });

  test('detail add/remove toggles generic button and cart badge', async ({
    inventoryPage,
    productPage,
    page,
  }) => {
    await inventoryPage.goto();
    await page.evaluate(() => localStorage.removeItem('cart-contents'));
    await inventoryPage.goto();

    await inventoryPage.titleLink(4).click();
    await expect(page).toHaveURL(/inventory-item\.html\?id=4/);
    await expect(productPage.backToProducts).toBeVisible();
    await expect(productPage.addToCart).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveCount(0);

    // Detail uses generic data-test values (no product slug).
    await productPage.addToCartClick();
    await expect(productPage.remove).toBeVisible();
    await expect(productPage.addToCart).toHaveCount(0);
    await expect(inventoryPage.cartBadge).toHaveText('1');

    await productPage.removeClick();
    await expect(productPage.addToCart).toBeVisible();
    await expect(productPage.remove).toHaveCount(0);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
  });
});
