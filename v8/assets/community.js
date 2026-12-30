/* NEXUS V9 · 同频广场：本机社区 + 可选 Supabase 远程适配器 */
(function () {
  'use strict';

  const KEY = {
    posts: 'nexus.v8.community.posts',
    drafts: 'nexus.v8.community.drafts',
    hidden: 'nexus.v8.community.hidden',
    name: 'nexus.v8.community.name',
    checklist: 'nexus.v8.community.checklist',
    config: 'nexus.v8.community.config',
    forceLocal: 'nexus.v8.community.forceLocal',
    mine: 'nexus.v8.community.mine',
    seenReplies: 'nexus.v8.community.seenReplies',
    notify: 'nexus.v8.community.notify'
  };
  const TOPICS = ['本周话题', '工具与效率', '学习与成长', '资源与情报', '随便聊聊'];
  const WEEKLY = [
    '你最近用 NEXUS 解决了什么小问题？',
    '如果只能保留一个工具，你会留哪个？为什么？',
    '你的本地知识库/便签是怎么整理的？',
    '你希望同频广场里最先出现什么？',
    '最近一次“早知道就好了”的经验是什么？'
  ];
  const POST_TEMPLATES = [
    {
      id: 'help', label: '求助', topic: '工具与效率',
      title: '求助：我卡在……',
      body: '我想做的事：\n我已经试过：\n我卡住的地方：\n我希望得到的结果：'
    },
    {
      id: 'share', label: '分享', topic: '工具与效率',
      title: '分享一个我用着顺手的做法',
      body: '我用的是：\n具体步骤：\n结果/耗时：\n适合谁：'
    },
    {
      id: 'review', label: '复盘', topic: '学习与成长',
      title: '复盘：这周我解决了一个什么问题',
      body: '原来的问题：\n我做了什么：\n结果如何：\n下次会怎么改：'
    },
    {
      id: 'chat', label: '随便聊聊', topic: '随便聊聊',
      title: '最近在想的一件事',
      body: '最近我在想：\n它让我在意的地方：\n想听听你的看法：'
    }
  ];
  const CHECKLIST = [
    { id: 'weekly', label: '这周来一次广场' },
    { id: 'useful', label: '发一条对别人有用的内容' },
    { id: 'privacy', label: '不搬运别人的隐私' }
  ];
  const SEEDS = [
    {
      id: 'seed-topic', demo: true, author: 'NEXUS 编辑部', topic: '本周话题',
      title: '本周话题：你最近用 NEXUS 解决了什么小问题？',
      body: '不用写长文：一个工具、一条便签、一次热榜筛选都算。示例卡用来展示广场结构，不是真实用户发布。',
      created_at: '2026-11-18T10:00:00+08:00', likes: 0
    },
    {
      id: 'seed-recipe', demo: true, author: 'NEXUS 编辑部', topic: '工具与效率',
      title: '一条链：JSON → Base64 → 哈希',
      body: '先在 JSON 页格式化，结果接力到 Base64，再接力到哈希。工具页的「一键工具链」已经把这套顺序做成了配方。',
      created_at: '2026-11-17T18:00:00+08:00', likes: 0
    },
    {
      id: 'seed-rules', demo: true, author: 'NEXUS 编辑部', topic: '随便聊聊',
      title: '这里先不伪造热闹',
      body: '没有在线人数，没有机器人回复。你可以先写一条本机草稿；等远程模式配置好，再把真正想公开的内容发出去。',
      created_at: '2026-11-16T12:00:00+08:00', likes: 0
    }
  ];

  function $ (id) { return document.getElementById(id); }
  function esc (value) {
    return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function read (key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write (key, value) {
    try {
      if (window.Nexus && window.Nexus.writeStore) window.Nexus.writeStore.write(key, value, { json: true });
      else localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) { return false; }
  }
  function remove (key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }
  function toast (text, type) {
    if (window.Nexus) window.Nexus.toast(text, type || '', 2600);
  }
  function id (prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function day (value) {
    const d = new Date(value || Date.now());
    if (isNaN(d.getTime())) return '未知时间';
    return d.toLocaleString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  }
  function short (value, n) {
    const s = String(value || '').replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n) + '…' : s;
  }
  function weeklyPrompt () {
    const index = Math.floor(Date.now() / 86400000) % WEEKLY.length;
    return WEEKLY[index];
  }
  function weeklyWindow () {
    const now = new Date();
    const offset = (now.getDay() + 6) % 7; // 以周一为本周起点
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(start.getDate() + 7); // 下周一 00:00 = 本周汇总截止
    const ms = Math.max(0, end.getTime() - now.getTime());
    return {
      start: start,
      end: end,
      days: Math.floor(ms / 86400000),
      hours: Math.floor((ms % 86400000) / 3600000)
    };
  }
  function renderWeekMeta () {
    const el = $('communityWeekMeta');
    if (!el) return;
    const w = weeklyWindow();
    const remain = w.days > 0 ? (w.days + ' 天 ' + w.hours + ' 小时') : (w.hours + ' 小时');
    el.innerHTML = '<span class="community-week-dot" aria-hidden="true"></span>' +
      '<span><b>建议节奏</b> · 周一发题 / 周日汇总</span>' +
      '<span>距离本周汇总还有 ' + esc(remain) + '</span>';
  }
  function renderTemplates () {
    const box = $('communityTemplates');
    if (!box) return;
    box.innerHTML = POST_TEMPLATES.map(function (t) {
      return '<div class="community-topic-item"><div><b>' + esc(t.label) + '</b><br><span>' +
        esc(t.title) + '</span></div><button class="btn ghost sm" type="button" data-community-template="' +
        esc(t.id) + '" aria-label="套用模板：' + esc(t.label) + '">套用</button></div>';
    }).join('');
  }
  function applyTemplate (templateId) {
    const template = POST_TEMPLATES.find(function (t) { return t.id === templateId; });
    if (!template) return;
    const title = $('communityTitle');
    const body = $('communityBody');
    if ((title && title.value.trim()) || (body && body.value.trim())) {
      toast('当前表单已有内容；先清空或存草稿，再套用模板。', 'error');
      return;
    }
    if ($('communityTopicSelect')) $('communityTopicSelect').value = template.topic;
    if (title) title.value = template.title;
    if (body) body.value = template.body;
    updateComposerCount();
    switchTab('feed');
    focusComposer();
    toast('模板已填入；内容由你修改，不会自动发布。', 'ok', 3200);
  }
  function identity () {
    if (window.NexusIdentity) return window.NexusIdentity.get();
    return { name: read(KEY.name, '本机访客') || '本机访客', avatar: 'N' };
  }
  function displayName () {
    const typed = String(($('communityName') || {}).value || '').trim();
    return (typed || identity().name || '本机访客').slice(0, 24);
  }
  function ownAvatar (name, mine) {
    if (window.NexusIdentity) return window.NexusIdentity.avatarFor(name, mine);
    return String(name || 'N').slice(0, 1).toUpperCase();
  }
  function mineIds () {
    const saved = read(KEY.mine, []);
    return Array.isArray(saved) ? saved.filter(x => typeof x === 'string') : [];
  }
  function rememberMine (postId) {
    if (!postId) return;
    const list = mineIds();
    if (list.indexOf(String(postId)) === -1) {
      list.unshift(String(postId));
      write(KEY.mine, list.slice(0, 80));
    }
  }
  function config () {
    const c = read(KEY.config, null) || {};
    return {
      endpoint: String(c.endpoint || '').replace(/\/$/, ''),
      key: String(c.key || ''),
      table: String(c.table || 'nexus_posts') || 'nexus_posts'
    };
  }
  function hasRemote () { const c = config(); return Boolean(c.endpoint && c.key); }
  function mode () {
    if (!hasRemote()) return 'local';
    try {
      if (sessionStorage.getItem(KEY.forceLocal) === '1') return 'local';
    } catch (e) {}
    return 'remote';
  }
  function forceLocal () {
    try { sessionStorage.setItem(KEY.forceLocal, '1'); } catch (e) {}
    renderAll();
  }
  function leaveForceLocal () {
    try { sessionStorage.removeItem(KEY.forceLocal); } catch (e) {}
  }

  // ---------- 本机数据 ----------
  let localPosts = read(KEY.posts, []);
  let drafts = read(KEY.drafts, []);
  let hidden = read(KEY.hidden, []);
  if (!Array.isArray(localPosts)) localPosts = [];
  if (!Array.isArray(drafts)) drafts = [];
  if (!Array.isArray(hidden)) hidden = [];
  let editingDraftId = null;
  let remotePosts = [];
  let remoteError = '';
  let remoteLoading = false;

  function saveLocalPosts () { write(KEY.posts, localPosts.slice(0, 200)); }
  function saveDrafts () { write(KEY.drafts, drafts.slice(0, 80)); }
  function postVisible (p) { return hidden.indexOf(p.id) === -1; }
  function timeOf (p) { const t = new Date(p && p.created_at || 0).getTime(); return isNaN(t) ? 0 : t; }
  function localFeed () {
    return localPosts.filter(postVisible).slice().sort((a, b) => timeOf(b) - timeOf(a));
  }
  function replyCount (post) { return Array.isArray(post.replies) ? post.replies.length : 0; }

  // ---------- 远程适配器（Supabase REST） ----------
  function remoteUrl (path) {
    const c = config();
    return c.endpoint + '/rest/v1/' + encodeURIComponent(c.table) + path;
  }
  async function remoteFetch (path, options) {
    const c = config();
    if (!c.endpoint || !c.key) throw new Error('还没有配置远程社区');
    const headers = {
      apikey: c.key,
      Authorization: 'Bearer ' + c.key,
      Accept: 'application/json',
      'Content-Type': 'application/json'
    };
    if (options && options.prefer) headers.Prefer = options.prefer;
    // Supabase 不可达或挂起时，过去会一直停在“同步中”，用户反复点也没有结果。
    const controller = new AbortController();
    const timer = setTimeout(function () { controller.abort(); }, 10000);
    let res;
    try {
      res = await fetch(remoteUrl(path), Object.assign({}, options || {}, { headers, signal: controller.signal }));
    } catch (e) {
      if (e && e.name === 'AbortError') throw new Error('远程社区 10 秒没有响应，请检查地址与网络');
      throw e;
    } finally {
      clearTimeout(timer);
    }
    const text = await res.text();
    if (!res.ok) throw new Error('远程返回 ' + res.status + '：' + short(text, 220));
    if (!text) return null;
    try { return JSON.parse(text); } catch (e) { throw new Error('远程返回不是 JSON'); }
  }
  async function loadRemote () {
    remoteLoading = true;
    remoteError = '';
    renderFeed();
    try {
      remotePosts = await remoteFetch('?select=*&order=created_at.desc&limit=60', { method: 'GET' });
      if (!Array.isArray(remotePosts)) remotePosts = [];
      scanReplies(remotePosts);
    } catch (e) {
      remoteError = e.message || '远程加载失败';
      remotePosts = [];
    } finally {
      remoteLoading = false;
      renderFeed();
    }
  }
  async function publishRemote (data) {
    return remoteFetch('?select=*', {
      method: 'POST',
      prefer: 'return=representation',
      body: JSON.stringify({
        author: String(data.author || '访客').slice(0, 24),
        title: String(data.title || '').slice(0, 80),
        body: String(data.body || '').slice(0, 1200),
        topic: String(data.topic || TOPICS[0]).slice(0, 24)
      })
    });
  }
  async function replyRemote (postId, body, author, topic) {
    return remoteFetch('?select=*', {
      method: 'POST',
      prefer: 'return=representation',
      body: JSON.stringify({
        author: String(author || '访客').slice(0, 24),
        title: '回复',
        body: String(body || '').slice(0, 600),
        topic: String(topic || TOPICS[0]).slice(0, 24),
        reply_to: postId
      })
    });
  }
  async function reportRemote (post) {
    const c = config();
    if (!c.endpoint || !c.key) throw new Error('举报需要远程模式');
    const url = c.endpoint + '/rest/v1/nexus_reports';
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        apikey: c.key,
        Authorization: 'Bearer ' + c.key,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify({ post_id: post.id, reason: '用户举报', created_at: new Date().toISOString() })
    });
    if (!res.ok) throw new Error('举报返回 ' + res.status);
    return true;
  }

  // ---------- 渲染 ----------
  function modeLabel () {
    const badge = $('communityModeBadge');
    if (badge) {
      const m = mode();
      badge.textContent = m === 'remote' ? '远程社区 · Supabase' : '本机模式';
      badge.style.borderColor = m === 'remote' ? 'rgba(143,123,255,.4)' : 'rgba(0,242,254,.25)';
      badge.style.color = m === 'remote' ? '#b9aaff' : '#00f2fe';
    }
    const note = $('communityModeNote');
    if (note) {
      note.textContent = mode() === 'remote'
        ? '远程模式：帖子会发布到你配置的 Supabase；你仍然是管理员，负责审核、删除与举报处理。'
        : '本机模式：帖子、草稿、共鸣都只在当前浏览器。换设备或清缓存会丢，建议在个人中枢导出备份。';
    }
    const hint = $('communityPublishHint');
    if (hint) {
      hint.textContent = mode() === 'remote'
        ? '当前是远程模式：发布会写入你配置的 Supabase，其他访问者也能看到。'
        : '当前是本机模式：发布只会进入这台设备的广场，不会上传。';
    }
  }
  function topicSelect () {
    const select = $('communityTopicSelect');
    if (!select) return;
    select.innerHTML = TOPICS.map(t => '<option value="' + esc(t) + '">' + esc(t) + '</option>').join('');
    select.value = TOPICS[0];
  }
  function renderSide () {
    const prompt = $('communityWeekPrompt');
    if (prompt) prompt.textContent = weeklyPrompt();
    const list = $('communityTopicList');
    if (list) {
      list.innerHTML = TOPICS.map((t, i) => '<div class="community-topic-item"><div><b>' + esc(t) + '</b><br><span>' +
        (i === 0 ? '本周：' + esc(short(weeklyPrompt(), 30)) : ['把复杂流程拆成能复用的链', '把学到的东西留下来', '找到真正能用的入口', '不急着分类的闲聊'][i - 1] || '') +
        '</span></div><button class="btn ghost sm" type="button" data-community-topic="' + esc(t) + '" aria-label="使用话题：' + esc(t) + '">用这个</button></div>').join('');
    }
    const check = $('communityChecklist');
    if (check) {
      const checked = read(KEY.checklist, []);
      check.innerHTML = CHECKLIST.map(item => '<label class="community-topic-item" data-s="ptr"><div><b>' + esc(item.label) +
        '</b></div><input type="checkbox" data-community-check="' + item.id + '"' + (checked.indexOf(item.id) !== -1 ? ' checked' : '') +
        ' aria-label="' + esc(item.label) + '"></label>').join('');
    }
  }
  function postActions (post, isRemote) {
    if (post.demo) {
      return '<div class="community-post-meta"><span>' + esc((post.topic || TOPICS[0])) + '</span>' +
        '<span class="community-mode-badge" data-s="fs10">示例卡 · 非真实用户</span>' +
        '<button class="btn ghost sm" type="button" data-community-share="' + esc(post.id) + '">复制分享文案</button></div>';
    }
    return '<div class="community-post-meta">' +
      '<span>' + esc((post.topic || TOPICS[0])) + '</span>' +
      '<button class="btn ghost sm" type="button" data-community-reply-toggle="' + esc(post.id) + '">回应' + (replyCount(post) ? ' · ' + replyCount(post) : '') + '</button>' +
      (!isRemote ? '<button class="btn ghost sm" type="button" data-community-like="' + esc(post.id) + '">本机共鸣' + (Number(post.likes) ? ' · ' + Number(post.likes) : '') + '</button>' : '') +
      (!isRemote ? '<button class="btn ghost sm" type="button" data-community-hide="' + esc(post.id) + '">隐藏</button>' : '<button class="btn ghost sm" type="button" data-community-report="' + esc(post.id) + '">举报</button>') +
      '<button class="btn ghost sm" type="button" data-community-share="' + esc(post.id) + '">复制分享文案</button>' +
      '</div>';
  }
  function repliesHtml (post) {
    const replies = Array.isArray(post.replies) ? post.replies : [];
    return replies.length ? '<div class="community-replies">' + replies.map(r =>
      '<div class="community-reply"><b>' + esc(r.author || '本机回应') + '</b> · ' + esc(day(r.created_at)) + '<br>' + esc(r.body || '') + '</div>'
    ).join('') + '</div>' : '';
  }
  function postHtml (post, isRemote, replies) {
    const kids = Array.isArray(replies) ? replies : [];
    const mine = post.mine || mineIds().indexOf(String(post.id)) !== -1 || String(post.author || '') === identity().name;
    return '<article class="community-post" id="post-' + esc(post.id) + '">' +
      '<div class="community-post-head"><span class="community-avatar">' + esc(ownAvatar(post.author || '访客', mine)) + '</span><div><b>' + esc(post.author || '访客') + '</b><small>' + esc(day(post.created_at)) + '</small></div></div>' +
      '<h3>' + esc(post.title || '无标题') + '</h3>' +
      '<p>' + esc(post.body || '') + '</p>' +
      postActions(post, isRemote) +
      (kids.length ? '<div class="community-replies">' + kids.map(r =>
        '<div class="community-reply"><b>' + esc(r.author || '访客') + '</b> · ' + esc(day(r.created_at)) + '<br>' + esc(r.body || '') + '</div>'
      ).join('') + '</div>' : '') +
      repliesHtml(post) +
      '<div class="community-reply-box" hidden data-s="mt10">' +
        '<div class="community-field"><label for="reply-' + esc(post.id) + '">回应这条（只在本机/远程对应模式保存）</label>' +
        '<textarea id="reply-' + esc(post.id) + '" maxlength="600" placeholder="具体一点，别只发表情。"></textarea></div>' +
        '<div class="community-composer-actions"><button class="btn soft sm" type="button" data-community-reply-submit="' + esc(post.id) + '">发出回应</button>' +
        '<button class="btn ghost sm" type="button" data-community-reply-close="' + esc(post.id) + '">收起</button></div>' +
      '</div>' +
      '</article>';
  }
  function renderFeed () {
    const box = $('communityFeed');
    if (!box) return;
    const m = mode();
    if (m === 'remote') {
      if (remoteLoading) {
        if (window.NexusUI) window.NexusUI.skeleton(box, 4);
        return;
      }
      if (remoteError) {
        if (window.NexusUI) window.NexusUI.error(box, {
          title: '远程社区没有加载成功',
          body: remoteError + '。不会用本机数据冒充远程数据。',
          action: '重试',
          onAction: () => { leaveForceLocal(); loadRemote(); },
          secondary: '切回本机',
          onSecondary: forceLocal
        });
        return;
      }
      if (!remotePosts.length) {
        if (window.NexusUI) window.NexusUI.empty(box, {
          title: '远程社区还没有帖子',
          body: '配置正确但表里是空的。写第一条，或者先切回本机模式熟悉结构。',
          action: '写第一条',
          onAction: focusComposer,
          secondary: '切回本机',
          onSecondary: forceLocal
        });
        return;
      }
      const byParent = {};
      remotePosts.forEach(p => { if (p && p.id) byParent[p.id] = p; });
      const roots = remotePosts.filter(p => p && (!p.reply_to || !byParent[p.reply_to]));
      box.innerHTML = roots.map(p => {
        const kids = remotePosts.filter(x => x && x.reply_to === p.id).sort((a, b) => timeOf(a) - timeOf(b));
        return postHtml(p, true, kids);
      }).join('');
      return;
    }
    const list = localFeed();
    const all = SEEDS.filter(postVisible).concat(list);
    box.innerHTML = all.map(p => postHtml(p, false, [])).join('');
  }
  function renderDrafts () {
    const box = $('communityDrafts');
    const count = $('communityDraftCount');
    if (count) count.textContent = String(drafts.length);
    if (!box) return;
    if (!drafts.length) {
      if (window.NexusUI) window.NexusUI.empty(box, {
        title: '还没有草稿',
        body: '草稿只在这台设备上，发布前不会上传。先写一句，再回来继续。',
        action: '去写一条',
        onAction: () => { switchTab('feed'); focusComposer(); }
      });
      return;
    }
    box.innerHTML = drafts.map(d =>
      '<article class="community-post"><div class="community-post-head"><b>草稿 · ' + esc(d.topic || TOPICS[0]) + '</b><small>' + esc(day(d.created_at)) + '</small></div>' +
      '<h3>' + esc(d.title || '无标题草稿') + '</h3><p>' + esc(d.body || '') + '</p>' +
      '<div class="community-post-meta"><button class="btn ghost sm" type="button" data-draft-edit="' + esc(d.id) + '">继续写</button>' +
      '<button class="btn ghost sm" type="button" data-draft-publish="' + esc(d.id) + '">直接发布</button>' +
      '<button class="btn ghost sm" type="button" data-draft-delete="' + esc(d.id) + '">删除</button></div></article>'
    ).join('');
  }
  function renderAll () {
    const me = identity();
    const nameInput = $('communityName');
    if (nameInput && (!String(nameInput.value || '').trim() || String(nameInput.value || '').trim() === '本机访客')) nameInput.value = me.name || '本机访客';
    if ($('communityAvatar')) $('communityAvatar').textContent = me.avatar || ownAvatar(me.name, true);
    updateNotifyButton();
    modeLabel();
    renderSide();
    renderFeed();
    renderDrafts();
  }

  // ---------- P1.3 回访：回应通知 + 周报草稿 ----------
  function notifyEnabled () {
    return read(KEY.notify, false) === true;
  }
  function updateNotifyButton () {
    const button = $('communityNotify');
    const status = $('communityNotifyStatus');
    if (!button) return;
    if (!window.Notification) {
      button.disabled = true;
      button.textContent = '浏览器不支持通知';
      if (status) status.textContent = '当前浏览器没有 Notification 能力；页面内提示仍可使用。';
      return;
    }
    button.textContent = notifyEnabled() ? '关闭回应通知' : '开启回应通知';
    if (status) {
      status.textContent = notifyEnabled()
        ? (Notification.permission === 'granted' ? '已开启：只在远程模式检查你发过的帖子。' : '已记录偏好，但浏览器权限未授予。')
        : '默认关闭；只在远程模式检查新回应，不会伪造通知。';
    }
  }
  function requestNotify () {
    if (!window.Notification) { toast('当前浏览器不支持系统通知。', 'error'); return; }
    if (notifyEnabled()) {
      write(KEY.notify, false);
      updateNotifyButton();
      toast('已关闭回应通知。', 'ok');
      return;
    }
    if (Notification.permission === 'granted') {
      write(KEY.notify, true);
      updateNotifyButton();
      pollReplies();
      toast('已开启回应通知。', 'ok');
      return;
    }
    Notification.requestPermission().then(permission => {
      write(KEY.notify, permission === 'granted');
      updateNotifyButton();
      if (permission === 'granted') pollReplies();
      toast(permission === 'granted' ? '通知已开启。' : '没有获得通知权限；页面内提示仍可使用。', permission === 'granted' ? 'ok' : 'warn');
    }).catch(() => {
      write(KEY.notify, false);
      updateNotifyButton();
      toast('通知权限请求失败。', 'error');
    });
  }
  function showReplyNotice (items) {
    const box = $('communityNotice');
    if (!box || !items.length) return;
    const first = items[0];
    box.hidden = false;
    box.innerHTML = '<b>有 ' + items.length + ' 条新回应</b><span>' + esc(short(first.body || '', 80)) + '</span>' +
      '<a class="link" href="#post-' + esc(String(first.reply_to || '')) + '">查看</a>' +
      '<button class="btn ghost sm" type="button" data-community-notice-close>收起</button>';
    if (notifyEnabled() && Notification.permission === 'granted') {
      try {
        const n = new Notification('同频广场有新回应', { body: short(first.body || '', 120), tag: 'nexus-replies' });
        n.onclick = () => { window.focus(); location.hash = '#post-' + String(first.reply_to || ''); };
      } catch (e) {}
    }
  }
  function scanReplies (posts) {
    if (mode() !== 'remote' || !notifyEnabled() || !Array.isArray(posts)) return;
    const mine = mineIds();
    if (!mine.length) return;
    const stored = read(KEY.seenReplies, null);
    const list = Array.isArray(stored) ? stored.map(String) : null;
    const fresh = posts.filter(p => p && p.reply_to && mine.indexOf(String(p.reply_to)) !== -1 && (!list || list.indexOf(String(p.id)) === -1));
    if (!list) {
      // 第一次开启回访：把当前已有回应标记为已见，不把历史当我给你发的新通知。
      write(KEY.seenReplies, posts.filter(p => p && p.reply_to && mine.indexOf(String(p.reply_to)) !== -1).map(p => String(p.id)).slice(-120));
      return;
    }
    if (!fresh.length) return;
    write(KEY.seenReplies, list.concat(fresh.map(p => String(p.id))).slice(-120));
    showReplyNotice(fresh);
    toast('你在同频广场有 ' + fresh.length + ' 条新回应。', 'ok', 3600);
  }
  async function pollReplies () {
    if (mode() !== 'remote' || document.hidden || !notifyEnabled()) return;
    try {
      const posts = await remoteFetch('?select=*&order=created_at.desc&limit=80', { method: 'GET' });
      scanReplies(Array.isArray(posts) ? posts : []);
    } catch (e) { /* 静默；错误已在主 feed 中提示 */ }
  }
  function digestText () {
    const now = Date.now();
    const pool = mode() === 'remote' ? remotePosts : localFeed();
    const recent = pool.filter(p => p && now - timeOf(p) < 7 * 86400000 && !p.reply_to);
    const lines = ['# 同频广场 · 本周周报', '', '本周话题：' + weeklyPrompt(), ''];
    if (!recent.length) {
      lines.push('本周还没有公开帖子。', '', '可以发一条：你最近用 NEXUS 解决了什么小问题？');
    } else {
      lines.push('本周共有 ' + recent.length + ' 条公开帖子。', '');
      recent.slice(0, 6).forEach((p, i) => {
        lines.push((i + 1) + '. 《' + String(p.title || '无标题') + '》 — ' + String(p.author || '访客'));
        lines.push(short(p.body || '', 180), '');
      });
    }
    lines.push('— 由 NEXUS 同频广场生成本周草稿，发布前请自己确认内容。');
    return lines.join('\n');
  }
  function openDigest () {
    const box = $('communityDigestOverlay');
    const text = $('communityDigestText');
    if (!box || !text) return;
    text.value = digestText();
    box.hidden = false;
    if (window.Nexus) window.Nexus.trapFocus(box.querySelector('.modal'));
  }
  function closeDigest () {
    const box = $('communityDigestOverlay');
    if (box) box.hidden = true;
  }
  function saveDigestDraft () {
    const text = String(($('communityDigestText') || {}).value || '').trim();
    if (!text) { toast('周报为空。', 'error'); return; }
    drafts.unshift({
      id: id('draft'), name: displayName(), topic: '本周话题',
      title: '本周社区周报 · ' + new Date().toLocaleDateString('zh-CN'),
      body: text.slice(0, 1200), created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    });
    saveDrafts();
    renderDrafts();
    closeDigest();
    switchTab('drafts');
    toast('周报已存为草稿，未发布。', 'ok');
  }

  // ---------- 表单 / 草稿 / 发布 ----------
  function fields () {
    return {
      name: displayName(),
      topic: String(($('communityTopicSelect') || {}).value || TOPICS[0]),
      title: String(($('communityTitle') || {}).value || '').trim().slice(0, 80),
      body: String(($('communityBody') || {}).value || '').trim().slice(0, 1200)
    };
  }
  function setFields (data) {
    if ($('communityName')) $('communityName').value = data.name || displayName();
    if ($('communityTopicSelect')) $('communityTopicSelect').value = TOPICS.indexOf(data.topic) === -1 ? TOPICS[0] : data.topic;
    if ($('communityTitle')) $('communityTitle').value = data.title || '';
    if ($('communityBody')) $('communityBody').value = data.body || '';
    updateComposerCount();
  }
  function clearFields () {
    if ($('communityTitle')) $('communityTitle').value = '';
    if ($('communityBody')) $('communityBody').value = '';
    editingDraftId = null;
    updateComposerCount();
  }
  function updateComposerCount () {
    const body = $('communityBody');
    const count = $('communityComposerCount');
    if (body && count) count.textContent = body.value.length + ' / 1200';
  }
  function focusComposer () {
    const body = $('communityBody');
    if (body) { body.focus(); body.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }
  function saveDraft () {
    const f = fields();
    if (!f.title && !f.body) { toast('先写一个标题或正文，再存草稿。', 'error'); return; }
    if (editingDraftId) {
      const item = drafts.find(d => d.id === editingDraftId);
      if (item) { Object.assign(item, f, { updated_at: new Date().toISOString() }); }
    } else {
      // 手抖连点不该在草稿箱里堆出 5 份一模一样的东西：同标题同正文只保留一份，重复点击算"更新"。
      const same = drafts.find(d => d && d.title === f.title && d.body === f.body);
      if (same) {
        same.updated_at = new Date().toISOString();
      } else {
        drafts.unshift({ id: id('draft'), ...f, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
      }
    }
    saveDrafts();
    editingDraftId = null;
    renderDrafts();
    toast('草稿已存在本机，没有上传。', 'ok');
    switchTab('drafts');
  }
  function localPublish (f) {
    const post = {
      id: id('local'), author: f.name, topic: f.topic, title: f.title, body: f.body,
      created_at: new Date().toISOString(), likes: 0, replies: [], mine: true
    };
    localPosts.unshift(post);
    rememberMine(post.id);
    saveLocalPosts();
    if (editingDraftId) { drafts = drafts.filter(d => d.id !== editingDraftId); saveDrafts(); }
    editingDraftId = null;
    clearFields();
    renderAll();
    toast('已发布到本机广场。只有这台设备能看到。', 'ok');
  }
  // 校验失败时把字段标成 aria-invalid，读屏才能知道"错在哪个框"；用户一改就清掉。
  function markInvalid (id, msg) {
    const el = $(id);
    if (el) {
      el.setAttribute('aria-invalid', 'true');
      el.focus();
    }
    toast(msg, 'error');
  }

  function clearInvalidOnInput () {
    ['communityTitle', 'communityBody'].forEach(function (id) {
      const el = $(id);
      if (!el || el.dataset.invalidBound === '1') return;
      el.dataset.invalidBound = '1';
      el.addEventListener('input', function () {
        if (el.getAttribute('aria-invalid') === 'true') el.removeAttribute('aria-invalid');
      });
    });
  }

  async function publish () {
    const f = fields();
    if (!f.title) { markInvalid('communityTitle', '先写一个标题。'); return; }
    if (!f.body) { markInvalid('communityBody', '正文不能为空。'); return; }
    write(KEY.name, f.name);
    const status = $('communityComposerStatus');
    if (status) status.textContent = '正在发布…';
    if (mode() === 'remote') {
      try {
        const result = await publishRemote(f);
        const post = Array.isArray(result) ? result[0] : result;
        if (post) { remotePosts.unshift(post); rememberMine(post.id); }
        if (editingDraftId) { drafts = drafts.filter(d => d.id !== editingDraftId); saveDrafts(); }
        editingDraftId = null;
        clearFields();
        renderAll();
        if (status) status.textContent = '已发布到远程社区';
        toast('已发布到远程社区', 'ok');
      } catch (e) {
        if (status) status.textContent = '发布失败：' + short(e.message, 120);
        toast('远程发布失败：' + short(e.message, 120), 'error');
      }
    } else {
      localPublish(f);
      if (status) status.textContent = '已发布到本机';
    }
  }
  function editDraft (draftId) {
    const d = drafts.find(x => x.id === draftId);
    if (!d) return;
    editingDraftId = d.id;
    setFields(d);
    switchTab('feed');
    if ($('communityPublishHint')) $('communityPublishHint').textContent = '正在编辑草稿：发布或再次存草稿都会更新这条，不会重复创建。';
    focusComposer();
  }
  function publishDraft (draftId) {
    const d = drafts.find(x => x.id === draftId);
    if (!d) return;
    editingDraftId = d.id;
    setFields(d);
    switchTab('feed');
    publish();
  }
  function deleteDraft (draftId) {
    drafts = drafts.filter(x => x.id !== draftId);
    saveDrafts();
    renderDrafts();
    toast('草稿已删除', 'ok');
  }

  // ---------- 远程设置 ----------
  function fillConfig () {
    const c = config();
    if ($('communityEndpoint')) $('communityEndpoint').value = c.endpoint;
    if ($('communityAnonKey')) $('communityAnonKey').value = c.key;
    if ($('communityTable')) $('communityTable').value = c.table;
    const status = $('communityConfigStatus');
    if (status) status.textContent = hasRemote() ? '当前已保存远程配置；发布前请先测试连接。' : '当前没有远程配置，使用本机模式。';
  }
  function saveConfig () {
    const endpoint = String(($('communityEndpoint') || {}).value || '').trim().replace(/\/$/, '');
    const key = String(($('communityAnonKey') || {}).value || '').trim();
    const table = String(($('communityTable') || {}).value || '').trim() || 'nexus_posts';
    if (!endpoint || !key) { toast('URL 和 anon key 都要填。', 'error'); return; }
    if (!/^https:\/\//.test(endpoint)) { toast('Supabase URL 必须是 https://。', 'error'); return; }
    if (key.length < 20) { toast('这个 key 看起来太短，请确认复制完整。', 'error'); return; }
    write(KEY.config, { endpoint, key, table });
    leaveForceLocal();
    fillConfig();
    modeLabel();
    toast('远程配置已保存到本机', 'ok');
    if ($('communityConfigStatus')) $('communityConfigStatus').textContent = '配置已保存。点“测试连接”验证表和 RLS 权限。';
    renderAll();
    if (mode() === 'remote') loadRemote();
  }
  async function testConfig () {
    const status = $('communityConfigStatus');
    if (status) status.textContent = '正在测试连接…';
    try {
      await remoteFetch('?select=id&limit=1', { method: 'GET' });
      if (status) status.textContent = '连接成功：能读到表。发布还需要 INSERT 策略。';
      toast('远程连接成功', 'ok');
    } catch (e) {
      if (status) status.textContent = '连接失败：' + short(e.message, 220);
      toast('远程连接失败', 'error');
    }
  }
  function clearConfig () {
    remove(KEY.config);
    leaveForceLocal();
    fillConfig();
    modeLabel();
    renderAll();
    toast('远程配置已清除，回到本机模式。', 'ok');
  }

  // ---------- 交互 ----------
  function switchTab (name) {
    const map = { feed: 'communityFeedView', drafts: 'communityDraftsView', settings: 'communitySettingsView' };
    Object.keys(map).forEach(key => {
      const el = $(map[key]);
      if (el) el.hidden = key !== name;
      const btn = document.querySelector('[data-community-tab="' + key + '"]');
      if (btn) { btn.classList.toggle('on', key === name); btn.setAttribute('aria-selected', key === name ? 'true' : 'false'); }
    });
    if (name === 'drafts') renderDrafts();
  }

  function replyTo (postId, body) {
    const text = String(body || '').trim();
    if (!text) { toast('回应不能为空。', 'error'); return; }
    if (mode() === 'remote') {
      const post = remotePosts.find(p => p.id === postId);
      if (!post) return;
      replyRemote(postId, text.slice(0, 600), fields().name, post.topic).then(result => {
        const item = Array.isArray(result) ? result[0] : result;
        if (item) remotePosts.push(item);
        renderFeed();
        toast('回应已发布到远程社区', 'ok');
      }).catch(e => toast('回应失败：' + short(e.message, 120), 'error'));
      return;
    }
    const post = localPosts.find(p => p.id === postId);
    if (!post) return;
    if (!Array.isArray(post.replies)) post.replies = [];
    post.replies.push({ author: fields().name, body: text.slice(0, 600), created_at: new Date().toISOString() });
    saveLocalPosts();
    renderFeed();
    toast('回应已存在本机', 'ok');
  }

  function bind () {
    const feed = $('communityFeed');
    if (feed) {
      feed.addEventListener('click', function (e) {
        const replyToggle = e.target.closest('[data-community-reply-toggle]');
        if (replyToggle) {
          const article = replyToggle.closest('.community-post');
          const box = article && article.querySelector('.community-reply-box');
          if (box) { box.hidden = !box.hidden; if (!box.hidden) { const ta = box.querySelector('textarea'); if (ta) ta.focus(); } }
          return;
        }
        const replyClose = e.target.closest('[data-community-reply-close]');
        if (replyClose) {
          const article = replyClose.closest('.community-post');
          const box = article && article.querySelector('.community-reply-box');
          if (box) box.hidden = true;
          return;
        }
        const replySubmit = e.target.closest('[data-community-reply-submit]');
        if (replySubmit) {
          const article = replySubmit.closest('.community-post');
          const ta = article && article.querySelector('textarea');
          replyTo(replySubmit.dataset.communityReplySubmit, ta ? ta.value : '');
          return;
        }
        const like = e.target.closest('[data-community-like]');
        if (like) {
          const post = localPosts.find(p => p.id === like.dataset.communityLike);
          if (!post) return;
          post.likes = Number(post.likes || 0) + 1;
          saveLocalPosts();
          renderFeed();
          toast('本机共鸣 +1；不会伪造远程点赞数。', 'ok');
          return;
        }
        const hide = e.target.closest('[data-community-hide]');
        if (hide) {
          hidden.push(hide.dataset.communityHide);
          write(KEY.hidden, hidden);
          renderFeed();
          toast('已在本机隐藏这条。', 'ok');
          return;
        }
        const share = e.target.closest('[data-community-share]');
        if (share) {
          const idValue = share.dataset.communityShare;
          const post = SEEDS.concat(localPosts).find(p => p.id === idValue) || remotePosts.find(p => p.id === idValue);
          if (!post) return;
          const text = '《' + (post.title || '同频广场') + '》\n' + short(post.body || '', 180) + '\n' + location.origin + location.pathname + '?post=' + encodeURIComponent(post.id);
          if (navigator.share) navigator.share({ title: post.title || '同频广场', text }).catch(() => {});
          else if (window.Nexus && window.Nexus.copyText) window.Nexus.copyText(text).then(ok => toast(ok ? '分享文案已复制' : '复制失败', ok ? 'ok' : 'error'));
          return;
        }
        const report = e.target.closest('[data-community-report]');
        if (report) {
          const post = remotePosts.find(p => p.id === report.dataset.communityReport);
          if (!post) return;
          reportRemote(post).then(() => toast('已提交举报，等待管理员处理。', 'ok')).catch(err => toast('举报未提交：' + short(err.message, 100), 'error'));
        }
      });
    }
    const draftsBox = $('communityDrafts');
    if (draftsBox) {
      draftsBox.addEventListener('click', function (e) {
        const edit = e.target.closest('[data-draft-edit]');
        if (edit) { editDraft(edit.dataset.draftEdit); return; }
        const pub = e.target.closest('[data-draft-publish]');
        if (pub) { publishDraft(pub.dataset.draftPublish); return; }
        const del = e.target.closest('[data-draft-delete]');
        if (del) deleteDraft(del.dataset.draftDelete);
      });
    }
    const tabs = document.querySelector('.community-tabs');
    if (tabs) tabs.addEventListener('click', function (e) {
      const tab = e.target.closest('[data-community-tab]');
      if (tab) switchTab(tab.dataset.communityTab);
    });
    const notice = $('communityNotice');
    if (notice) notice.addEventListener('click', function (e) {
      if (e.target.closest('[data-community-notice-close]')) {
        notice.hidden = true;
        return;
      }
      const link = e.target.closest('a[href^="#post-"]');
      if (link) {
        const target = document.getElementById(link.getAttribute('href').slice(1));
        if (target) { target.scrollIntoView({ block: 'center', behavior: 'smooth' }); target.style.borderColor = 'rgba(0,242,254,.55)'; }
      }
    });
    const notifyBtn = $('communityNotify');
    if (notifyBtn) notifyBtn.addEventListener('click', requestNotify);
    const digestBtn = $('communityDigest');
    if (digestBtn) digestBtn.addEventListener('click', openDigest);
    const closeDigestBtn = $('closeCommunityDigest');
    if (closeDigestBtn) closeDigestBtn.addEventListener('click', closeDigest);
    const digestClose = $('communityDigestClose');
    if (digestClose) digestClose.addEventListener('click', closeDigest);
    const copyDigest = $('copyCommunityDigest');
    if (copyDigest) copyDigest.addEventListener('click', function () {
      const text = String(($('communityDigestText') || {}).value || '');
      if (window.Nexus && window.Nexus.copyText) window.Nexus.copyText(text).then(ok => toast(ok ? '周报已复制。' : '复制失败。', ok ? 'ok' : 'error'));
    });
    const digestDraft = $('communityDigestDraft');
    if (digestDraft) digestDraft.addEventListener('click', saveDigestDraft);
    const digestOverlay = $('communityDigestOverlay');
    if (digestOverlay) digestOverlay.addEventListener('click', function (e) { if (e.target === digestOverlay) closeDigest(); });
    const body = $('communityBody');
    if (body) body.addEventListener('input', updateComposerCount);
    const saveDraftBtn = $('communitySaveDraft');
    if (saveDraftBtn) saveDraftBtn.addEventListener('click', saveDraft);
    const publishBtn = $('communityPublish');
    if (publishBtn) publishBtn.addEventListener('click', publish);
    const clearBtn = $('communityClearComposer');
    if (clearBtn) clearBtn.addEventListener('click', function () { clearFields(); toast('已清空表单，草稿仍保留在草稿箱。'); });
    const topicDraft = $('communityTopicDraft');
    if (topicDraft) topicDraft.addEventListener('click', function () {
      const select = $('communityTopicSelect');
      if (select) select.value = TOPICS[0];
      switchTab('feed');
      focusComposer();
    });
    const topicShare = $('communityTopicShare');
    if (topicShare) topicShare.addEventListener('click', function () {
      const text = '本周话题：' + weeklyPrompt() + '\n来 NEXUS 同频广场写一条：' + location.origin + location.pathname;
      if (navigator.share) navigator.share({ title: 'NEXUS 同频广场', text }).catch(() => {});
      else if (window.Nexus && window.Nexus.copyText) window.Nexus.copyText(text).then(ok => toast(ok ? '邀请文案已复制' : '复制失败', ok ? 'ok' : 'error'));
    });
    const templates = $('communityTemplates');
    if (templates) templates.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-community-template]');
      if (!btn) return;
      applyTemplate(btn.dataset.communityTemplate);
    });
    const side = $('communityTopicList');
    if (side) side.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-community-topic]');
      if (!btn) return;
      const select = $('communityTopicSelect');
      if (select) select.value = btn.dataset.communityTopic;
      switchTab('feed');
      focusComposer();
    });
    const checklist = $('communityChecklist');
    if (checklist) checklist.addEventListener('change', function (e) {
      const cb = e.target.closest('[data-community-check]');
      if (!cb) return;
      const checked = read(KEY.checklist, []);
      const idx = checked.indexOf(cb.dataset.communityCheck);
      if (idx === -1) checked.push(cb.dataset.communityCheck); else checked.splice(idx, 1);
      write(KEY.checklist, checked);
    });
    const saveConfigBtn = $('communitySaveConfig');
    if (saveConfigBtn) saveConfigBtn.addEventListener('click', saveConfig);
    const testBtn = $('communityTest');
    if (testBtn) testBtn.addEventListener('click', testConfig);
    const clearConfigBtn = $('communityClearConfig');
    if (clearConfigBtn) clearConfigBtn.addEventListener('click', clearConfig);
  }

  document.addEventListener('DOMContentLoaded', function () {
    topicSelect();
    clearInvalidOnInput();
    renderWeekMeta();
    renderTemplates();
    setInterval(renderWeekMeta, 60000);
    setInterval(function () { if (document.hidden) return; renderWeekMeta(); }, 60000);
    const name = read(KEY.name, '');
    if ($('communityName') && name) $('communityName').value = name;
    const me = identity();
    if ($('communityName') && (!String($('communityName').value || '').trim() || String($('communityName').value || '').trim() === '本机访客')) $('communityName').value = me.name || '本机访客';
    fillConfig();
    renderAll();
    bind();
    if (mode() === 'remote') loadRemote();
    setInterval(function () { if (document.hidden) return; pollReplies(); }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) pollReplies(); });
    const focus = new URLSearchParams(location.search).get('post');
    if (focus) setTimeout(function () {
      const el = document.getElementById('post-' + focus);
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.style.borderColor = 'rgba(0,242,254,.55)'; }
    }, 120);
  });
})();
