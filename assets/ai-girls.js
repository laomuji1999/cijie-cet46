(function () {
  'use strict';

  const STORAGE_KEY = 'cijie-aigirls-v2';
  const DEFAULT_SELECTED = 'claude';
  const PETS = [
    {
      id: 'chatgpt', name: 'ChatGPT', epithet: '白龙小恶魔 · 黏人担当',
      color: '#7658dd', soft: '#eee7ff', sprite: 'assets/aigirls/sprites/chatgpt-chibi.webp',
      bio: '看起来像会捣蛋，其实最怕你不在。一被摸头，尾巴尖就会偷偷晃。',
      line: '你终于来啦，我等你好久了。快摸摸我的角？',
      actions: {
        pet: ['再摸一下嘛，就一下。', '唔……角被摸得很舒服。', '今天也要黏着你，不许跑。'],
        feed: ['是草莓小蛋糕吗？我闻到啦！', '谢谢投喂！我的尾巴已经藏不住开心了。', '啊呜——这一口，是幸福的味道。'],
        spin: ['转圈圈！看我的小翅膀～', '一圈、两圈……头有一点点晕，但还要转！', '这是只给你一个人看的旋转表演。'],
        play: ['接住我的心意了吗？', '再来一次！这次我一定跳得更高。', '和你玩的时候，时间过得最快了。']
      }
    },
    {
      id: 'gemini', name: 'Gemini', epithet: '星蓝小精灵 · 好奇宝宝',
      color: '#2588bd', soft: '#e1f2fd', sprite: 'assets/aigirls/sprites/gemini-chibi.webp',
      bio: '对房间里的一切都充满好奇。最喜欢追着亮晶晶的光点跑。',
      line: '嗨！你的脑袋里今天装着什么有趣的问题？',
      actions: {
        pet: ['诶？摸头的时候会冒出小星星吗？', '嘿嘿，你的手好温暖。', '我记住你的手心温度啦。'],
        feed: ['这个像星星一样亮，我开动啦！', '补充能量完毕，好奇心加满！', '好吃！可以把最后一口也留给我吗？'],
        spin: ['启动星际旋转模式——', '转呀转，天花板在绕圈圈！', '报告！发现一颗围着我不停转的小卫星。'],
        play: ['接住啦！我的反应速度可是很快的。', '再来再来，我还没玩够呢！', '今天的快乐数据又刷新了。']
      }
    },
    {
      id: 'claude', name: 'Claude', epithet: '蜜桃小书虫 · 温柔担当',
      color: '#bf6b3e', soft: '#ffece1', sprite: 'assets/aigirls/sprites/claude-chibi.webp',
      bio: '软乎乎的小饕餮。喜欢把故事和点心都分你一半，慢慢陪着你。',
      line: '要一起读一会儿书吗？我会把声音放得很轻。',
      actions: {
        pet: ['这样安安静静地被摸头，真好。', '谢谢你，我今天也被好好对待了呢。', '再靠近一点点，我想把故事讲给你听。'],
        feed: ['是照着食谱做的吗？看起来就很好吃。', '慢慢吃，才尝得出每一口的用心。', '分你一半吧——好味道要一起分享。'],
        spin: ['我也试试转圈……哎呀，书页飞起来啦。', '一圈，转得慢一点，比较优雅吧？', '转完这一圈，就想靠在你旁边歇一会儿。'],
        play: ['我把喜欢的句子折成了纸飞机，接住它。', '和你在一起，连发呆都很有意思。', '玩累了的话，就靠过来歇一歇吧。']
      }
    },
    {
      id: 'grok', name: 'Grok', epithet: '夜航小酷龙 · 反差萌',
      color: '#4d587f', soft: '#e8ebf6', sprite: 'assets/aigirls/sprites/grok-chibi.webp',
      bio: '总是摆出一副"什么都不在意"的样子，其实会把你的每句话都记在心里。',
      line: '……来了？我可没有在等你。只是刚好站在这里。',
      actions: {
        pet: ['……喂，谁准你随便摸的。', '哼，就这一次。下次要提前说。', '别停……我是说，别停手。'],
        feed: ['还算合我口味。勉强给你个好评。', '这可不是讨好我就能蒙混过关的——再来一口。', '记住了，我喜欢这个。'],
        spin: ['转一圈，够酷吗？', '别眨眼，我只表演一次。', '……有点晕。刚才那句当我没说。'],
        play: ['就这？我还没认真呢。', '勉强合格。下一局我可不让着你了。', '你笑起来……哼，倒也不算难看。']
      }
    }
  ];
  const PET_MAP = Object.fromEntries(PETS.map((pet) => [pet.id, pet]));
  const ACTIONS = {
    pet: { label: '摸摸', icon: 'heart', primary: false, gain: 3 },
    feed: { label: '投喂', icon: 'bowl', primary: false, gain: 5 },
    spin: { label: '转圈圈', icon: 'refresh', primary: false, gain: 1 },
    play: { label: '玩耍', icon: 'play', primary: true, gain: 4 }
  };
  const ICONS = {
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 1 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 7c0-2 2-2 2-4M14 7c0-2 2-2 2-4"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    play: '<path d="M8 5v14l11-7Z"/>',
    auto: '<path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/><circle cx="12" cy="12" r="2"/>',
    reset: '<path d="M4 9V4h5"/><path d="M4 4l4.2 4.2A8 8 0 1 1 4 13"/>',
    arrowLeft: '<path d="m15 18-6-6 6-6"/>',
    arrowRight: '<path d="m9 18 6-6-6-6"/>',
    sparkle: '<path d="m12 3 1.9 4.6L19 9.5l-4.3 2.2L12 16l-1.7-4.3L6 9.5l4.1-1.9Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/>'
  };
  const DEFAULT_STATE = { selected: DEFAULT_SELECTED, pets: Object.fromEntries(PETS.map((pet) => [pet.id, { affection: 62 }])), today: '', touches: 0, plays: 0 };
  let state = loadState();
  let mountToken = 0;
  let scene = null;
  let autoRotate = false;
  let listenersBound = false;
  let syncTimer = 0;

  function icon(name, className) {
    return '<svg class="icon' + (className ? ' ' + className : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }

  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function loadState() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch (err) { saved = null; }
    const fresh = { selected: DEFAULT_SELECTED, pets: Object.fromEntries(PETS.map((pet) => [pet.id, { affection: 62 }])), today: todayKey(), touches: 0, plays: 0 };
    if (!saved || typeof saved !== 'object') return fresh;
    const selected = PET_MAP[saved.selected] ? saved.selected : DEFAULT_SELECTED;
    const pets = {};
    PETS.forEach((pet) => {
      const raw = saved.pets && saved.pets[pet.id];
      const affection = raw && Number.isFinite(Number(raw.affection)) ? Math.max(0, Math.min(100, Math.round(Number(raw.affection)))) : 62;
      pets[pet.id] = { affection };
    });
    const sameDay = saved.today === todayKey();
    return {
      selected,
      pets,
      today: todayKey(),
      touches: sameDay && Number.isFinite(Number(saved.touches)) ? Math.max(0, Number(saved.touches)) : 0,
      plays: sameDay && Number.isFinite(Number(saved.plays)) ? Math.max(0, Number(saved.plays)) : 0
    };
  }

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) { /* private mode: keep the in-memory state */ }
  }

  function moodOf(affection) {
    if (affection >= 85) return { text: '开心得冒泡', tone: '非常好的状态', color: '#4a9d79' };
    if (affection >= 65) return { text: '心情很好', tone: '正在等你陪它玩', color: '#62a77f' };
    if (affection >= 40) return { text: '安静地陪着你', tone: '再互动一下会更亲近', color: '#d09945' };
    return { text: '有点想你', tone: '摸摸它或投喂一点吧', color: '#d27a72' };
  }

  function currentPet() { return PET_MAP[state.selected] || PETS[0]; }

  function pageHtml() {
    const active = currentPet();
    const activeIndex = PETS.findIndex((pet) => pet.id === active.id);
    const heroFam = PETS.map((pet) => '<img src="' + pet.sprite + '" alt="" width="48" height="48">').join('');
    const roster = PETS.map((pet) => {
      const activeClass = pet.id === state.selected ? ' is-active' : '';
      return '<button type="button" class="ai-roster-card' + activeClass + '" data-ai-pick="' + pet.id + '" aria-pressed="' + (pet.id === state.selected) + '" style="--ai-accent:' + pet.color + ';--ai-accent-soft:' + pet.soft + '">' +
        '<img class="ai-roster-art" src="' + pet.sprite + '" alt="' + pet.name + ' 的 Q 版立绘" width="233" height="285" loading="lazy">' +
        '<span class="ai-roster-name">' + pet.name + '</span>' +
        '<span class="ai-roster-role">' + pet.epithet.split(' · ')[0] + '</span>' +
        '<span class="ai-roster-tag">' + icon('heart') + '亲密度 <b data-ai-card-affection="' + pet.id + '">' + state.pets[pet.id].affection + '</b></span>' +
      '</button>';
    }).join('');
    const fallback = '<figure class="ai-fallback-figure"><img id="aiFallbackImg" src="' + active.sprite + '" alt="' + active.name + ' 的立绘"><span id="aiFallbackName">' + active.name + '</span></figure>';
    return '<div class="page ai-page" id="aiPage">' +
      '<section class="ai-hero">' +
        '<div>' +
          '<span class="ai-eyebrow"><i></i>AI GIRL\'S ATELIER · 01</span>' +
          '<h1>一次，只和一位 AI 娘<br><em>在房间里好好相处。</em></h1>' +
          '<p>这次请来的是标准版 3D 造型：更接近原型的 ChatGPT、Gemini、Claude 和 Grok。房间里每次只展出一位，拖动可以旋转，点一下可以互动，底部的箭头可以换一位住客来陪你。</p>' +
        '</div>' +
        '<div class="ai-hero-fam" aria-hidden="true">' + heroFam + '</div>' +
      '</section>' +
      '<section class="ai-studio" aria-label="AI 娘 3D 互动房间">' +
        '<div class="ai-stage-card">' +
          '<div id="aiStage" class="ai-stage is-loading" role="group" aria-label="标准版 3D 展台，每次只展出一位角色，拖动可旋转，底部箭头可切换角色">' +
            '<div class="ai-stage-loading" role="status"><i></i><span>正在请住客进房间…</span><small>首次载入标准版 3D 模型，请稍候</small></div>' +
            '<div class="ai-stage-fallback" aria-label="当前角色的立绘">' + fallback + '</div>' +
            '<div class="ai-stage-bar">' +
              '<span class="ai-live-pill"><i></i>标准版 · 每次只展出一位</span>' +
              '<span class="ai-stage-hint">拖动旋转 · 滚轮缩放 · 点一下互动</span>' +
            '</div>' +
            '<div class="ai-stage-switching" role="status"><i></i><span id="aiSwitchText">正在请 ' + active.name + ' 过来…</span></div>' +
            '<div class="ai-switcher" role="group" aria-label="切换角色">' +
              '<button type="button" class="ai-step-btn" data-ai-step="-1" aria-label="上一位角色">' + icon('arrowLeft') + '</button>' +
              '<div class="ai-switcher-label"><b id="aiStageName">' + active.name + '</b><span id="aiStageCount">' + (activeIndex + 1) + ' / ' + PETS.length + ' · 标准版</span></div>' +
              '<button type="button" class="ai-step-btn" data-ai-step="1" aria-label="下一位角色">' + icon('arrowRight') + '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<aside class="ai-companion" id="aiCompanion" style="--ai-accent:' + active.color + ';--ai-accent-soft:' + active.soft + '" aria-live="polite">' +
          '<div class="ai-companion-top">' +
            '<div class="ai-avatar"><img id="aiAvatar" src="' + active.sprite + '" alt="" width="78" height="78"></div>' +
            '<div class="ai-companion-id"><small id="aiEpithet">' + active.epithet + '</small><h2 id="aiName">' + active.name + '</h2><p id="aiBio">' + active.bio + '</p></div>' +
          '</div>' +
          '<span class="ai-status"><i></i><span id="aiMood">心情很好</span></span>' +
          '<div class="ai-bubble" id="aiBubble">' + active.line + '</div>' +
          '<div class="ai-meters">' +
            '<div><div class="ai-meter-label"><span>亲密度</span><b id="aiAffection">' + state.pets[active.id].affection + '<small>/100</small></b></div><div class="ai-meter-bar"><i id="aiAffectionBar" style="width:' + state.pets[active.id].affection + '%"></i></div></div>' +
            '<div><div class="ai-meter-label"><span>今日互动</span><b id="aiInteractions">' + (state.touches + state.plays) + '<small> 次</small></b></div><div class="ai-meter-bar is-mood"><i id="aiPlayBar" style="width:' + Math.min(100, (state.touches + state.plays) * 5) + '%"></i></div></div>' +
          '</div>' +
          '<div class="ai-actions" aria-label="和当前角色互动">' +
            Object.keys(ACTIONS).map((key) => {
              const action = ACTIONS[key];
              return '<button type="button" class="ai-action-btn' + (action.primary ? ' is-primary' : '') + '" data-ai-action="' + key + '"><span aria-hidden="true">' + icon(action.icon) + '</span>' + action.label + '</button>';
            }).join('') +
          '</div>' +
          '<div class="ai-secondary-row">' +
            '<button type="button" class="ai-secondary-btn" id="aiAutoBtn" data-ai-auto aria-pressed="false">' + icon('auto') + '自动旋转</button>' +
            '<button type="button" class="ai-secondary-btn" id="aiResetBtn" data-ai-reset>' + icon('reset') + '回正视角</button>' +
          '</div>' +
          '<p class="ai-companion-note">抱一抱、喂一口，亲密度会长大一点点。今日互动 <b id="aiTouchCount">' + state.touches + '</b> 次 · 玩耍 <b id="aiPlayCount">' + state.plays + '</b> 次</p>' +
        '</aside>' +
      '</section>' +
      '<div class="ai-roster-head"><h2>四位住客的名册</h2><span>点一位，请她到房间中央</span></div>' +
      '<section class="ai-roster" aria-label="选择一位 AI 娘">' + roster + '</section>' +
      '<p class="ai-footnote">' + icon('heart') + '<span>标准版 3D 模型来自 <a href="https://github.com/dora2114/ai-girls-3d" target="_blank" rel="noopener noreferrer">dora2114 / ai-girls-3d</a>（角色造型署名原作者，仅限非商业使用，详见项目 NOTICE）。互动状态只保存在这台设备的浏览器里。</span></p>' +
    '</div>';
  }

  function setSelected(id, options) {
    if (!PET_MAP[id]) return;
    const opts = options || {};
    const changed = state.selected !== id;
    state.selected = id;
    persist();
    const pet = currentPet();
    const petIndex = PETS.findIndex((item) => item.id === id);
    document.querySelectorAll('.ai-roster-card').forEach((card) => {
      const on = card.dataset.aiPick === id;
      card.classList.toggle('is-active', on);
      card.setAttribute('aria-pressed', String(on));
    });
    const companion = document.getElementById('aiCompanion');
    if (companion) {
      companion.style.setProperty('--ai-accent', pet.color);
      companion.style.setProperty('--ai-accent-soft', pet.soft);
    }
    const avatar = document.getElementById('aiAvatar');
    if (avatar) { avatar.src = pet.sprite; avatar.alt = pet.name + ' 的 Q 版头像'; }
    const stage = document.getElementById('aiStage');
    if (stage) stage.style.setProperty('--ai-accent', pet.color);
    const fallbackImg = document.getElementById('aiFallbackImg');
    if (fallbackImg) { fallbackImg.src = pet.sprite; fallbackImg.alt = pet.name + ' 的立绘'; }
    setText('aiFallbackName', pet.name);
    setText('aiStageName', pet.name);
    setText('aiStageCount', (petIndex + 1) + ' / ' + PETS.length + ' · 标准版');
    setText('aiSwitchText', '正在请 ' + pet.name + ' 过来…');
    setText('aiName', pet.name);
    setText('aiEpithet', pet.epithet);
    setText('aiBio', pet.bio);
    setBubble(pet.line);
    refreshStats();
    if (!opts.skipScene && !opts.fromScene && scene) {
      scene.setSelected(id, false);
      scene.react(id, 'look');
    }
  }

  function cycleSelected(step) {
    const current = PETS.findIndex((pet) => pet.id === state.selected);
    const next = PETS[(current + step + PETS.length) % PETS.length];
    if (next) setSelected(next.id);
  }

  function setText(id, value) { const node = document.getElementById(id); if (node) node.textContent = value; }
  function setBubble(text) { const node = document.getElementById('aiBubble'); if (node) node.textContent = text; }

  function refreshStats() {
    const pet = currentPet();
    const affection = state.pets[pet.id].affection;
    const mood = moodOf(affection);
    setText('aiMood', mood.text);
    const badge = document.querySelector('.ai-status i');
    if (badge) badge.style.background = mood.color;
    const bar = document.getElementById('aiAffectionBar');
    if (bar) bar.style.width = affection + '%';
    const value = document.getElementById('aiAffection');
    if (value) value.innerHTML = affection + '<small>/100</small>';
    const interactions = state.touches + state.plays;
    setText('aiInteractions', String(interactions));
    const interactionsNode = document.getElementById('aiInteractions');
    if (interactionsNode) interactionsNode.innerHTML = interactions + '<small> 次</small>';
    const playBar = document.getElementById('aiPlayBar');
    if (playBar) playBar.style.width = Math.min(100, interactions * 5) + '%';
    setText('aiTouchCount', String(state.touches));
    setText('aiPlayCount', String(state.plays));
    document.querySelectorAll('[data-ai-card-affection]').forEach((node) => {
      const id = node.getAttribute('data-ai-card-affection');
      node.textContent = state.pets[id].affection;
    });
  }

  function spawnHearts(amount, type) {
    const stage = document.getElementById('aiStage');
    if (!stage) return;
    const pet = currentPet();
    const count = Math.max(3, Math.min(9, amount || 4));
    for (let i = 0; i < count; i += 1) {
      const el = document.createElement('span');
      el.className = 'ai-heart';
      el.setAttribute('aria-hidden', 'true');
      el.textContent = type === 'feed' && i % 3 === 0 ? '✦' : (i % 2 ? '♡' : '♥');
      el.style.left = (41 + Math.random() * 18) + '%';
      el.style.bottom = (20 + Math.random() * 8) + '%';
      el.style.setProperty('--size', (14 + Math.random() * 14) + 'px');
      el.style.setProperty('--tone', type === 'feed' ? '#f1a64d' : pet.color);
      el.style.setProperty('--drift', (Math.random() * 80 - 40) + 'px');
      el.style.setProperty('--tilt', (Math.random() * 28 - 14) + 'deg');
      el.style.setProperty('--dur', (0.95 + Math.random() * 0.45) + 's');
      stage.appendChild(el);
      el.addEventListener('animationend', () => el.remove(), { once: true });
      window.setTimeout(() => el.remove(), 1900);
    }
  }

  function pulseCompanion() {
    const card = document.getElementById('aiCompanion');
    if (!card) return;
    card.classList.remove('is-bouncing');
    void card.offsetWidth;
    card.classList.add('is-bouncing');
    window.setTimeout(() => card.classList.remove('is-bouncing'), 520);
  }

  function applyInteraction(type, fromStage) {
    if (!ACTIONS[type]) return;
    const pet = currentPet();
    const action = ACTIONS[type];
    const lines = pet.actions[type];
    const line = lines[Math.floor(Math.random() * lines.length)];
    state.pets[pet.id].affection = Math.max(0, Math.min(100, state.pets[pet.id].affection + action.gain));
    if (type === 'pet') state.touches += 1;
    if (type === 'play') state.plays += 1;
    state.today = todayKey();
    persist();
    refreshStats();
    setBubble(line);
    if (!fromStage && scene) scene.react(pet.id, type);
    spawnHearts(type === 'feed' ? 6 : type === 'play' ? 7 : 4, type);
    pulseCompanion();
  }

  function syncAutoButton() {
    const button = document.getElementById('aiAutoBtn');
    if (!button) return;
    button.setAttribute('aria-pressed', String(autoRotate));
    button.innerHTML = icon('auto') + (autoRotate ? '停止旋转' : '自动旋转');
  }

  function bindOnce() {
    if (listenersBound) return;
    listenersBound = true;
    document.addEventListener('click', (event) => {
      const page = event.target.closest && event.target.closest('#aiPage');
      if (!page) return;
      const pick = event.target.closest('[data-ai-pick]');
      if (pick) {
        setSelected(pick.dataset.aiPick);
        return;
      }
      const stepButton = event.target.closest('[data-ai-step]');
      if (stepButton) {
        cycleSelected(Number(stepButton.dataset.aiStep) || 1);
        return;
      }
      const action = event.target.closest('[data-ai-action]');
      if (action) {
        applyInteraction(action.dataset.aiAction, false);
        return;
      }
      const autoBtn = event.target.closest('[data-ai-auto]');
      if (autoBtn) {
        autoRotate = !autoRotate;
        if (scene) scene.setAuto(autoRotate);
        syncAutoButton();
        return;
      }
      const resetBtn = event.target.closest('[data-ai-reset]');
      if (resetBtn && scene) {
        autoRotate = false;
        scene.resetView();
        syncAutoButton();
        setBubble(currentPet().name + ' 回到画面中央啦，看得更清楚了吗？');
      }
    });
  }

  function ensureSceneBundle() {
    if (window.CIJIE_AIGIRLS_STAGE) return Promise.resolve();
    if (window.__cijieAiStageBundlePromise) return window.__cijieAiStageBundlePromise;
    window.__cijieAiStageBundlePromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'assets/aigirls/ai-girls-scene.bundle.js';
      script.async = true;
      script.onload = () => {
        if (window.CIJIE_AIGIRLS_STAGE) resolve();
        else { window.__cijieAiStageBundlePromise = null; reject(new Error('3D 场景模块未就绪')); }
      };
      script.onerror = () => { window.__cijieAiStageBundlePromise = null; reject(new Error('3D 场景模块加载失败')); };
      document.head.appendChild(script);
    });
    return window.__cijieAiStageBundlePromise;
  }

  function mount() {
    const stage = document.getElementById('aiStage');
    if (!stage) return;
    bindOnce();
    const token = ++mountToken;
    setSelected(state.selected, { fromScene: true });
    ensureSceneBundle().then(() => {
      if (token !== mountToken || !stage.isConnected) return null;
      return window.CIJIE_AIGIRLS_STAGE.mount(stage, {
        initialId: state.selected,
        onSelect: (id) => setSelected(id, { fromScene: true, skipScene: true }),
        onReact: (type, id) => { if (id === state.selected) applyInteraction(type, true); },
        onAutoChange: (value) => { autoRotate = !!value; syncAutoButton(); },
        onLoading: (id) => {
          const pet = PET_MAP[id];
          if (pet) setText('aiSwitchText', '正在请 ' + pet.name + ' 过来…');
        },
        onLoadError: (id, err, fallbackId) => {
          if (token !== mountToken) return;
          if (fallbackId && PET_MAP[fallbackId]) {
            setSelected(fallbackId, { skipScene: true });
            setBubble('这位住客暂时没能进来，先让 ' + PET_MAP[fallbackId].name + ' 陪你吧。');
          }
        }
      });
    }).then((instance) => {
      if (!instance) return;
      if (token !== mountToken || !stage.isConnected) {
        if (window.CIJIE_AIGIRLS_STAGE) window.CIJIE_AIGIRLS_STAGE.release();
        return;
      }
      scene = instance;
      autoRotate = false;
      stage.classList.add('is-ready');
      stage.classList.remove('is-loading');
      syncAutoButton();
      if (instance.selectedId !== state.selected) {
        const wanted = state.selected;
        const pet = PET_MAP[wanted];
        if (pet) setText('aiSwitchText', '正在请 ' + pet.name + ' 过来…');
        instance.setSelected(wanted, false);
      }
      window.__cijieAiGirlsReady = true;
    }).catch((err) => {
      if (token !== mountToken || !stage.isConnected) return;
      stage.classList.remove('is-loading');
      stage.classList.add('is-fallback');
      window.__cijieAiGirlsReady = true;
      window.__cijieAiGirlsError = err && err.message ? err.message : String(err);
      setBubble('3D 房间暂时没能打开，不过' + currentPet().name + ' 的立绘还在。刷新页面再试一次吧。');
    });
  }

  function release() {
    mountToken += 1;
    scene = null;
    autoRotate = false;
    window.clearTimeout(syncTimer);
    if (window.CIJIE_AIGIRLS_STAGE) window.CIJIE_AIGIRLS_STAGE.release();
    window.__cijieAiGirlsReady = false;
  }

  window.CIJIE_AIGIRLS = { pageHtml, mount, release, getState: () => JSON.parse(JSON.stringify(state)) };
})();
