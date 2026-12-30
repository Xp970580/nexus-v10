/* NEXUS V9 · shell interactions
   Only loaded by the six Phase 1 sample pages. The legacy pages keep
   their existing shell until Phase 2 migrates them. */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }

  function closeMore(except, restoreFocus) {
    document.querySelectorAll('.v9-more[open]').forEach(function (node) {
      if (node === except) return;
      var summary = node.querySelector('summary');
      node.removeAttribute('open');
      if (summary) summary.setAttribute('aria-expanded', 'false');
      // Esc 关闭时把焦点还给触发按钮，否则焦点会掉到 BODY；
      // 点击页面别处关闭时不抢焦点，避免把用户刚点到的元素顶掉。
      if (restoreFocus && summary) summary.focus();
    });
  }

  function initMoreMenu() {
    // details 的 toggle 不冒泡，用捕获阶段同步 aria-expanded，让 SR 能读出展开/关闭态。
    document.addEventListener('toggle', function (e) {
      var node = e.target;
      if (!node || !node.classList || !node.classList.contains('v9-more')) return;
      var summary = node.querySelector('summary');
      if (summary) summary.setAttribute('aria-expanded', node.hasAttribute('open') ? 'true' : 'false');
    }, true);
    document.addEventListener('click', function (e) {
      var more = e.target.closest ? e.target.closest('.v9-more') : null;
      if (!more) closeMore(null);
      else if (e.target.closest('.v9-more-panel a')) closeMore(null);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMore(null, true);
    });
  }

  function initHomeActions() {
    var capture = document.getElementById('v9Capture');
    var input = document.getElementById('homeCaptureInput');
    var jump = document.getElementById('v9CaptureJump');
    if (jump) {
      jump.addEventListener('click', function () {
        if (capture) {
          capture.scrollIntoView({ block: 'center', behavior: 'smooth' });
          capture.classList.add('is-focus');
          setTimeout(function () { capture.classList.remove('is-focus'); }, 1100);
        }
        if (input) setTimeout(function () { input.focus(); }, 280);
      });
    }
    var palette = document.getElementById('v9PaletteJump');
    if (palette) {
      palette.addEventListener('click', function () {
        var opener = document.getElementById('paletteOpen');
        if (opener) opener.click();
      });
    }
    var state = document.getElementById('todayCheckinState');
    function refreshCheckinState() {
      if (!state || !window.Nexus || !window.Nexus.checkin) return;
      try {
        var check = window.Nexus.checkin.get();
        state.textContent = check && check.todayDone ? '已完成' : '未签到';
      } catch (e) {}
    }
    refreshCheckinState();
    var checkinBtn = document.getElementById('todayCheckinBtn');
    if (checkinBtn) checkinBtn.addEventListener('click', function () { setTimeout(refreshCheckinState, 30); });
    document.addEventListener('nexus:exp', refreshCheckinState);
  }

  function initReveal() {
    var nodes = document.querySelectorAll('.v9-reveal');
    if (!nodes.length) return;
    if (!('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.add('is-in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .06 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  function initPageActions() {
    document.querySelectorAll('[data-v9-command]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var opener = document.getElementById('paletteOpen');
        if (opener) opener.click();
      });
    });
  }

  ready(function () {
    document.body.classList.add('v9-js');
    initMoreMenu();
    initHomeActions();
    initReveal();
    initPageActions();
  });
})();
