// book.js: the book screen and the ceremony.
// The book arrives showing its fore-edge, turns to its cover, and scrolling opens the cover on the ex-libris.
// "Get it" inscribes the reader's name on the fore-edge, page by page; the inscribed book then flies home.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, D = IWD.data, $ = IWD.$, $$ = IWD.$$, esc = IWD.esc, C = IWD.copy;
  const state = (IWD.state = { current: D.featured });
  let stampEdge = null, turnRaf = 0;

  function render() {
    const b = D.byId(state.current), own = IWD.owned.has(b.id);
    // The open spread: the first page sits under the cover; the inside of the cover carries the ex-libris.
    const extra = `<div class="b3-f bb-page"><p class="ch">${esc(D.chapter)}</p><p>${esc(D.pages[0])}</p><span class="pn">${IWD.num(1)}</span></div>
      <div class="bb-cover"><div class="b3-f b3-front">${IWD.coverHTML(b)}</div>
        <div class="b3-f bb-inside"><div class="exlibris"><span class="ex-a">${esc(C.stampLine)}</span><span class="ex-n" id="exName">${own ? esc(C.reader) : ''}</span><span class="ex-a">${esc(C.brand)}</span></div></div></div>`;
    $('#bookHold').innerHTML = IWD.book3d(b, { cls: 'bigbook', extra });
    const t = $('#bkTitle'); delete t.dataset.split; t.textContent = b.title; t.setAttribute('data-words', ''); IWD.splitWords(t);
    $('#bkAuthor').textContent = b.author;
    $('#bkBlurb').textContent = b.blurb;
    $('#bkSection').textContent = b.section; $('#bkSection2').textContent = b.section;
    $('#bkPages').textContent = IWD.num(b.pages); $('#bkBinding').textContent = b.binding; $('#bkDate').textContent = b.date;
    $('#fpChapter').textContent = D.chapter;
    $('#fpText').innerHTML = D.pages.slice(0, 2).map((p) => `<p>${esc(p)}</p>`).join('');
    setOwnedUI(own, false);
  }

  function setOwnedUI(own, animate = true) {
    const btn = $('#getBtn');
    btn.classList.toggle('is-owned', own);
    btn.textContent = own ? C.ownedLabel : C.getLabel;
    $('#copyNote').textContent = own ? IWD.fill(C.ownedNote, { name: C.reader }) : C.copyNote;
    if (animate && !env.RM) btn.animate([{ transform: 'scale(.94)' }, { transform: 'scale(1.03)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.34,1.36,.5,1)' });
  }

  // ---- The book turns from its fore-edge toward the reader (88deg -> 24deg), ticking as it goes.
  function arrive(bb) {
    cancelAnimationFrame(turnRaf);
    if (env.RM) { bb.style.setProperty('--turn', '24deg'); return; }
    const t0 = performance.now() + 250, dur = 1100; let last = -1;
    const step = (now) => {
      const k = IWD.clamp((now - t0) / dur), e = IWD.ease.out(k);
      bb.style.setProperty('--turn', (88 - 64 * e).toFixed(2) + 'deg');
      const n = Math.floor(e * 8); if (n !== last && k > 0) { IWD.sound.tick(); last = n; }
      if (k < 1) turnRaf = requestAnimationFrame(step);
    };
    bb.style.setProperty('--turn', '88deg');
    turnRaf = requestAnimationFrame(step);
  }

  // ---- Desktop: scrolling turns the cover square (--face) and then opens it (--open). Phone: a timed version.
  function onScroll() {
    const bb = $('.bigbook'); if (!bb || env.phone()) return;
    const r = $('#bookWrap').getBoundingClientRect();
    const p = IWD.clamp(-r.top / Math.max(1, r.height - innerHeight));
    if (env.RM) { const o = p > 0.3 ? 1 : 0; bb.style.setProperty('--face', o); bb.style.setProperty('--open', o); return; } // two composed stills: three-quarter, then open
    bb.style.setProperty('--face', IWD.smooth(0, 0.28, p).toFixed(4));
    bb.style.setProperty('--open', IWD.smooth(0.22, 0.7, p).toFixed(4));
  }
  function phoneOpen(bb) {
    if (env.RM) return; // the three-quarter still, fore-edge showing
    const t0 = performance.now() + 1500;
    const tick = (now) => {
      const k = IWD.clamp((now - t0) / 2400);
      bb.style.setProperty('--face', IWD.smooth(0, 0.35, k)); bb.style.setProperty('--open', IWD.smooth(0.35, 0.9, k) * 0.92);
      if (k < 1 && IWD.screen === 'book') turnRaf = requestAnimationFrame(tick);
    };
    turnRaf = requestAnimationFrame(tick);
  }

  IWD.screens.book = {
    enter() {
      render();
      const bb = $('.bigbook');
      arrive(bb);
      if (env.phone()) phoneOpen(bb); else onScroll();
      addEventListener('scroll', onScroll, { passive: true });
      $('#getBtn').onclick = () => (IWD.owned.has(state.current) ? IWD.go('reader') : ceremony());
      return () => { removeEventListener('scroll', onScroll); cancelAnimationFrame(turnRaf); };
    },
  };

  // ======================= THE CEREMONY =======================
  // 1. riffle (700 ms)  2. the wave inscribes the name page by page (1700 ms, linear)
  // 3. stamp thud + caption  4. the stage flies into the book on the page (760 ms)  5. the ex-libris fills in.
  async function ceremony() {
    const b = D.byId(state.current), st = $('#stamp'), stage = $('.stamp-stage', st), cap = $('#stampCap span');
    const c = D.cloth[b.cloth];
    if (!stampEdge) {
      // METAPHOR HOOK: ink color of the inscription and the page thickness of the ceremony book.
      stampEdge = new IWD.Edge($('#stampEdge'), { block: { x0: 0.07, y0: 0.2, x1: 0.93, y1: 0.76 }, board: c.bg, ink: '#2443a6', gilt: 0, boardT: 0.075, pagePx: 1.9 });
      stampEdge.onPage = () => IWD.sound.tick();
    }
    stampEdge.setBoard(c.bg);
    stampEdge.setMark(IWD.markCanvas({ w: 1400, h: 470, line: C.stampLine, name: C.reader }));
    stampEdge.cur.brand = 0; stampEdge.cur.fan = 0;
    IWD.splitWords(cap); cap.setAttribute('data-words', ''); cap.classList.remove('is-in');
    stage.getAnimations().forEach((a) => a.cancel());
    st.classList.add('is-on'); st.setAttribute('aria-hidden', 'false');
    if (env.RM) {
      stampEdge.cur.brand = 1; stampEdge.kick(); cap.classList.add('is-in');
      await new Promise((r) => setTimeout(r, 1400));
    } else {
      await IWD.wait(380);
      await stampEdge.riffle(700, 0.9);
      await stampEdge.inscribe(1700);
      IWD.sound.stamp();
      stampEdge.canvas.animate([{ transform: 'none' }, { transform: 'translateY(6px)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.34,1.36,.5,1)' });
      cap.classList.add('is-in');
      await IWD.wait(1000);
      const target = $('.bigbook'), tr = target && target.getBoundingClientRect(), sr = stage.getBoundingClientRect();
      const ok = tr && tr.width > 0 && IWD.screen === 'book';
      const dx = ok ? tr.left + tr.width / 2 - (sr.left + sr.width / 2) : 0, dy = ok ? tr.top + tr.height / 2 - (sr.top + sr.height / 2) : 0;
      stage.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.22) rotate(${-90 * -env.fwd}deg)`, opacity: 0 }],
        { duration: 760, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'forwards' });
      await IWD.wait(420);
    }
    st.classList.remove('is-on'); st.setAttribute('aria-hidden', 'true');
    IWD.owned.add(b.id);
    if (!D.library.find((m) => m.id === b.id)) D.library.unshift({ id: b.id, progress: 0.01, page: 1, state: 'reading', fresh: true });
    const bb = $('.bigbook'); if (bb) bb.classList.add('is-owned');
    const ex = $('#exName');
    if (ex) { ex.textContent = C.reader; if (!env.RM) ex.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'none' }], { duration: 700, easing: 'ease-out' }); }
    setOwnedUI(true);
    $('#getBtn').focus({ preventScroll: true });
    await IWD.wait(500);
    stage.getAnimations().forEach((a) => a.cancel());
  }
})();
