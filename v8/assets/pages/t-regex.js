/* NEXUS V9 · tools/regex.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const patternEl = $('rxPattern'), textEl = $('rxText'), replaceEl = $('rxReplace');
  const highlight = $('rxHighlight'), matches = $('rxMatches'), resultWrap = $('rxResultWrap');
  const status = $('rxStatus'), result = $('rxResult');
  let credited = false;
  let booting = true;

  function esc(value){
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function setStatus(text, kind){
    status.textContent = text;
    status.style.color = kind === 'error' ? 'var(--v9-danger)' : kind === 'ok' ? 'var(--v9-ok)' : '';
  }
  function flags(){
    return ['g','i','m','s','u','y'].filter(f => $('rx' + f.toUpperCase()).checked).join('');
  }
  function credit(){
    if (!credited && !booting && window.Nexus){ credited = true; window.Nexus.addExp(8, '测试正则'); }
  }
  function run(){
    const pattern = patternEl.value;
    if (!pattern){ setStatus('先输入一个正则表达式。', 'error'); renderEmpty(''); return; }
    let re;
    try { re = new RegExp(pattern, flags()); }
    catch(e){ setStatus('正则语法错误：' + e.message, 'error'); renderEmpty(textEl.value); return; }
    const scan = new RegExp(pattern, flags().indexOf('g') >= 0 ? flags() : flags() + 'g');
    const text = textEl.value;
    const found = [];
    let m;
    try {
      while ((m = scan.exec(text)) && found.length < 100){
        found.push({ index: m.index, text: m[0], groups: Array.prototype.slice.call(m, 1) });
        if (!scan.global) break;
        if (m[0] === '') scan.lastIndex++;
      }
    } catch(e){
      setStatus('执行失败：' + e.message, 'error'); renderEmpty(text); return;
    }
    let html = '', cursor = 0;
    found.forEach(item => {
      html += esc(text.slice(cursor, item.index));
      if (item.text === '') html += '<mark class="zero" title="零宽匹配">∅</mark>';
      else html += '<mark>' + esc(item.text) + '</mark>';
      cursor = item.index + item.text.length;
    });
    html += esc(text.slice(cursor));
    highlight.innerHTML = html || '<span class="empty">测试文本为空</span>';
    matches.innerHTML = found.length ? found.map((item, i) =>
      '<div class="match-row"><span class="match-index">#' + (i + 1) + '</span><code>' + (item.text === '' ? '∅（零宽）' : esc(item.text)) + '</code>' +
      '<span class="match-pos">位置 ' + item.index + '</span>' +
      (item.groups.length ? '<span class="match-groups">分组：' + item.groups.map((g, gi) => '$' + (gi + 1) + ' = ' + esc(g == null ? 'undefined' : g)).join(' · ') + '</span>' : '') +
      '</div>').join('') : '<div class="empty">没有匹配。</div>';
    $('rxCount').textContent = String(found.length) + (found.length >= 100 ? '+' : '');
    $('rxState').textContent = re.global ? '全局' : '首个匹配';
    $('rxStats').hidden = false;
    if (replaceEl.value !== '' || pattern){
      try {
        result.value = text.replace(scan, replaceEl.value);
        resultWrap.hidden = false;
      } catch(e){
        resultWrap.hidden = true;
      }
    }
    setStatus(found.length ? '找到 ' + found.length + ' 个匹配。' : '语法合法，但没有匹配。', found.length ? 'ok' : '');
    credit();
  }
  function renderEmpty(text){
    highlight.innerHTML = text ? esc(text) : '<span class="empty">测试文本会显示在这里</span>';
    matches.innerHTML = '';
    $('rxStats').hidden = true;
    resultWrap.hidden = true;
  }
  function sample(){
    patternEl.value = '(\\w+)@(\\w+\\.\\w+)';
    textEl.value = '联系 alpha@example.com 或 beta@nexus.dev，无效地址 nope@bad。';
    replaceEl.value = '$1 [at] $2';
    run();
  }
  ['rxG','rxI','rxM','rxS','rxU','rxY'].forEach(id => $(id).addEventListener('change', run));
  patternEl.addEventListener('input', run);
  textEl.addEventListener('input', run);
  replaceEl.addEventListener('input', run);
  $('rxRun').addEventListener('click', run);
  $('rxSample').addEventListener('click', sample);
  $('rxClear').addEventListener('click', () => {
    patternEl.value = ''; textEl.value = ''; replaceEl.value = '';
    renderEmpty(''); setStatus('已清空。'); patternEl.focus();
  });
  $('rxCopy').addEventListener('click', async () => {
    const value = resultWrap.hidden ? '' : result.value;
    if (!value){ setStatus('没有可复制的替换结果。先填写替换内容。', 'error'); return; }
    const ok = window.Nexus ? await window.Nexus.copyText(value) : false;
    setStatus(ok ? '替换结果已复制。' : '复制失败。', ok ? 'ok' : 'error');
  });
  sample();
  booting = false;
});
