/* NEXUS V9 · tools/bmi.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const hEl = $('h'), wEl = $('w'), bmiEl = $('bmi'), catEl = $('cat');
  const segs = document.querySelectorAll('.scale .seg');
  let credited = false;

  function reset(msg){
    bmiEl.textContent = '--';
    catEl.textContent = msg || '输入身高与体重，自动计算体质指数';
    catEl.style.color = '';
    segs.forEach(s => s.classList.remove('on'));
    $('kv').hidden = true;
  }
  function calc(credit){
    const h = parseFloat(hEl.value), w = parseFloat(wEl.value);
    if (!hEl.value || !wEl.value){ reset(); return; }
    if (!isFinite(h) || !isFinite(w) || h < 80 || h > 250 || w < 20 || w > 400){
      reset('请输入合理的身高（80–250 cm）与体重（20–400 kg）'); return;
    }
    const m = h / 100, bmi = w / (m * m);
    bmiEl.textContent = bmi.toFixed(1);
    let idx = 0, label = '正常', color = '#a8f9ff';
    if (bmi < 18.5){ idx = 0; label = '偏瘦'; color = 'var(--v9-warm)'; }
    else if (bmi < 24){ idx = 1; label = '正常'; color = '#a8f9ff'; }
    else if (bmi < 28){ idx = 2; label = '超重'; color = '#ffb894'; }
    else { idx = 3; label = '肥胖'; color = '#ffa5b6'; }
    catEl.textContent = '当前属于「' + label + '」区间';
    catEl.style.color = color;
    segs.forEach(s => s.classList.remove('on'));
    if (segs[idx]) segs[idx].classList.add('on');
    const low = 18.5 * m * m, high = 23.9 * m * m;
    $('ideal').textContent = low.toFixed(1) + ' – ' + high.toFixed(1) + ' kg';
    let diffText = '在正常区间内';
    if (w > high) diffText = '超出 ' + (w - high).toFixed(1) + ' kg';
    else if (w < low) diffText = '还差 ' + (low - w).toFixed(1) + ' kg';
    $('diff').textContent = diffText;
    $('kv').hidden = false;
    if (credit && !credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '计算 BMI'); }
  }
  hEl.addEventListener('input', () => calc(false));
  wEl.addEventListener('input', () => calc(false));
  $('calc').addEventListener('click', () => calc(true));
  [hEl, wEl].forEach(el => el.addEventListener('keydown', e => { if (e.key === 'Enter') calc(true); }));
});
