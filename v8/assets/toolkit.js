/* NEXUS V9 · 工具页统一骨架：结果复制 / 存入便签 / 收藏 / 问 AI / 最近结果 */
(function () {
  'use strict';

  const MAP = {
    base64: { input: 'b64Input', out: ['b64Output'] },
    bmi: { input: 'h', out: ['bmi', 'cat', 'kv'] },
    color: { input: 'hexInput', out: ['outHex', 'outRgb', 'outHsl'] },
    date: { input: 'date', out: ['days', 'kicker'] },
    inch: { input: 'cm', out: ['out', 'outSub'] },
    json: { input: 'jsonInput', out: ['jsonOutput'] },
    password: { input: 'len', out: ['pwd'] },
    qrcode: { input: 'qrText', out: ['qrCanvas'] },
    random: { input: 'count', out: ['out'] },
    regex: { input: 'rxText', out: ['rxResult'] },
    timestamp: { input: 'tsInput', out: ['outSec', 'outMs'] },
    textdiff: { input: 'diffA', out: ['diffOut'] },
    hash: { input: 'hashInput', out: ['hashOut'] },
    timezone: { input: 'tzInput', out: ['tzOut'] },
    unit: { input: 'unitValue', out: ['unitOut'] },
    url: { input: 'urlInput', out: ['urlOut', 'urlParsed'] },
    jwt: { input: 'jwtInput', out: ['jwtOut'] },
    csv: { input: 'csvInput', out: ['csvOutput'] },
    markdown: { input: 'mdInput', out: ['mdOutput'] },
    cron: { input: 'cronInput', out: ['cronOutput'] }
  };

  const page = (document.body && document.body.getAttribute('data-page') || '').replace(/^tools-/, '').replace(/^qr$/, 'qrcode');
  const conf = MAP[page];
  if (!conf) return;

  function $(id) { return document.getElementById(id); }
  function esc(value) {
    if (window.Nexus && window.Nexus.esc) return window.Nexus.esc(value);
    return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toolName() { return (document.querySelector('h1') && document.querySelector('h1').textContent || page).trim(); }
  function historyKey() { return 'nexus.v8.tool.history.' + page; }
  function readHistory() {
    try {
      const parsed = JSON.parse(localStorage.getItem(historyKey()) || '[]');
      return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
    } catch (e) { return []; }
  }
  function writeHistory(list) {
    if (window.Nexus && window.Nexus.writeStore) window.Nexus.writeStore.write(historyKey(), list.slice(0, 5), { json: true });
    else { try { localStorage.setItem(historyKey(), JSON.stringify(list.slice(0, 5))); } catch (e) {} }
  }
  function valueOf(id) {
    const el = $(id);
    if (!el) return '';
    if (el.tagName === 'CANVAS') return el.toDataURL ? el.toDataURL('image/png') : '';
    if ('value' in el) return String(el.value || '').trim();
    return String(el.textContent || '').trim();
  }
  function collect() {
    const parts = [];
    conf.out.forEach(id => {
      const value = valueOf(id);
      if (value && value.indexOf('data:image/') !== 0) parts.push(value);
    });
    if (page === 'qrcode') {
      const text = valueOf('qrText');
      if (text) parts.unshift('二维码内容：' + text);
    }
    return parts.join('\n').trim();
  }
  function inputText() {
    const el = $(conf.input);
    return el && 'value' in el ? String(el.value || '').trim() : '';
  }
  function downloadText(text) {
    const d = new Date();
    const p2 = n => String(n).padStart(2, '0');
    const stamp = String(d.getFullYear()) + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds());
    const ext = page === 'json' ? '.json' : '.txt';
    const name = 'nexus-' + page + '-' + stamp + ext;
    const blob = new Blob([text], { type: page === 'json' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function updateActions() {
    const bar = document.getElementById('toolkitBar');
    if (!bar) return;
    const text = collect();
    ['copy', 'download', 'share', 'memo', 'ask', 'chain-save'].forEach(function (act) {
      const btn = bar.querySelector('[data-tool-act="' + act + '"]');
      if (!btn) return;
      const next = document.getElementById('toolkitChainNext');
      btn.disabled = !text || ((act === 'chain-save') && (!next || !next.value));
    });
    const go = bar.querySelector('[data-tool-act="chain-go"]');
    const next = document.getElementById('toolkitChainNext');
    if (go) go.disabled = !text || !next || !next.value;
  }

  function ensureBar() {
    if (document.getElementById('toolkitBar')) return document.getElementById('toolkitBar');
    const main = document.querySelector('main') || document.body;
    const bar = document.createElement('section');
    bar.className = 'toolkit-bar glass';
    bar.id = 'toolkitBar';
    bar.innerHTML = '<div class="toolkit-head"><div><span class="card-kicker">TOOLKIT / LOCAL</span><h2>结果去向</h2></div><span class="badge">不上传</span></div>' +
      '<div class="recipe-active" id="toolkitRecipe" hidden></div>' +
      '<p class="mini-note">复制结果、存进便签时间线、收藏这个工具，或带着结果去问 AI。最近 5 条结果只保存在本机。</p>' +
      '<div class="toolkit-actions">' +
        '<button class="btn sm" type="button" data-tool-act="copy">复制结果</button>' +
        '<button class="btn ghost sm" type="button" data-tool-act="download">下载文本</button>' +
        '<button class="btn ghost sm" type="button" data-tool-act="share">分享结果</button>' +
        '<a class="btn ghost sm" href="../share.html" target="_blank" rel="noopener" data-tool-act="share-page">打开只读分享页</a>' +
        '<button class="btn soft sm" type="button" data-tool-act="memo">存入便签</button>' +
        '<button class="btn ghost sm" type="button" data-tool-act="fav">收藏工具</button>' +
        '<button class="btn ghost sm" type="button" data-tool-act="ask">带着结果问 AI</button>' +
        '<button class="btn ghost sm" type="button" data-tool-act="chain-save">存为工具链</button>' +
      '</div>' +
      '<div class="toolkit-chain-row"><span class="toolkit-history-label">接力到</span>' +
        '<select id="toolkitChainNext" aria-label="选择下一个工具" aria-describedby="toolkitChainHint">' + chainOptions() + '</select>' +
        '<button class="btn soft sm" type="button" data-tool-act="chain-go">带着结果去下一个工具</button>' +
        '<span class="mini-note" id="toolkitChainHint">结果会填进下一个工具的输入框。</span>' +
      '</div>' +
      '<div class="toolkit-history" id="toolkitHistory"></div>';
    main.appendChild(bar);
    bar.addEventListener('click', function (e) {
      const btn = e.target.closest('[data-tool-act]');
      if (!btn) return;
      const text = collect();
      const act = btn.dataset.toolAct;
      if (act === 'copy') {
        if (!text) { window.Nexus.toast('还没有可复制的结果。', 'error'); return; }
        window.Nexus.copyText(text).then(ok => window.Nexus.toast(ok ? '结果已复制' : '复制失败', ok ? 'ok' : 'error'));
      }
      if (act === 'download') {
        if (!text) { window.Nexus.toast('还没有可下载的结果。', 'error'); return; }
        downloadText(text);
        window.Nexus.toast('已开始下载文本结果');
      }
      if (act === 'share-page') {
        if (!text || !window.Nexus || !window.Nexus.share || !window.Nexus.share.buildUrl) return;
        const shareUrl = window.Nexus.share.buildUrl({
          type: 'tool',
          title: toolName() + ' · 结果',
          sub: '本地工具结果，只读分享；不含 Key、身份与便签原文。',
          body: text,
          back: 'tools/' + page + '.html'
        });
        if (!shareUrl) { e.preventDefault(); window.Nexus.toast('结果太长或为空，暂时无法生成本地分享链接。', 'error'); return; }
        e.preventDefault();
        const win = window.open(shareUrl, '_blank', 'noopener,noreferrer');
        if (!win) window.Nexus.toast('浏览器拦截了新窗口；链接未复制，请手动点“分享结果”。', 'error', 3600);
        return;
      }
      if (act === 'share') {
        if (!text) { window.Nexus.toast('先运行一次工具，再分享结果。', 'error'); return; }
        if (!window.Nexus || !window.Nexus.share) { window.Nexus.toast('当前版本暂不支持分享。', 'error'); return; }
        window.Nexus.share.open({
          type: 'tool',
          title: toolName() + ' · 结果',
          sub: '本地工具结果，只读分享；不含 Key、身份与便签原文。',
          body: text,
          back: 'tools/' + page + '.html'
        });
      }
      if (act === 'memo') {
        if (!text) { window.Nexus.toast('先运行一次工具，再来保存结果。', 'error'); return; }
        const exists = (window.Nexus.memoList ? window.Nexus.memoList() : []).some(function (m) {
          return String(m.text || '') === text.slice(0, 4000) && String(m.source || '') === 'tool:' + page;
        });
        if (exists) { window.Nexus.toast('这个结果已经在便签里了。', 'ok'); return; }
        const item = window.Nexus.capture(text, { tags: [toolName()], source: 'tool:' + page, sourceTitle: toolName() });
        window.Nexus.toast(item ? '结果已存入便签' : '便签保存失败', item ? 'ok' : 'error');
      }
      if (act === 'fav') {
        const on = window.Nexus.favorites.toggle('tools', page, { title: toolName(), sub: '本地工具', href: 'tools/' + page + '.html' });
        window.Nexus.toast(on ? '已收藏这个工具' : '已取消收藏', 'ok');
        paintFav();
      }
      if (act === 'ask') {
        if (!text) { window.Nexus.toast('先运行一次工具，再带着结果去问。', 'error'); return; }
        location.href = '../ai.html?ask=' + encodeURIComponent('这是我用「' + toolName() + '」得到的结果，请帮我解释并给出下一步建议：\n' + text.slice(0, 600));
      }
      if (act === 'chain-save') {
        if (!text) { window.Nexus.toast('先运行一次工具，再保存链路。', 'error'); return; }
        const next = document.getElementById('toolkitChainNext');
        const list = readChains();
        list.unshift({ at: Date.now(), from: page, next: next ? next.value : '', result: text.slice(0, 2000) });
        writeChains(list);
        renderHistory();
        window.Nexus.toast('已存为工具链；可在「已存链路」里复用。', 'ok');
      }
      if (act === 'chain-go') {
        if (!text) { window.Nexus.toast('先运行一次工具，再接力。', 'error'); return; }
        const next = document.getElementById('toolkitChainNext');
        if (!next || !next.value) { window.Nexus.toast('先选择下一个工具。', 'error'); return; }
        setPending({ from: page, result: text.slice(0, 3000), at: Date.now() });
        advanceRecipe(next.value);
        location.href = '../tools/' + next.value + '.html';
      }
      updateActions();
    });
    const his = document.getElementById('toolkitHistory');
    if (his) his.addEventListener('click', function (e) {
      const inputChip = e.target.closest('[data-input-use]');
      if (inputChip) {
        const input = $(conf.input);
        if (input && 'value' in input) {
          input.value = inputChip.dataset.inputUse || '';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          input.focus();
          window.Nexus.toast('已把历史输入填回工具', 'ok');
        }
        return;
      }
      const chip = e.target.closest('[data-history-copy]');
      if (chip) {
        window.Nexus.copyText(chip.dataset.historyCopy || '').then(ok => window.Nexus.toast(ok ? '历史结果已复制' : '复制失败', ok ? 'ok' : 'error'));
        return;
      }
      const chainChip = e.target.closest('[data-chain-use]');
      if (chainChip) {
        const item = readChains()[Number(chainChip.dataset.chainUse)];
        if (!item) return;
        setPending({ from: item.from, result: item.result, at: Date.now() });
        if (item.next) location.href = '../tools/' + item.next + '.html';
        else window.Nexus.toast('这条链路没有记录下一个工具。', 'error');
      }
    });
    paintFav();
    renderHistory();
    paintRecipe();
    const chainNext = document.getElementById('toolkitChainNext');
    if (chainNext) chainNext.addEventListener('change', updateActions);
    updateActions();
    return bar;
  }

  function paintFav() {
    const bar = document.getElementById('toolkitBar');
    if (!bar) return;
    const btn = bar.querySelector('[data-tool-act="fav"]');
    if (!btn) return;
    const on = window.Nexus.favorites.has('tools', page);
    btn.textContent = on ? '已收藏工具' : '收藏工具';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.classList.toggle('is-on', on);
  }

  function chainOptions() {
    const list = [
      ['base64','Base64'],['bmi','BMI'],['color','颜色'],['date','日期倒数'],['inch','英寸'],['json','JSON'],['password','密码'],
      ['qrcode','二维码'],['random','随机数'],['regex','正则'],['timestamp','时间戳'],['textdiff','文本对比'],['hash','哈希'],
      ['timezone','时区'],['unit','单位'],['url','URL'],['jwt','JWT'],['csv','CSV / JSON'],['markdown','Markdown'],['cron','Cron']
    ];
    return '<option value="">选择下一个工具…</option>' + list.filter(x => x[0] !== page).map(x => '<option value="' + x[0] + '">' + x[1] + '</option>').join('');
  }
  function readChains() {
    try { const v = JSON.parse(localStorage.getItem('nexus.v8.chains') || '[]'); return Array.isArray(v) ? v.slice(0, 8) : []; }
    catch (e) { return []; }
  }
  function writeChains(list) {
    if (window.Nexus && window.Nexus.writeStore) window.Nexus.writeStore.write('nexus.v8.chains', list.slice(0, 8), { json: true });
    else { try { localStorage.setItem('nexus.v8.chains', JSON.stringify(list.slice(0, 8))); } catch (e) {} }
  }
  function setPending(payload) {
    if (window.Nexus && window.Nexus.writeStore) window.Nexus.writeStore.write('nexus.v8.chain.pending', payload, { json: true });
    else { try { localStorage.setItem('nexus.v8.chain.pending', JSON.stringify(payload)); } catch (e) {} }
  }

  // ---- B3 · 工具链配方：在当前工具页显示进度，并把下一步预选好 ----
  const RECIPE_KEY = 'nexus.v8.chain.recipe';
  function readRecipeState() {
    try {
      const raw = localStorage.getItem(RECIPE_KEY);
      if (!raw) return null;
      const state = JSON.parse(raw);
      if (!state || !state.id || !Array.isArray(state.steps) || !state.steps.length) return null;
      return state;
    } catch (e) { return null; }
  }
  function writeRecipeState(state) {
    try {
      if (state) {
        if (window.Nexus && window.Nexus.writeStore) window.Nexus.writeStore.write(RECIPE_KEY, state, { json: true });
        else localStorage.setItem(RECIPE_KEY, JSON.stringify(state));
      } else {
        localStorage.removeItem(RECIPE_KEY);
      }
    } catch (e) {}
  }
  function recipeLabel(id) {
    return ({ json: 'JSON', base64: 'Base64', hash: '哈希', qrcode: '二维码', textdiff: '文本对比', csv: 'CSV', markdown: 'Markdown', cron: 'Cron' })[id] || id;
  }
  function paintRecipe() {
    const state = readRecipeState();
    const box = document.getElementById('toolkitRecipe');
    if (!state || !box) { if (box) box.hidden = true; return; }
    const idx = state.steps.indexOf(page);
    if (idx < 0) { writeRecipeState(null); box.hidden = true; return; }
    const next = state.steps[idx + 1] || '';
    const last = !next;
    box.hidden = false;
    box.innerHTML = '<div><b>配方进行中 · ' + esc(state.name || state.id) + '</b> ' +
      '<span>第 ' + (idx + 1) + ' / ' + state.steps.length + ' 步 · ' + esc(recipeLabel(page)) + (next ? ' → ' + esc(recipeLabel(next)) : ' · 最后一步') + '</span></div>' +
      '<div><button class="btn ghost sm" type="button" data-recipe-exit>' + (last ? '完成并退出配方' : '退出配方') + '</button></div>';
    const select = document.getElementById('toolkitChainNext');
    if (next && select) {
      select.value = next;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const exit = box.querySelector('[data-recipe-exit]');
    if (exit) exit.addEventListener('click', function () {
      writeRecipeState(null);
      paintRecipe();
      if (window.Nexus) window.Nexus.toast('已退出配方，当前结果仍可手动接力。', 'ok');
    });
  }
  function advanceRecipe(next) {
    const state = readRecipeState();
    if (!state) return;
    const nextIndex = state.steps.indexOf(next);
    if (nextIndex < 0) { writeRecipeState(null); paintRecipe(); return; }
    state.index = nextIndex;
    writeRecipeState(state);
    if (nextIndex >= state.steps.length - 1) {
      if (window.Nexus) window.Nexus.toast('已到最后一步；完成后再点“完成并退出配方”。', 'ok', 2800);
    }
    paintRecipe();
  }
  function takePending() {
    try {
      const raw = localStorage.getItem('nexus.v8.chain.pending');
      if (!raw) return null;
      localStorage.removeItem('nexus.v8.chain.pending');
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  function renderHistory() {
    const his = document.getElementById('toolkitHistory');
    if (!his) return;
    const items = readHistory();
    const chains = readChains();
    const chainHtml = chains.length ? '<span class="toolkit-history-label">已存链路</span>' + chains.slice(0, 3).map((c, i) =>
      '<button class="toolkit-chip" type="button" data-chain-use="' + i + '" title="复用这条链路">' + esc((c.from || '?') + ' → ' + (c.next || '?')) + '</button>'
    ).join('') : '';
    if (!items.length) {
      his.innerHTML = '<span class="mini-note">还没有最近结果。运行工具后会自动记录。</span>' + chainHtml;
      return;
    }
    his.innerHTML = '<span class="toolkit-history-label">最近结果</span>' + items.map((item, i) => {
      const one = String(item.result || '').replace(/\s+/g, ' ').slice(0, 42);
      return '<button class="toolkit-chip" type="button" data-history-copy="' + esc(item.result || '') + '" title="复制这条结果">' + esc(one || '空结果') + '</button>';
    }).join('') +
      (function () {
        const inputs = [];
        items.forEach(item => { if (item.input && inputs.indexOf(item.input) === -1) inputs.push(item.input); });
        return inputs.length ? '<span class="toolkit-history-label">最近输入</span>' + inputs.slice(0, 5).map(text =>
          '<button class="toolkit-chip" type="button" data-input-use="' + esc(text) + '" title="填回输入框">' + esc(text.replace(/\s+/g, ' ').slice(0, 34)) + '</button>'
        ).join('') : '';
      })() + chainHtml;
  }

  // 工具页“继续探索”统一按分类生成：同组优先，不足再补其他组，最后回到工具库
  // 名称与图标来自 core.js 的 COMMANDS（单一数据源），这里只维护分类
  const TOOL_CATS = {
    base64: '文本与编码', json: '文本与编码', regex: '文本与编码', textdiff: '文本与编码', url: '文本与编码',
    csv: '文本与编码', markdown: '文本与编码',
    date: '时间与日期', timestamp: '时间与日期', timezone: '时间与日期',
    hash: '安全与凭证', jwt: '安全与凭证', password: '安全与凭证',
    unit: '换算与数值', inch: '换算与数值', bmi: '换算与数值', color: '换算与数值',
    qrcode: '生成与随机', random: '生成与随机'
  };
  function toolCatalog() {
    const cmds = (window.Nexus && window.Nexus.commands) || [];
    return cmds.filter(function (c) { return c.href.indexOf('tools/') === 0; }).map(function (c) {
      const id = c.href.replace('tools/', '').replace('.html', '');
      return { id: id, name: c.name, icon: c.icon, cat: TOOL_CATS[id] || '其他' };
    });
  }

  function initMoreTools() {
    const catalog = toolCatalog();
    const current = catalog.filter(function (t) { return t.id === page; })[0];
    if (!current) return;
    const same = catalog.filter(function (t) { return t.id !== page && t.cat === current.cat; });
    const others = catalog.filter(function (t) { return t.id !== page && t.cat !== current.cat; });
    let picks = same.slice(0, 3);
    if (picks.length < 3) picks = picks.concat(others.slice(0, 3 - picks.length));
    const chips = picks.map(function (t) {
      return '<a class="chip" href="' + t.id + '.html">' + esc(t.icon) + ' ' + esc(t.name) + '</a>';
    }).join('');
    let section = document.querySelector('main .more');
    const main = document.querySelector('main');
    if (!main) return;
    if (!section) {
      section = document.createElement('section');
      section.className = 'more';
      main.appendChild(section);
    }
    section.innerHTML = '<h2>继续探索</h2><div class="chips">' + chips + '<a class="chip" href="../tools.html">全部工具 →</a></div>';
  }

  // 工具页的状态行加上 role=status / aria-live，错误与结果的文字变化才能被读屏播报
  function initStatusA11y() {
    const nodes = document.querySelectorAll('.hint-line, [id$="Status"], [id$="status"]');
    Array.prototype.forEach.call(nodes, function (el) {
      if (!el.hasAttribute('role')) el.setAttribute('role', 'status');
      if (!el.hasAttribute('aria-live')) el.setAttribute('aria-live', 'polite');
    });
  }

  let lastSaved = '';
  function remember() {
    const result = collect();
    if (!result || result.length > 6000 || result === lastSaved) return;
    lastSaved = result;
    const list = readHistory();
    list.unshift({ at: Date.now(), result: result, input: inputText().slice(0, 120) });
    writeHistory(list);
    renderHistory();
    updateActions();
    if (window.Nexus && window.Nexus.bus) window.Nexus.bus.emit('tool:used', { tool: page, title: toolName(), chars: result.length });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!window.Nexus) return;
    ensureBar();
    initStatusA11y();
    initMoreTools();
    const pending = takePending();
    if (pending && pending.result) {
      const input = $(conf.input);
      if (input && 'value' in input) {
        input.value = String(pending.result).slice(0, 3000);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
        window.Nexus.toast('已把「' + (pending.from || '上一个工具') + '」的结果填进输入框，点运行继续。', 'ok', 3000);
        updateActions();
      }
    }
    document.addEventListener('click', function (e) {
      if (e.target.closest('main')) setTimeout(function () { remember(); updateActions(); }, 80);
    }, true);
    document.addEventListener('change', function (e) {
      if (e.target.closest('main')) setTimeout(function () { remember(); updateActions(); }, 80);
    }, true);
    document.addEventListener('input', function (e) {
      if (e.target.closest('main')) updateActions();
    }, true);
    document.addEventListener('nexus:favorite', function (e) { if (e.detail && e.detail.type === 'tools') paintFav(); });
    window.addEventListener('storage', function (e) { if (e.key === 'nexus.v8.favorites') paintFav(); });
  });
})();
