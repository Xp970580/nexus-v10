/* NEXUS · 棋牌室 UI controller. Depends on assets/xiangqi-core.js. */
(function () {
  'use strict';
  var X = window.Xiangqi;
  if (!X) return;

  var boardEl = document.getElementById('xqBoard');
  var pointsEl = document.getElementById('xqPoints');
  if (!boardEl || !pointsEl) return;

  var modeEl = document.getElementById('xqMode');
  var sideEl = document.getElementById('xqSide');
  var levelEl = document.getElementById('xqLevel');
  var undoEl = document.getElementById('xqUndo');
  var restartEl = document.getElementById('xqRestart');
  var turnEl = document.getElementById('xqTurn');
  var moveNoEl = document.getElementById('xqMoveNo');
  var statusTextEl = document.getElementById('xqStatusText');
  var statusSubEl = document.getElementById('xqStatusSub');
  var historyCountEl = document.getElementById('xqHistoryCount');
  var movesEl = document.getElementById('xqMoves');

  var board = X.initialBoard();
  var turn = X.RED;
  var selected = null;
  var targets = [];
  var lastMove = null;
  var history = [];
  var mode = 'ai';
  var humanSide = X.RED;
  var level = 2;
  var gameOver = false;
  var thinking = false;
  var aiToken = 0;
  var points = [];

  var RED_CHARS = { K: '帅', A: '仕', E: '相', N: '马', R: '车', C: '炮', P: '兵' };
  var BLACK_CHARS = { k: '将', a: '士', e: '象', n: '马', r: '车', c: '炮', p: '卒' };
  var NAMES = { K: '帅', A: '仕', E: '相', N: '马', R: '车', C: '炮', P: '兵' };
  var BLACK_NAMES = { k: '将', a: '士', e: '象', n: '马', r: '车', c: '炮', p: '卒' };

  function pieceChar(pc) {
    if (!pc) return '';
    return X.sideOf(pc) === X.RED ? (RED_CHARS[X.typeOf(pc)] || '') : (BLACK_CHARS[pc] || '');
  }
  function pieceName(pc) {
    if (!pc) return '空位';
    return (X.sideOf(pc) === X.RED ? NAMES : BLACK_NAMES)[X.typeOf(pc)] || '棋子';
  }
  function sideName(side) { return side === X.RED ? '红方' : '黑方'; }
  function humanTurn() { return mode !== 'ai' || turn === humanSide; }

  function buildBoard() {
    pointsEl.innerHTML = '';
    points = [];
    for (var r = 0; r < X.ROWS; r += 1) {
      for (var c = 0; c < X.COLS; c += 1) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'xq-point';
        b.dataset.r = String(r);
        b.dataset.c = String(c);
        b.style.left = (6 + c * 11) + '%';
        b.style.top = (5 + r * 10) + '%';
        b.setAttribute('aria-label', '空位，第' + (c + 1) + '列第' + (r + 1) + '行');
        pointsEl.appendChild(b);
        points.push(b);
      }
    }
  }

  function findTarget(r, c) {
    for (var i = 0; i < targets.length; i += 1) {
      if (targets[i].to[0] === r && targets[i].to[1] === c) return targets[i];
    }
    return null;
  }

  function update() {
    var st = X.status(board, turn);
    if (st.over) gameOver = true;

    for (var i = 0; i < points.length; i += 1) {
      var b = points[i];
      var r = Number(b.dataset.r);
      var c = Number(b.dataset.c);
      var pc = board[r][c];
      b.className = 'xq-point';
      if (!pc) b.classList.add('is-empty');
      b.innerHTML = '';
      if (pc) {
        var span = document.createElement('span');
        span.className = 'xq-piece ' + (X.sideOf(pc) === X.RED ? 'red' : 'black');
        span.textContent = pieceChar(pc);
        b.appendChild(span);
      }
      var extra = selected && selected[0] === r && selected[1] === c ? '，已选中' : '';
      b.setAttribute('aria-label', (pc ? sideName(X.sideOf(pc)) + pieceName(pc) : '空位') + '，第' + (c + 1) + '列第' + (r + 1) + '行' + extra);
      if (selected && selected[0] === r && selected[1] === c) b.classList.add('is-selected');
      if (lastMove) {
        if ((lastMove.from[0] === r && lastMove.from[1] === c) || (lastMove.to[0] === r && lastMove.to[1] === c)) b.classList.add('is-last');
      }
      var target = selected ? findTarget(r, c) : null;
      if (target) b.classList.add(target.capture ? 'is-capture' : 'is-target');
      if (pc && st.check && X.sideOf(pc) === turn && X.typeOf(pc) === 'K') b.classList.add('is-check');
      if (pc && gameOver && st.winner && X.sideOf(pc) === X.other(st.winner) && X.typeOf(pc) === 'K') b.classList.add('is-check');
    }

    turnEl.classList.toggle('b', turn === X.BLACK);
    if (gameOver) {
      turnEl.textContent = '终局';
      moveNoEl.textContent = 'GAME OVER';
      var winner = st.winner === X.RED ? '红方' : '黑方';
      var winnerText = mode === 'ai' ? (st.winner === humanSide ? '你赢了' : 'AI 赢了') : winner + '胜';
      statusTextEl.textContent = winnerText;
      statusSubEl.textContent = winner + (st.reason === '绝杀' ? '绝杀' : st.reason === '困毙' ? '困毙' : '获胜') + '。点「重开」再来一局。';
    } else if (thinking) {
      turnEl.textContent = sideName(turn) + '走棋';
      moveNoEl.textContent = 'THINKING';
      statusTextEl.textContent = 'AI 正在思考…';
      statusSubEl.textContent = '本地搜索，不上传棋局。通常需要不到一秒。';
    } else {
      turnEl.textContent = sideName(turn) + '走棋';
      moveNoEl.textContent = 'MOVE ' + (history.length + 1);
      if (mode === 'ai' && turn !== humanSide) {
        statusTextEl.textContent = 'AI 回合';
        statusSubEl.textContent = '轮到本地 AI 走子。';
      } else if (mode === 'pvp') {
        statusTextEl.textContent = sideName(turn) + '走棋';
        statusSubEl.textContent = '本地双人：同一台设备轮流走子，没有联网。';
      } else {
        statusTextEl.textContent = st.check ? '被将军，先解围' : '轮到你';
        statusSubEl.textContent = st.check ? '你的将帅正被攻击。只能走能解除将军的棋。' : '点一枚' + (turn === X.RED ? '红' : '黑') + '子，棋盘会标出可走位置。目标位置为绿点，可吃子为红圈。';
      }
    }

    historyCountEl.textContent = history.length + ' 手';
    undoEl.disabled = !history.length || thinking;
    movesEl.innerHTML = '';
    if (!history.length) {
      var empty = document.createElement('li');
      empty.className = 'xq-empty';
      empty.textContent = '走子记录会按顺序出现在这里。红先，黑后。';
      movesEl.appendChild(empty);
    } else {
      history.forEach(function (h, idx) {
        var li = document.createElement('li');
        var n = document.createElement('b');
        n.textContent = String(idx + 1);
        var text = document.createElement('span');
        text.textContent = (h.side === X.RED ? '红' : '黑') + ' · ' + h.label + (h.check ? ' · 将军' : '');
        li.appendChild(n);
        li.appendChild(text);
        movesEl.appendChild(li);
      });
      movesEl.scrollTop = movesEl.scrollHeight;
    }
  }

  function selectPiece(r, c) {
    var pc = board[r][c];
    if (!pc || X.sideOf(pc) !== turn || gameOver || thinking) return false;
    selected = [r, c];
    targets = X.legalMoves(board, turn).filter(function (m) {
      return m.from[0] === r && m.from[1] === c;
    });
    update();
    return true;
  }

  function playMove(move) {
    var before = board;
    var side = turn;
    var label = X.moveLabel(move, before);
    var checkAfter;
    history.push({
      board: X.copyBoard(before),
      turn: side,
      lastMove: lastMove
    });
    board = X.applyMove(before, move);
    lastMove = { from: move.from.slice(), to: move.to.slice() };
    selected = null;
    targets = [];
    turn = X.other(side);
    var st = X.status(board, turn);
    gameOver = st.over;
    checkAfter = st.check;
    history[history.length - 1].label = label;
    history[history.length - 1].side = side;
    history[history.length - 1].check = checkAfter;
    update();
    if (!gameOver && mode === 'ai' && turn !== humanSide) scheduleAI();
  }

  function scheduleAI() {
    if (mode !== 'ai' || gameOver || turn === humanSide) return;
    thinking = true;
    var token = ++aiToken;
    update();
    window.setTimeout(function () {
      if (token !== aiToken || mode !== 'ai' || gameOver || turn === humanSide) {
        thinking = false;
        update();
        return;
      }
      var move = X.findBestMove(board, turn, Math.max(1, Number(level) || 2));
      thinking = false;
      if (!move) {
        var st = X.status(board, turn);
        gameOver = st.over;
        update();
        return;
      }
      playMove(move);
    }, 80);
  }

  function resetGame() {
    aiToken += 1;
    board = X.initialBoard();
    turn = X.RED;
    selected = null;
    targets = [];
    lastMove = null;
    history = [];
    gameOver = false;
    thinking = false;
    update();
    if (mode === 'ai' && humanSide === X.BLACK) scheduleAI();
  }

  function undo() {
    if (thinking || !history.length) return;
    aiToken += 1;
    var entry = history.pop();
    board = X.copyBoard(entry.board);
    turn = entry.turn;
    lastMove = entry.lastMove;
    selected = null;
    targets = [];
    gameOver = false;
    if (mode === 'ai' && turn !== humanSide && history.length) {
      entry = history.pop();
      board = X.copyBoard(entry.board);
      turn = entry.turn;
      lastMove = entry.lastMove;
    }
    update();
  }

  function onPointClick(ev) {
    var b = ev.target.closest ? ev.target.closest('.xq-point') : null;
    if (!b) return;
    if (gameOver || thinking) return;
    if (mode === 'ai' && turn !== humanSide) return;
    var r = Number(b.dataset.r);
    var c = Number(b.dataset.c);
    if (selected) {
      var move = findTarget(r, c);
      if (move) { playMove(move); return; }
    }
    if (board[r][c] && X.sideOf(board[r][c]) === turn) {
      selectPiece(r, c);
      return;
    }
    selected = null;
    targets = [];
    update();
  }

  function switchTab(game) {
    var panels = {
      online: document.getElementById('panelOnline'),
      chess: document.getElementById('panelChess'),
      doudizhu: document.getElementById('panelDoudizhu')
    };
    var tabs = {
      online: document.getElementById('tabOnline'),
      chess: document.getElementById('tabChess'),
      doudizhu: document.getElementById('tabDoudizhu')
    };
    Object.keys(panels).forEach(function (key) {
      var on = key === game;
      if (panels[key]) panels[key].hidden = !on;
      if (tabs[key]) {
        tabs[key].classList.toggle('is-on', on);
        tabs[key].setAttribute('aria-selected', String(on));
        tabs[key].tabIndex = on ? 0 : -1;
      }
    });
  }

  pointsEl.addEventListener('click', onPointClick);
  document.querySelectorAll('.game-tab').forEach(function (tab) {
    tab.addEventListener('click', function () { switchTab(tab.dataset.game); });
  });

  // tablist 键盘语义：左右方向键换页签、Home/End 到首末项，焦点跟着走。
  var tabList = document.querySelector('.game-tabs');
  if (tabList) {
    tabList.addEventListener('keydown', function (e) {
      var tabs = Array.prototype.slice.call(tabList.querySelectorAll('.game-tab'));
      var i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var next = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next < 0) return;
      e.preventDefault();
      switchTab(tabs[next].dataset.game);
      tabs[next].focus();
    });
  }
  modeEl.addEventListener('change', function () {
    mode = modeEl.value === 'pvp' ? 'pvp' : 'ai';
    resetGame();
  });
  sideEl.addEventListener('change', function () {
    humanSide = sideEl.value === 'b' ? X.BLACK : X.RED;
    resetGame();
  });
  levelEl.addEventListener('change', function () {
    level = Math.max(1, Math.min(3, Number(levelEl.value) || 2));
  });
  undoEl.addEventListener('click', undo);
  restartEl.addEventListener('click', resetGame);

  buildBoard();
  update();
})();
