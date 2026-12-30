/* NEXUS V9 · tools/timestamp.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  let credited = false;
  function credit(){ if (!credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '转换时间戳'); } }
  function setStatus(t, state){
    $('tsStatus').textContent = t;
    $('tsStatus').style.color = (state === true || state === 'error') ? 'var(--v9-danger)' : state === 'warn' ? 'var(--v9-warm)' : 'var(--v9-ok)';
  }
  function fill(timestamp){
    if (!Number.isFinite(timestamp)) return;
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return;
    const sec = Math.floor(timestamp / 1000);
    $('outSec').textContent = String(sec);
    $('outMs').textContent = String(Math.floor(timestamp));
    $('outLocal').textContent = date.toLocaleString('zh-CN', { hour12: false });
    $('outIso').textContent = date.toISOString();
    $('dateInput').value = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0') + 'T' + String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0') + ':' + String(date.getSeconds()).padStart(2, '0');
  }
  function fromTs(){
    const raw = $('tsInput').value.trim();
    if (!/^-?\d+$/.test(raw)){ setStatus('请输入纯数字时间戳。', true); return; }
    const n = Number(raw);
    if (!Number.isFinite(n)){ setStatus('数字超出可处理范围。', true); return; }
    const digits = raw.replace('-', '').length;
    let ms, note;
    if (digits === 10){ ms = n * 1000; note = '10 位按秒（标准 Unix 秒）。'; }
    else if (digits === 13){ ms = n; note = '13 位按毫秒（标准 Unix 毫秒）。'; }
    else if (digits === 11){ ms = n * 1000; note = '11 位处于边界：按秒解释（约 2001–2286 年）。如果这是毫秒，请改用 13 位。'; }
    else if (digits === 12){ ms = n; note = '12 位处于边界：按毫秒解释（约 1973–2001 年）。如果这是秒，请改用 10 位。'; }
    else { ms = digits >= 12 ? n : n * 1000; note = '非标准长度（' + digits + ' 位），已按' + (digits >= 12 ? '毫秒' : '秒') + '解释，请确认单位。'; }
    fill(ms);
    setStatus('已转换。' + note, (digits === 11 || digits === 12) ? 'warn' : false); credit();
  }
  function fromDate(){
    const v = $('dateInput').value;
    if (!v){ setStatus('先选择一个日期时间。', true); return; }
    const d = new Date(v);
    if (isNaN(d.getTime())){ setStatus('日期格式无法解析。', true); return; }
    fill(d.getTime());
    $('tsInput').value = String(Math.floor(d.getTime() / 1000));
    setStatus('日期已转换为时间戳。', false); credit();
  }
  function tickNow(){
    const now = Date.now();
    $('nowTs').textContent = String(Math.floor(now / 1000));
    $('nowDate').textContent = new Date(now).toLocaleString('zh-CN', { hour12: false });
  }
  $('tsToDate').addEventListener('click', fromTs);
  $('dateToTs').addEventListener('click', fromDate);
  $('tsNow').addEventListener('click', () => {
    const now = Date.now();
    $('tsInput').value = String(Math.floor(now / 1000));
    fill(now); setStatus('已使用当前时间。', false); credit();
  });
  $('tsCopy').addEventListener('click', async () => {
    const text = '秒: ' + $('outSec').textContent + '\n毫秒: ' + $('outMs').textContent + '\n本地: ' + $('outLocal').textContent + '\nISO: ' + $('outIso').textContent;
    const ok = window.Nexus ? await window.Nexus.copyText(text) : false;
    setStatus(ok ? '结果已复制。' : '复制失败。', !ok);
  });
  $('tsInput').addEventListener('keydown', e => { if (e.key === 'Enter') fromTs(); });
  $('dateInput').addEventListener('change', fromDate);
  tickNow();
  setInterval(() => { if (document.hidden) return; tickNow(); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tickNow(); });
  const now = Date.now();
  $('tsInput').value = String(Math.floor(now / 1000));
  fill(now);
});
