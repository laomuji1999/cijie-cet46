/* =========================================================
   词阶 CET4·6 — application logic
   Vanilla JS, no build step. Progress stays in this browser; online audio is optional.
   ========================================================= */
(function () {
  'use strict';

  const WORDS = Array.isArray(window.CIJIE_DATA) ? window.CIJIE_DATA : [];
  const WORD_BY_ID = new Map(WORDS.map((w) => [w.id, w]));
  const LEVEL_TOTALS = WORDS.reduce(function (totals, word) {
    const key = word.l === 6 ? 'cet6' : 'cet4';
    totals[key]++;
    return totals;
  }, { cet4: 0, cet6: 0 });
  /* 首页只读取轻量索引；完整有声书（章节、译文、角色、测验）进入有声书/阅读器时再加载。 */
  const BOOK_INDEX = window.CIJIE_BOOK_INDEX && typeof window.CIJIE_BOOK_INDEX === 'object' && Array.isArray(window.CIJIE_BOOK_INDEX.books)
    ? window.CIJIE_BOOK_INDEX.books
    : [];
  const BOOK_INDEX_BY_ID = new Map(BOOK_INDEX.map((book) => [book.id, book]));
  const AUDIOBOOKS_FULL_URL = 'data/audiobooks.js?v=1.10';
  let BOOKS = [];
  let BOOK_BY_ID = new Map();
  let booksLoadState = 'idle';
  let booksLoadPromise = null;
  const WORD_BY_TEXT = new Map();
  WORDS.forEach((word) => {
    const key = String(word.w || '').toLowerCase();
    if (key && !WORD_BY_TEXT.has(key)) WORD_BY_TEXT.set(key, word);
  });
  const STORE_KEY = 'cijie-cet-profile-v1';
const SITE_VERSION = '1.10';
  const PET = window.CIJIE_PET;
  const XP_PER_LEVEL = 120;
  const REVIEW_INTERVALS = [0, 1, 2, 4, 7, 15, 30, 60];
  const NEW_PER_DAY = [5, 10, 15, 20, 30];
  const MAX_REVIEW = 20;
  const MAX_WRONGS = 15;
  const TIMED_SECONDS = 60;
  const SURVIVAL_QUESTIONS = 30;
  const LETTERS = ['A', 'B', 'C', 'D'];
  const DAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];
  const HEAT_DAYS = 84;
  const REPO_URL = 'https://github.com/laomuji1999/cijie-cet46';
  const ISSUES_URL = REPO_URL + '/issues';
  const LICENSE_URL = 'https://creativecommons.org/licenses/by-nc-sa/4.0/';

  const LEVELS = {
    all: { label: '全部', full: '四六级全部', short: '四六级', color: 'green' },
    cet4: { label: '四级', full: '大学英语四级', short: '四级', color: 'green' },
    cet6: { label: '六级', full: '大学英语六级', short: '六级', color: 'purple' }
  };

  const ALL_MODES = ['choice-en', 'choice-cn', 'spell', 'listen', 'cloze', 'timed', 'survival', 'wrongs', 'new', 'review', 'practice'];

  const MODE_META = {
    'choice-en': { label: '看英选义', icon: 'eye', tint: 'green', desc: '看到英文单词，快速锁定中文释义', meta: ['10 题', '四选一'] },
    'choice-cn': { label: '看汉选英', icon: 'swap', tint: 'orange', desc: '根据中文释义，从四个英文里找出正确单词', meta: ['10 题', '四选一'] },
    'spell': { label: '拼写闯关', icon: 'pen', tint: 'purple', desc: '看释义、听发音，把单词一个字母一个字母拼对', meta: ['10 题', '键盘输入'] },
    'listen': { label: '听音选义', icon: 'headphones', tint: 'blue', desc: '不看拼写只听发音，考验你的音义反应', meta: ['10 题', '听声辨义'] },
    'cloze': { label: '语境填空', icon: 'quote', tint: 'yellow', desc: '把单词放回真实例句，在语境里理解它的用法', meta: ['10 题', '四选一'] },
    'timed': { label: '限时挑战', icon: 'timer', tint: 'red', desc: '60 秒快问快答，答对得分，看看你能答多少题', meta: ['60 秒', '快问快答'] },
    'survival': { label: '三命闯关', icon: 'heart', tint: 'teal', desc: '只有三条命，连对可以攒倍率，错三次就结束', meta: ['30 题', '三条命'] },
    'wrongs': { label: '错题特训', icon: 'rotate', tint: 'dark', desc: '把做错的词集中再练一遍，答对就能移出错题本', meta: ['最多 15 词', '答对移出'] },
    'new': { label: '今日新词', icon: 'sparkles', tint: 'green', desc: '', meta: [] },
    'review': { label: '到期复习', icon: 'clock', tint: 'orange', desc: '', meta: [] },
    'practice': { label: '单词特训', icon: 'target', tint: 'green', desc: '单独练一个词，不占用错题特训统计', meta: ['单词特训', '即时解析'] }
  };

  const PRACTICE_IDS = ['choice-en', 'choice-cn', 'spell', 'listen', 'cloze', 'timed', 'survival', 'wrongs'];

  const ICONS = {
    home: '<path d="M3.5 10.5 12 3l8.5 7.5"/><path d="M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6h5v6"/>',
    book: '<path d="M12 6.5C10.3 5 8.2 4.4 4.5 4.5v14c3.7-.1 5.8.5 7.5 2 1.7-1.5 3.8-2.1 7.5-2v-14c-3.7-.1-5.8.5-7.5 2z"/><path d="M12 6.5v14"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
    rotate: '<path d="M3.5 11a8.5 8.5 0 0 1 14.7-4.4L20.5 9"/><path d="M20.5 3.5V9H15"/><path d="M20.5 13a8.5 8.5 0 0 1-14.7 4.4L3.5 15"/><path d="M3.5 20.5V15H9"/>',
    chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M21.5 20h-19"/>',
    settings: '<path d="M4 7h9"/><circle cx="17" cy="7" r="2.6"/><path d="M20 17h-9"/><circle cx="7" cy="17" r="2.6"/><path d="M4 12h16"/>',
    flame: '<path d="M12 2.8c1.1 4.3-3.2 5.6-3.2 9.5a3.2 3.2 0 0 0 6.4 0c0-1.5-.7-2.5-1.4-3.2 3.3 1.2 5.7 3.8 5.7 6.8a7.5 7.5 0 0 1-15 0c0-4.4 4.8-6.2 7.5-13.1z"/>',
    clock: '<circle cx="12" cy="12" r="8.8"/><path d="M12 7.2V12l3.3 2"/>',
    check: '<path d="m4.5 12.6 4.6 4.6L19.5 6.6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.7"/><path d="m16 16 4.8 4.8"/>',
    volume: '<path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z"/><path d="M15.3 9.1a4.2 4.2 0 0 1 0 5.8"/><path d="M18 6.4a8.2 8.2 0 0 1 0 11.2"/>',
    arrowRight: '<path d="M4.5 12h15"/><path d="m13.5 6 6 6-6 6"/>',
    arrowLeft: '<path d="M19.5 12h-15"/><path d="m10.5 6-6 6 6 6"/>',
    arrowUpRight: '<path d="M7 17 17 7"/><path d="M8.5 7H17v8.5"/>',
    eye: '<path d="M2.2 12S5.8 5.2 12 5.2 21.8 12 21.8 12 18.2 18.8 12 18.8 2.2 12 2.2 12z"/><circle cx="12" cy="12" r="3"/>',
    swap: '<path d="M4 8h14"/><path d="m14 4 4 4-4 4"/><path d="M20 16H6"/><path d="m10 12-4 4 4 4"/>',
    pen: '<path d="m4 20 1.1-4.7L15.8 4.6a2.8 2.8 0 0 1 4 4L9 19.3z"/><path d="m13.8 6.6 4 4"/><path d="m4 20 4.4-.8"/>',
    headphones: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2.6" y="13" width="4.8" height="7.2" rx="2.2"/><rect x="16.6" y="13" width="4.8" height="7.2" rx="2.2"/>',
    quote: '<path d="M4.5 11.5h4.7v6.8H3.8v-3.6c0-4 1.8-6.4 4.7-7.7"/><path d="M14.8 11.5h4.7v6.8h-5.4v-3.6c0-4 1.8-6.4 4.7-7.7"/>',
    timer: '<circle cx="12" cy="13.2" r="7.7"/><path d="M12 9.3v3.9l2.6 2.4"/><path d="M9.2 2.5h5.6"/><path d="m18.7 6 1.6-1.6"/>',
    heart: '<path d="M20.7 5.8a5 5 0 0 0-7.1 0L12 7.4l-1.6-1.6a5 5 0 1 0-7.1 7.1L12 21l8.7-8.1a5 5 0 0 0 0-7.1z"/>',
    star: '<path d="m12 3.2 2.6 5.5 6 .7-4.4 4.2 1.2 5.9L12 16.6l-5.4 2.9 1.2-5.9L3.4 9.4l6-.7z"/>',
    trash: '<path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="m6.5 7 .8 12.4a1.8 1.8 0 0 0 1.8 1.6h5.8a1.8 1.8 0 0 0 1.8-1.6L17.5 7"/><path d="M10 11v6M14 11v6"/>',
    download: '<path d="M12 3.5v12"/><path d="m7.2 10.8 4.8 4.8 4.8-4.8"/><path d="M4.5 20h15"/>',
    upload: '<path d="M12 16V4"/><path d="m7.2 8.8 4.8-4.8 4.8 4.8"/><path d="M4.5 20h15"/>',
    shield: '<path d="M12 2.8 4.5 5.8v6c0 4.5 3.2 7.7 7.5 9 4.3-1.3 7.5-4.5 7.5-9v-6z"/><path d="m8.6 12 2.4 2.4 4.5-4.8"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
    phone: '<rect x="6.8" y="2.5" width="10.4" height="19" rx="2.6"/><path d="M10.8 18.4h2.4"/>',
    wifi: '<path d="M2.8 9.2a13 13 0 0 1 18.4 0"/><path d="M6.3 12.7a8 8 0 0 1 11.4 0"/><path d="M9.7 16.2a3.3 3.3 0 0 1 4.6 0"/><circle cx="12" cy="19.3" r="1" fill="currentColor" stroke="none"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.2"/><circle cx="12" cy="7.8" r=".9" fill="currentColor" stroke="none"/>',
    sparkles: '<path d="m12 3 1.7 4.7L18.5 9.5l-4.8 1.8L12 16l-1.7-4.7L5.5 9.5l4.8-1.8z"/><path d="m18.5 15 .9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z"/>',
    play: '<path d="M8.5 5.5v13l10-6.5z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M8.5 5.5v13M15.5 5.5v13"/>',
    prev: '<path d="M6 5.5v13"/><path d="M18.5 6.5 9 12l9.5 5.5z" fill="currentColor" stroke="none"/>',
    next: '<path d="M18 5.5v13"/><path d="M5.5 6.5 15 12l-9.5 5.5z" fill="currentColor" stroke="none"/>',
    audiobook: '<path d="M4 6.8c2.9-.3 5.2.4 7.2 1.9v11.6c-2-1.5-4.3-2.2-7.2-1.9z"/><path d="M20 6.8c-2.9-.3-5.2.4-7.2 1.9v11.6c2-1.5 4.3-2.2 7.2-1.9z"/><path d="M6.8 10.7h1.8M6.8 13.9h1.8M15.6 10.7h1.8M15.6 13.9h1.8"/>',
    refresh: '<path d="M20 7.5v5h-5"/><path d="M4.5 16.5v-5h5"/><path d="M6.6 8.3a7 7 0 0 1 11.6-1.8L20 12.5"/><path d="M17.4 15.7a7 7 0 0 1-11.6 1.8L3.5 11.5"/>',
    lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.2"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10"/>',
    fish: '<path d="M4 12c2.4-3.8 5.6-5.4 9.2-5.4 2.8 0 5 1.6 6.6 4.2l1.7 1.2-1.7 1.2C18.2 15.8 16 17.4 13.2 17.4 9.6 17.4 6.4 15.8 4 12z"/><path d="M4 12c1.4-1.8 2.8-3 4.6-3.6"/><circle cx="15.4" cy="10.8" r=".8" fill="currentColor" stroke="none"/>',
    coin: '<circle cx="12" cy="12" r="8.6"/><path d="M14.6 8.8c-.6-.7-1.5-1-2.6-1-1.6 0-2.7.8-2.7 2s1 1.7 2.7 2c1.8.3 2.9.9 2.9 2.2 0 1.3-1.2 2.2-3 2.2-1.2 0-2.2-.3-3-1"/><path d="M12 6.3v11.4"/>'
  };

  const LOGO_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="18" fill="#125c48"/><circle cx="55" cy="-4" r="22" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="5"/><rect x="13" y="36" width="10" height="14" rx="3" fill="#d8f36c"/><rect x="27" y="27" width="10" height="23" rx="3" fill="#fffdf8"/><rect x="41" y="17" width="10" height="33" rx="3" fill="#fffdf8"/><circle cx="46" cy="13" r="4" fill="#ff8a5b"/></svg>';

  /* ----------------------------- Utilities ----------------------------- */

  const $ = (selector, root) => (root || document).querySelector(selector);
  const $$ = (selector, root) => Array.from((root || document).querySelectorAll(selector));

  function icon(name, extra) {
    const body = ICONS[name] || ICONS.info;
    return '<svg class="icon ' + (extra || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  const escapeAttr = escapeHtml;

  function pad2(n) { return String(n).padStart(2, '0'); }
  function toDayString(date) { return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()); }
  function todayStr() { return toDayString(new Date()); }
  function dateFromDay(day) { const p = String(day).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12, 0, 0); }
  function shiftDay(day, amount) { const d = dateFromDay(day); d.setDate(d.getDate() + amount); return toDayString(d); }
  function isValidDay(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
    const d = dateFromDay(value);
    return !isNaN(d.getTime()) && toDayString(d) === value;
  }
  function dayDiff(a, b) { return Math.round((dateFromDay(a).getTime() - dateFromDay(b).getTime()) / 86400000); }
  function formatDayShort(day) { const d = dateFromDay(day); return (d.getMonth() + 1) + '月' + d.getDate() + '日'; }
  function formatDayDot(day) { const d = dateFromDay(day); return pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()); }
  function formatDue(day) {
    if (!day) return '待安排';
    const diff = dayDiff(day, todayStr());
    if (diff <= 0) return '今天';
    if (diff === 1) return '明天';
    if (diff === 2) return '后天';
    return formatDayShort(day);
  }
  function formatRecentTime(ms) {
    if (!ms) return '';
    const d = new Date(ms);
    const diff = Date.now() - ms;
    if (diff >= 0 && diff < 3600000) return Math.max(1, Math.floor(diff / 60000)) + ' 分钟前';
    if (diff >= 0 && diff < 86400000) return Math.max(1, Math.floor(diff / 3600000)) + ' 小时前';
    return (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function clampInt(value, min, max, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n)) return fallback || 0;
    return Math.max(min, Math.min(max, Math.floor(n)));
  }
  function shuffle(list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function sample(list, count) { return shuffle(list).slice(0, Math.max(0, count)); }
  function pickRandom(list) { return list[Math.floor(Math.random() * list.length)]; }
  function normalizeSpelling(value) {
    return String(value || '')
      .replace(/[’‘]/g, "'").replace(/[–—]/g, '-')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().trim().replace(/\s+/g, ' ');
  }
  // 仅收录含义相同、在四六级写作中常见的英美拼写对，避免把 four/for 之类误判为等价。
  const SPELLING_VARIANT_PAIRS = [
    ['colour', 'color'], ['favour', 'favor'], ['favourite', 'favorite'], ['behaviour', 'behavior'],
    ['neighbour', 'neighbor'], ['honour', 'honor'], ['labour', 'labor'], ['harbour', 'harbor'],
    ['humour', 'humor'], ['rumour', 'rumor'], ['vapour', 'vapor'], ['flavour', 'flavor'],
    ['endeavour', 'endeavor'], ['odour', 'odor'], ['valour', 'valor'],
    ['centre', 'center'], ['metre', 'meter'], ['litre', 'liter'], ['theatre', 'theater'],
    ['fibre', 'fiber'], ['calibre', 'caliber'], ['kilometre', 'kilometer'], ['centimetre', 'centimeter'], ['millimetre', 'millimeter'],
    ['defence', 'defense'], ['offence', 'offense'], ['licence', 'license'], ['practise', 'practice'],
    ['organise', 'organize'], ['realise', 'realize'], ['recognise', 'recognize'], ['apologise', 'apologize'],
    ['criticise', 'criticize'], ['emphasise', 'emphasize'], ['specialise', 'specialize'], ['memorise', 'memorize'],
    ['analyse', 'analyze'], ['catalogue', 'catalog'], ['dialogue', 'dialog'], ['analogue', 'analog'],
    ['programme', 'program'], ['gramme', 'gram'], ['kilogramme', 'kilogram'], ['jewellery', 'jewelry'],
    ['travelling', 'traveling'], ['travelled', 'traveled'], ['cancelled', 'canceled'], ['modelling', 'modeling'],
    ['labelled', 'labeled'], ['grey', 'gray'], ['tyre', 'tire'], ['kerb', 'curb'], ['plough', 'plow'],
    ['storey', 'story'], ['aluminium', 'aluminum'], ['cheque', 'check'], ['mould', 'mold'],
    ['smoulder', 'smolder'], ['enrolment', 'enrollment'], ['fulfil', 'fulfill'], ['skilful', 'skillful'],
    ['wilful', 'willful'], ['instalment', 'installment'], ['marvellous', 'marvelous']
  ];
  const SPELLING_VARIANTS = {};
  SPELLING_VARIANT_PAIRS.forEach(([uk, us]) => { SPELLING_VARIANTS[uk] = us; SPELLING_VARIANTS[us] = uk; });
  function spellingAnswers(wordText) {
    const base = normalizeSpelling(wordText);
    const stripped = base.replace(/^to\s+/, '');
    const list = [base, stripped, base.replace(/[\s-]+/g, ''), stripped.replace(/[\s-]+/g, '')];
    [stripped, stripped.replace(/[\s-]+/g, '')].forEach((form) => {
      const variant = SPELLING_VARIANTS[form];
      if (variant) list.push(variant, variant.replace(/[\s-]+/g, ''));
    });
    return Array.from(new Set(list));
  }
  function targetSpellings(wordText) {
    const base = normalizeSpelling(wordText);
    return Array.from(new Set([base, base.replace(/^to\s+/, ''), base.replace(/[\s-]+/g, '')]));
  }
  window.CIJIE_SPELLING = { answersFor: spellingAnswers, targetFor: targetSpellings, pairs: SPELLING_VARIANT_PAIRS };
  function escapeRegExp(value) { return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function issueUrl(title, body) {
    const params = [];
    if (title) params.push('title=' + encodeURIComponent(title));
    if (body) params.push('body=' + encodeURIComponent(body));
    return REPO_URL + '/issues/new' + (params.length ? '?' + params.join('&') : '');
  }
  function wordIssueUrl(w) {
    return issueUrl(
      '[词条纠错] #' + w.id + ' · ' + w.w,
      '词条 ID：' + w.id + '\n单词：' + w.w + '\n\n请描述问题（错误位置原文 → 建议改为）：\n\n'
    );
  }

  function highlightWord(text, word) {
    const raw = String(text || '');
    let re;
    try { re = new RegExp(escapeRegExp(word), 'gi'); } catch (err) { return escapeHtml(raw); }
    let out = '';
    let last = 0;
    let match;
    let safety = 0;
    while ((match = re.exec(raw)) !== null && safety < 20) {
      safety++;
      if (match[0].length === 0) { re.lastIndex++; continue; }
      out += escapeHtml(raw.slice(last, match.index)) + '<mark>' + escapeHtml(match[0]) + '</mark>';
      last = match.index + match[0].length;
    }
    return out + escapeHtml(raw.slice(last));
  }

  function clozeBlankHtml(sentence, word) {
    const raw = String(sentence || '');
    let re;
    try { re = new RegExp(escapeRegExp(word), 'i'); } catch (err) { return escapeHtml(raw); }
    const match = re.exec(raw);
    if (!match) return escapeHtml(raw);
    return escapeHtml(raw.slice(0, match.index)) + '<span class="cloze-gap">____</span>' + escapeHtml(raw.slice(match.index + match[0].length));
  }

  /* ----------------------------- Storage ----------------------------- */

  function defaultProfile() {
    return {
      version: 1,
      xp: 0,
      daily: {},
      progress: {},
      best: { timed: 0, survival: 0 },
      modeStats: {},
      books: {},
      pet: PET.defaultPet(),
      settings: { level: 'cet4', dailyNew: 10, accent: 'uk', sound: true, onlineAudio: true, gentleXp: false }
    };
  }

  function normalizeBooksProgress(rawBooks, catalog) {
    const out = {};
    if (!rawBooks || typeof rawBooks !== 'object' || !Array.isArray(catalog)) return out;
    for (const book of catalog) {
      const saved = rawBooks[book.id];
      if (!saved || typeof saved !== 'object') continue;
      const lineIds = new Set(Array.isArray(book.lines) ? book.lines.map((line) => line.id) : (Array.isArray(book.lineIds) ? book.lineIds : []));
      const lineCount = Array.isArray(book.lines) ? book.lines.length : clampInt(book.lineCount, 0, 100000, lineIds.size);
      const quizCount = Array.isArray(book.quiz) ? book.quiz.length : clampInt(book.quizCount, 0, 1000, 0);
      const completed = Array.isArray(saved.completed)
        ? Array.from(new Set(saved.completed.filter((lineId) => lineIds.has(lineId))))
        : [];
      const row = {
        lastLine: clampInt(saved.lastLine, 0, Math.max(0, lineCount - 1), 0),
        completed: completed,
        quizBest: clampInt(saved.quizBest, 0, quizCount, 0),
        quizPassed: saved.quizPassed === true
      };
      if (row.lastLine > 0 || row.completed.length > 0 || row.quizBest > 0 || row.quizPassed) out[book.id] = row;
    }
    return out;
  }

  function normalizeState(raw, catalog) {
    const out = defaultProfile();
    if (!raw || typeof raw !== 'object') return out;
    out.xp = clampInt(raw.xp, 0, 100000000, 0);
    const rawSettings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    out.settings.level = Object.prototype.hasOwnProperty.call(LEVELS, rawSettings.level) ? rawSettings.level : 'cet4';
    out.settings.dailyNew = NEW_PER_DAY.indexOf(Number(rawSettings.dailyNew)) >= 0 ? Number(rawSettings.dailyNew) : 10;
    out.settings.accent = rawSettings.accent === 'us' ? 'us' : 'uk';
    out.settings.sound = rawSettings.sound === false ? false : true;
    out.settings.onlineAudio = rawSettings.onlineAudio === false ? false : true;
    out.settings.gentleXp = rawSettings.gentleXp === true;

    if (raw.best && typeof raw.best === 'object') {
      out.best.timed = clampInt(raw.best.timed, 0, 100000, 0);
      out.best.survival = clampInt(raw.best.survival, 0, 100000000, 0);
    }

    if (raw.progress && typeof raw.progress === 'object') {
      const keys = Object.keys(raw.progress).slice(0, 8000);
      for (const key of keys) {
        if (!/^\d+$/.test(key)) continue;
        const id = Number(key);
        if (!WORD_BY_ID.has(id)) continue;
        const e = raw.progress[key];
        if (!e || typeof e !== 'object') continue;
        const entry = {
          favorite: e.favorite === true,
          wrong: clampInt(e.wrong, 0, 100000, 0),
          correct: clampInt(e.correct, 0, 100000, 0),
          streak: clampInt(e.streak, 0, 100, 0),
          interval: clampInt(e.interval, 0, 365, 0),
          due: isValidDay(e.due) ? e.due : null,
          seenDay: isValidDay(e.seenDay) ? e.seenDay : null,
          lastDay: isValidDay(e.lastDay) ? e.lastDay : null,
          inWrong: e.inWrong === true,
          lastResult: e.lastResult === 'correct' || e.lastResult === 'wrong' ? e.lastResult : null,
          lastWrongType: typeof e.lastWrongType === 'string' ? e.lastWrongType : null,
          recogCorrect: clampInt(e.recogCorrect, 0, 100000, 0),
          listenCorrect: clampInt(e.listenCorrect, 0, 100000, 0),
          spellCorrect: clampInt(e.spellCorrect, 0, 100000, 0),
          lastAnswer: clampInt(e.lastAnswer, 0, 9000000000000, 0)
        };
        if (entry.favorite || entry.wrong > 0 || entry.correct > 0 || entry.seenDay || entry.inWrong) out.progress[key] = entry;
      }
    }

    if (raw.daily && typeof raw.daily === 'object') {
      const keys = Object.keys(raw.daily).slice(-1500);
      for (const day of keys) {
        if (!isValidDay(day)) continue;
        const d = raw.daily[day];
        if (!d || typeof d !== 'object') continue;
        const row = {
          answered: clampInt(d.answered, 0, 100000, 0),
          correct: clampInt(d.correct, 0, 100000, 0),
          newWords: clampInt(d.newWords, 0, 10000, 0),
          xp: clampInt(d.xp, 0, 10000000, 0)
        };
        if (row.answered > 0 || row.xp > 0 || row.newWords > 0) out.daily[day] = row;
      }
    }

    if (raw.modeStats && typeof raw.modeStats === 'object') {
      for (const mode of ALL_MODES) {
        const m = raw.modeStats[mode];
        if (!m || typeof m !== 'object') continue;
        const row = {
          sessions: clampInt(m.sessions, 0, 1000000, 0),
          answered: clampInt(m.answered, 0, 100000000, 0),
          correct: clampInt(m.correct, 0, 100000000, 0),
          xp: clampInt(m.xp, 0, 100000000, 0)
        };
        if (row.sessions > 0 || row.answered > 0) out.modeStats[mode] = row;
      }
    }
    out.books = normalizeBooksProgress(raw.books, Array.isArray(catalog) ? catalog : (BOOKS.length ? BOOKS : BOOK_INDEX));
    out.pet = PET.normalizePet(raw.pet, Date.now());
    return out;
  }

  let profilePersisted = false;
  function loadState() {
    try {
      const text = window.localStorage.getItem(STORE_KEY);
      if (!text) return defaultProfile();
      profilePersisted = true;
      return normalizeState(JSON.parse(text));
    } catch (err) {
      return defaultProfile();
    }
  }

  let state = loadState();
  let storageWarned = false;

  function saveState() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
      profilePersisted = true;
      return true;
    } catch (err) {
      if (!storageWarned) {
        storageWarned = true;
        showToast('浏览器未能保存学习进度，请检查存储权限或隐私模式', 'info');
      }
      return false;
    }
  }

  function ensureEntry(id) {
    const key = String(id);
    if (!state.progress[key]) {
      state.progress[key] = {
        favorite: false, wrong: 0, correct: 0, streak: 0, interval: 0,
        due: null, seenDay: null, lastDay: null, inWrong: false,
        lastResult: null, lastWrongType: null, recogCorrect: 0, listenCorrect: 0, spellCorrect: 0,
        lastAnswer: 0
      };
    }
    return state.progress[key];
  }

  function ensureDaily(day) {
    if (!state.daily[day]) state.daily[day] = { answered: 0, correct: 0, newWords: 0, xp: 0 };
    return state.daily[day];
  }

  function ensureModeStat(mode) {
    if (!state.modeStats[mode]) state.modeStats[mode] = { sessions: 0, answered: 0, correct: 0, xp: 0 };
    return state.modeStats[mode];
  }

  /* ----------------------------- Domain helpers ----------------------------- */

  function wordById(id) { return WORD_BY_ID.get(Number(id)); }
  function currentLevel() { return state.settings.level; }
  function activeWords() {
    const level = currentLevel();
    if (level === 'cet4') return WORDS.filter((w) => w.l === 4);
    if (level === 'cet6') return WORDS.filter((w) => w.l === 6);
    return WORDS;
  }
  function statusFromEntry(e) {
    if (!e || !e.seenDay) return 'new';
    return e.interval >= 7 ? 'mastered' : 'learning';
  }
  function statusOf(id) { return statusFromEntry(state.progress[String(id)]); }
  function statusLabel(status) {
    return status === 'mastered' ? '已掌握' : status === 'learning' ? '学习中' : '新词';
  }
  function levelLabel(word) { return word.l === 6 ? '六级' : '四级'; }
  const POS_LABELS = {
    n: 'n. 名词', v: 'v. 动词', adj: 'adj. 形容词', adv: 'adv. 副词',
    det: 'det. 限定词', pron: 'pron. 代词', prep: 'prep. 介词', conj: 'conj. 连词',
    num: 'num. 数词', interj: 'interj. 感叹词', int: 'int. 感叹词', aux: 'aux. 助动词', modal: 'modal. 情态动词',
    phr: 'phr. 短语'
  };
  function wordPosCodes(word) {
    return word && Array.isArray(word.pos) ? word.pos.filter((p) => POS_LABELS[p]) : [];
  }
  function wordPosText(word, separator) {
    return wordPosCodes(word).map((p) => POS_LABELS[p]).join(separator || ' · ');
  }
  function wordPosBadgesHtml(word, className) {
    return wordPosCodes(word).map((p) => '<span class="' + (className || 'pos-tag') + '">' + escapeHtml(POS_LABELS[p]) + '</span>').join('');
  }
  function sharesPos(a, b) {
    const ap = wordPosCodes(a);
    const bp = wordPosCodes(b);
    return ap.some((p) => bp.indexOf(p) >= 0);
  }
  function primaryPos(word) {
    const codes = wordPosCodes(word);
    return codes.length ? codes[0] : '';
  }
  function sharesPrimaryPos(a, b) {
    const pa = primaryPos(a);
    return !!pa && pa === primaryPos(b);
  }
  function countsForActive() {
    const counts = { total: 0, new: 0, learning: 0, mastered: 0, favorite: 0, wrong: 0, due: 0 };
    const today = todayStr();
    for (const w of activeWords()) {
      counts.total++;
      const e = state.progress[String(w.id)];
      const st = statusFromEntry(e);
      counts[st]++;
      if (e) {
        if (e.favorite) counts.favorite++;
        if (e.inWrong) counts.wrong++;
        if (e.seenDay && e.due && e.due <= today) counts.due++;
      }
    }
    return counts;
  }

  /* ----------------------------- 大肥鱼成长与照护 ----------------------------- */

  let petBootReport = null;
  let petSceneScriptPromise = null;
  let petUiRefreshTimer = null;

  function masteredWordCount() {
    let n = 0;
    for (const word of WORDS) {
      if (statusFromEntry(state.progress[String(word.id)]) === 'mastered') n++;
    }
    return n;
  }

  function petProgressInfo() {
    return PET.levelProgress(masteredWordCount(), WORDS.length);
  }

  function petTheme() {
    return PET.themeForId(state.pet.theme) || PET.THEMES[0];
  }

  function petMood() {
    return PET.moodInfo(state.pet);
  }

  function petGiftEmojis() {
    return (state.pet.displayGifts || [])
      .map((giftId) => PET.ITEM_BY_ID.get(giftId))
      .filter(Boolean)
      .map((item) => item.emoji)
      .slice(-12);
  }

  function formatPetElapsed(hours) {
    if (hours >= 24) return Math.floor(hours / 24) + ' 天';
    if (hours >= 1) return Math.floor(hours) + ' 小时';
    return Math.max(1, Math.round(hours * 60)) + ' 分钟';
  }

  function tickPet(options) {
    const opts = options || {};
    const now = Date.now();
    const beforeMood = petMood();
    const elapsed = PET.applyElapsed(state.pet, now);
    const progress = petProgressInfo();
    const sync = PET.syncLevel(state.pet, progress.mastered, WORDS.length, now);
    const afterMood = petMood();
    const result = { elapsed, sync, beforeMood, afterMood };
    if (opts.boot) {
      const sLost = Number(elapsed.satietyLost) || 0;
      const hLost = Number(elapsed.hydrationLost) || 0;
      const bLost = Number(elapsed.bondLost) || 0;
      if ((elapsed.hours >= 0.5 && (sLost + hLost + bLost >= 1)) || (beforeMood.id !== afterMood.id && elapsed.hours >= 0.25)) {
        let note = '大肥鱼一直在小屋等你，离开了 ' + formatPetElapsed(elapsed.hours);
        if (sLost >= 0.1) note += '，饱食 −' + PET.round1(sLost);
        if (hLost >= 0.1) note += '，水分 −' + PET.round1(hLost);
        if (bLost >= 0.1) note += '，好感 −' + PET.round1(bLost);
        petBootReport = note + '。现在它' + afterMood.short + '，快哄哄它吧。';
      }
    }
    if (sync.newLevels.length && opts.announce !== false) {
      const reached = sync.newLevels[sync.newLevels.length - 1];
      showToast('大肥鱼长大啦！升到 Lv.' + reached + '，还收到了 ' + sync.coins + ' 金币奖励', 'star', 4800);
    }
    if (opts.persist !== false && profilePersisted) saveState();
    return result;
  }
  function dueIdsActive() {
    const today = todayStr();
    const ids = [];
    for (const w of activeWords()) {
      const e = state.progress[String(w.id)];
      if (e && e.seenDay && e.due && e.due <= today) ids.push(w.id);
    }
    return ids;
  }
  function newDoneToday() {
    const today = todayStr();
    const todayRow = state.daily[today];
    const learned = todayRow ? Math.max(0, todayRow.newWords || 0) : 0;
    return Math.min(state.settings.dailyNew, learned);
  }
  // 积压保护：到期词多时优先清账，避免“旧债没还完又加新债”。
  function learningPacing() {
    const daily = state.settings.dailyNew;
    const rawLeft = Math.max(0, daily - newDoneToday());
    const due = dueIdsActive().length;
    let quota = rawLeft;
    let reason = '';
    if (due >= daily * 4) {
      quota = 0;
      reason = '到期复习已积压，今天先清旧词';
    } else if (due >= daily * 2) {
      quota = Math.floor(rawLeft / 2);
      reason = '到期复习较多，今日新词已自动减半';
    }
    return { daily: daily, rawLeft: rawLeft, quota: quota, due: due, throttled: quota < rawLeft, reason: reason };
  }
  function newRemainingToday() { return learningPacing().quota; }
  function unseenIdsActive() {
    // 只把真正需要学习的实词当作“新词”；the / be / of 等基础功能词不占用每日新词目标。
    const basicWords = new Set(['the','a','an','be','am','is','are','was','were','been','being','it','its','of','to','in','on','at','for','and','or','but','as','by','from','this','that','these','those','he','she','they','we','you','i','his','her','their','our','your','my','me','him','them','us','not','no','yes','do','does','did','have','has','had','will','would','can','could','may','might','must','should','shall','there','here','what','who','which','when','where','why','how','with']);
    const ids = [];
    for (const w of activeWords()) {
      const e = state.progress[String(w.id)];
      if ((!e || !e.seenDay) && !basicWords.has(w.w.toLowerCase())) ids.push(w.id);
    }
    // 词号整体按 CET 核心程度由前到后排列：先推进高频核心段；同段内随机，避免每天顺序雷同。
    const sorted = ids.sort((a, b) => a - b);
    const head = sorted.slice(0, Math.max(30, Math.min(80, sorted.length)));
    return shuffle(head).concat(sorted.slice(head.length));
  }
  function wrongIdsActive() {
    const today = todayStr();
    return activeWords().filter((w) => {
      const e = state.progress[String(w.id)];
      return e && e.inWrong;
    }).sort((a, b) => (state.progress[String(b.id)].lastAnswer || 0) - (state.progress[String(a.id)].lastAnswer || 0)).map((w) => w.id);
  }
  function dailyWord() {
    const list = activeWords().filter((w) => /^[a-zA-Z]+$/.test(w.w) && w.w.length >= 5 && w.w.length <= 12);
    if (!list.length) return WORDS[0] || null;
    let h = 7;
    const seed = todayStr();
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 1000003;
    return list[h % list.length];
  }
  function firstDefinition(def) {
    return String(def || '').split(/[；;]/)[0].trim();
  }

  function streakInfo() {
    const today = todayStr();
    let cursor = state.daily[today] && state.daily[today].answered > 0 ? today : shiftDay(today, -1);
    let current = 0;
    let guard = 0;
    while (state.daily[cursor] && state.daily[cursor].answered > 0 && guard < 5000) {
      current++;
      cursor = shiftDay(cursor, -1);
      guard++;
    }
    const activeDays = Object.keys(state.daily).filter((d) => state.daily[d] && state.daily[d].answered > 0).sort();
    let longest = 0;
    let run = 0;
    let prev = null;
    for (const day of activeDays) {
      if (prev && dayDiff(day, prev) === 1) run++;
      else run = 1;
      if (run > longest) longest = run;
      prev = day;
    }
    return { current, longest, totalDays: activeDays.length, todayDone: !!(state.daily[today] && state.daily[today].answered > 0), activeDays };
  }

  function xpInfo() {
    const progress = petProgressInfo();
    return {
      level: progress.level, inLevel: progress.mastered, need: progress.need,
      percent: progress.percent, name: progress.title, threshold: progress.nextAt, total: progress.total, maxed: progress.maxed
    };
  }

  const XP_RULES = { correct: 4, wrong: -3, newBonus: 2, dueBonus: 2 };

  function signedXp(value) {
    const n = Number(value) || 0;
    return (n > 0 ? '+' : '') + n;
  }

  /* ----------------------------- UI state ----------------------------- */

  const ui = {
    route: 'home',
    library: { query: '', status: 'all', page: 1 },
    reader: { quiz: null },
    pet: { tab: 'shop', filter: 'food' },
    modal: null,
    lastFocus: null,
    lastDay: todayStr()
  };
  let activeSession = null;
  let activeTimer = null;
  let audioCtx = null;
  let speechToken = 0;
  let activeWordAudio = null;
  let bookPlayer = null;
  let bookRaf = null;
  const bookPrefs = { autoplay: true, rate: 1, showZh: true };

  const ROUTES = ['home', 'library', 'audiobooks', 'reader', 'practice', 'mistakes', 'aigirls', 'pet', 'stats', 'session'];
  const NAV_ITEMS = [
    { id: 'home', label: '首页', short: '首页', icon: 'home' },
    { id: 'library', label: '单词词库', short: '词库', icon: 'book' },
    { id: 'audiobooks', label: '有声书', short: '听书', icon: 'audiobook' },
    { id: 'practice', label: '练习场', short: '练词', icon: 'target' },
    { id: 'mistakes', label: '错题本', short: '错题', icon: 'rotate' },
    { id: 'aigirls', label: 'AI 娘馆', short: '娘馆', icon: 'sparkles' },
    { id: 'pet', label: '大肥鱼', short: '鱼屋', icon: 'fish' },
    { id: 'stats', label: '学习数据', short: '数据', icon: 'chart' }
  ];

  function formatNumber(n) { return Number(n || 0).toLocaleString('en-US'); }

  function navIsActive(id) {
    return ui.route === id || (id === 'audiobooks' && ui.route === 'reader');
  }

  function greeting() {
    const h = new Date().getHours();
    if (h < 5) return '夜深了';
    if (h < 11) return '早上好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }

  function parseRoute() {
    const raw = String(location.hash || '').replace(/^#\/?/, '').split('?')[0].split('/')[0];
    return ROUTES.indexOf(raw) >= 0 ? raw : 'home';
  }

  function activeBookId() {
    const parts = String(location.hash || '').replace(/^#\/?/, '').split('?')[0].split('/');
    return parts.length > 1 ? decodeURIComponent(parts[1] || '') : '';
  }

  function navigate(route) {
    if (ROUTES.indexOf(route) < 0 || route === 'session') return;
    if (ui.route === route && !activeSession) { window.scrollTo(0, 0); return; }
    location.hash = '#/' + route;
  }

  function showToast(message, iconName, duration) {
    const root = $('#toastRoot');
    if (!root) return;
    while (root.children.length >= 3) root.removeChild(root.firstElementChild);
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = icon(iconName || 'info', 'icon--sm') + '<span>' + escapeHtml(message) + '</span>';
    root.appendChild(el);
    const ms = duration || 2600;
    window.setTimeout(() => {
      el.classList.add('is-leaving');
      window.setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, ms);
  }

  /* ----------------------------- Chrome ----------------------------- */

  function renderChrome() {
    const counts = countsForActive();
    const level = currentLevel();
    const streak = streakInfo();
    const dayWord = dailyWord();

    const sidebar = $('#sidebar');
    sidebar.innerHTML =
      '<a class="brand" href="#/home" aria-label="词阶 首页">' +
        '<span class="brand-mark">' + LOGO_SVG + '</span>' +
        '<span class="brand-text"><span class="brand-name">词阶</span><span class="brand-sub">CET 4 · 6 VOCAB</span></span>' +
      '</a>' +
      '<div><p class="nav-label">LEARN</p><nav class="side-nav" aria-label="主导航">' +
        NAV_ITEMS.map((item) => (
          '<a class="nav-item' + (navIsActive(item.id) ? ' is-active' : '') + '" href="#/' + item.id + '"' + (navIsActive(item.id) ? ' aria-current="page"' : '') + '>' +
            icon(item.icon) + '<span>' + item.label + '</span>' +
            (item.id === 'mistakes' && counts.wrong > 0 ? '<span class="nav-badge">' + counts.wrong + '</span>' : '') +
            '<span class="nav-dot"></span>' +
          '</a>'
        )).join('') +
      '</nav></div>' +
      '<div class="sidebar-spacer"></div>' +
      (dayWord
        ? '<button type="button" class="sidebar-quote" data-action="open-word" data-id="' + dayWord.id + '" aria-label="查看今日一词 ' + escapeAttr(dayWord.w) + '">' +
            '<span class="quote-label">' + icon('sparkles', 'icon--sm') + ' 今日一词</span>' +
            '<p>' + escapeHtml(dayWord.w) + '</p>' +
            '<span class="tr">' + escapeHtml(firstDefinition(dayWord.d)) + '</span>' +
          '</button>'
        : '') +
      '<div class="sidebar-foot">' + formatNumber(WORDS.length) + ' 个词 · 只做单词<br>进度仅保存在这台设备</div>';

    const topbar = $('#topbar');
    topbar.innerHTML =
      '<a class="topbar-mobile-brand brand" href="#/home" aria-label="词阶 首页">' +
        '<span class="brand-mark">' + LOGO_SVG + '</span><span class="brand-name">词阶</span>' +
      '</a>' +
      '<div class="level-switch" role="group" aria-label="学习范围">' +
        '<span class="level-label">学习范围</span>' +
        '<div class="level-chips">' +
          Object.keys(LEVELS).map((key) => (
            '<button type="button" class="level-chip' + (level === key ? ' is-active' : '') + '" data-action="set-level" data-level="' + key + '" aria-pressed="' + (level === key ? 'true' : 'false') + '">' + LEVELS[key].label + '</button>'
          )).join('') +
        '</div>' +
      '</div>' +
      '<div class="topbar-right">' +
        '<span class="streak-pill' + (streak.current > 0 ? ' is-hot' : '') + '" title="连续学习天数">' + icon('flame') + '<span>' + streak.current + '<small> 天连续</small></span></span>' +
        '<button type="button" class="icon-btn" data-action="open-settings" aria-label="打开设置" title="设置">' + icon('settings') + '</button>' +
      '</div>';

    const bottom = $('#bottomNav');
    bottom.innerHTML = NAV_ITEMS.map((item) => (
      '<a class="bottom-item' + (navIsActive(item.id) ? ' is-active' : '') + '" href="#/' + item.id + '"' + (navIsActive(item.id) ? ' aria-current="page"' : '') + '>' +
        icon(item.icon) + '<span>' + item.short + '</span>' +
        (item.id === 'mistakes' && counts.wrong > 0 ? '<span class="bottom-badge">' + (counts.wrong > 99 ? '99+' : counts.wrong) + '</span>' : '') +
      '</a>'
    )).join('');
  }

  /* ----------------------------- Home ----------------------------- */

  function modeCardHtml(modeId, counts) {
    const meta = MODE_META[modeId];
    if (!meta) return '';
    const c = counts || countsForActive();
    let parts = meta.meta.slice();
    let best = '';
    if (modeId === 'timed') {
      if (state.best.timed > 0) best = '<span class="best">最高 ' + state.best.timed + ' 题</span>';
    } else if (modeId === 'survival') {
      if (state.best.survival > 0) best = '<span class="best">最高 ' + state.best.survival + ' 分</span>';
    } else if (modeId === 'wrongs') {
      parts = c.wrong > 0 ? ['错题本 ' + c.wrong + ' 词', '答对移出'] : ['错题本', '暂无错题'];
      if (c.wrong > 0) best = '<span class="best">待清 ' + c.wrong + '</span>';
    }
    const desc = modeId === 'wrongs' && c.wrong === 0 ? '错题本现在是空的，先去练习场闯几关，答错的词会自动收进来' : meta.desc;
    return (
      '<button type="button" class="mode-card mode-card--' + meta.tint + (modeId === 'wrongs' ? ' mode-card--dark' : '') + '" data-action="start-session" data-mode="' + modeId + '" aria-label="' + escapeAttr(meta.label + '：' + desc) + '">' +
        '<span class="mode-icon">' + icon(meta.icon) + '</span>' +
        '<span class="mode-arrow">' + icon('arrowUpRight') + '</span>' +
        '<span class="mode-title">' + meta.label + '</span>' +
        '<span class="mode-desc">' + escapeHtml(desc) + '</span>' +
        '<span class="mode-meta">' +
          (parts[0] ? '<span>' + escapeHtml(parts[0]) + '</span>' : '') +
          (parts[1] ? '<span class="sep optional"></span><span class="optional">' + escapeHtml(parts[1]) + '</span>' : '') +
          best +
        '</span>' +
      '</button>'
    );
  }

  function homePageHtml() {
    const counts = countsForActive();
    const level = currentLevel();
    const dailyNew = state.settings.dailyNew;
    const newDone = newDoneToday();
    const pacing = learningPacing();
    const remaining = pacing.quota;
    const newTake = Math.min(remaining, counts.new);
    const due = counts.due;
    const dueTake = Math.min(due, MAX_REVIEW);
    const ringC = 2 * Math.PI * 48;
    const pct = Math.min(1, dailyNew > 0 ? newDone / dailyNew : 0);
    const offset = ringC * (1 - pct);

    let desc;
    if (pacing.throttled) {
      desc = pacing.reason + '（待复习 ' + due + ' 个，今日基础额度 ' + dailyNew + ' 个）。先把旧词清一清，新词会学得更牢。';
    } else if (due > 0) {
      desc = '有 ' + due + ' 个词到了复习时间。先花两分钟巩固，再认识 ' + newTake + ' 个新词，记忆会更牢。';
    } else if (newTake > 0) {
      desc = '今日还有 ' + newTake + ' 个新词等你认识。看、听、拼、用，一组题就把它们记下来。';
    } else if (counts.new === 0) {
      desc = '这个范围的新词已经全部见过。接下来交给复习和巩固，或者换个级别继续积累。';
    } else {
      desc = '今天的复习与新词都已清零。想多练一会儿，就从下面的练习场里挑一个。';
    }

    let primary;
    let ghost = '';
    if (due > 0) {
      primary = '<button type="button" class="hero-btn hero-btn--lime" data-action="start-session" data-mode="review">' + icon('rotate', 'icon--sm') + '复习 ' + dueTake + ' 个到期词</button>';
      if (newTake > 0) ghost = '<button type="button" class="hero-btn hero-btn--ghost" data-action="start-session" data-mode="new">' + icon('sparkles', 'icon--sm') + '学 ' + newTake + ' 个新词</button>';
    } else if (newTake > 0) {
      primary = '<button type="button" class="hero-btn hero-btn--lime" data-action="start-session" data-mode="new">' + icon('sparkles', 'icon--sm') + '学习 ' + newTake + ' 个新词</button>';
      ghost = '<button type="button" class="hero-btn hero-btn--ghost" data-action="start-session" data-mode="choice-en">' + icon('target', 'icon--sm') + '自由练一组</button>';
    } else {
      primary = '<button type="button" class="hero-btn hero-btn--lime" data-action="start-session" data-mode="choice-en">' + icon('target', 'icon--sm') + '自由练一组</button>';
      ghost = '<button type="button" class="hero-btn hero-btn--ghost" data-action="navigate" data-route="library">' + icon('book', 'icon--sm') + '逛逛词库</button>';
    }

    const hero =
      '<section class="hero" aria-labelledby="heroTitle">' +
        '<div class="hero-orbit"><i></i></div>' +
        '<div class="hero-copy">' +
          '<span class="hero-kicker"><span class="dot"></span>' + greeting() + ' · ' + LEVELS[level].full + '词库</span>' +
          '<h1 id="heroTitle">今天，再拿下一组<span class="hl">好词</span>。</h1>' +
          '<p class="hero-desc">' + desc + '</p>' +
          (pacing.throttled ? '<p class="pacing-note">' + icon('info', 'icon--sm') + ' ' + escapeHtml(pacing.reason) + '</p>' : '') +
          '<div class="hero-actions">' + primary + ghost + '</div>' +
          '<div class="hero-note"><span>' + icon('check') + '每日新词 ' + dailyNew + ' 个</span><span>' + icon('clock') + '到期自动复习</span><span>' + icon('shield') + '进度只存本机</span></div>' +
        '</div>' +
        '<div class="hero-side">' +
          '<div class="hero-card">' +
            '<div class="hero-card-head"><span>今日新词</span>' +
              (due > 0 ? '<span class="pill is-due">' + due + ' 词待复习</span>' : '<span class="pill pill--glass">复习已清空</span>') +
            '</div>' +
            '<div class="hero-card-body">' +
              '<div class="progress-ring" role="img" aria-label="今日新词 ' + newDone + ' / ' + dailyNew + '">' +
                '<svg viewBox="0 0 120 120" aria-hidden="true">' +
                  '<circle class="track" cx="60" cy="60" r="48" fill="none" stroke-width="8"></circle>' +
                  '<circle class="bar" cx="60" cy="60" r="48" fill="none" stroke-width="8" stroke-dasharray="' + ringC.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '"></circle>' +
                '</svg>' +
                '<div class="ring-center"><strong>' + newDone + '<small>/' + dailyNew + '</small></strong><span>今日新词</span></div>' +
              '</div>' +
              '<div class="hero-stats">' +
                '<div class="hero-mini is-due"><span>待复习</span><strong>' + due + '<small>词</small></strong></div>' +
                '<div class="hero-mini is-xp"><span>累计经验</span><strong>' + state.xp + '<small>XP</small></strong></div>' +
              '</div>' +
            '</div>' +
            '<div class="hero-card-foot"><span>当前范围 · ' + LEVELS[level].full + '</span><strong>' + counts.mastered + ' 词已掌握</strong></div>' +
          '</div>' +
        '</div>' +
      '</section>';

    const modes =
      '<section class="section" aria-labelledby="modesTitle">' +
        '<div class="section-head"><div><h2 id="modesTitle">今天想怎么练？</h2><p>按心情挑一个。每组 10 题左右，几分钟就能完成。</p></div>' +
          '<a class="section-link" href="#/practice">全部玩法 ' + icon('arrowRight') + '</a></div>' +
        '<div class="mode-grid">' + PRACTICE_IDS.map((id) => modeCardHtml(id, counts)).join('') + '</div>' +
      '</section>';

    const levelBooks = BOOK_INDEX.filter((book) => level === 'all' || book.level === level);
    const booksPromo = levelBooks.length
      ? '<section class="home-books" aria-labelledby="homeBooksTitle">' +
          '<div class="home-books-copy">' +
            '<span class="home-books-kicker">' + icon('headphones', 'icon--sm') + ' LIBRARY · 有声图书馆</span>' +
            '<h2 id="homeBooksTitle">戴上耳机，把单词<span>听成</span>一个故事。</h2>' +
            '<p>从契诃夫的经典短篇，到原创多角色短剧。旁白和角色把英文读给你听，一句原文、一句译文；听完再做语境验收，看看这些四六级词放回故事里你还认不认识。</p>' +
            '<div class="home-books-foot"><a class="home-books-cta" href="#/audiobooks">打开有声书架' + icon('arrowRight', 'icon--sm') + '</a><span>' + levelBooks.length + ' 本有声图书 · 经典全文 + 原创短剧</span></div>' +
          '</div>' +
          '<div class="home-books-art" aria-hidden="true">' +
            levelBooks.slice(0, 3).map(function (book) {
              return '<div class="hb-cover ab-theme--' + book.theme + '"><span class="hb-cover-level">CET-' + bookWordLevel(book) + '</span>' + bookCoverArt(book.motif) + '<strong>' + escapeHtml(book.zhTitle) + '</strong><small lang="en">' + escapeHtml(book.title) + '</small></div>';
            }).join('') +
            '<span class="hb-sound"><i></i><i></i><i></i><i></i><i></i></span>' +
          '</div>' +
        '</section>'
      : '';

    const foot =
      '<div class="foot-strip">' +
        '<div class="facts">' +
          '<span><i></i><b>' + formatNumber(WORDS.length) + '</b> 个四六级词</span>' +
          '<span><i></i>四级 <b>' + formatNumber(LEVEL_TOTALS.cet4) + '</b> · 六级 <b>' + formatNumber(LEVEL_TOTALS.cet6) + '</b></span>' +
          '<span><i></i>当前范围 <b>' + formatNumber(counts.total) + '</b> 词</span>' +
        '</div>' +
        '<a href="#/stats">词库来源与许可 ' + icon('arrowUpRight', 'icon--sm') + '</a>' +
      '</div>';

    // 先给学习内容让路：大肥鱼搬到练习和听书入口之后，不再抢占首屏。
    return '<div class="page">' + hero + modes + booksPromo + '<div class="home-pet-zone">' + homePetCardHtml() + '</div>' + foot + '</div>';
  }

  /* ----------------------------- 大肥鱼的小屋 ----------------------------- */

  function petThemeVars(theme) {
    const t = theme || petTheme();
    return '--pet-a:' + t.bgA + ';--pet-b:' + t.bgB + ';--pet-accent:' + t.accent + ';--pet-scene-bg:' + t.sceneBg + ';';
  }

  function petMoodEmoji(id) {
    return ({ hungry: '🍚', thirsty: '💧', lonely: '🫧', bored: '✨', happy: '🐟' })[id] || '🐟';
  }

  function petHomeAnimSrc() {
    const id = petMood().id;
    return 'assets/pet/home-' + (id === 'happy' || id === 'hungry' || id === 'thirsty' || id === 'lonely' || id === 'bored' ? id : 'happy') + '.webp';
  }

  function petStageInnerHtml(forHome) {
    if (forHome) {
      return '<img class="pet-poster pet-poster--home" src="' + petHomeAnimSrc() + '" alt="" draggable="false" decoding="async">';
    }
    return '<img class="pet-poster" src="assets/pet/poster.png" alt="" draggable="false" decoding="async">' +
      '<div class="pet-scene-loading" aria-hidden="true"><i></i><span>大肥鱼正在从小屋探出头来…</span></div>';
  }

  function petMoodSummaryHtml() {
    const mood = petMood();
    return '<span class="pet-mood-emoji" aria-hidden="true">' + petMoodEmoji(mood.id) + '</span>' +
      '<div><strong>' + escapeHtml(mood.label) + '</strong><p>' + escapeHtml(mood.message) + '</p></div>';
  }

  function petMetersHtml() {
    const p = state.pet;
    const rows = [
      { key: 'satiety', label: '饱食', value: p.satiety, tint: 'orange' },
      { key: 'hydration', label: '水分', value: p.hydration, tint: 'blue' },
      { key: 'bond', label: '好感', value: p.bond, tint: 'pink' }
    ];
    return '<div class="pet-meters" aria-label="大肥鱼当前状态">' + rows.map(function (row) {
      const value = Math.round(Number(row.value) || 0);
      const low = row.key === 'bond' ? value < 30 : value < 25;
      return '<div class="pet-meter pet-meter--' + row.tint + (low ? ' is-low' : '') + '">' +
        '<div class="pet-meter-head"><span>' + row.label + '</span><b>' + value + '<small>/100</small></b></div>' +
        '<div class="pet-meter-track"><i style="width:' + Math.max(0, Math.min(100, value)) + '%"></i></div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function petQuickItems(compact) {
    const owned = PET.ITEMS.filter((item) => (Number(state.pet.inventory[item.id]) || 0) > 0);
    if (compact) {
      const picks = [];
      const food = owned.find((item) => item.id === 'rice') || owned.find((item) => item.category === 'food');
      const drink = owned.find((item) => item.id === 'water') || owned.find((item) => item.category === 'drink');
      if (food) picks.push(food);
      if (drink) picks.push(drink);
      return picks;
    }
    const priority = ['rice', 'onigiri', 'egg', 'water', 'milk', 'seashell', 'ball'];
    return owned.slice().sort(function (a, b) {
      const ai = priority.indexOf(a.id);
      const bi = priority.indexOf(b.id);
      return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
    }).slice(0, 8);
  }

  function petCareActionsHtml(compact) {
    const items = petQuickItems(compact);
    let html = items.map(function (item) {
      const qty = Math.floor(Number(state.pet.inventory[item.id]) || 0);
      return '<button type="button" class="pet-quick-btn" data-action="pet-use" data-item="' + item.id + '" title="' + escapeAttr(item.name) + '">' +
        '<span aria-hidden="true">' + item.emoji + '</span> ' + escapeHtml(item.name) + ' <small>×' + qty + '</small></button>';
    }).join('');
    if (!items.length) {
      html += '<button type="button" class="pet-quick-btn pet-quick-btn--shop" data-action="pet-tab" data-tab="shop">🛍️ 去小卖部补给</button>';
    } else if (compact) {
      html += '<button type="button" class="pet-quick-btn" data-action="pet-tab" data-tab="shop">🛍️ 补货</button>';
    }
    const now = Date.now();
    const petWait = Math.max(0, Math.ceil((15000 - (now - (Number(state.pet.lastPetAt) || 0))) / 1000));
    const playWait = Math.max(0, Math.ceil((45000 - (now - (Number(state.pet.lastPlayAt) || 0))) / 1000));
    html += '<button type="button" class="pet-quick-btn pet-quick-btn--touch" data-action="pet-pet"' + (petWait > 0 ? ' disabled' : '') + '>' +
      '<span aria-hidden="true">🤚</span> ' + (petWait > 0 ? '摸摸 ' + petWait + 's' : '摸摸它') + '</button>';
    html += '<button type="button" class="pet-quick-btn pet-quick-btn--play" data-action="pet-play"' + (playWait > 0 ? ' disabled' : '') + '>' +
      '<span aria-hidden="true">🎾</span> ' + (playWait > 0 ? '玩一会儿 ' + playWait + 's' : '陪它玩') + '</button>';
    return '<div class="pet-quick-actions' + (compact ? ' pet-quick-actions--compact' : '') + '">' + html + '</div>';
  }

  function petItemEffectText(item) {
    const parts = [];
    if (item.satiety) parts.push('饱食 +' + item.satiety);
    if (item.hydration) parts.push('水分 +' + item.hydration);
    if (item.bond) parts.push('好感 +' + item.bond);
    return parts.join(' · ');
  }

  function petShopHtml() {
    const p = petProgressInfo();
    const filter = ui.pet.filter || 'food';
    const cats = [['food', '主食'], ['drink', '饮品'], ['gift', '礼物'], ['all', '全部']];
    const items = PET.ITEMS.filter((item) => filter === 'all' || item.category === filter);
    const cards = items.map(function (item) {
      const unlocked = p.level >= item.unlockLevel;
      const qty = Math.floor(Number(state.pet.inventory[item.id]) || 0);
      const canBuy = unlocked && state.pet.coins >= item.price;
      const button = !unlocked
        ? '<button type="button" class="pet-btn pet-btn--buy" disabled>' + icon('lock', 'icon--sm') + ' Lv.' + item.unlockLevel + ' 解锁</button>'
        : '<button type="button" class="pet-btn pet-btn--buy" data-action="pet-buy" data-item="' + item.id + '"' + (canBuy ? '' : ' disabled') + '>' +
            (canBuy ? '买下' : '金币不足') + '</button>';
      return '<article class="pet-item' + (unlocked ? '' : ' is-locked') + (item.favorite ? ' is-favorite' : '') + '">' +
        '<div class="pet-item-main">' +
          '<span class="pet-item-emoji" aria-hidden="true">' + item.emoji + '</span>' +
          '<div class="pet-item-name"><h4>' + escapeHtml(item.name) + (item.favorite ? '<span class="pet-fav-tag">最爱</span>' : '') + '</h4>' +
            '<small>' + escapeHtml(PET.CATEGORY_LABELS[item.category] || item.category) + ' · 库存 ' + qty + '</small></div>' +
          '<span class="pet-item-price">' + icon('coin', 'icon--sm') + item.price + '</span>' +
        '</div>' +
        '<p class="pet-item-desc">' + escapeHtml(item.desc) + '</p>' +
        '<div class="pet-item-foot"><span>' + escapeHtml(petItemEffectText(item)) + '</span>' + button + '</div>' +
      '</article>';
    }).join('');
    return '<div class="pet-shop-head"><div><h3>填满大肥鱼的小饭桌</h3><p>主食、饮品和礼物会随着等级解锁；金币来自每一次升级。</p></div>' +
      '<div class="pet-filter" role="group" aria-label="商品分类">' +
        cats.map(([id, label]) => '<button type="button" class="pet-filter-btn' + (filter === id ? ' is-active' : '') + '" data-action="pet-filter" data-filter="' + id + '" aria-pressed="' + (filter === id ? 'true' : 'false') + '">' + label + '</button>').join('') +
      '</div></div>' +
      '<div class="pet-item-grid">' + cards + '</div>';
  }

  function petBackpackHtml() {
    const owned = PET.ITEMS.filter((item) => (Number(state.pet.inventory[item.id]) || 0) > 0);
    if (!owned.length) {
      return '<div class="pet-empty"><span aria-hidden="true">🥣</span><h3>背包空空的</h3><p>小卖部里有热腾腾的大白饭，也有清泉水和小礼物。</p>' +
        '<button type="button" class="pet-btn pet-btn--primary" data-action="pet-tab" data-tab="shop">去小卖部逛逛</button></div>';
    }
    return '<div class="pet-shop-head"><div><h3>照顾大肥鱼的小仓库</h3><p>喂食会补充饱食或水分，送礼会增加好感；每件物品都会用掉一份库存。</p></div></div>' +
      '<div class="pet-item-grid">' + owned.map(function (item) {
        const qty = Math.floor(Number(state.pet.inventory[item.id]) || 0);
        return '<article class="pet-item' + (item.favorite ? ' is-favorite' : '') + '">' +
          '<div class="pet-item-main"><span class="pet-item-emoji" aria-hidden="true">' + item.emoji + '</span>' +
            '<div class="pet-item-name"><h4>' + escapeHtml(item.name) + (item.favorite ? '<span class="pet-fav-tag">最爱</span>' : '') + '</h4>' +
              '<small>' + escapeHtml(PET.CATEGORY_LABELS[item.category] || item.category) + ' · 库存 ' + qty + '</small></div></div>' +
          '<p class="pet-item-desc">' + escapeHtml(item.desc) + '</p>' +
          '<div class="pet-item-foot"><span>' + escapeHtml(petItemEffectText(item)) + '</span>' +
            '<button type="button" class="pet-btn pet-btn--use" data-action="pet-use" data-item="' + item.id + '">' + (item.category === 'gift' ? '送给它' : item.category === 'drink' ? '喂水' : '喂食') + '</button></div>' +
        '</article>';
      }).join('') + '</div>';
  }

  function petThemesHtml() {
    const p = petProgressInfo();
    return '<div class="pet-shop-head"><div><h3>给小屋换一种心情</h3><p>每次升级都会解锁新的房间主题。主题会影响小屋的光线、背景和摆放氛围。</p></div>' +
      '<span class="pet-unlocked-count">已解锁 ' + PET.THEMES.filter((t) => p.level >= t.unlockLevel).length + ' / ' + PET.THEMES.length + '</span></div>' +
      '<div class="pet-theme-grid">' + PET.THEMES.map(function (theme) {
        const unlocked = p.level >= theme.unlockLevel;
        const current = state.pet.theme === theme.id;
        return '<article class="pet-theme' + (current ? ' is-current' : '') + (unlocked ? '' : ' is-locked') + '" style="--sw-a:' + theme.bgA + ';--sw-b:' + theme.bgB + ';--sw-accent:' + theme.accent + '">' +
          '<div class="pet-theme-swatch"><i></i><i></i><i></i><span aria-hidden="true">' + (unlocked ? '🏡' : '🔒') + '</span></div>' +
          '<div class="pet-theme-info"><h4>' + escapeHtml(theme.name) + '</h4><small>' + (unlocked ? (current ? '正在使用' : '已解锁') : 'Lv.' + theme.unlockLevel + ' 解锁') + '</small></div>' +
          (unlocked
            ? '<button type="button" class="pet-btn pet-btn--theme" data-action="pet-theme" data-theme="' + theme.id + '"' + (current ? ' disabled' : '') + '>' + (current ? '使用中' : '换上这个主题') + '</button>'
            : '<button type="button" class="pet-btn pet-btn--theme" disabled>未解锁</button>') +
        '</article>';
      }).join('') + '</div>';
  }

  function petPanelHtml() {
    const tabs = [['shop', '🛍️ 小卖部'], ['backpack', '🎒 背包'], ['themes', '🏡 房间主题']];
    const tab = ['shop', 'backpack', 'themes'].indexOf(ui.pet.tab) >= 0 ? ui.pet.tab : 'shop';
    const body = tab === 'backpack' ? petBackpackHtml() : tab === 'themes' ? petThemesHtml() : petShopHtml();
    return '<div class="pet-tabs" role="tablist" aria-label="大肥鱼的小屋功能">' + tabs.map(function (entry) {
      const active = tab === entry[0];
      return '<button type="button" role="tab" class="pet-tab' + (active ? ' is-active' : '') + '" data-action="pet-tab" data-tab="' + entry[0] + '" aria-selected="' + (active ? 'true' : 'false') + '">' + entry[1] + '</button>';
    }).join('') + '</div>' + '<div class="pet-panel-body" role="tabpanel">' + body + '</div>';
  }

  function petGrowthHtml() {
    const p = petProgressInfo();
    const percent = Math.max(0, Math.min(100, Math.round(p.percent)));
    const next = p.maxed
      ? '已经达到 Lv.60 · 词阶宗师，大肥鱼以你为傲。'
      : '距离 Lv.' + (p.level + 1) + ' 还需要 ' + p.need + ' 个已掌握单词。';
    const upcomingItems = PET.ITEMS.filter((item) => item.unlockLevel > p.level).sort((a, b) => a.unlockLevel - b.unlockLevel);
    const upcomingThemes = PET.THEMES.filter((theme) => theme.unlockLevel > p.level).sort((a, b) => a.unlockLevel - b.unlockLevel);
    const unlockLevels = [];
    upcomingItems.concat(upcomingThemes).forEach(function (entry) {
      if (unlockLevels.indexOf(entry.unlockLevel) < 0) unlockLevels.push(entry.unlockLevel);
    });
    unlockLevels.sort((a, b) => a - b);
    const previewLevel = unlockLevels[0];
    const preview = previewLevel
      ? '<div class="pet-unlock-preview"><span>下个奖励档 · Lv.' + previewLevel + '</span><div>' +
          upcomingItems.filter((item) => item.unlockLevel === previewLevel).slice(0, 3).map((item) => '<span class="pet-unlock-chip">' + item.emoji + ' ' + escapeHtml(item.name) + '</span>').join('') +
          upcomingThemes.filter((theme) => theme.unlockLevel === previewLevel).slice(0, 2).map((theme) => '<span class="pet-unlock-chip">🏡 ' + escapeHtml(theme.name) + '</span>').join('') +
        '</div></div>'
      : '';
    return '<div class="pet-growth-head"><div><span class="pet-growth-kicker">' + icon('fish', 'icon--sm') + ' 词阶成长</span>' +
      '<h2>Lv.' + p.level + ' <small>' + escapeHtml(p.title) + '</small></h2></div>' +
      '<div class="pet-growth-count"><strong>' + formatNumber(p.mastered) + '</strong><span>/ ' + formatNumber(p.total) + ' 个词已掌握</span></div></div>' +
      '<div class="pet-growth-bar" role="progressbar" aria-label="大肥鱼等级进度" aria-valuemin="0" aria-valuemax="' + p.total + '" aria-valuenow="' + p.mastered + '">' +
        '<i style="width:' + percent + '%"></i></div>' +
      '<div class="pet-growth-foot"><span>' + escapeHtml(next) + '</span><span>' + (p.maxed ? '最高等级' : percent + '%') + '</span></div>' +
      preview +
      '<p class="pet-growth-note">等级由<b>全词库已掌握词数</b>决定，范围为四级与六级所有单词的总掌握量；答题经验只作为练习积分，不再限制最高等级。</p>';
  }

  function petStatusPanelHtml() {
    return (petBootReport ? '<p class="pet-welcome-note">' + escapeHtml(petBootReport) + '</p>' : '') +
      petMetersHtml() +
      '<p class="pet-care-tip">' + icon('info', 'icon--sm') + ' 离线时饱食、水分会慢慢下降；长期低于 15 还会悄悄扣好感。喂点东西、陪它玩一会儿，它会开心的。</p>' +
      petCareActionsHtml(false);
  }

  function homePetCardHtml() {
    const theme = petTheme();
    const p = petProgressInfo();
    const mood = petMood();
    return '<section class="home-pet" id="homePet" style="' + petThemeVars(theme) + '" aria-labelledby="homePetTitle">' +
      '<div class="home-pet-copy">' +
        '<span class="home-pet-kicker">' + icon('fish', 'icon--sm') + ' DAFEIYU · 大肥鱼的日常</span>' +
        '<h2 id="homePetTitle">今天，大肥鱼也在小屋里等你。</h2>' +
        '<div class="home-pet-mood" id="homePetMood">' + petMoodSummaryHtml() + '</div>' +
        '<div class="home-pet-meters" id="homePetMeters">' + petMetersHtml() + '</div>' +
        '<div class="home-pet-actions" id="homePetActions">' + petCareActionsHtml(true) +
          '<a class="pet-enter-link" href="#/pet">进大肥鱼的小屋 ' + icon('arrowRight', 'icon--sm') + '</a></div>' +
        (petBootReport ? '<p class="pet-welcome-note">' + escapeHtml(petBootReport) + '</p>' : '') +
      '</div>' +
      '<div class="home-pet-room">' +
        '<div id="homePetStage" class="pet-stage pet-stage--home" role="img" aria-label="' + escapeAttr('大肥鱼在小屋里，当前状态：' + mood.label) + '">' + petStageInnerHtml(true) + '</div>' +
        '<span class="pet-room-tag" id="homePetMoodPill"><span aria-hidden="true">' + petMoodEmoji(mood.id) + '</span> ' + escapeHtml(mood.label) + ' · Lv.' + p.level + '</span>' +
      '</div>' +
    '</section>';
  }

  function petPageHtml() {
    const theme = petTheme();
    const p = petProgressInfo();
    const mood = petMood();
    return '<div class="page pet-page" id="petPage" data-theme="' + theme.id + '" style="' + petThemeVars(theme) + '">' +
      '<div class="page-head pet-head"><div><p class="eyebrow">DAFEIYU\'S COTTAGE</p><h1 class="page-title">大肥鱼的小屋</h1>' +
        '<p class="page-sub">每学会一个单词，大肥鱼就长大一点。登录时先看看它饿不饿、渴不渴，再来小屋里陪它玩一会儿。</p></div>' +
        '<div class="pet-head-badges"><span class="pet-level-chip">' + icon('star', 'icon--sm') + ' Lv.' + p.level + ' · ' + escapeHtml(p.title) + '</span>' +
        '<span class="pet-coin-chip">' + icon('coin', 'icon--sm') + '<b>' + formatNumber(state.pet.coins) + '</b> 金币</span></div></div>' +
      '<section class="pet-room-card" aria-label="大肥鱼的小屋与照护">' +
        '<div class="pet-room-view">' +
          '<div id="petStage" class="pet-stage pet-stage--room" role="img" aria-label="' + escapeAttr('大肥鱼在小屋里，当前状态：' + mood.label) + '">' + petStageInnerHtml() + '</div>' +
          '<div class="pet-room-overlay"><span class="pet-mood-pill" id="petMoodPill"><span aria-hidden="true">' + petMoodEmoji(mood.id) + '</span> ' + escapeHtml(mood.label) + '</span>' +
          '<span class="pet-room-hint">拖动旋转 · 滚轮缩放</span></div>' +
        '</div>' +
        '<aside class="pet-care-card"><span class="pet-card-kicker">TODAY\'S CARE</span><h2>今天也要好好照顾它</h2>' +
          '<div id="petStatusPanel" class="pet-status-panel">' + petStatusPanelHtml() + '</div>' +
        '</aside>' +
      '</section>' +
      '<section class="pet-growth-card" id="petGrowthCard">' + petGrowthHtml() + '</section>' +
      '<section class="pet-panel" id="petPanel" aria-label="小卖部、背包与房间主题">' + petPanelHtml() + '</section>' +
      '<p class="pet-footnote">成长、金币、物品与主题都保存在这台设备。3D 模型来自 <a href="https://github.com/PekolandBBQ/Deepseek-Dafeiyu-Chibi-3D-Model" target="_blank" rel="noopener">Deepseek-Dafeiyu-Chibi-3D-Model</a>，模型许可见项目 NOTICE。</p>' +
    '</div>';
  }

  function loadPetSceneScript() {
    if (window.CIJIE_PET_STAGE) return Promise.resolve();
    if (petSceneScriptPromise) return petSceneScriptPromise;
    petSceneScriptPromise = new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      script.src = 'assets/pet-scene.bundle.js?v=' + SITE_VERSION;
      script.async = true;
      script.onload = function () {
        if (window.CIJIE_PET_STAGE) resolve();
        else { petSceneScriptPromise = null; reject(new Error('3D 场景桥接未就绪')); }
      };
      script.onerror = function () { petSceneScriptPromise = null; reject(new Error('3D 场景脚本加载失败')); };
      document.head.appendChild(script);
    });
    return petSceneScriptPromise;
  }

  function releasePetScene() {
    if (window.CIJIE_PET_STAGE && typeof window.CIJIE_PET_STAGE.release === 'function') {
      try { window.CIJIE_PET_STAGE.release(); } catch (err) { /* ignore scene disposal errors */ }
    }
    $$('.pet-stage', $('#main')).forEach(function (stage) {
      if (stage.__petView) stage.__petView = null;
    });
  }

  function mountPetScene(stage, compact) {
    if (!stage) return;
    if (location.protocol === 'file:') {
      stage.classList.add('is-fallback');
      return;
    }
    const token = {};
    stage.__petToken = token;
    const options = { compact: !!compact, mood: petMood().id, theme: state.pet.theme, gifts: petGiftEmojis() };
    loadPetSceneScript().then(function () {
      if (stage.__petToken !== token || !stage.isConnected) return null;
      return window.CIJIE_PET_STAGE.mount(stage, options);
    }).then(function (view) {
      if (view && stage.__petToken === token) stage.__petView = view;
    }).catch(function () {
      stage.classList.add('is-fallback');
      stage.__petToken = null;
    });
  }

  function petStageView(selector) {
    const stage = $(selector);
    return stage && stage.__petView ? stage.__petView : null;
  }

  function refreshPetUi(options) {
    const opts = options || {};
    const theme = petTheme();
    const page = $('#petPage');
    if (page) {
      page.setAttribute('style', petThemeVars(theme));
      page.setAttribute('data-theme', theme.id);
      if (opts.themeChanged) {
        const view = petStageView('#petStage');
        if (view) view.setTheme(theme);
      }
      const pill = $('#petMoodPill');
      if (pill) {
        const mood = petMood();
        pill.innerHTML = '<span aria-hidden="true">' + petMoodEmoji(mood.id) + '</span> ' + escapeHtml(mood.label);
      }
      const badge = $('.pet-head-badges', page);
      if (badge) {
        const p = petProgressInfo();
        badge.innerHTML = '<span class="pet-level-chip">' + icon('star', 'icon--sm') + ' Lv.' + p.level + ' · ' + escapeHtml(p.title) + '</span>' +
          '<span class="pet-coin-chip">' + icon('coin', 'icon--sm') + '<b>' + formatNumber(state.pet.coins) + '</b> 金币</span>';
      }
      const status = $('#petStatusPanel');
      if (status) status.innerHTML = petStatusPanelHtml();
      const growth = $('#petGrowthCard');
      if (growth) growth.innerHTML = petGrowthHtml();
      if (opts.panel !== false) {
        const panel = $('#petPanel');
        if (panel) panel.innerHTML = petPanelHtml();
      }
      const view = petStageView('#petStage');
      if (view) {
        view.setGifts(petGiftEmojis());
        if (!opts.themeChanged) view.mood = petMood().id;
        if (opts.reaction) view.playReaction(opts.reaction);
        else if (opts.themeChanged) view.playReaction('look');
      }
    }
    const home = $('#homePet');
    if (home) {
      home.setAttribute('style', petThemeVars(theme));
      const moodBox = $('#homePetMood');
      if (moodBox) moodBox.innerHTML = petMoodSummaryHtml();
      const meters = $('#homePetMeters');
      if (meters) meters.innerHTML = petMetersHtml();
      const actions = $('#homePetActions');
      if (actions) actions.innerHTML = petCareActionsHtml(true) + '<a class="pet-enter-link" href="#/pet">进大肥鱼的小屋 ' + icon('arrowRight', 'icon--sm') + '</a>';
      const moodPill = $('#homePetMoodPill');
      if (moodPill) {
        const mood = petMood();
        moodPill.innerHTML = '<span aria-hidden="true">' + petMoodEmoji(mood.id) + '</span> ' + escapeHtml(mood.label) + ' · Lv.' + petProgressInfo().level;
      }
      const stage = $('#homePetStage');
      if (stage) {
        stage.setAttribute('aria-label', '大肥鱼在小屋里，当前状态：' + petMood().label);
        const homeArt = $('.pet-poster--home', stage);
        const nextArt = petHomeAnimSrc();
        if (homeArt && homeArt.getAttribute('src') !== nextArt) homeArt.setAttribute('src', nextArt);
        const view = stage.__petView;
        if (view) {
          view.setGifts(petGiftEmojis());
          view.mood = petMood().id;
          if (opts.reaction) view.playReaction(opts.reaction);
        }
      }
    }
    schedulePetUiRefresh();
  }

  function schedulePetUiRefresh() {
    window.clearTimeout(petUiRefreshTimer);
    if (ui.route !== 'pet' && ui.route !== 'home') return;
    const now = Date.now();
    const petWait = Math.max(0, 15000 - (now - (Number(state.pet.lastPetAt) || 0)));
    const playWait = Math.max(0, 45000 - (now - (Number(state.pet.lastPlayAt) || 0)));
    const waits = [petWait, playWait].filter((ms) => ms > 0);
    if (!waits.length) return;
    petUiRefreshTimer = window.setTimeout(function () {
      if (document.hidden) return;
      tickPet({ persist: true });
      refreshPetUi({ panel: ui.route === 'pet' && ui.pet.tab === 'backpack' });
    }, Math.min.apply(null, waits) + 120);
  }

  function practicePageHtml() {
    const counts = countsForActive();
    const pacing = learningPacing();
    return (
      '<div class="page">' +
        '<div class="page-head"><div><p class="eyebrow">PRACTICE ARENA</p><h1 class="page-title">练习场</h1>' +
          '<p class="page-sub">' + PRACTICE_IDS.length + ' 种玩法，只围绕一件事：把' + LEVELS[currentLevel()].full + '的单词记牢、用对。答错的词会自动进入错题本。</p></div></div>' +
        '<div class="pacing-strip' + (pacing.throttled ? ' is-throttled' : '') + '">' +
          icon('sparkles', 'icon--sm') +
          '<span>今日新词额度 <b>' + pacing.quota + ' / ' + pacing.daily + '</b>' + (pacing.throttled ? ' · ' + escapeHtml(pacing.reason) : ' · 到期复习 ' + pacing.due + ' 个') + '</span>' +
          '<button type="button" class="pacing-link" data-action="open-settings">调整每日计划</button>' +
        '</div>' +
        '<div class="mode-grid">' + PRACTICE_IDS.map((id) => modeCardHtml(id, counts)).join('') + '</div>' +
        '<div class="guide-strip">' + icon('info') +
          '<span><b>怎么选？</b> 想快速认词：先玩「看英选义」和「看汉选英」；想记牢拼写：试试「拼写闯关」和「语境填空」；想检验手感：挑战「限时挑战」与「三命闯关」。答错会自动收进错题本，在「错题特训」里答对就能移出。</span>' +
        '</div>' +
      '</div>'
    );
  }

  /* ----------------------------- Library ----------------------------- */

  function filteredLibrary() {
    const status = ui.library.status;
    const query = ui.library.query.trim().toLowerCase();
    const list = activeWords();
    const result = [];
    for (const w of list) {
      const e = state.progress[String(w.id)];
      if (status !== 'all') {
        if (status === 'favorite') { if (!e || !e.favorite) continue; }
        else if (status === 'wrong') { if (!e || !e.inWrong) continue; }
        else if (statusFromEntry(e) !== status) continue;
      }
      if (query) {
        const hay = (w.w + ' ' + w.d).toLowerCase();
        if (hay.indexOf(query) < 0) continue;
      }
      result.push(w);
    }
    return result;
  }

  function libraryRowHtml(w) {
    const e = state.progress[String(w.id)];
    const st = statusFromEntry(e);
    return (
      '<div class="lib-row" role="button" tabindex="0" data-action="open-word" data-id="' + w.id + '" aria-label="查看单词 ' + escapeAttr(w.w) + ' 的详情">' +
        '<div class="lib-word"><strong>' + escapeHtml(w.w) + '</strong><span class="lib-ipa">' + escapeHtml(w.p) + '</span>' +
          (wordPosCodes(w).length ? '<span class="lib-pos">' + escapeHtml(wordPosText(w)) + '</span>' : '') +
        '</div>' +
        '<div class="lib-def">' + escapeHtml(w.d) + '</div>' +
        '<div class="lib-meta">' +
          '<span class="pill pill--cet' + w.l + '">' + levelLabel(w) + '</span>' +
          '<span class="pill pill--' + st + '">' + statusLabel(st) + '</span>' +
          (w.frag ? '<span class="pill pill--fragment" title="例句为真题节选，不是完整句">片段例句</span>' : '') +
          (e && e.favorite ? '<span class="pill pill--favorite">' + icon('star', 'icon--sm') + ' 收藏</span>' : '') +
          (e && e.inWrong ? '<span class="pill pill--wrong">错题</span>' : '') +
        '</div>' +
        '<button type="button" class="speak-btn" data-action="speak" data-id="' + w.id + '" aria-label="朗读 ' + escapeAttr(w.w) + '" title="朗读单词">' + icon('volume') + '</button>' +
      '</div>'
    );
  }

  function libraryResultsHtml() {
    const list = filteredLibrary();
    const total = list.length;
    const perPage = 60;
    const visible = Math.min(total, ui.library.page * perPage);
    let html =
      '<div class="lib-meta-line"><span>找到 <strong>' + formatNumber(total) + '</strong> 个词' +
        (total > 0 ? '，当前显示前 ' + visible + ' 个' : '') +
      '</span><span class="sort-note">' + icon('info') + '按词表顺序排列 · 点击任意单词查看例句与详情</span></div>';
    if (!total) {
      html +=
        '<div class="empty">' +
          '<div class="empty-art">' + icon('search') + '</div>' +
          '<h3>没有找到匹配的单词</h3>' +
          '<p>换个关键词，或者试试「全部」状态。也可以清空搜索后慢慢浏览整个词库。</p>' +
          '<button type="button" class="btn btn--soft btn--sm" data-action="reset-library">清空筛选与搜索</button>' +
        '</div>';
      return html;
    }
    html +=
      '<div class="lib-list" role="list">' +
        '<div class="lib-head-row" aria-hidden="true"><span>单词 / 音标</span><span>中文释义</span><span>级别 / 状态</span><span>朗读</span></div>' +
        list.slice(0, visible).map(libraryRowHtml).join('') +
      '</div>';
    if (visible < total) {
      html +=
        '<div class="lib-more"><button type="button" class="load-more-btn" data-action="load-more">' +
          '再加载 60 个 <small>剩余 ' + formatNumber(total - visible) + ' 个</small>' + icon('arrowRight', 'icon--sm') +
        '</button></div>';
    }
    return html;
  }

  function libraryPageHtml() {
    const counts = countsForActive();
    const filters = [
      ['all', '全部', counts.total], ['new', '新词', counts.new], ['learning', '学习中', counts.learning],
      ['mastered', '已掌握', counts.mastered], ['favorite', '收藏', counts.favorite], ['wrong', '错题', counts.wrong]
    ];
    const status = ui.library.status;
    return (
      '<div class="page">' +
        '<div class="page-head"><div><p class="eyebrow">WORD LIBRARY</p><h1 class="page-title">单词词库</h1>' +
          '<p class="page-sub">当前范围：' + LEVELS[currentLevel()].full + '，共 ' + formatNumber(counts.total) + ' 个词。可搜英文或中文释义，点击单词看音标、例句与学习状态。</p></div></div>' +
        '<div class="library-toolbar">' +
          '<label class="search-box">' + icon('search') +
            '<input id="libSearch" type="text" inputmode="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="搜索英文单词或中文释义，例如 abandon / 放弃" value="' + escapeAttr(ui.library.query) + '" aria-label="搜索英文单词或中文释义">' +
            '<button type="button" class="search-clear" id="libClear" data-action="clear-search" aria-label="清空搜索"' + (ui.library.query ? '' : ' hidden') + '>' + icon('x') + '</button>' +
            '<span class="search-hint">支持中英文</span>' +
          '</label>' +
          '<div class="filter-chips" role="group" aria-label="按学习状态筛选">' +
            filters.map((f) => (
              '<button type="button" class="filter-chip' + (status === f[0] ? ' is-active' : '') + '" data-action="set-filter" data-filter="' + f[0] + '" aria-pressed="' + (status === f[0] ? 'true' : 'false') + '">' + f[1] + ' <b>' + formatNumber(f[2]) + '</b></button>'
            )).join('') +
          '</div>' +
        '</div>' +
        '<div id="libraryResults">' + libraryResultsHtml() + '</div>' +
      '</div>'
    );
  }

  function refreshLibraryResults() {
    const box = $('#libraryResults');
    if (box) box.innerHTML = libraryResultsHtml();
    const clear = $('#libClear');
    if (clear) clear.hidden = !ui.library.query;
  }

  /* ----------------------------- Mistakes ----------------------------- */

  function mistakesPageHtml() {
    const ids = wrongIdsActive();
    const counts = countsForActive();
    let content;
    if (!ids.length) {
      content =
        '<div class="empty">' +
          '<div class="empty-art">' + icon('rotate') + '</div>' +
          '<h3>错题本还是空的</h3>' +
          '<p>练习场里答错的词会自动收进这里。每答对一次就移出一个，之后按间隔复习、多次都记得，才会从“学习中”变成“已掌握”。现在去闯几关吧。</p>' +
          '<button type="button" class="btn btn--primary" data-action="navigate" data-route="practice">' + icon('target') + '去练习场</button>' +
        '</div>';
    } else {
      const rows = ids.map((id) => {
        const w = wordById(id);
        const e = state.progress[String(id)];
        if (!w || !e) return '';
        const st = statusFromEntry(e);
        return (
          '<div class="mistake-item">' +
            '<div class="mi-main">' +
              '<div class="mi-title"><strong>' + escapeHtml(w.w) + '</strong><span class="mi-ipa">' + escapeHtml(w.p) + '</span>' +
                '<span class="pill pill--cet' + w.l + '">' + levelLabel(w) + '</span>' +
                '<span class="pill pill--' + st + '">' + statusLabel(st) + '</span>' +
              '</div>' +
              '<div class="mi-def">' + escapeHtml(w.d) + '</div>' +
              '<div class="mi-sub"><span class="mi-wrong-count">已答错 ' + e.wrong + ' 次</span>' +
                '<span>' + (e.lastResult === 'correct' ? '最近一次答对' : '最近一次答错') + '</span>' +
                (e.due ? '<span>下次复习 ' + formatDue(e.due) + '</span>' : '') +
              '</div>' +
            '</div>' +
            '<div class="mi-actions">' +
              '<button type="button" class="icon-btn" data-action="speak" data-id="' + w.id + '" aria-label="朗读 ' + escapeAttr(w.w) + '" title="朗读">' + icon('volume') + '</button>' +
              '<button type="button" class="icon-btn" data-action="open-word" data-id="' + w.id + '" aria-label="查看 ' + escapeAttr(w.w) + ' 的详情" title="查看详情">' + icon('eye') + '</button>' +
              '<button type="button" class="btn btn--dark btn--xs" data-action="start-session" data-mode="wrongs" data-id="' + w.id + '">' + icon('play', 'icon--sm') + '练这个词</button>' +
              '<button type="button" class="btn btn--danger btn--xs" data-action="remove-wrong" data-id="' + w.id + '" aria-label="将 ' + escapeAttr(w.w) + ' 移出错题本">' + icon('x', 'icon--sm') + '移出</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');
      content =
        '<div class="mistake-summary">' + icon('info', 'icon--sm') +
          '<span>当前范围共 <b>' + ids.length + '</b> 个错题待巩固 · 每次最多练 15 个，答对即移出；按间隔复习并答对多次，才会变为“已掌握”。</span>' +
        '</div>' +
        '<div class="mistake-list">' + rows + '</div>';
    }
    return (
      '<div class="page">' +
        '<div class="page-head"><div><p class="eyebrow">REVIEW DESK</p><h1 class="page-title">错题本</h1>' +
          '<p class="page-sub">答错的词会来这里报到。把每一个词练到再也不怕，它就是你的了。</p></div>' +
          (ids.length > 0
            ? '<div class="page-actions">' +
                '<button type="button" class="btn btn--soft" data-action="play-all-wrongs">' + icon('target') + '练全部错题</button>' +
                '<button type="button" class="btn btn--danger" data-action="request-clear-wrongs">' + icon('trash') + '清空错题本</button>' +
              '</div>'
            : '') +
        '</div>' +
        (ids.length > MAX_WRONGS ? '<div class="mistake-summary"><span>单次「练全部」最多练 ' + MAX_WRONGS + ' 个，系统已优先按最近答错的顺序挑好。</span></div>' : '') +
        content +
      '</div>'
    );
  }

  /* ----------------------------- Stats ----------------------------- */

  function heatLevel(count) {
    if (!count) return 0;
    if (count <= 9) return 1;
    if (count <= 19) return 2;
    if (count <= 39) return 3;
    return 4;
  }

  function statsPageHtml() {
    const counts = countsForActive();
    const level = currentLevel();
    const xp = xpInfo();
    const streak = streakInfo();
    const dailyNew = state.settings.dailyNew;
    let totalAnswered = 0;
    let totalCorrect = 0;
    Object.keys(state.daily).forEach((day) => {
      const d = state.daily[day];
      if (!d) return;
      totalAnswered += d.answered || 0;
      totalCorrect += d.correct || 0;
    });
    const rate = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const denom = Math.max(1, counts.total);
    const pctMastered = (counts.mastered / denom) * 100;
    const pctLearning = (counts.learning / denom) * 100;
    const pctNew = Math.max(0, 100 - pctMastered - pctLearning);

    const today = todayStr();
    const todayDate = dateFromDay(today);
    const pacing = learningPacing();
    const advice = counts.wrong > 0
      ? '你有 ' + counts.wrong + ' 个错题在等复习。先做一组「错题特训」，答对后它们会移出错题本。'
      : (pacing.throttled
          ? '到期复习比新词更急。按首页提示先清旧词，新词额度会自动恢复。'
          : (counts.new > 0 ? '旧词压力不大，可以按每日额度继续认识新词。' : '当前范围的新词已全部见过，接下来以复习和自由练习为主。'));
    const dow = (todayDate.getDay() + 6) % 7;
    const weekEnd = shiftDay(today, 6 - dow);
    const heatStart = shiftDay(weekEnd, -83);
    let cells = '';
    for (let i = 0; i < 84; i++) {
      const day = shiftDay(heatStart, i);
      if (day > today) {
        cells += '<span class="heat-cell is-future" aria-hidden="true"></span>';
        continue;
      }
      const rec = state.daily[day];
      const cnt = rec ? rec.answered || 0 : 0;
      cells += '<span class="heat-cell' + (day === today ? ' is-today' : '') + '" data-level="' + heatLevel(cnt) + '" title="' + formatDayDot(day) + ' · ' + cnt + ' 题" aria-label="' + formatDayShort(day) + '，' + cnt + ' 题"></span>';
    }

    const perfRows = ALL_MODES.map((m) => {
      const s = state.modeStats[m];
      if (!s || !s.answered) return '';
      const pct = Math.round((s.correct / s.answered) * 100);
      return (
        '<div class="mode-perf-row">' +
          '<span class="mode-perf-name">' + MODE_META[m].label + '</span>' +
          '<div class="mode-perf-track"><div class="mode-perf-fill" style="width:' + Math.max(2, pct) + '%"></div></div>' +
          '<span class="mode-perf-value">' + pct + '%</span>' +
        '</div>'
      );
    }).filter(Boolean).join('');

    const heatCard =
      '<section class="stats-card" aria-labelledby="heatTitle">' +
        '<div class="card-head"><h2 id="heatTitle">' + icon('flame') + ' 学习热力</h2><span class="sub">最近 12 周</span></div>' +
        '<div class="heat-wrap">' +
          '<div class="heat-labels" aria-hidden="true"><span>一</span><span>三</span><span>五</span><span>日</span></div>' +
          '<div class="heat-grid" role="img" aria-label="最近 12 周每天答题数量的热力格">' + cells + '</div>' +
        '</div>' +
        '<div class="heat-foot"><span>' + formatDayDot(heatStart) + ' 至 ' + formatDayDot(today) + ' · ' + streak.activeDays.length + ' 天有学习记录</span>' +
          '<span class="heat-legend">少<i data-level="0"></i><i data-level="1"></i><i data-level="2"></i><i data-level="3"></i><i data-level="4"></i>多</span>' +
        '</div>' +
        '<div class="streak-summary">' +
          '<div class="streak-kpi"><span>当前连续</span><strong>' + streak.current + '<small>天</small></strong></div>' +
          '<div class="streak-kpi"><span>最长连续</span><strong>' + streak.longest + '<small>天</small></strong></div>' +
          '<div class="streak-kpi"><span>累计学习</span><strong>' + streak.totalDays + '<small>天</small></strong></div>' +
        '</div>' +
      '</section>';

    const perfCard =
      '<section class="stats-card" aria-labelledby="perfTitle">' +
        '<div class="card-head"><h2 id="perfTitle">' + icon('target') + ' 各玩法正确率</h2><span class="sub">累计作答</span></div>' +
        (perfRows
          ? '<div class="mode-perf-list">' + perfRows + '</div>'
          : '<div class="empty">' + icon('chart') + '<h3>还没有作答记录</h3><p>去练习场玩一组，这里就会显示你在各玩法上的正确率。</p><button type="button" class="btn btn--soft btn--sm" data-action="navigate" data-route="practice">去练习场</button></div>') +
        '<p class="mode-perf-note">正确率 = 答对次数 ÷ 作答次数（含重做）。限时挑战只统计成功作答，时间到未答的题目不计入。</p>' +
      '</section>';

    return (
      '<div class="page">' +
        '<div class="page-head"><div><p class="eyebrow">YOUR PROGRESS</p><h1 class="page-title">学习数据</h1>' +
          '<p class="page-sub">每一次认词、拼写和复习都记在这里。数据只存在这台设备上，换设备前记得先导出备份。</p></div></div>' +
        '<div class="stats-top">' +
          '<section class="overview-card" aria-labelledby="overviewTitle">' +
            '<div class="overview-head"><h2 id="overviewTitle">' + icon('book') + ' ' + LEVELS[level].full + '词库</h2>' +
              '<span class="pill pill--cet' + (level === 'cet6' ? '6' : '4') + '">' + (level === 'all' ? '共 ' + formatNumber(counts.total) + ' 词' : formatNumber(counts.total) + ' 词') + '</span>' +
            '</div>' +
            '<div class="overview-rate"><strong>' + rate + '%</strong><span>累计答题正确率 · 共作答 ' + formatNumber(totalAnswered) + ' 次</span></div>' +
            '<div class="stack-bar" role="img" aria-label="已掌握 ' + counts.mastered + '，学习中 ' + counts.learning + '，新词 ' + counts.new + '">' +
              '<span class="stack-mastered" style="width:' + pctMastered.toFixed(2) + '%"></span>' +
              '<span class="stack-learning" style="width:' + pctLearning.toFixed(2) + '%"></span>' +
              '<span class="stack-new" style="width:' + pctNew.toFixed(2) + '%"></span>' +
            '</div>' +
            '<div class="overview-legend">' +
              '<span><i style="background:#146650"></i>已掌握 <b>' + formatNumber(counts.mastered) + '</b></span>' +
              '<span><i style="background:#ff8a5b"></i>学习中 <b>' + formatNumber(counts.learning) + '</b></span>' +
              '<span><i style="background:#e4ded1"></i>新词 <b>' + formatNumber(counts.new) + '</b></span>' +
              '<span><i style="background:#d8f36c"></i>已收藏 <b>' + formatNumber(counts.favorite) + '</b></span>' +
            '</div>' +
          '</section>' +
          '<aside class="xp-card" aria-label="大肥鱼成长等级">' +
            '<div class="xp-label">' + icon('fish', 'icon--sm') + ' 大肥鱼成长等级</div>' +
            '<div class="xp-total">Lv.' + xp.level + ' <small>' + xp.name + '</small></div>' +
            '<div class="xp-level">全词库已掌握 <b>' + formatNumber(xp.inLevel) + ' / ' + formatNumber(xp.total) + '</b> 词 · 大肥鱼现在' + escapeHtml(petMood().short) + ' · 练习经验累计 ' + formatNumber(state.xp) + ' XP</div>' +
            '<div class="xp-bar"><div class="xp-bar-track"><div class="xp-bar-fill" style="width:' + xp.percent + '%"></div></div>' +
              '<div class="xp-bar-note"><span>' + (xp.maxed ? '已达到最高等级 Lv.60' : '下一级 Lv.' + (xp.level + 1) + ' · 需要 ' + formatNumber(xp.threshold) + ' 词') + '</span><span>' + (xp.maxed ? '词阶宗师' : '还差 ' + formatNumber(xp.need) + ' 词') + '</span></div>' +
            '</div>' +
            '<div class="xp-rules">答题奖励经验：答对 +4 / 答错 ' + (state.settings.gentleXp ? '0（宽容模式）' : '−3') + ' · 新词首答 +2 · 到期复习答对 +2（累计不低于 0）。经验只作练习积分，等级由已掌握词数决定。</div>' +
          '</aside>' +
        '</div>' +
        '<div class="metric-grid">' +
          '<div class="metric-card"><div class="metric-label">' + icon('check') + '累计答题</div><div class="metric-value">' + formatNumber(totalAnswered) + '<small>次</small></div><div class="metric-note">答对 ' + formatNumber(totalCorrect) + ' 次</div></div>' +
          '<div class="metric-card"><div class="metric-label">' + icon('rotate') + '待清错题</div><div class="metric-value">' + formatNumber(counts.wrong) + '<small>词</small></div><div class="metric-note">到期复习 ' + formatNumber(counts.due) + ' 词</div></div>' +
          '<div class="metric-card"><div class="metric-label">' + icon('sparkles') + '今日新词</div><div class="metric-value">' + newDoneToday() + '<small>/ ' + dailyNew + '</small></div><div class="metric-note">' + (newDoneToday() >= dailyNew ? '今日新词目标已完成' : '今天还可以学 ' + Math.max(0, dailyNew - newDoneToday()) + ' 个') + '</div></div>' +
          '<div class="metric-card"><div class="metric-label">' + icon('star') + '当前收藏</div><div class="metric-value">' + formatNumber(counts.favorite) + '<small>词</small></div><div class="metric-note">错题本待清 ' + formatNumber(counts.wrong) + ' 词</div></div>' +
        '</div>' +
        '<section class="stats-card stats-advice" aria-labelledby="adviceTitle">' +
          '<div class="card-head"><h2 id="adviceTitle">' + icon('sparkles') + ' 接下来怎么学</h2><span class="sub">基于本机数据自动建议</span></div>' +
          '<p class="advice-main">' + escapeHtml(advice) + '</p>' +
          '<div class="advice-facts">' +
            '<span><b>' + formatNumber(counts.due) + '</b> 待复习</span>' +
            '<span><b>' + formatNumber(counts.wrong) + '</b> 错题待清</span>' +
            '<span><b>' + formatNumber(counts.mastered) + '</b> 已掌握</span>' +
            '<span><b>' + pacing.quota + ' / ' + pacing.daily + '</b> 今日新词额度</span>' +
          '</div>' +
          '<div class="advice-actions">' +
            (counts.wrong > 0 ? '<button type="button" class="btn btn--soft btn--sm" data-action="navigate" data-route="mistakes">去错题本</button>' : '') +
            (counts.due > 0 ? '<button type="button" class="btn btn--soft btn--sm" data-action="navigate" data-route="practice">去练习场</button>' : '') +
            (!counts.wrong && !counts.due ? '<button type="button" class="btn btn--soft btn--sm" data-action="navigate" data-route="practice">自由练一组</button>' : '') +
          '</div>' +
        '</section>' +
        '<div class="stats-columns">' + heatCard + perfCard + '</div>' +
        '<section class="data-card" aria-label="数据备份">' +
          '<div class="data-copy"><h2>数据备份</h2><p>学习进度和设置只保存在当前浏览器的 localStorage 里，不会上传到服务器。只有使用在线真人发音时，所查单词才会发送给第三方词典；可在设置中关闭。换浏览器、换设备或清理缓存前，先导出一份备份文件。</p></div>' +
          '<div class="data-actions">' +
            '<button type="button" class="btn btn--soft" data-action="export-data">' + icon('download') + '导出备份</button>' +
            '<button type="button" class="btn btn--soft" data-action="import-data">' + icon('upload') + '导入备份</button>' +
            '<button type="button" class="btn btn--danger" data-action="request-reset">' + icon('trash') + '重置全部进度</button>' +
            '<a class="btn btn--soft" href="' + ISSUES_URL + '" target="_blank" rel="noopener">' + icon('info') + '纠错反馈</a>' +
          '</div>' +
        '</section>' +
        '<details class="license-note"><summary>词库来源与许可</summary>' +
          '<p><b>作品名：</b>CETVocabulary 四六级词表与例句数据（以《全国大学英语四、六级考试大纲（2016 年修订版）》基础词表为底本，共 ' + formatNumber(WORDS.length) + ' 词）。<b>原作者 / 项目：</b><a href="https://github.com/exam-data/CETVocabulary" target="_blank" rel="noopener">exam-data/CETVocabulary</a>。<b>来源链接：</b><a href="https://github.com/exam-data/CETVocabulary" target="_blank" rel="noopener">github.com/exam-data/CETVocabulary</a>。</p>' +
          '<p><b>许可协议：</b>原数据及本改编版本均按 <a href="' + LICENSE_URL + '" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a> 共享，仅供非商业学习使用；完整法律文本见随站的 <code>data/LICENSE-CETVocabulary.txt</code>，署名说明见 <code>data/NOTICE-CETVocabulary.md</code>。</p>' +
          '<p><b>已作修改：</b>词阶对原始数据进行了校对、修订与补充，包括订正释义、例句、译文、分类与来源标注，统一部分重复例句的译文，并为真题节选增加片段提示；修订记录保存在 <code>校对资料/修订清单.json</code>，v1.10 评估修订说明见 <code>校对资料/修正说明-v1.10.md</code>。修改后的数据仍按 CC BY-NC-SA 4.0 共享。</p>' +
          '<p>例句、翻译与音标等第三方内容原权利归各自权利人所有；若你是权利人并希望调整某条内容，请通过 <a href="' + ISSUES_URL + '" target="_blank" rel="noopener">项目 Issues</a> 联系我们。</p>' +
        '</details>' +
      '</div>'
    );
  }

  /* ----------------------------- Modals ----------------------------- */

  function paintModal(innerHtml, focusSelector) {
    const root = $('#modalRoot');
    if (!root) return;
    root.innerHTML = innerHtml;
    document.body.classList.add('modal-open');
    const sheet = root.querySelector('.modal-sheet');
    const target = (focusSelector && sheet && sheet.querySelector(focusSelector)) || sheet;
    if (target) window.requestAnimationFrame(() => target.focus({ preventScroll: true }));
  }

  function closeModal() {
    if (!ui.modal) return;
    const focusBack = ui.lastFocus;
    ui.modal = null;
    ui.lastFocus = null;
    const root = $('#modalRoot');
    if (root) root.innerHTML = '';
    document.body.classList.remove('modal-open');
    if (focusBack && focusBack.isConnected) {
      try { focusBack.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
  }

  function entryStatusSentence(w, e) {
    const parts = ['状态：' + statusLabel(statusFromEntry(e)), '答对 ' + e.correct + ' 次', '答错 ' + e.wrong + ' 次'];
    const correctParts = [];
    if (e.recogCorrect) correctParts.push('认词 ' + e.recogCorrect);
    if (e.listenCorrect) correctParts.push('听音 ' + e.listenCorrect);
    if (e.spellCorrect) correctParts.push('拼写 ' + e.spellCorrect);
    if (correctParts.length) parts.push('答对分项：' + correctParts.join(' / '));
    if (e.lastWrongType) parts.push('最近错在：' + (QUESTION_LABELS[e.lastWrongType] || '综合题'));
    if (e.due) parts.push('下次复习 ' + formatDue(e.due));
    return parts.join(' · ');
  }

  function wordModalHtml(w) {
    const e = ensureEntry(w.id);
    const st = statusFromEntry(e);
    let tags = '<span class="pill pill--cet' + w.l + '">' + levelLabel(w) + '</span>' +
      '<span class="pill pill--' + st + '">' + statusLabel(st) + '</span>';
    if (e.favorite) tags += '<span class="pill pill--favorite">' + icon('star', 'icon--sm') + ' 已收藏</span>';
    if (e.inWrong) tags += '<span class="pill pill--wrong">错题</span>';
    if (w.frag) tags += '<span class="pill pill--fragment" title="例句为真题节选，不是完整句">真题片段</span>';
    return (
      '<div class="modal-backdrop">' +
        '<div class="modal-sheet word-sheet" role="dialog" aria-modal="true" aria-labelledby="wordSheetTitle" tabindex="-1">' +
          '<div class="sheet-top"><span class="eyebrow">WORD CARD · 单词详情</span>' +
            '<button type="button" class="sheet-close" data-action="close-modal" aria-label="关闭单词详情">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="word-sheet-hero">' +
            '<div><div class="word-sheet-tags">' + tags + '</div>' +
              '<h2 class="word-sheet-word" id="wordSheetTitle">' + escapeHtml(w.w) + '</h2>' +
              '<div class="word-sheet-ipa">' + escapeHtml(w.p) + ' <span>· 英式音标</span></div>' +
              (wordPosCodes(w).length ? '<div class="word-sheet-pos" aria-label="词性">' + wordPosBadgesHtml(w, 'pos-tag') + '</div>' : '') +
              (ui.modal && ui.modal.from && String(ui.modal.from).toLowerCase() !== String(w.w).toLowerCase()
                ? '<p class="word-sheet-form-note">原文词形 <b lang="en">' + escapeHtml(ui.modal.from) + '</b>，这里显示对应词条 <b lang="en">' + escapeHtml(w.w) + '</b>。</p>'
                : '') +
            '</div>' +
            '<button type="button" class="word-sheet-sound" data-action="speak" data-id="' + w.id + '" aria-label="朗读单词 ' + escapeAttr(w.w) + '" title="朗读单词">' + icon('volume') + '</button>' +
          '</div>' +
          '<div class="word-sheet-def"><div class="sheet-label">释义</div><p>' + escapeHtml(w.d) + '</p></div>' +
          (w.note ? '<div class="word-sheet-note"><div class="sheet-label">搭配与辨析</div><p>' + escapeHtml(w.note) + '</p></div>' : '') +
          '<div class="sheet-example">' +
            '<div class="sheet-label">例句' + (w.frag ? '<span class="frag-inline">真题节选 · 非完整句</span>' : '') + '</div>' +
            '<p class="en">' + escapeHtml(w.e) + '</p>' +
            '<p class="zh">' + escapeHtml(w.t) + '</p>' +
            '<span class="src">来源：' + escapeHtml(w.src || '公开语料') + '</span>' +
            (w.frag ? '<span class="frag-note">' + icon('info', 'icon--sm') + '这是从真题中截取的语境片段，不是完整句子，请结合上下文理解用法。</span>' : '') +
          '</div>' +
          '<a class="word-feedback-link" href="' + escapeAttr(wordIssueUrl(w)) + '" target="_blank" rel="noopener">' + icon('info', 'icon--sm') + '发现这个词有误？提交纠错反馈</a>' +
          '<div class="word-sheet-foot">' +
            '<span class="word-sheet-status">' + escapeHtml(entryStatusSentence(w, e)) + '</span>' +
            '<div class="sheet-actions">' +
              '<button type="button" class="btn btn--soft js-word-fav" data-action="toggle-favorite" data-id="' + w.id + '">' + icon(e.favorite ? 'star' : 'star', 'icon--sm') + (e.favorite ? '取消收藏' : '收藏') + '</button>' +
              '<button type="button" class="btn btn--dark" data-action="practice-word" data-id="' + w.id + '">' + icon('play', 'icon--sm') + '练这个词</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function openWordModal(id, from) {
    const w = wordById(id);
    if (!w) return;
    if (!ui.modal) ui.lastFocus = document.activeElement;
    ui.modal = { type: 'word', id: w.id, from: from || null };
    paintModal(wordModalHtml(w));
  }

  function refreshWordModal(id) {
    const w = wordById(id);
    if (!w || !ui.modal || ui.modal.type !== 'word') return;
    paintModal(wordModalHtml(w), '.js-word-fav');
  }

  function glossaryModalHtml(surface, entry) {
    const label = entry ? entry.w : surface;
    const def = entry ? entry.d : '暂未收录释义。这个词可能是人名、地名、旧拼写或作品中的生造词，可以结合中文译文理解。';
    return (
      '<div class="modal-backdrop">' +
        '<div class="modal-sheet word-sheet glossary-sheet" role="dialog" aria-modal="true" aria-labelledby="glossaryTitle" tabindex="-1">' +
          '<div class="sheet-top"><span class="eyebrow">READING GLOSS · 语境词义</span>' +
            '<button type="button" class="sheet-close" data-action="close-modal" aria-label="关闭词义">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="word-sheet-hero">' +
            '<div><div class="word-sheet-tags"><span class="pill pill--fragment">听书补充释义</span></div>' +
              '<h2 class="word-sheet-word" id="glossaryTitle">' + escapeHtml(label) + '</h2>' +
              (String(label).toLowerCase() !== String(surface).toLowerCase()
                ? '<p class="word-sheet-form-note">原文词形 <b lang="en">' + escapeHtml(surface) + '</b> · 词典原形 <b lang="en">' + escapeHtml(label) + '</b></p>'
                : '<p class="word-sheet-form-note">英文原文中的词形</p>') +
            '</div>' +
            (entry ? '<button type="button" class="word-sheet-sound" data-action="reader-speak" data-word="' + escapeAttr(label) + '" aria-label="朗读 ' + escapeAttr(label) + '" title="朗读单词">' + icon('volume') + '</button>' : '') +
          '</div>' +
          '<div class="word-sheet-def"><div class="sheet-label">释义</div><p>' + escapeHtml(def) + '</p></div>' +
          '<p class="glossary-note">' + icon('info', 'icon--sm') + ' 本词不在四六级主词库中，以上为拓展词典释义，按常见义项整理，请结合故事语境理解。</p>' +
          '<div class="word-sheet-foot"><span class="word-sheet-status">点任意英文单词都能查词义；带着语境记词，比孤立背词更牢。</span>' +
            '<div class="sheet-actions"><button type="button" class="btn btn--dark" data-action="close-modal">继续听书</button></div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function openGlossaryModal(surface, entry) {
    if (!ui.modal) ui.lastFocus = document.activeElement;
    ui.modal = { type: 'glossary', surface: surface, entry: entry || null };
    paintModal(glossaryModalHtml(surface, entry), '.sheet-close');
  }

  function confirmSheetHtml(opts) {
    return (
      '<div class="modal-backdrop">' +
        '<div class="modal-sheet confirm-sheet" role="alertdialog" aria-modal="true" aria-labelledby="confirmTitle" aria-describedby="confirmDesc" tabindex="-1">' +
          '<div class="confirm-icon' + (opts.danger ? ' is-danger' : '') + '">' + icon(opts.icon || 'info') + '</div>' +
          '<h2 id="confirmTitle">' + escapeHtml(opts.title) + '</h2>' +
          '<p id="confirmDesc">' + escapeHtml(opts.text) + '</p>' +
          '<div class="confirm-actions">' +
            '<button type="button" class="btn btn--ghost" data-action="close-modal">' + escapeHtml(opts.cancelLabel || '先不') + '</button>' +
            '<button type="button" class="btn ' + (opts.danger ? 'btn--danger' : 'btn--primary') + '" data-action="confirm-ok">' + escapeHtml(opts.confirmLabel || '确定') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }

  function openConfirmModal(opts) {
    if (!ui.modal) ui.lastFocus = document.activeElement;
    ui.modal = { type: 'confirm', payload: opts };
    paintModal(confirmSheetHtml(opts), '[data-action="close-modal"]');
  }

  function settingsModalHtml() {
    const s = state.settings;
    const active = ui.modal && ui.modal.type === 'settings' ? ui.modal.focus : null;
    const publicHost = isStaticWebHost();
    return (
      '<div class="modal-backdrop">' +
        '<div class="modal-sheet settings-sheet" role="dialog" aria-modal="true" aria-labelledby="settingsTitle" tabindex="-1">' +
          '<div class="sheet-top">' +
            '<div><p class="eyebrow">SETTINGS</p><h2 class="settings-title" id="settingsTitle">设置</h2></div>' +
            '<button type="button" class="sheet-close" data-action="close-modal" aria-label="关闭设置">' + icon('x') + '</button>' +
          '</div>' +
          '<div class="settings-group">' +
            '<div class="setting-row">' +
              '<div class="setting-label"><strong>学习范围</strong><span>首页、词库、错题本与练习场都以这个范围为准。</span></div>' +
              '<div class="segmented" role="group" aria-label="学习范围">' +
                Object.keys(LEVELS).map((key) => (
                  '<button type="button" class="seg-btn' + (s.level === key ? ' is-active' : '') + '" data-action="set-level-seg" data-level="' + key + '" aria-pressed="' + (s.level === key ? 'true' : 'false') + '">' + LEVELS[key].label + '</button>'
                )).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="settings-group">' +
            '<div class="setting-row">' +
              '<div class="setting-label"><strong>每日新词</strong><span>每天最多学习多少个新词。复习不受这个数量限制。</span></div>' +
              '<div class="segmented" role="group" aria-label="每日新词数量">' +
                NEW_PER_DAY.map((n) => (
                  '<button type="button" class="seg-btn' + (s.dailyNew === n ? ' is-active' : '') + '" data-action="set-daily" data-value="' + n + '" aria-pressed="' + (s.dailyNew === n ? 'true' : 'false') + '">' + n + ' 个</button>'
                )).join('') +
              '</div>' +
            '</div>' +
            '<div class="setting-row" style="margin-top:16px">' +
              '<div class="setting-label"><strong>音效与自动朗读</strong><span>答对答错时播放轻提示音，新词出现时自动朗读。</span></div>' +
              '<button type="button" class="switch" role="switch" aria-checked="' + (s.sound ? 'true' : 'false') + '" aria-label="音效与自动朗读" data-action="toggle-setting" data-key="sound"></button>' +
            '</div>' +
            '<div class="setting-row" style="margin-top:16px">' +
              '<div class="setting-label"><strong>朗读口音</strong><span>优先播放词典自然发音，英式、美式可选；关闭在线发音或断网时，自动切换为浏览器语音。</span></div>' +
              '<div class="segmented" role="group" aria-label="朗读口音">' +
                '<button type="button" class="seg-btn' + (s.accent === 'uk' ? ' is-active' : '') + '" data-action="set-accent" data-accent="uk" aria-pressed="' + (s.accent === 'uk' ? 'true' : 'false') + '">英式</button>' +
                '<button type="button" class="seg-btn' + (s.accent === 'us' ? ' is-active' : '') + '" data-action="set-accent" data-accent="us" aria-pressed="' + (s.accent === 'us' ? 'true' : 'false') + '">美式</button>' +
              '</div>' +
            '</div>' +
            '<div class="setting-row" style="margin-top:16px">' +
              '<div class="setting-label"><strong>在线真人发音</strong><span>开启后，点击发音会把所查单词发送给第三方词典接口（dict.youdao.com）以获取音频；关闭后只使用浏览器自带语音，不请求在线音频。</span></div>' +
              '<button type="button" class="switch" role="switch" aria-checked="' + (s.onlineAudio ? 'true' : 'false') + '" aria-label="在线真人发音" data-action="toggle-setting" data-key="onlineAudio"></button>' +
            '</div>' +
            '<div class="setting-row" style="margin-top:16px">' +
              '<div class="setting-label"><strong>错题宽容模式</strong><span>关闭时保持答错 −3 XP；开启后答错不扣经验，页面会明确提示“本题 0 XP”。错题仍会进入错题本并安排复习。</span></div>' +
              '<button type="button" class="switch" role="switch" aria-checked="' + (s.gentleXp ? 'true' : 'false') + '" aria-label="错题宽容模式" data-action="toggle-setting" data-key="gentleXp"></button>' +
            '</div>' +
          '</div>' +
          '<div class="settings-group">' +
            '<div class="setting-row"><div class="setting-label"><strong>' + (publicHost ? '在线访问' : '局域网访问') + '</strong><span>' + (publicHost
              ? '网站已部署到公网，把下面的网址发给手机或朋友，在任何能上网的浏览器里都能打开。每个人的学习进度只保存在自己的浏览器中。'
              : '在电脑上运行 <code>node server.mjs</code> 后，手机连同一个 Wi-Fi 就能打开下面的地址一起练；用浏览器打开文件时此地址不可用。') + '</span></div></div>' +
            '<div class="lan-row"><code class="lan-code" id="lanUrl">' + escapeHtml(publicHost ? onlineAddress() : 'http://localhost:5173') + '</code><button type="button" class="btn btn--soft" data-action="copy-lan">' + icon('copy', 'icon--sm') + (publicHost ? '复制网址' : '复制') + '</button></div>' +
            '<div class="lan-status" id="lanStatus"><i></i><span>' + (publicHost ? '公网静态站点在线 · 可在手机或其他电脑打开' : '本机服务：检测中…') + '</span></div>' +
          '</div>' +
          '<div class="settings-group">' +
        '<div class="settings-about"><span>词阶 CET4·6 <b>v' + SITE_VERSION + '</b></span><span>共 <b>' + formatNumber(WORDS.length) + '</b> 词</span><span>数据源 <b>exam-data/CETVocabulary</b></span><span>许可 <b>CC BY-NC-SA 4.0</b></span></div>' +
          '</div>' +
          (active ? '' : '') +
        '</div>' +
      '</div>'
    );
  }

  function openSettingsModal() {
    if (!ui.modal) ui.lastFocus = document.activeElement;
    ui.modal = { type: 'settings', focus: null };
    paintModal(settingsModalHtml(), '.sheet-close');
    refreshLanStatus();
  }

  function repaintSettings(focusSelector) {
    if (ui.modal && ui.modal.type === 'settings') paintModal(settingsModalHtml(), focusSelector);
  }

  function isStaticWebHost() {
    if (location.protocol === 'file:') return false;
    const host = location.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]') return false;
    if (host.endsWith('.local')) return false;
    if (/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return false;
    return location.protocol === 'https:' || location.protocol === 'http:';
  }

  function onlineAddress() {
    if (location.protocol === 'file:') return '';
    return new URL('.', location.href).href;
  }

  async function refreshLanStatus() {
    const el = $('#lanStatus');
    if (!el) return;
    const text = el.querySelector('span');
    if (isStaticWebHost()) {
      const lanUrl = $('#lanUrl');
      if (lanUrl) lanUrl.textContent = onlineAddress();
      el.classList.add('is-online');
      text.textContent = '公网静态站点在线 · 学习进度保存在当前浏览器';
      return;
    }
    if (location.protocol === 'file:') {
      el.classList.remove('is-online');
      text.textContent = '当前为离线文件模式或局域网不可用，仅本机浏览器可访问。';
      return;
    }
    try {
      const ctrl = new AbortController();
      const timer = window.setTimeout(() => ctrl.abort(), 1800);
      const res = await fetch('/api/status', { cache: 'no-store', signal: ctrl.signal });
      window.clearTimeout(timer);
      if (!res.ok) throw new Error('offline');
      const info = await res.json();
      if (!el.isConnected) return;
      const urls = (info && info.lan) || [];
      if (urls.length) {
        const lanUrl = $('#lanUrl');
        if (lanUrl) lanUrl.textContent = urls[0];
        el.classList.add('is-online');
        text.textContent = '本地服务在线 · 局域网地址 ' + urls.join(' / ');
      } else {
        el.classList.add('is-online');
        text.textContent = '本地服务在线，但暂未检测到局域网地址。';
      }
    } catch (err) {
      if (!el.isConnected) return;
      el.classList.remove('is-online');
      text.textContent = '当前为离线文件模式或局域网不可用，仅本机浏览器可访问。';
    }
  }

  async function copyLanUrl() {
    const code = $('#lanUrl');
    const value = code ? code.textContent : '';
    if (!value) return;
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(value);
        ok = true;
      }
    } catch (err) { ok = false; }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ok = document.execCommand('copy'); } catch (err2) { ok = false; }
      document.body.removeChild(ta);
    }
    showToast(ok ? '地址已复制' : '复制失败，请手动选中地址复制', ok ? 'check' : 'info');
  }

  /* ----------------------------- Speech & sound ----------------------------- */

  let lastAutoSpoken = '';

  function dictionaryAudioUrl(word, accent) {
    const type = accent === 'us' ? 2 : 1;
    const query = encodeURIComponent(word).replace(/'/g, '%27');
    return 'https://dict.youdao.com/dictvoice?audio=' + query + '&type=' + type;
  }

  function stopWordAudio() {
    const audio = activeWordAudio;
    activeWordAudio = null;
    if (!audio) return;
    try {
      audio.pause();
      audio.currentTime = 0;
    } catch (err) { /* ignore audio errors */ }
  }

  function speakWithSystemVoice(value, lang, token, notifyOnFailure) {
    if (token !== speechToken) return;
    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      if (notifyOnFailure) showToast('发音加载失败，请检查网络后再试', 'info');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const speech = new SpeechSynthesisUtterance(value);
      speech.lang = lang;
      speech.rate = 0.92;
      speech.pitch = 1;
      const voices = window.speechSynthesis.getVoices() || [];
      const exact = voices.find((voice) => String(voice.lang || '').replace('_', '-').toLowerCase() === lang.toLowerCase());
      const preferred = state.settings.accent === 'us' ? /US/i : /GB|UK/i;
      const fallback = voices.find((voice) => /^en[-_]/i.test(String(voice.lang || '')) && preferred.test(voice.lang)) ||
        voices.find((voice) => /^en[-_]/i.test(String(voice.lang || '')));
      if (exact || fallback) speech.voice = exact || fallback;
      speech.onerror = () => {
        if (token === speechToken && notifyOnFailure) showToast('发音播放失败，请检查网络或浏览器语音权限', 'info');
      };
      window.speechSynthesis.speak(speech);
    } catch (err) {
      if (notifyOnFailure) showToast('发音播放失败，请检查网络或浏览器语音权限', 'info');
    }
  }

  function speak(text) {
    const value = String(text || '').trim();
    if (!value) return;
    cancelSpeech();
    const token = speechToken;
    const isUS = state.settings.accent === 'us';
    const lang = isUS ? 'en-US' : 'en-GB';
    const url = dictionaryAudioUrl(value, isUS ? 'us' : 'uk');
    let handled = false;
    const useSystemVoice = (notify) => {
      if (handled || token !== speechToken) return;
      handled = true;
      speakWithSystemVoice(value, lang, token, notify);
    };
    if (!state.settings.onlineAudio) {
      useSystemVoice(true);
      return;
    }
    try {
      const audio = new Audio(url);
      audio.preload = 'auto';
      activeWordAudio = audio;
      audio.addEventListener('error', () => {
        if (activeWordAudio === audio) activeWordAudio = null;
        useSystemVoice(true);
      }, { once: true });
      const playback = audio.play();
      if (playback && typeof playback.catch === 'function') {
        playback.catch((err) => {
          if (token !== speechToken) return;
          if (activeWordAudio === audio) activeWordAudio = null;
          useSystemVoice(!(err && err.name === 'NotAllowedError'));
        });
      }
    } catch (err) {
      useSystemVoice(true);
    }
  }

  function cancelSpeech() {
    stopWordAudio();
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (err) { /* ignore */ }
    speechToken++;
  }

  function playTone(correct) {
    if (!state.settings.sound) return;
    try {
      const AudioApi = window.AudioContext || window.webkitAudioContext;
      if (!AudioApi) return;
      if (!audioCtx) audioCtx = new AudioApi();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(correct ? 660 : 210, now);
      if (correct) osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch (err) { /* ignore audio errors */ }
  }

  function autoSpeakCurrent(session) {
    if (!session || session !== activeSession || session.status !== 'active' || !state.settings.sound) return;
    const q = session.current;
    if (!q || q.answered) return;
    if (q.type !== 'listen' && q.type !== 'spell' && session.mode !== 'new') return;
    const key = session.id + ':' + session.index + ':' + q.word.id;
    if (lastAutoSpoken === key) return;
    lastAutoSpoken = key;
    speak(q.word.w);
  }

  /* ----------------------------- Session helpers ----------------------------- */

  const QUESTION_LABELS = {
    'choice-en': '看英选义',
    'choice-cn': '看汉选英',
    'spell': '拼写闯关',
    'listen': '听音选义',
    'cloze': '语境填空'
  };

  function findClozeMatch(sentence, word) {
    const raw = String(sentence || '');
    const target = String(word || '').trim();
    if (!raw || !target) return null;
    let re;
    try {
      const pattern = escapeRegExp(target).replace(/\s+/g, '\\s+');
      re = new RegExp('(^|[^A-Za-z])(' + pattern + ')(?=$|[^A-Za-z])', 'i');
    } catch (err) {
      return null;
    }
    const match = re.exec(raw);
    if (!match) return null;
    const start = match.index + match[1].length;
    return { start: start, end: start + match[2].length, text: match[2] };
  }

  function distractorWords(word, count) {
    const seenDef = new Set([String(word.d)]);
    const seenWord = new Set([normalizeSpelling(word.w)]);
    const picked = [];
    const basePool = activeWords().filter((item) => item.id !== word.id && item.d !== word.d && normalizeSpelling(item.w) !== normalizeSpelling(word.w));
    const samePosPool = primaryPos(word) ? basePool.filter((item) => sharesPrimaryPos(word, item)) : [];
    const samePosAll = primaryPos(word)
      ? WORDS.filter((item) => item.id !== word.id && item.d !== word.d && normalizeSpelling(item.w) !== normalizeSpelling(word.w) && sharesPrimaryPos(word, item))
      : [];
    const nearIds = new Set((Array.isArray(word.near) ? word.near : []).map((id) => Number(id)));
    function takeFrom(list) {
      for (const item of shuffle(list)) {
        if (picked.length >= count) break;
        const nw = normalizeSpelling(item.w);
        if (seenDef.has(String(item.d)) || seenWord.has(nw)) continue;
        seenDef.add(String(item.d));
        seenWord.add(nw);
        picked.push(item);
      }
    }
    // 优先取同词性的近义干扰项，再用同词性词补足；绝不混入其他词性。
    takeFrom(samePosPool.filter((item) => nearIds.has(item.id)));
    takeFrom(samePosPool.filter((item) => !nearIds.has(item.id)));
    takeFrom(samePosAll);
    return picked;
  }

  function makeQuestion(word, type, session) {
    const question = {
      type: type,
      word: word,
      options: [],
      answerIndex: -1,
      answered: false,
      correct: null,
      selectedIndex: null,
      userAnswerLabel: '',
      xpGained: 0,
      xpDelta: 0,
      multiplier: 1
    };
    if (type !== 'spell') {
      const distractors = distractorWords(word, 3);
      if (distractors.length < 3) {
        // 词库中没有足够的同词性词可凑成四个选项（如 the、a），改为拼写题，绝不混入其他词性。
        type = 'spell';
        question.type = 'spell';
      } else {
        question.options = shuffle([word].concat(distractors));
        question.answerIndex = question.options.findIndex((item) => item.id === word.id);
      }
    }
    question.labelFor = function (option) {
      return (type === 'choice-cn' || type === 'cloze') ? option.w : option.d;
    };
    return question;
  }

  function chooseQuestionType(session, word) {
    if (session.mode === 'timed') return Math.random() < 0.55 ? 'choice-en' : 'choice-cn';
    if (session.mode === 'survival') {
      return Math.random() < 0.6 ? 'choice-en' : (Math.random() < 0.5 ? 'choice-cn' : 'listen');
    }
    if (session.mode === 'practice' || (session.sourceOpts && session.sourceOpts.ids)) return 'choice-en';
    if (['choice-en', 'choice-cn', 'spell', 'listen', 'cloze'].indexOf(session.mode) >= 0) return session.mode;
    // 综合练习：认词、辨义、听音、拼写交替出现，避免只形成位置记忆。
    const canSpell = /^[A-Za-z][A-Za-z'-]*$/.test(word.w) && word.w.length >= 4;
    const canListen = word.w.length >= 3;
    const entry = state.progress[String(word.id)];
    const lastWrong = entry && entry.lastWrongType;
    const table = session.mode === 'wrongs'
      ? (lastWrong === 'spell'
          ? [['spell', 45], ['listen', 20], ['choice-en', 20], ['choice-cn', 15]]
          : [['choice-en', 35], ['choice-cn', 25], ['listen', 25], ['spell', 15]])
      : (session.mode === 'review'
          ? [['choice-en', 40], ['choice-cn', 25], ['listen', 20], ['spell', 15]]
          : [['choice-en', 45], ['choice-cn', 30], ['listen', 15], ['spell', 10]]);
    const pool = table.filter(([type]) => (type === 'spell' ? canSpell : type === 'listen' ? canListen : true));
    let roll = Math.random() * pool.reduce((sum, pair) => sum + pair[1], 0);
    for (const [type, weight] of pool) {
      roll -= weight;
      if (roll <= 0) return type;
    }
    return pool.length ? pool[pool.length - 1][0] : 'choice-en';
  }

  function timedQueue(session) {
    const active = activeWords();
    const recent = session.recent || new Set();
    let pool = active.filter((item) => !recent.has(item.id));
    if (pool.length < 40) pool = active;
    return sample(pool, Math.min(120, pool.length));
  }

  function trackRecent(session, word) {
    if (!session.recent) session.recent = new Set();
    session.recent.add(word.id);
    while (session.recent.size > 28) {
      session.recent.delete(session.recent.values().next().value);
    }
  }

  function stopSessionTimer() {
    if (activeTimer) {
      window.clearInterval(activeTimer);
      activeTimer = null;
    }
    if (activeSession) {
      if (activeSession.transitionTimer) {
        window.clearTimeout(activeSession.transitionTimer);
        activeSession.transitionTimer = null;
      }
      activeSession.timerId = null;
      activeSession.timerStarted = false;
    }
  }

  function updateTimerUi(session) {
    const left = Math.max(0, Math.ceil(session.timeLeft));
    const timeEl = $('#sessionTimer');
    if (timeEl) timeEl.textContent = left + 's';
    const bar = $('#sessionTimerBar');
    if (bar) bar.style.width = Math.max(0, Math.min(100, (left / TIMED_SECONDS) * 100)) + '%';
    const low = left <= 10;
    const chip = $('#sessionTimerChip');
    if (chip) chip.classList.toggle('is-low', low);
    const progress = $('#sessionProgress');
    if (progress) progress.classList.toggle('is-low', low);
  }

  function startSessionTimer(session) {
    if (!session || session.mode !== 'timed' || session.status !== 'active' || session.timerStarted) return;
    session.timerStarted = true;
    const tick = function () {
      if (activeSession !== session || session.status !== 'active') {
        stopSessionTimer();
        return;
      }
      const leftMs = session.startedAt + TIMED_SECONDS * 1000 - Date.now();
      session.timeLeft = Math.max(0, Math.ceil(leftMs / 1000));
      updateTimerUi(session);
      if (leftMs <= 0) finishSession('time');
    };
    activeTimer = window.setInterval(tick, 200);
    session.timerId = activeTimer;
    tick();
  }

  function formatDuration(ms) {
    const total = Math.max(1, Math.round(ms / 1000));
    if (total < 60) return total + ' 秒';
    const m = Math.floor(total / 60);
    const sec = total % 60;
    return m + ' 分 ' + (sec ? sec + ' 秒' : '');
  }

  function isLastQuestion(session) {
    if (session.mode === 'timed') return false;
    if (session.mode === 'survival') return session.lives <= 0 || session.index + 1 >= session.total;
    return session.index + 1 >= session.total;
  }

  function answerCurrentQuestion(correct, userLabel, selectedIndex) {
    const session = activeSession;
    if (!session || session.status !== 'active') return;
    const q = session.current;
    if (!q || q.answered) return;
    const multiplier = session.mode === 'survival' ? 1 + Math.min(2, Math.floor(session.streak / 3)) : 1;
    q.answered = true;
    q.correct = !!correct;
    q.selectedIndex = typeof selectedIndex === 'number' ? selectedIndex : null;
    q.userAnswerLabel = String(userLabel == null ? '' : userLabel);
    q.multiplier = multiplier;

    // 错后重答只检查是否真正订正：不重复扣分/加分，也不提前把错题移出错题本。
    const retryOnly = !!q.isRetry;
    const outcome = retryOnly
      ? { xp: 0, xpDelta: 0, wasNew: false, wasDue: false }
      : applyAnswer(session, q, !!correct);
    // 计时/闯关不打断节奏；其他模式答错后在队尾补一次同词重试。
    // 原题仍记为答错，但学习者必须把这个词再答对一次，避免看答案滑过去。
    const retryModes = ['new', 'review', 'wrongs', 'practice'];
    if (!correct && session.mode !== 'timed' && session.mode !== 'survival' &&
        retryModes.indexOf(session.mode) >= 0 && !q.isRetry) {
      if (!Array.isArray(session.retryAtIndices)) session.retryAtIndices = [];
      session.retryAtIndices.push(session.queue.length);
      session.queue.push(q.word);
      session.total = session.queue.length;
    }
    q.xpGained = outcome.xp;
    q.xpDelta = outcome.xpDelta;
    session.answered++;
    session.xp += outcome.xp;

    if (correct) {
      session.correct++;
      session.streak++;
      if (session.streak > session.maxStreak) session.maxStreak = session.streak;
      session.score += session.mode === 'survival' ? 100 * multiplier : 1;
    } else {
      session.wrong++;
      session.streak = 0;
      if (session.mode === 'survival') session.lives = Math.max(0, session.lives - 1);
      session.review.push({ word: q.word, userAnswer: q.userAnswerLabel || '未作答' });
    }

    if (session.mode === 'survival' && session.lives <= 0) session.pendingFinish = true;
    playTone(correct);
    renderSession();

    if (session.mode === 'timed') {
      if (session.transitionTimer) window.clearTimeout(session.transitionTimer);
      session.transitionTimer = window.setTimeout(function () {
        session.transitionTimer = null;
        if (activeSession !== session || session.status !== 'active') return;
        session.index++;
        presentQuestion(session);
      }, 420);
    }
  }

  function applyAnswer(session, question, correct) {
    const word = question.word;
    const entry = ensureEntry(word.id);
    const today = todayStr();
    const wasNew = !entry.seenDay;
    const wasDue = !wasNew && !!entry.due && entry.due <= today;
    let xpDelta = correct ? XP_RULES.correct : (state.settings.gentleXp ? 0 : XP_RULES.wrong);

    if (wasNew) {
      entry.seenDay = today;
      entry.interval = 1;
      entry.due = shiftDay(today, 1);
      if (correct) xpDelta += XP_RULES.newBonus;
    }
    if (wasDue && correct) xpDelta += XP_RULES.dueBonus;

    if (correct) {
      entry.correct++;
      entry.streak++;
      entry.inWrong = false;
      entry.lastWrongType = null;
      if (question.type === 'choice-en' || question.type === 'choice-cn') entry.recogCorrect = Math.min(100000, (entry.recogCorrect || 0) + 1);
      else if (question.type === 'listen') entry.listenCorrect = Math.min(100000, (entry.listenCorrect || 0) + 1);
      else if (question.type === 'spell') entry.spellCorrect = Math.min(100000, (entry.spellCorrect || 0) + 1);
      if (wasDue) {
        const currentIndex = Math.max(0, REVIEW_INTERVALS.indexOf(entry.interval));
        entry.interval = Math.min(currentIndex + 1, REVIEW_INTERVALS.length - 1);
        entry.due = shiftDay(today, REVIEW_INTERVALS[entry.interval]);
      }
      entry.lastResult = 'correct';
    } else {
      entry.wrong++;
      entry.streak = 0;
      entry.interval = 0;
      entry.due = today;
      entry.inWrong = true;
      entry.lastResult = 'wrong';
      entry.lastWrongType = question.type;
    }
    entry.lastDay = today;
    entry.lastAnswer = Date.now();

    const day = ensureDaily(today);
    day.answered++;
    if (correct) day.correct++;
    if (wasNew) day.newWords++;

    const modeStat = ensureModeStat(session.mode);
    modeStat.answered++;
    if (correct) modeStat.correct++;

    // 累计经验不降到 0 以下；正确答案给正反馈，错误答案真实扣分。
    const beforeXp = Math.max(0, Number(state.xp) || 0);
    state.xp = Math.max(0, beforeXp + xpDelta);
    const applied = state.xp - beforeXp;
    day.xp = Math.max(0, (Number(day.xp) || 0) + applied);
    modeStat.xp = Math.max(0, (Number(modeStat.xp) || 0) + applied);
    tickPet({ announce: true });
    return { xp: applied, xpDelta: xpDelta, wasNew: wasNew, wasDue: wasDue };
  }

  function leaveSession() {
    stopSessionTimer();
    cancelSpeech();
    activeSession = null;
    if (parseRoute() === 'session') {
      location.hash = '#/practice';
    } else {
      renderApp();
    }
  }

  function finishSession(reason) {
    const session = activeSession;
    if (!session || session.status !== 'active') return;
    stopSessionTimer();
    cancelSpeech();
    session.status = 'done';
    session.endReason = reason || 'complete';
    session.finishedAt = Date.now();
    session.isRecord = false;

    if (session.mode === 'timed') {
      if (session.correct > state.best.timed) {
        state.best.timed = session.correct;
        session.isRecord = true;
      }
    } else if (session.mode === 'survival') {
      if (session.score > state.best.survival) {
        state.best.survival = session.score;
        session.isRecord = true;
      }
    }

    if (session.answered > 0) {
      ensureModeStat(session.mode).sessions++;
      saveState();
    }
    renderChrome();
    renderSession();
    window.scrollTo(0, 0);
  }

  function nextQuestion() {
    const session = activeSession;
    if (!session || session.status !== 'active') return;
    const q = session.current;
    if (!q || !q.answered || session.mode === 'timed') return;
    if (session.pendingFinish) {
      finishSession('lives');
      return;
    }
    session.index++;
    if (session.index >= session.queue.length) {
      finishSession('complete');
      return;
    }
    presentQuestion(session);
  }

  function presentQuestion(session) {
    if (!session || activeSession !== session || session.status !== 'active') return;
    if (session.index >= session.queue.length) {
      if (session.mode === 'timed') {
        session.queue = timedQueue(session);
        session.index = 0;
      } else {
        finishSession('complete');
        return;
      }
    }
    const word = session.queue[session.index];
    if (!word) {
      finishSession('complete');
      return;
    }
    if (session.mode === 'timed') trackRecent(session, word);
    const type = chooseQuestionType(session, word);
    session.current = makeQuestion(word, type, session);
    session.current.isRetry = Array.isArray(session.retryAtIndices) && session.retryAtIndices.indexOf(session.index) >= 0;
    renderSession();
    autoSpeakCurrent(session);
  }

  function selectOption(index) {
    const session = activeSession;
    if (!session || session.status !== 'active') return;
    const q = session.current;
    if (!q || q.answered || q.type === 'spell') return;
    if (!Number.isInteger(index) || index < 0 || index >= q.options.length) return;
    const selected = q.options[index];
    answerCurrentQuestion(index === q.answerIndex, q.labelFor(selected), index);
  }

  function submitSpell() {
    const session = activeSession;
    if (!session || session.status !== 'active') return;
    const q = session.current;
    if (!q || q.answered || q.type !== 'spell') return;
    const input = $('#spellInput');
    const value = input ? input.value : '';
    if (!normalizeSpelling(value)) {
      showToast('先输入拼写再提交', 'info');
      if (input) input.focus();
      return;
    }
    const normalized = normalizeSpelling(value);
    const compact = normalized.replace(/[\s-]+/g, '');
    const answers = spellingAnswers(q.word.w);
    const targets = targetSpellings(q.word.w);
    const correct = answers.indexOf(normalized) >= 0 || answers.indexOf(compact) >= 0;
    q.spellingVariant = correct && targets.indexOf(normalized) < 0 && targets.indexOf(compact) < 0;
    answerCurrentQuestion(correct, value.trim(), null);
  }

  function startSession(mode, opts) {
    if (!MODE_META[mode]) return;
    if (activeSession && activeSession.status === 'active') {
      showToast('还有一组练习正在进行，先完成或退出它吧', 'info');
      return;
    }
    const options = opts || {};
    const active = activeWords();
    let words = [];
    if (Array.isArray(options.ids) && options.ids.length) {
      words = options.ids.map(wordById).filter(Boolean);
    } else if (mode === 'new') {
      const remaining = newRemainingToday();
      if (remaining <= 0) {
        showToast('今日新词目标已经达成，可以去复习或自由练习', 'check');
        return;
      }
      const unseen = unseenIdsActive();
      if (!unseen.length) {
        showToast('当前范围内的单词都已经学过了', 'check');
        return;
      }
      words = unseen.slice(0, Math.min(remaining, state.settings.dailyNew)).map((id) => wordById(id)).filter(Boolean);
    } else if (mode === 'review') {
      const due = shuffle(dueIdsActive());
      if (!due.length) {
        showToast('暂时没有到期的复习词，去学几个新词或自由练一组吧', 'info');
        return;
      }
      words = due.slice(0, MAX_REVIEW).map((id) => wordById(id)).filter(Boolean);
    } else if (mode === 'wrongs') {
      const ids = wrongIdsActive();
      if (!ids.length) {
        showToast('错题本还是空的，先去练几组吧', 'info');
        return;
      }
      words = ids.slice(0, MAX_WRONGS).map((id) => wordById(id)).filter(Boolean);
    } else if (mode === 'cloze') {
      const eligible = active.filter((item) => findClozeMatch(item.e, item.w));
      if (!eligible.length) {
        showToast('当前范围内暂时没有可用的例句填空题', 'info');
        return;
      }
      words = sample(eligible, Math.min(10, eligible.length));
    } else if (mode === 'spell') {
      const eligible = active.filter((item) => /^[A-Za-z][A-Za-z'-]*$/.test(item.w));
      words = sample(eligible.length ? eligible : active, Math.min(10, (eligible.length ? eligible : active).length));
    } else if (mode === 'survival') {
      words = sample(active, Math.min(SURVIVAL_QUESTIONS, active.length));
    } else if (mode === 'timed') {
      words = sample(active, Math.min(120, active.length));
    } else {
      words = sample(active, Math.min(10, active.length));
    }

    if (!words.length) {
      showToast('当前范围内还没有可练习的单词，请先切换学习范围', 'info');
      return;
    }

    closeModal();
    stopSessionTimer();
    cancelSpeech();
    const session = {
      id: Date.now(),
      mode: mode,
      queue: words,
      index: 0,
      current: null,
      total: mode === 'timed' ? 0 : words.length,
      correct: 0,
      wrong: 0,
      answered: 0,
      xp: 0,
      score: 0,
      streak: 0,
      maxStreak: 0,
      lives: 3,
      timeLeft: TIMED_SECONDS,
      status: 'active',
      startedAt: Date.now(),
      finishedAt: 0,
      endReason: '',
      review: [],
      reviewExpanded: false,
      pendingFinish: false,
      isRecord: false,
      timerStarted: false,
      timerId: null,
      transitionTimer: null,
      recent: new Set(),
      retryAtIndices: [],
      sourceOpts: options.ids ? { ids: options.ids.slice() } : null
    };
    activeSession = session;
    lastAutoSpoken = '';
    if (parseRoute() !== 'session') location.hash = '#/session';
    // Enter the session synchronously so the first pronunciation starts inside
    // the button-click gesture; mobile browsers may block audio played later.
    enterSessionView(session);
  }

  function enterSessionView(session) {
    if (!session || activeSession !== session) return;
    ui.route = 'session';
    window.scrollTo(0, 0);
    renderChrome();
    if (!session.current) {
      presentQuestion(session);
    } else {
      renderSession();
      autoSpeakCurrent(session);
    }
  }

  /* ----------------------------- Session views ----------------------------- */

  function quizTagsHtml(session, q) {
    const tags = [];
    if (q) tags.push('<span class="pill">' + (QUESTION_LABELS[q.type] || '练习') + '</span>');
    if (q && q.isRetry) tags.push('<span class="pill pill--retry">再答一次</span>');
    tags.push('<span class="pill pill--cet' + (q && q.word.l === 6 ? '6' : '4') + '">' + (q ? levelLabel(q.word) : LEVELS[currentLevel()].label) + '</span>');
    return tags.join('');
  }

  function quizPromptHtml(q, session) {
    const word = q.word;
    const speakButton = '<button type="button" class="quiz-speak" data-action="speak" data-id="' + word.id + '" aria-label="播放发音" title="播放发音">' + icon('volume') + '</button>';

    if (q.type === 'choice-en') {
      return (
        '<p class="quiz-eyebrow">看到单词，选出正确的中文释义</p>' +
        '<div class="quiz-word">' + escapeHtml(word.w) + '</div>' +
        '<div class="quiz-ipa-line"><span>' + escapeHtml(word.p) + '</span>' + speakButton + '</div>'
      );
    }
    if (q.type === 'choice-cn') {
      return (
        '<p class="quiz-eyebrow">根据中文释义，选出正确的英文单词</p>' +
        '<div class="quiz-word quiz-word--cn">' + escapeHtml(word.d) + '</div>' +
        '<div class="quiz-def-sub"><span>从四个英文选项中找出它</span></div>'
      );
    }
    if (q.type === 'spell') {
      const typed = q.answered ? (q.userAnswerLabel || '') : '';
      const inputClass = 'spell-input' + (q.answered ? (q.correct ? ' is-correct' : ' is-wrong') : '');
      return (
        '<p class="quiz-eyebrow">根据释义拼出单词，可以先听发音</p>' +
        '<div class="quiz-def">' + escapeHtml(word.d) + '</div>' +
        '<div class="quiz-ipa-line"><span>' + escapeHtml(word.p) + '</span>' + speakButton + '</div>' +
        '<form class="spell-form" id="spellForm" autocomplete="off" novalidate>' +
          '<input class="' + inputClass + '" id="spellInput" type="text" value="' + escapeAttr(typed) + '" placeholder="在这里输入单词…" aria-label="输入单词拼写" autocapitalize="none" autocorrect="off" spellcheck="false"' + (q.answered ? ' disabled' : '') + '>' +
          '<div class="spell-actions"><button type="submit" class="spell-submit"' + (q.answered ? ' disabled' : '') + '>提交答案</button></div>' +
          '<div class="spell-hint-row"><span class="spell-hint">' + icon('info', 'icon--sm') + ' 输入后按 Enter 提交 · 不区分大小写</span></div>' +
        '</form>'
      );
    }
    if (q.type === 'listen') {
      const reveal = q.answered
        ? '<div class="quiz-word quiz-word-reveal">' + escapeHtml(word.w) + '</div><div class="quiz-ipa-line"><span>' + escapeHtml(word.p) + '</span></div>'
        : '';
      return (
        '<p class="quiz-eyebrow">听发音，选出正确的中文释义</p>' +
        '<button type="button" class="listen-play" data-action="replay-audio" aria-label="播放发音" title="点击播放">' + icon('volume') + '</button>' +
        '<p class="listen-hint">' + icon('info') + ' 可以重复播放，不限次数</p>' +
        reveal
      );
    }
    const raw = String(word.e || '');
    const match = findClozeMatch(raw, word.w);
    let sentenceHtml = escapeHtml(raw);
    if (match) {
      const gapClass = 'cloze-gap' + (q.answered ? ' is-filled' + (q.correct ? '' : ' is-wrong') : '');
      const gapText = q.answered ? escapeHtml(word.w) : '____';
      sentenceHtml = escapeHtml(raw.slice(0, match.start)) + '<span class="' + gapClass + '">' + gapText + '</span>' + escapeHtml(raw.slice(match.end));
    }
    return (
      '<p class="quiz-eyebrow">选出最适合横线的单词</p>' +
      (word.frag ? '<p class="cloze-frag-note">' + icon('info', 'icon--sm') + ' 真题语境片段 · 原句为节选，不一定是完整句</p>' : '') +
      '<p class="cloze-sentence">' + sentenceHtml + '</p>' +
      (q.answered && word.t ? '<p class="cloze-translation">译文：' + escapeHtml(word.t) + '</p>' : '')
      + (!q.answered ? '<p class="cloze-hint">先根据上下文判断词义，作答后再显示整句译文。</p>' : '')
    );
  }

  function optionsHtml(q) {
    if (q.type === 'spell') return '';
    const useWordOptions = q.type === 'choice-cn' || q.type === 'cloze';
    const buttons = q.options.map(function (option, index) {
      const label = q.labelFor(option);
      let cls = 'option-btn' + (useWordOptions ? ' option-btn--word' : '');
      let mark = '';
      if (q.answered) {
        if (index === q.answerIndex) {
          cls += ' is-correct';
          mark = icon('check');
        } else if (index === q.selectedIndex) {
          cls += ' is-wrong';
          mark = icon('x');
        } else {
          cls += ' is-dim';
        }
      }
      return (
        '<button type="button" class="' + cls + '" data-option="' + index + '"' + (q.answered ? ' disabled' : '') + ' aria-label="选项 ' + LETTERS[index] + '：' + escapeAttr(label) + '">' +
          '<span class="option-key">' + LETTERS[index] + '</span>' +
          (useWordOptions && primaryPos(option) ? '<span class="pos-tag option-pos">' + escapeHtml(primaryPos(option) + '.') + '</span>' : '') +
          '<span class="option-text">' + escapeHtml(label) + '</span>' +
          '<span class="option-mark">' + mark + '</span>' +
        '</button>'
      );
    }).join('');
    return '<div class="options-grid" role="group" aria-label="选项">' + buttons + '</div>';
  }

  function feedbackHtml(q, session) {
    const correct = !!q.correct;
    const word = q.word;
    let detail = '<b>' + escapeHtml(word.w) + '</b> · ' + escapeHtml(word.d);
    if (!correct && q.userAnswerLabel) detail += '<br>你的答案：' + escapeHtml(q.userAnswerLabel);
    if (q.spellingVariant) detail += '<br><span class="feedback-note">英美拼写变体也判正确；考试时请记得使用考纲词形「' + escapeHtml(word.w) + '」。</span>';
    if (word.note) detail += '<br><span class="feedback-note">' + escapeHtml(word.note) + '</span>';
    if (session.mode === 'new' || !correct) {
      detail += '<br>' + (word.frag ? '<span class="frag-inline">真题片段</span> ' : '') + escapeHtml(word.e) + '<br>' + escapeHtml(word.t);
    }
    let xp = '';
    if (q.xpDelta > 0) {
      xp = '<span class="feedback-xp">+' + q.xpDelta + ' XP</span>';
    } else if (q.xpDelta < 0) {
      const floorNote = q.xpGained === 0 ? '（已扣至 0）' : (q.xpGained !== q.xpDelta ? '（实际 ' + q.xpGained + '）' : '');
      xp = '<span class="feedback-xp feedback-xp--penalty">−' + Math.abs(q.xpDelta) + ' XP' + floorNote + '</span>';
    } else if (q.isRetry) {
      xp = '<span class="feedback-xp feedback-xp--gentle">订正练习 · 不重复计分</span>';
    } else if (!correct && state.settings.gentleXp) {
      xp = '<span class="feedback-xp feedback-xp--gentle">宽容模式 · 本题 0 XP</span>';
    }
    const label = isLastQuestion(session) ? '查看结果' : '下一题';
    return (
      '<div class="feedback feedback--' + (correct ? 'correct' : 'wrong') + '" role="status">' +
        '<div class="feedback-icon">' + icon(correct ? 'check' : 'x') + '</div>' +
        '<div class="feedback-copy"><strong>' + (q.isRetry ? (correct ? '订正正确，记住它' : '再记一遍，别急') : (correct ? '答对了' : '再记一遍')) + xp + '</strong><p>' + detail + '</p></div>' +
        '<button type="button" class="feedback-next" data-action="next-question">' + label + icon('arrowRight') + '</button>' +
      '</div>'
    );
  }

  function sessionMeta(session) {
    if (session && session.sourceOpts && Array.isArray(session.sourceOpts.ids) && session.sourceOpts.ids.length) {
      return {
        label: '单词特训',
        icon: 'target',
        tint: 'green',
        desc: '只练选中的这个词，答对或答错都能立刻看到解析'
      };
    }
    return MODE_META[session.mode] || MODE_META['choice-en'];
  }

  function sessionPageHtml(session) {
    const q = session.current;
    if (!q) return '<div class="session-page"></div>';
    const meta = sessionMeta(session);
    let statusHtml = '';
    if (session.mode === 'timed') {
      statusHtml =
        '<span class="status-chip status-chip--timer" id="sessionTimerChip">' + icon('timer') + '<span id="sessionTimer">' + Math.max(0, Math.ceil(session.timeLeft)) + 's</span></span>' +
        '<span class="status-chip status-chip--score">' + icon('target') + '<span>答对 ' + session.correct + '</span></span>';
    } else if (session.mode === 'survival') {
      statusHtml =
        '<span class="hearts" aria-label="剩余 ' + session.lives + ' 条命">' +
          [0, 1, 2].map((i) => '<span class="heart' + (i < session.lives ? '' : ' is-lost') + '">' + icon('heart') + '</span>').join('') +
        '</span>' +
        '<span class="status-chip status-chip--score">' + icon('flame') + '<span>' + session.score + ' 分</span></span>';
    } else {
      statusHtml = '<span class="status-chip status-chip--score">' + icon('target') + '<span>' + Math.min(session.index + 1, session.total) + ' / ' + session.total + '</span></span>';
    }

    let progress = '';
    if (session.mode === 'timed') {
      progress = '<div class="session-progress is-timer" id="sessionProgress"><span id="sessionTimerBar" style="width:' + Math.max(0, Math.min(100, (session.timeLeft / TIMED_SECONDS) * 100)) + '%"></span></div>';
    } else {
      const done = session.index + (q.answered ? 1 : 0);
      const pct = session.total ? Math.max(0, Math.min(100, (done / session.total) * 100)) : 0;
      progress = '<div class="session-progress" id="sessionProgress"><span style="width:' + pct + '%"></span></div>';
    }

    const stepText = session.mode === 'timed'
      ? ' TIMED · 第 ' + (session.answered + 1) + ' 题'
      : session.mode === 'survival'
        ? ' SURVIVAL · 第 ' + (session.index + 1) + ' / ' + session.total + ' 题'
        : ' SESSION · 第 ' + (session.index + 1) + ' / ' + session.total + ' 题';
    const cardClass = 'quiz-card' + (session.mode === 'timed' ? ' timed-card' : '');
    const flash = session.mode === 'timed'
      ? '<div class="timed-flash' + (q.answered ? ' is-' + (q.correct ? 'correct' : 'wrong') : '') + '"></div>'
      : '';
    const footNote = session.mode === 'timed'
      ? '60 秒内尽量多答对，答错不扣分。'
      : session.mode === 'survival'
        ? '三条命，答错扣一颗心；连对越多，单题得分越高。'
        : '答错的词会自动加入错题本，答对后会按间隔安排复习。';
    return (
      '<div class="session-page">' +
        '<header class="session-top">' +
          '<div class="session-id">' +
            '<button type="button" class="icon-btn" data-action="exit-session" aria-label="退出本组练习" title="退出本组">' + icon('arrowLeft') + '</button>' +
            '<div class="session-id-text"><span>' + escapeHtml(meta.label) + '</span><strong>' + escapeHtml(meta.desc || meta.label) + '</strong></div>' +
          '</div>' +
          '<div class="session-status">' + statusHtml + '</div>' +
        '</header>' +
        progress +
        '<section class="' + cardClass + '" id="quizCard">' +
          flash +
          '<div class="quiz-head">' +
            '<span class="quiz-step">' + stepText + '</span>' +
            '<div class="quiz-tags">' + quizTagsHtml(session, q) + '</div>' +
          '</div>' +
          '<div class="quiz-prompt' + (q.type === 'listen' ? ' quiz-prompt--listening' : '') + '">' + quizPromptHtml(q, session) + '</div>' +
          optionsHtml(q) +
          (q.answered && session.mode !== 'timed' ? feedbackHtml(q, session) : '') +
        '</section>' +
        '<div class="quiz-footnote">' + icon('info') + '<span>' + footNote + '</span></div>' +
      '</div>'
    );
  }

  function resultStatHtml(label, value, unit) {
    return '<div class="result-stat"><span>' + label + '</span><strong>' + value + (unit ? '<small>' + unit + '</small>' : '') + '</strong></div>';
  }

  function resultTitleText(session, accuracy) {
    if (session.mode === 'timed') {
      if (session.isRecord) return '时间到！刷新了个人最佳';
      if (accuracy >= 80) return '时间到！这轮手感火热';
      return '时间到！下一轮再快一点';
    }
    if (session.mode === 'survival') {
      if (session.lives > 0 && session.answered >= session.total) return '闯关成功，三颗心全部守住';
      if (session.isRecord) return '刷新纪录！三条命走得更远了';
      return '三条命用完了，下次再来';
    }
    if (accuracy >= 90) return '漂亮！这一组几乎全对';
    if (accuracy >= 75) return '稳稳拿下，手感正好';
    if (accuracy >= 50) return '有进步，再练一组就熟了';
    return '别急，错词已经帮你收好';
  }

  function resultReviewHtml(session) {
    if (!session.review.length) return '';
    const visible = session.reviewExpanded ? session.review : session.review.slice(0, 6);
    const rows = visible.map(function (item) {
      return (
        '<div class="review-row">' +
          '<div class="review-word"><strong>' + escapeHtml(item.word.w) + '</strong><span>' + escapeHtml(item.word.p) + '</span></div>' +
          '<div class="review-answer">' + escapeHtml(item.word.d) + '<small>你的答案：' + escapeHtml(item.userAnswer) + '</small></div>' +
        '</div>'
      );
    }).join('');
    const more = session.review.length > 6
      ? (session.reviewExpanded
          ? '<button type="button" class="btn btn--soft btn--sm result-review-more-btn" data-action="toggle-result-review">收起错词</button>'
          : '<button type="button" class="btn btn--soft btn--sm result-review-more-btn" data-action="toggle-result-review">展开全部 ' + session.review.length + ' 个错词</button>')
      : '';
    return (
      '<section class="result-review">' +
        '<h2>' + icon('rotate') + '本组错词<span class="pill pill--wrong">' + session.review.length + '</span></h2>' +
        '<p>这些词已经收进错题本，答对一次就会移出。</p>' +
        '<div class="review-list">' + rows + '</div>' +
        more +
      '</section>'
    );
  }

  function resultPageHtml(session) {
    const meta = sessionMeta(session);
    const total = session.answered;
    const accuracy = total ? Math.round((session.correct / total) * 100) : 0;
    const duration = formatDuration(Date.now() - session.startedAt);
    const low = accuracy < 60;
    let scoreValue = session.correct;
    let scoreUnit = '题';
    let scoreLabel = '答对题数';
    if (session.mode === 'survival') {
      scoreValue = session.score;
      scoreUnit = '分';
      scoreLabel = '闯关得分';
    }
    let sub = '';
    if (session.mode === 'timed') {
      sub = '60 秒里你答了 ' + session.answered + ' 题，答对 ' + session.correct + ' 题。' +
        (session.isRecord ? '刷新了个人最佳！' : (state.best.timed > 0 ? '个人最佳：' + state.best.timed + ' 题。' : '第一次挑战，已经记下成绩。'));
    } else if (session.mode === 'survival') {
      sub = '一路走到第 ' + session.answered + ' 题，答对 ' + session.correct + ' 题，最高连对 ' + session.maxStreak + ' 题。' +
        (session.isRecord ? '刷新了个人最佳！' : (state.best.survival > 0 ? '个人最佳：' + state.best.survival + ' 分。' : ''));
    } else if (session.mode === 'new') {
      sub = '这组新学了 ' + session.answered + ' 个词，用时 ' + duration + '。答对的词会在 1 天后进入复习计划。';
    } else if (session.mode === 'review') {
      sub = '这组复习了 ' + session.answered + ' 个到期词，用时 ' + duration + '。答对的词已经按间隔安排了下次复习。';
    } else if (session.sourceOpts && session.sourceOpts.ids && session.sourceOpts.ids.length) {
      sub = '这组特训了 ' + session.answered + ' 个词，答对 ' + session.correct + ' 个，用时 ' + duration + '。';
    } else if (session.mode === 'wrongs') {
      sub = '这组重练了 ' + session.answered + ' 个错词，答对 ' + session.correct + ' 个，用时 ' + duration + '。';
    } else {
      sub = '这组共 ' + session.answered + ' 题，用时 ' + duration + '。';
    }

    let stats = '';
    if (session.mode === 'survival') {
      stats = resultStatHtml('正确率', accuracy, '%') + resultStatHtml('最高连对', session.maxStreak, '题') + resultStatHtml('净经验', signedXp(session.xp), 'XP');
    } else {
      stats = resultStatHtml('正确率', accuracy, '%') + resultStatHtml('答错', session.wrong, '题') + resultStatHtml('净经验', signedXp(session.xp), 'XP');
    }

    let badgeIcon = meta.icon || 'check';
    if (session.mode === 'timed') badgeIcon = 'timer';
    else if (session.mode === 'survival') badgeIcon = 'heart';
    return (
      '<div class="session-page session-page--result">' +
        '<section class="result-card' + (session.isRecord ? ' is-record' : '') + '">' +
          '<div class="result-badge' + (low ? ' is-miss' : '') + '">' + icon(badgeIcon) + '</div>' +
          '<div class="result-kicker">' + escapeHtml(meta.label) + ' · ' + (session.endReason === 'time' ? '时间到' : '本组完成') + '</div>' +
          '<h1 class="result-title">' + escapeHtml(resultTitleText(session, accuracy)) + '</h1>' +
          '<p class="result-sub">' + escapeHtml(sub) + '</p>' +
          '<div class="result-score-line"><strong>' + scoreValue + '</strong><span>' + scoreUnit + '</span></div>' +
          '<div class="result-score-label">' + scoreLabel + '</div>' +
          '<div class="result-stats">' + stats + '</div>' +
          '<div class="result-actions">' +
            '<button type="button" class="btn btn--primary" data-action="retry-session">' + icon('refresh') + '再来一组</button>' +
            '<button type="button" class="btn btn--soft" data-action="navigate" data-route="mistakes">' + icon('rotate') + '看看错题本</button>' +
            '<button type="button" class="btn btn--soft" data-action="navigate" data-route="practice">' + icon('target') + '返回练习场</button>' +
          '</div>' +
        '</section>' +
        resultReviewHtml(session) +
      '</div>'
    );
  }

  function renderSession() {
    const session = activeSession;
    const main = $('#main');
    if (!main) return;
    if (!session) {
      main.innerHTML = '';
      return;
    }
    if (session.status === 'done') {
      main.innerHTML = resultPageHtml(session);
      return;
    }
    if (!session.current) {
      main.innerHTML = '';
      return;
    }
    main.innerHTML = sessionPageHtml(session);
    if (session.mode === 'timed') startSessionTimer(session);
    const q = session.current;
    if (q.type === 'spell' && !q.answered) {
      window.requestAnimationFrame(function () {
        const input = $('#spellInput');
        if (input && activeSession === session && session.current === q) {
          try { input.focus({ preventScroll: true }); } catch (err) { input.focus(); }
        }
      });
    }
  }

  /* ----------------------------- Audiobooks ----------------------------- */

  function hasBookForRoute(bookId) {
    return BOOK_BY_ID.has(bookId) || (booksLoadState !== 'ready' && BOOK_INDEX_BY_ID.has(bookId));
  }

  function adoptFullBooks(rawBooks) {
    if (!Array.isArray(rawBooks) || !rawBooks.length) return false;
    BOOKS = rawBooks;
    BOOK_BY_ID = new Map(BOOKS.map((book) => [book.id, book]));
    booksLoadState = 'ready';
    booksLoadPromise = null;
    state.books = normalizeBooksProgress(state.books, BOOKS);
    return true;
  }

  function loadAllBooks() {
    if (booksLoadState === 'ready' && BOOKS.length) return Promise.resolve(true);
    if (booksLoadPromise) return booksLoadPromise;
    if (Array.isArray(window.CIJIE_BOOKS) && window.CIJIE_BOOKS.length) {
      adoptFullBooks(window.CIJIE_BOOKS);
      return Promise.resolve(true);
    }
    booksLoadState = 'loading';
    booksLoadPromise = new Promise(function (resolve) {
      let settled = false;
      function finish(ok) {
        if (settled) return;
        settled = true;
        if (!ok) booksLoadState = 'error';
        booksLoadPromise = null;
        resolve(ok);
      }
      const script = document.createElement('script');
      script.src = AUDIOBOOKS_FULL_URL;
      script.async = true;
      script.dataset.audiobooksLoader = 'true';
      script.onload = function () {
        if (script.parentNode) script.parentNode.removeChild(script);
        finish(adoptFullBooks(window.CIJIE_BOOKS));
      };
      script.onerror = function () {
        if (script.parentNode) script.parentNode.removeChild(script);
        finish(false);
      };
      document.head.appendChild(script);
    });
    return booksLoadPromise;
  }

  function booksStateHtml(route) {
    if (booksLoadState === 'error') {
      return '<div class="empty books-state" role="alert"><h3>有声书暂时没有加载出来</h3>' +
        '<p>首页和背词功能不受影响。请检查网络后再试一次。</p>' +
        '<button type="button" class="btn btn--primary" data-action="retry-books">重新加载有声书' + icon('refresh', 'icon--sm') + '</button></div>';
    }
    return '<div class="empty books-state" role="status" aria-live="polite"><h3>' +
      (route === 'reader' ? '正在打开这本有声书…' : '正在打开有声书架…') +
      '</h3><p>正在加载完整故事、角色朗读与语境验收，请稍候。</p></div>';
  }

  function loadBooksForCurrentRoute() {
    loadAllBooks().then(function () {
      if (ui.route !== 'audiobooks' && ui.route !== 'reader') return;
      renderChrome();
      renderCurrentRoute();
    });
  }

  function retryBooksLoad() {
    if (booksLoadState === 'loading' || booksLoadState === 'ready') return;
    booksLoadState = 'idle';
    booksLoadPromise = null;
    renderCurrentRoute();
  }

  const READER_RATES = [0.8, 1, 1.2];
  const BOOK_COVER_ART = {
    seaside: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="158" cy="42" r="20"/><path d="M150 13v9M150 62v9M129 42h9M178 42h9M137 21l7 7M172 56l7 7M179 21l-7 7M144 56l-7 7"/><path d="M20 122c16-10 32-10 48 0s32 10 48 0 32-10 48 0 20 10 36 0"/><path d="M30 139c14-7 28-7 42 0s28 7 42 0 28-7 42 0 18 7 30 0" opacity=".55"/><path d="M50 109c-11-3-17-11-16-21 8 3 14 10 16 21z"/><path d="M56 107h36v16h-8v10h-8v-10H70v10h-8v-10h-6z"/><path d="M92 101c1-6 6-10 13-10 7 0 12 4 14 9l10 3-2 8h-12c-2 5-7 8-13 8H92z"/><path d="M105 100c1-2 3-2 4 0"/></svg>',
    moon: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M146 20a38 38 0 1 0 34 56 32 32 0 0 1-34-56z"/><path d="M32 28v10M27 33h10M74 66v8M70 70h8" opacity=".8"/><path d="M22 149h176"/><path d="M30 128v21M49 128v21M68 128v21M87 128v21M106 128v21M125 128v21M144 128v21M163 128v21M182 128v21" opacity=".6"/><path d="M20 128c30-16 62-16 94 0 24-13 50-13 76 0v6H20z"/><path d="M72 128v-25M72 111c-13-5-18-15-17-27 13 4 19 14 17 27zM72 116c12-4 21-13 23-24-13 3-21 11-23 24z" opacity=".85"/></svg>',
    candle: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M86 149h48v10H86zM97 149V82h26v67"/><path d="M105 82v-9h10v9"/><path d="M110 67c-13-15 4-22 4-35 15 13 19 25 7 35-4 4-8 4-11 0z"/><path d="M110 58c-5-6 2-10 2-15 6 6 8 11 2 15-1 2-3 2-4 0z" opacity=".6"/><path d="M55 72c12-8 26-8 38 0M127 72c12-8 26-8 40 0" opacity=".45"/><path d="M38 149h152"/><path d="M55 151c-11-16-8-27-3-36M166 151c11-16 8-27 3-36" opacity=".75"/></svg>',
    fire: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M112 36c8 22 28 30 28 54 0 21-12 38-28 38s-28-17-28-38c0-14 7-22 12-32 3 10 8 12 10 6 2-10-2-18 6-28z"/><path d="M112 96c8 0 13 8 13 17 0 9-6 15-13 15s-13-6-13-15c0-9 5-11 9-17z" opacity=".55"/><path d="M70 138l86 16M156 138l-86 16"/><path d="M64 146h94" opacity=".6"/><path d="M143 38l4 9M176 54l-2 8M80 44l-6 8M42 114c6-8 14-9 22-4" opacity=".55"/></svg>',
    woods: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M24 149h174"/><path d="M42 149V82M42 107 30 96M42 118l13-11"/><path d="M70 149V57M70 78 57 65M70 91l15-13"/><path d="M101 149V88M101 108l-11-10"/><path d="M138 149V66M138 86l13-12M138 103l-11-10"/><path d="M174 149V82M174 100l-11-10"/><path d="M118 149c9-25 24-42 43-55M26 132l20-10M150 128l34-13" opacity=".45"/><path d="M80 133c5-3 10-3 15 0s10 3 15 0" opacity=".6"/></svg>',
    rail: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 150 96 66M208 150 124 66"/><path d="M32 142h160M43 131h137M53 121h116M63 112h96M72 104h78M80 97h62M87 90h48M93 84h36M99 78h24"/><path d="M170 118l10 10-10 10-10-10z"/><circle cx="170" cy="128" r="4" opacity=".6"/></svg>',
    clock: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="152" cy="52" r="34"/><circle cx="152" cy="52" r="26" opacity=".35"/><path d="M152 32v22l12 7"/><path d="M152 11v8M152 85v8M112 52h8M184 52h8"/><path d="M30 132c22-10 42-9 62 1 20-10 40-11 62-1v14c-22-10-42-9-62 1-20-10-40-11-62-1z"/><path d="M92 133v14"/><path d="M130 100c-14 10-22 20-24 32"/></svg>',
    train: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="56" y="30" width="98" height="82" rx="15"/><path d="M56 80h98"/><rect x="70" y="43" width="28" height="24" rx="5"/><rect x="112" y="43" width="28" height="24" rx="5"/><circle cx="80" cy="115" r="9"/><circle cx="132" cy="115" r="9"/><path d="M30 140h160M48 150h124"/><path d="M174 60h12M174 74h20M16 92h18"/></svg>',
    garden: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M110 146V82"/><path d="M110 112c-22 0-34-12-38-30 22 0 35 12 38 30z"/><path d="M110 98c20-2 32-14 36-32-22 0-34 12-36 32z"/><circle cx="110" cy="58" r="20"/><circle cx="110" cy="58" r="9"/><path d="M110 38c-8-12-4-22 0-28 4 6 8 16 0 28z"/><path d="M132 52c10-10 20-12 28-10-4 8-12 16-28 10z"/><path d="M88 52c-10-10-20-12-28-10 4 8 12 16 28 10z"/><path d="M32 146h156"/></svg>',
    lighthouse: '<svg viewBox="0 0 220 170" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M98 140 106 62h28l8 78"/><path d="M100 78h40M98 96h44"/><rect x="104" y="44" width="32" height="18" rx="4"/><path d="M120 30v14M84 44 30 26M156 44l54-18M84 58 34 78M156 58l50 20" opacity=".55"/><path d="M40 140c12-8 24-8 36 0s24 8 36 0 24-8 36 0 20 8 32 0"/><path d="M24 154c14-7 28-7 42 0s28 7 42 0 28-7 42 0 22 7 34 0" opacity=".45"/></svg>'
  };

  function bookCoverArt(motif) {
    return '<div class="ab-art" aria-hidden="true">' + (BOOK_COVER_ART[motif] || BOOK_COVER_ART.clock) + '</div>';
  }

  function bookUnit(book) {
    return book && book.kind === 'classic' ? '篇' : '集';
  }

  function bookSourceHtml(book) {
    if (book.kind !== 'classic') {
      return '<p class="reader-source"><span>原创多角色短剧</span><i></i><span>英文与中文均为站内原创</span></p>' +
        '<p class="reader-translation-note">配音由神经网络多角色语音合成，非真人录音。</p>';
    }
    const source = book.source || {};
    const author = book.author || 'Anton Chekhov';
    const url = typeof source.url === 'string' && source.url.indexOf('https://www.gutenberg.org/') === 0 ? source.url : '';
    const parts = ['<span>' + escapeHtml(author) + ' 著</span>'];
    if (source.translator) parts.push('<span lang="en">' + escapeHtml(source.translator) + ' 英译</span>');
    if (source.pg) {
      const label = 'Project Gutenberg #' + escapeHtml(String(source.pg));
      parts.push(url
        ? '<a href="' + escapeAttr(url) + '" target="_blank" rel="noopener noreferrer">' + label + icon('arrowUpRight', 'icon--sm') + '</a>'
        : '<span>' + label + '</span>');
    }
    return '<p class="reader-source">' + parts.join('<i></i>') + '</p>' +
      '<p class="reader-translation-note">英文为所选 Gutenberg 版本全文；中文为机器翻译辅助的站内参考译文，未经人工逐句校订；配音由神经网络多角色语音合成，非真人录音。</p>';
  }

  function formatClockTime(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));
    return Math.floor(total / 60) + ':' + pad2(total % 60);
  }

  function formatBookDuration(seconds) {
    const total = Math.max(1, Math.round(Number(seconds) || 0));
    if (total < 60) return total + ' 秒';
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return mins + ' 分' + (secs ? ' ' + secs + ' 秒' : '钟');
  }

  function bookWordLevel(book) {
    return book && book.level === 'cet6' ? 6 : 4;
  }

  function findWordInBook(book, value) {
    const key = String(value || '').toLowerCase();
    if (!key) return null;
    const preferred = book ? bookWordLevel(book) : null;
    let fallback = null;
    for (const word of WORDS) {
      if (String(word.w || '').toLowerCase() !== key) continue;
      if (word.l === preferred) return word;
      if (!fallback) fallback = word;
    }
    return fallback || WORD_BY_TEXT.get(key) || null;
  }

  const READER_GLOSSARY_URL = 'data/audiobooks-glossary.js?v=1.10';
  let readerGlossaryPromise = null;
  let readerLookupSeq = 0;
  const READER_IRREGULAR = {
    am: 'be', is: 'be', are: 'be', was: 'be', were: 'be', been: 'be', being: 'be',
    has: 'have', had: 'have', having: 'have', does: 'do', did: 'do', done: 'do',
    went: 'go', gone: 'go', said: 'say', made: 'make', took: 'take', taken: 'take',
    came: 'come', saw: 'see', seen: 'see', knew: 'know', known: 'know',
    thought: 'think', told: 'tell', gave: 'give', given: 'give', found: 'find',
    felt: 'feel', brought: 'bring', began: 'begin', begun: 'begin', kept: 'keep',
    held: 'hold', wrote: 'write', written: 'write', stood: 'stand', heard: 'hear',
    meant: 'mean', met: 'meet', ran: 'run', paid: 'pay', sat: 'sit',
    spoke: 'speak', spoken: 'speak', led: 'lead', grew: 'grow', grown: 'grow',
    lost: 'lose', fell: 'fall', fallen: 'fall', sent: 'send', built: 'build',
    understood: 'understand', drew: 'draw', drawn: 'draw', broke: 'break',
    broken: 'break', spent: 'spend', rose: 'rise', risen: 'rise', drove: 'drive',
    driven: 'drive', bought: 'buy', wore: 'wear', worn: 'wear', chose: 'choose',
    chosen: 'choose', sought: 'seek', threw: 'throw', thrown: 'throw',
    caught: 'catch', dealt: 'deal', won: 'win', forgot: 'forget', forgotten: 'forget',
    ate: 'eat', eaten: 'eat', drank: 'drink', drunk: 'drink', sang: 'sing',
    sung: 'sing', swam: 'swim', swum: 'swim', slept: 'sleep', struck: 'strike',
    taught: 'teach', fled: 'flee', fought: 'fight', lay: 'lie', lain: 'lie',
    laid: 'lay', left: 'leave', became: 'become', children: 'child', men: 'man',
    women: 'woman', feet: 'foot', teeth: 'tooth', mice: 'mouse', geese: 'goose',
    worse: 'bad', worst: 'bad', better: 'good', best: 'good',
    "won't": 'will', "can't": 'can', "shan't": 'shall', "ain't": 'be'
  };

  function readerWordCandidates(surface) {
    const raw = String(surface || '').toLowerCase().replace(/[’]/g, "'");
    const forms = [];
    function add(form) {
      if (!form || form.length < 2 || forms.indexOf(form) >= 0) return;
      forms.push(form);
    }
    add(raw);
    if (raw.endsWith("n't")) add(raw.slice(0, -3));
    if (raw.endsWith("'s")) add(raw.slice(0, -2));
    for (const [suffix, cut] of [["'ll", 3], ["'re", 3], ["'ve", 3], ["'d", 2], ["'m", 2]]) {
      if (raw.endsWith(suffix)) add(raw.slice(0, -cut));
    }
    const bases = forms.slice();
    for (const form of bases) {
      if (READER_IRREGULAR[form]) add(READER_IRREGULAR[form]);
      if (form.endsWith('ies')) add(form.slice(0, -3) + 'y');
      if (form.endsWith('ied')) add(form.slice(0, -3) + 'y');
      if (form.endsWith('ves')) {
        add(form.slice(0, -3) + 'f');
        add(form.slice(0, -3) + 'fe');
      }
      if (form.endsWith('ing')) {
        const stem = form.slice(0, -3);
        add(stem);
        add(stem + 'e');
        if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) add(stem.slice(0, -1));
        if (form.endsWith('ying')) add(form.slice(0, -4) + 'ie');
      }
      if (form.endsWith('ed')) {
        const stem = form.slice(0, -2);
        add(stem);
        add(stem + 'e');
        if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) add(stem.slice(0, -1));
      }
      if (form.endsWith('ies') || form.endsWith('ied')) {
        add(form.slice(0, -3) + 'y');
      } else if (form.endsWith('es')) {
        add(form.slice(0, -2));
        add(form.slice(0, -1));
      } else if (form.endsWith('s') && !form.endsWith('ss')) {
        add(form.slice(0, -1));
      }
      if (form.endsWith('ier')) add(form.slice(0, -3) + 'y');
      else if (form.endsWith('er')) {
        add(form.slice(0, -2));
        add(form.slice(0, -1));
      }
      if (form.endsWith('iest')) add(form.slice(0, -4) + 'y');
      else if (form.endsWith('est')) {
        add(form.slice(0, -3));
        add(form.slice(0, -2));
      }
      if (form.endsWith('ly')) {
        add(form.slice(0, -2));
        add(form.slice(0, -2) + 'e');
      }
    }
    for (const form of forms.slice()) {
      if (READER_IRREGULAR[form]) add(READER_IRREGULAR[form]);
    }
    return forms;
  }

  function loadReaderGlossary() {
    if (window.CIJIE_READER_GLOSSARY) return Promise.resolve(window.CIJIE_READER_GLOSSARY);
    if (readerGlossaryPromise) return readerGlossaryPromise;
    readerGlossaryPromise = new Promise(function (resolve, reject) {
      const script = document.createElement('script');
      script.src = READER_GLOSSARY_URL;
      script.async = true;
      script.onload = function () {
        if (window.CIJIE_READER_GLOSSARY) resolve(window.CIJIE_READER_GLOSSARY);
        else reject(new Error('补充词典为空'));
      };
      script.onerror = function () { reject(new Error('补充词典加载失败')); };
      document.head.appendChild(script);
    }).catch(function (error) {
      readerGlossaryPromise = null;
      throw error;
    });
    return readerGlossaryPromise;
  }

  async function lookupReaderWord(surface) {
    const raw = String(surface || '').trim();
    if (!raw) return;
    const seq = ++readerLookupSeq;
    const currentBook = bookPlayer ? BOOK_BY_ID.get(bookPlayer.bookId) : null;
    if (bookPlayer && !bookPlayer.audio.paused) bookPlayer.audio.pause();
    const forms = readerWordCandidates(raw);
    for (const form of forms) {
      const found = findWordInBook(currentBook, form);
      if (found) {
        if (seq !== readerLookupSeq) return;
        openWordModal(found.id, raw);
        speak(found.w);
        return;
      }
    }
    let glossary = null;
    try {
      const loaded = await loadReaderGlossary();
      glossary = loaded && loaded.entries ? loaded.entries : loaded;
    } catch (error) {
      if (seq !== readerLookupSeq) return;
      showToast('补充词典暂时没有加载成功，请检查网络后再试', 'info');
      return;
    }
    if (seq !== readerLookupSeq) return;
    let entry = null;
    for (const form of forms) {
      if (glossary && Object.prototype.hasOwnProperty.call(glossary, form)) {
        entry = glossary[form];
        break;
      }
    }
    openGlossaryModal(raw, entry);
    if (entry) speak(entry.w || raw);
  }

  function emptyBookEntry() {
    return { lastLine: 0, completed: [], quizBest: 0, quizPassed: false };
  }

  function bookEntry(bookId) {
    if (!state.books) state.books = {};
    return state.books[bookId] || emptyBookEntry();
  }

  function ensureBookEntry(bookId) {
    if (!state.books) state.books = {};
    if (!state.books[bookId]) state.books[bookId] = emptyBookEntry();
    return state.books[bookId];
  }

  function avatarHtml(member, extraClass) {
    const tone = member && member.tone ? member.tone : 'ink';
    const label = member && member.name ? String(member.name).slice(0, 1) : '声';
    return '<span class="cast-avatar cast-avatar--' + escapeAttr(tone) + (extraClass ? ' ' + extraClass : '') + '" aria-hidden="true">' + escapeHtml(label) + '</span>';
  }

  function bookTotalSeconds(book) {
    return book.lines.reduce((sum, line) => sum + (Number(line.duration) || 0), 0);
  }

  function bookCardHtml(book) {
    const entry = bookEntry(book.id);
    const total = book.lines.length;
    const done = entry.completed.length;
    const pct = total ? Math.min(100, done / total * 100) : 0;
    const passed = entry.quizPassed === true;
    const finished = passed && done >= total;
    const started = done > 0 || entry.lastLine > 0 || entry.quizBest > 0 || passed;
    const statusText = finished ? '已读完' : started ? '继续听' : '开始听';
    const statusIcon = finished ? 'check' : 'play';
    const castNames = book.cast.map((member) => member.name).join(' · ');
    return (
      '<a class="ab-book ab-theme--' + book.theme + '" href="#/reader/' + escapeAttr(book.id) + '" aria-label="' + escapeAttr(book.zhTitle + '，' + statusText) + '">' +
        '<div class="ab-cover">' +
          '<span class="ab-level">CET-' + bookWordLevel(book) + '</span>' +
          '<span class="ab-genre">' + escapeHtml(book.genre) + '</span>' +
          bookCoverArt(book.motif) +
          '<div class="ab-cover-title"><small lang="en">' + escapeHtml(book.title) + '</small><strong>' + escapeHtml(book.zhTitle) + '</strong></div>' +
        '</div>' +
        '<div class="ab-info">' +
          '<div class="ab-info-head">' +
            '<span class="ab-status' + (finished ? ' is-done' : '') + '">' + icon(statusIcon, 'icon--sm') + statusText + '</span>' +
            '<span class="ab-len">' + total + ' 段 · ' + formatBookDuration(bookTotalSeconds(book)) + '</span>' +
          '</div>' +
          '<h3 lang="en">' + escapeHtml(book.title) + '</h3>' +
          '<p class="ab-origin">' + (book.kind === 'classic' ? '契诃夫 · 经典短篇全文' : '原创 · 多角色有声短剧') + '</p>' +
          '<p>' + escapeHtml(book.summary) + '</p>' +
          '<div class="ab-cast-preview">' +
            '<span class="ab-avatars">' + book.cast.map((member) => avatarHtml(member, 'cast-avatar--mini')).join('') + '</span>' +
            '<span>' + escapeHtml(castNames) + '</span>' +
          '</div>' +
          '<div class="ab-progress">' +
            '<div class="ab-progress-track"><span style="width:' + pct.toFixed(2) + '%"></span></div>' +
            '<div class="ab-progress-meta"><span>已听 ' + done + ' / ' + total + ' 段</span><span>' +
              (passed ? '词义验收通过' : entry.quizBest > 0 ? '验收最佳 ' + entry.quizBest + ' / ' + book.quiz.length : '验收待完成') +
            '</span></div>' +
          '</div>' +
        '</div>' +
      '</a>'
    );
  }

  function audiobooksPageHtml() {
    const level = currentLevel();
    // 听书是独立于背词范围的内容库：即使把每日新词收窄到四级，也保留整座书架。
    const shown = BOOKS;
    const totalSeconds = shown.reduce((sum, book) => sum + bookTotalSeconds(book), 0);
    const totalLines = shown.reduce((sum, book) => sum + book.lines.length, 0);
    const doneLines = shown.reduce((sum, book) => sum + bookEntry(book.id).completed.length, 0);
    const hero =
      '<section class="ab-hero">' +
        '<div class="ab-hero-copy">' +
          '<p class="eyebrow">AUDIO LIBRARY · 有声图书馆</p>' +
          '<h1>把单词，放进<span>故事</span>里。</h1>' +
          '<p class="ab-hero-desc">从契诃夫的经典短篇，到原创多角色短剧——戴上耳机，听旁白和角色把四六级词读进故事里。一句英文、一句中文，听完再做语境验收。</p>' +
          '<div class="ab-hero-tags"><span>' + icon('audiobook', 'icon--sm') + ' 多角色配音</span><span>' + icon('sparkles', 'icon--sm') + ' 经典全文 + 原创短剧</span><span>' + icon('target', 'icon--sm') + ' 语境验收</span></div>' +
        '</div>' +
        '<div class="ab-hero-art" aria-hidden="true">' +
          '<div class="ab-rings"><i></i><i></i><i></i></div>' +
          '<div class="ab-hero-card">' +
            '<span class="ab-hero-card-kicker">' + icon('headphones', 'icon--sm') + ' NOW PLAYING</span>' +
            '<strong>双耳之间，<br>故事开场。</strong>' +
            '<small>经典短篇全文 · 原创多角色短剧</small>' +
          '</div>' +
        '</div>' +
      '</section>';

    const stats =
      '<div class="ab-summary-row">' +
        '<span><i></i>当前书架 <b>' + shown.length + '</b> 本有声书</span>' +
        '<span><i></i>共 <b>' + totalLines + '</b> 段朗读 · ' + formatBookDuration(totalSeconds) + '</span>' +
        '<span><i></i>已听完 <b>' + doneLines + '</b> 段</span>' +
      '</div>';

    const shelf =
      '<section class="section ab-shelf" aria-labelledby="shelfTitle">' +
        '<div class="section-head"><div><h2 id="shelfTitle">有声书架</h2><p>' + (shown.length
          ? '全书架 11 本都可以收听；背词范围「' + LEVELS[level].full + '」只影响练习出题，不影响听书。'
          : '有声书架暂时还没有内容。') + '</p></div><span class="ab-shelf-mark">IMMERSIVE VOCAB</span></div>' +
        stats +
        (shown.length
          ? '<div class="ab-grid">' + shown.map(bookCardHtml).join('') + '</div>'
          : '<div class="empty"><h3>这个范围还没有有声书</h3><p>把学习范围切回「全部」或另一个级别，就能看到全部有声图书。</p></div>') +
        '<div class="guide-strip ab-guide">' + icon('info') +
          '<span><b>怎么玩？</b> 每本有声书由旁白和角色分角色朗读，经典短篇保留公版英文全文，目标词会带底色。点目标词可以马上查释义、听单词；听完一段记一段，全部听完再做 4 道语境验收题。验收全部答对，才算真正读完。有声书进度单独保存在这台设备，不计入背词统计。</span>' +
        '</div>' +
      '</section>';

    return '<div class="page ab-page">' + hero + shelf + '</div>';
  }

  function readerLineTokensHtml(line, book) {
    const re = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;
    const targets = (book.targetWords || []).map((word) => String(word).toLowerCase());
    let out = '';
    let last = 0;
    let tokenIndex = 0;
    let match;
    while ((match = re.exec(line.en)) !== null) {
      out += escapeHtml(line.en.slice(last, match.index));
      const lower = match[0].toLowerCase().replace(/’/g, "'");
      let target = targets.find((word) => lower === word);
      if (!target) target = targets.find((word) => lower === word + "'s");
      if (target) {
        out += '<button type="button" class="rb-token rb-token--target" data-action="reader-word" data-word="' + escapeAttr(match[0]) + '" data-token="' + tokenIndex + '" title="查看 ' + escapeAttr(match[0]) + ' 的释义">' + escapeHtml(match[0]) + '</button>';
      } else {
        out += '<button type="button" class="rb-token rb-token--lookup" data-action="reader-word" data-word="' + escapeAttr(match[0]) + '" data-token="' + tokenIndex + '" title="查看 ' + escapeAttr(match[0]) + ' 的释义">' + escapeHtml(match[0]) + '</button>';
      }
      last = re.lastIndex;
      tokenIndex++;
    }
    return out + escapeHtml(line.en.slice(last));
  }

  function readerLinesHtml(book, entry) {
    const castById = {};
    book.cast.forEach((member) => { castById[member.id] = member; });
    return book.lines.map(function (line, index) {
      const member = castById[line.speaker] || { id: line.speaker, name: '旁白', en: 'Narrator', tone: 'ink' };
      const isDone = entry.completed.indexOf(line.id) >= 0;
      return (
        '<article class="rb-line' + (isDone ? ' is-done' : '') + '" data-line="' + index + '" data-speaker="' + escapeAttr(member.id) + '">' +
          '<div class="rb-line-head">' +
            avatarHtml(member) +
            '<div class="rb-speaker"><strong>' + escapeHtml(member.name) + '</strong><span lang="en">' + escapeHtml(member.en || '') + '</span></div>' +
            '<span class="rb-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
            '<span class="rb-line-time">' + formatClockTime(line.duration) + '</span>' +
            '<button type="button" class="rb-line-play" data-action="reader-play-line" data-line="' + index + '" aria-label="朗读第 ' + (index + 1) + ' 段">' + icon('play', 'icon--sm') + '</button>' +
          '</div>' +
          '<p class="rb-en" lang="en">' + readerLineTokensHtml(line, book) + '</p>' +
          '<p class="rb-zh">' + escapeHtml(line.zh) + '</p>' +
          '<div class="rb-line-foot"><span class="rb-done-flag">' + icon('check', 'icon--sm') + ' 已听完</span></div>' +
        '</article>'
      );
    }).join('');
  }

  function highlightBookWord(sentence, word) {
    const raw = escapeHtml(sentence || '');
    try {
      return raw.replace(new RegExp('\\b' + escapeRegExp(word) + '(?:ing|ed|es|s|d|\'s)?\\b', 'gi'), '<mark>$&</mark>');
    } catch (err) {
      return raw;
    }
  }

  function buildBookQuiz(book) {
    return book.quiz.map(function (item) {
      const correctWord = findWordInBook(book, item.word);
      const correctDef = correctWord ? correctWord.d : '暂无释义';
      const distractors = sample(
        book.targetWords.filter((word) => word !== item.word),
        6
      ).map((word) => findWordInBook(book, word))
        .filter((word) => word && (!correctWord || word.id !== correctWord.id) && word.d !== correctDef)
        .slice(0, 3);
      while (distractors.length < 3 && book.targetWords.length > 1) {
        const extra = findWordInBook(book, pickRandom(book.targetWords));
        if (extra && (!correctWord || extra.id !== correctWord.id) && !distractors.some((entry) => entry.id === extra.id) && extra.d !== correctDef) distractors.push(extra);
        else break;
      }
      const options = shuffle([{ def: correctDef, correct: true }].concat(distractors.map((word) => ({ def: word.d, correct: false }))));
      return {
        word: item.word,
        line: item.line,
        context: typeof item.context === 'string' && item.context ? item.context : book.lines[item.line].en,
        options: options,
        correctIndex: options.findIndex((option) => option.correct)
      };
    });
  }

  function readerQuizHtml(book, entry) {
    const total = book.quiz.length;
    const quiz = ui.reader.quiz;
    const unit = bookUnit(book);
    if (!quiz) {
      return (
        '<div class="rq-head"><div><p class="eyebrow">STORY CHECK</p><h2>语境验收</h2></div><span class="rq-tag">' + total + ' 道题</span></div>' +
        (entry.quizPassed
          ? '<div class="rq-pass"><span class="rq-seal">' + icon('check') + '</span><div><strong>本' + unit + '验收通过</strong><p>考查的 ' + total + ' 个词，你都认出来了。可以再听一遍，也可以去书架挑下一本。</p></div><button type="button" class="btn btn--ghost btn--sm" data-action="reader-quiz-start">再测一次</button></div>'
          : '<p class="rq-intro">本' + unit + '听完，来看看这 ' + total + ' 个词放回句子里你还认不认识。四道题全部答对，本' + unit + '才算读完；中途退出也没关系，下次回来继续。</p>' +
            '<div class="rq-idle-foot"><div class="rq-word-preview">' + book.quiz.map((item) => '<span>' + escapeHtml(item.word) + '</span>').join('') + '</div>' +
              '<button type="button" class="btn btn--primary" data-action="reader-quiz-start">' + (entry.quizBest > 0 ? '再测一次' : '开始验收') + icon('arrowRight', 'icon--sm') + '</button></div>' +
            (entry.quizBest > 0 ? '<p class="rq-last">上次验收：答对 ' + entry.quizBest + ' / ' + total + ' 题，全部答对才算通过。</p>' : ''))
      );
    }

    if (quiz.done) {
      const score = quiz.answers.filter(Boolean).length;
      const passed = score === total;
      return (
        '<div class="rq-head"><div><p class="eyebrow">CHECK COMPLETE</p><h2>验收结果</h2></div><span class="rq-tag rq-tag--' + (passed ? 'pass' : 'retry') + '">' + score + ' / ' + total + '</span></div>' +
        '<div class="rq-result ' + (passed ? 'is-pass' : 'is-retry') + '">' +
          '<span class="rq-result-icon">' + icon(passed ? 'star' : 'refresh') + '</span>' +
          '<div class="rq-result-copy"><strong>' + (passed ? '全部答对，本' + unit + '正式读完！' : '还差一点，再听一遍或直接再测一次') + '</strong><p>' + (passed ? '这些词已经在文中和你见过面，下次在阅读和听力里再遇到，就是老朋友了。' : '答错的词建议点开查一查释义，再回到句子里读一遍。') + '</p></div>' +
        '</div>' +
        '<div class="rq-review">' +
          quiz.questions.map(function (question, index) {
            const ok = quiz.answers[index] === true;
            const word = findWordInBook(book, question.word);
            return '<div class="rq-review-row"><span class="rq-review-mark ' + (ok ? 'is-ok' : 'is-no') + '">' + icon(ok ? 'check' : 'x', 'icon--sm') + '</span><strong lang="en">' + escapeHtml(question.word) + '</strong><span>' + escapeHtml(word ? word.d : '暂无释义') + '</span></div>';
          }).join('') +
        '</div>' +
        '<div class="rq-result-actions"><button type="button" class="btn btn--ghost" data-action="reader-quiz-start">再测一次</button><a class="btn btn--primary" href="#/audiobooks">回到有声书架' + icon('arrowRight', 'icon--sm') + '</a></div>'
      );
    }

    const question = quiz.questions[quiz.index];
    const selected = quiz.selected;
    const answered = selected !== null && selected !== undefined;
    const isCorrect = answered && selected === question.correctIndex;
    const correctDef = question.options[question.correctIndex].def;
    const optionsHtml = question.options.map(function (option, index) {
      let cls = 'rq-option';
      if (answered) {
        if (index === question.correctIndex) cls += ' is-correct';
        else if (index === selected) cls += ' is-wrong';
        else cls += ' is-dim';
      }
      return '<button type="button" class="' + cls + '" data-action="reader-quiz-choice" data-choice="' + index + '"' + (answered ? ' disabled' : '') + '><span class="rq-option-key">' + LETTERS[index] + '</span><span>' + escapeHtml(option.def) + '</span></button>';
    }).join('');
    return (
      '<div class="rq-head"><div><p class="eyebrow">STORY CHECK</p><h2>语境验收</h2></div><span class="rq-tag">' + (quiz.index + 1) + ' / ' + total + '</span></div>' +
      '<div class="rq-progress">' + quiz.questions.map(function (item, index) {
        const cls = index < quiz.index ? (quiz.answers[index] ? 'is-ok' : 'is-no') : index === quiz.index ? 'is-current' : '';
        return '<i class="' + cls + '"></i>';
      }).join('') + '</div>' +
      '<div class="rq-question">' +
        '<h3>' + (book.kind === 'classic' ? '在刚才的段落里，' : '在刚才的故事里，') + '<span class="rq-word" lang="en">' + escapeHtml(question.word) + '</span> 是什么意思？</h3>' +
        '<p class="rq-context" lang="en">' + highlightBookWord(question.context || book.lines[question.line].en, question.word) + '</p>' +
        '<div class="rq-options">' + optionsHtml + '</div>' +
        (answered
          ? '<div class="rq-feedback ' + (isCorrect ? 'is-correct' : 'is-wrong') + '">' + icon(isCorrect ? 'check' : 'x') +
              '<div><strong>' + (isCorrect ? '答对了！' : '正确答案：' + escapeHtml(correctDef)) + '</strong><span>' + escapeHtml(question.word) + ' · ' + escapeHtml(correctDef) + '</span></div></div>' +
            '<div class="rq-next-row"><button type="button" class="btn btn--primary" data-action="reader-quiz-next">' + (quiz.index === total - 1 ? '查看验收结果' : '下一题') + icon('arrowRight', 'icon--sm') + '</button></div>'
          : '') +
      '</div>'
    );
  }

  function readerPlayerHtml(book, entry) {
    const index = bookPlayer ? bookPlayer.index : 0;
    const line = book.lines[index] || book.lines[0];
    const member = book.cast.find((item) => item.id === (line ? line.speaker : '')) || { id: 'narrator', name: '旁白', tone: 'ink' };
    const wordTotal = line ? ((line.marks && line.marks.length) || readerWordCount(line)) : 0;
    return (
      '<div class="rp-bar" id="readerPlayer" aria-label="有声书播放器">' +
        '<div class="rp-now">' +
          avatarHtml(member, 'rp-avatar') +
          '<div class="rp-now-copy"><span class="rp-now-label" id="rpNowLabel"><i></i> 准备播放</span><strong id="rpSpeaker">' + escapeHtml(member.name) + '</strong><span class="rp-word-status" id="rpWordStatus">逐词高亮 · 共 ' + wordTotal + ' 个词</span></div>' +
          '<span class="rp-count" id="rpIndex">' + pad2(index + 1) + ' / ' + pad2(book.lines.length) + '</span>' +
        '</div>' +
        '<div class="rp-progress-row">' +
          '<span class="rp-time" id="rpTime">0:00</span>' +
          '<input type="range" class="rp-seek" id="readerSeek" min="0" max="' + (line ? line.duration : 0) + '" step="0.05" value="0" aria-label="本段播放进度">' +
          '<span class="rp-time" id="rpDuration">' + formatClockTime(line ? line.duration : 0) + '</span>' +
        '</div>' +
        '<div class="rp-controls">' +
          '<button type="button" class="rp-btn" data-action="reader-prev" aria-label="上一段" title="上一段">' + icon('prev') + '</button>' +
          '<button type="button" class="rp-play" id="rpPlayBtn" data-action="reader-toggle-play" aria-label="播放本段" title="播放 / 暂停">' + icon('play', 'icon--lg') + '</button>' +
          '<button type="button" class="rp-btn" data-action="reader-next" aria-label="下一段" title="下一段">' + icon('next') + '</button>' +
        '</div>' +
      '</div>'
    );
  }

  function readerPageHtml() {
    const book = BOOK_BY_ID.get(activeBookId());
    if (!book) return '';
    ensureReaderAudio(book);
    const entry = bookEntry(book.id);
    const total = book.lines.length;
    const done = entry.completed.length;
    const pct = total ? Math.min(100, done / total * 100) : 0;
    const totalSeconds = bookTotalSeconds(book);
    const classic = book.kind === 'classic';
    const unit = bookUnit(book);
    const memberById = {};
    book.cast.forEach((member) => { memberById[member.id] = member; });
    const castHtml = book.cast.map(function (member) {
      return (
        '<div class="cast-member" data-cast="' + escapeAttr(member.id) + '">' +
          avatarHtml(member) +
          '<div class="cast-copy"><strong>' + escapeHtml(member.name) + '</strong><small>' + escapeHtml(member.note) + '</small></div>' +
          '<span class="cast-live" aria-hidden="true">' + icon('volume', 'icon--sm') + '</span>' +
        '</div>'
      );
    }).join('');
    const targetHtml = book.targetWords.map(function (word) {
      return '<button type="button" class="rb-word-chip" data-action="reader-word" data-word="' + escapeAttr(word) + '"><span lang="en">' + escapeHtml(word) + '</span>' + icon('arrowUpRight', 'icon--sm') + '</button>';
    }).join('');
    return (
      '<div class="page reader-page">' +
        '<div class="reader-topline"><a class="reader-back" href="#/audiobooks">' + icon('arrowLeft', 'icon--sm') + ' 有声书架</a>' +
          '<span class="reader-topline-meta">' + icon('headphones', 'icon--sm') + ' ' + (classic ? '多角色经典短篇 · 共 ' : '多角色有声短剧 · 共 ') + total + ' 段</span></div>' +
        '<section class="reader-hero ab-theme--' + book.theme + '">' +
          '<div class="reader-cover-mini">' +
            '<span class="reader-cover-mini-level">CET-' + bookWordLevel(book) + '</span>' +
            bookCoverArt(book.motif) +
            '<div class="reader-cover-mini-title"><small lang="en">' + escapeHtml(book.title) + '</small><strong>' + escapeHtml(book.zhTitle) + '</strong></div>' +
          '</div>' +
          '<div class="reader-hero-main">' +
            '<p class="eyebrow">' + (classic ? 'CLASSIC SHORT STORY · 契诃夫 · ' : 'AUDIO STORY · ') + escapeHtml(book.genre) + '</p>' +
            '<h1>' + escapeHtml(book.zhTitle) + '</h1>' +
            '<p class="reader-en-title" lang="en">' + escapeHtml(book.title) + '</p>' +
            '<p class="reader-summary">' + escapeHtml(book.summary) + '</p>' +
            bookSourceHtml(book) +
            '<div class="reader-meta-row">' +
              '<span>' + icon('clock', 'icon--sm') + ' ' + formatBookDuration(totalSeconds) + '</span>' +
              '<span>' + icon('book', 'icon--sm') + ' ' + total + ' 段朗读</span>' +
              '<span>' + icon('target', 'icon--sm') + ' ' + book.targetWords.length + ' 个目标词</span>' +
              '<span>' + icon('audiobook', 'icon--sm') + ' ' + book.cast.length + ' 个声音</span>' +
            '</div>' +
          '</div>' +
        '</section>' +
        '<div class="reader-layout">' +
          '<aside class="reader-aside">' +
            '<section class="reader-panel"><h3>本' + unit + '角色</h3><p class="reader-panel-sub">不同角色，不同声音。</p><div class="cast-list">' + castHtml + '</div></section>' +
            '<section class="reader-panel"><h3>藏在故事里的词</h3><p class="reader-panel-sub">点任意英文单词都能查释义、听发音；荧光色是本段目标词。</p><div class="reader-targets">' + targetHtml + '</div></section>' +
            '<section class="reader-panel reader-progress-card"><h3>本' + unit + '进度</h3>' +
              '<div class="reader-progress-top"><strong id="readerDoneCount">' + done + ' / ' + total + '</strong><span>段已听完</span></div>' +
              '<div class="reader-progress-track" role="progressbar" aria-label="本' + unit + '已听完段数" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '"><i id="readerAsideBar" style="width:' + pct.toFixed(2) + '%"></i></div>' +
              '<p class="reader-panel-sub">这一段的朗读结束，才算听完；全部听完并完成验收，本' + unit + '才算读完。有声书进度不计入背词统计。</p>' +
            '</section>' +
          '</aside>' +
          '<section class="reader-main">' +
            '<div class="reader-toolbar">' +
              '<div class="reader-toolbar-title"><span class="reader-toolbar-dot"></span><strong>分角色朗读</strong><span>英文原文 + 中文对照</span></div>' +
              '<div class="reader-tools">' +
                '<button type="button" class="rb-tool' + (bookPrefs.showZh ? ' is-on' : '') + '" data-action="reader-toggle-zh" aria-pressed="' + (bookPrefs.showZh ? 'true' : 'false') + '"><span>译文</span><b class="rb-tool-state">' + (bookPrefs.showZh ? '开' : '关') + '</b></button>' +
                '<button type="button" class="rb-tool' + (bookPrefs.autoplay ? ' is-on' : '') + '" data-action="reader-toggle-autoplay" aria-pressed="' + (bookPrefs.autoplay ? 'true' : 'false') + '"><span>自动连播</span><b class="rb-tool-state">' + (bookPrefs.autoplay ? '开' : '关') + '</b></button>' +
                '<button type="button" class="rb-tool" data-action="reader-cycle-rate" aria-label="切换语速"><span>语速</span><b class="rb-tool-state">' + bookPrefs.rate.toFixed(1) + '×</b></button>' +
              '</div>' +
            '</div>' +
            '<div class="reader-lines' + (bookPrefs.showZh ? '' : ' is-hiding-zh') + '" id="readerLines">' + readerLinesHtml(book, entry) + '</div>' +
            '<section class="rq-panel" id="readerQuizPanel" aria-live="polite">' + readerQuizHtml(book, entry) + '</section>' +
          '</section>' +
        '</div>' +
      '</div>' +
      readerPlayerHtml(book, entry)
    );
  }

  function releaseReaderPlayer() {
    const player = bookPlayer;
    bookPlayer = null;
    if (bookRaf) {
      window.cancelAnimationFrame(bookRaf);
      bookRaf = null;
    }
    ui.reader.quiz = null;
    if (player) {
      try {
        player.audio.pause();
        player.audio.removeAttribute('src');
        player.audio.load();
      } catch (err) { /* the browser may already have released the audio */ }
    }
  }

  function ensureReaderAudio(book) {
    if (bookPlayer && bookPlayer.bookId === book.id) return bookPlayer;
    releaseReaderPlayer();
    const entry = bookEntry(book.id);
    const index = clampInt(entry.lastLine, 0, Math.max(0, book.lines.length - 1), 0);
    const audio = new Audio();
    audio.preload = 'auto';
    audio.playbackRate = bookPrefs.rate;
    const player = { bookId: book.id, index: index, audio: audio, playing: false, started: false, currentToken: -1, highlightedEl: null, loadToken: 0 };
    audio.addEventListener('loadedmetadata', function () {
      if (bookPlayer !== player) return;
      updateReaderClockUI(audio.currentTime || 0, audio.duration);
    });
    audio.addEventListener('play', function () {
      if (bookPlayer !== player) return;
      player.playing = true;
      player.started = true;
      syncReaderPlayerUI();
      startReaderTick();
    });
    audio.addEventListener('pause', function () {
      if (bookPlayer !== player) return;
      player.playing = false;
      syncReaderPlayerUI();
    });
    audio.addEventListener('ended', function () {
      if (bookPlayer !== player) return;
      handleReaderLineEnded(player);
    });
    audio.addEventListener('error', function () {
      if (bookPlayer !== player) return;
      player.playing = false;
      player.started = true;
      syncReaderPlayerUI();
      showToast('这段音频没有加载出来，请检查网络后再试', 'info');
    });
    bookPlayer = player;
    loadReaderLine(player, index, false);
    return player;
  }

  function loadReaderLine(player, index, autoplay) {
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    const safeIndex = clampInt(index, 0, Math.max(0, book.lines.length - 1), 0);
    const line = book.lines[safeIndex];
    if (!line) return;
    player.loadToken++;
    player.index = safeIndex;
    player.currentToken = -1;
    if (player.highlightedEl) {
      player.highlightedEl.classList.remove('is-speaking');
      player.highlightedEl = null;
    }
    const entry = ensureBookEntry(book.id);
    if (entry.lastLine !== safeIndex) {
      entry.lastLine = safeIndex;
      saveState();
    }
    player.audio.src = new URL(line.audio, window.location.href).href;
    player.audio.load();
    player.audio.playbackRate = bookPrefs.rate;
    if (player.audio.paused) player.playing = false;
    syncReaderPlayerUI();
    syncReaderWordStatus(-1);
    window.requestAnimationFrame(function () { revealReaderLine(player, safeIndex); });
    if (autoplay) playReaderAudio();
  }

  function playReaderAudio() {
    const player = bookPlayer;
    if (!player) return;
    try {
      if (player.audio.ended) player.audio.currentTime = 0;
      player.audio.playbackRate = bookPrefs.rate;
      const promise = player.audio.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(function () {
          if (bookPlayer !== player) return;
          player.playing = false;
          syncReaderPlayerUI();
          showToast('音频还没准备好，请再点一次播放按钮', 'info');
        });
      }
    } catch (err) {
      showToast('这个浏览器暂时无法播放音频，请换一个浏览器试试', 'info');
    }
  }

  function toggleReaderPlay() {
    const player = bookPlayer;
    if (!player) return;
    if (player.audio.paused) playReaderAudio();
    else player.audio.pause();
  }

  function readerPlayLine(lineIndex) {
    const player = bookPlayer;
    if (!player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    const index = clampInt(lineIndex, 0, book.lines.length - 1, 0);
    if (index === player.index) {
      if (player.audio.paused) playReaderAudio();
      else player.audio.pause();
      return;
    }
    loadReaderLine(player, index, true);
  }

  function readerStep(direction) {
    const player = bookPlayer;
    if (!player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    const next = player.index + direction;
    if (next < 0) {
      if (player.audio.currentTime > 0.5) {
        player.audio.currentTime = 0;
        updateReaderClockUI(0, player.audio.duration || book.lines[player.index].duration);
      }
      return;
    }
    if (next >= book.lines.length) {
      showToast('已经是最后一段啦，往下完成验收吧', 'check');
      return;
    }
    const wasPlaying = !player.audio.paused && !player.audio.ended;
    loadReaderLine(player, next, wasPlaying);
  }

  function handleReaderLineEnded(player) {
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    const line = book.lines[player.index];
    const entry = ensureBookEntry(book.id);
    if (entry.completed.indexOf(line.id) < 0) entry.completed.push(line.id);
    const nextIndex = player.index + 1;
    const isLast = nextIndex >= book.lines.length;
    if (!isLast) entry.lastLine = nextIndex;
    saveState();
    player.playing = false;
    if (bookPrefs.autoplay && !isLast) {
      loadReaderLine(player, nextIndex, true);
      return;
    }
    syncReaderPlayerUI();
    if (isLast) {
      const unit = bookUnit(book);
      showToast('已经听到最后一段了！完成下面的语境验收，才算真正读完这一' + unit + '。', 'star', 3600);
      window.setTimeout(function () {
        if (bookPlayer !== player || ui.reader.quiz) return;
        const quizPanel = $('#readerQuizPanel');
        if (quizPanel) quizPanel.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 520);
    } else {
      showToast('这一段听完了，点「下一段」继续听', 'check');
    }
  }

  function readerPrefsButton(action) {
    return $$('[data-action="' + action + '"]').filter(function (button) {
      return button.classList && button.classList.contains('rb-tool');
    })[0] || null;
  }

  function syncReaderPrefsUI() {
    const pairs = [
      ['reader-toggle-zh', bookPrefs.showZh, bookPrefs.showZh ? '开' : '关', null],
      ['reader-toggle-autoplay', bookPrefs.autoplay, bookPrefs.autoplay ? '开' : '关', null],
      ['reader-cycle-rate', null, bookPrefs.rate.toFixed(1) + '×', null]
    ];
    pairs.forEach(function (pair) {
      const button = readerPrefsButton(pair[0]);
      if (!button) return;
      const stateEl = $('.rb-tool-state', button);
      if (stateEl) stateEl.textContent = pair[2];
      if (pair[1] !== null) {
        button.classList.toggle('is-on', pair[1]);
        button.setAttribute('aria-pressed', pair[1] ? 'true' : 'false');
      }
    });
    const lines = $('#readerLines');
    if (lines) lines.classList.toggle('is-hiding-zh', !bookPrefs.showZh);
  }

  function toggleReaderTranslation() {
    bookPrefs.showZh = !bookPrefs.showZh;
    syncReaderPrefsUI();
  }

  function toggleReaderAutoplay() {
    bookPrefs.autoplay = !bookPrefs.autoplay;
    syncReaderPrefsUI();
    showToast(bookPrefs.autoplay ? '自动连播已开启，听完会自动播下一段' : '自动连播已关闭，听完会停在当前段', 'info');
  }

  function cycleReaderRate() {
    const current = READER_RATES.indexOf(bookPrefs.rate);
    bookPrefs.rate = READER_RATES[(current + 1) % READER_RATES.length];
    if (bookPlayer) bookPlayer.audio.playbackRate = bookPrefs.rate;
    syncReaderPrefsUI();
  }

  function syncReaderLineUI() {
    const player = bookPlayer;
    if (!player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    const entry = bookEntry(book.id);
    const line = book.lines[player.index];
    if (!line) return;
    $$('.rb-line').forEach(function (el) {
      const index = Number(el.dataset.line);
      const lineData = book.lines[index];
      const active = index === player.index;
      el.classList.toggle('is-current', active);
      el.classList.toggle('is-playing', active && player.playing);
      el.classList.toggle('is-done', !!lineData && entry.completed.indexOf(lineData.id) >= 0);
      const button = $('.rb-line-play', el);
      if (button) {
        button.innerHTML = icon(active && player.playing ? 'pause' : 'play', 'icon--sm');
        button.setAttribute('aria-label', active ? (player.playing ? '暂停本段朗读' : '继续朗读本段') : '从第 ' + (index + 1) + ' 段开始朗读');
      }
    });
    const activeSpeaker = line.speaker;
    $$('.cast-member').forEach(function (el) {
      el.classList.toggle('is-speaking', el.dataset.cast === activeSpeaker && player.playing);
    });
    const doneCount = entry.completed.length;
    const doneEl = $('#readerDoneCount');
    if (doneEl) doneEl.textContent = doneCount + ' / ' + book.lines.length;
    const bar = $('#readerAsideBar');
    if (bar) bar.style.width = (book.lines.length ? Math.min(100, doneCount / book.lines.length * 100) : 0).toFixed(2) + '%';
    const progress = $('.reader-progress-track');
    if (progress) progress.setAttribute('aria-valuenow', String(doneCount));
  }

  function readerWordCount(line) {
    return line ? (String(line.en || '').match(/[A-Za-z]+(?:['’][A-Za-z]+)*/g) || []).length : 0;
  }

  function syncReaderWordStatus(tokenIndex) {
    const status = $('#rpWordStatus');
    const player = bookPlayer;
    if (!status || !player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    const line = book ? book.lines[player.index] : null;
    if (!line) return;
    const total = (line.marks && line.marks.length) || readerWordCount(line);
    if (!total) {
      status.textContent = '本段暂无逐词时间轴';
      return;
    }
    if (tokenIndex >= 0 && tokenIndex < total) {
      const el = $('#readerLines .rb-line[data-line="' + player.index + '"] [data-token="' + tokenIndex + '"]');
      const word = el ? el.textContent : '';
      status.textContent = '读到 ' + (tokenIndex + 1) + ' / ' + total + (word ? ' · ' + word : ' 个词');
    } else {
      status.textContent = '逐词高亮 · 共 ' + total + ' 个词';
    }
  }

  function revealReaderLine(player, index) {
    if (bookPlayer !== player || !$('#readerLines')) return;
    const el = $('#readerLines .rb-line[data-line="' + index + '"]');
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const compact = window.innerWidth <= 900;
    const topSafe = compact ? 10 : 28;
    const bottomSafe = window.innerHeight - (compact ? 232 : 172);
    if (rect.top < topSafe || rect.top > bottomSafe - 70) {
      const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      window.scrollTo({ top: Math.max(0, window.scrollY + rect.top - Math.max(topSafe, compact ? 12 : 36)), behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  function keepReaderWordVisible(el) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const compact = window.innerWidth <= 900;
    const topSafe = compact ? 12 : 32;
    const bottomSafe = window.innerHeight - (compact ? 232 : 172);
    if (rect.top >= topSafe && rect.bottom <= bottomSafe) return;
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const delta = rect.top < topSafe ? rect.top - topSafe - 18 : rect.bottom - bottomSafe + 28;
    window.scrollBy({ top: delta, behavior: reduce ? 'auto' : 'smooth' });
  }

  function updateReaderClockUI(currentTime, duration) {
    const player = bookPlayer;
    if (!player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    const line = book ? book.lines[player.index] : null;
    const time = Math.max(0, Number(currentTime) || 0);
    const total = Number.isFinite(duration) && duration > 0 ? duration : (line ? line.duration : 0);
    const seek = $('#readerSeek');
    if (seek) {
      seek.max = String(total || 0);
      seek.value = String(Math.min(time, total || 0));
    }
    const timeEl = $('#rpTime');
    if (timeEl) timeEl.textContent = formatClockTime(time);
    const durationEl = $('#rpDuration');
    if (durationEl) durationEl.textContent = formatClockTime(total);
  }

  function syncReaderPlayerUI() {
    const player = bookPlayer;
    if (!player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    const entry = bookEntry(book.id);
    const line = book.lines[player.index];
    if (!line) return;
    const member = book.cast.find((item) => item.id === line.speaker) || { name: '旁白', tone: 'ink' };
    const speakerEl = $('#rpSpeaker');
    if (speakerEl) speakerEl.textContent = member.name;
    const indexEl = $('#rpIndex');
    if (indexEl) indexEl.textContent = pad2(player.index + 1) + ' / ' + pad2(book.lines.length);
    const labelEl = $('#rpNowLabel');
    if (labelEl) labelEl.innerHTML = '<i></i> ' + (player.playing ? '正在朗读' : player.started ? (player.audio.ended ? '本段已听完' : '已暂停') : '准备播放');
    const playBtn = $('#rpPlayBtn');
    if (playBtn) {
      playBtn.innerHTML = icon(player.playing ? 'pause' : 'play', 'icon--lg');
      playBtn.setAttribute('aria-label', player.playing ? '暂停朗读' : '播放本段');
      playBtn.classList.toggle('is-playing', player.playing);
    }
    const bar = $('#readerPlayer');
    if (bar) bar.classList.toggle('is-playing', player.playing);
    syncReaderLineUI();
    updateReaderClockUI(player.audio.currentTime || 0, player.audio.duration);
    const avatar = $('#readerPlayer .rp-avatar');
    if (avatar && avatar.className !== 'cast-avatar cast-avatar--' + (member.tone || 'ink') + ' rp-avatar') {
      avatar.outerHTML = avatarHtml(member, 'rp-avatar');
    }
    void entry;
  }

  function highlightReaderToken(currentTime) {
    const player = bookPlayer;
    if (!player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    const line = book.lines[player.index];
    if (!line) return;
    const marks = line.marks || [];
    let tokenIndex = -1;
    // Hold the last spoken word during the small pauses between words and at
    // the end of a line, so the reader never loses the visual position.
    for (let i = 0; i < marks.length; i++) {
      if (currentTime >= marks[i][0]) tokenIndex = i;
      else break;
    }
    if (player.currentToken === tokenIndex) return;
    if (player.highlightedEl) {
      player.highlightedEl.classList.remove('is-speaking');
      player.highlightedEl = null;
    }
    player.currentToken = tokenIndex;
    syncReaderWordStatus(tokenIndex);
    if (tokenIndex < 0) return;
    const container = $('#readerLines');
    if (!container) return;
    const el = $('.rb-line[data-line="' + player.index + '"] [data-token="' + tokenIndex + '"]', container);
    if (el) {
      el.classList.add('is-speaking');
      player.highlightedEl = el;
      keepReaderWordVisible(el);
    }
  }

  function startReaderTick() {
    if (bookRaf) return;
    const step = function () {
      const player = bookPlayer;
      if (!player || player.audio.paused || player.audio.ended) {
        bookRaf = null;
        return;
      }
      updateReaderClockUI(player.audio.currentTime || 0, player.audio.duration);
      highlightReaderToken(player.audio.currentTime || 0);
      bookRaf = window.requestAnimationFrame(step);
    };
    bookRaf = window.requestAnimationFrame(step);
  }

  function renderReaderQuizPanel() {
    const root = $('#readerQuizPanel');
    const player = bookPlayer;
    if (!root || !player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    root.innerHTML = readerQuizHtml(book, bookEntry(book.id));
  }

  function startReaderQuiz() {
    const player = bookPlayer;
    if (!player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    if (!player.audio.paused) player.audio.pause();
    ui.reader.quiz = { index: 0, selected: null, answers: [], questions: buildBookQuiz(book), done: false };
    renderReaderQuizPanel();
    const panel = $('#readerQuizPanel');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function selectReaderQuizChoice(choice) {
    const quiz = ui.reader.quiz;
    if (!quiz || quiz.done || quiz.selected !== null && quiz.selected !== undefined) return;
    const question = quiz.questions[quiz.index];
    if (!question || !Number.isInteger(choice) || choice < 0 || choice >= question.options.length) return;
    quiz.selected = choice;
    quiz.answers[quiz.index] = choice === question.correctIndex;
    renderReaderQuizPanel();
  }

  function nextReaderQuiz() {
    const quiz = ui.reader.quiz;
    if (!quiz || quiz.done || quiz.selected === null || quiz.selected === undefined) return;
    if (quiz.index < quiz.questions.length - 1) {
      quiz.index++;
      quiz.selected = null;
      renderReaderQuizPanel();
      return;
    }
    quiz.done = true;
    const player = bookPlayer;
    if (!player) return;
    const book = BOOK_BY_ID.get(player.bookId);
    if (!book) return;
    const entry = ensureBookEntry(book.id);
    const total = quiz.questions.length;
    const score = quiz.answers.filter(Boolean).length;
    entry.quizBest = Math.max(entry.quizBest || 0, score);
    if (score === total) entry.quizPassed = true;
    saveState();
    renderReaderQuizPanel();
    if (score === total) showToast('验收全部答对！这' + bookUnit(book) + '的目标词，你真正读进故事里了。', 'star', 3600);
    else showToast('差一点就全对了。看一眼反馈，再挑战一次吧。', 'info');
    const panel = $('#readerQuizPanel');
    if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  /* ----------------------------- Page rendering ----------------------------- */

  function renderCurrentRoute() {
    const main = $('#main');
    if (!main) return;
    releasePetScene();
    if (window.CIJIE_AIGIRLS && typeof window.CIJIE_AIGIRLS.release === 'function') {
      try { window.CIJIE_AIGIRLS.release(); } catch (err) { /* ignore 3D gallery disposal errors */ }
    }
    if (window.CIJIE_FISH_PLAY && typeof window.CIJIE_FISH_PLAY.release === 'function') {
      try { window.CIJIE_FISH_PLAY.release(); } catch (err) { /* ignore fish overlay disposal errors */ }
    }
    if (ui.route === 'reader') {
      if (!hasBookForRoute(activeBookId())) {
        releaseReaderPlayer();
        document.body.classList.remove('is-reader');
        location.replace('#/audiobooks');
        return;
      }
      document.body.classList.add('is-reader');
    } else {
      document.body.classList.remove('is-reader');
      releaseReaderPlayer();
    }
    if ((ui.route === 'audiobooks' || ui.route === 'reader') && booksLoadState !== 'ready') {
      main.innerHTML = '<div class="page ab-page">' + booksStateHtml(ui.route) + '</div>';
      if (booksLoadState === 'idle') loadBooksForCurrentRoute();
      return;
    }
    switch (ui.route) {
      case 'home': main.innerHTML = homePageHtml(); break;
      case 'library': main.innerHTML = libraryPageHtml(); break;
      case 'audiobooks': main.innerHTML = audiobooksPageHtml(); break;
      case 'reader':
        main.innerHTML = readerPageHtml();
        if (bookPlayer) {
          bookPlayer.currentToken = -1;
          bookPlayer.highlightedEl = null;
          syncReaderPlayerUI();
          syncReaderPrefsUI();
        }
        break;
      case 'practice': main.innerHTML = practicePageHtml(); break;
      case 'mistakes': main.innerHTML = mistakesPageHtml(); break;
      case 'aigirls':
        main.innerHTML = window.CIJIE_AIGIRLS
          ? window.CIJIE_AIGIRLS.pageHtml()
          : '<div class="page"><div class="empty-card"><h2>AI 娘馆暂时走丢了</h2><p>刷新页面再试一次吧。</p></div></div>';
        break;
      case 'pet': main.innerHTML = petPageHtml(); break;
      case 'stats': main.innerHTML = statsPageHtml(); break;
      case 'session': renderSession(); break;
      default: main.innerHTML = homePageHtml();
    }
    if (ui.route === 'pet') {
      const stage = $('#petStage');
      if (stage) mountPetScene(stage, false);
      if (window.CIJIE_FISH_PLAY && typeof window.CIJIE_FISH_PLAY.mount === 'function') {
        try { window.CIJIE_FISH_PLAY.mount(); } catch (err) { /* overlay is an enhancement; the 3D pet stays usable */ }
      }
    }
    if (ui.route === 'aigirls' && window.CIJIE_AIGIRLS && typeof window.CIJIE_AIGIRLS.mount === 'function') {
      window.CIJIE_AIGIRLS.mount();
    }
  }

  function renderApp() {
    ui.route = parseRoute();
    renderChrome();
    renderCurrentRoute();
  }

  function handleRouteChange() {
    const route = parseRoute();
    if (route === 'session') {
      if (!activeSession) {
        location.replace('#/practice');
        return;
      }
      // startSession already entered the view synchronously (while still
      // inside the click gesture). Ignore the hashchange for that same
      // transition so a first answer typed immediately is not wiped out.
      if (ui.route === 'session') return;
      enterSessionView(activeSession);
      return;
    }
    if (activeSession) {
      if (activeSession.status === 'active') stopSessionTimer();
      activeSession = null;
      cancelSpeech();
    }
    ui.route = route;
    window.scrollTo(0, 0);
    renderChrome();
    renderCurrentRoute();
  }

  /* ----------------------------- Actions ----------------------------- */

  function setLevel(level) {
    if (!LEVELS[level]) return;
    if (activeSession && activeSession.status === 'active') {
      showToast('练习进行中，结束后再切换学习范围', 'info');
      return;
    }
    state.settings.level = level;
    ui.library.page = 1;
    saveState();
    renderApp();
    showToast('学习范围已切换为' + LEVELS[level].label + '，共 ' + formatNumber(countsForActive().total) + ' 个词', 'check');
  }

  function clearAllWrongs() {
    Object.keys(state.progress).forEach(function (key) {
      state.progress[key].inWrong = false;
    });
    saveState();
    renderApp();
    showToast('错题本已清空，学习记录仍然保留', 'trash');
  }

  function resetAllProgress() {
    stopSessionTimer();
    cancelSpeech();
    releaseReaderPlayer();
    activeSession = null;
    state = defaultProfile();
    ui.library = { query: '', status: 'all', page: 1 };
    saveState();
    if (parseRoute() === 'session') {
      location.hash = '#/home';
    } else {
      renderApp();
    }
    showToast('全部学习进度已重置', 'trash');
  }

  function exportBackup() {
    try {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = '词阶CET-学习备份-' + todayStr() + '.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      showToast('学习备份已开始下载', 'download');
    } catch (err) {
      showToast('导出失败，请检查浏览器的下载权限', 'info');
    }
  }

  function handleImportText(text) {
    try {
      const parsed = JSON.parse(String(text || ''));
      const raw = parsed && typeof parsed === 'object' && parsed.state && typeof parsed.state === 'object' ? parsed.state : parsed;
      if (!raw || typeof raw !== 'object' || (!('progress' in raw) && !('daily' in raw) && !('settings' in raw))) {
        throw new Error('bad backup');
      }
      if (activeSession && activeSession.status === 'active') {
        showToast('请先完成或退出当前练习，再导入学习备份', 'info');
        return;
      }
      releaseReaderPlayer();
      state = normalizeState(raw);
      ui.library = { query: '', status: 'all', page: 1 };
      saveState();
      closeModal();
      renderApp();
      showToast('学习备份已导入，进度已恢复', 'check');
    } catch (err) {
      showToast('导入失败：请选择词阶导出的 JSON 备份文件', 'info');
    }
  }

  function handleToggleFavorite(id) {
    const word = wordById(id);
    if (!word) return;
    const entry = ensureEntry(word.id);
    entry.favorite = !entry.favorite;
    saveState();
    renderChrome();
    if (ui.route !== 'session') {
      renderCurrentRoute();
    }
    if (ui.modal && ui.modal.type === 'word') refreshWordModal(word.id);
    showToast(entry.favorite ? '已加入收藏' : '已取消收藏', 'star');
  }

  function petHandleQuickUse(itemId) {
    tickPet({ persist: false, announce: false });
    const result = PET.useItem(state.pet, itemId, Date.now());
    if (!result.ok) {
      showToast(result.reason === 'empty' ? '这份口粮已经用完啦，去小卖部补一点吧。' : '暂时没办法使用这件物品。', 'info');
      return;
    }
    saveState();
    const reaction = result.category === 'food' ? 'feed' : result.category === 'drink' ? 'drink' : 'gift';
    refreshPetUi({ reaction: reaction, panel: true });
    showToast(result.message, result.favorite ? 'star' : 'heart', 3200);
  }

  function handleAction(action, el, event) {
    const rawId = el.dataset.id;
    const id = rawId != null ? Number(rawId) : null;
    switch (action) {
      case 'navigate': {
        const route = el.dataset.route;
        if (!route) break;
        if (ui.modal) closeModal();
        navigate(route);
        break;
      }
      case 'start-session': {
        const mode = el.dataset.mode;
        const opts = {};
        if (rawId != null) {
          opts.ids = [Number(rawId)];
          startSession('practice', opts);
        } else {
          startSession(mode, opts);
        }
        break;
      }
      case 'pet-tab': {
        const tab = el.dataset.tab;
        if (['shop', 'backpack', 'themes'].indexOf(tab) < 0) break;
        ui.pet.tab = tab;
        if (ui.route !== 'pet') navigate('pet');
        else refreshPetUi({ panel: true });
        break;
      }
      case 'pet-filter': {
        const filter = el.dataset.filter;
        if (['food', 'drink', 'gift', 'all'].indexOf(filter) < 0) break;
        ui.pet.filter = filter;
        refreshPetUi({ panel: true });
        break;
      }
      case 'pet-buy': {
        const item = PET.ITEM_BY_ID.get(el.dataset.item);
        if (!item) break;
        const res = PET.buyItem(state.pet, item.id, petProgressInfo().level);
        if (!res.ok) {
          showToast(res.reason === 'poor' ? '金币还不够，再多掌握几个单词吧。' : '这个物品还没有解锁。', 'info');
          break;
        }
        saveState();
        refreshPetUi({ panel: true, reaction: 'buy' });
        showToast(item.emoji + ' ' + item.name + ' 已放进背包', 'check');
        break;
      }
      case 'pet-use': {
        petHandleQuickUse(el.dataset.item);
        break;
      }
      case 'pet-pet': {
        tickPet({ persist: false, announce: false });
        const res = PET.petPet(state.pet, Date.now());
        if (!res.ok) {
          showToast(res.reason === 'cooldown' ? '它还在回味刚才的摸摸，再等 ' + res.waitSeconds + ' 秒吧。' : (res.message || '先喂它吃点东西吧。'), 'info');
          break;
        }
        saveState();
        refreshPetUi({ reaction: 'pet', panel: true });
        showToast(res.message, 'heart', 3000);
        break;
      }
      case 'pet-play': {
        tickPet({ persist: false, announce: false });
        const res = PET.playWithPet(state.pet, Date.now());
        if (!res.ok) {
          showToast(res.reason === 'cooldown' ? '它刚玩累了，再等 ' + res.waitSeconds + ' 秒又能一起玩。' : (res.message || '先喂它吃点东西吧。'), 'info');
          break;
        }
        saveState();
        refreshPetUi({ reaction: 'play', panel: true });
        showToast(res.message, 'heart', 3000);
        break;
      }
      case 'pet-theme': {
        const themeId = el.dataset.theme;
        const res = PET.setTheme(state.pet, themeId, petProgressInfo().level);
        if (!res.ok) {
          showToast(res.reason === 'locked' ? '这个主题要 Lv.' + res.theme.unlockLevel + ' 才能解锁。' : '还没有这个主题。', 'info');
          break;
        }
        saveState();
        ui.pet.tab = 'themes';
        refreshPetUi({ panel: true, themeChanged: true });
        showToast('小屋换上了「' + res.theme.name + '」主题', 'sparkles', 2800);
        break;
      }
      case 'retry-session': {
        const finished = activeSession;
        if (!finished) break;
        startSession(finished.mode, finished.sourceOpts || {});
        break;
      }
      case 'exit-session': {
        const session = activeSession;
        if (!session || session.status !== 'active') break;
        if (session.answered > 0) {
          openConfirmModal({
            title: '退出本组练习？',
            text: '已经答过的题目和学习进度会保留，但这一组不会继续，也不会生成结算。',
            confirmLabel: '退出练习',
            cancelLabel: '继续练',
            icon: 'info',
            onConfirm: leaveSession
          });
        } else {
          leaveSession();
        }
        break;
      }
      case 'next-question': nextQuestion(); break;
      case 'replay-audio': {
        if (activeSession && activeSession.current) speak(activeSession.current.word.w);
        break;
      }
      case 'toggle-result-review': {
        if (activeSession && activeSession.status === 'done') {
          activeSession.reviewExpanded = !activeSession.reviewExpanded;
          renderSession();
        }
        break;
      }
      case 'open-word': openWordModal(id); break;
      case 'speak': {
        const word = wordById(id);
        if (word) speak(word.w);
        break;
      }
      case 'open-settings': openSettingsModal(); break;
      case 'set-level': setLevel(el.dataset.level); break;
      case 'set-level-seg': {
        if (activeSession && activeSession.status === 'active') {
          showToast('练习进行中，结束后再切换学习范围', 'info');
          break;
        }
        const level = el.dataset.level;
        if (!LEVELS[level]) break;
        state.settings.level = level;
        ui.library.page = 1;
        saveState();
        renderChrome();
        renderCurrentRoute();
        repaintSettings('[data-action="set-level-seg"][data-level="' + level + '"]');
        break;
      }
      case 'set-daily': {
        const value = Number(el.dataset.value);
        if (NEW_PER_DAY.indexOf(value) < 0) break;
        state.settings.dailyNew = value;
        saveState();
        renderCurrentRoute();
        repaintSettings('[data-action="set-daily"][data-value="' + value + '"]');
        break;
      }
      case 'toggle-setting': {
        const key = el.dataset.key;
        if (key !== 'sound' && key !== 'onlineAudio' && key !== 'gentleXp') break;
        state.settings[key] = !state.settings[key];
        saveState();
        repaintSettings('[data-action="toggle-setting"][data-key="' + key + '"]');
        if (key === 'sound' && state.settings.sound) playTone(true);
        if (key === 'onlineAudio' && !state.settings.onlineAudio) cancelSpeech();
        break;
      }
      case 'set-accent': {
        const accent = el.dataset.accent === 'us' ? 'us' : 'uk';
        state.settings.accent = accent;
        saveState();
        repaintSettings('[data-action="set-accent"][data-accent="' + accent + '"]');
        break;
      }
      case 'close-modal': closeModal(); break;
      case 'confirm-ok': {
        const payload = ui.modal && ui.modal.payload;
        closeModal();
        if (payload && typeof payload.onConfirm === 'function') payload.onConfirm();
        break;
      }
      case 'toggle-favorite': handleToggleFavorite(id); break;
      case 'reader-toggle-zh': toggleReaderTranslation(); break;
      case 'reader-toggle-autoplay': toggleReaderAutoplay(); break;
      case 'reader-cycle-rate': cycleReaderRate(); break;
      case 'reader-play-line': readerPlayLine(Number(el.dataset.line)); break;
      case 'reader-toggle-play': toggleReaderPlay(); break;
      case 'reader-prev': readerStep(-1); break;
      case 'reader-next': readerStep(1); break;
      case 'reader-word': {
        lookupReaderWord(el.dataset.word);
        break;
      }
      case 'reader-speak': {
        const word = el.dataset.word;
        if (word) speak(word);
        break;
      }
      case 'reader-quiz-start': startReaderQuiz(); break;
      case 'reader-quiz-choice': selectReaderQuizChoice(Number(el.dataset.choice)); break;
      case 'reader-quiz-next': nextReaderQuiz(); break;
      case 'practice-word': {
        if (id == null) break;
        closeModal();
        startSession('practice', { ids: [id] });
        break;
      }
      case 'remove-wrong': {
        const word = wordById(id);
        if (!word) break;
        ensureEntry(word.id).inWrong = false;
        saveState();
        renderApp();
        showToast('已把「' + word.w + '」移出错题本', 'check');
        break;
      }
      case 'play-all-wrongs': startSession('wrongs', {}); break;
      case 'request-clear-wrongs': {
        openConfirmModal({
          title: '清空错题本？',
          text: '错题本里的词会被全部移出，但你的学习记录、复习计划和收藏都会保留。',
          confirmLabel: '清空错题本',
          cancelLabel: '再想想',
          danger: true,
          icon: 'trash',
          onConfirm: clearAllWrongs
        });
        break;
      }
      case 'export-data': exportBackup(); break;
      case 'import-data': {
        const picker = $('#importFile');
        if (picker) {
          picker.value = '';
          picker.click();
        }
        break;
      }
      case 'request-reset': {
        openConfirmModal({
          title: '重置全部学习进度？',
          text: '这会清空经验、连续学习天数、收藏、错题、复习计划和所有作答记录，且无法撤销。建议先导出备份。',
          confirmLabel: '确认重置',
          cancelLabel: '先不重置',
          danger: true,
          icon: 'trash',
          onConfirm: resetAllProgress
        });
        break;
      }
      case 'clear-search': {
        ui.library.query = '';
        ui.library.page = 1;
        renderApp();
        const input = $('#libSearch');
        if (input) input.focus();
        break;
      }
      case 'reset-library': {
        ui.library = { query: '', status: 'all', page: 1 };
        renderApp();
        const input = $('#libSearch');
        if (input) input.focus();
        break;
      }
      case 'set-filter': {
        ui.library.status = el.dataset.filter || 'all';
        ui.library.page = 1;
        renderApp();
        break;
      }
      case 'load-more': {
        ui.library.page++;
        refreshLibraryResults();
        break;
      }
      case 'copy-lan': copyLanUrl(); break;
      case 'retry-books': retryBooksLoad(); break;
      default: break;
    }
  }

  document.addEventListener('click', function (event) {
    const target = event.target;
    if (!target || !target.closest) return;
    if (target.classList && target.classList.contains('modal-backdrop')) {
      closeModal();
      return;
    }
    const option = target.closest('[data-option]');
    if (option) {
      if (option.disabled) return;
      const idx = Number(option.dataset.option);
      if (Number.isInteger(idx)) selectOption(idx);
      return;
    }
    const el = target.closest('[data-action]');
    if (!el) return;
    if (el.disabled) return;
    if (el.tagName === 'A' && el.getAttribute('href')) return;
    handleAction(el.dataset.action, el, event);
  });

  document.addEventListener('submit', function (event) {
    if (event.target && event.target.id === 'spellForm') {
      event.preventDefault();
      submitSpell();
    }
  });

  document.addEventListener('input', function (event) {
    const target = event.target;
    if (!target) return;
    if (target.id === 'readerSeek') {
      const player = bookPlayer;
      if (!player) return;
      const value = Number(target.value);
      if (Number.isFinite(value)) {
        try { player.audio.currentTime = value; } catch (err) { /* seeking before metadata is ready */ }
        updateReaderClockUI(value, player.audio.duration);
        highlightReaderToken(value);
      }
      return;
    }
    if (target.id !== 'libSearch') return;
    ui.library.query = target.value;
    ui.library.page = 1;
    refreshLibraryResults();
  });

  document.addEventListener('change', function (event) {
    const target = event.target;
    if (!target) return;
    if (target.id === 'importFile') {
      const file = target.files && target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () { handleImportText(reader.result); };
      reader.onerror = function () { showToast('文件读取失败，请重试', 'info'); };
      reader.readAsText(file);
    }
  });

  document.addEventListener('keydown', function (event) {
    if (ui.modal) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key === 'Tab') {
        const sheet = $('#modalRoot .modal-sheet');
        if (!sheet) return;
        const focusable = $$('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])', sheet)
          .filter(function (item) { return item.offsetParent !== null; });
        if (!focusable.length) {
          event.preventDefault();
          sheet.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && (document.activeElement === first || !sheet.contains(document.activeElement))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !sheet.contains(document.activeElement))) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }

    const target = event.target;
    if ((event.key === 'Enter' || event.key === ' ') && target && target.classList && target.classList.contains('lib-row')) {
      event.preventDefault();
      openWordModal(Number(target.dataset.id));
      return;
    }

    if (parseRoute() !== 'session' || !activeSession || activeSession.status !== 'active') return;
    const session = activeSession;
    const q = session.current;
    if (!q) return;
    if (q.type === 'spell') return;
    if (q.answered) {
      if (event.key === 'Enter') {
        event.preventDefault();
        nextQuestion();
      }
      return;
    }
    if (event.key === 'Enter' && session.mode === 'timed') return;
    if (/^[1-4]$/.test(event.key)) {
      event.preventDefault();
      selectOption(Number(event.key) - 1);
    } else if (/^[a-dA-D]$/.test(event.key)) {
      event.preventDefault();
      selectOption(event.key.toUpperCase().charCodeAt(0) - 65);
    }
  });

  window.addEventListener('hashchange', handleRouteChange);
  window.addEventListener('focus', function () {
    if (document.hidden) return;
    tickPet({ announce: true });
    if (ui.route === 'pet' || ui.route === 'home') refreshPetUi({ panel: false });
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    tickPet({ announce: true });
    if (ui.route === 'pet' || ui.route === 'home') refreshPetUi({ panel: false });
  });

  function initApp() {
    if (!WORDS.length) {
      const main = $('#main');
      if (main) main.innerHTML = '<div class="empty"><h3>词库没有成功加载</h3><p>请确认 data/words.js 与 index.html 在同一个站点目录中，然后刷新页面。</p></div>';
    }
    const initial = parseRoute();
    if (initial === 'session') {
      try { history.replaceState(null, '', '#/home'); } catch (err) { location.hash = '#/home'; }
      ui.route = 'home';
    } else if (initial === 'reader' && !hasBookForRoute(activeBookId())) {
      try { history.replaceState(null, '', '#/audiobooks'); } catch (err) { location.hash = '#/audiobooks'; }
      ui.route = 'audiobooks';
    } else {
      ui.route = initial;
    }
    tickPet({ boot: true, announce: true, persist: true });
    renderChrome();
    renderCurrentRoute();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
