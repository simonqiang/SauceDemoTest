import { type Locator, type Page } from '@playwright/test';

/** Fake checkout data only — Sauce Demo never asks for a real card. */
export const FAKE_CHECKOUT = {
  firstName: 'Test',
  lastName: 'User',
  postalCode: '00000',
} as const;

export class CheckoutPage {
  readonly title: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly postalCode: Locator;
  readonly continueButton: Locator;
  readonly cancelButton: Locator;
  readonly error: Locator;
  readonly finishButton: Locator;
  readonly subtotalLabel: Locator;
  readonly taxLabel: Locator;
  readonly totalLabel: Locator;
  readonly paymentInfo: Locator;
  readonly shippingInfo: Locator;
  readonly completeHeader: Locator;
  readonly completeText: Locator;
  readonly backHome: Locator;
  readonly generatePdf: Locator;

  constructor(public readonly page: Page) {
    this.title = page.getByTestId('title');
    this.firstName = page.getByTestId('firstName');
    this.lastName = page.getByTestId('lastName');
    this.postalCode = page.getByTestId('postalCode');
    this.continueButton = page.getByTestId('continue');
    this.cancelButton = page.getByTestId('cancel');
    this.error = page.getByTestId('error');
    this.finishButton = page.getByTestId('finish');
    this.subtotalLabel = page.getByTestId('subtotal-label');
    this.taxLabel = page.getByTestId('tax-label');
    this.totalLabel = page.getByTestId('total-label');
    this.paymentInfo = page.getByTestId('payment-info-value');
    this.shippingInfo = page.getByTestId('shipping-info-value');
    this.completeHeader = page.getByTestId('complete-header');
    this.completeText = page.getByTestId('complete-text');
    this.backHome = page.getByTestId('back-to-products');
    this.generatePdf = page.getByTestId('generate-pdf-order');
  }

  async gotoStepOne(): Promise<void> {
    await this.page.goto('/checkout-step-one.html');
  }

  /**
   * Fill step one and click Continue.
   * Do not press Enter — Cancel is the first submit button in the form.
   */
  async fillInformation(data = FAKE_CHECKOUT): Promise<void> {
    await this.firstName.fill(data.firstName);
    await this.lastName.fill(data.lastName);
    await this.postalCode.fill(data.postalCode);
  }

  async continue(): Promise<void> {
    await this.continueButton.click();
  }

  async cancel(): Promise<void> {
    await this.cancelButton.click();
  }

  async finish(): Promise<void> {
    await this.finishButton.click();
  }

  async completeCheckout(data = FAKE_CHECKOUT): Promise<void> {
    await this.fillInformation(data);
    await this.continue();
    await this.finish();
  }
}
