/* NEXUS V9 · tools/inch.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const inchEl = document.getElementById('inch'), cmEl = document.getElementById('cm');
  const out = document.getElementById('out'), sub = document.getElementById('outSub');
  const K = 2.54;
  let lock = false, credited = false;
  function fmt(n){ return isFinite(n) ? String(Number(n.toFixed(2))) : ''; }
  function idle(){ out.textContent = '--'; sub.textContent = '在任意一侧输入数值，另一侧自动换算'; }
  function credit(){ if (!credited && window.Nexus){ credited = true; window.Nexus.addExp(6, '使用单位换算'); } }
  function fromInch(action){
    if (lock) return;
    if (!inchEl.value){ cmEl.value = ''; idle(); return; }
    const v = parseFloat(inchEl.value);
    if (!isFinite(v) || v < 0){ idle(); return; }
    lock = true; cmEl.value = fmt(v * K); lock = false;
    out.textContent = fmt(v) + ' 英寸 = ' + fmt(v * K) + ' 厘米';
    sub.textContent = '1 inch = 2.54 cm · 结果保留两位小数';
    if (action) credit();
  }
  function fromCm(action){
    if (lock) return;
    if (!cmEl.value){ inchEl.value = ''; idle(); return; }
    const v = parseFloat(cmEl.value);
    if (!isFinite(v) || v < 0){ idle(); return; }
    lock = true; inchEl.value = fmt(v / K); lock = false;
    out.textContent = fmt(v / K) + ' 英寸 = ' + fmt(v) + ' 厘米';
    sub.textContent = '1 inch = 2.54 cm · 结果保留两位小数';
    if (action) credit();
  }
  inchEl.addEventListener('input', () => fromInch(false));
  cmEl.addEventListener('input', () => fromCm(false));
  document.querySelectorAll('[data-inch]').forEach(btn => btn.addEventListener('click', () => {
    inchEl.value = btn.dataset.inch; fromInch(true);
  }));
  inchEl.value = '27'; fromInch(false);
});
