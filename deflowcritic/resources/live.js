/* DeFlowCritic project page: the live figures. Every scene is a pure function of its time t, so it can play, pause, be scrubbed, or show its last frame. */
(function () {
'use strict';
const W = 'resources/live/', $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const STILL = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = { ink: '#1d2433', ink2: '#4a5263', mute: '#6b7280', line: '#d5d9e0', red: '#c62828', green: '#2e7d32', blue: '#3b6fc4', org: '#e07b00', tag: '#fdecea', grey: '#9aa0ab' };
const cl = u => u < 0 ? 0 : u > 1 ? 1 : u, ease = u => { u = cl(u); return u * u * (3 - 2 * u); }, seg = (t, a, d) => ease((t - a) / d), lerp = (a, b, u) => a + (b - a) * u;
const bump = (t, a, d) => { const u = (t - a) / d; return u <= 0 || u >= 1 ? 0 : Math.sin(Math.PI * u); };
const back = u => { u = cl(u); const c = 1.9, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; };
const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>', AGAIN = '<svg viewBox="0 0 24 24"><path d="M12 5V1L6 6l6 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>';
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* display noise: overlaid with opacity a it gives sqrt(1-b^2) x + b eps, the same formula as in the paper's figures */
const NOISE = (() => {
    const make = (k, seed) => {
        const n = 132, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n), r = rng(seed);
        for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : 127.5 + 127.5 * k * Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(6.2832 * r());
        x.putImageData(d, 0, 0); const b = atob(c.toDataURL().split(',')[1]), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
        return URL.createObjectURL(new Blob([u], { type: 'image/png' }));
    };
    return { pure: make(1, 7), mix: make(2, 11) };
})();
const over = b => 1 - Math.sqrt(1 - b * b);

/* ---------------------------------------------------------------- svg pieces (strings) */
let uid = 0;
const at = o => Object.entries(o).filter(e => e[1] !== undefined).map(e => ' ' + e[0] + '="' + e[1] + '"').join('');
const K = (k, cx, cy) => k ? ' data-k="' + k + '"' + (cx !== undefined ? ' data-cx="' + cx + '" data-cy="' + cy + '"' : '') : '';
const T = (x, y, s, o) => { o = o || {}; return '<text' + K(o.k, o.cx === undefined ? x : o.cx, o.cy === undefined ? y - (o.z || 16) * .35 : o.cy) + at({ x, y, 'font-size': o.z || 16, 'font-weight': o.w, fill: o.c || C.ink, 'text-anchor': o.a, 'font-style': o.i ? 'italic' : undefined, class: o.m ? 'mt' : undefined, transform: o.tr }) + '>' + s + '</text>'; };
const R = (x, y, w, h, o) => { o = o || {}; return '<rect' + K(o.k, x + w / 2, y + h / 2) + at({ x, y, width: w, height: h, rx: o.r === undefined ? 10 : o.r, fill: o.f || 'none', stroke: o.s, 'stroke-width': o.s ? o.sw || 2 : undefined, 'stroke-dasharray': o.d, class: o.cls }) + '/>'; };
const G = (k, cx, cy, s, x) => '<g' + K(k, cx, cy) + (x || '') + '>' + s + '</g>';
const sub = (a, b, c) => '<tspan class="mt">' + a + '</tspan><tspan class="mt" dy=".28em" font-size="70%">' + b + '</tspan><tspan dy="-.2em">' + (c || '&#8203;') + '</tspan>';
function badge(k, x, y, r, good) {
    const m = r * .42; return G(k, x, y, '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (good ? C.green : C.red) + '" stroke="#fff" stroke-width="' + r * .2 + '"/>' +
        '<path fill="none" stroke="#fff" stroke-width="' + r * .28 + '" stroke-linecap="round" stroke-linejoin="round" d="' + (good ? 'M' + (x - m) + ' ' + (y + m * .05) + 'L' + (x - m * .2) + ' ' + (y + m * .8) + 'L' + (x + m * 1.05) + ' ' + (y - m * .75) : 'M' + (x - m * .8) + ' ' + (y - m * .8) + 'L' + (x + m * .8) + ' ' + (y + m * .8) + 'M' + (x + m * .8) + ' ' + (y - m * .8) + 'L' + (x - m * .8) + ' ' + (y + m * .8)) + '"/>');
}
const chip = (k, x, y, w, h, s, f, z, c) => G(k, x + w / 2, y + h / 2, R(x, y, w, h, { r: 7, f, k: k + 'b' }) + T(x + w / 2, y + h / 2 + (z || 18) * .36, s, { z: z || 18, w: 700, c: c || '#fff', a: 'middle', k: k + 't' }));
const head = (k, x, y, ang, c, z) => '<path' + K(k) + ' d="M0 0L' + -(z || 11) + ' ' + -(z || 11) * .5 + 'L' + -(z || 11) + ' ' + (z || 11) * .5 + 'z" fill="' + c + '" transform="translate(' + x + ' ' + y + ') rotate(' + ang + ')"/>';
function line(k, p, c, w, o) {        // polyline with an arrow head at its end
    o = o || {}; const n = p.length, a = p[n - 2], b = p[n - 1], g = Math.atan2(b[1] - a[1], b[0] - a[0]), q = p.slice(); if (!o.nohead) q[n - 1] = [b[0] - 8 * Math.cos(g), b[1] - 8 * Math.sin(g)];
    return '<path' + K(k) + ' pathLength="1" class="dr" d="M' + q.map(v => v.join(' ')).join('L') + '" stroke="' + c + '" stroke-width="' + (w || 2) + '"/>' + (o.nohead ? '' : head(k + 'h', b[0], b[1], g * 57.2958, c, o.z));
}
function wave(k, x1, y1, x2, y2, c, amp, n, w) {        // the noisy SDE step
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, E = L - 9; let d = '';
    for (let s = 0; s <= 40; s++) { const e = E * s / 40, v = amp * Math.sin(6.2832 * n * s / 40); d += (s ? 'L' : 'M') + (x1 + ux * e - uy * v).toFixed(1) + ' ' + (y1 + uy * e + ux * v).toFixed(1); }
    return '<path' + K(k) + ' pathLength="1" class="dr" d="' + d + '" stroke="' + c + '" stroke-width="' + (w || 2.4) + '"/>' + head(k + 'h', x2, y2, Math.atan2(uy, ux) * 57.2958, c);
}
function dashed(k, p, c, w) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return '<path' + K(k) + ' data-len="' + L + '" class="dr" d="M' + p.map(v => v.join(' ')).join('L') + '" stroke="' + c + '" stroke-width="' + (w || 2.4) + '"/>'; }
function tile(k, x, y, s, src, o) {        // a picture under display noise; o.prev = the picture it grows out of
    o = o || {}; const id = 'lvc' + (++uid), im = (h, q, c) => '<image href="' + h + '" x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" preserveAspectRatio="none"' + (q ? ' data-k="' + q + '"' : '') + (c ? ' class="' + c + '"' : '') + '/>';
    return '<g class="tl"' + K(k, x + s / 2, y + s / 2) + '><clipPath id="' + id + '"><rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" rx="8"/></clipPath><g clip-path="url(#' + id + ')">' +
        (o.prev ? im(o.prev === 'noise' ? NOISE.pure : W + o.prev + '.webp', k + 'p') : '') + (src === 'noise' ? im(NOISE.pure, k + 'i') : im(W + src + '.webp', k + 'i') + im(NOISE.mix, k + 'n', 'nz')) + '</g></g>';
}

/* ---------------------------------------------------------------- one scene */
const scenes = {};
function Scene(id, o) {
    const root = $('#lv-' + id); if (!root) return null;
    const S = { t: STILL ? o.dur : 0, on: false, user: false, seen: false, echo: null, id, o, root }; scenes[id] = S;
    const stage = document.createElement('div'); stage.className = 'lv-stage'; stage.setAttribute('role', o.wire && !/^plot/.test(id) ? 'group' : 'img'); stage.setAttribute('aria-label', root.dataset.alt || ''); root.appendChild(stage);
    let say = null, btn = null, rg = null, raf = 0, last = 0, el = {}, mem = {}, icon = '';
    if (o.say) { say = document.createElement('p'); say.className = 'lv-say'; root.appendChild(say); }
    if (o.ctrl !== false) {
        const c = document.createElement('div'); c.className = 'lv-ctrl'; c.innerHTML = '<button type="button" class="lv-play" aria-label="Play or pause the animation"></button><input type="range" min="0" max="1000" value="0" aria-label="Move through the animation">'; root.appendChild(c); btn = $('button', c); rg = $('input', c);
        btn.onclick = () => { S.user = true; S.echo = null; if (S.on) stop(); else { if (S.t >= o.dur - .01) S.t = 0; play(); } };
        rg.oninput = () => { S.user = true; S.echo = null; stop(); S.t = rg.value / 1000 * o.dur; draw(); };
    }
    const E = k => el[k] || (el[k] = stage.querySelector('[data-k="' + k + '"]'));
    const put = (k, a, v) => { const q = k + a; if (mem[q] === v) return; mem[q] = v; const e = E(k); if (!e) return; a === 'op' ? e.style.opacity = v : a === 'tx' ? e.textContent = v : a === 'html' ? e.innerHTML = v : e.setAttribute(a, v); };
    const D = {        // what a scene can do to its elements
        put, op: (k, u) => put(k, 'op', cl(u).toFixed(3)), txt: (k, v) => put(k, 'tx', v),
        tr: (k, dx, dy, s) => { const e = E(k); if (!e) return; const x = +e.dataset.cx || 0, y = +e.dataset.cy || 0; put(k, 'transform', s === undefined || s === 1 ? 'translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ')' : 'translate(' + (x + dx).toFixed(1) + ' ' + (y + dy).toFixed(1) + ') scale(' + Math.max(s, .001).toFixed(3) + ') translate(' + -x + ' ' + -y + ')'); },
        fade: (k, t, a, d) => D.op(k, seg(t, a, d || .3)),
        rise: (k, t, a, d) => { const u = seg(t, a, d || .35); D.op(k, u); D.tr(k, 0, 10 * (1 - u)); },
        pop: (k, t, a, d, s) => { const u = (t - a) / (d || .4); D.op(k, cl(u * 2.5)); D.tr(k, 0, 0, (.5 + .5 * back(u)) * (s || 1)); },
        dr: (k, u) => { D.op(k, u > .001 ? 1 : 0); put(k, 'stroke-dashoffset', (1 - cl(u)).toFixed(3)); D.op(k + 'h', u > .9 ? 1 : 0); },
        arrow: (k, t, a, d) => D.dr(k, seg(t, a, d || .3)),
        dash: (k, u) => { const e = E(k); if (!e) return; const L = +e.dataset.len, n = cl(u) * L; let s = '', q = 0; while (q + 8 <= n) { s += '8 6 '; q += 14; } D.op(k, u > .01 ? 1 : 0); put(k, 'stroke-dasharray', s + '0 ' + (L + 50)); },
        slide: (k, t, a, d, dx, dy, n0, n1, fl) => {        // tile k leaves the previous one (noise n0), moves to its own place and turns into its own picture (noise n1); fl = a flash of fresh noise on the way
            const u = seg(t, a, d), v = seg(t, a + d * .45, d * .7); D.op(k, t >= a ? 1 : 0); D.tr(k, dx * (1 - u), dy * (1 - u)); D.op(k + 'p', 1 - v); D.op(k + 'i', v); D.op(k + 'n', lerp(n0, n1, v) + (fl || 0) * bump(t, a + d * .1, d * 1.25));
        },
        E
    };
    const NQ = window.matchMedia('(max-width: 720px)');
    function build() { el = {}; mem = {}; const b = o.build(NQ.matches); if (b.html) stage.innerHTML = b.html; else stage.innerHTML = '<svg viewBox="0 0 ' + b.w + ' ' + b.h + '" xmlns="http://www.w3.org/2000/svg">' + b.svg + '</svg>'; if (o.wire) o.wire(stage, S); draw(); }
    function draw() {
        o.draw(S.t, D, S); if (say) { let q = o.say.filter(v => S.t >= v[0]).pop() || o.say[0]; if (mem.say !== q[1]) { mem.say = q[1]; say.innerHTML = q[1]; } }
        if (rg) rg.value = Math.round(S.t / o.dur * 1000);
        if (btn) { const i = S.on && !S.echo ? PAUSE : S.t >= o.dur - .01 ? AGAIN : PLAY; if (i !== icon) btn.innerHTML = icon = i; }
    }
    function tick(now) {
        raf = 0; if (!S.on) return; const dt = Math.min(.05, (now - last) / 1000) * (o.rate || 1); last = now;
        if (S.echo) { S.echo.lt += dt; if (S.echo.lt >= o.echoDur) { S.on = false; draw(); return; } }
        else { S.t += dt; if (S.t >= o.dur) { S.t = o.dur; S.on = false; draw(); return; } }
        draw(); raf = requestAnimationFrame(tick);
    }
    function play() { S.on = true; last = performance.now(); draw(); if (!raf) raf = requestAnimationFrame(tick); }
    function stop() { S.on = false; draw(); }
    S.play = play; S.stop = stop; S.draw = draw; S.seek = t => { S.echo = null; S.t = t; draw(); }; S.stage = stage;
    S.go = t => { S.user = true; S.echo = null; S.t = t; play(); };
    S.replay = i => { S.user = true; S.t = o.dur; S.echo = { i, lt: 0 }; play(); };
    build(); NQ.addEventListener('change', build);
    if (!STILL) {
        if (!('IntersectionObserver' in window)) play();
        else new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!S.user && S.t < o.dur) play(); } else if (S.on) { S.on = false; draw(); } }), { rootMargin: '-8% 0px -28% 0px' }).observe(stage);
    }
    return S;
}

/* ---------------------------------------------------------------- 1. motivation: one real rollout of "a photo of four birds" */
const NB = [0, .84, .78, .68], PIC = ['noise', 'm_s1', 'm_s2', 'm_s3', 'm_fin'], GOOD = [0, 0, 0, 1, 1];
const pill = (x, y, s, w, z) => R(x, y - z * 1.02, w, z * 1.45, { r: 6, f: '#3f434c' }) + T(x + w / 2, y + z * .05, s, { z: z * .86, w: 700, c: '#fff', a: 'middle' });
function row(L, y, zig) { return [0, 1, 2, 3, 4].map(i => [i * L.p, y + (i % 2 && i < 4 ? zig : 0)]); }
const NARROW = { w: 620, s: 104, p: 129, z: 23, zs: 18 }, WIDE = { w: 1000, s: 142, p: 214.5, z: 23, zs: 18 };
function links(L, P, pre, wavy) {
    let o = ''; for (let i = 1; i < 4; i++) {
        const a = P[i - 1], b = P[i], x1 = a[0] + L.s + 4, x2 = b[0] - 4, y1 = a[1] + L.s / 2, y2 = b[1] + L.s / 2, m = (y1 + y2) / 2;
        const e = wavy ? [m - (y2 - y1) * .28, m + (y2 - y1) * .28] : [y1, y2];
        o += wavy ? wave(pre + 'a' + i, x1, e[0], x2, e[1], C.ink2, L.w > 700 ? 6 : 3.5, L.w > 700 ? 2 : 1, 2.4) + (L.w > 700 ? T((x1 + x2) / 2, Math.min(e[0], e[1]) - 15, '+σε', { k: pre + 'e' + i, z: 19, w: 700, i: 1, a: 'middle', c: C.ink }) : '') : line(pre + 'a' + i, [[x1, e[0]], [x2, e[1]]], C.ink2, 2.4);
    }
    const x = (P[3][0] + L.s + P[4][0]) / 2, y = P[4][1] + L.s / 2; return o + G(pre + 'dots', x, y, [-1, 0, 1].map(j => '<circle cx="' + (x + j * (L.w > 700 ? 14 : 8)) + '" cy="' + y + '" r="' + (L.w > 700 ? 3.6 : 2.6) + '" fill="' + C.ink2 + '"/>').join(''));
}
const verdict = (k, L, y, parts) => { const h = L.z * 2; return G(k, L.w / 2, y + h / 2, R(0, y, L.w, h, { r: 10, f: '#eceef2' }) + parts.map(p => badge(null, p[0] + h * .55, y + h / 2, h * .29, p[1]) + T(p[0] + h * 1.02, y + h / 2 + L.z * .33, p[2], { z: L.z * .92 })).join('')); };
const SCORE = v => v >= .6 ? C.green : C.red;

(function () {
    const O0 = .35, OD = .34, S0 = 2.15, SD = .78, F = S0 + .45 + 3 * SD, RW = F + .75, CP = RW + .6, V = CP + 1.25; let L, A, B, fly;
    Scene('sparse', {
        dur: V + .9, rate: 1.05,
        build(n) {
            L = n ? NARROW : WIDE; const z = L.z, s = L.s, y0 = z * 2.9, yA = z * 4.3; A = row(L, yA - z * .7, 0); const y1 = A[0][1] + s + z * 3.1, yb = y1 + z * 2.75, zig = z * 1.7; B = row(L, yb + z * 2.9, zig);
            const cw = z * 2.7, ch = z * 1.42, cx = i => B[i][0] + s / 2, cy = i => B[i][1] - ch - z * .3, bw = n ? 184 : 278, bh = z * 1.8, bx = L.w - bw, by = yb - bh / 2; let o = '';
            fly = [1, 2, 3].map(i => { const p = [[bx, yb], [cx(i), yb], [cx(i), cy(i) - 3]]; return { p, l1: bx - cx(i), l2: cy(i) - 3 - yb }; });
            o += G('pr', 0, 0, R(0, 0, z * 3.5, z * 1.4, { r: 6, f: '#dfe2e7' }) + T(z * 1.75, z * .98, 'prompt', { z: z * .8, a: 'middle', c: C.ink2 }) + T(z * 4, z * 1.02, '“a photo of four birds”', { z: z * .98, i: 1 }));
            o += G('oh', 0, 0, pill(0, y0, 'ODE', z * 3, z) + T(z * 3.5, y0 + z * .06, 'Flow matching: one fixed path', { z: z * 1.05, w: 700 }));
            o += links(L, A, 'o', false) + PICS(A, 'o', ['noise', 'm_ode', 'm_ode', 'm_ode', 'm_ode']);
            o += [sub('z', 'T', ' <tspan class="mt">~ N(0, I)</tspan>'), 'step 1', 'step 2', 'step 3', 'final'].map((q, i) => T(A[i][0] + s / 2, A[i][1] + s + z * .98, q, { k: 'ol' + i, z: z * .8, c: C.mute, a: 'middle' })).join('');
            o += G('sh', 0, 0, pill(0, y1, 'SDE', z * 3, z) + T(z * 3.5, y1 + z * .06, n ? 'Flow-GRPO: explore with noise' : 'Flow-GRPO: ODE → SDE to explore new trajectories', { z: z * 1.05, w: 700 }));
            o += T(0, y1 + z * 1.42, '<tspan fill="' + C.green + '" font-weight="700">Reward:</tspan> ' + (n ? 'only on the final image' : 'one score on the final image, copied back to every step'), { k: 'rl', z: z * .88, x: 0 });
            o += links(L, B, 's', true) + PICS(B, 's', PIC);
            o += dashed('bus', [[bx, yb], [cx(1), yb], [cx(1), cy(1) - 5]], C.green) + dashed('b2', [[cx(2), yb], [cx(2), cy(2) - 5]], C.green) + dashed('b3', [[cx(3), yb], [cx(3), cy(3) - 5]], C.green);
            o += line('up', [[cx(4), B[4][1] - 3], [cx(4), by + bh + 3]], C.green, 2.6);
            o += G('rw', bx + bw / 2, yb, R(bx, by, bw, bh, { r: 9, f: '#fff', s: C.green, sw: 2.6 }) + T(bx + bw / 2, yb + z * .3, (n ? 'reward = ' : 'image-space reward = ') + '1.0', { z: z * .84, w: 700, c: C.green, a: 'middle' }));
            [1, 2, 3].forEach(i => { o += chip('c' + i, cx(i) - cw / 2, cy(i), cw, ch, '1.0', C.green, z * .9) + badge('bd' + i, B[i][0] + s - z * .75, B[i][1] + z * .75, z * .66, GOOD[i]); fly[i - 1].c = [cx(i), cy(i) + ch / 2]; }); o += badge('bd4', B[4][0] + s - z * .75, B[4][1] + z * .75, z * .66, 1);
            const yv = B[1][1] + s + z * .8; o += verdict('vd', L, yv, [[z * .1, 0, 'Wrong steps still get <tspan font-weight="700">a perfect reward of 1.0</tspan>']]);
            return { w: L.w, h: yv + z * 2 + 2, svg: o };
        },
        draw(t, D) {
            D.fade('pr', t, 0, .2); D.rise('oh', t, .1); D.pop('o0', t, .2); D.fade('ol0', t, .35);
            for (let i = 1; i < 5; i++) { const a = O0 + (i - 1) * OD; i < 4 ? D.arrow('oa' + i, t, a, .22) : D.fade('odots', t, a, .2); D.slide('o' + i, t, a + .06, .3, A[i - 1][0] - A[i][0], 0, over(NB[i - 1]), i < 4 ? over(NB[i]) : 0); D.fade('ol' + i, t, a + .3, .2); }
            D.rise('sh', t, S0 - .25); D.pop('s0', t, S0); D.rise('rl', t, RW - .15);
            for (let i = 1; i < 5; i++) { const a = S0 + .3 + (i - 1) * SD; if (i < 4) { D.arrow('sa' + i, t, a, .25); D.pop('se' + i, t, a + .02, .3); } else D.fade('sdots', t, a, .2); D.slide('s' + i, t, a + .12, .4, B[i - 1][0] - B[i][0], B[i - 1][1] - B[i][1], over(NB[i - 1]), i < 4 ? over(NB[i]) : 0, i < 4 ? .3 : 0); const w = i < 3 ? bump(t, V + .1, .55) : 0; D.pop('bd' + i, t, a + .55, .3, 1 + .35 * w); }
            D.arrow('up', t, RW - .1, .25); D.pop('rw', t, RW + .05);
            const u = cl((t - CP) / 1), g = fly[0].l1 + fly[0].l2; D.dash('bus', u);
            for (let i = 1; i < 4; i++) {
                const f = fly[i - 1], q = u * g, r = q - f.l1, e = seg(t, CP + (f.l1 + f.l2) / g * 1, .18); if (i > 1) D.dash('b' + i, cl(r / f.l2));
                const x = r < 0 ? f.p[0][0] - q : f.c[0], y = r < 0 ? f.p[0][1] : Math.min(f.p[0][1] + r, f.c[1]); D.op('c' + i, t > CP + .05 ? 1 : 0); D.tr('c' + i, lerp(x, f.c[0], e) - f.c[0], lerp(y, f.c[1], e) - f.c[1], (.6 + .4 * e) * (1 + (i < 3 ? .22 * bump(t, V + .1, .55) : 0)));
            }
            D.rise('vd', t, V);
        }
    });
})();
function PICS(P, pre, src) { const s = P[1][0] > 150 ? WIDE.s : NARROW.s; return src.map((q, i) => tile(pre + i, P[i][0], P[i][1], s, q, i ? { prev: src[i - 1] } : {})).join(''); }

(function () {
    const D0 = .35, SD = .95, VAL = [0, .40, .40, .75, .78], V = D0 + 4 * SD + .35; let L, B;
    Scene('dense', {
        dur: V + .7, rate: 1,
        build(n) {
            L = n ? NARROW : WIDE; const z = L.z, s = L.s, zig = z * 1.7; B = row(L, z * 2.1, zig); const yc = B[1][1] + s + z * 1.7, ch = z * 1.9, x0 = B[1][0] - (n ? 12 : 16), yk = yc + ch + z * 1.05, cw = z * 3.1, kh = z * 1.5, cx = i => B[i][0] + s / 2; let o = '';
            o += G('pr', 0, 0, R(0, 0, z * 3.5, z * 1.4, { r: 6, f: '#dfe2e7' }) + T(z * 1.75, z * .98, 'prompt', { z: z * .8, a: 'middle', c: C.ink2 }) + T(z * 4, z * 1.02, '“a photo of four birds”', { z: z * .98, i: 1 }));
            o += links(L, B, 's', true) + PICS(B, 's', PIC) + T(B[0][0] + s / 2, B[0][1] + s + z * .98, sub('z', 'T', ' <tspan class="mt">~ N(0, I)</tspan>'), { k: 'l0', z: z * .8, c: C.mute, a: 'middle' });
            o += G('cr', L.w / 2, yc + ch / 2, R(x0, yc, L.w - x0, ch, { r: 11, f: '#fff', s: C.red, sw: 2.6 })); for (let i = 1; i < 5; i++) o += R(cx(i) - s / 2, yc + 3, s, ch - 6, { k: 'gl' + i, r: 8, f: '#f7b9b4' });
            o += T((x0 + L.w) / 2, yc + ch / 2 + z * .34, 'DeFlowCritic scores each noisy latent', { k: 'crt', z, w: 700, c: C.red, a: 'middle' });
            for (let i = 1; i < 5; i++) { o += line('d' + i, [[cx(i), B[i][1] + s + 4], [cx(i), yc - 3]], C.grey, 2.6) + '<circle data-k="pu' + i + '" cx="' + cx(i) + '" cy="0" r="' + z * .26 + '" fill="' + C.red + '"/>' + line('q' + i, [[cx(i), yc + ch + 2], [cx(i), yk - 3]], C.red, 2.6) + chip('c' + i, cx(i) - cw / 2, yk, cw, kh, VAL[i].toFixed(2), SCORE(VAL[i]), z * .95) + badge('bd' + i, B[i][0] + s - z * .75, B[i][1] + z * .75, z * .66, GOOD[i]); }
            const yv = yk + kh + z * .75; o += verdict('vd', L, yv, [[z * .1, 0, n ? 'Wrong: <tspan font-weight="700">low reward</tspan>' : 'Wrong steps: <tspan font-weight="700">low reward</tspan>'], [L.w * .5, 1, n ? 'Correct: <tspan font-weight="700">high reward</tspan>' : 'Correct steps: <tspan font-weight="700">high reward</tspan>']]);
            this.g = { yc, ch }; return { w: L.w, h: yv + z * 2 + 2, svg: o };
        },
        draw(t, D) {
            const g = this.g; D.fade('pr', t, 0, .2); D.pop('s0', t, .1); D.fade('l0', t, .25); D.rise('cr', t, .2); D.rise('crt', t, .25);
            for (let i = 1; i < 5; i++) {
                const a = D0 + (i - 1) * SD, y0 = B[i][1] + L.s; if (i < 4) { D.arrow('sa' + i, t, a, .22); D.pop('se' + i, t, a, .3); } else D.fade('sdots', t, a, .2);
                D.slide('s' + i, t, a + .08, .36, B[i - 1][0] - B[i][0], B[i - 1][1] - B[i][1], over(NB[i - 1]), i < 4 ? over(NB[i]) : 0, i < 4 ? .3 : 0); D.arrow('d' + i, t, a + .42, .15);
                const p = (t - a - .45) / .25; D.op('pu' + i, p > 0 && p < 1 ? 1 : 0); D.put('pu' + i, 'cy', lerp(y0, g.yc + g.ch / 2, ease(p)).toFixed(1)); D.op('gl' + i, bump(t, a + .6, .5)); D.arrow('q' + i, t, a + .72, .12); D.pop('c' + i, t, a + .8, .35); D.txt('c' + i + 't', (VAL[i] * seg(t, a + .8, .35)).toFixed(2)); D.pop('bd' + i, t, a + .95, .3);
            }
            D.rise('vd', t, V);
        }
    });
})();

/* ---------------------------------------------------------------- 2. DeFlowCritic: the model, one piece at a time */
(function () {
    const PR = [[['a pink cat and a yellow scissors', 1]], [['a ', 0], ['purple', 2], [' cat and a yellow scissors', 0]], [['a ', 0], ['red tv', 2], [' and a yellow scissors', 0]]], Y = [1, .75, .25], WRONG = [[], [2, 3], [2, 3, 4, 5]], N = 16;
    const FIRST = [.52, .68, .60], LAST = [.965, .72, .225];        // schematic bars: before and after training; only the targets are printed
    const A = { img: .1, box: .45, noise: 1.15, w2: 2.25, w3: 2.85, gen: 3.6, lora: 4.2, it: 4.75, tt: 6.15, qt: 7, att: 7.8, crit: 9, s: [9.75, 11, 12], bce: 13.25, rank: 14.25, fm: 15 }, END = 16.2;
    const PASS = 1, r = rng(5), LN = [...Array(54)].map((_, i) => ({ a: Math.floor(r() * N), b: Math.floor(r() * N), h: i % 3, d: i / 54 }));      // h: which two rows of tokens are joined
    let L, blk, crop;
    const S = Scene('critic', {
        dur: END, rate: 1.25, echoDur: 1.55,
        say: [[0, '<b>Start</b> from a training image and its prompt'], [A.noise, '<b>Add noise</b> to get the latent <i>z<sub>t</sub></i>'], [A.w2, '<b>Change the prompt:</b> the more is wrong, the lower the target'], [A.gen, '<b>Take the generator</b>, frozen, with small LoRA adapters'], [A.it, 'The noisy latent becomes <b>image tokens</b>'], [A.tt, 'The prompt becomes <b>text tokens</b>'], [A.qt, 'Add 16 learnable <b>query tokens</b>'], [A.att, '<b>Joint attention:</b> all tokens read each other in every block'], [A.crit, 'A small <b>head</b> turns the query tokens into one score'], [A.s[1] - .15, 'Score the <b>same latent</b> against every prompt'], [A.bce, '<b>Calibration</b> pulls every score to its target'], [A.rank, '<b>Ranking</b> keeps the scores in the right order'], [A.fm, '<b>Flow matching</b> regularizes: the model must still denoise'], [END - .02, 'Click a prompt to run it through DeFlowCritic again']],
        build(n) {
            L = n ? { w: 540, h: 1126, z: 20, P: [0, 28, 540, 126], C: [22, 192, 140], N: [248, 192, 140], O: [16, 386, 486, 432], G: [30, 438, 336, 364], tx: 44, tp: 19.2, tw: 14.6, tr: 24, row: { i: 520, t: 614, q: 710 }, H: [386, 680, 104, 84], F: [250, 862], B: [0, 890, 430, 26, 38], X: [0, 1036], lx: 92 }
                : { w: 1000, h: 470, z: 17.5, P: [0, 26, 352, 118], C: [0, 296, 136], N: [216, 296, 136], O: [404, 4, 348, 456], G: [418, 58, 226, 388], tx: 432, tp: 12.6, tw: 9.8, tr: 24, row: { q: 148, t: 250, i: 352 }, H: [660, 122, 82, 78], F: [886, 170], B: [784, 206, 168, 23, 38], X: [780, 350], lx: 60 };
            const z = L.z, [px, py, pw, ph] = L.P, [cx, cy, cs] = L.C, [nx, ny] = L.N, [gx, gy, gw, gh] = L.G, [hx, hy, hw, hh] = L.H, ty = i => py + (i + .5) * (ph / 3) + (1 - i) * 4, rowc = k => L.row[k] + L.tr / 2, tkx = i => L.tx + i * L.tp; let o = '';
            // the critic box is behind everything
            o += R(...L.O, { k: 'O', r: 16, f: C.tag, s: C.red, sw: 2.6 }) + T(L.O[0] + L.O[2] / 2, L.O[1] + z * 2, 'DeFlowCritic ' + sub('r', 'φ'), { k: 'Ot', z: z * 1.38, w: 700, c: C.red, a: 'middle' });
            // prompts and targets
            o += T(px + 8, py - 9, 'prompt ' + sub('c', 'i'), { k: 'ph', z: z * .9, c: C.ink2 }) + T(px + pw - 8, py - 9, 'target ' + sub('y', 'i'), { k: 'yh', z: z * .9, c: C.ink2, a: 'end' });
            o += R(px, py, pw, ph, { k: 'pb', r: 10, f: '#f6f7f9', s: '#c9cdd5' }) + R(px + 4, ty(0) - z * .95, pw - 8, z * 1.9, { k: 'sel', r: 7, f: '#e4e8ef' });
            PR.forEach((p, i) => { o += G('p' + i, px + pw / 2, ty(i), T(px + 12, ty(i) + z * .35, p.map(q => q[1] ? '<tspan font-weight="700" fill="' + (q[1] === 1 ? C.green : C.red) + '">' + q[0] + '</tspan>' : q[0]).join(''), { z: n ? z : z * .96 })) + T(px + pw - 12, ty(i) + z * .35, Y[i].toFixed(2), { k: 'y' + i, z, w: 700, c: i ? C.ink : C.green, a: 'end', cx: px + pw - 28, cy: ty(i) }); });
            // image and noisy latent
            o += tile('c', cx, cy, cs, 'cat') + T(cx + cs / 2, cy + cs + z * 1.15, 'training image ' + sub('x', '0'), { k: 'cl', z: z * .88, c: C.ink2, a: 'middle' });
            o += line('na', [[cx + cs + 5, cy + cs / 2], [nx - 5, cy + cs / 2]], C.ink2, 2.4) + T((cx + cs + nx) / 2, cy + cs / 2 - 11, '+ noise', { k: 'nt', z: z * .86, c: C.ink2, a: 'middle' }) + tile('z', nx, ny, cs, 'cat') + T(nx + cs / 2, ny + cs + z * 1.15, 'noisy latent ' + sub('z', 't'), { k: 'zl', z: z * .88, c: C.ink2, a: 'middle' });
            // generator
            o += R(gx, gy, gw, gh, { k: 'G', r: 13, f: '#fff', s: '#8d929c', sw: 2.2 }) + T(gx + gw / 2 - z * 1.9, gy + z * 1.7, 'Generator', { k: 'Gt', z: z * 1.12, w: 700, a: 'middle' }) + chip('lo', gx + gw / 2 + z * 1.35, gy + z * .72, z * 3.7, z * 1.36, '+ LoRA', C.red, z * .84) + T(gx + gw / 2, gy + z * 3.05, 'joint attention × <tspan class="mt">N</tspan> blocks', { k: 'ja', z: z * .84, c: C.ink2, a: 'middle' });
            // wires into the generator
            if (n) o += line('ta', [[6, py + ph + 2], [6, rowc('t')], [gx + 8, rowc('t')]], C.grey, 2.6) + line('ia', [[nx + cs + 4, ny + cs / 2], [518, ny + cs / 2], [518, rowc('i')], [gx + gw - 6, rowc('i')]], C.blue, 2.6);
            else o += line('ta', [[px + pw * .5, py + ph + 2], [px + pw * .5, rowc('t')], [gx + 10, rowc('t')]], C.grey, 2.6) + line('ia', [[nx + cs + 4, rowc('i')], [gx + 10, rowc('i')]], C.blue, 2.6);
            // attention lines, then the three rows of tokens on top of them
            const RW = [['q', 't'], ['t', 'i'], ['q', 'i']]; LN.forEach((l, i) => { const q = RW[l.h]; o += '<path data-k="at' + i + '" d="M' + (tkx(l.a) + L.tw / 2) + ' ' + rowc(q[0]) + 'L' + (tkx(l.b) + L.tw / 2) + ' ' + rowc(q[1]) + '" stroke="' + (q[0] === 'q' ? C.red : '#7f8696') + '" stroke-width="1.4" fill="none"/>'; });
            const row = (k, c) => [...Array(N)].map((_, i) => R(tkx(i), L.row[k], L.tw, L.tr, { k: k + i, r: 3.5, f: c })).join('');
            o += row('i', C.blue) + row('q', C.red); for (let p = 0; p < 3; p++) for (let i = 0; i < N; i++) o += R(tkx(i), L.row.t, L.tw, L.tr, { k: 't' + p + '_' + i, r: 3.5, f: WRONG[p].includes(i) ? '#e58b85' : C.grey });
            const lab = (k, s, c) => '<g' + K('lb' + k) + '>' + R(gx + 8, L.row[k] + L.tr + 4, gw - 16, z * 1.3, { r: 4, f: '#fff' }) + T(L.tx + 8 * L.tp, L.row[k] + L.tr + z * 1.12, s, { z: z * .86, w: k === 'q' ? 700 : 500, c, a: 'middle' }) + '</g>';
            o += lab('q', '16 learnable query tokens', C.red) + lab('t', 'text tokens of ' + sub('c', 'i'), C.ink2) + lab('i', 'image tokens of ' + sub('z', 't'), C.blue);
            // the latent cut into 4 x 4 patches that become the image tokens
            blk = [...Array(N)].map((_, i) => [nx + (i % 4) * cs / 4, ny + Math.floor(i / 4) * cs / 4]); crop = cs / 4;
            blk.forEach((b, i) => { o += '<svg data-k="pt' + i + '" x="' + b[0] + '" y="' + b[1] + '" width="' + crop + '" height="' + crop + '" viewBox="' + (i % 4) * 40 + ' ' + Math.floor(i / 4) * 40 + ' 40 40" preserveAspectRatio="none"><image href="' + W + 'cat.webp" width="160" height="160"/><image href="' + NOISE.mix + '" width="160" height="160" opacity=".36" class="nz"/></svg>'; });
            // head
            o += line('ha', [[tkx(N - 1) + L.tw + 5, rowc('q')], [hx - 2, rowc('q')]], C.red, 2.6) + G('H', hx + hw / 2, hy + hh / 2, R(hx, hy, hw, hh, { r: 11, f: '#fff', s: C.red, sw: 2.6 }) + T(hx + hw / 2, hy + hh * .38, 'critic head', { z: z * .8, w: 700, c: C.red, a: 'middle' }) + T(hx + hw / 2, hy + hh * .74, 'pool + MLP', { z: z * .72, c: C.ink2, a: 'middle' }));
            for (let i = 0; i < N; i++) o += '<circle data-k="hd' + i + '" r="' + z * .2 + '" fill="' + C.red + '"/>';
            const [fx, fy] = L.F, [bx, by, bw, bh, bp] = L.B; o += n ? line('oa', [[hx + hw / 2, hy + hh + 3], [hx + hw / 2, fy - z * 1.15]], C.red, 2.6) : line('oa', [[hx + hw + 3, rowc('q')], [784, rowc('q')]], C.red, 2.6);
            o += T(fx, fy + z * .06 - (n ? 0 : 3), sub('s', 'i') + ' = ' + sub('r', 'φ') + '<tspan class="mt">(' + sub('z', 't') + ', t, ' + sub('c', 'i') + ')</tspan>', { k: 'sf', z: z * 1.32, w: 700, a: 'middle' });
            for (let i = 0; i < 3; i++) { const y = by + i * bp; o += G('bg' + i, 0, 0, R(bx, y, bw, bh, { r: bh / 2, f: '#e6e8ec' })) + R(bx, y, bw, bh, { k: 'bar' + i, r: bh / 2, f: i ? '#e39a95' : C.green }) + R(bx + bw * Y[i] - 2.5, y - 4, 5, bh + 8, { k: 'tk' + i, r: 1.5, f: C.ink }) + T(bx + bw + 10, y + bh * .5 + z * .35, Y[i].toFixed(2), { k: 'by' + i, z: z * .96, w: 700, c: i ? C.ink : C.green }); if (i < 2) o += T(bx + bw + 10 + z * .92, y + bh + (bp - bh) / 2 + z * .3, '∨', { k: 'gt' + i, z: z * 1.05, w: 700, c: C.red, a: 'middle' }); }
            const [lx, ly] = L.X; [['BCE', 'calibrates ' + sub('s', 'i') + ' to ' + sub('y', 'i'), C.red], ['gRank', 'orders ' + sub('s', 'i') + ' like ' + sub('y', 'i'), C.red], ['FM', 'denoising regularizer', C.blue]].forEach((q, i) => { const y = ly + i * z * 1.95; o += G('L' + i, lx, y, '<text x="' + lx + '" y="' + y + '" font-size="' + z * 1.22 + '" fill="' + q[2] + '" font-weight="700"><tspan class="mt">L</tspan><tspan font-size="62%" dy=".3em">' + q[0] + '</tspan></text>' + T(lx + L.lx, y, q[1], { z: z * .87 })); });
            // the prompts can be clicked
            for (let i = 0; i < 3; i++) o += '<rect class="lv-hit" data-i="' + i + '" tabindex="0" role="button" aria-label="Run prompt ' + (i + 1) + ' through DeFlowCritic" x="' + px + '" y="' + (ty(i) - z) + '" width="' + pw + '" height="' + z * 2 + '" fill="transparent"/>';
            L.ty = ty; L.tkx = tkx; L.rowc = rowc; return { w: L.w, h: L.h, svg: o };
        },
        wire(st, S) { $$('.lv-hit', st).forEach(h => { const f = () => S.replay(+h.dataset.i); h.onclick = f; h.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; }); },
        draw(t, D, S) {
            const [px, py, pw] = L.P, [cx, cy, cs] = L.C, [nx] = L.N, z = L.z, e = S && S.echo;
            D.pop('c', t, A.img); D.op('cn', 0); D.fade('cl', t, A.img + .3); D.rise('ph', t, A.box - .1); D.rise('yh', t, A.box + .2); D.rise('pb', t, A.box - .1);
            [A.box + .1, A.w2, A.w3].forEach((a, i) => { D.op('p' + i, seg(t, a, .3)); D.tr('p' + i, 0, i ? -(L.ty(i) - L.ty(i - 1)) * (1 - seg(t, a, .35)) : 0); D.pop('y' + i, t, a + .3, .35); D.txt('y' + i, (i ? lerp(1, Y[i], seg(t, a + .4, .4)) : 1).toFixed(2)); });
            D.arrow('na', t, A.noise, .25); D.fade('nt', t, A.noise + .1); const u = seg(t, A.noise + .1, .5); D.op('z', t > A.noise + .1 ? 1 : 0); D.tr('z', (cx - nx) * (1 - u), 0); D.op('zn', .36 * seg(t, A.noise + .4, .6)); D.fade('zl', t, A.noise + .7); if (t > A.it && t < A.it + 1.5) D.op('z', 1 - seg(t, A.it, .15) + seg(t, A.it + .75, .5));
            D.pop('G', t, A.gen, .4); D.rise('Gt', t, A.gen + .15); D.rise('ja', t, A.gen + .35); D.pop('lo', t, A.lora, .4);
            // which prompt is in the model now, and since when
            let p = 0, lt = t - A.tt; if (t >= A.s[1]) { p = 1; lt = t - A.s[1]; } if (t >= A.s[2]) { p = 2; lt = t - A.s[2]; } if (e) { p = e.i; lt = e.lt; }
            const first = !e && p === 0, k = first ? 1 : .55, att = first ? A.att - A.tt : .42, ad = first ? 1.15 : .5, hdT = first ? A.crit - A.tt + .3 : .85, sc = first ? A.s[0] - A.tt : 1.1;
            D.arrow('ia', t, A.it, .35); D.arrow('ta', t, A.tt, .35);
            for (let i = 0; i < N; i++) {
                const a = A.it + .4 + i * .035, sp = seg(t, A.it, .3), v = seg(t, a, .5), c = seg(t, a + .38, .22), q0 = blk[i], b = [q0[0] + ((i % 4) - 1.5) * 5 * sp, q0[1] + (Math.floor(i / 4) - 1.5) * 5 * sp], x = L.tkx(i); D.op('pt' + i, t >= A.it && c < 1 ? 1 - c * .9 : 0); D.put('pt' + i, 'x', lerp(b[0], x, v).toFixed(1)); D.put('pt' + i, 'y', lerp(b[1], L.row.i, v).toFixed(1)); D.put('pt' + i, 'width', lerp(crop, L.tw, v).toFixed(1)); D.put('pt' + i, 'height', lerp(crop, L.tr, v).toFixed(1));
                const g = s => 1 + .3 * bump(lt, att + s + (i % 5) * .05, ad * .5) + .3 * bump(lt, att + ad * .5 + s + (i % 4) * .05, ad * .5), fm = t > A.fm ? .4 * bump(t, A.fm + .1 + i * .03, .5) : 0; D.op('i' + i, c); D.tr('i' + i, 0, 0, g(.1) + (e ? 0 : fm));
                for (let q = 0; q < 3; q++) { const h = 't' + q + '_' + i; if (q !== p || (p === 0 && !e && t < A.tt)) { D.op(h, 0); continue; } const w = seg(lt, .1 + i * .02 * k, .5 * k), sx = px + 14 + i * (pw - 90) / N, sy = L.ty(q) - L.tr / 2; D.op(h, lt > .1 + i * .02 * k ? .35 + .65 * w : 0); D.tr(h, (sx - x) * (1 - w), (sy - L.row.t) * (1 - w), g(.05)); }
                D.pop('q' + i, t, A.qt + i * .03, .3, g(0)); if (t < A.qt + i * .03) D.op('q' + i, 0);
                const hu = seg(lt, hdT + (i % 8) * .02, .3), ok = lt > hdT && hu < 1 && (t > A.crit || e); D.op('hd' + i, ok ? 1 : 0); D.put('hd' + i, 'cx', lerp(x + L.tw / 2, L.H[0] + L.H[2] / 2, hu).toFixed(1)); D.put('hd' + i, 'cy', L.rowc('q').toFixed(1));
            }
            D.fade('lbi', t, A.it + .8); D.fade('lbt', t, A.tt + .45); D.fade('lbq', t, A.qt + .35);
            LN.forEach((l, i) => D.op('at' + i, t < A.att ? 0 : .75 * bump(lt, att + l.d * ad, first ? .35 : .22)));
            D.pop('O', t, A.crit - .25, .45); D.rise('Ot', t, A.crit - .05); D.arrow('ha', t, A.crit + .05, .2); D.pop('H', t, A.crit + .1, .4, 1 + .1 * bump(lt, hdT + .25, .3)); D.arrow('oa', t, A.s[0] - .2, .2); D.rise('sf', t, A.s[0] - .1);
            const sy = e ? L.ty(p) - L.ty(0) : t < A.s[1] ? 0 : lerp(L.ty(p - 1), L.ty(p), seg(lt, 0, .2)) - L.ty(0); D.op('sel', seg(t, A.tt - .1, .2)); D.tr('sel', 0, sy);
            for (let i = 0; i < 3; i++) { const a = i ? A.s[i] + 1.1 : A.s[0], w = lerp(FIRST[i], LAST[i], seg(t, A.bce + .15, .75)), gr = e && i === e.i ? seg(e.lt, 1.1, .35) : 1; D.fade('bg' + i, t, a - .2, .2); D.op('bar' + i, t > a - .05 ? 1 : 0); D.put('bar' + i, 'width', Math.max(L.B[3], L.B[2] * w * seg(t, a, .4) * gr).toFixed(1)); D.pop('tk' + i, t, A.bce + i * .06, .3); D.fade('by' + i, t, A.bce + i * .06, .25); if (i < 2) D.pop('gt' + i, t, A.rank + .15 + i * .18, .35); }
            D.rise('L0', t, A.bce - .05); D.rise('L1', t, A.rank - .05); D.rise('L2', t, A.fm - .05);
        }
    });
})();


/* ---------------------------------------------------------------- 3. GRPO with dense rewards: a real group of four rollouts of one prompt */
(function () {
    const RO = ['g04', 'g15', 'g08', 'g02'], V = [.75, .91, .35, .61], MU = V.reduce((a, b) => a + b) / 4, SG = Math.sqrt(V.reduce((a, b) => a + (b - MU) ** 2, 0) / 4), AD = V.map(v => (v - MU) / SG), TS = [1000, 960, 913, 858, 790, 707, 602, 465, 278, 9, 0];
    const P = { s1: 0, s2: 2.5, s3: 3.9, s4: 5.75, s5: 7.35, tl: 9.3 }, late = P.tl + 1.9, END = late + 1.5; let L, lis = $$('#grpo .grpo-steps li');
    const S = Scene('grpo', {
        dur: END, rate: 1.1,
        build(n) {
            L = n ? { w: 540, h: 726, z: 18, s: 78, y0: 152, dy: 90, x: [0, 116, 232], cr: [334, 44], ch: [396, 54], ax: 496, k: 25, P: [0, 4, 150, 84], Q: [390, 4, 150, 84], ty: 590, tx: 26, tp: 48.6 }
                : { w: 1000, h: 640, z: 16.5, s: 80, y0: 88, dy: 91, x: [158, 312, 474], cr: [592, 54], ch: [676, 58], ax: 804, k: 33, P: [0, 172, 116, 112], Q: [878, 172, 122, 112], ty: 520, tx: 172, tp: 80.4 };
            const z = L.z, s = L.s, yb = L.y0 + 3 * L.dy + s, mid = i => L.y0 + i * L.dy + s / 2, [px, py, pw, ph] = L.P, [qx, qy, qw, qh] = L.Q; let o = '';
            // policy, loss and the loop between them
            o += R(px, py, pw, ph, { k: 'pg', r: 12, f: '#ffe3b8' }) + G('P', px + pw / 2, py + ph / 2, R(px, py, pw, ph, { r: 12, f: '#fff', s: '#3f434c', sw: 2.6 }) + T(px + pw / 2, py + ph * .36, 'Policy', { z: z * 1.2, w: 700, a: 'middle' }) + T(px + pw / 2, py + ph * .6, 'SD3.5-M', { z: z * .86, c: C.ink2, a: 'middle' }) + T(px + pw / 2, py + ph * .8, '+ LoRA', { z: z * .86, c: C.ink2, a: 'middle' }));
            o += G('Q', qx + qw / 2, qy + qh / 2, R(qx, qy, qw, qh, { r: 12, f: '#fff', s: '#3f434c', sw: 2.6 }) + T(qx + qw / 2, qy + qh * .4, 'Loss', { z: z * 1.2, w: 700, a: 'middle' }) + '<text x="' + (qx + qw / 2) + '" y="' + (qy + qh * .74) + '" text-anchor="middle" font-size="' + z * 1.05 + '" fill="' + C.red + '"><tspan class="mt">L</tspan><tspan font-size="68%" dy=".3em">GRPO</tspan><tspan dy="-.2em" class="mt">(Â</tspan><tspan class="mt" font-size="70%" dy=".28em">t</tspan><tspan class="mt" dy="-.2em">)</tspan></text>');
            o += n ? line('up', [[qx - 3, qy + qh / 2], [px + pw + 4, qy + qh / 2]], C.ink, 3, { z: 13 }) + T(L.w / 2, qy + qh / 2 - 13, 'update the policy', { k: 'ut', z: z * .9, w: 600, a: 'middle' }) : line('up', [[qx + qw / 2, qy - 3], [qx + qw / 2, 26], [px + pw / 2, 26], [px + pw / 2, py - 4]], C.ink, 3, { z: 13 }) + T(L.w / 2, 17, 'update the policy', { k: 'ut', z: z * 1.02, w: 600, a: 'middle' });
            o += n ? T(L.w / 2, py + ph / 2 + 26, '“a photo of four birds”', { k: 'pr', z: z * .84, i: 1, a: 'middle', c: C.ink2 }) : '<text data-k="pr" text-anchor="middle" font-size="' + z * .96 + '" font-style="italic" fill="' + C.ink2 + '"><tspan x="' + (px + pw / 2) + '" y="' + (py + ph + 28) + '">“a photo of</tspan><tspan x="' + (px + pw / 2) + '" dy="1.3em">four birds”</tspan></text>';
            // column titles
            const hy = L.y0 - z * .75; o += T((L.x[0] + L.x[1] + s) / 2, hy, 'SDE step', { k: 'h1', z: z * .96, w: 700, c: C.org, a: 'middle' }) + T(n ? L.x[2] + s / 2 : (L.x[1] + s + L.x[2] + s) / 2, hy, n ? 'ODE to <tspan class="mt">t*</tspan>' : 'ODE to <tspan class="mt">t*</tspan> = 602', { k: 'h2', z: z * .96, w: 700, c: '#1f5fbf', a: 'middle' }) + T(L.ch[0] + L.ch[1] / 2, hy, 'reward', { k: 'h3', z: z * .92, w: 700, c: C.red, a: 'middle' }) + T(L.ax, hy, n ? '<tspan class="mt">Â</tspan>' : '<tspan class="mt">Â = (r − μ) / σ</tspan>', { k: 'h4', z: n ? z * 1.1 : z * 1.06, w: 700, c: C.red, a: 'middle' });
            RO.forEach((r, i) => {
                const y = L.y0 + i * L.dy, m = mid(i), a = L.x; let q = tile('u' + i, a[0], y, s, r + '_2') + (n ? wave('w' + i, a[0] + s + 3, m, a[1] - 3, m, C.org, 4, 1.5) : wave('w' + i, a[0] + s + 4, m, a[1] - 4, m, C.org, 6, 2.5)) + tile('v' + i, a[1], y, s, r + '_3', { prev: r + '_2' }) + line('o' + i, [[a[1] + s + 3, m], [a[2] - 3, m]], '#1f5fbf', 2.6) + tile('x' + i, a[2], y, s, r + '_3');
                q += R(a[1], y, s, s, { k: 'rg' + i, r: 8, s: AD[i] > 0 ? C.green : C.red, sw: 4 }) + line('p' + i, [[a[2] + s + 3, m], [L.cr[0] - 2, m]], C.ink2, 2.2, { z: 9 });
                o += G('row' + i, 0, 0, q);
            });
            o += G('cr', L.cr[0] + L.cr[1] / 2, (L.y0 + yb) / 2, R(L.cr[0], L.y0 - 4, L.cr[1], yb - L.y0 + 8, { r: 12, f: C.tag, s: C.red, sw: 2.8 }) + T(0, 0, 'DeFlowCritic ' + sub('r', 'φ'), { z: z * 1.25, w: 700, c: C.red, a: 'middle', tr: 'translate(' + (L.cr[0] + L.cr[1] / 2 + z * .42) + ' ' + (L.y0 + yb) / 2 + ') rotate(-90)' }));
            V.forEach((v, i) => { o += R(L.cr[0] + 4, mid(i) - 17, L.cr[1] - 8, 34, { k: 'fl' + i, r: 6, f: '#f2a19b' }) + '<circle data-k="pu' + i + '" cy="' + mid(i) + '" r="5" fill="' + C.red + '"/>' + line('k' + i, [[L.cr[0] + L.cr[1] + 2, mid(i)], [L.ch[0] - 2, mid(i)]], C.red, 2.2, { z: 9 }) + chip('c' + i, L.ch[0], mid(i) - 15, L.ch[1], 30, v.toFixed(2), v > .7 ? C.green : v > .5 ? '#b98a1a' : C.red, z * 1.04); });
            // group normalization: distance to the group mean
            o += line('ax', [[L.ax, L.y0 - 2], [L.ax, yb + 4]], '#3f434c', 2, { nohead: 1 }) + T(L.ax, yb + z * 1.25, '<tspan class="mt">μ</tspan> = ' + MU.toFixed(2), { k: 'mu', z: z * .88, c: C.ink2, a: 'middle' });
            AD.forEach((a, i) => { const w = Math.abs(a) * L.k; o += R(a > 0 ? L.ax : L.ax - w, mid(i) - 9, w, 18, { k: 'b' + i, r: 3, f: a > 0 ? C.green : C.red }) + T(a > 0 ? L.ax - 7 : L.ax + 7, mid(i) + z * .33, (a > 0 ? '+' : '−') + Math.abs(a).toFixed(1), { k: 'n' + i, z: z * .86, w: 700, a: a > 0 ? 'end' : 'start' }); });
            o += n ? line('g1', [[L.ax, hy - z * 1.1], [L.ax, qy + qh + 4]], C.red, 2.8) + line('g0', [[px + 39, py + ph + 3], [px + 39, L.y0 - z * 1.8]], '#3f434c', 2.8) : line('g1', [[L.ax + 52, qy + qh / 2], [qx - 3, qy + qh / 2]], C.red, 2.8) + line('g0', [[px + pw + 3, py + ph / 2], [L.x[0] - 5, py + ph / 2]], '#3f434c', 2.8);
            // which steps are scored how
            const X = i => L.tx + i * L.tp, ye = L.ty, yl = ye + 46, ya = ye + 82; L.X = X;
            o += G('tg', 0, 0, TS.map((_, i) => '<path d="M' + X(i) + ' ' + (ye - 26) + 'V' + ya + '" stroke="#e3e6eb" stroke-width="2"/>').join('')) + line('ta', [[X(0), ya], [X(10), ya]], '#8d929c', 2.4, { nohead: 1 });
            TS.forEach((v, i) => { if (!n || [0, 2, 4, 6, 8, 10].includes(i)) o += T(X(i), ya + z * 1.35, v, { k: 'tt' + i, z: z * .86, w: v === 602 ? 700 : 400, c: v === 602 ? C.red : C.ink2, a: 'middle' }); });
            o += n ? T(0, ye - 38, 'early window', { k: 'l1', z: z * .92, w: 600, c: C.ink2 }) + T(L.w, yl - 14, 'late window', { k: 'l2', z: z * .92, w: 600, c: C.ink2, a: 'end' }) : T(0, ye + 6, 'early window', { k: 'l1', z, w: 600, c: C.ink2 }) + T(0, yl + 6, 'late window', { k: 'l2', z, w: 600, c: C.ink2 }) + T(0, ya + z * 1.35, 'timestep', { k: 'l3', z: z * .92, c: C.ink2 });
            const rr = n ? 6 : 7.5; for (let j = 0; j < 3; j++) {
                o += '<path data-k="arc' + j + '" pathLength="1" class="dr" d="M' + X(2 + j) + ' ' + (ye - rr) + 'C' + lerp(X(2 + j), X(6), .3) + ' ' + (ye - 34 + j * 5) + ' ' + lerp(X(2 + j), X(6), .65) + ' ' + (ye - 34 + j * 5) + ' ' + (X(6) - rr) + ' ' + (ye - 4) + '" stroke="#1f5fbf" stroke-width="2.2"/>';
                o += wave('ew' + j, X(1 + j) + (j ? rr : 0), ye, X(2 + j) - rr, ye, C.org, n ? 3 : 4.5, n ? 1.5 : 2, 2.4) + wave('lw' + j, X(4 + j) + (j ? rr : 0), yl, X(5 + j) - rr, yl, C.org, n ? 3 : 4.5, n ? 1.5 : 2, 2.4);
                o += '<circle' + K('ec' + j, X(2 + j), ye) + ' cx="' + X(2 + j) + '" cy="' + ye + '" r="' + rr + '" fill="#fff" stroke="#3f434c" stroke-width="2.6"/><circle' + K('lc' + j, X(5 + j), yl) + ' cx="' + X(5 + j) + '" cy="' + yl + '" r="' + rr + '" fill="' + C.tag + '" stroke="' + C.red + '" stroke-width="2.8"/>';
            }
            o += '<circle' + K('es', X(6), ye) + ' cx="' + X(6) + '" cy="' + ye + '" r="' + rr + '" fill="' + C.tag + '" stroke="' + C.red + '" stroke-width="2.8"/>' + (n ? T(X(6) + 14, ye + 5, 'scored at ' + '<tspan class="mt">t*</tspan>', { k: 'e1', z: z * .86 }) + T(X(4) - 12, yl + 5, 'scored directly', { k: 'e2', z: z * .86, a: 'end' }) : T(X(6) + 18, ye + 5, 'ODE, then score at <tspan class="mt">t*</tspan>', { k: 'e1', z: z * .96 }) + T(X(7) + 18, yl + 5, 'scored directly', { k: 'e2', z: z * .96 }));
            return { w: L.w, h: L.h, svg: o };
        },
        draw(t, D) {
            const [px, py, pw, ph] = L.P; D.pop('P', t, .05); D.fade('pr', t, .15); D.arrow('g0', t, .4, .2); D.rise('h1', t, .9);
            const dim = seg(t, P.s5 + .1, .3) * (1 - seg(t, P.tl - .3, .3)), rf = lerp(1, 0, seg(t, P.tl - .3, .3));
            for (let i = 0; i < 4; i++) {
                const y = L.y0 + i * L.dy, a = .55 + i * .1, u = seg(t, a, .4); D.op('u' + i, t > a ? cl(u * 2) : 0); D.tr('u' + i, (px + pw / 2 - L.x[0] - L.s / 2) * (1 - u), (py + ph / 2 - y - L.s / 2) * (1 - u), .3 + .7 * u); D.op('u' + i + 'n', over(.78));
                D.arrow('w' + i, t, 1.2 + i * .06, .35); D.slide('v' + i, t, 1.4 + i * .06, .5, L.x[0] - L.x[1], 0, over(.78), over(.68), .16);
                D.arrow('o' + i, t, P.s2 + .1 + i * .08, .5); D.slide('x' + i, t, P.s2 + .2 + i * .08, .6, L.x[1] - L.x[2], 0, over(.68), over(.48)); D.op('x' + i + 'i', 1);
                const b = P.s3 + .4 + i * .27, q = (t - b) / .3, m = y + L.s / 2; D.arrow('p' + i, t, P.s3 + .1, .2); D.op('pu' + i, q > 0 && q < 1 ? 1 : 0); D.put('pu' + i, 'cx', lerp(L.x[2] + L.s, L.cr[0] + L.cr[1] / 2, ease(q)).toFixed(1)); D.op('fl' + i, bump(t, b + .22, .4)); D.arrow('k' + i, t, b + .35, .12); D.pop('c' + i, t, b + .4, .35, 1 + .15 * bump(t, P.s4 + .2, .4)); D.txt('c' + i + 't', (V[i] * seg(t, b + .4, .3)).toFixed(2));
                const g = seg(t, P.s4 + .5 + i * .12, .45), w = Math.abs(AD[i]) * L.k * g; D.op('b' + i, g > 0 ? 1 : 0); D.put('b' + i, 'width', w.toFixed(1)); if (AD[i] < 0) D.put('b' + i, 'x', (L.ax - w).toFixed(1)); D.fade('n' + i, t, P.s4 + .8 + i * .12, .2);
                D.op('rg' + i, seg(t, P.s5 + .1, .3)); D.op('row' + i, AD[i] < 0 ? 1 - .6 * dim : 1);
            }
            D.rise('h2', t, P.s2); D.pop('cr', t, P.s3 - .05); D.rise('h3', t, P.s3 + .6); D.rise('h4', t, P.s4); D.dr('ax', seg(t, P.s4 + .1, .3)); D.fade('mu', t, P.s4 + .35);
            D.arrow('g1', t, P.s5 + .25, .2); D.pop('Q', t, P.s5 + .35); D.arrow('up', t, P.s5 + .75, .6); D.fade('ut', t, P.s5 + .95); D.op('pg', bump(t, P.s5 + 1.25, .7)); D.put('pg', 'stroke', '#f0a53a'); D.put('pg', 'stroke-width', (18 * bump(t, P.s5 + 1.25, .7)).toFixed(1)); if (t > P.s5 + 1.2) D.tr('P', 0, 0, 1 + .07 * bump(t, P.s5 + 1.3, .5));
            const a = P.tl; D.fade('tg', t, a, .3); D.dr('ta', seg(t, a, .4)); D.fade('l3', t, a + .1); TS.forEach((_, i) => D.fade('tt' + i, t, a + .05 + i * .03, .2)); D.fade('l1', t, a + .2); D.fade('l2', t, late - .1);
            for (let j = 0; j < 3; j++) { D.arrow('ew' + j, t, a + .4 + j * .22, .2); D.pop('ec' + j, t, a + .55 + j * .22, .25); D.dr('arc' + j, seg(t, a + 1.1 + j * .1, .4)); D.arrow('lw' + j, t, late + j * .25, .2); D.pop('lc' + j, t, late + .16 + j * .25, .3); } D.pop('es', t, a + 1.45, .3, 1 + .3 * bump(t, a + 1.55, .4)); D.rise('e1', t, a + 1.55); D.rise('e2', t, late + .85);
            const now = t >= END - .01 ? -1 : t < P.s2 ? 0 : t < P.s3 ? 1 : t < P.s4 ? 2 : t < P.s5 ? 3 : t < P.tl ? 4 : t < late ? 1 : 2; lis.forEach((l, i) => { l.classList.toggle('cur', i === now); l.classList.toggle('off', now >= 0 && i !== now); });
        }
    });
    if (S) [0, P.s2, P.s3, P.s4, P.s5].forEach((t, i) => { const l = lis[i]; if (!l) return; l.tabIndex = 0; l.setAttribute('role', 'button'); l.onclick = () => S.go(t); l.onkeydown = e => { if (e.key === 'Enter') S.go(t); }; });
})();

/* ---------------------------------------------------------------- 4. before / after pictures: each one sweeps once */
$$('.ba-box').forEach((b, i) => {
    if (STILL || !('IntersectionObserver' in window)) return; let hit = false; ['pointermove', 'pointerdown', 'input'].forEach(e => b.addEventListener(e, () => { hit = true; }));
    b.style.setProperty('--pos', '100%'); const io = new IntersectionObserver(es => {
        if (!es[0].isIntersecting) return; io.disconnect(); let t0 = 0; const f = now => { if (hit) return; t0 = t0 || now + (i % 3) * 180; const t = (now - t0) / 1000; b.style.setProperty('--pos', (t < 1.1 ? lerp(100, 6, seg(t, .15, .95)) : lerp(6, 50, seg(t, 1.35, .6))).toFixed(2) + '%'); if (t < 2) requestAnimationFrame(f); }; requestAnimationFrame(f);
    }, { threshold: .45 }); io.observe(b);
});

/* ---------------------------------------------------------------- 5. result plots, drawn live; hover a mark for its values */
const tip = document.createElement('div'); tip.className = 'lv-tip'; document.body.appendChild(tip);
function tips(st) { $$('[data-tip]', st).forEach(e => { const sh = v => { tip.innerHTML = e.dataset.tip; tip.classList.add('on'); const w = tip.offsetWidth, x = Math.min(innerWidth - w - 8, Math.max(8, v.clientX - w / 2)); tip.style.left = x + 'px'; tip.style.top = v.clientY - tip.offsetHeight - 16 + 'px'; }; e.addEventListener('pointermove', sh); e.addEventListener('pointerdown', sh); e.addEventListener('pointerleave', () => tip.classList.remove('on')); }); }
const axes = (B, xt, yt, X, Y, xl, yl) => yt.map(v => '<path d="M' + B.l + ' ' + Y(v) + 'H' + B.r + '" stroke="#e9ebef"/>' + T(B.l - 8, Y(v) + 4, v, { z: 12, c: C.mute, a: 'end' })).join('') + xt.map(v => T(X(v), B.b + 18, v, { z: 12, c: C.mute, a: 'middle' })).join('') + '<path d="M' + B.l + ' ' + B.b + 'H' + B.r + '" stroke="#9aa0ab" stroke-width="1.4"/>' + T((B.l + B.r) / 2, B.b + 39, xl, { z: 13, c: C.ink2, a: 'middle' }) + T(0, 0, yl, { z: 13, c: C.ink2, a: 'middle', tr: 'translate(13 ' + (B.t + B.b) / 2 + ') rotate(-90)' });
const HALO = ' paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';
const LT = (k, x, y, a, b, c, an) => '<g' + K(k, x, y) + HALO + '>' + T(x, y, a, { z: 13.5, w: 700, c, a: an }) + (b ? T(x, y + 16, b, { z: 12, c: C.ink2, a: an }) : '') + '</g>';

(function () {        // (a) ranking accuracy against the noise level
    const X4 = [465, 602, 707, 780], SR = [['Qwen-3-VL, zero-shot', '#8b919d', [58.41, 22.66, 12.73, 5.23]], ['Qwen-3-VL, fine-tuned', C.blue, [92.16, 85.07, 77.64, 67.22]], ['DeFlowCritic', C.red, [97.08, 96.67, 95.83, 91.03]]], B = { l: 48, r: 416, t: 14, b: 292 }, X = i => B.l + 34 + i * (B.r - B.l - 68) / 3, Y = v => B.b - (v / 104) * (B.b - B.t), ST = [.3, 1.05, 1.8];
    Scene('plot-a', {
        dur: 3, ctrl: false,
        build() {
            let o = [0, 25, 50, 75, 100].map(v => '<path d="M' + B.l + ' ' + Y(v) + 'H' + B.r + '" stroke="#e9ebef"/>' + T(B.l - 8, Y(v) + 4, v, { z: 12, c: C.mute, a: 'end' })).join('') + X4.map((v, i) => T(X(i), B.b + 18, v, { z: 12, c: C.mute, a: 'middle' })).join('') + '<path d="M' + B.l + ' ' + B.b + 'H' + B.r + '" stroke="#9aa0ab" stroke-width="1.4"/>' + T((B.l + B.r) / 2, B.b + 39, 'timestep <tspan class="mt">t</tspan>  (more noise →)', { z: 13, c: C.ink2, a: 'middle' }) + T(0, 0, 'ranking accuracy (%)', { z: 13, c: C.ink2, a: 'middle', tr: 'translate(13 ' + (B.t + B.b) / 2 + ') rotate(-90)' });
            SR.forEach((s, j) => { o += '<path data-k="l' + j + '" pathLength="1" class="dr" d="M' + s[2].map((v, i) => X(i) + ' ' + Y(v)).join('L') + '" stroke="' + s[1] + '" stroke-width="' + (j === 2 ? 3.4 : 2.6) + '"/>'; s[2].forEach((v, i) => { o += '<circle' + K('d' + j + i, X(i), Y(v)) + ' cx="' + X(i) + '" cy="' + Y(v) + '" r="5" fill="' + s[1] + '" stroke="#fff" stroke-width="2"/>'; }); });
            o += LT('n0', X(1) + 8, Y(22.66) - 14, SR[0][0], '', '#5d6370') + LT('n1', X(1) - 34, Y(85.07) + 34, SR[1][0], '', C.blue) + LT('n2', X(1) - 20, Y(96.67) + 21, SR[2][0], '', C.red);
            [[0, 0, 0, -11], [0, 3, 0, -11], [1, 3, 0, 20], [2, 3, 0, -11]].forEach((q, i) => { o += '<g' + HALO + '>' + T(X(q[1]) + q[2], Y(SR[q[0]][2][q[1]]) + q[3], Math.round(SR[q[0]][2][q[1]]) + '%', { k: 'e' + i, z: 13, w: 700, a: 'middle' }) + '</g>'; });
            X4.forEach((v, i) => { o += '<rect class="hv" x="' + (X(i) - 42) + '" y="' + B.t + '" width="84" height="' + (B.b - B.t) + '" fill="transparent" data-tip="' + ('<b>t = ' + v + '</b>' + SR.slice().reverse().map(s => '<br><i style=\'background:' + s[1] + '\'></i>' + s[0] + ' <b>' + s[2][i].toFixed(1) + '%</b>').join('')).replace(/"/g, '&quot;') + '"/>'; });
            return { w: 430, h: 338, svg: o };
        }, wire: tips,
        draw(t, D) { SR.forEach((s, j) => { D.dr('l' + j, seg(t, ST[j], .7)); for (let i = 0; i < 4; i++) D.pop('d' + j + i, t, ST[j] + i * .2, .3); D.rise('n' + j, t, ST[j] + .3); }); [0, 0, 1, 2].forEach((j, i) => D.fade('e' + i, t, ST[j] + (i ? .65 : .1), .2)); }
    });
})();

function bubbles(id, c) {        // policies leave the base model and land on their result; the bubble grows to the cost
    const B = { l: 48, r: 416, t: 14, b: 292 }, X = v => B.l + (v - c.x[0]) / (c.x[1] - c.x[0]) * (B.r - B.l), Y = v => B.b - (v - c.y[0]) / (c.y[1] - c.y[0]) * (B.b - B.t), n = c.p.length, ST = i => .55 + i * .75;
    Scene(id, {
        dur: ST(n) + (c.call ? .7 : .35), ctrl: false,
        build() {
            const bx = X(c.base[0]), by = Y(c.base[1]); let o = axes(B, c.xt, c.yt, X, Y, 'image quality (HPSv3)', c.yl) + T(B.l + 8, B.t + 8, c.note, { z: 12, c: C.mute });
            c.p.forEach((q, i) => { o += dashed('t' + i, [[bx, by], [X(q[1]), Y(q[2])]], q[5], 1.6); });
            c.p.forEach((q, i) => { o += G('b' + i, X(q[1]), Y(q[2]), '<circle class="hv" cx="' + X(q[1]) + '" cy="' + Y(q[2]) + '" r="' + q[4] + '" fill="' + q[5] + '" fill-opacity="' + (q[4] > 12 ? .38 : 1) + '" stroke="' + q[5] + '" stroke-width="1.8"/>' + (q[4] > 12 ? '<circle cx="' + X(q[1]) + '" cy="' + Y(q[2]) + '" r="3" fill="' + q[5] + '"/>' : q[4] < 6 ? '<circle cx="' + X(q[1]) + '" cy="' + Y(q[2]) + '" r="11" fill="none" stroke="' + q[5] + '" stroke-width="1.8"/>' : '')) + LT('n' + i, X(q[1]) + q[6][0], Y(q[2]) + q[6][1], q[0], q[3], q[7] || q[5], q[6][2]); });
            o += '<circle' + K('b', bx, by) + ' cx="' + bx + '" cy="' + by + '" r="5.5" fill="' + C.ink + '"/>' + LT('nb', bx + c.base[2], by + c.base[3], 'SD3.5-M', '', C.ink, c.base[4]);
            if (c.call) { const p = c.p[c.call[0]], q = c.p[c.call[1]], x1 = X(p[1]), y1 = Y(p[2]) - p[4] - 4, x2 = X(q[1]), y2 = Y(q[2]) - q[4] - 5; o += '<path data-k="ca" pathLength="1" class="dr" d="M' + x1 + ' ' + y1 + 'C' + x1 + ' ' + (y1 - 38) + ' ' + x2 + ' ' + (y1 - 38) + ' ' + x2 + ' ' + (y2 - 8) + '" stroke="' + C.ink + '" stroke-width="2.2"/>' + head('cah', x2, y2, 90, C.ink) + '<g' + HALO + '>' + T((x1 + x2) / 2, y1 - 42, c.call[2], { k: 'ct', z: 14, w: 700, c: C.red, a: 'middle' }) + '</g>'; }
            const hit = (x, y, r, h) => '<circle cx="' + x + '" cy="' + y + '" r="' + Math.max(r, 14) + '" fill="transparent" data-tip="' + h.replace(/"/g, '&quot;') + '"/>'; o += hit(bx, by, 14, '<b>SD3.5-M</b><br>' + c.ys + ' <b>' + c.base[1].toFixed(2) + '</b><br>HPSv3 <b>' + c.base[0].toFixed(2) + '</b>') + c.p.slice().sort((a, b) => b[4] - a[4]).map(q => hit(X(q[1]), Y(q[2]), q[4], '<b>' + q[0] + '</b>, ' + q[3] + '<br>' + c.ys + ' <b>' + q[2].toFixed(2) + '</b><br>HPSv3 <b>' + q[1].toFixed(2) + '</b>')).join('');
            return { w: 430, h: 338, svg: o };
        }, wire: tips,
        draw(t, D) { const bx = X(c.base[0]), by = Y(c.base[1]); D.pop('b', t, .1); D.rise('nb', t, .2); c.p.forEach((q, i) => { const a = ST(i), u = seg(t, a, .5); D.dash('t' + i, u); D.op('b' + i, t > a ? 1 : 0); D.tr('b' + i, (bx - X(q[1])) * (1 - u), (by - Y(q[2])) * (1 - u), lerp(Math.min(1, 5 / q[4]), 1, back((t - a - .35) / .4) * (t > a + .35 ? 1 : 0))); D.rise('n' + i, t, a + .5); }); if (c.call) { D.dr('ca', seg(t, ST(n), .4)); D.fade('ct', t, ST(n) + .25); } }
    });
}
bubbles('plot-d', { x: [5.2, 11], y: [51, 66], xt: [6, 7, 8, 9, 10, 11], yt: [52, 55, 58, 61, 64], yl: 'composition (T2I-CompBench++)', ys: 'T2I-CompBench++', note: 'bubble area = training compute', base: [7.76, 52.37, 11, 5, 'start'], call: [0, 2, '10× less compute'],
    p: [['Flow-GRPO', 9.26, 59.44, '1× compute', 30, C.blue, [-36, 22, 'end']], ['Fast Flow-GRPO', 5.71, 58.64, '0.1× compute', 9.5, '#7f8696', [-2, 28, 'start'], '#5d6370'], ['Ours', 10.34, 59.37, '0.1× compute', 9.5, C.red, [2, 28, 'middle']]] });
bubbles('plot-b', { x: [8, 10.3], y: [45, 98], xt: [8, 8.5, 9, 9.5, 10], yt: [50, 60, 70, 80, 90], yl: 'composition (GenEval-1)', ys: 'GenEval-1', note: 'bubble area = reward-model data', base: [8.29, 55.34, 0, 24, 'middle'],
    p: [['DINA-LRM', 9.69, 68.15, '0.8M pairs', 33, '#7f8696', [-38, 22, 'end'], '#5d6370'], ['SLRM', 9.89, 68.93, '0.58M pairs', 28.1, C.blue, [12, 46, 'middle']], ['Ours', 9.62, 90.65, '5K images', 2.6, C.red, [-18, 0, 'end']]] });

(function () {        // (c) before and after GRPO, two metrics on their own scales
    const M = [['GenEval2', 32, [['SD3.5-L', 19.14, 25.83], ['FLUX.1-dev', 21.40, 28.49]]], ['HPSv3', 10.6, [['SD3.5-L', 3.93, 8.29], ['FLUX.1-dev', 7.89, 9.02]]]], b = 282, h = 236, bw = 34, x0 = (m, g) => 12 + m * 218 + g * 98;
    Scene('plot-c', {
        dur: 2.4, ctrl: false,
        build() {
            let o = ''; M.forEach((q, m) => {
                o += T(12 + m * 218 + 86, 22, q[0], { z: 14.5, w: 700, a: 'middle' }) + '<path d="M' + (6 + m * 218) + ' ' + b + 'h188" stroke="#9aa0ab" stroke-width="1.4"/>';
                q[2].forEach((g, i) => { const k = m + '' + i, x = x0(m, i); ['a', 'b'].forEach((z, j) => { o += '<rect data-k="' + z + k + '" x="' + (x + j * (bw + 4)) + '" width="' + bw + '" rx="4" fill="' + (j ? C.red : '#b3b8c2') + '" data-tip="<b>' + g[0] + '</b>' + (j ? ' + DeFlowCritic' : '') + '<br>' + q[0] + ' <b>' + g[1 + j].toFixed(2) + '</b>"/>' + T(x + j * (bw + 4) + bw / 2, 0, '', { k: z + 't' + k, z: 13, w: 700, a: 'middle' }); }); o += T(x + bw + 2, b + 20, g[0], { z: 13, c: C.ink2, a: 'middle' }); });
            });
            o += G('lg', 215, 322, R(96, 312, 12, 12, { r: 3, f: '#b3b8c2' }) + T(114, 323, 'before', { z: 13, c: C.ink2 }) + R(184, 312, 12, 12, { r: 3, f: C.red }) + T(202, 323, 'after GRPO with DeFlowCritic', { z: 13, c: C.ink2 })); return { w: 430, h: 338, svg: o };
        }, wire: tips,
        draw(t, D) { D.fade('lg', t, .1); M.forEach((q, m) => q[2].forEach((g, i) => { const k = m + '' + i, a = .2 + (m * 2 + i) * .22, u = seg(t, a, .5), v = seg(t, a + .55, .6), H = z => z / q[1] * h, va = g[1] * u, vb = lerp(g[1] * .0 + g[1], g[2], v); const y1 = b - H(va), y2 = b - H(vb); D.put('a' + k, 'height', H(va).toFixed(1)); D.put('a' + k, 'y', y1.toFixed(1)); D.put('b' + k, 'height', H(vb).toFixed(1)); D.put('b' + k, 'y', y2.toFixed(1)); D.op('b' + k, seg(t, a + .45, .12)); D.txt('at' + k, va.toFixed(2)); D.put('at' + k, 'y', (y1 - 7).toFixed(1)); D.op('at' + k, u); D.txt('bt' + k, vb.toFixed(2)); D.put('bt' + k, 'y', (y2 - 7).toFixed(1)); D.op('bt' + k, seg(t, a + .5, .15)); })); }
    });
})();

window.LIVE = { scenes, Scene, C, T, R, G, K, sub, badge, chip, line, wave, dashed, tile, head, cl, ease, seg, lerp, bump, back, over, rng, NOISE, W, STILL, $, $$ };
})();
