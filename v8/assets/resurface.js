/* NEXUS V9 · Resurface Engine
 * 从本机便签/收藏里选 3 条，给出可验证理由。
 * 依赖：core.js（Nexus.memoList / Nexus.favorites / Nexus.safeUrl）、resurface-state.js
 * 不请求网络、不调用 AI、不读取私密正文。
 */
(function () {
  'use strict';

  const DAY = 86400000;
  const LIMIT = 3;
  const POOL_CAP = 500;
  const TYPE_LABEL = { note: '便签', favorite: '收藏', tools: '工具', resources: '资源', intel: '情报' };
  const FAV_LABEL = { tools: '工具', resources: '资源', intel: '情报' };

  function stateApi() { return window.NexusResurfaceState; }
  function nexus() { return window.Nexus; }

  function clean(value, max) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max || 160);
  }

  function firstLine(text) {
    const line = String(text || '').split(/\r?\n/).find(x => x.trim());
    return clean(line || text || '无标题便签', 90);
  }

  function hash(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rand01(seed, key) {
    return (hash(String(seed || '') + '|' + String(key || '')) % 10000) / 10000;
  }

  function safeHref(href) {
    const raw = String(href || '').trim();
    if (!raw) return '';
    if (/^https?:\/\//i.test(raw)) {
      const N = nexus();
      return N && N.safeUrl ? (N.safeUrl(raw) || '') : '';
    }
    if (/^(?:\.\/|\.\.\/|\/|#|\?)/.test(raw)) return raw;
    if (/^[a-z0-9][a-z0-9._/-]*\.html(?:[?#].*)?$/i.test(raw)) return raw;
    if (/^tools\/[a-z0-9._/-]+\.html(?:[?#].*)?$/i.test(raw)) return raw;
    return '';
  }

  function noteCandidates() {
    const N = nexus();
    if (!N || typeof N.memoList !== 'function') return [];
    const list = N.memoList();
    const out = [];
    (Array.isArray(list) ? list : []).forEach(item => {
      if (!item || !item.id) return;
      const text = String(item.text || '');
      if (!text.trim()) return;
      // 旧“回捞”便签是复制品，不参与回捞，避免自我循环。
      if (item.source === 'resurface') return;
      const tags = Array.isArray(item.tags) ? item.tags.map(t => clean(t, 24)).filter(Boolean) : [];
      if (tags.indexOf('回捞') !== -1) return;
      out.push({
        key: 'note:' + item.id,
        kind: 'note',
        subtype: 'note',
        id: String(item.id),
        title: firstLine(text),
        body: clean(text, 220),
        fullText: text,
        tags: tags,
        source: clean(item.source || '本机便签', 40),
        sourceLabel: item.source === 'onboard' ? '新手引导' : '本机便签',
        at: Number(item.updatedAt || item.createdAt || 0) || 0,
        href: 'profile.html?focus=' + encodeURIComponent(item.id) + '#memo',
        action: '打开便签',
        private: item.private === true
      });
    });
    return out;
  }

  function favoriteCandidates() {
    const N = nexus();
    if (!N || !N.favorites || typeof N.favorites.all !== 'function') return [];
    let all = null;
    try { all = N.favorites.all(); } catch (e) { return []; }
    if (!all || typeof all !== 'object') return [];
    const out = [];
    ['tools', 'resources', 'intel'].forEach(type => {
      const list = Array.isArray(all[type]) ? all[type] : [];
      list.forEach(item => {
        if (!item) return;
        const id = item.id != null ? String(item.id) : 'h_' + hash(type + '|' + (item.href || '') + '|' + (item.title || '')).toString(36);
        const title = clean(item.title || item.id || '未命名收藏', 100);
        const sub = clean(item.sub || FAV_LABEL[type] + '收藏', 180);
        const href = safeHref(item.href || '');
        out.push({
          key: 'favorite:' + type + ':' + id,
          kind: 'favorite',
          subtype: type,
          id: id,
          title: title,
          body: sub,
          fullText: sub,
          tags: [FAV_LABEL[type]],
          source: FAV_LABEL[type],
          sourceLabel: FAV_LABEL[type] + '收藏',
          at: Number(item.savedAt || 0) || 0,
          href: href,
          action: '打开收藏',
          private: item.private === true
        });
      });
    });
    return out;
  }

  function collect() {
    const notes = noteCandidates().sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 300);
    const favs = favoriteCandidates().sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, 200);
    const all = notes.concat(favs);
    const seen = Object.create(null);
    const byIdentity = Object.create(null);
    const out = [];
    all.forEach(c => {
      if (!c || !c.key || c.private === true || c.deletedAt) return;
      if (seen[c.key]) return;
      seen[c.key] = true;
      // 同一 href + 标题只保留更新时间较新的一个（note 与 favorite 互相去重）。
      const id = clean(c.href, 200) + '|' + clean(c.title, 100);
      const prev = byIdentity[id];
      if (!prev) {
        byIdentity[id] = c;
        out.push(c);
        return;
      }
      if ((c.at || 0) > (prev.at || 0)) {
        const index = out.indexOf(prev);
        if (index !== -1) out[index] = c;
        byIdentity[id] = c;
      }
    });
    return out.sort((a, b) => (b.at || 0) - (a.at || 0)).slice(0, POOL_CAP);
  }

  function freshness(at, now) {
    if (!at) return 0.2;
    const days = Math.max(0, (now - at) / DAY);
    if (days <= 1) return 1;
    if (days <= 3) return 0.8;
    if (days <= 7) return 0.6;
    if (days <= 30) return 0.4;
    return 0.2;
  }

  function unresolved(c, item, now) {
    if (item && Number(item.doneAt) > 0) return 0.3;
    if (item && Number(item.openedAt) > 0 && now - Number(item.openedAt) < 7 * DAY) return 0.5;
    if (c.kind === 'favorite') return 0.8;
    if (c.tags && c.tags.length) return 0.7;
    return 1;
  }

  function tagCounts(all) {
    const map = Object.create(null);
    all.forEach(c => (c.tags || []).forEach(t => { map[t] = (map[t] || 0) + 1; }));
    return map;
  }

  function contextScore(c, counts, sources) {
    const tags = c.tags || [];
    const max = tags.reduce((m, t) => Math.max(m, counts[t] || 0), 0);
    const sourceCount = sources ? (sources[c.sourceLabel] || 0) : 0;
    if (max >= 2 || sourceCount >= 2) return 1;
    if (tags.length || sourceCount) return 0.6;
    return 0.2;
  }

  function diversityScore(c, selected) {
    if (!selected.length) return 1;
    let sameType = 0;
    let sameTag = 0;
    selected.forEach(s => {
      if (s.kind === c.kind) sameType++;
      if ((s.tags || []).some(t => (c.tags || []).indexOf(t) !== -1)) sameTag++;
    });
    if (sameType && sameTag) return 0.2;
    if (sameType || sameTag) return 0.6;
    return 1;
  }

  function fitsLimits(c, selected, tagVariety) {
    let sameKind = 0;
    let sameTag = 0;
    selected.forEach(x => {
      const s = x.c || x;
      if (!s) return;
      if (s.kind === c.kind) sameKind++;
      if ((s.tags || []).some(t => (c.tags || []).indexOf(t) !== -1)) sameTag++;
    });
    // 同类型/同标签最多 2 条；只有“候选池确实没有第二种类型/标签”时，才允许第 3 条。
    const onlyOneKind = selected.every(x => ((x.c || x).kind === c.kind));
    const kindOk = sameKind < 2 || onlyOneKind;
    const tagOk = sameTag < 2 || (Number(tagVariety) <= 1 && sameTag < 3);
    return kindOk && tagOk;
  }

  function scoreCandidate(c, state, all, selected, seed, now) {
    const item = state.items[c.key] || null;
    const counts = tagCounts(all);
    const sources = sourceCounts(all, now);
    const f = freshness(c.at, now);
    const u = unresolved(c, item, now);
    const ctx = contextScore(c, counts, sources);
    const div = diversityScore(c, selected);
    const rnd = rand01(seed, c.key);
    const score = 35 * f + 25 * u + 20 * ctx + 10 * div + 10 * rnd;
    return { c: c, score: score, item: item, reason: reasonFor(c, state, all, now) };
  }

  function recentOpenedTags(state, all, now) {
    const set = Object.create(null);
    Object.keys(state.items || {}).forEach(key => {
      const item = state.items[key];
      if (!item || !Number(item.openedAt)) return;
      if (now - Number(item.openedAt) > 7 * DAY) return;
      const c = all.find(x => x.key === key);
      if (!c) return;
      (c.tags || []).forEach(t => { set[t] = true; });
    });
    return set;
  }

  function sourceCounts(all, now) {
    const t = Number(now) || Date.now();
    const map = Object.create(null);
    all.forEach(c => {
      if (!c.at || t - c.at > 30 * DAY) return;
      map[c.sourceLabel] = (map[c.sourceLabel] || 0) + 1;
    });
    return map;
  }

  function topicKey(c) {
    if (c.topicKey) return c.topicKey;
    if (c.tags && c.tags.length) return c.tags[0];
    return c.kind + ':' + c.subtype;
  }

  function reasonFor(c, state, all, now) {
    const item = state.items[c.key] || null;
    if (item && Number(item.laterUntil) > 0 && Number(item.laterUntil) <= now) {
      return { code: 'R-DUE', text: '你把它放进了「稍后」，今天到期。' };
    }
    const opened = recentOpenedTags(state, all, now);
    const hitTag = (c.tags || []).find(t => opened[t]);
    if (hitTag) {
      return { code: 'R-TAG', text: '它和最近打开的「' + hitTag + '」是同一条线。' };
    }
    if (c.at) {
      const days = Math.floor((now - c.at) / DAY);
      if (days >= 2 && days <= 30 && !(item && Number(item.openedAt) > 0 && now - Number(item.openedAt) < 7 * DAY)) {
        return { code: 'R-AGE', text: '你 ' + days + ' 天前存过，之后没再打开。' };
      }
    }
    const sc = sourceCounts(all, now)[c.sourceLabel] || 0;
    if (sc >= 3) {
      return { code: 'R-SOURCE', text: '它来自你常用的「' + c.sourceLabel + '」。' };
    }
    const tag = (c.tags || [])[0];
    if (tag) {
      const same = all.filter(x => topicKey(x) === topicKey(c)).length;
      if (same >= 2) {
        return { code: 'R-ECHO', text: '你存过同主题的 ' + same + ' 条，这是其中一条。' };
      }
    }
    return { code: 'R-RANDOM', text: '今天轮到它了；没有更多信号。' };
  }

  function effectiveState(item, now) {
    if (!item) return { state: 'shown', doneAt: 0 };
    const t = Number(now) || Date.now();
    if (item.state === 'later' && Number(item.laterUntil) > 0 && Number(item.laterUntil) <= t) {
      return { state: 'due', doneAt: 0 };
    }
    if (item.state === 'not_interested' && Number(item.notInterestedUntil) > 0 && Number(item.notInterestedUntil) <= t) {
      return { state: 'shown', doneAt: 0 };
    }
    return { state: item.state || 'shown', doneAt: Number(item.doneAt) || 0 };
  }

  function pickQueue(all, state, now, force) {
    const seed = state.seed || String(now);
    const doneToday = Object.create(null);
    (state.today && state.today.done ? state.today.done : []).forEach(k => { doneToday[k] = true; });
    const existingKeys = state.today && state.today.date === stateApi().dateKey(now) ? (state.today.keys || []) : [];
    const existing = existingKeys.map(k => all.find(c => c.key === k)).filter(Boolean);
    if (!force && existing.length) {
      // 保持当天的队列稳定；只对缺失的条目补齐，不重新抽一批。
      const preset = existing.map(c => scoreCandidate(c, state, all, [], seed, now));
      return selectQueue(all, state, now, seed, doneToday, preset).slice(0, LIMIT);
    }
    return selectQueue(all, state, now, seed, doneToday, []).slice(0, LIMIT);
  }

  function selectQueue(all, state, now, seed, doneToday, preset) {
    const selected = [];
    (preset || []).forEach(x => selected.push(x));
    const pool = all.filter(c => {
      if (!c || doneToday[c.key]) return false;
      if (state.items[c.key] && state.items[c.key].state === 'done') return false; // done 是终态，不在次日重复出现
      if (stateApi().suppressed(c.key, now)) return false;
      return !selected.some(x => x.c.key === c.key);
    });
    const scored = pool.map(c => scoreCandidate(c, state, all, selected, seed, now))
      .sort((a, b) => (b.score - a.score) || ((b.c.at || 0) - (a.c.at || 0)) || String(a.c.key).localeCompare(String(b.c.key)));
    const counts = tagCounts(all);
    const sources = sourceCounts(all, now);
    const tagVariety = Object.keys(counts).length;
    let randomCount = selected.filter(x => x.reason && x.reason.code === 'R-RANDOM').length;
    for (let i = 0; i < scored.length && selected.length < LIMIT; i++) {
      const candidate = scored[i];
      if (!fitsLimits(candidate.c, selected, tagVariety)) continue;
      if (candidate.reason.code === 'R-RANDOM' && randomCount >= 1) continue;
      // 重新算 diversity：selected 已变化。
      candidate.score = 35 * freshness(candidate.c.at, now) + 25 * unresolved(candidate.c, candidate.item, now) +
        20 * contextScore(candidate.c, counts, sources) + 10 * diversityScore(candidate.c, selected.map(x => x.c)) + 10 * rand01(seed, candidate.c.key);
      selected.push(candidate);
      if (candidate.reason.code === 'R-RANDOM') randomCount++;
    }
    if (selected.length < LIMIT) {
      const rest = all.filter(c => !doneToday[c.key] && !(state.items[c.key] && state.items[c.key].state === 'done') && !stateApi().suppressed(c.key, now) && !selected.some(x => x.c.key === c.key));
      for (let i = 0; i < rest.length && selected.length < LIMIT; i++) {
        const c = rest[i];
        if (!fitsLimits(c, selected, tagVariety)) continue;
        const reason = reasonFor(c, state, all, now);
        if (reason.code === 'R-RANDOM' && randomCount >= 1) continue;
        selected.push({ c: c, score: 0, item: state.items[c.key] || null, reason: reason });
        if (reason.code === 'R-RANDOM') randomCount++;
      }
    }
    return selected.map(x => Object.assign({}, x, { reasonText: x.reason.text }));
  }

  function buildQueue(options) {
    const opts = options || {};
    const S = stateApi();
    const state = S.load();
    const all = collect();
    const now = typeof S.nowMs === 'function' ? S.nowMs() : Date.now();
    const picked = pickQueue(all, state, now, !!opts.force);
    if (!picked.length) {
      return { items: [], state: state, pool: all.length, progress: S.progress(), empty: true };
    }
    const nextKeys = picked.map(x => x.c.key);
    const prevKeys = state.today && Array.isArray(state.today.keys) ? state.today.keys : [];
    const changed = nextKeys.join('|') !== prevKeys.join('|');
    if (!opts.skipQueueWrite && (changed || !prevKeys.length)) {
      S.setQueue(nextKeys);
    }
    if (!opts.skipQueueWrite) {
      picked.forEach(x => S.markShown(x.c.key, x.reason.code));
    }
    const latest = S.load();
    return {
      items: picked.map(x => {
        const eff = effectiveState(latest.items[x.c.key], now);
        return {
          key: x.c.key,
          kind: x.c.kind,
          subtype: x.c.subtype,
          title: x.c.title,
          body: x.c.body,
          tags: x.c.tags,
          source: x.c.sourceLabel,
          at: x.c.at,
          href: x.c.href,
          action: x.c.action,
          reason: x.reason,
          reasonText: x.reason.text,
          state: eff.state,
          doneAt: eff.doneAt
        };
      }),
      state: latest,
      pool: all.length,
      progress: S.progress(),
      empty: false
    };
  }

  function mark(key, action) {
    const S = stateApi();
    let state = null;
    if (action === 'open') state = S.markOpened(key);
    else if (action === 'done') state = S.markDone(key);
    else if (action === 'later') state = S.markLater(key);
    else if (action === 'dismiss') state = S.markNotInterested(key);
    const N = nexus();
    if (N && N.bus) N.bus.emit('resurface:change', { key: key, action: action });
    return state;
  }

  function undo() {
    const S = stateApi();
    const ok = S.undoLast();
    if (ok) {
      const N = nexus();
      if (N && N.bus) N.bus.emit('resurface:change', { undo: true });
    }
    return ok;
  }

  function refresh() {
    const S = stateApi();
    const result = S.markRefresh();
    if (!result.ok) return result;
    const N = nexus();
    if (N && N.bus) N.bus.emit('resurface:change', { refresh: true });
    return { ok: true, state: result.state };
  }

  function metrics() {
    const S = stateApi();
    const all = collect();
    return S.summary ? S.summary() : { pool: all.length };
  }

  window.NexusResurface = {
    KEY: stateApi() ? stateApi().KEY : 'nexus.v8.resurface.v1',
    LIMIT: LIMIT,
    collect: collect,
    buildQueue: buildQueue,
    mark: mark,
    undo: undo,
    refresh: refresh,
    metrics: metrics,
    reasonFor: reasonFor,
    effectiveState: effectiveState
  };
})();

