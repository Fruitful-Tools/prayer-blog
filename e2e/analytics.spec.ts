import { expect, test, type Page } from '@playwright/test';

const measurement = 'G-TEST000001';

function analyticsPage(baseURL: string) {
  return `<div data-analytics="${measurement}" data-analytics-origin="${baseURL}" hidden>
      <p data-analytics-notice>Analytics</p>
      <button data-analytics-allow>Allow</button>
      <button data-analytics-deny>Deny</button>
      <button data-analytics-settings hidden>Settings</button>
      </div><a href="/analytics-test/second?query=private#fragment">Next</a><script type="module" src="/analytics.js"></script>`;
}

async function events(page: Page) {
  return page.evaluate(() => {
    const layer =
      (window as typeof window & { dataLayer?: IArguments[] }).dataLayer ?? [];
    return layer.map((item) => Array.from(item));
  });
}

test('analytics waits for consent and reports one sanitized page view per full navigation', async ({
  page,
  baseURL,
}) => {
  let loaded = 0;
  await page.route('https://www.googletagmanager.com/gtag/js?**', (route) => {
    loaded++;
    return route.fulfill({ contentType: 'text/javascript', body: '' });
  });
  await page.route('**/analytics-test/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: analyticsPage(baseURL!),
    }),
  );
  await page.goto('/analytics-test/first?query=private#fragment');
  await expect(page.getByRole('button', { name: 'Allow' })).toBeVisible();
  expect(await events(page)).toEqual([]);
  expect(loaded).toBe(0);
  await page.getByRole('button', { name: 'Allow' }).click();
  await expect.poll(() => loaded).toBe(1);
  expect((await events(page)).find((event) => event[0] === 'config')).toEqual([
    'config',
    measurement,
    expect.objectContaining({
      page_location: baseURL + '/analytics-test/first',
      page_referrer: '',
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_flags: 'SameSite=Lax;Secure',
    }),
  ]);
  expect(
    (await events(page)).filter((event) => event[1] === 'page_view'),
  ).toEqual([
    [
      'event',
      'page_view',
      expect.objectContaining({
        page_location: baseURL + '/analytics-test/first',
      }),
    ],
  ]);
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page.getByRole('button', { name: 'Settings' })).toBeVisible();
  expect((await events(page)).find((event) => event[0] === 'config')).toEqual([
    'config',
    measurement,
    expect.objectContaining({
      page_location: baseURL + '/analytics-test/second',
      page_referrer: baseURL + '/analytics-test/first',
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_flags: 'SameSite=Lax;Secure',
    }),
  ]);
  expect(
    (await events(page)).filter((event) => event[1] === 'page_view'),
  ).toEqual([
    [
      'event',
      'page_view',
      expect.objectContaining({
        page_location: baseURL + '/analytics-test/second',
        page_referrer: baseURL + '/analytics-test/first',
      }),
    ],
  ]);
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Deny' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Settings' })).toBeVisible();
  expect(await events(page)).toEqual([]);
  const beforeReopen = loaded;
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('button', { name: 'Allow' })).toBeVisible();
  await page.getByRole('button', { name: 'Allow' }).click();
  await expect.poll(() => loaded).toBe(beforeReopen + 1);
  const reopened = await events(page);
  expect(reopened.filter((event) => event[1] === 'page_view')).toHaveLength(1);
  expect(reopened.find((event) => event[0] === 'config')).toEqual([
    'config',
    measurement,
    expect.objectContaining({
      page_location: baseURL + '/analytics-test/second',
      page_referrer: baseURL + '/analytics-test/first',
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      cookie_flags: 'SameSite=Lax;Secure',
    }),
  ]);
});

test('Global Privacy Control and Do Not Track suppress analytics', async ({
  browser,
  baseURL,
}) => {
  const scenarios: { init: () => void; stored: string | null }[] = [
    {
      init: () => {
        Object.defineProperty(navigator, 'globalPrivacyControl', {
          get: () => true,
          configurable: true,
        });
      },
      stored: null,
    },
    {
      init: () => {
        Object.defineProperty(navigator, 'doNotTrack', {
          get: () => '1',
          configurable: true,
        });
        try {
          localStorage.setItem('prayer-analytics-consent', 'allow');
        } catch {
          // Storage may be unavailable before a document has an origin.
        }
      },
      stored: 'allow',
    },
  ];

  for (const scenario of scenarios) {
    const context = await browser.newContext({ baseURL });
    await context.addInitScript(scenario.init);
    let loaded = 0;
    await context.route(
      'https://www.googletagmanager.com/gtag/js?**',
      (route) => {
        loaded++;
        return route.fulfill({ contentType: 'text/javascript', body: '' });
      },
    );
    await context.route('**/analytics-test/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: analyticsPage(baseURL!),
      }),
    );
    const page = await context.newPage();
    try {
      await page.goto('/analytics-test/first?query=private#fragment');
      await expect(page.locator('[data-analytics-notice]')).toBeHidden();
      await expect(page.locator('[data-analytics-allow]')).toBeHidden();
      await expect(page.locator('[data-analytics-deny]')).toBeHidden();
      await expect(page.locator('[data-analytics-settings]')).toBeHidden();
      expect(
        await page.evaluate(
          (id) =>
            (window as unknown as Record<string, unknown>)[`ga-disable-${id}`],
          measurement,
        ),
      ).toBe(true);
      await page.waitForTimeout(200);
      expect(loaded).toBe(0);
      expect(await events(page)).toEqual([]);
      expect(
        await page.evaluate(() =>
          localStorage.getItem('prayer-analytics-consent'),
        ),
      ).toBe(scenario.stored);
    } finally {
      await context.close();
    }
  }
});
