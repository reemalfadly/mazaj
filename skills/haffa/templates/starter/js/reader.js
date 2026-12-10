// reader.js: the sample reader. A leaf turns in the reading direction (from the left in Arabic, from the
// right in English), the page stacks on both sides grow and shrink with progress, and tapping a word keeps it.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, D = IWD.data, $ = IWD.$, $$ = IWD.$$, esc = IWD.esc, C = IWD.copy;
  const PAGES = D.pages.map((p) => [p]).concat(['__end']); // one paragraph per page in this sample
  let i = 0, busy = false, tipShown = false;
  const pageA = $('#pageA'), pageB = $('#pageB'), leaf = $('#leaf');
  const dual = () => !env.phone();
  const total = () => (D.byId(IWD.state.current) || D.books[0]).pages;

  function pageHTML(n) {
    if (n < 0 || n >= PAGES.length) return '';
    const num = `<span class="pg-n">${IWD.num(n + 1)}</span>`;
    if (PAGES[n] === '__end') {
      return `<p class="pg-ch">${esc(C.sampleEnd)}</p><p class="pg-end">${esc(IWD.fill(C.sampleEndP, { t: IWD.num(total()) }))}</p>${num}`;
    }
    // Each word is a tappable span (whole words, never letters).
    const paras = PAGES[n].map((para) => `<p class="pg-text">${para.split(/\s+/).map((w) => `<span class="word">${esc(w)}</span>`).join(' ')}</p>`).join('');
    return `${n === 0 ? `<p class="pg-ch">${esc(D.chapter)}</p>` : ''}${paras}${num}`;
  }

  function render() {
    $('#rTitle').textContent = (D.byId(IWD.state.current) || D.books[0]).title;
    if (dual()) { if (i % 2) i -= 1; pageA.innerHTML = pageHTML(i); pageB.innerHTML = pageHTML(i + 1); }
    else pageB.innerHTML = pageHTML(i);
    const step = dual() ? 2 : 1, seen = Math.min(PAGES.length, i + step);
    $('#rFill').style.setProperty('--rp', (seen / PAGES.length).toFixed(3));
    $('#rCount').textContent = IWD.fill(C.pageOf, { n: IWD.num(i + 1), t: IWD.num(total()) });
    // The page stacks: read pages pile up on the start side, unread ones thin out on the other.
    $('#stackRead').style.setProperty('--k', (0.08 + (i / PAGES.length) * 0.92).toFixed(3));
    $('#stackLeft').style.setProperty('--k', (1 - (i / PAGES.length) * 0.9).toFixed(3));
    $('#prevBtn').disabled = i === 0;
    $('#nextBtn').disabled = i + step >= PAGES.length;
  }

  // dir: 1 = forward, -1 = back. The leaf hinges on the gutter and turns 180deg toward the start side.
  async function turn(dir) {
    if (busy) return;
    const step = dual() ? 2 : 1, ni = i + dir * step;
    if (ni < 0 || ni >= PAGES.length) return;
    busy = true; IWD.sound.turn();
    const front = $('.leaf-front', leaf), back = $('.leaf-back', leaf), shade = $('.leaf-shade', leaf);
    if (dual()) {
      if (dir > 0) { front.innerHTML = pageHTML(i + 1); back.innerHTML = pageHTML(ni); pageB.innerHTML = pageHTML(ni + 1); }
      else { front.innerHTML = pageHTML(ni + 1); back.innerHTML = pageHTML(i); pageA.innerHTML = pageHTML(ni); }
    } else {
      if (dir > 0) { front.innerHTML = pageHTML(i); back.innerHTML = ''; pageB.innerHTML = pageHTML(ni); }
      else { front.innerHTML = pageHTML(ni); back.innerHTML = ''; }
    }
    leaf.classList.add('is-turning');
    const sweep = 180 * -env.fwd;            // +180 in RTL (turns to the right), -180 in LTR
    const from = dir > 0 ? 0 : sweep, to = dir > 0 ? sweep : 0;
    const dur = env.RM ? 1 : 900;
    const a = leaf.animate([
      { transform: `rotateY(${from}deg)` },
      { transform: `rotateY(${(from + to) / 2}deg) translateZ(${env.phone() ? 0 : 18}px)` },
      { transform: `rotateY(${to}deg)` },
    ], { duration: dur, easing: 'cubic-bezier(.45,.05,.25,1)' });
    shade.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: dur });
    if (!dual()) leaf.animate([{ opacity: 1 }, { opacity: 1, offset: dir > 0 ? 0.55 : 0 }, { opacity: dir > 0 ? 0 : 1 }], { duration: dur });
    await a.finished;
    i = ni; leaf.classList.remove('is-turning'); render(); busy = false;
  }

  $('#nextBtn').addEventListener('click', () => turn(1));
  $('#prevBtn').addEventListener('click', () => turn(-1));
  $('#spread').addEventListener('click', (e) => {
    const w = e.target.closest('.word');
    if (w) { // keep a word: a lapis underline, and a one-time tip
      w.classList.toggle('hl');
      if (!tipShown) { tipShown = true; const t = $('#rTip'); t.textContent = C.hlTip; t.classList.add('is-on'); setTimeout(() => t.classList.remove('is-on'), 2200); }
      return;
    }
    const r = $('#spread').getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
    // Spread: the start half goes back, the end half goes forward. Single page: most of the page goes forward.
    const endSide = dual() ? (env.rtl ? x < 0.5 : x > 0.5) : (env.rtl ? x < 0.65 : x > 0.35);
    turn(endSide ? 1 : -1);
  });
  let sx = null;
  $('#spread').addEventListener('pointerdown', (e) => { sx = e.clientX; });
  $('#spread').addEventListener('pointerup', (e) => {
    if (sx === null) return;
    const dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 50) turn(dx * -env.fwd > 0 ? 1 : -1); // dragging toward the end side turns forward (rightward in RTL)
  });
  $('#typeBtn').addEventListener('click', (e) => {
    const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
    e.currentTarget.setAttribute('aria-pressed', String(on));
    $$('.page, .leaf-face').forEach((p) => p.classList.toggle('is-large', on));
  });
  addEventListener('keydown', (e) => {
    if (IWD.screen !== 'reader') return;
    if (e.key === 'ArrowLeft') turn(env.rtl ? 1 : -1);
    if (e.key === 'ArrowRight') turn(env.rtl ? -1 : 1);
  });

  IWD.screens.reader = { enter() { render(); } };
})();
