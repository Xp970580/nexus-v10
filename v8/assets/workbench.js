/* NEXUS V9 · 文本工作台：一次输入，多项本地处理 */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function esc(value) {
    return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function toast(text, type) {
    if (window.Nexus) window.Nexus.toast(text, type || '', 2400);
  }
  function bytes(text) {
    return new TextEncoder().encode(text).length;
  }
  function b64encode(text) {
    const data = new TextEncoder().encode(text);
    let binary = '';
    data.forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }
  function b64decode(text) {
    const binary = atob(text.trim());
    const data = Uint8Array.from(binary, ch => ch.charCodeAt(0));
    return new TextDecoder().decode(data);
  }
  async function sha256(text) {
    if (!window.crypto || !crypto.subtle) throw new Error('当前浏览器不支持 WebCrypto');
    const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function stats(text) {
    const lines = text ? text.split(/\r?\n/).length : 0;
    const nonSpace = text.replace(/\s/g, '').length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    return [
      '字符数：' + text.length,
      '非空白字符：' + nonSpace,
      '行数：' + lines,
      '词（按空白分割）：' + words,
      'UTF-8 字节：' + bytes(text)
    ].join('\n');
  }
  function formatJson(text) {
    try {
      return JSON.stringify(JSON.parse(text), null, 2);
    } catch (e) {
      throw new Error('JSON 解析失败：' + e.message);
    }
  }
  function ops() {
    return Array.prototype.slice.call(document.querySelectorAll('[data-wb-op]')).filter(x => x.checked).map(x => x.dataset.wbOp);
  }

  const OPS = {
    'b64e': { label: 'Base64 编码', run: text => b64encode(text) },
    'b64d': { label: 'Base64 解码', run: text => b64decode(text) },
    'url-e': { label: 'URL 编码', run: text => encodeURIComponent(text) },
    'url-d': { label: 'URL 解码', run: text => decodeURIComponent(text) },
    'sha256': { label: 'SHA-256', run: text => sha256(text) },
    'json': { label: 'JSON 格式化', run: text => formatJson(text) },
    'stats': { label: '字数 / 行统计', run: text => stats(text) }
  };

  let lastResults = [];
  let inputTimer = 0;
  let runSeq = 0;

  // 示例里的版本号与工具数从当前页面推导，避免写死后与站点版本脱节。
  function sampleText() {
    const script = Array.prototype.slice.call(document.querySelectorAll('script[src]'))
      .filter(s => s.src.indexOf('workbench.js') !== -1)[0];
    let version = 'local';
    try { if (script) version = new URL(script.src).searchParams.get('v') || 'local'; } catch (e) {}
    let tools = 18;
    if (window.Nexus && window.Nexus.commands) {
      tools = window.Nexus.commands.filter(c => String(c.href || '').indexOf('tools/') === 0).length + 1;
    }
    return 'NEXUS V9 文本工作台\n{"name":"NEXUS","version":"' + version + '","local":true,"tools":' + tools + '}';
  }

  function renderEmpty(message) {
    const box = $('wbResults');
    if (!box) return;
    if (window.NexusUI) window.NexusUI.empty(box, {
      title: '等待一次输入',
      body: message || '粘贴文本后点“运行”，或按 Ctrl+Enter。所有处理都在本机完成。',
      icon: '⌁'
    });
  }
  function renderError(message) {
    const box = $('wbResults');
    if (!box) return;
    if (window.NexusUI) window.NexusUI.error(box, {
      title: '这次没有算出结果',
      body: message,
      action: '重试',
      onAction: () => run(true)
    });
  }
  function renderResults(results) {
    const box = $('wbResults');
    if (!box) return;
    lastResults = results;
    box.innerHTML = results.map((item, index) =>
      '<article class="wb-result">' +
        '<div class="wb-result-head"><b>' + esc(item.label) + '</b>' +
          '<button class="btn ghost sm wb-copy" type="button" data-wb-copy="' + index + '">复制</button></div>' +
        '<pre>' + esc(item.value) + '</pre>' +
      '</article>'
    ).join('');
  }

  async function run(manual) {
    const input = $('wbInput');
    const text = input ? String(input.value || '') : '';
    const selected = ops();
    const seq = ++runSeq;
    if (!text.trim()) {
      lastResults = [];
      renderEmpty('输入为空。先粘贴一段文本，或点右上角“示例”看看能做什么。');
      return;
    }
    if (!selected.length) {
      lastResults = [];
      toast('至少勾选一项处理。', 'error');
      return;
    }
    if (window.NexusUI) window.NexusUI.skeleton($('wbResults'), Math.min(5, selected.length));
    const results = [];
    for (const key of selected) {
      const op = OPS[key];
      if (!op) continue;
      try {
        const value = await op.run(text);
        if (seq !== runSeq) return;
        results.push({ key, label: op.label, value: String(value) });
      } catch (e) {
        if (seq !== runSeq) return;
        results.push({ key, label: op.label, value: '失败：' + (e.message || '无法处理') });
      }
    }
    if (seq !== runSeq) return;
    renderResults(results);
    const status = $('wbStatus');
    if (status) status.textContent = '已运行 ' + results.length + ' 项 · 本地完成 · ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    if (window.Nexus && window.Nexus.bus) {
      window.Nexus.bus.emit('tool:used', { tool: 'workbench', title: '文本工作台', chars: text.length });
    }
    if (manual) toast('已生成 ' + results.length + ' 项结果', 'ok');
  }

  function updateCount() {
    const input = $('wbInput');
    const count = $('wbCount');
    if (!input || !count) return;
    count.textContent = input.value.length + ' 字符 · ' + bytes(input.value) + ' 字节';
  }

  function bind() {
    const input = $('wbInput');
    if (!input) return;
    input.addEventListener('input', function () {
      updateCount();
      clearTimeout(inputTimer);
      inputTimer = setTimeout(() => { if (input.value.trim()) run(false); }, 700);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        clearTimeout(inputTimer);
        run(true);
      }
    });
    const runBtn = $('wbRun');
    if (runBtn) runBtn.addEventListener('click', () => { clearTimeout(inputTimer); run(true); });
    const clearBtn = $('wbClear');
    if (clearBtn) clearBtn.addEventListener('click', function () {
      input.value = '';
      lastResults = [];
      updateCount();
      renderEmpty('已清空。输入新文本后会重新计算。');
      input.focus();
    });
    const sampleBtn = $('wbSample');
    if (sampleBtn) sampleBtn.addEventListener('click', function () {
      input.value = sampleText();
      updateCount();
      run(true);
    });
    const saveBtn = $('wbSave');
    if (saveBtn) saveBtn.addEventListener('click', function () {
      if (!lastResults.length) { toast('还没有可保存的结果。', 'error'); return; }
      const text = lastResults.map(x => '[' + x.label + ']\n' + x.value).join('\n\n');
      const item = window.Nexus.capture(text, {
        tags: ['文本工作台'], source: 'tool:workbench', sourceTitle: '文本工作台', sourcePage: location.pathname
      });
      toast(item ? '结果已存入便签时间线' : '便签已达上限或保存失败', item ? 'ok' : 'error');
    });
    const shareBtn = $('wbShare');
    if (shareBtn) shareBtn.addEventListener('click', function () {
      if (!lastResults.length) { toast('还没有可分享的结果。', 'error'); return; }
      if (!window.Nexus || !window.Nexus.share) { toast('当前版本暂不支持分享。', 'error'); return; }
      const text = lastResults.map(x => '[' + x.label + ']\n' + x.value).join('\n\n');
      window.Nexus.share.open({
        type: 'workbench',
        title: '文本工作台 · 结果',
        sub: '一次输入、多项本地处理的结果；只读分享，不含 Key 与输入原文。',
        body: text,
        back: 'workbench.html'
      });
    });
    const askBtn = $('wbAsk');
    if (askBtn) askBtn.addEventListener('click', function () {
      if (!lastResults.length) { toast('还没有可带走的结果。', 'error'); return; }
      const text = lastResults.map(x => '[' + x.label + ']\n' + x.value).join('\n\n').slice(0, 700);
      location.href = 'ai.html?ask=' + encodeURIComponent('这是我用文本工作台得到的结果，请帮我解释并给出下一步建议：\n' + text);
    });
    const results = $('wbResults');
    if (results) results.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-wb-copy]');
      if (!btn) return;
      const item = lastResults[Number(btn.dataset.wbCopy)];
      if (!item) return;
      const done = ok => toast(ok ? '已复制' : '复制失败', ok ? 'ok' : 'error');
      if (window.Nexus && window.Nexus.copyText) window.Nexus.copyText(item.value).then(done);
      else if (navigator.clipboard) navigator.clipboard.writeText(item.value).then(() => done(true)).catch(() => done(false));
    });
    const params = new URLSearchParams(location.search);
    const prefill = params.get('text');
    if (prefill) {
      input.value = prefill;
      updateCount();
      setTimeout(() => run(true), 50);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    updateCount();
    renderEmpty();
    bind();
  });
})();
