import { test, expect } from '../../fixtures/test';

// Login flows must run logged out — do not reuse storageState.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Login', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.goto();
  });

  test('standard_user can log in @smoke', async ({ loginPage, inventoryPage, page }) => {
    await loginPage.login('standard_user');
    await expect(inventoryPage.inventoryList).toBeVisible();
    await expect(page).toHaveURL(/inventory\.html/);
    await expect(inventoryPage.title).toHaveText('Products');
  });

  test('empty submit shows username required and error UI dismisses', async ({ loginPage, page }) => {
    await loginPage.loginButton.click();
    await expect(loginPage.error).toHaveText('Epic sadface: Username is required');
    // Class is `input_error form_input error` — assert the standalone `error` token, not `input_error`.
    await expect(loginPage.username).toHaveClass(/\berror\b/);
    await expect(loginPage.password).toHaveClass(/\berror\b/);
    await expect(page.locator('.error_icon')).toHaveCount(2);

    await loginPage.errorButton.click();
    await expect(loginPage.error).toHaveCount(0);
    await expect(loginPage.errorButton).toHaveCount(0);
    await expect(loginPage.username).not.toHaveClass(/\berror\b/);
    await expect(loginPage.password).not.toHaveClass(/\berror\b/);
    await expect(page.locator('.error_icon')).toHaveCount(0);
  });

  test('username only shows password required', async ({ loginPage }) => {
    await loginPage.username.fill('standard_user');
    await loginPage.loginButton.click();
    await expect(loginPage.error).toHaveText('Epic sadface: Password is required');
  });

  test('wrong password shows credentials mismatch', async ({ loginPage }) => {
    await loginPage.login('standard_user', 'wrong_password');
    await expect(loginPage.error).toHaveText(
      'Epic sadface: Username and password do not match any user in this service',
    );
  });

  test('locked_out_user is rejected but still gets a session cookie', async ({
    loginPage,
    inventoryPage,
    page,
    context,
  }) => {
    await loginPage.login('locked_out_user');
    await expect(loginPage.error).toHaveText('Epic sadface: Sorry, this user has been locked out.');
    await expect(page).toHaveURL(/\/$/);

    const cookies = await context.cookies();
    expect(cookies.some((c) => c.name === 'session-username' && c.value === 'locked_out_user')).toBe(
      true,
    );

    await page.goto('/inventory.html');
    await expect(page).toHaveURL(/\/$/);
    await expect(loginPage.error).toContainText(
      "Epic sadface: You can only access '/inventory.html' when you are logged in.",
    );
    await expect(inventoryPage.inventoryList).toHaveCount(0);
    const cookiesAfter = await context.cookies();
    expect(
      cookiesAfter.some((c) => c.name === 'session-username' && c.value === 'locked_out_user'),
    ).toBe(true);
  });

  test('logged-out user is redirected from inventory', async ({ page, loginPage }) => {
    await page.goto('/inventory.html');
    await expect(page).toHaveURL(/\/$/);
    await expect(loginPage.error).toContainText(
      "Epic sadface: You can only access '/inventory.html' when you are logged in.",
    );
  });

  test('logged-out user is redirected from cart, checkout, and item routes', async ({
    page,
    loginPage,
    inventoryPage,
  }) => {
    const cases: Array<{ path: string; accessPath: string }> = [
      { path: '/cart.html', accessPath: '/cart.html' },
      { path: '/checkout-step-one.html', accessPath: '/checkout-step-one.html' },
      { path: '/checkout-step-two.html', accessPath: '/checkout-step-two.html' },
      { path: '/checkout-complete.html', accessPath: '/checkout-complete.html' },
      // Query string is stripped from the access path in the error message.
      { path: '/inventory-item.html?id=4', accessPath: '/inventory-item.html' },
    ];

    for (const { path, accessPath } of cases) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/$/);
      await expect(loginPage.error).toHaveText(
        `Epic sadface: You can only access '${accessPath}' when you are logged in.`,
      );
      await expect(inventoryPage.inventoryList).toHaveCount(0);
    }
  });
});
