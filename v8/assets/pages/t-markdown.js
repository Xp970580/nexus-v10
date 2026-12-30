/* NEXUS V9 · tools/markdown.html 的安全 Markdown 预览 */
document.addEventListener('DOMContentLoaded', function () {
  const $ = id => document.getElementById(id);
  const input = $('mdInput'), output = $('mdOutput'), status = $('mdStatus');
  let credited = false;
  let timer = 0;

  function credit() {
    if (!credited && window.Nexus) { credited = true; window.Nexus.addExp(6, '预览 Markdown'); }
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function safeUrl(raw) {
    const value = String(raw || '').trim();
    if (!value) return '';
    try {
      const url = new URL(value, location.href);
      if (url.protocol === 'http:' || url.protocol === 'https:' || url.protocol === 'mailto:') return url.href;
    } catch (e) {}
    return '';
  }
  function link(rawLabel, rawUrl) {
    const label = String(rawLabel || '').trim() || '链接';
    const href = safeUrl(rawUrl);
    if (!href) return label;
    return '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
  }

  function inline(text) {
    const codes = [];
    let html = String(text || '');
    html = html.replace(/`([^`\n]+)`/g, function (_, code) {
      codes.push('<code>' + code + '</code>');
      return '\u0001' + (codes.length - 1) + '\u0001';
    });
    html = html.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt, url) {
      const label = escapeHtml(alt || '图片');
      const href = safeUrl(url);
      return '<span class="md-image">🖼 ' + label + (href ? ' · ' + link('打开图片地址', href) : '') + '</span>';
    });
    html = html.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, label, url) {
      return link(label, url);
    });
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/__([^_]+)__/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/_([^_]+)_/g, '<em>$1</em>');
    html = html.replace(/\u0001(\d+)\u0001/g, function (_, index) { return codes[Number(index)] || ''; });
    return html;
  }

  function renderMarkdown(source) {
    const text = String(source || '').replace(/\r\n?/g, '\n');
    const codeBlocks = [];
    let escaped = escapeHtml(text);
    escaped = escaped.replace(/```([^\n]*)\n([\s\S]*?)```/g, function (_, lang, code) {
      const language = String(lang || '').trim().replace(/[^\w-]/g, '');
      codeBlocks.push('<pre><code' + (language ? ' class="language-' + language + '"' : '') + '>' + code + '</code></pre>');
      return '\n\u0002' + (codeBlocks.length - 1) + '\u0002\n';
    });

    const lines = escaped.split('\n');
    const html = [];
    let paragraph = [];
    let list = null;
    let quote = [];

    function flushParagraph() {
      if (!paragraph.length) return;
      html.push('<p>' + inline(paragraph.join('\n')).replace(/\n/g, '<br>') + '</p>');
      paragraph = [];
    }
    function flushList() {
      if (!list) return;
      html.push('<' + list.tag + '>' + list.items.map(function (item) {
        return '<li>' + inline(item) + '</li>';
      }).join('') + '</' + list.tag + '>');
      list = null;
    }
    function flushQuote() {
      if (!quote.length) return;
      html.push('<blockquote>' + quote.map(function (item) { return '<p>' + inline(item) + '</p>'; }).join('') + '</blockquote>');
      quote = [];
    }
    function flushAll() {
      flushParagraph();
      flushList();
      flushQuote();
    }

    lines.forEach(function (rawLine) {
      const line = rawLine.replace(/\s+$/, '');
      const token = line.match(/^\u0002(\d+)\u0002$/);
      if (token) {
        flushAll();
        html.push(codeBlocks[Number(token[1])] || '');
        return;
      }
      if (!line.trim()) { flushAll(); return; }

      const heading = line.match(/^(#{1,6})\s+(.+)$/);
      if (heading) {
        flushAll();
        const level = Math.min(6, heading[1].length + 1);
        html.push('<h' + level + '>' + inline(heading[2]) + '</h' + level + '>');
        return;
      }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
        flushAll();
        html.push('<hr>');
        return;
      }
      if (/^>\s?/.test(line)) {
        flushParagraph();
        flushList();
        quote.push(line.replace(/^>\s?/, ''));
        return;
      }
      const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
      const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
      if (unordered || ordered) {
        flushParagraph();
        flushQuote();
        const tag = unordered ? 'ul' : 'ol';
        const item = unordered ? unordered[1] : ordered[1];
        if (!list || list.tag !== tag) {
          flushList();
          list = { tag: tag, items: [] };
        }
        list.items.push(item);
        return;
      }
      flushList();
      flushQuote();
      paragraph.push(line);
    });

    flushAll();
    return html.join('\n');
  }

  function render() {
    const source = input.value;
    output.innerHTML = source.trim() ? renderMarkdown(source) : '<p class="mini-note">预览会出现在这里。</p>';
    const chars = source.length;
    status.textContent = chars ? '已渲染 ' + chars + ' 个字符；原始 HTML 已转义，外链只允许 http / https / mailto。' : '等待输入；支持标题、列表、引用、代码块与链接。';
    if (chars) credit();
  }

  function scheduleRender() {
    clearTimeout(timer);
    timer = setTimeout(render, 120);
  }

  function wrapSelection(kind) {
    const start = input.selectionStart || 0;
    const end = input.selectionEnd || 0;
    const selected = input.value.slice(start, end);
    let before = '', after = '', placeholder = '';
    if (kind === 'h2') { before = '## '; placeholder = '小标题'; }
    if (kind === 'bold') { before = '**'; after = '**'; placeholder = '加粗文字'; }
    if (kind === 'italic') { before = '*'; after = '*'; placeholder = '斜体文字'; }
    if (kind === 'code') { before = '`'; after = '`'; placeholder = 'code'; }
    if (kind === 'link') { before = '['; after = '](https://example.com)'; placeholder = '链接文字'; }
    const body = selected || placeholder;
    input.value = input.value.slice(0, start) + before + body + after + input.value.slice(end);
    input.focus();
    const cursor = start + before.length + body.length;
    input.setSelectionRange(cursor, cursor);
    render();
  }

  const SAMPLE = '# NEXUS 笔记\n\n一段 **加粗**、*斜体* 和 `行内代码`。\n\n- 本地优先\n- 可离线\n- 不上传正文\n\n> 先把想法写下来，再决定要不要发布。\n\n```js\nconst local = true;\n```\n\n[返回工具库](../tools.html)';

  $('mdRender').addEventListener('click', render);
  $('mdCopyHtml').addEventListener('click', async function () {
    if (!input.value.trim()) {
      window.Nexus && window.Nexus.toast('先写一点 Markdown 再复制。', 'error');
      return;
    }
    const ok = window.Nexus ? await window.Nexus.copyText(output.innerHTML) : false;
    window.Nexus && window.Nexus.toast(ok ? '预览 HTML 已复制（已转义，可直接粘贴）' : '复制失败，请手动选择预览内容', ok ? 'ok' : 'error');
  });
  $('mdSample').addEventListener('click', function () {
    input.value = SAMPLE;
    render();
    input.focus();
  });
  $('mdClear').addEventListener('click', function () {
    input.value = '';
    render();
    input.focus();
  });
  input.addEventListener('input', scheduleRender);
  document.querySelectorAll('[data-md-wrap]').forEach(function (button) {
    button.addEventListener('click', function () { wrapSelection(button.dataset.mdWrap); });
  });

  input.value = SAMPLE;
  render();
});
