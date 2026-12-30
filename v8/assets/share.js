/* NEXUS V9 · 只读分享页渲染 */
(function () {
  'use strict';

  const TYPE_LABEL = { tool: '工具结果', workbench: '文本工作台', recipe: '工具链', share: '分享结果' };

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function toast(text, type) {
    if (window.Nexus) window.Nexus.toast(text, type || '', 2600);
  }
  function download(text, title) {
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    const safeName = String(title || 'nexus-share').replace(/[\\/:*?"<>|]/g, '-').slice(0, 40);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName + '-' + stamp + '.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function renderEmpty() {
    const root = document.getElementById('shareRoot');
    const empty = document.getElementById('shareEmpty');
    if (root) root.hidden = true;
    if (empty) empty.hidden = false;
  }
  function render(payload) {
    const root = document.getElementById('shareRoot');
    if (!root) return;
    if (!payload || !payload.body) { renderEmpty(); return; }
    root.innerHTML = '';
    const head = node('div', 'share-card-head');
    const main = node('div');
    main.appendChild(node('span', 'card-kicker', 'SHARED / READ-ONLY'));
    main.appendChild(node('h2', '', payload.title || 'NEXUS 分享结果'));
    if (payload.sub) main.appendChild(node('p', 'share-card-sub', payload.sub));
    const meta = node('div', 'share-card-meta');
    meta.appendChild(node('span', 'badge', TYPE_LABEL[payload.type] || '分享结果'));
    meta.appendChild(node('span', 'badge', '本机生成'));
    meta.appendChild(node('span', 'badge', '不含 Key / 身份'));
    main.appendChild(meta);
    head.appendChild(main);
    if (payload.back) {
      const back = node('a', 'btn ghost sm', '返回来源');
      back.href = payload.back;
      head.appendChild(back);
    }
    root.appendChild(head);

    const body = node('pre', 'share-body', payload.body);
    root.appendChild(body);

    const actions = node('div', 'share-actions');
    const copy = node('button', 'btn soft sm', '复制内容');
    copy.type = 'button';
    copy.addEventListener('click', function () {
      const done = ok => toast(ok ? '内容已复制' : '复制失败', ok ? 'ok' : 'error');
      if (window.Nexus && window.Nexus.copyText) window.Nexus.copyText(payload.body).then(done);
      else if (navigator.clipboard) navigator.clipboard.writeText(payload.body).then(() => done(true)).catch(() => done(false));
    });
    actions.appendChild(copy);

    const dl = node('button', 'btn ghost sm', '下载 TXT');
    dl.type = 'button';
    dl.addEventListener('click', function () { download(payload.body, payload.title); toast('已开始下载', 'ok'); });
    actions.appendChild(dl);

    if (navigator.share) {
      const native = node('button', 'btn ghost sm', '系统分享');
      native.type = 'button';
      native.addEventListener('click', function () {
        navigator.share({ title: payload.title || 'NEXUS 分享结果', text: payload.body.slice(0, 3000) }).catch(function () {});
      });
      actions.appendChild(native);
    }

    const tools = node('a', 'btn ghost sm', '打开工具库');
    tools.href = 'tools.html';
    actions.appendChild(tools);
    root.appendChild(actions);

    document.title = (payload.title || '分享结果') + ' · NEXUS V9';
  }

  document.addEventListener('DOMContentLoaded', function () {
    const root = document.getElementById('shareRoot');
    if (root) root.setAttribute('aria-busy', 'false');
    if (!window.Nexus || !window.Nexus.share) { renderEmpty(); return; }
    const payload = window.Nexus.share.decodeHash(location.hash) || window.Nexus.share.decodeSearch(location.search);
    render(payload);
  });
})();
