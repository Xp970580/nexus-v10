/* NEXUS · Local file lab
   Image compression and SHA-256 stay in the browser. */
(function () {
  'use strict';

  var queue = [];
  var seq = 0;
  var processing = false;
  var lastHash = '';

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, type) {
    if (window.Nexus && window.Nexus.toast) window.Nexus.toast(msg, type || '');
  }
  function bytes(n) {
    if (!Number.isFinite(n) || n <= 0) return '0 B';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    return (n / 1048576).toFixed(2) + ' MB';
  }
  function extOf(type) {
    if (type === 'image/jpeg') return 'jpg';
    if (type === 'image/webp') return 'webp';
    if (type === 'image/png') return 'png';
    return 'img';
  }
  function baseName(name) {
    return String(name || 'image').replace(/\.[^.]+$/, '') || 'image';
  }

  function loadImage(file) {
    if (window.createImageBitmap) {
      return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () {
        return loadWithImage(file);
      });
    }
    return loadWithImage(file);
  }

  function loadWithImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('浏览器无法解码这张图片')); };
      img.src = url;
    });
  }

  function toBlob(canvas, type, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob);
        else reject(new Error('Canvas 编码失败'));
      }, type, quality);
    });
  }

  function renderStats() {
    var original = queue.reduce(function (sum, x) { return sum + (x.file ? x.file.size : 0); }, 0);
    var output = queue.reduce(function (sum, x) { return sum + (x.outBlob ? x.outBlob.size : 0); }, 0);
    var count = $('fileStatCount');
    var o = $('fileStatOriginal');
    var p = $('fileStatOutput');
    if (count) count.textContent = String(queue.length);
    if (o) o.textContent = bytes(original);
    if (p) p.textContent = bytes(output);
  }

  function render() {
    var host = $('imageList');
    var empty = $('imageEmpty');
    if (!host) return;
    if (!queue.length) {
      host.innerHTML = '';
      if (empty) empty.hidden = false;
      renderStats();
      return;
    }
    if (empty) empty.hidden = true;
    host.innerHTML = queue.map(function (item) {
      var status = item.error ? ('失败：' + item.error) : (item.outBlob ? ('完成 · ' + bytes(item.outBlob.size)) : (item.status || '待处理'));
      var dims = item.width ? (item.width + ' × ' + item.height) : '';
      var actions = '';
      if (item.outUrl) {
        actions += '<a href="' + item.outUrl + '" download="' + esc(item.outName) + '">下载</a>';
      }
      actions += '<button type="button" data-remove="' + esc(item.id) + '">移除</button>';
      return '<article class="ws-file" data-file="' + esc(item.id) + '">' +
        '<div class="ws-thumb">' + (item.previewUrl ? '<img src="' + item.previewUrl + '" alt="">' : '') + '</div>' +
        '<div class="ws-file-body">' +
        '<b title="' + esc(item.file.name) + '">' + esc(item.file.name) + '</b>' +
        '<small>' + bytes(item.file.size) + ' · ' + esc(dims) + (item.outName ? ' → ' + esc(item.outName) : '') + '</small>' +
        '<small>' + esc(status) + '</small>' +
        '<span class="ws-file-actions">' + actions + '</span>' +
        '</div></article>';
    }).join('');
    renderStats();
  }

  function addFiles(files) {
    var added = 0;
    Array.prototype.forEach.call(files || [], function (file) {
      if (!file || !/^image\//.test(file.type || '')) return;
      var item = {
        id: 'f' + (++seq),
        file: file,
        previewUrl: URL.createObjectURL(file),
        outUrl: '',
        outBlob: null,
        outName: '',
        status: '待处理',
        error: '',
        width: 0,
        height: 0
      };
      queue.push(item);
      added++;
    });
    if (added) {
      render();
      toast('已加入 ' + added + ' 张图片。', 'ok');
    } else if (files && files.length) {
      toast('没有可识别的图片文件。', 'warn');
    }
  }

  function removeItem(id) {
    var i = queue.findIndex(function (x) { return x.id === id; });
    if (i < 0) return;
    var item = queue[i];
    try { if (item.previewUrl) URL.revokeObjectURL(item.previewUrl); } catch (e) {}
    try { if (item.outUrl) URL.revokeObjectURL(item.outUrl); } catch (e) {}
    queue.splice(i, 1);
    render();
  }

  async function processOne(item) {
    item.status = '处理中';
    item.error = '';
    render();
    var img = await loadImage(item.file);
    var w = img.width || img.naturalWidth;
    var h = img.height || img.naturalHeight;
    item.width = w;
    item.height = h;
    var maxW = parseInt($('maxWidth') ? $('maxWidth').value : '1600', 10);
    if (!Number.isFinite(maxW) || maxW < 0) maxW = 0;
    var scale = maxW > 0 && w > maxW ? maxW / w : 1;
    var outW = Math.max(1, Math.round(w * scale));
    var outH = Math.max(1, Math.round(h * scale));
    var canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    var ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器无法创建 Canvas');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, outW, outH);
    var format = $('format') ? $('format').value : 'image/webp';
    var q = parseFloat($('quality') ? $('quality').value : '0.82');
    if (!Number.isFinite(q)) q = 0.82;
    q = Math.max(0.1, Math.min(1, q));
    var blob = await toBlob(canvas, format, q);
    if (!blob) throw new Error('编码结果为空');
    if (item.outUrl) URL.revokeObjectURL(item.outUrl);
    item.outBlob = blob;
    item.outUrl = URL.createObjectURL(blob);
    item.outName = baseName(item.file.name) + '-nexus.' + extOf(blob.type || format);
    item.status = '完成';
    render();
  }

  async function processAll() {
    if (processing) return;
    if (!queue.length) { toast('先加入图片。', 'warn'); return; }
    processing = true;
    var btn = $('processBtn');
    if (btn) btn.disabled = true;
    var total = queue.length;
    var done = 0;
    for (var i = 0; i < queue.length; i++) {
      var item = queue[i];
      try {
        await processOne(item);
      } catch (e) {
        item.error = (e && e.message) || '未知错误';
        item.status = '失败';
        render();
      }
      done++;
      var label = $('fileProgress');
      if (label) label.textContent = done + ' / ' + total;
      var meter = $('fileMeter');
      if (meter) meter.style.width = Math.round(done / total * 100) + '%';
    }
    processing = false;
    if (btn) btn.disabled = false;
    if (label) label.textContent = 'DONE';
    render();
    if (window.Nexus && window.Nexus.settleExp) {
      window.Nexus.settleExp('图片处理', 4, { key: 'filelab:' + new Date().toISOString().slice(0, 10), dailyLimit: 1, silent: true });
    }
    toast('处理完成。', 'ok');
  }

  function downloadAll() {
    var ready = queue.filter(function (x) { return !!x.outUrl; });
    if (!ready.length) { toast('还没有处理完成的图片。', 'warn'); return; }
    ready.forEach(function (item, i) {
      setTimeout(function () {
        var a = document.createElement('a');
        a.href = item.outUrl;
        a.download = item.outName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }, i * 140);
    });
    toast('已触发 ' + ready.length + ' 个下载；若被拦截请逐个下载。', 'ok', 3600);
  }

  function clearAll() {
    queue.forEach(function (item) {
      try { if (item.previewUrl) URL.revokeObjectURL(item.previewUrl); } catch (e) {}
      try { if (item.outUrl) URL.revokeObjectURL(item.outUrl); } catch (e) {}
    });
    queue = [];
    var label = $('fileProgress');
    if (label) label.textContent = 'IDLE';
    var meter = $('fileMeter');
    if (meter) meter.style.width = '0%';
    render();
  }

  function initHash() {
    var input = $('hashFile');
    var btn = $('hashBtn');
    var copy = $('hashCopyBtn');
    if (input) {
      input.addEventListener('change', function () {
        var f = input.files && input.files[0];
        var out = $('hashOut');
        if (out) out.textContent = f ? ('已选择：' + f.name + ' · ' + bytes(f.size) + '\n点击「计算 SHA-256」。') : '尚未计算。';
      });
    }
    if (btn) {
      btn.addEventListener('click', async function () {
        var f = input && input.files && input.files[0];
        if (!f) { toast('先选择一个文件。', 'warn'); return; }
        if (f.size > 200 * 1024 * 1024) { toast('文件超过 200 MB，可能占用过多内存。', 'warn', 3600); }
        if (!window.crypto || !window.crypto.subtle) { toast('当前环境不支持 Web Crypto，请用 localhost 或 HTTPS 打开。', 'error', 4200); return; }
        var out = $('hashOut');
        if (out) out.textContent = '正在计算…';
        try {
          var buf = await f.arrayBuffer();
          var digest = await crypto.subtle.digest('SHA-256', buf);
          var hex = Array.prototype.map.call(new Uint8Array(digest), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
          lastHash = hex;
          if (out) out.textContent = '文件：' + f.name + '\n大小：' + bytes(f.size) + '\nSHA-256：\n' + hex;
        } catch (e) {
          if (out) out.textContent = '计算失败：' + ((e && e.message) || '未知错误');
        }
      });
    }
    if (copy) {
      copy.addEventListener('click', function () {
        if (!lastHash) { toast('还没有可复制的结果。', 'warn'); return; }
        if (window.Nexus && window.Nexus.copyText) {
          window.Nexus.copyText(lastHash).then(function (ok) { toast(ok ? 'SHA-256 已复制。' : '复制失败。', ok ? 'ok' : 'error'); });
        } else if (navigator.clipboard) {
          navigator.clipboard.writeText(lastHash).then(function () { toast('SHA-256 已复制。', 'ok'); }).catch(function () { toast('复制失败。', 'error'); });
        }
      });
    }
  }

  function init() {
    var input = $('imageInput');
    var drop = $('imageDrop');
    if (input) {
      input.addEventListener('change', function () {
        addFiles(input.files);
        input.value = '';
      });
    }
    if (drop) {
      ['dragenter', 'dragover'].forEach(function (name) {
        drop.addEventListener(name, function (e) { e.preventDefault(); drop.classList.add('is-over'); });
      });
      ['dragleave', 'drop'].forEach(function (name) {
        drop.addEventListener(name, function (e) { e.preventDefault(); drop.classList.remove('is-over'); });
      });
      drop.addEventListener('drop', function (e) {
        if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
      });
    }
    var preset = $('widthPreset');
    if (preset) {
      preset.addEventListener('change', function () {
        var max = $('maxWidth');
        if (max && preset.value !== '') max.value = preset.value;
      });
    }
    var list = $('imageList');
    if (list) {
      list.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('[data-remove]') : null;
        if (btn) removeItem(btn.getAttribute('data-remove'));
      });
    }
    var process = $('processBtn');
    if (process) process.addEventListener('click', processAll);
    var all = $('downloadAllBtn');
    if (all) all.addEventListener('click', downloadAll);
    var clear = $('clearBtn');
    if (clear) clear.addEventListener('click', clearAll);
    initHash();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
