/* NEXUS V9 · tools/timezone.html 的内联脚本外置（便于收紧 CSP） */
document.addEventListener('DOMContentLoaded', function(){
  const $ = id => document.getElementById(id);
  const ZONES = [
    ['Asia/Shanghai','北京 / 上海'],['Asia/Hong_Kong','香港'],['Asia/Taipei','台北'],['Asia/Tokyo','东京'],['Asia/Seoul','首尔'],
    ['Asia/Singapore','新加坡'],['Asia/Bangkok','曼谷'],['Asia/Kolkata','加尔各答'],['Asia/Dubai','迪拜'],
    ['Europe/London','伦敦'],['Europe/Paris','巴黎'],['Europe/Berlin','柏林'],['Europe/Moscow','莫斯科'],
    ['America/New_York','纽约'],['America/Chicago','芝加哥'],['America/Los_Angeles','洛杉矶'],['America/Sao_Paulo','圣保罗'],
    ['Australia/Sydney','悉尼'],['Pacific/Auckland','奥克兰'],['UTC','UTC']
  ];
  const from = $('tzFrom'), to = $('tzTo'), input = $('tzInput'), out = $('tzOut'), status = $('tzStatus');
  ZONES.forEach(function(z){ [from,to].forEach(function(sel){ const o = document.createElement('option'); o.value = z[0]; o.textContent = z[0] + ' · ' + z[1]; sel.appendChild(o); }); });
  from.value = 'Asia/Shanghai'; to.value = 'America/New_York';
  const fmt = (date, zone) => new Intl.DateTimeFormat('zh-CN', { timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }).format(date);
  function offsetAt(zone, date){
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', second:'2-digit', hour12:false }).formatToParts(date);
    const p = {}; parts.forEach(x => { if (x.type !== 'literal') p[x.type] = x.value; });
    const asUTC = Date.UTC(Number(p.year), Number(p.month)-1, Number(p.day), Number(p.hour), Number(p.minute), Number(p.second));
    return asUTC - date.getTime();
  }
  function localToInstant(y, mo, d, h, mi, zone){
    const guess = new Date(Date.UTC(y, mo-1, d, h, mi, 0));
    let instant = new Date(guess.getTime() - offsetAt(zone, guess));
    instant = new Date(guess.getTime() - offsetAt(zone, instant));
    return instant;
  }
  function setNow(){
    const now = new Date();
    const pad = n => String(n).padStart(2,'0');
    input.value = now.getFullYear() + '-' + pad(now.getMonth()+1) + '-' + pad(now.getDate()) + 'T' + pad(now.getHours()) + ':' + pad(now.getMinutes());
  }
  function run(){
    if (!input.value){ status.textContent = '先选择要换算的时间。'; status.style.color = 'var(--v9-danger)'; return; }
    const p = input.value.split('T');
    const ymd = p[0].split('-').map(Number), hm = p[1].split(':').map(Number);
    const instant = localToInstant(ymd[0], ymd[1], ymd[2], hm[0], hm[1], from.value);
    if (isNaN(instant.getTime())){ status.textContent = '时间格式无法解析。'; status.style.color = 'var(--v9-danger)'; return; }
    const sourceLabel = from.value, targetLabel = to.value;
    out.value = '来源：' + fmt(instant, sourceLabel) + '  ' + sourceLabel + '\n目标：' + fmt(instant, targetLabel) + '  ' + targetLabel + '\nUTC ：' + fmt(instant, 'UTC') + '  UTC\n本机：' + instant.toLocaleString('zh-CN');
    status.textContent = '换算完成；时差按所选日期计算。';
    status.style.color = 'var(--v9-ok)';
    if (window.Nexus && !run._credited){ run._credited = true; window.Nexus.addExp(8, '使用时区工具'); }
  }
  $('tzRun').addEventListener('click', run);
  $('tzNow').addEventListener('click', function(){ setNow(); run(); });
  setNow(); run();
});
