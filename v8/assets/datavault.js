/* NEXUS · Data vault
   Export/import only NEXUS-owned localStorage keys; PWA cache management. */
(function () {
  'use strict';

  var EXTRA_KEYS = ['xj_history', 'bz_history', 'my_birth', 'xj_theme'];
  var LAST_BACKUP = 'nexus.v8.datavault.lastbackup';
  var pendingImport = null;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, type) {
    if (window.Nexus && window.Nexus.toast) window.Nexus.toast(msg, type || '');
  }
  function bytes(n) {
    if (!Number.isFinite(n) || n <= 0) return '0 B';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }
  function ownedKey(key) {
    return String(key || '').indexOf('nexus.') === 0 || EXTRA_KEYS.indexOf(key) !== -1;
  }
  function allKeys() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (ownedKey(k)) out.push(k);
      }
    } catch (e) {}
    return out.sort();
  }
  function keySize(k) {
    try { return (String(k).length + String(localStorage.getItem(k) || '').length) * 2; } catch (e) { return 0; }
  }
  function totalSize() {
    return allKeys().reduce(function (sum, k) { return sum + keySize(k); }, 0);
  }
  function appendDownload(filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
  }
  function stamp() {
    var d = new Date();
    function p(n) { return String(n).padStart(2, '0'); }
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds());
  }
  function buildPayload() {
    var keys = {};
    allKeys().forEach(function (k) { try { keys[k] = localStorage.getItem(k); } catch (e) {} });
    return {
      app: 'NEXUS',
      version: self.NEXUS_VERSION || 'unknown',
      exportedAt: new Date().toISOString(),
      origin: location.origin,
      keyCount: Object.keys(keys).length,
      approxBytes: totalSize(),
      keys: keys
    };
  }
  function exportAll() {
    // 全量导出是本站唯一"一次带走全部私密原文"的动作：必须先点名敏感清单并确认，取消则不出文件。
    var countOf = function (k) {
      try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v.length : 0; } catch (e) { return 0; }
    };
    var msg = '全量导出包含私密原文：\n'
      + '· 便签 ' + countOf('nexus.v8.memo.v2') + ' 条\n'
      + '· AI 对话 ' + countOf('nexus.ai.chats.v8') + ' 条\n'
      + '· 社区帖 ' + countOf('nexus.v8.community.posts') + ' 条、草稿 ' + countOf('nexus.v8.community.drafts') + ' 条\n'
      + '· 玄机生辰与排盘历史、加密便签密文\n\n'
      + '备份是普通 JSON（非加密），请勿上传公共网盘或转发他人。确认继续导出？';
    if (!window.confirm(msg)) { toast('已取消导出。', 'warn'); return; }
    var payload = buildPayload();
    appendDownload('nexus-backup-' + stamp() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    try { localStorage.setItem(LAST_BACKUP, new Date().toISOString()); } catch (e) {}
    var status = $('vaultStatus');
    if (status) status.textContent = 'EXPORTED';
    renderStats();
    toast('已导出 ' + payload.keyCount + ' 个键。', 'ok');
  }
  function exportNotes() {
    var list = window.Nexus && window.Nexus.memoList ? window.Nexus.memoList() : [];
    if (!list.length) { toast('还没有便签可导出。', 'warn'); return; }
    var lines = ['# NEXUS 便签备份', '', '- 导出时间: ' + new Date().toLocaleString('zh-CN'), '- 条数: ' + list.length, ''];
    list.forEach(function (m, i) {
      lines.push('## ' + (i + 1) + '. ' + (m.tags && m.tags.length ? '[' + m.tags.join(' · ') + '] ' : ''));
      lines.push('');
      lines.push(String(m.text || '').replace(/\r\n/g, '\n'));
      lines.push('');
      lines.push('> ' + new Date(Number(m.createdAt) || Date.now()).toLocaleString('zh-CN'));
      lines.push('');
    });
    appendDownload('nexus-notes-' + stamp() + '.md', lines.join('\n'), 'text/markdown;charset=utf-8');
    toast('便签已导出。', 'ok');
  }

  function renderTable() {
    var body = $('vaultTable');
    var empty = $('vaultTableEmpty');
    var count = $('vaultKeyCount');
    if (!body) return;
    var q = ($('vaultSearch') && $('vaultSearch').value || '').trim().toLowerCase();
    var keys = allKeys().filter(function (k) { return !q || k.toLowerCase().indexOf(q) !== -1; });
    if (count) count.textContent = keys.length + ' KEYS';
    body.innerHTML = keys.slice(0, 300).map(function (k) {
      var raw = '';
      try { raw = localStorage.getItem(k) || ''; } catch (e) {}
      var preview = raw.replace(/\s+/g, ' ').slice(0, 120);
      return '<tr><td>' + esc(k) + '</td><td>' + bytes(keySize(k)) + '</td><td title="' + esc(preview) + '">' + esc(preview) + '</td></tr>';
    }).join('');
    if (empty) empty.hidden = keys.length !== 0;
  }

  function renderStats() {
    var keys = allKeys();
    var keyNode = $('vaultStatKeys');
    var sizeNode = $('vaultStatSize');
    var backupNode = $('vaultStatBackup');
    if (keyNode) keyNode.textContent = String(keys.length);
    if (sizeNode) sizeNode.textContent = bytes(totalSize());
    if (backupNode) {
      var last = '';
      try { last = localStorage.getItem(LAST_BACKUP) || ''; } catch (e) {}
      backupNode.textContent = last ? new Date(last).toLocaleDateString('zh-CN') : '从未';
    }
    renderTable();
    renderHealth();
  }

  function renderHealth() {
    try {
      var memos = window.Nexus && window.Nexus.memoList ? window.Nexus.memoList().length : 0;
      var favs = window.Nexus && window.Nexus.favorites ? window.Nexus.favorites.count() : 0;
      var chats = 0;
      var posts = 0;
      var tools = 0;
      var xuanji = 0;
      try { chats = (JSON.parse(localStorage.getItem('nexus.ai.chats.v8') || '[]') || []).length; } catch (e) {}
      try { posts = (JSON.parse(localStorage.getItem('nexus.v8.community.posts') || '[]') || []).length; } catch (e) {}
      try { tools = (JSON.parse(localStorage.getItem('nexus.v8.recent.tools') || '[]') || []).length; } catch (e) {}
      try { xuanji = (JSON.parse(localStorage.getItem('xj_history') || '[]') || []).length; } catch (e) {}
      if ($('vaultNotes')) $('vaultNotes').textContent = String(memos);
      if ($('vaultFavs')) $('vaultFavs').textContent = String(favs);
      if ($('vaultChats')) $('vaultChats').textContent = String(chats);
      if ($('vaultPosts')) $('vaultPosts').textContent = String(posts);
      if ($('vaultTools')) $('vaultTools').textContent = String(tools);
      if ($('vaultXuanji')) $('vaultXuanji').textContent = String(xuanji);
    } catch (e) {}
  }

  async function renderQuota() {
    var text = $('vaultQuotaText');
    var badge = $('vaultQuotaBadge');
    var bar = $('vaultQuotaBar');
    if (!navigator.storage || !navigator.storage.estimate) {
      if (text) text.textContent = '当前浏览器不支持存储估算；localStorage 约 ' + bytes(totalSize()) + '。';
      if (badge) badge.textContent = 'LOCAL';
      return;
    }
    try {
      var est = await navigator.storage.estimate();
      var usage = est.usage || 0;
      var quota = est.quota || 0;
      var pct = quota ? Math.min(100, Math.round(usage / quota * 1000) / 10) : 0;
      if (text) text.textContent = '浏览器合计使用 ' + bytes(usage) + ' / 配额 ' + bytes(quota) + '（含缓存、IndexedDB 等）。NEXUS localStorage 约 ' + bytes(totalSize()) + '。';
      if (badge) badge.textContent = pct + '%';
      if (bar) bar.style.width = pct + '%';
    } catch (e) {
      if (text) text.textContent = '存储估算失败；localStorage 约 ' + bytes(totalSize()) + '。';
    }
  }

  async function renderCache() {
    var host = $('cacheList');
    var stat = $('vaultStatCache');
    if (!host) return;
    if (!window.caches) {
      host.innerHTML = '<p class="ws-mini">当前环境不支持 Cache Storage。</p>';
      if (stat) stat.textContent = '—';
      return;
    }
    try {
      var names = await caches.keys();
      var rows = [];
      for (var i = 0; i < names.length; i++) {
        var name = names[i];
        var count = 0;
        try { count = (await caches.open(name).then(function (c) { return c.keys(); })).length; } catch (e) {}
        rows.push({ name: name, count: count, owned: name.indexOf('nexus') === 0 });
      }
      if (stat) stat.textContent = String(rows.reduce(function (s, x) { return s + x.count; }, 0));
      host.innerHTML = rows.length ? rows.map(function (r) {
        return '<div class="ws-data-card"><span>' + (r.owned ? 'NEXUS' : 'OTHER') + '</span><b>' + r.count + '</b><small>' + esc(r.name) + '</small></div>';
      }).join('') : '<p class="ws-mini">没有缓存。</p>';
    } catch (e) {
      host.innerHTML = '<p class="ws-mini">缓存读取失败。</p>';
    }
  }

  async function clearNexusCache() {
    if (!window.caches) { toast('当前环境不支持缓存管理。', 'warn'); return; }
    try {
      var names = await caches.keys();
      var targets = names.filter(function (n) { return n.indexOf('nexus') === 0; });
      if (!targets.length) { toast('没有 NEXUS 缓存可清理。', 'ok'); return; }
      await Promise.all(targets.map(function (n) { return caches.delete(n); }));
      toast('已清理 ' + targets.length + ' 个 NEXUS 缓存。', 'ok');
      renderCache();
      renderQuota();
    } catch (e) {
      toast('清理失败：' + ((e && e.message) || '未知错误'), 'error');
    }
  }

  function readImport(file) {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast('导入文件超过 10 MB，已拒绝。', 'error'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(String(reader.result || ''));
        if (!data || data.app !== 'NEXUS' || !data.keys || typeof data.keys !== 'object' || Array.isArray(data.keys)) {
          throw new Error('不是 NEXUS 备份文件');
        }
        var keys = {};
        Object.keys(data.keys).forEach(function (k) {
          if (ownedKey(k) && typeof data.keys[k] === 'string') keys[k] = data.keys[k];
        });
        var count = Object.keys(keys).length;
        if (!count) throw new Error('没有可导入的 NEXUS 键');
        pendingImport = { keys: keys, meta: data };
        var preview = $('importPreview');
        var badge = $('importBadge');
        var summary = $('importSummary');
        if (preview) preview.hidden = false;
        if (badge) badge.textContent = count + ' KEYS';
        if (summary) summary.textContent = '导出于 ' + (data.exportedAt ? new Date(data.exportedAt).toLocaleString('zh-CN') : '未知时间') + '；将合并 ' + count + ' 个键。同名键会被覆盖。';
        var status = $('vaultStatus');
        if (status) status.textContent = 'PREVIEW';
      } catch (e) {
        pendingImport = null;
        toast('导入文件无法识别：' + ((e && e.message) || '格式错误'), 'error', 4200);
      }
    };
    reader.onerror = function () { toast('文件读取失败。', 'error'); };
    reader.readAsText(file, 'utf-8');
  }

  function applyImport() {
    if (!pendingImport) return;
    if ($('importBackupFirst') && $('importBackupFirst').checked) exportAll();
    var ok = 0;
    var fail = 0;
    Object.keys(pendingImport.keys).forEach(function (k) {
      try { localStorage.setItem(k, pendingImport.keys[k]); ok++; } catch (e) { fail++; }
    });
    pendingImport = null;
    var preview = $('importPreview');
    if (preview) preview.hidden = true;
    var status = $('vaultStatus');
    if (status) status.textContent = fail ? 'PARTIAL' : 'IMPORTED';
    renderStats();
    renderQuota();
    toast('导入完成：' + ok + ' 个键' + (fail ? '，' + fail + ' 个失败' : '') + '。刷新页面后全站生效。', fail ? 'warn' : 'ok', 5200);
  }

  function cancelImport() {
    pendingImport = null;
    var preview = $('importPreview');
    if (preview) preview.hidden = true;
    var status = $('vaultStatus');
    if (status) status.textContent = 'READY';
  }

  function updateWipeState() {
    var input = $('wipeConfirm');
    var btn = $('wipeBtn');
    if (btn) btn.disabled = !input || input.value.trim() !== 'DELETE';
  }

  function wipeAll() {
    var input = $('wipeConfirm');
    if (!input || input.value.trim() !== 'DELETE') return;
    if ($('wipeBackupFirst') && $('wipeBackupFirst').checked) exportAll();
    var keys = allKeys();
    keys.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
    var status = $('vaultStatus');
    if (status) status.textContent = 'WIPED';
    if (input) input.value = '';
    updateWipeState();
    renderStats();
    renderQuota();
    toast('已清除 ' + keys.length + ' 个 NEXUS 键。刷新页面后生效。', 'warn', 5200);
  }

  function init() {
    var exportBtn = $('exportBtn');
    var exportBtn2 = $('exportBtn2');
    if (exportBtn) exportBtn.addEventListener('click', exportAll);
    if (exportBtn2) exportBtn2.addEventListener('click', exportAll);
    var notesBtn = $('exportNotesBtn');
    if (notesBtn) notesBtn.addEventListener('click', exportNotes);
    var importFile = $('importFile');
    if (importFile) importFile.addEventListener('change', function () {
      readImport(importFile.files && importFile.files[0]);
      importFile.value = '';
    });
    var apply = $('applyImportBtn');
    if (apply) apply.addEventListener('click', applyImport);
    var cancel = $('cancelImportBtn');
    if (cancel) cancel.addEventListener('click', cancelImport);
    var search = $('vaultSearch');
    if (search) search.addEventListener('input', renderTable);
    var refresh = $('refreshVaultBtn');
    if (refresh) refresh.addEventListener('click', function () { renderStats(); renderQuota(); renderCache(); });
    var clearCache = $('clearCacheBtn');
    if (clearCache) clearCache.addEventListener('click', clearNexusCache);
    var wipeInput = $('wipeConfirm');
    if (wipeInput) wipeInput.addEventListener('input', updateWipeState);
    var wipe = $('wipeBtn');
    if (wipe) wipe.addEventListener('click', wipeAll);
    updateWipeState();
    renderStats();
    renderQuota();
    renderCache();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

