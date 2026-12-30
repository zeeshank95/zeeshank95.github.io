/* FlowMentor: RL uses the critic's dense rewards, OPD uses the Mentor's denoising targets. Real rollouts, scores and predictions. */
(function () {
'use strict';
const root = document.getElementById('signals'); if (!root) return;
const { fit, loop, img, clamp, lerp, still } = window.FM, D = JSON.parse(document.getElementById('signals-data').textContent).items, W = 'resources/signals/', S = 220, UP = 'var(--ok)', DN = 'var(--no)';
const $ = s => root.querySelector(s), tabs = [...root.querySelectorAll('.sg-tab')], rows = $('.sg-rows'), top = $('.sg-top'), strip = $('.fm-thumbs');
const STEP = .55, HOLD = 3.2, PICK = 5.4, len = () => scene === 'rl' ? 8 * STEP + HOLD : D[cur].opd.picks.length * PICK;
let cur = 0, scene = 'rl', t = 0, touched = false, o = null, key = '';
const cache = {}, load = j => cache[j] = cache[j] || Promise.all([Promise.all(D[j].rl.map(r => img(W + D[j].id + '_' + r.id + '.webp'))), Promise.all(D[j].rl.map(r => img(W + D[j].id + '_' + r.id + '_a.webp'))), img(W + D[j].id + '_opd.webp'), ...['policy', 'mentor', 'after'].map(m => Promise.all(D[j].opd.picks.map(r => img(W + D[j].id + '_z' + r + '_' + m + '.webp'))))]).then(([s, a, k, p, m, f]) => ({ s, a, k, p, m, f }));
const OK = '<svg viewBox="0 0 24 24"><path d="M5 13l4.5 4.5L19 7"/></svg>', NO = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';

/* ---- RL: one row per trajectory: noisy latent, the image it leads to, critic, its own reward curve */
let PW = 520, PH = 112, L = 30, thin = false; const R = 10, T = 12, B = 12, X = k => L + k / 7 * (PW - L - R), Y = v => T + (1 - v) / (1 - D[cur].lo) * (PH - T - B);
const LINK = '<svg class="sg-link" viewBox="0 0 60 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 7H60"/></svg>';
rows.insertAdjacentHTML('beforeend', D[0].rl.map(() => '<div class="sg-row"><div class="sg-tile"><canvas></canvas><canvas></canvas><span class="tick"></span></div>' + LINK + '<div></div>' + LINK + '<svg class="sg-ch" role="img" aria-label="Critic reward of this trajectory at eight denoising steps"></svg><div class="sg-v"><b></b><span></span></div></div>').join('') + '<div class="sg-ax"><span>noise</span><span>denoising steps</span><span>image</span></div>');
const Q = [...rows.querySelectorAll('.sg-row')].map(e => ({ e, cv: e.querySelectorAll('canvas'), tick: e.querySelector('.tick'), ch: e.querySelector('.sg-ch'), v: e.querySelector('.sg-v b'), w: e.querySelector('.sg-v span') }));
const poly = (p, c) => '<polygon points="' + p.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ') + '" fill="' + c + '" fill-opacity=".24"/>';
/* area between the curve a-b and the group average c-d: green above the average, red below it */
function area(x0, x1, a, b, c, d) {
    const u = a - c, v = b - d, col = q => q >= 0 ? UP : DN; if (u * v >= 0) return poly([[x0, Y(a)], [x1, Y(b)], [x1, Y(d)], [x0, Y(c)]], col(u + v));
    const f = u / (u - v), x = lerp(x0, x1, f), y = Y(lerp(a, b, f)); return poly([[x0, Y(a)], [x, y], [x0, Y(c)]], col(u)) + poly([[x, y], [x1, Y(b)], [x1, Y(d)]], col(v));
}
/* the reward itself: a step above the group average is green, a step below it red; the color changes where the two curves cross */
function line(x0, x1, a, b, c, d) {
    const u = a - c, v = b - d, col = q => q >= 0 ? UP : DN, seg = (p, q, r, s, k) => '<line x1="' + p + '" y1="' + Y(q) + '" x2="' + r + '" y2="' + Y(s) + '" stroke="' + k + '"/>'; if (u * v >= 0) return seg(x0, a, x1, b, col(u + v));
    const f = u / (u - v), x = lerp(x0, x1, f), y = lerp(a, b, f); return seg(x0, a, x, y, col(u)) + seg(x, y, x1, b, col(v));
}
/* the drawing has the size of its box, so that lines and text stay readable on a phone */
function size() { const b = Q[0].ch.getBoundingClientRect(); if (!b.width) return; PW = b.width; PH = b.height; thin = PW < 300; L = thin ? 27 : 30; Q.forEach(g => g.ch.setAttribute('viewBox', '0 0 ' + PW + ' ' + PH)); }
function chart(i, n, q) {               /* n finished points, then the part q of the next segment */
    const it = D[cur], r = it.rl[i], m = it.mean; let a = '', l = '', p = '';
    for (let j = 1; j <= Math.min(n, 7); j++) { const f = j < n ? 1 : q; if (f <= 0) break; const x0 = X(j - 1), x1 = lerp(x0, X(j), f), s = lerp(r.s[j - 1], r.s[j], f), g = lerp(m[j - 1], m[j], f); a += area(x0, x1, r.s[j - 1], s, m[j - 1], g); l += line(x0, x1, r.s[j - 1], s, m[j - 1], g); }
    for (let j = 0; j < n; j++) p += '<circle cx="' + X(j) + '" cy="' + Y(r.s[j]) + '" r="' + (j === n - 1 && n < 8 ? thin ? 5 : 8 : thin ? 3 : 5.5) + '" fill="' + (r.s[j] >= m[j] ? UP : DN) + '"/>';
    Q[i].ch.innerHTML = '<path d="M' + L + ' ' + Y(1) + 'H' + X(7) + 'M' + L + ' ' + Y(it.lo) + 'H' + X(7) + '" stroke="var(--ln)"/><text x="' + (L - 9) + '" y="' + (Y(1) + 5) + '">1</text><text x="' + (L - 9) + '" y="' + (Y(it.lo) + 5) + '">' + it.lo + '</text>' + a +
        '<polyline points="' + m.map((v, j) => X(j) + ',' + Y(v)).join(' ') + '" fill="none" stroke="var(--mean)" stroke-opacity=".75" stroke-width="2" stroke-dasharray="6 5"/><g stroke-width="' + (thin ? 2.4 : 4) + '" stroke-linecap="round">' + l + '</g><g stroke="var(--bg)" stroke-width="' + (thin ? 1 : 2) + '">' + p + '</g>';
}
function rl() {
    const it = D[cur], end = t >= 8 * STEP, k = Math.min(Math.floor(t / STEP), 7), f = t / STEP - k, n = end ? 8 : k + (f > .3 ? 1 : 0), q = end ? 1 : clamp((f - .3) / .45, 0, 1), sk = 'r' + cur + '|' + n + end;
    if (sk !== key) size();
    Q.forEach((g, i) => { chart(i, n, q); [[o.s[i], end ? 7 : k], [o.a[i], end ? 4 : Math.min(k, 3)]].forEach(([m, c], u) => { const [x, w, h] = fit(g.cv[u]); x.drawImage(m, c * S + .5, .5, S - 1, S - 1, 0, 0, w, h); }); });
    if (sk === key) return; key = sk; rows.classList.toggle('run', !end);
    $('.sg-n').textContent = 'step ' + (k + 1) + ' of 8'; $('.sg-a').textContent = end ? 'final image' : 'look-ahead';
    Q.forEach((g, i) => { const r = it.rl[i]; g.e.className = 'sg-row ' + (r.ok ? 'ok' : 'no') + (end ? ' end' : ''); g.v.textContent = n ? r.s[n - 1].toFixed(2) : ''; g.v.style.color = n && r.s[n - 1] < it.mean[n - 1] ? DN : UP; g.w.textContent = end ? r.say : ''; g.tick.className = 'tick ' + (r.ok ? 'y' : 'n'); g.tick.innerHTML = r.ok ? OK : NO; });
}

/* ---- OPD, from top to bottom: one trajectory, the current latent, both models, both results, then the trained policy */
const pc = $('.sg-policy'), mc = $('.sg-mentor'), put = (cv, im, on) => { const [x, w, h] = fit(cv); if (on) x.drawImage(im, 0, 0, w, h); };
function fork(n) {
    const v = $('.sg-fork'), b = v.getBoundingClientRect(), c = top.children[n].getBoundingClientRect(), H = b.height; if (!b.width) return; const x = c.left + c.width / 2 - b.left; v.setAttribute('viewBox', '0 0 ' + b.width + ' ' + H);
    v.innerHTML = ['p', 'm'].map(k => { const q = $('.sg-box.' + k).getBoundingClientRect(), e = q.left + q.width / 2 - b.left; return '<g class="' + k + '"><path d="M' + x + ' 0C' + x + ' ' + H * .62 + ' ' + e + ' ' + H * .3 + ' ' + e + ' ' + (H - 9) + '"/><polygon points="' + (e - 7) + ',' + (H - 11) + ' ' + (e + 7) + ',' + (H - 11) + ' ' + e + ',' + H + '"/></g>'; }).join('');
}
function opd() {
    const a = D[cur].opd, m = Math.min(Math.floor(t / PICK), a.picks.length - 1), u = t - m * PICK, n = a.picks[m] - 1, st = u < .35 ? 0 : u < .8 ? 1 : u < 1.4 ? 2 : u < 2 ? 3 : u < 3.4 ? 4 : 5, sk = 'o' + cur + '|' + m + st;
    if (sk === key) return; key = sk; $('.sg-opd').dataset.st = st;
    [...top.children].forEach((e, i) => { const [x, w, h] = fit(e.querySelector('canvas')); x.drawImage(o.k, i * S + .5, .5, S - 1, S - 1, 0, 0, w, h); e.className = 'sg-pick' + (i === n ? ' on' : ''); });
    fork(n); put(pc, st > 4 ? o.f[m] : o.p[m], st > 1); put(mc, o.m[m], st > 2); $('.sg-pw').textContent = st > 4 ? 'After training' : 'Start of training';
}

/* the two halves have their own prompts */
function head() { root.dataset.scene = scene; $('.sg-prompt').textContent = scene === 'rl' ? D[cur].prompt : D[cur].opd.prompt; }
function frame() {
    if (!o) return; if (root.dataset.scene !== scene) { head(); key = ''; }
    tabs.forEach(b => { const on = b.dataset.s === scene; b.setAttribute('aria-selected', on); b.style.setProperty('--w', on ? clamp(t / len(), 0, 1) * 100 + '%' : '0%'); }); (scene === 'rl' ? rl : opd)();
}
/* the prompt and its pictures change together, once they are loaded */
let want = 0;
function pick(j, s) {
    want = j; return load(j).then(q => { if (want !== j) return; cur = j; o = q; if (s) scene = s; t = still ? 99 : 0; key = ''; const a = D[j].opd; head();
        strip.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === j); b.setAttribute('aria-pressed', i === j); });
        top.innerHTML = a.s.concat(0).map((q, i) => '<figure class="sg-pick"><canvas></canvas><b>' + (i < 8 ? q.toFixed(2) : 'image') + '</b></figure>').join(''); frame(); load((j + 1) % D.length); });
}
D.forEach((it, j) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'fm-thumb'; b.setAttribute('aria-label', 'Example ' + (j + 1)); b.innerHTML = '<img class="r" src="' + W + it.id + '_thumb.webp" alt="" loading="lazy"><img class="o" src="' + W + it.id + '_othumb.webp" alt="" loading="lazy">'; b.addEventListener('click', () => { touched = true; pick(j); }); strip.appendChild(b); });
tabs.forEach(b => b.addEventListener('click', () => { touched = true; scene = b.dataset.s; t = still ? 99 : 0; key = ''; frame(); }));
let busy = false; pick(0);
if (!still) loop(root, dt => {
    if (!o || busy) return; t += dt; if (t <= len()) return frame();
    if (touched) { t = 0; key = ''; return frame(); }                                /* the visitor's choice stays */
    if (scene === 'rl') { scene = 'opd'; t = 0; return frame(); } busy = true; pick((cur + 1) % D.length, 'rl').then(() => { busy = false; });
});
addEventListener('resize', () => { key = ''; frame(); });
window.signalsSeek = (j, s, at) => { touched = true; busy = true; return pick(j, s).then(() => { t = at; key = ''; frame(); }); };
})();
