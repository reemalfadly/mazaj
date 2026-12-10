// main.js: the shelf screen (hero edge, shelf of edges, scroll-scrubbed feature), navigation with the riffle
// transition, and the mockup chrome (thumb index, day/night, phone preview, sound, replay).
// window.__mockup is what tools/record.mjs drives.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, D = IWD.data, $ = IWD.$, $$ = IWD.$$, C = IWD.copy, S = IWD.screens;
  const html = document.documentElement;
  let heroEdge = null, featureEdge = null, introDone = false, cleanup = null;

  // ======================= Screen 1: the shelf =======================
  function initHero() {
    const canvas = $('#heroEdge');
    // METAPHOR HOOK: the hero book. Gilt edge, deep lapis boards, the brand word painted under the edge.
    heroEdge = new IWD.Edge(canvas, { block: { x0: 0.07, y0: 0.2, x1: 0.93, y1: 0.7 }, board: '#18275f', ink: '#2443a6', gilt: 1, boardT: 0.075, pagePx: 2.4 });
    heroEdge.onPage = () => IWD.sound.tick();
    heroEdge.setPaint(IWD.paintCanvas({ w: 1500, h: 860, word: C.brand, line: $('.dict-def').textContent, size: 0.46 }));
    if (env.RM) { heroEdge.cur.fan = 0.62; heroEdge.cur.light = 0.4; heroEdge.kick(); return; } // the composed still: pages fanned, painting showing
    const blockY = (clientY) => { const r = canvas.getBoundingClientRect(), b = heroEdge.o.block; return ((clientY - r.top) / r.height - b.y0) / (b.y1 - b.y0); };
    // Pointer: the thumb position along the edge riffles the pages under it; x moves the light.
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = canvas.getBoundingClientRect(); if (!r.width) return;
      const y = blockY(e.clientY);
      heroEdge.pointer(IWD.clamp(y, -0.1, 1.1), y > -0.08 && y < 1.08 ? 1 : 0);
      heroEdge.cur.light += ((e.clientX - r.left) / r.width - heroEdge.cur.light) * 0.2;
      $('.edge-hint').classList.remove('is-on');
    });
    canvas.addEventListener('pointerleave', () => heroEdge.pointer(heroEdge.target.ptrY, 0));
    // Touch: a tap riffles the whole edge (a drag would fight the page scroll).
    canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') heroEdge.riffle(1000, 0.95); });
    // Keyboard: the canvas is focusable; Enter or Space riffles it.
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); heroEdge.riffle(1100, 1); } });
  }

  // The opening: riffle (1250 ms), fan open while the light sweeps (720 ms), hold (1300 ms), close (760 ms).
  async function intro() {
    $('#hero').classList.add('is-in');
    $$('[data-words], .rise', $('#hero')).forEach((el) => el.classList.add('is-in'));
    introDone = true;
    if (env.RM) return;
    heroEdge.cur.fan = 0; heroEdge.cur.light = 0.35;
    await IWD.wait(500);
    await heroEdge.riffle(1250, 1);
    heroEdge.tween('light', 0.75, 1600, 'inOut');
    await heroEdge.tween('fan', 1, 720, 'out');
    await IWD.wait(1300);
    await heroEdge.tween('fan', 0, 760, 'inOut');
    $('.edge-hint').classList.add('is-on');
  }

  function initFeature() {
    const b = D.byId(D.featured), c = D.cloth[b.cloth];
    $('#featH').textContent = b.title; $('#featAuthor').textContent = b.author;
    featureEdge = new IWD.Edge($('#featureEdge'), { block: { x0: 0.06, y0: 0.24, x1: 0.94, y1: 0.68 }, board: c.bg, ink: '#2443a6', gilt: 0, boardT: 0.08, pagePx: 2.4 });
    featureEdge.onPage = () => IWD.sound.tick();
    featureEdge.setPaint(IWD.paintCanvas({ w: 1500, h: 760, word: b.title, line: b.author, bg: ['#2f63b8', '#0c1a45'], size: 0.24 }));
  }
  // Scroll scrubs the medium: 0-36% the wave runs down the edge, 38-56% the pages fan, 74-90% they close.
  function featureScroll() {
    const sec = $('#feature'), steps = $$('#featureSteps li'), r = sec.getBoundingClientRect();
    const p = IWD.clamp(-r.top / Math.max(1, r.height - innerHeight));
    const k = p < 0.34 ? 0 : p < 0.7 ? 1 : 2;
    steps.forEach((li, i) => li.classList.toggle('is-on', i === k));
    const c = featureEdge.cur;
    if (env.RM) { c.fan = k === 1 ? 0.7 : 0; featureEdge.kick(); return; }
    c.waveY = -0.2 + IWD.smooth(0.02, 0.36, p) * 1.4;
    c.waveAmt = IWD.smooth(0.02, 0.08, p) * (1 - IWD.smooth(0.3, 0.38, p)) * 0.95;
    c.fan = IWD.smooth(0.38, 0.56, p) * (1 - IWD.smooth(0.74, 0.9, p));
    c.light = 0.15 + p * 0.7;
    featureEdge.kick();
  }

  S.shelf = {
    enter() {
      IWD.renderEdges($('#homeEdges'), D.books.map((b) => b.id));
      if (heroEdge) heroEdge.kick();
      if (!introDone) intro();
      addEventListener('scroll', featureScroll, { passive: true }); featureScroll();
      return () => removeEventListener('scroll', featureScroll);
    },
  };

  // ======================= Navigation =======================
  const NAMES = ['shelf', 'book', 'reader', 'search', 'mine'];
  function show(name) {
    if (cleanup) { cleanup(); cleanup = null; }
    NAMES.forEach((s) => ($('#s-' + s).hidden = s !== name));
    IWD.screen = name; document.body.dataset.screen = name;
    $$('#thumbs [data-go]').forEach((b) => (b.dataset.go === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    const me = $('#mast .me'); name === 'mine' ? me.setAttribute('aria-current', 'page') : me.removeAttribute('aria-current');
    try { history.replaceState(null, '', location.pathname + location.search + '#' + name); } catch (e) { /* file:// may refuse */ }
    cleanup = S[name].enter() || null;
    IWD.reveal($('#s-' + name)); // after enter(): screens fill their words first
  }
  async function go(name, opts = {}) {
    if (!S[name] || IWD.riffle.busy) return;
    if (opts.id) IWD.state.current = opts.id;
    if (name === IWD.screen && !opts.id) { scrollTo({ top: 0, behavior: env.RM ? 'auto' : 'smooth' }); return; }
    await IWD.riffle(() => show(name));
  }
  IWD.go = go;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-go]');
    if (a) { e.preventDefault(); go(a.dataset.go, a.dataset.id ? { id: a.dataset.id } : {}); return; }
    const sc = e.target.closest('[data-scroll]');
    if (sc) { e.preventDefault(); $('#' + sc.dataset.scroll).scrollIntoView({ behavior: env.RM ? 'auto' : 'smooth' }); }
  });
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); go('search'); } });
  addEventListener('scroll', () => $('#mast').classList.toggle('is-scrolled', scrollY > 8), { passive: true });
  $('#heroSearch').addEventListener('submit', async (e) => {
    e.preventDefault();
    const v = $('#heroQ').value;
    $('#q').value = v;
    await go('search');
    IWD.search(v);
  });

  // ======================= Chrome =======================
  const themeBtn = $('#themeBtn');
  function setTheme(t) {
    html.dataset.theme = t; themeBtn.setAttribute('aria-pressed', String(t === 'night'));
    $('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue('--bg').trim() || (t === 'night' ? '#0d1330' : '#f3f5f9');
  }
  themeBtn.onclick = () => { setTheme(html.dataset.theme === 'night' ? 'day' : 'night'); IWD.sound.soft(); };
  const sb = $('#soundBtn');
  sb.onclick = () => {
    const on = !IWD.sound.on; IWD.sound.set(on);
    sb.setAttribute('aria-pressed', String(on)); $('use', sb).setAttribute('href', on ? '#i-sound' : '#i-mute');
    if (on) IWD.sound.soft();
  };
  $('#replayBtn').onclick = () => { introDone = false; if (IWD.screen === 'shelf') { scrollTo(0, 0); show('shelf'); } else go('shelf'); };
  const deviceBtn = $('#deviceBtn'), device = $('#device'), frame = $('#deviceFrame');
  deviceBtn.onclick = () => {
    const on = device.hidden; device.hidden = !on; deviceBtn.setAttribute('aria-pressed', String(on));
    if (on) { const u = new URL(location.href); u.searchParams.set('embed', '1'); u.searchParams.set('theme', html.dataset.theme); u.hash = IWD.screen; frame.src = u.href; } else frame.removeAttribute('src');
  };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !device.hidden) deviceBtn.click(); });

  // ======================= Start (after fonts: the canvases draw words in the real face) =======================
  const ready = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}).then(() => {
    const asked = new URLSearchParams(location.search).get('theme');
    setTheme(asked === 'day' || asked === 'night' ? asked : matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day');
    $$('[data-words]').forEach(IWD.splitWords);
    $$('.hero .rise').forEach((el, i) => el.style.setProperty('--d0', `${420 + i * 90}ms`));
    $('.hero-title .bd').style.setProperty('--d0', '160ms');
    initHero(); initFeature();
    const start = (location.hash || '#shelf').slice(1);
    if (start !== 'shelf') introDone = true;
    show(NAMES.includes(start) ? start : 'shelf');
    if (!introDone && IWD.screen !== 'shelf') introDone = true;
    html.dataset.ready = '1';
  });

  window.__mockup = {
    go, ready, screens: NAMES.slice(),
    get current() { return IWD.screen; }, get fps() { return IWD.fps; },
    get gl() { return !!heroEdge && heroEdge.mode === 'webgl'; }, get rm() { return env.RM; }, get quality() { return IWD.quality.level; },
  };
})();
