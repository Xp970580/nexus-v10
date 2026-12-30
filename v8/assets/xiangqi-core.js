/* NEXUS · Xiangqi rules and a small alpha-beta opponent.
   Board is 10 rows x 9 cols. Rows 0..4 are Black's half, 5..9 Red's half.
   Red pieces are uppercase R,N,E,A,K,C,P. Black pieces are lowercase. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Xiangqi = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var RED = 'r';
  var BLACK = 'b';
  var COLS = 9;
  var ROWS = 10;
  var MATE = 100000;
  var VAL = { K: 10000, R: 900, C: 450, N: 400, E: 200, A: 200, P: 100 };

  function inside(r, c) { return r >= 0 && r < ROWS && c >= 0 && c < COLS; }
  function sideOf(pc) { return pc ? (pc === pc.toUpperCase() ? RED : BLACK) : null; }
  function typeOf(pc) { return pc ? pc.toUpperCase() : null; }
  function other(side) { return side === RED ? BLACK : RED; }
  function copyBoard(board) { return board.map(function (row) { return row.slice(); }); }
  function initialBoard() {
    var b = Array.from({ length: ROWS }, function () { return Array(COLS).fill(null); });
    b[0] = ['r', 'n', 'e', 'a', 'k', 'a', 'e', 'n', 'r'];
    b[2][1] = 'c'; b[2][7] = 'c';
    [0, 2, 4, 6, 8].forEach(function (c) { b[3][c] = 'p'; });
    [0, 2, 4, 6, 8].forEach(function (c) { b[6][c] = 'P'; });
    b[7][1] = 'C'; b[7][7] = 'C';
    b[9] = ['R', 'N', 'E', 'A', 'K', 'A', 'E', 'N', 'R'];
    return b;
  }
  function findKing(board, side) {
    var king = side === RED ? 'K' : 'k';
    for (var r = 0; r < ROWS; r += 1) {
      for (var c = 0; c < COLS; c += 1) {
        if (board[r][c] === king) return [r, c];
      }
    }
    return null;
  }
  function inPalace(side, r, c) {
    if (c < 3 || c > 5) return false;
    return side === RED ? r >= 7 && r <= 9 : r >= 0 && r <= 2;
  }
  function crossedRiver(side, r) { return side === RED ? r <= 4 : r >= 5; }
  function kingsFace(board) {
    var rk = findKing(board, RED), bk = findKing(board, BLACK);
    if (!rk || !bk || rk[1] !== bk[1]) return false;
    var c = rk[1];
    var from = Math.min(rk[0], bk[0]) + 1;
    var to = Math.max(rk[0], bk[0]) - 1;
    for (var r = from; r <= to; r += 1) {
      if (board[r][c]) return false;
    }
    return true;
  }
  function generatePseudo(board, side) {
    var moves = [];
    function add(fr, fc, tr, tc) {
      if (!inside(tr, tc)) return false;
      var target = board[tr][tc];
      if (target && sideOf(target) === side) return false;
      moves.push({ from: [fr, fc], to: [tr, tc], piece: board[fr][fc], capture: target || null });
      return !target;
    }
    for (var r = 0; r < ROWS; r += 1) {
      for (var c = 0; c < COLS; c += 1) {
        var pc = board[r][c];
        if (!pc || sideOf(pc) !== side) continue;
        var type = typeOf(pc);
        if (type === 'K') {
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var nr = r + d[0], nc = c + d[1];
            if (inPalace(side, nr, nc)) add(r, c, nr, nc);
          });
        } else if (type === 'A') {
          [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (d) {
            var nr = r + d[0], nc = c + d[1];
            if (inPalace(side, nr, nc)) add(r, c, nr, nc);
          });
        } else if (type === 'E') {
          [[2, 2], [2, -2], [-2, 2], [-2, -2]].forEach(function (d) {
            var nr = r + d[0], nc = c + d[1];
            if (!inside(nr, nc)) return;
            if (side === RED ? nr < 5 : nr > 4) return;
            if (board[r + d[0] / 2][c + d[1] / 2]) return;
            add(r, c, nr, nc);
          });
        } else if (type === 'N') {
          var jumps = [
            [-2, -1, -1, 0], [-2, 1, -1, 0], [2, -1, 1, 0], [2, 1, 1, 0],
            [-1, -2, 0, -1], [1, -2, 0, -1], [-1, 2, 0, 1], [1, 2, 0, 1]
          ];
          jumps.forEach(function (j) {
            if (board[r + j[2]] && board[r + j[2]][c + j[3]]) return;
            add(r, c, r + j[0], c + j[1]);
          });
        } else if (type === 'R') {
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var nr = r + d[0], nc = c + d[1];
            while (inside(nr, nc)) {
              var target = board[nr][nc];
              if (!target) { add(r, c, nr, nc); }
              else {
                if (sideOf(target) !== side) add(r, c, nr, nc);
                break;
              }
              nr += d[0]; nc += d[1];
            }
          });
        } else if (type === 'C') {
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
            var nr = r + d[0], nc = c + d[1];
            var screen = false;
            while (inside(nr, nc)) {
              var target = board[nr][nc];
              if (!screen) {
                if (!target) add(r, c, nr, nc);
                else screen = true;
              } else if (target) {
                if (sideOf(target) !== side) add(r, c, nr, nc);
                break;
              }
              nr += d[0]; nc += d[1];
            }
          });
        } else if (type === 'P') {
          var forward = side === RED ? -1 : 1;
          add(r, c, r + forward, c);
          if (crossedRiver(side, r)) {
            add(r, c, r, c - 1);
            add(r, c, r, c + 1);
          }
        }
      }
    }
    return moves;
  }
  function applyMove(board, move) {
    var next = copyBoard(board);
    var pc = next[move.from[0]][move.from[1]];
    next[move.from[0]][move.from[1]] = null;
    next[move.to[0]][move.to[1]] = pc;
    return next;
  }
  function isSquareAttacked(board, side, r, c) {
    var oppMoves = generatePseudo(board, other(side));
    for (var i = 0; i < oppMoves.length; i += 1) {
      if (oppMoves[i].to[0] === r && oppMoves[i].to[1] === c) return true;
    }
    return false;
  }
  function isKingAttacked(board, side) {
    var king = findKing(board, side);
    if (!king) return true;
    if (kingsFace(board)) return true;
    return isSquareAttacked(board, side, king[0], king[1]);
  }
  function legalMoves(board, side) {
    var pseudo = generatePseudo(board, side);
    var legal = [];
    for (var i = 0; i < pseudo.length; i += 1) {
      var m = pseudo[i];
      if (m.capture && typeOf(m.capture) === 'K') continue;
      var next = applyMove(board, m);
      if (!isKingAttacked(next, side)) legal.push(m);
    }
    return legal;
  }
  function status(board, side) {
    var check = isKingAttacked(board, side);
    if (!findKing(board, side)) return { over: true, winner: other(side), reason: '将帅被擒', check: true };
    if (!findKing(board, other(side))) return { over: true, winner: side, reason: '将帅被擒', check: false };
    var moves = legalMoves(board, side);
    if (!moves.length) return { over: true, winner: other(side), reason: check ? '绝杀' : '困毙', check: check };
    return { over: false, winner: null, reason: '', check: check, moves: moves.length };
  }
  function evaluate(board) {
    var score = 0;
    for (var r = 0; r < ROWS; r += 1) {
      for (var c = 0; c < COLS; c += 1) {
        var pc = board[r][c];
        if (!pc) continue;
        var type = typeOf(pc);
        var sign = sideOf(pc) === RED ? 1 : -1;
        var value = VAL[type] || 0;
        if (type === 'P' && crossedRiver(sideOf(pc), r)) value += 110;
        if (type === 'N' || type === 'C' || type === 'R') value += (4 - Math.abs(c - 4)) * 6;
        if (type === 'P') value += (sideOf(pc) === RED ? 9 - r : r) * 8;
        if (type === 'A' || type === 'E') value += 8;
        score += sign * value;
      }
    }
    return score;
  }
  function search(board, side, depth, alpha, beta) {
    if (!findKing(board, side)) return -MATE;
    if (!findKing(board, other(side))) return MATE;
    if (depth <= 0) return evaluate(board) * (side === RED ? 1 : -1);
    var moves = legalMoves(board, side);
    if (!moves.length) return -MATE + (10 - depth);
    var best = -MATE;
    for (var i = 0; i < moves.length; i += 1) {
      var next = applyMove(board, moves[i]);
      var value = -search(next, other(side), depth - 1, -beta, -alpha);
      if (value > best) best = value;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  }
  function findBestMove(board, side, depth) {
    var moves = legalMoves(board, side);
    if (!moves.length) return null;
    var best = -MATE;
    var bestMoves = [];
    for (var i = 0; i < moves.length; i += 1) {
      var next = applyMove(board, moves[i]);
      var value = -search(next, other(side), depth - 1, -MATE, MATE);
      if (value > best) { best = value; bestMoves = [moves[i]]; }
      else if (value === best && Math.random() < 0.25) { bestMoves.push(moves[i]); }
    }
    return bestMoves[Math.floor(Math.random() * bestMoves.length)] || moves[0];
  }
  function moveLabel(move, board) {
    var pc = board[move.from[0]][move.from[1]] || move.piece || '';
    var names = { R: '车', N: '马', E: '相', A: '仕', K: '帅', C: '炮', P: '兵' };
    var blackNames = { R: '车', N: '马', E: '象', A: '士', K: '将', C: '炮', P: '卒' };
    var name = (sideOf(pc) === RED ? names : blackNames)[typeOf(pc)] || '棋子';
    return name + ' ' + (move.from[1] + 1) + ',' + (move.from[0] + 1) + ' → ' + (move.to[1] + 1) + ',' + (move.to[0] + 1);
  }

  return {
    RED: RED, BLACK: BLACK, COLS: COLS, ROWS: ROWS, MATE: MATE,
    initialBoard: initialBoard, copyBoard: copyBoard, sideOf: sideOf, typeOf: typeOf,
    other: other, findKing: findKing, kingsFace: kingsFace, inPalace: inPalace,
    generatePseudo: generatePseudo, applyMove: applyMove,
    isKingAttacked: isKingAttacked, legalMoves: legalMoves, status: status,
    evaluate: evaluate, findBestMove: findBestMove, moveLabel: moveLabel
  };
});
