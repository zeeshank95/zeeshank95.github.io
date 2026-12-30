/* FlowMentor project page: the race panel. Everything on screen is a function of one number, u = position on the timeline. */
(function () {
'use strict';
const root = document.getElementById('race'); if (!root) return;
const D = JSON.parse(document.getElementById('race-data').textContent), W = 'resources/race/';
const RUNS = ['rl', 'opd', 'both'], COL = { rl: 'var(--rl)', opd: 'var(--opd-l)', both: 'var(--both)' }, N = D.steps.length, T = 400, COLS = 6;
const M = D.mentor, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = s => root.querySelector(s), clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/* ---- values: straight lines between the measured checkpoints */
const stepAt = u => { const i = Math.min(Math.floor(u), N - 2); return lerp(D.steps[i], D.steps[i + 1], u - i); };
function valueAt(run, s) {
    const c = D.curves[run]; let i = 1; while (i < c.length - 1 && c[i][0] < s) i++;
    const a = c[i - 1], b = c[i], t = clamp((s - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

/* ---- pictures: one sprite per run, neighbouring checkpoints are cross-faded */
const cache = {};
function load(id) {
    if (cache[id]) return cache[id];
    const o = { ready: false, sheet: {}, last: {} }, one = (bag, run, src) => new Promise(ok => { const im = new Image(); im.onload = () => { bag[run] = im; ok(); }; im.onerror = () => { if (im.dataset.again) return ok(); im.dataset.again = 1; setTimeout(() => { im.src = W + src + '?2'; }, 400); }; im.src = W + src; });
    o.lasts = Promise.all(RUNS.map(r => one(o.last, r, id + '_' + r + '_last.webp')));
    o.all = Promise.all([o.lasts, ...RUNS.map(r => one(o.sheet, r, id + '_' + r + '.webp'))]).then(() => { o.ready = true; });
    return cache[id] = o;
}
function paint(run, u) {
    const cv = $('[data-run=' + run + '] canvas'), x = cv.getContext('2d'), o = cache[D.items[cur].id]; if (!o) return;
    if ((u >= N - 1 || !o.sheet[run]) && o.last[run]) { x.globalAlpha = 1; x.drawImage(o.last[run], 0, 0, cv.width, cv.height); return; }
    if (!o.sheet[run]) return;
    const i = Math.min(Math.floor(u), N - 2), f = smooth((u - i - .3) / .7);
    const tile = (k, a) => { x.globalAlpha = a; x.drawImage(o.sheet[run], (k % COLS) * T + .5, Math.floor(k / COLS) * T + .5, T - 1, T - 1, 0, 0, cv.width, cv.height); };
    tile(i, 1); if (f > 0) tile(i + 1, f); x.globalAlpha = 1;
}

/* ---- plot: composition against image quality, the frame follows the three policies */
const PW = 350, PH = 352, L = 32, R = 12, TOP = 32, B = 44, NS = 'http://www.w3.org/2000/svg';
const svg = $('.race-plot svg'); svg.setAttribute('viewBox', '0 0 ' + PW + ' ' + PH);
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
const set = (e, a) => { for (const k in a) e.setAttribute(k, a[k]); };
const txt = (s, a, p) => { const e = el('text', Object.assign({ 'font-size': 12, fill: 'var(--tx2)' }, a), p); e.textContent = s; return e; };
const defs = el('defs', {}), clip = el('clipPath', { id: 'race-clip' }, defs); el('rect', { x: L, y: TOP, width: PW - L - R, height: PH - TOP - B }, clip);
const inner = el('g', { 'clip-path': 'url(#race-clip)' });
el('rect', { x: L, y: TOP, width: PW - L - R, height: PH - TOP - B, fill: 'var(--bg2)' }, inner);
const beyond = el('rect', { fill: '#cf4fee', 'fill-opacity': .13 }, inner), grid = el('g', {}, inner), ticks = el('g', {});
const mv = el('line', { stroke: 'var(--mean)', 'stroke-width': 1.3, 'stroke-dasharray': '4 4', 'stroke-opacity': .65 }, inner), mh = el('line', { stroke: 'var(--mean)', 'stroke-width': 1.3, 'stroke-dasharray': '4 4', 'stroke-opacity': .65 }, inner);
const beyondT = txt('beyond the Mentor', { 'font-size': 12.5, 'font-weight': 700, fill: 'var(--accent)' }, inner);
const trails = {}, dots = {}, names = {};
RUNS.forEach(r => { trails[r] = el('polyline', { fill: 'none', stroke: COL[r], 'stroke-width': r === 'both' ? 3.5 : 2.6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-opacity': .85 }, inner); });
const star = el('path', { fill: 'var(--tx)', stroke: 'var(--bg)', 'stroke-width': 1.5 }, inner), starT = txt('Mentor', { 'font-size': 13, 'font-weight': 700, fill: 'var(--tx)', stroke: 'var(--bg2)', 'stroke-width': 4, 'paint-order': 'stroke', 'text-anchor': 'end' }, inner);
RUNS.forEach(r => { dots[r] = el('circle', { r: r === 'both' ? 9 : 7.5, fill: COL[r], stroke: 'var(--bg)', 'stroke-width': 2 }, inner); });
RUNS.forEach(r => { names[r] = txt({ rl: 'RL only', opd: 'OPD only', both: 'RL + OPD' }[r], { 'font-size': 13.5, 'font-weight': 700, fill: 'var(--tx)', stroke: 'var(--bg2)', 'stroke-width': 4, 'paint-order': 'stroke' }, inner); });
txt('Composition (GenEval-1) \u2192', { x: PW - R, y: PH - 6, 'text-anchor': 'end', 'font-size': 13, fill: 'var(--tx)' }); txt('\u2191 Image quality (HPSv3)', { x: L - 26, y: 20, 'font-size': 13, fill: 'var(--tx)' });
/* labels: each one takes the first free side of its dot (its last side first), or hides */
const side = {}, WD = { both: 68, rl: 52, opd: 62, mentor: 48 };
function place(P, X, Y, mx, my, zoom) {
    const pts = RUNS.map(r => [r, X(P[r][0]), Y(P[r][1]), r === 'both' ? 11 : 9]).concat([['mentor', mx, my, 10]]), used = [];
    [pts[2], pts[0], pts[1], pts[3]].forEach(([k, x, y, q]) => {
        const w = WD[k], opts = { r: [x + q + 4, y - 8], l: [x - q - 4 - w, y - 8], b: [x - w / 2, y + q + 3], t: [x - w / 2, y - q - 17] };
        const free = ([a, b]) => a > L + 2 && a + w < PW - 2 && b > TOP + 2 && b + 16 < PH - B && !used.some(o => a < o[2] && a + w > o[0] && b < o[3] && b + 16 > o[1]) && !pts.some(o => o[0] !== k && a < o[1] + o[3] && a + w > o[1] - o[3] && b < o[2] + o[3] && b + 16 > o[2] - o[3]);
        const order = [side[k]].concat(k === 'opd' ? ['b', 'l', 't', 'r'] : k === 'mentor' ? ['l', 'b', 't', 'r'] : ['r', 't', 'b', 'l']).filter(Boolean), at = order.find(o => free(opts[o])), e = k === 'mentor' ? starT : names[k];
        if (!at) { e.setAttribute('opacity', 0); return; }
        side[k] = at; const [a, b] = opts[at]; used.push([a, b, a + w, b + 16]); set(e, { x: a + w / 2, y: b + 12.5, opacity: 1, 'text-anchor': 'middle' });
    });
}
const five = (x, y, r) => 'M' + [...Array(10)].map((_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .45 : r; return (x + q * Math.cos(a)).toFixed(1) + ' ' + (y + q * Math.sin(a)).toFixed(1); }).join('L') + 'Z';
function plot(s) {
    const P = {}; RUNS.forEach(r => { P[r] = valueAt(r, s); });
    const zoom = smooth((s - 330) / 170);
    const x0 = lerp(Math.min(...RUNS.map(r => P[r][0])) - 4, 81, zoom), x1 = lerp(100, 97.4, zoom), y0 = lerp(Math.min(5.5, Math.min(...RUNS.map(r => P[r][1])) - 1), 7.7, zoom), y1 = 12.7;
    const X = v => L + (v - x0) / (x1 - x0) * (PW - L - R), Y = v => TOP + (y1 - v) / (y1 - y0) * (PH - TOP - B);
    const sx = x1 - x0 > 34 ? 10 : 5, sy = y1 - y0 > 9 ? 2 : 1; let g = '', k = '';
    for (let v = Math.ceil(x0 / sx) * sx; v <= x1; v += sx) { g += '<line x1="' + X(v) + '" x2="' + X(v) + '" y1="' + TOP + '" y2="' + (PH - B) + '"/>'; k += '<text x="' + X(v) + '" y="' + (PH - B + 17) + '" text-anchor="middle">' + v + '</text>'; }
    for (let v = Math.ceil(y0 / sy) * sy; v <= y1; v += sy) { g += '<line y1="' + Y(v) + '" y2="' + Y(v) + '" x1="' + L + '" x2="' + (PW - R) + '"/>'; k += '<text x="' + (L - 7) + '" y="' + (Y(v) + 4) + '" text-anchor="end">' + v + '</text>'; }
    grid.innerHTML = g; set(grid, { stroke: 'var(--grid)', 'stroke-width': 1 }); ticks.innerHTML = k; set(ticks, { fill: 'var(--tx3)', 'font-size': 12 });
    const mx = X(M[0]), my = Y(M[1]);
    set(mv, { x1: mx, x2: mx, y1: TOP, y2: PH - B }); set(mh, { y1: my, y2: my, x1: L, x2: PW - R }); place(P, X, Y, mx, my, zoom); set(beyond, { x: mx, y: TOP, width: PW - R - mx, height: my - TOP });
    set(beyondT, { x: mx + 8, y: TOP + 17, opacity: smooth((s - 330) / 120) }); star.setAttribute('d', five(mx, my, 10));
    RUNS.forEach(r => {
        const c = D.curves[r].filter(p => p[0] < s).map(p => X(p[1]).toFixed(1) + ',' + Y(p[2]).toFixed(1)), x = X(P[r][0]), y = Y(P[r][1]);
        trails[r].setAttribute('points', c.concat(x.toFixed(1) + ',' + y.toFixed(1)).join(' ')); set(dots[r], { cx: x, cy: y });
    });
    return P;
}

/* ---- one frame */
let u = N - 1, cur = 0, on = false, t0 = 0, touched = false;
const range = $('.race-tl input'), stepB = $('.race-step b'), play = $('.race-play');
const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>';
function draw() {
    const s = stepAt(u); RUNS.forEach(r => paint(r, u));
    range.value = u; range.style.setProperty('--p', u / (N - 1) * 100 + '%'); range.setAttribute('aria-valuetext', 'training step ' + Math.round(s)); stepB.textContent = Math.round(s); root.classList.toggle('end', u >= N - 1.02);
}
const MS = 330;     /* time per checkpoint */
function tick(now) {
    if (!on) return; if (!cache[D.items[cur].id].ready) { t0 = now; return requestAnimationFrame(tick); }
    u = clamp(u + Math.min(now - t0, 100) / MS, 0, N - 1); t0 = now; draw(); if (u >= N - 1) return stop(); requestAnimationFrame(tick);
}
/* the plot does not depend on the chosen image: it is drawn once, when the panel comes into view, and then stays */
function plotOnce() { let v = 0, last = 0; plot(0); (function go(now) { if (last) v = clamp(v + Math.min(now - last, 100) / MS, 0, N - 1); last = now; plot(stepAt(v)); if (v < N - 1) requestAnimationFrame(go); })(performance.now()); }
function start() { if (u >= N - 1) u = 0; on = true; t0 = performance.now(); play.innerHTML = PAUSE; play.setAttribute('aria-label', 'Pause'); draw(); requestAnimationFrame(tick); }
function stop() { on = false; play.innerHTML = PLAY; play.setAttribute('aria-label', 'Play'); }
function pick(k, go) {
    cur = k; const it = D.items[k], o = load(it.id); root.querySelectorAll('.race-pick').forEach((b, j) => { b.classList.toggle('on', j === k); b.setAttribute('aria-pressed', j === k); });
    $('.race-prompt').textContent = it.prompt; o.lasts.then(draw); o.all.then(() => { if (cur === k) draw(); }); if (go) { u = 0; start(); }
}
play.addEventListener('click', () => { touched = true; on ? stop() : start(); });
range.max = N - 1; range.addEventListener('input', () => { touched = true; stop(); u = +range.value; draw(); });
const strip = $('.race-picks'); D.items.forEach((it, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'race-pick'; b.title = it.prompt; b.setAttribute('aria-label', it.prompt); b.innerHTML = '<img src="' + W + it.id + '_thumb.webp" alt="" loading="lazy">'; b.addEventListener('click', () => { touched = true; pick(k, !still); }); strip.appendChild(b); });
const tl = $('.race-tl'); [0, 50, 100, 200, 400, 600, 800, 1080].forEach((s, j) => { const e = document.createElement('span'); e.className = 'race-tk' + (j % 2 && s < 1000 ? ' x' : ''); e.textContent = s; const f = D.steps.indexOf(s) / (N - 1); e.style.left = 'calc(10px + (100% - 20px) * ' + f + ')'; tl.appendChild(e); });
play.innerHTML = PLAY; pick(0, false); plot(stepAt(N - 1));
window.racePlot = v => plot(stepAt(v)); window.raceSeek = v => { touched = true; stop(); u = clamp(v, 0, N - 1); draw(); };
if (!still && 'IntersectionObserver' in window) { const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); if (!touched) { u = 0; start(); } cache[D.items[cur].id].all.then(plotOnce); } }, { threshold: .55 }); io.observe(root); }
})();
