import { expect, test } from '@playwright/test';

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
      body: `<div data-analytics="G-TEST000001" data-analytics-origin="${baseURL}" hidden>
      <p data-analytics-notice>Analytics</p>
      <button data-analytics-allow>Allow</button>
      <button data-analytics-deny>Deny</button>
      <button data-analytics-settings hidden>Settings</button>
      </div><a href="/analytics-test/second?query=private#fragment">Next</a><script type="module" src="/analytics.js"></script>`,
    }),
  );
  const events = () =>
    page.evaluate(() => {
      const layer =
        (window as typeof window & { dataLayer?: IArguments[] }).dataLayer ??
        [];
      return layer.map((item) => Array.from(item));
    });
  await page.goto('/analytics-test/first?query=private#fragment');
  await expect(page.getByRole('button', { name: 'Allow' })).toBeVisible();
  expect(await events()).toEqual([]);
  expect(loaded).toBe(0);
  await page.getByRole('button', { name: 'Allow' }).click();
  await expect.poll(() => loaded).toBe(1);
  expect((await events()).find((event) => event[0] === 'config')).toEqual([
    'config',
    'G-TEST000001',
    expect.objectContaining({
      page_location: baseURL + '/analytics-test/first',
      page_referrer: '',
      send_page_view: false,
    }),
  ]);
  expect((await events()).filter((event) => event[1] === 'page_view')).toEqual([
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
  expect((await events()).find((event) => event[0] === 'config')).toEqual([
    'config',
    'G-TEST000001',
    expect.objectContaining({
      page_location: baseURL + '/analytics-test/second',
      page_referrer: baseURL + '/analytics-test/first',
      send_page_view: false,
    }),
  ]);
  expect((await events()).filter((event) => event[1] === 'page_view')).toEqual([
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
  expect(await events()).toEqual([]);
});
