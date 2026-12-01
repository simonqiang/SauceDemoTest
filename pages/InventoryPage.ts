import { type Locator, type Page } from '@playwright/test';

export type ProductSlug =
  | 'sauce-labs-backpack'
  | 'sauce-labs-bike-light'
  | 'sauce-labs-bolt-t-shirt'
  | 'sauce-labs-fleece-jacket'
  | 'sauce-labs-onesie'
  | 'test.allthethings()-t-shirt-(red)';

export class InventoryPage {
  readonly title: Locator;
  readonly inventoryList: Locator;
  readonly inventoryItems: Locator;
  readonly sortSelect: Locator;
  readonly activeOption: Locator;
  readonly cartLink: Locator;
  readonly cartBadge: Locator;
  readonly menuButton: Locator;
  readonly menuCloseButton: Locator;
  readonly logoutLink: Locator;
  readonly resetLink: Locator;
  readonly inventorySidebarLink: Locator;
  readonly aboutLink: Locator;

  constructor(public readonly page: Page) {
    this.title = page.getByTestId('title');
    this.inventoryList = page.getByTestId('inventory-list');
    this.inventoryItems = page.getByTestId('inventory-item');
    this.sortSelect = page.getByTestId('product-sort-container');
    this.activeOption = page.getByTestId('active-option');
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.cartBadge = page.getByTestId('shopping-cart-badge');
    // data-test open-menu/close-menu sit on IMG elements; click the real buttons.
    this.menuButton = page.locator('#react-burger-menu-btn');
    this.menuCloseButton = page.locator('#react-burger-cross-btn');
    this.logoutLink = page.getByTestId('logout-sidebar-link');
    this.resetLink = page.getByTestId('reset-sidebar-link');
    this.inventorySidebarLink = page.getByTestId('inventory-sidebar-link');
    this.aboutLink = page.getByTestId('about-sidebar-link');
  }

  async goto(): Promise<void> {
    await this.page.goto('/inventory.html');
  }

  itemName(name: string): Locator {
    return this.page.getByTestId('inventory-item-name').filter({ hasText: name });
  }

  addToCartButton(slug: ProductSlug): Locator {
    return this.page.getByTestId(`add-to-cart-${slug}`);
  }

  removeButton(slug: ProductSlug): Locator {
    return this.page.getByTestId(`remove-${slug}`);
  }

  itemImage(slug: ProductSlug): Locator {
    return this.page.getByTestId(`inventory-item-${slug}-img`);
  }

  titleLink(productId: number): Locator {
    return this.page.getByTestId(`item-${productId}-title-link`);
  }

  async addToCart(slug: ProductSlug): Promise<void> {
    await this.addToCartButton(slug).click();
  }

  async removeFromCart(slug: ProductSlug): Promise<void> {
    await this.removeButton(slug).click();
  }

  async sortBy(value: 'az' | 'za' | 'lohi' | 'hilo'): Promise<void> {
    await this.sortSelect.selectOption(value);
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  async openMenu(): Promise<void> {
    await this.menuButton.click();
  }

  async closeMenu(): Promise<void> {
    await this.menuCloseButton.click();
  }

  async logout(): Promise<void> {
    await this.openMenu();
    await this.logoutLink.click();
  }

  async productNames(): Promise<string[]> {
    return this.page.getByTestId('inventory-item-name').allTextContents();
  }

  async productPrices(): Promise<string[]> {
    return this.page.getByTestId('inventory-item-price').allTextContents();
  }
}
