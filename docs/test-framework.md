# How the test suite works and stays reusable

This guide explains the Sauce Demo test suite for someone who knows basic JavaScript or TypeScript but is new to Playwright.
For each test's actions and assertions, read the [test case reference](./test-cases.md).
For installation and run commands, read the [README](../README.md).

## What this project tests

The project drives [Sauce Demo](https://www.saucedemo.com/) through a real Chromium browser.
It fills forms, clicks buttons, checks page content, and inspects browser cookies and local storage.
It does not contain the Sauce Demo application, a backend service, or a database.
There is no local application server to start.

The suite contains 56 runnable tests, including one authentication setup test.
The other 55 cover login, inventory, product details, cart, checkout, and special demo users.
The current count comes from Playwright discovery:

```bash
npx playwright test --list
```

These are functional end-to-end tests, not unit tests.
The special-user tests also describe known broken behavior.
A passing `problem_user` test can mean that a broken button remains broken, because that is the test's explicit expectation.
Those expectations describe this demo, not requirements to copy into a real store.

## Where each responsibility lives

| Source | Responsibility |
| --- | --- |
| [package.json](../package.json) | Defines commands and pins Playwright, TypeScript, and reporting dependencies. |
| [playwright.config.ts](../playwright.config.ts) | Defines projects, browser settings, authentication reuse, timeouts, retries, parallelism, and reporters. |
| [tests/auth.setup.ts](../tests/auth.setup.ts) | Logs in as `standard_user` and saves browser storage state. |
| [fixtures/test.ts](../fixtures/test.ts) | Creates typed page objects and supplies them to individual tests. |
| [pages/](../pages/) | Contains screen locators and reusable interactions. |
| [tests/](../tests/) | Contains scenarios and assertions about the application. |
| [.github/workflows/playwright.yml](../.github/workflows/playwright.yml) | Installs dependencies, runs tests in CI, and uploads reports. |

The dependency flow is:

```text
npm test
  -> Playwright reads playwright.config.ts
  -> setup project runs tests/auth.setup.ts
       -> logs in as standard_user
       -> saves playwright/.auth/user.json
  -> chromium project runs the selected spec files
       -> creates an isolated browser context for each test
       -> applies saved storage state, unless the spec overrides it
       -> fixtures construct requested page objects
       -> beforeEach prepares the scenario
       -> test calls page objects and checks results
       -> Playwright closes the test context
  -> reporters write terminal output, HTML, and Allure results
```

This is a dependency diagram, not a promise that specs run in this order.
The Chromium tests can run in parallel after the setup dependency succeeds.

## How authentication is reused without sharing a live session

### The setup project

[tests/auth.setup.ts](../tests/auth.setup.ts) uses Playwright's own `test`, renamed to `setup`.
It does not import the custom fixtures.
Its steps are:

1. Open `/`, resolved against the configured base URL.
2. Fill the published `standard_user` credentials.
3. Click Login.
4. Wait for the inventory list to be visible.
5. Save the context's storage state to `playwright/.auth/user.json`.

The [configuration](../playwright.config.ts) makes the `chromium` project depend on `setup`.
In a normal command-line run, the selected Chromium tests wait for this setup project.
If setup fails, its dependent tests do not proceed normally.

Saving storage state is not the same as sharing a browser tab.
Playwright creates a separate context for each test and initializes it from the saved file.
Cookies and local storage changes in one context do not update another test's context or rewrite that file.
Session storage is not part of this default storage-state snapshot.

This avoids repeating the standard-user login for every shopping scenario while preserving test isolation.
The authentication file is generated output and is excluded by [.gitignore](../.gitignore).

### Tests that need a different user

[Login tests](../tests/login/login.spec.ts) and all [special-user specs](../tests/users/) override the saved state:

```ts
test.use({ storageState: { cookies: [], origins: [] } });
```

Each of those tests starts without the standard user's cookies or saved local storage.
Login tests remain logged out until their own actions log in.
Special-user specs log in as the account under test, usually in `beforeEach`.
The performance login test and the visual-user test perform their login in the test body.

The setup dependency remains part of the project configuration even when a spec overrides `storageState`.
An empty-state override does not remove that dependency.

### Authentication in UI mode

The saved authentication file is generated, not permanent.
Playwright UI mode does not automatically run setup dependencies by default.
If the file is absent or stale, enable the `setup` project in the UI filter and run `authenticate as standard_user` before the shopping tests.

The current `npm run test:ui` command includes `--headed`.
UI mode provides the test explorer and recorded action views.
The headed option also allows a separate browser window to show execution when you run a test.
Opening UI mode does not itself execute every test.

## What a page object is

A page object is a TypeScript class that groups the locators and interactions for a screen.
It follows the Page Object Model pattern.

In [LoginPage.ts](../pages/LoginPage.ts), the constructor receives Playwright's `Page` and creates locators.
The `login()` method fills the two fields and clicks the button:

```ts
async login(username: string, password = 'secret_sauce'): Promise<void> {
	await this.username.fill(username);
	await this.password.fill(password);
	await this.loginButton.click();
}
```

Tests can call `loginPage.login('standard_user')` instead of repeating those interactions.
`loginAs()` provides the same interaction with optional password and click-timeout settings.
The performance-user fixture setup uses it to allow a slower login.

Constructing a page object does not open its screen.
Navigation happens only when a test calls a method such as `goto()` or clicks a link.

### The five page objects

| Page object | Reusable elements and interactions | Important distinction |
| --- | --- | --- |
| [LoginPage](../pages/LoginPage.ts) | Username, password, login button, error UI, navigation to `/`, and login methods. | Login methods do not assert that login succeeded. Tests can use them for both accepted and rejected logins. |
| [InventoryPage](../pages/InventoryPage.ts) | Product list, sorting, product links and images, add and remove buttons, cart navigation, and burger menu. | Also holds shared header locators used on other screens, such as the cart badge. |
| [ProductPage](../pages/ProductPage.ts) | Product name, description, price, image, direct navigation by ID, add, remove, and Back to products. | Detail buttons use generic test IDs such as `add-to-cart`, not the inventory button IDs containing a product slug. |
| [CartPage](../pages/CartPage.ts) | Cart rows, names, removal, Continue Shopping, and Checkout. | Removal here can work for a special user even when removal on inventory does not. |
| [CheckoutPage](../pages/CheckoutPage.ts) | Customer fields, validation errors, overview totals, Finish, completion content, Back Home, and PDF generation. | One object covers the information, overview, and completion screens. A locator is useful only when its screen is present. |

### Why locators are reusable

The [configuration](../playwright.config.ts) sets `testIdAttribute: 'data-test'`.
Therefore:

```ts
page.getByTestId('username')
```

targets an element with `data-test="username"`, not Playwright's default `data-testid`.
Most page objects use these attributes instead of long CSS paths.
If the application changes one of these attributes, its page-object definition is the main place to update.
Some specs also use direct locators, so selector reuse is substantial but not complete.

A `Locator` describes how to find an element.
It is not a frozen reference to an old DOM element.
Playwright resolves it for each action or assertion, which helps when the application re-renders.

The burger-menu buttons are a deliberate exception.
[InventoryPage.ts](../pages/InventoryPage.ts) targets `#react-burger-menu-btn` and `#react-burger-cross-btn`.
The corresponding `data-test` attributes sit on images, while these IDs target the actual buttons.

### Product identifiers

[InventoryPage.ts](../pages/InventoryPage.ts) defines `ProductSlug` as a union of the six supported strings.
Methods such as `addToCart()` and `removeItem()` accept this type.
TypeScript can reject a misspelled slug before a browser run.

The current identifiers are:

| Product | Numeric ID | `ProductSlug` |
| --- | --- | --- |
| Sauce Labs Bike Light | `0` | `sauce-labs-bike-light` |
| Sauce Labs Bolt T-Shirt | `1` | `sauce-labs-bolt-t-shirt` |
| Sauce Labs Onesie | `2` | `sauce-labs-onesie` |
| Test.allTheThings() T-Shirt (Red) | `3` | `test.allthethings()-t-shirt-(red)` |
| Sauce Labs Backpack | `4` | `sauce-labs-backpack` |
| Sauce Labs Fleece Jacket | `5` | `sauce-labs-fleece-jacket` |

Numeric IDs identify detail routes and values in `cart-contents`.
Slugs identify inventory buttons and images.
They are different representations, not interchangeable arguments.

The red-shirt slug includes punctuation.
`getByTestId()` accepts that string directly, so tests do not need to escape it as a CSS selector.

## What a fixture is

A fixture prepares a resource, supplies it to a test, and defines its lifetime.
Playwright provides built-in fixtures such as `browser`, `context`, and `page`.
This project adds five page-object fixtures in [fixtures/test.ts](../fixtures/test.ts).

The custom `test` extends Playwright's base `test` with a `SauceFixtures` type:

```ts
loginPage: async ({ page }, use) => {
	await use(new LoginPage(page));
},
```

Here is what that definition means:

1. `{ page }` requests Playwright's built-in page fixture.
2. `new LoginPage(page)` wraps that page in the login page object.
3. `use(...)` supplies the object to a requesting hook or test.
4. Code after `await use(...)` would perform fixture teardown. These page-object fixtures do not need custom teardown.

The fixtures are test-scoped by default.
Playwright creates requested fixtures when needed, rather than constructing every page object for every test.
If a hook and the test request `inventoryPage`, they receive the same fixture instance for that test.

All page objects requested by one test wrap the same `page`.
There are not five browser tabs because there are five classes.
For example, `inventoryPage.openCart()` navigates that shared tab, after which `cartPage` locators target the cart screen.

Playwright owns and closes the normal test page and context.
The visual-user test creates an extra context itself and closes it in a `finally` block.

These fixtures are not a directory of static JSON test data.
Here, the word means reusable test setup and resource injection.

## How a test uses the reusable pieces

The smoke login scenario in [login.spec.ts](../tests/login/login.spec.ts) shows the separation:

```ts
import { test, expect } from '../../fixtures/test';

test('standard_user can log in @smoke', async ({ loginPage, inventoryPage, page }) => {
	await loginPage.login('standard_user');
	await expect(inventoryPage.inventoryList).toBeVisible();
	await expect(page).toHaveURL(/inventory\.html/);
	await expect(inventoryPage.title).toHaveText('Products');
});
```

The file's `beforeEach` opens the login page before this body runs.
Destructuring the callback arguments requests the named fixtures.
Importing `test` from the custom fixture module is what makes `loginPage` and `inventoryPage` available.
Importing `test` directly from `@playwright/test` would not provide them.

The page object owns the interaction.
The spec owns the expected result.
This keeps `login()` usable for `standard_user`, `locked_out_user`, and the deliberately broken users without embedding one success expectation.

The same division supports a shopping flow:

```text
inventoryPage.addToCart('sauce-labs-backpack')
  -> inventoryPage.openCart()
  -> cartPage.checkoutClick()
  -> checkoutPage.fillInformation()
  -> checkoutPage.continue()
  -> assertions about overview totals
  -> checkoutPage.finish()
  -> assertions about completion
```

Page-object method names describe the user's action.
Assertions remain visible in the test, so someone reading a scenario can see what makes it pass.

## How checkout data and actions are reused

[CheckoutPage.ts](../pages/CheckoutPage.ts) exports one shared data object:

```ts
export const FAKE_CHECKOUT = {
	firstName: 'Test',
	lastName: 'User',
	postalCode: '00000',
} as const;
```

`fillInformation()` uses this object by default.
It fills fields only.
Despite a broader comment in the source, it does not click Continue.
`continue()` performs that separate action.
`completeCheckout()` combines filling, Continue, and Finish, but no current spec calls that combined helper.
The checkout specs keep these steps separate so they can assert overview values before finishing.

The data is fake and does not include payment-card details.
The demo password is published on Sauce Demo's login page.
Neither is a pattern for storing private credentials or customer information.

`as const` preserves literal field types.
The current method parameter types are inferred from this object, so arbitrary replacement strings do not have a general-purpose checkout-data type.
The existing reuse is the shared default data, not an unrestricted data-driven customer model.

Pressing Enter is not a substitute for `continue()`.
The suite records that Enter in the information form triggers Cancel.
The explicit button click preserves the intended checkout path.

## How tests stay independent

Playwright's fresh context is the main isolation boundary.
Tests do not rely on an earlier test to leave an item in the cart.

[Cart](../tests/cart/cart.spec.ts) and [checkout](../tests/checkout/checkout.spec.ts) hooks also clear `cart-contents` in local storage.
They first visit inventory so JavaScript runs on the correct origin, clear the key, then visit inventory again.
The second visit makes the application render from the cleared storage.

Some special-user tests set `cart-contents` to `'[4]'` to prepare a backpack directly.
This bypasses the Add action.
It isolates cart or checkout behavior when an earlier interaction is broken or irrelevant to that test.
Such a test proves the downstream behavior, not that the full preceding user journey works.

The suite distinguishes these storage outcomes:

- A missing key produces `null` from `localStorage.getItem('cart-contents')`.
- An empty stored cart can be the string `'[]'`.
- `'[4,0]'` represents a backpack followed by a bike light.

Exact storage assertions check this representation and order, not merely the number of items.

## How waits and assertions work

Playwright actions such as `click()` wait for relevant actionability checks.
Locator assertions such as `toBeVisible()` and `toHaveText()` retry until their expectation succeeds or times out.
This is why the suite usually has no fixed sleep.

Not every `expect` retries:

```ts
await expect(inventoryPage.cartBadge).toHaveText('1');
expect(await inventoryPage.productNames()).toEqual(expectedNames);
```

The first assertion retries against a locator.
The second compares a one-time array of strings.
Assertions on cookies, local-storage values, arrays, and elapsed times are also checks of the retrieved values, not automatically refreshed observations.

The application can update its URL before it finishes changing the page content.
[Product tests](../tests/product/product.spec.ts) therefore check the detail screen's Back to products control as well as the URL.
Several also check that exactly one product-name element remains.
This avoids treating a route change alone as proof that the detail screen is ready.

## Configuration and runtime limits

These values come from [playwright.config.ts](../playwright.config.ts):

| Setting | Local run | Run with a nonempty `CI` environment variable |
| --- | --- | --- |
| Test timeout | 30 seconds | 30 seconds |
| Locator assertion timeout | 5 seconds | 5 seconds |
| Action timeout | 10 seconds | 10 seconds |
| Retries | None | Up to two retries after the first attempt |
| Workers | Playwright default | One |
| Parallel scheduling | `fullyParallel: true` | Enabled, but limited to one worker |
| Focused tests using `test.only` | Allowed | Rejected by `forbidOnly` |
| Trace | Retained on failure | Recorded on the first retry |
| Screenshot | On failure | On failure |
| Video | Retained on failure | Retained on failure |

The performance-user spec raises its test timeout to 60 seconds.
Selected slow actions and assertions in that file use 20-second limits.
Those are local overrides, not a larger timeout for the whole suite.

`baseURL` defaults to `https://www.saucedemo.com`.
`BASE_URL` can override relative navigation.
The visual-user test's extra standard-user context uses a hard-coded public Sauce Demo URL, so this override does not redirect that comparison.

The configured browser project is `chromium` with the `Desktop Chrome` device preset.
This is not a cross-browser suite and does not request the installed Google Chrome browser channel.

## How results reach the reports

The [configuration](../playwright.config.ts) enables three reporters:

| Reporter | Output |
| --- | --- |
| `list` | Live terminal results. |
| `html` | A browsable Playwright report in `playwright-report/`. It does not open automatically. |
| `allure-playwright` | Raw Allure results in `allure-results/`. |

`npm run report` opens the Playwright report.
`npm run allure:generate` converts raw Allure results into `allure-report/`.
`npm run allure:open` serves the generated Allure report.
The Allure CLI requires a local Java runtime.

The Allure generation command uses `--clean` for the generated report directory.
It does not clear the raw `allure-results/` directory.
If that directory contains results from multiple runs, the generated report can include them.
A report is evidence for its input results, not proof that the latest requested selection ran.

Failure screenshots, videos, and traces depend on the retention settings above.
The PDF checkout test also saves its download under the individual test's output path.
That test verifies a successful, nonempty download with the expected filename pattern.
It does not validate the contents of the PDF.

## How CI runs the same tests

The [GitHub Actions workflow](../.github/workflows/playwright.yml) runs on pushes, pull requests, and manual dispatch.
Its main test job uses Node.js 22, runs `npm ci`, installs Chromium with system dependencies, and runs `npx playwright test`.

It attempts to upload both the Playwright HTML report and raw Allure results even when earlier steps fail.
Both artifacts have a 14-day retention period.
The workflow does not generate an Allure HTML report in that job.

SonarCloud is a separate, token-gated scan.
It does not replace browser execution or prove that every application behavior is covered.
The optional Docker job runs only for a manual dispatch with `run_docker` enabled.
The [Dockerfile](../Dockerfile) pins the Playwright image to `v1.65.1-noble`, matching the dependency version.

## What the current reuse does and does not cover

The project reuses page locators, interactions, typed product slugs, fake checkout data, authentication state, and fixture construction.
An added test can combine the existing actions without duplicating their element selectors.

This is still a small suite with deliberate limits:

- Login and special-user hooks repeat account-specific setup instead of using one configurable user fixture.
- Some specs use direct locators and local-storage manipulation outside the page objects.
- The visual-user scenario checks DOM classes and relative element positions, not screenshot baselines.
- Timing assertions describe the demo's artificial delays. They are not a load test or a general performance benchmark.
- Several negative tests check that a value remains unchanged immediately after an action. They do not prove that it stays unchanged indefinitely.
- External social and About links are checked by `href`, not by visiting the destination.
- The suite does not measure source-code coverage or establish a percentage of application requirements covered.
- Dynamic Catalog pages, other browser engines, and mobile layouts are outside the current tests.

The [case reference](./test-cases.md) states the specific setup, interactions, and expectations for every current scenario.
