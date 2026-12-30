import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const sitemap = fs.readFileSync(path.resolve(import.meta.dirname, '../dist/sitemap.xml'), 'utf8');
const SITE = 'https://nimaebra.github.io/valibot-validation-error/';
const routes = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url = '']) =>
  url.replace(SITE, './'),
);

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/** Waits until React has taken over the prerendered page. */
async function open(page: Page, url: string) {
  const response = await page.goto(url);
  await page.waitForLoadState('networkidle');
  return response;
}

test('the sitemap lists every page', () => {
  expect(routes.length).toBeGreaterThanOrEqual(16);
});

for (const route of routes) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`${route} in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      const errors = collectErrors(page);
      const response = await open(page, route);

      expect(response?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        route.replace('./', SITE),
      );
      // Compare with the configured width: mobile browsers widen `innerWidth` to fit overflow.
      const width = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);

      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(violations.map((item) => [item.id, item.nodes.map((node) => node.target)])).toEqual(
        [],
      );
      expect(errors).toEqual([]);
    });
  }
}

test('pages are readable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}docs/privacy-and-security`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Privacy and security');
  await expect(page.locator('.shiki').first()).toBeVisible();
  await expect(page).toHaveTitle('Privacy and security | valibot-validation-error');
  await context.close();
});

test('unknown pages answer 404 and older URLs still work', async ({ page }) => {
  expect((await open(page, './nope'))?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page doesn't exist");
  await open(page, './playground/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Playground');
  expect((await open(page, './docs'))?.status()).toBe(200);
});

test('the landing demo updates with the typed values', async ({ page }) => {
  await open(page, './');
  const email = page.getByLabel('Email');
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await email.fill('ada@example.com');
  await expect(page.locator('#email-state')).toHaveText('Valid');
  await email.fill('someone@');
  await expect(page.getByText('Received "someone@"')).toHaveCount(0);
  await page.getByText('Hide typed values').click();
  await expect(page.getByText('Received "someone@"')).toBeVisible();
  await page.getByRole('tab', { name: 'HTTP 422' }).click();
  await expect(page.getByRole('tabpanel').filter({ hasText: '"status": 422' })).toBeVisible();
  await email.fill('ada@example.com');
  await page.getByLabel('Password').fill('long enough password');
  await page.getByLabel('ZIP code').fill('94110');
  await expect(page.getByText('Every field is valid').first()).toBeVisible();
});

test('the theme choice survives a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await open(page, './');
  await page.getByRole('button', { name: 'Switch between light and dark' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator('html')).toHaveClass(/dark/);
});

test('search ranks results and opens the chosen one', async ({ page }) => {
  await open(page, './');
  await page.keyboard.press('ControlOrMeta+k');
  await page.getByRole('combobox', { name: 'Search the docs and examples' }).fill('redactPaths');
  await expect(page.getByRole('option').first()).toContainText('redactPaths');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/privacy-and-security#redact-paths$/);
  await expect(page.locator('#redact-paths')).toBeInViewport();
});

test('the playground runs, shares and reopens a schema', async ({ page, context, isMobile }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, './playground#preset=nested-union');
  if (isMobile) {
    await expect(page.getByRole('button', { name: /result/i })).toContainText('1 issue');
    await page.getByRole('button', { name: /result/i }).click();
  }
  await expect(page.getByText('"contact.address"').first()).toBeVisible();

  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByText('Link copied')).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(link).toContain('#z=');
  await open(page, './');
  await open(page, link);
  if (isMobile) await page.getByRole('button', { name: 'input' }).click();
  await expect(page.getByLabel('Input JSON')).toHaveValue(/ada@example/);
});

test('the playground says when the link could not be copied', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('blocked')) },
    });
  });
  await open(page, './playground');
  await page.getByRole('button', { name: 'Copy link' }).click();
  await expect(page.getByText("Couldn't copy the link")).toBeVisible();
  await expect(page).toHaveURL(/#z=/);
});

test('the playground stops an endless loop and recovers', async ({ page, isMobile }) => {
  await open(page, './playground');
  const schema = page.getByLabel('Valibot schema');
  await schema.fill('while (true) {} return v.string()');
  if (isMobile) await page.getByRole('button', { name: /result/i }).click();
  await expect(page.getByRole('alert')).toContainText('endless loop');
  if (isMobile) await page.getByRole('button', { name: 'schema' }).click();
  await schema.fill('v.object({})');
  if (isMobile) await page.getByRole('button', { name: /result/i }).click();
  await expect(page.getByText('The input is valid')).toBeVisible();
});

test('keyboard users can leave the editor and resize the panels', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Desktop layout');
  await open(page, './playground');
  const schema = page.getByLabel('Valibot schema');
  await schema.focus();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await expect(schema).not.toBeFocused();
  const divider = page.getByRole('separator', { name: 'Resize panels' });
  await divider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(divider).toHaveAttribute('aria-valuenow', '40');
});

test('touch targets are at least 44 px tall', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Touch layout');
  for (const route of ['./', './playground', './examples', './docs/getting-started']) {
    await open(page, route);
    const small = await page
      .locator('button:visible, header a:visible, [role="combobox"]:visible, input:visible')
      .evaluateAll((elements) =>
        elements
          .filter((element) => element.getBoundingClientRect().height < 43.5)
          .filter((element) => !element.closest('.sr-only') && element.ariaHidden !== 'true')
          .map((element) => element.outerHTML.slice(0, 160)),
      );
    expect(small, route).toEqual([]);
  }
});
