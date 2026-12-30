/* NEXUS LAB · all computation stays in this browser */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };
  var toast = function (msg, type) {
    if (window.Nexus && window.Nexus.toast) window.Nexus.toast(msg, type || 'ok');
  };
  var read = function (key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  };
  var write = function (key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var dayKey = function (d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  var addDays = function (n) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + n);
    return dayKey(d);
  };
  var bytes = function (n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1024 / 1024).toFixed(2) + ' MB';
  };
  var number = function (n, digits) { return Number(n).toFixed(digits == null ? 1 : digits); };

  /* ---------- tabs ---------- */
  function initTabs() {
    var tabs = document.querySelectorAll('.lab-tab');
    var panels = document.querySelectorAll('.lab-panel');
    Array.prototype.forEach.call(tabs, function (tab) {
      tab.addEventListener('click', function () {
        var key = tab.getAttribute('data-lab');
        Array.prototype.forEach.call(tabs, function (x) {
          x.classList.toggle('is-on', x === tab);
          x.setAttribute('aria-selected', x === tab ? 'true' : 'false');
        });
        Array.prototype.forEach.call(panels, function (p) {
          p.classList.toggle('is-on', p.id === 'panel-' + key);
        });
        var first = $('panel-' + key);
        if (first && first.querySelector) {
          var input = first.querySelector('textarea, input[type="text"], input[type="number"]');
          if (input) setTimeout(function () { try { input.focus({ preventScroll: true }); } catch (e) {} }, 30);
        }
      });
    });
  }

  /* ---------- text segmentation (dictionary longest match) ---------- */
  var BASE_DICT = ('本地 优先 浏览器 计算 数据 文件 工具 网站 页面 搜索 项目 内容 用户 系统 工作 任务 记录 分析 文本 指纹 ' +
    '中文 分词 记忆 宫殿 复习 间隔 难度 题目 学生 老师 家长 数学 医学 解剖 神经 骨骼 血管 药物 方剂 伤寒论 ' +
    '今天 明天 昨天 时间 小时 分钟 每日 日报 账本 收入 支出 分类 地铁 公交 食堂 午饭 晚饭 咖啡 奶茶 超市 ' +
    '压缩 解压 摘要 版本 备份 隐私 安全 自动化 规则 模板 结果 输入 输出 页面 设计 开发 测试 性能 体验 ' +
    '一个 一段 一条 一次 这个 那个 我们 你们 他们 自己 可以 不能 需要 已经 正在 还是 就是 因为 所以 ' +
    'NEXUS 文风 语气 句长 标点 词汇 重复 相似 对照 随机 生成 图片 视频 音频 文件 文件夹 目录').split(/\s+/);
  var STOP = ('的 了 和 是 在 我 有 就 不 人 都 一 一个 上 也 很 到 说 要 去 你 会 着 没有 看 好 这 那 与 及 或 被 把 让 从 对 为 以 而 他 她 它 们 个 中 下 还 又 但 并 如果 因为 所以 已经 可以 不能 需要 正在 就是 这个 那个 我们 你们 他们 自己 一个 一段 一条 一次').split(/\s+/).reduce(function (o, x) { o[x] = 1; return o; }, {});

  function dictSet(extra) {
    var set = new Set(BASE_DICT);
    String(extra || '').split(/[,，、\s]+/).forEach(function (w) {
      w = w.trim();
      if (w.length > 1) set.add(w);
    });
    return set;
  }
  function segmentText(text, extra) {
    var dict = dictSet(extra);
    var maxLen = 2;
    dict.forEach(function (w) { if (w.length > maxLen) maxLen = Math.min(12, w.length); });
    var src = String(text || '');
    var tokens = [];
    var i = 0;
    while (i < src.length) {
      var ch = src.charAt(i);
      if (/\s/.test(ch)) { i += 1; continue; }
      if (/[A-Za-z0-9]/.test(ch)) {
        var latin = src.slice(i).match(/^[A-Za-z0-9][A-Za-z0-9._'+-]*/);
        if (latin) { tokens.push(latin[0]); i += latin[0].length; continue; }
      }
      if (/[\u4e00-\u9fa5]/.test(ch)) {
        var found = '';
        var limit = Math.min(maxLen, src.length - i);
        for (var len = limit; len >= 2; len -= 1) {
          var part = src.substr(i, len);
          if (dict.has(part)) { found = part; break; }
        }
        if (found) { tokens.push(found); i += found.length; }
        else { tokens.push(ch); i += 1; }
        continue;
      }
      i += 1;
    }
    return tokens;
  }
  function topWords(tokens, limit) {
    var counts = Object.create(null);
    tokens.forEach(function (t) {
      var k = t.toLowerCase();
      if (k.length < 2 || STOP[k] || /^[0-9]+$/.test(k)) return;
      counts[k] = (counts[k] || 0) + 1;
    });
    return Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); })
      .slice(0, limit || 12).map(function (k) { return { word: k, count: counts[k] }; });
  }

  /* ---------- 01 fingerprint ---------- */
  function fingerprintOf(text) {
    var clean = String(text || '').trim();
    var compact = clean.replace(/\s+/g, '');
    var chars = Array.from(compact).length;
    var sentences = clean.split(/[。！？!?；;\n]+/).filter(function (s) { return s.trim().length > 0; });
    var paragraphs = clean.split(/\n\s*\n/).filter(function (s) { return s.trim().length > 0; });
    var punctuation = (clean.match(/[，。！？；：、,.!?;:"“”‘’（）()《》〈〉—…\-]/g) || []).length;
    var han = (clean.match(/[\u4e00-\u9fa5]/g) || []).length;
    var tokens = segmentText(clean, '');
    var unique = new Set(tokens.map(function (t) { return t.toLowerCase(); })).size;
    var avgSentence = sentences.length ? chars / sentences.length : 0;
    var punctDensity = chars ? punctuation / chars * 100 : 0;
    var ttr = tokens.length ? unique / tokens.length : 0;
    var hash = 2166136261;
    for (var i = 0; i < compact.length; i += 1) {
      hash ^= compact.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return {
      chars: chars, charsRaw: clean.length, sentences: sentences.length, paragraphs: paragraphs.length,
      punctuation: punctuation, han: han, tokens: tokens.length, unique: unique,
      avgSentence: avgSentence, punctDensity: punctDensity, ttr: ttr,
      id: ('00000000' + (hash >>> 0).toString(16)).slice(-8),
      top: topWords(tokens, 12), terms: tokens
    };
  }
  function stat(label, value) {
    return '<div class="lab-stat"><b>' + esc(value) + '</b><span>' + esc(label) + '</span></div>';
  }
  function fpRender(a, b) {
    var out = [
      stat('字符（含空格）', a.charsRaw),
      stat('句数', a.sentences),
      stat('平均句长', number(a.avgSentence, 1) + ' 字'),
      stat('标点密度', number(a.punctDensity, 1) + '%'),
      stat('词汇多样性', number(a.ttr * 100, 1) + '%'),
      stat('指纹 ID', a.id)
    ];
    if (b) {
      var setA = new Set(a.terms.map(function (t) { return t.toLowerCase(); }));
      var setB = new Set(b.terms.map(function (t) { return t.toLowerCase(); }));
      var inter = 0; setA.forEach(function (t) { if (setB.has(t)) inter += 1; });
      var union = new Set([].concat(a.terms, b.terms).map(function (t) { return t.toLowerCase(); })).size || 1;
      var jac = inter / union * 100;
      var lenRatio = Math.min(a.chars, b.chars) / Math.max(a.chars, b.chars, 1) * 100;
      out.push(stat('两段词汇重合', number(jac, 1) + '%'));
      out.push(stat('长度接近度', number(lenRatio, 1) + '%'));
    }
    $('fpStats').innerHTML = out.join('');
    $('fpWords').innerHTML = a.top.map(function (x) {
      return '<span class="lab-word">' + esc(x.word) + '<small>' + x.count + '</small></span>';
    }).join('') || '<span class="lab-word">没有可统计的高频词</span>';
  }
  function fpAnalyzeOne() {
    var text = $('fpText').value;
    if (!text.trim()) { toast('先粘贴一段文字', 'error'); return; }
    var a = fingerprintOf(text);
    fpRender(a);
    var speed = a.avgSentence < 18 ? '短句为主，节奏偏快' : a.avgSentence > 34 ? '长句为主，信息密度高' : '句长居中，叙述稳';
    var punct = a.punctDensity > 8 ? '标点很密，停顿多' : a.punctDensity < 3 ? '标点很省，语流长' : '标点适中';
    $('fpVerdict').textContent = speed + '；' + punct + '；词汇多样性 ' + number(a.ttr * 100, 1) + '%。\n指纹 ID：' + a.id;
  }
  function fpCompare() {
    var aText = $('fpText').value;
    var bText = $('fpCompare').value;
    if (!aText.trim() || !bText.trim()) { toast('两段都填上才能对比', 'error'); return; }
    var a = fingerprintOf(aText);
    var b = fingerprintOf(bText);
    fpRender(a, b);
    $('fpVerdict').textContent = 'A：' + a.sentences + ' 句 / ' + a.chars + ' 字 / ID ' + a.id + '\nB：' + b.sentences + ' 句 / ' + b.chars + ' 字 / ID ' + b.id + '\n两段是同一文本：' + (a.id === b.id ? '是' : '否') + '。';
  }
  function initFingerprint() {
    $('fpRun').addEventListener('click', fpAnalyzeOne);
    $('fpCompareRun').addEventListener('click', fpCompare);
    $('fpClear').addEventListener('click', function () {
      $('fpText').value = ''; $('fpCompare').value = '';
      $('fpStats').innerHTML = ''; $('fpWords').innerHTML = '';
      $('fpVerdict').textContent = '还没有分析。先粘贴一段文字。';
    });
  }

  /* ---------- 02 segmentation ---------- */
  function segRun() {
    var text = $('segText').value;
    if (!text.trim()) { toast('先输入要分词的文本', 'error'); return; }
    var tokens = segmentText(text, $('segDict').value);
    var unique = new Set(tokens.map(function (t) { return t.toLowerCase(); })).size;
    var longest = tokens.reduce(function (a, b) { return b.length > a.length ? b : a; }, '');
    $('segResult').innerHTML = tokens.length
      ? tokens.map(function (t) {
        return '<span class="lab-word">' + esc(t) + '<small>' + t.length + '</small></span>';
      }).join('')
      : '<span class="lab-word">没有切出内容</span>';
    $('segStats').innerHTML = [
      stat('词数', tokens.length),
      stat('不同词', unique),
      stat('平均词长', number(tokens.reduce(function (n, t) { return n + t.length; }, 0) / (tokens.length || 1), 1)),
      stat('最长词', longest || '—')
    ].join('');
  }
  function initSegment() {
    $('segRun').addEventListener('click', segRun);
    $('segClear').addEventListener('click', function () {
      $('segText').value = ''; $('segDict').value = '';
      $('segResult').textContent = '分词结果会显示在这里。';
      $('segStats').innerHTML = '';
    });
    $('segText').addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); segRun(); }
    });
  }

  /* ---------- 03 memory palace ---------- */
  var MEM_KEY = 'nexus.lab.memory.v1';
  var MEM_INTERVALS = [1, 3, 7, 15, 30];
  function memLoad() {
    var list = read(MEM_KEY, []);
    return Array.isArray(list) ? list : [];
  }
  function memSave(list) { write(MEM_KEY, list); }
  function memDue(card) { return String(card.due || '') <= dayKey(); }
  function memRender() {
    var list = memLoad();
    var due = list.filter(memDue);
    var mastered = list.filter(function (c) { return (c.interval || 0) >= 30; });
    $('memBadge').textContent = 'DUE / ' + due.length;
    if (!list.length) {
      $('memList').innerHTML = '<div class="lab-empty">还没有卡片。左边添加房间、提示和答案。</div>';
    } else {
      var sorted = list.slice().sort(function (a, b) {
        return (memDue(a) === memDue(b)) ? String(a.due).localeCompare(String(b.due)) : (memDue(a) ? -1 : 1);
      }).slice(0, 30);
      $('memList').innerHTML = sorted.map(function (c) {
        return '<div class="lab-row" data-mem="' + esc(c.id) + '">' +
          '<div class="lab-row-main"><b>' + esc(c.room || '未命名房间') + ' · ' + esc(c.front) + '</b>' +
          '<small>答：' + esc(c.back) + ' · 下次 ' + esc(c.due || '今天') + ' · 间隔 ' + (c.interval || 0) + ' 天</small></div>' +
          '<div class="mini-actions"><button class="btn sm" data-mem-good="' + esc(c.id) + '" type="button">记住了</button>' +
          '<button class="btn ghost sm" data-mem-bad="' + esc(c.id) + '" type="button">忘了</button>' +
          '<button class="btn ghost sm" data-mem-del="' + esc(c.id) + '" type="button">删除</button></div></div>';
      }).join('');
    }
    var stats = [
      stat('总卡片', list.length),
      stat('今日到期', due.length),
      stat('已熟（30 天）', mastered.length)
    ];
    // stats under list if present
    var existing = $('memStats');
    if (!existing) {
      existing = document.createElement('div');
      existing.className = 'lab-stats'; existing.id = 'memStats';
      $('memList').parentNode.insertBefore(existing, $('memList').nextSibling);
    }
    existing.innerHTML = stats.join('');
  }
  function memAdd() {
    var room = $('memRoom').value.trim();
    var front = $('memFront').value.trim();
    var back = $('memBack').value.trim();
    if (!front || !back) { toast('提示和答案都要填', 'error'); return; }
    var list = memLoad();
    list.push({ id: String(Date.now()) + Math.random().toString(16).slice(2, 6), room: room || '默认房间', front: front, back: back, due: dayKey(), interval: 0, reps: 0 });
    memSave(list);
    $('memFront').value = ''; $('memBack').value = '';
    memRender();
    toast('已放进宫殿');
  }
  function memHandle(e) {
    var good = e.target.getAttribute('data-mem-good');
    var bad = e.target.getAttribute('data-mem-bad');
    var del = e.target.getAttribute('data-mem-del');
    if (!good && !bad && !del) return;
    var list = memLoad();
    var id = good || bad || del;
    var idx = list.findIndex(function (c) { return String(c.id) === String(id); });
    if (idx < 0) return;
    if (del) {
      list.splice(idx, 1);
    } else if (good) {
      var c = list[idx];
      var cur = MEM_INTERVALS.indexOf(c.interval || 0);
      var next = MEM_INTERVALS[Math.min(MEM_INTERVALS.length - 1, Math.max(0, cur + 1))];
      c.interval = next; c.reps = (c.reps || 0) + 1; c.due = addDays(next);
    } else {
      list[idx].interval = 1; list[idx].reps = 0; list[idx].due = dayKey();
    }
    memSave(list);
    memRender();
  }
  function initMemory() {
    $('memAdd').addEventListener('click', memAdd);
    $('memList').addEventListener('click', memHandle);
    $('memClearDone').addEventListener('click', function () {
      var list = memLoad().filter(function (c) { return (c.interval || 0) < 30; });
      memSave(list); memRender(); toast('已清理 30 天以上的卡片');
    });
    memRender();
  }

  /* ---------- 04 file dedupe ---------- */
  function hex(buffer) {
    return Array.prototype.map.call(new Uint8Array(buffer), function (b) { return ('00' + b.toString(16)).slice(-2); }).join('');
  }
  async function dedupeRun() {
    var files = Array.prototype.slice.call($('dedupeFiles').files || []);
    if (!files.length) { toast('先选择文件', 'error'); return; }
    var out = $('dedupeOut');
    var stats = $('dedupeStats');
    stats.innerHTML = '';
    out.textContent = '正在读取 0 / ' + files.length + ' 个文件…';
    var map = [];
    var totalBytes = 0;
    for (var i = 0; i < files.length; i += 1) {
      var f = files[i];
      totalBytes += f.size;
      try {
        var buf = await f.arrayBuffer();
        var digest = await crypto.subtle.digest('SHA-256', buf);
        map.push({ name: f.name, size: f.size, hash: hex(digest), lastModified: f.lastModified });
      } catch (e) {
        map.push({ name: f.name, size: f.size, hash: 'ERROR', lastModified: f.lastModified });
      }
      out.textContent = '已读取 ' + (i + 1) + ' / ' + files.length + ' 个文件…';
      await new Promise(function (r) { setTimeout(r, 0); });
    }
    var groups = Object.create(null);
    map.forEach(function (f) { (groups[f.hash] = groups[f.hash] || []).push(f); });
    var dupGroups = Object.keys(groups).filter(function (h) { return h !== 'ERROR' && groups[h].length > 1; });
    var dupCount = 0; var waste = 0;
    dupGroups.forEach(function (h) { dupCount += groups[h].length - 1; waste += groups[h][0].size * (groups[h].length - 1); });
    stats.innerHTML = [
      stat('文件数', files.length),
      stat('总大小', bytes(totalBytes)),
      stat('重复组', dupGroups.length),
      stat('可省空间', bytes(waste))
    ].join('');
    if (!dupGroups.length) {
      out.innerHTML = '<div class="lab-empty">没有发现内容完全相同的文件。' + (map.some(function (f) { return f.hash === 'ERROR'; }) ? '<br>有文件读取失败，已跳过。' : '') + '</div>';
      return;
    }
    out.innerHTML = dupGroups.map(function (h) {
      var list = groups[h];
      return '<div class="lab-row"><div class="lab-row-main"><b>重复组 · ' + list.length + ' 个 · ' + bytes(list[0].size) + '</b>' +
        '<small>SHA-256 ' + esc(h.slice(0, 24)) + '…<br>' + list.map(function (f) { return esc(f.name); }).join('<br>') + '</small></div></div>';
    }).join('') + '<p class="lab-note">只列组，不自动删除；保留任意一个，其余由你手动处理。</p>';
  }
  function initDedupe() {
    $('dedupeRun').addEventListener('click', function () { dedupeRun().catch(function (e) { toast('读取失败：' + e.message, 'error'); }); });
    $('dedupeClear').addEventListener('click', function () {
      $('dedupeFiles').value = '';
      $('dedupeStats').innerHTML = '';
      $('dedupeOut').textContent = '只读文件名与内容摘要；文件不会离开本机。';
    });
  }

  /* ---------- 05 ledger ---------- */
  var LEDGER_RULES = [
    { cat: '餐饮', re: /(食堂|外卖|餐|饭|面|粉|奶茶|咖啡|水果|超市食|零食)/ },
    { cat: '交通', re: /(地铁|公交|打车|滴滴|出租|高铁|火车|机票|加油|停车|单车)/ },
    { cat: '学习', re: /(书|课程|打印|文具|资料|考试|报名|学费|家教)/ },
    { cat: '医疗', re: /(医院|挂号|药|诊所|体检|牙|眼镜)/ },
    { cat: '居住', re: /(房租|水费|电费|物业|燃气|宽带|话费)/ },
    { cat: '购物', re: /(淘宝|京东|拼多多|商城|衣服|鞋|数码|日用品)/ },
    { cat: '收入', re: /(工资|收入|奖金|退款|红包|转账收)/ }
  ];
  function ledgerCat(desc, amount) {
    if (amount > 0) return '收入';
    var hit = LEDGER_RULES.find(function (r) { return r.re.test(desc); });
    return hit ? hit.cat : '其他';
  }
  function ledgerParse(line) {
    var parts = line.split(/\t|,|，/).map(function (s) { return s.trim(); });
    if (parts.length < 2) return null;
    var amountRaw = parts[parts.length - 1].replace(/[¥￥$,\s]/g, '');
    var amount = parseFloat(amountRaw);
    if (!isFinite(amount)) return null;
    var date = /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(parts[0]) ? parts[0] : '';
    var desc = date ? parts.slice(1, -1).join(' ') : parts.slice(0, -1).join(' ');
    return { date: date || '未标日期', desc: desc || '未命名', amount: amount };
  }
  function ledgerRun() {
    var raw = $('ledgerInput').value.trim();
    if (!raw) { toast('先粘贴账目', 'error'); return; }
    var rows = raw.split(/\n+/).map(ledgerParse).filter(Boolean);
    if (!rows.length) { toast('没有识别到“日期, 描述, 金额”行', 'error'); return; }
    rows.forEach(function (r) { r.cat = ledgerCat(r.desc, r.amount); });
    var income = rows.filter(function (r) { return r.amount > 0; }).reduce(function (n, r) { return n + r.amount; }, 0);
    var expense = rows.filter(function (r) { return r.amount < 0; }).reduce(function (n, r) { return n + r.amount; }, 0);
    var net = income + expense;
    $('ledgerStats').innerHTML = [
      stat('条目', rows.length),
      stat('收入', '¥' + number(income, 2)),
      stat('支出', '¥' + number(Math.abs(expense), 2)),
      stat('净额', '¥' + number(net, 2))
    ].join('');
    var table = $('ledgerTable');
    table.innerHTML = '<thead><tr><th>日期</th><th>描述</th><th>分类</th><th>金额</th></tr></thead><tbody>' +
      rows.map(function (r) {
        return '<tr><td>' + esc(r.date) + '</td><td>' + esc(r.desc) + '</td><td>' + esc(r.cat) + '</td><td>' + (r.amount > 0 ? '+' : '') + number(r.amount, 2) + '</td></tr>';
      }).join('') + '</tbody>';
    $('ledgerTableWrap').hidden = false;
  }
  function initLedger() {
    $('ledgerRun').addEventListener('click', ledgerRun);
    $('ledgerClear').addEventListener('click', function () {
      $('ledgerInput').value = '';
      $('ledgerStats').innerHTML = '';
      $('ledgerTableWrap').hidden = true;
      $('ledgerTable').innerHTML = '';
    });
  }

  /* ---------- 06 time diary ---------- */
  var DIARY_KEY = 'nexus.lab.diary.v1';
  var DIARY_ACTIVE = 'nexus.lab.diary.active.v1';
  function diaryEntries() { var x = read(DIARY_KEY, []); return Array.isArray(x) ? x : []; }
  function diaryActive() { var x = read(DIARY_ACTIVE, null); return x && x.start ? x : null; }
  function diaryRender() {
    var entries = diaryEntries();
    var active = diaryActive();
    var today = entries.filter(function (e) { return dayKey(new Date(e.start)) === dayKey(); });
    var total = today.reduce(function (n, e) { return n + Math.max(0, (e.end - e.start) / 60000); }, 0);
    if (active) total += Math.max(0, (Date.now() - active.start) / 60000);
    $('diaryStats').innerHTML = [
      stat('今天记录', today.length + (active ? ' + 1 进行中' : '')),
      stat('今天累计', number(total, 0) + ' 分钟'),
      stat('全部条目', entries.length)
    ].join('');
    if (!today.length && !active) {
      $('diaryList').innerHTML = '<div class="lab-empty">今天还没有记录。输入任务名，点“开始”。</div>';
    } else {
      var rows = today.slice().sort(function (a, b) { return b.start - a.start; }).map(function (e) {
        var start = new Date(e.start);
        var end = new Date(e.end);
        var mins = Math.max(0, Math.round((e.end - e.start) / 60000));
        return '<div class="lab-row"><div class="lab-row-main"><b>' + esc(e.title) + '</b><small>' +
          pad(start.getHours()) + ':' + pad(start.getMinutes()) + ' → ' + pad(end.getHours()) + ':' + pad(end.getMinutes()) +
          ' · ' + mins + ' 分钟</small></div></div>';
      });
      if (active) {
        var a = new Date(active.start);
        rows.unshift('<div class="lab-row"><div class="lab-row-main"><b>' + esc(active.title) + ' · 进行中</b><small>开始 ' + pad(a.getHours()) + ':' + pad(a.getMinutes()) + '</small></div></div>');
      }
      $('diaryList').innerHTML = rows.join('');
    }
  }
  function diaryStart() {
    var title = $('diaryTitle').value.trim();
    if (!title) { toast('先写正在做什么', 'error'); return; }
    if (diaryActive()) { toast('已经有一段在进行，先结束它', 'error'); return; }
    write(DIARY_ACTIVE, { title: title, start: Date.now() });
    $('diaryTitle').value = '';
    diaryRender();
    toast('开始计时');
  }
  function diaryStop() {
    var active = diaryActive();
    if (!active) { toast('当前没有进行中的记录', 'error'); return; }
    var entries = diaryEntries();
    entries.push({ title: active.title, start: active.start, end: Date.now() });
    write(DIARY_KEY, entries);
    try { localStorage.removeItem(DIARY_ACTIVE); } catch (e) {}
    diaryRender();
    toast('已记录');
  }
  function diaryExport() {
    var entries = diaryEntries();
    if (!entries.length) { toast('没有可导出的记录', 'error'); return; }
    var blob = new Blob([JSON.stringify({ version: 1, exported: new Date().toISOString(), entries: entries }, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nexus-diary-' + dayKey() + '.json';
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function initDiary() {
    $('diaryStart').addEventListener('click', diaryStart);
    $('diaryStop').addEventListener('click', diaryStop);
    $('diaryExport').addEventListener('click', diaryExport);
    setInterval(function () { if (diaryActive()) diaryRender(); }, 30000);
    diaryRender();
  }

  /* ---------- 07 compression ---------- */
  function b64encode(bytesArr) {
    var s = '';
    for (var i = 0; i < bytesArr.length; i += 8192) {
      s += String.fromCharCode.apply(null, bytesArr.subarray(i, i + 8192));
    }
    return btoa(s);
  }
  function b64decode(str) {
    var bin = atob(String(str).replace(/\s+/g, ''));
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function compressRun() {
    if (!window.CompressionStream) { toast('当前浏览器不支持 CompressionStream', 'error'); return; }
    var text = $('compressText').value;
    if (!text) { toast('先输入文本', 'error'); return; }
    var raw = new TextEncoder().encode(text);
    var gz = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    var b64 = b64encode(new Uint8Array(gz));
    $('compressOut').textContent = b64;
    $('compressBadge').textContent = 'GZIP / ' + bytes(gz.byteLength);
    $('compressBar').style.width = Math.min(100, (gz.byteLength / raw.byteLength) * 100) + '%';
    $('compressOut').setAttribute('data-original', String(raw.byteLength));
    $('compressOut').setAttribute('data-compressed', String(gz.byteLength));
    toast('已压缩，压缩率 ' + number((1 - gz.byteLength / raw.byteLength) * 100, 1) + '%');
  }
  async function compressDecode() {
    if (!window.DecompressionStream) { toast('当前浏览器不支持 DecompressionStream', 'error'); return; }
    var b64 = $('compressText').value.trim();
    if (!b64) { toast('把 Base64 压缩结果粘到左侧输入框再解压', 'error'); return; }
    try {
      var bytesArr = b64decode(b64);
      var txt = await new Response(new Blob([bytesArr]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
      $('compressOut').textContent = txt;
      $('compressBadge').textContent = 'DECOMPRESSED / ' + bytes(bytesArr.byteLength);
      $('compressBar').style.width = '0%';
      toast('已解压');
    } catch (e) { toast('不是有效的 gzip Base64 数据', 'error'); }
  }
  function initCompress() {
    $('compressRun').addEventListener('click', function () { compressRun().catch(function (e) { toast('压缩失败：' + e.message, 'error'); }); });
    $('compressDecode').addEventListener('click', function () { compressDecode().catch(function (e) { toast('解压失败：' + e.message, 'error'); }); });
    $('compressClear').addEventListener('click', function () {
      $('compressText').value = '';
      $('compressOut').textContent = '压缩结果会显示在这里。';
      $('compressBadge').textContent = 'READY';
      $('compressBar').style.width = '0%';
    });
  }

  /* ---------- 08 difficulty ---------- */
  function diffRun() {
    var total = parseInt($('diffTotal').value, 10);
    var correct = parseInt($('diffCorrect').value, 10);
    if (!(total > 0) || !(correct >= 0) || correct > total) { toast('人数要满足：总人数 > 0，答对 0 到总人数', 'error'); return; }
    var p = correct / total;
    var se = Math.sqrt(p * (1 - p) / total);
    var low = Math.max(0, p - 1.96 * se);
    var high = Math.min(1, p + 1.96 * se);
    var level = p < .3 ? '偏难' : p > .7 ? '偏易' : '适中';
    $('diffStats').innerHTML = [
      stat('难度 p', number(p, 2)),
      stat('标准误', number(se, 3)),
      stat('95% 区间', number(low, 2) + ' – ' + number(high, 2)),
      stat('样本', total + ' 人')
    ].join('');
    $('diffOut').textContent = '这道题答对率 ' + number(p * 100, 1) + '%，属于' + level + '题。\n' +
      '标准误 ' + number(se, 3) + '，95% 置信区间 ' + number(low * 100, 1) + '% – ' + number(high * 100, 1) + '%。' +
      (total < 20 ? '\n注意：样本少于 20 人，区间很宽，结论不稳定。' : '');
  }
  function initDifficulty() {
    $('diffRun').addEventListener('click', diffRun);
    $('diffClear').addEventListener('click', function () {
      $('diffTotal').value = ''; $('diffCorrect').value = '';
      $('diffOut').textContent = '等待输入。'; $('diffStats').innerHTML = '';
    });
  }

  function init() {
    initTabs();
    initFingerprint();
    initSegment();
    initMemory();
    initDedupe();
    initLedger();
    initDiary();
    initCompress();
    initDifficulty();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
