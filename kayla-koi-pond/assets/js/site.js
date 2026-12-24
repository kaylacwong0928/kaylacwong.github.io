/* Menu button, media slots and social links. You do not need to edit this file. */
(function () {
  'use strict';

  /* ---------- mobile menu ---------- */
  var button = document.querySelector('.menu-button'), menu = document.getElementById('menu');
  if (button && menu) {
    var set = function (open) { menu.classList.toggle('is-open', open); button.setAttribute('aria-expanded', open); button.textContent = open ? 'Close' : 'Menu'; };
    button.addEventListener('click', function () { set(!menu.classList.contains('is-open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { set(false); button.focus(); } });
    document.addEventListener('click', function (e) { if (!e.target.closest('.bar')) set(false); });
    menu.addEventListener('focusout', function (e) { if (e.relatedTarget && !e.relatedTarget.closest('.bar')) set(false); });
  }

  function clean(url) {                       // only normal web links and files inside this site
    url = (url || '').trim();
    return /^(https?:\/\/|[\w.][^:]*$)/i.test(url) ? url : '';
  }
  function make(tag, props) { var e = document.createElement(tag); for (var k in props) e[k] = props[k]; return e; }
  function site(url) {
    var h; try { h = new URL(url, location.href).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
    return /tiktok/.test(h) ? 'TikTok' : /instagram/.test(h) ? 'Instagram' : /twitch/.test(h) ? 'Twitch' : /youtu/.test(h) ? 'YouTube' : '';
  }

  /* ---------- picture and video slots ---------- */
  [].forEach.call(document.querySelectorAll('.slot'), function (slot) {
    var image = clean(slot.getAttribute('data-image')), video = clean(slot.getAttribute('data-video')), alt = slot.getAttribute('data-alt') || '';
    if (!image && !video) return;
    var frame = slot.querySelector('.frame'), cap = slot.querySelector('figcaption');
    frame.textContent = ''; slot.classList.remove('is-empty');
    var title = alt || (cap && cap.textContent.trim()) || 'Video';
    var yt = video.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);

    if (yt && location.protocol !== 'file:') {
      var f = make('iframe', { src: 'https://www.youtube-nocookie.com/embed/' + yt[1], title: title, loading: 'lazy', allowFullscreen: true });
      f.referrerPolicy = 'strict-origin-when-cross-origin'; frame.appendChild(f);
    } else if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(video)) {
      var v = make('video', { controls: true, playsInline: true, preload: 'metadata', src: video });
      v.setAttribute('aria-label', title); if (image) v.poster = image; frame.appendChild(v);
    } else {
      if (image) frame.appendChild(make('img', { src: image, alt: alt, loading: 'lazy', decoding: 'async' }));
      if (video) {
        var a = make('a', { href: video, target: '_blank', rel: 'noopener' }), n = site(video);
        a.setAttribute('aria-label', 'Watch' + (n ? ' on ' + n : '') + ': ' + title + ' (opens in a new tab)');
        a.appendChild(make('span', { className: 'watch', textContent: n ? 'Watch on ' + n : 'Watch video' })); frame.appendChild(a);
      }
    }
  });

  /* ---------- social links ---------- */
  [].forEach.call(document.querySelectorAll('[data-social]'), function (li) {
    var url = clean(li.getAttribute('data-link')), name = li.getAttribute('data-social');
    if (!/^https?:/i.test(url)) return;
    var a = make('a', { href: url, target: '_blank', rel: 'noopener me' });
    a.appendChild(make('b', { textContent: name }));
    a.appendChild(make('span', { textContent: li.getAttribute('data-handle') || 'Open profile' }));
    li.textContent = ''; li.appendChild(a);
  });
})();
