/* NEXUS V9 · tools/cron.html 的本地 Cron 解析（不执行任务） */
document.addEventListener('DOMContentLoaded', function () {
  const $ = id => document.getElementById(id);
  const input = $('cronInput'), output = $('cronOutput'), status = $('cronStatus');
  let credited = false;

  const MONTHS = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
  const DAYS = { SUN: 0, MON: 1, TUE: 2, WED: 3, THU: 4, FRI: 5, SAT: 6 };
  const FIELDS = [
    { name: '分钟', min: 0, max: 59 },
    { name: '小时', min: 0, max: 23 },
    { name: '日', min: 1, max: 31 },
    { name: '月', min: 1, max: 12, names: MONTHS },
    { name: '周', min: 0, max: 7, dow: true, names: DAYS }
  ];

  function setStatus(text, bad) {
    status.textContent = text;
    status.classList.toggle('is-bad', Boolean(bad));
  }
  function credit() {
    if (!credited && window.Nexus) { credited = true; window.Nexus.addExp(8, '解析 Cron'); }
  }
  function tokenNumber(token, field) {
    const raw = String(token || '').trim().toUpperCase();
    if (Object.prototype.hasOwnProperty.call(field.names || {}, raw)) return field.names[raw];
    if (!/^\d+$/.test(raw)) return NaN;
    let n = Number(raw);
    if (field.dow) {
      if (n < 0 || n > 7) return NaN;
    }
    return n;
  }
  function parseField(text, field) {
    const raw = String(text || '').trim().toUpperCase();
    if (!raw) throw new Error(field.name + '字段为空');
    const values = new Set();
    raw.split(',').forEach(function (part) {
      const piece = part.trim();
      if (!piece) throw new Error(field.name + '字段有空项');
      let step = 1;
      let base = piece;
      const slash = piece.indexOf('/');
      if (slash !== -1) {
        base = piece.slice(0, slash);
        const stepText = piece.slice(slash + 1);
        if (!/^\d+$/.test(stepText) || Number(stepText) < 1) throw new Error(field.name + '步长无效');
        step = Number(stepText);
      }
      let start, end;
      if (base === '*') {
        start = field.min; end = field.max;
      } else if (base.indexOf('-') !== -1) {
        const pair = base.split('-');
        if (pair.length !== 2) throw new Error(field.name + '范围无效');
        start = tokenNumber(pair[0], field);
        end = tokenNumber(pair[1], field);
      } else {
        start = tokenNumber(base, field);
        end = start;
      }
      if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start < field.min || end > field.max) {
        throw new Error(field.name + '字段超出 ' + field.min + '–' + field.max);
      }
      for (let value = start; value <= end; value += step) values.add(field.dow && value === 7 ? 0 : value);
    });
    if (!values.size) throw new Error(field.name + '字段没有有效值');
    return values;
  }
  function parseCron(text) {
    const parts = String(text || '').trim().split(/\s+/);
    if (parts.length !== 5) throw new Error('需要恰好 5 段：分 时 日 月 周');
    return parts.map((part, i) => parseField(part, FIELDS[i]));
  }
  function matches(date, sets) {
    return sets[0].has(date.getMinutes()) &&
      sets[1].has(date.getHours()) &&
      sets[2].has(date.getDate()) &&
      sets[3].has(date.getMonth() + 1) &&
      sets[4].has(date.getDay());
  }
  function nextRuns(sets, count) {
    const runs = [];
    const cursor = new Date();
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);
    const limit = 366 * 24 * 60;
    for (let i = 0; i < limit && runs.length < count; i++) {
      if (matches(cursor, sets)) runs.push(new Date(cursor));
      cursor.setMinutes(cursor.getMinutes() + 1);
    }
    return runs;
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function stamp(d) {
    const weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' ' + weeks[d.getDay()];
  }
  function run() {
    const raw = input.value.trim();
    if (!raw) {
      output.innerHTML = '<p class="mini-note">先输入一个 Cron 表达式。</p>';
      setStatus('表达式为空。', true);
      return;
    }
    let sets;
    try { sets = parseCron(raw); }
    catch (e) {
      output.innerHTML = '<p class="mini-note">解析失败，修好表达式再试。</p>';
      setStatus(e.message, true);
      return;
    }
    const runs = nextRuns(sets, 5);
    if (!runs.length) {
      output.innerHTML = '<p class="mini-note">未来一年内没有匹配的时间。</p>';
      setStatus('没有匹配时间；请检查日、月、周是否互相冲突。', true);
      return;
    }
    output.innerHTML = '<p class="mini-note">按本机时区计算，接下来 5 次：</p><ol class="cron-list">' +
      runs.map(function (d) { return '<li><code>' + stamp(d) + '</code></li>'; }).join('') +
      '</ol>';
    setStatus('已解析；只计算时间，不执行任何命令。');
    credit();
  }

  $('cronRun').addEventListener('click', run);
  $('cronCopy').addEventListener('click', async function () {
    const text = output.textContent.trim();
    if (!text || text.indexOf('解析结果会出现在这里') !== -1) {
      window.Nexus && window.Nexus.toast('先解析一次再复制。', 'error');
      return;
    }
    const ok = window.Nexus ? await window.Nexus.copyText(text) : false;
    window.Nexus && window.Nexus.toast(ok ? 'Cron 解析结果已复制' : '复制失败，请手动选择结果', ok ? 'ok' : 'error');
  });
  $('cronSample').addEventListener('click', function () {
    input.value = '0 9 * * 1-5';
    input.focus();
    run();
  });
  $('cronClear').addEventListener('click', function () {
    input.value = '';
    output.innerHTML = '<p class="mini-note">解析结果会出现在这里。</p>';
    setStatus('已清空。');
    input.focus();
  });
  input.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); }
    if (e.key === 'Enter') { e.preventDefault(); run(); }
  });

  run();
});
