/* ComposeAnything project page: the animations. Pictures and boxes come from resources/web (data.js). */
(function () {
'use strict';
var W = 'resources/web/', D = window.CA, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
var STILL = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
var cl = function (u) { return u < 0 ? 0 : u > 1 ? 1 : u; }, ease = function (u) { u = cl(u); return u * u * (3 - 2 * u); }, seg = function (t, a, b) { return ease((t - a) / (b - a)); }, lerp = function (a, b, u) { return a + (b - a) * u; };
var PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4v16l13-8z"/></svg>', PAUSE = '<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zm8 0h4v16h-4z"/></svg>';
var cache = {};
function img(k) { if (!cache[k]) { var i = new Image(); i.src = W + k + '.webp'; cache[k] = i; } return cache[k]; }
function ok(i) { return i.complete && i.naturalWidth > 0; }
function onView(el, enter, leave, th) {
    if (!('IntersectionObserver' in window)) { enter(); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? enter() : leave && leave(); }); }, { threshold: th === undefined ? .25 : th }).observe(el);
}
function canvas(s) { var c = document.createElement('canvas'); c.width = c.height = s; return c; }

/* ------------------------------------------------------------------ 1. watch it generate */
(function () {
    var root = $('#gen'); if (!root) return;
    var N = 28, E = 6, SC = 3, O = D.micro, S = 640, K = S / 1024;
    var TC = 2.1, TM = 2.65, T0 = 3.5, TE = .85, TL = .1, T1 = T0 + E * TE, T2 = T1 + (N - E) * TL, END = T2 + 4.6;
    var REG = [[5, 'digital blue clock', '#1f78a6'], [1, 'retro red microwave', '#c0572b'], [8, 'fluffy golden dog', '#a8842a'], [7, 'black and white dog', '#bf4a74'], [9, 'tan canvas bag', '#7d6a86'], [-1, 'soft kitchen wall', '#59826a']];
    var st = { t: 0, opr: true, scd: true, on: false, seen: false, user: false }, last = 0, raf = 0;
    var cp = $('#g-prior'), cg = $('#g-img'), ghost = $('#g-ghost'), wires = $('#g-wires'), stage = $('.gen-stage', root), range = $('#g-range'), play = $('#g-play'), geo = null;
    var pc = cp.getContext('2d'), gc = cg.getContext('2d');
    REG.forEach(function (r) { var li = document.createElement('li'); li.textContent = r[1]; li.style.setProperty('--c', r[2]); $('#g-reg').appendChild(li); });
    O.forEach(function (_, i) { img('micro/' + i); });
    var key = function () { return 'run/o' + (+st.opr) + 's' + (+st.scd) + '/'; };
    var frame = function (i) { return img(key() + i); };
    function preload() { for (var i = 0; i <= N; i++) frame(i); }

    // a light grain on the prior and on the image; it fades with the noise level of SD3 (same as video/grain.py)
    function level(k) { var t = 1 - Math.min(k, 27) / 27, q = 3 * t / (1 + 2 * t); return .15 * Math.pow(q / .9133, 2); }
    var nz = canvas(S), noisy = canvas(S), cut = canvas(S), whole = canvas(S), pure = canvas(S), mix = canvas(S), made = false, carried = null;
    function carry(c, g, a, b) {      // the flying copy: picture c on its way from place a to place b
        if (!(g > 0 && g < 1) || !geo) return; if (carried !== c) { var x = ghost.getContext('2d'); x.clearRect(0, 0, S, S); x.drawImage(c, 0, 0); carried = c; }
        ghost.style.opacity = 1; ghost.style.width = lerp(a.w, b.w, g) + 'px'; ghost.style.transform = 'translate(' + lerp(a.x, b.x, g) + 'px,' + lerp(a.y, b.y, g) + 'px)';
    }
    (function () {
        var n = 320, c = canvas(n), x = c.getContext('2d'), d = x.createImageData(n, n), s = 7;
        function r() { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
        for (var i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : 128 + 66 * Math.sqrt(-2 * Math.log(Math.max(r(), 1e-9))) * Math.cos(6.2832 * r());
        x.putImageData(d, 0, 0); var y = nz.getContext('2d'); y.imageSmoothingEnabled = false; y.drawImage(c, 0, 0, S, S);
    })();
    function layers(x, off) {
        O.map(function (o, i) { return [o, i]; }).sort(function (a, b) { return b[0].depth - a[0].depth; }).forEach(function (q, j) {
            var o = q[0], im = img('micro/' + q[1]), u = off ? off(j) : 1; if (!ok(im) || u <= 0) return;
            x.globalAlpha = u; x.drawImage(im, o.x * K, o.y * K - (1 - u) * 60, o.w * K, o.h * K); x.globalAlpha = 1;
        });
    }
    function make() {
        if (made || !O.every(function (_, i) { return ok(img('micro/' + i)); }) || !['start', 'cut', 'pure'].every(function (q) { return ok(img(q)); })) return made;
        [[noisy, 'start'], [cut, 'cut'], [pure, 'pure']].forEach(function (q) { q[0].getContext('2d').drawImage(img(q[1]), 0, 0, S, S); });
        var e = whole.getContext('2d'); e.fillStyle = '#7d7d7d'; e.fillRect(0, 0, S, S); layers(e); return (made = true);
    }
    function put(x, im, u) { if (u <= 0) return; x.globalAlpha = cl(u); x.drawImage(im, 0, 0, S, S); x.globalAlpha = 1; }

    // where things are on screen: the wires and the flying objects need it
    function measure() {
        var b = stage.getBoundingClientRect(), f = function (e) { var r = e.getBoundingClientRect(); return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height }; };
        geo = { w: b.width, h: b.height, p: f(cp), g: f(cg), li: $$('#g-reg li').map(f) }; geo.side = geo.li[0].x > geo.g.x + geo.g.w - 4;
        wires.setAttribute('viewBox', '0 0 ' + b.width + ' ' + b.height);
        var k = geo.g.w / 1024, o = [], src = [];
        REG.forEach(function (r, i) {
            var q = O[r[0]], x = geo.g.x, y = geo.g.y, bx = q ? [x + q.x * k - 3, y + q.y * k - 3, q.w * k + 6, q.h * k + 6] : [x - 6, y - 6, geo.g.w + 12, geo.g.h + 12];
            var l = geo.li[i], ey = l.y + l.h / 2; src[i] = [bx[0] + bx[2], bx[1] + bx[3] * [.5, .5, .25, .35, .7, .985][i]];
            o.push('<g class="own" data-i="' + i + '"><rect x="' + bx[0] + '" y="' + bx[1] + '" width="' + bx[2] + '" height="' + bx[3] + '" rx="' + (q ? 7 : 16) + '" stroke="' + r[2] + '"' + (q ? '' : ' stroke-dasharray="8 7"') + '/>');
            if (geo.side) { var m = geo.g.x + geo.g.w + 16; o.push('<path pathLength="1" d="M' + (l.x - 2) + ' ' + ey + ' L' + (l.x - 14) + ' ' + ey + ' L' + m + ' ' + src[i][1] + ' L' + src[i][0] + ' ' + src[i][1] + '" stroke="' + r[2] + '"/>'); }
            o.push('</g>');
        });
        if (geo.side) { var z = ''; src.forEach(function (a) { geo.li.forEach(function (l) { z += 'M' + a[0] + ' ' + a[1] + 'L' + (l.x - 2) + ' ' + (l.y + l.h / 2); }); }); o.push('<path class="mixd" d="' + z + '"/>'); }
        wires.innerHTML = o.join('');
    }
    var start = function (k) { return k <= E ? T0 + k * TE : T1 + (k - E) * TL; };
    function at(t) { if (t < T0) return 0; if (t < T1) return Math.floor((t - T0) / TE); return Math.min(N, E + Math.floor((t - T1) / TL)); }
    var SAY = [['Compose', 'the objects into a rough 2.5D prior'], ['Add noise.', 'Denoising starts from here'], null, ['Later steps:', 'standard denoising makes it a natural image'], null];
    var EARLY = { '11': ['Early steps:', 'OPR puts the objects back, SCD gives each object its own prompt'], '10': ['Early steps:', 'OPR puts the objects back, but every object reads the whole prompt'], '01': ['Early steps:', 'nothing holds the objects in place'], '00': ['Early steps:', 'nothing holds the objects, and every object reads the whole prompt'] };
    var shown = '';
    function say(q, cls) { var h = '<b>' + q[0] + '</b> ' + q[1]; if (h === shown) return; shown = h; var e = $('#g-say'); e.innerHTML = h; e.className = 'gen-say ' + (cls || ''); }

    function render() {
        var t = st.t, ready = make(), k = at(t), f = t < T1 ? (t - T0) / TE - k : (t - T1) / TL - (k - E), early = t >= T0 && t < T1, id = '' + (+st.opr) + (+st.scd), V = D.verdict[id];
        // left: the prior is composed, then noised, then only its objects are used
        ghost.style.opacity = 0; pc.fillStyle = t < TM ? '#f1f2f5' : '#7d7d7d'; pc.fillRect(0, 0, S, S); var a = seg(t, TM + .05, T0 - .1), c = early && st.opr ? seg(t, T0, T0 + .3) : 0;
        if (t < T0) { if (t >= TM) { layers(pc); if (ready) put(pc, noisy, a); } }
        else if (early) { if (ready) pc.drawImage(noisy, 0, 0); if (c > 0) { pc.fillStyle = 'rgba(250,251,252,' + c + ')'; pc.fillRect(0, 0, S, S); if (ready) pc.drawImage(cut, 0, 0); } }
        else { layers(pc); }
        // middle: the real prediction of the model at this step
        gc.globalAlpha = 1; gc.fillStyle = '#f1f2f5'; gc.fillRect(0, 0, S, S);
        if (t < T0) { gc.fillStyle = '#7d7d7d'; gc.fillRect(0, 0, S, S); layers(gc, t < TC ? function (j) { return seg(t, .1 + j * .13, .45 + j * .13); } : null); if (ready) put(gc, st.opr ? noisy : pure, a); if (ready) carry(whole, seg(t, TC, TM), geo.g, geo.p); }
        else {
            var p = k ? frame(k - 1) : null, n = frame(k), z = early ? (st.opr && !k ? seg(f, .02, .46) : seg(f, .3, .75)) : k >= N ? cl((t - T2) / .5) : cl(f * 1.6), x = mix.getContext('2d');
            if (k) { if (ok(p)) put(gc, p, 1); if (ok(n)) put(gc, n, z); put(gc, nz, lerp(level(k - 1), level(k), z)); }
            else { if (ready) put(gc, st.opr ? noisy : pure, 1); if (ok(n)) { put(x, n, 1); put(x, nz, level(0)); put(gc, mix, z); } }
            if (early && st.opr && ready) put(gc, cut, 1);
        }
        // the objects fly from the prior into the image, at every early step
        var g = early && st.opr && ready && geo ? seg(f, .02, .46) : 0;
        carry(cut, g, geo && geo.p, geo && geo.g);
        // right: who reads what
        var s = t >= T0 - .3 && t < T0 + SC * TE ? 1 : 0;
        root.classList.toggle('scd-on', !!s && st.scd); root.classList.toggle('mix-on', !st.scd && t >= T0 - .3 && t < T1); root.classList.toggle('opr-on', early && st.opr);
        root.classList.toggle('scd-rest', st.scd && t >= T0 + SC * TE && t < T2); root.classList.toggle('opr-rest', st.opr && t >= T1 && t < T2);
        $$('.own path', wires).forEach(function (e, i) { e.style.strokeDashoffset = 1 - cl((t - T0 + .3 - i * .07) / .45); });
        $$('.own rect', wires).forEach(function (e, i) { e.style.opacity = cl((t - T0 - i * .07) / .3); });
        var fin = t >= T2 + .3; root.classList.toggle('done', fin); root.classList.toggle('good', fin && V.good);
        $$('.gen-prompt span', root).forEach(function (e, i) { e.className = fin ? (V.has[i] ? 'yes' : 'no') : ''; });
        if (fin) say(V.say, V.good ? 'good' : 'bad'); else say(t < TM ? SAY[0] : t < T0 ? SAY[1] : t < T1 ? EARLY[id] : SAY[3]);
        var v = t < T0 ? 0 : Math.min(N, k + cl(f)); if (document.activeElement !== range || st.on) range.value = v; root.style.setProperty('--done', v / N);
    }
    function loop(now) {
        raf = 0; if (!st.on) return; var dt = Math.min(.05, (now - last) / 1000); last = now;
        var k = at(st.t), need = st.t < T0 ? make() || st.t < .1 : ok(frame(Math.min(N, k + 1)));
        if (st.t < T0 - .1 || need) st.t += dt;
        if (st.t > END) st.t = 0;
        render(); raf = requestAnimationFrame(loop);
    }
    function set(on) { st.on = on; play.innerHTML = on ? PAUSE : PLAY; play.setAttribute('aria-label', on ? 'Pause' : 'Play'); if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    play.onclick = function () { st.user = true; if (!st.on && st.t >= T2) st.t = 0; set(!st.on); };
    range.oninput = function () { st.user = true; set(false); var v = +range.value; st.t = v <= 0 ? T0 - .02 : v >= N ? T2 + 1 : v < E ? T0 + v * TE : T1 + (v - E) * TL; root.style.setProperty('--done', v / N); render(); };
    $$('.sw', root).forEach(function (b) {
        b.onclick = function () { var q = b.dataset.k; st[q] = !st[q]; $('#g-scdt').textContent = st.scd ? 'each object reads only its own prompt' : 'off: every object reads the whole prompt'; $('#g-oprt').textContent = st.opr ? 'puts the objects back from the 2.5D prior' : 'off: nothing holds the objects in place'; b.setAttribute('aria-checked', st[q]); root.classList.toggle('no-' + q, !st[q]); preload(); st.t = T0 - .5; render(); set(true); };
    });
    addEventListener('resize', function () { measure(); render(); });
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); render(); }).observe(stage);
    measure(); preload(); if (STILL) { st.t = T2 + 1; O.concat([0]).forEach(function (_, i) { img('micro/' + Math.min(i, 11)).onload = render; }); frame(N).onload = render; }
    set(false); render();
    onView(root, function () { if (!st.user && !STILL) set(true); }, function () { if (st.on) { set(false); } }, .2);
    window.GEN = { st: st, render: render, set: set, T: { T0: T0, T1: T1, T2: T2, TE: TE } };
})();

/* ------------------------------------------------------------------ 2. one chicken, two boxes: problem, prior and image follow the choice */
(function () {
    var root = $('#problem'), mine = $('#mine'); if (!root || !mine) return;
    var P = D.pick, pc = function (v) { return v / 10.24 + '%'; }, k = 1, near = 0, below = 0, touched = false, tm = 0, show = fader($('.fade', mine));
    function file(q, front) { return 'pick/' + q[5] + (front ? '_front' : '_behind'); }
    function place(e, b, height) { e.style.left = pc(b[0]); e.style.top = pc(b[1]); e.style.width = pc(b[2]); if (height) e.style.height = pc(b[3]); }
    $$('.b0', root).forEach(function (e) { place(e, P.box, 1); }); $$('.b1', root).forEach(function (e) { place(e, P.clock, 1); }); $$('.hour', root).forEach(function (e) { place(e, P.clock); });
    $$('.hens', root).forEach(function (h) { P.hens.forEach(function (q, i) { var m = new Image(); m.src = W + 'pick/' + q[5] + '.webp'; m.alt = i === k ? q[4] : ''; place(m, q); h.appendChild(m); }); });
    function set() {
        $$('.hens', root).forEach(function (h) { [].forEach.call(h.children, function (e, i) { e.classList.toggle('on', i === k); }); });
        $$('.picks button', root).forEach(function (e) { var on = +e.dataset.k === k; e.classList.toggle('on', on); e.setAttribute('aria-pressed', on); });
        $('#orderbox').classList.toggle('front', !!near); mine.classList.toggle('front', !!below);
        $$('#orderbox .seg button').forEach(function (e, i) { e.setAttribute('aria-pressed', i === near); }); $$('.mybar .seg button', root).forEach(function (e, i) { e.setAttribute('aria-pressed', i === below); });
        var n = P.hens[k][4], w = below ? 'in front' : 'behind'; $('.note', mine).textContent = n + ', ' + (below ? 'chicken in front' : 'clock in front'); $('.fade', mine).parentNode.querySelector('.verdict').textContent = 'our ' + n + ', ' + w;
        show(file(P.hens[k], below), 'ComposeAnything: a ' + n + ' ' + w);
    }
    function mineNow() { touched = true; clearInterval(tm); tm = 0; }
    $$('.picks button', root).forEach(function (e) { e.onclick = function () { mineNow(); k = +e.dataset.k; set(); }; });
    $$('.seg', root).forEach(function (g) { $$('button', g).forEach(function (e, i) { e.onclick = function () { mineNow(); near = below = i; set(); }; }); });
    // until someone picks: show the other depth order in the card, then the next chicken everywhere
    function step() { if (near) { near = 0; k = (k + 1) % P.hens.length; } else near = 1; set(); }
    set();
    onView(root, function () { P.hens.forEach(function (q) { img(file(q, 0)); img(file(q, 1)); }); if (!STILL && !touched && !tm) tm = setInterval(step, 1500); }, function () { clearInterval(tm); tm = 0; }, .1);
    window.HENS = { get: function () { return [k, near, below, touched]; } };
})();

/* ------------------------------------------------------------------ 3. build the prior */
(function () {
    var root = $('#build'); if (!root) return; var O = D.micro, box = $('.b-stage', root), sc = $('.b-scene', root), els = [], tabs = $$('.tabs button', root), step = -1, auto = !STILL, tm = 0, DC = { 1: '#bf4a74', 2: '#7d6a86', 3: '#1f78a6' }, NM = { 1: 'near', 2: 'middle', 3: 'far' };
    [3, 2, 1].forEach(function (d) { var p = document.createElement('div'); p.className = 'plane d' + d; p.style.setProperty('--c', DC[d]); p.innerHTML = '<span>' + NM[d] + '</span>'; sc.appendChild(p); });
    O.map(function (o, i) { return [o, i]; }).sort(function (a, b) { return b[0].depth - a[0].depth; }).forEach(function (q, j) {
        var o = q[0], e = document.createElement('div'); e.className = 'ob d' + o.depth; e.style.setProperty('--c', DC[o.depth]); e.style.setProperty('--d', (j * .045) + 's');
        e.innerHTML = '<i>' + o.name.replace('micro', 'micro&shy;') + '</i><img class="rd" loading="lazy" alt="" src="' + W + 'micro/r' + q[1] + '.webp"><img class="ct" loading="lazy" alt="" src="' + W + 'micro/' + q[1] + '.webp">'; sc.appendChild(e); els.push([e, o, j]);
    });
    function place() {      // plan and stack use the boxes of the layout; "generate" uses a grid over the full width
        var w = box.clientWidth, h = box.clientHeight, s = sc.clientWidth, narrow = w < 620, nc = narrow ? 4 : 6, nr = 12 / nc, gap = narrow ? 8 : 16, c = Math.min((w - gap * (nc - 1)) / nc, (h - gap * (nr - 1)) / nr), x0 = (w - nc * c - (nc - 1) * gap) / 2 - (w - s) / 2, y0 = (h - nr * c - (nr - 1) * gap) / 2 - (h - s) / 2;
        els.forEach(function (q) {
            var e = q[0].style, o = q[1], g = step === 1 || step === 2, k = s / 1024;
            if (g) { e.left = x0 + (q[2] % nc) * (c + gap) + 'px'; e.top = y0 + Math.floor(q[2] / nc) * (c + gap) + 'px'; e.width = e.height = c + 'px'; }
            else { e.left = o.x * k + 'px'; e.top = o.y * k + 'px'; e.width = o.w * k + 'px'; e.height = o.h * k + 'px'; }
        });
    }
    var LEN = [2600, 1900, 1900, 3600, 3400], TAB = [0, 1, 1, 2, 2];
    function go(i) { step = i; box.className = 'b-stage s' + i; tabs.forEach(function (b, j) { b.setAttribute('aria-pressed', TAB[i] === j); }); place(); clearTimeout(tm); tm = setTimeout(function () { if (auto) go((i + 1) % 5); else if (i === 1) go(2); }, LEN[i]); }
    tabs.forEach(function (b, j) { b.onclick = function () { auto = false; go([0, 1, 3][j]); }; });
    box.addEventListener('pointermove', function (e) { if (step !== 3) return; var r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; sc.style.setProperty('--ry', (-34 - x * 46) + 'deg'); sc.style.setProperty('--rx', (6 - y * 22) + 'deg'); });
    box.addEventListener('pointerdown', function () { if (step >= 3) { auto = false; clearTimeout(tm); if (step === 4) go(3); } });
    addEventListener('resize', place); if (window.ResizeObserver) new ResizeObserver(place).observe(box);
    go(STILL ? 4 : 0); clearTimeout(tm); onView(root, function () { if (auto) go(step); }, function () { clearTimeout(tm); }, .3);
    window.BUILD = { go: function (i) { auto = false; go(i); clearTimeout(tm); } };
})();

/* ------------------------------------------------------------------ crossfading picture used by the two controls */
function fader(box) { var a = $$('img', box), n = 0, cur = ''; return function (k, alt) { if (k === cur) return; cur = k; var i = img(k), f = function () { if (cur !== k) return; n = 1 - n; a[n].src = i.src; if (alt) a[n].alt = alt; a[n].classList.add('on'); a[1 - n].classList.remove('on'); }; ok(i) ? f() : (i.onload = f); }; }

/* ------------------------------------------------------------------ 4. strength */
(function () {
    var root = $('#strength-ui'); if (!root) return; var show = fader($('.fade', root)), r = $$('input', root), v = $('.verdict', root), touched = false, tm = 0, q = 0;
    var demo = [[2, 2], [1, 2], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [3, 2], [2, 2]];
    function set() { var a = +r[0].value, b = +r[1].value, g = D.grid[a][b]; r[0].style.setProperty('--v', a / 4); r[1].style.setProperty('--v', b / 4); show('grid/' + a + b, g[1]); v.className = 'verdict ' + (g[0] ? 'yes' : 'no'); v.textContent = g[1]; root.classList.toggle('mid', a === 2 && b === 2); }
    r.forEach(function (e) { e.addEventListener('input', function () { touched = true; clearInterval(tm); set(); }); });
    set(); onView(root, function () { for (var a = 0; a < 5; a++) for (var b = 0; b < 5; b++) img('grid/' + a + b); if (!touched && !STILL && q < demo.length) { clearInterval(tm); tm = setInterval(function () { if (q >= demo.length) { clearInterval(tm); return; } r[0].value = demo[q][0]; r[1].value = demo[q][1]; q++; set(); }, 850); } }, function () { clearInterval(tm); }, .35);
})();

/* ------------------------------------------------------------------ 5. edit: drag the chicken */
(function () {
    var root = $('#edit-ui'); if (!root) return; var show = fader($('.fade', root)), sq = $('.sq', root), ch = $('.chick', root), r = $('input', root), X = D.drag, o = D.chicken[0], drag = 0, touched = false, raf = 0, t0 = 0;
    function set(x) { x = Math.max(X[0], Math.min(X[3], x)); r.value = x; ch.style.left = (o.x + x) / 10.24 + '%'; var b = 0; X.forEach(function (q, i) { if (Math.abs(q - x) < Math.abs(X[b] - x)) b = i; }); show('drag/' + b, 'the chicken stays behind the clock'); return X[b]; }
    function touch() { touched = true; root.classList.add('touched'); cancelAnimationFrame(raf); raf = 0; }
    sq.addEventListener('pointerdown', function (e) { touch(); drag = { x: e.clientX, v: +r.value }; try { sq.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
    sq.addEventListener('pointermove', function (e) { if (drag) set(drag.v + (e.clientX - drag.x) / sq.clientWidth * 1024); });
    ['pointerup', 'pointercancel'].forEach(function (n) { sq.addEventListener(n, function () { if (drag) { drag = 0; } }); });
    r.addEventListener('input', function () { touch(); set(+r.value); });
    function wig(now) { var t = ((now - t0) / 1000) % 6.4, s = t < .6 ? 0 : t < 3.2 ? ease((t - .6) / 2.6) : t < 3.9 ? 1 : t < 5.9 ? 1 - ease((t - 3.9) / 2) : 0; set(lerp(X[0], X[3], s)); raf = requestAnimationFrame(wig); }
    set(X[0]); onView(root, function () { X.forEach(function (_, i) { img('drag/' + i); }); if (!touched && !STILL && !raf) { t0 = performance.now(); raf = requestAnimationFrame(wig); } }, function () { cancelAnimationFrame(raf); raf = 0; }, .35);
})();

/* ------------------------------------------------------------------ 6. prior -> image gallery */
(function () {
    var g = $('#gallery'); if (!g) return;
    D.gal.forEach(function (q, i) {
        var f = document.createElement('figure'); f.innerHTML = '<div class="ba"><img loading="lazy" alt="image: ' + q[2] + '" src="' + W + 'gal/' + q[1] + '.webp"><img class="p" loading="lazy" alt="prior: ' + q[2] + '" src="' + W + 'gal/' + q[0] + '.webp"><b></b><input type="range" min="0" max="100" value="0" aria-label="Compare prior and image: ' + q[2] + '"></div><figcaption>' + q[2] + '</figcaption>'; g.appendChild(f);
        var b = $('.ba', f), r = $('input', f), drag = false, raf = 0, done = false; b.style.setProperty('--p', '100%');
        function set(v) { v = Math.max(0, Math.min(100, v)); b.style.setProperty('--p', v + '%'); b.classList.toggle('edge', v <= 0); r.value = v; }
        function at(e) { var c = b.getBoundingClientRect(); cancelAnimationFrame(raf); done = true; set((e.clientX - c.left) / c.width * 100); }
        b.addEventListener('pointerdown', function (e) { drag = true; try { b.setPointerCapture(e.pointerId); } catch (_) {} at(e); }); b.addEventListener('pointermove', function (e) { if (drag || e.pointerType === 'mouse') at(e); });
        ['pointerup', 'pointercancel'].forEach(function (n) { b.addEventListener(n, function () { drag = false; }); }); b.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !drag) set(0); }); r.addEventListener('input', function () { set(+r.value); });
        onView(b, function () { if (done) return; done = true; if (STILL) { set(0); return; } var t0 = performance.now() + 500 + (i % 4) * 160; (function step(n) { var u = cl((n - t0) / 1100); set(100 * (1 - ease(u))); if (u < 1) raf = requestAnimationFrame(step); })(performance.now()); }, null, .45);
    });
})();

/* ------------------------------------------------------------------ 7. bars */
(function () {
    var root = $('#bars'); if (!root) return; var NC = ['#d6d9dc', '#bcc1c5', '#a3a9ae', '#858c92', '#656c73', 'var(--accent-2)'], NM = ['SD3-M', 'RPG', 'RAGD', 'CreatiLayout', 'Flow-GRPO', 'ComposeAnything'];
    [['3D relations', [49.43, 50.93, 62.42, 68.85, 48.49, 77.16], 86], ['Counting', [60.22, 56.39, 57.38, 62.15, 67.52, 68.21], 86], ['2D relations', [31.32, 40.26, 42.56, 47.36, 54.47, 48.24], 86], ['Image quality', [6.89, null, null, 4.22, 5.99, 7.06], 7.9]].forEach(function (g) {
        var best = Math.max.apply(0, g[1].filter(Boolean)), h = '';
        g[1].forEach(function (v, i) { h += '<div class="bar' + (i === 5 ? ' us' : '') + (v === best ? ' best' : '') + '" title="' + NM[i] + (v === null ? ': not measured' : ': ' + v) + '" style="--h:' + (v ? v / g[2] * 100 : 0) + '%;--c:' + NC[i] + ';--d:' + i * .07 + 's"><span>' + (v === null ? '&ndash;' : (Math.round(v * 10 + 1e-6) / 10).toFixed(1)) + '</span><i></i></div>'; });
        var d = document.createElement('div'); d.className = 'grp'; d.innerHTML = '<div class="cols" role="img" aria-label="' + g[0] + ': ' + g[1].map(function (v, i) { return NM[i] + ' ' + (v === null ? 'not measured' : v); }).join(', ') + '">' + h + '</div><b>' + g[0] + '</b>'; root.appendChild(d);
    });
    onView(root, function () { root.classList.add('in'); }, null, .3);
})();
})();
