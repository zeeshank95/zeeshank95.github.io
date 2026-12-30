/* light / dark switch: light on the first visit, then the visitor's last choice */
(function () {
'use strict';
const b = document.querySelector('.mode'), r = document.documentElement, meta = document.querySelector('meta[name=theme-color]');
const show = () => { const d = r.dataset.theme === 'dark'; b.setAttribute('aria-checked', d); meta.content = getComputedStyle(r).getPropertyValue('--base').trim(); };
b.addEventListener('click', () => { if (r.dataset.theme === 'dark') delete r.dataset.theme; else r.dataset.theme = 'dark'; show(); try { localStorage.setItem('fm-theme', r.dataset.theme || 'light'); } catch (e) {} });
show();
})();
