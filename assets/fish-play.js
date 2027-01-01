(function () {
  'use strict';

  const GIRLS = [
    { id: 'chatgpt', name: 'ChatGPT', sprite: 'assets/aigirls/sprites/chatgpt-chibi.webp' },
    { id: 'gemini', name: 'Gemini', sprite: 'assets/aigirls/sprites/gemini-chibi.webp' },
    { id: 'claude', name: 'Claude', sprite: 'assets/aigirls/sprites/claude-chibi.webp' },
    { id: 'grok', name: 'Grok', sprite: 'assets/aigirls/sprites/grok-chibi.webp' }
  ];

  const PLANE_SVG = '<svg viewBox="0 0 260 150" role="img" aria-label="准备起飞的大飞机" focusable="false">' +
    '<ellipse cx="138" cy="140" rx="86" ry="8" fill="#51467d" opacity=".11"/>' +
    '<path d="M120 64 C138 34 174 20 207 24 C190 41 163 59 148 73 Z" fill="#95d9c1" stroke="#4c6680" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M208 66 L232 38 L248 42 L229 86 Z" fill="#ffd36a" stroke="#4c6680" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M212 85 L248 96 L241 106 L204 96 Z" fill="#ffd36a" stroke="#4c6680" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M36 83 C62 56 148 49 221 63 C244 67 248 86 224 94 C173 107 96 104 51 97 C40 95 32 90 36 83 Z" fill="#fff7e7" stroke="#4c6680" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M60 96 C116 108 180 102 224 90" fill="none" stroke="#ffb7c8" stroke-width="6" stroke-linecap="round" opacity=".9"/>' +
    '<path d="M116 97 C145 110 175 125 198 137 C163 135 125 124 90 108 Z" fill="#76c9b9" stroke="#4c6680" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M55 69 Q71 59 88 68 L84 81 Q70 79 54 83 Z" fill="#8ad5eb" stroke="#4c6680" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path d="M88 73 Q105 60 126 65" fill="none" stroke="#4c6680" stroke-width="2" stroke-linecap="round" opacity=".5"/>' +
    '<circle cx="112" cy="73" r="5" fill="#8ad5eb" stroke="#4c6680" stroke-width="2.2"/>' +
    '<circle cx="134" cy="71" r="5" fill="#8ad5eb" stroke="#4c6680" stroke-width="2.2"/>' +
    '<circle cx="156" cy="70" r="5" fill="#8ad5eb" stroke="#4c6680" stroke-width="2.2"/>' +
    '<circle cx="178" cy="70" r="5" fill="#8ad5eb" stroke="#4c6680" stroke-width="2.2"/>' +
    '<path d="M196 73 Q209 72 220 75" fill="none" stroke="#4c6680" stroke-width="2.5" stroke-linecap="round" opacity=".45"/>' +
    '<rect x="28" y="82" width="12" height="10" rx="4" fill="#7d6fa5" stroke="#4c6680" stroke-width="2.5"/>' +
    '<path d="M27 87 L12 72 M27 87 L9 91 M27 87 L14 104" fill="none" stroke="#7d6fa5" stroke-width="4" stroke-linecap="round"/>' +
    '<circle cx="27" cy="87" r="4.5" fill="#ffe59c" stroke="#4c6680" stroke-width="2"/>' +
    '<path d="M222 78 Q229 77 235 80" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>' +
  '</svg>';

  const SPRAY_ICON = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13h9v6H5z"/><path d="M9 13V9h5v2"/><path d="M12 5h5v4"/><path d="M17 6h3M17 9h3M17 3h3"/></svg>';
  const TOUR_ICON = '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m14 7 5 5-5 5"/><path d="M5 5v14"/></svg>';

  function girlButton(girl) {
    return '<button type="button" class="fish-girl" data-fish-girl="' + girl.id + '" aria-label="选择 ' + girl.name + ' 当访客">' +
      '<span class="fish-bubble" aria-hidden="true">串门啦～</span>' +
      '<img src="' + girl.sprite + '" alt="' + girl.name + ' 的立绘" width="233" height="285" loading="lazy">' +
      '<span class="fish-girl-name">' + girl.name + '</span>' +
    '</button>';
  }

  function html() {
    return '<button type="button" class="fish-plane" data-fish-plane aria-label="大飞机：点一下或按「喷一喷」">' + PLANE_SVG + '</button>' +
      '<div class="fish-actions">' +
        '<button type="button" class="fish-btn is-spray" data-fish-spray>' + SPRAY_ICON + '<span>喷一喷</span><span class="fish-btn-count" data-spray-count>0</span></button>' +
        '<button type="button" class="fish-btn" data-fish-tour>' + TOUR_ICON + '<span>去串门</span></button>' +
      '</div>' +
      '<div class="fish-toast" data-fish-toast role="status" aria-live="polite"></div>' +
      '<div class="fish-legend">先选一位访客 · 再点「去串门」</div>';
  }

  function create(view) {
    const root = document.createElement('div');
    root.className = 'fish-world';
    root.setAttribute('data-fish-world', '');
    root.innerHTML = html();
    view.appendChild(root);
    const roomCard = view.closest('.pet-room-card') || view.parentNode;
    const roster = document.createElement('section');
    roster.className = 'fish-roster-panel';
    roster.setAttribute('data-fish-roster', '');
    roster.innerHTML = '<div class="fish-roster-head">' +
      '<div><b>今天谁去串门？</b><span>选一位访客，再点房间里的「去串门」</span></div>' +
      '<small>选中的访客会去下一位朋友家做客</small>' +
    '</div>' +
    '<div class="fish-roster" role="group" aria-label="鱼屋里的 AI 娘朋友们">' + GIRLS.map(girlButton).join('') + '</div>';
    if (roomCard && roomCard.parentNode) roomCard.parentNode.insertBefore(roster, roomCard.nextSibling);
    else view.appendChild(roster);

    const plane = root.querySelector('[data-fish-plane]');
    const sprayBtn = root.querySelector('[data-fish-spray]');
    const sprayCountEl = root.querySelector('[data-spray-count]');
    const tourBtn = root.querySelector('[data-fish-tour]');
    const toast = root.querySelector('[data-fish-toast]');
    const legend = root.querySelector('.fish-legend');
    const buttons = Array.from(roster.querySelectorAll('[data-fish-girl]'));
    const timers = new Set();
    const animations = new Set();
    let current = 0;
    let busy = false;
    let sprayCount = 0;
    let visits = 0;
    let toastHideId = 0;

    function later(fn, ms) {
      const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
      return id;
    }

    function flashToast(text, hold) {
      if (toastHideId) { window.clearTimeout(toastHideId); timers.delete(toastHideId); toastHideId = 0; }
      toast.textContent = text;
      toast.classList.remove('is-hidden');
      toast.classList.add('is-show');
      toastHideId = later(() => { toast.classList.remove('is-show'); toastHideId = 0; }, hold || 3200);
    }

    function bubbleOf(index) { return buttons[index].querySelector('.fish-bubble'); }

    function updateMarkers() {
      buttons.forEach((button, index) => {
        button.classList.toggle('is-traveler', index === current);
        button.classList.toggle('is-host', !busy && index === (current + 1) % GIRLS.length);
        button.classList.toggle('is-returning', false);
        button.setAttribute('aria-pressed', index === current ? 'true' : 'false');
        button.setAttribute('aria-label', '选择 ' + GIRLS[index].name + ' 当访客');
      });
    }

    function bump(el) {
      if (!el || typeof el.animate !== 'function') return;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const anim = el.animate([
        { transform: 'translateY(0) scale(1)' },
        { transform: 'translateY(-8px) scale(1.06, .96)' },
        { transform: 'translateY(-2px) scale(.98, 1.03)' },
        { transform: 'translateY(0) scale(1)' }
      ], { duration: 620, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      animations.add(anim);
      anim.addEventListener('finish', () => animations.delete(anim), { once: true });
    }

    function onSpray() {
      if (!plane) return;
      plane.classList.remove('is-lifting');
      void plane.offsetWidth;
      plane.classList.add('is-lifting');
      sprayCount += 1;
      sprayCountEl.textContent = String(sprayCount);
      plane.setAttribute('aria-label', '大飞机：点一下或按「喷一喷」，它已经起飞 ' + sprayCount + ' 次');
      const worldRect = root.getBoundingClientRect();
      const planeRect = plane.getBoundingClientRect();
      const originX = planeRect.left - worldRect.left + planeRect.width * 0.22;
      const originY = planeRect.top - worldRect.top + planeRect.height * 0.56;
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const total = reduced ? 4 : 12;
      for (let i = 0; i < total; i += 1) {
        const puff = document.createElement('span');
        puff.className = 'fish-puff';
        const size = 14 + Math.random() * 18;
        puff.style.left = (originX + (Math.random() * 12 - 6)) + 'px';
        puff.style.top = (originY + (Math.random() * 10 - 5)) + 'px';
        puff.style.setProperty('--size', size.toFixed(1) + 'px');
        puff.style.setProperty('--dx', (-22 - Math.random() * 42).toFixed(1) + 'px');
        puff.style.setProperty('--dy', (-6 + Math.random() * 26).toFixed(1) + 'px');
        puff.style.setProperty('--dur', (1.65 + Math.random() * 0.6).toFixed(2) + 's');
        puff.style.setProperty('--d', (Math.random() * 0.22).toFixed(2) + 's');
        puff.style.setProperty('--grow', (1.6 + Math.random() * 0.9).toFixed(2));
        root.appendChild(puff);
        puff.addEventListener('animationend', () => puff.remove(), { once: true });
        later(() => puff.remove(), 3000);
      }
      flashToast('噗——大飞机被喷得飘起来啦！', 2600);
      root.dispatchEvent(new CustomEvent('cijie:fish-spray', { bubbles: true, detail: { count: sprayCount } }));
    }

    function selectGirl(index) {
      if (busy) {
        flashToast('等她们串完门再换访客吧～', 1900);
        return;
      }
      if (index === current) {
        bump(buttons[index]);
        flashToast(GIRLS[index].name + ' 已经准备好啦，点「去串门」去下一位朋友家。', 2600);
        return;
      }
      current = index;
      updateMarkers();
      bump(buttons[index]);
      flashToast('轮到 ' + GIRLS[index].name + ' 出门啦，点「去串门」去 ' + GIRLS[(current + 1) % GIRLS.length].name + ' 家。', 3200);
    }

    function startTour() {
      if (busy) return;
      const fromIndex = current;
      const toIndex = (current + 1) % GIRLS.length;
      const guest = GIRLS[fromIndex];
      const host = GIRLS[toIndex];
      const guestEl = buttons[fromIndex];
      const hostEl = buttons[toIndex];
      const guestRect = guestEl.getBoundingClientRect();
      const hostRect = hostEl.getBoundingClientRect();
      const dx = (hostRect.left + hostRect.width / 2) - (guestRect.left + guestRect.width / 2);
      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const travel = reduced ? 320 : 1050;
      const visit = reduced ? 850 : 1700;
      const back = reduced ? 320 : 900;
      busy = true;
      root.classList.add('has-toured');
      legend.style.opacity = '0';

      buttons.forEach((button, index) => {
        button.classList.toggle('is-host', index === toIndex);
        button.classList.remove('is-hosting', 'is-returning');
      });
      bubbleOf(fromIndex).textContent = '串门啦～';
      bubbleOf(toIndex).textContent = '欢迎欢迎！';
      guestEl.classList.add('is-touring');
      guestEl.style.zIndex = '12';
      hostEl.classList.add('is-hosting');
      flashToast(guest.name + ' 正要去 ' + host.name + ' 家串门…', visit + travel + 400);

      const canAnimate = typeof guestEl.animate === 'function';
      let forward = null;
      if (canAnimate) {
        forward = guestEl.animate([
          { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' },
          { transform: 'translate3d(' + (dx * 0.5) + 'px, -48px, 0) scale(1.04) rotate(-4deg)', offset: 0.5 },
          { transform: 'translate3d(' + dx + 'px, -6px, 0) scale(.94) rotate(2deg)' }
        ], { duration: travel, easing: 'cubic-bezier(.3, .02, .3, 1)', fill: 'forwards' });
        animations.add(forward);
      }

      later(() => {
        if (!root.isConnected) return;
        guestEl.classList.add('is-returning');
        hostEl.classList.add('is-hosting');
        bubbleOf(fromIndex).textContent = '到你家啦！';
        bump(hostEl);
        bump(guestEl);
        flashToast(guest.name + ' 来到 ' + host.name + ' 家串门，两位正在一起玩…', visit + back + 400);
      }, travel);

      later(() => {
        if (!root.isConnected) return;
        hostEl.classList.remove('is-hosting');
        bubbleOf(fromIndex).textContent = '我回来啦～';
        bubbleOf(toIndex).textContent = '下次再来玩！';
        flashToast(host.name + ' 送 ' + guest.name + ' 回家啦，下次再来玩～', back + 2400);
        if (canAnimate) {
          if (forward) { forward.cancel(); animations.delete(forward); }
          const home = guestEl.animate([
            { transform: 'translate3d(' + dx + 'px, -6px, 0) scale(.94) rotate(2deg)' },
            { transform: 'translate3d(' + (dx * 0.5) + 'px, -38px, 0) scale(1.02) rotate(-3deg)', offset: 0.45 },
            { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)' }
          ], { duration: back, easing: 'cubic-bezier(.3, .02, .3, 1)' });
          animations.add(home);
          home.addEventListener('finish', () => animations.delete(home), { once: true });
        }
      }, travel + visit);

      later(() => {
        if (!root.isConnected) return;
        guestEl.classList.remove('is-touring', 'is-returning');
        guestEl.style.zIndex = '';
        hostEl.classList.remove('is-host', 'is-hosting');
        bubbleOf(fromIndex).textContent = '串门啦～';
        bubbleOf(toIndex).textContent = '欢迎欢迎！';
        visits += 1;
        busy = false;
        updateMarkers();
        flashToast('串门成功！' + guest.name + ' 和 ' + host.name + ' 都记住了这次见面。点其他角色可换个访客。', 3400);
        root.dispatchEvent(new CustomEvent('cijie:fish-tour', { bubbles: true, detail: { from: guest.id, to: host.id, visits: visits, busy: busy } }));
      }, travel + visit + back);
    }

    const onGirlClick = (event) => {
      const btn = event.currentTarget;
      const index = buttons.indexOf(btn);
      if (index >= 0) selectGirl(index);
    };
    buttons.forEach((button, index) => {
      button.addEventListener('click', onGirlClick);
      // host marker is updated after selection; next friend is one step ahead
      button.setAttribute('data-fish-index', String(index));
    });

    const onKeyTour = (event) => {
      if (event.key === 'ArrowRight' && !busy) {
        event.preventDefault();
        selectGirl((current + 1) % GIRLS.length);
      }
    };
    roster.addEventListener('keydown', onKeyTour);
    plane.addEventListener('click', onSpray);
    sprayBtn.addEventListener('click', onSpray);
    tourBtn.addEventListener('click', startTour);

    updateMarkers();
    flashToast('新朋友来啦！点一位角色选访客，再按「去串门」；也可以喷一喷大飞机。', 4400);

    return {
      root: root,
      release() {
        timers.forEach((id) => window.clearTimeout(id));
        timers.clear();
        animations.forEach((anim) => { try { anim.cancel(); } catch (err) { /* noop */ } });
        animations.clear();
        roster.removeEventListener('keydown', onKeyTour);
        root.remove();
        roster.remove();
      },
      getState() { return { current: current, busy: busy, sprays: sprayCount, visits: visits }; }
    };
  }

  let active = null;

  function mount() {
    if (active) active.release();
    active = null;
    const view = document.querySelector('#petPage .pet-room-view');
    if (!view) return null;
    const existing = view.querySelector('[data-fish-world]');
    if (existing) existing.remove();
    if (view.parentNode) {
      view.parentNode.querySelectorAll('[data-fish-roster]').forEach((panel) => panel.remove());
    }
    active = create(view);
    return active;
  }

  function release() {
    if (active) {
      active.release();
      active = null;
    }
  }

  window.CIJIE_FISH_PLAY = { mount: mount, release: release };
})();
