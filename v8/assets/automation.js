/* NEXUS · Automation workshop UI
   Generates scripts in the browser; never executes them. */
(function () {
  'use strict';

  var RECIPES = (window.NexusAutomationRecipes && window.NexusAutomationRecipes.recipes) || [];
  var state = { id: '', values: null };
  var HISTORY_KEY = 'nexus.v8.automation.history';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, type) {
    if (window.Nexus && window.Nexus.toast) window.Nexus.toast(msg, type || '');
  }
  function find(id) {
    for (var i = 0; i < RECIPES.length; i++) if (RECIPES[i].id === id) return RECIPES[i];
    return null;
  }
  function readHistory() {
    try {
      var raw = window.Nexus && window.Nexus.store ? window.Nexus.store.json(HISTORY_KEY, []) : JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(function (x) { return x && x.id && find(x.id); }).slice(0, 8) : [];
    } catch (e) { return []; }
  }
  function writeHistory(list) {
    try {
      if (window.Nexus && window.Nexus.store) window.Nexus.store.setJSON(HISTORY_KEY, list.slice(0, 8));
      else localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 8)));
    } catch (e) {}
  }

  function fieldHtml(f) {
    var id = 'af_' + f.key;
    if (f.type === 'checkbox') {
      return '<label class="ws-check" for="' + id + '"><input type="checkbox" id="' + id + '" data-key="' + esc(f.key) + '"' + (f.value ? ' checked' : '') + '> <span>' + esc(f.label) + '</span></label>';
    }
    var type = f.type === 'number' ? 'number' : 'text';
    var extra = type === 'number' ? ' min="' + esc(f.min || '0') + '" step="1" inputmode="numeric"' : '';
    // 小字提示要被读屏念出来，给它一个 id 并用 aria-describedby 挂到输入框上
    var hintId = id + '_hint';
    return '<div class="ws-field' + (f.wide ? ' is-wide' : '') + '">' +
      '<label for="' + id + '">' + esc(f.label) + '</label>' +
      '<input class="ws-input" id="' + id + '" data-key="' + esc(f.key) + '" type="' + type + '" value="' + esc(f.value == null ? '' : f.value) + '"' + extra + (f.hint ? ' aria-describedby="' + hintId + '"' : '') + '>' +
      (f.hint ? '<small class="ws-mini" id="' + hintId + '">' + esc(f.hint) + '</small>' : '') +
      '</div>';
  }

  function readValues(recipe) {
    var out = {};
    recipe.fields.forEach(function (f) {
      var el = document.querySelector('[data-key="' + f.key + '"]');
      if (!el) { out[f.key] = f.value; return; }
      out[f.key] = f.type === 'checkbox' ? !!el.checked : el.value;
    });
    return out;
  }

  function setValues(recipe, values) {
    recipe.fields.forEach(function (f) {
      var el = document.querySelector('[data-key="' + f.key + '"]');
      if (!el) return;
      var v = values && values[f.key] !== undefined ? values[f.key] : f.value;
      if (f.type === 'checkbox') el.checked = !!v;
      else el.value = v == null ? '' : v;
    });
  }

  function renderList() {
    var host = $('recipeList');
    if (!host) return;
    host.innerHTML = RECIPES.map(function (r) {
      return '<button type="button" role="listitem" data-recipe="' + esc(r.id) + '" class="' + (state.id === r.id ? 'is-on' : '') + '">' +
        '<span class="ws-list-icon" aria-hidden="true">' + esc(r.icon) + '</span>' +
        '<span><b>' + esc(r.name) + '</b><small>' + esc(r.file) + '</small></span>' +
        '</button>';
    }).join('');
    var count = $('recipeCount');
    if (count) count.textContent = RECIPES.length + ' RECIPES';
    var stat = $('autoStatRecipes');
    if (stat) stat.textContent = String(RECIPES.length);
  }

  function renderRecipe(id, values) {
    var recipe = find(id) || RECIPES[0];
    if (!recipe) return;
    state.id = recipe.id;
    state.values = values || null;
    renderList();
    var title = $('recipeTitle');
    var desc = $('recipeDesc');
    var kicker = $('recipeKicker');
    var badge = $('recipeBadge');
    var form = $('recipeForm');
    if (title) title.textContent = recipe.name;
    if (desc) desc.textContent = recipe.desc;
    if (kicker) kicker.textContent = 'RECIPE / ' + recipe.id.toUpperCase();
    if (badge) badge.textContent = recipe.file;
    if (form) {
      form.innerHTML = recipe.fields.map(fieldHtml).join('');
      setValues(recipe, values);
    }
    generate(false);
  }

  function generate(save) {
    var recipe = find(state.id);
    if (!recipe || !window.NexusAutomationRecipes) return;
    var values = readValues(recipe);
    state.values = values;
    var script = window.NexusAutomationRecipes.build(recipe.id, values);
    var out = $('scriptOut');
    if (out) out.textContent = script;
    var hint = $('scriptHint');
    if (hint) {
      hint.innerHTML = '已生成 <b>' + esc(recipe.name) + '</b>，文件名 <code>' + esc(recipe.file) + '</code>。默认只预览；确认后再加 <code>-Apply</code>。';
    }
    if (save !== false) {
      var history = readHistory().filter(function (x) { return !(x.id === recipe.id && JSON.stringify(x.values) === JSON.stringify(values)); });
      history.unshift({ id: recipe.id, name: recipe.name, file: recipe.file, values: values, at: Date.now() });
      writeHistory(history);
      renderHistory();
      if (window.Nexus && window.Nexus.settleExp) {
        window.Nexus.settleExp('自动化脚本', 4, { key: 'automation:' + recipe.id, dailyLimit: 1, silent: true });
      }
    }
  }

  function renderHistory() {
    var host = $('autoHistory');
    if (!host) return;
    var list = readHistory();
    if (!list.length) {
      host.innerHTML = '<p class="ws-mini">还没有生成记录。生成一次后，这里会保存配方和参数。</p>';
      return;
    }
    host.innerHTML = list.map(function (item, i) {
      var d = new Date(item.at || Date.now());
      return '<button type="button" data-history="' + i + '">' +
        '<span class="ws-list-icon" aria-hidden="true">↺</span>' +
        '<span><b>' + esc(item.name || item.id) + '</b><small>' + esc(d.toLocaleString('zh-CN')) + '</small></span>' +
        '</button>';
    }).join('');
  }

  function copyScript() {
    var script = $('scriptOut') ? $('scriptOut').textContent : '';
    if (!script || script.indexOf('#requires') === -1) { toast('先点「生成脚本」。', 'warn'); return; }
    if (window.Nexus && window.Nexus.copyText) {
      window.Nexus.copyText(script).then(function (ok) {
        toast(ok ? '脚本已复制。' : '复制失败，请手动选择。', ok ? 'ok' : 'error');
      });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(script).then(function () { toast('脚本已复制。', 'ok'); }).catch(function () { toast('复制失败。', 'error'); });
    }
  }

  function downloadScript() {
    var recipe = find(state.id);
    var script = $('scriptOut') ? $('scriptOut').textContent : '';
    if (!recipe || !script || script.indexOf('#requires') === -1) { toast('先点「生成脚本」。', 'warn'); return; }
    var blob = new Blob(['\uFEFF' + script], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = recipe.file;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
    toast('已下载 ' + recipe.file, 'ok');
  }

  function saveMemo() {
    var recipe = find(state.id);
    var script = $('scriptOut') ? $('scriptOut').textContent : '';
    if (!recipe || !script) return;
    if (!window.Nexus || !window.Nexus.memoAdd) { toast('便签模块未就绪。', 'error'); return; }
    var text = '【自动化工坊】' + recipe.name + '\n文件：' + recipe.file + '\n\n' + script;
    var item = window.Nexus.memoAdd({ text: text.slice(0, 4000), tags: ['自动化', recipe.name], source: 'automation', sourcePage: 'automation.html' });
    toast(item ? '已存为便签。' : '保存失败，可能存储已满。', item ? 'ok' : 'error');
  }

  function clearHistory() {
    writeHistory([]);
    renderHistory();
    toast('最近生成记录已清空。', 'ok');
  }

  function init() {
    if (!RECIPES.length) return;
    var initial = new URLSearchParams(location.search).get('recipe');
    renderHistory();
    renderRecipe(initial || RECIPES[0].id);

    var list = $('recipeList');
    if (list) {
      list.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-recipe]') : null;
        if (!btn) return;
        renderRecipe(btn.getAttribute('data-recipe'));
      });
    }

    var history = $('autoHistory');
    if (history) {
      history.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-history]') : null;
        if (!btn) return;
        var item = readHistory()[parseInt(btn.getAttribute('data-history'), 10)];
        if (!item) return;
        renderRecipe(item.id, item.values || null);
      });
    }

    var form = $('recipeForm');
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); generate(true); });
    var gen = $('generateBtn');
    if (gen) gen.addEventListener('click', function () { generate(true); toast('脚本已生成。', 'ok'); });
    var copy = $('copyBtn');
    if (copy) copy.addEventListener('click', copyScript);
    var dl = $('downloadBtn');
    if (dl) dl.addEventListener('click', downloadScript);
    var memo = $('memoBtn');
    if (memo) memo.addEventListener('click', saveMemo);
    var clear = $('clearHistory');
    if (clear) clear.addEventListener('click', clearHistory);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
