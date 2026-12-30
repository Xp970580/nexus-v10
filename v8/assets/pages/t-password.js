/* NEXUS V9 · tools/password.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const CHAR = {
    lower: 'abcdefghijklmnopqrstuvwxyz',
    upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
    digits: '0123456789',
    symbols: '!@#$%^&*()-_=+[]{}:;,.?/|~'
  };
  const AMB = /[il1Lo0O]/g;
  const $ = id => document.getElementById(id);
  const len = $('len'), lenVal = $('lenVal'), out = $('pwd');
  let lastPwd = '';
  let credited = false;

  function u32(){
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0];
  }
  function rand(n){
    if (n <= 0) return 0;
    const limit = Math.floor(4294967296 / n) * n;
    let v;
    do { v = u32(); } while (v >= limit);
    return v % n;
  }
  function pick(str){ return str.charAt(rand(str.length)); }

  function setStrength(bits, poolSize){
    const bar = $('sbar'), label = $('sLabel'), hint = $('sHint');
    if (!bits || !poolSize){
      bar.style.width = '0%'; label.textContent = '—'; label.style.color = '';
      hint.textContent = '请至少选择一种字符类型';
      return;
    }
    const pct = Math.max(5, Math.min(100, bits / 128 * 100));
    let name = '偏弱', color = '#ff5c7a';
    if (bits >= 100){ name = '极强'; color = 'var(--v9-ok)'; }
    else if (bits >= 70){ name = '强'; color = '#00f2fe'; }
    else if (bits >= 40){ name = '中等'; color = '#ffb84d'; }
    bar.style.width = pct + '%';
    bar.style.background = color;
    bar.style.boxShadow = '0 0 14px ' + color;
    label.textContent = name;
    label.style.color = color;
    hint.textContent = '≈ ' + Math.round(bits) + ' bit 熵 · 字符池 ' + poolSize + ' 个字符';
  }

  function generate(credit){
    const selected = ['lower', 'upper', 'digits', 'symbols'].filter(k => $(k).checked);
    if (!selected.length){
      out.textContent = '请至少选择一种字符类型'; lastPwd = ''; setStrength(0, 0); return;
    }
    const noAmb = $('noAmb').checked;
    const pools = selected.map(k => noAmb ? CHAR[k].replace(AMB, '') : CHAR[k]).filter(p => p.length > 0);
    const length = Math.max(4, Math.min(64, parseInt(len.value, 10) || 20));
    const chars = [];
    pools.slice(0, length).forEach(p => chars.push(pick(p)));
    const all = pools.join('');
    while (chars.length < length) chars.push(pick(all));
    for (let i = chars.length - 1; i > 0; i--){
      const j = rand(i + 1);
      const tmp = chars[i]; chars[i] = chars[j]; chars[j] = tmp;
    }
    lastPwd = chars.join('');
    out.textContent = lastPwd;
    setStrength(length * Math.log2(all.length || 1), all.length);
    if (credit && !credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '生成密码'); }
  }

  async function copyPwd(){
    if (!lastPwd) return;
    const ok = window.Nexus ? await window.Nexus.copyText(lastPwd) : false;
    const btn = $('copy');
    const old = btn.textContent;
    btn.textContent = ok ? '已复制 ✓' : '复制失败';
    setTimeout(() => { btn.textContent = old; }, 1400);
  }

  len.addEventListener('input', () => { lenVal.textContent = len.value; generate(false); });
  ['lower', 'upper', 'digits', 'symbols', 'noAmb'].forEach(id => $(id).addEventListener('change', () => generate(false)));
  $('gen').addEventListener('click', () => generate(true));
  $('copy').addEventListener('click', copyPwd);
  lenVal.textContent = len.value;
  generate(false);
});
