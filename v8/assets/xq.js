/* 手机象棋支招器更新页：实时读取 version.json，优先从本站 Netlify CDN 下载单文件 APK（兼容旧分片清单） */
(function () {
  'use strict';

  var FALLBACK_VERSION = '0.5.10';
  var FALLBACK_APK_URL = 'https://likui-god.netlify.app/downloads/xiangqi/xiangqi-helper.apk';
  var staticInfo = {
    versionName: FALLBACK_VERSION,
    apkParts: [],
    apkUrl: FALLBACK_APK_URL,
    size: 53337078
  };
  var latestInfo = null;
  var busy = false;

  function find(id) { return document.getElementById(id); }

  function setLive(text, cls) {
    var live = find('xqLive');
    if (!live) return;
    live.textContent = text;
    live.classList.remove('is-ok', 'is-warn');
    if (cls) live.classList.add(cls);
  }

  function formatSize(bytes) {
    if (!bytes || bytes < 1024) return bytes + ' 字节';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  function resolvePart(part) {
    if (/^https?:\/\//i.test(part)) return part;
    var manifestUrl = new URL('downloads/xiangqi/version.json', window.location.href);
    return new URL(part, manifestUrl).href;
  }

  function partsOf(info) {
    if (info && Array.isArray(info.apkParts) && info.apkParts.length) return info.apkParts.slice();
    if (info && info.apkUrl) return [info.apkUrl];
    return [];
  }

  async function refresh() {
    try {
      var res = await fetch('downloads/xiangqi/version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var info = await res.json();
      if (!info || !info.versionName || partsOf(info).length === 0) throw new Error('version.json 字段不完整');
      latestInfo = info;

      var version = String(info.versionName);
      var versionEl = find('xqVersion');
      if (versionEl) versionEl.textContent = version;

      var codeEl = find('xqCode');
      if (codeEl && info.versionCode) codeEl.textContent = String(info.versionCode);

      var dateEl = find('xqDate');
      if (dateEl && info.publishedAt) dateEl.textContent = String(info.publishedAt);

      var notesEl = find('xqNotes');
      if (notesEl && info.notes) notesEl.textContent = String(info.notes);

      // 网页下载完整包（含 NNUE 模型）；App 内更新走 version.json 的 apkUrl（有精简包时约 8MB）
      var displaySize = Number(info.fullSize || info.size || 0);
      var displayHash = String(info.fullSha256 || info.sha256 || '');

      var sizeEl = find('xqSize');
      if (sizeEl && displaySize) sizeEl.textContent = formatSize(displaySize) + '（' + displaySize.toLocaleString('zh-CN') + ' 字节）';

      var hashEl = find('xqHash');
      if (hashEl && displayHash) hashEl.textContent = displayHash;

      var dl = find('xqDownload');
      if (dl && displaySize) dl.textContent = '下载 APK（' + formatSize(displaySize) + '）';

      setLive('更新源在线 · 已读取 v' + version + '（网页提供完整包；App 内自动用精简更新包）', 'is-ok');
    } catch (err) {
      setLive('离线显示（无法读取实时更新源，显示静态版本信息）', 'is-warn');
    }
  }

  async function downloadApk() {
    if (busy) return;
    var btn = find('xqDownload');
    if (!btn) return;
    var original = btn.textContent;
    busy = true;
    btn.disabled = true;
    try {
      if (!latestInfo) {
        try { await refresh(); } catch (_) {}
      }
      var info = latestInfo || staticInfo;
      var parts = partsOf(info);
      if (!parts.length) throw new Error('没有可下载的安装包');
      var fileName = '象棋支招器-v' + String(info.versionName || FALLBACK_VERSION) + '.apk';
      var displaySize = Number(info.fullSize || info.size || 0);
      var fullUrl = info.fullApkUrl || info.apkUrl;

      // 单文件 APK：直接用浏览器原生下载完整安装包（包含 NNUE 模型），避免把大文件全读进内存再拼 Blob
      if (fullUrl && (!Array.isArray(info.apkParts) || info.apkParts.length === 0)) {
        var directUrl = resolvePart(fullUrl);
        var link = document.createElement('a');
        link.href = directUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setLive('已开始下载完整安装包 · 请到浏览器下载列表查看', 'is-ok');
        btn.textContent = '已开始下载 · 可再次点击重新下载';
        setTimeout(function () { if (!busy) btn.textContent = '下载 APK（' + formatSize(displaySize) + '）'; }, 5000);
        return;
      }

      var buffers = [];
      var total = 0;
      for (var i = 0; i < parts.length; i++) {
        btn.textContent = '正在下载分片 ' + (i + 1) + ' / ' + parts.length + '…';
        var res = await fetch(resolvePart(parts[i]));
        if (!res.ok) throw new Error('分片 ' + (i + 1) + ' 返回 HTTP ' + res.status);
        var buf = await res.arrayBuffer();
        buffers.push(buf);
        total += buf.byteLength;
        btn.textContent = '已下载 ' + formatSize(total) + '（' + (i + 1) + '/' + parts.length + '）…';
      }
      btn.textContent = '正在合并完整 APK…';
      var blob = new Blob(buffers, { type: 'application/vnd.android.package-archive' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = '象棋支招器-v' + String(info.versionName || FALLBACK_VERSION) + '.apk';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 120000);
      setLive('已生成安装包 · 共 ' + formatSize(total) + '，请到浏览器下载列表查看', 'is-ok');
      btn.textContent = '已开始下载 · 可再次点击重新下载';
      setTimeout(function () { if (!busy) btn.textContent = '下载 APK（' + formatSize(displaySize) + '）'; }, 5000);
    } catch (err) {
      var msg = err && err.message ? err.message : '网络错误';
      setLive('下载失败：' + msg, 'is-warn');
      btn.textContent = original;
    } finally {
      busy = false;
      btn.disabled = false;
    }
  }

  function boot() {
    var btn = find('xqDownload');
    if (btn) btn.addEventListener('click', downloadApk);
    refresh();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
