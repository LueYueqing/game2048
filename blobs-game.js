// 2048 Blobs: drop numbered blobs into a jar; equal blobs merge on contact.
(function () {
    'use strict';

    var W = 420, H = 600, LINE = 120, DROP_Y = 56;
    var GRAVITY = 1500, STEP = 1 / 120;
    var BEST = 'blobs-2048-best';
    var COLORS = ['#ff7aa8', '#ff9f5a', '#f2c230', '#8ccf4d', '#3cc9a0', '#38b6e8', '#6f8cff', '#a77bff', '#e06be0', '#ff5f6d', '#ffd700'];

    var canvas = document.getElementById('blobs-canvas');
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr;

    var scoreEl = document.getElementById('score');
    var bestEl = document.getElementById('best');
    var nextEl = document.getElementById('next');
    var overlay = document.getElementById('overlay');
    var overlayText = document.getElementById('overlay-text');

    var blobs, score, current, upcoming, aimX, cooldown, over, danger, top, time = 0, banner = 0;
    var best = 0;
    try { best = parseInt(localStorage.getItem(BEST), 10) || 0; } catch (e) { /* storage unavailable */ }

    function level(v) { return Math.round(Math.log(v) / Math.LN2) - 1; }
    function radius(v) { return 17 + level(v) * 6.2; }
    function color(v) { return COLORS[level(v) % COLORS.length]; }

    function pick() {
        // Drops are 2 to 64, weighted toward small values; never above half the largest blob seen.
        var cap = Math.max(8, Math.min(64, top / 2));
        var pool = top >= 128 ? [2, 4, 4, 8, 8, 16, 16, 16, 32, 32, 32, 64, 64] : [2, 2, 4, 4, 4, 8, 8, 16, 16, 32];
        pool = pool.filter(function (v) { return v <= cap; });
        return pool[Math.floor(Math.random() * pool.length)];
    }

    function make(x, y, v) {
        var r = radius(v);
        return { x: Math.min(W - r, Math.max(r, x)), y: y, vx: 0, vy: 0, v: v, r: r, age: 0, wobble: 0, dead: false };
    }

    function hud() {
        if (score > best) {
            best = score;
            try { localStorage.setItem(BEST, String(best)); } catch (e) { /* storage unavailable */ }
        }
        scoreEl.textContent = score;
        bestEl.textContent = best;
        nextEl.textContent = upcoming;
    }

    function reset() {
        blobs = []; score = 0; top = 8; aimX = W / 2; cooldown = 0; over = false; danger = 0; banner = 0;
        current = 2; upcoming = pick();
        overlay.hidden = true;
        hud();
    }

    function clampAim(x) {
        var r = radius(current);
        aimX = Math.min(W - r, Math.max(r, x));
    }

    function drop() {
        if (over || cooldown > 0) return;
        clampAim(aimX);
        var b = make(aimX, DROP_Y, current);
        b.vy = 200;
        b.vx = (Math.random() - 0.5) * 8;
        blobs.push(b);
        current = upcoming; upcoming = pick();
        cooldown = 0.45;
        clampAim(aimX);
        hud();
    }

    function merge(a, b) {
        a.dead = b.dead = true;
        var n = make((a.x + b.x) / 2, (a.y + b.y) / 2, a.v * 2);
        n.vx = (a.vx + b.vx) / 2; n.vy = Math.min(0, (a.vy + b.vy) / 2) - 60;
        n.wobble = 1;
        blobs.push(n);
        score += n.v;
        if (n.v > top) top = n.v;
        if (n.v === 2048) banner = 3;
        hud();
    }

    function step(dt) {
        time += dt;
        if (over) return;
        cooldown -= dt;
        banner -= dt;
        var i, j, a, b;
        for (i = 0; i < blobs.length; i++) {
            a = blobs[i];
            a.age += dt;
            a.wobble = Math.max(0, a.wobble - dt * 2.5);
            a.vy += GRAVITY * dt;
            a.vx *= 0.995;
            a.x += a.vx * dt; a.y += a.vy * dt;
        }
        for (var it = 0; it < 6; it++) {
            for (i = 0; i < blobs.length; i++) {
                a = blobs[i];
                for (j = i + 1; j < blobs.length && !a.dead; j++) {
                    b = blobs[j];
                    if (b.dead) continue;
                    var dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
                    var d2 = dx * dx + dy * dy;
                    if (d2 > (min + 1.5) * (min + 1.5)) continue;
                    if (a.v === b.v) { merge(a, b); break; }
                    if (d2 >= min * min) continue;
                    var d = Math.sqrt(d2) || 0.01;
                    if (d2 < 0.0001) { dx = 0.01; dy = 0; }
                    var nx = dx / d, ny = dy / d;
                    var ma = a.r * a.r, mb = b.r * b.r, sum = ma + mb;
                    var push = min - d;
                    a.x -= nx * push * mb / sum; a.y -= ny * push * mb / sum;
                    b.x += nx * push * ma / sum; b.y += ny * push * ma / sum;
                    var rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
                    if (rel < 0) {
                        if (rel < -250) { a.wobble = Math.max(a.wobble, 0.6); b.wobble = Math.max(b.wobble, 0.5); }
                        var imp = -1.15 * rel / (1 / ma + 1 / mb);
                        a.vx -= imp * nx / ma; a.vy -= imp * ny / ma;
                        b.vx += imp * nx / mb; b.vy += imp * ny / mb;
                    }
                }
            }
            for (i = 0; i < blobs.length; i++) {
                a = blobs[i];
                if (a.x < a.r) { a.x = a.r; if (a.vx < 0) a.vx *= -0.3; }
                if (a.x > W - a.r) { a.x = W - a.r; if (a.vx > 0) a.vx *= -0.3; }
                if (a.y > H - a.r) {
                    a.y = H - a.r;
                    if (a.vy > 300) a.wobble = 0.7;
                    if (a.vy > 0) a.vy = a.vy > 80 ? -a.vy * 0.2 : 0;
                    a.vx *= 0.98;
                }
            }
        }
        blobs = blobs.filter(function (q) { return !q.dead; });
        var high = blobs.some(function (q) { return q.age > 1.5 && q.y - q.r < LINE; });
        danger = high ? danger + dt : Math.max(0, danger - dt * 2);
        if (danger > 2) {
            over = true;
            overlayText.textContent = 'Final score: ' + score;
            overlay.hidden = false;
        }
    }

    function drawBlob(x, y, v, r, wob, seed) {
        var s = Math.sin(time * 18 + seed) * 0.1 * wob + Math.sin(time * 2.5 + seed) * 0.015;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1 + s, 1 - s);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = color(v);
        ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(-r * 0.38, -r * 0.45, r * 0.26, r * 0.14, -0.6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
        var txt = String(v);
        var size = r * (txt.length > 3 ? 0.62 : txt.length > 2 ? 0.75 : 0.95);
        ctx.font = 'bold ' + size.toFixed(1) + 'px Arial, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(40,20,60,0.55)'; ctx.strokeText(txt, 0, 1);
        ctx.fillStyle = '#fff'; ctx.fillText(txt, 0, 1);
        ctx.restore();
    }

    function draw() {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = '#2b2350'; ctx.fillRect(0, 0, W, H);
        ctx.setLineDash([10, 8]);
        ctx.strokeStyle = danger > 0 ? '#ff5f6d' : 'rgba(255,255,255,0.35)';
        ctx.lineWidth = danger > 0 ? 3 : 2;
        ctx.beginPath(); ctx.moveTo(0, LINE); ctx.lineTo(W, LINE); ctx.stroke();
        ctx.setLineDash([]);
        if (!over && cooldown <= 0) {
            ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(aimX, DROP_Y); ctx.lineTo(aimX, H); ctx.stroke();
            drawBlob(aimX, DROP_Y, current, radius(current), 0, 0);
        }
        blobs.forEach(function (b, i) { drawBlob(b.x, b.y, b.v, b.r, b.wobble, i); });
        if (banner > 0) {
            ctx.font = 'bold 30px Arial, sans-serif'; ctx.textAlign = 'center';
            ctx.fillStyle = '#ffd700'; ctx.fillText('2048 blob! Keep going', W / 2, 170);
        }
    }

    var last = 0, acc = 0;
    function frame(t) {
        var dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
        last = t; acc += dt;
        while (acc >= STEP) { step(STEP); acc -= STEP; }
        draw();
        requestAnimationFrame(frame);
    }

    function aimAt(e) {
        var rect = canvas.getBoundingClientRect();
        clampAim((e.clientX - rect.left) / rect.width * W);
    }
    var aiming = false;
    canvas.addEventListener('pointerdown', function (e) {
        aiming = true; aimAt(e);
        if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', function (e) { if (aiming || e.pointerType === 'mouse') aimAt(e); });
    canvas.addEventListener('pointerup', function (e) { if (aiming) { aiming = false; aimAt(e); drop(); } });
    canvas.addEventListener('pointercancel', function () { aiming = false; });

    document.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (k === 'ArrowLeft' || k === 'a') { e.preventDefault(); clampAim(aimX - 24); }
        else if (k === 'ArrowRight' || k === 'd') { e.preventDefault(); clampAim(aimX + 24); }
        else if (k === ' ' || k === 'ArrowDown' || k === 's') {
            if (k === ' ' && e.target.closest && e.target.closest('button, a')) return;
            e.preventDefault(); drop();
        }
    });

    document.getElementById('new').addEventListener('click', function () { reset(); this.blur(); });
    document.getElementById('again').addEventListener('click', reset);
    document.querySelectorAll('[data-blob]').forEach(function (el) {
        el.style.background = color(parseInt(el.getAttribute('data-blob'), 10));
    });

    reset();
    requestAnimationFrame(frame);
})();
