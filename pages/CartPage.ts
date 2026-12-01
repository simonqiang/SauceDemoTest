import { type Locator, type Page } from '@playwright/test';
import type { ProductSlug } from './InventoryPage';

export class CartPage {
  readonly title: Locator;
  readonly cartList: Locator;
  readonly inventoryItems: Locator;
  readonly continueShopping: Locator;
  readonly checkout: Locator;

  constructor(public readonly page: Page) {
    this.title = page.getByTestId('title');
    this.cartList = page.getByTestId('cart-list');
    this.inventoryItems = page.getByTestId('inventory-item');
    this.continueShopping = page.getByTestId('continue-shopping');
    this.checkout = page.getByTestId('checkout');
  }

  async goto(): Promise<void> {
    await this.page.goto('/cart.html');
  }

  removeButton(slug: ProductSlug): Locator {
    return this.page.getByTestId(`remove-${slug}`);
  }

  itemName(name: string): Locator {
    return this.page.getByTestId('inventory-item-name').filter({ hasText: name });
  }

  async removeItem(slug: ProductSlug): Promise<void> {
    await this.removeButton(slug).click();
  }

  async continueShoppingClick(): Promise<void> {
    await this.continueShopping.click();
  }

  async checkoutClick(): Promise<void> {
    await this.checkout.click();
  }
}
