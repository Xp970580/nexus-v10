/* NEXUS V9 · 轻量本机身份 / 公开名片
 * 不建账号、不上传身份；只有用户主动生成名片时，选中内容才会被编码进链接。
 */
(function () {
  'use strict';

  const KEY = 'nexus.v8.identity.v1';
  const LEGACY_NAME = 'nexus.v8.profile.name';
  const COMMUNITY_NAME = 'nexus.v8.community.name';
  const AVATARS = ['🛰️', '🧑‍🚀', '🦉', '🐈', '🜁', '◈', 'N'];
  const MAX_CARD = 2600;

  function read(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw === null ? fallback : raw; } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }
  function initial(name) {
    const chars = Array.from(String(name || 'N').trim());
    return chars.length ? chars[0].toUpperCase() : 'N';
  }
  function defaults() {
    return { v: 1, name: 'NEXUS 住户', avatar: 'N', bio: '', public: false, publicItems: { posts: [], tools: [], resources: [] } };
  }
  function normalize(raw) {
    const out = defaults();
    if (raw && typeof raw === 'object') {
      if (typeof raw.name === 'string' && raw.name.trim()) out.name = raw.name.trim().slice(0, 16);
      if (typeof raw.avatar === 'string' && raw.avatar.trim()) out.avatar = raw.avatar.trim().slice(0, 8);
      if (typeof raw.bio === 'string') out.bio = raw.bio.trim().slice(0, 100);
      out.public = Boolean(raw.public);
      if (raw.publicItems && typeof raw.publicItems === 'object') {
        ['posts', 'tools', 'resources'].forEach(type => {
          if (Array.isArray(raw.publicItems[type])) out.publicItems[type] = raw.publicItems[type].filter(x => x && typeof x === 'object').slice(0, 8);
        });
      }
    }
    return out;
  }
  function get() {
    let raw = null;
    try { raw = JSON.parse(read(KEY, 'null')); } catch (e) {}
    if (!raw) {
      const legacy = read(LEGACY_NAME, '') || read(COMMUNITY_NAME, '') || '';
      raw = { name: legacy || 'NEXUS 住户' };
    }
    return normalize(raw);
  }
  function set(patch) {
    const next = normalize(Object.assign(get(), patch || {}));
    write(KEY, JSON.stringify(next));
    // 兼容旧页面：个人中枢与社区署名继续保持同名。
    write(LEGACY_NAME, next.name);
    write(COMMUNITY_NAME, next.name);
    return next;
  }
  function setName(name) {
    const clean = String(name || '').trim().slice(0, 16);
    if (!clean) return get();
    return set({ name: clean });
  }
  function avatarFor(name, own) {
    const me = get();
    if (own || (name && name === me.name)) return me.avatar || initial(me.name);
    return initial(name);
  }
  function b64urlEncode(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = '';
    bytes.forEach(b => { binary += String.fromCharCode(b); });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }
  function b64urlDecode(text) {
    const value = String(text || '').replace(/-/g, '+').replace(/_/g, '/');
    const pad = (4 - value.length % 4) % 4;
    const binary = atob(value + '='.repeat(pad));
    const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  function publicCard() {
    const me = get();
    if (!me.public) return null;
    return {
      v: 1,
      n: me.name,
      a: me.avatar || initial(me.name),
      b: me.bio,
      items: ['posts', 'tools', 'resources'].map(type => ({
        t: type,
        rows: (me.publicItems[type] || []).map(row => ({
          title: String(row.title || '').slice(0, 80),
          sub: String(row.sub || '').slice(0, 60),
          href: String(row.href || '').slice(0, 200),
          body: String(row.body || '').slice(0, 400)
        })).filter(row => row.title)
      })).filter(group => group.rows.length)
    };
  }
  function encodeCard(card) {
    const source = card || publicCard() || {};
    let compact = {
      v: 1,
      n: String(source.n || '').slice(0, 16),
      a: String(source.a || initial(source.n)).slice(0, 8),
      b: String(source.b || '').slice(0, 100),
      items: (Array.isArray(source.items) ? source.items : []).map(group => ({
        t: group.t,
        rows: (Array.isArray(group.rows) ? group.rows : []).map(row => ({
          title: String(row.title || '').slice(0, 80),
          sub: String(row.sub || '').slice(0, 60),
          href: String(row.href || '').slice(0, 200),
          body: String(row.body || '').slice(0, 400)
        })).filter(row => row.title).slice(0, 6)
      })).filter(group => group.rows.length)
    };
    let json = JSON.stringify(compact);
    const tooLong = () => b64urlEncode(json).length > MAX_CARD;
    if (tooLong()) {
      // 先去掉正文，再减少条目，最后收紧字段，避免分享链接过长。
      compact.items = compact.items.map(group => Object.assign({}, group, {
        rows: group.rows.map(row => ({ title: row.title, sub: row.sub, href: row.href })).slice(0, 4)
      }));
      json = JSON.stringify(compact);
    }
    if (tooLong()) {
      compact.items = compact.items.slice(0, 3).map(group => Object.assign({}, group, {
        rows: group.rows.slice(0, 3).map(row => ({ title: String(row.title).slice(0, 48), sub: String(row.sub).slice(0, 40), href: String(row.href).slice(0, 120) }))
      }));
      json = JSON.stringify(compact);
    }
    if (tooLong()) {
      compact.b = String(compact.b).slice(0, 40);
      compact.items = compact.items.slice(0, 2).map(group => Object.assign({}, group, { rows: group.rows.slice(0, 2) }));
      json = JSON.stringify(compact);
    }
    if (tooLong()) {
      compact.items = [];
      json = JSON.stringify(compact);
    }
    return b64urlEncode(json);
  }
  function decodeCard(value) {
    try {
      if (String(value || '').length > 3000) return null;
      const raw = JSON.parse(b64urlDecode(value));
      if (!raw || typeof raw !== 'object' || !raw.n) return null;
      return {
        v: 1,
        n: String(raw.n).slice(0, 16),
        a: String(raw.a || initial(raw.n)).slice(0, 8),
        b: String(raw.b || '').slice(0, 100),
        items: Array.isArray(raw.items) ? raw.items.map(group => ({
          t: ['posts', 'tools', 'resources'].indexOf(group.t) === -1 ? 'resources' : group.t,
          rows: Array.isArray(group.rows) ? group.rows.map(row => ({
            title: String(row.title || '').slice(0, 80),
            sub: String(row.sub || '').slice(0, 60),
            href: String(row.href || '').slice(0, 200),
            body: String(row.body || '').slice(0, 400)
          })).filter(row => row.title).slice(0, 8) : []
        })).filter(group => group.rows.length) : []
      };
    } catch (e) { return null; }
  }
  function cardUrl() {
    return 'card.html?card=' + encodeURIComponent(encodeCard());
  }

  window.NexusIdentity = {
    KEY: KEY,
    AVATARS: AVATARS,
    get: get,
    set: set,
    setName: setName,
    initial: initial,
    avatarFor: avatarFor,
    publicCard: publicCard,
    encodeCard: encodeCard,
    decodeCard: decodeCard,
    cardUrl: cardUrl,
    maxCard: MAX_CARD
  };
})();
