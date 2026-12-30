/* FlowMentor project page: the drawing of the Mentor network, shared by all Mentor scenes. One wave p in 0..1 runs through the blocks:
   caption words and image patches enter, critic tokens fill up by joint attention, two heads leave. */
(function () {
'use strict';
const RL = '#f56960', OPD = '#6cc8ff', BOTH = '#cf4fee', BG = '#13111a', BG2 = '#1c1926', LN = '#332e42', TX = '#f4f1fa', TX2 = '#b7b0c6', TX3 = '#8d859f';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const img = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { if (im.dataset.again) return no(src); im.dataset.again = 1; setTimeout(() => { im.src = src + '?2'; }, 400); }; im.src = src; });
/* run f(dt, now) on every frame while el is on screen */
function loop(el, f) {
    let on = false, t = 0; const go = now => { if (!on) return; f(Math.min(Math.max(now - t, 0), 100) / 1000, now); t = now; requestAnimationFrame(go); };
    new IntersectionObserver(e => { const v = e[e.length - 1].isIntersecting; if (v && !on) { on = true; t = performance.now(); requestAnimationFrame(go); } else if (!v) on = false; }, { threshold: .08 }).observe(el);
}
function fit(cv) {       /* match the bitmap to the element, return a context in CSS pixels */
    const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, r.width, r.height); return [x, r.width, r.height, r];
}
const FONT = '"Inter",-apple-system,"Segoe UI",Helvetica,Arial,sans-serif';

/* o: words, patches [{im,sx,sy,s, im2,sx2,sy2,s2}], inAt / critAt / genAt = where the lines meet the neighbours (page coordinate along the free axis),
   crit / gen / image / query = 0..1 strength of that path, title, seed */
function net(cv, p, o) {
    const [x, W, H, box] = fit(cv), V = o.vertical, P = (a, b) => V ? [b, a] : [a, b], AL = V ? H : W, CR = V ? W : H;
    const free = v => v == null ? CR / 2 : clamp(v - (V ? box.left : box.top), 10, CR - 10);
    const crit = o.crit == null ? 1 : o.crit, gen = o.gen == null ? 1 : o.gen, nT = Math.min(o.words.length, 5), nQ = 4, nI = 9, N = V ? 6 : 8;
    const a0 = V ? 44 : 96, a1 = AL - (V ? 64 : 92), pad = V ? 12 : 46, gap = V ? 9 : 16, unit = (CR - 2 * pad - 2 * gap) / (nT + nQ + nI), rowAt = r => pad + unit * (r + .5) + (r >= nT ? gap : 0) + (r >= nT + nQ ? gap : 0), colAt = l => lerp(a0 + (V ? 10 : 26), a1 - 22, l / (N - 1));
    const kind = r => r < nT ? 't' : r < nT + nQ ? 'q' : 'i', R = nT + nQ + nI, c = p * (N + 2.2) - .4, act = l => smooth(c - l + .5), hot = l => Math.exp(-Math.pow((c - l) * 1.15, 2));
    const line = (A, B, col, al, w, bend) => { if (al < .012) return; x.globalAlpha = al; x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(A[0], A[1]); if (bend) { const m = (V ? A[1] + B[1] : A[0] + B[0]) / 2; V ? x.bezierCurveTo(A[0], m, B[0], m, B[0], B[1]) : x.bezierCurveTo(m, A[1], m, B[1], B[0], B[1]); } else x.lineTo(B[0], B[1]); x.stroke(); x.globalAlpha = 1; };
    const dot = (q, r, col, al) => { x.globalAlpha = al; x.fillStyle = col; x.beginPath(); x.arc(q[0], q[1], r, 0, 7); x.fill(); x.globalAlpha = 1; };
    const text = (s, q, size, col, w, al) => { x.font = (w || 500) + ' ' + size + 'px ' + FONT; x.fillStyle = col; x.textAlign = al || 'center'; x.textBaseline = 'middle'; x.fillText(s, q[0], q[1]); };
    /* body */
    const b0 = P(a0 - (V ? 14 : 0), 4), b1 = P(a1 + (V ? 6 : 8), CR - 4);
    x.fillStyle = BG2; x.strokeStyle = LN; x.lineWidth = 1.2; x.beginPath(); x.roundRect(b0[0], b0[1], b1[0] - b0[0], b1[1] - b0[1], 16); x.fill(); x.stroke();
    for (let l = 0; l < N; l++) { const g = hot(l), A = P(colAt(l) - (V ? 12 : 15), pad - (V ? 4 : 10)), B = P(colAt(l) + (V ? 12 : 15), CR - pad + (V ? 4 : 10)); x.fillStyle = '#fff'; x.globalAlpha = .025 + .05 * g; x.beginPath(); x.roundRect(A[0], A[1], B[0] - A[0], B[1] - A[1], 9); x.fill(); x.globalAlpha = 1; }
    if (!V) { text(o.title || 'The Mentor', [(b0[0] + b1[0]) / 2, 21], 15, TX, 700); text('SD3.5-M transformer blocks + LoRA', [(b0[0] + b1[0]) / 2, CR - 20], 12, TX3); }
    /* input lines */
    const inn = free(o.inAt), inW = free(o.wordAt == null ? o.inAt : o.wordAt), s0 = smooth(c + .9);
    for (let r = 0; r < R; r++) { const k = kind(r); if (k === 'q') continue; line(P(0, k === 'i' ? inn : inW), P(colAt(0) - 9, rowAt(r)), k === 'i' ? OPD : TX2, (.1 + .35 * s0 * (1 - smooth(c - .6))), 1.1, 1); }
    /* attention */
    for (let l = 0; l < N - 1; l++) {
        const g = hot(l + .5); if (g < .03) continue;
        for (let r = 0; r < R; r++) for (let q = 0; q < R; q++) {
            const kr = kind(r), kq = kind(q); if (kr === 'q' && kq !== 'q') continue; if (kr === 'q' && q !== r) continue;
            const z = rnd(r * 13 + q * 31 + l * 7 + (o.seed || 0)), A = P(colAt(l) + 6, rowAt(r)), B = P(colAt(l + 1) - 6, rowAt(q));
            if (kq === 'q') line(A, B, RL, g * crit * (kr === 'q' ? .8 : .1 + .62 * z * z), .7 + z, 0);
            else if (z > .62) line(A, B, kq === 'i' ? OPD : TX3, g * (kq === 'i' ? .15 + .4 * gen : .3) * z * .8, .8, 0);
        }
    }
    /* tokens */
    const u = Math.min(unit * .8, 24);
    for (let l = 0; l < N; l++) for (let r = 0; r < R; r++) {
        const k = kind(r), q = P(colAt(l), rowAt(r)), A = act(l), g = hot(l);
        if (k === 't') {
            if (l === 0 && !V) { x.font = '600 12.5px ' + FONT; const w = x.measureText(o.words[r]).width + 16, L = q[0] + 9 - w; x.globalAlpha = 1; x.fillStyle = '#3a3549'; x.beginPath(); x.roundRect(Math.max(2, L), q[1] - 10, w, 20, 6); x.fill(); text(o.words[r], [Math.max(2, L) + w / 2, q[1] + .5], 12.5, TX, 600); }
            else { x.globalAlpha = .22 + .7 * A; x.fillStyle = l && A > .5 ? '#cfc9dc' : '#7b748c'; const s = 8 + 3 * g; x.beginPath(); x.roundRect(q[0] - s / 2, q[1] - s / 2, s, s, 2.5); x.fill(); x.globalAlpha = 1; }
        } else if (k === 'q') {
            const f = l / (N - 1), r0 = 5 + 2.4 * g * crit; x.globalAlpha = (.3 + .7 * A) * (.25 + .75 * crit); x.strokeStyle = RL; x.lineWidth = 1.6; x.beginPath(); x.arc(q[0], q[1], r0, 0, 7); x.stroke(); x.globalAlpha = 1;
            if (g > .1 && crit > .3) { const G = x.createRadialGradient(q[0], q[1], 1, q[0], q[1], 17); G.addColorStop(0, 'rgba(245,105,96,' + .5 * g * crit + ')'); G.addColorStop(1, 'rgba(245,105,96,0)'); x.fillStyle = G; x.fillRect(q[0] - 18, q[1] - 18, 36, 36); }
            dot(q, r0 - 1.2, RL, A * crit * (.12 + .88 * f));
        } else {
            const t = o.patches && o.patches[r - nT - nQ], s = u + 3 * g, f = l / (N - 1) * A; x.globalAlpha = .28 + .72 * A;
            if (t && t.im) { x.drawImage(t.im, t.sx, t.sy, t.s, t.s, q[0] - s / 2, q[1] - s / 2, s, s); if (f > .02 && t.im2) { x.globalAlpha *= f; x.drawImage(t.im2, t.sx2, t.sy2, t.s2, t.s2, q[0] - s / 2, q[1] - s / 2, s, s); } } else { x.fillStyle = OPD; x.globalAlpha *= .6; x.beginPath(); x.roundRect(q[0] - s / 2, q[1] - s / 2, s, s, 3); x.fill(); }
            x.globalAlpha = .35 * g * (.4 + .6 * gen); x.strokeStyle = OPD; x.lineWidth = 1.5; x.strokeRect(q[0] - s / 2 - .5, q[1] - s / 2 - .5, s + 1, s + 1); x.globalAlpha = 1;
        }
    }
    if (!V) { const halo = (s, q) => { x.font = '700 13px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.lineJoin = 'round'; x.strokeStyle = BG; x.strokeText(s, q[0], q[1]); x.fillStyle = RL; x.globalAlpha = .35 + .65 * crit; x.fillText(s, q[0], q[1]); x.globalAlpha = 1; }; halo('critic', P(a0 - 34, rowAt(nT + 1) - 1)); halo('tokens', P(a0 - 34, rowAt(nT + 2) - 3)); }
    /* exits */
    const out = (rows, at, col, st, label) => {
        const e = smooth(c - N + .9), join = P(a1 + (V ? 20 : 30), at), end = P(AL, at); rows.forEach(r => line(P(colAt(N - 1) + 8, rowAt(r)), join, col, (.12 + .55 * e) * (.2 + .8 * st), 1.4, 1));
        line(join, end, col, (.2 + .8 * e) * (.2 + .8 * st), 3, 0); dot(join, 8 + 3 * Math.sin(Math.PI * clamp((c - N + .4) / 1.2, 0, 1)) * st, col, .25 + .75 * st);
        const h = clamp((c - N + .1) / 1.1, 0, 1); if (h > 0 && h < 1 && st > .3) dot([lerp(join[0], end[0], h), lerp(join[1], end[1], h)], 5, '#fff', .95);
    };
    out([...Array(nQ)].map((_, k) => nT + k), free(o.critAt), RL, crit); out([...Array(nI)].map((_, k) => nT + nQ + k), free(o.genAt), OPD, gen);
}
window.FM = { RL, OPD, BOTH, BG, BG2, LN, TX, TX2, TX3, FONT, clamp, lerp, smooth, rnd, still, img, loop, fit, net };
})();
