/* NEXUS V9 · tools/url.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const input = $('urlInput'), out = $('urlOut'), parsed = $('urlParsed'), status = $('urlStatus');
  let credited = false;
  function credit(){ if (!credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '使用 URL 工具'); } }
  // URL 参数值会被解码，必须转义后再进 innerHTML，否则 ?a=<img onerror=…> 可以被执行
  function esc(value){
    if (window.Nexus && window.Nexus.esc) return window.Nexus.esc(value);
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function setStatus(text, bad){ status.textContent = text; status.style.color = bad ? 'var(--v9-danger)' : 'var(--v9-ok)'; }
  function parse(){
    const raw = input.value.trim();
    if (!raw){ setStatus('先输入一个 URL。', true); return; }
    try {
      const u = new URL(raw);
      const rows = [
        ['协议', u.protocol], ['主机', u.host], ['路径', u.pathname], ['查询', u.search || '（无）'], ['锚点', u.hash || '（无）']
      ];
      const params = Array.from(u.searchParams.entries());
      parsed.innerHTML = rows.map(r => '<div class="plus-item"><b>' + esc(r[0]) + '</b><small>' + esc(r[1]) + '</small></div>').join('') +
        (params.length ? '<div class="plus-item"><b>参数</b><small>' + params.map(p => esc(p[0]) + ' = ' + esc(p[1])).join(' · ') + '</small></div>' : '');
      setStatus('拆解完成；没有发起网络请求。', false);
      credit();
    } catch (e) {
      parsed.innerHTML = '<div class="plus-empty">这不是一个可解析的绝对 URL。可以只对参数值编码，或补上 https://。</div>';
      setStatus('URL 解析失败：' + e.message, true);
    }
  }
  $('urlEncode').addEventListener('click', function(){ out.value = encodeURIComponent(input.value); setStatus('已按参数值编码。', false); credit(); });
  $('urlDecode').addEventListener('click', function(){
    try { out.value = decodeURIComponent(input.value); setStatus('解码完成。', false); credit(); }
    catch (e) { setStatus('解码失败：百分号转义不完整。', true); }
  });
  $('urlParse').addEventListener('click', parse);
  $('urlClear').addEventListener('click', function(){ input.value = ''; out.value = ''; parsed.innerHTML = '<div class="plus-empty">点「拆解 URL」查看协议、主机、路径与参数。</div>'; setStatus('已清空。', false); input.focus(); });
});
