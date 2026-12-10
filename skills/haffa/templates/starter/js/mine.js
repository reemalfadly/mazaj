// mine.js: "my shelf". The owner's books lie in a pile, fore-edges toward the visitor, and the owner's name is
// printed ACROSS all the edges at once, as if the whole pile had been stamped together. Each book keeps its
// own slice of the name; selecting one slides it out of the pile.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, D = IWD.data, $ = IWD.$, $$ = IWD.$$, esc = IWD.esc, C = IWD.copy;
  let filter = 'all', sel = null;
  const tabs = $('#libTabs');

  function render() {
    const items = D.library.filter((m) => filter === 'all' || m.state === filter);
    const pile = $('#pile');
    pile.innerHTML = items.map((m, i) => {
      const b = D.byId(m.id), c = D.cloth[b.cloth];
      const h = Math.round(34 + (b.pages / 264) * 44);              // thickness follows the page count
      const w = [420, 396, 436, 404, 412, 426][i % 6];              // slightly uneven, like a real pile
      const label = m.state === 'done' ? C.done : IWD.fill(C.reading, { n: IWD.num(m.page), t: IWD.num(b.pages) });
      return `<button class="pb${b.gilt ? ' is-gilt' : ''}" type="button" data-id="${b.id}" style="--cloth:${c.bg};--ph:${h}px;${env.phone() ? '' : `--pw:${w}px;`}--p:${m.progress}" aria-label="${esc(b.title)}${IWD.comma}${esc(label)}">
        <i class="pb-board"></i><span class="pb-edge"><span class="pb-brand"><b>${esc(C.reader)}</b></span>${m.state !== 'done' ? '<i class="pb-ribbon"></i>' : ''}</span><i class="pb-board"></i>
        <span class="pb-label"><b>${esc(b.title)}</b><span>${esc(label)}</span></span></button>`;
    }).join('') || `<p class="none">${esc(C.empty)}</p>`;
    // The shared name: every edge shows the same big name, offset by its own position in the pile.
    requestAnimationFrame(() => {
      const edges = $$('.pb-edge', pile); if (!edges.length) return;
      const top = edges[0].getBoundingClientRect().top, H = edges[edges.length - 1].getBoundingClientRect().bottom - top;
      edges.forEach((e) => { e.querySelector('.pb-brand').style.cssText = `--off:${e.getBoundingClientRect().top - top}px;--pileH:${H}px`; });
    });
    $$('.pb', pile).forEach((el, i) => {
      el.addEventListener('click', () => select(el.dataset.id));
      el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') IWD.sound.tick(); });
      if (!env.RM) el.animate([{ transform: `translateX(${60 * env.fwd}px)`, opacity: 0 }, { transform: 'translateX(var(--nx, 0))', opacity: 1 }], { duration: 640, delay: i * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
    select(sel && items.find((m) => m.id === sel) ? sel : items[0] && items[0].id);
  }

  function select(id) {
    sel = id;
    $$('.pb').forEach((p) => { p.classList.toggle('is-sel', p.dataset.id === id); p.setAttribute('aria-pressed', String(p.dataset.id === id)); });
    const m = D.library.find((x) => x.id === id), out = $('#libDetail');
    if (!m) { out.innerHTML = ''; return; }
    const b = D.byId(id);
    const line = m.state === 'done' ? C.done : m.fresh ? C.fresh : IWD.fill(C.reading, { n: IWD.num(m.page), t: IWD.num(b.pages) });
    out.innerHTML = `<div class="ld-in"><p class="ld-own">${esc(C.stampLine)} ${esc(C.reader)}</p><h2 class="ld-t">${esc(b.title)}</h2><p class="ld-a">${esc(b.author)}</p>
      <div class="edge-bar" style="--p:${m.progress}" aria-hidden="true"><i></i></div><p class="ld-p num">${esc(line)}</p>
      <div class="ld-acts"><button class="btn btn-primary" type="button" data-go="reader" data-id="${b.id}">${esc(C.continue)}</button></div></div>`;
  }

  // The elastic pill: the leading edge moves in 360 ms, the trailing edge follows in 550 ms.
  function movePill(btn, animate = true) {
    const pill = $('.tab-pill', tabs), tr = tabs.getBoundingClientRect(), br = btn.getBoundingClientRect();
    const l = br.left - tr.left - 1, r = tr.right - br.right - 1;
    const prevL = parseFloat(pill.style.getPropertyValue('--l')) || l, movingLeft = l < prevL;
    pill.style.setProperty('--tl', animate && !env.RM ? (movingLeft ? '360ms' : '550ms') : '0ms');
    pill.style.setProperty('--tr', animate && !env.RM ? (movingLeft ? '550ms' : '360ms') : '0ms');
    pill.style.setProperty('--l', `${l}px`); pill.style.setProperty('--r', `${r}px`);
  }
  $$('button', tabs).forEach((b) => b.addEventListener('click', () => {
    $$('button', tabs).forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    movePill(b); filter = b.dataset.f; IWD.sound.soft(); render();
  }));
  tabs.addEventListener('keydown', (e) => { // arrow keys move between tabs (mirrored in RTL)
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const all = $$('button', tabs), k = all.indexOf(document.activeElement); if (k < 0) return;
    const step = (e.key === 'ArrowRight' ? 1 : -1) * (env.rtl ? -1 : 1);
    const n = all[(k + step + all.length) % all.length]; n.focus(); n.click();
  });

  IWD.screens.mine = { enter() { render(); requestAnimationFrame(() => movePill($('[aria-selected="true"]', tabs), false)); } };
})();
