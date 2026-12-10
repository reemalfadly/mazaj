// search.js: search riffles through the edges. Every keystroke sends a riffle along the shelf;
// matches step forward with their hidden painting showing and slide to the front; the rest dim.
(function () {
  'use strict';
  const IWD = window.IWD, D = IWD.data, $ = IWD.$, $$ = IWD.$$, esc = IWD.esc, C = IWD.copy;

  // Arabic-aware matching: no diacritics or tatweel, alef/hamza forms, taa marbuta, alef maqsura, Arabic-Indic digits.
  const DIAC = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g;
  const norm = (IWD.normalize = (v) => String(v == null ? '' : v).normalize('NFKC').replace(DIAC, '')
    .replace(/[آأإٱ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه').replace(/[ىی]/g, 'ي').replace(/ک/g, 'ك')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim());

  const hl = (text, terms) => text.split(/(\s+)/).map((w) => {
    const n = norm(w);
    return terms.length && n && terms.some((t) => n.includes(t)) ? `<mark>${esc(w)}</mark>` : esc(w);
  }).join('');

  const q = $('#q'), box = $('#searchEdges');
  function run(v, animate = true) {
    const terms = norm(v).split(' ').filter(Boolean);
    const hits = terms.length ? D.books.filter((b) => { const hay = norm(`${b.title} ${b.author} ${b.section}`); return terms.every((t) => hay.includes(t)); }) : [];
    IWD.riffleRow(box, hits.map((b) => b.id), animate && terms.length > 0);
    $('#qClear').hidden = !v;
    const n = hits.length;
    $('#sCount').textContent = !terms.length ? '' : !n ? IWD.fill(C.none, { q: v }) : n === 1 ? C.count1 : n === 2 ? C.count2 : IWD.fill(C.countN, { n: IWD.num(n) });
    $('#results').innerHTML = hits.map((b, i) => `<li><a class="res" href="#book" data-go="book" data-id="${b.id}" style="--i:${i}">${IWD.book3d(b)}
      <div><p class="res-t">${hl(b.title, terms)}</p><p class="res-a">${hl(b.author, terms)}</p></div>
      <span class="res-sec" style="--hue:${D.hues[b.section] || '#46505e'}"><i aria-hidden="true"></i>${hl(b.section, terms)}</span></a></li>`).join('');
  }
  IWD.search = run;
  q.addEventListener('input', () => run(q.value));
  $('#qClear').addEventListener('click', () => { q.value = ''; run(''); q.focus(); });
  $('#sChips').innerHTML = D.chips.map((c) => `<button type="button">${esc(c)}</button>`).join('');
  $$('#sChips button').forEach((b) => b.addEventListener('click', () => { q.value = b.textContent; run(q.value); }));

  IWD.screens.search = {
    enter() {
      IWD.renderEdges(box, D.books.map((b) => b.id));
      run(q.value, false);
      setTimeout(() => q.focus({ preventScroll: true }), 30);
    },
  };
})();
