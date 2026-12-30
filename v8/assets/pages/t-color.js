/* NEXUS V9 · tools/color.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  let credited = false;
  function credit(){ if (!credited && window.Nexus){ credited = true; window.Nexus.addExp(8, '转换颜色'); } }
  function clamp(n, min, max){ return Math.max(min, Math.min(max, Math.round(n))); }
  function hexToRgb(hex){
    const s = String(hex).trim().replace(/^#/, '');
    if (!/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(s)) return null;
    const full = s.length === 3 ? s.split('').map(c => c + c).join('') : s;
    return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) };
  }
  function rgbToHex(r, g, b){ return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('').toUpperCase(); }
  function rgbToHsl(r, g, b){
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min){
      const d = max - min;
      s = l > .5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
      else if (max === g) h = ((b - r) / d + 2);
      else h = ((r - g) / d + 4);
      h /= 6;
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  }
  function paint(rgb, message){
    const r = clamp(rgb.r, 0, 255), g = clamp(rgb.g, 0, 255), b = clamp(rgb.b, 0, 255);
    const hex = rgbToHex(r, g, b);
    const hsl = rgbToHsl(r, g, b);
    $('rInput').value = r; $('gInput').value = g; $('bInput').value = b;
    $('hexInput').value = hex;
    $('outHex').textContent = hex;
    $('outRgb').textContent = 'rgb(' + r + ', ' + g + ', ' + b + ')';
    $('outHsl').textContent = 'hsl(' + hsl.h + ', ' + hsl.s + '%, ' + hsl.l + '%)';
    $('colorPreview').style.background = hex;
    if (message){ $('colorStatus').textContent = message; $('colorStatus').style.color = 'var(--v9-ok)'; }
  }
  function fromHex(action){
    const rgb = hexToRgb($('hexInput').value);
    if (!rgb){ $('colorStatus').textContent = 'HEX 格式不正确，请输入 #RGB 或 #RRGGBB。'; $('colorStatus').style.color = 'var(--v9-danger)'; return; }
    paint(rgb, '已按 HEX 转换。');
    if (action) credit();
  }
  function fromRgb(action){
    const r = parseInt($('rInput').value, 10), g = parseInt($('gInput').value, 10), b = parseInt($('bInput').value, 10);
    if (![r, g, b].every(Number.isFinite)){ $('colorStatus').textContent = 'RGB 需要三个 0–255 的整数。'; $('colorStatus').style.color = 'var(--v9-danger)'; return; }
    paint({ r, g, b }, '已按 RGB 转换。');
    if (action) credit();
  }
  function relativeLuminance(rgb){
    const channel = value => {
      const v = value / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
  }
  function contrastRatio(a, b){
    const l1 = relativeLuminance(a), l2 = relativeLuminance(b);
    const light = Math.max(l1, l2), dark = Math.min(l1, l2);
    return (light + 0.05) / (dark + 0.05);
  }
  function updateContrast(){
    const fg = hexToRgb($('contrastFg').value), bg = hexToRgb($('contrastBg').value);
    if (!fg || !bg){
      $('contrastRatio').textContent = '—';
      $('contrastNormal').textContent = '—';
      $('contrastLarge').textContent = '—';
      $('contrastStatus').textContent = '前景与背景都需要 #RGB 或 #RRGGBB。';
      $('contrastStatus').style.color = 'var(--v9-danger)';
      return;
    }
    const ratio = contrastRatio(fg, bg);
    const value = ratio.toFixed(2) + ' : 1';
    $('contrastRatio').textContent = value;
    $('contrastNormal').textContent = (ratio >= 4.5 ? 'AA 通过' : 'AA 未过') + ' / ' + (ratio >= 7 ? 'AAA 通过' : 'AAA 未过');
    $('contrastLarge').textContent = (ratio >= 3 ? 'AA 通过' : 'AA 未过') + ' / ' + (ratio >= 4.5 ? 'AAA 通过' : 'AAA 未过');
    $('contrastNormal').className = ratio >= 4.5 ? 'contrast-ok' : 'contrast-bad';
    $('contrastLarge').className = ratio >= 3 ? 'contrast-ok' : 'contrast-bad';
    $('contrastPreview').style.color = rgbToHex(fg.r, fg.g, fg.b);
    $('contrastPreview').style.background = rgbToHex(bg.r, bg.g, bg.b);
    $('contrastStatus').textContent = '已计算 ' + value + '；普通文字以 4.5:1、大号文字以 3:1 为 AA 门槛。';
    $('contrastStatus').style.color = 'var(--v9-muted)';
  }
  ['contrastFg', 'contrastBg'].forEach(id => $(id).addEventListener('input', updateContrast));
  $('contrastFg').addEventListener('change', updateContrast);
  $('contrastBg').addEventListener('change', updateContrast);
  $('hexInput').addEventListener('change', () => fromHex(false));
  $('hexInput').addEventListener('keydown', e => { if (e.key === 'Enter') fromHex(true); });
  ['rInput', 'gInput', 'bInput'].forEach(id => $(id).addEventListener('change', () => fromRgb(false)));
  $('colorConvert').addEventListener('click', async () => {
    fromHex(true);
    const hex = $('hexInput').value;
    const ok = window.Nexus ? await window.Nexus.copyText(hex) : false;
    window.Nexus && window.Nexus.toast(ok ? 'HEX 已复制：' + hex : '复制失败', ok ? 'ok' : 'error');
  });
  $('colorRandom').addEventListener('click', () => {
    const rgb = { r: Math.floor(Math.random() * 256), g: Math.floor(Math.random() * 256), b: Math.floor(Math.random() * 256) };
    paint(rgb, '已生成随机颜色。'); credit();
  });
  paint({ r: 0, g: 242, b: 254 }, '已载入默认颜色。');
  updateContrast();
});
