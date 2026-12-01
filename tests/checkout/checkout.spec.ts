import fs from 'node:fs/promises';
import { test, expect } from '../../fixtures/test';
import { FAKE_CHECKOUT } from '../../pages/CheckoutPage';

test.describe('Checkout', () => {
  test.beforeEach(async ({ page, inventoryPage }) => {
    await inventoryPage.goto();
    await page.evaluate(() => localStorage.removeItem('cart-contents'));
    await inventoryPage.goto();
  });

  test('completes order for backpack with fake data @smoke', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
  }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.openCart();
    await cartPage.checkoutClick();

    await checkoutPage.fillInformation(FAKE_CHECKOUT);
    // Click Continue — Enter would trigger Cancel (first submit button).
    await checkoutPage.continue();

    await expect(checkoutPage.title).toHaveText('Checkout: Overview');
    await expect(checkoutPage.paymentInfo).toHaveText('SauceCard #31337');
    await expect(checkoutPage.shippingInfo).toHaveText('Free Pony Express Delivery!');
    await expect(checkoutPage.subtotalLabel).toHaveText('Item total: $29.99');
    await expect(checkoutPage.taxLabel).toHaveText('Tax: $2.40');
    await expect(checkoutPage.totalLabel).toHaveText('Total: $32.39');

    await checkoutPage.finish();
    await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
    await expect(checkoutPage.completeText).toBeVisible();
    await expect(inventoryPage.cartBadge).toHaveCount(0);
  });

  test('validates required fields in order', async ({ inventoryPage, cartPage, checkoutPage }) => {
    await inventoryPage.openCart();
    await cartPage.checkoutClick();

    await checkoutPage.continue();
    await expect(checkoutPage.error).toHaveText('Error: First Name is required');

    await checkoutPage.firstName.fill('Test');
    await checkoutPage.continue();
    await expect(checkoutPage.error).toHaveText('Error: Last Name is required');

    await checkoutPage.lastName.fill('User');
    await checkoutPage.continue();
    await expect(checkoutPage.error).toHaveText('Error: Postal Code is required');
  });

  test('Enter in checkout form triggers Cancel, not Continue', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await inventoryPage.openCart();
    await cartPage.checkoutClick();
    await checkoutPage.fillInformation();
    await checkoutPage.firstName.press('Enter');
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.title).toHaveText('Your Cart');
  });

  test('complete page clears cart storage, Back Home, and PDF download', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.openCart();
    await cartPage.checkoutClick();
    await checkoutPage.fillInformation(FAKE_CHECKOUT);
    await checkoutPage.continue();
    await checkoutPage.finish();
    await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');

    await expect(inventoryPage.cartBadge).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBeNull();

    const downloadPromise = page.waitForEvent('download');
    await checkoutPage.generatePdf.click();
    const download = await downloadPromise;
    const filename = download.suggestedFilename();
    expect(filename).toMatch(/^swag-labs-order-.*\.pdf$/);
    expect(await download.failure()).toBeNull();
    const pdfPath = test.info().outputPath(filename);
    await download.saveAs(pdfPath);
    const stat = await fs.stat(pdfPath);
    expect(stat.size).toBeGreaterThan(0);

    await checkoutPage.backHome.click();
    await expect(inventoryPage.inventoryList).toBeVisible();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBeNull();
  });

  test('two items show combined totals on overview', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.addToCart('sauce-labs-bike-light');
    await expect(inventoryPage.cartBadge).toHaveText('2');
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBe('[4,0]');

    await inventoryPage.openCart();
    await cartPage.checkoutClick();
    await checkoutPage.fillInformation(FAKE_CHECKOUT);
    await checkoutPage.continue();

    await expect(checkoutPage.title).toHaveText('Checkout: Overview');
    await expect(checkoutPage.subtotalLabel).toHaveText('Item total: $39.98');
    await expect(checkoutPage.taxLabel).toHaveText('Tax: $3.20');
    await expect(checkoutPage.totalLabel).toHaveText('Total: $43.18');
  });

  test('Cancel on step one returns to cart with items kept', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.addToCart('sauce-labs-bike-light');
    await inventoryPage.openCart();
    await cartPage.checkoutClick();
    await expect(checkoutPage.title).toHaveText('Checkout: Your Information');

    await checkoutPage.cancel();
    await expect(page).toHaveURL(/cart\.html/);
    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.inventoryItems).toHaveCount(2);
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBe('[4,0]');
  });

  test('Cancel on overview returns to inventory and keeps cart', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await inventoryPage.addToCart('sauce-labs-backpack');
    await inventoryPage.addToCart('sauce-labs-bike-light');
    await inventoryPage.openCart();
    await cartPage.checkoutClick();
    await checkoutPage.fillInformation(FAKE_CHECKOUT);
    await checkoutPage.continue();
    await expect(checkoutPage.title).toHaveText('Checkout: Overview');

    await checkoutPage.cancel();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.cartBadge).toHaveText('2');
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBe('[4,0]');
  });
});
