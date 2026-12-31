import { expect, test } from '@playwright/test';

test('legacy reader URLs, attributions, links and 404s', async ({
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
});

test('Traditional Chinese tag labels preserve the published English URLs', async ({
  page,
  request,
}) => {
  const tags = [
    ['blessing', '祝福'],
    ['husband', '丈夫'],
    ['wife', '妻子'],
    ['child', '孩子'],
    ['luke-prayer', '路加福音的禱告'],
    ['spiritual-formation', '靈命塑造'],
    ['family', '家人'],
  ];
  for (const path of ['/prayer', '/tags']) {
    await page.goto(path);
    for (const [id, label] of tags) {
      await expect(
        page.getByRole('link', { name: new RegExp(`^${label} \\(\\d+\\)$`) }),
      ).toHaveAttribute('href', `/tags/${id}`);
    }
  }
  await page.getByRole('link', { name: /^孩子 \(\d+\)$/ }).click();
  await expect(page).toHaveURL(/\/tags\/child$/);
  await expect(
    page.getByRole('heading', { level: 1, name: '孩子' }),
  ).toBeVisible();

  await page.goto('/prayer/for-children/day1');
  await expect(
    page.getByRole('link', { name: '孩子', exact: true }),
  ).toHaveAttribute('href', '/tags/child');
  const feed = await request.get('/tags/child/feed.xml');
  expect(feed.ok()).toBe(true);
  expect(await feed.text()).toContain('<channel><title>孩子</title>');
});

test('the footer opens a subscription page while RSS readers keep the feed URL', async ({
  context,
  page,
  request,
}) => {
  const feedUrl = 'https://prayer.fruitful-tools.com/feed.xml';
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  await page
    .getByRole('contentinfo')
    .getByRole('link', { name: 'RSS 訂閱' })
    .click();
  await expect(page).toHaveURL(/\/rss$/);
  await expect(
    page.getByRole('heading', { name: 'RSS 訂閱', level: 1 }),
  ).toBeVisible();
  await expect(page.getByRole('textbox', { name: '訂閱網址' })).toHaveValue(
    feedUrl,
  );
  await page.getByRole('button', { name: '複製網址' }).click();
  await expect(page.getByText('已複製訂閱網址。')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    feedUrl,
  );
  await expect(
    page.locator('link[rel="alternate"][type="application/rss+xml"]'),
  ).toHaveAttribute('href', '/feed.xml');
  const feed = await request.get('/feed.xml');
  expect(feed.ok()).toBe(true);
  expect(await feed.text()).toContain('<rss version="2.0">');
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

test('Chinese tag, body and Scripture search, including an offline cold launch', async ({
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
  const search = offline.getByRole('button', { name: '搜尋', exact: true });
  const results = offline.locator('#search-results');
  for (const tag of ['靈命塑造', 'spiritual-formation']) {
    await input.fill(tag);
    await search.click();
    await expect(
      results.locator('a[href="/prayer/luke-prayer/noon-prayer"]'),
    ).toBeVisible();
  }
  await input.fill('"戴上救恩的頭盔"');
  await search.click();
  const result = results.getByRole('link', { name: '第1天-成為禱告的父母' });
  await expect(result).toBeVisible();
  await input.fill('約15:16');
  await search.click();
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
