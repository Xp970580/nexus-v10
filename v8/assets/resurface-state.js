/* NEXUS V9 · Resurface State
 * 本机回捞状态：只写 localStorage，不上传、不调用 AI。
 * 键：nexus.v8.resurface.v1
 */
(function () {
  'use strict';

  const KEY = 'nexus.v8.resurface.v1';
  const VERSION = 1;
  const DAY = 86400000;
  const MAX_ITEMS = 1000;
  const MAX_EVENTS = 200;
  const MAX_JSON = 200 * 1024;

  let clockFloor = 0;
  let remoteState = null;
  let channel = null;

  try {
    if (typeof BroadcastChannel === 'function') {
      channel = new BroadcastChannel('nexus.resurface.v1');
      channel.onmessage = function (event) {
        const data = event && event.data;
        if (!data || data.type !== 'state' || data.key !== KEY || !data.state) return;
        try {
          const next = normalize(data.state);
          if (!remoteState || (Number(next.updatedAt) || 0) > (Number(remoteState.updatedAt) || 0)) {
            remoteState = next;
            clockFloor = Math.max(clockFloor, Number(next.lastSeen) || 0, Number(next.updatedAt) || 0);
          }
        } catch (e) { /* 忽略损坏的广播 */ }
      };
    }
  } catch (e) { channel = null; }

  // 时钟回拨保护：本机时间只允许前进，不允许因为系统时间回拨而让已稍后/已忽略的内容提前回来。
  function nowMs() {
    const t = Date.now();
    if (t > clockFloor) clockFloor = t;
    return clockFloor;
  }

  function dateKey(ms) {
    const d = new Date(Number(ms) || nowMs());
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function randomSalt() {
    return Math.random().toString(36).slice(2, 8);
  }

  function emptyState() {
    return {
      version: VERSION,
      updatedAt: nowMs(),
      lastSeen: nowMs(),
      seed: dateKey(nowMs()) + ':' + randomSalt(),
      items: {},
      counters: {
        date: dateKey(nowMs()),
        shown: 0,
        opened: 0,
        done: 0,
        later: 0,
        not_interested: 0,
        refreshes: 0
      },
      days: {},
      today: { date: dateKey(nowMs()), keys: [], done: [] },
      events: [],
      lastAction: null
    };
  }

  function normalize(raw) {
    const base = emptyState();
    if (!raw || typeof raw !== 'object') return base;
    const out = base;
    out.version = VERSION;
    out.updatedAt = Number(raw.updatedAt) || out.updatedAt;
    out.lastSeen = Math.max(Number(raw.lastSeen) || 0, Number(raw.updatedAt) || 0, out.lastSeen);
    out.seed = typeof raw.seed === 'string' && raw.seed ? raw.seed : out.seed;
    out.items = raw.items && typeof raw.items === 'object' && !Array.isArray(raw.items) ? raw.items : {};
    const c = raw.counters && typeof raw.counters === 'object' ? raw.counters : {};
    out.counters = {
      date: typeof c.date === 'string' ? c.date : out.counters.date,
      shown: Number(c.shown) || 0,
      opened: Number(c.opened) || 0,
      done: Number(c.done) || 0,
      later: Number(c.later) || 0,
      not_interested: Number(c.not_interested) || 0,
      refreshes: Number(c.refreshes) || 0
    };
    out.days = raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days) ? raw.days : {};
    if (!raw.days && /^\d{4}-\d{2}-\d{2}$/.test(String(out.counters.date || ''))) {
      out.days[out.counters.date] = {
        shown: out.counters.shown,
        opened: out.counters.opened,
        done: out.counters.done,
        later: out.counters.later,
        not_interested: out.counters.not_interested,
        refreshes: out.counters.refreshes
      };
    }
    const t = raw.today && typeof raw.today === 'object' ? raw.today : {};
    out.today = {
      date: typeof t.date === 'string' ? t.date : out.today.date,
      keys: Array.isArray(t.keys) ? t.keys.filter(k => typeof k === 'string').slice(0, 3) : [],
      done: Array.isArray(t.done) ? t.done.filter(k => typeof k === 'string') : []
    };
    out.events = Array.isArray(raw.events) ? raw.events.slice(-MAX_EVENTS) : [];
    out.lastAction = raw.lastAction && typeof raw.lastAction === 'object' ? raw.lastAction : null;
    return out;
  }

  function readRaw() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function available() {
    try {
      const probe = KEY + '.probe';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return true;
    } catch (e) { return false; }
  }

  function rollDay(state) {
    const today = dateKey(nowMs());
    if (state.counters.date !== today) {
      state.counters = { date: today, shown: 0, opened: 0, done: 0, later: 0, not_interested: 0, refreshes: 0 };
      state.seed = today + ':' + randomSalt();
    }
    if (!state.today || state.today.date !== today) {
      state.today = { date: today, keys: [], done: [] };
    }
    dayBucket(state, today);
    return state;
  }

  function dayBucket(state, day) {
    const key = day || dateKey(nowMs());
    if (!state.days[key] || typeof state.days[key] !== 'object') {
      state.days[key] = { shown: 0, opened: 0, done: 0, later: 0, not_interested: 0, refreshes: 0 };
    }
    return state.days[key];
  }

  function trim(state) {
    const days = Object.keys(state.days || {}).sort();
    if (days.length > 14) {
      days.slice(0, days.length - 14).forEach(k => { delete state.days[k]; });
    }
    const keys = Object.keys(state.items);
    if (keys.length > MAX_ITEMS) {
      keys.sort((a, b) => (Number(state.items[a].updatedAt) || 0) - (Number(state.items[b].updatedAt) || 0));
      keys.slice(0, keys.length - MAX_ITEMS).forEach(k => { delete state.items[k]; });
    }
    if (state.events.length > MAX_EVENTS) state.events = state.events.slice(-MAX_EVENTS);
  }

  function mergeStates(base, incoming) {
    const out = normalize(base);
    const next = normalize(incoming);
    if (out.counters.date !== next.counters.date) return next;

    // items 按 updatedAt 取较新者，避免另一个标签用旧快照覆盖刚完成的条目。
    const keys = Object.keys(out.items).concat(Object.keys(next.items));
    const items = {};
    keys.forEach(k => {
      if (!k || items[k]) return;
      const a = out.items[k];
      const b = next.items[k];
      if (!a) { items[k] = b; return; }
      if (!b) { items[k] = a; return; }
      items[k] = (Number(b.updatedAt) || 0) >= (Number(a.updatedAt) || 0) ? b : a;
    });
    out.items = items;

    if (next.today && next.today.keys && next.today.keys.length) out.today.keys = next.today.keys.slice(0, 3);
    out.today.date = next.today.date || out.today.date;
    const undoneKey = next.lastAction && next.lastAction.type === 'undo' ? next.lastAction.key : '';
    out.today.done = Array.from(new Set([].concat(out.today.done || [], next.today.done || [])))
      .filter(k => out.today.keys.indexOf(k) !== -1 && k !== undoneKey);

    // 当天的计数从合并后的 items 重算，两个标签各完成一条时不会只剩一条。
    const today = out.counters.date;
    const counts = { shown: 0, opened: 0, done: 0, later: 0, not_interested: 0 };
    Object.keys(out.items).forEach(k => {
      const it = out.items[k];
      if (!it || typeof it !== 'object') return;
      if (it.shownDay === today) counts.shown++;
      if (it.openedDay === today) counts.opened++;
      if (it.doneDay === today) counts.done++;
      if (it.state === 'later' && dateKey(it.updatedAt) === today) counts.later++;
      if (it.state === 'not_interested' && dateKey(it.updatedAt) === today) counts.not_interested++;
    });
    const refreshMax = Math.max(Number(out.counters.refreshes) || 0, Number(next.counters.refreshes) || 0);
    out.counters = Object.assign({ date: today }, counts, { refreshes: refreshMax });

    // 旧日期桶取较大值；当天桶用重算结果。
    const days = Object.assign({}, out.days, next.days);
    days[today] = Object.assign({}, days[today] || {}, counts, { refreshes: refreshMax });
    out.days = days;

    const seen = Object.create(null);
    out.events = (out.events || []).concat(next.events || []).filter(ev => {
      if (!ev || typeof ev !== 'object') return false;
      const id = String(ev.t) + '|' + String(ev.type) + '|' + String(ev.key);
      if (seen[id]) return false;
      seen[id] = true;
      return true;
    }).sort((a, b) => (Number(a.t) || 0) - (Number(b.t) || 0)).slice(-MAX_EVENTS);

    out.seed = next.seed || out.seed;
    out.lastAction = next.lastAction || out.lastAction;
    out.updatedAt = Math.max(Number(out.updatedAt) || 0, Number(next.updatedAt) || 0);
    out.lastSeen = Math.max(Number(out.lastSeen) || 0, Number(next.lastSeen) || 0);
    return out;
  }

  function save(state, options) {
    const opts = options || {};
    if (opts.merge) {
      state = mergeStates(readLatest(), state);
    }
    state.lastSeen = nowMs();
    state.updatedAt = state.lastSeen;
    rollDay(state);
    trim(state);
    let json = '';
    try { json = JSON.stringify(state); } catch (e) { state.writeOk = false; return false; }
    if (json.length > MAX_JSON) {
      state.events = [];
      state.lastAction = null;
      try { json = JSON.stringify(state); } catch (e2) { state.writeOk = false; return false; }
    }
    let ok = false;
    try {
      if (window.Nexus && window.Nexus.writeStore) {
        ok = window.Nexus.writeStore.write(KEY, state, { json: true }) !== false;
        if (!ok) {
          state.events = [];
          state.lastAction = null;
          ok = window.Nexus.writeStore.write(KEY, state, { json: true }) !== false;
        }
      } else {
        localStorage.setItem(KEY, json);
        ok = true;
      }
    } catch (e) {
      state.events = [];
      state.lastAction = null;
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
        ok = true;
      } catch (e2) { ok = false; }
    }
    state.writeOk = ok;
    if (ok) {
      remoteState = normalize(state);
      if (channel) {
        try { channel.postMessage({ type: 'state', key: KEY, state: JSON.parse(json) }); } catch (e) { /* 广播失败不影响本机写入 */ }
      }
    }
    return ok;
  }

  function readLatest() {
    const raw = normalize(readRaw());
    if (remoteState && (Number(remoteState.updatedAt) || 0) > (Number(raw.updatedAt) || 0)) {
      return normalize(remoteState);
    }
    return raw;
  }

  function load() {
    const state = readLatest();
    clockFloor = Math.max(clockFloor, Number(state.lastSeen) || 0, Number(state.updatedAt) || 0);
    return rollDay(state);
  }

  function itemOf(state, key) {
    const k = String(key || '');
    if (!k) return null;
    if (!state.items[k] || typeof state.items[k] !== 'object') {
      state.items[k] = {
        state: 'new',
        shownAt: 0,
        openedAt: 0,
        doneAt: 0,
        laterUntil: 0,
        notInterestedUntil: 0,
        laterCount: 0,
        dismissCount: 0,
        lastReason: '',
        shownDay: '',
        openedDay: '',
        doneDay: '',
        updatedAt: 0
      };
    }
    return state.items[k];
  }

  function event(state, type, key, reason) {
    state.events.push({ t: nowMs(), type: type, key: key, reason: reason || '' });
    if (state.events.length > MAX_EVENTS) state.events.shift();
  }

  function bump(state, field) {
    state.counters[field] = (Number(state.counters[field]) || 0) + 1;
    const bucket = dayBucket(state);
    bucket[field] = (Number(bucket[field]) || 0) + 1;
  }

  function setQueue(keys) {
    const state = load();
    const next = (keys || []).slice(0, 3);
    const prevDone = state.today && Array.isArray(state.today.done) ? state.today.done : [];
    state.today = {
      date: dateKey(nowMs()),
      keys: next,
      done: prevDone.filter(k => next.indexOf(k) !== -1)
    };
    state.writeOk = save(state, { merge: true });
    return state;
  }

  function markShown(key, reason) {
    const state = load();
    const item = itemOf(state, key);
    const today = dateKey(nowMs());
    let changed = false;
    if (item.shownDay !== today) {
      item.shownDay = today;
      item.shownAt = nowMs();
      item.state = item.state === 'new' ? 'shown' : item.state;
      item.lastReason = reason || item.lastReason || '';
      item.updatedAt = nowMs();
      bump(state, 'shown');
      event(state, 'shown', key, reason);
      changed = true;
    }
    if (changed) state.writeOk = save(state, { merge: true });
    return state;
  }

  function markOpened(key) {
    const state = load();
    const item = itemOf(state, key);
    const today = dateKey(nowMs());
    item.openedAt = nowMs();
    if (item.openedDay !== today) {
      item.openedDay = today;
      bump(state, 'opened');
      event(state, 'opened', key, item.lastReason);
    }
    if (item.state === 'shown' || item.state === 'new') item.state = 'opened';
    item.updatedAt = nowMs();
    state.writeOk = save(state, { merge: true });
    return state;
  }

  function markDone(key, reason) {
    const state = load();
    const item = itemOf(state, key);
    const today = dateKey(nowMs());
    const prev = Object.assign({}, item);
    state.lastAction = { key: key, type: 'done', at: nowMs(), prev: prev };
    item.doneAt = nowMs();
    item.state = 'done';
    item.lastReason = reason || item.lastReason || '';
    item.updatedAt = nowMs();
    if (item.doneDay !== today) {
      item.doneDay = today;
      bump(state, 'done');
      if (state.today.keys.indexOf(key) !== -1 && state.today.done.indexOf(key) === -1) state.today.done.push(key);
      event(state, 'done', key, item.lastReason);
    }
    state.writeOk = save(state, { merge: true });
    return state;
  }

  function markLater(key, reason) {
    const state = load();
    const item = itemOf(state, key);
    state.lastAction = { key: key, type: 'later', at: nowMs(), prev: Object.assign({}, item) };
    item.laterUntil = nowMs() + DAY;
    item.laterCount = (Number(item.laterCount) || 0) + 1;
    item.state = 'later';
    item.lastReason = reason || item.lastReason || '';
    item.updatedAt = nowMs();
    bump(state, 'later');
    event(state, 'later', key, item.lastReason);
    state.writeOk = save(state, { merge: true });
    return state;
  }

  function markNotInterested(key, reason) {
    const state = load();
    const item = itemOf(state, key);
    state.lastAction = { key: key, type: 'not_interested', at: nowMs(), prev: Object.assign({}, item) };
    item.notInterestedUntil = nowMs() + 7 * DAY;
    item.dismissCount = (Number(item.dismissCount) || 0) + 1;
    item.state = 'not_interested';
    item.lastReason = reason || item.lastReason || '';
    item.updatedAt = nowMs();
    bump(state, 'not_interested');
    event(state, 'not_interested', key, item.lastReason);
    state.writeOk = save(state, { merge: true });
    return state;
  }

  function undoLast() {
    const state = load();
    const last = state.lastAction;
    if (!last || !last.key || !last.prev) return false;
    if (last.type === 'undo') return false;
    if (nowMs() - (Number(last.at) || 0) > 5000) { state.lastAction = null; save(state); return false; }
    state.items[last.key] = Object.assign({}, last.prev, { updatedAt: nowMs() });
    const map = { done: 'done', later: 'later', not_interested: 'not_interested' };
    const field = map[last.type];
    if (field && state.counters[field] > 0) state.counters[field]--;
    if (field) {
      const bucket = dayBucket(state, dateKey(last.at || nowMs()));
      if (bucket[field] > 0) bucket[field]--;
    }
    if (last.type === 'done') {
      state.today.done = state.today.done.filter(k => k !== last.key);
    }
    state.lastAction = { key: last.key, type: 'undo', at: nowMs(), prev: last.prev };
    state.writeOk = save(state, { merge: true });
    return state.writeOk !== false;
  }

  function markRefresh() {
    const state = load();
    if (state.counters.refreshes >= 3) return { ok: false, state: state, reason: 'limit' };
    bump(state, 'refreshes');
    state.seed = dateKey(nowMs()) + ':' + randomSalt();
    state.today = { date: dateKey(nowMs()), keys: [], done: [] };
    state.lastAction = null;
    state.writeOk = save(state);
    return { ok: state.writeOk !== false, state: state, reason: state.writeOk === false ? 'storage' : '' };
  }

  function suppressed(key, at) {
    const state = load();
    const item = state.items[key];
    if (!item) return false;
    const t = Number(at) || nowMs();
    return (Number(item.laterUntil) || 0) > t || (Number(item.notInterestedUntil) || 0) > t;
  }

  function progress() {
    const state = load();
    const keys = state.today.keys || [];
    const done = (state.today.done || []).filter(k => keys.indexOf(k) !== -1);
    return { done: done.length, total: keys.length, keys: keys.slice(), items: done.slice() };
  }

  function summary() {
    const state = load();
    const items = Object.keys(state.items);
    const reasons = {};
    items.forEach(k => {
      const r = state.items[k].lastReason || 'unknown';
      reasons[r] = (reasons[r] || 0) + 1;
    });
    const recentDays = Object.keys(state.days || {}).sort().slice(-7);
    const seven = { days: recentDays.length, shown: 0, opened: 0, done: 0, later: 0, not_interested: 0, refreshes: 0 };
    recentDays.forEach(day => {
      const bucket = state.days[day] || {};
      ['shown', 'opened', 'done', 'later', 'not_interested', 'refreshes'].forEach(field => {
        seven[field] += Number(bucket[field]) || 0;
      });
    });
    seven.completionRate = seven.shown ? Math.round(seven.done / seven.shown * 1000) / 10 : 0;
    seven.openedRate = seven.shown ? Math.round(seven.opened / seven.shown * 1000) / 10 : 0;
    return {
      key: KEY,
      counters: Object.assign({}, state.counters),
      today: progress(),
      sevenDay: seven,
      totalItems: items.length,
      reasons: reasons,
      updatedAt: state.updatedAt,
      seed: state.seed
    };
  }

  function clear() {
    try {
      if (window.Nexus && window.Nexus.writeStore) window.Nexus.writeStore.remove(KEY);
      else localStorage.removeItem(KEY);
      return true;
    } catch (e) { return false; }
  }

  window.NexusResurfaceState = {
    KEY: KEY,
    VERSION: VERSION,
    load: load,
    save: save,
    available: available,
    setQueue: setQueue,
    markShown: markShown,
    markOpened: markOpened,
    markDone: markDone,
    markLater: markLater,
    markNotInterested: markNotInterested,
    undoLast: undoLast,
    markRefresh: markRefresh,
    suppressed: suppressed,
    progress: progress,
    summary: summary,
    clear: clear,
    dateKey: dateKey,
    nowMs: nowMs
  };
})();


