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
    expect(download.suggestedFilename()).toMatch(/^swag-labs-order-.*\.pdf$/);

    await checkoutPage.backHome.click();
    await expect(inventoryPage.inventoryList).toBeVisible();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.cartBadge).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('cart-contents'))).toBeNull();
  });
});
