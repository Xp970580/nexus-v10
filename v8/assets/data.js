/* ============================================================
   NEXUS V9 · 数据适配层
   热榜（vvhan 主源 / codelife 备用源）、天气
   金融、极客前沿、节假日：公开 API + 缓存/回退
   ============================================================ */
(function () {
  'use strict';
  const HOT_API = 'https://api.vvhan.com/api/hotlist/all';
  const BACKUP_API = 'https://api.codelife.cc/api/top/list?lang=cn';
  const BACKUP_IDS = { weibo: 'KqndgxeLl9', zhihu: 'mproPpoq6O', bili: '74KvxwokxM' };
  const CACHE_KEY = 'nexus.v8.hot.cache';
  const CACHE_TTL = 25 * 60 * 1000;
  const WEATHER_CACHE = 'nexus.v8.weather.cache';
  const AUTO_CITY_KEY = 'nexus.v8.weather.city.auto';
  const AUTO_CITY_TTL = 6 * 60 * 60 * 1000;
  const TABS = ['weibo', 'zhihu', 'bili'];

  const FALLBACK = {
    weibo: [
      { title: '年轻人开始把 AI 当作第二大脑', hot: '6.8万', url: 'https://s.weibo.com/top/summary' },
      { title: '开源社区发布新一代轻量模型', hot: '5.2万', url: 'https://github.com/trending' },
      { title: '城市夜跑路线成为社交新入口', hot: '4.6万', url: 'https://s.weibo.com/top/summary' },
      { title: '数字极简主义回到主流视野', hot: '3.9万', url: 'https://sspai.com/' },
      { title: '本周科技圈值得关注的五件事', hot: '3.1万', url: 'https://www.36kr.com/' },
      { title: '年轻人重新发现纸质笔记', hot: '2.8万', url: 'https://sspai.com/' },
      { title: '浏览器正在变成操作系统', hot: '2.4万', url: 'https://www.theverge.com/' },
      { title: '低代码工具的下一站在哪里', hot: '2.1万', url: 'https://www.infoq.cn/' },
      { title: '独立开发者的周末项目清单', hot: '1.9万', url: 'https://indiehackers.com/' },
      { title: '如何设计一个耐用的个人主页', hot: '1.7万', url: 'https://sspai.com/' },
      { title: '数字花园与个人知识管理', hot: '1.5万', url: 'https://sspai.com/' },
      { title: '把生活整理成一套系统', hot: '1.3万', url: 'https://sspai.com/' },
      { title: '开源硬件的入门门槛正在降低', hot: '1.1万', url: 'https://hackaday.com/' },
      { title: '效率工具的真正价值是什么', hot: '9800', url: 'https://sspai.com/' },
      { title: '周五晚上的城市观察笔记', hot: '8600', url: 'https://s.weibo.com/top/summary' }
    ],
    zhihu: [
      { title: '如何评价最新发布的开源大模型？', hot: '8.2万', url: 'https://www.zhihu.com/hot' },
      { title: '程序员如何建立自己的知识体系？', hot: '6.4万', url: 'https://www.zhihu.com/hot' },
      { title: '有哪些让人相见恨晚的效率工具？', hot: '5.7万', url: 'https://www.zhihu.com/hot' },
      { title: '为什么越来越多人开始做独立开发？', hot: '4.9万', url: 'https://www.zhihu.com/hot' },
      { title: '怎样设计一个真正好用的个人网站？', hot: '4.1万', url: 'https://www.zhihu.com/hot' },
      { title: '学习编程最容易忽略的是什么？', hot: '3.5万', url: 'https://www.zhihu.com/hot' },
      { title: '有哪些值得长期坚持的小习惯？', hot: '3.0万', url: 'https://www.zhihu.com/hot' },
      { title: '数字游民的真实生活是什么样？', hot: '2.7万', url: 'https://www.zhihu.com/hot' },
      { title: '如何判断一个工具是否值得用？', hot: '2.3万', url: 'https://www.zhihu.com/hot' },
      { title: '信息过载时代如何保持专注？', hot: '2.0万', url: 'https://www.zhihu.com/hot' },
      { title: '开源项目维护者的一天', hot: '1.8万', url: 'https://www.zhihu.com/hot' },
      { title: '为什么说隐私是产品设计的一部分？', hot: '1.5万', url: 'https://www.zhihu.com/hot' },
      { title: '普通人如何开始做个人品牌？', hot: '1.3万', url: 'https://www.zhihu.com/hot' },
      { title: '有哪些反直觉的学习方法？', hot: '1.1万', url: 'https://www.zhihu.com/hot' },
      { title: '如何给自己做一次年度复盘？', hot: '9800', url: 'https://www.zhihu.com/hot' }
    ],
    bili: [
      { title: '我用一周时间做了一个个人 WebOS', hot: '7.4万', url: 'https://www.bilibili.com/' },
      { title: '从零理解浏览器渲染原理', hot: '6.1万', url: 'https://www.bilibili.com/' },
      { title: '开源软件如何改变普通人的生活', hot: '5.3万', url: 'https://www.bilibili.com/' },
      { title: '一个人可以做出多完整的网站', hot: '4.8万', url: 'https://www.bilibili.com/' },
      { title: '极客桌面改造计划 2026', hot: '4.2万', url: 'https://www.bilibili.com/' },
      { title: '不用框架也能写出好前端', hot: '3.8万', url: 'https://www.bilibili.com/' },
      { title: '把旧电脑变成家庭服务器', hot: '3.2万', url: 'https://www.bilibili.com/' },
      { title: '信息管理的极简实践', hot: '2.9万', url: 'https://www.bilibili.com/' },
      { title: '我的离线优先工作流', hot: '2.6万', url: 'https://www.bilibili.com/' },
      { title: '数字花园搭建实录', hot: '2.2万', url: 'https://www.bilibili.com/' },
      { title: '一个下午做出赛博朋克主页', hot: '1.9万', url: 'https://www.bilibili.com/' },
      { title: '为什么我开始写技术博客', hot: '1.6万', url: 'https://www.bilibili.com/' },
      { title: '效率工具年度盘点', hot: '1.4万', url: 'https://www.bilibili.com/' },
      { title: '用代码给生活加一点仪式感', hot: '1.2万', url: 'https://www.bilibili.com/' },
      { title: '独立开发者的失败复盘', hot: '1.0万', url: 'https://www.bilibili.com/' }
    ]
  };

  function timeoutFetch(url, ms) {
    return new Promise((resolve, reject) => {
      const controller = new AbortController();
      const timer = setTimeout(() => { controller.abort(); reject(new Error('请求超时')); }, ms || 7000);
      fetch(url, { signal: controller.signal, cache: 'no-store', headers: { 'Accept': 'application/json' } })
        .then(res => {
          clearTimeout(timer);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(data => resolve(data))
        .catch(err => { clearTimeout(timer); reject(err); });
    });
  }

  function normalizeItem(item, index) {
    if (!item) return null;
    const title = String(item.title || item.name || item.word || item.keyword || item.content || '').trim();
    if (!title) return null;
    const rawHot = item.hot != null ? item.hot : (item.heat != null ? item.heat : (item.hotValue != null ? item.hotValue : item.num));
    let hot = '';
    if (rawHot != null && String(rawHot).trim() !== '') {
      hot = typeof rawHot === 'number' ? rawHot.toLocaleString('zh-CN') : String(rawHot).trim();
    }
    const url = String(item.url || item.link || item.mobilUrl || item.mobileUrl || item.mobilurl || '').trim();
    return { title, hot: hot || '热门', url, rank: index };
  }

  function normalizeVvhan(payload) {
    const root = payload && payload.data != null ? payload.data : payload;
    const out = {};
    TABS.forEach(tab => {
      let val = root ? root[tab === 'bili' ? 'bili' : tab] : null;
      if (!Array.isArray(val) && root && Array.isArray(root[tab === 'bili' ? 'bilibili' : tab])) val = root[tab === 'bili' ? 'bilibili' : tab];
      if (val && Array.isArray(val.data)) val = val.data;
      if (val && Array.isArray(val.list)) val = val.list;
      out[tab] = Array.isArray(val) ? val.slice(0, 15).map(normalizeItem).filter(Boolean) : [];
    });
    return out;
  }

  function normalizeCodelife(payload, tab) {
    const list = payload && Array.isArray(payload.data) ? payload.data : (payload && Array.isArray(payload.list) ? payload.list : []);
    return list.slice(0, 15).map(normalizeItem).filter(Boolean).map((x, i) => ({ ...x, rank: i, url: x.url || '' }));
  }

  function hasData(data) {
    return !!data && TABS.some(t => Array.isArray(data[t]) && data[t].length);
  }

  function readCache(allowStale) {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      if (!obj || !obj.data || !obj.ts) return null;
      if (!allowStale && Date.now() - Number(obj.ts) > CACHE_TTL) return null;
      return obj;
    } catch (e) { return null; }
  }

  function writeCache(data, source, tabSources) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data, source, tabSources: tabSources || null }));
    } catch (e) {}
  }

  function firstFulfilled(promises) {
    return new Promise((resolve, reject) => {
      let pending = promises.length;
      let lastError = null;
      if (!pending) { reject(new Error('没有可用数据源')); return; }
      promises.forEach(p => p.then(resolve).catch(err => {
        lastError = err;
        pending -= 1;
        if (!pending) reject(lastError || new Error('所有数据源均失败'));
      }));
    });
  }

  // 首屏只读本机缓存/回退，不发网络请求；手动“同步”才走 loadHot(true)。
  function loadHotCached() {
    const cached = readCache(true);
    if (cached && hasData(cached.data)) {
      return { data: cached.data, source: 'cache', updated: cached.ts, stale: true, cacheOnly: true, tabSources: cached.tabSources || null };
    }
    const tabSources = {};
    TABS.forEach(tab => { tabSources[tab] = 'fallback'; });
    return { data: FALLBACK, source: 'fallback', updated: Date.now(), stale: true, demo: true, cacheOnly: true, tabSources };
  }

  async function loadHot(force) {    if (!force) {
      const cached = readCache();
      if (cached && hasData(cached.data)) {
        return { data: cached.data, source: 'cache', updated: cached.ts, stale: true, tabSources: cached.tabSources || null };
      }
    }
    // 离线时直接使用过期缓存，避免在断网状态下连续等待多个接口超时。
    if (!navigator.onLine) {
      const stale = readCache(true);
      if (stale && hasData(stale.data)) {
        return { data: stale.data, source: 'cache', updated: stale.ts, stale: true, offline: true, tabSources: stale.tabSources || null };
      }
    }
    function loadBackup() {
      // 备用源按标签并行请求：最坏等待时间从一个标签串行累加降为单次超时。
      return Promise.all(TABS.map(async tab => {
        try {
          const payload = await timeoutFetch(BACKUP_API + '&id=' + encodeURIComponent(BACKUP_IDS[tab]), 6500);
          return { tab, list: normalizeCodelife(payload, tab) };
        } catch (e) {
          return { tab, list: [] };
        }
      })).then(results => {
        const backup = {};
        let got = false;
        results.forEach(item => {
          if (item.list.length) { backup[item.tab] = item.list; got = true; }
        });
        if (!got) throw new Error('备用源无有效数据');
        const missing = TABS.filter(tab => !(backup[tab] && backup[tab].length));
        const merged = {};
        const tabSources = {};
        TABS.forEach(tab => {
          if (backup[tab] && backup[tab].length) {
            merged[tab] = backup[tab];
            tabSources[tab] = 'backup';
          } else {
            merged[tab] = FALLBACK[tab];
            tabSources[tab] = 'fallback';
          }
        });
        return { data: merged, source: 'backup', updated: Date.now(), stale: false, partial: missing.length > 0, tabSources };
      });
    }
    // 先走 codelife：当前网络环境下可用，且能避免主源域名解析失败在控制台留下
    // ERR_NAME_NOT_RESOLVED。只有 codelife 整体失败时才回退到 vvhan。
    const backupTask = loadBackup();
    try {
      const result = await backupTask;
      writeCache(result.data, result.source, result.tabSources);
      return result;
    } catch (backupError) {
      const primaryTask = timeoutFetch(HOT_API, 5500).then(payload => {
        const data = normalizeVvhan(payload);
        if (!hasData(data)) throw new Error('主源无有效数据');
        const tabSources = {};
        TABS.forEach(tab => { tabSources[tab] = 'primary'; });
        return { data, source: 'primary', updated: Date.now(), stale: false, tabSources };
      });
      try {
        const result = await primaryTask;
        writeCache(result.data, result.source, result.tabSources);
        return result;
      } catch (primaryError) {
        const cached = readCache(true);
        if (cached && hasData(cached.data)) {
          return { data: cached.data, source: 'cache', updated: cached.ts, stale: true, offline: !navigator.onLine, tabSources: cached.tabSources || null };
        }
        const tabSources = {};
        TABS.forEach(tab => { tabSources[tab] = 'fallback'; });
        return { data: FALLBACK, source: 'fallback', updated: Date.now(), stale: true, demo: true, tabSources };
      }
    }
  }

  async function getWeather() {
    let city = '';
    let citySource = 'default';
    try { city = localStorage.getItem('nexus.v8.weather.city') || ''; } catch (e) {}
    if (city) {
      citySource = 'manual';
    } else {
      // 自动定位结果缓存 6 小时，避免每次刷新都请求第三方 IP 地理接口。
      try {
        const auto = JSON.parse(localStorage.getItem(AUTO_CITY_KEY) || 'null');
        if (auto && auto.city && Date.now() - Number(auto.ts || 0) < AUTO_CITY_TTL) {
          city = String(auto.city);
          citySource = 'auto-cache';
        }
      } catch (e) {}
      if (!city) {
        try {
          const geo = await timeoutFetch('https://get.geojs.io/v1/ip/geo.json', 5000);
          city = geo && (geo.city || geo.region || geo.country) ? String(geo.city || geo.region || geo.country) : '';
          if (city) {
            citySource = 'auto';
            try { localStorage.setItem(AUTO_CITY_KEY, JSON.stringify({ city: city, ts: Date.now() })); } catch (e) {}
          }
        } catch (e) { city = ''; }
      }
    }
    if (!city) { city = 'Beijing'; citySource = 'default'; }
    // 缓存按城市隔离，避免定位失败时把上一个城市的天气当成当前城市。
    const cacheKey = WEATHER_CACHE + '.' + encodeURIComponent(city.toLowerCase());
    function readCityCache() {
      try {
        const own = JSON.parse(localStorage.getItem(cacheKey) || 'null');
        if (own && own.temp) return own;
        const legacy = JSON.parse(localStorage.getItem(WEATHER_CACHE) || 'null');
        if (legacy && legacy.temp && String(legacy.city || '').toLowerCase() === city.toLowerCase()) return legacy;
      } catch (err) {}
      return null;
    }
    try {
      const payload = await timeoutFetch('https://wttr.in/' + encodeURIComponent(city) + '?format=j1', 6500);
      const cur = payload && payload.current_condition && payload.current_condition[0];
      if (!cur) throw new Error('天气数据为空');
      const area = (payload.nearest_area && payload.nearest_area[0]) || {};
      const result = {
        city: city,
        area: area.areaName && area.areaName[0] ? area.areaName[0].value : city,
        temp: cur.temp_C != null ? cur.temp_C + '°C' : '—',
        feels: cur.FeelsLikeC != null ? cur.FeelsLikeC + '°C' : '—',
        desc: cur.weatherDesc && cur.weatherDesc[0] ? cur.weatherDesc[0].value : '天气数据',
        humidity: cur.humidity != null ? cur.humidity + '%' : '—',
        wind: cur.windspeedKmph != null ? cur.windspeedKmph + ' km/h' : '—',
        citySource: citySource,
        updated: Date.now()
      };
      try { localStorage.setItem(cacheKey, JSON.stringify(result)); } catch (e) {}
      return result;
    } catch (e) {
      const cached = readCityCache();
      if (cached && cached.temp) return Object.assign({}, cached, { citySource: citySource, offline: true });
      return {
        city: city, area: city, temp: '—', feels: '—', desc: '天气暂不可用 · 未获取到实时数据',
        humidity: '—', wind: '—', citySource: citySource, offline: true, demo: true
      };
    }
  }

  const GITHUB = [
    { title: 'Trending repositories', desc: 'GitHub 每日趋势榜', url: 'https://github.com/trending' },
    { title: 'V2EX 最新讨论', desc: '中文技术社区热帖', url: 'https://www.v2ex.com/?tab=hot' },
    { title: 'Hacker News', desc: '全球极客新闻源', url: 'https://news.ycombinator.com/' },
    { title: 'CISA 安全公告', desc: '官方网络安全通告', url: 'https://www.cisa.gov/news-events/cybersecurity-advisories' },
    { title: '36氪 · 科技', desc: '商业与科技动态', url: 'https://www.36kr.com/' }
  ];

  const FINANCE_CACHE = 'nexus.v8.finance.cache';
  const HOLIDAY_CACHE = 'nexus.v8.holiday.cache';
  const FINANCE_TTL = 10 * 60 * 1000;

  function readJSON(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function todayStart() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }
  function fallbackHoliday() {
    const now = new Date();
    const fixed = [
      { name: '元旦', month: 1, day: 1 },
      { name: '妇女节', month: 3, day: 8 },
      { name: '劳动节', month: 5, day: 1 },
      { name: '儿童节', month: 6, day: 1 },
      { name: '建党节', month: 7, day: 1 },
      { name: '建军节', month: 8, day: 1 },
      { name: '教师节', month: 9, day: 10 },
      { name: '国庆节', month: 10, day: 1 }
    ];
    let best = null;
    for (let year = now.getFullYear(); year <= now.getFullYear() + 1; year++) {
      fixed.forEach(h => {
        const d = new Date(year, h.month - 1, h.day);
        if (d >= todayStart() && (!best || d < best.date)) best = { name: h.name, date: d };
      });
    }
    if (!best) best = { name: '元旦', date: new Date(now.getFullYear() + 1, 0, 1) };
    return {
      name: best.name,
      date: best.date.toISOString().slice(0, 10),
      days: Math.max(0, Math.ceil((best.date - todayStart()) / 86400000)),
      source: 'fallback'
    };
  }
  async function getNextHoliday() {
    const cached = readJSON(HOLIDAY_CACHE);
    if (cached && cached.ts && Date.now() - cached.ts < 6 * 60 * 60 * 1000 && cached.data) return cached.data;
    try {
      const payload = await timeoutFetch('https://timor.tech/api/holiday/next', 6500);
      const h = payload && payload.holiday;
      if (!h || !h.name || !h.date) throw new Error('节日数据为空');
      const d = new Date(h.date + 'T00:00:00');
      if (isNaN(d.getTime())) throw new Error('节日日期无效');
      const result = {
        name: h.name,
        date: h.date,
        days: Math.max(0, Math.ceil((d - todayStart()) / 86400000)),
        source: 'live'
      };
      writeJSON(HOLIDAY_CACHE, { ts: Date.now(), data: result });
      return result;
    } catch (e) {
      return fallbackHoliday();
    }
  }

  function deltaText(prev, next) {
    const p = Number(prev), n = Number(next);
    if (!Number.isFinite(p) || !Number.isFinite(n) || p <= 0) return '—';
    const pct = ((n - p) / p) * 100;
    return (pct >= 0 ? '+' : '') + pct.toFixed(2) + '%';
  }

  async function getFinance(force) {
    const cached = readJSON(FINANCE_CACHE);
    if (!force && cached && cached.ts && Date.now() - cached.ts < FINANCE_TTL && cached.data) {
      const metrics = { usd: 'cache', btc: 'cache', gold: 'cache' };
      return Object.assign({}, cached.data, { source: 'cache', stale: true, metrics: metrics, partial: false, demo: false });
    }
    const prev = cached && cached.data ? cached.data : null;
    const jobs = await Promise.allSettled([
      timeoutFetch('https://open.er-api.com/v6/latest/USD', 6500),
      timeoutFetch('https://api.gateio.ws/api/v4/spot/tickers?currency_pair=BTC_USDT', 6500),
      timeoutFetch('https://api.gold-api.com/price/XAU', 6500)
    ]);
    const usdPayload = jobs[0].status === 'fulfilled' ? jobs[0].value : null;
    const btcPayload = jobs[1].status === 'fulfilled' ? jobs[1].value : null;
    const goldPayload = jobs[2].status === 'fulfilled' ? jobs[2].value : null;
    const usdLive = Number(usdPayload && usdPayload.rates && usdPayload.rates.CNY);
    const btcItem = Array.isArray(btcPayload) ? btcPayload[0] : null;
    const btcLive = Number(btcItem && btcItem.last);
    const goldLive = Number(goldPayload && goldPayload.price);
    const fallback = { usd: 7.08, btc: 68240, gold: 2658 };
    const usdOk = Number.isFinite(usdLive) && usdLive > 0;
    const btcOk = Number.isFinite(btcLive) && btcLive > 0;
    const goldOk = Number.isFinite(goldLive) && goldLive > 0;
    // 每个指标单独标注来源：某个接口失败时，其他指标仍可显示实时值，但不会整体伪装成 LIVE。
    const metrics = {
      usd: usdOk ? 'live' : (prev && prev.usd ? 'cache' : 'demo'),
      btc: btcOk ? 'live' : (prev && prev.btc ? 'cache' : 'demo'),
      gold: goldOk ? 'live' : (prev && prev.gold ? 'cache' : 'demo')
    };
    const data = {
      usd: usdOk ? usdLive : (prev && prev.usd) || fallback.usd,
      btc: btcOk ? btcLive : (prev && prev.btc) || fallback.btc,
      gold: goldOk ? goldLive : (prev && prev.gold) || fallback.gold,
      usdBtcPct: btcItem && btcItem.change_percentage != null
        ? (Number(btcItem.change_percentage) >= 0 ? '+' : '') + Number(btcItem.change_percentage).toFixed(2) + '%'
        : deltaText(prev && prev.usd, usdOk ? usdLive : null),
      usdDelta: deltaText(prev && prev.usd, usdOk ? usdLive : null),
      btcDelta: btcItem && btcItem.change_percentage != null
        ? (Number(btcItem.change_percentage) >= 0 ? '+' : '') + Number(btcItem.change_percentage).toFixed(2) + '%'
        : deltaText(prev && prev.btc, btcOk ? btcLive : null),
      goldDelta: deltaText(prev && prev.gold, goldOk ? goldLive : null),
      updated: Date.now(),
      metrics: metrics,
      partial: (usdOk || btcOk || goldOk) && !(usdOk && btcOk && goldOk),
      demo: !(usdOk || btcOk || goldOk)
    };
    if (usdOk || btcOk || goldOk) writeJSON(FINANCE_CACHE, { ts: Date.now(), data: data });
    if (!usdOk && !btcOk && !goldOk && prev) {
      return Object.assign({}, prev, {
        source: 'cache', stale: true, demo: false,
        metrics: { usd: 'cache', btc: 'cache', gold: 'cache' }, partial: false
      });
    }
    const source = data.demo ? 'fallback' : (usdOk && btcOk && goldOk) ? 'live' : 'partial';
    return Object.assign({}, data, { source: source });
  }

  async function getGeek() {
    try {
      const payload = await timeoutFetch('https://hn.algolia.com/api/v1/search?tags=front_page', 7000);
      const hits = payload && Array.isArray(payload.hits) ? payload.hits : [];
      if (!hits.length) throw new Error('HN 无数据');
      return hits.slice(0, 5).map(hit => ({
        title: hit.title || hit.story_title || 'Hacker News 条目',
        desc: 'HN · ' + (hit.points != null ? hit.points + ' points · ' : '') + (hit.author || 'community'),
        url: hit.url || ('https://news.ycombinator.com/item?id=' + hit.objectID),
        source: 'HN'
      }));
    } catch (e) {
      try {
        const payload = await timeoutFetch('https://api.github.com/search/repositories?q=created:%3E' + new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10) + '&sort=stars&order=desc&per_page=5', 7000);
        const items = payload && Array.isArray(payload.items) ? payload.items : [];
        if (!items.length) throw new Error('GitHub 无数据');
        return items.map(repo => ({
          title: repo.full_name,
          desc: (repo.language ? repo.language + ' · ' : '') + (repo.stargazers_count != null ? repo.stargazers_count.toLocaleString('en-US') + ' stars' : 'GitHub 仓库'),
          url: repo.html_url,
          source: 'GitHub'
        }));
      } catch (err) {
        return GITHUB.map(item => ({ title: item.title, desc: item.desc, url: item.url, source: '精选入口' }));
      }
    }
  }

  window.NexusData = {
    loadHot,
    loadHotCached,
    getWeather,
    getNextHoliday,
    getFinance,
    getGeek,
    FALLBACK,
    GITHUB,
    TABS,
    HOT_API,
    BACKUP_API
  };
})();
