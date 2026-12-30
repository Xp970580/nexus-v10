/* NEXUS V9 · 资源页检索 + 公开资源索引 v1.2 */
(function () {
  'use strict';

  const engines = {
    github: 'https://github.com/search?q=',
    mdn: 'https://developer.mozilla.org/zh-CN/search?q=',
    arxiv: 'https://arxiv.org/search/?query=',
    bing: 'https://www.bing.com/search?q='
  };

  const DATA = Array.isArray(window.NEXUS_RESOURCES) ? window.NEXUS_RESOURCES : [];
  const ARCHIVE_KEY = 'nexus.v8.vault.archived';
  const DEAD_KEY = 'nexus.v8.vault.dead';
  const PAGE_SIZE = 12;
  const CATEGORY_ICON = { '学习': '📚', '学术': '∑', '电子书': '📖', '工具': '🧰', '素材': '🎨', '资料': '▤' };
  const NETDISK_HOSTS = ['pan.baidu.com', 'pan.quark.cn', 'www.alipan.com', 'aliyundrive.com', 'www.aliyundrive.com', '115.com', 'drive.uc.cn'];

  const state = { q: '', category: 'all', platform: 'all', status: 'all', scene: 'all', limit: PAGE_SIZE, mine: false };
  let currentDetailId = '';
  let drawerTimer = 0;
  let drawerFocusTimer = 0;
  let drawerRelease = null;
  let drawerTrigger = null;

  function $(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function readSet(key) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (e) { return new Set(); }
  }
  function writeSet(key, set) {
    try { localStorage.setItem(key, JSON.stringify(Array.from(set))); } catch (e) {}
  }
  function readArchived() {
    if (window.Nexus && window.Nexus.favorites) {
      const list = window.Nexus.favorites.all().resources || [];
      return new Set(list.map(item => String(item.id)));
    }
    return readSet(ARCHIVE_KEY);
  }

  function toast(text, kind) {
    if (window.Nexus && window.Nexus.toast) window.Nexus.toast(text, kind || 'ok');
  }
  function safeUrl(raw) {
    const url = String(raw || '').trim();
    if (window.Nexus && window.Nexus.safeUrl) return window.Nexus.safeUrl(url);
    return /^https?:\/\//i.test(url) ? url : '';
  }
  function isNetdiskItem(item) {
    return /(百度网盘|夸克|阿里云盘|阿里|115|UC网盘)/i.test(String(item && item.platform || ''));
  }
  function validatedUrl(item, field) {
    const raw = safeUrl(field ? item[field] : item.url);
    if (!raw) return '';
    try {
      const host = new URL(raw).hostname.toLowerCase();
      if (isNetdiskItem(item) && !NETDISK_HOSTS.some(allowed => host === allowed || host.slice(-(allowed.length + 1)) === '.' + allowed)) return '';
      return raw;
    } catch (e) { return ''; }
  }
  function fallbackCopy(value) {
    try {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    const value = String(text || '');
    if (!value) return Promise.resolve(false);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(value).then(() => true).catch(() => fallbackCopy(value));
    }
    return Promise.resolve(fallbackCopy(value));
  }
  function statusOf(item, archived, dead) {
    if (dead.has(item.id)) return '已标记失效';
    if (archived.has(item.id)) return '已收藏';
    return '仅索引';
  }
  function statusClass(item, archived, dead) {
    if (dead.has(item.id)) return ' is-dead';
    if (archived.has(item.id)) return ' is-archived';
    return '';
  }
  function verifyText(item) {
    return item.lastVerifiedAt ? String(item.lastVerifiedAt) : '待复验';
  }
  function mineItems(archived, dead) {
    return DATA.filter(item => archived.has(item.id) || dead.has(item.id));
  }

  function initSearch() {
    const form = $('resourceSearch');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = $('resourceQuery').value.trim();
      if (!query) { $('resourceQuery').focus(); return; }
      const type = $('resourceEngine').value;
      let url = (engines[type] || engines.bing) + encodeURIComponent(query);
      if (type === 'github') url += '&type=repositories';
      if (type === 'arxiv') url += '&searchtype=all';
      if (window.Nexus) {
        window.Nexus.openExternal(url, '检索');
        window.Nexus.addExp(2, '检索资源');
        window.Nexus.unlock('resource', true);
      } else {
        window.open(url, '_blank');
      }
    });
  }

  function fillFilters() {
    const category = $('vaultCategory');
    const platform = $('vaultPlatform');
    if (!category || !platform) return;
    const categories = Array.from(new Set(DATA.map(item => item.category).filter(Boolean))).sort();
    const platforms = Array.from(new Set(DATA.map(item => item.platform).filter(Boolean))).sort();
    categories.forEach(value => {
      const option = document.createElement('option');
      option.value = value; option.textContent = value;
      category.appendChild(option);
    });
    platforms.forEach(value => {
      const option = document.createElement('option');
      option.value = value; option.textContent = value;
      platform.appendChild(option);
    });
  }

  function filtered(archived, dead) {
    const q = state.q.trim().toLowerCase();
    return DATA.filter(item => {
      if (state.category !== 'all' && item.category !== state.category) return false;
      if (state.platform !== 'all' && item.platform !== state.platform) return false;
      if (state.status === 'archived' && !archived.has(item.id)) return false;
      if (state.status === 'dead' && !dead.has(item.id)) return false;
      if (state.status === 'indexed' && (archived.has(item.id) || dead.has(item.id))) return false;
      if (state.scene !== 'all' && sceneOf(item) !== state.scene) return false;
      if (!q) return true;
      const haystack = [item.title, item.desc, item.category, item.platform, item.note]
        .concat(item.tags || []).join(' ').toLowerCase();
      return haystack.indexOf(q) >= 0;
    });
  }

  function sceneOf(item) {
    const c = String(item && item.category || '');
    if (c === '学习') return '学习';
    if (c === '学术') return '研究';
    if (c === '工具') return '找工具';
    if (c === '素材') return '做设计';
    if (c === '电子书') return '阅读';
    return '查资料';
  }

  function makeCard(item, archived, dead) {
    const safe = validatedUrl(item);
    const code = String(item.code || '').trim();
    const scene = sceneOf(item);
    const tags = (item.tags || []).slice(0, 3).map(tag => '<span>' + esc(tag) + '</span>').join('');
    const status = statusOf(item, archived, dead);
    const icon = item.icon || CATEGORY_ICON[item.category] || '▤';
    return '<article class="glass resource-card vault-card' + (dead.has(item.id) ? ' is-dead' : '') + '" data-id="' + esc(item.id) + '" data-scene="' + esc(scene) + '">' +
      '<div class="vault-top"><span class="vault-platform">' + esc(item.platform || '公开源') + '</span>' +
      '<span class="vault-status' + statusClass(item, archived, dead) + '">' + esc(status) + '</span></div>' +
      '<div class="r-mark">' + esc(icon) + '</div>' +
      '<h3><button class="vault-title-btn" type="button" data-detail="' + esc(item.id) + '">' + esc(item.title) + '</button></h3>' +
      '<p>' + esc(item.desc) + '</p>' +
      '<div class="vault-tags">' + tags + '<span class="plus-badge">' + esc(scene) + '</span></div>' +
      '<div class="vault-meta"><span>' + esc(item.category) + '</span><span>收录 ' + esc(item.updated || '—') + '</span></div>' +
      '<div class="vault-actions">' +
        (safe ? '<a class="r-link vault-open" href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer">打开资源 ↗</a>' : '<span class="vault-open disabled">链接待补充</span>') +
        (code ? '<button class="vault-act" type="button" data-copy="' + esc(code) + '">提取码 ' + esc(code) + '</button>' : '') +
        '<button class="vault-act' + (archived.has(item.id) ? ' is-on' : '') + '" type="button" data-archive="' + esc(item.id) + '">' + (archived.has(item.id) ? '已收藏' : '收藏到本机') + '</button>' +
        '<button class="vault-act' + (dead.has(item.id) ? ' is-danger' : '') + '" type="button" data-dead="' + esc(item.id) + '">' + (dead.has(item.id) ? '已标记失效' : '报告失效') + '</button>' +
      '</div></article>';
  }

  function updateMineBadge(archived, dead) {
    const btn = $('vaultMineBtn');
    if (!btn) return;
    const count = mineItems(archived, dead).length;
    btn.textContent = count ? '我的收藏 ' + count : '我的收藏';
  }

  function renderMine() {
    const mine = $('vaultMine');
    const list = $('vaultMineList');
    if (!mine || !list) return;
    const archived = readArchived();
    const dead = readSet(DEAD_KEY);
    const items = mineItems(archived, dead);
    updateMineBadge(archived, dead);
    const hint = $('vaultMineHint');
    if (hint) hint.textContent = items.length ? '本机共 ' + items.length + ' 条标记；不保存文件、不上传。' : '还没有标记。回到索引，点“收藏到本机”或“报告失效”。';
    list.innerHTML = items.length ? items.map(item => {
      const safe = validatedUrl(item);
      const stateText = statusOf(item, archived, dead);
      return '<div class="vault-mine-row">' +
        '<div class="vault-mine-main"><b>' + esc(item.title) + '</b><span>' + esc(item.platform || '公开源') + ' · ' + esc(item.category) + ' · ' + esc(stateText) + '</span></div>' +
        '<div class="vault-mine-ops">' +
          '<button class="vault-mini" type="button" data-mine-detail="' + esc(item.id) + '">详情</button>' +
          (safe ? '<a class="vault-mini" href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer">打开</a>' : '') +
          '<button class="vault-mini" type="button" data-mine-remove="' + esc(item.id) + '">移除</button>' +
        '</div></div>';
    }).join('') : '<div class="feed-empty">本机还没有收藏记录。只记录你主动标记的资源，不会自动抓取。</div>';
    mine.hidden = false;
    const toolbar = $('vaultToolbar'); if (toolbar) toolbar.hidden = true;
    const grid = $('vaultGrid'); if (grid) grid.hidden = true;
    const empty = $('vaultEmpty'); if (empty) empty.hidden = true;
    const more = $('vaultMore'); if (more) more.hidden = true;
  }

  // 空状态要能回答"是谁把结果筛没了"，否则用户只知道"没有匹配"，不知道该改哪一条。
  const STATUS_LABEL = { indexed: '已索引', archived: '已收藏', dead: '已失效' };
  function activeFilters() {
    const parts = [];
    const q = state.q.trim();
    if (q) parts.push('关键词「' + q + '」');
    if (state.category !== 'all') parts.push('分类「' + state.category + '」');
    if (state.platform !== 'all') parts.push('平台「' + state.platform + '」');
    if (state.status !== 'all') parts.push('状态「' + (STATUS_LABEL[state.status] || state.status) + '」');
    if (state.scene !== 'all') parts.push('场景「' + state.scene + '」');
    return parts;
  }
  function renderEmptyState() {
    const empty = $('vaultEmpty');
    if (!empty) return;
    const parts = activeFilters();
    if (!parts.length) {
      empty.innerHTML = '当前没有可显示的资源。';
      return;
    }
    empty.innerHTML = '当前条件没有命中：' + esc(parts.join(' ＋ ')) + '。全库共 ' + DATA.length +
      ' 条，逐个去掉条件通常就能找到。<button class="btn ghost sm" type="button" data-vault-clear>清除全部条件</button>';
  }

  function render() {
    const grid = $('vaultGrid');
    if (!grid) return;
    if (state.mine) { renderMine(); return; }
    const mine = $('vaultMine'); if (mine) mine.hidden = true;
    const toolbar = $('vaultToolbar'); if (toolbar) toolbar.hidden = false;
    grid.hidden = false;
    const archived = readArchived();
    const dead = readSet(DEAD_KEY);
    const all = filtered(archived, dead);
    const visible = all.slice(0, state.limit);
    grid.innerHTML = visible.map(item => makeCard(item, archived, dead)).join('');
    const count = $('vaultCount');
    if (count) count.textContent = all.length + ' PICKS';
    updateMineBadge(archived, dead);
    const empty = $('vaultEmpty');
    if (empty) {
      empty.hidden = all.length !== 0;
      if (!all.length) renderEmptyState();
    }
    const more = $('vaultMore');
    if (more) {
      more.hidden = all.length <= state.limit;
      more.textContent = '加载更多 · 还剩 ' + Math.max(0, all.length - state.limit) + ' 条';
    }
  }

  function openMine() {
    state.mine = true;
    render();
    const section = $('vaultTitle');
    if (section && section.scrollIntoView) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function closeMine() {
    state.mine = false;
    render();
  }

  function toggleArchive(id) {
    const item = DATA.find(entry => entry.id === id);
    if (window.Nexus && window.Nexus.favorites) {
      const on = window.Nexus.favorites.toggle('resources', id, {
        title: item ? item.title : id,
        sub: item ? (item.category + ' · ' + (item.platform || '公开源')) : '公开资源',
        href: 'resources.html'
      });
      if (on) {
        window.Nexus.settleExp('收藏资源', 1, { key: 'favorite-resource:' + id, dailyLimit: 3, silent: true });
        window.Nexus.unlock('resource', true);
      }
    } else {
      const archived = readSet(ARCHIVE_KEY);
      if (archived.has(id)) archived.delete(id); else archived.add(id);
      writeSet(ARCHIVE_KEY, archived);
      if (archived.has(id) && window.Nexus) {
        window.Nexus.addExp(1, '归档资源');
        window.Nexus.unlock('resource', true);
      }
    }
    render();
    if (currentDetailId === id) openDrawer(id);
  }
  function toggleDead(id) {
    const dead = readSet(DEAD_KEY);
    if (dead.has(id)) dead.delete(id); else dead.add(id);
    writeSet(DEAD_KEY, dead);
    render();
    if (currentDetailId === id) openDrawer(id);
    toast(dead.has(id) ? '已在本机标记失效；不会上传到服务器' : '已取消失效标记', 'ok');
  }

  function openDrawer(id, trigger) {
    const item = DATA.find(entry => entry.id === id);
    const drawer = $('vaultDrawer');
    const mask = $('vaultDrawerMask');
    if (!item || !drawer || !mask) return;
    currentDetailId = id;
    const archived = readArchived();
    const dead = readSet(DEAD_KEY);
    const safe = validatedUrl(item);
    const backup = validatedUrl(item, 'backupUrl');
    const code = String(item.code || '').trim();
    const status = statusOf(item, archived, dead);

    const source = $('vaultDrawerSource');
    if (source) source.textContent = (item.platform || '公开源') + ' / ' + (item.category || '资料');
    const title = $('vaultDrawerTitle');
    if (title) title.textContent = item.title || '资源详情';
    const meta = $('vaultDrawerMeta');
    if (meta) meta.innerHTML = '<span>收录 ' + esc(item.updated || '—') + '</span><span>验证 ' + esc(verifyText(item)) + '</span><span>' + esc(status) + '</span>';
    const summary = $('vaultDrawerSummary');
    if (summary) {
      const alts = DATA.filter(x => x.id !== item.id && x.category === item.category).slice(0, 2);
      const when = item.note || ('当你要找「' + (item.category || '公开资料') + '」相关的官方入口，并且愿意先核实来源时使用。');
      summary.innerHTML = '<p>' + esc(item.desc) + '</p>' +
        '<div class="vault-detail-tags">' + (item.tags || []).map(tag => '<span>' + esc(tag) + '</span>').join('') + '</div>' +
        '<p class="vault-detail-note"><b>什么时候用：</b>' + esc(when) + '</p>' +
        '<p class="vault-detail-note"><b>同类替代：</b>' + (alts.length ? alts.map(x => '<button class="plus-mini-btn" type="button" data-drawer-alt="' + esc(x.id) + '">' + esc(x.title) + '</button>').join(' ') : '这个分类暂时没有第二条。') + '</p>' +
        '<p class="vault-detail-note"><b>来源说明：</b>' + esc(item.note || '请以来源页面说明为准。') + '</p>';
    }
    const actions = $('vaultDrawerActions');
    if (actions) {
      actions.innerHTML = (safe ? '<a class="btn sm" href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer">打开资源 ↗</a>' : '<span class="vault-open disabled">链接待补充</span>') +
        (backup ? '<a class="btn ghost sm" href="' + esc(backup) + '" target="_blank" rel="noopener noreferrer">备用入口 ↗</a>' : '') +
        (code ? '<button class="btn ghost sm" type="button" data-drawer-copy="' + esc(code) + '">复制提取码 ' + esc(code) + '</button>' : '') +
        '<button class="btn ghost sm' + (archived.has(id) ? ' is-on' : '') + '" type="button" data-drawer-archive="' + esc(id) + '">' + (archived.has(id) ? '已收藏' : '收藏到本机') + '</button>' +
        '<button class="btn ghost sm' + (dead.has(id) ? ' is-danger' : '') + '" type="button" data-drawer-dead="' + esc(id) + '">' + (dead.has(id) ? '已标记失效' : '报告失效') + '</button>';
    }

    const wasHidden = drawer.hidden;
    clearTimeout(drawerTimer);
    clearTimeout(drawerFocusTimer);
    drawer.hidden = false;
    mask.hidden = false;
    drawer.setAttribute('aria-hidden', 'false');
    mask.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    if (wasHidden) drawerTrigger = trigger || document.activeElement;
    else if (trigger) drawerTrigger = trigger;
    // 关闭动画尚未结束时重新打开，hidden 仍是 false：必须补回 show，否则抽屉会停在屏幕外。
    const reveal = () => { drawer.classList.add('show'); mask.classList.add('show'); };
    if (wasHidden) requestAnimationFrame(reveal);
    else reveal();
    if (drawerRelease) { drawerRelease(); drawerRelease = null; }
    drawerFocusTimer = setTimeout(() => {
      const closeBtn = $('vaultDrawerClose');
      if (closeBtn) closeBtn.focus();
      drawerRelease = window.Nexus ? window.Nexus.trapFocus(drawer, drawerTrigger) : null;
    }, 30);
  }

  function closeDrawer() {
    const drawer = $('vaultDrawer');
    const mask = $('vaultDrawerMask');
    if (!drawer || !mask) return;
    clearTimeout(drawerTimer);
    clearTimeout(drawerFocusTimer);
    drawer.classList.remove('show');
    mask.classList.remove('show');
    drawer.setAttribute('aria-hidden', 'true');
    mask.setAttribute('aria-hidden', 'true');
    currentDetailId = '';
    drawerTimer = setTimeout(() => {
      drawer.hidden = true;
      mask.hidden = true;
      document.documentElement.style.overflow = '';
      if (drawerRelease) { drawerRelease(); drawerRelease = null; }
      else if (drawerTrigger && drawerTrigger.focus) { try { drawerTrigger.focus(); } catch (e) {} }
      drawerTrigger = null;
    }, 320);
  }

  function exportMine() {
    const archived = readArchived();
    const dead = readSet(DEAD_KEY);
    const rows = DATA.filter(item => archived.has(item.id) || dead.has(item.id)).map(item => ({
      id: item.id,
      title: item.title,
      category: item.category,
      platform: item.platform,
      url: validatedUrl(item),
      note: item.note || '',
      archived: archived.has(item.id),
      dead: dead.has(item.id)
    }));
    const payload = {
      format: 'nexus-vault-local',
      exportedAt: new Date().toISOString(),
      archived: rows.filter(item => item.archived),
      dead: rows.filter(item => item.dead)
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nexus-vault-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    toast('已导出本机收藏，不会上传', 'ok');
  }

  function clearMine() {
    if (!window.confirm('确定清空本机的收藏和失效标记吗？此操作不会影响资源本身。')) return;
    if (window.Nexus && window.Nexus.favorites) {
      window.Nexus.favorites.all().resources.slice().forEach(item => window.Nexus.favorites.remove('resources', item.id));
    }
    writeSet(ARCHIVE_KEY, new Set());
    writeSet(DEAD_KEY, new Set());
    render();
    toast('已清空本机收藏标记', 'ok');
  }

  function initVault() {
    const grid = $('vaultGrid');
    if (!grid) return;
    try {
      const pre = new URLSearchParams(location.search).get('q');
      if (pre) state.q = pre;
    } catch (e) {}
    fillFilters();
    if (window.Nexus && window.Nexus.favorites) window.Nexus.favorites.migrate();
    const query = $('vaultQuery');
    if (query && state.q) query.value = state.q;
    const toolbar = $('vaultToolbar');
    if (toolbar) toolbar.addEventListener('submit', (e) => { e.preventDefault(); });
    render();

    if (query) query.addEventListener('input', () => { state.q = query.value; state.limit = PAGE_SIZE; render(); });
    const category = $('vaultCategory');
    if (category) category.addEventListener('change', () => { state.category = category.value; state.limit = PAGE_SIZE; render(); });
    const platform = $('vaultPlatform');
    if (platform) platform.addEventListener('change', () => { state.platform = platform.value; state.limit = PAGE_SIZE; render(); });
    const status = $('vaultState');
    if (status) status.addEventListener('change', () => { state.status = status.value; state.limit = PAGE_SIZE; render(); });
    const reset = $('vaultReset');
    if (reset) reset.addEventListener('click', () => {
      state.q = ''; state.category = 'all'; state.platform = 'all'; state.status = 'all'; state.scene = 'all'; state.limit = PAGE_SIZE; state.mine = false;
      if (query) query.value = '';
      if (category) category.value = 'all';
      if (platform) platform.value = 'all';
      if (status) status.value = 'all';
      render();
    });
    const emptyBox = $('vaultEmpty');
    if (emptyBox) emptyBox.addEventListener('click', (e) => {
      if (!e.target.closest('[data-vault-clear]')) return;
      const btn = $('vaultReset');
      if (btn) btn.click();
    });
    const more = $('vaultMore');
    if (more) more.addEventListener('click', () => { state.limit += PAGE_SIZE; render(); });

    grid.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.dataset.detail) { openDrawer(button.dataset.detail, button); return; }
      if (button.dataset.copy) {
        copyText(button.dataset.copy).then(ok => {
          toast(ok ? '提取码已复制：' + button.dataset.copy : '复制失败，请手动选择提取码', ok ? 'ok' : 'error');
        });
        return;
      }
      if (button.dataset.archive) { toggleArchive(button.dataset.archive); return; }
      if (button.dataset.dead) { toggleDead(button.dataset.dead); }
    });

    const mineBtn = $('vaultMineBtn');
    if (mineBtn) mineBtn.addEventListener('click', () => { if (state.mine) closeMine(); else openMine(); });
    const mineClose = $('vaultMineClose');
    if (mineClose) mineClose.addEventListener('click', closeMine);
    const mineList = $('vaultMineList');
    if (mineList) mineList.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.dataset.mineDetail) { openDrawer(button.dataset.mineDetail, button); return; }
      if (button.dataset.mineRemove) {
        const id = button.dataset.mineRemove;
        const dead = readSet(DEAD_KEY);
        if (window.Nexus && window.Nexus.favorites) window.Nexus.favorites.remove('resources', id);
        dead.delete(id);
        writeSet(DEAD_KEY, dead);
        render();
        toast('已移除该资源的本机标记', 'ok');
      }
    });
    const exportBtn = $('vaultExport');
    if (exportBtn) exportBtn.addEventListener('click', exportMine);
    const clearBtn = $('vaultClear');
    if (clearBtn) clearBtn.addEventListener('click', clearMine);

    const drawerClose = $('vaultDrawerClose');
    if (drawerClose) drawerClose.addEventListener('click', closeDrawer);
    const drawerMask = $('vaultDrawerMask');
    if (drawerMask) drawerMask.addEventListener('click', closeDrawer);
    const drawerActions = $('vaultDrawerActions');
    if (drawerActions) drawerActions.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (!button) return;
      if (button.dataset.drawerCopy) {
        copyText(button.dataset.drawerCopy).then(ok => toast(ok ? '提取码已复制：' + button.dataset.drawerCopy : '复制失败，请手动选择提取码', ok ? 'ok' : 'error'));
      } else if (button.dataset.drawerArchive) {
        toggleArchive(button.dataset.drawerArchive);
      } else if (button.dataset.drawerDead) {
        toggleDead(button.dataset.drawerDead);
      } else if (button.dataset.drawerAlt) {
        openDrawer(button.dataset.drawerAlt, button);
      }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && currentDetailId) closeDrawer(); });
    document.addEventListener('nexus:favorite', (e) => { if (!e.detail || e.detail.type === 'resources') render(); });
    window.addEventListener('storage', (e) => { if (e.key === 'nexus.v8.favorites' || e.key === DEAD_KEY) render(); });
    window.NexusResources = {
      setScene: function (scene) {
        state.scene = scene && scene !== '全部' ? scene : 'all';
        state.limit = PAGE_SIZE;
        render();
      }
    };
  }

  document.addEventListener('DOMContentLoaded', () => {
    initSearch();
    initVault();
  });
})();
