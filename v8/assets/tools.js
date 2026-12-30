/* NEXUS V9 · 工具矩阵筛选 + 工具链配方库 */
(function () {
  'use strict';

  const RECIPES = [
    {
      id: 'json-clean',
      name: 'JSON 清洗链',
      desc: '先格式化并校验，再编码，最后取哈希指纹。适合排查一段配置或接口响应。',
      steps: ['json', 'base64', 'hash'],
      tags: ['开发', '数据']
    },
    {
      id: 'csv-json-hash',
      name: '表格指纹链',
      desc: '先把 CSV 转成 JSON，再格式化确认结构，最后取一个 SHA-256 指纹。适合交接一份小数据。',
      steps: ['csv', 'json', 'hash'],
      tags: ['数据', '校验']
    },
    {
      id: 'markdown-share',
      name: '文档预览链',
      desc: '先用 Markdown 预览检查排版，再编码并生成二维码。适合把一段说明带到手机上。',
      steps: ['markdown', 'base64', 'qrcode'],
      tags: ['文本', '分享']
    },
    {
      id: 'safe-share',
      name: '安全分享链',
      desc: '把文本编码、取指纹，再生成二维码。适合把一段短文本带到另一台设备。',
      steps: ['base64', 'hash', 'qrcode'],
      tags: ['分享', '校验']
    },
    {
      id: 'text-fingerprint',
      name: '文本指纹链',
      desc: '先比较两段文本的差异，再对结果取哈希，最后 Base64 便于粘贴到工单或聊天里。',
      steps: ['textdiff', 'hash', 'base64'],
      tags: ['文本', '审计']
    }
  ];
  window.NEXUS_RECIPES = RECIPES;

  function recipeStateKey() { return 'nexus.v8.chain.recipe'; }
  function writeRecipe(state) {
    try {
      if (window.Nexus && window.Nexus.writeStore) {
        window.Nexus.writeStore.write(recipeStateKey(), state, { json: true });
      } else {
        localStorage.setItem(recipeStateKey(), JSON.stringify(state));
      }
    } catch (e) {}
  }
  function readRecipe() {
    try {
      const raw = localStorage.getItem(recipeStateKey());
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function findRecipe(id) {
    return RECIPES.find(r => r.id === id) || null;
  }
  function startRecipe(id) {
    const recipe = findRecipe(id);
    if (!recipe) {
      if (window.Nexus) window.Nexus.toast('没有找到这条配方。', 'error');
      return;
    }
    writeRecipe({ id: recipe.id, name: recipe.name, steps: recipe.steps.slice(), index: 0, startedAt: Date.now() });
    location.href = 'tools/' + recipe.steps[0] + '.html?recipe=' + encodeURIComponent(recipe.id);
  }
  function stepLabel(id) {
    const map = {
      json: 'JSON', base64: 'Base64', hash: '哈希', qrcode: '二维码',
      textdiff: '文本对比', url: 'URL', jwt: 'JWT', regex: '正则', timestamp: '时间戳', timezone: '时区',
      csv: 'CSV', markdown: 'Markdown'
    };
    return map[id] || id;
  }
  function renderRecipes() {
    const host = document.getElementById('recipeGrid');
    if (!host) return;
    host.innerHTML = RECIPES.map(recipe => {
      const steps = recipe.steps.map((id, i) =>
        '<span class="recipe-step">' + String(i + 1).padStart(2, '0') + ' ' + stepLabel(id) + '</span>' +
        (i < recipe.steps.length - 1 ? '<span class="recipe-step-arrow" aria-hidden="true">→</span>' : '')
      ).join('');
      return '<article class="recipe-card" aria-label="' + recipe.name + '">' +
        '<div><span class="card-kicker">RECIPE / ' + recipe.tags.join(' · ') + '</span><h3>' + recipe.name + '</h3></div>' +
        '<p>' + recipe.desc + '</p>' +
        '<div class="recipe-steps" aria-label="步骤">' + steps + '</div>' +
        '<div class="recipe-actions">' +
          '<button class="btn soft sm" type="button" data-recipe-start="' + recipe.id + '">从第一步开始</button>' +
          '<button class="btn ghost sm" type="button" data-recipe-copy="' + recipe.id + '">复制配方链接</button>' +
        '</div></article>';
    }).join('');
  }
  function bindRecipes() {
    const host = document.getElementById('recipeGrid');
    if (!host) return;
    host.addEventListener('click', function (e) {
      const start = e.target.closest('[data-recipe-start]');
      if (start) { startRecipe(start.dataset.recipeStart); return; }
      const copy = e.target.closest('[data-recipe-copy]');
      if (!copy) return;
      const url = location.origin + location.pathname + '?recipe=' + encodeURIComponent(copy.dataset.recipeCopy);
      const done = () => {
        if (window.Nexus) window.Nexus.toast('配方链接已复制，发给别人也会从第一步开始。', 'ok');
      };
      if (window.Nexus && window.Nexus.copyText) window.Nexus.copyText(url).then(ok => {
        if (ok) done(); else if (window.Nexus) window.Nexus.toast('复制失败，请手动复制地址。', 'error');
      });
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(done).catch(() => {});
    });
  }
  function consumeQueryRecipe() {
    if (!/tools\.html$/.test(location.pathname)) return;
    const id = new URLSearchParams(location.search).get('recipe');
    if (!id) return;
    const recipe = findRecipe(id);
    if (!recipe) return;
    startRecipe(id);
  }

  function initRecentTools() {
    const host = document.getElementById('recentToolList');
    const grid = document.getElementById('toolGrid');
    if (!host || !grid) return;
    const esc = window.Nexus && window.Nexus.esc ? window.Nexus.esc : (s => String(s == null ? '' : s));
    const tiles = Array.prototype.slice.call(grid.querySelectorAll('.tool-tile'));
    const meta = {};
    tiles.forEach(tile => {
      const href = tile.getAttribute('href') || '';
      const file = href.split('/').pop();
      if (!file) return;
      meta[file] = {
        href: href,
        icon: ((tile.querySelector('.t-ico') || {}).textContent || '·').trim(),
        title: ((tile.querySelector('h3') || {}).textContent || file.replace(/\.html$/, '')).trim(),
        desc: ((tile.querySelector('p') || {}).textContent || '').trim()
      };
    });
    const fallback = ['lab.html', 'json.html', 'password.html'];
    let files = window.Nexus && window.Nexus.getRecentTools ? window.Nexus.getRecentTools() : [];
    let note = '按最近使用排序';
    if (!files.length) {
      files = fallback;
      note = '还没有使用记录 · 先给你 3 个入口';
    }
    const picks = [];
    const seen = {};
    files.concat(fallback).forEach(file => {
      if (picks.length >= 3 || seen[file] || !meta[file]) return;
      seen[file] = true;
      picks.push(meta[file]);
    });
    host.innerHTML = picks.map((item, i) =>
      '<a class="recent-tool" href="' + esc(item.href) + '">' +
        '<span class="recent-tool-index">0' + (i + 1) + '</span>' +
        '<span class="recent-tool-ico" aria-hidden="true">' + esc(item.icon) + '</span>' +
        '<span class="recent-tool-copy"><b>' + esc(item.title) + '</b><small>' + esc(item.desc) + '</small></span>' +
        '<span class="recent-tool-go" aria-hidden="true">→</span>' +
      '</a>'
    ).join('');
    const noteEl = document.getElementById('recentToolNote');
    if (noteEl) noteEl.textContent = note;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const input = document.getElementById('toolFilter');
    const grid = document.getElementById('toolGrid');
    const count = document.getElementById('toolCount');
    if (input && grid) {
      const tiles = Array.prototype.slice.call(grid.querySelectorAll('.tool-tile'));
      const filter = () => {
        const q = input.value.trim().toLowerCase();
        let visible = 0;
        tiles.forEach(tile => {
          const hay = ((tile.textContent || '') + ' ' + (tile.dataset.keywords || '')).toLowerCase();
          const on = !q || hay.indexOf(q) !== -1;
          tile.style.display = on ? '' : 'none';
          if (on) visible++;
        });
        if (count) count.textContent = String(visible).padStart(2, '0') + ' TOOLS';
        let empty = document.getElementById('toolsEmpty');
        if (!visible && !empty) {
          empty = document.createElement('div');
          empty.id = 'toolsEmpty';
          empty.className = 'feed-empty';
          empty.style.gridColumn = '1/-1';
          empty.innerHTML = '没有匹配的工具。<br>试试「JSON」「密码」或「时间」。';
          grid.appendChild(empty);
        } else if (visible && empty) {
          empty.remove();
        }
      };
      input.addEventListener('input', filter);
      filter();
    }
    renderRecipes();
    bindRecipes();
    consumeQueryRecipe();
    initRecentTools();
  });
})();
