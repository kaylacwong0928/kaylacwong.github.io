// Menu page, order form, receipt and the private order page. Nothing here decides a price, a total or whether an order went through: the Google Sheet does.
{
const $ = id => document.getElementById(id), K = window.KISSA, live = K.ordering.live && /^https?:\/\//.test(K.ordering.endpoint);
const money = n => '$' + Number(n).toFixed(2), opened = Date.now();
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const store = (box, k, v) => { try { if (v === undefined) return JSON.parse(box().getItem(k)); v === null ? box().removeItem(k) : box().setItem(k, JSON.stringify(v)); } catch { return null; } };
const tab = () => sessionStorage, kept = () => localStorage, FIELDS = ['name', 'instagram', 'time', 'notes'];
let menu = K.menu.map(d => ({ ...d, available: true, left: null })), most = 12, cart = {}, open = false, loaded = false, sending = false, orderKey = null;

{ const s = store(tab, 'kissa-order') || {}; cart = s.cart || {}; orderKey = s.key || null; FIELDS.forEach(f => $(f).value = s[f] || ''); }
const save = () => store(tab, 'kissa-order', { cart, key: orderKey, ...Object.fromEntries(FIELDS.map(f => [f, $(f).value])) });
const lines = () => menu.filter(d => d.available && cart[d.id] > 0).map(d => ({ ...d, qty: cart[d.id] }));
const cap = d => Math.min(most, d.left ?? most);
function setQty(d, n) { n = Math.max(0, Math.min(cap(d), n)); if (n) cart[d.id] = n; else delete cart[d.id]; changed(); }
function changed() { orderKey = null; $('msg').textContent = ''; save(); summary(); }

const art = (d, alt = '') => el('img', { src: `art/${d.id}.webp`, alt, loading: 'lazy', onerror() { this.style.visibility = 'hidden'; } });
function drawMenu() {
  $('drinks').replaceChildren(...menu.map(d => {
    const cup = el('span', { className: 'cup' }, art(d, `Watercolor of the ${d.name}`)), [a, b] = d.wash || ['#b2d3bf', '#edb3bf'];
    cup.style.setProperty('--w1', a); cup.style.setProperty('--w2', b);
    const add = el('button', { type: 'button', className: 'link', textContent: d.available ? 'Add to order' : 'Sold out', disabled: !d.available });
    add.setAttribute('aria-label', d.available ? `Add ${d.name} to order` : `${d.name}, sold out`);
    add.onclick = () => { setQty(d, (cart[d.id] || 0) + 1); add.textContent = `${cart[d.id]} in your order`; clearTimeout(add.t); add.t = setTimeout(() => add.textContent = 'Add to order', 2600); };
    return el('li', { className: d.available ? '' : 'gone' }, cup, el('div', {}, el('h2', { textContent: d.name }), el('p', { textContent: d.about }), el('div', { className: 'pay' }, el('span', { className: 'price', textContent: money(d.price) }), add)));
  }));
  $('tease').replaceChildren(...menu.map(d => { const cup = el('span', { className: 'cup' }, art(d)), [a, b] = d.wash || ['#b2d3bf', '#edb3bf']; cup.style.setProperty('--w1', a); cup.style.setProperty('--w2', b); return el('li', {}, el('a', { href: 'menu/' }, cup, el('b', { textContent: d.name }))); }));
  for (const a of document.querySelectorAll('#tease a')) a.dataset.go = 'menu';
  $('pick').replaceChildren(...menu.map(d => {
    const step = (t, by, label) => { const b = el('button', { type: 'button', textContent: t, disabled: !d.available, onclick: () => setQty(d, (cart[d.id] || 0) + by) }); b.setAttribute('aria-label', `${label} ${d.name}`); return b; };
    const price = d.available ? money(d.price) + (d.left !== null && d.left <= 5 ? `, ${d.left} left` : '') : 'Sold out';
    return el('li', { className: d.available ? '' : 'off' }, art(d), el('b', { textContent: d.name }), el('span', { className: 'p', textContent: price }), el('span', { className: 'qty' }, step('\u2212', -1, 'Remove one'), el('output', { id: 'q-' + d.id }), step('+', 1, 'Add one')));
  }));
}
const rowsFor = list => list.map(l => el('li', {}, el('b', { textContent: l.name }), el('span', { textContent: money(l.price * l.qty) }), el('small', { textContent: `${l.qty} \u00d7 ${money(l.price)}` })));
function summary() {
  const l = lines(), sum = l.reduce((a, d) => a + d.price * d.qty, 0), count = l.reduce((a, d) => a + d.qty, 0);
  $('rows').replaceChildren(...(l.length ? rowsFor(l) : [el('li', { textContent: 'Nothing here yet. Add a drink to start.' })]));
  $('s-tot').textContent = money(sum); $('s-name').textContent = $('name').value.trim() || '\u2013'; $('s-time').textContent = $('time').value.trim() || '\u2013';
  for (const d of menu) { const o = $('q-' + d.id); if (o) o.textContent = cart[d.id] || 0; }
  $('count').textContent = count || ''; $('count').parentElement.setAttribute('aria-label', count ? `Order, ${count} in your order` : 'Order');
  $('to-order').hidden = !count; if (l.length) $('e-items').textContent = '';
}

const handle = () => $('instagram').value.trim().replace(/^.*instagram\.com\//i, '').replace(/^@+/, '').replace(/[/?].*$/, '');
function check() {
  const bad = [], put = (id, text, field) => { $('e-' + id).textContent = text; field?.setAttribute('aria-invalid', !!text); if (text) bad.push(field || $('pick').querySelector('button:not(:disabled)')); };
  put('items', lines().length ? '' : 'Add at least one drink.');
  put('name', $('name').value.trim() ? '' : 'Enter a name for the order.', $('name'));
  put('instagram', /^[A-Za-z0-9._]{1,30}$/.test(handle()) ? '' : 'Enter your Instagram handle.', $('instagram'));
  put('time', $('time').value.trim() ? '' : 'Enter the time you\u2019d like to pick up.', $('time'));
  bad[0]?.focus(); return !bad.length;
}
async function ask(body) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
  try {                                                     // text/plain keeps this a simple request, which Apps Script needs
    const r = await fetch(K.ordering.endpoint, body ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: stop.signal } : { signal: stop.signal });
    return await r.json();
  } finally { clearTimeout(timer); }
}
$('order-form').addEventListener('submit', async e => {
  e.preventDefault(); if (sending || !check()) return;
  if (!live) { $('msg').textContent = 'Online ordering isn\u2019t open yet, so this order was not sent.'; return; }
  if (!loaded || !open) { $('msg').textContent = 'Online ordering is closed right now, so this order was not sent.'; return; }
  sending = true; $('go').disabled = true; $('go').textContent = 'Sending your order'; $('msg').textContent = '';
  orderKey ||= Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join(''); save();   // the same order sent twice is saved once
  try {
    const r = await ask({ key: orderKey, name: $('name').value.trim(), instagram: handle(), time: $('time').value.trim(), notes: $('notes').value.trim(), website: $('website').value, seconds: Math.round((Date.now() - opened) / 1000), items: lines().map(l => ({ id: l.id, qty: l.qty, price: l.price })) });
    if (r.ok && r.id && r.token) {                          // only the sheet hands out an order number
      store(kept, 'kissa-last', { id: r.id, token: r.token }); cart = {}; $('notes').value = ''; $('time').value = ''; changed(); receipt = r; await Pages.go('receipt', '#' + r.token);
    } else { $('msg').textContent = (r.error || 'The order could not be saved.') + ' It was not placed.'; if (r.refresh) load(); }
  } catch { $('msg').textContent = 'We couldn\u2019t confirm that your order went through. Check your connection, then press Place Order again. It won\u2019t be placed twice.'; }
  sending = false; $('go').disabled = false; $('go').textContent = 'Place Order';
});

async function load() {
  try {
    const r = await ask(); if (!r.ok) throw 0;
    menu = r.menu.map(d => ({ ...d, wash: K.menu.find(m => m.id === d.id)?.wash })); most = r.most; open = r.open; loaded = true;
    for (const d of menu) if (cart[d.id] > cap(d)) cart[d.id] = cap(d);
    $('when').textContent = r.note; $('lede').textContent = r.open ? 'Order ahead and pick up at the pop-up.' : 'Online ordering is closed right now.';
    drawMenu(); summary(); save();
  } catch { loaded = false; $('lede').textContent = 'We couldn\u2019t reach the order book. Refresh to try again.'; }
}
for (const a of document.querySelectorAll('[data-venmo]')) { a.textContent = '@' + K.venmo; a.href = 'https://venmo.com/u/' + encodeURIComponent(K.venmo); }
for (const id of FIELDS) $(id).addEventListener('input', () => { const e = $('e-' + id); if (e && $(id).value.trim()) { e.textContent = ''; $(id).removeAttribute('aria-invalid'); } changed(); });

// ---------- the private order page. Its address, payment details and pickup address come from the sheet, for the right link only.
let receipt = null;
const token = () => location.hash.slice(1), row = (a, b) => [el('dt', { textContent: a }), el('dd', { textContent: b })];
function copy(label, text) {
  const b = el('button', { type: 'button', className: 'link', textContent: label });
  b.onclick = async () => { try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.textContent = text; } setTimeout(() => b.textContent = label, 2400); }; return b;
}
const out = (label, href, cls = 'link') => el('a', { className: cls, href, target: '_blank', rel: 'noopener noreferrer', textContent: label });
function plain(title, text, again) { $('slate').replaceChildren(el('div', { className: 'plain' }, el('h1', { className: 'script', textContent: title }), el('p', { textContent: text }), ...(again ? [el('button', { type: 'button', className: 'link', textContent: 'Try again', onclick: openOrder })] : []))); }
async function openOrder() {
  const t = token();
  if (receipt?.token !== t || !t) receipt = null;
  if (receipt) draw(receipt);
  else if (!live || !/^[a-f0-9]{64}$/.test(t)) return plain('Your order', 'Open this page from your own order link to see your receipt. If you ordered on this device, the link is at the top of the Order page.');
  else plain('One moment', 'Finding your order.');
  try { const r = await ask({ view: t }); if (token() !== t || Pages.page !== 'receipt') return; if (r.ok) draw(receipt = r); else if (r.missing) { receipt = null; plain('Not found', 'We couldn\u2019t find that order. Check that you have the whole link.'); } else throw 0; }
  catch { if (!receipt && Pages.page === 'receipt') plain('Not loading', 'We couldn\u2019t reach the order book just now. Your order is safe.', true); }
}
function draw(r) {
  const paid = r.payment === 'Paid', off = r.status === 'Cancelled', due = r.payment === 'Awaiting Payment' && !off;
  const pay = `https://venmo.com/${encodeURIComponent(r.venmo)}?txn=pay&amount=${r.total.toFixed(2)}&note=${encodeURIComponent(`${r.name}, order ${r.id}`)}`;
  const map = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(r.address);
  const mark = el('div', { className: 'chop' + (paid ? ' paid' : '') }, el('small', { textContent: 'order' }), el('b', { textContent: r.id }), el('small', { textContent: off ? 'cancelled' : paid ? 'paid' : 'received' }));
  const state = off ? ['This order was cancelled.', 'Message us on Instagram if that\u2019s a surprise.'] : paid ? ['Your order is secured.', 'We\u2019ve verified your payment.' + ({ Preparing: ' We\u2019re making your drinks now.', Ready: ' Your drinks are ready.', Completed: ' Enjoy!' }[r.status] || '')] : r.payment === 'Refunded' ? ['This order was refunded.', ''] : ['We\u2019ve received your order.', 'It\u2019s secured once we verify your payment.'];
  const slip = el('aside', { className: 'receipt tick' }, el('div', {},
    el('img', { src: 'art/kissa-logo.png', width: 1400, height: 402, alt: 'kissa.' }), mark, el('h2', { textContent: 'Your order' }), el('ul', { className: 'rows' }, ...rowsFor(r.items)),
    el('dl', { className: 'tot' }, ...row('Total', money(r.total))), el('dl', {}, ...row('Name', r.name), ...row('Instagram', r.instagram), ...row('Pickup time', r.time), ...(r.notes ? row('Notes', r.notes) : []), ...row('Payment', r.payment))));
  const side = el('div', { className: 'after' }, el('p', { className: 'state' }, el('b', { textContent: state[0] }), state[1]));
  if (due) side.append(el('section', {}, el('h2', { textContent: 'Payment' }), el('p', { textContent: 'Pay right away to secure your order. Send your total through Venmo.' }),
    el('p', { className: 'big' }, out('@' + r.venmo, pay, ''), el('span', { textContent: money(r.total) })),
    out('Pay with Venmo', pay, 'go'), copy('Copy Venmo username', '@' + r.venmo),
    el('p', { textContent: `Please include your name and order number in the payment description: ${r.name}, ${r.id}.` }), ...(r.tag ? [el('p', { textContent: 'In Venmo, please mark the payment as a purchase.' })] : []), ...(r.due ? [el('p', {}, el('b', { textContent: `Please pay by ${r.due}.` }))] : []), el('p', { textContent: 'Have your payment confirmation ready to show upon arrival.' })));
  if (!off && r.payment !== 'Refunded') side.append(el('section', {}, el('h2', { textContent: 'Pickup location' }), el('address', { textContent: r.address.replace(/, (?=San Luis|United)/g, '\n') }), el('p', { textContent: r.directions }), el('p', { className: 'acts' }, out('Get directions', map), copy('Copy address', r.address))));
  side.append(el('p', { className: 'acts' }, el('button', { type: 'button', className: 'link', textContent: 'Save this receipt', onclick: () => keep(r) }), copy('Copy order link', location.href)), el('p', { textContent: 'Keep this page or a screenshot. The link is private to you.' }), el('p', { className: 'bye', textContent: 'Thank you for supporting our small business. See you soon! \u{1F375}' }));
  $('slate').replaceChildren(el('h1', { className: 'script', textContent: off ? 'Order cancelled' : 'Thank you for ordering with kissa. \u2661' }), slip, side);
}
async function keep(r) {                                    // draws the receipt as a picture to keep in the camera roll
  await Promise.all(['700 30px "Helvetica Neue"', '400 30px "Helvetica Neue"'].map(f => document.fonts.load(f))).catch(() => {});
  const c = document.createElement('canvas'), x = c.getContext('2d'), W = c.width = 1080, P = 110, body = '"Helvetica Neue",Helvetica,Arial,sans-serif'; c.height = 2400;
  let y = 0; const wrap = (t, w) => { const o = []; for (const para of String(t).split('\n')) { let l = ''; for (const k of para.split(' ')) { if (l && x.measureText(l + ' ' + k).width > w) { o.push(l); l = k; } else l = l ? l + ' ' + k : k; } o.push(l); } return o; };
  const text = (t, size, bold, gap = 1.35) => { x.font = `${bold ? 700 : 400} ${size}px ${body}`; for (const l of wrap(t, W - P * 2)) { y += size * gap; x.fillText(l, P, y); } };
  const pair = (a, b, size = 32, bold) => { x.font = `700 ${size}px ${body}`; const right = wrap(b, 520); y += size * 1.55; x.fillText(a, P, y); if (!bold) x.font = `400 ${size}px ${body}`; x.textAlign = 'right'; right.forEach((l, i) => { if (i) y += size * 1.3; x.fillText(l, W - P, y); }); x.textAlign = 'left'; };
  const rule = () => { y += 34; x.setLineDash([10, 9]); x.beginPath(); x.moveTo(P, y); x.lineTo(W - P, y); x.stroke(); x.setLineDash([]); };
  const page = () => { y = 0; const g = x.createLinearGradient(0, 0, W, c.height); [['#f7dfe3', 0], ['#f7f4ec', .3], ['#e4edf6', .62], ['#dfece1', 1]].forEach(([k, s]) => g.addColorStop(s, k)); x.fillStyle = g; x.fillRect(0, 0, W, c.height); x.fillStyle = '#fdfcf8'; x.fillRect(54, 54, W - 108, c.height - 108); x.fillStyle = x.strokeStyle = '#454638'; x.lineWidth = 2;
    const logo = document.querySelector('.tick img'); x.drawImage(logo, W / 2 - 190, 110, 380, 380 * 402 / 1400); y = 250; text('Thank you for ordering with kissa. \u2661', 40, true); rule(); pair('Order', r.id, 44, true); pair('Name', r.name); pair('Pickup time', r.time); pair('Payment', r.payment); rule();
    r.items.forEach(i => pair(`${i.qty} \u00d7 ${i.name}`, money(i.qty * i.price))); rule(); pair('Total', money(r.total), 44, true); rule();
    if (r.payment === 'Awaiting Payment') { y += 12; text('Pay right away to secure your order.', 36, true); text(`Venmo: @${r.venmo}`, 36, true); text(`Payment description: ${r.name}, ${r.id}`, 30); if (r.due) text(`Please pay by ${r.due}.`, 30, true); text('Have your payment confirmation ready to show upon arrival.', 30); rule(); }
    y += 12; text('Pickup location', 36, true); text(r.address, 30); text(r.directions, 30); y += 20; text('See you soon! \u{1F375}', 32, true); return y + 130; };
  c.height = Math.ceil(page()); page();
  c.toBlob(b => { const a = el('a', { href: URL.createObjectURL(b), download: `kissa-order-${r.id}.png` }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png');
}
Pages.on(p => {
  if (p === 'receipt') openOrder();
  if (p === 'order') { const l = store(kept, 'kissa-last'); $('last').hidden = !l; if (l) { $('last').textContent = `See your order ${l.id}`; $('last').onclick = () => Pages.go('receipt', '#' + l.token); } if (live && loaded) load(); }
});
addEventListener('hashchange', () => { if (Pages.page === 'receipt') openOrder(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && Pages.page === 'receipt' && receipt) openOrder(); });
if (!live) $('lede').textContent = 'Order ahead and pick up at the pop-up. Online ordering opens soon.';
drawMenu(); summary(); if (live) load();
}
