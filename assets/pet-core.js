/* =========================================================
   词阶 · 大肥鱼成长核心（纯逻辑，无 DOM 依赖）
   Used by the app and Node tests. Keep this file dependency-free.
   ========================================================= */
(function (root) {
  'use strict';

  const MAX_LEVEL = 60;
  const LEVEL_POWER = 0.8;
  const SATIETY_DECAY_PER_HOUR = 4;
  const HYDRATION_DECAY_PER_HOUR = 4.5;
  const STAGES = [
    '初识词阶', '稳步积累', '渐入佳境', '词海泛舟',
    '词力全开', '妙笔生花', '博览群书', '出口成章',
    '文思泉涌', '学贯中西', '登峰造极', '词阶宗师'
  ];
  const SEGMENTS = ['初段', '二段', '三段', '四段', '五段'];

  const THEMES = [
    { id: 'sunlit', name: '晨光奶油', unlockLevel: 1, bgA: '#e4f2df', bgB: '#f7eedb', accent: '#1e6655', sceneBg: '#e9eee7', sun: '#fff0ce', fill: '#b7e2dd' },
    { id: 'mint', name: '薄荷汽水', unlockLevel: 1, bgA: '#d8f2ee', bgB: '#eaf7f0', accent: '#0f6f73', sceneBg: '#e4f1ef', sun: '#e8fff4', fill: '#9bd8e6' },
    { id: 'dusk', name: '蜜桃暮色', unlockLevel: 5, bgA: '#ffe3d5', bgB: '#f7d9df', accent: '#9a4b4f', sceneBg: '#f0dfda', sun: '#ffd4ad', fill: '#e7b6d5' },
    { id: 'sakura', name: '樱花小径', unlockLevel: 10, bgA: '#ffe4ec', bgB: '#f5e4f4', accent: '#a44d77', sceneBg: '#f5e4eb', sun: '#ffe2e8', fill: '#d9c6ff' },
    { id: 'ocean', name: '海底书房', unlockLevel: 15, bgA: '#cfe9f5', bgB: '#c9dedd', accent: '#19556e', sceneBg: '#cfe4ea', sun: '#d9f5ff', fill: '#8cc9c6' },
    { id: 'forest', name: '森林小筑', unlockLevel: 20, bgA: '#d4ead5', bgB: '#d9e6c7', accent: '#2d5b3c', sceneBg: '#dbe7d4', sun: '#f6ffd9', fill: '#a8d5a2' },
    { id: 'starry', name: '星夜书房', unlockLevel: 25, bgA: '#cdd8ee', bgB: '#d8d3ee', accent: '#3f4e84', sceneBg: '#cbd5e8', sun: '#dfe4ff', fill: '#b5a8ea' },
    { id: 'autumn', name: '秋日小屋', unlockLevel: 30, bgA: '#f6dfbd', bgB: '#eadbd0', accent: '#87522d', sceneBg: '#eee1cf', sun: '#ffe0ad', fill: '#d9b99d' },
    { id: 'snow', name: '雪国暖灯', unlockLevel: 35, bgA: '#e4edf5', bgB: '#e8e6f3', accent: '#3d5f7a', sceneBg: '#e4eaf0', sun: '#fff6e0', fill: '#c3d7ef' },
    { id: 'aurora', name: '极光之夜', unlockLevel: 40, bgA: '#c9e7e1', bgB: '#d6d2ec', accent: '#2d6469', sceneBg: '#d0e0e3', sun: '#d6fff4', fill: '#b6b3f0' },
    { id: 'sunset', name: '落日海湾', unlockLevel: 45, bgA: '#ffd9ba', bgB: '#f2c9c7', accent: '#9a4d3d', sceneBg: '#f2d4bd', sun: '#ffc78f', fill: '#e6a9b8' },
    { id: 'cloud', name: '云端书阁', unlockLevel: 50, bgA: '#e6e0f5', bgB: '#dfeefa', accent: '#5a4d8c', sceneBg: '#e4e7f4', sun: '#fff3e8', fill: '#c5c8f5' },
    { id: 'galaxy', name: '星河词阶', unlockLevel: 60, bgA: '#c8c9ea', bgB: '#b9d6e5', accent: '#3b3e86', sceneBg: '#c6cee4', sun: '#e8e1ff', fill: '#9bc7e8' }
  ];

  /* 39 件可买可用物品；解锁等级铺满 1–60 级，升级会不断有新东西。 */
  const ITEMS = [
    { id: 'rice', name: '大白饭', emoji: '🍚', category: 'food', price: 8, satiety: 34, bond: 10, unlockLevel: 1, favorite: true, desc: '热腾腾的白米饭，是大肥鱼的最爱。' },
    { id: 'onigiri', name: '海苔饭团', emoji: '🍙', category: 'food', price: 10, satiety: 28, bond: 4, unlockLevel: 1, desc: '一口一个，海苔香脆。' },
    { id: 'egg', name: '溏心蛋', emoji: '🥚', category: 'food', price: 8, satiety: 18, bond: 3, unlockLevel: 1, desc: '圆滚滚的，像大肥鱼的脸。' },
    { id: 'bread', name: '黄油面包', emoji: '🍞', category: 'food', price: 11, satiety: 26, bond: 3, unlockLevel: 2, desc: '烤得松软，带着奶香。' },
    { id: 'millet', name: '小米粥', emoji: '🥣', category: 'food', price: 9, satiety: 22, hydration: 8, bond: 3, unlockLevel: 3, desc: '暖乎乎的粥，养胃也补水。' },
    { id: 'noodles', name: '鲜汤面', emoji: '🍜', category: 'food', price: 14, satiety: 38, hydration: 10, bond: 4, unlockLevel: 4, desc: '连汤都想喝两口的鲜汤面。' },
    { id: 'dumpling', name: '蒸饺', emoji: '🥟', category: 'food', price: 12, satiety: 30, bond: 4, unlockLevel: 5, desc: '刚出笼的蒸饺，小心烫。' },
    { id: 'corn', name: '甜玉米', emoji: '🌽', category: 'food', price: 8, satiety: 20, bond: 2, unlockLevel: 6, desc: '一粒一粒，清甜脆嫩。' },
    { id: 'fish', name: '香煎小鱼', emoji: '🐟', category: 'food', price: 16, satiety: 30, bond: 6, unlockLevel: 8, desc: '大肥鱼吃完总会把盘子舔干净。' },
    { id: 'chicken', name: '蜜汁鸡腿', emoji: '🍗', category: 'food', price: 20, satiety: 45, bond: 6, unlockLevel: 12, desc: '油亮亮的大鸡腿，满足感十足。' },
    { id: 'cake', name: '庆祝蛋糕', emoji: '🎂', category: 'food', price: 26, satiety: 30, bond: 10, unlockLevel: 18, desc: '有值得庆祝的事，就切一块蛋糕。' },
    { id: 'sushi', name: '三文鱼寿司', emoji: '🍣', category: 'food', price: 24, satiety: 42, bond: 7, unlockLevel: 24, desc: '海风味道的一小口精致。' },
    { id: 'hotpot', name: '小小火锅', emoji: '🍲', category: 'food', price: 30, satiety: 55, bond: 8, unlockLevel: 32, desc: '一个人的迷你火锅，也能热热闹闹。' },
    { id: 'water', name: '清泉水', emoji: '💧', category: 'drink', price: 4, hydration: 28, bond: 1, unlockLevel: 1, desc: '最朴素，也最解渴。' },
    { id: 'milk', name: '温牛奶', emoji: '🥛', category: 'drink', price: 8, hydration: 26, satiety: 8, bond: 3, unlockLevel: 1, desc: '睡前一杯，暖到心里。' },
    { id: 'tea', name: '蜂蜜柚子茶', emoji: '🍵', category: 'drink', price: 10, hydration: 30, bond: 3, unlockLevel: 2, desc: '酸甜清润，带着柚子香。' },
    { id: 'juice', name: '鲜橙汁', emoji: '🧃', category: 'drink', price: 12, hydration: 32, bond: 4, unlockLevel: 4, desc: '早晨的酸甜醒神水。' },
    { id: 'soda', name: '海盐苏打', emoji: '🥤', category: 'drink', price: 10, hydration: 24, bond: 3, unlockLevel: 6, desc: '咕嘟咕嘟的气泡，像小鱼吐泡泡。' },
    { id: 'coconut', name: '椰子水', emoji: '🥥', category: 'drink', price: 14, hydration: 34, bond: 4, unlockLevel: 8, desc: '清清爽爽的一口夏天。' },
    { id: 'lemonade', name: '柠檬气泡水', emoji: '🍋', category: 'drink', price: 12, hydration: 30, bond: 4, unlockLevel: 10, desc: '酸得眯眼，又忍不住再喝一口。' },
    { id: 'cocoa', name: '热可可', emoji: '☕', category: 'drink', price: 15, hydration: 26, bond: 5, unlockLevel: 13, desc: '捧着杯子，整个人都暖起来。' },
    { id: 'smoothie', name: '莓果奶昔', emoji: '🍓', category: 'drink', price: 18, hydration: 32, bond: 6, unlockLevel: 16, desc: '粉粉甜甜，大肥鱼很喜欢。' },
    { id: 'peach', name: '蜜桃冰茶', emoji: '🍑', category: 'drink', price: 16, hydration: 38, bond: 5, unlockLevel: 22, desc: '桃子香气满满的下午茶。' },
    { id: 'watermelon', name: '西瓜汁', emoji: '🍉', category: 'drink', price: 14, hydration: 36, bond: 4, unlockLevel: 28, desc: '夏天限定，清甜解渴。' },
    { id: 'seashell', name: '小海螺', emoji: '🐚', category: 'gift', price: 12, bond: 8, unlockLevel: 1, desc: '放在耳边，能听见海的声音。' },
    { id: 'ball', name: '毛线球', emoji: '🧶', category: 'gift', price: 14, bond: 10, unlockLevel: 1, desc: '滚来滚去，最适合陪它玩。' },
    { id: 'flower', name: '小雏菊', emoji: '🌼', category: 'gift', price: 10, bond: 7, unlockLevel: 3, desc: '窗台上多了一抹亮黄色。' },
    { id: 'balloon', name: '会飞的气球', emoji: '🎈', category: 'gift', price: 18, bond: 12, unlockLevel: 5, desc: '系在椅背上，轻轻晃呀晃。' },
    { id: 'crown', name: '小鱼皇冠', emoji: '👑', category: 'gift', price: 28, bond: 16, unlockLevel: 7, desc: '今天的大肥鱼是房间里的国王。' },
    { id: 'book', name: '绘本故事书', emoji: '📖', category: 'gift', price: 16, bond: 10, unlockLevel: 9, desc: '它好像很喜欢你念故事给它听。' },
    { id: 'bell', name: '铃铛挂饰', emoji: '🔔', category: 'gift', price: 15, bond: 9, unlockLevel: 11, desc: '风一吹，叮铃一声。' },
    { id: 'scarf', name: '针织围巾', emoji: '🧣', category: 'gift', price: 24, bond: 14, unlockLevel: 14, desc: '软乎乎的，看起来就很暖。' },
    { id: 'puzzle', name: '拼图玩具', emoji: '🧩', category: 'gift', price: 20, bond: 12, unlockLevel: 15, desc: '少一块都没关系，大肥鱼不在乎。' },
    { id: 'musicbox', name: '八音盒', emoji: '🎵', category: 'gift', price: 30, bond: 16, unlockLevel: 20, desc: '房间里有了一小段温柔的旋律。' },
    { id: 'plant', name: '桌面绿植', emoji: '🪴', category: 'gift', price: 22, bond: 12, unlockLevel: 26, desc: '把春天的一角搬进小屋。' },
    { id: 'painting', name: '房间挂画', emoji: '🖼️', category: 'gift', price: 32, bond: 15, unlockLevel: 30, desc: '墙上多了一幅软绵绵的云。' },
    { id: 'lamp', name: '暖光台灯', emoji: '🪔', category: 'gift', price: 26, bond: 13, unlockLevel: 35, desc: '晚上开灯，房间会变成蜂蜜色。' },
    { id: 'toy', name: '玩偶朋友', emoji: '🧸', category: 'gift', price: 35, bond: 20, unlockLevel: 41, desc: '以后有玩偶陪它一起发呆了。' },
    { id: 'star', name: '星星灯', emoji: '🌟', category: 'gift', price: 40, bond: 20, unlockLevel: 48, desc: '一小片星光照进房间。' }
  ];
  const ITEM_BY_ID = new Map(ITEMS.map((item) => [item.id, item]));
  const THEME_BY_ID = new Map(THEMES.map((theme) => [theme.id, theme]));
  const CATEGORY_LABELS = { food: '主食', drink: '饮品', gift: '礼物' };

  function clamp(value, min, max) {
    const n = Number(value);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, n));
  }
  function round1(value) { return Math.round(value * 10) / 10; }
  function formatPercent(value) { return Math.round(clamp(value, 0, 100)) + '%'; }

  function thresholdForLevel(level, total) {
    const n = clamp(total, 1, 1000000);
    const lv = clamp(Math.floor(level), 1, MAX_LEVEL);
    if (lv <= 1) return 0;
    return Math.min(n, Math.ceil(n * Math.pow((lv - 1) / (MAX_LEVEL - 1), 1 / LEVEL_POWER)));
  }
  function levelForMastered(mastered, total) {
    const m = clamp(mastered, 0, total);
    return clamp(1 + Math.floor((MAX_LEVEL - 1) * Math.pow(m / Math.max(1, total), LEVEL_POWER)), 1, MAX_LEVEL);
  }
  function titleForLevel(level) {
    const lv = clamp(Math.floor(level), 1, MAX_LEVEL);
    const stage = STAGES[Math.floor((lv - 1) / 5)];
    const segment = SEGMENTS[(lv - 1) % 5];
    return stage + ' · ' + segment;
  }
  function levelProgress(mastered, total) {
    const n = Math.max(1, Number(total) || 5278);
    const m = clamp(mastered, 0, n);
    const level = levelForMastered(m, n);
    const start = thresholdForLevel(level, n);
    const maxed = level >= MAX_LEVEL;
    const nextAt = maxed ? n : thresholdForLevel(level + 1, n);
    const span = Math.max(1, nextAt - start);
    const inLevel = Math.max(0, m - start);
    return {
      level, title: titleForLevel(level), stage: STAGES[Math.floor((level - 1) / 5)],
      mastered: m, total: n, start, nextAt, span, inLevel,
      need: maxed ? 0 : Math.max(0, nextAt - m),
      percent: maxed ? 100 : Math.round((inLevel / span) * 100),
      maxed
    };
  }
  function levelCoinReward(level) {
    const lv = clamp(Math.floor(level), 1, MAX_LEVEL);
    return 40 + lv * 4;
  }
  function themeForId(id) { return THEME_BY_ID.get(id) || null; }
  function itemsUnlockedAt(level) { return ITEMS.filter((item) => item.unlockLevel <= level); }
  function themesUnlockedAt(level) { return THEMES.filter((theme) => theme.unlockLevel <= level); }

  function defaultPet(now) {
    const t = Number.isFinite(now) ? now : Date.now();
    return {
      satiety: 78, hydration: 76, bond: 60, coins: 120,
      inventory: { rice: 2, water: 2, onigiri: 1, seashell: 1 },
      rewardLevel: 1, level: 1, theme: 'sunlit',
      lastTickAt: t, lastPetAt: 0, lastPlayAt: 0, lastInteractionAt: 0,
      totalInteractions: 0, fedCount: 0, drinkCount: 0, giftCount: 0,
      displayGifts: []
    };
  }

  function normalizePet(raw, now) {
    const t = Number.isFinite(now) ? now : Date.now();
    const base = defaultPet(t);
    if (!raw || typeof raw !== 'object') return base;
    const out = base;
    out.satiety = round1(clamp(raw.satiety, 0, 100));
    out.hydration = round1(clamp(raw.hydration, 0, 100));
    out.bond = round1(clamp(raw.bond, 0, 100));
    out.coins = Math.floor(clamp(raw.coins, 0, 100000000));
    out.level = clamp(Math.floor(Number(raw.level) || 1), 1, MAX_LEVEL);
    out.rewardLevel = clamp(Math.floor(Number(raw.rewardLevel) || 1), 1, MAX_LEVEL);
    out.theme = THEME_BY_ID.has(raw.theme) ? raw.theme : 'sunlit';
    out.lastTickAt = Number.isFinite(Number(raw.lastTickAt)) && Number(raw.lastTickAt) > 0 ? Number(raw.lastTickAt) : t;
    out.lastPetAt = Number.isFinite(Number(raw.lastPetAt)) ? Math.max(0, Number(raw.lastPetAt)) : 0;
    out.lastPlayAt = Number.isFinite(Number(raw.lastPlayAt)) ? Math.max(0, Number(raw.lastPlayAt)) : 0;
    out.lastInteractionAt = Number.isFinite(Number(raw.lastInteractionAt)) ? Math.max(0, Number(raw.lastInteractionAt)) : 0;
    out.totalInteractions = Math.floor(clamp(raw.totalInteractions, 0, 100000000));
    out.fedCount = Math.floor(clamp(raw.fedCount, 0, 100000000));
    out.drinkCount = Math.floor(clamp(raw.drinkCount, 0, 100000000));
    out.giftCount = Math.floor(clamp(raw.giftCount, 0, 100000000));
    const inventory = {};
    if (raw.inventory && typeof raw.inventory === 'object') {
      for (const item of ITEMS) {
        const count = Math.floor(clamp(raw.inventory[item.id], 0, 9999));
        if (count > 0) inventory[item.id] = count;
      }
    }
    out.inventory = inventory;
    out.displayGifts = Array.isArray(raw.displayGifts)
      ? Array.from(new Set(raw.displayGifts.filter((id) => ITEM_BY_ID.has(id) && ITEM_BY_ID.get(id).category === 'gift'))).slice(-12)
      : [];
    return out;
  }

  /* 离线结算：饱食度/水分随时间减少；长时间饿着或渴着，好感度自动下降。 */
  function applyElapsed(pet, now) {
    const t = Number.isFinite(now) ? now : Date.now();
    const last = Number.isFinite(Number(pet.lastTickAt)) && pet.lastTickAt > 0 ? Number(pet.lastTickAt) : t;
    const elapsedMs = Math.max(0, t - last);
    const hours = Math.min(elapsedMs / 3600000, 24 * 30);
    if (hours <= 0) {
      pet.lastTickAt = t;
      return { elapsedMs: 0, hours: 0, satietyLost: 0, hydrationLost: 0, bondLost: 0, bondGained: 0 };
    }
    const before = { satiety: pet.satiety, hydration: pet.hydration, bond: pet.bond };
    const hoursToSevereSatiety = Math.max(0, (pet.satiety - 15) / SATIETY_DECAY_PER_HOUR);
    const hoursToSevereHydration = Math.max(0, (pet.hydration - 15) / HYDRATION_DECAY_PER_HOUR);
    const severeSatietyHours = Math.max(0, hours - hoursToSevereSatiety);
    const severeHydrationHours = Math.max(0, hours - hoursToSevereHydration);
    pet.satiety = round1(clamp(pet.satiety - SATIETY_DECAY_PER_HOUR * hours, 0, 100));
    pet.hydration = round1(clamp(pet.hydration - HYDRATION_DECAY_PER_HOUR * hours, 0, 100));
    let bondGained = 0;
    let bondLost = 0;
    if (before.satiety >= 65 && before.hydration >= 65) {
      bondGained = Math.min(0.25 * hours, 100 - pet.bond);
      pet.bond += bondGained;
    }
    // 这里只计算“已经跌到 15 以下”的时间，不会因为普通一餐没吃就猛掉好感。
    if (severeSatietyHours > 0 || severeHydrationHours > 0) {
      bondLost = 0.75 * severeSatietyHours + 0.75 * severeHydrationHours + 0.15 * Math.max(severeSatietyHours, severeHydrationHours);
      pet.bond = Math.max(0, pet.bond - bondLost);
    }
    pet.bond = round1(clamp(pet.bond, 0, 100));
    pet.lastTickAt = t;
    return {
      elapsedMs, hours: round1(hours),
      satietyLost: round1(before.satiety - pet.satiety),
      hydrationLost: round1(before.hydration - pet.hydration),
      bondLost: round1(bondLost), bondGained: round1(bondGained)
    };
  }

  function moodInfo(pet) {
    const s = Number(pet.satiety) || 0;
    const h = Number(pet.hydration) || 0;
    const b = Number(pet.bond) || 0;
    if (s < 20 || h < 20) {
      if (s <= h) {
        return {
          id: 'hungry', label: '饿得转圈圈', short: '饿了', animation: 'walk',
          message: '大肥鱼的肚子咕咕叫，在房间里转来转去，耳朵一抖一抖的。快给它一碗大白饭吧。',
          urgent: true, tone: 'warm'
        };
      }
      return {
        id: 'thirsty', label: '渴得直张望', short: '口渴', animation: 'water',
        message: '大肥鱼渴得在屋里晃来晃去，时不时望向水碗。给它喝点水，它会立刻精神起来。',
        urgent: true, tone: 'blue'
      };
    }
    if (s < 45) {
      return {
        id: 'hungry', label: '肚子咕咕叫', short: '有点饿', animation: 'walk',
        message: '大肥鱼有点饿了，在房间里晃悠，耳朵也会抖动。一碗热腾腾的大白饭正合适。',
        urgent: false, tone: 'warm'
      };
    }
    if (h < 45) {
      return {
        id: 'thirsty', label: '想喝水', short: '有点渴', animation: 'look',
        message: '大肥鱼有点渴，耳朵轻轻耷拉着。给它倒杯水或者温牛奶吧。',
        urgent: false, tone: 'blue'
      };
    }
    if (b < 28) {
      return {
        id: 'lonely', label: '有点想你', short: '孤单', animation: 'idle',
        message: '大肥鱼趴在房间中央，看起来有点孤单。陪它玩一会儿，或者送个小礼物吧。',
        urgent: false, tone: 'purple'
      };
    }
    if (b < 55) {
      return {
        id: 'bored', label: '想玩一会儿', short: '有点无聊', animation: 'walk',
        message: '大肥鱼在屋里走来走去，耳朵一抖一抖，像是想找你玩。摸摸它，或者送个礼物吧。',
        urgent: false, tone: 'orange'
      };
    }
    return {
      id: 'happy', label: '心满意足', short: '很开心', animation: 'idle',
      message: '大肥鱼在房间里悠哉地翘着尾巴，耳朵放松地垂着，今天心情很好。',
      urgent: false, tone: 'green'
    };
  }

  /* 等级来自全词库“已掌握”词数；升级奖励只发一次，高水位记在 pet.rewardLevel。 */
  function syncLevel(pet, mastered, total, now) {
    const t = Number.isFinite(now) ? now : Date.now();
    const progress = levelProgress(mastered, total);
    const before = clamp(Math.floor(Number(pet.rewardLevel) || 1), 1, MAX_LEVEL);
    const after = progress.level;
    const level = after;
    let coins = 0;
    const newLevels = [];
    if (after > before) {
      for (let lv = before + 1; lv <= after; lv++) {
        newLevels.push(lv);
        coins += levelCoinReward(lv);
      }
      pet.coins = clamp((Number(pet.coins) || 0) + coins, 0, 100000000);
    }
    pet.level = level;
    pet.rewardLevel = Math.max(before, after);
    const unlockedItems = newLevels.length ? ITEMS.filter((item) => item.unlockLevel > before && item.unlockLevel <= after).map((item) => item.id) : [];
    const unlockedThemes = newLevels.length ? THEMES.filter((theme) => theme.unlockLevel > before && theme.unlockLevel <= after).map((theme) => theme.id) : [];
    return { level, beforeLevel: before, newLevels, coins, unlockedItems, unlockedThemes, progress, title: progress.title };
  }

  function buyItem(pet, itemId, level) {
    const item = ITEM_BY_ID.get(itemId);
    if (!item) return { ok: false, reason: 'unknown' };
    if ((Number(level) || 1) < item.unlockLevel) return { ok: false, reason: 'locked', item };
    if ((Number(pet.coins) || 0) < item.price) return { ok: false, reason: 'poor', item };
    pet.coins = Math.floor(pet.coins) - item.price;
    pet.inventory[item.id] = Math.floor(Number(pet.inventory[item.id]) || 0) + 1;
    return { ok: true, item, count: pet.inventory[item.id], coins: pet.coins };
  }

  function useItem(pet, itemId, now) {
    const item = ITEM_BY_ID.get(itemId);
    if (!item) return { ok: false, reason: 'unknown' };
    const count = Math.floor(Number(pet.inventory[itemId]) || 0);
    if (count <= 0) return { ok: false, reason: 'empty', item };
    const t = Number.isFinite(now) ? now : Date.now();
    const before = { satiety: pet.satiety, hydration: pet.hydration, bond: pet.bond };
    pet.inventory[itemId] = count - 1;
    if (pet.inventory[itemId] <= 0) delete pet.inventory[itemId];
    let bondAdded = Number(item.bond) || 0;
    if (item.category === 'food') {
      const full = pet.satiety >= 95;
      pet.satiety = round1(clamp(pet.satiety + (item.satiety || 0), 0, 100));
      if (item.hydration) pet.hydration = round1(clamp(pet.hydration + item.hydration, 0, 100));
      if (full) { pet.bond = round1(clamp(pet.bond + Math.max(1, Math.ceil(bondAdded / 2)), 0, 100)); }
      else { pet.bond = round1(clamp(pet.bond + bondAdded, 0, 100)); }
      pet.fedCount++;
    } else if (item.category === 'drink') {
      const full = pet.hydration >= 95;
      pet.hydration = round1(clamp(pet.hydration + (item.hydration || 0), 0, 100));
      if (item.satiety) pet.satiety = round1(clamp(pet.satiety + item.satiety, 0, 100));
      pet.bond = round1(clamp(pet.bond + (full ? Math.max(1, Math.ceil(bondAdded / 2)) : bondAdded), 0, 100));
      pet.drinkCount++;
    } else {
      pet.bond = round1(clamp(pet.bond + bondAdded, 0, 100));
      pet.giftCount++;
      if (pet.displayGifts.indexOf(item.id) < 0) pet.displayGifts.push(item.id);
      if (pet.displayGifts.length > 12) pet.displayGifts = pet.displayGifts.slice(-12);
    }
    pet.totalInteractions++;
    pet.lastInteractionAt = t;
    const mood = moodInfo(pet);
    let message;
    if (item.category === 'food') {
      message = item.favorite
        ? '是大白饭！大肥鱼的眼睛一下子亮了，抱着碗吃得香喷喷。'
        : '大肥鱼把' + item.name + '吃得干干净净，满足地拍了拍肚子。';
    } else if (item.category === 'drink') {
      message = '大肥鱼咕嘟咕嘟喝完了' + item.name + '，嘴边还挂着一点水珠。';
    } else {
      message = '你把' + item.name + '送给了大肥鱼。它开心地转了一圈，把礼物收进了小屋。';
    }
    return {
      ok: true, item, category: item.category, favorite: !!item.favorite, message, mood,
      before, after: { satiety: pet.satiety, hydration: pet.hydration, bond: pet.bond },
      satietyGain: round1(pet.satiety - before.satiety),
      hydrationGain: round1(pet.hydration - before.hydration),
      bondGain: round1(pet.bond - before.bond)
    };
  }

  function petPet(pet, now) {
    const t = Number.isFinite(now) ? now : Date.now();
    const cooldownMs = 15000;
    const remaining = cooldownMs - (t - (Number(pet.lastPetAt) || 0));
    if (remaining > 0) {
      return { ok: false, reason: 'cooldown', waitSeconds: Math.ceil(remaining / 1000), mood: moodInfo(pet) };
    }
    pet.lastPetAt = t;
    const moodNow = moodInfo(pet);
    if (moodNow.urgent) {
      return { ok: false, reason: 'urgent', message: '大肥鱼现在' + (moodNow.id === 'hungry' ? '饿' : '渴') + '得没力气闹腾了，先喂它吃点东西吧。', mood: moodNow };
    }
    const gain = 2;
    pet.bond = round1(clamp(pet.bond + gain, 0, 100));
    pet.totalInteractions++;
    pet.lastInteractionAt = t;
    return {
      ok: true, reason: 'pet', gain, message: '大肥鱼眯起眼睛蹭了蹭你的手，耳朵轻轻抖了两下，好像很喜欢。',
      mood: moodInfo(pet)
    };
  }

  function playWithPet(pet, now) {
    const t = Number.isFinite(now) ? now : Date.now();
    const remaining = 45000 - (t - (Number(pet.lastPlayAt) || 0));
    if (remaining > 0) {
      return { ok: false, reason: 'cooldown', waitSeconds: Math.ceil(remaining / 1000), mood: moodInfo(pet) };
    }
    const beforeMood = moodInfo(pet);
    if (beforeMood.urgent) {
      return { ok: false, reason: 'urgent', message: '大肥鱼现在' + (beforeMood.id === 'hungry' ? '饿' : '渴') + '得没力气玩，先喂点东西吧。', mood: beforeMood };
    }
    pet.lastPlayAt = t;
    pet.bond = round1(clamp(pet.bond + 4, 0, 100));
    pet.satiety = round1(clamp(pet.satiety - 1.5, 0, 100));
    pet.hydration = round1(clamp(pet.hydration - 2, 0, 100));
    pet.totalInteractions++;
    pet.lastInteractionAt = t;
    return {
      ok: true, reason: 'play', gain: 4, message: '你陪大肥鱼玩了一会儿，它在屋里蹦蹦跳跳，连耳朵都兴奋地抖了起来。',
      mood: moodInfo(pet)
    };
  }

  function setTheme(pet, themeId, level) {
    const theme = THEME_BY_ID.get(themeId);
    if (!theme) return { ok: false, reason: 'unknown' };
    if ((Number(level) || 1) < theme.unlockLevel) return { ok: false, reason: 'locked', theme };
    pet.theme = theme.id;
    return { ok: true, theme };
  }

  function careLine(pet) {
    const m = moodInfo(pet);
    return m.message;
  }

  root.CIJIE_PET = {
    MAX_LEVEL, STAGES, SEGMENTS, THEMES, ITEMS, ITEM_BY_ID, CATEGORY_LABELS,
    SATIETY_DECAY_PER_HOUR, HYDRATION_DECAY_PER_HOUR,
    clamp, round1, formatPercent,
    thresholdForLevel, levelForMastered, titleForLevel, levelProgress, levelCoinReward,
    themeForId, itemsUnlockedAt, themesUnlockedAt,
    defaultPet, normalizePet, applyElapsed, moodInfo, syncLevel, buyItem, useItem, petPet, playWithPet, setTheme, careLine
  };
})(typeof window !== 'undefined' ? window : globalThis);
