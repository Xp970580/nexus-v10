/* ============================================================
   NEXUS V9 · 公共壳层
   统一导航 / 星空背景 / 等级经验 / 全局指令 / 本地存储 / PWA
   ============================================================ */
(function () {
  'use strict';

  const SCRIPT_SRC = (document.currentScript && document.currentScript.src) || location.href;
  const CORE_URL = new URL(SCRIPT_SRC, location.href);
  const ROOT_URL = new URL('../', CORE_URL);
  const IS_TOOL_PAGE = /\/tools\//.test(location.pathname.replace(/\\/g, '/'));
  const PREFIX = IS_TOOL_PAGE ? '../' : './';

  const NAV = [
    { key: 'index', label: '首页', href: 'index.html' },
    { key: 'news', label: '情报', href: 'news.html' },
    { key: 'resources', label: '虫洞', href: 'resources.html' },
    { key: 'tools', label: '工具', href: 'tools.html' },
    { key: 'timeline', label: '内容', href: 'timeline.html' },
    { key: 'ai', label: 'AI 外脑', href: 'ai.html' },
    { key: 'zen', label: '玄学', href: 'zen.html' },
    { key: 'profile', label: '我的', href: 'profile.html' }
  ];

  const V9_NAV = [
    { key: 'index', label: '今日', num: '01', href: 'index.html' },
    { key: 'tools', label: '工具', num: '02', href: 'tools.html' },
    { key: 'games', label: '联机', num: '03', href: 'games.html' },
    { key: 'timeline', label: '内容', num: '04', href: 'timeline.html' },
    { key: 'profile', label: '我的', num: '05', href: 'profile.html' }
  ];

  const LEVELS = [
    { min: 0, title: 'Lv.1 代码搬运工', short: 'LV.1' },
    { min: 40, title: 'Lv.2 键盘游侠', short: 'LV.2' },
    { min: 100, title: 'Lv.3 赛博学徒', short: 'LV.3' },
    { min: 200, title: 'Lv.4 数据炼金术士', short: 'LV.4' },
    { min: 360, title: 'Lv.5 中枢工程师', short: 'LV.5' },
    { min: 600, title: 'Lv.6 赛博之神', short: 'LV.6' },
    { min: 1000, title: 'Lv.7 暗物质工程师', short: 'LV.7' },
    { min: 1500, title: 'Lv.8 奇点居民', short: 'LV.8' }
  ];

  const ACHIEVEMENTS = {
    first: { icon: '⚡', name: '接入中枢', hint: '第一次打开 NEXUS' },
    tools: { icon: '🧰', name: '军火开火', hint: '使用一个本地工具' },
    memo: { icon: '📝', name: '留下痕迹', hint: '保存一条便签' },
    zen: { icon: '🪵', name: '功德初响', hint: '敲一次电子木鱼' },
    ai: { icon: '🤖', name: '唤醒外脑', hint: '与 AI 对话一次' },
    checkin: { icon: '📅', name: '每日上线', hint: '完成一次签到' },
    search: { icon: '🔎', name: '向外探索', hint: '发起一次全网搜索' },
    resource: { icon: '🕳️', name: '穿过虫洞', hint: '打开一个资源入口' },
    fortune: { icon: '🔮', name: '抽到今日签', hint: '在首页或静室抽一次签' },
    radio: { icon: '🎧', name: '赛博电台', hint: '播放一次本地合成音轨' },
    game2048: { icon: '🎮', name: '2048 开局', hint: '在静室合成一个 2048' },
    secure: { icon: '🔐', name: '加密档案', hint: '保存一条加密便签' },
    streak3: { icon: '🔥', name: '连续三天', hint: '连续签到 3 天' },
    streak7: { icon: '🌙', name: '一周在线', hint: '连续签到 7 天' }
  };

  const KEYS = {
    exp: 'nexus.v8.exp',
    achievements: 'nexus.v8.achievements',
    memo: 'nexus.v8.memo',
    memoV2: 'nexus.v8.memo.v2',
    settings: 'nexus.v8.settings',
    fortune: 'nexus.v8.fortune',
    history: 'nexus.ai.chats.v8',
    aiConfig: 'nexus.ai.config.v8',
    weatherCity: 'nexus.v8.weather.city',
    visit: 'nexus.v8.visit.',
    recentTools: 'nexus.v8.recent.tools',
    expDaily: 'nexus.v8.exp.daily',
    expCapNote: 'nexus.v8.exp.capnote',
    expLedger: 'nexus.v8.exp.ledger.',
    favorites: 'nexus.v8.favorites',
    events: 'nexus.v8.events',
    schema: 'nexus.v8.schema',
    searchRecent: 'nexus.v8.search.recent',
    flags: 'nexus.v8.flags',
    errorLog: 'nexus.v8.errorlog'
  };

  const EXP_DAILY_CAP = 60;
  const FAVORITE_TYPES = ['tools', 'resources', 'intel', 'memos'];
  // 收藏没有天然上限：热榜可以一键存几千条，localStorage 与时间线都会被拖垮。
  // 每类封顶 500 条，超出时移除最早的一条并明确告知（不静默丢数据）。
  const MAX_FAVORITES_PER_TYPE = 500;

  function localDayKey(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
  function pad(n) { return String(n).padStart(2, '0'); }

  // localStorage 写满（配额 5MB 左右）时不能让用户以为"保存成功"。
  // 统一提示一次，20 秒内不重复刷屏。
  let quotaNoticeAt = 0;
  function notifyStorageFull() {
    const now = Date.now();
    if (now - quotaNoticeAt < 20000) return;
    quotaNoticeAt = now;
    toast('本地存储已满，这次没有写入成功。可以到「我的内容」导出备份，再清理旧便签或旧对话。', 'error', 6000);
  }

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : v; }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); return true; }
      catch (e) { notifyStorageFull(); return false; }
    },
    remove(key) {
      try { localStorage.removeItem(key); return true; }
      catch (e) { return false; }
    },
    json(key, fallback) {
      try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
      catch (e) { return fallback; }
    },
    setJSON(key, obj) {
      try { localStorage.setItem(key, JSON.stringify(obj)); return true; }
      catch (e) { notifyStorageFull(); return false; }
    }
  };

  let toastTimer = null;

  // ---------- 统一事件总线 ----------
  const NexusBus = (function () {
    const listeners = Object.create(null);
    let depth = 0;
    function on(type, fn) {
      if (typeof fn !== 'function') return function () {};
      const key = String(type || '');
      (listeners[key] || (listeners[key] = [])).push(fn);
      return function off() {
        const list = listeners[key] || [];
        const i = list.indexOf(fn);
        if (i >= 0) list.splice(i, 1);
      };
    }
    function once(type, fn) {
      const off = on(type, function (detail) { off(); fn(detail); });
      return off;
    }
    function emit(type, detail) {
      const key = String(type || '');
      if (!key || depth > 8) return false;
      depth++;
      try {
        const list = (listeners[key] || []).slice();
        for (let i = 0; i < list.length; i++) {
          try { list[i](detail); } catch (e) { console.warn('[NexusBus] subscriber failed:', key, e); }
        }
        try {
          const log = store.json(KEYS.events, []);
          const clean = Array.isArray(log) ? log : [];
          clean.push({ type: key, at: Date.now(), detail: compactDetail(detail) });
          store.setJSON(KEYS.events, clean.slice(-200));
        } catch (e) {}
        try { document.dispatchEvent(new CustomEvent('nexus:' + key, { detail: detail || {} })); } catch (e) {}
        return true;
      } finally { depth--; }
    }
    function compactDetail(detail) {
      if (!detail || typeof detail !== 'object') return {};
      const out = {};
      Object.keys(detail).slice(0, 6).forEach(k => {
        const v = detail[k];
        if (typeof v === 'string') out[k] = v.slice(0, 80);
        else if (typeof v === 'number' || typeof v === 'boolean') out[k] = v;
        else if (v && typeof v === 'object') out[k] = String(v.id || v.title || v.type || '[object]').slice(0, 60);
      });
      return out;
    }
    return { on, once, emit };
  })();

  // ---------- 统一写入口：同步落盘 + 300ms 去抖广播 ----------
  const NexusStore = (function () {
    let pending = Object.create(null);
    let broadcastTimer = 0;
    let quotaWarned = false;
    function keyOf(key) { return String(key || ''); }
    function scheduleBroadcast(key) {
      pending[key] = true;
      if (broadcastTimer) return;
      broadcastTimer = setTimeout(flushBroadcast, 300);
    }
    function flushBroadcast() {
      clearTimeout(broadcastTimer);
      broadcastTimer = 0;
      const keys = Object.keys(pending);
      pending = Object.create(null);
      keys.forEach(key => {
        try { document.dispatchEvent(new CustomEvent('nexus:store', { detail: { key: key } })); } catch (e) {}
      });
    }
    function write(key, value, opts) {
      const k = keyOf(key);
      if (!k) return false;
      const options = opts || {};
      const raw = options.json ? JSON.stringify(value) : String(value == null ? '' : value);
      try {
        localStorage.setItem(k, raw);
      } catch (e) {
        if (!quotaWarned) {
          quotaWarned = true;
          toast('本机存储写入失败，可能是空间不足或隐私模式限制。', 'error', 3600);
        }
        return false;
      }
      if (options.broadcast !== false) scheduleBroadcast(k);
      return true;
    }
    function remove(key, opts) {
      const k = keyOf(key);
      try { localStorage.removeItem(k); } catch (e) { return false; }
      if ((opts || {}).broadcast !== false) scheduleBroadcast(k);
      return true;
    }
    function flush() {
      if (broadcastTimer) flushBroadcast();
    }
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
    window.addEventListener('storage', function (e) {
      if (e && e.key) scheduleBroadcast(e.key);
    });
    return { write, remove, flush };
  })();

  // 经验账本是"每天一个键"（nexus.v8.exp.ledger.YYYY-MM-DD），之前从不清理，
  // 长期使用会一天天堆上百个键、慢慢挤占 3MB 配额。这里只保留最近 60 天。
  const EXP_LEDGER_KEEP_DAYS = 60;
  function pruneExpLedger() {
    const today = localDayKey();
    try {
      if (store.get('nexus.v8.ledger.pruned', '') === today) return 0;
      store.set('nexus.v8.ledger.pruned', today);
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - EXP_LEDGER_KEEP_DAYS);
      const cutoff = localDayKey(cutoffDate);
      const stale = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || key.indexOf(KEYS.expLedger) !== 0) continue;
        const day = key.slice(KEYS.expLedger.length);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
        if (day < cutoff) stale.push(key);
      }
      let removed = 0;
      stale.forEach(function (key) { try { localStorage.removeItem(key); removed++; } catch (e) {} });
      return removed;
    } catch (e) { return 0; }
  }

  function ensureSchema() {
    try {
      if (store.get(KEYS.schema, '') !== '2') store.set(KEYS.schema, '2');
    } catch (e) {}
    pruneExpLedger();
  }

  function flags() {
    const value = store.json(KEYS.flags, {});
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }
  function flagOn(name, fallback) {
    const f = flags();
    return f[name] === undefined ? (fallback !== false) : !!f[name];
  }

  // 提示条改为队列：过去连续两条提示会互相覆盖，后一条（常见是“已保存”）
  // 会把前一条更重要的信息（如“存储已满”）直接顶掉，用户根本读不到。
  const toastQueue = [];
  let toastBusy = false;
  let toastToken = 0;

  function ensureToastEl() {
    let el = document.getElementById('nexusToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'nexusToast';
      // 屏幕阅读器需要 aria-live 才能播报提示语
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  function paintToast(item) {
    const el = ensureToastEl();
    toastBusy = true;
    const token = ++toastToken;
    el.className = 'toast' + (item.type === 'error' ? ' err' : item.type === 'ok' ? ' ok' : '');
    el.textContent = item.message;
    el.style.opacity = '1';
    el.style.transform = 'translateY(0)';
    clearTimeout(toastTimer);
    // 单条最长 2.2 秒，避免一条长提示把后面的消息全堵住
    toastTimer = setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(function () { if (token === toastToken) runToast(); }, 200);
    }, Math.min(item.ms, 2200));
  }

  function runToast() {
    const item = toastQueue.shift();
    if (!item) { toastBusy = false; return; }
    paintToast(item);
  }

  function toast(message, type, ms) {
    const item = { message: message, type: type, ms: ms || 2600 };
    // 错误必须被看到：清空队列并立刻覆盖当前这条
    if (type === 'error') {
      toastQueue.length = 0;
      paintToast(item);
      return;
    }
    if (toastQueue.length > 4) toastQueue.length = 1; // 积压太多时只保留最新的
    toastQueue.push(item);
    if (!toastBusy) runToast();
  }

  function copyText(text) {
    const value = String(text == null ? '' : text);
    if (!value) return Promise.resolve(false);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(value).then(() => true).catch(() => fallbackCopy(value));
    }
    return Promise.resolve(fallbackCopy(value));
  }
  function fallbackCopy(value) {
    try {
      const ta = document.createElement('textarea');
      ta.value = value;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  function safeUrl(raw) {
    const s = String(raw || '').trim();
    if (!/^https?:\/\//i.test(s)) return '';
    try {
      const u = new URL(s);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      if (/[\u0000-\u001f\u007f]/.test(s)) return '';
      return u.href;
    } catch (e) { return ''; }
  }

  // ---------- 本地只读分享：URL fragment 承载结果，不经过服务器 ----------
  const SHARE_MAX_BODY = 7000;
  const SHARE_TYPE = { tool: 1, workbench: 1, recipe: 1 };
  function shareSafeBack(raw) {
    const s = String(raw || '').trim();
    if (!s || /^(?:javascript|data|vbscript):/i.test(s) || /^\/\//.test(s)) return '';
    try {
      const u = new URL(s, ROOT_URL);
      if (u.origin !== ROOT_URL.origin) return '';
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return '';
      return u.pathname.replace(/^\/+/, '') + u.search + u.hash;
    } catch (e) { return ''; }
  }
  function shareClean(payload) {
    if (!payload || typeof payload !== 'object') return null;
    const body = String(payload.body || '').replace(/\u0000/g, '').trim().slice(0, SHARE_MAX_BODY);
    if (!body) return null;
    const type = SHARE_TYPE[String(payload.type || '')] ? String(payload.type) : 'share';
    return {
      v: 1,
      type,
      title: String(payload.title || 'NEXUS 分享结果').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 120),
      sub: String(payload.sub || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 100),
      body,
      back: shareSafeBack(payload.back)
    };
  }
  function shareBase64Url(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    bytes.forEach(b => { binary += String.fromCharCode(b); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  function shareDecodeBase64Url(text) {
    const raw = String(text || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = raw.length % 4 ? '='.repeat(4 - raw.length % 4) : '';
    const binary = atob(raw + pad);
    const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  function shareBuildUrl(payload) {
    const clean = shareClean(payload);
    if (!clean) return '';
    try {
      const encoded = shareBase64Url(JSON.stringify(clean));
      if (encoded.length > 11000) return '';
      return new URL('share.html', ROOT_URL).href + '#' + encoded;
    } catch (e) { return ''; }
  }
  function shareDecodeHash(hash) {
    const raw = String(hash || '').replace(/^#/, '');
    if (!raw || raw.length > 11000) return null;
    try {
      const parsed = JSON.parse(shareDecodeBase64Url(raw));
      if (!parsed || parsed.v !== 1) return null;
      return shareClean(parsed);
    } catch (e) { return null; }
  }
  // PWA / 系统分享目标：?title=...&text=...&url=...，只接受文本，不写入本机。
  function shareDecodeSearch(search) {
    try {
      const params = new URLSearchParams(String(search || ''));
      const title = String(params.get('title') || '').trim().slice(0, 120);
      const text = String(params.get('text') || '').trim().slice(0, SHARE_MAX_BODY);
      const url = String(params.get('url') || '').trim().slice(0, 2048);
      const body = [text, url].filter(Boolean).join('\n\n');
      if (!body) return null;
      return shareClean({ v: 1, type: 'share', title: title || '来自系统分享', sub: '从其他应用分享到 NEXUS，只读展示。', body: body });
    } catch (e) { return null; }
  }
  function shareOpen(payload) {
    const rawBody = String((payload && payload.body) || '');
    const truncated = rawBody.length > SHARE_MAX_BODY;
    const url = shareBuildUrl(payload);
    if (!url) {
      toast('结果太长或为空，暂时无法生成本地分享链接；请缩短后再试。', 'error');
      return false;
    }
    const note = truncated ? '（正文超过 ' + SHARE_MAX_BODY + ' 字符，已截断）' : '';
    copyText(url).then(ok => toast((ok ? '分享链接已复制，并打开只读预览' : '已打开只读预览；复制链接失败，请手动复制地址栏') + note, ok ? 'ok' : 'error', 3600));
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (!win) toast('浏览器拦截了新窗口；链接已复制，请手动粘贴打开。', 'error', 3600);
    return true;
  }

  // 浏览器弹窗拦截时，window.open 可能返回 null。降级为当前页打开，
  // 保证“搜索”不会静默失败；同时仍只允许 http/https。
  function openExternal(raw, label) {
    const safe = safeUrl(raw);
    if (!safe) {
      toast('这个链接不是可安全打开的 http/https 地址', 'error');
      return false;
    }
    let win = null;
    try { win = window.open(safe, '_blank'); } catch (e) { win = null; }
    if (win) {
      try { win.opener = null; } catch (e) {}
      if (label) toast(label + '已在新标签打开', 'ok', 1800);
      return true;
    }
    try { location.href = safe; } catch (e) {
      toast('浏览器拦截了跳转，请手动复制链接', 'error', 3200);
      return false;
    }
    if (label) toast(label + '：弹窗被拦截，已改为当前页打开', 'error', 3200);
    return true;
  }

  function trackTool() {
    if (!IS_TOOL_PAGE) return;
    const file = location.pathname.split('/').pop() || '';
    if (!/^[a-z0-9-]+\.html$/i.test(file)) return;
    const list = store.json(KEYS.recentTools, []);
    const clean = Array.isArray(list) ? list.filter(x => typeof x === 'string' && x !== file) : [];
    clean.unshift(file);
    store.setJSON(KEYS.recentTools, clean.slice(0, 6));
  }

  function getRecentTools() {
    const list = store.json(KEYS.recentTools, []);
    return Array.isArray(list) ? list.filter(x => typeof x === 'string').slice(0, 6) : [];
  }

  function getExp() {
    const n = parseInt(store.get(KEYS.exp, '0'), 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }
  function levelFor(exp) {
    let current = LEVELS[0];
    let next = null;
    LEVELS.forEach((lv, i) => {
      if (exp >= lv.min) current = lv;
      if (exp < lv.min && !next) next = lv;
    });
    return { current, next };
  }
  function unlock(id, silent) {
    const list = store.json(KEYS.achievements, {});
    if (list[id]) return false;
    list[id] = Date.now();
    store.setJSON(KEYS.achievements, list);
    if (!silent && ACHIEVEMENTS[id]) toast('成就解锁：' + ACHIEVEMENTS[id].name, 'ok', 2800);
    renderLevel();
    return true;
  }
  function expLedgerKey(day) { return KEYS.expLedger + day; }
  function readExpLedger(day) {
    const baseDay = day || localDayKey();
    const raw = store.json(expLedgerKey(baseDay), null);
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      const items = raw.items && typeof raw.items === 'object' && !Array.isArray(raw.items) ? raw.items : {};
      return { total: Math.max(0, parseInt(raw.total, 10) || 0), items: items, updatedAt: Number(raw.updatedAt) || Date.now() };
    }
    // 旧版只记了日总量；迁移成一条 legacy 来源，旧经验本身不清零。
    const legacy = store.json(KEYS.expDaily, null);
    if (legacy && legacy.day === baseDay && (parseInt(legacy.total, 10) || 0) > 0) {
      const total = Math.max(0, parseInt(legacy.total, 10) || 0);
      return { total: total, items: { legacy: { count: 1, exp: total, label: '旧版日总量' } }, updatedAt: Date.now() };
    }
    return { total: 0, items: {}, updatedAt: Date.now() };
  }
  function settleExp(reason, amount, opts) {
    const options = opts || {};
    let gain = Math.max(0, Math.min(80, parseInt(amount, 10) || 0));
    if (!gain) return getExp();
    const day = localDayKey();
    const ledger = readExpLedger(day);
    const key = String(options.key || reason || 'event').slice(0, 120);
    const item = ledger.items[key] || { count: 0, exp: 0, label: String(reason || key).slice(0, 60) };
    const perDay = options.dailyLimit == null ? 1 : Math.max(1, parseInt(options.dailyLimit, 10) || 1);
    if ((parseInt(item.count, 10) || 0) >= perDay) return getExp();
    const left = Math.max(0, EXP_DAILY_CAP - ledger.total);
    if (!left) {
      if (!options.silent && store.get(KEYS.expCapNote, '') !== day) {
        store.set(KEYS.expCapNote, day);
        toast('今日经验已达上限 ' + EXP_DAILY_CAP + '，明天再来。', '', 3000);
      }
      return getExp();
    }
    if (gain > left) gain = left;
    const oldExp = getExp();
    const newExp = oldExp + gain;
    const oldLevel = levelFor(oldExp).current;
    item.count = (parseInt(item.count, 10) || 0) + 1;
    item.exp = (parseInt(item.exp, 10) || 0) + gain;
    item.label = String(reason || item.label || key).slice(0, 60);
    item.lastAt = Date.now();
    ledger.items[key] = item;
    ledger.total += gain;
    ledger.updatedAt = Date.now();
    if (!store.setJSON(expLedgerKey(day), ledger)) {
      toast('经验账本写入失败，本次未计入。', 'error', 3000);
      return oldExp;
    }
    // 旧键保留为只读兼容；同时写一份镜像，避免旧脚本或旧备份读不到当日状态。
    store.setJSON(KEYS.expDaily, { day: day, total: ledger.total });
    store.set(KEYS.exp, String(newExp));
    const newLevel = levelFor(newExp).current;
    if (pageKey() === 'tools' && gain >= 2) unlock('tools', true);
    renderLevel();
    if (oldLevel.title !== newLevel.title) {
      toast('等级提升：' + newLevel.title, 'ok', 3400);
    } else if (reason && !options.silent) {
      toast(reason + ' · EXP +' + gain, '', 1800);
    }
    NexusBus.emit('exp', { exp: newExp, gain: gain, reason: reason || '', total: ledger.total, cap: EXP_DAILY_CAP });
    return newExp;
  }

  function addExp(amount, reason) {
    return settleExp(reason || '经验', amount, { dailyLimit: 1, key: String(reason || 'legacy') });
  }
  function getTodayExp() {
    const day = localDayKey();
    return readExpLedger(day).total;
  }
  function getTodayExpItems() {
    const day = localDayKey();
    const ledger = readExpLedger(day);
    return Object.keys(ledger.items).map(key => Object.assign({ key: key }, ledger.items[key]));
  }


  function renderLevel() {
    const exp = getExp();
    const { current, next } = levelFor(exp);
    const currentMin = current.min;
    const nextMin = next ? next.min : current.min + 400;
    const percent = next ? Math.max(0, Math.min(100, ((exp - currentMin) / (nextMin - currentMin)) * 100)) : 100;
    $all('[data-level-title]').forEach(el => { el.textContent = current.short; });
    $all('[data-level-name]').forEach(el => { el.textContent = current.title; });
    $all('[data-exp]').forEach(el => { el.textContent = exp; });
    $all('[data-exp-next]').forEach(el => { el.textContent = next ? next.min : 'MAX'; });
    $all('[data-level-progress]').forEach(el => { el.style.width = percent + '%'; });
    $all('[data-level-percent]').forEach(el => { el.textContent = Math.round(percent) + '%'; });
  }

  function memoGet() { return store.get(KEYS.memo, ''); }
  function memoSet(text) {
    const value = String(text || '');
    store.set(KEYS.memo, value);
    if (value.trim()) {
      store.set(KEYS.memo + '.time', String(Date.now()));
      unlock('memo');
    } else {
      store.remove(KEYS.memo + '.time');
    }
  }
  function memoTime() {
    const n = parseInt(store.get(KEYS.memo + '.time', '0'), 10);
    return n ? new Date(n).toLocaleString('zh-CN') : '尚未保存';
  }

  function memoId() {
    return 'm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
  function hashText(text) {
    let h = 2166136261;
    const s = String(text || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }
  function intelId(title, url) {
    return 'i_' + hashText(String(title || '') + '|' + String(url || ''));
  }
  function memoCleanTags(tags) {
    const raw = Array.isArray(tags) ? tags : String(tags || '').split(/[,，、\s]+/);
    const out = [];
    raw.forEach(tag => {
      const clean = String(tag || '').replace(/^#/, '').trim().slice(0, 12);
      if (clean && out.indexOf(clean) === -1 && out.length < 6) out.push(clean);
    });
    return out;
  }
  function memoMigrate() {
    if (store.get(KEYS.memoV2, null) !== null) return;
    const text = String(memoGet() || '').trim();
    const list = [];
    if (text) {
      const stamp = parseInt(store.get(KEYS.memo + '.time', '0'), 10) || Date.now();
      list.push({
        id: memoId(), text: text, tags: [], source: 'legacy', sourcePage: '',
        createdAt: stamp, updatedAt: stamp, pinned: false
      });
    }
    // 写入空数组也是一种标记：用户清空后旧单条便签不会在下次刷新时“复活”。
    NexusStore.write(KEYS.memoV2, list, { json: true });
  }
  function memoList() {
    memoMigrate();
    const raw = store.json(KEYS.memoV2, []);
    if (!Array.isArray(raw)) return [];
    return raw.filter(item => item && typeof item === 'object' && item.id && typeof item.text === 'string' && item.text.length <= 4000);
  }
  function memoAdd(input) {
    memoMigrate();
    const list = memoList();
    const text = String(input && input.text || '').trim().slice(0, 4000);
    if (!text) return null;
    if (list.length >= 2000) {
      toast('便签已达 2000 条上限，请先导出或删除一部分。', 'error', 3200);
      return null;
    }
    const now = Date.now();
    const item = {
      id: memoId(), text: text,
      tags: memoCleanTags(input && input.tags),
      source: String(input && input.source || 'user').slice(0, 40),
      sourcePage: String(input && input.sourcePage || '').slice(0, 120),
      sourceTitle: String(input && input.sourceTitle || '').slice(0, 120),
      createdAt: now, updatedAt: now, pinned: false
    };
    list.unshift(item);
    if (!NexusStore.write(KEYS.memoV2, list, { json: true })) {
      toast('本机存储写入失败，便签未保存。请检查浏览器存储空间。', 'error', 3600);
      return null;
    }
    unlock('memo', true);
    // 便签经验：同一天同一内容只计一次，单日最多 2 条。
    const sameToday = list.some(x => x.id !== item.id && String(x.text) === text && localDayKey(new Date(Number(x.createdAt) || 0)) === localDayKey());
    if (!sameToday) settleExp('保存便签', 6, { key: 'memo:' + hashText(text), dailyLimit: 2, silent: true });
    NexusBus.emit('capture', { kind: 'memo', item: item });
    return item;
  }
  function memoUpdate(id, patch) {
    const list = memoList();
    const item = list.find(x => x.id === id);
    if (!item) return null;
    if (patch && typeof patch.text === 'string') {
      const text = patch.text.trim().slice(0, 4000);
      if (!text) return null;
      item.text = text;
    }
    if (patch && patch.tags !== undefined) item.tags = memoCleanTags(patch.tags);
    item.updatedAt = Date.now();
    if (!NexusStore.write(KEYS.memoV2, list, { json: true })) return null;
    return item;
  }
  function memoRemove(id) {
    const list = memoList();
    const next = list.filter(x => x.id !== id);
    if (next.length === list.length) return false;
    return NexusStore.write(KEYS.memoV2, next, { json: true });
  }
  function memoPin(id) {
    const list = memoList();
    const item = list.find(x => x.id === id);
    if (!item) return false;
    item.pinned = !item.pinned;
    item.updatedAt = Date.now();
    return NexusStore.write(KEYS.memoV2, list, { json: true });
  }

  // ---------- 统一收藏 ----------
  function readFavorites() {
    let raw = store.json(KEYS.favorites, null);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) raw = {};
    raw.v = 1;
    FAVORITE_TYPES.forEach(type => { if (!Array.isArray(raw[type])) raw[type] = []; });
    return raw;
  }
  function favoriteHas(type, id) {
    const fav = readFavorites();
    return (fav[type] || []).some(item => String(item.id) === String(id));
  }
  function favoriteTitle(type, id, meta) {
    if (meta && meta.title) return String(meta.title).slice(0, 160);
    if (type === 'resources') {
      const list = Array.isArray(window.NEXUS_RESOURCES) ? window.NEXUS_RESOURCES : [];
      const item = list.find(x => String(x.id) === String(id));
      return item ? String(item.title || id) : String(id);
    }
    if (type === 'memos') {
      const item = memoList().find(x => x.id === id);
      return item ? String(item.text).slice(0, 80) : '便签';
    }
    return String(id);
  }
  function migrateVaultFavorites() {
    if (store.get('nexus.v8.favorites.migrated', '') === '1') return;
    const fav = readFavorites();
    const archived = store.json('nexus.v8.vault.archived', []);
    if (Array.isArray(archived)) {
      archived.forEach(id => {
        if (!fav.resources.some(x => String(x.id) === String(id))) {
          fav.resources.push({ id: String(id), savedAt: Date.now(), title: favoriteTitle('resources', id) });
        }
      });
    }
    NexusStore.write(KEYS.favorites, fav, { json: true });
    store.set('nexus.v8.favorites.migrated', '1');
  }
  function favoriteToggle(type, id, meta) {
    if (FAVORITE_TYPES.indexOf(type) === -1 || !id) return false;
    migrateVaultFavorites();
    const fav = readFavorites();
    const list = fav[type];
    const i = list.findIndex(item => String(item.id) === String(id));
    let active = false;
    if (i >= 0) list.splice(i, 1);
    else {
      list.unshift({
        id: String(id),
        savedAt: Date.now(),
        title: favoriteTitle(type, id, meta),
        href: meta && meta.href ? String(meta.href).slice(0, 200) : '',
        sub: meta && meta.sub ? String(meta.sub).slice(0, 80) : ''
      });
      active = true;
      if (list.length > MAX_FAVORITES_PER_TYPE) {
        list.length = MAX_FAVORITES_PER_TYPE;
        toast('「' + type + '」收藏已达上限 ' + MAX_FAVORITES_PER_TYPE + ' 条，最早的一条已移除。', 'error', 3600);
      }
    }
    NexusStore.write(KEYS.favorites, fav, { json: true });
    NexusBus.emit('favorite', { type: type, id: String(id), active: active });
    return active;
  }
  function favoriteRemove(type, id) {
    if (FAVORITE_TYPES.indexOf(type) === -1) return false;
    const fav = readFavorites();
    const before = fav[type].length;
    fav[type] = fav[type].filter(item => String(item.id) !== String(id));
    if (fav[type].length === before) return false;
    NexusStore.write(KEYS.favorites, fav, { json: true });
    NexusBus.emit('favorite', { type: type, id: String(id), active: false });
    return true;
  }
  function favoriteCount() {
    const fav = readFavorites();
    return FAVORITE_TYPES.reduce((sum, type) => sum + fav[type].length, 0);
  }
  const favorites = {
    TYPES: FAVORITE_TYPES,
    all: readFavorites,
    has: favoriteHas,
    toggle: favoriteToggle,
    remove: favoriteRemove,
    count: favoriteCount,
    migrate: migrateVaultFavorites
  };

  // ---------- 签到 API（首页与个人中枢共用） ----------
  const CHECKIN_KEY = 'nexus.v8.checkin.v8';
  function readCheckins() {
    const parsed = store.json(CHECKIN_KEY, []);
    return Array.isArray(parsed) ? parsed.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(String(x))) : [];
  }
  function currentStreak(dates) {
    let streak = 0;
    const cursor = new Date();
    while (dates.indexOf(localDayKey(cursor)) !== -1 && streak < 3650) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }
  function checkinStatus() {
    const dates = readCheckins();
    return {
      dates: dates,
      streak: currentStreak(dates),
      todayDone: dates.indexOf(localDayKey()) !== -1,
      today: localDayKey()
    };
  }
  function doCheckin() {
    const dates = readCheckins();
    const today = localDayKey();
    if (dates.indexOf(today) !== -1) return Object.assign(checkinStatus(), { gain: 0 });
    const before = getExp();
    dates.push(today);
    const trimmed = dates.slice(-400);
    if (!NexusStore.write(CHECKIN_KEY, trimmed, { json: true })) {
      toast('签到记录写入失败，请检查本机存储。', 'error');
      return Object.assign(checkinStatus(), { gain: 0 });
    }
    settleExp('每日签到', 6, { key: 'checkin:' + today, dailyLimit: 1, silent: true });
    const status = checkinStatus();
    if (status.streak >= 3) unlock('streak3', true);
    if (status.streak >= 7) unlock('streak7', true);
    if (status.streak > 0 && status.streak % 7 === 0) {
      settleExp('连续签到 ' + status.streak + ' 天', 10, { key: 'checkin-bonus:' + today, dailyLimit: 1, silent: true });
    }
    unlock('checkin');
    const gain = getExp() - before;
    return Object.assign(checkinStatus(), { gain: gain });
  }
  const checkin = { get: checkinStatus, do: doCheckin, key: CHECKIN_KEY };

  // ---------- 快速捕获与站内搜索 ----------
  function capture(text, opts) {
    const value = String(text || '').trim();
    if (!value) return null;
    const options = opts || {};
    return memoAdd({
      text: value,
      tags: options.tags || [],
      source: options.source || 'capture',
      sourcePage: options.sourcePage || location.pathname,
      sourceTitle: options.sourceTitle || document.title
    });
  }

  // 资源索引按需加载：非资源页首屏不再拉取约 40 KB 的 resources-data.js
  let resourcesLoading = null;
  function ensureResources(cb) {
    if (Array.isArray(window.NEXUS_RESOURCES)) { if (typeof cb === 'function') cb(); return; }
    if (resourcesLoading) { if (typeof cb === 'function') resourcesLoading.push(cb); return; }
    resourcesLoading = typeof cb === 'function' ? [cb] : [];
    const script = document.createElement('script');
    let query = '';
    const self = document.querySelector('script[src*="core.js"]');
    if (self) {
      const m = /[?&]v=([^&]+)/.exec(self.src || '');
      if (m) query = '?v=' + m[1];
    }
    script.src = PREFIX + 'assets/resources-data.js' + query;
    script.onload = script.onerror = function () {
      const queue = resourcesLoading || [];
      resourcesLoading = null;
      queue.forEach(function (fn) { try { fn(); } catch (e) {} });
    };
    document.head.appendChild(script);
  }

  function searchIndex(query) {
    const q = String(query || '').trim().toLowerCase();
    const empty = { query: q, total: 0, groups: { tools: [], resources: [], memos: [], intel: [], actions: [] } };
    if (!q) return empty;
    function hay() { return Array.prototype.slice.call(arguments).join(' ').toLowerCase(); }
    const toolPages = ['workbench.html', 'automation.html', 'filelab.html', 'datavault.html'];
    const tools = COMMANDS.filter(c => (c.href.indexOf('tools/') === 0 || toolPages.indexOf(c.href) !== -1) && hay(c.name, c.href).indexOf(q) !== -1)
      .slice(0, 5).map(c => ({ type: 'tool', icon: c.icon, title: c.name, sub: '本地工具', href: PREFIX + c.href, text: c.name + ' · 本地工具' }));
    const resources = (Array.isArray(window.NEXUS_RESOURCES) ? window.NEXUS_RESOURCES : [])
      .filter(item => hay(item.title, item.desc, item.category, item.platform, (item.tags || []).join(' ')).indexOf(q) !== -1)
      .slice(0, 5).map(item => ({ type: 'resource', icon: item.icon || '▤', title: item.title, sub: item.category + ' · ' + (item.platform || '公开源'), href: PREFIX + 'resources.html?q=' + encodeURIComponent(q), text: item.title + ' · ' + item.category + ' · ' + (item.platform || '公开源') }));
    const memos = memoList().filter(item => hay(item.text, (item.tags || []).join(' ')).indexOf(q) !== -1)
      .slice(0, 5).map(item => ({ type: 'memo', icon: '▤', title: String(item.text).replace(/\s+/g, ' ').slice(0, 86), sub: (item.tags || []).length ? '#' + item.tags.join(' #') : '便签', href: PREFIX + 'profile.html?focus=' + encodeURIComponent(item.id) + '#memo', text: String(item.text).slice(0, 600) }));
    let intel = [];
    try {
      const cache = store.json('nexus.v8.hot.cache', null);
      const data = cache && cache.data ? cache.data : null;
      if (data) {
        ['weibo', 'zhihu', 'bili'].forEach(tab => {
          (Array.isArray(data[tab]) ? data[tab] : []).forEach(item => {
            if (intel.length >= 5) return;
            if (hay(item.title, item.hot).indexOf(q) !== -1) intel.push({ type: 'intel', icon: '📡', title: item.title, sub: tab + ' · ' + (item.hot || '热榜'), href: PREFIX + 'news.html', text: item.title + ' · ' + tab + ' · ' + (item.hot || '热榜') });
          });
        });
      }
    } catch (e) {}
    const commandMatches = COMMANDS.filter(c => c.href.indexOf('tools/') !== 0 && toolPages.indexOf(c.href) === -1 && hay(c.name, c.href).indexOf(q) !== -1).slice(0, 5)
      .map(c => ({ type: 'action', icon: c.icon, title: c.name, sub: '页面 / 工具入口', href: c.href, text: c.name + ' · 页面入口' }));
    const groups = { tools: tools, resources: resources, memos: memos, intel: intel, actions: commandMatches };
    const total = tools.length + resources.length + memos.length + intel.length + commandMatches.length;
    return { query: q, total: total, groups: groups };
  }



  const FORTUNES = [
    { icon: '✦', title: '今日适合整理', text: '先把桌面收干净，再处理一件真正重要的事。', tag: '秩序' },
    { icon: '☯', title: '慢一点，反而更快', text: '今天不必追赶所有信息，把注意力留给一个入口。', tag: '专注' },
    { icon: '◈', title: '适合开一个小坑', text: '把你拖了很久的想法，写成第一行代码或第一段文字。', tag: '启动' },
    { icon: '⌁', title: '会遇到一个好问题', text: '问题比答案值钱。记录它，晚上再回来。', tag: '好奇' },
    { icon: '🌙', title: '今晚早点下线', text: '屏幕之外也有生活。关掉一个通知，留一点安静。', tag: '休息' },
    { icon: '⌘', title: '工具是手段，不是目的', text: '别继续收藏工具了，用现在这个做完一件小事。', tag: '行动' },
    { icon: '◇', title: '先做减法', text: '删掉一个不必要的承诺，比再加一个更有效。', tag: '边界' },
    { icon: '◉', title: '把问题拆小', text: '复杂的事先拆成三个动作，今天只做第一个。', tag: '启动' },
    { icon: '△', title: '允许自己暂停', text: '硬撑不会让问题变小，休息会给你新的视角。', tag: '恢复' },
    { icon: '◎', title: '记录一个小胜利', text: '把今天完成的一件小事写下来，它会成为下一次的燃料。', tag: '积累' },
    { icon: '✧', title: '和昨天比就好', text: '不要用别人的节奏惩罚自己，你的时区还没到。', tag: '节奏' },
    { icon: '⌂', title: '回到你能控制的那一格', text: '控制圈之外的，先标记，不先处理。', tag: '专注' }
  ];

  // 把焦点限制在弹层/抽屉内，并在释放时把焦点还给打开它的按钮。
  function trapFocus(container, restoreTo) {
    if (!container) return function () {};
    const previous = restoreTo || document.activeElement;
    const selector = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
    function visible(el) {
      return !!(el && el.offsetWidth && el.offsetHeight && getComputedStyle(el).visibility !== 'hidden');
    }
    function onKeydown(e) {
      if (e.key !== 'Tab') return;
      const nodes = $all(selector, container).filter(visible);
      if (!nodes.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    container.addEventListener('keydown', onKeydown);
    const focusables = $all(selector, container).filter(visible);
    if (focusables.length) setTimeout(function () { try { focusables[0].focus(); } catch (e) {} }, 0);
    return function release() {
      container.removeEventListener('keydown', onKeydown);
      if (previous && previous.focus) { try { previous.focus(); } catch (e) {} }
    };
  }

  function localDateKey(d) {
    const x = d || new Date();
    return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  }
  function readFortune() {
    const today = localDateKey();
    try {
      const raw = localStorage.getItem(KEYS.fortune);
      const obj = raw ? JSON.parse(raw) : null;
      if (obj && obj.date === today && Number.isInteger(obj.index) && FORTUNES[obj.index]) {
        return { item: FORTUNES[obj.index], index: obj.index, saved: true };
      }
      // 兼容旧版首页按 UTC 日期保存的 key。
      const legacyHome = localStorage.getItem('nexus.v8.fortune.' + new Date().toISOString().slice(0, 10));
      if (legacyHome) {
        const old = JSON.parse(legacyHome);
        if (old && old.icon) {
          const idx = FORTUNES.findIndex(f => f.title === old.title);
          if (idx >= 0) return { item: FORTUNES[idx], index: idx, saved: true };
        }
      }
      // 兼容旧版静室 key。
      const oldZen = localStorage.getItem('nexus.zen.oracle.v8');
      if (oldZen) {
        const z = JSON.parse(oldZen);
        if (z && z.date === new Date().toDateString() && Number.isInteger(z.index) && FORTUNES[z.index]) {
          return { item: FORTUNES[z.index], index: z.index, saved: true };
        }
      }
    } catch (e) {}
    return null;
  }
  function drawFortune() {
    // 每日一签是“当天唯一”的：已经抽过就把同一支签返回，避免无限重抽和重复加经验。
    const existing = readFortune();
    if (existing) {
      if (!store.get(KEYS.fortune, '')) store.setJSON(KEYS.fortune, { date: localDateKey(), index: existing.index });
      return Object.assign({}, existing, { created: false });
    }
    const buf = new Uint32Array(1);
    try { crypto.getRandomValues(buf); } catch (e) { buf[0] = Math.floor(Math.random() * 100000); }
    const index = buf[0] % FORTUNES.length;
    const result = { date: localDateKey(), index: index };
    store.setJSON(KEYS.fortune, result);
    return { item: FORTUNES[index], index: index, saved: true, created: true };
  }

  const fortune = { list: FORTUNES, get: readFortune, draw: drawFortune };

  function pageKey() {
    const raw = document.body.getAttribute('data-page') || 'index';
    if (raw.indexOf('tools') === 0) return 'tools';
    return raw;
  }

  function v9ActiveKey() {
    const page = pageKey();
    if (page === '404' || page === 'offline') return '';
    const map = {
      ai: '',
      news: '',
      resources: '',
      community: '',
      zen: '',
      xuanji: '',
      about: 'profile',
      privacy: 'profile',
      card: 'profile',
      workbench: 'tools',
      capabilities: 'tools',
      automation: 'tools',
      filelab: 'tools',
      datavault: 'tools',
      lab: 'tools',
      offline: 'index',
      share: 'timeline'
    };
    if (Object.prototype.hasOwnProperty.call(map, page)) return map[page];
    return V9_NAV.some(item => item.key === page) ? page : '';
  }

  function buildV9Header() {
    const active = v9ActiveKey();
    const nav = V9_NAV.map(item => {
      const isActive = active === item.key;
      return '<a class="v9-nav-link' + (isActive ? ' is-active' : '') + '" href="' + PREFIX + item.href + '"' + (isActive ? ' aria-current="page"' : '') + '>' + esc(item.label) + '</a>';
    }).join('');
    // 跳转链接由页面自己写在 <body> 第一行（41 页都有，见 p2-skiplink.py）。
    // 这里曾经无条件再插一个，结果每个页面有两个 skip link（标签还不同：
    // "跳到主内容"/"跳到主要内容"），键盘用户在页首要按两次 Tab、读屏会念两遍。改为按需兜底。
    return '<header class="v9-header nav" id="siteHeader"><div class="v9-header-inner">' +
      '<a class="v9-brand" href="' + PREFIX + 'index.html" aria-label="NEXUS 首页">' +
      '<span class="v9-brand-mark" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '<span class="v9-brand-word">NEXUS</span></a>' +
      '<nav class="v9-nav" aria-label="主导航">' + nav + '</nav>' +
      '<div class="v9-header-actions nav-actions">' +
      '<button class="v9-command-btn" id="paletteOpen" type="button" aria-label="搜索（Ctrl+K）" title="全局搜索与指令 Ctrl+K">' +
      '<span class="v9-command-ico" aria-hidden="true">⌕</span><span class="v9-command-label">搜索</span><kbd>Ctrl K</kbd></button></div>' +
      '<details class="v9-more' + (active ? '' : ' has-current') + '" id="v9More"><summary class="v9-more-btn" aria-label="更多入口" aria-expanded="false" aria-controls="v9MorePanel">更多</summary>' +
      '<div class="v9-more-panel" id="v9MorePanel">' +
      '<p class="v9-more-label">情报与 AI</p>' +
      '<a href="' + PREFIX + 'news.html"><b>情报雷达</b><small>公开热榜与开发者信号</small></a>' +
      '<a href="' + PREFIX + 'ai.html"><b>AI 外脑</b><small>对话、问答与总结</small></a>' +
      '<a href="' + PREFIX + 'resources.html"><b>公开资源</b><small>资源索引与收藏</small></a>' +
      '<p class="v9-more-label">玄学与休息</p>' +
      '<a href="' + PREFIX + 'zen.html"><b>玄学与静室</b><small>抽签、木鱼与静心</small></a>' +
      '<a href="' + PREFIX + 'xuanji/index.html"><b>玄机排盘</b><small>19 个术数模块</small></a>' +
      '<p class="v9-more-label">工坊与实验室</p>' +
      '<a href="' + PREFIX + 'workbench.html"><b>文本工作台</b><small>一次处理多种格式</small></a>' +
      '<a href="' + PREFIX + 'automation.html"><b>自动化工坊</b><small>生成可审查的脚本</small></a>' +
      '<a href="' + PREFIX + 'filelab.html"><b>文件工坊</b><small>图片压缩与文件指纹</small></a>' +
      '<a href="' + PREFIX + 'datavault.html"><b>数据保险库</b><small>备份、恢复与缓存</small></a>' +
      '<a href="' + PREFIX + 'lab.html"><b>本地实验室</b><small>文本、记忆与文件实验</small></a>' +
      '<p class="v9-more-label">能力与系统</p>' +
      '<a href="' + PREFIX + 'capabilities.html"><b>能力中枢</b><small>全部能力与工作流</small></a>' +
      '<a href="' + PREFIX + 'about.html"><b>关于 NEXUS</b><small>边界、隐私与说明</small></a>' +
      '<a href="' + PREFIX + 'privacy.html"><b>隐私说明</b><small>本机数据与联机边界</small></a>' +
      '</div></details>' +
      '</div></header>';
  }

  function buildHeader() {
    if (document.body.classList.contains('v9')) return buildV9Header();
    const active = pageKey();
    const nav = NAV.map(item => {
      const href = PREFIX + item.href;
      const isActive = active === item.key;
      const cls = 'nav-link' + (isActive ? ' active' : '');
      const current = isActive ? ' aria-current="page"' : '';
      return '<a class="' + cls + '" href="' + href + '"' + current + '>' + esc(item.label) + '</a>';
    }).join('');
    return '<header class="nav" id="siteHeader"><div class="nav-inner">' +
      '<a class="brand" href="' + PREFIX + 'index.html" aria-label="NEXUS 首页">' +
      '<span class="brand-mark">⚡</span><span class="brand-name">NEXUS</span><span class="brand-tag">V9</span></a>' +
      '<nav class="nav-links" aria-label="主导航">' + nav + '</nav>' +
      '<div class="nav-actions">' +
      '<button class="icon-btn" id="paletteOpen" type="button" aria-label="打开全局指令（Ctrl+K）" title="全局指令 Ctrl+K">⌘</button>' +
      '<a class="level-pill" href="' + PREFIX + 'profile.html" title="查看个人中枢">' +
      '<i></i><span data-level-title>LV.1</span></a></div>' +
      '</div></header>';
  }

  function buildFooter() {
    if (document.body.classList.contains('v9')) {
      return '<footer class="v9-footer"><div class="v9-footer-inner">' +
        '<div class="v9-footer-brand"><span class="v9-brand-mark small" aria-hidden="true"><i></i><i></i><i></i></span><b>NEXUS</b><span>V10 · 极客控制台</span></div>' +
        '<nav class="v9-footer-links" aria-label="页脚导航"><a href="' + PREFIX + 'index.html">今日</a><a href="' + PREFIX + 'tools.html">工具</a><a href="' + PREFIX + 'games.html">联机</a><a href="' + PREFIX + 'timeline.html">内容</a><a href="' + PREFIX + 'profile.html">我的</a><a href="' + PREFIX + 'about.html">关于</a><a href="' + PREFIX + 'privacy.html">隐私</a></nav>' +
        '<div class="v9-footer-bottom"><span>© 2026 NEXUS</span><span>本地优先 · 游客可选联机 · 不卖数据</span><span>' + (self.NEXUS_VERSION || 'unknown') + '</span></div>' +
        '</div></footer>';
    }
    return '<footer class="footer"><div class="footer-inner">' +
      '<div class="footer-top"><div class="footer-brand"><b>NEXUS V9 · 极客全能中枢</b>' +
      '<p>隐私说明：本页所有数据（便签、偏好、等级）仅保存在您的浏览器本地。当您使用 AI 助手、热搜和天气服务时，数据将通过加密网络请求第三方公开 API；本站不建立账号、不收集个人信息。</p>' +
      '<div class="footer-links"><a href="' + PREFIX + 'index.html">首页</a><a href="' + PREFIX + 'news.html">情报雷达</a><a href="' + PREFIX + 'resources.html">深渊虫洞</a><a href="' + PREFIX + 'tools.html">极客工具</a><a href="' + PREFIX + 'timeline.html">我的内容</a><a href="' + PREFIX + 'privacy.html">隐私政策</a><a href="' + PREFIX + 'about.html">关于 NEXUS</a></div></div>' +
      '<div class="footer-badge">LOCAL-FIRST / PWA<br>CN · 2026</div></div>' +
      '<div class="footer-bottom"><span>© 2026 NEXUS · 个人 WebOS</span><span>本地计算优先 · 外部请求按需触发 · 不卖数据</span></div>' +
      '</div></footer>';
  }

  function ensureChrome() {
    const main = document.querySelector('main');
    if (main) {
      if (!main.id) main.id = 'main';
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    }
    const header = document.getElementById('siteHeader');
    if (header) header.outerHTML = buildHeader();
    else document.body.insertAdjacentHTML('afterbegin', buildHeader());
    // 兜底：万一某个页面漏写了跳转链接，才补一个；已有就不重复（同页两个 skip link 会多一次 Tab 停靠）。
    if (!document.querySelector('.skip-link')) {
      document.body.insertAdjacentHTML('afterbegin', '<a class="skip-link" href="#main">跳到主内容</a>');
    } else {
      const all = [...document.querySelectorAll('.skip-link')];
      all.slice(1).forEach(el => el.remove());
    }
    // 顺序不变量：skip link 必须是 body 里第一个元素。没有 #siteHeader 占位符的页面
    // （card/share 等）头部是 afterbegin 插进去的，会把静态 skip link 顶到后面去，
    // 于是"第一次 Tab 落到跳转链接"失效（a11y-bypass 抓到的就是 card.html）。这里统一挪到最前。
    const skip = document.querySelector('.skip-link');
    if (skip && skip !== document.body.firstElementChild) {
      document.body.insertBefore(skip, document.body.firstElementChild);
    }
    const activeLink = document.querySelector('.nav-links .nav-link.active');
    if (activeLink && activeLink.parentElement) {
      const rail = activeLink.parentElement;
      if (rail.scrollWidth > rail.clientWidth) {
        rail.scrollLeft = Math.max(0, activeLink.offsetLeft - 48);
      }
    }

    const footer = document.getElementById('siteFooter');
    if (footer) footer.outerHTML = buildFooter();
    else document.body.insertAdjacentHTML('beforeend', buildFooter());

    const page = pageKey();
    document.body.classList.add('page-' + page);

    // 窄屏导航可横向滚动；页面加载后把当前项滚到可见区域，避免“我的”被裁切。
    const nav = document.querySelector('.nav-links');
    const active = nav && nav.querySelector('.nav-link.active');
    if (nav && active && nav.scrollWidth > nav.clientWidth + 1) {
      const target = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
      nav.scrollLeft = Math.max(0, target);
    }
  }

  function initStars() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let canvas = document.getElementById('starfield');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'starfield';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(canvas, document.body.firstChild);
    }
    const ctx = canvas.getContext('2d');
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    let w = 0, h = 0, stars = [], raf = 0, running = false, resizeRaf = 0;
    let bgGradient = null;
    function size() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.floor(w * dpr); canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // 背景渐变只在尺寸变化时创建，避免每帧分配新的 CanvasGradient。
      bgGradient = ctx.createRadialGradient(w * .18, h * .12, 0, w * .18, h * .12, w * .7);
      bgGradient.addColorStop(0, 'rgba(0,242,254,.055)');
      bgGradient.addColorStop(.5, 'rgba(79,172,254,.02)');
      bgGradient.addColorStop(1, 'rgba(5,5,5,0)');
      const count = Math.max(36, Math.min(110, Math.floor(w * h / 16000)));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 1.5 + .25, a: Math.random() * .55 + .08,
        vx: (Math.random() - .5) * .13, vy: (Math.random() - .5) * .13,
        pulse: Math.random() * Math.PI * 2
      }));
    }
    function onResize() {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; size(); });
    }
    function frame(t) {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      if (bgGradient) { ctx.fillStyle = bgGradient; ctx.fillRect(0, 0, w, h); }
      stars.forEach(s => {
        s.x += s.vx; s.y += s.vy;
        if (s.x < -4) s.x = w + 4; if (s.x > w + 4) s.x = -4;
        if (s.y < -4) s.y = h + 4; if (s.y > h + 4) s.y = -4;
        const glow = .55 + Math.sin(t / 1600 + s.pulse) * .25;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(180,244,255,' + (s.a * glow) + ')'; ctx.fill();
        if (s.r > 1.1) {
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 3.6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(0,242,254,.035)'; ctx.fill();
        }
      });
      raf = requestAnimationFrame(frame);
    }
    function start() {
      if (running) return;
      running = true;
      canvas.style.display = '';
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    }
    // 浅色主题下星点几乎看不见，继续 60fps 绘制只是白烧电量。
    function themeLight() { return document.body.classList.contains('theme-light'); }
    size();
    if (store.get('nexus.v8.particles', 'on') === 'on' && !themeLight()) start();
    else canvas.style.display = 'none';
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stop();
      else if (store.get('nexus.v8.particles', 'on') === 'on' && !themeLight()) start();
    });
    window.NexusStars = { start, stop };
  }

  const COMMANDS = [
    { icon: '⌂', name: '首页门户', href: 'index.html' },
    { icon: '📡', name: '情报雷达', href: 'news.html' },
    { icon: '◎', name: '能力中枢 · 全部能力地图', href: 'capabilities.html' },
    { icon: '⌘', name: '自动化工坊 · 生成 PowerShell', href: 'automation.html' },
    { icon: '▧', name: '文件工坊 · 图片压缩与指纹', href: 'filelab.html' },
    { icon: '▣', name: '数据保险库 · 备份与恢复', href: 'datavault.html' },
    { icon: '⇢', name: 'AI 工作流 · 总结便签与复盘', href: 'ai.html#flows' },
    { icon: '🕳️', name: '深渊虫洞 · 资源导航', href: 'resources.html' },
    { icon: '🧰', name: '极客工具矩阵', href: 'tools.html' },
    { icon: '▤', name: '我的内容 · 本机时间线', href: 'timeline.html' },
    { icon: '⌁', name: '文本工作台', href: 'workbench.html' },
    { icon: '🤖', name: 'AI 外脑', href: 'ai.html' },
    { icon: '🔮', name: '赛博玄学与静室', href: 'zen.html' },
    { icon: '◷', name: '专注计时 · 25 / 50 分钟', href: 'zen.html#plusFocusCard' },
    { icon: '📰', name: '情报稍后读与静音', href: 'news.html#plusLaterList' },
    { icon: '📡', name: 'RSS 订阅 · 自选源', href: 'news.html#plusRssCard' },
    { icon: '☯', name: '玄机排盘 · 十九门术数', href: 'xuanji/index.html' },
    { icon: '🀄', name: '玄机排盘 · 四柱八字', href: 'xuanji/index.html#bazi' },
    { icon: '🎴', name: '玄机排盘 · 六爻起卦', href: 'xuanji/index.html#liuyao' },
    { icon: '🌤️', name: '玄机排盘 · 今日运势', href: 'xuanji/index.html#jinyun' },
    { icon: '👤', name: '个人中枢', href: 'profile.html' },
    { icon: '🔐', name: '密码生成器', href: 'tools/password.html' },
    { icon: '📐', name: 'BMI 计算器', href: 'tools/bmi.html' },
    { icon: '⏳', name: '日期倒数', href: 'tools/date.html' },
    { icon: '📏', name: '英寸换算', href: 'tools/inch.html' },
    { icon: '🎲', name: '随机数生成器', href: 'tools/random.html' },
    { icon: '{}', name: 'JSON 格式化', href: 'tools/json.html' },
    { icon: '⇄', name: 'CSV / JSON 互转', href: 'tools/csv.html' },
    { icon: '¶', name: 'Markdown 预览', href: 'tools/markdown.html' },
    { icon: '⌚', name: 'Cron 表达式解析', href: 'tools/cron.html' },
    { icon: '🔁', name: 'Base64 编解码', href: 'tools/base64.html' },
    { icon: '⏱️', name: '时间戳转换', href: 'tools/timestamp.html' },
    { icon: '🎨', name: '颜色转换器', href: 'tools/color.html' },
    { icon: '.*', name: '正则表达式测试器', href: 'tools/regex.html' },
    { icon: '▦', name: '二维码生成器', href: 'tools/qrcode.html' },
    { icon: '⇄', name: '文本对比', href: 'tools/textdiff.html' },
    { icon: '#', name: '哈希计算', href: 'tools/hash.html' },
    { icon: '🌐', name: '时区换算', href: 'tools/timezone.html' },
    { icon: '📐', name: '单位换算', href: 'tools/unit.html' },
    { icon: '🔗', name: 'URL 编解码', href: 'tools/url.html' },
    { icon: '◈', name: 'JWT 解码', href: 'tools/jwt.html' }
  ];

  function initPalette() {
    if (document.getElementById('nexusPalette')) return;
    const overlay = document.createElement('div');
    overlay.id = 'nexusPalette';
    overlay.className = 'palette';
    overlay.hidden = true;
    overlay.innerHTML = '<div class="palette-box" role="dialog" aria-modal="true" aria-label="全局指令">' +
      '<input class="palette-input" id="paletteInput" type="search" aria-label="站内搜索" placeholder="搜页面、工具、资源、便签、热榜…" autocomplete="off" enterkeyhint="search">' +
      '<div class="palette-list" id="paletteList"></div>' +
      '<div class="palette-hint"><span>↑↓ 选择 · Enter 打开 · 行内按钮可复制/存便签/填入当前页</span><span>Ctrl+K 打开 · Esc 关闭</span></div></div>';
    document.body.appendChild(overlay);
    const input = overlay.querySelector('#paletteInput');
    const list = overlay.querySelector('#paletteList');
    const box = overlay.querySelector('.palette-box');
    let paletteRelease = null;
    let paletteReturn = null;
    let filtered = [];
    let index = 0;
    let lastQuery = '';

    function recentQueries() {
      const list = store.json(KEYS.searchRecent, []);
      return Array.isArray(list) ? list.filter(x => typeof x === 'string' && x.trim()).slice(0, 6) : [];
    }
    function rememberQuery(value) {
      const q = String(value || '').trim().slice(0, 80);
      if (!q) return;
      const list = recentQueries().filter(x => x !== q);
      list.unshift(q);
      store.setJSON(KEYS.searchRecent, list.slice(0, 6));
    }
    function buildRows(q) {
      const s = String(q || '').trim();
      if (!s) {
        const recent = recentQueries().map(item => ({ group: '最近搜索', icon: '↩', name: item, sub: '再次搜索', history: true }));
        return recent.concat(COMMANDS.map(c => ({ group: '页面与工具', icon: c.icon, name: c.name, href: c.href, text: c.name + ' · 页面入口' })));
      }
      const result = searchIndex(s);
      const rows = [];
      const labels = { tools: '工具', resources: '资源', memos: '便签', intel: '热榜', actions: '页面' };
      ['tools', 'resources', 'memos', 'intel', 'actions'].forEach(group => {
        (result.groups[group] || []).forEach(item => rows.push({ group: labels[group], icon: item.icon, name: item.title, sub: item.sub, href: item.href, text: item.text || item.title, dynamic: true }));
      });
      return rows;
    }
    function isInternal(href) { return href && !/^https?:/i.test(href); }
    function absoluteHref(href) {
      if (!href) return '';
      if (/^https?:/i.test(href)) return href;
      return new URL(/^\.{1,2}\//.test(href) ? href : PREFIX + href, location.href).href;
    }
    function fillCurrentTool(text) {
      const editable = $all('textarea,input[type="text"],input[type="search"],input:not([type])', document).filter(el => !overlay.contains(el) && el.offsetWidth && el.offsetHeight && !el.disabled && !el.readOnly);
      const target = editable.find(el => el.tagName === 'TEXTAREA') || editable[0];
      if (!target) { toast('当前页面没有可填入的输入框。', 'error'); return false; }
      target.value = String(text || '');
      target.dispatchEvent(new Event('input', { bubbles: true }));
      target.dispatchEvent(new Event('change', { bubbles: true }));
      try { target.focus(); target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
      toast('已填入当前页面，可直接继续处理。', 'ok');
      return true;
    }
    function runAction(i, action) {
      const c = filtered[i];
      if (!c) return;
      if (action === 'copy') {
        const payload = c.text + (c.href ? '\n' + absoluteHref(c.href) : '');
        copyText(payload).then(ok => toast(ok ? '已复制：' + c.name : '复制失败', ok ? 'ok' : 'error'));
        rememberQuery(c.name);
      } else if (action === 'memo') {
        const item = memoAdd({ text: String(c.text || c.name).slice(0, 4000), source: 'search', sourcePage: location.pathname });
        toast(item ? '已存为便签：' + c.name : '便签保存失败', item ? 'ok' : 'error');
        rememberQuery(c.name);
      } else if (action === 'fill') {
        if (fillCurrentTool(c.text || c.name)) { rememberQuery(c.name); close(); }
      } else if (action === 'open') {
        run(i);
      }
    }
    function render() {
      if (!filtered.length) {
        list.innerHTML = '<div class="palette-empty">没有匹配的页面、工具、资源或便签。试试更短的关键词。</div>';
        return;
      }
      let lastGroup = '';
      list.innerHTML = filtered.map((c, i) => {
        const head = c.group !== lastGroup ? '<div class="palette-group">' + esc(c.group) + '</div>' : '';
        lastGroup = c.group;
        const actions = c.history ? '' : '<span class="palette-actions">' +
          '<button type="button" data-palette-action="copy" data-i="' + i + '" title="复制这条结果">复制</button>' +
          '<button type="button" data-palette-action="memo" data-i="' + i + '" title="存为便签">存便签</button>' +
          '<button type="button" data-palette-action="fill" data-i="' + i + '" title="填入当前页面的输入框">填入</button>' +
          '</span>';
        return head + '<div class="palette-row' + (i === index ? ' active' : '') + '" data-i="' + i + '"><em>' + esc(c.icon || '·') + '</em><span class="palette-title">' + esc(c.name) + '</span>' + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '') + actions + '</div>';
      }).join('');
      $all('.palette-row', list).forEach(row => {
        row.addEventListener('mouseenter', () => { index = parseInt(row.dataset.i, 10); render(); });
      });
    }
    function filter(q) {
      lastQuery = String(q || '');
      filtered = buildRows(lastQuery);
      index = 0; render();
    }
    function run(i) {
      const c = filtered[i];
      if (!c) return;
      if (c.history) {
        input.value = c.name;
        filter(c.name);
        return;
      }
      rememberQuery(lastQuery || c.name);
      if (isInternal(c.href)) {
        close();
        location.href = /^\.{1,2}\//.test(c.href) ? c.href : PREFIX + c.href;
      } else {
        close();
        openExternal(c.href, '检索');
      }
    }
    function open() {
      if (!overlay.hidden) return;
      if (window.NexusCapture && window.NexusCapture.isOpen()) window.NexusCapture.close();
      paletteReturn = document.activeElement;
      overlay.hidden = false;
      input.value = '';
      filter('');
      if (paletteRelease) { paletteRelease(); paletteRelease = null; }
      paletteRelease = trapFocus(box, paletteReturn);
      setTimeout(() => input.focus(), 20);
      ensureResources(function () {
        if (!overlay.hidden && lastQuery) filter(lastQuery);
      });
    }
    function close() {
      if (overlay.hidden) return;
      overlay.hidden = true;
      if (paletteRelease) { paletteRelease(); paletteRelease = null; }
    }
    window.NexusPalette = { open, close };
    list.addEventListener('click', e => {
      const action = e.target.closest('[data-palette-action]');
      if (action) {
        e.preventDefault();
        e.stopPropagation();
        runAction(parseInt(action.dataset.i, 10), action.dataset.paletteAction);
        return;
      }
      const row = e.target.closest('.palette-row');
      if (row) run(parseInt(row.dataset.i, 10));
    });
    overlay.addEventListener('mousedown', e => { if (e.target === overlay) close(); });
    input.addEventListener('input', () => filter(input.value));
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); index = Math.min(filtered.length - 1, index + 1); render(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); index = Math.max(0, index - 1); render(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(index); }
      else if (e.key === 'Escape') { close(); }
    });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault(); open();
      }
      if (e.key === 'Escape' && !overlay.hidden) close();
    });
    const btn = document.getElementById('paletteOpen');
    if (btn) btn.addEventListener('click', open);
  }

  function initSelectionTools() {
    const touchMode = window.matchMedia && window.matchMedia('(hover: none)').matches;
    const tools = document.createElement('div');
    tools.id = 'selectionTools';
    tools.className = 'selection-tools';
    tools.hidden = true;
    tools.setAttribute('role', 'toolbar');
    tools.setAttribute('aria-label', '选中文本操作');
    tools.setAttribute('role', 'toolbar');
    tools.setAttribute('aria-label', '选中文本操作');
    tools.innerHTML = '<button type="button" data-act="ai">AI 解释</button><button type="button" data-act="memo">存便签</button><button type="button" data-act="copy">复制</button>';
    document.body.appendChild(tools);
    let selected = '';

    function hide() { tools.hidden = true; selected = ''; }
    function show(x, y, text) {
      selected = text;
      tools.hidden = false;
      const w = 170, h = 34;
      tools.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2)) + 'px';
      tools.style.top = Math.max(8, Math.min(window.innerHeight - h - 8, y + 10)) + 'px';
    }
    tools.addEventListener('click', e => {
      const act = e.target && e.target.dataset ? e.target.dataset.act : '';
      if (!act || !selected) return;
      if (act === 'copy') { copyText(selected).then(ok => toast(ok ? '已复制选中内容' : '复制失败', ok ? 'ok' : 'error')); hide(); }
      if (act === 'memo') {
        const item = memoAdd({ text: selected, source: 'selection', sourcePage: location.pathname });
        toast(item ? '已存入便签' : '便签保存失败', item ? 'ok' : 'error');
        hide();
      }
      if (act === 'ai') {
        const text = selected;
        hide();
        if (pageKey() === 'ai') {
          document.dispatchEvent(new CustomEvent('nexus:explain', { detail: { text } }));
        } else {
          location.href = PREFIX + 'ai.html?ask=' + encodeURIComponent(text.slice(0, 480));
        }
      }
    });
    document.addEventListener('mouseup', e => {
      const target = e.target;
      if (!target || /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      if (target.closest && target.closest('#selectionTools')) return;
      setTimeout(() => {
        const sel = window.getSelection();
        const text = sel ? String(sel.toString()).trim() : '';
        if (text && text.length >= 2 && text.length <= 800) show(e.clientX, e.clientY, text);
        else hide();
      }, 30);
    });
    document.addEventListener('mousedown', e => {
      if (e.target && e.target.closest && e.target.closest('#selectionTools')) return;
      hide();
    });
    /* 键盘选词（Shift+方向键 / Ctrl+A）后同样弹出工具条；不抢焦点，Tab 可进入（工具条在 DOM 末尾）。 */
    document.addEventListener('keyup', e => {
      if (!(e.shiftKey || ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')))) return;
      const active = document.activeElement;
      if (active && /INPUT|TEXTAREA|SELECT/.test(active.tagName)) return;
      const sel = window.getSelection();
      const text = sel ? String(sel.toString()).trim() : '';
      if (text.length < 2 || text.length > 800) return;
      let rect = null;
      try { rect = sel.getRangeAt(0).getBoundingClientRect(); } catch (err) { rect = null; }
      if (!rect || (!rect.width && !rect.height)) return;
      show(rect.left + rect.width / 2, rect.bottom, text);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
    /* 键盘选词（Shift+方向键 / Ctrl+A）后同样弹出工具条；不抢焦点，Tab 可进入（工具条在 DOM 末尾）。 */
    document.addEventListener('keyup', e => {
      if (!(e.shiftKey || ((e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')))) return;
      const active = document.activeElement;
      if (active && /INPUT|TEXTAREA|SELECT/.test(active.tagName)) return;
      const sel = window.getSelection();
      const text = sel ? String(sel.toString()).trim() : '';
      if (text.length < 2 || text.length > 800) return;
      let rect = null;
      try { rect = sel.getRangeAt(0).getBoundingClientRect(); } catch (err) { rect = null; }
      if (!rect || (!rect.width && !rect.height)) return;
      show(rect.left + rect.width / 2, rect.bottom, text);
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
    if (touchMode) {
      let selTimer = 0;
      document.addEventListener('selectionchange', () => {
        clearTimeout(selTimer);
        selTimer = setTimeout(() => {
          const active = document.activeElement;
          if (active && /INPUT|TEXTAREA|SELECT/.test(active.tagName)) { hide(); return; }
          const sel = window.getSelection();
          const text = sel ? String(sel.toString()).trim() : '';
          if (text.length < 2 || text.length > 800) { hide(); return; }
          // 移动端没有 hover，选中后在视口底部附近弹出操作条。
          show(window.innerWidth / 2, Math.max(80, window.innerHeight - 110), text);
        }, 420);
      });
    }
    window.addEventListener('scroll', hide, { passive: true });
  }

  // ---------- 首次三步引导（只在首页、首次访问时出现） ----------
  const ONBOARD_KEY = 'nexus.v8.onboarded.v1';
  const ONBOARD_GOAL = 'nexus.v8.onboard.goal';
  function hasLocalHistory() {
    try {
      if (store.get('nexus.v8.welcome', '') === '1') return true;
      if ((parseInt(store.get('nexus.v8.exp', '0'), 10) || 0) > 0) return true;
      if (store.get('nexus.v8.identity.v1', '')) return true;
      if (store.get('nexus.v8.checkin.v8', '')) return true;
      const memos = store.json('nexus.v8.memo.v2', []);
      if (Array.isArray(memos) && memos.length) return true;
      const posts = store.json('nexus.v8.community.posts', []);
      if (Array.isArray(posts) && posts.length) return true;
    } catch (e) {}
    return false;
  }
  function initOnboarding() {
    if (pageKey() !== 'index') return;
    if (store.get(ONBOARD_KEY, '') === '1') return;
    if (store.get('nexus.v8.onboard.skipped', '') === '1') return;
    if (hasLocalHistory()) { store.set(ONBOARD_KEY, '1'); return; }
    if (document.getElementById('nexusOnboard')) return;

    const goals = [
      { key: 'tools', mark: '🧰', title: '先试一个工具', desc: 'JSON、Base64、哈希等都在本机算', href: 'tools.html' },
      { key: 'ai', mark: '🤖', title: '问 AI 一个问题', desc: '通过站内代理，不把 Key 放浏览器', href: 'ai.html' },
      { key: 'news', mark: '📡', title: '扫一眼情报', desc: '公开热榜，点开原文才联网', href: 'news.html' }
    ];
    const overlay = document.createElement('div');
    overlay.id = 'nexusOnboard';
    overlay.className = 'overlay onboard-overlay';
    overlay.innerHTML =
      '<div class="modal onboard-box" role="dialog" aria-modal="true" aria-labelledby="onboardTitle">' +
        '<div class="onboard-top"><div><span class="card-kicker">FIRST RUN / 3 STEPS</span><h2 id="onboardTitle">先把中枢变成你的</h2></div>' +
          '<button class="icon-btn" id="onboardSkip" type="button" aria-label="跳过引导">×</button></div>' +
        '<div class="onboard-progress" aria-hidden="true"><i id="onboardBar"></i></div>' +
        '<div class="onboard-step" data-onboard-step="0">' +
          '<p class="onboard-kicker">STEP 1 / 称呼</p><h3>别人怎么称呼你？</h3>' +
          '<p>只保存在这台设备，不建账号、不上传。以后可以随时在个人中枢改。</p>' +
          '<div class="field"><label for="onboardName">显示名称</label><input id="onboardName" type="text" maxlength="16" placeholder="例如：阿星" autocomplete="off"></div>' +
          '<p class="mini-note">默认「NEXUS 住户」；昵称会用在公开名片和旧社区署名。</p>' +
        '</div>' +
        '<div class="onboard-step" data-onboard-step="1" hidden>' +
          '<p class="onboard-kicker">STEP 2 / 目标</p><h3>今天想先做什么？</h3>' +
          '<p>选一个入口，完成后会带你过去；不选也可以先留在首页。</p>' +
          '<div class="onboard-goals" id="onboardGoals">' + goals.map(g =>
            '<button class="onboard-goal" type="button" aria-pressed="false" data-onboard-goal="' + g.key + '"><span>' + g.mark + '</span><b>' + g.title + '</b><small>' + g.desc + '</small></button>'
          ).join('') + '</div>' +
        '</div>' +
        '<div class="onboard-step" data-onboard-step="2" hidden>' +
          '<p class="onboard-kicker">STEP 3 / 第一条便签</p><h3>把脑子里的一件事放下来</h3>' +
          '<p>可以是一句待办、一个链接或一个想问 AI 的问题。空着也能完成。</p>' +
          '<textarea id="onboardMemo" rows="3" maxlength="4000" placeholder="例如：周五前把这周的便签整理成周报…"></textarea>' +
          '<p class="mini-note">存下后只在本机便签时间线里，不会自动发到任何外部页面。</p>' +
        '</div>' +
        '<div class="onboard-actions"><button class="btn ghost sm" id="onboardBack" type="button" hidden>上一步</button>' +
          '<span class="onboard-hint" id="onboardHint">约 30 秒，随时可跳过</span>' +
          '<button class="btn sm" id="onboardNext" type="button">下一步</button></div>' +
      '</div>';
    document.body.appendChild(overlay);

    const box = overlay.querySelector('.onboard-box');
    const nameInput = overlay.querySelector('#onboardName');
    const memoInput = overlay.querySelector('#onboardMemo');
    const goalsBox = overlay.querySelector('#onboardGoals');
    const backBtn = overlay.querySelector('#onboardBack');
    const nextBtn = overlay.querySelector('#onboardNext');
    const skipBtn = overlay.querySelector('#onboardSkip');
    const hint = overlay.querySelector('#onboardHint');
    const bar = overlay.querySelector('#onboardBar');
    let step = 0;
    let goal = '';
    let release = null;

    function close(mark) {
      if (mark) {
        store.set('nexus.v8.onboard.skipped', '1');
        store.set(ONBOARD_KEY, '1');
      }
      if (release) { release(); release = null; }
      overlay.hidden = true;
      overlay.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('onboarding-open');
    }
    function paintStep() {
      overlay.querySelectorAll('[data-onboard-step]').forEach(el => {
        el.hidden = Number(el.getAttribute('data-onboard-step')) !== step;
      });
      backBtn.hidden = step === 0;
      nextBtn.textContent = step === 2 ? '完成并进入' : '下一步';
      bar.style.width = ((step + 1) / 3 * 100) + '%';
      hint.textContent = step === 2 ? '也可以空着完成；不会替你发帖' : '约 30 秒，随时可跳过';
      if (step === 0) setTimeout(() => { try { nameInput.focus(); } catch (e) {} }, 60);
      if (step === 2) setTimeout(() => { try { memoInput.focus(); } catch (e) {} }, 60);
    }
    function pickGoal(key) {
      goal = key;
      goalsBox.querySelectorAll('[data-onboard-goal]').forEach(btn => {
        const on = btn.getAttribute('data-onboard-goal') === key;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function finish() {
      const name = String(nameInput.value || '').trim().slice(0, 16) || 'NEXUS 住户';
      if (window.NexusIdentity) window.NexusIdentity.setName(name);
      else { store.set('nexus.v8.profile.name', name); store.set('nexus.v8.community.name', name); }
      if (goal) store.set(ONBOARD_GOAL, goal);
      const text = String(memoInput.value || '').trim();
      if (text && window.Nexus && window.Nexus.memoAdd) {
        window.Nexus.memoAdd({ text: text, source: 'onboard', sourcePage: location.pathname });
        toast('第一条便签已存入本地时间线', 'ok', 2600);
      }
      store.set(ONBOARD_KEY, '1');
      close(false);
      if (window.Nexus) {
        window.Nexus.addExp(10, '完成新手引导');
        window.Nexus.unlock('first', true);
      }
      const target = goals.filter(g => g.key === goal)[0];
      if (target) setTimeout(() => { location.href = PREFIX + target.href; }, 520);
      else toast('中枢已准备好，慢慢探索。', 'ok', 2600);
    }
    function next() {
      if (step === 0) {
        const name = String(nameInput.value || '').trim();
        if (!name) { toast('先填一个称呼，或直接跳过。', 'error'); nameInput.focus(); return; }
        if (window.NexusIdentity) window.NexusIdentity.setName(name);
        else store.set('nexus.v8.profile.name', name);
      }
      if (step === 2) { finish(); return; }
      step = Math.min(2, step + 1);
      paintStep();
    }
    backBtn.addEventListener('click', () => { step = Math.max(0, step - 1); paintStep(); });
    nextBtn.addEventListener('click', next);
    skipBtn.addEventListener('click', () => close(true));
    overlay.addEventListener('mousedown', e => { if (e.target === overlay) close(true); });
    document.addEventListener('keydown', e => {
      if (overlay.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(true); }
    });
    goalsBox.addEventListener('click', e => {
      const btn = e.target.closest('[data-onboard-goal]');
      if (btn) pickGoal(btn.getAttribute('data-onboard-goal'));
    });
    nameInput.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter') { e.preventDefault(); next(); }
    });
    memoInput.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); finish(); }
    });
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('onboarding-open');
    paintStep();
    release = trapFocus(box, document.activeElement);
  }

  function initPWA() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol === 'file:') return;
    const swUrl = new URL('../sw.js', CORE_URL).href;
    // 首次安装时 controller 为空；之后被新版本接管才需要提示刷新
    const hadController = !!navigator.serviceWorker.controller;
    const warmXuanjiSW = () => {
      navigator.serviceWorker.ready.then(r => {
        const target = navigator.serviceWorker.controller || (r && r.active);
        if (target) target.postMessage({ type: 'WARM_XUANJI' });
      }).catch(() => {});
    };
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      warmXuanjiSW();
      toast('新版本已就绪，刷新页面即可加载最新内容。', 'ok', 7000);
    });
    window.addEventListener('load', () => {
      // updateViaCache:'none' 是必需的：sw.js 用 importScripts 读 assets/version.js，
      // 默认 'imports' 会让浏览器直接吃 HTTP 缓存里的旧版本号，升版后新 SW 仍算出旧 cache 名，
      // 结果就是"新 SW 装上了，旧缓存却永远清不掉"。
      navigator.serviceWorker.register(swUrl, { updateViaCache: 'none' }).then(reg => {
        // 让新版本尽快接管；旧缓存由 sw.js 的版本号清理。
        // 离线时 update() 会 reject；这是预期网络失败，不能落到全局异常兜底里。
        reg.update().catch(() => {});
        // 子应用不阻塞安装，页面空闲后让 SW 后台补齐三件套，首次离线也能直接进。
        warmXuanjiSW();
      }).catch(() => {});
    });
  }
  function initInstall() {
    let prompt = null;
    window.addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      prompt = e;
      window.__nexusInstallPrompt = e;
      if (store.get('nexus.v8.installDismissed', '') === '1') return;
      if (document.getElementById('installBar')) return;
      const bar = document.createElement('div');
      bar.id = 'installBar';
      bar.className = 'install-bar';
      bar.innerHTML = '<span>把 NEXUS 装到桌面，断网也能打开</span><button type="button" id="installNow">安装</button><button type="button" class="close" id="installClose" aria-label="关闭">×</button>';
      document.body.appendChild(bar);
      bar.querySelector('#installNow').addEventListener('click', async () => {
        if (!prompt) return;
        prompt.prompt();
        try { await prompt.userChoice; } catch (e) {}
        prompt = null; bar.remove();
      });
      bar.querySelector('#installClose').addEventListener('click', () => {
        store.set('nexus.v8.installDismissed', '1'); bar.remove();
      });
    });
    window.addEventListener('appinstalled', () => {
      window.__nexusInstallPrompt = null;
      const bar = document.getElementById('installBar');
      if (bar) bar.remove();
      toast('已安装 NEXUS，可离线打开', 'ok');
    });
  }

  // ---------- 全站快速捕获条 ----------
  let captureRelease = null;
  let captureTrigger = null;
  function initCapture() {
    if (document.getElementById('captureLayer')) return;
    const layer = document.createElement('div');
    layer.className = 'capture-layer';
    layer.id = 'captureLayer';
    layer.hidden = true;
    layer.innerHTML = '<div class="capture-box" role="dialog" aria-modal="true" aria-labelledby="captureTitle">' +
      '<div class="capture-head"><div><span class="card-kicker">QUICK CAPTURE</span><h2 id="captureTitle">快速捕获</h2></div>' +
      '<button class="icon-btn" id="captureClose" type="button" aria-label="关闭快速捕获">×</button></div>' +
      '<p class="capture-hint" id="captureSource">当前页面</p>' +
      '<textarea class="capture-input" id="captureInput" rows="3" maxlength="4000" placeholder="记一条想法、链接或待办，Ctrl+Enter 保存…" aria-label="捕获内容"></textarea>' +
      '<div class="capture-foot"><span class="mini-note" id="captureCount">0 / 4000</span><div class="mini-actions">' +
        '<button class="btn ghost sm" id="captureCancel" type="button">取消</button>' +
        '<button class="btn soft sm" id="captureAsk" type="button">存下并问 AI</button>' +
        '<button class="btn sm" id="captureSave" type="button">存便签</button>' +
      '</div></div></div>';
    document.body.appendChild(layer);
    const input = document.getElementById('captureInput');
    const count = document.getElementById('captureCount');
    const source = document.getElementById('captureSource');
    function paintCount() { if (count) count.textContent = String(input.value.length) + ' / 4000'; }
    function close() {
      layer.classList.remove('show');
      layer.hidden = true;
      layer.setAttribute('aria-hidden', 'true');
      if (captureRelease) { captureRelease(); captureRelease = null; }
      const back = captureTrigger;
      captureTrigger = null;
      if (back && back.focus) { try { back.focus(); } catch (e) {} }
    }
    function open(prefill) {
      if (window.NexusPalette) window.NexusPalette.close();
      captureTrigger = captureTrigger || document.activeElement;
      layer.hidden = false;
      layer.setAttribute('aria-hidden', 'false');
      input.value = String(prefill || '');
      paintCount();
      if (source) source.textContent = (document.title || pageKey()) + ' · ' + location.pathname;
      requestAnimationFrame(function () { layer.classList.add('show'); input.focus(); input.setSelectionRange(input.value.length, input.value.length); });
      if (captureRelease) { captureRelease(); captureRelease = null; }
      captureRelease = trapFocus(layer.querySelector('.capture-box'), captureTrigger);
    }
    function save(thenAsk) {
      const text = input.value.trim();
      if (!text) { toast('先写点内容再保存。', 'error'); input.focus(); return; }
      const item = capture(text, { source: 'capture', sourcePage: location.pathname, sourceTitle: document.title });
      if (!item) return;
      toast('已存入便签时间线', 'ok', 2200);
      close();
      if (thenAsk) location.href = PREFIX + 'ai.html?ask=' + encodeURIComponent(text);
    }
    input.addEventListener('input', paintCount);
    input.addEventListener('keydown', function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(false); }
      if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    document.getElementById('captureSave').addEventListener('click', function () { save(false); });
    document.getElementById('captureAsk').addEventListener('click', function () { save(true); });
    document.getElementById('captureCancel').addEventListener('click', close);
    document.getElementById('captureClose').addEventListener('click', close);
    layer.addEventListener('mousedown', function (e) { if (e.target === layer) close(); });
    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        if (!layer.hidden) { close(); return; }
        const selection = String(window.getSelection ? window.getSelection().toString() : '').trim();
        open(selection);
      }
      if (e.key === 'Escape' && !layer.hidden) { e.preventDefault(); close(); }
    });
    window.NexusCapture = { open: open, close: close, isOpen: function () { return !layer.hidden; } };
  }

  function initVisit() {
    const page = pageKey();
    const key = KEYS.visit + page;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      // 访问经验：每个页面每天最多 1 次，全站每天最多 5 次，避免刷页面。
      const todayItems = getTodayExpItems();
      const visits = todayItems.filter(item => String(item.key).indexOf('visit:') === 0).length;
      if (visits < 5) settleExp('访问 ' + page, 1, { key: 'visit:' + page, dailyLimit: 1, silent: true });
    }
    trackTool();
    unlock('first', true);
  }


  function initParticlesToggle() {
    const btn = document.getElementById('particlesToggle');
    if (!btn) return;
    const on = store.get('nexus.v8.particles', 'on') === 'on';

    function apply(now, quiet) {
      store.set('nexus.v8.particles', now ? 'on' : 'off');
      document.body.classList.toggle('no-particles', !now);
      if (window.NexusStars) {
        const light = document.body.classList.contains('theme-light');
        if (now && !light) window.NexusStars.start(); else window.NexusStars.stop();
      } else {
        const canvas = document.getElementById('starfield');
        if (canvas) canvas.style.display = now ? '' : 'none';
      }
      if (!quiet) toast(now ? '粒子背景已开启' : '粒子背景已关闭');
    }

    if (btn.type === 'checkbox') {
      btn.checked = on;
      btn.addEventListener('change', () => { apply(btn.checked, false); });
      return;
    }
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.addEventListener('click', () => {
      const now = store.get('nexus.v8.particles', 'on') !== 'on';
      btn.classList.toggle('on', now);
      btn.setAttribute('aria-pressed', now ? 'true' : 'false');
      apply(now, false);
    });
  }

  window.Nexus = {
    PREFIX,
    esc,
    pad,
    store,
    toast,
    copyText,
    safeUrl,
    share: { buildUrl: shareBuildUrl, decodeHash: shareDecodeHash, decodeSearch: shareDecodeSearch, open: shareOpen, maxBody: SHARE_MAX_BODY },
    openExternal,
    trackTool,
    getRecentTools,
    fortune,
    getExp,
    addExp,
    settleExp,
    getTodayExp,
    getTodayExpItems,
    readExpLedger,
    expCap: EXP_DAILY_CAP,
    bus: NexusBus,
    writeStore: NexusStore,
    favorites,
    checkin,
    capture,
    searchIndex,
    ensureResources,
    commands: COMMANDS,
    intelId,
    flags,
    flagOn,
    unlock,
    levelFor,
    renderLevel,
    memoGet,
    memoSet,
    memoTime,
    memoList,
    memoAdd,
    memoUpdate,
    memoRemove,
    memoPin,
    trapFocus,
    pageKey,
    achievements: ACHIEVEMENTS,
    keys: KEYS,
    toastTimer
  };

  // 未捕获异常兜底：过去这类错误只出现在控制台，用户看到的是"点了没反应"。
  // 只记录、只在本次会话第一次提示，避免刷屏；资源加载失败（img/script）不计入。
  function initErrorGuard() {
    if (window.__nexusErrorGuard) return;
    window.__nexusErrorGuard = true;
    let shown = false;
    function record(kind, message, where) {
      try {
        const list = store.json(KEYS.errorLog, []);
        const arr = Array.isArray(list) ? list : [];
        arr.unshift({
          kind: kind,
          message: String(message || '').slice(0, 240),
          where: String(where || '').slice(0, 180),
          at: Date.now()
        });
        store.setJSON(KEYS.errorLog, arr.slice(0, 20));
      } catch (e) {}
      if (shown) return;
      shown = true;
      toast('页面出现了一个异常，已记录到本机（个人中枢 → 本地设置可查看）；刷新通常即可恢复。', 'error', 4200);
    }
    window.addEventListener('error', function (e) {
      if (e && e.target && e.target !== window && e.target.tagName) return;
      const file = e && e.filename ? e.filename.split('/').pop() : '';
      record('error', (e && e.message) || '未知错误', file + ':' + ((e && e.lineno) || 0));
    });
    window.addEventListener('unhandledrejection', function (e) {
      const r = e && e.reason;
      record('promise', (r && (r.message || r)) || '未处理的 Promise 拒绝', 'promise');
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    ensureSchema();
    ensureChrome();
    initStars();
    initPalette();
    initCapture();
    initSelectionTools();
    initPWA();
    initErrorGuard();
    initInstall();
    initOnboarding();
    initVisit();
    initParticlesToggle();
    renderLevel();
    if (document.body.classList.contains('page-index')) {
      setTimeout(() => { if (window.Nexus && window.Nexus.toast && !store.get('nexus.v8.welcome', '')) { store.set('nexus.v8.welcome', '1'); } }, 500);
    }
  });
})();

