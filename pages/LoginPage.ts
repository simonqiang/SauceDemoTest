import { type Locator, type Page } from '@playwright/test';

export class LoginPage {
  readonly username: Locator;
  readonly password: Locator;
  readonly loginButton: Locator;
  readonly error: Locator;
  readonly errorButton: Locator;

  constructor(public readonly page: Page) {
    this.username = page.getByTestId('username');
    this.password = page.getByTestId('password');
    this.loginButton = page.getByTestId('login-button');
    this.error = page.getByTestId('error');
    this.errorButton = page.getByTestId('error-button');
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  async login(username: string, password = 'secret_sauce'): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.loginButton.click();
  }

  async loginAs(username: string, options?: { password?: string; timeout?: number }): Promise<void> {
    const password = options?.password ?? 'secret_sauce';
    await this.username.fill(username);
    await this.password.fill(password);
    await this.loginButton.click({ timeout: options?.timeout });
  }
}
