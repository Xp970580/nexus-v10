/* NEXUS V9 · 我的内容 / 本机时间线
 * 只读 localStorage；不请求远程社区，不重发 AI 内容。
 */
(function () {
  'use strict';

  const N = window.Nexus;
  const FILTERS = ['all', 'note', 'favorite', 'post', 'chain', 'ai', 'xuanji'];
  const TYPE_META = {
    note: { mark: '▤', label: '便签' },
    favorite: { mark: '★', label: '收藏' },
    post: { mark: '◎', label: '社区' },
    chain: { mark: '⌘', label: '工具链' },
    ai: { mark: '✳', label: 'AI 对话' },
    xuanji: { mark: '☯', label: '玄学' }
  };
  const XUANJI_ROUTE = {
    '八字': 'bazi', '紫微': 'ziwei', '合婚': 'hehun', '六爻': 'liuyao', '梅花': 'meihua',
    '奇门': 'qimen', '大六壬': 'liuren', '小六壬': 'xliun', '测字': 'cezi', '择日': 'zheji',
    '堪舆': 'kanyu', '姓名': 'xingming', '七政': 'qizheng', '一掌经': 'yizhang', '互参': 'hucan',
    '称骨': 'chenggu', '流年': 'liunian', '今日': 'jinyun', '前运': 'qianyun'
  };
  const FAV_META = {
    tools: { mark: '⌘', label: '工具', href: 'tools.html' },
    resources: { mark: '🕳️', label: '资源', href: 'resources.html' },
    intel: { mark: '📡', label: '情报', href: 'news.html' },
    memos: { mark: '▤', label: '便签', href: 'profile.html#memo' }
  };

  function $(id) { return document.getElementById(id); }
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
  function clean(value, max) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max || 160);
  }
  function dateLabel(ms) {
    const n = Number(ms);
    if (!n || !isFinite(n)) return '本机';
    const d = new Date(n);
    const now = new Date();
    const sameDay = d.toDateString() === now.toDateString();
    const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (sameDay) return '今天 ' + hm;
    if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }
  function internalHref(href) {
    const raw = String(href || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) return N && N.safeUrl ? N.safeUrl(raw) : '';
    if (/^\/\//.test(raw)) return '';
    if (/^(?:\.\/|\.\.\/|\/|#|\?)/.test(raw)) return raw;
    if (/^[a-z0-9][a-z0-9._/-]*\.html(?:[?#].*)?$/i.test(raw) || /^tools\/[a-z0-9._/-]+\.html(?:[?#].*)?$/i.test(raw)) return raw;
    return '';
  }
  function safeText(value, max) {
    return escapeHTML(clean(value, max));
  }

  function readNotes() {
    if (!N || !N.memoList) return [];
    return N.memoList().map(item => ({
      type: 'note',
      id: 'note:' + item.id,
      title: firstLine(item.text),
      body: String(item.text || ''),
      meta: [item.source === 'onboard' ? '新手引导' : '本机便签'].concat(item.tags && item.tags.length ? ['#' + item.tags.join(' #')] : []).join(' · '),
      at: Number(item.updatedAt || item.createdAt || 0),
      href: 'profile.html?focus=' + encodeURIComponent(item.id) + '#memo',
      action: '打开便签'
    }));
  }
  function firstLine(text) {
    const line = String(text || '').split(/\r?\n/).find(x => x.trim());
    return clean(line || text || '无标题便签', 90);
  }
  function readFavorites() {
    if (!N || !N.favorites) return [];
    const all = N.favorites.all();
    return Object.keys(FAV_META).reduce((items, type) => {
      if (type === 'memos') return items; // 便签本身已在时间线里，避免同一条出现两次
      const list = Array.isArray(all[type]) ? all[type] : [];
      list.forEach(item => {
        if (!item) return;
        const meta = FAV_META[type];
        items.push({
          type: 'favorite',
          id: 'favorite:' + type + ':' + item.id,
          title: clean(item.title || item.id, 100),
          body: clean(item.sub || meta.label + '收藏', 180),
          meta: meta.label + ' · 收藏',
          at: Number(item.savedAt || 0),
          href: internalHref(item.href) || meta.href,
          action: '打开收藏'
        });
      });
      return items;
    }, []);
  }
  function readPosts() {
    const posts = readJSON('nexus.v8.community.posts', []);
    if (!Array.isArray(posts)) return [];
    return posts.filter(p => p && !p.reply_to).map(post => ({
      type: 'post',
      id: 'post:' + post.id,
      title: clean(post.title || '无标题', 100),
      body: clean(post.body || '', 220),
      meta: clean(post.topic || '同频广场', 24) + ' · 本机帖子存档',
      at: new Date(post.created_at || 0).getTime() || 0,
      action: '仅本机存档'
    }));
  }
  function readChains() {
    const chains = readJSON('nexus.v8.chains', []);
    if (!Array.isArray(chains)) return [];
    return chains.filter(c => c && c.from).map((chain, i) => ({
      type: 'chain',
      id: 'chain:' + i + ':' + (chain.at || 0),
      title: clean((chain.from || '?') + ' → ' + (chain.next || '下一步'), 80),
      body: clean(chain.result || '工具链结果只在本机保存', 200),
      meta: '工具链 · 本机',
      at: Number(chain.at || 0),
      href: internalHref('tools/' + String(chain.from).replace(/[^a-z0-9-]/gi, '') + '.html'),
      action: '打开来源工具'
    }));
  }
  function readChats() {
    const chats = readJSON('nexus.ai.chats.v8', []);
    if (!Array.isArray(chats)) return [];
    return chats.filter(s => s && Array.isArray(s.messages)).slice(0, 12).map((session, i) => {
      const user = session.messages.find(m => m && m.role === 'user' && String(m.content || '').trim());
      return {
        type: 'ai',
        id: 'ai:' + (session.id || i),
        title: clean(session.title || (user && user.content) || 'AI 对话', 90),
        body: user ? clean(user.content, 200) : '本机会话',
        meta: 'AI 对话 · ' + Math.max(1, session.messages.length) + ' 条消息 · 不重发内容',
        at: Number(session.updatedAt || 0),
        href: 'ai.html',
        action: '打开 AI 外脑'
      };
    });
  }

  function readXuanji() {
    const list = readJSON('xj_history', []);
    if (!Array.isArray(list)) return [];
    return list.filter(r => r && r.title).slice(0, 30).map((r, i) => {
      const mod = clean(r.mod || '术数', 12);
      const route = XUANJI_ROUTE[mod] || 'bazi';
      return {
        type: 'xuanji',
        id: 'xj:' + i + ':' + (Number(r.t) || 0),
        title: clean(r.title, 90),
        body: '玄机排盘「' + mod + '」模块保存过的结果标题；点击回到该模块，可重新起盘或查看本机历史。',
        meta: mod + ' · 本机记录 · 玄机排盘最多保留 30 条',
        at: Number(r.t) || 0,
        href: 'xuanji/index.html#' + route,
        action: '打开玄机排盘'
      };
    });
  }

  function allItems() {
    return readNotes().concat(readFavorites(), readPosts(), readChains(), readChats(), readXuanji())
      .sort((a, b) => (b.at || 0) - (a.at || 0));
  }

  let items = [];
  let filter = 'all';
  let query = '';
  let resurfaced = [];

  function filteredItems() {
    return items.filter(item => {
      if (filter !== 'all' && item.type !== filter) return false;
      if (!query) return true;
      const hay = [item.title, item.body, item.meta, TYPE_META[item.type] && TYPE_META[item.type].label].join(' ').toLowerCase();
      return hay.indexOf(query) !== -1;
    });
  }
  function renderStats() {
    const notes = items.filter(x => x.type === 'note').length;
    const favorites = N && N.favorites ? N.favorites.count() : 0;
    const posts = items.filter(x => x.type === 'post').length;
    const chains = items.filter(x => x.type === 'chain').length;
    const ai = items.filter(x => x.type === 'ai').length;
    if ($('statNotes')) $('statNotes').textContent = notes;
    if ($('statFavorites')) $('statFavorites').textContent = favorites;
    if ($('statPosts')) $('statPosts').textContent = posts;
    if ($('statChains')) $('statChains').textContent = chains;
    if ($('statAi')) $('statAi').textContent = ai;
  }
  // 本机记录多起来以后（便签上限 2000、收藏每类 500），一次把几千条塞进 innerHTML
  // 会明显卡顿。只渲染最近 300 条，并把这个限制写在计数里，用户可以靠搜索/筛选缩小范围。
  const RENDER_CAP = 300;
  function renderList() {
    const list = $('timelineList');
    const empty = $('timelineEmpty');
    if (!list) return;
    const visible = filteredItems();
    const shown = visible.length > RENDER_CAP ? visible.slice(0, RENDER_CAP) : visible;
    if ($('timelineCount')) {
      $('timelineCount').textContent = visible.length + ' 条' +
        (visible.length > RENDER_CAP ? '（仅显示最近 ' + RENDER_CAP + ' 条）' : '');
    }
    if (!items.length) {
      list.innerHTML = '';
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    if (!visible.length) {
      list.innerHTML = '<div class="timeline-no-match glass"><b>没有匹配的内容</b><p>换一个关键词或切回「全部」。本页只搜索本机已有内容。</p></div>';
      return;
    }
    list.innerHTML = shown.map(item => {
      const meta = TYPE_META[item.type] || TYPE_META.note;
      const href = internalHref(item.href);
      return '<article class="timeline-item" data-timeline-id="' + escapeHTML(item.id) + '">' +
        '<div class="timeline-item-main"><div class="timeline-item-head"><span class="timeline-mark mark-' + escapeHTML(item.type) + '">' + meta.mark + '</span>' +
          '<span class="timeline-type">' + meta.label + '</span><span class="timeline-time">' + escapeHTML(dateLabel(item.at)) + '</span></div>' +
          '<h3>' + safeText(item.title, 100) + '</h3>' +
          '<p>' + safeText(item.body, 220) + '</p>' +
          '<span class="timeline-meta">' + safeText(item.meta, 80) + '</span></div>' +
        '<div class="timeline-item-actions">' +
          (href ? '<a class="btn ghost sm" href="' + escapeHTML(href) + '">' + escapeHTML(item.action || '打开') + '</a>' : '') +
          '<button class="btn ghost sm" type="button" aria-label="复制摘要：' + escapeHTML(item.title || '本条内容') + '" data-timeline-copy="' + escapeHTML(item.title + '\n' + item.body) + '">复制摘要</button>' +
        '</div></article>';
    }).join('');
  }
  function resurfaceApi() { return window.NexusResurface || null; }

  function renderLegacyResurface() {
    const box = $('resurfaceList');
    if (!box) return;
    const pool = items.filter(x => x.type === 'note' || x.type === 'favorite');
    if (!pool.length) {
      box.innerHTML = '<div class="resurface-empty"><b>还没有可回捞的便签或收藏</b><p>先留下一条，再回来看看。</p><a class="text-link" href="profile.html#memo">去写一条 →</a></div>';
      return;
    }
    if (!resurfaced.length) resurfaced = pick(pool, 3);
    box.innerHTML = resurfaced.map((item, i) => (
      '<div class="resurface-item"><span class="resurface-index">0' + (i + 1) + '</span><div><b>' + safeText(item.title, 80) + '</b><p>' + safeText(item.body, 110) + '</p>' +
      '<button class="text-link resurface-save" type="button" data-resurface-id="' + escapeHTML(item.id) + '">存成一条回捞便签 →</button></div></div>'
    )).join('');
  }

  function updateResurfaceMeta(queue) {
    const done = $('resurfaceDone');
    const total = $('resurfaceTotal');
    const pool = $('resurfacePool');
    const refresh = $('resurfaceRefresh');
    const progress = queue && queue.progress ? queue.progress : { done: 0, total: 0 };
    if (done) done.textContent = String(progress.done || 0);
    if (total) total.textContent = String(progress.total || 0);
    if (pool) {
      const n = queue && typeof queue.pool === 'number' ? queue.pool : 0;
      let extra = '';
      try {
        const m = window.NexusResurfaceMetrics && window.NexusResurfaceMetrics.summary();
        if (m && m.sevenDay) extra = ' · 7 日完成率 ' + m.sevenDay.completionRate + '%（' + m.sevenDay.done + '/' + m.sevenDay.shown + '）';
      } catch (e) {}
      pool.textContent = '候选池 ' + n + ' 条' + extra + ' · 只读本机存储；导出与清除在个人中枢。' +
        (queue && queue.items && queue.items.length && queue.items.length < 3 ? ' 今天先这些（' + queue.items.length + ' 条）。' : '');
    }
    if (refresh) {
      const used = queue && queue.state && queue.state.counters ? Number(queue.state.counters.refreshes) || 0 : 0;
      refresh.disabled = used >= 3;
      refresh.textContent = used >= 3 ? '明天再换' : '换一批';
      refresh.title = used >= 3 ? '今天已经换过 3 次，明天再来' : '换一组候选';
    }
    const undo = $('resurfaceUndo');
    if (undo) {
      const last = queue && queue.state ? queue.state.lastAction : null;
      if (!last || Date.now() - (Number(last.at) || 0) > 5000) undo.hidden = true;
    }
  }

  function showResurfaceUndo(text) {
    const box = $('resurfaceUndo');
    const label = $('resurfaceUndoText');
    if (!box) return;
    if (label) label.textContent = text || '已处理';
    box.hidden = false;
    clearTimeout(showResurfaceUndo._timer);
    showResurfaceUndo._timer = setTimeout(() => { box.hidden = true; }, 5000);
  }

  function resurfaceTime(at) {
    const t = Number(at) || 0;
    if (!t) return '时间未知';
    const days = Math.floor((Date.now() - t) / 86400000);
    if (days <= 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 30) return days + ' 天前';
    try { return new Date(t).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }); } catch (e) { return '较早'; }
  }

  function renderResurfaceCard(item, index) {
    const state = item.state || 'shown';
    const done = state === 'done' || Number(item.doneAt) > 0;
    const later = state === 'later';
    const dismissed = state === 'not_interested';
    const due = state === 'due';
    const disabled = done || later || dismissed;
    const title = item.href
      ? '<a class="resurface-open" href="' + escapeHTML(item.href) + '" data-resurface-action="open" data-resurface-key="' + escapeHTML(item.key) + '">' + safeText(item.title, 80) + '</a>'
      : '<b>' + safeText(item.title, 80) + '</b>';
    const stateText = done ? '已处理 · 明天见' : later ? '已稍后 1 天' : dismissed ? '已隐藏 7 天' : due ? '稍后到期，重新出现' : '';
    return '<article class="resurface-item' + (done ? ' is-done' : '') + '">' +
      '<span class="resurface-index">0' + (index + 1) + '</span>' +
      '<div class="resurface-body">' +
        '<h3 class="resurface-title-row">' + title + '<span class="resurface-type">' + safeText(item.kind === 'note' ? '便签' : '收藏', 8) + '</span></h3>' +
        '<p class="resurface-summary">' + safeText(item.body, 110) + '</p>' +
        '<p class="resurface-meta">' + safeText(item.source, 30) + ' · ' + resurfaceTime(item.at) + '</p>' +
        '<p class="resurface-reason" aria-label="理由：' + escapeHTML(item.reasonText || '') + '"><b>为什么是这条：</b>' + safeText(item.reasonText || '', 48) + '</p>' +
        '<div class="resurface-actions-row">' +
          '<button class="resurface-btn primary" type="button" data-resurface-action="done" data-resurface-key="' + escapeHTML(item.key) + '"' + (disabled ? ' disabled' : '') + '>完成</button>' +
          '<button class="resurface-btn" type="button" data-resurface-action="later" data-resurface-key="' + escapeHTML(item.key) + '"' + (disabled ? ' disabled' : '') + '>稍后 1 天</button>' +
          '<button class="resurface-btn" type="button" data-resurface-action="dismiss" data-resurface-key="' + escapeHTML(item.key) + '"' + (disabled ? ' disabled' : '') + '>不感兴趣</button>' +
        '</div>' +
        (stateText ? '<p class="resurface-state">' + stateText + '</p>' : '') +
      '</div>' +
    '</article>';
  }

  function renderResurface() {
    const box = $('resurfaceList');
    if (!box) return;
    const api = resurfaceApi();
    if (!api || !window.NexusResurfaceState) { renderLegacyResurface(); return; }
    if (window.NexusResurfaceState.available && !window.NexusResurfaceState.available()) {
      box.innerHTML = '<div class="resurface-empty"><b>本机存储不可用，回捞暂时关闭</b><p>仍可看全部内容；检查浏览器隐私设置后再试。</p><a class="text-link" href="timeline.html#timelineList">仍可看全部内容 →</a></div>';
      return;
    }
    let queue = null;
    try { queue = api.buildQueue(); } catch (e) {
      box.innerHTML = '<div class="resurface-empty"><b>这 3 条没算出来</b><p>先看全部内容；刷新后再试。</p><a class="text-link" href="timeline.html#timelineList">看全部内容 →</a></div>';
      return;
    }
    if (!queue) { renderLegacyResurface(); return; }
    updateResurfaceMeta(queue);
    if (queue.empty || !queue.items.length) {
      box.innerHTML = '<div class="resurface-empty"><b>还没有可回捞的便签或收藏</b><p>先留下一条，或用一次工具，再回来看看。</p><a class="text-link" href="profile.html#memo">去写一条 →</a> <a class="text-link" href="tools.html">去工具库 →</a></div>';
      const metricsEmpty = $('resurfaceMetrics');
      if (metricsEmpty && window.NexusResurfaceMetrics) metricsEmpty.textContent = window.NexusResurfaceMetrics.debugText();
      return;
    }
    box.innerHTML = queue.items.map(renderResurfaceCard).join('');
    const allHandled = queue.items.every(x => x.state === 'done' || x.state === 'later' || x.state === 'not_interested');
    if (allHandled) {
      box.insertAdjacentHTML('beforeend', '<p class="resurface-all-note">' + (queue.items.length === 3 ? '今天这 3 条都处理过了。明天再见。' : '今天先这些，明天再见。') + ' <a class="text-link" href="#timelineList">看全部内容 →</a></p>');
    } else if (queue.items.length < 3) {
      box.insertAdjacentHTML('beforeend', '<p class="resurface-all-note">今天先这些，明天再见。 <a class="text-link" href="#timelineList">看全部内容 →</a></p>');
    }
    const metrics = $('resurfaceMetrics');
    if (metrics && window.NexusResurfaceMetrics) {
      metrics.textContent = window.NexusResurfaceMetrics.debugText();
    }
  }

  function markResurface(key, action) {
    const api = resurfaceApi();
    if (!api) return;
    let result = null;
    if (action === 'done') {
      result = api.mark(key, 'done');
      if (result && result.writeOk === false) { storageError(); return; }
      if (N && N.toast) N.toast('已处理，今天这 3 条又少一件', 'ok');
      showResurfaceUndo('已处理');
    } else if (action === 'later') {
      result = api.mark(key, 'later');
      if (result && result.writeOk === false) { storageError(); return; }
      if (N && N.toast) N.toast('已放到明天', 'ok');
      showResurfaceUndo('已稍后 1 天');
    } else if (action === 'dismiss') {
      result = api.mark(key, 'dismiss');
      if (result && result.writeOk === false) { storageError(); return; }
      if (N && N.toast) N.toast('7 天内不再出现', 'ok');
      showResurfaceUndo('已隐藏 7 天');
    } else if (action === 'open') {
      api.mark(key, 'open');
    }
    if (!(N && N.bus && typeof N.bus.emit === 'function')) renderResurface();
  }

  function storageError() {
    if (N && N.toast) N.toast('本地存储不可用，刚才的操作没有保存', 'error');
    renderResurface();
  }

  function undoResurface() {
    const api = resurfaceApi();
    if (!api) return;
    if (api.undo()) {
      if (N && N.toast) N.toast('已撤销', 'ok');
      renderResurface();
    } else if (N && N.toast) {
      N.toast('撤销窗口已过', 'error');
    }
  }

  function pick(pool, n) {
    const copy = pool.slice();
    const out = [];
    while (copy.length && out.length < n) {
      out.push(copy.splice(Math.floor(Math.random() * copy.length), 1)[0]);
    }
    return out;
  }

  function refreshResurface() {
    const api = resurfaceApi();
    if (api) {
      const result = api.refresh();
      if (!result || !result.ok) {
        if (N && N.toast) N.toast(result && result.reason === 'storage' ? '本地存储不可用，换批没有保存' : '今天已经换过 3 次，明天再来', 'error');
        return;
      }
      renderResurface();
      return;
    }
    const pool = items.filter(x => x.type === 'note' || x.type === 'favorite');
    resurfaced = pick(pool, 3);
    renderLegacyResurface();
  }

  function saveResurface(id) {
    const item = items.find(x => x.id === id);
    if (!item) return;
    if (!N || !N.memoAdd) return;
    const saved = N.memoAdd({
      text: '回捞：' + item.title + '\n' + (item.body || ''),
      tags: ['回捞'],
      source: 'resurface',
      sourcePage: location.pathname
    });
    if (saved) {
      if (N.toast) N.toast('已存成回捞便签', 'ok');
      items = allItems();
      renderStats();
      renderList();
    }
  }

  function init() {
    items = allItems();
    renderStats();
    renderList();
    renderResurface();

    const search = $('timelineSearch');
    if (search) search.addEventListener('input', () => { query = String(search.value || '').trim().toLowerCase(); renderList(); });
    const tabs = $('timelineTabs');
    if (tabs) tabs.addEventListener('click', e => {
      const btn = e.target.closest('[data-timeline-filter]');
      if (!btn) return;
      const next = btn.getAttribute('data-timeline-filter');
      if (FILTERS.indexOf(next) === -1) return;
      filter = next;
      tabs.querySelectorAll('[data-timeline-filter]').forEach(x => {
        const on = x === btn;
        x.classList.toggle('is-on', on);
        x.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      renderList();
    });
    const list = $('timelineList');
    if (list) list.addEventListener('click', e => {
      const copy = e.target.closest('[data-timeline-copy]');
      if (copy) {
        const text = copy.getAttribute('data-timeline-copy') || '';
        if (N && N.copyText) N.copyText(text).then(ok => N.toast(ok ? '摘要已复制' : '复制失败，请手动选择', ok ? 'ok' : 'error'));
        return;
      }
    });
    /* P2-2：回捞卡片动作后整段重渲染，焦点归还同一张卡的按钮；卡片已处理掉则落到列表首按钮 */
  function restoreResurfaceFocus(box, key) {
    if (!box) return;
    const pick = () => {
      let t = key ? Array.prototype.find.call(box.querySelectorAll('[data-resurface-action]'), b => b.getAttribute('data-resurface-key') === key) : null;
      if (!t) t = box.querySelector('[data-resurface-action]');
      if (t) { try { t.focus({ preventScroll: true }); } catch (e) {} return true; }
      return false;
    };
    if (pick()) return;
    const retry = () => {
      if (pick()) return;
      if (!box.hasAttribute('tabindex')) box.setAttribute('tabindex', '-1');
      try { box.focus({ preventScroll: true }); } catch (e) {}
    };
    requestAnimationFrame(retry);
    setTimeout(retry, 90);
  }
  const resurface = $('resurfaceList');
    if (resurface) resurface.addEventListener('click', e => {
      const actionEl = e.target.closest('[data-resurface-action]');
      if (actionEl) {
        const key = actionEl.getAttribute('data-resurface-key');
        const action = actionEl.getAttribute('data-resurface-action');
        if (action === 'open') {
          markResurface(key, action);
          return;
        }
        e.preventDefault();
        markResurface(key, action);
        restoreResurfaceFocus($('resurfaceList'), key);
        return;
      }
      const save = e.target.closest('[data-resurface-id]');
      if (save) saveResurface(save.getAttribute('data-resurface-id'));
    });
    const refresh = $('resurfaceRefresh');
    if (refresh) refresh.addEventListener('click', refreshResurface);
    const undo = $('resurfaceUndoBtn');
    if (undo) undo.addEventListener('click', undoResurface);
    if (N && N.bus && typeof N.bus.on === 'function') {
      N.bus.on('resurface:change', () => renderResurface());
    }

    // 其他页面修改便签/收藏后，切回本页时刷新，不做实时 WebSocket。
    window.addEventListener('storage', () => { items = allItems(); renderStats(); renderList(); renderResurface(); });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      items = allItems();
      renderStats();
      renderList();
      renderResurface();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
