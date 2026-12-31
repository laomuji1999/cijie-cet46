import { test, expect } from '@playwright/test';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { createIndex } from '../tools/build_audiobook_index.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

async function readWindowData(file) {
  const context = { window: {} };
  vm.runInNewContext(await readFile(path.join(ROOT, file), 'utf8'), context, { filename: file });
  return context.window;
}

test('11 本有声书、7 篇契诃夫、589 段音频和 4 道验收题的数据完整', async () => {
  const windowData = await readWindowData('data/audiobooks.js');
  const books = windowData.CIJIE_BOOKS;
  const windowWords = await readWindowData('data/words.js');
  const words = windowWords.CIJIE_DATA;

  expect(books).toHaveLength(11);
  expect(books.filter((book) => book.kind === 'classic')).toHaveLength(7);
  expect(books.filter((book) => !book.kind)).toHaveLength(4);
  expect(books.reduce((sum, book) => sum + book.lines.length, 0)).toBe(589);
  expect(new Set(books.map((book) => book.id)).size).toBe(11);

  const wordByLower = new Map();
  for (const item of words) {
    const key = String(item.w || '').toLowerCase();
    if (!wordByLower.has(key)) wordByLower.set(key, []);
    wordByLower.get(key).push(item);
  }

  for (const book of books) {
    expect(book.lines.length).toBeGreaterThan(0);
    expect(book.quiz).toHaveLength(4);
    expect(book.targetWords.length).toBeGreaterThanOrEqual(4);
    const castIds = new Set(book.cast.map((member) => member.id));
    for (const line of book.lines) {
      expect(line.en.length).toBeGreaterThan(0);
      expect(line.zh.length).toBeGreaterThan(0);
      expect(castIds.has(line.speaker)).toBe(true);
      expect(Number(line.duration)).toBeGreaterThan(0);
      expect(line.audio).toMatch(/^assets\/audiobook\/[a-z-]+\/[a-z0-9-]+\.mp3$/);
      const audio = await stat(path.join(ROOT, line.audio));
      expect(audio.size).toBeGreaterThan(4_096);
    }
    for (const item of book.quiz) {
      expect(book.targetWords).toContain(item.word);
      // 语境题问的是“在刚才的段落里，这个词是什么意思”，允许句中用其屈折形式（如 memory → memories）。
      const stem = item.word.toLowerCase().replace(/y$/, '');
      expect(book.lines[item.line].en.toLowerCase()).toContain(stem);
      const defs = wordByLower.get(item.word.toLowerCase()) || [];
      expect(defs.length, item.word + ' 未在词库中找到释义').toBeGreaterThan(0);
    }
    const targets = book.targetWords.map((word) => word.toLowerCase());
    for (const target of targets) {
      expect(wordByLower.has(target), target + ' 不是词库中的单词').toBe(true);
    }
  }
});

test('轻量索引与完整书数据一致，体积足够小', async () => {
  const windowData = await readWindowData('data/audiobooks.js');
  const indexData = await readWindowData('data/audiobooks-index.js');
  const expected = createIndex(windowData.CIJIE_BOOKS);
  expect(indexData.CIJIE_BOOK_INDEX).toEqual(expected);
  const indexFile = await stat(path.join(ROOT, 'data', 'audiobooks-index.js'));
  const fullFile = await stat(path.join(ROOT, 'data', 'audiobooks.js'));
  expect(indexFile.size).toBeLessThan(20 * 1024);
  expect(fullFile.size).toBeGreaterThan(100 * 1024);
  expect(indexData.CIJIE_BOOK_INDEX.schema).toBe(1);
  expect(indexData.CIJIE_BOOK_INDEX.books).toHaveLength(11);
});
