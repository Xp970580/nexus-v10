/* NEXUS V9 · tools/base64.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const input = $('b64Input'), output = $('b64Output'), status = $('b64Status');
  let credited = false;
  function credit(){ if (!credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '使用 Base64 工具'); } }
  function setStatus(text, bad){
    status.textContent = text; status.style.color = bad ? 'var(--v9-danger)' : 'var(--v9-ok)';
  }
  function encode(byAction){
    const text = input.value;
    if (!text){ setStatus('先输入要编码的文本。', true); return; }
    try {
      const bytes = new TextEncoder().encode(text);
      let binary = '';
      bytes.forEach(b => { binary += String.fromCharCode(b); });
      output.value = btoa(binary);
      setStatus('编码完成，共 ' + output.value.length + ' 个字符。', false);
      if (byAction) credit();
    } catch (e) { setStatus('编码失败：' + e.message, true); }
  }
  function decode(){
    const raw = input.value.replace(/\s+/g, '');
    if (!raw){ setStatus('先粘贴 Base64 内容。', true); return; }
    try {
      const binary = atob(raw);
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
      output.value = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      setStatus('解码完成，共 ' + output.value.length + ' 个字符。', false);
      credit();
    } catch (e) { setStatus('解码失败：不是合法的 Base64 或不是 UTF-8 文本。', true); }
  }
  $('b64Encode').addEventListener('click', encode);
  $('b64Decode').addEventListener('click', decode);
  $('b64Swap').addEventListener('click', () => {
    input.value = output.value;
    output.value = '';
    setStatus('已交换输入与输出。');
    input.focus();
  });
  $('b64Copy').addEventListener('click', async () => {
    if (!output.value){ setStatus('还没有可复制的结果。', true); return; }
    const ok = window.Nexus ? await window.Nexus.copyText(output.value) : false;
    setStatus(ok ? '结果已复制。' : '复制失败。', !ok);
  });
  $('b64Clear').addEventListener('click', () => {
    input.value = ''; output.value = '';
    setStatus('已清空。'); input.focus();
  });
  encode(false);
});
