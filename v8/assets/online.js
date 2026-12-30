/* NEXUS V10 · Online lobby: anonymous guest identity, Chinese chess 1v1.
   Remote transport: Supabase Auth (anonymous) + PostgREST + polling.
   Local transport: BroadcastChannel + localStorage (two tabs in one browser). */
(function () {
  'use strict';

  var X = window.Xiangqi;
  var cfg = window.NEXUS_ONLINE_CONFIG || {};
  var pointsEl = document.getElementById('onlineXqPoints');
  if (!X || !pointsEl) return;

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    guestName: $('onlineGuestName'), saveName: $('onlineSaveName'), resetGuest: $('onlineResetGuest'),
    guestMeta: $('onlineGuestMeta'), avatar: $('onlineAvatar'), backendBadge: $('onlineBackendBadge'),
    backendNote: $('onlineBackendNote'), headMode: $('onlineHeadMode'), modeBadge: $('onlineModeBadge'),
    actionNote: $('onlineActionNote'), lobby: $('onlineLobby'), roomShell: $('onlineRoomShell'),
    createBtn: $('onlineCreateBtn'), quickBtn: $('onlineQuickBtn'), localBtn: $('onlineLocalBtn'),
    joinCode: $('onlineJoinCode'), joinBtn: $('onlineJoinBtn'), roomCode: $('onlineRoomCode'),
    copyCode: $('onlineCopyCode'), roomState: $('onlineRoomState'), roomMeta: $('onlineRoomMeta'),
    leaveBtn: $('onlineLeaveBtn'), waiting: $('onlineWaiting'), waitCode: $('onlineWaitCode'),
    waitCancel: $('onlineWaitCancel'), arena: $('onlineArena'), vsLabel: $('onlineVsLabel'),
    sideLabel: $('onlineSideLabel'), redName: $('onlineRedName'), redTag: $('onlineRedTag'),
    blackName: $('onlineBlackName'), blackTag: $('onlineBlackTag'), turn: $('onlineTurn'),
    moveNo: $('onlineMoveNo'), statusText: $('onlineStatusText'), statusSub: $('onlineStatusSub'),
    drawBtn: $('onlineDrawBtn'), resignBtn: $('onlineResignBtn'), rematchBtn: $('onlineRematchBtn'),
    historyCount: $('onlineHistoryCount'), moves: $('onlineMoves'), toast: $('onlineToast')
  };
  if (!els.guestName || !els.roomShell) return;

  var KEYS = {
    remoteGuest: 'nexus.online.guest.v1',
    remoteRoom: 'nexus.online.currentRoom.v1',
    nickname: 'nexus.online.nickname.v1',
    demoGuest: 'nexus.online.demo.guest.v1',
    demoRoom: 'nexus.online.demo.currentRoom.v1',
    demoRooms: 'nexus.online.demo.rooms.v1'
  };
  var ttlMs = Math.max(5, Number(cfg.roomTtlMinutes) || 30) * 60000;
  var hasRemote = !!(String(cfg.supabaseUrl || '').trim() && String(cfg.supabaseAnonKey || '').trim());
  var fallbackReason = '';
  var backend = null;
  var guest = null;
  var room = null;
  var mySide = null;
  var points = [];
  var selected = null;
  var targets = [];
  var busy = false;
  var pollingTimer = null;
  var pollBusy = false;
  var toastTimer = 0;
  var lastOfferKey = '';
  var RED_CHARS = { K: '帅', A: '仕', E: '相', N: '马', R: '车', C: '炮', P: '兵' };
  var BLACK_CHARS = { k: '将', a: '士', e: '象', n: '马', r: '车', c: '炮', p: '卒' };
  var NAMES = { K: '帅', A: '仕', E: '相', N: '马', R: '车', C: '炮', P: '兵' };
  var BLACK_NAMES = { k: '将', a: '士', e: '象', n: '马', r: '车', c: '炮', p: '卒' };

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function randomHex(n) {
    var out = '';
    var arr = new Uint8Array(Math.ceil(n / 2));
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr);
    else for (var i = 0; i < arr.length; i += 1) arr[i] = Math.floor(Math.random() * 256);
    for (var j = 0; j < arr.length; j += 1) out += arr[j].toString(16).padStart(2, '0');
    return out.slice(0, n);
  }
  function uuid() {
    if (window.crypto && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = Math.random() * 16 | 0;
      return (c === 'x' ? r : (r & 3 | 8)).toString(16);
    });
  }
  function readJson(storage, key) {
    try { var raw = storage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function writeJson(storage, key, value) {
    try { storage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function defaultNick() { return '游客-' + randomHex(4).toUpperCase(); }
  function shortId(id) { return String(id || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8); }
  function copyBoard(b) { return b.map(function (row) { return row.slice(); }); }
  function sideName(side) { return side === X.RED ? '红方' : '黑方'; }
  function pieceChar(pc) { return X.sideOf(pc) === X.RED ? (RED_CHARS[X.typeOf(pc)] || '') : (BLACK_CHARS[pc] || ''); }
  function pieceName(pc) { return (X.sideOf(pc) === X.RED ? NAMES : BLACK_NAMES)[X.typeOf(pc)] || '棋子'; }
  function isExpired(r) { return !!(r && r.expires_at && Date.parse(r.expires_at) < Date.now() && (r.status === 'waiting' || r.status === 'playing')); }

  function normalizeRoom(raw) {
    if (!raw) return null;
    var r = Object.assign({}, raw);
    if (typeof r.board === 'string') { try { r.board = JSON.parse(r.board); } catch (e) { r.board = X.initialBoard(); } }
    if (!Array.isArray(r.board) || r.board.length !== X.ROWS) r.board = X.initialBoard();
    if (typeof r.moves === 'string') { try { r.moves = JSON.parse(r.moves); } catch (e) { r.moves = []; } }
    if (!Array.isArray(r.moves)) r.moves = [];
    if (typeof r.offer === 'string') { try { r.offer = JSON.parse(r.offer); } catch (e) { r.offer = null; } }
    if (!r.offer || !r.offer.type) r.offer = null;
    r.version = Number(r.version) || 1;
    if (!r.turn) r.turn = X.RED;
    if (!r.status) r.status = 'waiting';
    if (isExpired(r)) r.status = 'expired';
    return r;
  }

  function toast(msg, isError) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.toggle('is-error', !!isError);
    els.toast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.hidden = true; }, 3600);
  }

  /* ---------------- transport: local demo ---------------- */
  function createDemoBackend() {
    var channel = null;
    try { if (window.BroadcastChannel) channel = new BroadcastChannel('nexus-online-demo-v1'); } catch (e) {}
    function all() {
      var map = readJson(localStorage, KEYS.demoRooms);
      return map && typeof map === 'object' ? map : {};
    }
    function saveAll(map) {
      try { localStorage.setItem(KEYS.demoRooms, JSON.stringify(map)); } catch (e) {}
      if (channel) { try { channel.postMessage({ type: 'changed' }); } catch (e2) {} }
    }
    function cleanup(map) {
      var changed = false;
      var now = Date.now();
      Object.keys(map).forEach(function (k) {
        var r = map[k];
        if (!r) { delete map[k]; changed = true; return; }
        var exp = r.expires_at ? Date.parse(r.expires_at) : 0;
        if ((r.status === 'cancelled' || r.status === 'expired') && exp && exp + 3600000 < now) { delete map[k]; changed = true; }
        else if (r.status === 'finished' && exp && exp + 3600000 < now) { delete map[k]; changed = true; }
      });
      return changed;
    }
    function find(map, idOrCode) {
      var keys = Object.keys(map);
      for (var i = 0; i < keys.length; i += 1) {
        var r = map[keys[i]];
        if (r && (r.id === idOrCode || r.room_code === String(idOrCode))) return r;
      }
      return null;
    }
    return {
      mode: 'demo', pollMs: 450,
      info: function () {
        return {
          headMode: 'LOCAL DEMO', badge: '本机演示', cls: 'is-demo',
          note: fallbackReason
            ? '远程暂不可用，已切到本机演示：' + fallbackReason
            : '未配置 Supabase：当前使用本机双标签演示，同一浏览器开两个标签页即可对弈；跨设备联机需在 online-config.js 填入公开 URL 与 anon key。',
          actionNote: '创建房间后，在同一个浏览器新开一个标签页打开本页，输入房间号加入即可双人测试。'
        };
      },
      ensureGuest: function () {
        var saved = readJson(sessionStorage, KEYS.demoGuest);
        var nick = '';
        try { nick = localStorage.getItem(KEYS.nickname) || ''; } catch (e) {}
        if (!saved || !saved.id) {
          saved = { id: 'g-' + randomHex(10), nickname: nick || defaultNick() };
        }
        if (nick) saved.nickname = nick;
        guest = saved;
        writeJson(sessionStorage, KEYS.demoGuest, guest);
        return guest;
      },
      refreshGuest: function () { writeJson(sessionStorage, KEYS.demoGuest, guest); },
      createRoom: async function () {
        var map = all(); cleanup(map);
        var code = '';
        for (var n = 0; n < 20; n += 1) {
          var c = String(Math.floor(100000 + Math.random() * 900000));
          if (!find(map, c)) { code = c; break; }
        }
        if (!code) throw new Error('房间号生成失败，请重试');
        var now = new Date();
        var r = {
          id: 'demo-' + uuid(), room_code: code, status: 'waiting',
          red_id: guest.id, red_name: guest.nickname, black_id: null, black_name: null,
          turn: 'r', board: X.initialBoard(), moves: [], winner: null, reason: '', offer: null,
          version: 1, created_at: now.toISOString(), updated_at: now.toISOString(), expires_at: new Date(now.getTime() + ttlMs).toISOString()
        };
        map[r.id] = r; saveAll(map);
        return normalizeRoom(r);
      },
      joinRoom: async function (code) {
        var map = all(); cleanup(map); saveAll(map);
        var r = find(map, code);
        if (!r) throw new Error('没有找到这个房间，请核对房间号');
        if (isExpired(r)) throw new Error('房间已过期');
        if (r.red_id === guest.id) return normalizeRoom(r);
        if (r.black_id) throw new Error('房间已满或对局已开始');
        if (r.status !== 'waiting') throw new Error('房间已关闭');
        r.black_id = guest.id; r.black_name = guest.nickname; r.status = 'playing'; r.turn = 'r';
        r.version += 1; r.updated_at = new Date().toISOString();
        r.expires_at = new Date(Date.now() + ttlMs).toISOString();
        map[r.id] = r; saveAll(map);
        return normalizeRoom(r);
      },
      quickMatch: async function () {
        var map = all(); cleanup(map);
        var keys = Object.keys(map);
        for (var i = 0; i < keys.length; i += 1) {
          var r = map[keys[i]];
          if (r && r.status === 'waiting' && !r.black_id && r.red_id !== guest.id && !isExpired(r)) {
            try { return await this.joinRoom(r.room_code); } catch (e) {}
          }
        }
        return this.createRoom();
      },
      getRoom: async function (id) {
        var map = all(); var r = find(map, id);
        return r ? normalizeRoom(r) : null;
      },
      updateRoom: async function (current, patch, expectedVersion) {
        var map = all(); var r = find(map, current.id);
        if (!r || Number(r.version) !== Number(expectedVersion)) return null;
        Object.assign(r, patch);
        r.version = Number(expectedVersion) + 1;
        r.updated_at = new Date().toISOString();
        r.expires_at = new Date(Date.now() + ttlMs).toISOString();
        map[r.id] = r; saveAll(map);
        return normalizeRoom(r);
      },
      appendMove: async function () { return true; },
      saveCurrentRoom: function (id) { try { sessionStorage.setItem(KEYS.demoRoom, id); } catch (e) {} },
      loadCurrentRoom: function () { try { return sessionStorage.getItem(KEYS.demoRoom) || ''; } catch (e) { return ''; } },
      clearCurrentRoom: function () { try { sessionStorage.removeItem(KEYS.demoRoom); } catch (e) {} },
      onChange: function (fn) {
        if (channel) channel.addEventListener('message', fn);
        window.addEventListener('storage', function (e) { if (e.key === KEYS.demoRooms) fn(); });
      }
    };
  }

  /* ---------------- transport: Supabase ---------------- */
  function createRemoteBackend() {
    var base = String(cfg.supabaseUrl || '').trim().replace(/\/+$/, '');
    var key = String(cfg.supabaseAnonKey || '').trim();
    var pollMs = Math.max(500, Number(cfg.pollMs) || 900);

    function saveGuest() { writeJson(localStorage, KEYS.remoteGuest, guest); }
    function loadGuest() { return readJson(localStorage, KEYS.remoteGuest); }
    function authHeaders() {
      return { apikey: key, Authorization: 'Bearer ' + ((guest && guest.token) || key), 'Content-Type': 'application/json' };
    }
    async function refreshToken() {
      if (!guest || !guest.refreshToken) throw new Error('匿名会话已过期，请重置游客');
      var res = await fetch(base + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: guest.refreshToken })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok || !data.access_token) throw new Error(data.msg || data.error_description || '匿名会话刷新失败');
      guest.token = data.access_token;
      if (data.refresh_token) guest.refreshToken = data.refresh_token;
      if (data.user && data.user.id) guest.id = data.user.id;
      saveGuest();
    }
    async function signUpAnonymous() {
      var res = await fetch(base + '/auth/v1/signup', {
        method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: {}, gotrue_meta_security: {} })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) throw new Error(data.msg || data.error_description || data.message || ('匿名登录失败 HTTP ' + res.status));
      var session = data.session || (data.access_token ? data : null);
      if (!session || !session.access_token) throw new Error('未返回匿名会话；请确认 Supabase 已开启 Anonymous Sign-in');
      var uid = (data.user && data.user.id) || (session.user && session.user.id) || '';
      if (!uid) throw new Error('匿名会话缺少用户 ID');
      return { uid: uid, token: session.access_token, refreshToken: session.refresh_token || '' };
    }
    async function request(path, opts, retried) {
      opts = opts || {};
      var headers = Object.assign(authHeaders(), opts.headers || {});
      var res = await fetch(base + path, {
        method: opts.method || 'GET', headers: headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined
      });
      if (res.status === 401 && !retried && guest && guest.refreshToken) {
        await refreshToken();
        return request(path, opts, true);
      }
      if (!res.ok) {
        var text = await res.text();
        var msg = text;
        try { var j = JSON.parse(text); msg = j.message || j.msg || j.error_description || j.error || text; } catch (e) {}
        var err = new Error(String(msg || ('HTTP ' + res.status)).slice(0, 180));
        err.status = res.status;
        throw err;
      }
      if (res.status === 204) return null;
      var body = await res.text();
      if (!body) return null;
      try { return JSON.parse(body); } catch (e) { return null; }
    }
    function one(data) { return Array.isArray(data) ? (data[0] || null) : data; }
    async function uniqueCode() {
      for (var i = 0; i < 8; i += 1) {
        var code = String(Math.floor(100000 + Math.random() * 900000));
        var hit = await request('/rest/v1/nexus_rooms?room_code=eq.' + code + '&select=id');
        if (!Array.isArray(hit) || !hit.length) return code;
      }
      throw new Error('房间号生成失败，请重试');
    }
    async function cleanup() {
      try { await request('/rest/v1/rpc/nexus_cleanup_expired_rooms', { method: 'POST', body: {} }); } catch (e) {}
    }
    return {
      mode: 'remote', pollMs: pollMs,
      info: function () {
        return {
          headMode: 'REMOTE READY', badge: 'SUPABASE 已连接', cls: 'is-live',
          note: '已通过 Supabase Anonymous Sign-in 建立匿名游客会话；创建房间后可跨设备邀请朋友加入。',
          actionNote: '房间与棋局会同步到 Supabase；不采集邮箱、手机号或本地便签等隐私数据。'
        };
      },
      ensureGuest: async function () {
        var saved = loadGuest();
        var nick = '';
        try { nick = localStorage.getItem(KEYS.nickname) || ''; } catch (e) {}
        if (saved && saved.id && saved.token) {
          guest = Object.assign({ nickname: nick || saved.nickname || defaultNick() }, saved);
          return guest;
        }
        var a = await signUpAnonymous();
        guest = { id: a.uid, nickname: nick || defaultNick(), token: a.token, refreshToken: a.refreshToken };
        saveGuest();
        return guest;
      },
      refreshGuest: function () { saveGuest(); },
      createRoom: async function () {
        await cleanup();
        var code = await uniqueCode();
        var now = new Date();
        var row = {
          room_code: code, status: 'waiting',
          red_id: guest.id, red_name: guest.nickname, black_id: null, black_name: null,
          turn: 'r', board: X.initialBoard(), moves: [], winner: null, reason: '', offer: null,
          version: 1, created_at: now.toISOString(), updated_at: now.toISOString(),
          expires_at: new Date(now.getTime() + ttlMs).toISOString()
        };
        var out = await request('/rest/v1/nexus_rooms', { method: 'POST', headers: { Prefer: 'return=representation' }, body: row });
        var created = one(out);
        if (!created) throw new Error('创建房间失败：数据库未返回房间');
        return normalizeRoom(created);
      },
      joinRoom: async function (code) {
        var rows = await request('/rest/v1/nexus_rooms?room_code=eq.' + encodeURIComponent(code) + '&order=updated_at.desc&select=*');
        var r = normalizeRoom(one(rows));
        if (!r) throw new Error('没有找到这个房间，请核对房间号');
        if (r.status === 'expired') throw new Error('房间已过期');
        if (r.red_id === guest.id) return r;
        if (r.black_id) throw new Error('房间已满或对局已开始');
        if (r.status !== 'waiting') throw new Error('房间已关闭');
        var patch = {
          black_id: guest.id, black_name: guest.nickname, status: 'playing', turn: 'r',
          version: r.version + 1, updated_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + ttlMs).toISOString()
        };
        var out = await request('/rest/v1/nexus_rooms?id=eq.' + encodeURIComponent(r.id) + '&status=eq.waiting&black_id=is.null&version=eq.' + r.version, {
          method: 'PATCH', headers: { Prefer: 'return=representation' }, body: patch
        });
        var joined = one(out);
        if (!joined) throw new Error('手慢了，房间刚被其他人加入');
        return normalizeRoom(joined);
      },
      quickMatch: async function () {
        await cleanup();
        var nowIso = new Date().toISOString();
        var rows = await request('/rest/v1/nexus_rooms?status=eq.waiting&black_id=is.null&expires_at=gt.' + encodeURIComponent(nowIso) + '&order=created_at.asc&limit=6&select=*');
        if (Array.isArray(rows)) {
          for (var i = 0; i < rows.length; i += 1) {
            if (rows[i].red_id === guest.id) continue;
            try { return await this.joinRoom(rows[i].room_code); } catch (e) {}
          }
        }
        return this.createRoom();
      },
      getRoom: async function (id) {
        var rows = await request('/rest/v1/nexus_rooms?id=eq.' + encodeURIComponent(id) + '&select=*');
        return normalizeRoom(one(rows));
      },
      updateRoom: async function (current, patch, expectedVersion) {
        var body = Object.assign({}, patch, {
          version: Number(expectedVersion) + 1,
          updated_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + ttlMs).toISOString()
        });
        var out = await request('/rest/v1/nexus_rooms?id=eq.' + encodeURIComponent(current.id) + '&version=eq.' + expectedVersion, {
          method: 'PATCH', headers: { Prefer: 'return=representation' }, body: body
        });
        return normalizeRoom(one(out));
      },
      appendMove: async function (current, move, side) {
        try {
          await request('/rest/v1/nexus_moves', {
            method: 'POST', headers: { Prefer: 'return=minimal' },
            body: {
              room_id: current.id, seq: move.seq, user_id: guest.id, side: side,
              from_r: move.from[0], from_c: move.from[1], to_r: move.to[0], to_c: move.to[1], label: move.label || ''
            }
          });
        } catch (e) {}
      },
      saveCurrentRoom: function (id) { try { localStorage.setItem(KEYS.remoteRoom, id); } catch (e) {} },
      loadCurrentRoom: function () { try { return localStorage.getItem(KEYS.remoteRoom) || ''; } catch (e) { return ''; } },
      clearCurrentRoom: function () { try { localStorage.removeItem(KEYS.remoteRoom); } catch (e) {} },
      onChange: function () {}
    };
  }

  /* ---------------- UI: identity & backend ---------------- */
  function paintGuest() {
    if (!guest) return;
    els.guestName.value = guest.nickname;
    els.avatar.textContent = guest.nickname.replace(/^游客-?/, '').slice(0, 1).toUpperCase() || 'G';
    els.guestMeta.textContent = '游客 ID ' + shortId(guest.id) + (backend.mode === 'remote'
      ? ' · 匿名会话保存在当前浏览器，清缓存即新游客。'
      : ' · 本机演示身份仅本标签页有效，开新标签页即另一位游客。');
  }
  function paintBackend() {
    var info = backend.info();
    els.headMode.textContent = info.headMode;
    els.backendBadge.textContent = info.badge;
    els.backendBadge.className = 'online-status-pill ' + info.cls;
    els.backendNote.textContent = info.note;
    els.actionNote.textContent = info.actionNote;
  }

  /* ---------------- board rendering ---------------- */
  function buildBoard() {
    pointsEl.innerHTML = '';
    points = [];
    for (var r = 0; r < X.ROWS; r += 1) {
      for (var c = 0; c < X.COLS; c += 1) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'xq-point';
        b.dataset.r = String(r);
        b.dataset.c = String(c);
        b.style.left = (6 + c * 11) + '%';
        b.style.top = (5 + r * 10) + '%';
        b.setAttribute('aria-label', '空位，第' + (c + 1) + '列第' + (r + 1) + '行');
        pointsEl.appendChild(b);
        points.push(b);
      }
    }
  }
  function findTarget(r, c) {
    for (var i = 0; i < targets.length; i += 1) if (targets[i].to[0] === r && targets[i].to[1] === c) return targets[i];
    return null;
  }
  function renderBoard() {
    if (!room) return;
    var st = X.status(room.board, room.turn);
    var last = room.moves.length ? room.moves[room.moves.length - 1] : null;
    for (var i = 0; i < points.length; i += 1) {
      var b = points[i];
      var r = Number(b.dataset.r), c = Number(b.dataset.c);
      var pc = room.board[r][c];
      b.className = 'xq-point';
      if (!pc) b.classList.add('is-empty');
      b.innerHTML = '';
      if (pc) {
        var span = document.createElement('span');
        span.className = 'xq-piece ' + (X.sideOf(pc) === X.RED ? 'red' : 'black');
        span.textContent = pieceChar(pc);
        b.appendChild(span);
      }
      var extra = selected && selected[0] === r && selected[1] === c ? '，已选中' : '';
      b.setAttribute('aria-label', (pc ? sideName(X.sideOf(pc)) + pieceName(pc) : '空位') + '，第' + (c + 1) + '列第' + (r + 1) + '行' + extra);
      if (selected && selected[0] === r && selected[1] === c) b.classList.add('is-selected');
      if (last) {
        if ((last.from[0] === r && last.from[1] === c) || (last.to[0] === r && last.to[1] === c)) b.classList.add('is-last');
      }
      var target = selected ? findTarget(r, c) : null;
      if (target) b.classList.add(target.capture ? 'is-capture' : 'is-target');
      if (room.status === 'playing' && st.check && pc && X.sideOf(pc) === room.turn && X.typeOf(pc) === 'K') b.classList.add('is-check');
      if (room.status === 'finished' && room.winner && room.winner !== 'draw' && pc && X.sideOf(pc) !== room.winner && X.typeOf(pc) === 'K') b.classList.add('is-check');
    }
  }
  function renderMoves() {
    els.moves.innerHTML = '';
    if (!room.moves.length) {
      var empty = document.createElement('li');
      empty.className = 'xq-empty';
      empty.textContent = room.status === 'waiting' ? '等待对手加入，红方先走。' : '走子记录会在这里同步出现。';
      els.moves.appendChild(empty);
    } else {
      room.moves.forEach(function (m, idx) {
        var li = document.createElement('li');
        var n = document.createElement('b');
        n.textContent = String(idx + 1);
        var text = document.createElement('span');
        text.textContent = (m.side === X.RED ? '红' : '黑') + ' · ' + (m.label || '走子') + (m.check ? ' · 将军' : '');
        li.appendChild(n); li.appendChild(text);
        els.moves.appendChild(li);
      });
      els.moves.scrollTop = els.moves.scrollHeight;
    }
    els.historyCount.textContent = room.moves.length + ' 手';
  }
  function renderRoom() {
    if (!room) return;
    var isOnline = room.status === 'playing' || room.status === 'finished';
    els.lobby.hidden = true;
    els.roomShell.hidden = false;
    els.waiting.hidden = isOnline;
    els.arena.hidden = !isOnline;
    els.roomCode.textContent = room.room_code;
    els.waitCode.textContent = room.room_code;
    els.roomState.textContent = room.status === 'waiting' ? '等待对手' : room.status === 'playing' ? '对局中' : room.status === 'finished' ? '已结束' : '已过期';
    els.roomMeta.textContent = (room.red_name || '红方') + ' vs ' + (room.black_name || '等待加入') + ' · 房间 ' + room.room_code;
    els.redName.textContent = room.red_name || '等待加入';
    els.blackName.textContent = room.black_name || '等待加入';
    els.redTag.textContent = room.red_id === guest.id ? '你' : '对手';
    els.blackTag.textContent = !room.black_id ? '等待' : (room.black_id === guest.id ? '你' : '对手');
    els.vsLabel.textContent = '房间 ' + room.room_code;
    els.sideLabel.textContent = mySide ? ('你执' + (mySide === X.RED ? '红方' : '黑方')) : '观战';
    els.turn.classList.toggle('b', room.turn === X.BLACK);
    var redBox = els.redName.parentElement;
    var blackBox = els.blackName.parentElement;
    if (redBox && redBox.classList) redBox.classList.toggle('is-turn', room.status === 'playing' && room.turn === X.RED);
    if (blackBox && blackBox.classList) blackBox.classList.toggle('is-turn', room.status === 'playing' && room.turn === X.BLACK);

    if (room.status === 'waiting') {
      els.turn.textContent = '等待入座';
      els.moveNo.textContent = 'WAITING';
      els.statusText.textContent = '等待对手加入';
      els.statusSub.textContent = '把房间号发给朋友；对方输入房间号后执黑加入，红方先走。';
    } else if (room.status === 'finished') {
      els.turn.textContent = '终局';
      els.moveNo.textContent = 'GAME OVER';
      var resultText = room.winner === 'draw' ? '和棋' : room.winner === mySide ? '你赢了' : '对手获胜';
      els.statusText.textContent = resultText;
      els.statusSub.textContent = (room.reason || '对局结束') + '。点「再来一局」可向对手发起新局。';
    } else {
      var st = X.status(room.board, room.turn);
      els.turn.textContent = sideName(room.turn) + '走棋';
      els.moveNo.textContent = 'MOVE ' + (room.moves.length + 1);
      if (room.turn === mySide) {
        els.statusText.textContent = st.check ? '被将军，先解围' : '轮到你';
        els.statusSub.textContent = st.check ? '你的将帅正被攻击，只能走能解除将军的棋。' : '点一枚己方棋子，棋盘会标出可走位置；落子后自动同步给对手。';
      } else {
        els.statusText.textContent = '等待对手走棋';
        els.statusSub.textContent = '对手走子后，局面会自动同步到这块棋盘。';
      }
    }

    var offer = room.offer || null;
    if (room.status === 'playing') {
      els.drawBtn.textContent = offer && offer.type === 'draw' ? (offer.by === guest.id ? '撤回和棋' : '同意和棋') : '提议和棋';
      els.resignBtn.textContent = '认输';
      els.rematchBtn.hidden = true;
      els.drawBtn.disabled = false;
      els.resignBtn.disabled = false;
    } else if (room.status === 'finished') {
      els.drawBtn.disabled = true;
      els.resignBtn.disabled = true;
      els.rematchBtn.hidden = false;
      els.rematchBtn.textContent = offer && offer.type === 'rematch' ? (offer.by === guest.id ? '撤回再战' : '接受再来一局') : '再来一局';
    } else {
      els.drawBtn.disabled = true;
      els.resignBtn.disabled = true;
      els.rematchBtn.hidden = true;
    }

    // Offer notifications once per new offer state.
    var offerKey = offer ? (offer.type + ':' + offer.by) : '';
    if (offerKey && offerKey !== lastOfferKey && offer.by !== guest.id) {
      toast(offer.type === 'draw' ? '对手提议和棋，可在右侧同意或继续对弈。' : '对手想再来一局，点「接受再来一局」。');
    }
    lastOfferKey = offerKey;

    renderBoard();
    renderMoves();
  }

  /* ---------------- room lifecycle ---------------- */
  function stopPolling() {
    if (pollingTimer) { clearInterval(pollingTimer); pollingTimer = null; }
  }
  function startPolling() {
    if (pollingTimer) return;
    pollingTimer = setInterval(pollNow, backend.pollMs);
  }
  async function pollNow() {
    if (!room || pollBusy || busy) return;
    pollBusy = true;
    try {
      var fresh = await backend.getRoom(room.id);
      if (!fresh || fresh.status === 'cancelled' || fresh.status === 'expired') {
        toast(fresh && fresh.status === 'expired' ? '房间已过期（30 分钟空闲回收）。' : '房间已失效或已关闭。', true);
        leaveLocal();
        return;
      }
      var offerChanged = JSON.stringify(fresh.offer || null) !== JSON.stringify(room.offer || null);
      if (fresh.version !== room.version || offerChanged) {
        selected = null; targets = [];
        room = fresh;
        mySide = room.red_id === guest.id ? X.RED : room.black_id === guest.id ? X.BLACK : null;
        renderRoom();
      }
    } catch (e) {
      // Transient network errors do not destroy the room; next poll retries.
    } finally { pollBusy = false; }
  }
  function saveCurrent() { if (room) backend.saveCurrentRoom(room.id); }
  function clearCurrent() { backend.clearCurrentRoom(); }
  function leaveLocal() {
    stopPolling();
    clearCurrent();
    room = null; mySide = null; selected = null; targets = []; lastOfferKey = '';
    els.roomShell.hidden = true;
    els.lobby.hidden = false;
    els.toast.hidden = true;
  }
  function enterRoom(raw) {
    var r = normalizeRoom(raw);
    if (!r) return;
    if (room && room.id === r.id && r.version < room.version) return;
    var changedGame = !room || room.id !== r.id || room.version !== r.version;
    room = r;
    mySide = room.red_id === guest.id ? X.RED : room.black_id === guest.id ? X.BLACK : null;
    if (changedGame) { selected = null; targets = []; }
    saveCurrent();
    renderRoom();
    startPolling();
  }
  async function updateCAS(patch, retryMessage) {
    if (!room || busy) return null;
    busy = true;
    try {
      var updated = await backend.updateRoom(room, patch, room.version);
      if (updated) {
        enterRoom(updated);
        return updated;
      }
      var fresh = await backend.getRoom(room.id);
      if (fresh) enterRoom(fresh);
      toast(retryMessage || '棋局已更新，已同步到最新局面。');
      return null;
    } catch (e) {
      toast('同步失败：' + (e && e.message ? e.message : '网络异常'), true);
      return null;
    } finally { busy = false; }
  }

  async function createRoom() {
    if (busy) return;
    busy = true; els.createBtn.disabled = true;
    try {
      var r = await backend.createRoom();
      enterRoom(r);
      toast('房间已创建：' + r.room_code + '。把房间号发给朋友。');
    } catch (e) { toast('创建失败：' + (e.message || '未知错误'), true); }
    finally { busy = false; els.createBtn.disabled = false; }
  }
  async function joinRoom(code) {
    code = String(code || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(code)) { toast('请输入 6 位数字房间号。', true); return; }
    if (busy) return;
    busy = true; els.joinBtn.disabled = true;
    try {
      var r = await backend.joinRoom(code);
      enterRoom(r);
      toast(r.status === 'waiting' ? '已回到房间 ' + r.room_code + '。' : '已加入房间 ' + r.room_code + '，你执黑方。');
    } catch (e) { toast('加入失败：' + (e.message || '未知错误'), true); }
    finally { busy = false; els.joinBtn.disabled = false; }
  }
  async function quickMatch() {
    if (busy) return;
    busy = true; els.quickBtn.disabled = true;
    try {
      var r = await backend.quickMatch();
      enterRoom(r);
      toast(r.status === 'waiting' ? '已创建新房间 ' + r.room_code + '，等待对手。' : '已匹配到房间 ' + r.room_code + '。');
    } catch (e) { toast('匹配失败：' + (e.message || '未知错误'), true); }
    finally { busy = false; els.quickBtn.disabled = false; }
  }

  /* ---------------- game actions ---------------- */
  function selectPiece(r, c) {
    var pc = room.board[r][c];
    if (!pc || X.sideOf(pc) !== room.turn || room.turn !== mySide) return false;
    selected = [r, c];
    targets = X.legalMoves(room.board, room.turn).filter(function (m) { return m.from[0] === r && m.from[1] === c; });
    renderBoard();
    return true;
  }
  async function submitMove(move) {
    if (!room || room.status !== 'playing' || room.turn !== mySide || busy) return;
    var before = copyBoard(room.board);
    var pc = before[move.from[0]][move.from[1]];
    if (!pc || X.sideOf(pc) !== room.turn) return;
    var legal = X.legalMoves(before, room.turn).filter(function (m) {
      return m.from[0] === move.from[0] && m.from[1] === move.from[1] && m.to[0] === move.to[0] && m.to[1] === move.to[1];
    });
    if (!legal.length) return;
    var actual = legal[0];
    var side = room.turn;
    var label = X.moveLabel(actual, before);
    var nextBoard = X.applyMove(before, actual);
    var nextTurn = X.other(side);
    var st = X.status(nextBoard, nextTurn);
    var nextMoves = room.moves.concat([{ seq: room.moves.length + 1, side: side, from: actual.from.slice(), to: actual.to.slice(), label: label, check: !!st.check, uid: guest.id }]);
    var patch = { board: nextBoard, turn: nextTurn, moves: nextMoves, offer: null };
    if (st.over) { patch.status = 'finished'; patch.winner = st.winner; patch.reason = st.reason; }
    selected = null; targets = [];
    els.statusText.textContent = '正在同步走子…';
    var updated = await updateCAS(patch, '棋盘已有更新，已同步到最新局面。');
    if (updated) backend.appendMove(updated, nextMoves[nextMoves.length - 1], side);
  }
  async function resignGame() {
    if (!room || room.status !== 'playing' || !mySide) return;
    if (!window.confirm('确定认输吗？对手将获胜。')) return;
    var updated = await updateCAS({ status: 'finished', winner: X.other(mySide), reason: '认输', offer: null });
    if (updated) toast('已认输。');
  }
  async function drawAction() {
    if (!room || room.status !== 'playing') return;
    var offer = room.offer;
    if (offer && offer.type === 'draw') {
      if (offer.by === guest.id) {
        var cleared = await updateCAS({ offer: null });
        if (cleared) toast('已撤回和棋请求。');
      } else {
        var done = await updateCAS({ status: 'finished', winner: 'draw', reason: '和棋', offer: null });
        if (done) toast('双方和棋。');
      }
      return;
    }
    var sent = await updateCAS({ offer: { type: 'draw', by: guest.id } });
    if (sent) toast('已发送和棋请求，等待对手回应。');
  }
  async function rematchAction() {
    if (!room || room.status !== 'finished') return;
    var offer = room.offer;
    if (offer && offer.type === 'rematch') {
      if (offer.by === guest.id) {
        var cleared = await updateCAS({ offer: null });
        if (cleared) toast('已撤回再来一局请求。');
      } else {
        var next = await updateCAS({ status: 'playing', board: X.initialBoard(), turn: X.RED, moves: [], winner: null, reason: '', offer: null });
        if (next) toast('新对局开始，红方先走。');
      }
      return;
    }
    var sent = await updateCAS({ offer: { type: 'rematch', by: guest.id } });
    if (sent) toast('已发送再来一局请求，等待对手回应。');
  }
  async function leaveRoom() {
    if (!room) return;
    if (room.status === 'playing') {
      if (!window.confirm('对局进行中，离开将按认输处理，确定离开吗？')) return;
      if (mySide) {
        try { await backend.updateRoom(room, { status: 'finished', winner: X.other(mySide), reason: '离开房间', offer: null }, room.version); } catch (e) {}
      }
    } else if (room.status === 'waiting' && room.red_id === guest.id) {
      try { await backend.updateRoom(room, { status: 'cancelled', offer: null }, room.version); } catch (e) {}
    }
    leaveLocal();
    toast('已离开房间。');
  }

  /* ---------------- guest identity actions ---------------- */
  async function saveNickname() {
    var name = String(els.guestName.value || '').trim().replace(/\s+/g, ' ').slice(0, 16);
    if (!name) { toast('昵称不能为空。', true); els.guestName.value = guest.nickname; return; }
    guest.nickname = name;
    backend.refreshGuest();
    try { localStorage.setItem(KEYS.nickname, name); } catch (e) {}
    paintGuest();
    if (room && (room.status === 'waiting' || room.status === 'playing') && mySide) {
      var patch = {};
      if (room.red_id === guest.id) patch.red_name = name;
      if (room.black_id === guest.id) patch.black_name = name;
      if (Object.keys(patch).length) await updateCAS(patch, '昵称已保存；棋局有更新，可稍后再试同步昵称。');
    }
    toast('昵称已保存：' + name);
  }
  async function resetGuest() {
    if (!window.confirm('重置游客身份后，当前房间与战绩无法找回。确定重置吗？')) return;
    if (room) await leaveRoom();
    if (backend.mode === 'remote') { try { localStorage.removeItem(KEYS.remoteGuest); } catch (e) {} }
    else { try { sessionStorage.removeItem(KEYS.demoGuest); } catch (e) {} }
    try { localStorage.removeItem(KEYS.nickname); } catch (e2) {}
    try { await backend.ensureGuest(); } catch (e) {
      // If remote guest creation fails now, fall back to demo for this session.
      fallbackReason = e.message || '未知错误';
      backend = createDemoBackend();
      await backend.ensureGuest();
      paintBackend();
    }
    paintGuest();
    toast('已生成新的匿名游客身份。');
  }

  /* ---------------- events ---------------- */
  pointsEl.addEventListener('click', function (ev) {
    var b = ev.target.closest ? ev.target.closest('.xq-point') : null;
    if (!b || !room || room.status !== 'playing' || room.turn !== mySide || busy) return;
    var r = Number(b.dataset.r), c = Number(b.dataset.c);
    if (selected) {
      var move = findTarget(r, c);
      if (move) { submitMove({ from: selected.slice(), to: move.to.slice() }); return; }
    }
    if (room.board[r][c] && X.sideOf(room.board[r][c]) === room.turn) {
      selectPiece(r, c);
      return;
    }
    selected = null; targets = [];
    renderBoard();
  });

  els.createBtn.addEventListener('click', createRoom);
  els.quickBtn.addEventListener('click', quickMatch);
  els.joinBtn.addEventListener('click', function () { joinRoom(els.joinCode.value); });
  els.joinCode.addEventListener('input', function () { els.joinCode.value = els.joinCode.value.replace(/\D/g, '').slice(0, 6); });
  els.joinCode.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); joinRoom(els.joinCode.value); } });
  els.localBtn.addEventListener('click', function () { var t = document.getElementById('tabChess'); if (t) t.click(); });
  els.leaveBtn.addEventListener('click', leaveRoom);
  els.waitCancel.addEventListener('click', leaveRoom);
  els.drawBtn.addEventListener('click', drawAction);
  els.resignBtn.addEventListener('click', resignGame);
  els.rematchBtn.addEventListener('click', rematchAction);
  els.saveName.addEventListener('click', saveNickname);
  els.guestName.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveNickname(); } });
  els.resetGuest.addEventListener('click', resetGuest);
  els.copyCode.addEventListener('click', function () {
    var code = room ? room.room_code : '';
    if (!code) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(function () { toast('房间号已复制：' + code); }, function () { toast('复制失败，请手动记下：' + code, true); });
    } else {
      var ta = document.createElement('textarea');
      ta.value = code; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('房间号已复制：' + code); }
      catch (e) { toast('复制失败，请手动记下：' + code, true); }
      ta.remove();
    }
  });

  /* ---------------- boot ---------------- */
  async function boot() {
    buildBoard();
    if (hasRemote) {
      var remote = createRemoteBackend();
      try {
        await remote.ensureGuest();
        backend = remote;
      } catch (e) {
        fallbackReason = (e && e.message) ? e.message : '远程初始化失败';
        backend = createDemoBackend();
        await backend.ensureGuest();
      }
    } else {
      backend = createDemoBackend();
      await backend.ensureGuest();
    }
    paintBackend();
    paintGuest();
    backend.onChange(function () { setTimeout(pollNow, 40); });
    var savedId = backend.loadCurrentRoom();
    if (savedId) {
      try {
        var savedRoom = await backend.getRoom(savedId);
        if (savedRoom && savedRoom.status !== 'cancelled' && savedRoom.status !== 'expired') {
          enterRoom(savedRoom);
          return;
        }
      } catch (e) {}
      backend.clearCurrentRoom();
    }
    renderLobby();
    window.NEXUS_ONLINE_MODE = backend.mode;
  }
  function renderLobby() {
    els.roomShell.hidden = true;
    els.lobby.hidden = false;
    els.toast.hidden = true;
  }

  window.NexusOnline = {
    get state() { return room ? clone({ room: room, mySide: mySide, guest: { id: guest && guest.id, nickname: guest && guest.nickname }, mode: backend && backend.mode }) : null; },
    createRoom: createRoom,
    joinRoom: joinRoom,
    quickMatch: quickMatch,
    leaveRoom: leaveRoom
  };

  boot().catch(function (e) {
    // Last-resort UI fallback: never leave the page as an empty black box.
    try {
      backend = createDemoBackend();
      backend.ensureGuest().then(function () { paintBackend(); paintGuest(); renderLobby(); });
    } catch (e2) {}
  });
})();