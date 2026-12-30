/* NEXUS V9 · P1/P2 增量层：先本地、可关闭、不新增账号与上传 */
(function () {
  'use strict';
  if (!window.Nexus) return;
  const N = window.Nexus;
  const S = N.store;
  const W = N.writeStore;
  const P = N.PREFIX || './';
  const KEY = {
    theme: 'nexus.v8.theme',
    layout: 'nexus.v8.layout',
    mute: 'nexus.v8.intel.mute',
    follow: 'nexus.v8.intel.follow',
    read: 'nexus.v8.intel.read',
    later: 'nexus.v8.intel.later',
    hotHistory: 'nexus.v8.hot.history',
    digest: 'nexus.v8.digest.',
    focus: 'nexus.v8.focus.sessions',
    now: 'nexus.v8.now',
    wrapped: 'nexus.v8.wrapped.',
    plusOff: 'nexus.v8.plus.off'
  };

  function $(id, root) { return (root || document).getElementById(id); }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function read(key, fallback) {
    return S.json(key, fallback);
  }
  function write(key, value) {
    return W.write(key, value, { json: true });
  }
  function dayKey(d) {
    const x = d || new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function monthKey(d) {
    const x = d || new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0');
  }
  function dateOf(value) {
    const d = new Date(value || 0);
    return isNaN(d.getTime()) ? null : d;
  }
  function short(text, n) {
    const s = String(text || '').replace(/\s+/g, ' ').trim();
    return s.length > (n || 72) ? s.slice(0, (n || 72)) + '…' : s;
  }
  function toast(msg, type) {
    if (N.toast) N.toast(msg, type || '', 2200);
  }
  function copy(text) {
    return N.copyText ? N.copyText(text) : Promise.resolve(false);
  }
  function card(title, kicker, body, extraClass) {
    return '<section class="glass plus-card ' + (extraClass || '') + '" aria-label="' + esc(title) + '">' +
      '<div class="plus-head"><div><span class="card-kicker">' + esc(kicker || 'PLUS / LOCAL') + '</span><h2>' + esc(title) + '</h2></div><span class="plus-badge">LOCAL</span></div>' +
      '<div class="plus-body">' + body + '</div></section>';
  }
  function mount(html, target, position) {
    const box = document.createElement('div');
    box.innerHTML = html;
    const el = box.firstElementChild;
    const node = target || qs('main') || document.body;
    const title = el.getAttribute('aria-label') || '';
    const isCard = el.classList.contains('plus-card');
    const off = read(KEY.plusOff, []);
    if (isCard && !el.classList.contains('plus-layout') && title && off.indexOf(title) !== -1) return el;
    if (position === 'prepend' && node.insertBefore) node.insertBefore(el, node.firstChild);
    else if (position === 'after' && node.parentNode) node.parentNode.insertBefore(el, node.nextSibling);
    else node.appendChild(el);
    if (isCard && !el.classList.contains('plus-layout') && title) {
      const head = el.querySelector('.plus-head');
      if (head) {
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'plus-mini-btn plus-card-close';
        close.setAttribute('aria-label', '隐藏这张增强卡');
        close.title = '隐藏这张增强卡';
        close.textContent = '×';
        close.addEventListener('click', function () {
          const hidden = read(KEY.plusOff, []);
          if (hidden.indexOf(title) === -1) hidden.push(title);
          write(KEY.plusOff, hidden);
          el.remove();
          toast('已隐藏，可在「首页布局」里恢复');
        });
        head.appendChild(close);
      }
    }
    return el;
  }
  function storeOn(key, fn) {
    document.addEventListener('nexus:store', function (e) {
      if (e.detail && e.detail.key === key) fn();
    });
  }

  // ---------------- 主题（C31） ----------------
  // 浏览器/系统的顶栏颜色来自 <meta name="theme-color">，切到浅色主题时必须同步，
  // 否则手机端地址栏仍是深黑，与白底页面割裂。
  function syncThemeColor(light) {
    const color = light ? '#f3f5f8' : '#050505';
    const metas = document.querySelectorAll('meta[name="theme-color"]');
    if (!metas.length) {
      const meta = document.createElement('meta');
      meta.setAttribute('name', 'theme-color');
      meta.setAttribute('content', color);
      document.head.appendChild(meta);
      return color;
    }
    Array.prototype.forEach.call(metas, function (meta) { meta.setAttribute('content', color); });
    return color;
  }
  // 浏览器原生控件（日期选择器、滑块、滚动条）跟的是 color-scheme，
  // 只切 body 的 class 不够：浅色主题下这些控件仍是深色，跟页面割裂。
  function syncColorScheme(light) {
    const scheme = light ? 'light' : 'dark';
    try { document.documentElement.style.colorScheme = scheme; } catch (e) {}
    const metas = document.querySelectorAll('meta[name="color-scheme"]');
    if (!metas.length) {
      const meta = document.createElement('meta');
      meta.setAttribute('name', 'color-scheme');
      meta.setAttribute('content', scheme);
      document.head.appendChild(meta);
      return scheme;
    }
    Array.prototype.forEach.call(metas, function (meta) { meta.setAttribute('content', scheme); });
    return scheme;
  }
  // 浅色主题下星点几乎看不见，继续跑 60fps 只是白烧电。
  function syncStars(light) {
    if (!window.NexusStars) return;
    const off = light || document.body.classList.contains('no-particles');
    if (off) window.NexusStars.stop();
    else window.NexusStars.start();
  }
  function paintTheme(light) {
    syncThemeColor(light);
    syncColorScheme(light);
    syncStars(light);
  }
  function initTheme() {
    const mode = S.get(KEY.theme, 'dark');
    const light0 = mode === 'light';
    if (light0) document.body.classList.add('theme-light');
    // 外观副作用先跑：card.html 这类没有导航条的页面也必须同步，否则手机地址栏仍是黑的。
    paintTheme(light0);
    const actions = qs('.nav-actions');
    if (!actions) return;
    let btn = $('plusThemeBtn');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'plusThemeBtn';
      btn.className = 'icon-btn plus-theme-btn';
      btn.type = 'button';
      btn.setAttribute('aria-label', '切换明暗主题');
      btn.title = '切换明暗主题';
      actions.insertBefore(btn, actions.firstChild);
    }
    function paint() {
      const light = document.body.classList.contains('theme-light');
      btn.textContent = light ? '☀' : '☾';
      btn.setAttribute('aria-pressed', light ? 'true' : 'false');
      paintTheme(light);
    }
    btn.addEventListener('click', function () {
      const light = !document.body.classList.contains('theme-light');
      document.body.classList.toggle('theme-light', light);
      W.write(KEY.theme, light ? 'light' : 'dark');
      paint();
    });
    paint();
  }

  // ---------------- 成就进度（C09） ----------------
  function achievementProgress() {
    const unlocked = S.json('nexus.v8.achievements', {}) || {};
    const memos = N.memoList ? N.memoList() : [];
    const fav = N.favorites && N.favorites.all ? N.favorites.all() : {};
    const check = N.checkin ? N.checkin.get() : { dates: [], streak: 0, todayDone: false };
    const chats = S.json('nexus.ai.chats.v8', []);
    const searchRecent = S.json('nexus.v8.search.recent', []);
    const toolKeys = Object.keys(localStorage).filter(k => k.indexOf('nexus.v8.tool.history.') === 0);
    const has = (key) => !!unlocked[key];
    function need(key) {
      if (has(key)) return '已解锁';
      if (key === 'first') return '打开首页后自动解锁';
      if (key === 'tools') return toolKeys.length ? '已用工具，等待写入徽章' : '还差 1 次工具使用';
      if (key === 'memo') return memos.length ? '已写便签，等待写入徽章' : '还差 1 条便签';
      if (key === 'checkin') return check.todayDone ? '今日已签到' : '还差 1 次签到';
      if (key === 'search') return searchRecent.length ? '已搜索，等待写入徽章' : '还差 1 次全网搜索';
      if (key === 'resource') return (fav.resources || []).length ? '已收藏资源，打开资源详情可解锁' : '还差 1 次资源打开';
      if (key === 'ai') return Array.isArray(chats) && chats.length ? '已有本地对话，等待写入徽章' : '还差 1 次 AI 对话';
      if (key === 'streak3') return '连续签到 ' + Math.min(3, check.streak || 0) + ' / 3 天';
      if (key === 'streak7') return '连续签到 ' + Math.min(7, check.streak || 0) + ' / 7 天';
      return '完成对应动作即可解锁';
    }
    return { unlocked: unlocked, need: need, count: Object.keys(unlocked).length };
  }

  function initAchievementProgress() {
    const grid = $('achievementGrid');
    if (!grid) return;
    const data = achievementProgress();
    const cards = qsa('.achievement', grid);
      cards.forEach(function (el) {
        const key = el.getAttribute('data-ach') || el.getAttribute('data-key') || '';
        const title = el.querySelector('b');
        const name = title && title.textContent ? title.textContent : '';
        if (!key) return;
        let tip = el.querySelector('.plus-ach-tip');
        if (!tip) {
          tip = document.createElement('small');
          tip.className = 'plus-ach-tip';
          tip.style.cssText = 'display:block;color:var(--muted);font-size:11px;margin-top:4px;line-height:1.5';
          el.appendChild(tip);
        }
        tip.textContent = data.need(key);
      });
    const count = $('achCount');
    if (count) count.textContent = data.count + ' / 14';
  }

  // ---------------- 每日简报（C11） ----------------
  function hotCache() {
    const raw = read('nexus.v8.hot.cache', null);
    if (!raw || !raw.data) return null;
    return raw;
  }
  function todayToolCount() {
    let n = 0;
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf('nexus.v8.tool.history.') !== 0) return;
      try {
        const list = JSON.parse(localStorage.getItem(k) || '[]');
        if (Array.isArray(list)) n += list.filter(x => x && x.at && dayKey(new Date(x.at)) === dayKey()).length;
      } catch (e) {}
    });
    return n;
  }
  function buildDigest() {
    const cache = hotCache();
    const memos = N.memoList ? N.memoList() : [];
    const exp = N.checkin ? N.checkin.get() : { streak: 0, todayDone: false };
    const todayMemos = memos.filter(m => dayKey(new Date(m.createdAt || m.updatedAt || 0)) === dayKey());
    const blocks = [];
    if (cache && cache.data) {
      const weibo = (cache.data.weibo || []).slice(0, 3);
      const zhihu = (cache.data.zhihu || []).slice(0, 2);
      const bili = (cache.data.bili || []).slice(0, 2);
      blocks.push('<div class="digest-block"><h4>热榜 / 信号</h4><ul>' +
        (weibo.length ? weibo.map(x => '<li>' + esc(x.title) + '</li>').join('') : '<li>暂无微博缓存</li>') +
        '</ul><p class="plus-sub">知乎 ' + zhihu.length + ' 条 · B站 ' + bili.length + ' 条 · ' + (cache.source === 'cache' ? '来自本地缓存' : '来自公开接口') + '</p></div>');
    } else {
      blocks.push('<div class="digest-block"><h4>热榜 / 信号</h4><p>还没有热榜缓存。去「情报雷达」同步一次，再回到这里生成简报。</p></div>');
    }
    blocks.push('<div class="digest-block"><h4>便签 / 记录</h4><p>今天新增 <b>' + todayMemos.length + '</b> 条；本地共 <b>' + memos.length + '</b> 条。</p>' +
      (memos.length ? '<p class="plus-sub">最近：' + esc(short(memos[0].text, 60)) + '</p>' : '<p class="plus-sub">还没有便签，先记一条。</p>') + '</div>');
    blocks.push('<div class="digest-block"><h4>今日状态</h4><p>连续签到 <b>' + (exp.streak || 0) + '</b> 天；今日工具结果 <b>' + todayToolCount() + '</b> 条；今日经验见首页状态卡。</p></div>');
    return '<div class="digest-cols">' + blocks.join('') + '</div>' +
      '<div class="digest-foot"><span class="plus-sub">生成于 ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) + ' · 只读本机数据</span></div>';
  }
  function initDigest() {
    const anchor = qs('.home-grid');
    if (!anchor) return;
    const el = mount(card('今日简报 · 本地生成', 'DIGEST / DAILY', '<div id="plusDigestBody">' + buildDigest() + '</div>' +
      '<div class="plus-actions"><button class="btn soft sm" type="button" data-digest="refresh">重新生成</button>' +
      '<button class="btn ghost sm" type="button" data-digest="copy">复制简报</button>' +
      '<a class="btn ghost sm" href="ai.html?ask=' + encodeURIComponent('请把下面这份本地简报压缩成 3 条今天最值得行动的建议：') + '">去 AI 润色 →</a></div>', 'plus-digest'), anchor, 'after');
    function syncAskLink() {
      const ask = el.querySelector('a[href*="ai.html?ask="]');
      const body = $('plusDigestBody');
      if (!ask || !body) return;
      const text = body.textContent.replace(/\s+\n/g, '\n').trim().slice(0, 1400);
      ask.href = P + 'ai.html?ask=' + encodeURIComponent('请把下面这份本地简报压缩成 3 条今天最值得行动的建议：\n\n' + text);
    }
    syncAskLink();
    el.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-digest]');
      if (!btn) return;
      if (btn.dataset.digest === 'refresh') {
        const body = $('plusDigestBody');
        if (body) body.innerHTML = buildDigest();
        syncAskLink();
        toast('简报已按本机数据重新生成');
      }
      if (btn.dataset.digest === 'copy') {
        const text = ($('plusDigestBody') ? $('plusDigestBody').textContent : '').replace(/\s+\n/g, '\n').trim();
        copy(text).then(ok => toast(ok ? '简报已复制' : '复制失败', ok ? 'ok' : 'error'));
      }
    });
    // 保存一份当日简报文本，便于后续回顾。
    const body = $('plusDigestBody');
    if (body) W.write(KEY.digest + dayKey(), body.textContent.trim().slice(0, 4000));
  }

  // ---------------- 首页布局（C26） ----------------
  const HOME_SECTIONS = [
    { key: 'top', label: '今日状态头图', sel: '.home-top' },
    { key: 'capture', label: '快速捕获', sel: '.home-capture' },
    { key: 'brief', label: '今日简报', sel: '.brief' },
    { key: 'status', label: '今日状态', sel: '.home-status' },
    { key: 'continue', label: '继续上次', sel: '.home-continue' },
    { key: 'recommend', label: '今日推荐', sel: '.home-recommend' },
    { key: 'growth', label: '成长条', sel: '.home-growth' },
    { key: 'search', label: '站内搜索', sel: '.home-search-section' }
  ];
  function layoutState() {
    const raw = read(KEY.layout, null);
    const base = { order: HOME_SECTIONS.map(x => x.key), hidden: [], pinned: [] };
    if (!raw || typeof raw !== 'object') return base;
    const order = Array.isArray(raw.order) ? raw.order.filter(k => HOME_SECTIONS.some(x => x.key === k)) : [];
    HOME_SECTIONS.forEach(x => { if (order.indexOf(x.key) === -1) order.push(x.key); });
    return { order: order, hidden: Array.isArray(raw.hidden) ? raw.hidden : [], pinned: Array.isArray(raw.pinned) ? raw.pinned : [] };
  }
  function applyHomeLayout() {
    if (!qs('.home-grid')) return;
    const state = layoutState();
    HOME_SECTIONS.forEach(function (item) {
      const el = qs(item.sel);
      if (!el) return;
      el.style.display = state.hidden.indexOf(item.key) === -1 ? '' : 'none';
      if (item.key === 'brief' || item.key === 'status' || item.key === 'continue' || item.key === 'recommend' || item.key === 'growth') {
        const parent = qs('.home-grid');
        if (parent && el.parentElement === parent) {
          let pos = state.order.indexOf(item.key);
          if (state.pinned.indexOf(item.key) !== -1) pos = -1;
          if (pos === -1) parent.insertBefore(el, parent.firstElementChild);
          else {
            const visible = qsa('.home-grid > article').filter(x => x !== el && x.style.display !== 'none');
            const before = visible[pos] || null;
            if (before) parent.insertBefore(el, before);
            else parent.appendChild(el);
          }
        }
      }
    });
  }
  function initLayoutSettings() {
    const grid = qs('.profile-grid');
    if (!grid) return;
    const state = layoutState();
    const rows = HOME_SECTIONS.map(function (item) {
      const hidden = state.hidden.indexOf(item.key) !== -1;
      const pinned = state.pinned.indexOf(item.key) !== -1;
      return '<div class="plus-layout-row" data-layout-key="' + item.key + '"><b>' + esc(item.label) + '</b><div class="plus-actions">' +
        '<label class="plus-sub"><input type="checkbox" id="layout-show-' + item.key + '" name="layout-show-' + item.key + '" data-layout-show ' + (hidden ? '' : 'checked') + '> 显示</label>' +
        '<label class="plus-sub"><input type="checkbox" id="layout-pin-' + item.key + '" name="layout-pin-' + item.key + '" data-layout-pin ' + (pinned ? 'checked' : '') + '> 置顶</label>' +
        '<button class="plus-mini-btn" type="button" data-layout-up aria-label="上移">↑</button>' +
        '<button class="plus-mini-btn" type="button" data-layout-down aria-label="下移">↓</button>' +
        '</div></div>';
    }).join('');
    const el = mount(card('首页布局', 'HOME / LAYOUT', '<p class="plus-sub">只改本机首页的显示顺序；置顶项会排在同组最前。所有增强都可以在这里关掉。</p><div id="plusLayoutRows">' + rows + '</div>' +
      (function () {
        const off = read(KEY.plusOff, []);
        if (!off.length) return '';
        return '<div class="plus-sub" data-s="mt12">已隐藏的增强卡</div>' +
          off.map(function (title, i) {
            return '<div class="plus-layout-row"><b>' + esc(title) + '</b><div class="plus-actions"><button class="plus-mini-btn" type="button" data-plus-restore="' + i + '">恢复</button></div></div>';
          }).join('');
      })() +
      '<div class="plus-actions"><button class="btn ghost sm" type="button" data-layout-reset>恢复默认</button></div>', 'plus-layout'), grid, '');
    el.addEventListener('click', function (e) {
      const restore = e.target.closest('[data-plus-restore]');
      if (restore) {
        const off = read(KEY.plusOff, []);
        off.splice(parseInt(restore.getAttribute('data-plus-restore'), 10), 1);
        write(KEY.plusOff, off);
        toast('已恢复这张增强卡');
        setTimeout(function () { location.reload(); }, 300);
        return;
      }
      const row = e.target.closest('[data-layout-key]');
      if (!row) {
        if (e.target.closest('[data-layout-reset]')) {
          write(KEY.layout, { order: HOME_SECTIONS.map(x => x.key), hidden: [], pinned: [] });
          toast('已恢复默认布局');
          setTimeout(function () { location.reload(); }, 300);
        }
        return;
      }
      const key = row.getAttribute('data-layout-key');
      const st = layoutState();
      if (e.target.closest('[data-layout-up]') || e.target.closest('[data-layout-down]')) {
        const dir = e.target.closest('[data-layout-up]') ? -1 : 1;
        const i = st.order.indexOf(key);
        const j = i + dir;
        if (i >= 0 && j >= 0 && j < st.order.length) {
          st.order.splice(i, 1);
          st.order.splice(j, 0, key);
          write(KEY.layout, st);
          toast('顺序已更新');
          setTimeout(function () { location.reload(); }, 250);
        }
      }
    });
    el.addEventListener('change', function (e) {
      const row = e.target.closest('[data-layout-key]');
      if (!row) return;
      const key = row.getAttribute('data-layout-key');
      const st = layoutState();
      const show = row.querySelector('[data-layout-show]');
      const pin = row.querySelector('[data-layout-pin]');
      if (show) {
        st.hidden = st.hidden.filter(k => k !== key);
        if (!show.checked) st.hidden.push(key);
      }
      if (pin) {
        st.pinned = st.pinned.filter(k => k !== key);
        if (pin.checked) st.pinned.push(key);
      }
      write(KEY.layout, st);
      applyHomeLayout();
      toast('布局偏好已保存在本机');
    });
  }

  // ---------------- 每日回顾 / 随机漫步 / 热力图（C22/C23/C24） ----------------
  function recentMemos(days) {
    const from = Date.now() - days * 86400000;
    return (N.memoList ? N.memoList() : []).filter(m => (m.createdAt || m.updatedAt || 0) >= from);
  }
  function pickThree(list, seed) {
    if (!list.length) return [];
    const sorted = list.slice().sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const out = [];
    const n = Math.min(3, sorted.length);
    for (let i = 0; i < n; i++) out.push(sorted[(seed + i * 7) % sorted.length]);
    return out;
  }
  function initReview() {
    const grid = qs('.profile-grid');
    if (!grid) return;
    let range = 7;
    const reviewPrompts = ['今天最值得记住的一件事是什么？', '最近卡住的一件事，下一步能做什么？', '这段时间反复出现的念头是什么？'];
    function body() {
      const list = recentMemos(range);
      const picks = pickThree(list, Number(dayKey().replace(/-/g, '')) || 1);
      const empty = '<div class="plus-empty">这个范围里还没有便签。先从一个具体问题开始，不用写完整：</div>' +
        '<div class="plus-actions">' +
        reviewPrompts.map(function (q, i) {
          return '<button class="btn ghost sm" type="button" data-review-prompt="' + i + '">' + esc(q) + '</button>';
        }).join('') + '</div>';
      return '<p class="plus-sub">从最近 ' + range + ' 天的便签里抽 3 条，帮你把“记过但没再看”的内容翻出来。范围只读本机便签。</p>' +
        '<div class="plus-row" data-s="mt8"><select class="plus-select" id="plusReviewRange" name="plusReviewRange" aria-label="回顾时间范围" data-review-range>' +
        '<option value="7"' + (range === 7 ? ' selected' : '') + '>最近 7 天</option>' +
        '<option value="30"' + (range === 30 ? ' selected' : '') + '>最近 30 天</option>' +
        '<option value="90"' + (range === 90 ? ' selected' : '') + '>最近 90 天</option></select>' +
        '<button class="btn soft sm" type="button" data-review-refresh>再抽 3 条</button></div>' +
        '<div class="plus-list">' + (picks.length ? picks.map(m =>
          '<div class="plus-item"><b>' + esc(short(m.text, 120)) + '</b><small>' + esc((m.tags || []).join(' · ') || '无标签') + ' · ' + esc(new Date(m.createdAt || m.updatedAt || 0).toLocaleDateString('zh-CN')) + '</small>' +
          '<div class="plus-item-actions"><a class="text-link" href="?focus=' + encodeURIComponent(m.id) + '#memo">回到这条便签 →</a></div></div>'
        ).join('') : empty) + '</div>';
    }
    const el = mount(card('每日回顾', 'REVIEW / 7-30-90', body(), 'plus-review'), grid, '');
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-review-refresh]')) {
        const box = el.querySelector('.plus-body');
        if (box) box.innerHTML = body();
        toast('已换一组回顾');
      }
      const prompt = e.target.closest('[data-review-prompt]');
      if (prompt) {
        const q = reviewPrompts[Number(prompt.dataset.reviewPrompt)];
        const input = document.getElementById('memoInput');
        if (q && input) {
          input.value = q + '\n';
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
          const memo = document.getElementById('memo');
          if (memo) memo.scrollIntoView({ behavior: 'smooth', block: 'start' });
          toast('问题已填进便签编辑器，接着写就行。');
        }
      }
    });
    el.addEventListener('change', function (e) {
      if (e.target.matches('[data-review-range]')) {
        range = Number(e.target.value) || 7;
        const box = el.querySelector('.plus-body');
        if (box) box.innerHTML = body();
      }
    });
  }

  function initRandomWalk() {
    const grid = qs('.profile-grid');
    if (!grid) return;
    function pickResource() {
      const list = window.NEXUS_RESOURCES || [];
      if (!list.length) return null;
      return list[Math.floor(Math.random() * list.length)];
    }
    function resourceHtml(r) {
      return '<div class="plus-item"><b>' + esc(r.title) + '</b><small>' + esc(r.category || '公开资源') + ' · ' + esc(r.desc || '') + '</small><div class="plus-item-actions"><a class="text-link" href="resources.html?q=' + encodeURIComponent(r.title) + '">去资源页 →</a></div></div>';
    }
    const el = mount(card('随机漫步', 'WALK / LOCAL', '<p class="plus-sub">不知道看什么时，从本机便签或资源索引里随机抽一个入口。不是推荐算法，只是打破选择困难。</p>' +
      '<div class="plus-actions"><button class="btn soft sm" type="button" data-walk="memo">抽一条便签</button><button class="btn ghost sm" type="button" data-walk="resource">抽一个资源</button></div>' +
      '<div id="plusWalkOut" class="plus-list"><div class="plus-empty">点一下开始随机漫步。</div></div>', 'plus-walk'), grid, '');
    el.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-walk]');
      if (!btn) return;
      const out = $('plusWalkOut');
      if (!out) return;
      if (btn.dataset.walk === 'memo') {
        const memos = N.memoList ? N.memoList() : [];
        if (!memos.length) { out.innerHTML = '<div class="plus-empty">还没有便签可抽。</div>'; return; }
        const m = memos[Math.floor(Math.random() * memos.length)];
        out.innerHTML = '<div class="plus-item"><b>' + esc(short(m.text, 160)) + '</b><small>' + esc(new Date(m.createdAt || 0).toLocaleString('zh-CN')) + '</small><div class="plus-item-actions"><a class="text-link" href="?focus=' + encodeURIComponent(m.id) + '#memo">回到便签 →</a></div></div>';
      } else {
        const r = pickResource();
        if (!r) {
          out.innerHTML = '<div class="plus-empty">正在加载资源索引…</div>';
          const retry = function () {
            const later = pickResource();
            out.innerHTML = later ? resourceHtml(later) : '<div class="plus-empty">资源索引还没加载，稍后再试。</div>';
          };
          if (N.ensureResources) N.ensureResources(retry); else retry();
          return;
        }
        out.innerHTML = resourceHtml(r);
      }
    });
  }

  function initHeatmap() {
    const grid = qs('.profile-grid');
    if (!grid) return;
    const el = mount(card('全年热力图', 'HEATMAP / 365', '<p class="plus-sub">色块代表当天的签到、便签和工具使用次数；只统计本机记录。横向滚动可看完整一年。</p><div class="plus-cal" id="plusHeatmap" aria-label="全年活动热力图"></div><div class="plus-cal-legend"><span>少</span><i></i><i class="lv1"></i><i class="lv2"></i><i class="lv3"></i><i class="lv4"></i><span>多</span></div>', 'plus-heat'), grid, '');
    function render() {
      const box = $('plusHeatmap');
      if (!box) return;
      const check = N.checkin ? N.checkin.get() : { dates: [] };
      const dates = new Set(check.dates || []);
      const memos = N.memoList ? N.memoList() : [];
      const memoDays = {};
      memos.forEach(m => {
        const d = dayKey(new Date(m.createdAt || m.updatedAt || 0));
        memoDays[d] = (memoDays[d] || 0) + 1;
      });
      const toolDays = {};
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf('nexus.v8.tool.history.') !== 0) return;
        try {
          JSON.parse(localStorage.getItem(k) || '[]').forEach(x => {
            if (!x || !x.at) return;
            const d = dayKey(new Date(x.at));
            toolDays[d] = (toolDays[d] || 0) + 1;
          });
        } catch (e) {}
      });
      const today = new Date();
      const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 364);
      const cells = [];
      for (let i = 0; i < 365; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        const k = dayKey(d);
        const count = (dates.has(k) ? 2 : 0) + (memoDays[k] || 0) + (toolDays[k] || 0);
        const lv = count === 0 ? 0 : count <= 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
        cells.push('<i class="' + (lv ? 'lv' + lv : '') + '" title="' + esc(k + ' · ' + count + ' 次活动') + '" aria-label="' + esc(k + '，' + count + ' 次活动') + '"></i>');
      }
      box.innerHTML = cells.join('');
    }
    render();
    storeOn('nexus.v8.checkin.v8', render);
    storeOn('nexus.v8.memo.v2', render);
  }

  // ---------------- 月度 / 年度回顾（C25） ----------------
  function periodStats(start, end) {
    const memos = (N.memoList ? N.memoList() : []).filter(m => {
      const d = dateOf(m.createdAt || m.updatedAt || 0);
      return d && d >= start && d <= end;
    });
    const check = N.checkin ? N.checkin.get() : { dates: [] };
    const checkDays = (check.dates || []).filter(k => {
      const d = new Date(k + 'T00:00:00');
      return d >= start && d <= end;
    }).length;
    let tools = 0;
    Object.keys(localStorage).forEach(function (k) {
      if (k.indexOf('nexus.v8.tool.history.') !== 0) return;
      try {
        JSON.parse(localStorage.getItem(k) || '[]').forEach(x => {
          const d = dateOf(x.at);
          if (d && d >= start && d <= end) tools++;
        });
      } catch (e) {}
    });
    const topTag = (function () {
      const map = {};
      memos.forEach(m => (m.tags || []).forEach(t => { map[t] = (map[t] || 0) + 1; }));
      const keys = Object.keys(map).sort((a, b) => map[b] - map[a]);
      return keys[0] || '还没有标签';
    })();
    return { memos: memos.length, checkDays: checkDays, tools: tools, topTag: topTag };
  }
  function wrappedData(scope) {
    const now = new Date();
    const start = scope === 'year' ? new Date(now.getFullYear(), 0, 1) : new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    const prevStart = scope === 'year' ? new Date(now.getFullYear() - 1, 0, 1) : new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevEnd = scope === 'year' ? new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59) : new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    const current = periodStats(start, end);
    const prev = periodStats(prevStart, prevEnd);
    const fav = N.favorites && N.favorites.all ? N.favorites.all() : {};
    const favCount = (fav.tools || []).length + (fav.resources || []).length + (fav.intel || []).length + (fav.memos || []).length;
    return { scope: scope, label: scope === 'year' ? now.getFullYear() + ' 年' : now.getFullYear() + ' 年 ' + (now.getMonth() + 1) + ' 月', memos: current.memos, checkDays: current.checkDays, tools: current.tools, favorites: favCount, topTag: current.topTag, start: start, end: end, prev: prev, prevStart: prevStart, prevEnd: prevEnd };
  }
  function initWrapped() {
    const grid = qs('.profile-grid');
    if (!grid) return;
    const el = mount(card('月度 / 年度回顾', 'WRAPPED / LOCAL', '<p class="plus-sub">把这段时间的便签、签到、工具和收藏收成一页。数据只来自本机，不做云端画像。</p>' +
      '<div class="plus-actions"><button class="btn soft sm" type="button" data-wrapped="month">生成本月 Wrapped</button><button class="btn ghost sm" type="button" data-wrapped="year">年度回顾</button></div>', 'plus-wrapped'), grid, '');
    el.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-wrapped]');
      if (!btn) return;
      const d = wrappedData(btn.dataset.wrapped);
      const delta = n => (n > 0 ? '+' + n : String(n));
      const body = '<div class="plus-wrapped-grid">' +
        '<div class="plus-stat"><span>便签</span><b>' + d.memos + '</b><small>较上期 ' + delta(d.memos - d.prev.memos) + '</small></div>' +
        '<div class="plus-stat"><span>签到</span><b>' + d.checkDays + '</b><small>较上期 ' + delta(d.checkDays - d.prev.checkDays) + '</small></div>' +
        '<div class="plus-stat"><span>工具结果</span><b>' + d.tools + '</b><small>较上期 ' + delta(d.tools - d.prev.tools) + '</small></div>' +
        '<div class="plus-stat"><span>收藏</span><b>' + d.favorites + '</b><small>本机累计</small></div></div>' +
        '<p class="plus-sub">最常用标签：<b>' + esc(d.topTag) + '</b>；统计区间：' + esc(d.start.toLocaleDateString('zh-CN')) + ' – ' + esc(d.end.toLocaleDateString('zh-CN')) + '。上期：' + esc(d.prevStart.toLocaleDateString('zh-CN')) + ' – ' + esc(d.prevEnd.toLocaleDateString('zh-CN')) + '。</p>' +
        '<div class="plus-actions"><button class="btn ghost sm" type="button" data-wrapped-copy>复制这段回顾</button><button class="btn ghost sm" type="button" data-wrapped-export>导出 JSON</button></div>';
      const modal = document.createElement('div');
      modal.className = 'plus-modal';
      modal.innerHTML = '<div class="plus-modal-box" role="dialog" aria-modal="true" aria-label="回顾"><div class="plus-head"><div><span class="card-kicker">WRAPPED / LOCAL</span><h2>' + esc(d.label) + ' 回顾</h2></div><button class="drawer-close" type="button" data-close aria-label="关闭回顾">×</button></div>' + body + '</div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', function (ev) {
        if (ev.target === modal || ev.target.closest('[data-close]')) { modal.remove(); return; }
        if (ev.target.closest('[data-wrapped-copy]')) {
          copy(modal.innerText.trim()).then(ok => toast(ok ? '回顾已复制' : '复制失败', ok ? 'ok' : 'error'));
        }
        if (ev.target.closest('[data-wrapped-export]')) {
          const blob = new Blob([JSON.stringify({ app: 'NEXUS V9', scope: d.scope, generatedAt: new Date().toISOString(), data: d }, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'nexus-wrapped-' + d.scope + '-' + new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0') + '.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          toast('回顾 JSON 已导出');
        }
      });
    });
  }

  // ---------------- Now 卡（C29） ----------------
  function initNow() {
    const grid = qs('.profile-grid');
    if (!grid) return;
    const saved = read(KEY.now, { text: '', updatedAt: 0 });
    const el = mount(card('Now · 最近在做什么', 'NOW / LOCAL', '<p class="plus-sub">一句话说明当前注意力在哪里。会保存在本机，也可以随手复制给朋友。</p>' +
      '<textarea class="plus-input plus-now-area" id="plusNowText" aria-label="Now 状态" maxlength="300" placeholder="例如：这周在补 P1 的资源场景筛选，同时整理《针灸大成》笔记…">' + esc(saved.text || '') + '</textarea>' +
      '<div class="plus-actions"><button class="btn soft sm" type="button" data-now-save>保存 Now</button><button class="btn ghost sm" type="button" data-now-copy>复制</button><button class="btn ghost sm" type="button" data-now-export>导出 JSON</button><span class="plus-sub" id="plusNowHint">' + (saved.updatedAt ? '上次更新：' + new Date(saved.updatedAt).toLocaleString('zh-CN') : '还没有保存过') + '</span></div>', 'plus-now'), grid, '');
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-now-save]')) {
        const text = ($('plusNowText') ? $('plusNowText').value : '').trim();
        write(KEY.now, { text: text, updatedAt: Date.now() });
        const hint = $('plusNowHint');
        if (hint) hint.textContent = '上次更新：' + new Date().toLocaleString('zh-CN');
        toast(text ? 'Now 已保存' : '已清空 Now');
      }
      if (e.target.closest('[data-now-copy]')) {
        const text = ($('plusNowText') ? $('plusNowText').value : '').trim();
        if (!text) { toast('先写一句 Now', 'error'); return; }
        copy(text).then(ok => toast(ok ? 'Now 已复制' : '复制失败', ok ? 'ok' : 'error'));
      }
      if (e.target.closest('[data-now-export]')) {
        const text = ($('plusNowText') ? $('plusNowText').value : '').trim();
        if (!text) { toast('先写一句 Now，再导出。', 'error'); return; }
        const data = { v: 1, text: text, updatedAt: Date.now() };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'nexus-now-' + dayKey() + '.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        toast('Now 已导出', 'ok');
      }
    });
  }

  // ---------------- 情报：静音 / 关注 / 已读 / 稍后读（C12/C13） ----------------
  function words(key) {
    const v = S.get(key, '');
    return String(v || '').split(/[,，\s]+/).map(x => x.trim()).filter(Boolean);
  }
  function intelSets() {
    return {
      read: read(KEY.read, []),
      later: read(KEY.later, []),
      mute: words(KEY.mute),
      follow: words(KEY.follow)
    };
  }
  function initIntelTools() {
    const list = $('newsList');
    if (!list) return;
    const panel = qs('.news-panel');
    if (panel) {
      const tools = document.createElement('div');
      tools.className = 'plus-intel-tools';
      tools.innerHTML = '<div class="plus-row"><input class="plus-input" id="plusMute" aria-label="静音关键词" placeholder="静音关键词，逗号分隔" data-s="f1min150" value="' + esc(words(KEY.mute).join(', ')) + '"><button class="btn ghost sm" type="button" data-intel-save="mute">保存静音</button></div>' +
        '<div class="plus-row" data-s="mt7"><input class="plus-input" id="plusFollow" aria-label="关注关键词" placeholder="关注关键词，逗号分隔" data-s="f1min150" value="' + esc(words(KEY.follow).join(', ')) + '"><button class="btn ghost sm" type="button" data-intel-save="follow">保存关注</button></div>' +
        '<div class="plus-row" data-s="mt7"><span class="plus-sub" id="plusIntelCount">已读 / 稍后读会显示在下方。</span><button class="btn ghost sm" type="button" data-intel-clear>清空筛选</button></div>';
      panel.insertBefore(tools, panel.querySelector('.news-meta') || panel.lastElementChild);
      tools.addEventListener('click', function (e) {
        const save = e.target.closest('[data-intel-save]');
        if (save) {
          W.write(save.dataset.intelSave === 'mute' ? KEY.mute : KEY.follow, (save.dataset.intelSave === 'mute' ? $('plusMute') : $('plusFollow')).value);
          applyIntelFilter();
          toast('关键词已保存在本机');
        }
        if (e.target.closest('[data-intel-clear]')) {
          W.write(KEY.mute, '');
          W.write(KEY.follow, '');
          if ($('plusMute')) $('plusMute').value = '';
          if ($('plusFollow')) $('plusFollow').value = '';
          applyIntelFilter();
          toast('已清空静音与关注关键词');
        }
      });
    }
    function applyIntelFilter() {
      const state = intelSets();
      qsa('#newsList .feed-item').forEach(function (li) {
        const title = String(li.dataset.title || li.textContent || '');
        const muted = state.mute.some(k => title.indexOf(k) !== -1);
        const followed = state.follow.some(k => title.indexOf(k) !== -1);
        li.hidden = muted;
        li.classList.toggle('is-follow', followed);
        li.classList.toggle('is-read', state.read.some(x => x.id === li.dataset.id));
        if (!li.querySelector('.plus-later-btn')) {
          const b = document.createElement('button');
          b.className = 'btn ghost sm plus-later-btn';
          b.type = 'button';
          b.textContent = state.later.some(x => x.id === li.dataset.id) ? '已稍后读' : '稍后读';
          b.dataset.laterId = li.dataset.id || '';
          b.dataset.laterTitle = title;
          b.dataset.laterUrl = li.dataset.url || '';
          b.dataset.laterTrack = li.dataset.track || '';
          li.appendChild(b);
        }
      });
      const count = $('plusIntelCount');
      if (count) {
        const st = intelSets();
        count.textContent = '已读 ' + st.read.length + ' 条 · 稍后读 ' + st.later.length + ' 条 · 静音 ' + st.mute.length + ' 词 · 关注 ' + st.follow.length + ' 词';
      }
      renderLater();
    }
    function renderLater() {
      const box = $('plusLaterList');
      if (!box) return;
      const st = intelSets();
      box.innerHTML = st.later.length ? st.later.slice(0, 20).map(item =>
        '<div class="plus-item"><b>' + esc(item.title) + '</b><small>' + esc(item.track || '热榜') + '</small><div class="plus-item-actions">' +
        '<button class="btn ghost sm" type="button" data-later-open="' + esc(item.url) + '">打开原文 ↗</button>' +
        '<button class="btn ghost sm" type="button" data-later-remove="' + esc(item.id) + '">移除</button></div></div>'
      ).join('') : '<div class="plus-empty">还没有稍后读。点热榜条目旁的「稍后读」就会收进这里。</div>';
    }
    const anchor = qs('.news-layout');
    if (anchor && anchor.parentNode) {
      const el = mount(card('稍后读', 'INTEL / LATER', '<p class="plus-sub">先收起来，等有空再读。只保存标题和原文链接，不保存正文。</p><div class="plus-list plus-later-list" id="plusLaterList"></div>', 'plus-later'), anchor.parentNode, '');
      el.id = 'plusLaterCard';
      el.addEventListener('click', function (e) {
        const rm = e.target.closest('[data-later-remove]');
        if (rm) {
          const st = intelSets();
          st.later = st.later.filter(x => x.id !== rm.dataset.laterRemove);
          write(KEY.later, st.later);
          applyIntelFilter();
          toast('已从稍后读移除');
        }
        const open = e.target.closest('[data-later-open]');
        if (open && open.dataset.laterOpen) N.openExternal(open.dataset.laterOpen, '原文');
      });
    }
    document.addEventListener('click', function (e) {
      const btn = e.target.closest('.plus-later-btn');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const st = intelSets();
      const id = btn.dataset.laterId;
      if (!id) return;
      if (st.later.some(x => x.id === id)) st.later = st.later.filter(x => x.id !== id);
      else st.later.unshift({ id: id, title: btn.dataset.laterTitle || '', url: btn.dataset.laterUrl || '', track: btn.dataset.laterTrack || '', at: Date.now() });
      st.later = st.later.slice(0, 60);
      write(KEY.later, st.later);
      applyIntelFilter();
      toast(st.later.some(x => x.id === id) ? '已加入稍后读' : '已取消稍后读');
    });
    document.addEventListener('nexus:intel:read', function (e) {
      if (!e.detail || !e.detail.id) return;
      const st = intelSets();
      if (!st.read.some(x => x.id === e.detail.id)) {
        st.read.unshift({ id: e.detail.id, title: e.detail.title || '', at: Date.now() });
        st.read = st.read.slice(0, 200);
        write(KEY.read, st.read);
      }
      applyIntelFilter();
    });
    const observer = new MutationObserver(function () { applyIntelFilter(); });
    observer.observe(list, { childList: true });
    setTimeout(applyIntelFilter, 200);
    storeOn('nexus.v8.intel.later', applyIntelFilter);
  }

  // ---------------- 热榜历史 / 趋势（C14） ----------------
  function recordHot(hot) {
    if (!hot || !hot.data) return;
    const history = read(KEY.hotHistory, []);
    const today = dayKey();
    const entry = { date: today, at: Date.now(), source: hot.source || 'unknown', tracks: {} };
    ['weibo', 'zhihu', 'bili'].forEach(function (tab) {
      const list = hot.data[tab];
      if (Array.isArray(list)) entry.tracks[tab] = list.slice(0, 8).map(x => ({ title: String(x.title || '').slice(0, 120), hot: x.hot || '' }));
    });
    const next = history.filter(x => x.date !== today).concat([entry]).sort((a, b) => String(a.date).localeCompare(String(b.date))).slice(-30);
    write(KEY.hotHistory, next);
    renderHotHistory();
  }
  function initHotHistory() {
    const anchor = qs('.news-layout');
    if (!anchor || !anchor.parentNode) return;
    const el = mount(card('热榜历史 / 趋势', 'HOT / HISTORY', '<p class="plus-sub">每天保留一份前 8 条标题，最多 30 天；只做本地前后对比，不做预测。</p><div id="plusHotHistory"></div>', 'plus-hot'), anchor.parentNode, '');
    renderHotHistory();
  }
  function renderHotHistory() {
    const box = $('plusHotHistory');
    if (!box) return;
    const history = read(KEY.hotHistory, []);
    if (!history.length) {
      box.innerHTML = '<div class="plus-empty">还没有历史快照。同步一次热榜后，这里会开始记录。</div>';
      return;
    }
    const latest = history[history.length - 1];
    const prev = history.length > 1 ? history[history.length - 2] : null;
    const nowList = (latest.tracks && latest.tracks.weibo) || [];
    const oldTitles = prev && prev.tracks && prev.tracks.weibo ? prev.tracks.weibo.map(x => x.title) : [];
    const trend = oldTitles.length ? nowList.slice(0, 6).map(function (x) {
      const oldIndex = oldTitles.indexOf(x.title);
      return oldIndex === -1 ? '<span class="plus-badge on">新上榜</span>' : '<span class="plus-badge">上次第 ' + (oldIndex + 1) + '</span>';
    }).join(' ') : '<span class="plus-sub">再积累一天就能对比。</span>';
    box.innerHTML = '<div class="plus-grid">' +
      '<div class="plus-stat"><span>快照天数</span><b>' + history.length + ' / 30</b></div>' +
      '<div class="plus-stat"><span>最近快照</span><b>' + esc(latest.date) + '</b></div>' +
      '<div class="plus-stat"><span>对比</span><b>' + (prev ? '有' : '待积累') + '</b></div></div>' +
      '<div class="plus-list">' + (nowList.length ? nowList.slice(0, 6).map((x, i) => '<div class="plus-item"><b>' + (i + 1) + '. ' + esc(x.title) + '</b><small>' + esc(x.hot || '') + '</small></div>').join('') : '<div class="plus-empty">这次没有微博条目。</div>') + '</div>' +
      '<p class="plus-sub" data-s="mt8">趋势标记：' + trend + '</p>';
  }

  // ---------------- 站点可用性探测（C34：跨域受限，只测本机请求，不冒充站点状态） ----------------
  function initReachProbe() {
    if ((document.body.getAttribute('data-page') || '') !== 'resources') return;
    const main = qs('main');
    if (!main || document.getElementById('plusReachCard')) return;
    const el = mount(card('链接可达性 · 本机探测', 'REACH / LOCAL', '<p class="plus-sub">浏览器跨域请求拿不到 HTTP 状态码；这里只测“本机能否把请求发出去”和耗时，不能判断站点是否真的正常。结果只写本机。</p>' +
      '<div class="plus-row"><input class="plus-input" id="plusReachUrl" aria-label="要探测的网址" placeholder="https://example.com" data-s="f1"><button class="btn soft sm" type="button" data-reach-run>测本机请求</button></div>' +
      '<div class="plus-list" id="plusReachOut"><div class="plus-empty">输入一个链接，测本机请求耗时。</div></div>', 'plus-reach'), main, '');
    el.id = 'plusReachCard';
    const KEY_REACH = 'nexus.v8.reach.probe';
    function paint() {
      const out = $('plusReachOut');
      const list = read(KEY_REACH, []);
      if (!out) return;
      out.innerHTML = list.length ? list.slice(0, 5).map(x => '<div class="plus-item"><b>' + esc(x.url) + '</b><small>' + esc(x.label + ' · ' + x.ms + 'ms · ' + x.at) + '</small></div>').join('') : '<div class="plus-empty">还没有探测记录。</div>';
    }
    async function run() {
      const input = $('plusReachUrl');
      let u;
      try { u = new URL(input.value.trim()); } catch (e) { toast('请输入完整的 http(s) 地址', 'error'); return; }
      if (!/^http/.test(u.protocol)) { toast('只接受 http(s) 地址', 'error'); return; }
      const out = $('plusReachOut');
      if (out) out.innerHTML = '<div class="plus-empty">正在发出请求…</div>';
      const started = performance.now();
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(function () { controller.abort(); }, 10000) : 0;
      try {
        await fetch(u.href, { mode: 'no-cors', cache: 'no-store', signal: controller ? controller.signal : undefined });
        const ms = Math.round(performance.now() - started);
        const list = read(KEY_REACH, []);
        list.unshift({ url: u.href, ms: ms, label: '请求已发出（跨域不暴露状态）', at: dayKey() + ' ' + new Date().toTimeString().slice(0, 5) });
        write(KEY_REACH, list.slice(0, 10));
        paint();
        toast('本机请求已发出，耗时 ' + ms + 'ms；不能据此判断站点正常', 'ok', 3600);
      } catch (e) {
        const ms = Math.round(performance.now() - started);
        const list = read(KEY_REACH, []);
        list.unshift({ url: u.href, ms: ms, label: '请求失败（可能 DNS / 网络 / CORS）', at: dayKey() + ' ' + new Date().toTimeString().slice(0, 5) });
        write(KEY_REACH, list.slice(0, 10));
        paint();
        toast('请求失败，耗时 ' + ms + 'ms；跨域状态未知', 'error', 3600);
      } finally { if (timer) clearTimeout(timer); }
    }
    el.addEventListener('click', function (e) { if (e.target.closest('[data-reach-run]')) run(); });
    paint();
  }

  // ---------------- 多源 RSS（C15：受 CORS 限制，代理失败时保留源并支持粘贴） ----------------
  function initRssReader() {
    if ((document.body.getAttribute('data-page') || '') !== 'news') return;
    const main = qs('main');
    if (!main || document.getElementById('plusRssCard')) return;
    const SOURCES = 'nexus.v8.rss.sources';
    const PROXY = 'https://api.allorigins.win/get?url=';
    const el = mount(card('RSS 订阅 · 自选源', 'RSS / LOCAL', '<p class="plus-sub">纯静态站直接抓第三方 RSS 常被 CORS 拦截；这里优先走只读公共代理，代理失败就保留地址，也可以手动粘贴 RSS/Atom XML。源与条目只写本机。</p>' +
      '<div class="plus-row"><input class="plus-input" id="plusRssUrl" aria-label="RSS 地址" placeholder="https://example.com/feed.xml" data-s="f1"><button class="btn soft sm" type="button" data-rss-add>添加并抓取</button></div>' +
      '<div class="plus-list" id="plusRssSources"></div>' +
      '<div class="plus-row" data-s="mt10"><textarea class="plus-input" id="plusRssPaste" aria-label="粘贴 RSS 或 Atom XML" rows="3" placeholder="代理不可用时，把 RSS / Atom XML 粘贴到这里" data-s="f1"></textarea><button class="btn ghost sm" type="button" data-rss-parse>解析粘贴内容</button></div>' +
      '<div class="plus-list" id="plusRssOut"><div class="plus-empty">还没有订阅源。添加一个 feed 地址，或粘贴 XML。</div></div>', 'plus-rss'), main, '');
    el.id = 'plusRssCard';
    function sources() { const v = read(SOURCES, []); return Array.isArray(v) ? v.slice(0, 6) : []; }
    function paintSources() {
      const box = $('plusRssSources');
      if (!box) return;
      const list = sources();
      box.innerHTML = list.length ? list.map((s, i) => '<div class="plus-item"><b>' + esc(s.title || s.url) + '</b><small>' + esc(s.url) + '</small><div class="plus-item-actions"><button class="plus-mini-btn" type="button" data-rss-refresh="' + i + '">刷新</button><button class="plus-mini-btn" type="button" data-rss-remove="' + i + '">移除</button></div></div>').join('') : '<div class="plus-empty">还没有订阅源。</div>';
    }
    function parse(xml, label) {
      const doc = new DOMParser().parseFromString(xml, 'text/xml');
      if (doc.querySelector('parsererror')) throw new Error('XML 解析失败');
      const items = Array.from(doc.querySelectorAll('item, entry')).slice(0, 8);
      return items.map(function (it) {
        const title = (it.querySelector('title') || {}).textContent || '无标题';
        const linkEl = it.querySelector('link');
        const link = linkEl ? (linkEl.getAttribute('href') || linkEl.textContent || '') : '';
        const date = (it.querySelector('pubDate, updated, published') || {}).textContent || '';
        return { title: title.trim(), link: link.trim(), date: date.trim(), source: label };
      });
    }
    function paintItems(items, label) {
      const out = $('plusRssOut');
      if (!out) return;
      out.innerHTML = items.length ? '<p class="plus-sub">来自 ' + esc(label) + ' · ' + items.length + ' 条</p><div class="plus-list">' + items.map(x =>
        '<div class="plus-item"><b>' + esc(x.title) + '</b><small>' + esc(x.date || x.source) + '</small>' + (x.link ? '<div class="plus-item-actions"><a class="text-link" href="' + esc(x.link) + '" target="_blank" rel="noopener noreferrer">打开原文 ↗</a></div>' : '') + '</div>'
      ).join('') + '</div>' : '<div class="plus-empty">这个源没有解析出条目。</div>';
    }
    async function fetchSource(url) {
      const out = $('plusRssOut');
      if (out) out.innerHTML = '<div class="plus-empty">正在通过公共代理抓取…</div>';
      // 公共代理不回包时，过去会一直停在“正在抓取”，用户既没有反馈也没有退路。
      const controller = new AbortController();
      const timer = setTimeout(function () { controller.abort(); }, 8000);
      try {
        const res = await fetch(PROXY + encodeURIComponent(url), { cache: 'no-store', signal: controller.signal });
        if (!res.ok) throw new Error('代理 HTTP ' + res.status);
        const data = await res.json();
        if (!data || !data.contents) throw new Error('代理没有返回内容');
        return String(data.contents);
      } catch (e) {
        if (e && e.name === 'AbortError') throw new Error('代理 8 秒没有响应（可能被限流或不可达）');
        throw e;
      } finally {
        clearTimeout(timer);
      }
    }
    async function load(url, label) {
      try {
        const xml = await fetchSource(url);
        paintItems(parse(xml, label), label);
      } catch (e) {
        const out = $('plusRssOut');
        if (out) out.innerHTML = '<div class="plus-empty">抓取失败：' + esc(e.message || '跨域或代理不可用') + '。地址已保留；可稍后重试，或把 XML 粘贴到下面手动解析。</div>';
      }
    }
    function add() {
      const input = $('plusRssUrl');
      if (!input) return;
      let u;
      try { u = new URL(input.value.trim()); } catch (e) { toast('请输入完整的 http(s) RSS 地址', 'error'); return; }
      if (!/^http/.test(u.protocol)) { toast('只接受 http(s) 地址', 'error'); return; }
      const list = sources();
      if (list.some(s => s.url === u.href)) { toast('这个源已经在列表里'); return; }
      list.unshift({ url: u.href, title: u.hostname, at: Date.now() });
      write(SOURCES, list.slice(0, 6));
      input.value = '';
      paintSources();
      load(u.href, u.hostname);
    }
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-rss-add]')) { add(); return; }
      if (e.target.closest('[data-rss-parse]')) {
        const p = $('plusRssPaste');
        if (!p || !p.value.trim()) { toast('先粘贴 RSS / Atom XML', 'error'); return; }
        try { paintItems(parse(p.value, '手动粘贴'), '手动粘贴'); toast('已解析粘贴内容'); }
        catch (err) { toast('解析失败：' + err.message, 'error'); }
        return;
      }
      const refresh = e.target.closest('[data-rss-refresh]');
      if (refresh) { const s = sources()[Number(refresh.dataset.rssRefresh)]; if (s) load(s.url, s.title); return; }
      const remove = e.target.closest('[data-rss-remove]');
      if (remove) {
        const list = sources(); list.splice(Number(remove.dataset.rssRemove), 1); write(SOURCES, list); paintSources(); toast('已移除订阅源');
      }
    });
    paintSources();
  }

  // ---------------- 资源：场景筛选 / 决策信息 / 失效报告（C16/C17/C18） ----------------
  function initResourceTools() {
    const grid = $('vaultGrid');
    if (!grid) return;
    const toolbar = $('vaultToolbar');
    if (toolbar) {
      const chips = document.createElement('div');
      chips.className = 'plus-scene-chips';
      chips.id = 'plusSceneChips';
      ['全部', '学习', '研究', '找工具', '做设计', '阅读', '查资料'].forEach(function (label, i) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.dataset.scene = i === 0 ? 'all' : label;
        if (i === 0) b.classList.add('on');
        chips.appendChild(b);
      });
      toolbar.appendChild(chips);
      toolbar.addEventListener('click', function (e) {
        const b = e.target.closest('[data-scene]');
        if (!b) return;
        qsa('#plusSceneChips button').forEach(x => x.classList.toggle('on', x === b));
        applyScene(b.dataset.scene);
      });
    }
    let currentScene = 'all';
    function applyScene(scene) {
      currentScene = scene || 'all';
      if (window.NexusResources && window.NexusResources.setScene) {
        window.NexusResources.setScene(currentScene);
        return;
      }
      qsa('#vaultGrid .vault-card').forEach(function (card) {
        const s = card.getAttribute('data-scene') || '查资料';
        card.hidden = currentScene !== 'all' && s !== currentScene;
      });
    }
    // 失效报告
    if (!document.getElementById('plusDeadCard')) {
      const anchor = qs('#vaultGrid') && qs('#vaultGrid').parentNode;
      if (anchor) {
        const el = mount(card('失效报告汇总', 'DEAD / LOCAL', '<p class="plus-sub">你在资源详情里标记「失效」后，会汇总在这里。只写本机，不自动上报。</p>' +
          '<div id="plusDeadBody"></div><div class="plus-actions"><button class="btn ghost sm" type="button" data-dead-copy>复制报告</button><button class="btn ghost sm" type="button" data-dead-export>导出 JSON</button></div>', 'plus-dead'), anchor, '');
        el.id = 'plusDeadCard';
        function paintDead() {
          const set = read('nexus.v8.vault.dead', []);
          const body = $('plusDeadBody');
          if (!body) return;
          if (!set.length) {
            body.innerHTML = '<div class="plus-empty">还没有失效标记。打开资源详情，点「报告失效」即可记下。</div>';
            return;
          }
          const groups = {};
          set.forEach(function (id) {
            const r = (window.NEXUS_RESOURCES || []).find(x => x.id === id);
            let host = '未收录来源';
            try { host = new URL(r && r.url || '').hostname.replace(/^www\./, '') || host; } catch (e) {}
            (groups[host] = groups[host] || []).push({ id: id, title: r ? r.title : id, category: r ? r.category : '' });
          });
          body.innerHTML = '<p class="plus-sub">共 <b>' + set.length + '</b> 条，涉及 <b>' + Object.keys(groups).length + '</b> 个来源。</p><div class="plus-list">' +
            Object.keys(groups).sort().map(function (host) {
              return '<div class="plus-item"><b>' + esc(host) + ' · ' + groups[host].length + ' 条</b><small>' +
                groups[host].map(x => esc(x.title)).join(' / ') + '</small></div>';
            }).join('') + '</div>';
        }
      paintDead();
      el.addEventListener('click', function (e) {
        const set = read('nexus.v8.vault.dead', []);
        if (e.target.closest('[data-dead-copy]')) {
          const text = set.map(id => {
            const r = (window.NEXUS_RESOURCES || []).find(x => x.id === id);
            return (r ? r.title : id) + (r ? ' · ' + r.url : '');
          }).join('\n') || '暂无失效资源';
          copy(text).then(ok => toast(ok ? '失效报告已复制' : '复制失败', ok ? 'ok' : 'error'));
        }
        if (e.target.closest('[data-dead-export]')) {
          const data = { generatedAt: new Date().toISOString(), items: set.map(id => {
            const r = (window.NEXUS_RESOURCES || []).find(x => x.id === id) || { id: id };
            return { id: id, title: r.title || '', url: r.url || '', category: r.category || '' };
          }) };
          const byHost = {};
          data.items.forEach(function (item) {
            let host = '未收录来源';
            try { host = new URL(item.url || '').hostname.replace(/^www\./, '') || host; } catch (e) {}
            (byHost[host] = byHost[host] || []).push(item.id);
          });
          data.byHost = byHost;
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'nexus-dead-resources-' + dayKey() + '.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        }
      });
      storeOn('nexus.v8.vault.dead', paintDead);
      }
    }
  }

  // ---------------- 静室：环境音混音 / 专注计时（C27/C28） ----------------
  function initMixer() {
    const main = qs('main');
    if (!main) return;
    const saved = read('nexus.v8.mixer', { rain: 0.55, cafe: 0.35, pulse: 0.25 });
    const el = mount(card('环境音混音 · 3 轨', 'AMBIENT / 3 TRACKS', '<p class="plus-sub">雨声、咖啡馆底噪、低频脉冲三条本地合成音轨，可独立调音量；播放/暂停带 1.2 秒淡入淡出。不需要外部音频文件。</p>' +
      '<div class="plus-mixer-track"><div><b>雨声</b><small class="plus-sub">白噪声 + 低通</small></div><input type="range" min="0" max="1" step="0.01" aria-label="雨声音量" data-mix="rain" value="' + saved.rain + '"></div>' +
      '<div class="plus-mixer-track"><div><b>咖啡馆</b><small class="plus-sub">棕噪声 + 低频起伏</small></div><input type="range" min="0" max="1" step="0.01" aria-label="咖啡馆音量" data-mix="cafe" value="' + saved.cafe + '"></div>' +
      '<div class="plus-mixer-track"><div><b>低频脉冲</b><small class="plus-sub">缓慢呼吸感</small></div><input type="range" min="0" max="1" step="0.01" aria-label="低频脉冲音量" data-mix="pulse" value="' + saved.pulse + '"></div>' +
      '<div class="plus-actions"><button class="btn soft sm" type="button" data-mix-toggle>播放混音</button><span class="plus-sub" id="plusMixHint">未播放；首次点击才会创建音频。</span></div>', 'plus-mixer'), main, '');
    let ctx = null, master = null, nodes = {}, playing = false, fadeTimer = 0;
    function ensure() {
      if (ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      function noise(level, type) {
        const len = ctx.sampleRate * 3;
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          last = (last + 0.02 * white) / 1.02;
          data[i] = (type === 'brown' ? last * 3.5 : white) * level;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        return src;
      }
      const rainSrc = noise(0.35, 'white');
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'lowpass';
      rainFilter.frequency.value = 2400;
      const rainGain = ctx.createGain();
      rainSrc.connect(rainFilter).connect(rainGain).connect(master);
      rainSrc.start();
      const cafeSrc = noise(0.18, 'brown');
      const cafeFilter = ctx.createBiquadFilter();
      cafeFilter.type = 'lowpass';
      cafeFilter.frequency.value = 700;
      const cafeGain = ctx.createGain();
      cafeSrc.connect(cafeFilter).connect(cafeGain).connect(master);
      cafeSrc.start();
      const pulseOsc = ctx.createOscillator();
      pulseOsc.type = 'sine';
      pulseOsc.frequency.value = 0.13;
      const pulseGain = ctx.createGain();
      pulseGain.gain.value = 0.12;
      pulseOsc.connect(pulseGain).connect(master);
      pulseOsc.start();
      nodes = { rain: rainGain, cafe: cafeGain, pulse: pulseGain };
      setVolumes();
    }
    function setVolumes() {
      const v = read('nexus.v8.mixer', saved);
      if (nodes.rain) nodes.rain.gain.value = Number(v.rain || 0);
      if (nodes.cafe) nodes.cafe.gain.value = Number(v.cafe || 0) * 0.7;
      if (nodes.pulse) nodes.pulse.gain.value = Number(v.pulse || 0) * 0.25;
    }
    function fade(to) {
      if (!ctx || !master) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(to, ctx.currentTime + 1.2);
    }
    el.addEventListener('click', function (e) {
      if (!e.target.closest('[data-mix-toggle]')) return;
      ensure();
      if (!ctx) { toast('当前浏览器不支持 WebAudio', 'error'); return; }
      if (ctx.state === 'suspended') ctx.resume();
      playing = !playing;
      fade(playing ? 1 : 0);
      e.target.closest('[data-mix-toggle]').textContent = playing ? '暂停混音' : '播放混音';
      const hint = $('plusMixHint');
      if (hint) hint.textContent = playing ? '正在播放 · 三轨独立音量' : '已暂停 · 设置仍保留';
    });
    el.addEventListener('input', function (e) {
      const r = e.target.closest('[data-mix]');
      if (!r) return;
      const v = read('nexus.v8.mixer', saved);
      v[r.dataset.mix] = Number(r.value);
      write('nexus.v8.mixer', v);
      setVolumes();
    });
  }

  function initFocus() {
    const main = qs('main');
    if (!main) return;
    const el = mount(card('专注计时 · 25 / 50', 'FOCUS / TIMER', '<p class="plus-sub">25 分钟或 50 分钟专注，结束自动记一次。计时只在前台运行；离开页面不会伪造记录。</p>' +
      '<div class="plus-timer-modes"><button type="button" data-focus-mode="25" class="on">25 分钟</button><button type="button" data-focus-mode="50">50 分钟</button></div>' +
      '<div class="plus-timer" id="plusTimer">25:00 <small>READY</small></div><div class="plus-timer-ring"><i id="plusTimerBar"></i></div>' +
      '<div class="plus-actions"><button class="btn sm" type="button" data-focus-start>开始专注</button><button class="btn ghost sm" type="button" data-focus-reset>重置</button><span class="plus-sub" id="plusFocusHint">今天还没有完成记录。</span></div>' +
      '<div class="plus-list" id="plusFocusList"></div>', 'plus-focus'), main, '');
    el.id = 'plusFocusCard';    let mode = 25, left = 25 * 60, timer = 0, running = false, startedAt = 0, endAt = 0;
    const baseTitle = document.title;
    function records() { return read(KEY.focus, []); }
    function paintRecords() {
      const box = $('plusFocusList');
      const list = records();
      const today = list.filter(x => x.date === dayKey());
      const hint = $('plusFocusHint');
      if (hint) hint.textContent = today.length ? '今天完成 ' + today.reduce((s, x) => s + (x.minutes || 0), 0) + ' 分钟 · 共 ' + list.length + ' 次记录' : '今天还没有完成记录。';
      if (!box) return;
      box.innerHTML = list.length ? list.slice(0, 8).map(x => '<div class="plus-item"><b>' + esc(x.minutes + ' 分钟 · ' + x.mode) + '</b><small>' + esc(new Date(x.at).toLocaleString('zh-CN')) + '</small></div>').join('') : '<div class="plus-empty">完成一次 25/50 分钟专注后，这里会出现记录。</div>';
    }
    function clock(seconds) {
      const m = Math.floor(seconds / 60), s = seconds % 60;
      return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    }
    function paint() {
      const t = $('plusTimer');
      if (t) t.innerHTML = clock(left) + ' <small>' + (running ? 'FOCUS' : 'READY') + '</small>';
      const bar = $('plusTimerBar');
      if (bar) bar.style.width = ((1 - left / (mode * 60)) * 100) + '%';
    }
    function setTitle() {
      if (running) document.title = clock(left) + ' · 专注中 · NEXUS';
      else document.title = baseTitle;
    }
    function finish() {
      clearInterval(timer); timer = 0; running = false; left = 0;
      const list = records();
      list.unshift({ date: dayKey(), mode: mode + ' 分钟', minutes: mode, at: Date.now(), startedAt: startedAt });
      write(KEY.focus, list.slice(0, 60));
      paint(); setTitle();
      el.querySelector('[data-focus-start]').textContent = '再来一次';
      if (N.bus) N.bus.emit('focus:done', { minutes: mode });
      if (N.settleExp) N.settleExp('完成专注', 5, { key: 'focus:' + dayKey() + ':' + mode, dailyLimit: 2, silent: true });
      toast('专注完成：' + mode + ' 分钟，已记入本机');
      if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
        try { new Notification('NEXUS · 专注完成', { body: mode + ' 分钟已完成，记一次就够。', tag: 'nexus-focus' }); } catch (e) {}
      }
      paintRecords();
    }
    function tick() {
      if (!running) return;
      left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      if (left <= 0) { finish(); return; }
      paint(); setTitle();
    }
    function start() {
      if (running) {
        clearInterval(timer); timer = 0; running = false;
        left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
        el.querySelector('[data-focus-start]').textContent = '继续专注';
        paint(); setTitle();
        return;
      }
      running = true; startedAt = Date.now(); endAt = startedAt + left * 1000;
      el.querySelector('[data-focus-start]').textContent = '暂停';
      timer = setInterval(tick, 250);
      paint(); setTitle();
    }
    el.addEventListener('click', function (e) {
      const m = e.target.closest('[data-focus-mode]');
      if (m) {
        if (running) return;
        mode = Number(m.dataset.focusMode) || 25;
        left = mode * 60;
        qsa('[data-focus-mode]', el).forEach(x => x.classList.toggle('on', x === m));
        paint(); setTitle();
      }
      if (e.target.closest('[data-focus-start]')) start();
      if (e.target.closest('[data-focus-reset]')) {
        clearInterval(timer); timer = 0; running = false; left = mode * 60;
        el.querySelector('[data-focus-start]').textContent = '开始专注';
        paint(); setTitle();
      }
    });
    paint(); paintRecords();
  }

  // ---------------- AI 本地便签问答（C30） ----------------
  function initLocalMemoQA() {
    const panel = qs('.ai-prompts');
    if (!panel) return;
    const el = document.createElement('div');
    el.className = 'plus-card';
    el.style.marginTop = '14px';
    el.innerHTML = '<div class="plus-head"><div><span class="card-kicker">LOCAL / MEMO QA</span><h3>本地便签问答</h3></div></div>' +
      '<p class="plus-sub">只在你的便签里检索，不联网、不调用模型。适合先找回自己写过的东西，再把上下文贴给 AI。</p>' +
      '<div class="plus-row"><input class="plus-input" id="plusMemoQ" aria-label="向便签提问" placeholder="问：我上次记了什么关于…" data-s="f1"><button class="btn ghost sm" type="button" data-memo-q>检索</button></div>' +
      '<div class="plus-qa-results" id="plusMemoQResults"><div class="plus-empty">输入关键词，先从本机便签里找。</div></div>' +
      '<div class="plus-actions"><button class="btn soft sm" type="button" data-memo-use-selected>把勾选的贴进提问框</button><span class="plus-sub">最多 3 条，只在本机拼上下文</span></div>';
    panel.appendChild(el);
    function search() {
      const q = String($('plusMemoQ') ? $('plusMemoQ').value : '').trim().toLowerCase();
      const out = $('plusMemoQResults');
      if (!out) return;
      if (!q) { out.innerHTML = '<div class="plus-empty">输入关键词，先从本机便签里找。</div>'; return; }
      const list = (N.memoList ? N.memoList() : []).filter(function (m) {
        return (String(m.text || '') + ' ' + (m.tags || []).join(' ')).toLowerCase().indexOf(q) !== -1;
      }).slice(0, 8);
      if (!list.length) { out.innerHTML = '<div class="plus-empty">没有匹配的便签。换个词，或去个人中枢先记一条。</div>'; return; }
      out.innerHTML = list.map(function (m) {
        return '<div class="plus-qa-hit"><label class="plus-qa-pick"><input type="checkbox" data-memo-check value="' + esc(m.id) + '"><b>' + esc(short(m.text, 120)) + '</b></label><p>' + esc((m.tags || []).join(' · ') || '无标签') + '</p>' +
          '<button class="btn ghost sm" type="button" data-memo-use="' + esc(m.id) + '">只贴这条</button></div>';
      }).join('');
    }
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-memo-q]')) search();
      const selected = e.target.closest('[data-memo-use-selected]');
      if (selected) {
        const ids = qsa('[data-memo-check]:checked', el).map(x => x.value);
        if (!ids.length) { toast('先勾选至少一条便签。', 'error'); return; }
        const memos = (N.memoList ? N.memoList() : []).filter(x => ids.indexOf(x.id) !== -1);
        const chosen = memos.slice(0, 3);
        if (memos.length > 3) toast('最多拼 3 条，已取前 3 条', 'error');
        const text = chosen.map((m, i) => (i + 1) + '. ' + String(m.text || '')).join('\n\n');
        const input = $('aiInput');
        if (input) {
          input.value = '下面是我之前的几条便签，请基于它们回答我的问题：\n"""' + text + '\n"""\n\n我的问题：';
          input.focus();
          toast('已把 ' + chosen.length + ' 条便签贴进提问框');
        }
        return;
      }
      const use = e.target.closest('[data-memo-use]');
      if (use) {
        const m = (N.memoList ? N.memoList() : []).find(x => x.id === use.dataset.memoUse);
        const input = $('aiInput');
        if (m && input) {
          input.value = '下面是我之前的便签，请基于它回答我的问题：\n"""' + m.text + '"""\n\n我的问题：';
          input.focus();
          toast('已把便签贴进提问框');
        }
      }
    });
    const input = $('plusMemoQ');
    if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); search(); } });
  }

  // ---------------- 初始化 ----------------
  // ---------------- A4 · 统一状态 / 进度 / 网络提示 / 焦点 ----------------
  function paintState(el, kind, opts) {
    if (!el) return null;
    const o = opts || {};
    const icon = o.icon || (kind === 'error' ? '!' : kind === 'empty' ? '∅' : '◌');
    const actions = [];
    if (o.action) actions.push('<button class="btn soft sm" type="button" data-nexus-state-action>' + esc(o.action) + '</button>');
    if (o.secondary) actions.push('<button class="btn ghost sm" type="button" data-nexus-state-secondary>' + esc(o.secondary) + '</button>');
    el.classList.add('nexus-state');
    el.classList.toggle('is-error', kind === 'error');
    el.innerHTML = '<span class="nexus-state-icon" aria-hidden="true">' + esc(icon) + '</span>' +
      '<b>' + esc(o.title || (kind === 'error' ? '出了点问题' : '这里还没有内容')) + '</b>' +
      '<span>' + esc(o.body || '') + '</span>' +
      (actions.length ? '<div class="nexus-state-actions">' + actions.join('') + '</div>' : '');
    const first = el.querySelector('[data-nexus-state-action]');
    if (first && typeof o.onAction === 'function') first.addEventListener('click', o.onAction, { once: true });
    const second = el.querySelector('[data-nexus-state-secondary]');
    if (second && typeof o.onSecondary === 'function') second.addEventListener('click', o.onSecondary, { once: true });
    return el;
  }
  function uiSkeleton(el, rows) {
    if (!el) return;
    const count = Math.max(1, Math.min(8, rows || 3));
    el.classList.remove('nexus-state', 'is-error');
    el.innerHTML = '<div aria-label="正在加载" role="status">' + Array.from({ length: count }, function (_, i) {
      return '<div class="skeleton skeleton-line ' + (i % 3 === 0 ? 'w88' : i % 2 ? 'w70' : 'w45') + '"></div>';
    }).join('') + '</div>';
  }
  function uiEmpty(el, opts) { return paintState(el, 'empty', opts); }
  function uiError(el, opts) { return paintState(el, 'error', opts); }
  function uiClear(el) {
    if (!el) return;
    el.classList.remove('nexus-state', 'is-error');
    el.innerHTML = '';
  }
  window.NexusUI = { skeleton: uiSkeleton, empty: uiEmpty, error: uiError, clear: uiClear, state: paintState };

  function initProgress() {
    if (document.getElementById('nexusProgress')) return;
    const bar = document.createElement('div');
    bar.id = 'nexusProgress';
    bar.className = 'nexus-progress';
    bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<i></i>';
    document.body.appendChild(bar);
    const fill = bar.querySelector('i');
    let timer = 0;
    function start() {
      clearTimeout(timer);
      bar.classList.add('is-on');
      fill.style.width = '0%';
      requestAnimationFrame(function () { fill.style.width = '68%'; });
    }
    function finish() {
      clearTimeout(timer);
      fill.style.width = '100%';
      timer = setTimeout(function () {
        bar.classList.remove('is-on');
        setTimeout(function () { fill.style.width = '0%'; }, 180);
      }, 220);
    }
    document.addEventListener('click', function (e) {
      const a = e.target.closest('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname && url.search === location.search && url.hash) return;
      start();
    }, true);
    window.addEventListener('load', finish, { once: true });
    window.addEventListener('pageshow', finish);
  }

  function initNetBadge() {
    if (document.getElementById('nexusNet')) return;
    const pill = document.createElement('div');
    pill.id = 'nexusNet';
    pill.className = 'nexus-net';
    pill.setAttribute('role', 'status');
    pill.setAttribute('aria-live', 'polite');
    pill.innerHTML = '<span aria-hidden="true">◌</span><span>当前离线 · 已缓存页面仍可打开</span>';
    document.body.appendChild(pill);
    let wasOffline = false;
    function paint() {
      const offline = !navigator.onLine;
      pill.classList.toggle('is-on', offline);
      if (offline) wasOffline = true;
      else if (wasOffline) {
        wasOffline = false;
        if (N.toast) N.toast('网络已恢复，外部数据会继续同步', 'ok', 2600);
      }
    }
    window.addEventListener('online', paint);
    window.addEventListener('offline', paint);
    paint();
  }

  function initAccessibility() {
    const main = qs('main');
    if (main) {
      if (!main.id) main.id = 'main';
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    }
    // core.js 的 header 已经带了一个 .skip-link；这里只在缺失时补，避免每页出现两个重复的跳转链接。
    if (document.querySelector('.skip-link')) return;
    if (!document.getElementById('nexusSkip')) {
      const skip = document.createElement('a');
      skip.id = 'nexusSkip';
      skip.className = 'skip-link';
      skip.href = '#' + (main && main.id ? main.id : 'main');
      skip.textContent = '跳到主要内容';
      document.body.insertBefore(skip, document.body.firstChild);
    }
  }

  // ---------------- A5 · 移动端底部 dock / 键盘避让 / 边缘返回 ----------------
  function initMobileDock() {
    if (document.getElementById('nexusDock')) return;
    const isV9 = document.body.classList.contains('v9');
    const page = (document.body.getAttribute('data-page') || '').replace(/^tools-[\s\S]*/, 'tools');
    const links = isV9 ? [
      ['index', '今日', '◒', 'index.html'],
      ['tools', '工具', '⌘', 'tools.html'],
      ['games', '联机', '♟', 'games.html'],
      ['timeline', '内容', '✎', 'timeline.html'],
      ['profile', '我的', '◍', 'profile.html']
    ] : [
      ['index', '首页', '⌂', 'index.html'],
      ['news', '情报', '◉', 'news.html'],
      ['tools', '工具', '⌘', 'tools.html'],
      ['games', '联机', '♟', 'games.html'],
      ['profile', '我的', '◍', 'profile.html']
    ];
    const activePage = page;
    const dock = document.createElement('nav');
    dock.id = 'nexusDock';
    dock.className = 'mobile-dock' + (isV9 ? ' v9-dock' : '');
    dock.setAttribute('aria-label', isV9 ? 'V10 快捷导航' : '移动端快捷导航');
    dock.innerHTML = links.slice(0, 2).map(function (x) {
      return '<a class="dock-item' + (activePage === x[0] ? ' active' : '') + '"' + (activePage === x[0] ? ' aria-current="page"' : '') + ' href="' + P + x[3] + '"><span class="dock-ico" aria-hidden="true">' + x[2] + '</span><span>' + x[1] + '</span></a>';
    }).join('') +
      '<button class="dock-capture" type="button" aria-label="快速捕获"><span class="dock-ico" aria-hidden="true">＋</span><span>捕获</span></button>' +
      links.slice(2).map(function (x) {
        return '<a class="dock-item' + (activePage === x[0] ? ' active' : '') + '"' + (activePage === x[0] ? ' aria-current="page"' : '') + ' href="' + P + x[3] + '"><span class="dock-ico" aria-hidden="true">' + x[2] + '</span><span>' + x[1] + '</span></a>';
      }).join('');
    document.body.appendChild(dock);
    document.body.classList.add('has-dock');
    dock.querySelector('.dock-capture').addEventListener('click', function () {
      if (window.NexusCapture) window.NexusCapture.open();
      else if (N.toast) N.toast('快速捕获暂不可用', 'error');
    });
  }

  function initKeyboardInset() {
    const vv = window.visualViewport;
    if (!vv) return;
    function apply() {
      const keyboard = Math.max(0, window.innerHeight - vv.height);
      document.body.classList.toggle('kb-open', keyboard > 120);
      document.documentElement.style.setProperty('--vvh', Math.round(vv.height) + 'px');
    }
    vv.addEventListener('resize', apply);
    vv.addEventListener('scroll', apply, { passive: true });
    apply();
  }

  function initEdgeSwipeBack() {
    if (window.innerWidth > 760) return;
    let sx = 0, sy = 0, tracking = false;
    document.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1 || window.scrollX > 0) return;
      const t = e.touches[0];
      if (e.target.closest('input,textarea,select,button,[contenteditable]')) return;
      tracking = t.clientX < 24;
      sx = t.clientX; sy = t.clientY;
    }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - sx, dy = Math.abs(t.clientY - sy);
      if (dx > 82 && dy < 46 && history.length > 1) history.back();
    }, { passive: true });
  }

  function initExperience() {
    document.body.classList.add('ui-ready');
    initAccessibility();
    initProgress();
    initNetBadge();
    initMobileDock();
    initKeyboardInset();
    initEdgeSwipeBack();
  }

  function injectCss() {
    if ($('plusCss') || document.querySelector('link[href*="assets/plus.css"]')) return;
    const src = (document.currentScript && document.currentScript.src) || '';
    const ver = (src.match(/[?&]v=([^&]+)/) || [])[1] || '';
    const link = document.createElement('link');
    link.id = 'plusCss';
    link.rel = 'stylesheet';
    link.href = P + 'assets/plus.css' + (ver ? '?v=' + ver : '');
    document.head.appendChild(link);
  }

  // 通用按钮动作：避免 HTML 里写 inline handler，便于以后收紧 CSP。
  function initActionButtons() {
    document.addEventListener('click', function (e) {
      const el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
      if (!el) return;
      const action = el.getAttribute('data-action');
      if (action === 'reload') {
        e.preventDefault();
        location.reload();
      }
    });
  }

  // ARIA tabs 模式要求方向键在 tablist 内移动焦点并激活。
  // 站内的 tab 用了 tabindex=0/-1 的 roving 模式，但没有键盘处理，
  // 键盘用户只能停在当前选中的那一个 tab，无法切到其它。
  function initTablistKeyboard() {
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
      const tab = e.target && e.target.closest ? e.target.closest('[role="tab"]') : null;
      if (!tab) return;
      const list = tab.closest('[role="tablist"]');
      if (!list) return;
      const tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
      const index = tabs.indexOf(tab);
      if (index === -1) return;
      e.preventDefault();
      let next = index;
      if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (e.key === 'Home') next = 0;
      if (e.key === 'End') next = tabs.length - 1;
      if (next === index) return;
      tabs[next].focus();
      tabs[next].click();
    });
  }

  function boot() {
    injectCss();
    initActionButtons();
    initTablistKeyboard();
    initExperience();
    initTheme();
    const page = document.body.getAttribute('data-page') || '';
    if (page === 'index') { initDigest(); applyHomeLayout(); }
    if (page === 'profile') {
      initAchievementProgress();
      initReview(); initRandomWalk(); initHeatmap(); initWrapped(); initNow(); initLayoutSettings();
    }
    if (page === 'news') { initIntelTools(); initHotHistory(); initRssReader(); }
    if (page === 'resources') { initResourceTools(); initReachProbe(); }
    if (page === 'zen') {
      initFocus();
      if (!document.body.classList.contains('v9')) initMixer();
    }
    if (page === 'ai') { initLocalMemoQA(); }
    document.addEventListener('nexus:favorite', function (e) {
      if (!e.detail) return;
      if (e.detail.type === 'resources' && page === 'resources' && !$('plusDeadCard')) setTimeout(initResourceTools, 0);
    });
  }

  window.NexusPlus = {
    recordHot: recordHot,
    layout: layoutState,
    digest: buildDigest,
    wrapped: wrappedData
  };
  if (document.readyState === 'complete') setTimeout(boot, 0);
  else document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }, { once: true });
})();
