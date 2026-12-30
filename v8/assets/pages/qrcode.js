/* NEXUS V9 · 二维码工具：库已本地打包到 assets/vendor，不依赖 CDN；
   本文件替代原来的页面内联脚本，便于以后收紧 CSP。 */
(function () {
  'use strict';

  function boot() {
    const $ = id => document.getElementById(id);
    const textEl = $('qrText');
    const stage = $('qrCanvas');
    const status = $('qrStatus');
    if (!textEl || !stage || !status) return;

    let qr = null;
    let credited = false;

    function setStatus(text, kind) {
      status.textContent = text;
      status.style.color = kind === 'error' ? 'var(--v9-danger)' : kind === 'ok' ? 'var(--v9-ok)' : '';
    }
    function credit() {
      if (!credited && window.Nexus) { credited = true; window.Nexus.addExp(8, '生成二维码'); }
    }
    function available() {
      return typeof window.QRCode !== 'undefined';
    }
    function make() {
      const text = textEl.value.trim();
      if (!text) {
        setStatus('先输入要生成二维码的内容。', 'error');
        textEl.focus();
        return;
      }
      if (!available()) {
        setStatus('本地二维码库未加载：请刷新页面；若是自建部署，确认 assets/vendor/qrcode.min.js 已上传。', 'error');
        return;
      }
      const size = parseInt($('qrSize').value, 10) || 320;
      const levels = { L: QRCode.CorrectLevel.L, M: QRCode.CorrectLevel.M, Q: QRCode.CorrectLevel.Q, H: QRCode.CorrectLevel.H };
      stage.innerHTML = '';
      try {
        qr = new QRCode(stage, {
          text: text,
          width: size,
          height: size,
          colorDark: '#05070d',
          colorLight: '#f4fbff',
          correctLevel: levels[$('qrLevel').value] || QRCode.CorrectLevel.M
        });
        $('qrDownload').disabled = false;
        setStatus('已生成 ' + size + 'px 二维码。内容只在本机处理，库文件也不联网。', 'ok');
        credit();
      } catch (e) {
        qr = null;
        $('qrDownload').disabled = true;
        stage.innerHTML = '<span class="empty">生成失败</span>';
        setStatus('生成失败：' + (e.message || '内容可能过长'), 'error');
      }
    }
    function download() {
      if (!qr) return;
      const canvas = stage.querySelector('canvas');
      if (!canvas) {
        setStatus('当前浏览器没有生成可下载的画布。', 'error');
        return;
      }
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'nexus-qr-' + Date.now() + '.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setStatus('PNG 已开始下载。', 'ok');
    }

    $('qrMake').addEventListener('click', make);
    $('qrDownload').addEventListener('click', download);
    $('qrClear').addEventListener('click', function () {
      textEl.value = '';
      qr = null;
      $('qrDownload').disabled = true;
      stage.innerHTML = '<span class="empty">二维码会显示在这里</span>';
      setStatus('已清空。');
      textEl.focus();
    });
    textEl.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        make();
      }
    });

    if (!available()) {
      setStatus('本地二维码库未加载，请刷新页面；离线时也能用，前提是首次加载时已缓存该库文件。', 'error');
    }
  }

  if (document.readyState === 'complete') setTimeout(boot, 0);
  else document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }, { once: true });
})();
