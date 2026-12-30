/* NEXUS V9 · 个人中枢 */
(function () {
  'use strict';

  const NAME_KEY = 'nexus.v8.profile.name';
  const CHECKIN_KEY = 'nexus.v8.checkin.v8';
  const NOTE_KEY = 'nexus.v8.secureNote.v8';

  function $(id) { return document.getElementById(id); }
  function toast(text, kind) { if (window.Nexus) window.Nexus.toast(text, kind); }
  function dateKey(d) {
    const y = d.getFullYear();
    return y + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function b64(bytes) {
    let binary = '';
    bytes.forEach(b => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }
  function unb64(text) {
    const binary = atob(text);
    return Uint8Array.from(binary, c => c.charCodeAt(0));
  }

  function renderAchievements() {
    const grid = $('achievementGrid');
    if (!grid || !window.Nexus) return;
    const unlocked = window.Nexus.store.json(window.Nexus.keys.achievements, {});
    const all = window.Nexus.achievements;
    grid.innerHTML = '';
    let count = 0;
    Object.keys(all).forEach(id => {
      const item = all[id];
      const on = !!unlocked[id];
      if (on) count++;
      const box = document.createElement('div');
      box.className = 'achievement' + (on ? ' on' : '');
      box.dataset.ach = id;
      const icon = document.createElement('span');
      icon.textContent = item.icon;
      const name = document.createElement('b');
      name.textContent = item.name;
      const hint = document.createElement('small');
      hint.textContent = on ? '已解锁' : item.hint;
      box.appendChild(icon); box.appendChild(name); box.appendChild(hint);
      grid.appendChild(box);
    });
    const achTotal = count + ' / ' + Object.keys(all).length;
    const achCount = $('achCount');
    if (achCount) achCount.textContent = achTotal;
    const achBadge = $('achBadge');
    if (achBadge) achBadge.textContent = count + '/' + Object.keys(all).length;
  }

  function readCheckins() {
    try {
      const raw = localStorage.getItem(CHECKIN_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) { return []; }
  }
  function currentStreak(dates) {
    let streak = 0;
    const cursor = new Date();
    while (dates.indexOf(dateKey(cursor)) !== -1 && streak < 3650) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }
  function renderCalendar(dates) {
    const grid = $('checkinCalendar');
    if (!grid) return;
    grid.innerHTML = '';
    const today = new Date();
    for (let i = 34; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = dateKey(d);
      const cell = document.createElement('div');
      cell.className = 'calendar-cell' + (dates.indexOf(key) !== -1 ? ' on' : '') + (i === 0 ? ' today' : '');
      cell.title = key + (dates.indexOf(key) !== -1 ? ' · 已签到' : ' · 未签到');
      cell.setAttribute('aria-label', cell.title);
      const day = document.createElement('b');
      day.textContent = String(d.getDate());
      const month = document.createElement('small');
      month.textContent = d.getDate() === 1 ? (d.getMonth() + 1) + '月' : '';
      cell.appendChild(day); cell.appendChild(month);
      grid.appendChild(cell);
    }
  }
  function renderStreak() {
    const api = window.Nexus && window.Nexus.checkin ? window.Nexus.checkin.get() : { dates: readCheckins(), streak: currentStreak(readCheckins()), todayDone: false };
    const dates = api.dates || [];
    const streak = api.streak || 0;
    const streakNode = $('streak');
    if (streakNode) streakNode.textContent = streak + ' 天';
    const hint = $('profileTodayHint');
    if (hint) hint.textContent = api.todayDone ? '今天已签到 · 连续 ' + streak + ' 天' : '今天还没签到 · 点右侧“今日签到”。';
    const btn = $('checkinBtn');
    if (btn) {
      btn.textContent = api.todayDone ? '今日已签到' : '今日签到';
      btn.disabled = !!api.todayDone;
    }
    renderCalendar(dates);
    if (window.Nexus) {
      if (streak >= 3) window.Nexus.unlock('streak3', true);
      if (streak >= 7) window.Nexus.unlock('streak7', true);
    }
  }

  function renderActivity() {
    const host = $('recentActivity');
    if (!host) return;
    const esc = window.Nexus && window.Nexus.esc ? window.Nexus.esc : (s => String(s == null ? '' : s));
    const rows = [];
    try {
      const memos = window.Nexus && window.Nexus.memoList ? window.Nexus.memoList() : [];
      memos.slice(0, 12).forEach(item => {
        const text = String(item.text || '').replace(/\s+/g, ' ').trim();
        if (!text) return;
        rows.push({
          at: Number(item.updatedAt || item.createdAt) || 0,
          type: '便签',
          title: text.slice(0, 54),
          sub: (item.tags || []).length ? item.tags.slice(0, 2).join(' / ') : '本机',
          href: '#memo'
        });
      });
    } catch (e) {}
    try {
      const fav = window.Nexus && window.Nexus.favorites ? window.Nexus.favorites.all() : {};
      const labels = { tools: '工具', resources: '资源', intel: '情报', memos: '便签' };
      ['tools', 'resources', 'intel', 'memos'].forEach(type => {
        (fav[type] || []).slice(0, 12).forEach(item => {
          rows.push({
            at: Number(item.savedAt) || 0,
            type: '收藏',
            title: String(item.title || item.id || '未命名').slice(0, 54),
            sub: labels[type] || type,
            href: item.href || '#favTitle'
          });
        });
      });
    } catch (e) {}
    try {
      const state = window.Nexus && window.Nexus.checkin ? window.Nexus.checkin.get() : null;
      if (state && state.dates && state.dates.length) {
        const last = state.dates[state.dates.length - 1];
        rows.push({
          at: Date.parse(last + 'T00:00:00') || 0,
          type: '签到',
          title: last === state.today ? '今天已签到' : '最近一次签到 ' + last,
          sub: '连续 ' + state.streak + ' 天',
          href: '#calendarTitle'
        });
      }
    } catch (e) {}
    rows.sort((a, b) => b.at - a.at);
    const top = rows.slice(0, 3);
    if (!top.length) {
      host.innerHTML = '<p class="profile-activity-empty">还没有活动。写一条便签、收藏一个工具，或今天签到。</p>';
      return;
    }
    host.innerHTML = top.map((row, i) => {
      const when = row.at ? new Date(row.at).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' }) : '—';
      return '<a class="profile-activity-row" href="' + esc(row.href) + '">' +
        '<span class="profile-activity-index">0' + (i + 1) + '</span>' +
        '<span class="profile-activity-copy"><b>' + esc(row.title) + '</b><small>' + esc(row.type + ' · ' + row.sub) + '</small></span>' +
        '<span class="profile-activity-time">' + esc(when) + '</span>' +
      '</a>';
    }).join('');
  }

  function checkin() {
    if (window.Nexus && window.Nexus.checkin) {
      const result = window.Nexus.checkin.do();
      renderStreak();
      renderAchievements();
      renderActivity();
      toast(result && result.gain ? '签到成功 · EXP +' + result.gain : '今天已经签过了，明天再来。', 'ok');
      return;
    }
    let dates = readCheckins();
    const today = dateKey(new Date());
    if (dates.indexOf(today) !== -1) { renderStreak(); return; }
    dates.push(today);
    dates = dates.slice(-400);
    try { localStorage.setItem(CHECKIN_KEY, JSON.stringify(dates)); } catch (e) {}
    if (window.Nexus) {
      window.Nexus.addExp(6, '每日签到');
      window.Nexus.unlock('checkin');
    }
    renderStreak();
    renderAchievements();
    renderActivity();
    toast('签到成功。今天的经验已记入本地档案。', 'ok');
  }

  function saveName() {
    const input = $('displayName');
    const name = input.value.trim().slice(0, 16);
    if (!name) { input.value = 'NEXUS 住户'; toast('名字不能为空。', 'error'); return; }
    let me;
    if (window.NexusIdentity) {
      me = window.NexusIdentity.setName(name);
    } else {
      try { localStorage.setItem(NAME_KEY, name); } catch (e) {}
      me = { name: name, avatar: name.slice(0, 1).toUpperCase() };
    }
    $('avatar').textContent = me.avatar || window.NexusIdentity.initial(name);
    renderIdentity();
    toast('显示名称已保存在本机。', 'ok');
  }

  function loadName() {
    let me = { name: 'NEXUS 住户', avatar: 'N' };
    if (window.NexusIdentity) me = window.NexusIdentity.get();
    else {
      try { me.name = localStorage.getItem(NAME_KEY) || me.name; } catch (e) {}
      me.avatar = me.name.slice(0, 1).toUpperCase();
    }
    $('displayName').value = me.name;
    $('avatar').textContent = me.avatar || me.name.slice(0, 1).toUpperCase();
    renderIdentity();
  }

  function publicSources() {
    const posts = (function () {
      try {
        const list = JSON.parse(localStorage.getItem('nexus.v8.community.posts') || '[]');
        return Array.isArray(list) ? list.slice(0, 5) : [];
      } catch (e) { return []; }
    })();
    const tools = (window.Nexus && window.Nexus.getRecentTools ? window.Nexus.getRecentTools() : []).slice(0, 5);
    const resources = (window.Nexus && window.Nexus.favorites ? window.Nexus.favorites.all().resources : []).slice(0, 5);
    return { posts: posts, tools: tools, resources: resources };
  }

  function renderIdentity() {
    if (!window.NexusIdentity) return;
    const me = window.NexusIdentity.get();
    const bio = $('identityBio');
    const pub = $('identityPublic');
    if (bio) bio.value = me.bio || '';
    if (pub) pub.checked = !!me.public;
    const bioText = $('identityBioText');
    if (bioText) bioText.textContent = me.public ? '本机身份 · 公开名片已允许生成' : '本机身份 · 未生成公开名片';
    const box = $('identityPicks');
    if (!box) return;
    const sources = publicSources();
    const groups = [
      { type: 'posts', label: '最近帖子', rows: sources.posts.map(p => ({ id: p.id, title: p.title || '(无标题)', sub: p.topic || '帖子', href: 'community.html#post-' + p.id, body: p.body || '' })) },
      { type: 'tools', label: '最近工具', rows: sources.tools.map(f => ({ id: f, title: f.replace(/\.html$/, ''), sub: '本地工具', href: 'tools/' + f })) },
      { type: 'resources', label: '收藏资源', rows: sources.resources.map(r => ({ id: r.id, title: r.title || r.id, sub: r.sub || '收藏', href: r.href || '' })) }
    ];
    box.innerHTML = groups.map(group => {
      if (!group.rows.length) return '<div class="identity-pick-group"><b>' + group.label + '</b><p class="mini-note">还没有可公开的内容。</p></div>';
      return '<div class="identity-pick-group"><b>' + group.label + '</b>' + group.rows.map(row => {
        const checked = (me.publicItems[group.type] || []).some(x => String(x.id) === String(row.id));
        const pickId = 'identity-' + group.type + '-' + String(row.id).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 48);
        return '<label class="identity-pick"><input type="checkbox" id="' + esc(pickId) + '" name="identity-pick" data-identity-type="' + group.type + '" data-identity-id="' + esc(String(row.id)) +
          '" data-identity-title="' + esc(row.title) + '" data-identity-sub="' + esc(row.sub) + '" data-identity-href="' + esc(row.href) +
          '" data-identity-body="' + esc(row.body || '') + '"' + (checked ? ' checked' : '') + '> <span>' + esc(row.title) + '</span><small>' + esc(row.sub) + '</small></label>';
      }).join('') + '</div>';
    }).join('');
  }

  function saveIdentity() {
    if (!window.NexusIdentity) return;
    const me = window.NexusIdentity.get();
    const publicItems = { posts: [], tools: [], resources: [] };
    document.querySelectorAll('[data-identity-type]:checked').forEach(input => {
      const type = input.dataset.identityType;
      if (!publicItems[type]) return;
      publicItems[type].push({
        id: input.dataset.identityId,
        title: input.dataset.identityTitle,
        sub: input.dataset.identitySub,
        href: input.dataset.identityHref,
        body: input.dataset.identityBody
      });
    });
    const next = window.NexusIdentity.set({
      bio: $('identityBio') ? $('identityBio').value : me.bio,
      public: $('identityPublic') ? $('identityPublic').checked : false,
      publicItems: publicItems
    });
    renderIdentity();
    updateCardPreview();
    const status = $('identityStatus');
    if (status) status.textContent = next.public ? '已保存；公开名片只包含你勾选的内容。' : '已保存；公开名片仍关闭，链接不会生成。';
    toast('本机身份已保存；公开名片只包含你勾选的内容。', 'ok');
    return next;
  }

  function updateCardPreview() {
    const link = $('identityPreview');
    if (!link || !window.NexusIdentity) return;
    const card = window.NexusIdentity.publicCard();
    link.href = card ? window.NexusIdentity.cardUrl() : 'card.html';
  }

  function makeIdentityCard() {
    if (!window.NexusIdentity) return;
    const publicOn = $('identityPublic') && $('identityPublic').checked;
    if (!publicOn) {
      toast('先勾选「允许生成公开名片」，再生成链接。', 'error');
      return;
    }
    saveIdentity();
    const url = new URL(window.NexusIdentity.cardUrl(), location.href).href;
    const ok = window.Nexus && window.Nexus.copyText ? window.Nexus.copyText(url) : Promise.resolve(false);
    Promise.resolve(ok).then(copied => {
      const status = $('identityStatus');
      if (status) status.textContent = copied ? '名片链接已复制；只包含你勾选的内容。' : '名片链接已生成，但复制失败，请手动打开预览。';
      toast(copied ? '公开名片链接已复制。' : '名片链接已生成，复制失败。', copied ? 'ok' : 'warn');
    });
    updateCardPreview();
  }

  function memoSetStatus(text, kind) {
    const status = $('memoStatus');
    if (!status) return;
    status.textContent = text;
    status.style.color = kind === 'error' ? '#ff9fb0' : kind === 'ok' ? '#7dffb0' : '';
  }
  function updateMemoCount() {
    const input = $('memoInput');
    const count = $('memoCount');
    if (input && count) count.textContent = input.value.length + ' / 4000';
  }
  function memoSourceLabel(source) {
    const value = String(source || 'user');
    if (value === 'selection') return '选中文字';
    if (value === 'legacy') return '旧版便签';
    if (value === 'user') return '你写的';
    if (value === 'intel') return '情报';
    if (value === 'capture') return '快速捕获';
    if (value.indexOf('tool:') === 0) return '工具 · ' + value.slice(5);
    return value;
  }
  function memoDate(ms) {
    const date = new Date(Number(ms) || Date.now());
    return date.toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  function initMemo() {
    const input = $('memoInput');
    const listEl = $('memoList');
    if (!input || !listEl || !window.Nexus || !window.Nexus.memoList) return;
    const searchEl = $('memoSearch');
    const tagsEl = $('memoTags');
    const moreBtn = $('memoMore');
    const editorMode = $('memoEditorMode');
    const timeEl = $('memoTimeText');
    const cancelBtn = $('memoCancel');
    let items = [];
    let editingId = null;
    let visible = 20;
    let focusId = '';
    try { focusId = new URLSearchParams(location.search).get('focus') || ''; } catch (e) {}

    function setStatus(text, kind) {
      memoSetStatus(text, kind);
    }
    function resetEditor(focus) {
      editingId = null;
      input.value = '';
      if (tagsEl) tagsEl.value = '';
      updateMemoCount();
      if (editorMode) editorMode.textContent = '新建便签';
      if (timeEl) timeEl.textContent = '尚未保存';
      if (cancelBtn) cancelBtn.hidden = true;
      if (focus) input.focus();
    }
    function startEdit(id) {
      const item = items.find(x => x.id === id);
      if (!item) return;
      editingId = id;
      input.value = item.text;
      if (tagsEl) tagsEl.value = (item.tags || []).join(', ');
      updateMemoCount();
      if (editorMode) editorMode.textContent = '编辑便签';
      if (timeEl) timeEl.textContent = '更新于 ' + memoDate(item.updatedAt);
      if (cancelBtn) cancelBtn.hidden = false;
      setStatus('正在编辑这一条；保存后才会覆盖原文。');
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
    function render() {
      items = window.Nexus.memoList();
      const query = String(searchEl && searchEl.value || '').trim().toLowerCase();
      const filtered = items.filter(item => {
        if (!query) return true;
        return (item.text + ' ' + (item.tags || []).join(' ')).toLowerCase().indexOf(query) !== -1;
      }).sort((a, b) => {
        if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
      });
      listEl.innerHTML = '';
      if (!filtered.length) {
        const empty = document.createElement('div');
        empty.className = 'memo-empty';
        empty.textContent = query ? '没有匹配「' + query + '」的便签。' : '还没有便签。写一条，或选中网页文字后点黄标「存便签」。';
        listEl.appendChild(empty);
      }
      filtered.slice(0, visible).forEach(item => {
        const row = document.createElement('article');
        row.className = 'memo-item' + (item.pinned ? ' is-pinned' : '') + (item.id === focusId ? ' is-focus' : '');
        row.dataset.id = item.id;
        row.id = 'memo-' + item.id;
        const head = document.createElement('div');
        head.className = 'memo-item-head';
        const meta = document.createElement('span');
        meta.className = 'memo-item-meta';
        meta.textContent = memoSourceLabel(item.source) + ' · ' + memoDate(item.updatedAt);
        head.appendChild(meta);
        const actions = document.createElement('div');
        actions.className = 'memo-item-actions';
        const pin = document.createElement('button');
        pin.type = 'button'; pin.dataset.act = 'pin';
        pin.textContent = item.pinned ? '取消置顶' : '置顶';
        pin.setAttribute('aria-pressed', item.pinned ? 'true' : 'false');
        pin.setAttribute('aria-label', (item.pinned ? '取消置顶' : '置顶') + '这条便签');
        const edit = document.createElement('button');
        edit.type = 'button'; edit.dataset.act = 'edit'; edit.textContent = '编辑';
        const remove = document.createElement('button');
        remove.type = 'button'; remove.dataset.act = 'remove'; remove.textContent = '删除';
        actions.appendChild(pin); actions.appendChild(edit); actions.appendChild(remove);
        head.appendChild(actions);
        row.appendChild(head);
        const text = document.createElement('p');
        text.className = 'memo-item-text';
        text.textContent = item.text;
        row.appendChild(text);
        const foot = document.createElement('div');
        foot.className = 'memo-item-foot';
        const tagBox = document.createElement('div');
        tagBox.className = 'memo-item-tags';
        (item.tags || []).forEach(tag => {
          const chip = document.createElement('button');
          chip.type = 'button'; chip.dataset.act = 'tag'; chip.dataset.tag = tag;
          chip.textContent = '#' + tag;
          chip.title = '按这个标签筛选';
          tagBox.appendChild(chip);
          const del = document.createElement('button');
          del.type = 'button'; del.className = 'memo-tag-del'; del.dataset.act = 'untag'; del.dataset.tag = tag;
          del.textContent = '×'; del.title = '删除这个标签';
          del.setAttribute('aria-label', '删除标签 ' + tag);
          tagBox.appendChild(del);
        });
        foot.appendChild(tagBox);
        row.appendChild(foot);
        listEl.appendChild(row);
      });
      if (moreBtn) moreBtn.hidden = filtered.length <= visible;
      if (focusId) {
        const target = document.getElementById('memo-' + focusId);
        if (target) setTimeout(() => { target.scrollIntoView({ behavior: 'smooth', block: 'center' }); target.focus && target.focus(); }, 60);
      }
      setStatus(items.length ? '共 ' + items.length + ' 条便签，全部保存在本机。' : '还没有普通便签。写一条，或选中网页文字后点黄标「存便签」。');
    }
    listEl.addEventListener('click', e => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const row = btn.closest('.memo-item');
      const id = row ? row.dataset.id : '';
      const act = btn.dataset.act;
      if (act === 'tag') {
        if (searchEl) searchEl.value = btn.dataset.tag || '';
        visible = 20;
        render();
        return;
      }
      if (act === 'untag') {
        const item = items.find(x => x.id === id);
        if (!item) return;
        const tag = btn.dataset.tag;
        const next = (item.tags || []).filter(t => t !== tag);
        if (window.Nexus.memoUpdate(id, { tags: next })) {
          if (tagsEl && editingId === id) tagsEl.value = next.join(', ');
          render();
          const rowAfter = document.getElementById('memo-' + id);
          const nextFocus = rowAfter && (rowAfter.querySelector('.memo-tag-del') || rowAfter.querySelector('[data-act="edit"]'));
          if (nextFocus) nextFocus.focus();
          setTimeout(() => {
            if (document.activeElement && document.activeElement !== document.body) return;
            const laterRow = document.getElementById('memo-' + id);
            const later = laterRow && (laterRow.querySelector('.memo-tag-del') || laterRow.querySelector('[data-act="edit"]'));
            if (later) later.focus();
          }, 360);
          toast('标签已删除', 'ok');
        } else {
          setStatus('标签删除失败，请检查本机存储。', 'error');
        }
        return;
      }
      if (act === 'pin') {
        window.Nexus.memoPin(id);
        render();
        return;
      }
      if (act === 'edit') { startEdit(id); return; }
      if (act === 'remove') {
        const item = items.find(x => x.id === id);
        if (!item || !window.confirm('删除这条便签？\n\n' + item.text.slice(0, 80) + (item.text.length > 80 ? '…' : ''))) return;
        if (!window.Nexus.memoRemove(id)) { setStatus('删除失败，请检查本机存储。', 'error'); return; }
        if (editingId === id) resetEditor(false);
        render();
        toast('便签已删除', 'ok');
      }
    });
    if (searchEl) searchEl.addEventListener('input', () => { visible = 20; render(); });
    if (moreBtn) moreBtn.addEventListener('click', () => { visible += 20; render(); });
    if (tagsEl) tagsEl.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); $('memoSave').click(); }
    });
    function saveMemo() {
      const text = input.value.trim();
      const tags = tagsEl ? tagsEl.value : '';
      if (!text) {
        setStatus('先写一点内容再保存。', 'error');
        input.focus();
        return;
      }
      let saved = null;
      const wasEditing = !!editingId;
      if (editingId) saved = window.Nexus.memoUpdate(editingId, { text: text, tags: tags });
      else saved = window.Nexus.memoAdd({ text: text, tags: tags, source: 'user', sourcePage: location.pathname });
      if (!saved) { setStatus('保存失败，请检查浏览器存储空间。', 'error'); return; }
      resetEditor(false);
      render();
      if (timeEl) timeEl.textContent = '已保存 · ' + memoDate(saved.updatedAt);
      toast(wasEditing ? '便签已更新' : '便签已保存', 'ok');
    }
    $('memoSave').addEventListener('click', saveMemo);
    $('memoNew').addEventListener('click', () => { resetEditor(true); setStatus('正在写一条新便签。'); });
    cancelBtn.addEventListener('click', () => { resetEditor(true); setStatus('已取消编辑，没有改动原便签。'); });
    $('memoClear').addEventListener('click', () => {
      if (!input.value) { input.focus(); return; }
      input.value = '';
      updateMemoCount();
      setStatus('输入框已清空；已保存的便签不受影响。', 'ok');
      input.focus();
    });
    input.addEventListener('input', updateMemoCount);
    input.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); saveMemo(); }
    });
    document.addEventListener('nexus:capture', e => {
      if (!e.detail || e.detail.kind !== 'memo') return;
      render();
      setStatus('新便签已进入时间线。', 'ok');
    });
    window.addEventListener('storage', e => {
      if (e.key === window.Nexus.keys.memoV2) render();
    });
    resetEditor(false);
    render();
  }

  async function deriveKey(pass, salt) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 120000, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  function noteSetStatus(text, kind) {
    const status = $('noteStatus');
    status.textContent = text;
    status.style.color = kind === 'error' ? '#ff9fb0' : kind === 'ok' ? '#7dffb0' : '';
  }
  async function lockNote() {
    if (!(window.crypto && crypto.subtle)) { noteSetStatus('当前浏览器不支持 WebCrypto，无法加密。', 'error'); return; }
    const text = $('noteInput').value.trim();
    const pass = $('notePass').value;
    if (!text) { noteSetStatus('先写一点内容再加密。', 'error'); return; }
    if (pass.length < 6) { noteSetStatus('口令至少 6 位。', 'error'); return; }
    try {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(pass, salt);
      const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(text));
      const record = { v: 1, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(cipher)) };
      localStorage.setItem(NOTE_KEY, JSON.stringify(record));
      $('noteInput').value = '';
      $('notePass').value = '';
      noteSetStatus('已加密保存。输入口令后可以解锁读取。', 'ok');
      if (window.Nexus) {
        window.Nexus.addExp(8, '加密便签');
        window.Nexus.unlock('secure', true);
      }
    } catch (e) { noteSetStatus('加密失败：' + (e.message || '未知错误'), 'error'); }
  }
  async function unlockNote() {
    if (!(window.crypto && crypto.subtle)) { noteSetStatus('当前浏览器不支持 WebCrypto，无法解锁。', 'error'); return; }
    let record = null;
    try { record = JSON.parse(localStorage.getItem(NOTE_KEY) || 'null'); } catch (e) {}
    if (!record || !record.data) { noteSetStatus('还没有加密便签。', 'error'); return; }
    const pass = $('notePass').value;
    if (!pass) { noteSetStatus('输入保存时使用的口令。', 'error'); return; }
    try {
      const key = await deriveKey(pass, unb64(record.salt));
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(record.iv) }, key, unb64(record.data));
      $('noteInput').value = new TextDecoder().decode(plain);
      noteSetStatus('已解锁，内容只显示在当前页面。', 'ok');
    } catch (e) {
      $('noteInput').value = '';
      noteSetStatus('解锁失败：口令不正确或数据已损坏。', 'error');
    }
  }
  function clearNote() {
    try { localStorage.removeItem(NOTE_KEY); } catch (e) {}
    $('noteInput').value = '';
    $('notePass').value = '';
    noteSetStatus('加密便签已删除。', 'ok');
  }

  const SENSITIVE_KEYS = ['nexus.ai.config.v8', 'nexus.ai.chats.v8', 'nexus.v8.secureNote.v8', 'nexus.v8.community.config'];
  // 正文/条目类键：默认导出不带，只有勾选「导出时包含敏感数据」才纳入。
  // 默认导出只保留计数与元数据，避免把便签正文、帖子/草稿原文、事件标题片段写进随手分享的备份。
  const CONTENT_KEYS = ['nexus.v8.memo.v2', 'nexus.v8.events', 'nexus.v8.community.posts', 'nexus.v8.community.drafts'];
  const RESURFACE_KEY = 'nexus.v8.resurface.v1';
  const OMIT_KEYS = ['nexus.v8.exp.daily', 'nexus.v8.exp.capnote', 'nexus.v8.errorlog'];
  const OMIT_PREFIXES = ['nexus.v8.exp.daily.'];
  // 玄机排盘是独立子应用，键不走 nexus. 前缀；显式列白名单，
  // 避免把来源不明的同名键误当备份内容。
  const XUANJI_KEYS = ['xj_theme', 'my_birth', 'bz_history', 'xj_history'];
  // 导出与导入共用同一套"可携带键"规则，保证导出的备份一定能完整导入回来。
  // 之前导出遍历所有 nexus.* 键、导入只认固定白名单，像 nexus.v8.weather.city.auto
  // 这种后来新增的键会被静默丢掉。
  function isPortableKey(key) {
    if (XUANJI_KEYS.indexOf(key) !== -1) return true;
    if (!key || key.indexOf('nexus.') !== 0) return false;
    if (OMIT_KEYS.indexOf(key) !== -1) return false;
    if (OMIT_PREFIXES.some(prefix => key.indexOf(prefix) === 0)) return false;
    return true;
  }

  // 键级校验只能证明"写进去了"，证明不了"业务数据还在"。这里按真实数据结构统计条目数：
  // 导出时写进备份，导入后重新统计并与备份对比，数量变少就明确告警。
  function statsFrom(map) {
    function parse(key) {
      try {
        const raw = map ? map[key] : localStorage.getItem(key);
        if (raw == null) return null;
        return JSON.parse(raw);
      } catch (e) { return null; }
    }
    function len(v) { return Array.isArray(v) ? v.length : 0; }
    const fav = parse('nexus.v8.favorites');
    const favCount = fav && typeof fav === 'object'
      ? ['tools', 'resources', 'intel', 'memos'].reduce((sum, key) => sum + len(fav[key]), 0)
      : 0;
    return {
      memo: len(parse('nexus.v8.memo.v2')),
      favorites: favCount,
      events: len(parse('nexus.v8.events')),
      community: len(parse('nexus.v8.community.posts')),
      drafts: len(parse('nexus.v8.community.drafts')),
      xuanji: len(parse('xj_history')),
      resurface: (() => {
        const r = parse('nexus.v8.resurface.v1');
        return r && r.items && typeof r.items === 'object' ? Object.keys(r.items).length : 0;
      })()
    };
  }
  function exportData() {
    const includeSensitive = !!($('exportSensitive') && $('exportSensitive').checked);
    const includeResurfaceDetail = !!($('exportResurfaceDetail') && $('exportResurfaceDetail').checked);
    const data = {};
    const skipped = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!isPortableKey(key)) continue;
        if (!includeSensitive && SENSITIVE_KEYS.indexOf(key) !== -1) { skipped.push(key); continue; }
        if (!includeSensitive && CONTENT_KEYS.indexOf(key) !== -1) { skipped.push(key + '（正文类，勾选「导出时包含敏感数据」才包含）'); continue; }
        const raw = localStorage.getItem(key);
        if (key === RESURFACE_KEY && !includeResurfaceDetail) {
          // 默认脱敏：只导出计数与日桶，不导出条目标记/理由/事件。
          try {
            const parsed = JSON.parse(raw);
            data[key] = JSON.stringify({
              version: parsed.version || 1,
              updatedAt: parsed.updatedAt || 0,
              seed: parsed.seed || '',
              counters: parsed.counters || {},
              days: parsed.days || {},
              today: parsed.today || {}
            });
          } catch (e) { skipped.push(key + '（无法解析，未导出）'); }
          continue;
        }
        data[key] = raw;
      }
    } catch (e) {}
    const payload = {
      app: 'NEXUS V9',
      exportedAt: new Date().toISOString(),
      sensitiveIncluded: includeSensitive,
      contentIncluded: includeSensitive,
      resurfaceDetailIncluded: includeResurfaceDetail,
      skippedSensitive: skipped,
      stats: statsFrom(data),
      data: data
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nexus-backup-' + dateKey(new Date()) + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(includeSensitive ? '已导出，包含敏感数据与正文。请妥善保管。' : '已导出；便签正文、帖子原文、事件日志、密钥、对话与加密便签已排除。', 'ok', 3200);
  }

  function importData(file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast('备份文件超过 5MB，已拒绝导入。', 'error'); return; }
    const reader = new FileReader();
    reader.onload = () => {
      let existing = {};
      try {
        const payload = JSON.parse(String(reader.result || '{}'));
        const data = payload && payload.data && typeof payload.data === 'object' ? payload.data : payload;
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('不是有效的备份结构');
        const keys = Object.keys(data);
        const accepted = [];
        const skipped = [];
        let total = 0;
        keys.forEach(key => {
          if (!isPortableKey(key)) { skipped.push(key); return; }
          const value = data[key];
          if (typeof value !== 'string') { skipped.push(key + '（类型错误）'); return; }
          if (value.length > 200000) { skipped.push(key + '（单值过大）'); return; }
          total += value.length;
          if (/^[\[{]/.test(value.trim())) {
            try { JSON.parse(value); } catch (e) { throw new Error('键 ' + key + ' 不是合法 JSON'); }
          } else {
            // 同一个键在本机本来存的是 JSON（数组/对象），导入却给一段裸文本 —— 直接写进去会把该功能的数据弄坏，
            // 而界面上看起来"导入成功"。这里按"与现有数据同类型"当契约，宁可整包拒绝也不留下半坏的键。
            let current = null;
            try { current = localStorage.getItem(key); } catch (e) { current = null; }
            if (current && /^[\[{]/.test(current.trim())) {
              try { JSON.parse(value); } catch (e) { throw new Error('键 ' + key + ' 必须是 JSON（本机这个键存的是数组/对象）'); }
            }
          }
          accepted.push(key);
        });
        if (!accepted.length) throw new Error('备份里没有可导入的 NEXUS 本地键');
        if (total > 3 * 1024 * 1024) throw new Error('备份内容超过 3MB 安全上限');
        const changed = accepted.filter(key => {
          try { return localStorage.getItem(key) !== null; } catch (e) { return false; }
        });
        const preview = accepted.slice(0, 6).join('、') + (accepted.length > 6 ? ' 等' : '');
        const backup = statsFrom(data);
        const skipNote = skipped.length
          ? '\n跳过 ' + skipped.length + ' 个未知或无效键：' + skipped.slice(0, 3).join('、') + (skipped.length > 3 ? ' 等' : '')
          : '';
        const message = '备份包含：便签 ' + backup.memo + ' 条、收藏 ' + backup.favorites + ' 项、社区帖 ' + backup.community + ' 条、回捞状态 ' + backup.resurface + ' 条、玄学记录 ' + backup.xuanji + ' 条。\n' +
          '将导入 ' + accepted.length + ' 个 NEXUS 本地键（' + preview + '），其中 ' +
          changed.length + ' 个会覆盖本机现有值。' + skipNote +
          '\n导入前会先备份当前值，写入失败时自动回滚。是否继续？';
        if (!window.confirm(message)) return;
        accepted.forEach(key => { existing[key] = localStorage.getItem(key); });
        const written = [];
        try {
          accepted.forEach(key => {
            localStorage.setItem(key, data[key]);
            written.push(key);
            if (localStorage.getItem(key) !== data[key]) throw new Error('键 ' + key + ' 写入后回读不一致');
          });
        } catch (e) {
          written.forEach(key => {
            try {
              if (existing[key] === null) localStorage.removeItem(key);
              else localStorage.setItem(key, existing[key]);
            } catch (err) {}
          });
          throw new Error('写入本地存储失败，已回滚');
        }
        const after = statsFrom(null);
        const shortfall = [];
        if (after.memo < backup.memo) shortfall.push('便签 ' + after.memo + '/' + backup.memo);
        if (after.favorites < backup.favorites) shortfall.push('收藏 ' + after.favorites + '/' + backup.favorites);
        if (after.community < backup.community) shortfall.push('社区帖 ' + after.community + '/' + backup.community);
        if (after.resurface < backup.resurface) shortfall.push('回捞状态 ' + after.resurface + '/' + backup.resurface);
        if (after.xuanji < backup.xuanji) shortfall.push('玄学记录 ' + after.xuanji + '/' + backup.xuanji);
        toast('备份已导入（' + accepted.length + ' 个键；便签 ' + after.memo + ' 条、收藏 ' + after.favorites + ' 项）' +
          (shortfall.length ? '。少于备份：' + shortfall.join('、') : ''), shortfall.length ? 'error' : 'ok', shortfall.length ? 5200 : 2400);
        setTimeout(() => location.reload(), shortfall.length ? 6000 : 800);
      } catch (e) {
        toast('导入失败：' + (e.message || 'JSON 无法解析'), 'error', 3600);
      }
    };
    reader.onerror = () => toast('读取备份文件失败。', 'error');
    reader.readAsText(file, 'utf-8');
  }

  function updateExportHint() {
    const hint = $('exportHint');
    const box = $('exportSensitive');
    const detail = $('exportResurfaceDetail');
    if (!hint || !box) return;
    const base = box.checked
      ? '将包含 API Key、AI 对话、加密便签密文，以及便签正文、社区帖/草稿原文与事件日志。Base64 不是加密，请勿上传公共网盘。'
      : '默认只导出计数与元数据，不含便签正文、帖子/草稿原文、事件日志、密钥、AI 对话或加密便签。';
    hint.textContent = base + (detail && detail.checked ? ' 回捞导出包含条目标记与理由（不含正文）。' : ' 回捞默认只导出计数。');
  }

  function wipeData() {
    if (!window.confirm('清除 NEXUS 的全部本地数据？等级、成就、便签、设置都会消失，且无法恢复。')) return;
    try {
      const keys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && (key.indexOf('nexus.') === 0 || XUANJI_KEYS.indexOf(key) !== -1)) keys.push(key);
      }
      keys.forEach(key => localStorage.removeItem(key));
    } catch (e) {}
    toast('本地数据已清除，正在重新载入。', 'ok');
    setTimeout(() => location.reload(), 700);
  }

  const FAV_LABEL = { tools: '工具', resources: '资源', intel: '情报', memos: '便签' };
  function initFavorites() {
    const listEl = $('favList');
    const countEl = $('favCount');
    const hintEl = $('favHint');
    const tabs = $('favTabs');
    if (!listEl || !window.Nexus || !window.Nexus.favorites) return;
    let tab = 'all';
    window.Nexus.favorites.migrate();
    function render() {
      const fav = window.Nexus.favorites.all();
      const rows = [];
      window.Nexus.favorites.TYPES.forEach(type => {
        if (tab !== 'all' && tab !== type) return;
        (fav[type] || []).forEach(item => rows.push({ type: type, item: item }));
      });
      rows.sort((a, b) => (Number(b.item.savedAt) || 0) - (Number(a.item.savedAt) || 0));
      if (countEl) countEl.textContent = String(window.Nexus.favorites.count());
      if (!rows.length) {
        listEl.innerHTML = '<div class="feed-empty">还没有收藏。在工具页、资源页或情报页点收藏按钮即可。</div>';
        if (hintEl) hintEl.textContent = '收藏只保存在本机；不保存文件，也不会上传。';
      } else {
        listEl.innerHTML = rows.map(row => {
          const item = row.item;
          const title = String(item.title || item.id || '未命名');
          return '<div class="fav-row" data-fav-type="' + esc(row.type) + '" data-fav-id="' + esc(item.id) + '">' +
            '<span class="fav-kind">' + esc(FAV_LABEL[row.type]) + '</span>' +
            '<div class="fav-main"><b>' + esc(title) + '</b><small>' + esc(item.sub || '本机收藏') + '</small></div>' +
            '<a class="fav-open" href="' + esc(item.href || '#') + '">打开</a>' +
            '<button class="fav-remove" type="button" data-fav-remove="' + esc(item.id) + '">移除</button>' +
            '</div>';
        }).join('');
        if (hintEl) hintEl.textContent = '共 ' + rows.length + ' 条；全部收藏合计 ' + window.Nexus.favorites.count() + ' 条。';
      }
    }
    if (tabs) tabs.addEventListener('click', e => {
      const btn = e.target.closest('[data-fav-tab]');
      if (!btn) return;
      tab = btn.dataset.favTab;
      tabs.querySelectorAll('[data-fav-tab]').forEach(x => x.classList.toggle('is-on', x === btn));
      render();
    });
    listEl.addEventListener('click', e => {
      const btn = e.target.closest('[data-fav-remove]');
      if (!btn) return;
      const row = btn.closest('.fav-row');
      if (!row) return;
      window.Nexus.favorites.remove(row.dataset.favType, btn.dataset.favRemove);
      render();
      toast('已移除收藏', 'ok');
    });
    document.addEventListener('nexus:favorite', render);
    document.addEventListener('nexus:store', e => { if (e.detail && e.detail.key === window.Nexus.keys.favorites) render(); });
    window.addEventListener('storage', e => { if (e.key === window.Nexus.keys.favorites) render(); });
    render();
  }

  function esc(value) {
    if (window.Nexus && window.Nexus.esc) return window.Nexus.esc(value);
    return String(value == null ? '' : value);
  }

  function initTodayExp() {
    const listEl = $('todayExpList');
    const badge = $('todayExpBadge');
    const bar = $('todayExpBar');
    if (!listEl || !window.Nexus || !window.Nexus.getTodayExpItems) return;
    function render() {
      const cap = window.Nexus.expCap || 60;
      const total = window.Nexus.getTodayExp();
      const items = window.Nexus.getTodayExpItems()
        .filter(item => item && item.exp)
        .sort((a, b) => (Number(b.lastAt) || 0) - (Number(a.lastAt) || 0));
      if (badge) badge.textContent = total + ' / ' + cap;
      if (bar) bar.style.width = Math.min(100, Math.round(total / cap * 100)) + '%';
      if (!items.length) {
        listEl.innerHTML = '<div class="feed-empty">今天还没有经验记录。签到、保存便签、使用工具或完成捕获都会记入这里。</div>';
        return;
      }
      listEl.innerHTML = items.map(item => {
        const count = Math.max(1, Number(item.count) || 1);
        return '<div class="today-exp-row"><span>' + esc(item.label || item.key) + '</span><b>+' + (Number(item.exp) || 0) + '</b><small>' + count + ' 次</small></div>';
      }).join('');
    }
    document.addEventListener('nexus:exp', render);
    window.addEventListener('storage', e => { if (e.key && e.key.indexOf('nexus.v8.exp.') === 0) render(); });
    render();
  }

  // 异常记录只在真出错时才有内容；这里给一个看得见的入口，
  // 否则"已记录到本机"这句话指向的是一个用户永远找不到的位置。
  function renderErrorLog() {
    const box = $('errorLogNote');
    const count = $('errorLogCount');
    const btn = $('errorLogClear');
    if (!box || !count) return;
    let list = [];
    try { list = JSON.parse(localStorage.getItem('nexus.v8.errorlog') || '[]'); } catch (e) {}
    const n = Array.isArray(list) ? list.length : 0;
    count.textContent = String(n);
    box.hidden = n === 0;
    if (btn && !btn.dataset.wired) {
      btn.dataset.wired = '1';
      btn.addEventListener('click', function () {
        try { localStorage.removeItem('nexus.v8.errorlog'); } catch (e) {}
        renderErrorLog();
        toast('异常记录已清空。', 'ok');
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.Nexus) return;
    loadName();
    $('saveName').addEventListener('click', saveName);
    $('displayName').addEventListener('keydown', e => { if (e.key === 'Enter') saveName(); });
    const avatar = $('avatar');
    if (avatar) {
      const cycleAvatar = () => {
        if (!window.NexusIdentity) return;
        const me = window.NexusIdentity.get();
        const list = window.NexusIdentity.AVATARS;
        const next = list[(Math.max(0, list.indexOf(me.avatar)) + 1) % list.length];
        window.NexusIdentity.set({ avatar: next });
        avatar.textContent = next;
        renderIdentity();
        toast('头像已换成 ' + next + '。', 'ok');
      };
      avatar.addEventListener('click', cycleAvatar);
      avatar.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cycleAvatar(); } });
    }
    $('identitySave').addEventListener('click', saveIdentity);
    $('identityCard').addEventListener('click', makeIdentityCard);
    $('identityPublic').addEventListener('change', updateCardPreview);
    $('identityBio').addEventListener('input', () => {
      const status = $('identityStatus');
      if (status) status.textContent = '简介还没保存；点「保存身份」后才会写入本机。';
    });
    updateCardPreview();
    $('checkinBtn').addEventListener('click', checkin);
    renderStreak();
    renderAchievements();
    renderActivity();
    document.addEventListener('nexus:store', e => {
      const key = e.detail && e.detail.key;
      if (key && /memo|favorite|checkin/i.test(key)) renderActivity();
    });
    window.Nexus.renderLevel();
    initMemo();
    initFavorites();
    initTodayExp();

    let hasNote = false;
    try { hasNote = !!localStorage.getItem(NOTE_KEY); } catch (e) {}
    if (hasNote) noteSetStatus('检测到一段加密便签。输入口令后解锁。', '');

    $('lockNote').addEventListener('click', lockNote);
    $('unlockNote').addEventListener('click', unlockNote);
    $('clearNote').addEventListener('click', clearNote);
    $('exportData').addEventListener('click', exportData);
    const importBtn = $('importData');
    const importFile = $('importFile');
    if (importBtn && importFile) {
      importBtn.addEventListener('click', () => importFile.click());
      importFile.addEventListener('change', () => {
        importData(importFile.files && importFile.files[0]);
        importFile.value = '';
      });
    }
    const sensitive = $('exportSensitive');
    if (sensitive) sensitive.addEventListener('change', updateExportHint);
    const resurfaceDetail = $('exportResurfaceDetail');
    if (resurfaceDetail) resurfaceDetail.addEventListener('change', updateExportHint);
    updateExportHint();
    $('wipeData').addEventListener('click', wipeData);
    // 回捞记录此前只有「清除全部数据」这一条路；补一个只清回捞、不动便签/收藏的入口。
    // profile.html 不加载 resurface-state.js，这里直接删该键即可（回捞状态只落这一个 localStorage 键）。
    const resurfaceClear = $('resurfaceClear');
    if (resurfaceClear) resurfaceClear.addEventListener('click', () => {
      if (!window.confirm('清除回捞的展示/打开/完成记录？便签、收藏与社区内容本身不会删除。')) return;
      if (window.NexusResurfaceState && typeof window.NexusResurfaceState.clear === 'function') {
        window.NexusResurfaceState.clear();
      } else {
        try { localStorage.removeItem('nexus.v8.resurface.v1'); } catch (e) {}
      }
      toast('回捞记录已清除，首页 Today 3 会重新开始记录。', 'ok');
    });
    renderErrorLog();

    document.addEventListener('nexus:exp', () => {
      renderAchievements();
      window.Nexus && window.Nexus.renderLevel();
    });
  });
})();
