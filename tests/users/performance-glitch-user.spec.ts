import { test, expect } from '../../fixtures/test';

test.use({ storageState: { cookies: [], origins: [] } });

/**
 * performance_glitch_user adds ~5s delays on login, sort, and back navigation.
 * Timeouts are raised only in this file so the rest of the suite stays fast.
 */
test.describe('performance_glitch_user observed delays', () => {
  test.describe.configure({ timeout: 45_000 });

  test('login eventually reaches inventory (~5s delay)', async ({ loginPage, inventoryPage }) => {
    await loginPage.goto();
    await loginPage.loginAs('performance_glitch_user', { timeout: 20_000 });
    await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });
  });

  test('sort eventually applies after ~5s main-thread block', async ({
    loginPage,
    inventoryPage,
  }) => {
    await loginPage.goto();
    await loginPage.loginAs('performance_glitch_user', { timeout: 20_000 });
    await expect(inventoryPage.inventoryList).toBeVisible({ timeout: 20_000 });

    const before = await inventoryPage.productNames();
    await inventoryPage.sortSelect.selectOption('za', { timeout: 20_000 });
    await expect(inventoryPage.activeOption).toHaveText('Name (Z to A)', { timeout: 20_000 });
    const after = await inventoryPage.productNames();
    expect(after).toEqual([...before].sort((a, b) => b.localeCompare(a)));
  });
});
