// Pages. Each one has its own address; moving between them fades through a pearl veil without reloading.
window.Pages = (() => {
const TITLES = { home: 'Kissa Matcha', ritual: 'Ritual, Kissa Matcha', 'our-story': 'Our Story, Kissa Matcha', menu: 'Menu, Kissa Matcha', order: 'Order, Kissa Matcha', receipt: 'Your order, Kissa Matcha' };
const root = new URL('.', document.baseURI), framed = true;   // this copy lives in a subfolder, so pages use #names: they open and refresh without extra files
const still = matchMedia('(prefers-reduced-motion: reduce)'), veil = document.getElementById('veil'), subs = [];
let now = null, busy = 0;
const read = () => { const p = framed ? location.hash.slice(1) : location.pathname.slice(root.pathname.length).replace(/index\.html$/, '').replace(/\/$/, ''); return TITLES[p] ? p : 'home'; };
const href = (p, frag = '') => framed ? '#' + (p === 'home' ? '' : p) : root.pathname + (p === 'home' ? '' : p + '/') + frag;
const wait = ms => new Promise(r => setTimeout(r, ms));

function swap(p, y) {
  now = p; document.body.dataset.page = p; document.title = TITLES[p];
  document.querySelectorAll('[data-go]').forEach(a => a.dataset.go === p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  window.ScrollTrigger?.refresh(); scrollTo(0, y); subs.forEach(f => f(p)); head();
}
async function show(p, y = 0, focus = true) {
  const me = ++busy;
  if (now === p) { subs.forEach(f => f(p)); scrollTo({ top: y, behavior: still.matches ? 'auto' : 'smooth' }); return; }
  if (!still.matches) { veil.classList.add('on'); await wait(720); if (me !== busy) return; }
  swap(p, y); if (focus) document.querySelector(`[data-view="${p}"]`).focus({ preventScroll: true });
  if (!still.matches) { await wait(90); if (me === busy) veil.classList.remove('on'); }
}
function go(p, frag = '') {
  history.replaceState({ y: scrollY }, ''); history.pushState({ y: 0 }, '', href(p, frag)); return show(p);
}
const head = () => document.getElementById('bar-top').classList.toggle('on', scrollY > (now === 'home' ? document.getElementById('film').offsetHeight - 120 : 24));
addEventListener('scroll', head, { passive: true });
history.scrollRestoration = 'manual';
let timer; addEventListener('scroll', () => { clearTimeout(timer); timer = setTimeout(() => { if (!veil.classList.contains('on')) history.replaceState({ y: scrollY }, ''); }, 160); }, { passive: true });
addEventListener('popstate', e => show(read(), e.state?.y || 0));
if (framed) addEventListener('hashchange', () => { if (read() !== now && !veil.classList.contains('on')) show(read()); });
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-go]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault(); if (a.dataset.go === now) scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' }); else go(a.dataset.go);
});
return { go, start() { document.querySelectorAll('[data-go]').forEach(a => a.setAttribute('href', href(a.dataset.go))); swap(read(), history.state?.y || 0); }, on(f) { subs.push(f); }, get page() { return now; } };
})();
