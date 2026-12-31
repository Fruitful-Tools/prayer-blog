import { expect, test } from '@playwright/test';

test('legacy reader URLs, attributions, links, feeds and 404s', async ({
  page,
  request,
}) => {
  const samples = [
    '/prayer/for-children/day1',
    '/prayer/for-wife/day1',
    '/prayer/for-husband/day31',
    '/prayer/for-family/day2',
    '/prayer/luke-prayer/intro',
  ];
  for (const path of samples) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      `https://prayer.fruitful-tools.com${path}`,
    );
    await expect(page.locator('[data-prayer-body]')).toBeVisible();
    await expect(page.locator('main .author')).toHaveText(
      /Q5 Prayer|Schwannden Kuo/,
    );
  }
  await page.getByRole('link', { name: '晨禱', exact: true }).click();
  await expect(page).toHaveURL(/morning-prayer$/);
  await page.goto('/prayer/page/20');
  await expect(page.locator('.prayer-list > li')).toHaveCount(5);
  await page.getByRole('link', { name: '上一頁', exact: true }).click();
  await expect(page).toHaveURL(/\/prayer\/page\/19$/);
  await expect(page.locator('nav[aria-label="分頁"]')).toContainText(
    '共 20 頁',
  );
  expect((await request.get('/prayer/page/1')).status()).toBe(200);
  expect((await request.get('/prayer/does-not-exist')).status()).toBe(404);
  expect(await (await request.get('/tags/child/feed.xml')).text()).toContain(
    '<rss',
  );
});

test('mobile menu and persisted theme work without a client framework', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-TW');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(252, 250, 246)',
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    'content',
    '#fcfaf6',
  );
  await page.getByText('選單', { exact: true }).click();
  await page
    .getByRole('navigation', { name: '行動版主選單' })
    .getByRole('link', { name: '計畫' })
    .click();
  await expect(
    page.getByRole('heading', { name: '禱告計畫', level: 1 }),
  ).toBeVisible();
  await page.getByRole('button', { name: '切換深色主題' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('body')).toHaveCSS(
    'background-color',
    'rgb(24, 22, 18)',
  );
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute(
    'content',
    '#181612',
  );
});

test('Chinese body-only phrase and Scripture search, including an offline cold launch', async ({
  browser,
}) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4321/');
  await expect(page.getByText('可離線閱讀', { exact: true })).toBeVisible();
  await context.setOffline(true);
  await page.close();
  const offline = await context.newPage();
  await offline.goto('http://127.0.0.1:4321/search');
  const input = offline.getByRole('searchbox');
  await input.fill('"戴上救恩的頭盔"');
  await offline.getByRole('button', { name: '搜尋', exact: true }).click();
  const result = offline
    .locator('#search-results')
    .getByRole('link', { name: '第1天-成為禱告的父母' });
  await expect(result).toBeVisible();
  await input.fill('約15:16');
  await offline.getByRole('button', { name: '搜尋', exact: true }).click();
  await expect(result).toBeVisible();
  await result.click();
  await expect(offline.locator('[data-prayer-body]')).toContainText(
    '戴上救恩的頭盔',
  );
  await offline.goto('http://127.0.0.1:4321/prayer/for-husband/day31');
  await expect(offline.locator('time')).toHaveAttribute(
    'datetime',
    '2024-05-01',
  );
  await context.close();
});
