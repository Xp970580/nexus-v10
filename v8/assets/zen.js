/* NEXUS V9 · 赛博玄学与微社区 */
(function () {
  'use strict';

  const MUYU_KEY = 'nexus.zen.muyu.v8';
  const BOARD_KEY = 'nexus.zen.board.v8';

  function $(id) { return document.getElementById(id); }
  function readNumber(key) {
    try { return parseInt(localStorage.getItem(key), 10) || 0; } catch (e) { return 0; }
  }
  function setNumber(key, value) {
    try { localStorage.setItem(key, String(value)); } catch (e) {}
  }
  function toast(text, kind) { if (window.Nexus) window.Nexus.toast(text, kind); }

  function setupMuyu() {
    const btn = $('muyuBtn');
    if (!btn) return;
    let total = readNumber(MUYU_KEY);
    let session = 0;
    let ctx = null;
    $('muyuTotal').textContent = total + ' 次';
    $('muyuSession').textContent = '0';

    function sound() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        ctx = ctx || new AudioCtx();
        if (ctx.state === 'suspended') ctx.resume();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.12);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.22, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.18);
      } catch (e) { /* 音频不可用时静默，不影响计数 */ }
    }

    btn.addEventListener('click', () => {
      session++;
      total++;
      $('muyuSession').textContent = String(session);
      $('muyuTotal').textContent = total + ' 次';
      setNumber(MUYU_KEY, total);
      sound();
      btn.classList.remove('hit');
      void btn.offsetWidth;
      btn.classList.add('hit');
      setTimeout(() => btn.classList.remove('hit'), 260);
      if (window.Nexus) window.Nexus.unlock('zen', true);
    });
  }

  function setupOracle() {
    const btn = $('drawBtn');
    if (!btn) return;
    const fortune = window.Nexus && window.Nexus.fortune;
    if (!fortune) return;
    const saved = fortune.get();
    if (saved) showOracle(saved.item, true);
    btn.addEventListener('click', () => {
      const result = fortune.draw();
      showOracle(result.item, !result.created);
      if (result.created && window.Nexus) {
        window.Nexus.addExp(3, '抽一支签');
        window.Nexus.unlock('fortune', true);
      }
    });
    function showOracle(item, fromSave) {
      $('oracleText').textContent = item.text;
      $('oracleSub').textContent = (fromSave ? '今天已抽：' : '刚刚抽到：') + item.tag + ' · ' + item.title;
      $('oracleSeal').textContent = ['签', '玄', '静', '定'][(item.icon || '签').charCodeAt(0) % 4];
      $('oracleSeal').classList.add('flip');
      setTimeout(() => $('oracleSeal').classList.remove('flip'), 500);
    }
  }

  function setupBoard() {
    const list = $('boardList');
    const form = $('boardForm');
    if (!list || !form) return;
    let items = [];
    try {
      const raw = localStorage.getItem(BOARD_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) items = parsed;
    } catch (e) {}
    function render() {
      list.innerHTML = '';
      if (!items.length) {
        const empty = document.createElement('div');
        empty.className = 'board-empty';
        empty.textContent = '还没有留言。这里不是多人聊天室，只是你这台设备的本地公屏。';
        list.appendChild(empty);
        return;
      }
      items.slice(0, 30).forEach(item => {
        const row = document.createElement('div');
        row.className = 'board-item';
        const head = document.createElement('div');
        const name = document.createElement('b');
        name.textContent = item.name || '匿名';
        const time = document.createElement('span');
        time.textContent = item.time || '';
        head.appendChild(name);
        head.appendChild(time);
        const msg = document.createElement('p');
        msg.textContent = item.msg || '';
        row.appendChild(head);
        row.appendChild(msg);
        list.appendChild(row);
      });
    }
    function save() {
      try { localStorage.setItem(BOARD_KEY, JSON.stringify(items.slice(0, 30))); } catch (e) {}
    }
    render();
    form.addEventListener('submit', e => {
      e.preventDefault();
      const msgInput = $('boardMsg');
      const msg = msgInput.value.trim();
      if (!msg) { msgInput.focus(); return; }
      const name = $('boardName').value.trim().slice(0, 16) || '匿名';
      items.unshift({ name: name, msg: msg.slice(0, 120), time: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) });
      items = items.slice(0, 30);
      save();
      render();
      msgInput.value = '';
      toast('已贴到本地公屏。', 'ok');
      if (window.Nexus) window.Nexus.addExp(4, '发布本地留言');
    });
    $('clearBoard').addEventListener('click', () => {
      if (!window.confirm('清空本地公屏？这会删除这台设备上的所有留言。')) return;
      items = [];
      save();
      render();
      toast('本地公屏已清空。', 'ok');
    });
  }

  function setupRadio() {
    const playBtn = $('radioPlay');
    const status = $('radioStatus');
    const name = $('radioName');
    const desc = $('radioDesc');
    const cover = $('radioCover');
    const volume = $('radioVolume');
    if (!playBtn || !status || !name || !desc || !cover || !volume) return;
    const tracks = {
      rain: { name: '雨夜机房', desc: '低频雨声 + 远处机房嗡鸣' },
      cafe: { name: '凌晨咖啡馆', desc: '低频人声底噪 + 杯碟回响' },
      pulse: { name: '电子脉冲', desc: '缓慢低频脉冲 + 轻微失真' }
    };
    let current = 'rain';
    let ctx = null;
    let master = null;
    let sources = [];
    let playing = false;
    try { current = localStorage.getItem('nexus.zen.radio.track') || 'rain'; } catch (e) {}
    if (!tracks[current]) current = 'rain';
    let savedVol = 0.55;
    try { savedVol = Number(localStorage.getItem('nexus.zen.radio.volume')); } catch (e) {}
    if (!Number.isFinite(savedVol)) savedVol = 0.55;
    volume.value = String(Math.max(0, Math.min(1, savedVol)));
    function paint() {
      name.textContent = tracks[current].name;
      desc.textContent = tracks[current].desc;
      document.querySelectorAll('.radio-track').forEach(btn => btn.classList.toggle('active', btn.dataset.track === current));
      if (status) status.textContent = playing ? 'PLAYING' : 'STANDBY';
      playBtn.textContent = playing ? 'Ⅱ 暂停' : '▶ 播放';
      cover.classList.toggle('playing', playing);
    }
    function stopNodes() {
      sources.forEach(node => { try { node.stop(); } catch (e) {} try { node.disconnect(); } catch (e) {} });
      sources = [];
      if (master) { try { master.disconnect(); } catch (e) {} master = null; }
    }
    function noiseBuffer(type) {
      const len = Math.floor(ctx.sampleRate * 3);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'brown') { last = (last + 0.02 * white) / 1.02; data[i] = last * 3.5; }
        else data[i] = white;
      }
      return buf;
    }
    function build() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) throw new Error('当前浏览器不支持 WebAudio');
        ctx = new AudioCtx();
      }
      stopNodes();
      master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      if (current === 'rain') {
        const a = ctx.createBufferSource(); a.buffer = noiseBuffer('white'); a.loop = true;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = .55;
        const g = ctx.createGain(); g.gain.value = .5;
        a.connect(f); f.connect(g); g.connect(master); a.start(); sources.push(a);
        const b = ctx.createBufferSource(); b.buffer = noiseBuffer('brown'); b.loop = true;
        const lf = ctx.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 420;
        const bg = ctx.createGain(); bg.gain.value = .55;
        b.connect(lf); lf.connect(bg); bg.connect(master); b.start(); sources.push(b);
      } else if (current === 'cafe') {
        const a = ctx.createBufferSource(); a.buffer = noiseBuffer('brown'); a.loop = true;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 760;
        const g = ctx.createGain(); g.gain.value = .8;
        a.connect(f); f.connect(g); g.connect(master); a.start(); sources.push(a);
        const b = ctx.createBufferSource(); b.buffer = noiseBuffer('white'); b.loop = true;
        const hf = ctx.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 2600; hf.Q.value = 1.2;
        const bg = ctx.createGain(); bg.gain.value = .09;
        b.connect(hf); hf.connect(bg); bg.connect(master); b.start(); sources.push(b);
      } else {
        const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 92;
        const sub = ctx.createOscillator(); sub.type = 'triangle'; sub.frequency.value = 184;
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
        const g = ctx.createGain(); g.gain.value = .22;
        const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = .18;
        const lfoGain = ctx.createGain(); lfoGain.gain.value = .08;
        lfo.connect(lfoGain); lfoGain.connect(g.gain);
        osc.connect(f); sub.connect(f); f.connect(g); g.connect(master);
        osc.start(); sub.start(); lfo.start(); sources.push(osc, sub, lfo);
      }
      master.gain.setTargetAtTime(playing ? Number(volume.value) : 0, ctx.currentTime, .12);
    }
    async function play() {
      try {
        if (!ctx) build();
        if (ctx.state === 'suspended') await ctx.resume();
        playing = true;
        master.gain.setTargetAtTime(Number(volume.value), ctx.currentTime, .12);
        paint();
        if (window.Nexus) { window.Nexus.addExp(2, '播放赛博电台'); window.Nexus.unlock('radio', true); }
      } catch (e) {
        playing = false;
        paint();
        toast('音频播放失败：' + (e.message || '浏览器限制'), 'error');
      }
    }
    function pause() {
      playing = false;
      if (master && ctx) master.gain.setTargetAtTime(0, ctx.currentTime, .12);
      paint();
    }
    playBtn.addEventListener('click', () => { if (playing) pause(); else play(); });
    volume.addEventListener('input', () => {
      const v = Math.max(0, Math.min(1, Number(volume.value) || 0));
      if (master && ctx) master.gain.setTargetAtTime(v, ctx.currentTime, .06);
      try { localStorage.setItem('nexus.zen.radio.volume', String(v)); } catch (e) {}
    });
    document.querySelectorAll('.radio-track').forEach(btn => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.track;
        if (!tracks[next]) return;
        current = next;
        try { localStorage.setItem('nexus.zen.radio.track', current); } catch (e) {}
        if (ctx) build();
        paint();
      });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && playing) pause();
    });
    paint();
  }

  function setup2048() {
    const boardEl = $('gameBoard');
    const scoreEl = $('gameScore');
    const bestEl = $('gameBest');
    const newBtn = $('gameNew');
    const overEl = $('gameOver');
    const overScore = $('gameOverScore');
    const overNew = $('gameOverNew');
    const undoBtn = $('gameUndo');
    if (!boardEl || !scoreEl || !bestEl || !newBtn) return;
    const BEST_KEY = 'nexus.v8.game2048.best';
    const HISTORY_MAX = 20;
    let history = [];
    let grid = Array(16).fill(0);
    let score = 0;
    let best = readNumber(BEST_KEY);
    let won = false;
    let over = false;
    bestEl.textContent = String(best);
    for (let i = 0; i < 16; i++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.v = '0';
      boardEl.appendChild(tile);
    }
    function spawn() {
      const empty = [];
      grid.forEach((v, i) => { if (!v) empty.push(i); });
      if (!empty.length) return false;
      const idx = empty[Math.floor(Math.random() * empty.length)];
      grid[idx] = Math.random() < .9 ? 2 : 4;
      return true;
    }
    function paint() {
      Array.from(boardEl.children).forEach((tile, i) => {
        const v = grid[i] || 0;
        tile.dataset.v = String(v);
        tile.textContent = v ? String(v) : '';
      });
      scoreEl.textContent = String(score);
      if (score > best) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) {} }
      bestEl.textContent = String(best);
    }
    function reset() {
      grid = Array(16).fill(0); score = 0; won = false; over = false;
      history = [];
      if (overEl) overEl.hidden = true;
      spawn(); spawn(); paint();
    }
    function line(row) {
      const arr = row.filter(Boolean);
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i] === arr[i + 1]) { arr[i] *= 2; score += arr[i]; arr.splice(i + 1, 1); }
      }
      while (arr.length < 4) arr.push(0);
      return arr;
    }
    function slide(dir) {
      const before = grid.join('|');
      if (dir === 'left' || dir === 'right') {
        for (let r = 0; r < 4; r++) {
          const row = grid.slice(r * 4, r * 4 + 4);
          const reversed = dir === 'right' ? row.slice().reverse() : row;
          const out = line(reversed);
          const final = dir === 'right' ? out.slice().reverse() : out;
          for (let c = 0; c < 4; c++) grid[r * 4 + c] = final[c];
        }
      } else {
        for (let c = 0; c < 4; c++) {
          const col = [grid[c], grid[c + 4], grid[c + 8], grid[c + 12]];
          const reversed = dir === 'down' ? col.slice().reverse() : col;
          const out = line(reversed);
          const final = dir === 'down' ? out.slice().reverse() : out;
          for (let r = 0; r < 4; r++) grid[c + r * 4] = final[r];
        }
      }
      if (grid.join('|') === before) return false;
      spawn();
      if (!won && grid.indexOf(2048) !== -1) {
        won = true;
        if (window.Nexus) { window.Nexus.unlock('game2048'); window.Nexus.addExp(20, '合成 2048'); }
        toast('2048 达成。截图或继续冲更高分。', 'ok', 3400);
      }
      if (grid.every(v => v) && !canMove()) {
        over = true;
        if (overEl) { overEl.hidden = false; if (overScore) overScore.textContent = '本局得分 ' + score; }
        toast('棋盘已满，没有可合并的方块。点「重新开始」再来一局。', 'error', 3200);
      }
      return true;
    }
    function canMove() {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const v = grid[r * 4 + c];
          if (!v) return true;
          if (c < 3 && v === grid[r * 4 + c + 1]) return true;
          if (r < 3 && v === grid[(r + 1) * 4 + c]) return true;
        }
      }
      return false;
    }
    // 误触方向是 2048 最常见的挫败点。保留最近 20 步快照，撤销只回退棋盘与分数，
    // 不回退 won 标记，避免合成 2048 的经验被重复发放。
    function pushHistory() {
      history.push({ grid: grid.slice(), score: score });
      if (history.length > HISTORY_MAX) history.shift();
    }
    function undo() {
      const last = history.pop();
      if (!last) { toast('还没有可撤销的步骤。', 'error', 2000); return; }
      grid = last.grid.slice();
      score = last.score;
      over = false;
      if (overEl) overEl.hidden = true;
      paint();
    }
    function move(dir) {
      if (over) return;
      pushHistory();
      if (slide(dir)) paint();
      else history.pop();
    }
    newBtn.addEventListener('click', reset);
    if (overNew) overNew.addEventListener('click', reset);
    if (undoBtn) undoBtn.addEventListener('click', undo);
    boardEl.addEventListener('click', () => boardEl.focus());
    let touchX = 0, touchY = 0;
    boardEl.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      touchX = t.clientX; touchY = t.clientY;
    }, { passive: true });
    boardEl.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0];
      const dx = t.clientX - touchX, dy = t.clientY - touchY;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
      else move(dy > 0 ? 'down' : 'up');
    }, { passive: true });
    document.addEventListener('keydown', (e) => {
      const target = e.target;
      if (target && /INPUT|TEXTAREA|SELECT/.test(target.tagName)) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); undo(); return; }
      const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
      if (!map[e.key]) return;
      e.preventDefault();
      move(map[e.key]);
    });
    reset();
  }

  function setupBurn() {
    const input = $('burnInput');
    const start = $('burnBtn');
    const cancel = $('burnCancel');
    const status = $('burnStatus');
    const select = $('burnTime');
    if (!input || !start || !cancel || !status || !select) return;
    let timer = null;
    let remaining = 0;
    let running = false;

    function display(seconds) {
      const h = Math.floor(seconds / 3600);
      const m = Math.floor(seconds % 3600 / 60);
      const s = seconds % 60;
      status.textContent = '已封存 · 还剩 ' + (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + ' 焚毁';
      status.style.color = '#ffcf87';
    }
    function finish() {
      clearInterval(timer);
      timer = null;
      running = false;
      input.value = '';
      input.readOnly = false;
      start.disabled = false;
      cancel.disabled = true;
      status.textContent = '已焚毁。内容不在本地保存，也无法恢复。';
      status.style.color = '#7dffb0';
      if (window.Nexus) window.Nexus.addExp(5, '完成阅后即焚');
    }
    function tick() {
      remaining--;
      if (remaining <= 0) { finish(); return; }
      display(remaining);
    }
    start.addEventListener('click', () => {
      if (!input.value.trim()) { input.focus(); toast('先写一点内容再封存。', 'error'); return; }
      if (running) return;
      running = true;
      remaining = parseInt(select.value, 10) || 300;
      input.readOnly = true;
      start.disabled = true;
      cancel.disabled = false;
      display(remaining);
      timer = setInterval(tick, 1000);
      toast('已封存，倒计时结束自动清空。', 'ok');
    });
    cancel.addEventListener('click', () => {
      if (!running) return;
      clearInterval(timer);
      timer = null;
      running = false;
      input.readOnly = false;
      start.disabled = false;
      cancel.disabled = true;
      status.textContent = '已取消焚毁，内容仍保留在当前页面内存中。';
      status.style.color = '';
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupMuyu();
    setupOracle();
    setupBoard();
    setupRadio();
    setup2048();
    setupBurn();
  });
})();
