/* NEXUS V9 · tools/jwt.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const input = $('jwtInput'), out = $('jwtOut'), status = $('jwtStatus');
  let credited = false;
  function credit(){ if (!credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '使用 JWT 工具'); } }
  function b64url(s){
    s = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    const bin = atob(s);
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  function decode(){
    const raw = input.value.trim();
    if (!raw){ status.textContent = '先粘贴 JWT。'; status.style.color = 'var(--v9-danger)'; return; }
    const parts = raw.split('.');
    if (parts.length !== 3){ status.textContent = 'JWT 应该有 3 段，用点分隔；当前是 ' + parts.length + ' 段。'; status.style.color = 'var(--v9-danger)'; return; }
    try {
      const head = JSON.parse(b64url(parts[0]));
      const body = JSON.parse(b64url(parts[1]));
      let expLine = '';
      if (body.exp) {
        const d = new Date(Number(body.exp) * 1000);
        expLine = '\n\n过期时间：' + d.toLocaleString('zh-CN') + (d.getTime() < Date.now() ? '（已过期）' : '（未过期）');
      }
      out.value = '头部：\n' + JSON.stringify(head, null, 2) + '\n\n载荷：\n' + JSON.stringify(body, null, 2) + expLine + '\n\n签名段：' + parts[2].slice(0, 24) + (parts[2].length > 24 ? '…' : '');
      status.textContent = '解码完成；未验证签名，不能据此判断 token 可信。';
      status.style.color = 'var(--v9-ok)';
      credit();
    } catch (e) {
      status.textContent = '解码失败：不是合法的 JWT，或内容不是 UTF-8 JSON。';
      status.style.color = 'var(--v9-danger)';
    }
  }
  $('jwtDecode').addEventListener('click', decode);
  $('jwtClear').addEventListener('click', function(){ input.value = ''; out.value = ''; status.textContent = '已清空。'; status.style.color = ''; input.focus(); });
});
