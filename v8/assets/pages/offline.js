/* NEXUS V9 · 离线页：从本机 Cache Storage 读出已缓存页面，给出可直接打开的入口。
   只读缓存清单，不读 localStorage，也不读取任何便签内容。 */
(function () {
  'use strict';

  const PAGES = [
    ['index.html', '首页'],
    ['news.html', '情报雷达'],
    ['resources.html', '资源导航'],
    ['tools.html', '极客工具'],
    ['games.html', '联机大厅'],
    ['timeline.html', '我的内容'],
    ['workbench.html', '文本工作台'],
    ['share.html', '只读分享'],
    ['ai.html', 'AI 外脑'],
    ['zen.html', '玄学'],
    ['profile.html', '个人中枢'],
    ['about.html', '关于'],
    ['privacy.html', '隐私']
  ];

  function boot() {
    const box = document.getElementById('offlineCacheList');
    const meta = document.getElementById('offlineCacheMeta');
    if (!box) return;

    function say(text) {
      box.innerHTML = '';
      const span = document.createElement('span');
      span.className = 'chips-label';
      span.textContent = text;
      box.appendChild(span);
    }

    if (!('caches' in window)) {
      say('当前浏览器不支持缓存查询，直接点上面的按钮即可。');
      return;
    }

    caches.keys().then(function (keys) {
      const mine = keys.filter(function (k) { return k.indexOf('nexus-v8-') === 0; }).sort().pop();
      if (!mine) {
        say('还没有缓存页面。联网后再访问一次，这里就会出现入口。');
        return null;
      }
      return caches.open(mine).then(function (cache) {
        return cache.keys().then(function (reqs) {
          const paths = reqs.map(function (r) {
            try { return new URL(r.url).pathname; } catch (e) { return ''; }
          }).filter(Boolean);
          const items = PAGES.filter(function (pair) {
            return paths.some(function (p) {
              return p.slice(-pair[0].length - 1) === '/' + pair[0] || p.slice(-pair[0].length) === pair[0];
            });
          });
          box.innerHTML = '';
          if (!items.length) {
            say('缓存里还没有可打开的页面。');
          } else {
            items.forEach(function (pair) {
              const a = document.createElement('a');
              a.className = 'chip';
              a.href = pair[0];
              a.textContent = pair[1];
              box.appendChild(a);
            });
          }
          // 顺便读出首页响应的 date 头，让用户知道这份缓存是什么时候的
          const firstPage = items.length ? items[0][0] : null;
          const whenPromise = firstPage
            ? cache.match(firstPage).then(function (res) {
              const d = res && res.headers ? res.headers.get('date') : '';
              if (!d) return '';
              const t = new Date(d);
              return isNaN(t.getTime()) ? '' : t.toLocaleString('zh-CN', { hour12: false });
            }).catch(function () { return ''; })
            : Promise.resolve('');
          return whenPromise.then(function (when) {
            if (meta) {
              meta.textContent = '共 ' + reqs.length + ' 个缓存条目（' + mine.replace('nexus-v8-', '') + '）' +
                (when ? ' · 最近缓存于 ' + when : '') +
                '；只含页面与脚本，不含便签内容。';
            }
            return null;
          });
        });
      });
    }).catch(function () {
      say('读取缓存清单失败，直接点上面的按钮即可。');
    });
  }

  if (document.readyState === 'complete') setTimeout(boot, 0);
  else document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }, { once: true });
})();
