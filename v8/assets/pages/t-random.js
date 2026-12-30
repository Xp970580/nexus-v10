/* NEXUS V9 · tools/random.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const out = $('out');
  let lastAll = '', credited = false;
  function u32(){ const buf = new Uint32Array(1); crypto.getRandomValues(buf); return buf[0]; }
  function randInt(lo, hi){
    const span = hi - lo + 1;
    if (span <= 0) return lo;
    if (span > 4294967296) return lo + Math.floor(u32() / 4294967296 * span);
    const limit = Math.floor(4294967296 / span) * span;
    let v; do { v = u32(); } while (v >= limit);
    return lo + (v % span);
  }
  function randFloat(){ return u32() / 4294967296; }
  function showError(msg){
    out.innerHTML = '';
    const s = document.createElement('span'); s.className = 'empty error'; s.textContent = msg;
    out.appendChild(s); lastAll = '';
  }
  function render(vals){
    out.innerHTML = '';
    vals.forEach((v, i) => {
      const s = document.createElement('span'); s.className = 'val'; s.textContent = v;
      s.style.animationDelay = (i * 40) + 'ms'; out.appendChild(s);
    });
    lastAll = vals.join(', ');
  }
  function roll(byAction){
    const lo = parseFloat($('min').value), hi = parseFloat($('max').value);
    if (!isFinite(lo) || !isFinite(hi)){ showError('请输入有效的最小值和最大值'); return; }
    if (lo > hi){ showError('最小值不能大于最大值'); return; }
    let count = parseInt($('count').value, 10);
    if (!isFinite(count) || count < 1) count = 1;
    count = Math.min(count, 50);
    const mode = $('mode').value;
    const vals = [];
    if (mode === 'int'){
      const a = Math.ceil(lo), b = Math.floor(hi);
      if (a > b){ showError('该区间内没有可用的整数'); return; }
      if ($('uniq').checked){
        if (b - a + 1 < count){ showError('区间内整数不足，无法生成 ' + count + ' 个不重复数字'); return; }
        const set = new Set();
        while (set.size < count) set.add(randInt(a, b));
        set.forEach(v => vals.push(String(v)));
      } else {
        for (let i = 0; i < count; i++) vals.push(String(randInt(a, b)));
      }
    } else {
      const a = Math.ceil(lo * 100), b = Math.floor(hi * 100);
      if (a > b){ showError('该区间内没有可用的两位小数'); return; }
      if ($('uniq').checked){
        if (b - a + 1 < count){ showError('区间内两位小数不足，无法生成 ' + count + ' 个不重复数字'); return; }
        const set = new Set();
        while (set.size < count) set.add(randInt(a, b));
        set.forEach(v => vals.push((v / 100).toFixed(2)));
      } else {
        for (let i = 0; i < count; i++) vals.push((lo + randFloat() * (hi - lo)).toFixed(2));
      }
    }
    render(vals);
    if (byAction && !credited && window.Nexus){ credited = true; window.Nexus.addExp(6, '生成随机数'); }
  }
  async function copyAll(){
    if (!lastAll) return;
    const ok = window.Nexus ? await window.Nexus.copyText(lastAll) : false;
    const btn = $('copyAll'); const old = btn.textContent;
    btn.textContent = ok ? '已复制 ✓' : '复制失败';
    setTimeout(() => { btn.textContent = old; }, 1400);
  }
  $('mode').addEventListener('change', () => {
    const uniq = $('uniq');
    uniq.disabled = false;
    if ($('mode').value === 'dec') {
      const hint = $('hint');
      if (hint) hint.textContent = '小数模式按 0.01 步进；“不重复”仍然生效。';
    }
  });
  $('roll').addEventListener('click', roll);
  $('copyAll').addEventListener('click', copyAll);
  ['min', 'max', 'count'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter') roll(true); }));
  roll(false);
});
