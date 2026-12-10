// shelf.js: the shelf of fore-edges (CSS), the riffle wave that runs along it, and the 3D CSS book.
// On this shelf books stand fore-edge out with their titles inked on the edge, the way the oldest libraries
// shelved them. Hover riffles one book and shows its hidden painting; search riffles the whole row.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, D = IWD.data, esc = IWD.esc, $$ = IWD.$$;
  const owned = (IWD.owned = new Set());

  // ---- One standing book, fore-edge out. Height and thickness follow the page count.
  function feHTML(b, i) {
    const c = D.cloth[b.cloth];
    const k = Math.min(1, b.pages / 264);
    const h = Math.round(168 + k * 92), w = Math.round(26 + k * 36); // METAPHOR HOOK: shelf proportions
    return `<button class="fe${b.gilt ? ' is-gilt' : ''}${owned.has(b.id) ? ' is-owned' : ''}" type="button" data-id="${b.id}"
      style="--cloth:${c.bg};--foil:${c.foil};--fh:${h}px;--fw:${w}px;--i:${i}" aria-label="${esc(b.title)}${IWD.comma}${esc(b.author)}">
      <i class="fe-board" aria-hidden="true"></i><span class="fe-pages" aria-hidden="true"><span class="fe-paint"></span><span class="fe-title">${esc(b.title)}</span></span><i class="fe-board" aria-hidden="true"></i></button>`;
  }

  // A short riffle of one book under the pointer: pages flicker sideways, ticks follow.
  function riffleOne(fe) {
    if (env.RM) return;
    const pages = fe.querySelector('.fe-pages');
    pages.animate([{ backgroundPosition: '0 0' }, { backgroundPosition: '3px 0' }, { backgroundPosition: '-2px 0' }, { backgroundPosition: '0 0' }], { duration: 480, easing: 'steps(6)' });
    for (let k = 0; k < 6; k++) setTimeout(() => IWD.sound.tick(), k * 45);
  }

  IWD.renderEdges = function (box, ids, { onPick } = {}) {
    box.innerHTML = ids.map((id, i) => feHTML(D.byId(id), i)).join('');
    $$('.fe', box).forEach((fe) => {
      fe.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') riffleOne(fe); });
      fe.addEventListener('focus', () => riffleOne(fe));
      fe.addEventListener('click', () => (onPick ? onPick(fe.dataset.id) : IWD.go('book', { id: fe.dataset.id })));
    });
  };

  // ---- Search: a riffle wave runs along the row from the first book to the last,
  // then the matches step forward and slide to the front (FLIP), and the rest dim.
  IWD.riffleRow = function (box, hits, animate) {
    const els = $$('.fe', box);
    const order = D.books.map((b) => b.id);
    const first = new Map(els.map((el) => [el, el.getBoundingClientRect()]));
    const isHit = (el) => hits.includes(el.dataset.id);
    const sorted = els.slice().sort((a, b) => (hits.length ? isHit(b) - isHit(a) : 0) || order.indexOf(a.dataset.id) - order.indexOf(b.dataset.id));
    sorted.forEach((el) => box.appendChild(el));
    els.forEach((el) => { el.classList.toggle('is-match', hits.length > 0 && isHit(el)); el.classList.toggle('is-out', hits.length > 0 && !isHit(el)); });
    if (!animate || env.RM) return;
    sorted.forEach((el, i) => {
      const a = first.get(el), b = el.getBoundingClientRect(), dx = a.left - b.left;
      const lift = el.classList.contains('is-match') ? -16 : -6;
      // The wave: every book lifts a little in turn, a beat apart, as a thumb would pass along the shelf.
      el.animate([{ transform: `translateX(${dx}px)` }, { transform: `translateX(${dx * 0.1}px) translateY(${lift}px)`, offset: 0.7 }, { transform: 'none' }],
        { duration: 620, delay: Math.min(i, 10) * 28, easing: 'cubic-bezier(.16,1,.3,1)', composite: 'replace' });
      el.querySelector('.fe-pages').animate([{ backgroundPosition: '0 0' }, { backgroundPosition: '3px 0' }, { backgroundPosition: '0 0' }],
        { duration: 300, delay: Math.min(i, 10) * 28, easing: 'steps(4)' });
      setTimeout(() => IWD.sound.tick(), Math.min(i, 10) * 28);
    });
  };

  // ---- The 3D CSS book: front, back, spine, top, and the fore-edge face (where the owner's name goes).
  IWD.coverHTML = function (b) {
    const c = D.cloth[b.cloth];
    return `<div class="cover v${b.v}" style="--cloth:${c.bg};--foil:${c.foil};--cover-ink:${c.ink}">
      <p class="cover-t">${esc(b.title)}</p>${b.v === 0 ? '<i class="cover-rule"></i>' : ''}<p class="cover-a">${esc(b.author)}</p><span class="cover-mark">${esc(IWD.copy.brand)}</span></div>`;
  };
  IWD.book3d = function (b, { cls = '', extra = '' } = {}) {
    const c = D.cloth[b.cloth];
    return `<div class="b3 ${cls}${owned.has(b.id) ? ' is-owned' : ''}${b.gilt ? ' is-gilt' : ''}" style="--cloth:${c.bg};--foil:${c.foil}">
      <div class="b3-in">
        <div class="b3-f b3-back"></div>
        <div class="b3-f b3-spine"></div>
        <div class="b3-f b3-edge"><span class="b3-brand">${esc(IWD.copy.stampLine)} ${esc(IWD.copy.reader)}</span></div>
        <div class="b3-f b3-top"></div>
        ${extra || `<div class="b3-f b3-front">${IWD.coverHTML(b)}</div>`}
      </div><i class="b3-shadow"></i></div>`;
  };
})();
