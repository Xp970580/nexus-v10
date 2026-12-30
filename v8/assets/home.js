/* NEXUS V9 · 今日面板（T09） */
(function () {
  'use strict';

  const $ = id => document.getElementById(id);
  const esc = value => window.Nexus ? window.Nexus.esc(value) : String(value == null ? '' : value);
  const TOOLS = [
    { file: 'password.html', name: '密码生成', icon: '🔐', sub: '本地 CSPRNG' },
    { file: 'json.html', name: 'JSON 格式化', icon: '{ }', sub: '校验 / 压缩' },
    { file: 'bmi.html', name: 'BMI 计算', icon: '📐', sub: '健康区间' },
    { file: 'timestamp.html', name: '时间戳', icon: '⏱️', sub: '秒 / 毫秒' },
    { file: 'date.html', name: '日期倒数', icon: '⏳', sub: '目标日' },
    { file: 'inch.html', name: '英寸换算', icon: '📏', sub: 'cm ↔ inch' },
    { file: 'random.html', name: '随机数', icon: '🎲', sub: '范围 / 去重' },
    { file: 'base64.html', name: 'Base64', icon: '🔁', sub: '编解码' },
    { file: 'color.html', name: '颜色转换', icon: '🎨', sub: 'HEX / RGB / HSL' },
    { file: 'regex.html', name: '正则测试', icon: '.*', sub: '匹配 / 替换' },
    { file: 'qrcode.html', name: '二维码', icon: '▦', sub: '本地生成' }
  ];
  const TOOL_BY_FILE = {};
  TOOLS.forEach(t => { TOOL_BY_FILE[t.file] = t; });

  const state = { hot: null, tab: 'weibo', currentItem: null, currentIntelId: '', drawerRelease: null, cityRelease: null };

  function toast(text, kind) { if (window.Nexus) window.Nexus.toast(text, kind); }
  function tabSourceText(tab) {
    if (!state.hot) return '';
    const key = state.hot.tabSources && state.hot.tabSources[tab] ? state.hot.tabSources[tab] : state.hot.source;
    return { primary: '实时 · 主源', backup: '实时 · codelife', cache: '本地缓存', fallback: '演示数据' }[key] || '实时';
  }
  function sourceText() {
    if (!state.hot) return '正在同步情报…';
    if (state.hot.cacheOnly) {
      return state.hot.source === 'cache' ? '上次缓存 · 点击同步更新' : '本地演示 · 点击“同步”获取';
    }
    const time = new Date(state.hot.updated || Date.now()).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    if (state.hot.source === 'cache') return '上次缓存' + (state.hot.offline ? ' · 离线' : '') + ' · ' + time;
    if (state.hot.source === 'fallback') return '演示数据 · ' + time;
    return '第三方热榜 · ' + time;
  }

  // ---------- 顶部状态 ----------
  function renderTop() {
    if (!window.Nexus) return;
    const check = window.Nexus.checkin.get();
    const exp = window.Nexus.getExp();
    const today = window.Nexus.getTodayExp();
    const cap = window.Nexus.expCap || 60;
    const level = window.Nexus.levelFor(exp);
    const todayEl = $('todayExp');
    if (todayEl) todayEl.textContent = today + ' / ' + cap;
    const streakEl = $('todayStreak');
    if (streakEl) streakEl.textContent = check.streak + ' 天';
    const btn = $('todayCheckinBtn');
    if (btn) {
      btn.textContent = check.todayDone ? '今日已签到' : '今日签到';
      btn.disabled = !!check.todayDone;
    }
    const growthExp = $('growthExp');
    if (growthExp) growthExp.textContent = exp;
    const growthPercent = $('growthPercent');
    const growthBar = $('growthBar');
    const currentMin = level.current.min;
    const nextMin = level.next ? level.next.min : currentMin + 400;
    const percent = level.next ? Math.max(0, Math.min(100, ((exp - currentMin) / (nextMin - currentMin)) * 100)) : 100;
    if (growthPercent) growthPercent.textContent = Math.round(percent) + '%';
    if (growthBar) growthBar.style.width = percent + '%';
    const ach = window.Nexus.store.json(window.Nexus.keys.achievements, {});
    const achCount = $('growthAchievements');
    if (achCount) achCount.textContent = Object.keys(ach || {}).length + ' / ' + Object.keys(window.Nexus.achievements).length;
    renderGrowthWeek(check.dates);
  }

  function renderGrowthWeek(dates) {
    const box = $('growthWeek');
    if (!box) return;
    const today = new Date();
    const cells = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const on = dates.indexOf(key) !== -1;
      cells.push('<span class="growth-day' + (on ? ' on' : '') + (i === 0 ? ' today' : '') + '" title="' + key + '（' + (on ? '已签到' : '未签到') + '）"><b>' + d.getDate() + '</b><small>' + ['日', '一', '二', '三', '四', '五', '六'][d.getDay()] + '</small></span>');
    }
    box.innerHTML = cells.join('');
  }

  function initCheckin() {
    const btn = $('todayCheckinBtn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const result = window.Nexus.checkin.do();
      renderTop();
      toast(result && result.gain ? '签到成功 · EXP +' + result.gain : '今天已经签过了。', 'ok');
    });
    document.addEventListener('nexus:exp', renderTop);
    window.addEventListener('storage', e => { if (e.key === 'nexus.v8.checkin.v8' || (e.key && e.key.indexOf('nexus.v8.exp.') === 0)) renderTop(); });
  }

  // ---------- 今日简报 ----------
  function renderBrief() {
    const list = $('briefList');
    if (!list) return;
    const items = state.hot && state.hot.data && Array.isArray(state.hot.data[state.tab]) ? state.hot.data[state.tab] : [];
    if (!items.length) {
      list.innerHTML = '<li class="feed-empty">当前来源没有可用条目。换一个标签或稍后重试。</li>';
    } else {
      list.innerHTML = items.slice(0, 6).map((item, i) =>
        '<li class="feed-item" role="button" tabindex="0" data-brief-i="' + i + '" aria-label="' + esc(item.title) + '">' +
          '<span class="rank' + (i < 3 ? ' top' : '') + '">' + String(i + 1).padStart(2, '0') + '</span>' +
          '<span class="title">' + esc(item.title) + '</span><span class="hot">' + esc(item.hot || '热门') + '</span></li>'
      ).join('');
      Array.prototype.forEach.call(list.querySelectorAll('[data-brief-i]'), row => {
        const item = items[Number(row.dataset.briefI)];
        const open = () => openDrawer(item, row);
        row.addEventListener('click', open);
        row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
      });
    }
    const source = $('briefSource');
    if (source) source.textContent = sourceText() + (items.length ? ' · ' + items.length + ' 条' : '');
  }

  async function loadBrief(force, cacheOnly) {
    const loading = $('briefLoading');
    const btn = $('briefRefresh');
    if (loading) loading.style.display = 'block';
    if (btn) { btn.disabled = true; btn.textContent = cacheOnly ? '读取中' : '同步中'; }
    try {
      state.hot = cacheOnly ? window.NexusData.loadHotCached() : await window.NexusData.loadHot(!!force);
      if (!cacheOnly) {
        if (state.hot.demo) toast('当前离线或接口不可用，显示内置演示数据', 'error', 3200);
        else if (state.hot.offline) toast('当前离线，显示上次缓存的热榜', '', 3200);
        else if (state.hot.partial) toast('部分来源暂不可用，已按标签标注', '', 3200);
      }
      renderBrief();
    } catch (e) {
      state.hot = { data: window.NexusData.FALLBACK, source: 'fallback', updated: Date.now(), demo: true };
      renderBrief();
    } finally {
      if (loading) loading.style.display = 'none';
      if (btn) { btn.disabled = false; btn.textContent = '同步'; }
    }
  }

  function initBrief() {
    const tabs = $('briefTabs');
    if (!tabs) return;
    tabs.addEventListener('click', e => {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      state.tab = btn.dataset.tab;
      tabs.querySelectorAll('[data-tab]').forEach(x => {
        const on = x === btn;
        x.classList.toggle('active', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
        x.setAttribute('tabindex', on ? '0' : '-1');
      });
      renderBrief();
    });
    const refresh = $('briefRefresh');
    if (refresh) refresh.addEventListener('click', () => loadBrief(true));
    // 首屏只读缓存/回退，不在页面加载时请求 api.vvhan.com。
    loadBrief(false, true);
  }

  // ---------- 热榜抽屉 ----------
  function paintDrawerFav() {
    const btn = $('drawerFav');
    if (!btn || !window.Nexus || !window.Nexus.favorites) return;
    const on = state.currentIntelId ? window.Nexus.favorites.has('intel', state.currentIntelId) : false;
    btn.textContent = on ? '已收藏' : '收藏这条';
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  function openDrawer(item, trigger) {
    if (!item) return;
    state.currentItem = item;
    state.currentIntelId = window.Nexus.intelId(item.title, item.url);
    if (window.Nexus.bus) window.Nexus.bus.emit('intel:read', { id: state.currentIntelId, title: item.title, track: state.tab });
    const safe = window.Nexus.safeUrl(item.url);
    const source = $('drawerSource');
    if (source) source.textContent = (state.tab === 'weibo' ? 'WEIBO' : state.tab === 'zhihu' ? 'ZHIHU' : 'BILIBILI') + ' / SIGNAL';
    const title = $('drawerTitle');
    if (title) title.textContent = item.title || '未命名条目';
    const meta = $('drawerMeta');
    if (meta) meta.innerHTML = '<span>🔥 ' + esc(item.hot || '热门') + '</span><span>' + esc(tabSourceText(state.tab)) + '</span>';
    const summary = $('drawerSummary');
    if (summary) summary.textContent = safe ? 'NEXUS 不复制原文正文，只提供标题与原文入口。' : '该条目没有可安全打开的 http/https 链接，请回到对应平台手动搜索。';
    const read = $('drawerRead');
    if (read) { read.disabled = !safe; read.textContent = safe ? '阅读原文 ↗' : '链接不可用'; }
    paintDrawerFav();
    const drawer = $('newsDrawer');
    const mask = $('drawerMask');
    if (!drawer || !mask) return;
    drawer.hidden = false;
    mask.hidden = false;
    requestAnimationFrame(() => { drawer.classList.add('show'); });
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    drawer._returnFocus = trigger || document.activeElement;
    setTimeout(() => { const close = $('drawerClose'); if (close) close.focus(); }, 30);
    if (state.drawerRelease) state.drawerRelease();
    state.drawerRelease = window.Nexus.trapFocus(drawer, drawer._returnFocus);
  }

  function closeDrawer() {
    const drawer = $('newsDrawer');
    const mask = $('drawerMask');
    if (!drawer || !mask) return;
    drawer.classList.remove('show');
    drawer.hidden = true;
    mask.hidden = true;
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (state.drawerRelease) { state.drawerRelease(); state.drawerRelease = null; }
    state.currentItem = null;
    state.currentIntelId = '';
  }

  function initDrawer() {
    const close = $('drawerClose');
    if (close) close.addEventListener('click', closeDrawer);
    const mask = $('drawerMask');
    if (mask) mask.addEventListener('click', closeDrawer);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
    const read = $('drawerRead');
    if (read) read.addEventListener('click', () => {
      if (!state.currentItem) return;
      const safe = window.Nexus.safeUrl(state.currentItem.url);
      if (!safe) { toast('没有可用原文链接', 'error'); return; }
      window.Nexus.openExternal(safe, '原文');
    });
    const copy = $('drawerCopy');
    if (copy) copy.addEventListener('click', async () => {
      if (!state.currentItem) return;
      const ok = await window.Nexus.copyText(state.currentItem.title);
      toast(ok ? '标题已复制' : '复制失败', ok ? 'ok' : 'error');
    });
    const ai = $('drawerAi');
    if (ai) ai.addEventListener('click', () => {
      if (!state.currentItem) return;
      location.href = 'ai.html?ask=' + encodeURIComponent('请解释这条热榜的背景、为何值得关注，以及可能影响谁：' + state.currentItem.title);
    });
    const fav = $('drawerFav');
    if (fav) fav.addEventListener('click', () => {
      if (!state.currentItem) return;
      const on = window.Nexus.favorites.toggle('intel', state.currentIntelId, {
        title: state.currentItem.title,
        sub: state.tab + ' · ' + (state.currentItem.hot || '热榜'),
        href: 'news.html'
      });
      if (on) window.Nexus.settleExp('收藏情报', 1, { key: 'favorite-intel:' + state.currentIntelId, dailyLimit: 3, silent: true });
      paintDrawerFav();
      toast(on ? '已收藏这条情报' : '已取消收藏', 'ok');
    });
    document.addEventListener('nexus:favorite', e => { if (e.detail && e.detail.type === 'intel') paintDrawerFav(); });
  }

  // ---------- 时钟 ----------
  function initStatus() {
    const date = $('todayDate');
    const dayLabel = $('statusDayLabel');
    const clock = $('clock');
    function paintTime() {
      const now = new Date();
      const text = now.toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' });
      if (date) date.textContent = text;
      if (dayLabel) dayLabel.textContent = now.toLocaleDateString('zh-CN', { weekday: 'long' });
      if (clock) clock.textContent = now.toLocaleTimeString('zh-CN', { hour12: false, timeZone: 'Asia/Shanghai' });
    }
    paintTime();
    // 后台标签页不必每秒刷新时钟：省电，也避免移动端切回时无谓重排。
    setInterval(function () { if (document.hidden) return; paintTime(); }, 1000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) paintTime(); });
    const storage = $('storageStatus');
    const net = $('networkStatus');
    if (storage) {
      try {
        const bytes = JSON.stringify(localStorage).length;
        storage.textContent = bytes > 1024 ? (bytes / 1024).toFixed(1) + 'KB' : bytes + 'B';
      } catch (e) { storage.textContent = 'LOCAL'; }
    }
    if (net) net.textContent = navigator.onLine ? 'ONLINE' : 'OFFLINE';
    window.addEventListener('online', () => { if (net) net.textContent = 'ONLINE'; });
    window.addEventListener('offline', () => { if (net) net.textContent = 'OFFLINE'; });

    async function loadWeather() {
      const text = $('weatherText');
      const temp = $('weatherTemp');
      if (!text && !temp && !$('weatherLine')) return;
      try {
        const w = await window.NexusData.getWeather();
        if (text) text.textContent = (w.area || w.city) + ' · ' + w.desc + (w.demo && !/演示/.test(w.desc) ? ' · 演示' : '');
        if (temp) temp.textContent = w.temp;
        const line = $('weatherLine');
        if (line) line.title = '体感 ' + w.feels + ' · 湿度 ' + w.humidity + ' · ' + (w.offline ? '缓存/演示回退' : '公开接口');
      } catch (e) {
        if (text) text.textContent = '天气服务暂不可用';
        if (temp) temp.textContent = '—';
      }
    }
    async function loadHoliday() {
      const el = $('holidayText');
      if (!el) return;
      try {
        const h = await window.NexusData.getNextHoliday();
        el.textContent = h.name + ' · ' + h.date + ' · 还有 ' + h.days + ' 天';
      } catch (e) { el.textContent = '节日数据暂不可用'; }
    }
    loadWeather();
    loadHoliday();
    const overlay = $('homeCityOverlay');
    const input = $('homeCityInput');
    function openCity() {
      if (!overlay) return;
      try { input.value = localStorage.getItem('nexus.v8.weather.city') || ''; } catch (e) {}
      overlay.hidden = false;
      setTimeout(() => input.focus(), 30);
      state.cityRelease = window.Nexus.trapFocus(overlay.querySelector('.modal'));
    }
    function closeCity() {
      if (!overlay) return;
      overlay.hidden = true;
      if (state.cityRelease) { state.cityRelease(); state.cityRelease = null; }
    }
    const line = $('weatherLine');
    if (line) {
      line.addEventListener('click', openCity);
      line.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCity(); } });
    }
    const cityClose = $('homeCityClose');
    if (cityClose) cityClose.addEventListener('click', closeCity);
    const cityCancel = $('homeCityCancel');
    if (cityCancel) cityCancel.addEventListener('click', closeCity);
    const citySave = $('homeCitySave');
    if (citySave) citySave.addEventListener('click', () => {
      try { localStorage.setItem('nexus.v8.weather.city', input.value.trim()); } catch (e) {}
      closeCity();
      loadWeather();
      toast('天气城市已更新', 'ok');
    });
    if (input) input.addEventListener('keydown', e => { if (e.key === 'Enter') citySave && citySave.click(); });
    if (overlay) overlay.addEventListener('mousedown', e => { if (e.target === overlay) closeCity(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && overlay && !overlay.hidden) closeCity(); });
  }

  // ---------- 运势 ----------
  function initFortune() {
    const orb = $('fortuneOrb');
    const title = $('fortuneTitleText');
    const text = $('fortuneText');
    if (!orb || !title || !text) return;
    function paint(result) {
      if (!result || !result.item) return;
      orb.textContent = result.item.icon || '✦';
      title.textContent = result.item.title || '今日签';
      text.textContent = result.item.text || '';
    }
    const existing = window.Nexus.fortune.get();
    if (existing) paint(existing);
    const btn = $('drawFortune');
    if (btn) btn.addEventListener('click', () => {
      const result = window.Nexus.fortune.draw();
      paint(result);
      if (result.created) window.Nexus.settleExp('抽今日签', 2, { key: 'fortune:' + new Date().toISOString().slice(0, 10), dailyLimit: 1, silent: true });
      window.Nexus.unlock('fortune', true);
      toast(result.created ? '今日签已抽' : '今天已经抽过了，明天再来。', 'ok');
    });
  }

  // ---------- 今天这 3 条 ----------
  function initToday() {
    const list = $('homeTodayList');
    if (!list) return;
    let undoTimer = 0;

    function updateMeta(queue) {
      const done = $('homeTodayDone');
      const total = $('homeTodayTotal');
      const pool = $('homeTodayPool');
      const progress = queue && queue.progress ? queue.progress : { done: 0, total: 0 };
      if (done) done.textContent = String(progress.done || 0);
      if (total) total.textContent = String(progress.total || 0);
      if (pool) {
        let extra = '';
        try {
          const m = window.NexusResurfaceMetrics && window.NexusResurfaceMetrics.summary();
          if (m && m.sevenDay) extra = ' · 7 日完成率 ' + m.sevenDay.completionRate + '%（' + m.sevenDay.done + '/' + m.sevenDay.shown + '）';
        } catch (e) {}
        pool.textContent = '候选池 ' + (queue && queue.pool ? queue.pool : 0) + ' 条' + extra + ' · 只读本机存储；不上传、不调用 AI。' +
          (queue && queue.items && queue.items.length && queue.items.length < 3 ? ' 今天先这些（' + queue.items.length + ' 条）。' : '');
      }
      const undo = $('homeTodayUndo');
      if (undo) {
        const last = queue && queue.state ? queue.state.lastAction : null;
        if (!last || Date.now() - (Number(last.at) || 0) > 5000) undo.hidden = true;
      }
    }

    function showUndo() {
      const undo = $('homeTodayUndo');
      if (!undo) return;
      undo.hidden = false;
      clearTimeout(undoTimer);
      undoTimer = setTimeout(() => { undo.hidden = true; }, 5000);
    }

    function todayTime(at) {
      const t = Number(at) || 0;
      if (!t) return '时间未知';
      const days = Math.floor((Date.now() - t) / 86400000);
      if (days <= 0) return '今天';
      if (days === 1) return '昨天';
      if (days < 30) return days + ' 天前';
      try { return new Date(t).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }); } catch (e) { return '较早'; }
    }

    function card(item) {
      const st = item.state || 'shown';
      const done = st === 'done' || Number(item.doneAt) > 0;
      const later = st === 'later';
      const dismissed = st === 'not_interested';
      const due = st === 'due';
      const disabled = done || later || dismissed;
      const title = item.href
        ? '<a href="' + esc(item.href) + '" data-today-action="open" data-today-key="' + esc(item.key) + '">' + esc(item.title) + '</a>'
        : '<b>' + esc(item.title) + '</b>';
      const stateText = done ? '已处理 · 明天见' : later ? '已稍后 1 天' : dismissed ? '已隐藏 7 天' : due ? '稍后到期，重新出现' : '';
      return '<article class="home-today-item' + (done ? ' is-done' : '') + '">' +
        '<h3 class="resurface-title-row">' + title + '<span class="resurface-type">' + esc(item.kind === 'note' ? '便签' : '收藏') + '</span></h3>' +
        '<p class="resurface-summary">' + esc(item.body || '') + '</p>' +
        '<p class="resurface-meta">' + esc(item.source || '') + ' · ' + todayTime(item.at) + '</p>' +
        '<p class="resurface-reason" aria-label="理由：' + esc(item.reasonText || '') + '"><b>为什么：</b>' + esc(item.reasonText || '').slice(0, 48) + '</p>' +
        '<div class="resurface-actions-row">' +
          '<button class="resurface-btn primary" type="button" data-today-action="done" data-today-key="' + esc(item.key) + '"' + (disabled ? ' disabled' : '') + '>完成</button>' +
          '<button class="resurface-btn" type="button" data-today-action="later" data-today-key="' + esc(item.key) + '"' + (disabled ? ' disabled' : '') + '>稍后</button>' +
          '<button class="resurface-btn" type="button" data-today-action="dismiss" data-today-key="' + esc(item.key) + '"' + (disabled ? ' disabled' : '') + '>不感兴趣</button>' +
        '</div>' +
        (stateText ? '<p class="resurface-state">' + stateText + '</p>' : '') +
      '</article>';
    }

    function prioritizeToday() {
      const section = list.closest('.home-today');
      const hero = document.querySelector('.v9-hero');
      if (!section || !hero || !section.parentElement) return;
      // Today 3 是首页主线：即使队列为空，也保持在 Hero 之后、捕获条之前。
      if (section.previousElementSibling !== hero) hero.after(section);
    }

    function render() {
      const api = window.NexusResurface;
      if (!api || !window.NexusResurfaceState) {
        list.innerHTML = '<div class="feed-empty">回捞模块未加载；刷新页面后再试。</div>';
        return;
      }
      if (window.NexusResurfaceState.available && !window.NexusResurfaceState.available()) {
        list.innerHTML = '<div class="resurface-empty"><b>本机存储不可用，回捞暂时关闭</b><p>仍可看全部内容；检查浏览器隐私设置后再试。</p><a class="text-link" href="timeline.html#timelineList">仍可看全部内容 →</a></div>';
        return;
      }
      let queue = null;
      try { queue = api.buildQueue(); } catch (e) {
        list.innerHTML = '<div class="resurface-empty"><b>这 3 条没算出来</b><p>先看全部内容；刷新后再试。</p><a class="text-link" href="timeline.html#timelineList">看全部内容 →</a></div>';
        return;
      }
      if (!queue) {
        list.innerHTML = '<div class="feed-empty">回捞暂时不可用。</div>';
        return;
      }
      updateMeta(queue);
      prioritizeToday();
      if (queue.empty || !queue.items.length) {
        list.innerHTML = '<div class="resurface-empty"><b>还没有可回捞的便签或收藏</b><p>先写一条，或用一次工具，明天再来。</p><a class="text-link" href="profile.html#memo">去写一条 →</a> <a class="text-link" href="tools.html">去工具库 →</a></div>';
        return;
      }
      list.innerHTML = queue.items.map(card).join('');
      const allHandled = queue.items.every(x => x.state === 'done' || x.state === 'later' || x.state === 'not_interested');
      if (allHandled) {
        list.insertAdjacentHTML('beforeend', '<p class="resurface-all-note">' + (queue.items.length === 3 ? '今天这 3 条都处理过了。明天再见。' : '今天先这些，明天再见。') + ' <a class="text-link" href="timeline.html#timelineList">看全部内容 →</a></p>');
      } else if (queue.items.length < 3) {
        list.insertAdjacentHTML('beforeend', '<p class="resurface-all-note">今天先这些，明天再见。 <a class="text-link" href="timeline.html#timelineList">看全部内容 →</a></p>');
      }
    }


    /* P2-2：整段 innerHTML 重渲染后，把焦点还给同一张卡片的动作按钮（没有就落到列表首按钮/列表本身） */
    function restoreListFocus(root, key, sel) {
      if (!root) return;
      let target = null;
      if (key) {
        target = Array.prototype.find.call(root.querySelectorAll(sel), b => b.getAttribute('data-today-key') === key);
      }
      if (!target) target = root.querySelector(sel);
      if (target) { try { target.focus({ preventScroll: true }); } catch (e) {} return; }
      if (!root.hasAttribute('tabindex')) root.setAttribute('tabindex', '-1');
      try { root.focus({ preventScroll: true }); } catch (e) {}
    }
    list.addEventListener('click', e => {
      const el = e.target.closest('[data-today-action]');
      if (!el) return;
      const api = window.NexusResurface;
      if (!api) return;
      const key = el.getAttribute('data-today-key');
      const action = el.getAttribute('data-today-action');
      if (action === 'open') {
        api.mark(key, 'open');
        return;
      }
      e.preventDefault();
      let result = null;
      if (action === 'done') {
        result = api.mark(key, 'done');
        if (result && result.writeOk === false) { toast('本地存储不可用，刚才的操作没有保存', 'error'); render(); return; }
        toast('已处理', 'ok');
        showUndo();
      } else if (action === 'later') {
        result = api.mark(key, 'later');
        if (result && result.writeOk === false) { toast('本地存储不可用，刚才的操作没有保存', 'error'); render(); return; }
        toast('已放到明天', 'ok');
        showUndo();
      } else if (action === 'dismiss') {
        result = api.mark(key, 'dismiss');
        if (result && result.writeOk === false) { toast('本地存储不可用，刚才的操作没有保存', 'error'); render(); restoreListFocus(list, key, '[data-today-action]'); return; }
        toast('7 天内不再出现', 'ok');
        showUndo();
      }
      if (!window.Nexus.bus) render();
      /* 渲染可能经 Nexus.bus 异步触发，所以还焦统一放到下一拍 */
      setTimeout(() => restoreListFocus(list, key, '[data-today-action]'), 80);
    });

    const undo = $('homeTodayUndo');
    if (undo) undo.addEventListener('click', () => {
      const api = window.NexusResurface;
      if (!api) return;
      if (api.undo()) { toast('已撤销', 'ok'); render(); }
      else toast('撤销窗口已过', 'error');
    });

    if (window.Nexus.bus && typeof window.Nexus.bus.on === 'function') {
      window.Nexus.bus.on('resurface:change', render);
    }
    window.addEventListener('storage', e => {
      if (e.key === 'nexus.v8.resurface.v1') render();
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) render();
    });
    render();
  }

  // ---------- 继续上次 ----------
  function initContinue() {
    function renderTools() {
      const box = $('recentTools');
      if (!box) return;
      const list = window.Nexus.getRecentTools();
      const fallback = ['password.html', 'json.html', 'bmi.html', 'timestamp.html'];
      const files = (list.length ? list : fallback).slice(0, 4);
      box.innerHTML = files.map(file => {
        const meta = TOOL_BY_FILE[file] || { name: file, icon: '🧰', sub: '本地工具' };
        return '<a class="quick-link" href="tools/' + esc(file) + '"><span class="qico">' + esc(meta.icon) + '</span><span>' + esc(meta.name) + '<small>' + esc(meta.sub) + '</small></span></a>';
      }).join('');
      const note = $('recentNote');
      if (note) note.textContent = list.length ? '按最近使用排序；打开工具后会自动更新。' : '还没有使用记录，先给你四个常用工具。';
    }
    function renderFavorites() {
      const box = $('homeFavList');
      const badge = $('continueBadge');
      if (!box) return;
      const fav = window.Nexus.favorites.all();
      const rows = [];
      window.Nexus.favorites.TYPES.forEach(type => (fav[type] || []).forEach(item => rows.push({ type: type, item: item })));
      rows.sort((a, b) => (Number(b.item.savedAt) || 0) - (Number(a.item.savedAt) || 0));
      if (badge) badge.textContent = String(rows.length);
      if (!rows.length) {
        box.innerHTML = '<div class="feed-empty">还没有收藏。工具、资源、情报、便签都可以收进同一处。</div>';
        return;
      }
      const labels = { tools: '工具', resources: '资源', intel: '情报', memos: '便签' };
      box.innerHTML = '<span class="recommend-label">最近收藏</span>' + rows.slice(0, 3).map(row =>
        '<a class="home-mini-row" href="' + esc(row.item.href || '#') + '"><span class="fav-kind">' + esc(labels[row.type]) + '</span><b>' + esc(row.item.title || row.item.id) + '</b></a>'
      ).join('');
    }
    function renderMemos() {
      const box = $('homeMemoList');
      if (!box) return;
      const memos = window.Nexus.memoList().slice(0, 3);
      if (!memos.length) {
        box.innerHTML = '<div class="feed-empty">还没有便签。上面写一条，或在任意页面按 Ctrl+Shift+K。</div>';
        return;
      }
      box.innerHTML = '<span class="recommend-label">最近便签</span>' + memos.map(item =>
        '<a class="home-mini-row" href="profile.html?focus=' + encodeURIComponent(item.id) + '#memo"><b>' + esc(String(item.text).replace(/\s+/g, ' ').slice(0, 54)) + '</b><small>' + esc((item.tags || []).join(' · ') || '') + '</small></a>'
      ).join('');
    }
    renderTools(); renderFavorites(); renderMemos();
    document.addEventListener('nexus:favorite', () => { renderFavorites(); });
    document.addEventListener('nexus:capture', () => { renderMemos(); });
    window.addEventListener('storage', e => {
      if (e.key === 'nexus.v8.favorites') renderFavorites();
      if (e.key === 'nexus.v8.memo.v2') renderMemos();
      if (e.key === 'nexus.v8.recent.tools') renderTools();
    });
    const hint = $('homeContinueHint');
    if (hint) hint.textContent = '收藏、便签与最近工具都只保存在本机；不保存文件，也不上传。';
  }

  // ---------- 今日推荐 ----------
  let recommendResourcesRequested = false;
  // 资源索引 40KB，首页首屏完全用不到；等这块进入视口前 400px 再拉，省一次首屏传输。
  function nearViewport(node, margin) {
    const r = node.getBoundingClientRect();
    const h = window.innerHeight || 800;
    return r.top < h + margin && r.bottom > -margin;
  }
  function whenIntersect(node, fn) {
    let done = false;
    const io = new IntersectionObserver(entries => {
      if (done) return;
      if (entries.some(e => e.isIntersecting)) { done = true; io.disconnect(); fn(); }
    }, { rootMargin: '400px 0px' });
    io.observe(node);
  }
  function initRecommend() {
    const toolBox = $('recommendTools');
    if (toolBox) {
      const day = Math.floor(Date.now() / 86400000);
      const start = day % TOOLS.length;
      const picks = [];
      for (let i = 0; i < 4; i++) picks.push(TOOLS[(start + i) % TOOLS.length]);
      toolBox.innerHTML = picks.map(t => '<a class="quick-link" href="tools/' + esc(t.file) + '"><span class="qico">' + esc(t.icon) + '</span><span>' + esc(t.name) + '<small>' + esc(t.sub) + '</small></span></a>').join('');
    }
    const resBox = $('recommendResources');
    if (resBox) {
      const all = (Array.isArray(window.NEXUS_RESOURCES) ? window.NEXUS_RESOURCES : []).filter(item => window.Nexus.safeUrl(item.url));
      if (!all.length && !recommendResourcesRequested && typeof window.Nexus.ensureResources === 'function') {
        if (typeof IntersectionObserver === 'function' && !nearViewport(resBox, 400)) {
          resBox.innerHTML = '<div class="feed-empty">滚动到这里时加载推荐资源（首屏不加载这份索引）。</div>';
          whenIntersect(resBox, () => initRecommend());
          return;
        }
        recommendResourcesRequested = true;
        resBox.innerHTML = '<div class="feed-empty">正在加载资源索引…</div>';
        window.Nexus.ensureResources(() => initRecommend());
        return;
      }
      if (!all.length) {
        resBox.innerHTML = '<div class="feed-empty">资源索引暂不可用。</div>';
      } else {
        const day = Math.floor(Date.now() / 86400000);
        // 资源数据按分类聚集；逐条取会让首页推荐全是同一类。按分类轮换，保证四张卡有差异。
        const groups = new Map();
        all.forEach(item => {
          const cat = String(item.category || '其他');
          if (!groups.has(cat)) groups.set(cat, []);
          groups.get(cat).push(item);
        });
        const cats = Array.from(groups.keys());
        const picks = [];
        for (let i = 0; i < 4 && cats.length; i++) {
          const list = groups.get(cats[(day + i) % cats.length]);
          picks.push(list[day % list.length]);
        }
        resBox.innerHTML = picks.map(item =>
          '<a class="home-resource-row" href="' + esc(window.Nexus.safeUrl(item.url)) + '" target="_blank" rel="noopener noreferrer"><em>' + esc(item.icon || '▤') + '</em><span><b>' + esc(item.title) + '</b><small>' + esc(item.category + ' · ' + (item.platform || '公开源')) + '</small></span></a>'
        ).join('');
      }
    }
  }

  // ---------- 快速捕获 ----------
  function initCapture() {
    const form = $('homeCaptureForm');
    const input = $('homeCaptureInput');
    if (!form || !input) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) { input.focus(); return; }
      const item = window.Nexus.capture(text, { source: 'capture', sourceTitle: '首页快速捕获' });
      if (!item) return;
      input.value = '';
      const status = $('homeCaptureStatus');
      if (status) status.textContent = '已存入便签时间线：' + String(text).slice(0, 40);
      toast('已存入便签', 'ok', 1800);
    });
    const open = $('homeCaptureOpen');
    if (open) open.addEventListener('click', () => { if (window.NexusCapture) window.NexusCapture.open(input.value); });
    const growth = $('growthCapture');
    if (growth) growth.addEventListener('click', () => { if (window.NexusCapture) window.NexusCapture.open(''); });
  }

  // ---------- 搜索 ----------
  function searchRow(item) {
    return '<a class="home-search-row" href="' + esc(item.href || '#') + '"><em>' + esc(item.icon || '·') + '</em><span><b>' + esc(item.title) + '</b><small>' + esc(item.sub || '') + '</small></span><i>' + esc(item.type) + '</i></a>';
  }

  function renderStationSearch(result) {
    const box = $('homeSearchResults');
    const badge = $('homeSearchBadge');
    if (!box) return;
    if (!result.total) {
      box.hidden = false;
      box.innerHTML = '<div class="home-search-empty">站内没有找到「' + esc(result.query) + '」。换成更短的关键词，或把左侧切到「全网」。</div>';
      if (badge) badge.textContent = '0 RESULTS';
      return;
    }
    const labels = { tools: '工具', resources: '资源', memos: '便签', intel: '热榜' };
    box.hidden = false;
    box.innerHTML = ['tools', 'resources', 'memos', 'intel'].filter(group => result.groups[group] && result.groups[group].length).map(group =>
      '<div class="home-search-group"><span class="home-search-label">' + labels[group] + '</span>' + result.groups[group].map(item => searchRow(Object.assign({}, item, { type: labels[group] }))).join('') + '</div>'
    ).join('');
    if (badge) badge.textContent = result.total + ' RESULTS';
  }

  function initSearch() {
    const form = $('globalSearch');
    const input = $('searchInput');
    const mode = $('homeSearchMode');
    const box = $('homeSearchResults');
    const badge = $('homeSearchBadge');
    if (!form || !input) return;
    function recent(text) {
      try {
        const list = JSON.parse(localStorage.getItem('nexus.v8.search.recent') || '[]');
        const clean = Array.isArray(list) ? list.filter(x => typeof x === 'string' && x !== text) : [];
        clean.unshift(text);
        window.Nexus.writeStore.write('nexus.v8.search.recent', clean.slice(0, 6), { json: true });
      } catch (e) {}
    }
    form.addEventListener('submit', e => {
      e.preventDefault();
      const query = input.value.trim();
      if (!query) { input.focus(); return; }
      recent(query);
      if (mode && mode.value === 'station') {
        if (box) box.hidden = false;
        renderStationSearch(window.Nexus.searchIndex(query));
        window.Nexus.settleExp('站内搜索', 2, { key: 'search:' + query.slice(0, 40), dailyLimit: 3, silent: true });
        window.Nexus.unlock('search', true);
        return;
      }
      const url = 'https://www.bing.com/search?q=' + encodeURIComponent(query);
      window.Nexus.openExternal(url, '搜索');
      window.Nexus.settleExp('全网搜索', 2, { key: 'websearch:' + query.slice(0, 40), dailyLimit: 3, silent: true });
      window.Nexus.unlock('search', true);
      if (box) box.hidden = true;
      if (badge) badge.textContent = 'WEB';
    });
    if (input) input.addEventListener('input', () => {
      const q = input.value.trim();
      if (mode && mode.value === 'station' && q.length >= 2) renderStationSearch(window.Nexus.searchIndex(q));
      else if (box && !q) { box.hidden = true; if (badge) badge.textContent = 'LOCAL'; }
    });
    if (mode) mode.addEventListener('change', () => {
      if (badge) badge.textContent = mode.value === 'station' ? 'LOCAL' : 'WEB';
      if (box && mode.value === 'web') box.hidden = true;
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.Nexus || !window.NexusData) return;
    renderTop();
    initCheckin();
    initBrief();
    initDrawer();
    initStatus();
    initFortune();
    initToday();
    initContinue();
    initRecommend();
    initCapture();
    initSearch();
    document.addEventListener('nexus:exp', renderTop);
    document.addEventListener('nexus:capture', renderTop);
    window.Nexus.renderLevel();
  });
})();
