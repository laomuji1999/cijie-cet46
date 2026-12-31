#!/usr/bin/env node
/*
 * 生成有声书轻量索引。
 * 首页与进度校验只需要书籍身份、封面信息、段 ID 与题量；
 * 完整章节、译文、角色与测验数据仍保存在 data/audiobooks.js，进入有声书/阅读器后再加载。
 *
 * 用法：node tools/build_audiobook_index.mjs [--check]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'data', 'audiobooks.js');
const TARGET = path.join(ROOT, 'data', 'audiobooks-index.js');

function readFullBooks() {
  const context = { window: {} };
  vm.runInNewContext(readFileSync(SOURCE, 'utf8'), context, { filename: SOURCE });
  const books = context.window.CIJIE_BOOKS;
  if (!Array.isArray(books)) throw new Error('data/audiobooks.js 未导出数组 window.CIJIE_BOOKS');
  return books;
}

export function createIndex(books) {
  const entries = books.map((book) => {
    if (!book || !book.id || !Array.isArray(book.lines) || !Array.isArray(book.quiz) || !Array.isArray(book.cast)) {
      throw new Error('有声书数据缺少 id / lines / quiz / cast：' + JSON.stringify(book && book.id));
    }
    const lineIds = book.lines.map((line) => line.id);
    if (lineIds.some((id) => typeof id !== 'string' || !id) || new Set(lineIds).size !== lineIds.length) {
      throw new Error('有声书 ' + book.id + ' 的段落 ID 不合法或重复');
    }
    return {
      id: book.id,
      title: book.title,
      zhTitle: book.zhTitle,
      level: book.level,
      genre: book.genre,
      theme: book.theme,
      motif: book.motif,
      summary: book.summary,
      kind: book.kind,
      author: book.author,
      cast: book.cast.map(({ id, name, tone }) => ({ id, name, tone })),
      lineIds,
      lineCount: book.lines.length,
      totalSeconds: book.lines.reduce((sum, line) => sum + (Number(line.duration) || 0), 0),
      quizCount: book.quiz.length
    };
  });
  if (new Set(entries.map((book) => book.id)).size !== entries.length) throw new Error('有声书 ID 重复');
  return { schema: 1, books: entries };
}

export function serializeIndex(index) {
  return '/* 词阶有声书轻量索引，由 tools/build_audiobook_index.mjs 生成；完整正文在 data/audiobooks.js，进入有声书后按需加载。 */\r\n' +
    'window.CIJIE_BOOK_INDEX = ' + JSON.stringify(index) + ';\r\n';
}

export function checkIndex(index, serialized) {
  let existingText = '';
  try { existingText = readFileSync(TARGET, 'utf8'); } catch (err) { /* missing target is reported below */ }
  let existing = null;
  try {
    const context = { window: {} };
    vm.runInNewContext(existingText, context, { filename: TARGET });
    existing = context.window.CIJIE_BOOK_INDEX;
  } catch (err) { /* malformed target is reported below */ }
  const errors = [];
  if (!existing) errors.push('data/audiobooks-index.js 不存在或无法解析');
  else if (JSON.stringify(existing) !== JSON.stringify(index)) errors.push('index 与完整书籍数据不一致，请运行 node tools/build_audiobook_index.mjs');
  if (existingText && existingText !== serialized) errors.push('index 文件未按生成器格式保存，请重新生成');
  return errors;
}

function main() {
  const checkOnly = process.argv.includes('--check');
  const index = createIndex(readFullBooks());
  const serialized = serializeIndex(index);
  if (checkOnly) {
    const errors = checkIndex(index, serialized);
    if (errors.length) {
      console.error(errors.join('\n'));
      process.exitCode = 1;
    } else {
      console.log('有声书索引与完整数据一致：' + index.books.length + ' 本 · ' + (Buffer.byteLength(serialized) / 1024).toFixed(1) + ' KB');
    }
    return;
  }
  writeFileSync(TARGET, serialized, 'utf8');
  console.log('已写入 data/audiobooks-index.js：' + index.books.length + ' 本 · ' + (Buffer.byteLength(serialized) / 1024).toFixed(1) + ' KB');
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) main();
