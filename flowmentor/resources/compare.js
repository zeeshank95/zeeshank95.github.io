/* Before / after: one divider per image. Left of it the image before training, right of it the image after. It follows the mouse; on a touch screen it is dragged; arrow keys work too. */
(function () {
'use strict';
const root = document.getElementById('hero'); if (!root) return;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, figs = [];
root.querySelectorAll('figure').forEach(f => {
    const p = f.querySelector('.hr-p'), name = f.querySelector('figcaption').textContent, r = document.createElement('input');
    const chip = (c, t) => { const s = document.createElement('span'); s.className = 'hr-c ' + c; s.textContent = t; p.appendChild(s); };
    chip('a', 'Before'); chip('z', 'After');
    const h = document.createElement('i'); h.className = 'hr-h'; h.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg>'; p.appendChild(h);
    r.type = 'range'; r.min = 0; r.max = 100; r.step = 1; r.setAttribute('aria-label', 'Before and after FlowMentor: ' + name); p.appendChild(r);
    const q = { touched: false, set(v) { v = Math.max(0, Math.min(100, v)); p.style.setProperty('--x', v + '%'); r.value = v; } };
    const at = e => { const b = p.getBoundingClientRect(); q.set((e.clientX - b.left) / b.width * 100); };
    p.addEventListener('pointerdown', e => { if (e.button) return; q.touched = true; p.setPointerCapture(e.pointerId); p.classList.add('drag'); at(e); });
    p.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || p.classList.contains('drag')) { q.touched = true; at(e); } });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => p.addEventListener(n, () => p.classList.remove('drag')));
    p.addEventListener('dragstart', e => e.preventDefault());
    r.addEventListener('input', () => { q.touched = true; q.set(+r.value); });
    q.set(50); figs.push(q);
});
/* opening sweep: every divider runs left, right and back to the middle, so it is clear that it can be moved */
const KEY = [[0, 50], [420, 6], [1120, 94], [1560, 50]], LATE = 90, ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
const where = t => { for (let i = 1; i < KEY.length; i++) if (t < KEY[i][0]) { const [a, x] = KEY[i - 1], [b, y] = KEY[i]; return x + (y - x) * ease((t - a) / (b - a)); } return 50; };
function sweep() {
    const t0 = performance.now(), end = KEY[KEY.length - 1][0] + LATE * figs.length;
    (function step(now) { const t = Math.max(0, now - t0); figs.forEach((q, i) => { if (!q.touched && t >= i * LATE) q.set(where(t - i * LATE)); }); if (t < end) requestAnimationFrame(step); })(t0);
}
window.compareSet = v => figs.forEach(q => { q.touched = true; q.set(v); }); window.compareSweep = sweep;
if (!still) { const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); setTimeout(sweep, 250); } }, { threshold: .6 }); io.observe(root.querySelector('.hr-t')); }
})();
