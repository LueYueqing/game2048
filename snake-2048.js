/* 2048 Snake — grid snake with doubling numbered fruit. */
(function () {
    'use strict';

    const GRID = 15;
    const CELL = 24;
    const STEP_MS = 145;
    const BEST_KEY = 'game2048vip_snake_best';

    const canvas = document.getElementById('snake-canvas');
    const ctx = canvas.getContext('2d');
    const scoreEl = document.getElementById('score');
    const bestEl = document.getElementById('best');
    const nextEl = document.getElementById('next');
    const overlay = document.getElementById('overlay');
    const overlayTitle = document.getElementById('overlay-title');
    const overlayText = document.getElementById('overlay-text');
    const againBtn = document.getElementById('again');
    const continueBtn = document.getElementById('continue');
    const startBtn = document.getElementById('start');
    const padButtons = document.querySelectorAll('[data-dir]');

    let snake, dir, nextDir, fruit, fruitIndex, score, best, running, timer, won;

    function readBest() {
        try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch (e) { return 0; }
    }

    function writeBest(value) {
        try { localStorage.setItem(BEST_KEY, String(value)); } catch (e) { /* storage disabled */ }
    }

    function placeFruit() {
        let x, y;
        do {
            x = Math.floor(Math.random() * GRID);
            y = Math.floor(Math.random() * GRID);
        } while (snake.some(seg => seg.x === x && seg.y === y));
        const value = fruitValue();
        return { x, y, value };
    }

    function fruitValue() {
        // Each eaten fruit doubles the next one: 2, 4, 8 ... 2048.
        return Math.min(2048, Math.pow(2, Math.min(fruitIndex + 1, 11)));
    }

    function updateHud() {
        scoreEl.textContent = score;
        bestEl.textContent = best;
        nextEl.textContent = fruit ? fruit.value : 2;
    }

    function reset() {
        snake = [
            { x: 7, y: 7 },
            { x: 6, y: 7 },
            { x: 5, y: 7 }
        ];
        dir = { x: 1, y: 0 };
        nextDir = dir;
        score = 0;
        fruitIndex = 0;
        won = false;
        fruit = { x: 11, y: 7, value: 2 };
        overlay.hidden = true;
        continueBtn.hidden = true;
        startBtn.hidden = true;
        updateHud();
        draw();
        if (timer) clearInterval(timer);
        timer = setInterval(step, STEP_MS);
        running = true;
    }

    function stop(reason, title) {
        running = false;
        clearInterval(timer);
        overlayTitle.textContent = title;
        overlayText.textContent = reason + ' Final score: ' + score + '.';
        continueBtn.hidden = true;
        overlay.hidden = false;
    }

    function step() {
        dir = nextDir;
        const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
        if (head.x < 0 || head.x >= GRID || head.y < 0 || head.y >= GRID) {
            stop('The snake hit the wall.', 'Game Over');
            return;
        }
        const eating = head.x === fruit.x && head.y === fruit.y;
        const body = eating ? snake : snake.slice(0, -1);
        if (body.some(seg => seg.x === head.x && seg.y === head.y)) {
            stop('The snake ran into itself.', 'Game Over');
            return;
        }
        snake.unshift(head);
        if (!eating) snake.pop();

        if (eating) {
            score += fruit.value;
            if (score > best) { best = score; writeBest(best); }
            if (fruit.value >= 2048 && !won) {
                won = true;
                updateHud();
                draw();
                running = false;
                clearInterval(timer);
                overlayTitle.textContent = 'You reached 2048!';
                overlayText.textContent = 'You collected the 2048 fruit for a score of ' + score + '. Keep going for a higher score.';
                continueBtn.hidden = false;
                overlay.hidden = false;
                return;
            }
            fruitIndex++;
            fruit = placeFruit();
        }
        updateHud();
        draw();
    }

    function setDirection(x, y) {
        if (dir.x === -x && dir.y === -y) return;
        nextDir = { x, y };
    }

    function fruitColor(value) {
        const colors = {
            2: '#f2b8c6', 4: '#f7c59f', 8: '#f6dd94', 16: '#f4d06f',
            32: '#b7e4c7', 64: '#95d5b2', 128: '#74c69d', 256: '#52b788',
            512: '#40916c', 1024: '#2d6a4f', 2048: '#d4a017'
        };
        return colors[value] || '#d4a017';
    }

    function draw() {
        ctx.fillStyle = '#262044';
        ctx.fillRect(0, 0, GRID * CELL, GRID * CELL);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        for (let i = 1; i < GRID; i++) {
            ctx.beginPath();
            ctx.moveTo(i * CELL, 0);
            ctx.lineTo(i * CELL, GRID * CELL);
            ctx.moveTo(0, i * CELL);
            ctx.lineTo(GRID * CELL, i * CELL);
            ctx.stroke();
        }

        const fx = fruit.x * CELL;
        const fy = fruit.y * CELL;
        ctx.fillStyle = fruitColor(fruit.value);
        ctx.beginPath();
        ctx.roundRect(fx + 2, fy + 2, CELL - 4, CELL - 4, 5);
        ctx.fill();
        ctx.fillStyle = fruit.value >= 512 ? '#fff' : '#2b2350';
        ctx.font = 'bold ' + (fruit.value >= 1024 ? 8 : 10) + 'px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(fruit.value), fx + CELL / 2, fy + CELL / 2 + 0.5);

        snake.forEach((seg, index) => {
            ctx.fillStyle = index === 0 ? '#8ef0d8' : '#52c4a8';
            ctx.beginPath();
            ctx.roundRect(seg.x * CELL + 1.5, seg.y * CELL + 1.5, CELL - 3, CELL - 3, 5);
            ctx.fill();
            if (index === 0) {
                ctx.fillStyle = '#1b3b3a';
                const cx = seg.x * CELL + CELL / 2 + dir.x * 4;
                const cy = seg.y * CELL + CELL / 2 + dir.y * 4;
                const eyes = dir.x !== 0
                    ? [[cx, cy - 4], [cx, cy + 4]]
                    : [[cx - 4, cy], [cx + 4, cy]];
                eyes.forEach(([ex, ey]) => {
                    ctx.beginPath();
                    ctx.arc(ex, ey, 1.8, 0, Math.PI * 2);
                    ctx.fill();
                });
            }
        });
    }

    document.addEventListener('keydown', e => {
        const keys = {
            ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
            ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
            ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
            ArrowRight: [1, 0], d: [1, 0], D: [1, 0]
        };
        const move = keys[e.key];
        if (move) {
            e.preventDefault();
            setDirection(move[0], move[1]);
        }
    });

    let touchStart = null;
    canvas.addEventListener('touchstart', e => {
        const t = e.changedTouches[0];
        touchStart = { x: t.clientX, y: t.clientY };
    }, { passive: true });
    canvas.addEventListener('touchend', e => {
        if (!touchStart) return;
        const t = e.changedTouches[0];
        const dx = t.clientX - touchStart.x;
        const dy = t.clientY - touchStart.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) {
            if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? 1 : -1, 0);
            else setDirection(0, dy > 0 ? 1 : -1);
        }
        touchStart = null;
    }, { passive: true });

    padButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const map = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
            const move = map[btn.dataset.dir];
            if (move) setDirection(move[0], move[1]);
        });
    });

    againBtn.addEventListener('click', reset);
    startBtn.addEventListener('click', reset);
    continueBtn.addEventListener('click', () => {
        overlay.hidden = true;
        continueBtn.hidden = true;
        running = true;
        timer = setInterval(step, STEP_MS);
    });

    best = readBest();
    reset();
    running = false;
    clearInterval(timer);
    overlayTitle.textContent = 'Ready to play?';
    overlayText.textContent = 'Collect numbered fruit to raise your score. Each fruit doubles the next one, up to 2048.';
    startBtn.hidden = false;
    overlay.hidden = false;
    updateHud();
    draw();
})();
