// Cookie 2048: classic 4x4 sliding rules with cookie artwork drawn in SVG.
(function () {
    'use strict';

    var SIZE = 4;
    var STORE = 'cookie-2048-state';
    var BEST = 'cookie-2048-best';

    function dots(color, r, pts) {
        return pts.map(function (p) {
            return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r + '" fill="' + color + '"/>';
        }).join('');
    }
    var SPOTS = [[36, 34], [60, 30], [50, 50], [30, 58], [68, 52], [46, 70], [64, 70]];
    function disc(fill, edge) {
        return '<circle cx="50" cy="50" r="42" fill="' + fill + '" stroke="' + edge + '" stroke-width="5"/>';
    }
    function star(fill, edge) {
        var pts = [];
        for (var i = 0; i < 10; i++) {
            var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 22 : 46;
            pts.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (53 + r * Math.sin(a)).toFixed(1));
        }
        return '<polygon points="' + pts.join(' ') + '" fill="' + fill + '" stroke="' + edge + '" stroke-width="5" stroke-linejoin="round"/>';
    }

    var COOKIES = [
        { name: 'Sugar Cookie', bg: '#fbf1df', art: disc('#f3d7a4', '#d9b277') + dots('#ffffff', 3, SPOTS) },
        { name: 'Butter Biscuit', bg: '#f8e6c0', art: '<rect x="14" y="14" width="72" height="72" rx="14" fill="#eec46f" stroke="#c99a45" stroke-width="5"/>' + dots('#b98436', 3.5, [[34, 34], [50, 34], [66, 34], [34, 50], [50, 50], [66, 50], [34, 66], [50, 66], [66, 66]]) },
        { name: 'Oat Cookie', bg: '#f1dcc0', art: disc('#c99a62', '#a37540') + dots('#f0d6a8', 4.5, SPOTS) },
        { name: 'Gingerbread Star', bg: '#f4d2b0', art: star('#b86b35', '#8c4a20') + dots('#fff6e8', 4, [[50, 40], [42, 60], [58, 60]]) },
        { name: 'Jam Heart', bg: '#f7cfcf', art: '<path d="M50 86C14 62 8 40 18 26c10-13 26-9 32 4 6-13 22-17 32-4 10 14 4 36-32 60z" fill="#efc98c" stroke="#cf9f5c" stroke-width="5"/><path d="M50 68C32 55 29 44 34 38c5-6 13-4 16 3 3-7 11-9 16-3 5 6 2 17-16 30z" fill="#d62f4b"/>' },
        { name: 'Matcha Cookie', bg: '#dbe8c4', art: disc('#93b25a', '#6f8c3c') + '<path d="M26 44c12-10 36-10 48 0M24 58c14 10 38 10 52 0" stroke="#e8f2d0" stroke-width="5" fill="none" stroke-linecap="round"/>' },
        { name: 'Cream Sandwich', bg: '#e2d6cf', art: '<rect x="12" y="24" width="76" height="20" rx="10" fill="#4a2c20"/><rect x="16" y="43" width="68" height="14" rx="6" fill="#fffaf0"/><rect x="12" y="56" width="76" height="20" rx="10" fill="#4a2c20"/>' },
        { name: 'Sprinkle Cookie', bg: '#f6d5e8', art: disc('#e9bd82', '#c89458') + '<circle cx="50" cy="50" r="33" fill="#f59ac4"/>' + '<g stroke-width="4" stroke-linecap="round"><path d="M34 36l6 4M58 62l6-3" stroke="#3d8bd9"/><path d="M60 34l-3 7M36 60l7 2" stroke="#f7c531"/><path d="M48 48l6 3M66 48l5 4" stroke="#4caf6a"/></g>' },
        { name: 'Berry Macaron', bg: '#d9d3f0', art: '<path d="M12 44c0-18 16-28 38-28s38 10 38 28z" fill="#8f7fd6"/><rect x="16" y="44" width="68" height="12" rx="5" fill="#fff3f8"/><path d="M12 56c0 18 16 28 38 28s38-10 38-28z" fill="#8f7fd6"/>' },
        { name: 'Choco Chunk', bg: '#e7c3a5', art: disc('#d9a066', '#b0763c') + '<g fill="#4b2a18"><rect x="28" y="28" width="13" height="12" rx="3"/><rect x="56" y="26" width="12" height="13" rx="3"/><rect x="42" y="45" width="14" height="12" rx="3"/><rect x="26" y="58" width="12" height="12" rx="3"/><rect x="60" y="58" width="13" height="12" rx="3"/></g>' },
        { name: 'Golden Crown', bg: '#ffe08a', art: disc('#f2b632', '#c98a12') + '<path d="M28 62l-4-26 13 11 13-17 13 17 13-11-4 26z" fill="#fff4c2" stroke="#a86d08" stroke-width="3" stroke-linejoin="round"/>' + dots('#e0453a', 4, [[50, 54]]) }
    ];

    function level(v) { return Math.round(Math.log(v) / Math.LN2) - 1; }
    function cookie(v) { return COOKIES[Math.min(level(v), COOKIES.length - 1)]; }
    function svg(v) { return '<svg viewBox="0 0 100 100" aria-hidden="true">' + cookie(v).art + '</svg>'; }

    function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function save(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }

    var boardEl = document.getElementById('cookie-board');
    var scoreEl = document.getElementById('score');
    var bestEl = document.getElementById('best');
    var undoBtn = document.getElementById('undo');
    var overlay = document.getElementById('overlay');
    var overlayTitle = document.getElementById('overlay-title');
    var overlayText = document.getElementById('overlay-text');
    var keepBtn = document.getElementById('keep');

    var board, score, won, history = [], fresh = {};
    var best = parseInt(load(BEST), 10) || 0;
    var cells = [];
    for (var i = 0; i < 16; i++) {
        var c = document.createElement('div');
        c.className = 'cookie-cell';
        boardEl.appendChild(c);
        cells.push(c);
    }

    function spawn() {
        var empty = [];
        board.forEach(function (v, i) { if (!v) empty.push(i); });
        if (!empty.length) return;
        var i = empty[Math.floor(Math.random() * empty.length)];
        board[i] = Math.random() < 0.9 ? 2 : 4;
        fresh[i] = true;
    }

    // Cell indexes of each line, starting at the edge tiles move toward.
    function lines(dir) {
        var out = [];
        for (var a = 0; a < SIZE; a++) {
            var line = [];
            for (var b = 0; b < SIZE; b++) {
                if (dir === 'left') line.push(a * 4 + b);
                if (dir === 'right') line.push(a * 4 + 3 - b);
                if (dir === 'up') line.push(b * 4 + a);
                if (dir === 'down') line.push((3 - b) * 4 + a);
            }
            out.push(line);
        }
        return out;
    }

    function canMove() {
        for (var i = 0; i < 16; i++) {
            if (!board[i]) return true;
            if (i % 4 < 3 && board[i] === board[i + 1]) return true;
            if (i < 12 && board[i] === board[i + 4]) return true;
        }
        return false;
    }

    function move(dir) {
        if (!overlay.hidden) return;
        var next = board.slice(), gained = 0, moved = false, marks = {}, reached = false;
        lines(dir).forEach(function (line) {
            var vals = line.map(function (i) { return board[i]; }).filter(Boolean);
            var out = [];
            for (var k = 0; k < vals.length; k++) {
                if (vals[k] === vals[k + 1]) {
                    var v = vals[k] * 2;
                    marks[line[out.length]] = true;
                    out.push(v);
                    gained += v;
                    if (v === 2048) reached = true;
                    k++;
                } else out.push(vals[k]);
            }
            line.forEach(function (i, k) {
                next[i] = out[k] || 0;
                if (next[i] !== board[i]) moved = true;
            });
        });
        if (!moved) return;
        history.push({ board: board.slice(), score: score, won: won });
        if (history.length > 20) history.shift();
        board = next;
        score += gained;
        fresh = marks;
        spawn();
        if (reached && !won) {
            won = true;
            show('Golden Crown!', 'You baked the top cookie. Keep going for a higher score.', true);
        } else if (!canMove()) {
            show('Tray is full', 'Final score: ' + score, false);
        }
        render();
    }

    function show(title, text, keep) {
        overlayTitle.textContent = title;
        overlayText.textContent = text;
        keepBtn.hidden = !keep;
        overlay.hidden = false;
    }

    function render() {
        cells.forEach(function (cell, i) {
            var v = board[i];
            if (!v) { cell.innerHTML = ''; cell.removeAttribute('aria-label'); return; }
            var ck = cookie(v);
            cell.setAttribute('aria-label', ck.name + ' ' + v);
            cell.innerHTML = '<div class="cookie-tile' + (fresh[i] ? ' pop' : '') + '" style="--tile:' + ck.bg + '" title="' + ck.name + '">' + svg(v) + '<span class="cookie-num">' + v + '</span></div>';
        });
        fresh = {};
        if (score > best) { best = score; save(BEST, String(best)); }
        scoreEl.textContent = score;
        bestEl.textContent = best;
        undoBtn.disabled = !history.length;
        save(STORE, JSON.stringify({ board: board, score: score, won: won }));
    }

    function reset() {
        board = new Array(16).fill(0);
        score = 0; won = false; history = [];
        overlay.hidden = true;
        spawn(); spawn();
        render();
    }

    function undo() {
        var s = history.pop();
        if (!s) return;
        board = s.board; score = s.score; won = s.won;
        overlay.hidden = true;
        render();
    }

    var KEYS = { ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down' };
    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (KEYS[key]) { e.preventDefault(); move(KEYS[key]); }
        else if (key === 'u') undo();
    });

    var start = null;
    boardEl.addEventListener('pointerdown', function (e) { start = [e.clientX, e.clientY]; });
    window.addEventListener('pointerup', function (e) {
        if (!start) return;
        var dx = e.clientX - start[0], dy = e.clientY - start[1];
        start = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
        move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    });
    window.addEventListener('pointercancel', function () { start = null; });

    document.getElementById('new').addEventListener('click', function () { reset(); this.blur(); });
    document.getElementById('again').addEventListener('click', reset);
    keepBtn.addEventListener('click', function () { overlay.hidden = true; if (!canMove()) show('Tray is full', 'Final score: ' + score, false); });
    undoBtn.addEventListener('click', function () { undo(); this.blur(); });

    document.querySelectorAll('[data-cookie]').forEach(function (el) {
        el.innerHTML = svg(parseInt(el.getAttribute('data-cookie'), 10));
    });

    try {
        var s = JSON.parse(load(STORE));
        if (s && Array.isArray(s.board) && s.board.length === 16) {
            board = s.board; score = s.score || 0; won = !!s.won;
            if (canMove()) { render(); return; }
        }
    } catch (e) { /* ignore a damaged save */ }
    reset();
})();
