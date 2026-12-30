/* The Mentor panel: one noise slider drives the noisy latent, the attention, the critic scores and the denoising target. All recorded from the real network. */
(function () {
'use strict';
const root = document.getElementById('inside'); if (!root) return;
const { fit, loop, img, still } = window.FM, DATA = JSON.parse(document.getElementById('inside-data').textContent), D = DATA.items, T = DATA.t, NL = T.length, W = 'resources/inside/';
const $ = s => root.querySelector(s), nz = $('.in-z canvas'), sp = $('.in-b canvas'), tg = $('.in-x canvas'), pr = $('.in-prompt'), list = $('.in-rows'), strip = $('.fm-thumbs'), range = $('.fm-range'), sub = $('.in-b .fm-sub');
const cache = {};
/* the picture without light: grey and dark (pixel by pixel, because Safari has no canvas filter) */
function shade(c) { const o = document.createElement('canvas'); o.width = o.height = 512; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, 512, 512); const p = x.getImageData(0, 0, 512, 512), d = p.data; for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) * .2; x.putImageData(p, 0, 0); return o; }
function load(id) {
    if (cache[id]) return cache[id]; const o = { z: [], x: [] };
    const pics = Promise.all(T.flatMap((t, k) => [img(W + id + '_z' + t + '.webp').then(q => { o.z[k] = q; }), img(W + id + '_x' + t + '.webp').then(q => { o.x[k] = q; })]));
    return cache[id] = Promise.all([img(W + id + '_clean.webp'), img(W + id + '_maps.png'), pics]).then(([c, m]) => {
        const w = m.width / 32, cv = document.createElement('canvas'); cv.width = m.width; cv.height = m.height; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0); const d = x.getImageData(0, 0, m.width, m.height).data;
        o.maps = T.map((_, l) => [...Array(w)].map((_, k) => Float32Array.from({ length: 1024 }, (_, i) => d[((l * 32 + (i >> 5)) * m.width + k * 32 + i % 32) * 4] / 255))); o.c = c; o.dark = shade(c); return o;
    });
}
let cur = 0, want = 0, o = null, word = 0, lev = NL - 1, now = new Float32Array(1024), t = 0, touched = false;
const small = document.createElement('canvas'); small.width = small.height = 32; const sx = small.getContext('2d'), light = document.createElement('canvas'), lx = light.getContext('2d'); light.width = light.height = 512;
function spot() {                     /* attention switches the light on */
    if (!o) return; const [x, w, h] = fit(sp), id = sx.createImageData(32, 32); for (let i = 0; i < 1024; i++) { id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = 255; id.data[i * 4 + 3] = now[i] * 255; } sx.putImageData(id, 0, 0);
    lx.globalCompositeOperation = 'copy'; lx.imageSmoothingEnabled = true; lx.imageSmoothingQuality = 'high'; lx.drawImage(small, 0, 0, 512, 512); lx.globalCompositeOperation = 'source-in'; lx.drawImage(o.c, 0, 0, 512, 512);
    x.drawImage(o.dark, 0, 0, w, h); x.drawImage(light, 0, 0, w, h);
}
const put = (cv, im) => { const [x, w, h] = fit(cv); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); };
function pictures() { if (o) { put(nz, o.z[lev]); put(tg, o.x[lev]); } }
function setWord(k) { word = k; pr.querySelectorAll('.in-w').forEach((q, i) => q.classList.toggle('on', i === k)); sub.innerHTML = 'What <b>' + D[cur].words[k][0] + '</b> attends to'; list.querySelectorAll('.in-row').forEach(r => r.classList.toggle('on', +r.dataset.k === k)); if (still && o) { now.set(o.maps[lev][word]); spot(); } }
function setLevel(l) { lev = l; range.value = l; range.style.setProperty('--p', l / (NL - 1) * 100 + '%'); range.setAttribute('aria-valuetext', 'noise level ' + T[l] / 1000); pictures(); const s = D[cur].s[l]; list.querySelectorAll('.in-row').forEach((r, i) => { r.querySelector('i').style.width = s[i] * 100 + '%'; r.querySelector('b').textContent = s[i].toFixed(2); }); if (still && o) { now.set(o.maps[lev][word]); spot(); } }
function pick(j) {
    want = j; strip.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === j); b.setAttribute('aria-pressed', i === j); }); if (!o) text(j);
    return load(D[j].id).then(q => { if (want !== j) return; if (o) text(j); o = q; now.fill(0); pictures(); spot(); setWord(word); });
}
/* caption and critic rows of image j */
function text(j) {
    cur = j; const it = D[j]; let h = '', at = 0; it.words.forEach(([s, b, e], k) => { h += it.caption.slice(at, b) + '<button type="button" class="in-w" data-k="' + k + '">' + s + '</button>'; at = e; }); pr.innerHTML = h + it.caption.slice(at);
    list.innerHTML = [['correct prompt', -1]].concat(it.edits.map(([k, to]) => ['<s>' + it.words[k][0] + '</s> <em>' + to + '</em>', k])).map(([s, k], i) => '<div class="in-row' + (i ? '' : ' true') + '" data-k="' + k + '"><span>' + s + '</span><span class="bar"><i></i></span><b></b></div>').join('');
    t = 0; setLevel(touched ? lev : NL - 1); setWord(0);
}
/* tour: word after word, while the noise goes down */
const STEP = 1.25; function tour(dt) { t = Math.max(0, t + dt); const n = D[cur].words.length, end = Math.max(n, 9) * STEP, k = Math.min(n - 1, Math.floor(t / STEP)), l = Math.max(0, NL - 1 - Math.floor(Math.max(0, t - 1.6) / (end - 1.6) * NL)); if (k !== word) setWord(k); if (l !== lev) setLevel(l); if (t > end + 1.6 && want === cur) { load(D[(cur + 2) % D.length].id); pick((cur + 1) % D.length); } }
const over = e => { const b = e.target.closest('[data-k]'); if (!b || +b.dataset.k < 0) return; touched = true; if (+b.dataset.k !== word) setWord(+b.dataset.k); };
[pr, list].forEach(e => { e.addEventListener('pointerover', over); e.addEventListener('click', over); e.addEventListener('focusin', over); });
range.max = NL - 1; range.addEventListener('input', () => { touched = true; setLevel(+range.value); });
D.forEach((it, j) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'fm-thumb'; b.title = it.caption; b.setAttribute('aria-label', it.caption); b.innerHTML = '<img src="' + W + it.id + '_thumb.webp" alt="" loading="lazy">'; b.addEventListener('click', () => { touched = true; pick(j); }); strip.appendChild(b); });
pick(0);
if (!still) loop(root, dt => { if (!o) return; if (!touched) tour(dt); if (!o) return; const g = o.maps[lev][word]; let m = 0; const f = 1 - Math.pow(.002, dt); for (let i = 0; i < 1024; i++) { const d = g[i] - now[i]; now[i] += d * f; m = Math.max(m, Math.abs(d)); } if (m > .004) spot(); });
addEventListener('resize', () => { pictures(); spot(); });
window.insideSet = (j, w, l) => { touched = true; lev = l; return pick(j).then(() => { setLevel(l); setWord(w); now.set(o.maps[lev][word]); spot(); }); };
})();
