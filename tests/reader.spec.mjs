import { test, expect } from '@playwright/test';
import { openHome, openReader, trackErrors } from './helpers.mjs';

async function optionDefs(page) {
  return page.locator('.rq-option').evaluateAll((els) => els.map((el) => (el.querySelector('span:last-child')?.textContent || '').trim()));
}

async function expectedDefinition(page, word) {
  return page.evaluate((target) => {
    const bookId = location.hash.split('/').pop();
    const book = (window.CIJIE_BOOKS || []).find((item) => item.id === bookId);
    const preferred = book && book.level === 'cet6' ? 6 : 4;
    let fallback = null;
    for (const item of window.CIJIE_DATA || []) {
      if (String(item.w || '').toLowerCase() !== target.toLowerCase()) continue;
      if (item.l === preferred) return item.d;
      if (fallback === null) fallback = item.d;
    }
    return fallback;
  }, word);
}

test('阅读器播放/暂停、语速、跳段、译文和点词都可用', async ({ page }) => {
  const errors = trackErrors(page);
  await openHome(page, { sound: false });
  await openReader(page, 'the-student');

  const zhBtn = page.locator('[data-action="reader-toggle-zh"]');
  const zhBefore = await zhBtn.getAttribute('aria-pressed');
  await zhBtn.click();
  await expect(zhBtn).toHaveAttribute('aria-pressed', zhBefore === 'true' ? 'false' : 'true');
  await expect(page.locator('#readerLines')).toHaveClass(zhBefore === 'true' ? /is-hiding-zh/ : /^reader-lines$/);
  await zhBtn.click();
  await expect(zhBtn).toHaveAttribute('aria-pressed', zhBefore);

  const rateBtn = page.locator('[data-action="reader-cycle-rate"]');
  const rateBefore = (await rateBtn.locator('.rb-tool-state').textContent()).trim();
  await rateBtn.click();
  await expect(rateBtn.locator('.rb-tool-state')).not.toHaveText(rateBefore);

  const token = page.locator('.rb-token--target').first();
  await expect(token).toBeVisible();
  const word = await token.getAttribute('data-word');
  await token.click();
  const wordSheet = page.locator('#modalRoot .word-sheet');
  await expect(wordSheet).toBeVisible();
  await expect(wordSheet).toContainText(word);
  await page.keyboard.press('Escape');
  await expect(wordSheet).toBeHidden();

  const total = await page.locator('#readerLines .rb-line').count();
  expect(total).toBeGreaterThan(1);
  const playBtn = page.locator('[data-action="reader-toggle-play"]');
  await playBtn.click();
  await expect(page.locator('#readerPlayer')).toHaveClass(/is-playing/);
  await expect(page.locator('#rpNowLabel')).toContainText('正在朗读');
  await playBtn.click();
  await expect(page.locator('#readerPlayer')).not.toHaveClass(/is-playing/);

  await page.locator('[data-action="reader-next"]').click();
  await expect(page.locator('#rpIndex')).toContainText('02 / ' + String(total).padStart(2, '0'));
  await page.locator('[data-action="reader-prev"]').click();
  await expect(page.locator('#rpIndex')).toContainText('01 / ' + String(total).padStart(2, '0'));
  expect(errors, errors.join('\n')).toEqual([]);
});

test('四道语境题全对才算验收通过，重测后记录会保留', async ({ page }) => {
  const errors = trackErrors(page);
  await openHome(page, { sound: false });
  await openReader(page, 'the-student');
  const panel = page.locator('#readerQuizPanel');
  const start = panel.locator('[data-action="reader-quiz-start"]');
  await expect(start).toHaveText(/开始验收/);
  await start.click();

  // 第一轮：第一题故意选错，其他三题选对，验证“全对才通过”。
  for (let index = 0; index < 4; index += 1) {
    await expect(panel.locator('.rq-tag')).toContainText((index + 1) + ' / 4');
    const word = (await panel.locator('.rq-word').textContent()).trim();
    const def = await expectedDefinition(page, word);
    const options = await optionDefs(page);
    const correctIndex = options.indexOf(def);
    expect(correctIndex, '找不到正确选项：' + word + '=' + def + '；页面选项=' + JSON.stringify(options)).toBeGreaterThanOrEqual(0);
    const pick = index === 0 ? (correctIndex + 1) % options.length : correctIndex;
    await panel.locator('.rq-option').nth(pick).click();
    await expect(panel.locator('.rq-feedback')).toHaveClass(index === 0 ? /is-wrong/ : /is-correct/);
    await panel.locator('[data-action="reader-quiz-next"]').click();
  }
  await expect(panel.locator('.rq-tag--retry')).toContainText('3 / 4');
  await expect(panel.locator('.rq-result.is-retry')).toContainText('还差一点');

  // 第二轮：四题全对。
  await panel.locator('[data-action="reader-quiz-start"]').click();
  for (let index = 0; index < 4; index += 1) {
    await expect(panel.locator('.rq-tag')).toContainText((index + 1) + ' / 4');
    const word = (await panel.locator('.rq-word').textContent()).trim();
    const def = await expectedDefinition(page, word);
    const options = await optionDefs(page);
    const correctIndex = options.indexOf(def);
    expect(correctIndex).toBeGreaterThanOrEqual(0);
    await panel.locator('.rq-option').nth(correctIndex).click();
    await expect(panel.locator('.rq-feedback')).toHaveClass(/is-correct/);
    await panel.locator('[data-action="reader-quiz-next"]').click();
  }
  await expect(panel.locator('.rq-tag--pass')).toContainText('4 / 4');
  await expect(panel.locator('.rq-result.is-pass')).toContainText('全部答对');

  await page.reload();
  await expect(page.locator('#readerQuizPanel .rq-pass')).toContainText('本篇验收通过');
  await page.goto('/#/audiobooks');
  await expect(page.locator('.ab-book[href="#/reader/the-student"] .ab-progress-meta')).toContainText('词义验收通过');
  expect(errors, errors.join('\n')).toEqual([]);
});
