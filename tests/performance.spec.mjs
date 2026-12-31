import { test, expect } from '@playwright/test';

test('首页性能边界：不请求完整有声书，只加载轻量索引和必要资源', async ({ page }) => {
  const dataRequests = [];
  const allRequests = [];
  page.on('request', (request) => {
    const url = request.url();
    allRequests.push(url);
    if (url.includes('/data/')) dataRequests.push(url.split('/data/')[1].split('?')[0]);
  });
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.locator('.hero')).toBeVisible();

  expect(dataRequests).toContain('words.js');
  expect(dataRequests).toContain('audiobooks-index.js');
  expect(dataRequests).not.toContain('audiobooks.js');
  expect(allRequests.filter((url) => url.includes('/assets/audiobook/'))).toEqual([]);
  expect(allRequests.filter((url) => url.includes('/assets/audiobook/'))).toEqual([]);

  const resources = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => ({
    path: new URL(entry.name).pathname,
    transferBytes: entry.transferSize,
    decodedBytes: entry.decodedBodySize
  })));
  const fullBookResources = resources.filter((item) => item.path.endsWith('/data/audiobooks.js'));
  expect(fullBookResources).toEqual([]);
  const indexResource = resources.find((item) => item.path.endsWith('/data/audiobooks-index.js'));
  expect(indexResource).toBeTruthy();
  expect(indexResource.decodedBytes).toBeGreaterThan(0);
  expect(indexResource.decodedBytes).toBeLessThan(20 * 1024);

  // 记录可复核的首页资源账本（JSON 报告见 Playwright HTML 报告 / CI artifact）。
  await test.info().attach('home-first-paint-resources.json', {
    contentType: 'application/json',
    body: Buffer.from(JSON.stringify({ dataRequests, resources }, null, 2), 'utf8')
  });
});
