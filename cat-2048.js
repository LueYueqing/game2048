/* Cat 2048 — compact classic 4x4 2048 with a cat theme. */
(function () {
    'use strict';

    const SIZE = 4;
    const BEST_KEY = 'game2048vip_cat_best';
    const PALETTE = {
        2: ['#f6e0cf', '#776e65'], 4: ['#f5cfa8', '#776e65'],
        8: ['#f7b277', '#fff'], 16: ['#f59b62', '#fff'],
        32: ['#ed7f61', '#fff'], 64: ['#e25f4b', '#fff'],
        128: ['#e8cf7b', '#fff'], 256: ['#e4c565', '#fff'],
        512: ['#dfba50', '#fff'], 1024: ['#d8af3c', '#fff'],
        2048: ['#cf9e26', '#fff']
    };

    const board = document.getElementById('cat-board');
    const scoreEl = document.getElementById('score');
    const bestEl = document.getElementById('best');
    const newBtn = document.getElementById('new');
    const overlay = document.getElementById('overlay');
    const overlayTitle = document.getElementById('overlay-title');
    const overlayText = document.getElementById('overlay-text');
    const againBtn = document.getElementById('again');
    const keepBtn = document.getElementById('keep');

    const cells = [];
    let grid, score, best, won, over;

    function readBest() {
        try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch (e) { return 0; }
    }

    function spawn() {
        const empty = [];
        for (let i = 0; i < SIZE * SIZE; i++) if (!grid[i]) empty.push(i);
        if (!empty.length) return;
        grid[empty[Math.floor(Math.random() * empty.length)]] = Math.random() < 0.9 ? 2 : 4;
    }

    function start() {
        grid = Array(SIZE * SIZE).fill(0);
        score = 0;
        won = false;
        over = false;
        spawn();
        spawn();
        overlay.hidden = true;
        keepBtn.hidden = true;
        render();
    }

    function slideLine(line) {
        const tiles = line.filter(Boolean);
        const result = [];
        let gained = 0;
        for (let i = 0; i < tiles.length; i++) {
            if (tiles[i] === tiles[i + 1]) {
                const value = tiles[i] * 2;
                result.push(value);
                gained += value;
                i++;
            } else {
                result.push(tiles[i]);
            }
        }
        while (result.length < SIZE) result.push(0);
        return { result, gained };
    }

    function move(direction) {
        if (over) return;
        let changed = false;
        let gained = 0;
        for (let i = 0; i < SIZE; i++) {
            const indexes = [];
            for (let j = 0; j < SIZE; j++) {
                const row = direction === 'up' ? j : direction === 'down' ? SIZE - 1 - j : i;
                const col = direction === 'left' ? j : direction === 'right' ? SIZE - 1 - j : i;
                indexes.push(row * SIZE + col);
            }
            const before = indexes.map(k => grid[k]);
            const { result, gained: lineGained } = slideLine(before);
            gained += lineGained;
            indexes.forEach((k, j) => { grid[k] = result[j]; });
            if (before.some((v, j) => v !== result[j])) changed = true;
        }
        if (!changed) return;
        score += gained;
        if (score > best) { best = score; try { localStorage.setItem(BEST_KEY, String(best)); } catch (e) { /* storage disabled */ } }
        spawn();
        render();

        if (!won && grid.includes(2048)) {
            won = true;
            showOverlay('You made 2048!', 'Your score is ' + score + '. Keep playing for 4096 and beyond.', true);
        } else if (!hasMoves()) {
            over = true;
            showOverlay('No moves left', 'The board is locked. Final score: ' + score + '.', false);
        }
    }

    function hasMoves() {
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                const v = grid[r * SIZE + c];
                if (!v || (c < SIZE - 1 && v === grid[r * SIZE + c + 1]) ||
                    (r < SIZE - 1 && v === grid[(r + 1) * SIZE + c])) return true;
            }
        }
        return false;
    }

    function showOverlay(title, text, canKeep) {
        overlayTitle.textContent = title;
        overlayText.textContent = text;
        keepBtn.hidden = !canKeep;
        overlay.hidden = false;
    }

    function render() {
        scoreEl.textContent = score;
        bestEl.textContent = best;
        for (let i = 0; i < SIZE * SIZE; i++) {
            const value = grid[i];
            const tile = cells[i].querySelector('.cat-tile');
            if (!value) {
                tile.hidden = true;
                continue;
            }
            tile.hidden = false;
            tile.textContent = '';
            const face = document.createElement('span');
            face.className = 'cat-face';
            face.textContent = '🐱';
            const num = document.createElement('span');
            num.textContent = value;
            tile.append(face, num);
            const [bg, fg] = PALETTE[value] || ['#cf9e26', '#fff'];
            tile.style.background = bg;
            tile.style.color = fg;
        }
    }

    for (let i = 0; i < SIZE * SIZE; i++) {
        const cell = document.createElement('div');
        cell.className = 'cat-cell';
        const tile = document.createElement('div');
        tile.className = 'cat-tile';
        tile.hidden = true;
        cell.appendChild(tile);
        board.appendChild(cell);
        cells.push(cell);
    }

    document.addEventListener('keydown', e => {
        const map = {
            ArrowUp: 'up', w: 'up', W: 'up',
            ArrowDown: 'down', s: 'down', S: 'down',
            ArrowLeft: 'left', a: 'left', A: 'left',
            ArrowRight: 'right', d: 'right', D: 'right'
        };
        if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
    });

    let touchStart = null;
    board.addEventListener('touchstart', e => {
        const t = e.changedTouches[0];
        touchStart = { x: t.clientX, y: t.clientY };
    }, { passive: true });
    board.addEventListener('touchend', e => {
        if (!touchStart) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStart.x;
        const dy = t.clientY - touchStart.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) {
            if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
            else move(dy > 0 ? 'down' : 'up');
        }
        touchStart = null;
    }, { passive: true });

    newBtn.addEventListener('click', start);
    againBtn.addEventListener('click', start);
    keepBtn.addEventListener('click', () => { overlay.hidden = true; });

    best = readBest();
    start();
})();
