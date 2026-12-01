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

  test('empty submit shows username required', async ({ loginPage }) => {
    await loginPage.loginButton.click();
    await expect(loginPage.error).toHaveText('Epic sadface: Username is required');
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

  test('locked_out_user is rejected', async ({ loginPage }) => {
    await loginPage.login('locked_out_user');
    await expect(loginPage.error).toHaveText('Epic sadface: Sorry, this user has been locked out.');
  });

  test('logged-out user is redirected from inventory', async ({ page, loginPage }) => {
    await page.goto('/inventory.html');
    await expect(page).toHaveURL(/\/$/);
    await expect(loginPage.error).toContainText(
      "Epic sadface: You can only access '/inventory.html' when you are logged in.",
    );
  });
});
