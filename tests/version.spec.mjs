import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

test('静态资源版本号、meta.json、package.json 与页面显示保持一致', async () => {
  const meta = JSON.parse(await readFile(path.join(ROOT, 'data/meta.json'), 'utf8'));
  const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
  const html = await readFile(path.join(ROOT, 'index.html'), 'utf8');
  const app = await readFile(path.join(ROOT, 'assets/app.js'), 'utf8');

  expect(meta.contentVersion).toBe('1.4');
  expect(pkg.version).toBe(meta.contentVersion + '.0');
  const queryVersions = [...html.matchAll(/\?v=([^"'&]+)/g)].map((match) => match[1]);
  expect(queryVersions.length).toBeGreaterThanOrEqual(4);
  expect(new Set(queryVersions)).toEqual(new Set([meta.contentVersion]));
  expect(app).toContain('<b>v' + meta.contentVersion + '</b>');
  expect(html).not.toContain('data/audiobooks.js');
  expect(html).toContain('data/audiobooks-index.js');
});
