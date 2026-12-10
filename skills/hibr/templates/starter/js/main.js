// main.js: the three screens of the ink starter, the hero bloom, the acceptance ceremony and the mockup chrome
// (screen switcher, day/night, phone preview, sound, replay). window.__mockup is what tools/record.mjs drives.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, $ = IWD.$, $$ = IWD.$$, K = IWD.kinetic, med = IWD.medium, P = IWD.particles;
  const html = document.documentElement, body = document.body;
  const cssVar = (n) => getComputedStyle(html).getPropertyValue(n).trim();
  const BRAND_WORD = document.title;          // METAPHOR HOOK: the word the ink writes in the hero (the product name)
  const CALLIG = () => cssVar('--font-callig'); // METAPHOR HOOK: the calligraphic face it is written in

  // ---------- Theme: follows the OS first, then the toggle ----------
  const themeBtn = $('#themeBtn');
  function setTheme(t) { html.dataset.theme = t; themeBtn.setAttribute('aria-pressed', String(t === 'night')); applyScene(current); }
  themeBtn.onclick = () => setTheme(html.dataset.theme === 'night' ? 'day' : 'night');

  // ---------- The elastic pill: leading edge 360ms power3.out, trailing edge 550ms power3.inOut ----------
  function pill(container, target, instant) {
    const ind = container.querySelector('.pill-ind'); if (!ind || !target) return;
    const overflow = container.scrollWidth > container.clientWidth + 2; // small phones: a static highlight instead
    container.classList.toggle('pill-static', overflow); ind.style.opacity = overflow ? '0' : '1';
    if (overflow) { target.scrollIntoView({ block: 'nearest', inline: 'center' }); return; }
    const cr = container.getBoundingClientRect(), tr = target.getBoundingClientRect();
    const a = tr.left - cr.left + container.scrollLeft, b = a + tr.width;
    const st = ind._st || (ind._st = { a, b });
    const apply = () => { ind.style.left = st.a + 'px'; ind.style.width = st.b - st.a + 'px'; };
    if (instant || env.RM) { st.a = a; st.b = b; apply(); return; }
    const right = a > st.a, a0 = st.a, b0 = st.b;
    IWD.tween({ from: a0, to: a, dur: right ? 550 : 360, ease: right ? IWD.ease.inOut3 : IWD.ease.out3, onUpdate: (v) => { st.a = v; apply(); } });
    IWD.tween({ from: b0, to: b, dur: right ? 360 : 550, ease: right ? IWD.ease.out3 : IWD.ease.inOut3, onUpdate: (v) => { st.b = v; apply(); } });
  }

  // ---------- Screens ----------
  const screens = {};
  let current = null, cleanup = [];
  const modeOf = (name) => $('#s-' + name).dataset.mode;

  // Night: the ink glows. Paper (reading screens, or day theme): the paper drinks the ink.
  function applyScene(name) {
    if (!name) return;
    const paper = modeOf(name) === 'paper' || html.dataset.theme === 'day';
    body.dataset.mode = paper ? 'paper' : 'night';
    $('meta[name="theme-color"]').content = getComputedStyle(body).getPropertyValue('--bg').trim();
    if (!med.ok) return;
    Object.assign(med.S, { paper: paper ? 1 : 0, strength: paper ? 1.9 : 1, trail: paper ? 0.55 : 1, tone: IWD.tone('--medium-tone'), pigment: IWD.tone('--medium-paper') });
    med.fluid.params.dyeDiss = paper ? 0.7 : 0.9;
  }
  const isPaper = () => body.dataset.mode === 'paper';

  function show(name) {
    cleanup.forEach((f) => f && f()); cleanup = [];
    if (med.ok) { med.S.ambient = false; med.S.mask = null; med.clear(); }
    P.stop(); body.classList.remove('intro');
    $$('.screen').forEach((s) => (s.hidden = s.id !== 's-' + name));
    current = name; body.dataset.screen = name;
    applyScene(name);
    scrollTo(0, 0);
    try { history.replaceState(null, '', location.pathname + location.search + '#' + name); } catch (e) { /* file:// may refuse */ }
    const dock = $('.dock-screens');
    $$('button', dock).forEach((b) => (b.dataset.go === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    pill(dock, $(`button[data-go="${name}"]`, dock));
    const r = screens[name].enter(); if (r) cleanup.push(r);
  }
  function go(name, at) {
    if (!screens[name]) return;
    if (name === current) { scrollTo({ top: 0, behavior: env.RM ? 'auto' : 'smooth' }); return; }
    return IWD.transition(() => show(name), at); // the ink blot floods the screen from the click point
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-go]'); if (!a) return;
    e.preventDefault(); go(a.dataset.go, { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 });
  });
  // The ember button: a soft light follows the pointer inside it.
  document.addEventListener('pointermove', (e) => {
    const b = e.target.closest && e.target.closest('.btn-accent'); if (!b) return; const r = b.getBoundingClientRect();
    b.style.setProperty('--mx', `${e.clientX - r.left}px`); b.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });

  // ---------- Signature 1: the bloom. A drop falls, the ink writes the name in calligraphy,
  // the ink breaks into particles that re-form as the issue title, and the real title takes over. ----------
  let introDone = false;
  async function intro() {
    const title = $('#heroTitle'), lines = $$('.ln', title), rest = $$('.hero-copy .reveal');
    if (env.RM || !med.ok) { // the still version: the ink as a composed still, everything present
      introDone = true; if (med.ok) med.still();
      K.reveal(lines.concat(rest), { stagger: 0 }); return;
    }
    body.classList.add('intro'); title.style.opacity = '0';
    const F = med.fluid; F.params.dyeDiss = 0.12; F.params.velDiss = 0.5; F.params.curl = 32;
    const hitY = innerHeight * 0.46, drop = $('.drop');
    await IWD.wait(350);
    drop.style.opacity = '1'; // 1) the drop falls (800ms, accelerating) and stretches
    await drop.animate([{ transform: 'translateY(0) scaleY(1)' }, { transform: `translateY(${hitY + 40}px) scaleY(1.5)` }], { duration: 800, easing: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)', fill: 'forwards' }).finished;
    drop.style.opacity = '0'; IWD.sound.drop();
    // 2) impact: three ripples and a radial bloom of ink
    $$('.ripples i').forEach((r, i) => r.animate([{ transform: 'scale(0.2)', opacity: 0.9 }, { transform: `scale(${4 + i * 1.6})`, opacity: 0 }], { duration: 1600 + i * 300, delay: i * 120, easing: 'cubic-bezier(0.215, 0.61, 0.355, 1)' }));
    const x = 0.5, y = 1 - hitY / innerHeight, glow = IWD.tone('--medium-glow');
    F.splat(x, y, 0, -1100, glow.map((v) => v * 0.7), 0.32);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.28; F.splat(x + Math.cos(a) * 0.012, y + Math.sin(a) * 0.012, Math.cos(a) * 520, Math.sin(a) * 260 - 200, [0.06, 0.12, 0.55], 0.08); }
    await IWD.wait(400);
    F.splat(0.46, 0.4, -380, -260, [0.06, 0.1, 0.5], 0.18); F.splat(0.54, 0.4, 380, -260, [0.06, 0.1, 0.5], 0.18);
    await IWD.wait(300);
    // 3) the ink writes the name, whole word, in the calligraphic face, as large as fits 80% of the width
    const probe = document.createElement('canvas').getContext('2d');
    let size = Math.min(innerWidth * (env.small() ? 0.5 : 0.3), innerHeight * 0.36);
    probe.font = `700 ${size}px ${CALLIG()}`; const w = probe.measureText(BRAND_WORD).width;
    if (w > innerWidth * 0.8) size *= (innerWidth * 0.8) / w;
    const word = { text: BRAND_WORD, font: `700 ${size}px ${CALLIG()}`, x: innerWidth / 2, y: innerHeight * 0.47 };
    const wordPts = P.sample([word], env.small() ? 4 : 3);
    await med.writeWord(word.text, word.font, word.x, word.y, { color: glow });
    // 4) the written ink dissolves into particles that re-form as the issue title
    F.params.dyeDiss = 1.6; IWD.sound.page();
    const paper = isPaper(), colors = paper ? [IWD.tone('--medium-paper'), [0.06, 0.08, 0.16]] : [glow.map((v) => Math.min(1, v * 0.75)), [1, 1, 1]];
    const landed = P.morph(wordPts, P.sample(P.linesOf(lines)), { colors, dur: 1900 });
    await IWD.wait(1550); // the real title resolves while the last particles are still landing
    title.style.opacity = '1'; K.reveal(lines, { y: 0, blur: 10, dur: 900, stagger: 120 });
    landed.then(() => P.fade(900));
    await IWD.wait(250);
    body.classList.remove('intro');
    K.reveal(rest, { y: 14, dur: 700, stagger: 80 });
    $$('.dock, .scroll-cue').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 200, fill: 'both' }));
    F.params.dyeDiss = 0.5; F.params.velDiss = 0.35; F.params.curl = 26; med.S.ambient = true; introDone = true;
  }

  // ---------- Signature 3: the magazine opens with scroll ----------
  let mag = null;
  function magazine() {
    const sec = $('#mag'), spread = $('#spread'), hint = $('.mag-hint');
    if (!med.ok) { IWD.magazine.still(spread); return () => {}; }
    if (!mag) mag = IWD.magazine($('#magGl'), spread, sec); else mag.layout();
    if (env.RM) { mag.visible = true; mag.set(1); mag.render(); return () => {}; }
    let lastP = 0;
    const onScroll = () => {
      const r = sec.getBoundingClientRect(); mag.visible = r.bottom > 0 && r.top < innerHeight;
      const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
      if (p !== mag.p) mag.set(p);
      if (lastP < 0.32 && p >= 0.32) IWD.sound.page();
      lastP = p; hint.style.opacity = String(Math.max(0, 1 - p * 5));
    };
    const onMove = (e) => { if (mag.visible && !env.TOUCH) mag.pointer(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5); };
    const tick = () => mag.render();
    addEventListener('scroll', onScroll, { passive: true }); addEventListener('pointermove', onMove, { passive: true }); IWD.ticker.add(tick); onScroll();
    return () => { removeEventListener('scroll', onScroll); removeEventListener('pointermove', onMove); IWD.ticker.remove(tick); mag.visible = false; };
  }

  // ---------- Screen 1: the archive ----------
  screens.archive = {
    enter() {
      const offs = [];
      if (!introDone) intro();
      else { $('#heroTitle').style.opacity = '1'; if (med.ok && !env.RM) { med.S.ambient = true; med.fluid.splat(0.5, 0.52, 0, -600, IWD.tone('--medium-glow').map((v) => v * 0.7), 0.3); } }
      offs.push(K.marquee($('.kinetic')));
      if (med.ok) { // the ink thins as the visitor scrolls away from the hero, so the text below stays calm
        const onScroll = () => { const p = Math.min(1, scrollY / innerHeight); med.S.strength = (isPaper() ? 1.9 : 1) * (1 - p * 0.35); med.S.ambient = !env.RM && introDone && p < 0.9; };
        addEventListener('scroll', onScroll, { passive: true }); offs.push(() => removeEventListener('scroll', onScroll));
      }
      offs.push(magazine());
      offs.push(IWD.chapters($('#chapters')));
      offs.push(IWD.pieces($('#stack'), { next: $('#stackNext'), prev: $('#stackPrev'), count: $('#stackCount') }));
      return () => offs.forEach((f) => f && f());
    },
  };

  // ---------- Screen 2: a piece, on paper ----------
  screens.piece = {
    enter() {
      const t = $('#pTitle'); K.reveal(K.words(t), { y: 24, blur: 12, dur: 1000, stagger: 120, delay: 350 });
      K.reveal($$('.p-meta, .p-head .eyebrow'), { delay: 900 });
      if (med.ok && !env.RM) setTimeout(() => { // one drop of ink lands beside the title, and the paper drinks it
        const r = t.getBoundingClientRect(), k = env.small() ? 0.5 : 1, cx = r.left + r.width / 2, cy = r.bottom + 40;
        med.splat(cx, cy, 0, 300 * k, [0.3, 0.38, 0.9], 0.12 * k); med.splat(cx + 90 * env.fwd, cy + 10, 380 * env.fwd, 120, [0.16, 0.2, 0.55], 0.05 * k); IWD.sound.drop();
      }, 500);
      const fill = $('#readFill'), art = $('.p-body');
      const onScroll = () => { const r = art.getBoundingClientRect(); fill.style.transform = `scaleY(${Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height))})`; };
      addEventListener('scroll', onScroll, { passive: true }); onScroll();
      const offQuote = K.scrubWords($('#pull'));
      // The separator is a drop: when it scrolls into view it bursts into the paper.
      const sep = $('.sep span'); let io = null;
      if (med.ok && !env.RM && 'IntersectionObserver' in window) {
        io = new IntersectionObserver((es) => { if (!es[0].isIntersecting) return; io.disconnect();
          const r = sep.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
          sep.animate([{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 250, easing: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)', fill: 'forwards' });
          med.burst(x, y, [0.25, 0.32, 0.8], 9, 380, 0.03); med.splat(x, y, 0, 0, [0.3, 0.36, 0.85], 0.06); IWD.sound.drop();
        }, { rootMargin: '0px 0px -30% 0px' });
        io.observe(sep);
      }
      // The clap releases a small ink burst.
      const clap = $('#clap'), cn = $('#clapN');
      clap.onclick = () => {
        const on = clap.getAttribute('aria-pressed') !== 'true'; clap.setAttribute('aria-pressed', String(on));
        cn.textContent = String(+cn.textContent + (on ? 1 : -1)); if (!on) return; IWD.sound.drop();
        if (med.ok) { const r = clap.getBoundingClientRect(); med.burst(r.left + r.width / 2, r.top + r.height / 2, [0.3, 0.36, 0.9], 7, 420, 0.03); }
        if (!env.RM) clap.animate([{ transform: 'scale(0.86)' }, { transform: 'scale(1)' }], { duration: 500, easing: IWD.motion.ease.bounce });
      };
      return () => { removeEventListener('scroll', onScroll); offQuote(); io && io.disconnect(); sep.getAnimations().forEach((a) => a.cancel()); };
    },
  };

  // ---------- Screen 3: where is my piece? An ink line flows to the current step ----------
  screens.status = {
    enter() {
      K.reveal($$('.st-head > *'), { delay: 300 });
      K.reveal($$('.tl li'), { y: 20, stagger: 120, delay: 500 });
      const flow = $('.tl-flow'), now = $('.tl li.now .tl-dot'), fill = $('#tlFill'), head = $('#tlDrop');
      const target = () => (now.getBoundingClientRect().top - flow.getBoundingClientRect().top + 12) / flow.getBoundingClientRect().height;
      IWD.tween({ from: 0, to: 1, dur: 1800, delay: 900, ease: IWD.ease.inOutCubic, onUpdate: (p) => {
        const f = target() * p; fill.style.transform = `scaleY(${f})`; head.style.top = `${f * flow.getBoundingClientRect().height - 10}px`;
      } });
      const decide = $('#tlDecide'); decide.classList.remove('go');
      $('#keep').onclick = (e) => { decide.classList.add('go'); IWD.sound.tick(); setTimeout(() => celebrate(e.currentTarget), env.RM ? 0 : 400); };
      return () => closeCeremony(true);
    },
  };

  // ---------- Signature 5: the ceremony. Ember particles gather into the author's name. ----------
  let lastTrigger = null;
  async function celebrate(trigger) {
    lastTrigger = trigger;
    const dlg = $('#ceremony'), name = $('#cName'), rest = $$('.c-lab, .c-sub, #cClose', dlg);
    dlg.hidden = false; IWD.sound.chime();
    if (P.ok && !env.RM) {
      dlg.classList.add('particles'); $('#medium').classList.add('top');
      rest.forEach((el) => (el.style.opacity = '0'));
      const d = $('#tlDecide .tl-dot').getBoundingClientRect();
      const from = { x: d.left + 12, y: Math.min(innerHeight - 40, Math.max(40, d.top + 12)), r: 40 };
      const paper = isPaper(), ember = IWD.tone('--medium-ember');
      med.S.tone = ember;
      const landed = P.morph(from, P.sample(P.linesOf([name])), { colors: paper ? [[0.69, 0.27, 0.07], [0.1, 0.12, 0.2]] : [[1, 0.57, 0.25], [1, 1, 1]], scatter: 1.3, dur: 2100 });
      setTimeout(() => med.burst(innerWidth / 2, innerHeight / 2, ember.map((v) => v * 0.6), 12, 700, 0.06), 1600);
      await IWD.wait(1900);
      if (dlg.hidden) return;
      dlg.classList.remove('particles');
      name.animate([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 600, fill: 'both' });
      K.reveal(rest, { delay: 200, stagger: 100 });
      await landed; P.fade(900).then(() => $('#medium').classList.remove('top'));
    } else {
      K.reveal([name].concat(rest), { stagger: 0 });
    }
    $('#cClose').focus({ preventScroll: true });
  }
  function closeCeremony(silent) {
    const dlg = $('#ceremony'); if (dlg.hidden) return;
    dlg.hidden = true; dlg.classList.remove('particles'); $('#medium').classList.remove('top'); P.stop();
    if (med.ok) { med.S.tone = IWD.tone('--medium-tone'); med.fluid.params.dyeDiss = 2.5; setTimeout(() => applyScene(current), 1200); }
    if (!silent && lastTrigger) lastTrigger.focus({ preventScroll: true });
  }
  $('#cClose').onclick = () => closeCeremony();
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCeremony(); });

  // ---------- Chrome: sound (off by default), replay, phone preview ----------
  const sb = $('#soundBtn');
  sb.onclick = () => { const on = !IWD.sound.on; IWD.sound.set(on); sb.setAttribute('aria-pressed', String(on)); if (on) IWD.sound.drop(); };
  $('#replayBtn').onclick = () => { introDone = false; current === 'archive' ? show('archive') : go('archive'); };
  const deviceBtn = $('#deviceBtn'), device = $('#device'), frame = $('#deviceFrame');
  deviceBtn.onclick = () => {
    const on = device.hidden; device.hidden = !on; deviceBtn.setAttribute('aria-pressed', String(on));
    if (on) { const u = new URL(location.href); u.searchParams.set('embed', '1'); u.hash = current; frame.src = u.href; } else frame.removeAttribute('src');
  };
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {
    pill($('.dock-screens'), $('.dock-screens [aria-current="page"]'), true);
    if (current === 'archive') { if (mag) { mag.layout(); if (env.RM) mag.render(); } else if (!med.ok) IWD.magazine.still($('#spread')); }
  }, 150); });

  // ---------- Start, after fonts: the canvas word, the cover and the particles must use the real faces ----------
  const start = (location.hash || '#archive').slice(1);
  const fontsReady = document.fonts
    ? Promise.all([document.fonts.load(`700 80px ${CALLIG()}`, BRAND_WORD), document.fonts.ready]).catch(() => {})
    : Promise.resolve();
  const ready = fontsReady.then(() => {
    const asked = new URLSearchParams(location.search).get('theme'); // ?theme=day|night wins (the recorder uses it)
    setTheme(asked === 'day' || asked === 'night' ? asked : matchMedia('(prefers-color-scheme: light)').matches ? 'day' : 'night');
    if (start !== 'archive') introDone = true;
    show(screens[start] ? start : 'archive');
  });
  window.__mockup = { go, ready, screens: Object.keys(screens), get current() { return current; }, get fps() { return IWD.fps; }, get gl() { return med.ok; }, get rm() { return env.RM; }, get quality() { return IWD.quality.level; } };
})();
