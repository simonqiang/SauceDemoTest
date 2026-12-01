# Sauce Demo Playwright

TypeScript Playwright tests for [Sauce Demo](https://www.saucedemo.com/).

Uses published Sauce Demo users only. Password is the one printed on the login page (`secret_sauce`). Checkout uses obviously fake data (`Test` / `User` / `00000`). The site does not take a real card.

## Documentation

- [How the test suite works and stays reusable](docs/test-framework.md) explains execution, authentication, fixtures, page objects, isolation, and reports.
- [Test case reference](docs/test-cases.md) explains all 56 tests individually, including their preparation, actions, assertions, and limits.

## Setup

```bash
npm ci
npx playwright install chromium
```

## Run tests

```bash
# Full suite
npm test

# Smoke subset (@smoke: happy login, add to cart, checkout)
npm run test:smoke

# UI mode
npm run test:ui
# or
npx playwright test --ui --headed
```

UI mode waits for you to select and run tests. If the saved login state is missing or stale, enable the `setup` project in the UI filter and run `authenticate as standard_user` first.

### Codegen

```bash
npx playwright codegen https://www.saucedemo.com/
```

## Reports and traces

### Playwright HTML report

After a run:

```bash
npm run report
# or
npx playwright show-report
```

### Trace

On failure (locally) Playwright retains a trace. Open one with:

```bash
npx playwright show-trace test-results/**/trace.zip
```

On CI, traces are collected on the first retry (`trace: on-first-retry`).

### Allure

The suite writes `allure-playwright` results alongside the HTML reporter.

```bash
npm run allure:generate
npm run allure:open
```

`allure-commandline` shells out to the Allure CLI, which **requires a local Java runtime** (Java 8+). Install a JDK if `allure generate` fails with a Java-related error.

## Docker

Image is based on the official Playwright image pinned to the same version as `@playwright/test` (`1.65.1`):

`mcr.microsoft.com/playwright:v1.65.1-noble`

```bash
npm run docker:build
npm run docker:test
# or
docker build -t saucedemo-playwright .
docker compose run --rm tests
```

Default GitHub Actions CI does **not** depend on Docker. An optional Docker job runs only on `workflow_dispatch` when `run_docker` is enabled.

## SonarCloud

`sonar-project.properties` scopes analysis to this project's test code (`pages`, `fixtures`, `tests`, config).

The CI Sonar job runs **only when** the `SONAR_TOKEN` GitHub Actions secret is present (mapped to env first; secrets cannot be used directly in a job-level `if`).

**You must:**

1. Create a SonarCloud project for this repository.
2. Set `sonar.organization` in `sonar-project.properties` to your SonarCloud org key.
3. Add a `SONAR_TOKEN` secret in the GitHub repository settings.

This repo does not ship a token or invent an organization.

## Project layout

- `pages/` — small page objects (Login, Inventory, Product, Cart, Checkout)
- `fixtures/test.ts` — Playwright fixtures wiring those page objects
- `tests/auth.setup.ts` — login once as `standard_user`, save `storageState`
- `tests/<flow>/` — specs per flow; login specs force an empty `storageState`
- `tests/users/` — asserts observed broken behavior for problem / error / visual / performance users

Dynamic Catalog pages are out of scope.
