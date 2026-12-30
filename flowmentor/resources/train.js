/* How the Mentor is made: pretrained generator, then discriminative learning, then flow matching. Diagram | images | scores. */
(function () {
'use strict';
const root = document.getElementById('train'); if (!root) return;
const { loop, still, clamp } = window.FM, W = 'resources/train/', $ = s => root.querySelector(s), NS = 'http://www.w3.org/2000/svg', svg = $('.tr-net svg'), RED = 'var(--rl)', BLUE = 'var(--opd)', OK = 'var(--ok)', G1 = 'var(--tx)', G2 = 'var(--tx2)', G3 = '#8d859f', BG2 = 'var(--bg2)', LN = 'var(--ln)';
const ITEMS = [[548, 'a yellow bicycle and a red motorcycle'], [123, 'a fire hydrant and a tennis racket'], [442, 'a zebra right of a bed'], [206, 'two sheep']], ST = ['base', 'disc', 'full'];
/* composition on GenEval-1 and HPSv3 of the images each model generates (paper, Mentor training ablation) */
const V = [['Composition', 'GenEval-1', 100, [76.0, 87.8, 90.0], 1], ['Image quality', 'HPSv3', 11, [7.84, 8.08, 10.03], 2]], N = ['Pretrained', '+ Discriminative', '+ Flow matching'];
const SAY = ['<b>A pretrained flow-matching generator.</b> It can draw, but it cannot tell whether an image matches its prompt, and unusual compositions often fail.',
    '<b>Discriminative learning</b> teaches the model to perceive and judge fine-grained image\u2013text alignment. Its own generations become more compositional, without any generative loss.',
    '<b>Flow matching</b> on high-quality image\u2013text pairs updates the same adapters. It restores and improves image quality, and composition stays high.'];
/* ---- diagram, after Fig. 2a of the paper */
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; }, txt = (s, x, y, a, p) => { const e = el('text', Object.assign({ x, y, 'font-size': 13, fill: G2 }, a), p); e.innerHTML = s; return e; };
svg.setAttribute('viewBox', '0 0 440 520'); const df = el('defs', {}); [['r', RED], ['b', BLUE], ['g', G3]].forEach(([k, c]) => { el('path', { d: 'M0 0L8 4L0 8Z', fill: c }, el('marker', { id: 'tr-' + k, viewBox: '0 0 8 8', refX: 6, refY: 4, markerWidth: 7, markerHeight: 7, orient: 'auto' }, df)); }); [['n', 332, 24, 104], ['p', 332, 410, 104]].forEach(([k, x, y, s]) => el('rect', { x, y, width: s, height: s, rx: 9 }, el('clipPath', { id: 'tr-c' + k }, df)));
const all = el('g', {}), red = el('g', { class: 'tr-red' }), blue = el('g', { class: 'tr-blue' }), arrow = (d, k, p) => el('path', { d, fill: 'none', stroke: { r: RED, b: BLUE, g: G3 }[k], 'stroke-width': 1.8, 'marker-end': 'url(#tr-' + k + ')' }, p);
txt('Prompts for one image', 4, 14, {}, all); txt('target', 312, 14, { 'text-anchor': 'end' }, red); txt('Noisy latent', 332, 14, {}, all);
const CAP = [[['a pink cat and a yellow scissors'], 1.00, 1.000], [['a ', '*purple', ' cat and a yellow scissors'], .70, .721], [['a ', '*white', ' cat and a ', '*red', ' scissors'], .49, .515], [['a ', '*red baseball bat', ' and a ', '*purple fork'], 0, 0]];
el('rect', { x: 0, y: 24, width: 320, height: 104, rx: 10, fill: BG2, stroke: LN }, all);
CAP.forEach(([w, y], i) => { const g = i ? red : all, s = w.map(q => q[0] === '*' ? '<tspan fill="' + RED + '" font-weight="700">' + q.slice(1) + '</tspan>' : q).join(''); txt(s, 11, 47 + i * 23.5, { 'font-size': 14.5, fill: i ? G1 : OK, 'font-weight': i ? 400 : 700 }, g); txt(y.toFixed(2), 311, 47 + i * 23.5, { 'font-size': 14.5, 'text-anchor': 'end', fill: i ? G1 : OK, 'font-weight': 700 }, red); });
el('image', { href: W + 'cat_noisy.webp', x: 332, y: 24, width: 104, height: 104, 'clip-path': 'url(#tr-cn)' }, all);
el('rect', { x: 0, y: 156, width: 436, height: 140, rx: 14, fill: 'var(--bg2)', stroke: 'var(--ln2)', 'stroke-width': 1.5 }, all); txt('Flow-matching transformer', 14, 180, { 'font-size': 16, 'font-weight': 700, fill: G1 }, all); txt('SD3.5-M, pretrained and frozen', 14, 199, {}, all);
const lora = el('g', { class: 'tr-lora' }); el('rect', { x: 300, y: 168, width: 122, height: 26, rx: 13, fill: 'var(--vio-t)', stroke: 'var(--both)' }, lora); txt('+ LoRA adapters', 361, 185.5, { 'text-anchor': 'middle', 'font-size': 13.5, 'font-weight': 700, fill: 'var(--accent)' }, lora);
el('rect', { x: 12, y: 212, width: 412, height: 68, rx: 10, fill: 'var(--bg)', stroke: LN }, all);
const tok = (x, c, n, p, s) => { for (let i = 0; i < 6; i++) el('rect', { x: x + i * 18, y: 225, width: 14, height: 14, rx: 3, fill: c, class: 'tr-t', style: '--i:' + i }, p); txt(s, x, 265, { fill: c === G3 ? G2 : c, 'font-size': 13.5, 'font-weight': 600 }, p); };
tok(26, RED, 6, red, 'critic tokens'); tok(166, G3, 6, all, 'text tokens'); tok(306, BLUE, 6, all, 'image tokens');
/* joint attention: the critic tokens read text and image */
[[166, 1], [202, 2], [306, 3], [360, 4]].forEach(([x, k]) => el('path', { d: 'M' + (72 + k * 4) + ' 224C' + (72 + k * 4) + ' ' + (208 - k * 2) + ' ' + (x + 14) + ' ' + (208 - k * 2) + ' ' + (x + 14) + ' 224', fill: 'none', stroke: RED, 'stroke-opacity': .65, 'stroke-width': 1.5, class: 'tr-att' }, red));
arrow('M212 129V152', 'g', all); arrow('M384 129V152', 'b', all);
el('rect', { x: 0, y: 324, width: 268, height: 46, rx: 11, fill: 'var(--red-t)', stroke: RED, 'stroke-width': 1.6 }, red); txt('Critic head', 14, 353, { 'font-size': 17, 'font-weight': 800, fill: 'var(--red-x)' }, red); txt('alignment score', 254, 352, { 'text-anchor': 'end', 'font-size': 13.5 }, red);
const gen = el('g', { class: 'tr-gen' }); el('rect', { x: 284, y: 324, width: 152, height: 46, rx: 11, fill: 'var(--blue-t)', stroke: BLUE, 'stroke-width': 1.6 }, gen); txt('Generation head', 360, 353, { 'text-anchor': 'middle', 'font-size': 16, 'font-weight': 800, fill: BLUE }, gen);
arrow('M80 281V320', 'r', red); arrow('M360 281V320', 'b', gen); arrow('M80 371V398', 'r', red); arrow('M384 371V404', 'b', blue);
const bars = CAP.map(([, y, s], i) => { const Y = 408 + i * 21; el('rect', { x: 0, y: Y, width: 150, height: 11, rx: 5.5, fill: 'var(--track)' }, red); const b = el('rect', { x: 0, y: Y, width: 0, height: 11, rx: 5.5, fill: i ? RED : OK, class: 'tr-bar' }, red); el('rect', { x: Math.min(150 * y, 148), y: Y - 3, width: 2.5, height: 17, fill: 'var(--tx)' }, red); txt(s.toFixed(2), 161, Y + 10.5, { 'font-size': 14, 'font-weight': 700, fill: i ? G1 : OK }, red); return [b, 150 * s]; });
txt('Score and ranking loss:', 0, 508, { fill: 'var(--red-x)', 'font-weight': 700 }, red); txt('match the targets', 152, 508, {}, red);
el('image', { href: W + 'cat_pred.webp', x: 332, y: 410, width: 104, height: 104, 'clip-path': 'url(#tr-cp)' }, blue); txt('Flow-matching', 322, 440, { 'text-anchor': 'end', fill: BLUE, 'font-weight': 700 }, blue); txt('loss, matched', 322, 457, { 'text-anchor': 'end' }, blue); txt('pair only', 322, 474, { 'text-anchor': 'end' }, blue);
/* ---- images and numbers */
const Y = '<svg viewBox="0 0 24 24"><path d="M5 13l4.5 4.5L19 7"/></svg>', X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
$('.tr-imgs').innerHTML = ITEMS.map(([i, p]) => '<figure><div class="tr-p">' + ST.map(k => '<img data-k="' + k + '" src="' + W + i + '_' + k + '.webp" alt="" loading="lazy">').join('') + '<span class="tick"></span></div><figcaption>' + p + '</figcaption></figure>').join('');
$('.tr-nums').innerHTML = V.map(([n, b, , v, d], m) => '<div class="tr-m"><p class="fm-h">' + n + ' <span>' + b + '</span></p>' + v.map((x, k) => '<div class="tr-r k' + k + '"><span>' + N[k] + '</span><div class="tr-b"><i></i></div><b>' + x.toFixed(d) + '</b><em>' + (k ? '+' + (x - v[k - 1]).toFixed(d) : '') + '</em></div>').join('') + '</div>').join('');
const tabs = [...root.querySelectorAll('.tr-tab')], LEN = [3.2, 6.2, 6.2]; let at = -1, t = 0, touched = false;
function set(k) {
    if (k === at) return; at = k; root.dataset.k = k; tabs.forEach((b, i) => { b.setAttribute('aria-selected', i === k); b.classList.toggle('done', i < k); }); $('.tr-say').innerHTML = SAY[k];
    root.querySelectorAll('.tr-p').forEach((p, j) => { p.querySelectorAll('img').forEach(im => { const on = im.dataset.k === ST[k]; im.classList.toggle('on', on); im.alt = on ? ITEMS[j][1] : ''; }); const q = p.querySelector('.tick'); q.className = 'tick ' + (k ? 'y' : 'n'); q.innerHTML = k ? Y : X; });
    root.querySelectorAll('.tr-m').forEach((m, j) => m.querySelectorAll('.tr-r').forEach((r, i) => { r.classList.toggle('on', i <= k); r.classList.toggle('now', i === k); r.querySelector('i').style.width = i <= k ? V[j][3][i] / V[j][2] * 100 + '%' : 0; })); bars.forEach(([b, w]) => { b.style.width = k ? w + 'px' : 0; });
}
tabs.forEach((b, k) => b.addEventListener('click', () => { touched = true; set(k); prog(); }));
const prog = () => tabs.forEach((b, i) => b.style.setProperty('--w', i < at || touched && i === at ? '100%' : i === at ? clamp(t / LEN[at], 0, 1) * 100 + '%' : '0%'));
set(still ? 2 : 0); prog(); if (still) touched = true; else loop(root, dt => { if (touched) return; t += dt; if (t > LEN[at]) { t = 0; set((at + 1) % 3); } prog(); });
window.trainSet = k => { touched = true; set(k); prog(); };
})();
