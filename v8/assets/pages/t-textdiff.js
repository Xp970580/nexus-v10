/* NEXUS V9 · tools/textdiff.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const a = $('diffA'), b = $('diffB'), out = $('diffOut'), stat = $('diffStat');
  let credited = false;
  function credit(){ if (!credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '使用文本对比工具'); } }
  function lines(el){ return String(el.value || '').replace(/\r\n?/g, '\n').split('\n'); }
  function lcsDiff(xs, ys){
    const n = xs.length, m = ys.length;
    if (n * m > 40000) {
      const set = new Set(ys);
      return xs.map(x => set.has(x) ? ['=', x] : ['-', x]).concat(ys.filter(y => !xs.includes(y)).map(y => ['+', y]));
    }
    const dp = Array.from({length:n+1}, () => new Uint16Array(m+1));
    for (let i=n-1;i>=0;i--) for (let j=m-1;j>=0;j--) dp[i][j] = xs[i] === ys[j] ? dp[i+1][j+1] + 1 : Math.max(dp[i+1][j], dp[i][j+1]);
    const rows = [];
    let i=0,j=0;
    while (i<n && j<m) {
      if (xs[i] === ys[j]) { rows.push(['=', xs[i]]); i++; j++; }
      else if (dp[i+1][j] >= dp[i][j+1]) { rows.push(['-', xs[i]]); i++; }
      else { rows.push(['+', ys[j]]); j++; }
    }
    while (i<n) { rows.push(['-', xs[i]]); i++; }
    while (j<m) { rows.push(['+', ys[j]]); j++; }
    return rows;
  }
  function run(){
    const xs = lines(a), ys = lines(b);
    if (!a.value && !b.value){ stat.textContent = '先粘贴两段文本，再来对比。'; stat.style.color = 'var(--v9-danger)'; return; }
    const rows = lcsDiff(xs, ys);
    let add = 0, del = 0, same = 0;
    out.value = rows.map(r => { if (r[0] === '+') add++; else if (r[0] === '-') del++; else same++; return r[0] + ' ' + r[1]; }).join('\n');
    stat.textContent = '完成：+ ' + add + ' 行 / - ' + del + ' 行 / 相同 ' + same + ' 行；共 ' + rows.length + ' 行输出。';
    stat.style.color = 'var(--v9-ok)';
    credit();
  }
  $('diffRun').addEventListener('click', run);
  $('diffSwap').addEventListener('click', function(){ const t = a.value; a.value = b.value; b.value = t; stat.textContent = '已交换 A/B。'; });
  $('diffClear').addEventListener('click', function(){ a.value = ''; b.value = ''; out.value = ''; stat.textContent = '已清空。'; a.focus(); });
});
