/* NEXUS V10 · Service Worker（仅缓存同源静态资源） */
'use strict';

importScripts('./assets/version.js');
// 构建戳：由 tools/stamp-version.ps1 写入。
// 浏览器判断 SW 是否更新只看 sw.js 自身字节，所以版本号虽在 version.js，
// 这里仍要留一行随版本变化的戳，否则升版后 SW 不会重装、旧缓存也不会被清。
const BUILD_STAMP = '20261230d';
const VERSION = self.NEXUS_VERSION;
if (!VERSION) throw new Error('[NEXUS] version.js 未提供 NEXUS_VERSION');
const CACHE = 'nexus-v10-' + VERSION;
const BUILD = [
  './index.html',
  './news.html',
  './resources.html',
  './tools.html',
  './capabilities.html',
  './automation.html',
  './filelab.html',
  './datavault.html',
  './timeline.html',
  './community.html',
  './share.html',
  './workbench.html',
  './ai.html',
  './zen.html',
  './profile.html',
  './card.html',
  './about.html',
  './privacy.html',
  './404.html',
  './offline.html',
  './manifest.webmanifest',
  './lab.html',
  './games.html',
  './xq.html',
  './assets/xq.css',
  './assets/xq.js',
  './assets/style.css',
  './assets/plus.css',
  './assets/v9.css',
  './assets/v10.css',
  './assets/components.css',
  './assets/tokens.css',
  './assets/workshop.css',
  './assets/hub.css',
  './assets/timeline.css',
  './assets/resurface.css',
  './assets/share.css',
  './assets/identity.css',
  './assets/card.css',
  './assets/lab.css',
  './assets/games.css',
  './assets/core.js',
  './assets/version.js',
  './assets/plus.js',
  './assets/v9.js',
  './assets/capabilities.js',
  './assets/automation-recipes.js',
  './assets/automation.js',
  './assets/filelab.js',
  './assets/datavault.js',
  './assets/timeline.js',
  './assets/resurface-state.js',
  './assets/resurface.js',
  './assets/resurface-metrics.js',
  './assets/share.js',
  './assets/identity.js',
  './assets/card.js',
  './assets/data.js',
  './assets/home.js',
  './assets/lab.js',
  './assets/games.js',
  './assets/xiangqi-core.js',
  './assets/online-config.js',
  './assets/online.js',
  './assets/news.js',
  './assets/community.js',
  './assets/resources-data.js',
  './assets/resources.js',
  './assets/tools.js',
  './assets/workbench.js',
  './assets/ai.js',
  './assets/zen.js',
  './assets/profile.js',
  './assets/toolkit.js',
  './assets/pages/qrcode.js',
  './assets/pages/offline.js',
  './assets/pages/t-base64.js',
  './assets/pages/t-bmi.js',
  './assets/pages/t-color.js',
  './assets/pages/t-cron.js',
  './assets/pages/t-csv.js',
  './assets/pages/t-date.js',
  './assets/pages/t-hash.js',
  './assets/pages/t-inch.js',
  './assets/pages/t-json.js',
  './assets/pages/t-jwt.js',
  './assets/pages/t-markdown.js',
  './assets/pages/t-password.js',
  './assets/pages/t-random.js',
  './assets/pages/t-regex.js',
  './assets/pages/t-textdiff.js',
  './assets/pages/t-timestamp.js',
  './assets/pages/t-timezone.js',
  './assets/pages/t-unit.js',
  './assets/pages/t-url.js',
  './assets/vendor/qrcode.min.js',
  './assets/icon.svg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/apple-touch-icon.png',
  './tools/password.html',
  './tools/bmi.html',
  './tools/date.html',
  './tools/inch.html',
  './tools/random.html',
  './tools/json.html',
  './tools/csv.html',
  './tools/markdown.html',
  './tools/cron.html',
  './tools/base64.html',
  './tools/timestamp.html',
  './tools/color.html',
  './tools/regex.html',
  './tools/qrcode.html',
  './tools/textdiff.html',
  './tools/hash.html',
  './tools/timezone.html',
  './tools/unit.html',
  './tools/url.html',
  './tools/jwt.html'
];
const VERSIONED = BUILD.map(url => /\.(?:css|js)$/.test(url) ? url + '?v=' + VERSION : url);
const ASSETS = BUILD.concat(VERSIONED.filter(url => url.indexOf('?v=') !== -1));

// 子应用不阻塞安装：任意 NEXUS 页打开后，由 core.js 发消息在后台补齐。
// 这样首次离线直接进 xuanji 也有完整页面，安装阶段仍只预缓存主站资源。
const XUANJI_WARM = [
  './xuanji/index.html',
  './xuanji/xuanji.css?v=' + VERSION,
  './xuanji/xuanji.js?v=' + VERSION,
  './xuanji/xuanji-rest.js?v=' + VERSION
];

const CACHEABLE_PATH = /\.(?:html|css|js|json|webmanifest|png|svg|ico|webp|jpg|woff2?|ttf)$/;
const PRECACHE_BATCH = 6;

// 只缓存"站点自己的静态文件"与"当前版本的 ?v= 资源"。
// 任意查询串（分享页参数、utm、调试参数）一律不写缓存：既防止 Cache Storage 无限膨胀，
// 也避免把带用户数据的 URL 留存在缓存里。
function isCacheable(url) {
  if (url.origin !== self.location.origin) return false;
  const search = url.search;
  if (search && search !== '?v=' + VERSION) return false;
  return CACHEABLE_PATH.test(url.pathname);
}

async function precache(cache) {
  const results = [];
  for (let i = 0; i < ASSETS.length; i += PRECACHE_BATCH) {
    const batch = ASSETS.slice(i, i + PRECACHE_BATCH);
    results.push.apply(results, await Promise.allSettled(batch.map(url => cache.add(url))));
  }
  return results;
}

// 已缓存则跳过，避免每次开页都重复下载 670 KB。
async function warmXuanji() {
  const cache = await caches.open(CACHE);
  const results = await Promise.allSettled(XUANJI_WARM.map(async url => {
    const hit = await cache.match(url);
    if (hit) return;
    await cache.add(url);
  }));
  const failed = results.filter(r => r.status === 'rejected');
  if (failed.length) console.warn('[NEXUS] 玄机排盘后台缓存部分失败：', failed.length);
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(precache)
      .then(results => {
        const failed = results.filter(r => r.status === 'rejected');
        if (failed.length) console.warn('[NEXUS] SW 预缓存部分失败，已继续安装：', failed.length);
        return self.skipWaiting();
      })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      // 只清"本应用的历史版本"。同源下若还有别的应用/实验页留下的缓存，不该被顺手删掉。
      keys.filter(key => (key.indexOf('nexus-v9-') === 0 || key.indexOf('nexus-v10-') === 0) && key !== CACHE).map(key => caches.delete(key))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'WARM_XUANJI') return;
  event.waitUntil(warmXuanji());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    // 第三方 API / 外链不缓存，保持真实网络行为
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then(response => {
          if (response && response.status === 200 && isCacheable(url)) {
            const copy = response.clone();
            caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match(request)
          .then(hit => hit || caches.match('./offline.html') || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(hit => {
      if (hit) {
        // 先返回缓存，同时在后台刷新；版本号变化时新 URL 会直接走网络。
        if (isCacheable(url)) {
          fetch(request).then(response => {
            if (response && response.status === 200 && response.type !== 'opaque') {
              const copy = response.clone();
              caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
            }
          }).catch(() => {});
        }
        return hit;
      }
      return fetch(request).then(response => {
        if (!response || response.status !== 200 || response.type === 'opaque') return response;
        if (isCacheable(url)) {
          const copy = response.clone();
          caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
        }
        return response;
      }).catch(() => caches.match('./offline.html') || caches.match('./index.html'));
    })
  );
});

