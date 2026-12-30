/* NEXUS V9 · 公开名片渲染 */
(function () {
  'use strict';

  const TYPE_LABEL = { posts: '公开帖子', tools: '最近工具', resources: '收藏资源' };

  function $(id) { return document.getElementById(id); }
  function safeHref(raw) {
    const value = String(raw || '').trim();
    if (!value) return '';
    if (/^(https?:\/\/)/i.test(value)) {
      return window.Nexus && window.Nexus.safeUrl ? window.Nexus.safeUrl(value) : '';
    }
    // 名片只允许站内相对页面，避免 javascript: 或 data: 链接。
    if (/^(community\.html|tools\/[a-z0-9-]+\.html|profile\.html|index\.html|intel\.html|ai\.html|zen\.html|resources\.html)/i.test(value)) return value;
    return '';
  }
  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function renderCard(card) {
    const root = $('cardRoot');
    if (!root) return;
    root.innerHTML = '';
    if (!card) {
      const empty = node('div', 'card-empty');
      empty.appendChild(node('h2', '', '这张名片是空的'));
      empty.appendChild(node('p', '', '分享链接里没有可展示的内容。请让分享者在个人中枢勾选「允许生成公开名片」，并选择要公开的帖子、工具或收藏。'));
      const link = node('a', 'btn ghost sm', '去个人中枢');
      link.href = 'profile.html';
      empty.appendChild(link);
      root.appendChild(empty);
      return;
    }
    const profile = node('div', 'card-profile');
    profile.appendChild(node('div', 'card-avatar', card.a || 'N'));
    const info = node('div', '');
    const name = node('h1', 'card-name', card.n);
    info.appendChild(name);
    if (card.b) info.appendChild(node('p', 'card-bio', card.b));
    const meta = node('div', 'card-meta');
    meta.appendChild(node('span', 'badge', '本机生成'));
    meta.appendChild(node('span', 'badge', '只含主动勾选内容'));
    info.appendChild(meta);
    profile.appendChild(info);
    root.appendChild(profile);

    if (!card.items.length) {
      root.appendChild(node('div', 'card-empty', '对方还没有选择公开帖子、工具或资源。'));
      return;
    }
    card.items.forEach(group => {
      if (!group.rows || !group.rows.length) return;
      const section = node('section', 'card-section');
      section.appendChild(node('h3', '', TYPE_LABEL[group.t] || '公开内容'));
      const list = node('div', 'card-items');
      group.rows.forEach(row => {
        const href = safeHref(row.href);
        const item = node(href ? 'a' : 'div', 'card-item');
        if (href) { item.href = href; item.target = '_blank'; item.rel = 'noopener noreferrer'; }
        item.appendChild(node('b', '', row.title || '无标题'));
        if (row.sub) item.appendChild(node('small', '', row.sub));
        if (row.body && group.t === 'posts') item.appendChild(node('p', '', row.body));
        list.appendChild(item);
      });
      section.appendChild(list);
      root.appendChild(section);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    const value = new URLSearchParams(location.search).get('card');
    if (!value) { renderCard(null); return; }
    if (value.length > 3000) { renderCard(null); return; }
    const card = window.NexusIdentity ? window.NexusIdentity.decodeCard(value) : null;
    renderCard(card);
  });
})();
