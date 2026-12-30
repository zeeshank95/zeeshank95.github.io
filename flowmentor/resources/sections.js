/* The loss switches and the "student beats its teacher" gallery. */
(function () {
'use strict';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, Y = '<span class="tick y" role="img" aria-label="correct"><svg viewBox="0 0 24 24"><path d="M5 13l4.5 4.5L19 7"/></svg></span>', N = '<span class="tick n" role="img" aria-label="wrong"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></span>';
const seen = (el, f, th) => new IntersectionObserver((e, o) => { if (e.some(q => q.isIntersecting)) { o.disconnect(); f(); } }, { threshold: th || .4 }).observe(el);
/* ---- judge / draw */
const root = document.getElementById('losses');
if (root) {
    const ITEMS = [[374, 'a dog right of a tie'], [373, 'a cake below a baseball bat'], [397, 'a toothbrush below a pizza'], [384, 'a carrot left of an orange'], [377, 'a tv remote left of an umbrella'], [426, 'a laptop below a sports ball']];
    const ST = { base: [76.0, 7.84, 0, 'Stable Diffusion 3.5 before training. Unusual layouts confuse it.'], judge: [89.8, 9.04, 1, 'It only learned to judge. Now it draws the right layout, too.'], draw: [84.6, 9.82, 0, 'It only learned to draw. The images look better, but the layout is often still wrong.'], both: [90.0, 10.03, 1, 'Both skills in one network: right and beautiful. This is the Mentor.'] };
    const grid = root.querySelector('.ls-grid'), sw = [...root.querySelectorAll('.ls-s')], nums = [...root.querySelectorAll('.ls-num')]; let on = { judge: false, draw: false }, timer = 0, val = [76.0, 7.84], raf = 0;
    grid.innerHTML = ITEMS.map(([i, p]) => '<figure class="ls-c"><div class="ls-p">' + Object.keys(ST).map(k => '<img data-k="' + k + '" src="resources/losses/' + i + '_' + k + '.webp" alt="" loading="lazy">').join('') + '<span class="m"></span></div><figcaption>' + p + '</figcaption></figure>').join('');
    const show = () => {
        const k = on.judge ? on.draw ? 'both' : 'judge' : on.draw ? 'draw' : 'base', s = ST[k]; sw.forEach(b => b.setAttribute('aria-pressed', on[b.dataset.k]));
        grid.querySelectorAll('img').forEach(im => { const v = im.dataset.k === k; im.classList.toggle('on', v); im.alt = v ? im.closest('figure').querySelector('figcaption').textContent : ''; }); grid.querySelectorAll('.m').forEach(m => { m.innerHTML = s[2] ? Y : N; });
        root.querySelector('.ls-say').textContent = s[3]; nums[0].querySelector('i').style.width = (s[0] - 50) * 2 + '%'; nums[1].querySelector('i').style.width = s[1] / 12 * 100 + '%';
        const from = val.slice(), t0 = performance.now(); cancelAnimationFrame(raf); const go = t => { const f = still ? 1 : Math.min((t - t0) / 600, 1), e = f * (2 - f); val = [0, 1].map(j => from[j] + (s[j] - from[j]) * e); nums[0].querySelector('b').textContent = val[0].toFixed(1); nums[1].querySelector('b').textContent = val[1].toFixed(2); if (f < 1) raf = requestAnimationFrame(go); }; go(t0);
    };
    const set = (j, d) => { on = { judge: j, draw: d }; show(); };
    sw.forEach(b => b.addEventListener('click', () => { clearInterval(timer); on[b.dataset.k] = !on[b.dataset.k]; show(); })); set(still, still);
    if (!still) seen(grid, () => { const S = [[true, false], [false, true], [true, true]]; let n = 0; timer = setInterval(() => { set(...S[n++]); if (n >= S.length) clearInterval(timer); }, 3000); });
    window.lossSet = (j, d) => { clearInterval(timer); set(j, d); };
}
/* ---- base, Mentor, policy */
const st = document.getElementById('st');
if (st) {
    /* counted by hand on every image: base, Mentor, policy */
    const ITEMS = [
        [764, 'two stone motorcycles behind six green rabbits behind a black violin', ['two stone motorcycles', 'six green rabbits', 'a black violin in front'], '000', '100', '111'],
        [614, 'five red monkeys, and five glass donuts to the left of a metal dog', ['five red monkeys', 'five glass donuts', 'a metal dog on the right'], '000', '101', '111'],
        [672, 'a checkered bicycle to the right of four brown cats, and three black clocks', ['a checkered bicycle on the right', 'four brown cats', 'three black clocks'], '010', '000', '111'],
        [510, 'five green bears under a metal bicycle, and seven guitars', ['five green bears', 'under a metal bicycle', 'seven guitars'], '000', '000', '111'],
        [606, 'a checkered bird, and seven striped trucks under five striped monkeys', ['a checkered bird', 'seven striped trucks', 'five striped monkeys'], '000', '101', '111'],
        [652, 'five raccoons under four sparkling penguins, and seven purple motorcycles', ['five raccoons', 'four sparkling penguins on top', 'seven purple motorcycles'], '000', '000', '111'],
        [543, 'two rabbits, and three guitars to the right of six plastic penguins', ['two rabbits', 'three guitars on the right', 'six plastic penguins'], '100', '101', '111'],
        [609, 'three checkered cows, and two bicycles behind four green pigs', ['three checkered cows', 'two bicycles', 'four green pigs in front'], '000', '011', '111'],
        [556, 'four cats in front of a spotted car, and seven purple chairs', ['four cats in front', 'a spotted car', 'seven purple chairs'], '010', '011', '111']];
    const COL = [['base', 'FLUX.1-dev', 21.1], ['mentor', 'Its Mentor', 44.1], ['policy', 'FlowMentor policy', 64.5]], grid = st.querySelector('.st-grid'), strip = st.querySelector('.fm-thumbs'); let cur = 0, want = 0, timer = 0;
    grid.innerHTML = COL.map(([k, n, v]) => '<figure class="st-c ' + k + '"><h4>' + n + '<span>GenEval-2 <b>' + v.toFixed(1) + '</b></span></h4><div class="st-p"><img alt=""><img alt=""></div><ul></ul></figure>').join('');
    ITEMS.forEach((it, j) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'fm-thumb'; b.title = it[1]; b.setAttribute('aria-label', it[1]); b.innerHTML = '<img src="resources/student/' + it[0] + '_thumb.webp" alt="" loading="lazy">'; b.addEventListener('click', () => { clearInterval(timer); pick(j); }); strip.appendChild(b); });
    function pick(j) {
        want = j; const it = ITEMS[j]; strip.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === j); b.setAttribute('aria-pressed', i === j); });
        return Promise.all(COL.map(([k]) => new Promise(ok => { const im = new Image(); im.onload = im.onerror = ok; im.src = 'resources/student/' + it[0] + '_' + k + '.webp'; }))).then(() => { if (want !== j) return; cur = j; st.querySelector('.sg-prompt').textContent = it[1];
        COL.forEach(([k, n], c) => { const f = grid.children[c], [a, b] = f.querySelectorAll('.st-p img'), next = a.classList.contains('on') ? b : a, old = next === a ? b : a; next.src = 'resources/student/' + it[0] + '_' + k + '.webp'; next.classList.add('on'); old.classList.remove('on'); next.alt = n + ': ' + it[1]; f.querySelector('ul').innerHTML = it[2].map((s, q) => { const y = it[3 + c][q] === '1'; return '<li class="' + (y ? 'y' : '') + '">' + (y ? Y : N) + s + '</li>'; }).join(''); });
        [1, 2].forEach(d => COL.forEach(([k]) => { new Image().src = 'resources/student/' + ITEMS[(j + d) % ITEMS.length][0] + '_' + k + '.webp'; })); });
    }
    pick(0); if (!still) seen(st, () => { timer = setInterval(() => { if (want === cur) pick((cur + 1) % ITEMS.length); }, 5000); }); window.studentPick = j => { clearInterval(timer); return pick(j); };
}
})();
