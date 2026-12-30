/* NEXUS V9 · tools/csv.html 的本地 CSV / JSON 转换 */
document.addEventListener('DOMContentLoaded', function () {
  const $ = id => document.getElementById(id);
  const input = $('csvInput'), output = $('csvOutput'), status = $('csvStatus');
  const delimiter = $('csvDelimiter'), header = $('csvHeader'), stats = $('csvStats');
  let credited = false;

  function credit() {
    if (!credited && window.Nexus) { credited = true; window.Nexus.addExp(8, '转换 CSV / JSON'); }
  }
  function setStatus(text) {
    status.textContent = text;
  }
  function setStats(text) {
    stats.textContent = text;
  }

  function detectDelimiter(text) {
    const source = String(text || '').replace(/^\uFEFF/, '');
    const first = source.split(/\r?\n/).find(line => line.trim()) || '';
    const counts = { ',': 0, '\t': 0, ';': 0 };
    let quoted = false;
    for (let i = 0; i < first.length; i++) {
      const ch = first[i];
      if (ch === '"') { quoted = !quoted; continue; }
      if (!quoted && Object.prototype.hasOwnProperty.call(counts, ch)) counts[ch]++;
    }
    let best = ',', score = 0;
    Object.keys(counts).forEach(function (key) {
      if (counts[key] > score) { best = key; score = counts[key]; }
    });
    return best;
  }

  function selectedDelimiter() {
    return delimiter.value === 'auto' ? detectDelimiter(input.value) : delimiter.value;
  }

  function delimiterName(delim) {
    return delim === '\t' ? 'Tab' : delim === ';' ? '分号' : '逗号';
  }

  function parseCsv(text, delim) {
    const src = String(text || '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [], field = '', quoted = false;
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (quoted) {
        if (ch === '"') {
          if (src[i + 1] === '"') { field += '"'; i++; }
          else quoted = false;
        } else field += ch;
        continue;
      }
      if (ch === '"' && field === '') { quoted = true; continue; }
      if (ch === delim) { row.push(field); field = ''; continue; }
      if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && src[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some(cell => cell !== '')) rows.push(row);
        row = [];
        continue;
      }
      field += ch;
    }
    row.push(field);
    if (row.some(cell => cell !== '')) rows.push(row);
    return rows;
  }

  function uniqueHeaders(raw) {
    const used = Object.create(null);
    return raw.map(function (name, i) {
      let base = String(name || '').trim() || 'col' + (i + 1);
      let key = base, n = 2;
      while (used[key]) { key = base + '_' + n; n++; }
      used[key] = true;
      return key;
    });
  }

  function toJson() {
    const raw = input.value.trim();
    if (!raw) { setStatus('先粘贴一段 CSV。'); return; }
    const delim = selectedDelimiter();
    const rows = parseCsv(raw, delim);
    if (!rows.length) { setStatus('没有解析到有效的 CSV 行。'); return; }
    const useHeader = !!header.checked;
    const headers = useHeader ? uniqueHeaders(rows[0]) : rows[0].map((_, i) => 'col' + (i + 1));
    const body = useHeader ? rows.slice(1) : rows;
    const list = body.map(function (cells) {
      const item = {};
      headers.forEach(function (key, i) { item[key] = cells[i] == null ? '' : cells[i]; });
      return item;
    });
    output.value = JSON.stringify(list, null, 2);
    setStats(rows.length + ' 行 · ' + headers.length + ' 列');
    setStatus('已转换为 ' + list.length + ' 条 JSON 对象；分隔符为 ' + delimiterName(delim) + (delimiter.value === 'auto' ? '（自动识别）' : '') + '。');
    credit();
  }

  function csvCell(value) {
    if (value == null) return '';
    if (typeof value === 'object') value = JSON.stringify(value);
    const text = String(value);
    return /[",\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  }

  function fromJson() {
    const raw = input.value.trim();
    if (!raw) { setStatus('先粘贴一段 JSON。'); return; }
    let data;
    try { data = JSON.parse(raw); }
    catch (e) { setStatus('JSON 解析失败：' + e.message); return; }
    let list = Array.isArray(data) ? data : [data];
    if (!list.length) { setStatus('JSON 数组是空的，没有可转换的行。'); return; }
    if (list.some(item => item === null || typeof item !== 'object' || Array.isArray(item))) {
      list = list.map(item => ({ value: item }));
    }
    const keys = [];
    list.forEach(function (item) {
      Object.keys(item).forEach(function (key) { if (keys.indexOf(key) === -1) keys.push(key); });
    });
    const delim = selectedDelimiter();
    const lines = [keys.map(csvCell).join(delim)];
    list.forEach(function (item) {
      lines.push(keys.map(function (key) { return csvCell(item[key]); }).join(delim));
    });
    output.value = lines.join('\n');
    setStats(lines.length - 1 + ' 行 · ' + keys.length + ' 列');
    setStatus('已转换为 CSV；分隔符为 ' + delimiterName(delim) + (delimiter.value === 'auto' ? '（自动识别）' : '') + '。');
    credit();
  }

  const SAMPLE = 'name,role,note\nNEXUS,local-first,"离线、可安装"\n"带,逗号",demo,"他说 ""好"""\n';

  $('csvToJson').addEventListener('click', toJson);
  $('csvFromJson').addEventListener('click', fromJson);
  $('csvSwap').addEventListener('click', function () {
    if (!output.value) { setStatus('输出还是空的，先转换一次再交换。'); return; }
    input.value = output.value;
    output.value = '';
    setStats('已把输出放回输入');
    setStatus('已交换，选择新的转换方向继续。');
    input.focus();
  });
  $('csvCopy').addEventListener('click', async function () {
    if (!output.value) { setStatus('输出还是空的，先转换一次再复制。'); return; }
    const ok = window.Nexus ? await window.Nexus.copyText(output.value) : false;
    window.Nexus && window.Nexus.toast(ok ? '输出已复制' : '复制失败，请手动选择输出', ok ? 'ok' : 'error');
  });
  $('csvSample').addEventListener('click', function () {
    input.value = SAMPLE;
    output.value = '';
    setStats('示例：3 行 · 3 列');
    setStatus('已填入示例，点击「CSV → JSON」试试。');
    input.focus();
  });
  $('csvClear').addEventListener('click', function () {
    input.value = '';
    output.value = '';
    setStats('等待输入');
    setStatus('已清空。');
    input.focus();
  });

  input.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); toJson(); }
  });

  input.value = SAMPLE;
  setStats('示例：3 行 · 3 列');
  setStatus('已填入示例，点击「CSV → JSON」试试。');
});
