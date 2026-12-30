/* NEXUS V9 · tools/date.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const input = $('date');
  const weekCN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  let credited = false;

  function nextNewYear(){
    const now = new Date();
    const jan1 = new Date(now.getFullYear(), 0, 1);
    return now < jan1 ? jan1 : new Date(now.getFullYear() + 1, 0, 1);
  }
  function setTarget(d, byAction){
    input.value = iso(d);
    tick(byAction !== false);
  }
  function tick(fromAction){
    const v = input.value;
    if (!v){
      $('targetLabel').textContent = '请选择一个日期'; $('days').textContent = '--';
      ['hh', 'mm', 'ss', 'wk'].forEach(id => { $(id).textContent = '--'; }); return;
    }
    const parts = v.split('-').map(Number);
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sameDay = target.getTime() === today.getTime();
    const past = !sameDay && target < now;
    const abs = sameDay ? 0 : Math.abs(target - now);
    const totalDays = Math.floor(abs / 86400000);
    const hh = Math.floor(abs % 86400000 / 3600000);
    const mm = Math.floor(abs % 3600000 / 60000);
    const ss = Math.floor(abs % 60000 / 1000);
    $('kicker').textContent = sameDay ? '今天就是目标日' : (past ? '目标已经过去' : '距离目标还有');
    $('days').textContent = totalDays.toLocaleString('zh-CN');
    $('hh').textContent = pad(hh); $('mm').textContent = pad(mm); $('ss').textContent = pad(ss);
    $('wk').textContent = (totalDays / 7).toFixed(1);
    $('targetLabel').textContent = parts[0] + ' 年 ' + parts[1] + ' 月 ' + parts[2] + ' 日 · ' + weekCN[target.getDay()] + (sameDay ? ' · 就是今天' : (past ? ' · 已过去' : ''));
    if (fromAction && !credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '设置日期倒数'); }
  }
  document.querySelectorAll('[data-days]').forEach(btn => {
    btn.addEventListener('click', () => {
      const d = new Date(); d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() + parseInt(btn.dataset.days, 10));
      setTarget(d);
    });
  });
  const ny = document.querySelector('[data-fixed="newyear"]');
  if (ny) ny.addEventListener('click', () => setTarget(nextNewYear()));
  input.addEventListener('change', () => tick(true));
  setTarget(nextNewYear(), false);
  setInterval(() => { if (document.hidden) return; tick(false); }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(false); });
});
