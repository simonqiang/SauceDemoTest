# Test case reference

This reference describes all 56 tests discovered by the current Playwright configuration.
It includes one setup test and 55 application tests.
The source files are authoritative if the suite changes.
The [framework guide](./test-framework.md) explains fixtures, page objects, browser isolation, and reporting.

Each entry separates preparation, actions, and assertions.
A test passes only when its executed assertions succeed.
For deliberately broken demo users, a pass confirms the encoded broken behavior rather than normal store behavior.

## Suite inventory

| Group | Source | Test count |
| --- | --- | --- |
| Authentication setup | [auth.setup.ts](../tests/auth.setup.ts) | 1 |
| Login | [login.spec.ts](../tests/login/login.spec.ts) | 7 |
| Inventory | [inventory.spec.ts](../tests/inventory/inventory.spec.ts) | 7 |
| Product detail | [product.spec.ts](../tests/product/product.spec.ts) | 4 |
| Cart | [cart.spec.ts](../tests/cart/cart.spec.ts) | 4 |
| Checkout | [checkout.spec.ts](../tests/checkout/checkout.spec.ts) | 7 |
| Error user | [error-user.spec.ts](../tests/users/error-user.spec.ts) | 9 |
| Problem user | [problem-user.spec.ts](../tests/users/problem-user.spec.ts) | 10 |
| Performance glitch user | [performance-glitch-user.spec.ts](../tests/users/performance-glitch-user.spec.ts) | 6 |
| Visual user | [visual-user.spec.ts](../tests/users/visual-user.spec.ts) | 1 |
| Total | | 56 |

The numbering below is for documentation lookup, not execution order.
Tests can run in parallel.
Loops inside a test remain one reported test, even when they exercise several products or routes.
Three application tests have `@smoke` in their titles.
The setup dependency is additional to that smoke selection in a normal CLI run.

The count can be refreshed with:

```bash
npx playwright test --list
```

## Authentication setup

Source: [tests/auth.setup.ts](../tests/auth.setup.ts).

### TC-01 `authenticate as standard_user`

- Preparation. Runs in the `setup` project before dependent Chromium tests in a normal CLI run.
- Actions. Opens the login page, fills `standard_user` and the published demo password, and clicks Login.
- Assertions and output. Waits for the inventory list to be visible, then saves browser storage state to `playwright/.auth/user.json`.
- Purpose. Supplies a reusable authenticated starting state. It is not a full login-page validation test.

## Login

Source: [tests/login/login.spec.ts](../tests/login/login.spec.ts).

Every test overrides the standard-user saved state with empty cookies and origins.
The `beforeEach` hook calls `loginPage.goto()`, so every scenario begins on the login screen.

### TC-02 `standard_user can log in @smoke`

- Preparation. Starts logged out with the login page open.
- Actions. Calls `loginPage.login('standard_user')`, which fills the username, uses the default demo password, and clicks Login.
- Assertions. The inventory list is visible, the URL ends in the inventory route, and the page title is `Products`.
- Purpose. Covers successful authentication through both navigation and rendered content. This is a smoke test.

### TC-03 `empty submit shows username required and error UI dismisses`

- Preparation. Leaves both login fields empty.
- Actions. Clicks Login, checks the error state, then clicks the error-dismiss button.
- Assertions before dismissal. The message is `Epic sadface: Username is required`. Both inputs have the standalone CSS class `error`, and two error icons exist.
- Assertions after dismissal. The error message, dismiss control, and icons are absent. Neither field retains the standalone `error` class.
- Purpose. Covers validation presentation and dismissal. The word-boundary regular expression prevents the class name `input_error` alone from satisfying the `error` check.

### TC-04 `username only shows password required`

- Preparation. Leaves the password empty.
- Actions. Fills `standard_user` into the username field and clicks Login.
- Assertions. The message is `Epic sadface: Password is required`.
- Purpose. Distinguishes missing-password validation from the missing-username case.

### TC-05 `wrong password shows credentials mismatch`

- Preparation. Starts with empty authentication state.
- Actions. Calls `loginPage.login('standard_user', 'wrong_password')`.
- Assertions. The error reads `Epic sadface: Username and password do not match any user in this service`.
- Purpose. Covers rejected credentials rather than missing input.

### TC-06 `locked_out_user is rejected but still gets a session cookie`

- Preparation. Starts logged out.
- Actions. Attempts login as `locked_out_user`, inspects cookies, then directly opens `/inventory.html`.
- Assertions after login. The lockout message appears, the browser stays at `/`, and the context contains a `session-username` cookie with value `locked_out_user`.
- Assertions after direct navigation. The browser returns to `/`, the inventory access-denied message appears, and no inventory list exists. The same lockout-user cookie still exists.
- Purpose. Records the distinction between cookie presence and actual access. A cookie alone is not proof of successful authentication.

### TC-07 `logged-out user is redirected from inventory`

- Preparation. Uses empty cookies and saved origins.
- Actions. Directly opens `/inventory.html`.
- Assertions. The browser returns to `/` and shows `Epic sadface: You can only access '/inventory.html' when you are logged in.`
- Purpose. Covers the inventory route's logged-out access guard.

### TC-08 `logged-out user is redirected from cart, checkout, and item routes`

- Preparation. Starts without authentication.
- Actions. Iterates through `/cart.html`, `/checkout-step-one.html`, `/checkout-step-two.html`, `/checkout-complete.html`, and `/inventory-item.html?id=4`.
- Assertions for every route. The URL returns to `/`, the access-denied message names the protected path, and the inventory list is absent.
- Detail-route expectation. The error message names `/inventory-item.html` without the query string.
- Purpose. Covers five protected paths in one test. A failure in an earlier iteration prevents the remaining iterations from executing in that attempt.

## Inventory

Source: [tests/inventory/inventory.spec.ts](../tests/inventory/inventory.spec.ts).

Each test inherits a fresh context initialized with the saved standard-user state.
The hook opens inventory and waits for its list.

### TC-09 `shows six products`

- Preparation. Opens standard-user inventory.
- Actions. Reads the product rows and heading through page-object locators.
- Assertions. Exactly six inventory items exist, and the title is `Products`.
- Purpose. Checks the basic catalog screen, not every product's name or price.

### TC-10 `sorts by name and price`

- Preparation. Captures the initial product names.
- Actions. Checks the initial alphabetical order, selects `za`, selects `lohi`, then selects `hilo`.
- Assertions for names. Initial names match ascending `localeCompare` order. The Z-to-A label appears, and the names match the reverse order of the initial list.
- Assertions for prices. Each sort label matches its selected mode. Prices have `$` removed, convert to numbers, and match ascending or descending numeric order.
- Purpose. Covers all four sort modes. It checks ordering, not each price against a fixed catalog.

### TC-11 `sort is not kept after opening a product and going back`

- Preparation. Captures initial product names and selects Z-to-A.
- Actions. Opens backpack detail through title link `4`, waits for the detail control, then clicks Back to products.
- Assertions. Inventory reappears. The active label is `Name (A to Z)`, the select value is `az`, and the names match the original list sorted alphabetically.
- Purpose. Records that sort selection resets across this navigation instead of persisting.

### TC-12 `add and remove backpack updates cart badge @smoke`

- Preparation. Confirms the cart badge is absent.
- Actions. Adds the backpack from inventory, then removes it from inventory.
- Assertions after add. The backpack's Remove button is visible, and the badge reads `1`.
- Assertions after remove. The Add button is visible again, and the cart badge is absent.
- Purpose. Covers the inventory button toggle and header cart count. This is a smoke test.

### TC-13 `logout returns to login and clears session cookie`

- Preparation. Confirms the context contains a `session-username` cookie.
- Actions. Opens the burger menu and clicks Logout through `inventoryPage.logout()`.
- Assertions. The login button appears, the URL returns to `/`, and the cookie is absent from both `context.cookies()` and the page's `document.cookie`.
- Purpose. Checks rendered logout behavior and removal of the session marker. It does not test cart clearing on logout.

### TC-14 `burger menu All Items, About href, and Reset App State`

- Preparation. Clears cart storage and reloads inventory.
- Actions for All Items. Opens backpack detail, opens the menu, and clicks All Items.
- Assertions for All Items. Inventory is visible at `/inventory.html`.
- Actions for About. Reopens the menu, checks About, and closes the menu.
- Assertions for About. The link's `href` is `https://saucelabs.com/`. The test does not navigate there.
- Actions for Reset. Adds a backpack, confirms badge `1`, opens the menu, and clicks Reset App State.
- Assertions for Reset. `cart-contents` becomes absent and the badge disappears. The backpack still has a visible Remove button and no Add button. The reset link remains visible, recording that the menu stays open.
- Purpose. Covers three menu behaviors, including the stale button state after reset.

### TC-15 `footer social links expose Sauce Labs hrefs`

- Preparation. Opens standard-user inventory.
- Actions. Reads the three footer links.
- Assertions. X points to `https://x.com/saucelabs`, Facebook to `https://www.facebook.com/saucelabs`, and LinkedIn to `https://www.linkedin.com/company/sauce-labs/`.
- Purpose. Checks configured destinations without depending on external sites loading.

## Product detail

Source: [tests/product/product.spec.ts](../tests/product/product.spec.ts).

These tests inherit standard-user authentication.
Each test performs its own initial navigation instead of using a group-level `beforeEach`.

### TC-16 `opens backpack detail and returns to inventory`

- Preparation. Opens inventory.
- Actions. Clicks title link `4`, inspects detail, then clicks Back to products.
- Assertions on detail. The URL contains `inventory-item.html?id=4`, the back control appears, the name is `Sauce Labs Backpack`, the price is `$29.99`, and Add to cart is visible.
- Assertions after returning. The inventory list is visible.
- Purpose. Covers inventory-to-detail navigation and the return path. The detail control confirms rendering beyond the URL change.

### TC-17 `handles red t-shirt slug with special characters`

- Preparation. Opens inventory with an initially empty cart.
- Actions. Adds `test.allthethings()-t-shirt-(red)`, then opens title link `3`.
- Assertions on inventory. The red shirt's Remove button is visible, and the badge reads `1`.
- Assertions on detail. The URL contains ID `3`, the back control is visible, exactly one name exists, and it is `Test.allTheThings() T-Shirt (Red)`. The red-shirt image and generic Remove button are visible.
- Purpose. Checks punctuation-bearing identifiers and preservation of cart state when opening detail.

### TC-18 `unknown product id shows ITEM NOT FOUND`

- Preparation. Uses the standard-user context.
- Actions. Directly opens detail ID `99`.
- Assertions. The name is `ITEM NOT FOUND`, the price text is `$√-1`, and Add to cart remains visible.
- Purpose. Records the demo's unknown-product screen. It does not click the remaining Add button.

### TC-19 `detail add/remove toggles generic button and cart badge`

- Preparation. Opens inventory, clears `cart-contents`, reloads inventory, and opens backpack detail.
- Actions. Clicks the detail Add button, then the detail Remove button.
- Assertions before add. The ID `4` route and back control are present, Add is visible, and no cart badge exists.
- Assertions after add. Remove is visible, Add is absent, and the badge reads `1`.
- Assertions after remove. Add is visible, Remove is absent, and the badge disappears.
- Purpose. Covers detail-specific generic button IDs independently of the inventory buttons containing a product slug.

## Cart

Source: [tests/cart/cart.spec.ts](../tests/cart/cart.spec.ts).

The hook opens inventory, removes the `cart-contents` key, then opens inventory again.
Every cart test starts with standard-user authentication and an explicitly cleared cart.

### TC-20 `lists added item and supports remove`

- Preparation. Uses the empty-cart hook.
- Actions. Adds the bike light, opens the cart, then removes the bike light from the cart.
- Assertions before remove. The title is `Your Cart`, the bike-light name is visible, and one row exists.
- Assertions after remove. No cart item rows remain.
- Purpose. Checks that an inventory addition reaches the cart and can be removed there.

### TC-21 `continue shopping returns to inventory`

- Preparation. Starts with no cart items.
- Actions. Opens the cart and clicks Continue Shopping.
- Assertions. The inventory list becomes visible.
- Purpose. Covers the return-to-shopping control. It does not check preservation of a nonempty cart.

### TC-22 `checkout with empty cart is allowed`

- Preparation. Starts with no cart items.
- Actions. Opens the cart and clicks Checkout.
- Assertions. The checkout title is `Checkout: Your Information`.
- Purpose. Records that an empty cart does not block entry to checkout. It does not complete an empty order.

### TC-23 `cart rows have quantity 1 and title link opens product detail`

- Preparation. Adds a backpack and a bike light, then opens the cart.
- Actions. Inspects the rows and clicks the backpack title link.
- Assertions in cart. Two rows exist, and the quantity texts are `['1', '1']`.
- Assertions on detail. The URL contains ID `4`, the back control is visible, and exactly one name exists with text `Sauce Labs Backpack`.
- Purpose. Covers quantity display and cart-to-detail navigation.

## Checkout

Source: [tests/checkout/checkout.spec.ts](../tests/checkout/checkout.spec.ts).

The hook clears cart storage and reloads inventory for each standard-user test.
Normal form filling uses `FAKE_CHECKOUT`, defined in [CheckoutPage.ts](../pages/CheckoutPage.ts), with `Test`, `User`, and `00000`.

### TC-24 `completes order for backpack with fake data @smoke`

- Preparation. Adds a backpack, opens the cart, and clicks Checkout.
- Actions. Fills the fake customer details, clicks Continue explicitly, checks overview, and clicks Finish.
- Assertions on overview. The title is `Checkout: Overview`, payment is `SauceCard #31337`, and shipping is `Free Pony Express Delivery!`.
- Assertions for money. Subtotal is `$29.99`, tax is `$2.40`, and total is `$32.39`, each with the exact label prefix expected by the spec.
- Assertions after Finish. The completion header is `Thank you for your order!`, the completion text is visible, and the badge disappears.
- Purpose. Covers a complete purchase through the UI. This is a smoke test.

### TC-25 `validates required fields in order`

- Preparation. Opens checkout from an empty cart, which the demo permits.
- Actions. Clicks Continue with no fields filled, fills the first name and retries, then fills the last name and retries.
- Assertions in sequence. Errors are `Error: First Name is required`, `Error: Last Name is required`, and `Error: Postal Code is required`.
- Purpose. Checks validation priority and the three required fields. It stops before filling a postal code or advancing to overview.

### TC-26 `Enter in checkout form triggers Cancel, not Continue`

- Preparation. Opens checkout and fills all fake customer details.
- Actions. Presses Enter while the first-name field is focused.
- Assertions. The URL becomes `/cart.html`, and the title is `Your Cart`.
- Purpose. Records keyboard submission behavior that differs from clicking Continue.

### TC-27 `complete page clears cart storage, Back Home, and PDF download`

- Preparation. Purchases a backpack through information, overview, and Finish.
- Actions. Checks completion and storage, registers a download listener before clicking Generate PDF, saves the download to this test's output path, and clicks Back Home.
- Assertions after Finish. The thank-you header appears, the badge is absent, and `cart-contents` is `null`.
- Assertions for download. The suggested filename matches `swag-labs-order-*.pdf`, Playwright reports no download failure, and the saved file has a size greater than zero.
- Assertions after Back Home. Inventory is visible at `/inventory.html`, the badge remains absent, and the cart key remains absent.
- Purpose. Covers completion cleanup, a downloadable output, and return navigation. It does not parse the PDF or verify its order data.

### TC-28 `two items show combined totals on overview`

- Preparation. Adds backpack ID `4` and bike-light ID `0`.
- Actions. Confirms the cart state, opens checkout, fills fake information, and clicks Continue.
- Assertions before checkout. The badge reads `2`, and `cart-contents` is exactly `'[4,0]'`.
- Assertions on overview. The title is `Checkout: Overview`, subtotal is `$39.98`, tax is `$3.20`, and total is `$43.18`.
- Purpose. Covers combined totals and storage order. It does not finish the order.

### TC-29 `Cancel on step one returns to cart with items kept`

- Preparation. Adds a backpack and a bike light, then enters checkout information.
- Actions. Confirms the information-screen title and clicks Cancel.
- Assertions. The URL is the cart route, the title is `Your Cart`, two rows remain, and storage remains `'[4,0]'`.
- Purpose. Confirms that cancellation before overview returns to the cart without losing items.

### TC-30 `Cancel on overview returns to inventory and keeps cart`

- Preparation. Adds both items, opens checkout, fills fake information, and reaches overview.
- Actions. Clicks Cancel on overview.
- Assertions. The URL is `/inventory.html`, the title is `Products`, the badge reads `2`, and storage remains `'[4,0]'`.
- Purpose. Records that this later Cancel action returns to inventory, not the cart, while retaining the items.

## Error user

Source: [tests/users/error-user.spec.ts](../tests/users/error-user.spec.ts).

The spec clears saved authentication.
Its hook logs in as `error_user` and waits for inventory before each test.
The tests intentionally expect several broken interactions.

### TC-31 `sort shows broken alert and leaves order unchanged`

- Preparation. Captures the inventory names and registers a one-time dialog handler.
- Actions. Selects Z-to-A. If the dialog occurs, the handler checks its message and accepts it.
- Assertions. The dialog handler expects text containing `Sorting is broken`. The retrieved product-name order equals the captured order.
- Purpose. Describes the sort warning and unchanged ordering. The test does not separately await a dialog event, so unchanged order alone could still pass if no dialog were emitted.

### TC-32 `inventory images are not the 404 dog asset`

- Preparation. Logs in as `error_user`.
- Actions. Selects inventory image elements using their `data-test` prefix and suffix.
- Assertions. There are six images, and none has a `src` matching `sl-404`.
- Purpose. Distinguishes this user from the broken inventory images of `problem_user`. It does not prove that each image finished loading or matches its product.

### TC-33 `add fails for bolt, fleece, and red tee; bike light and onesie work`

- Preparation. Clears cart storage and reloads inventory.
- Actions. Adds the bike light and onesie, then attempts to add the bolt shirt, fleece jacket, and red shirt.
- Assertions for working adds. The first two Remove buttons appear, the badge reads `2`, and storage is `'[0,2]'`.
- Assertions for failed adds. Each of the remaining products keeps its Add button, and the badge remains `2`.
- Purpose. Covers a product-dependent failure pattern. Storage is checked after the successful adds, not again after every failed attempt.

### TC-34 `inventory Remove fails and button stays Remove`

- Preparation. Clears cart storage, reloads, and adds a backpack.
- Actions. Confirms Remove and badge `1`, then clicks Remove on inventory.
- Assertions after remove. Remove stays visible, Add stays absent, the badge remains `1`, and storage remains `'[4]'`.
- Purpose. Records a no-op removal on this screen rather than treating button-click completion as proof of removal.

### TC-35 `detail page Add fails for bolt`

- Preparation. Clears storage, reloads inventory, and directly opens bolt-shirt detail ID `1`.
- Actions. Confirms the product identity and clicks Add to cart.
- Assertions. Add remains visible, Remove does not exist, the badge is absent, and the cart key remains `null`.
- Purpose. Covers the detail-screen failure independently of the inventory Add control.

### TC-36 `last name stays empty but Continue still reaches overview`

- Preparation. Seeds `'[4]'` into cart storage, reloads, opens the cart, and enters checkout.
- Actions. Fills first name `Test`, attempts last name `User`, fills postal code `00000`, and clicks Continue.
- Assertions before Continue. Last name is empty, while first name remains `Test`.
- Assertions after Continue. The URL is the step-two route, and the title is `Checkout: Overview`.
- Purpose. Records ignored last-name input combined with bypassed last-name validation. It does not finish the order.

### TC-37 `cart page Remove works`

- Preparation. Seeds a backpack with storage `'[4]'`, reloads, and opens the cart.
- Actions. Confirms one backpack row, then removes it using the cart control.
- Assertions. No rows remain, and storage is `'[]'`.
- Purpose. Contrasts working cart removal with broken inventory removal. Empty storage here is a stored empty array, not a missing key.

### TC-38 `finish does nothing on overview (checkout stuck)`

- Preparation. Seeds a backpack and opens checkout.
- Actions. Attempts all customer fields, clicks Continue, checks overview totals, then clicks Finish.
- Assertions on overview. Subtotal is `$29.99`, tax is `$2.40`, and total is `$32.39`.
- Assertions after Finish. The URL remains on step two, and the title remains `Checkout: Overview`.
- Purpose. Records the observed no-op Finish action. The checks observe the state after the click, not an indefinite absence of future navigation.

### TC-39 `logout returns to login and clears session cookie`

- Preparation. Confirms `error_user` has a `session-username` cookie.
- Actions. Logs out through the menu.
- Assertions. The login button appears at `/`. The context cookie is gone, and `document.cookie` does not contain `session-username`.
- Purpose. Shows that logout still works for this otherwise broken account.

## Problem user

Source: [tests/users/problem-user.spec.ts](../tests/users/problem-user.spec.ts).

The spec overrides the standard-user saved state.
Its hook logs in as `problem_user` and waits for inventory before every test.

### TC-40 `inventory images all resolve to the 404 dog asset`

- Preparation. Logs in as `problem_user`.
- Actions. Collects the inventory image locators.
- Assertions. Six image elements exist, and every `src` matches `sl-404`.
- Purpose. Records the shared placeholder asset. The checks concern image attributes, not screenshot pixels or network response codes.

### TC-41 `sort select snaps back to A–Z without changing order`

- Preparation. Captures the original product names.
- Actions. Attempts Z-to-A sorting.
- Assertions. The displayed active label is `Name (A to Z)`, and names remain in the original order.
- Purpose. Records the sort reset. Despite the title, the spec checks the displayed label rather than the underlying select value.

### TC-42 `add works only for backpack, bike light, and onesie`

- Preparation. Uses the fresh `problem_user` context.
- Actions. Adds backpack, bike light, and onesie, then attempts bolt shirt, fleece jacket, and red shirt.
- Assertions for working adds. Each supported product changes to Remove, and the badge reads `3`.
- Assertions for failed adds. Each unsupported product retains Add, and the badge stays `3`.
- Purpose. Exercises all six inventory Add controls for this account.

### TC-43 `product title links open id+1 (wrong product)`

- Preparation. Starts on inventory.
- Actions. Opens backpack title link `4`, returns to inventory, then opens fleece title link `5`.
- Assertions for backpack link. The route contains ID `5`, the back control appears, and the single name is `Sauce Labs Fleece Jacket`.
- Assertions for fleece link. The route contains ID `6`, the back control appears, and the single name is `ITEM NOT FOUND`.
- Purpose. Covers two off-by-one link destinations, including a nonexistent product.

### TC-44 `remaining title links open id+1 (bike/bolt/onesie/red tee)`

- Preparation. Uses a four-row table of source ID, destination ID, and expected product name.
- Actions. Reopens inventory for each row and clicks the source title link.
- Assertions for each row. The destination URL matches, the back control is visible, and exactly one product name matches the table.
- Cases. Bike light `0` opens bolt shirt `1`. Bolt shirt `1` opens onesie `2`. Onesie `2` opens red shirt `3`. Red shirt `3` opens backpack `4`.
- Purpose. Completes coverage of the remaining title-link destinations without duplicating the test body.

### TC-45 `inventory Remove does nothing`

- Preparation. Clears storage, reloads inventory, and adds a backpack.
- Actions. Confirms Remove and badge `1`, then clicks the inventory Remove button.
- Assertions. Remove remains visible, Add stays absent, the badge remains `1`, and storage remains `'[4]'`.
- Purpose. Records the inventory removal defect for `problem_user`, separately from the same observation for `error_user`.

### TC-46 `detail page Add does nothing for bolt`

- Preparation. Clears storage, reloads, and directly opens detail ID `1`.
- Actions. Confirms the bolt-shirt identity and visible Add control, then clicks Add.
- Assertions. Add remains visible, Remove is absent, the badge is absent, and the cart key remains `null`.
- Purpose. Isolates a detail-screen no-op Add action. Direct navigation avoids the separately tested wrong title links.

### TC-47 `direct detail for backpack shows correct image (not inventory 404)`

- Preparation. Uses `productPage.goto(4)` rather than the broken inventory title link.
- Actions. Reads backpack detail.
- Assertions. The back control is visible, the name is `Sauce Labs Backpack`, the price is `$29.99`, and the image `src` does not match `sl-404`.
- Purpose. Shows that the inventory image defect is not repeated on this direct detail screen. The negative `src` check is not a full image-content verification.

### TC-48 `cart page shows backpack and Remove clears cart`

- Preparation. Seeds storage with `'[4]'`, reloads inventory, and opens the cart.
- Actions. Inspects the backpack row and clicks its cart Remove control.
- Assertions before remove. The title is `Your Cart`, one backpack row exists, its price is `$29.99`, and Checkout is visible.
- Assertions after remove. No rows remain, storage is `'[]'`, and the badge is absent.
- Purpose. Shows that cart display and removal work even though inventory removal does not.

### TC-49 `checkout cannot complete because last name overwrites first name`

- Preparation. Opens the cart and enters checkout. This scenario does not add an item, and the demo allows checkout from an empty cart.
- Actions. Fills first name `Test`, types `User` into Last Name with `pressSequentially()`, fills postal code `00000`, and clicks Continue.
- Assertions before Continue. First name becomes `r`, the final character typed into Last Name, while Last Name stays empty.
- Assertions after Continue. The error reads `Error: Last Name is required`.
- Purpose. Records the field-wiring defect and resulting validation block. Sequential key input matters here because the test observes per-character behavior.

## Performance glitch user

Source: [tests/users/performance-glitch-user.spec.ts](../tests/users/performance-glitch-user.spec.ts).

The spec starts with empty authentication state and uses a 60-second test timeout.
Except for the standalone login test, the nested `after login` hook logs in with a 20-second click timeout and waits up to 20 seconds for inventory.

Elapsed-time assertions use `Date.now()` around specific actions and readiness checks.
They do not measure the whole reported test duration.
Network conditions, browser scheduling, and machine contention can affect them.
These checks describe the demo's artificial delays, not a production performance guarantee.

### TC-50 `login click is slow (>=4s) before inventory appears`

- Preparation. Opens login and fills `performance_glitch_user` plus the demo password before starting the timer.
- Actions. Starts the timer, clicks Login with a 20-second action limit, and waits up to 20 seconds for inventory.
- Assertions. Inventory becomes visible, and elapsed time from before the click is at least 4,000 milliseconds.
- Purpose. Checks that login exhibits the account's intentional delay. Field filling and initial navigation are outside the measured interval.

### TC-51 `sort is slow (>=4s) and eventually applies`

- Preparation. Completes the nested login hook and captures initial names.
- Actions. Times selection of `za` through appearance of `Name (Z to A)`, allowing 20 seconds for the action and label assertion.
- Assertions. Elapsed time is at least 4,000 milliseconds, and the final names equal the reverse alphabetical ordering of the original names.
- Purpose. Checks both delayed response and correct eventual sorting. Login time is not part of this measurement.

### TC-52 `Back to products from detail is slow (>=4s)`

- Preparation. Logs in, opens backpack detail, confirms ID `4`, and waits for the back control.
- Actions. Starts the timer, clicks Back to products with a 20-second limit, and waits up to 20 seconds for inventory.
- Assertions. The measured interval is at least 4,000 milliseconds, and the final URL is the inventory route.
- Purpose. Isolates delayed return navigation from login and initial detail loading.

### TC-53 `add-to-cart backpack is fast (<3s)`

- Preparation. Completes login, clears cart storage, reloads inventory, and waits for the inventory list before timing.
- Actions. Starts the timer, adds a backpack, and waits for badge `1`.
- Assertions. The measured add-and-badge interval is less than 3,000 milliseconds.
- Purpose. Confirms that this action is not subject to the delay expected in the other named actions. A busy environment can still cause this upper-bound assertion to fail.

### TC-54 `full checkout completes and Back Home is slow (>=4s)`

- Preparation. Logs in, clears cart storage, reloads inventory, and adds a backpack.
- Actions before timing. Opens checkout, fills fake data, continues to overview, and finishes the order.
- Assertions before timing. The overview title is correct, total is `$32.39`, and the thank-you header appears.
- Timed actions. Starts the timer immediately before Back Home, clicks it with a 20-second limit, and waits up to 20 seconds for inventory.
- Assertions after return. Elapsed time is at least 4,000 milliseconds, the URL is the inventory route, and the badge is absent.
- Purpose. Confirms checkout can complete and measures only the delayed Back Home segment, not the whole purchase.

### TC-55 `logout returns to login and clears session cookie`

- Preparation. Completes the nested login hook and confirms a session cookie exists.
- Actions. Logs out through the menu.
- Assertions. The login button appears at `/`, the session cookie is absent from the context, and `document.cookie` excludes it.
- Purpose. Covers logout for the slow-user account. This test has no explicit elapsed-time assertion.

## Visual user

Source: [tests/users/visual-user.spec.ts](../tests/users/visual-user.spec.ts).

This file has one test with several phases.
All phases must succeed for that one test to pass.
It starts with empty authentication state and logs in within the body.

### TC-56 `inventory prices and layout are broken; checkout uses real price`

Preparation. Logs in as `visual_user` and waits for inventory.

1. Captures six inventory prices and compares them with the standard A-to-Z catalog values `['$29.99', '$9.99', '$15.99', '$49.99', '$7.99', '$15.99']`.
   The captured array must differ from that catalog.
2. Opens inventory again and captures prices.
   The new array must differ from both the previous array and the standard catalog.
   This checks change across visits, not a statistical definition of randomness.
3. Checks that the backpack inventory image uses an `sl-404` source.
4. Directly opens backpack detail ID `4`.
   The back control must be visible, the name must be `Sauce Labs Backpack`, the price must be `$29.99`, and the image source must not match `sl-404`.
5. Returns to inventory and checks layout classes.
   Bolt-shirt and fleece-jacket names must have `align_right`.
   Backpack, bike-light, onesie, and red-shirt names must not have it.
   The red-shirt Add button must have `btn_inventory_misaligned`, while backpack and bike-light Add buttons must not.
6. Captures the visual user's cart-link bounding box and opens a separate browser context.
   That context logs in as `standard_user` against the hard-coded public Sauce Demo URL.
   The standard bolt and fleece names must not have `align_right`, and the standard red-shirt Add button must not have `btn_inventory_misaligned`.
7. Compares cart-link positions.
   Both bounding boxes must exist.
   The visual cart link's `x` must be more than 50 pixels left of the standard link, and its `y` must be greater, placing it lower.
   The extra standard-user context closes in `finally`, including on assertion failure.
8. Seeds the visual user's cart with `'[4]'`, reloads inventory, and waits for badge `1`.
   This avoids relying on the broken layout's Add interaction.
9. Opens the cart.
   The URL must be the cart route, the title must be `Your Cart`, one backpack row must exist, and its price must be `$29.99`.
10. Enters checkout with the default fake data and continues.
    Subtotal must be `$29.99` and total `$32.39`.
    After Finish, the thank-you header must appear.

Purpose. Connects unstable inventory prices and specific layout defects with stable backpack detail, cart, and checkout values.
The test uses DOM attributes and geometry rather than screenshot comparisons.
It does not assert every individual inventory price is wrong, compare every visual property, inspect image pixels, or assert the overview tax separately.

## How to interpret a failure

A failed assertion identifies a disagreement with this reference's encoded expectation.
It does not by itself identify the cause.
A changed Sauce Demo behavior, a selector change, a slow environment, unavailable networking, or a test defect can all require investigation.

Expected broken behavior deserves particular care.
If a special-user defect disappears, its test can fail because the application improved.
The correct response is to confirm the new behavior before changing the expectation.

The [framework guide](./test-framework.md#how-results-reach-the-reports) describes which reports and failure artifacts the configuration retains.
