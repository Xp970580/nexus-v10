/* ============================================================
   NEXUS V9 · 情报雷达
   ============================================================ */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => window.Nexus ? window.Nexus.esc(s) : String(s == null ? '' : s);
  const SOURCE_LABEL = { primary: '实时 · vvhan', backup: '实时 · codelife', cache: '本地缓存', fallback: '演示数据' };
  const TAB_LABEL = { primary: '主源', backup: 'codelife', cache: '本地缓存', fallback: '演示数据' };
  let hot = null;
  let activeTab = 'weibo';
  let currentItem = null;
  let currentIntelId = '';
  let loading = false;
  let expanded = false;
  let drawerRelease = null;
  let cityRelease = null;

  function tabSourceText(tab) {
    if (!hot) return '';
    const key = hot.tabSources && hot.tabSources[tab] ? hot.tabSources[tab] : hot.source;
    return TAB_LABEL[key] || '实时情报';
  }

  function sourceText() {
    if (!hot) return '正在同步情报…';
    if (hot.cacheOnly) {
      return (hot.source === 'cache' ? '本地缓存' : '演示数据') + ' · 点击“同步”更新';
    }
    const label = SOURCE_LABEL[hot.source] || '实时';
    const tab = tabSourceText(activeTab);
    const tabPart = tab && label.indexOf(tab) === -1 ? ' · 当前标签：' + tab : '';
    return label + tabPart + ' · ' + new Date(hot.updated || Date.now()).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
  }
  function setLoading(v) {
    loading = v;
    const line = $('newsLoading');
    if (line) line.style.display = v ? 'block' : 'none';
    const btn = $('newsRefresh');
    if (btn) { btn.disabled = v; btn.textContent = v ? '同步中' : '同步'; }
  }
  function render() {
    const list = $('newsList');
    if (!list) return;
    list.innerHTML = '';
    const items = hot && hot.data && Array.isArray(hot.data[activeTab]) ? hot.data[activeTab] : [];
    const visible = expanded ? items.slice(0, 15) : items.slice(0, 5);
    if (!items.length) {
      list.innerHTML = '<li class="feed-empty"><strong>当前来源没有可用条目</strong><br>换一个来源或稍后再试。<br><button class="btn ghost sm" id="newsRetry" type="button">重新同步</button></li>';
      const retry = $('newsRetry');
      if (retry) retry.addEventListener('click', () => load(true));
    } else {
      visible.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = 'feed-item';
        li.setAttribute('role', 'button');
        li.setAttribute('tabindex', '0');
        li.dataset.id = window.Nexus.intelId ? window.Nexus.intelId(item.title, item.url) : ('i_' + String(item.title || '').slice(0, 40));
        li.dataset.title = String(item.title || '');
        li.dataset.url = String(item.url || '');
        li.dataset.track = activeTab;
        li.innerHTML = '<span class="rank' + (index < 3 ? ' top' : '') + '">' + String(index + 1).padStart(2, '0') + '</span>' +
          '<span class="title">' + esc(item.title) + '</span>' +
          '<span class="hot">' + esc(item.hot || '热门') + '</span>';
        const open = () => openDrawer(item, li);
        li.addEventListener('click', open);
        li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
        list.appendChild(li);
      });
    }
    const count = $('newsCount');
    if (count) count.textContent = String(list.children.length) + ' / ' + String(items.length);
    const more = $('newsMore');
    if (more) {
      more.hidden = items.length <= 5;
      more.textContent = expanded ? '收起到 5 条 ↑' : '展开全部 ' + String(Math.min(items.length, 15)) + ' 条 ↓';
      more.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    }
    const s = $('newsSource');
    if (s) s.textContent = sourceText() + (items.length ? ' · 显示 ' + list.children.length + ' / ' + items.length + ' 条' : '');
  }
  async function load(force, cacheOnly) {
    if (loading) return;
    setLoading(true);
    try {
      hot = cacheOnly ? window.NexusData.loadHotCached() : await window.NexusData.loadHot(force);
      if (!cacheOnly) {
        if (window.NexusPlus && window.NexusPlus.recordHot) window.NexusPlus.recordHot(hot);
        if (hot.demo) window.Nexus.toast('热榜接口暂不可用，当前显示演示数据', 'error', 3200);
        else if (hot.partial) window.Nexus.toast('部分来源暂不可用，已按标签分别标注', '', 3200);
      }
      render();
    } catch (e) {
      hot = { data: window.NexusData.FALLBACK, source: 'fallback', updated: Date.now(), demo: true };
      render();
    } finally { setLoading(false); }
  }
  function switchTab(tab) {
    activeTab = tab;
    expanded = false;
    document.querySelectorAll('#newsTabs .tab-btn').forEach(btn => {
      const on = btn.dataset.tab === tab;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.setAttribute('tabindex', on ? '0' : '-1');
    });
    render();
  }

  function focusTabByKey(e) {
    const tabs = document.querySelectorAll('#newsTabs .tab-btn');
    if (!tabs.length) return;
    const current = Array.prototype.indexOf.call(tabs, document.activeElement);
    if (current < 0) return;
    let next = current;
    if (e.key === 'ArrowRight') next = (current + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (current - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    tabs[next].focus();
    if (tabs[next].dataset.tab) switchTab(tabs[next].dataset.tab);
  }

  function openDrawer(item, trigger) {
    currentItem = item;
    if (drawerRelease) { drawerRelease(); drawerRelease = null; }
    const safe = window.Nexus.safeUrl(item.url);
    $('drawerSource').textContent = (activeTab === 'weibo' ? 'WEIBO' : activeTab === 'zhihu' ? 'ZHIHU' : 'BILIBILI') + ' / SIGNAL';
    $('drawerTitle').textContent = item.title || '未命名条目';
    $('drawerMeta').innerHTML = '<span>🔥 ' + esc(item.hot || '热门') + '</span><span>' + esc(SOURCE_LABEL[hot.source] || '实时') + (hot.source === 'backup' ? ' · ' + esc(tabSourceText(activeTab)) : '') + '</span>';
    $('drawerSummary').textContent = safe
      ? '这是公开热榜中的一个条目。NEXUS 不复制原文正文，只提供标题与原文入口。'
      : '该条目没有可安全打开的 http/https 链接，请回到对应平台手动搜索。';
    const read = $('drawerRead');
    read.disabled = !safe;
    read.textContent = safe ? '阅读原文 ↗' : '链接不可用';
    currentIntelId = window.Nexus.intelId ? window.Nexus.intelId(item.title, item.url) : ('i_' + String(item.title || '').slice(0, 40));
    if (window.Nexus.bus) window.Nexus.bus.emit('intel:read', { id: currentIntelId, title: item.title, track: activeTab });
    paintFavorite();
    $('newsDrawer').hidden = false;
    $('newsDrawer').classList.add('show');
    $('newsDrawer').setAttribute('aria-hidden', 'false');
    $('drawerMask').hidden = false;
    document.body.style.overflow = 'hidden';
    $('newsDrawer')._returnFocus = trigger || document.activeElement;
    setTimeout(() => $('drawerClose').focus(), 30);
    drawerRelease = window.Nexus.trapFocus($('newsDrawer'));
  }

  function closeDrawer() {
    $('newsDrawer').classList.remove('show');
    $('newsDrawer').setAttribute('aria-hidden', 'true');
    $('newsDrawer').hidden = true;
    $('drawerMask').hidden = true;
    document.body.style.overflow = '';
    currentItem = null;
    if (drawerRelease) { drawerRelease(); drawerRelease = null; }
  }

  function paintFavorite() {
    const btn = $('drawerFav');
    if (!btn || !window.Nexus || !window.Nexus.favorites) return;
    const on = currentIntelId ? window.Nexus.favorites.has('intel', currentIntelId) : false;
    btn.textContent = on ? '已收藏' : '收藏这条';
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  async function initGeek() {
    const list = $('geekList');
    const source = $('geekSource');
    if (!list) return;
    function paint(items, sourceText) {
      list.innerHTML = (items || []).map(item => {
        const safe = window.Nexus.safeUrl(item.url);
        if (!safe) return '';
        return '<li><a class="geek-item" href="' + esc(safe) + '" target="_blank" rel="noopener noreferrer"><span class="g-title">' + esc(item.title) + '</span><span class="g-desc">' + esc(item.desc) + '</span></a></li>';
      }).join('');
      if (source) source.textContent = sourceText;
    }
    let settled = false;
    const fallbackTimer = setTimeout(() => {
      if (settled) return;
      paint(window.NexusData.GITHUB || [], '公开接口较慢，先显示精选入口');
    }, 1200);
    try {
      const items = await window.NexusData.getGeek();
      settled = true;
      clearTimeout(fallbackTimer);
      paint(items, '来源：' + (items[0] && items[0].source ? items[0].source : '公开信号') + ' · ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {
      settled = true;
      clearTimeout(fallbackTimer);
      paint(window.NexusData.GITHUB || [], '公开接口暂不可用，显示精选入口');
    }
  }

  function initWeather() {
    const city = $('weatherCity');
    const temp = $('weatherTemp');
    const desc = $('weatherDesc');
    const detail = $('weatherDetail');
    async function refresh() {
      temp.textContent = '--'; desc.textContent = '加载中'; detail.textContent = '正在请求公开天气接口…';
      const slowTimer = setTimeout(() => {
        temp.textContent = '24°C'; desc.textContent = '多云 · 演示'; detail.textContent = '天气接口较慢，先显示演示数据；返回后会自动更新。';
      }, 1200);
      try {
        const w = await window.NexusData.getWeather();
        clearTimeout(slowTimer);
        city.textContent = w.area || w.city;
        temp.textContent = w.temp;
        desc.textContent = w.desc + (w.demo ? ' · 演示' : '');
        const pos = w.citySource === 'manual' ? '手动城市' : w.citySource === 'auto' ? '自动定位' : w.citySource === 'default' ? '默认城市（定位失败）' : '';
        detail.textContent = '体感 ' + w.feels + ' · 湿度 ' + w.humidity + ' · 风速 ' + w.wind + (pos ? ' · ' + pos : '') + (w.offline ? ' · 缓存/演示回退' : '');
      } catch (e) {
        clearTimeout(slowTimer);
        temp.textContent = '24°C'; desc.textContent = '多云 · 演示'; detail.textContent = '天气服务暂不可用，显示演示数据。';
      }
    }
    refresh();
    function closeCity() {
      $('cityOverlay').hidden = true;
      if (cityRelease) { cityRelease(); cityRelease = null; }
    }
    function openCity() {
      try { $('cityInput').value = localStorage.getItem('nexus.v8.weather.city') || ''; } catch (e) {}
      if (cityRelease) { cityRelease(); cityRelease = null; }
      $('cityOverlay').hidden = false;
      setTimeout(() => $('cityInput').focus(), 30);
      cityRelease = window.Nexus.trapFocus($('cityOverlay').querySelector('.modal'));
    }
    $('editCity').addEventListener('click', openCity);
    $('closeCity').addEventListener('click', closeCity);
    $('cityOverlay').addEventListener('mousedown', (e) => { if (e.target === $('cityOverlay')) closeCity(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('cityOverlay').hidden) closeCity(); });
    $('saveCity').addEventListener('click', () => {
      const v = $('cityInput').value.trim();
      try { localStorage.setItem('nexus.v8.weather.city', v); } catch (e) {}
      closeCity();
      refresh();
      window.Nexus.toast('天气城市已更新', 'ok');
    });
    $('cityInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('saveCity').click(); });
  }

  async function initFinance() {
    const badge = $('financeBadge');
    const source = $('financeSource');
    const refreshBtn = $('financeRefresh');
    const META = { live: '实时', cache: '缓存', demo: '演示' };
    const DEMO = { usd: 7.08, btc: 68240, gold: 2658, usdDelta: '—', btcDelta: '—', goldDelta: '—', source: 'demo', updated: Date.now(), demo: true, metrics: { usd: 'demo', btc: 'demo', gold: 'demo' } };
    function paint(data) {
      if (!data) return;
      $('fxUsd').textContent = Number(data.usd).toFixed(2);
      $('fxBtc').textContent = Math.round(Number(data.btc)).toLocaleString('en-US');
      $('fxGold').textContent = Math.round(Number(data.gold)).toLocaleString('en-US');
      const metrics = data.metrics || { usd: data.source === 'live' ? 'live' : 'demo', btc: data.source === 'live' ? 'live' : 'demo', gold: data.source === 'live' ? 'live' : 'demo' };
      [['fxUsdSrc', 'usd'], ['fxBtcSrc', 'btc'], ['fxGoldSrc', 'gold']].forEach(pair => {
        const el = $(pair[0]);
        if (!el) return;
        const key = metrics[pair[1]] || 'demo';
        el.textContent = META[key];
        el.className = 'src ' + key;
      });
      const d1 = data.usdDelta || '—';
      const d2 = data.btcDelta || '—';
      const d3 = data.goldDelta || '—';
      $('fxUsdDelta').textContent = d1; $('fxUsdDelta').className = d1.indexOf('-') === 0 ? 'down' : '';
      $('fxBtcDelta').textContent = d2; $('fxBtcDelta').className = d2.indexOf('-') === 0 ? 'down' : '';
      $('fxGoldDelta').textContent = d3; $('fxGoldDelta').className = d3.indexOf('-') === 0 ? 'down' : '';
      const allLive = metrics.usd === 'live' && metrics.btc === 'live' && metrics.gold === 'live';
      const anyLive = metrics.usd === 'live' || metrics.btc === 'live' || metrics.gold === 'live';
      let state = 'DEMO';
      if (allLive) state = 'LIVE';
      else if (anyLive) state = 'PARTIAL';
      else if (data.source === 'cache' || metrics.usd === 'cache' || metrics.btc === 'cache' || metrics.gold === 'cache') state = 'CACHE';
      if (badge) badge.textContent = state;
      if (source) {
        const parts = ['USD ' + META[metrics.usd || 'demo'], 'BTC ' + META[metrics.btc || 'demo'], 'XAU ' + META[metrics.gold || 'demo']];
        source.textContent = '逐项来源：' + parts.join(' · ') + ' · ' + new Date(data.updated || Date.now()).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      }
    }
    async function refresh(force) {
      if (refreshBtn) { refreshBtn.disabled = true; refreshBtn.textContent = force ? '刷新中' : '同步中'; }
      // 公开行情接口在弱网下可能等待数秒；先给演示值，真实数据回来后再覆盖，避免整张卡一直显示“同步中—”。
      const slowTimer = setTimeout(() => paint(DEMO), 900);
      try {
        const data = await window.NexusData.getFinance(!!force);
        clearTimeout(slowTimer);
        paint(data);
      } catch (e) {
        clearTimeout(slowTimer);
        paint(DEMO);
      } finally {
        if (refreshBtn) { refreshBtn.disabled = false; refreshBtn.textContent = '刷新行情'; }
      }
    }
    await refresh(false);
    function clock() {
      const now = new Date();
      $('financeClock').textContent = now.toLocaleTimeString('zh-CN', { hour12: false, timeZone: 'Asia/Shanghai' });
    }
    clock();
    setInterval(() => { if (document.hidden) return; clock(); }, 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) clock(); });
    if (refreshBtn) refreshBtn.addEventListener('click', () => refresh(true));
  }

  document.addEventListener('DOMContentLoaded', () => {
    initGeek();
    initWeather();
    initFinance();
    $('newsTabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.tab-btn');
      if (btn && btn.dataset.tab) switchTab(btn.dataset.tab);
    });
    $('newsTabs').addEventListener('keydown', focusTabByKey);
    $('newsRefresh').addEventListener('click', () => load(true));
    const more = $('newsMore');
    if (more) more.addEventListener('click', () => { expanded = !expanded; render(); });
    $('drawerClose').addEventListener('click', closeDrawer);
    $('drawerMask').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
    $('drawerRead').addEventListener('click', () => {
      if (!currentItem) return;
      const safe = window.Nexus.safeUrl(currentItem.url);
      if (!safe) { window.Nexus.toast('该条目没有可用原文链接', 'error'); return; }
      window.Nexus.openExternal(safe, '原文');
    });
    $('drawerCopy').addEventListener('click', async () => {
      if (!currentItem) return;
      const ok = await window.Nexus.copyText(currentItem.title);
      window.Nexus.toast(ok ? '标题已复制' : '复制失败', ok ? 'ok' : 'error');
    });
    const fav = $('drawerFav');
    if (fav) fav.addEventListener('click', () => {
      if (!currentItem || !window.Nexus.favorites) return;
      const on = window.Nexus.favorites.toggle('intel', currentIntelId, {
        title: currentItem.title,
        sub: activeTab + ' · ' + (currentItem.hot || '热榜'),
        href: 'news.html'
      });
      if (on) window.Nexus.settleExp('收藏情报', 1, { key: 'favorite-intel:' + currentIntelId, dailyLimit: 3, silent: true });
      paintFavorite();
      window.Nexus.toast(on ? '已收藏这条情报' : '已取消收藏', 'ok');
    });
    $('drawerAi').addEventListener('click', () => {
      if (!currentItem) return;
      location.href = 'ai.html?ask=' + encodeURIComponent('请解释这条热榜的背景、为何值得关注，以及可能影响谁：' + currentItem.title);
    });
    load(false, true);
  });
})();
