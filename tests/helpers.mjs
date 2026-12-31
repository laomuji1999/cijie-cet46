import { expect } from '@playwright/test';

export function trackErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push('pageerror: ' + error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push('console: ' + message.text());
  });
  return errors;
}

export async function openHome(page, options = {}) {
  await page.goto('/');
  await expect(page.locator('.hero')).toBeVisible();
  if (options.sound === false) await setSound(page, false);
}

export async function setSound(page, enabled) {
  await page.locator('[data-action="open-settings"]').first().click();
  const sheet = page.locator('.settings-sheet');
  await expect(sheet).toBeVisible();
  const toggle = sheet.locator('[data-action="toggle-setting"][data-key="sound"]');
  const checked = (await toggle.getAttribute('aria-checked')) === 'true';
  if (checked !== enabled) await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', String(enabled));
  await sheet.locator('[data-action="close-modal"]').click();
  await expect(sheet).toBeHidden();
}

export async function startMode(page, mode) {
  await page.goto('/#/practice');
  await expect(page.locator('.page-title')).toHaveText('练习场');
  await page.locator('.mode-card[data-action="start-session"][data-mode="' + mode + '"]').click();
  await expect(page.locator('.session-page')).toBeVisible();
}

export async function openReader(page, id) {
  await page.goto('/#/reader/' + id);
  await expect(page.locator('#readerLines')).toBeVisible();
  await expect(page.locator('#readerPlayer')).toBeVisible();
}
