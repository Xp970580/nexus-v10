/* NEXUS V9 · tools/hash.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const input = $('hashInput'), out = $('hashOut'), status = $('hashStatus');
  let credited = false;
  function credit(){ if (!credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '使用哈希工具'); } }
  async function run(){
    const text = input.value;
    if (!text){ status.textContent = '先输入文本。'; status.style.color = 'var(--v9-danger)'; return; }
    if (!window.crypto || !crypto.subtle){ status.textContent = '当前环境不支持 WebCrypto，无法计算。'; status.style.color = 'var(--v9-danger)'; return; }
    try {
      const algo = $('hashAlgo').value;
      const buf = await crypto.subtle.digest(algo, new TextEncoder().encode(text));
      const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      out.value = hex;
      status.textContent = algo + ' · ' + hex.length * 4 + ' bit · ' + hex.length + ' 个十六进制字符';
      status.style.color = 'var(--v9-ok)';
      credit();
    } catch (e) { status.textContent = '计算失败：' + e.message; status.style.color = 'var(--v9-danger)'; }
  }
  $('hashRun').addEventListener('click', run);
  $('hashClear').addEventListener('click', function(){ input.value = ''; out.value = ''; status.textContent = '已清空。'; input.focus(); });
  run();
});
