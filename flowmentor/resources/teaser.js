/* Opening comparison: images of SD3.5-M and the four methods in one row, the paper's teaser plot below (GenEval-2, bubble area = training GPU-hours). */
(function () {
'use strict';
const root = document.getElementById('teaser'); if (!root) return;
const NS = 'http://www.w3.org/2000/svg', still = matchMedia('(prefers-reduced-motion: reduce)').matches, W = 'resources/teaser/';
/* key, name, supervision, GPU-hours, HPSv3, GenEval-2, fill, text colour */
const M = [['base', 'SD3.5-M', '', 0, 6.66, 18.1, 'var(--te-base)', 'var(--ink-2)'], ['grpo', 'Flow-GRPO', '1 reward', 1100, 7.13, 23.4, '#e8960c', 'var(--te-grpo)'], ['nft', 'DiffusionNFT', '5 rewards', 1050, 8.51, 27.8, '#e5484d', 'var(--te-nft)'], ['opd', 'Flow-OPD', '4 teachers', 4600, 8.69, 23.1, '#5b6ee1', 'var(--te-opd)'], ['ours', 'FlowMentor', '1 Mentor', 98, 9.65, 32.4, '#cf4fee', 'var(--accent)']];
/* prompt, then what each image shows (counted by eye); all five look the same, nothing is marked as better */
const P = [[346, 'five cats on top of a suitcase in front of a truck', '3 cats', '4 cats', '7 cats', '3 cats', '5 cats'], [175, 'a bear and four glass horses', '1 horse', '2 horses', '3 horses', '3 horses', '4 horses'], [362, 'three wooden trucks on top of a green elephant', '1 truck', '2 trucks', '2 trucks', '2 trucks', '3 trucks'],
    [203, 'a glass lion and a bear and four kangaroos', 'no bear', 'no bear', '3 kangaroos', 'no bear', '4 kangaroos'], [365, 'three blue koalas behind a brown penguin', 'mixed animals', '2 koalas', '2 koalas', '2 koalas', '3 koalas']];
const grid = root.querySelector('.te-grid'), strip = root.querySelector('.te-thumbs'), say = root.querySelector('.te-prompt'); let cur = -1, timer = 0;
grid.insertAdjacentHTML('beforeend', M.map(m => '<figure class="te-f ' + m[0] + '" data-k="' + m[0] + '" style="--c:' + m[6] + ';--t:' + m[7] + '"><figcaption><i></i>' + m[1] + '</figcaption><div class="te-p"><img alt=""><img alt=""><span></span></div></figure>').join('')); const figs = grid.querySelectorAll('.te-f');
P.forEach((p, j) => { const b = document.createElement('button'); b.type = 'button'; b.title = p[1]; b.setAttribute('aria-label', p[1]); b.innerHTML = '<img src="' + W + p[0] + '_thumb.webp" alt="">'; b.addEventListener('click', () => { clearInterval(timer); pick(j); }); strip.appendChild(b); });
/* the prompt, the four images and their marks change together, once all four are loaded */
const get = src => new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = src; }), file = (j, m) => W + P[j][0] + '_' + m[0] + '.webp'; let want = 0;
function pick(j) {
    want = j; const p = P[j]; [...strip.children].forEach((b, i) => { b.classList.toggle('on', i === j); b.setAttribute('aria-pressed', i === j); }); if (cur < 0) say.textContent = p[1];
    return Promise.all(M.map(m => get(file(j, m)))).then(() => {
        if (want !== j) return; cur = j; say.textContent = p[1];
        M.forEach((m, c) => { const f = figs[c], [a, b] = f.querySelectorAll('img'), next = a.classList.contains('on') ? b : a, old = next === a ? b : a, tag = f.querySelector('.te-p span'); next.src = file(j, m); next.alt = m[1] + ': ' + p[1]; next.classList.add('on'); old.classList.remove('on'); tag.textContent = p[2 + c]; });
        M.forEach(m => get(file((j + 1) % P.length, m)));
    });
}
/* plot: numbers and bubble rule (area = GPU-hours) of the paper figure; half width on a desktop, compact on a phone */
const svg = root.querySelector('.te-plot svg'), el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; }, txt = (s, a, p) => { const e = el('text', Object.assign({ 'font-size': 15, fill: 'var(--muted)' }, a), p); e.textContent = s; return e; };
let phone = null;
function plot() {
    if (phone === innerWidth < 700) return; phone = innerWidth < 700; svg.innerHTML = '';
    const PW = phone ? 430 : 620, PH = phone ? 440 : 470, L = phone ? 44 : 54, R = 8, T = 10, B = phone ? 48 : 52, S = phone ? 13 : 15, X = v => L + (v - 6.35) / (10.2 - 6.35) * (PW - L - R), Y = v => T + (35.4 - v) / (35.4 - 16.6) * (PH - T - B), rad = h => (phone ? .9 : 1) * Math.sqrt(h), at = k => { const m = M.find(q => q[0] === k); return [X(m[4]), Y(m[5]), rad(m[3])]; };
    svg.setAttribute('viewBox', '0 0 ' + PW + ' ' + PH);
    for (let v = 7; v <= 10; v++) { el('line', { x1: X(v), x2: X(v), y1: T, y2: PH - B, stroke: 'var(--grid-2)' }); txt(v, { x: X(v), y: PH - B + 20, 'text-anchor': 'middle', 'font-size': S }); }
    for (let v = 20; v <= 35; v += 5) { el('line', { y1: Y(v), y2: Y(v), x1: L, x2: PW - R, stroke: 'var(--grid-2)' }); txt(v, { x: L - 8, y: Y(v) + 5, 'text-anchor': 'end', 'font-size': S }); }
    el('path', { d: 'M' + L + ' ' + T + 'V' + (PH - B) + 'H' + (PW - R), fill: 'none', stroke: 'var(--axis)' });
    const ax = { 'text-anchor': 'middle', 'font-size': phone ? 15 : 17, 'font-weight': 600, fill: 'var(--ink)' }; txt('Image quality (HPSv3)', Object.assign({ x: (L + PW - R) / 2, y: PH - 7 }, ax)); txt('Composition (GenEval-2)', Object.assign({ x: 0, y: 0, transform: 'translate(' + (phone ? 13 : 16) + ' ' + (T + PH - B) / 2 + ') rotate(-90)' }, ax)); txt('bubble area = GPU-hours to train', { x: PW - R - 4, y: PH - B - 9, 'text-anchor': 'end', 'font-size': S - 1 });
    const [bx, by] = at('base'), bend = { grpo: 0, nft: -.14, opd: -.13, ours: -.05 }, G = {};
    M.slice(1).forEach(m => {
        const k = m[0], col = m[6], g = G[k] = el('g', { class: 'te-g ' + k, 'data-k': k }), [x, y, r0] = at(k), dx = x - bx, dy = y - by, cx = (bx + x) / 2 - dy * -bend[k], cy = (by + y) / 2 + dx * bend[k], a = Math.atan2(y - cy, x - cx), r = r0 + 4, ex = x - r * Math.cos(a), ey = y - r * Math.sin(a), hw = 5, hl = 12;
        el('path', { class: 'te-l', d: 'M' + bx + ' ' + by + 'Q' + cx + ' ' + cy + ' ' + (ex - hl * .7 * Math.cos(a)) + ' ' + (ey - hl * .7 * Math.sin(a)), fill: 'none', stroke: col, 'stroke-width': 2.4, pathLength: 1 }, g);
        el('path', { class: 'te-h', d: 'M' + ex + ' ' + ey + 'l' + (-hl * Math.cos(a) + hw * Math.sin(a)) + ' ' + (-hl * Math.sin(a) - hw * Math.cos(a)) + 'l' + (-2 * hw * Math.sin(a)) + ' ' + 2 * hw * Math.cos(a) + 'Z', fill: col }, g);
        el('circle', { class: 'te-b', cx: x, cy: y, r: r0, fill: col, 'fill-opacity': k === 'ours' ? 1 : .32, stroke: col, 'stroke-width': 1.6, style: 'transform-origin:' + x + 'px ' + y + 'px' }, g);
    });
    const N = phone ? 16 : 19, lab = (k, x, y, an, two) => { const m = M.find(q => q[0] === k), g = el('g', { class: 'te-t' }, G[k]); [[m[1], { 'font-size': N, 'font-weight': 800, fill: m[7] }]].concat(two.map(t => [t, { 'font-size': phone ? 12 : 14.5, fill: 'var(--ink-2)' }])).forEach(([t, o], n) => txt(t, Object.assign({ x, y: y + n * (S + 4), 'text-anchor': an }, o), g)); }, sub = k => { const m = M.find(q => q[0] === k); return [m[2] + ', ' + m[3].toLocaleString('en-US') + ' GPU-hours']; };
    { const g = el('g', { class: 'te-g base', 'data-k': 'base' }); el('circle', { cx: bx, cy: by, r: 6, fill: 'var(--te-base)' }, g); txt('SD3.5-M', { x: bx + 12, y: by + 15, 'font-size': S + 1, 'font-weight': 700, fill: 'var(--ink-2)' }, g); }
    { const [x, y, r] = at('ours'); lab('ours', x - r - 8, y - 12, 'end', sub('ours')); } { const [x, y, r] = at('nft'); lab('nft', x - r - 8, y - 14, 'end', sub('nft')); }
    { const [x, y, r] = at('grpo'); lab('grpo', L + 7, y - r - S - 12, 'start', sub('grpo')); } { const [x, y] = at('opd'); lab('opd', x, y - 16, 'middle', ['4 teachers', '4,600 GPU-hours']); }
}
plot(); addEventListener('resize', () => { plot(); link(); });
/* an image and its bubble light up together */
const focus = k => { root.classList.toggle('dim', !!k); root.querySelectorAll('[data-k]').forEach(e => e.classList.toggle('hot', e.dataset.k === k)); };
function link() { root.querySelectorAll('[data-k]:not([data-l])').forEach(e => { e.dataset.l = 1; e.addEventListener('pointerenter', q => { if (q.pointerType !== 'touch') focus(e.dataset.k); }); e.addEventListener('pointerleave', () => focus('')); }); } link();
pick(0); root.classList.add('go'); if (!still) timer = setInterval(() => { if (!document.hidden && want === cur) pick((cur + 1) % P.length); }, 4500);
window.teaserPick = j => { clearInterval(timer); return pick(j); };
})();
