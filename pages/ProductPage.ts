import { type Locator, type Page } from '@playwright/test';
import type { ProductSlug } from './InventoryPage';

export class ProductPage {
  readonly backToProducts: Locator;
  readonly name: Locator;
  readonly description: Locator;
  readonly price: Locator;
  readonly addToCart: Locator;
  readonly remove: Locator;

  constructor(public readonly page: Page) {
    this.backToProducts = page.getByTestId('back-to-products');
    this.name = page.getByTestId('inventory-item-name');
    this.description = page.getByTestId('inventory-item-desc');
    this.price = page.getByTestId('inventory-item-price');
    this.addToCart = page.getByTestId('add-to-cart');
    this.remove = page.getByTestId('remove');
  }

  async goto(id: number): Promise<void> {
    await this.page.goto(`/inventory-item.html?id=${id}`);
  }

  itemImage(slug: ProductSlug): Locator {
    return this.page.getByTestId(`item-${slug}-img`);
  }

  async addToCartClick(): Promise<void> {
    await this.addToCart.click();
  }

  async removeClick(): Promise<void> {
    await this.remove.click();
  }

  async back(): Promise<void> {
    await this.backToProducts.click();
  }
}
