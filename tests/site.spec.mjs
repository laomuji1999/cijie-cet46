import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { openHome, openReader, startMode, trackErrors } from './helpers.mjs';

const STORE_KEY = 'cijie-cet-profile-v1';
const PROJECT_ROOT = path.resolve(import.meta.dirname, '..');

test('首页只加载轻量索引；进入书架才加载完整有声书', async ({ page }) => {
  const errors = trackErrors(page);
  const dataRequests = [];
  page.on('request', (request) => {
    if (request.url().includes('/data/')) dataRequests.push(request.url().split('/data/')[1]);
  });

  await openHome(page);
  await expect(page.locator('.home-books-cta')).toBeVisible();
  expect(dataRequests.some((item) => item.startsWith('words.js'))).toBe(true);
  expect(dataRequests.some((item) => item.startsWith('audiobooks-index.js'))).toBe(true);
  expect(dataRequests.some((item) => item.startsWith('audiobooks.js'))).toBe(false);
  expect(await page.evaluate(() => Array.isArray(window.CIJIE_BOOKS))).toBe(false);
  expect(await page.evaluate(() => window.CIJIE_BOOK_INDEX.books.length)).toBe(11);

  await page.locator('.home-books-cta').click();
  await expect(page.locator('.ab-book')).toHaveCount(11);
  expect(await page.evaluate(() => window.CIJIE_BOOKS.length)).toBe(11);
  expect(dataRequests.some((item) => item.startsWith('audiobooks.js'))).toBe(true);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('完整有声书加载失败不影响背词，并可重新加载', async ({ page }) => {
  const errors = trackErrors(page);
  let attempts = 0;
  await page.route('**/data/audiobooks.js*', async (route) => {
    attempts += 1;
    if (attempts === 1) await route.abort('failed');
    else await route.continue();
  });

  await openHome(page);
  await page.locator('.sidebar a[href="#/audiobooks"]').click();
  const state = page.locator('.books-state[role="alert"]');
  await expect(state).toContainText('有声书暂时没有加载出来');
  await expect(state.locator('[data-action="retry-books"]')).toBeVisible();

  await state.locator('[data-action="retry-books"]').click();
  await expect(page.locator('.ab-book')).toHaveCount(11);
  expect(attempts).toBe(2);
  // 浏览器会把第一次被主动中止的脚本请求记成一条资源错误；它不是页面异常。
  const pageErrors = errors.filter((item) => item.startsWith('pageerror:'));
  expect(pageErrors, pageErrors.join('\n')).toEqual([]);
});

test('直达阅读器可用，书架收录 7 篇契诃夫短篇', async ({ page }) => {
  const errors = trackErrors(page);
  await openHome(page);
  await page.locator('.home-books-cta').click();
  await expect(page.locator('.ab-book')).toHaveCount(11);
  await expect(page.locator('.ab-origin', { hasText: '契诃夫 · 经典短篇全文' })).toHaveCount(7);

  const books = await page.evaluate(() => window.CIJIE_BOOK_INDEX.books);
  const classics = books.filter((book) => book.kind === 'classic');
  expect(classics.map((book) => book.id).sort()).toEqual([
    'a-malefactor', 'at-christmas-time', 'lady-with-the-dog', 'the-bet', 'the-black-monk', 'the-huntsman', 'the-student'
  ]);
  for (const book of classics) {
    await openReader(page, book.id);
    await expect(page.locator('#readerLines .rb-line')).toHaveCount(book.lineCount);
    await expect(page.locator('.reader-en-title')).toContainText(book.title);
    await expect(page.locator('.reader-source')).toContainText('Gutenberg');
  }
  expect(errors, errors.join('\n')).toEqual([]);
});

test('本地直接打开 index.html 也能懒加载并进入有声书', async ({ page }) => {
  const errors = trackErrors(page);
  const localUrl = pathToFileURL(path.join(PROJECT_ROOT, 'index.html')).href;
  await page.goto(localUrl);
  await expect(page.locator('.hero')).toBeVisible();
  expect(await page.evaluate(() => Array.isArray(window.CIJIE_BOOKS))).toBe(false);
  await page.locator('.home-books-cta').click();
  await expect(page.locator('.ab-book')).toHaveCount(11);
  await page.locator('.ab-book').first().click();
  await expect(page.locator('#readerLines')).toBeVisible();
  await expect(page.locator('#readerLines .rb-line')).not.toHaveCount(0);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('开始一组新词并完成一题，新手引导不被遮挡', async ({ page }) => {
  const errors = trackErrors(page);
  await openHome(page, { sound: false });
  // 新手引导若有遮罩，先把它关掉，模拟用户“知道了，开始学”。
  const tipSkip = page.locator('[data-action="skip-onboarding"], [data-action="close-onboarding"]');
  if (await tipSkip.count()) {
    await tipSkip.first().click();
    await expect(page.locator('.modal-backdrop')).toHaveCount(0);
  }
  await page.locator('.hero-actions [data-action="start-session"][data-mode="new"]').click();
  await expect(page.locator('.session-page')).toBeVisible();
  await expect(page.locator('.quiz-step')).toContainText('第 1 / 10 题');

  if (await page.locator('#spellInput').count()) {
    await page.locator('#spellInput').fill('test');
    await page.locator('.spell-submit').click();
  } else {
    await page.locator('.option-btn').first().click();
  }
  await expect(page.locator('.feedback')).toBeVisible();
  await expect(page.locator('.feedback-next')).toBeVisible();
  await page.locator('.feedback-next').click();
  await expect(page.locator('.quiz-step')).toContainText('第 2 / 10 题');
  expect(errors, errors.join('\n')).toEqual([]);
});

test('拼写输入会给出反馈，答错的词会持久化到错题本', async ({ page }) => {
  const errors = trackErrors(page);
  await openHome(page, { sound: false });
  await startMode(page, 'spell');
  const input = page.locator('#spellInput');
  await expect(input).toBeVisible();
  await input.fill('definitelynotaword');
  await page.locator('.spell-submit').click();
  await expect(page.locator('.feedback--wrong')).toBeVisible();
  await expect(input).toBeDisabled();
  await expect(page.locator('.feedback-copy')).toContainText('你的答案：definitelynotaword');
  const word = (await page.locator('.feedback-copy b').first().textContent()).trim();

  const mistakesPage = await page.context().newPage();
  const mistakesErrors = trackErrors(mistakesPage);
  await mistakesPage.goto('/#/mistakes');
  await expect(mistakesPage.locator('.mistake-item').first()).toContainText(word);
  await expect(mistakesPage.locator('.mi-wrong-count').first()).toContainText('已答错 1 次');
  expect(mistakesErrors, mistakesErrors.join('\n')).toEqual([]);
  await mistakesPage.close();
  expect(errors, errors.join('\n')).toEqual([]);
});

test('听音选义可以播放、作答并看到反馈', async ({ page }) => {
  const errors = trackErrors(page);
  await openHome(page, { sound: false });
  await startMode(page, 'listen');
  const play = page.locator('.listen-play');
  await expect(play).toBeVisible();
  await play.click();
  await expect(page.locator('.option-btn')).toHaveCount(4);
  await page.locator('.option-btn').first().click();
  await expect(page.locator('.feedback')).toBeVisible();
  await expect(page.locator('.feedback-copy b').first()).toBeVisible();
  expect(errors, errors.join('\n')).toEqual([]);
});

test('学习备份可以导出、清空后再导入恢复', async ({ page }, testInfo) => {
  const errors = trackErrors(page);
  await openHome(page, { sound: false });
  await startMode(page, 'choice-en');
  await page.locator('.option-btn').first().click();
  await expect(page.locator('.feedback')).toBeVisible();
  const before = await page.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key));
    return { progress: Object.keys(state.progress).length, daily: JSON.stringify(state.daily) };
  }, STORE_KEY);
  expect(before.progress).toBeGreaterThan(0);

  await page.goto('/#/stats');
  await expect(page.locator('.page-title')).toHaveText('学习数据');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('[data-action="export-data"]').click()
  ]);
  const backupPath = testInfo.outputPath('cijie-backup.json');
  await download.saveAs(backupPath);
  const backup = JSON.parse(await readFile(backupPath, 'utf8'));
  expect(backup.version).toBe(1);
  expect(Object.keys(backup.progress).length).toBe(before.progress);
  await page.close();

  const restoredPage = await page.context().newPage();
  const restoredErrors = trackErrors(restoredPage);
  await restoredPage.goto('/');
  await restoredPage.evaluate((key) => localStorage.removeItem(key), STORE_KEY);
  await restoredPage.reload();
  await expect(restoredPage.locator('.hero')).toBeVisible();
  // 清空后刷新，应用以内存默认值启动；在再次产生学习记录前 localStorage 应为空。
  expect(await restoredPage.evaluate((key) => localStorage.getItem(key), STORE_KEY)).toBeNull();
  await restoredPage.goto('/#/stats');
  await restoredPage.locator('#importFile').setInputFiles(backupPath);
  await expect(restoredPage.locator('.toast')).toContainText('学习备份已导入');
  const after = await restoredPage.evaluate((key) => {
    const state = JSON.parse(localStorage.getItem(key));
    return { progress: Object.keys(state.progress).length, daily: JSON.stringify(state.daily) };
  }, STORE_KEY);
  expect(after.progress).toBe(before.progress);
  expect(after.daily).toBe(before.daily);
  await restoredPage.reload();
  await expect(restoredPage.locator('.page-title')).toHaveText('学习数据');
  expect(restoredErrors, restoredErrors.join('\n')).toEqual([]);
  expect(errors, errors.join('\n')).toEqual([]);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('设置可以关闭在线真人发音、切换学习范围，并在刷新后保留', async ({ page }) => {
  const errors = trackErrors(page);
  await openHome(page, { sound: false });
  await page.locator('[data-action="open-settings"]').click();
  const sheet = page.locator('.settings-sheet');
  await expect(sheet).toBeVisible();
  const online = sheet.locator('[data-action="toggle-setting"][data-key="onlineAudio"]');
  await expect(online).toHaveAttribute('aria-checked', 'true');
  await online.click();
  await expect(page.locator('[data-action="toggle-setting"][data-key="onlineAudio"]')).toHaveAttribute('aria-checked', 'false');
  await page.locator('[data-action="set-level-seg"][data-level="cet6"]').click();
  await expect(page.locator('[data-action="set-level-seg"][data-level="cet6"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.level-chip[data-level="cet6"]')).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  await page.locator('[data-action="open-settings"]').click();
  await expect(page.locator('[data-action="toggle-setting"][data-key="onlineAudio"]')).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('[data-action="set-level-seg"][data-level="cet6"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.sheet-close').click();
  await expect(page.locator('.settings-sheet')).toHaveCount(0);
  expect(errors, errors.join('\n')).toEqual([]);
});

test('手机 390px 宽度下核心页面不出现横向溢出', async ({ page }) => {
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ['/', '/#/audiobooks', '/#/practice', '/#/mistakes', '/#/stats', '/#/reader/the-student']) {
    await page.goto(route);
    await expect(page.locator('#main .page').first()).toBeVisible();
    if (route === '/#/reader/the-student') await expect(page.locator('#readerLines')).toBeVisible();
    const metrics = await page.evaluate(() => ({
      viewport: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth
    }));
    expect(metrics.scrollWidth, route + ' 横向溢出：' + JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.viewport + 1);
    expect(metrics.bodyWidth, route + ' body 横向溢出：' + JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.viewport + 1);
  }
  expect(errors, errors.join('\n')).toEqual([]);
});
