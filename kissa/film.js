// Scroll-scrubbed film. One continuous run of frames, spaced so the picture moves at an even pace from first to last.
// film.json gives each frame's place in the story, s: 0 powder, 1 water, 2 whisk, 3 pour, 4 finished drink.
{
const KEYS = ['Sift', 'Bloom', 'Whisk', 'Pour', 'Sip'];
const GLIDE = .30;     // seconds the film takes to settle behind the scroll. Higher is softer, lower is tighter
const TOP = 260;       // fastest it will ever play, in frames a second
const KEEP = 56;       // decoded frames held in memory

const $ = id => document.getElementById(id);
const canvas = $('c'), ctx = canvas.getContext('2d', { alpha: false });
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- frame store: compressed frames stay in memory, only those near the playhead are decoded
let film, set, total = 0, starts = [], clips = [], cache = new Map(), wanted = [], loadId = 0;
const pickSet = () => innerWidth / innerHeight < .95 ? 'phone' : 'desktop';

async function loadClip(name, i, id, onBytes) {
  const res = await fetch(`film/${name}-${i + 1}.json`);
  if (!res.ok) throw new Error(`clip ${i + 1}: ${res.status}`);
  const reader = res.body.getReader(), parts = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); onBytes?.(value.length);
  }
  const frames = JSON.parse(await new Blob(parts).text());
  if (id !== loadId) return;
  clips[i] = frames.map(b64 => {
    const bin = atob(b64), a = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k);
    return new Blob([a], { type: 'image/webp' });
  });
  draw();
}

async function loadSet(name) {
  const id = ++loadId;
  set = name; clips = []; starts = []; total = 0; for (const n of film.sets[name].frames) { starts.push(total); total += n; } cache.forEach(e => e.bmp?.close()); cache.clear();
  const size = film.sets[name].bytes[0]; let got = 0;
  await loadClip(name, 0, id, n => { got += n; $('bar').style.transform = `scaleX(${clamp(got / size, 0, 1)})`; });
  await decode(0);
  // the rest of the film arrives behind the first clip
  (async () => { for (let i = 1; i < film.sets[name].frames.length && id === loadId; i++) await loadClip(name, i, id).catch(() => loadClip(name, i, id)).catch(console.error); })();
}

const blobAt = f => { let i = starts.length - 1; while (i > 0 && f < starts[i]) i--; return clips[i]?.[f - starts[i]]; };
function decode(f) {
  if (f < 0 || f >= total) return;
  const hit = cache.get(f); if (hit) { cache.delete(f); cache.set(f, hit); return hit.ready; }
  const blob = blobAt(f); if (!blob) return;
  const e = { f, bmp: null }, id = loadId;
  e.ready = createImageBitmap(blob).then(b => {
    if (id !== loadId || cache.get(f) !== e) return b.close();
    e.bmp = b; if (wanted.includes(f)) draw();
  }).catch(() => cache.delete(f));
  cache.set(f, e);
  while (cache.size > KEEP) { const [k, old] = cache.entries().next().value; old.bmp?.close(); cache.delete(k); }
  return e.ready;
}

function nearest(f) {
  const e = cache.get(f); if (e?.bmp) return e;
  let best = null, d = 1e9;
  for (const c of cache.values()) if (c.bmp) { const q = Math.abs(c.f - f); if (q < d) { d = q; best = c; } }
  return best;
}

// ---------- drawing
const state = { pos: 0, vel: 0, goal: 0, a: 0, b: 0, mix: 0 };
const story = f => { const t = film.times, i = clamp(Math.floor(f), 0, t.length - 1), j = Math.min(i + 1, t.length - 1); return t[i] + (t[j] - t[i]) * (f - i); };
const frameOf = s => { const t = film.times; let i = t.findIndex(v => v >= s - 1e-6); return i < 0 ? t.length - 1 : i; };

// where the subject sits across the frame; narrow screens crop around it
function subject(s) {
  const p = film.path;
  for (let k = 1; k < p.length; k++) if (s <= p[k][0]) return p[k-1][1] + (p[k][1] - p[k-1][1]) * (s - p[k-1][0]) / (p[k][0] - p[k-1][0]);
  return p[p.length - 1][1];
}

function paint(entry, s, alpha) {
  if (!entry) return;
  const W = canvas.width, H = canvas.height, fx = subject(s);
  // cover fit of the full 16:9 frame, with the focus point held as near the centre as the edges allow
  const tall = W / H <= 1, V = tall ? H * .72 : H;   // on phones the paper covers the lower part, so the film only fills the top
  const wide = W / H >= 16 / 9, w = wide ? W : V * 16 / 9, h = wide ? W * 9 / 16 : V;
  const x = clamp(W / 2 - fx * w, W - w, 0), y = tall ? 0 : (H - h) / 2;
  const m = film.sets[set], es = film.times[entry.f];
  let cx = 0;                                       // phone frames are a window cut out of the full frame
  if (m.span < 1) cx = clamp(subject(es) - m.span / 2, 0, 1 - m.span);
  ctx.globalAlpha = alpha;
  ctx.drawImage(entry.bmp, x + cx * w, y, m.span * w, h);
  ctx.globalAlpha = 1;
}

let queued = false;
function draw() { if (!queued) { queued = true; requestAnimationFrame(render); } }
function compose() {
  if (!film || !clips[0]) return;
  if (reduced.matches) {
    const a = frameOf(state.a), b = frameOf(state.b); wanted = [a, b]; decode(a); decode(b);
    paint(nearest(a), state.a, 1); if (state.mix > 0) paint(nearest(b), state.b, state.mix);
    return;
  }
  const f = Math.floor(state.pos + 1e-4), part = state.pos - f, dir = state.vel < 0 ? -1 : 1, s = story(state.pos);
  const step = Math.abs(state.vel) > 110 ? 2 : 1;    // on a hard flick, only fetch every other frame
  wanted = [f, f + 1]; decode(f - 2 * dir); decode(f - dir);
  for (let k = 16; k >= 2; k--) decode((step > 1 ? f & ~1 : f) + k * step * dir);
  decode(f + 1); decode(f);
  paint(nearest(f), s, 1);
  if (part > .02) { const e = cache.get(f + 1); if (e?.bmp) paint(e, s, part); }   // neighbours are close enough to melt into each other
}

function render() { queued = false; compose(); window.Pearl?.film(); }

// ---------- motion: the film follows the scroll like something with weight, never jumping or stopping dead
let running = false, was = 0, still = 0;
function step(now) {
  const dt = clamp((now - was) / 1000, .001, .1); was = now; still += dt;
  const goal = still > .12 ? Math.round(state.goal) : state.goal;                  // come to rest on a whole, sharp frame
  const w = 2 / GLIDE, x = w * dt, k = 1 / (1 + x + .48 * x * x + .235 * x * x * x), lim = TOP * GLIDE;
  const d = clamp(state.pos - goal, -lim, lim), to = state.pos - d, q = (state.vel + w * d) * dt;
  state.vel = (state.vel - w * q) * k; state.pos = clamp(to + (d + q) * k, 0, total - 1);
  if (Math.abs(state.pos - goal) < .004 && Math.abs(state.vel) < .05 && still > .12) { state.pos = goal; state.vel = 0; running = false; }
  setRail(story(state.pos)); render();
  if (running) requestAnimationFrame(step);
}
function follow(p) {
  if (!total) return;
  state.goal = p * (total - 1); still = 0; if (!running) { running = true; was = performance.now() - 16; requestAnimationFrame(step); }
}

function resize() {
  const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2, Math.max(1, 1600 / r.width)); if (!r.width) return;   // another page is showing
  const w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h; ctx.fillStyle = '#F2EFE7'; ctx.fillRect(0, 0, w, h); ctx.imageSmoothingQuality = 'high'; }
  if (film && pickSet() !== set) loadSet(pickSet()).then(draw).catch(fail);
  draw();
}

// ---------- step notes: a small ink sketch and one instruction for each stage
const NOTES = [
  ['Sift', '4.5g of Yame matcha, into the chawan.', '<ellipse class="tint" cx="34" cy="70" rx="24" ry="9" fill="#A6AF96"/><path pathLength="1" d="M8 58c10-9 24-13 38-9 22-14 34-26 46-42"/><path pathLength="1" d="M8 58c6 8 26 8 40-5 20-12 34-26 46-44"/><path pathLength="1" d="M20 70v4M30 72v7M40 68v5M26 82v3M36 80v6"/>'],
  ['Bloom', '40ml of water, heated to 176°F.', '<ellipse class="tint" cx="50" cy="60" rx="33" ry="9" fill="#AABCCF"/><path pathLength="1" d="M12 56c0 22 16 34 38 34s38-12 38-34c-16 10-60 10-76 0"/><path pathLength="1" d="M12 56c8-12 68-12 76 0"/><path pathLength="1" d="M54 4c-3 18 3 32-1 50"/><path pathLength="1" d="M30 40c-7-8 6-13-1-22M74 38c-6-7 5-12-1-20"/>'],
  ['Whisk', 'With a bamboo chasen, until smooth and silky.', '<ellipse class="tint" cx="50" cy="74" rx="27" ry="13" fill="#E5C4CA"/><path pathLength="1" d="M40 6h20v28H40zM39 34c-18 16-22 34-16 50 14 9 40 9 54 0 6-16 2-34-16-50"/><path pathLength="1" d="M40 36h20M34 42c-6 14-8 28-4 46M42 38c-4 16-4 34-2 52M50 38v53M58 38c4 16 4 34 2 52M66 42c6 14 8 28 4 46"/><path pathLength="1" d="M46 9v22M53 9v22"/>'],
  ['Pour', 'Over ice and 115ml of milk.', '<ellipse class="tint" cx="46" cy="76" rx="22" ry="12" fill="#A6AF96"/><path pathLength="1" d="M24 42l5 50h34l5-50"/><path pathLength="1" d="M96 6c-4 20-20 30-42 20L70 2"/><path pathLength="1" d="M55 26c-9 6-6 22-9 34"/><path pathLength="1" d="M31 60l12-5 5 11-12 5zM51 68l11-3 2 12-11 2zM26 52c14 4 28 4 41 0"/>'],
  ['Sip', 'Stir well before drinking.', '<ellipse class="tint" cx="50" cy="54" rx="22" ry="24" fill="#E5C4CA"/><path pathLength="1" d="M26 10l6 82h36l6-82c-14-5-34-5-48 0c12 5 36 5 48 0"/><path pathLength="1" d="M28 28c14 5 30 5 44 0"/><path pathLength="1" d="M62 2L46 80M34 40c10 6 22 6 32 0M36 60c10 5 18 5 28 0"/><path pathLength="1" d="M88 30c0 6 4 9 9 10-5 1-9 4-9 10-1-6-4-9-9-10 5-1 8-4 9-10"/>'],
];
$('note').innerHTML = NOTES.map(([h, p, svg]) => `<svg class="ink" viewBox="0 0 100 100" aria-hidden="true">${svg}</svg><div><b>${h}</b>${p}</div>`).join('');
const stage = s => s < .42 ? 0 : s < 1.26 ? 1 : s < 2.12 ? 2 : s < 3.56 ? 3 : 4;   // each caption arrives as its action begins
let noteAt = -1;
function setNote(s) {
  const k = stage(s); if (k === noteAt) return; noteAt = k;
  [...$('note').children].forEach((el, i) => { const on = i >> 1 === k; el.classList.toggle('on', on); if (i & 1) el.setAttribute('aria-hidden', !on); });
}

// ---------- progress rail
const rail = $('rail'), ticks = KEYS.map((k, i) => {
  const b = document.createElement('button'), l = document.createElement('span');
  b.type = 'button'; l.textContent = k; b.append(l); b.style.top = i * 25 + '%';
  b.onclick = () => goTo(i); rail.append(b); return b;
});
function setRail(s) {
  setNote(s); window.Pearl?.scroll(s);
  $('fill').style.transform = `scaleY(${s / 4})`;
  ticks.forEach((b, i) => { b.classList.toggle('on', s >= i - .02); b.toggleAttribute('aria-current', stage(s) === i); });
}
function goTo(i) {
  const el = $('film'), y = el.offsetTop + (el.offsetHeight - innerHeight) * frameOf(i) / (total - 1);
  scrollTo({ top: y, behavior: reduced.matches ? 'auto' : 'smooth' });
}

// ---------- scroll
function wire() {
  const mm = gsap.matchMedia(), trigger = { trigger: '#film', start: 'top top', end: 'bottom bottom' };
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    ScrollTrigger.create({ ...trigger, onUpdate: st => follow(st.progress), onRefresh: st => follow(st.progress) });
  });
  // the title clears before it can reach the fixed wordmark
  gsap.fromTo('#title', { autoAlpha: 1 }, { autoAlpha: 0, ease: 'none', scrollTrigger: { trigger: '#film', start: 'bottom 98%', end: 'bottom 72%', scrub: true } });
  mm.add('(prefers-reduced-motion: reduce)', () => {
    ScrollTrigger.create({ ...trigger, onUpdate(st) {
      const k = Math.round(story(st.progress * (total - 1))); if (k === state.b) return;
      state.a = state.b; state.b = k; state.mix = 0; setRail(k);
      gsap.to(state, { mix: 1, duration: .6, ease: 'none', overwrite: true, onUpdate: draw });
    } });
  });
}
function fail(e) { console.error(e); $('loadmsg').textContent = 'The film did not load. Reload the page to try again.'; }

gsap.registerPlugin(ScrollTrigger);

// ---------- quiet movement on the other pages
{
  const show = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); show.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.reveal,.draw').forEach(e => show.observe(e));
  if (!reduced.matches) document.querySelectorAll('[data-drift]').forEach(e => gsap.fromTo(e, { y: -e.dataset.drift }, { y: +e.dataset.drift, ease: 'none', scrollTrigger: { trigger: e, start: 'top bottom', end: 'bottom top', scrub: 1.6 } }));
}

let begun = false;
async function begin() {                                    // the film loads the first time the home page is opened
  begun = true; resize(); new ResizeObserver(resize).observe(canvas); setRail(0);
  try {
    film = await (await fetch('film/film.json')).json();
    await loadSet(pickSet());
    wire(); ScrollTrigger.refresh(); draw(); $('loader').classList.add('done');
  } catch (e) { fail(e); }
}
Pages.on(p => { if (p === 'home') { if (!begun) begin(); else { resize(); draw(); } } });
Pages.start();
}
