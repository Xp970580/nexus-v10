/* NEXUS V9 · tools/json.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const input = $('jsonInput'), output = $('jsonOutput'), status = $('jsonStatus');
  let credited = false;
  const SAMPLE = {
    project: 'NEXUS',
    version: '8.0',
    localFirst: true,
    modules: ['news', 'resources', 'tools', 'ai', 'zen', 'profile'],
    links: { github: 'https://github.com/', docs: 'https://developer.mozilla.org/' }
  };
  function credit(){
    if (!credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '处理 JSON'); }
  }
  function setStatus(text, type){
    status.textContent = text;
    status.style.color = type === 'error' ? 'var(--v9-danger)' : type === 'ok' ? 'var(--v9-ok)' : '';
    status.style.whiteSpace = 'pre-wrap';
    status.style.fontFamily = 'ui-monospace,Consolas,monospace';
    status.style.lineHeight = '1.7';
  }
  function parse(){
    const raw = input.value.trim();
    if (!raw){ setStatus('先粘贴一段 JSON。', 'error'); return null; }
    try { return JSON.parse(raw); }
    catch (e) {
      const msg = String(e.message || 'JSON 语法错误');
      let line = 0, col = 0, index = -1;
      const pos = msg.match(/position\s+(\d+)/i);
      const lc = msg.match(/line\s+(\d+)\s+column\s+(\d+)/i);
      if (pos) {
        index = parseInt(pos[1], 10);
        const before = raw.slice(0, index);
        line = before.split('\n').length;
        col = index - before.lastIndexOf('\n');
      } else if (lc) {
        line = parseInt(lc[1], 10);
        col = parseInt(lc[2], 10);
      }
      if (line && col) {
        const lines = raw.split('\n');
        const current = (lines[line - 1] || '').slice(0, 160);
        const caret = ' '.repeat(Math.max(0, Math.min(159, col - 1))) + '^';
        setStatus('解析失败：第 ' + line + ' 行，第 ' + col + ' 列附近。\n' + current + '\n' + caret + '\n' + msg, 'error');
      } else {
        setStatus('解析失败：' + msg + '\n提示：不同浏览器返回的错误位置格式不同；可先检查末尾逗号、单引号和未转义换行。', 'error');
      }
      return null;
    }
  }
  $('jsonFormat').addEventListener('click', () => {
    const obj = parse(); if (obj === null) return;
    output.value = JSON.stringify(obj, null, 2);
    setStatus('格式化完成。', 'ok'); credit();
  });
  $('jsonMinify').addEventListener('click', () => {
    const obj = parse(); if (obj === null) return;
    output.value = JSON.stringify(obj);
    setStatus('压缩完成，共 ' + output.value.length + ' 个字符。', 'ok'); credit();
  });
  $('jsonValidate').addEventListener('click', () => {
    const obj = parse(); if (obj === null) return;
    setStatus('JSON 合法。' + (Array.isArray(obj) ? '根节点是数组。' : '根节点是对象。'), 'ok'); credit();
  });
  $('jsonCopy').addEventListener('click', async () => {
    if (!output.value){ setStatus('还没有可复制的结果。', 'error'); return; }
    const ok = window.Nexus ? await window.Nexus.copyText(output.value) : false;
    setStatus(ok ? '结果已复制。' : '复制失败。', ok ? 'ok' : 'error');
  });
  $('jsonSample').addEventListener('click', () => {
    input.value = JSON.stringify(SAMPLE, null, 2);
    output.value = '';
    setStatus('已填入示例，点击格式化试试。');
    input.focus();
  });
  input.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter'){ e.preventDefault(); $('jsonFormat').click(); }
  });
  input.value = JSON.stringify(SAMPLE, null, 2);
  setStatus('已填入示例，点击格式化试试。');
});
