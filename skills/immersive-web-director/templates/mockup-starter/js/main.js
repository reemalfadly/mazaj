// main.js: screens, the intro ceremony of the hero, and the mockup chrome
// (screen switcher, day/night, phone/desktop, sound, replay). window.__mockup is what tools/record.mjs drives.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, $ = IWD.$, $$ = IWD.$$, K = IWD.kinetic, med = IWD.medium;
  const html = document.documentElement, body = document.body;

  // ---------- Theme: follows the OS first, then the toggle ----------
  const themeBtn = $('#themeBtn');
  function setTheme(t) {
    html.dataset.theme = t; themeBtn.setAttribute('aria-pressed', String(t === 'night'));
    applyScene(current);
  }
  themeBtn.onclick = () => setTheme(html.dataset.theme === 'night' ? 'day' : 'night');

  // ---------- The sliding pill: leading edge 360ms power3.out, trailing edge 550ms power3.inOut ----------
  function pill(container, target, instant) {
    const ind = container.querySelector('.pill-ind'); if (!ind || !target) return;
    // If the row overflows (small phones), a sliding pill would point at the wrong place: fall back to a static highlight.
    const overflow = container.scrollWidth > container.clientWidth + 2;
    container.classList.toggle('pill-static', overflow); ind.style.opacity = overflow ? '0' : '1';
    if (overflow) { target.scrollIntoView({ block: 'nearest', inline: 'center' }); return; }
    const cr = container.getBoundingClientRect(), tr = target.getBoundingClientRect();
    const a = tr.left - cr.left + container.scrollLeft, b = a + tr.width;
    const st = ind._st || (ind._st = { a, b });
    const apply = () => { ind.style.left = st.a + 'px'; ind.style.width = st.b - st.a + 'px'; };
    if (instant || env.RM) { st.a = a; st.b = b; apply(); return; }
    const right = a > st.a; // moving right: the right edge leads
    const a0 = st.a, b0 = st.b;
    IWD.tween({ from: a0, to: a, dur: right ? 550 : 360, ease: right ? IWD.ease.inOut3 : IWD.ease.out3, onUpdate: (v) => { st.a = v; apply(); } });
    IWD.tween({ from: b0, to: b, dur: right ? 360 : 550, ease: right ? IWD.ease.out3 : IWD.ease.inOut3, onUpdate: (v) => { st.b = v; apply(); } });
  }

  // ---------- Screens ----------
  const screens = {};
  let current = null, cleanup = [];
  const modeOf = (name) => $('#s-' + name).dataset.mode;

  // Tell the medium what this screen wants. Paper = light page that drinks pigment.
  function applyScene(name) {
    if (!name) return;
    const paper = modeOf(name) === 'paper' || html.dataset.theme === 'day';
    body.dataset.mode = paper ? 'paper' : 'night';
    $('meta[name="theme-color"]').content = getComputedStyle(body).getPropertyValue('--bg').trim();
    if (!med.ok) return;
    Object.assign(med.S, {
      paper: paper ? 1 : 0, strength: paper ? 1.9 : 1, trail: paper ? 0.55 : 1,
      tone: IWD.tone('--medium-tone'), pigment: IWD.tone('--medium-paper'),
    });
    med.fluid.params.dyeDiss = paper ? 0.7 : 0.9;
  }

  function show(name) {
    cleanup.forEach((f) => f && f()); cleanup = [];
    if (med.ok) { med.S.ambient = false; med.S.mask = null; med.clear(); }
    $$('.screen').forEach((s) => (s.hidden = s.id !== 's-' + name));
    current = name; body.dataset.screen = name;
    applyScene(name);
    scrollTo(0, 0);
    try { history.replaceState(null, '', location.pathname + location.search + '#' + name); } catch (e) { /* some browsers refuse this on file:// */ }
    const dock = $('.dock-screens');
    $$('button', dock).forEach((b) => (b.dataset.go === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    pill(dock, $(`button[data-go="${name}"]`, dock));
    const r = screens[name].enter(); if (r) cleanup.push(r);
  }
  function go(name, at) {
    if (!screens[name]) return;
    if (name === current) { scrollTo({ top: 0, behavior: env.RM ? 'auto' : 'smooth' }); return; }
    return IWD.transition(() => show(name), at);
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-go]'); if (!a) return;
    e.preventDefault(); go(a.dataset.go, { x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2 });
  });

  // ---------- Screen 1: the hero intro (drop -> ripple -> the medium writes the brand word -> the title resolves) ----------
  let introDone = false;
  async function intro() {
    const title = $('#heroTitle'), lines = $$('.ln', title), rest = $$('.hero-copy .reveal');
    if (env.RM || !med.ok) { // the still version: everything present, the medium (if any) as a composed still
      introDone = true;
      if (med.ok) med.still();
      K.reveal([...lines, ...rest], { stagger: 0 });
      return;
    }
    body.classList.add('intro');
    title.style.opacity = '0';
    med.fluid.params.dyeDiss = 0.12; med.fluid.params.velDiss = 0.5; med.fluid.params.curl = 32;
    const hitY = innerHeight * 0.46, drop = $('.drop');
    await IWD.wait(350);
    // 1) The drop falls (800ms, accelerating) and stretches.
    drop.style.opacity = '1';
    await drop.animate([{ transform: 'translateY(0) scaleY(1)' }, { transform: `translateY(${hitY + 40}px) scaleY(1.5)` }], { duration: 800, easing: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)', fill: 'forwards' }).finished;
    drop.style.opacity = '0'; IWD.sound.drop();
    // 2) Impact: ripples + a radial bloom of the medium.
    $$('.ripples i').forEach((r, i) => r.animate([{ transform: 'scale(0.2)', opacity: 0.9 }, { transform: `scale(${4 + i * 1.6})`, opacity: 0 }], { duration: 1600 + i * 300, delay: i * 120, easing: 'cubic-bezier(0.215, 0.61, 0.355, 1)' }));
    const x = 0.5, y = 1 - hitY / innerHeight, F = med.fluid, glow = IWD.tone('--medium-glow');
    F.splat(x, y, 0, -1100, glow.map((v) => v * 0.7), 0.32);
    for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.28; F.splat(x + Math.cos(a) * 0.012, y + Math.sin(a) * 0.012, Math.cos(a) * 520, Math.sin(a) * 260 - 200, [0.06, 0.12, 0.55], 0.08); }
    await IWD.wait(450);
    F.splat(0.46, 0.4, -380, -260, [0.06, 0.1, 0.5], 0.18); F.splat(0.54, 0.4, 380, -260, [0.06, 0.1, 0.5], 0.18);
    await IWD.wait(350);
    // 3) The medium writes the brand word (whole word, browser-shaped). METAPHOR HOOK: the word and its face.
    // Size the word to the screen: as large as it can be while staying within 80% of the width.
    const fam = getComputedStyle(title).fontFamily, probe = document.createElement('canvas').getContext('2d');
    let size = Math.min(innerWidth * (env.small() ? 0.5 : 0.3), innerHeight * 0.36);
    probe.font = `700 ${size}px ${fam}`; const w = probe.measureText(BRAND_WORD).width;
    if (w > innerWidth * 0.8) size *= (innerWidth * 0.8) / w;
    await med.writeWord(BRAND_WORD, `700 ${size}px ${fam}`, innerWidth / 2, innerHeight * 0.47);
    // 4) The title resolves line by line from blur; the rest follows.
    F.params.dyeDiss = 1.6; IWD.sound.page();
    title.style.opacity = '1';
    K.reveal(lines, { y: 0, blur: 10, dur: 900, stagger: 120 });
    await IWD.wait(500);
    body.classList.remove('intro');
    K.reveal(rest, { y: 14, dur: 700, stagger: 80 });
    $$('.dock, .scroll-cue').forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 800, delay: 200, fill: 'both' }));
    F.params.dyeDiss = 0.5; F.params.velDiss = 0.35; F.params.curl = 26; med.S.ambient = true; introDone = true;
  }
  const BRAND_WORD = document.title; // METAPHOR HOOK: the word the medium writes in the hero

  screens.intro = {
    enter() {
      const offs = [];
      if (!introDone) intro();
      else if (med.ok && !env.RM) { med.S.ambient = true; med.fluid.splat(0.5, 0.52, 0, -600, IWD.tone('--medium-glow').map((v) => v * 0.7), 0.3); }
      offs.push(K.marquee($('.kinetic')));
      // The medium thins out as the visitor scrolls away from the hero, so the text below stays calm.
      if (med.ok) {
        const onScroll = () => { const p = Math.min(1, scrollY / innerHeight); med.S.strength = 1 - p * 0.35; med.S.ambient = !env.RM && introDone && p < 0.9; };
        addEventListener('scroll', onScroll, { passive: true }); offs.push(() => removeEventListener('scroll', onScroll));
      }
      offs.push(IWD.stack($('#stack'), { next: $('#stackNext'), prev: $('#stackPrev'), count: $('#stackCount') }));
      return () => offs.forEach((f) => f && f());
    },
  };

  // ---------- Screen 2: detail on paper ----------
  screens.detail = {
    enter() {
      const t = $('#dTitle'); K.reveal(K.words(t), { y: 24, blur: 12, dur: 1000, stagger: 120, delay: 350 });
      if (med.ok && !env.RM) setTimeout(() => { // a single drop of pigment lands beside the title
        const r = t.getBoundingClientRect(); med.splat(r.left + r.width / 2, r.bottom + 40, 0, 300, [0.3, 0.38, 0.9], 0.12); IWD.sound.drop();
      }, 500);
      const fill = $('#readFill'), art = $('.d-body');
      const onScroll = () => { const r = art.getBoundingClientRect(); const p = Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height)); fill.style.transform = `scaleY(${p})`; };
      addEventListener('scroll', onScroll, { passive: true }); onScroll();
      const off = K.scrubWords($('#pull'));
      return () => { removeEventListener('scroll', onScroll); off(); };
    },
  };

  // ---------- Screen 3: the ceremony ----------
  screens.moment = {
    enter() {
      K.reveal($$('#s-moment .m-wrap > *'), { delay: 300 });
      $('#celebrate').onclick = (e) => celebrate(e.currentTarget);
      return () => closeCeremony();
    },
  };
  async function celebrate(btn) {
    const dlg = $('#ceremony'), name = $('#cName'); dlg.hidden = false;
    const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    IWD.sound.chime();
    const rest = $$('.c-lab, .c-sub, #cClose', dlg);
    if (IWD.ceremony.ok && !env.RM) {
      dlg.classList.add('particles'); $('#medium').classList.add('top');
      rest.forEach((el) => (el.style.opacity = '0'));
      // Night: light particles that glow. Paper: dark pigment particles, or they vanish on the light page.
      const paper = med.S.paper > 0.5;
      const cA = paper ? IWD.tone('--medium-paper') : IWD.tone('--medium-glow').map((v) => Math.min(1, v));
      const done = IWD.ceremony.play(name, x, y, cA, paper ? [0.06, 0.08, 0.16] : [1, 1, 1]);
      setTimeout(() => med.burst(innerWidth / 2, innerHeight / 2, IWD.tone('--medium-tone'), 12, 700, 0.06), 1600);
      await IWD.wait(2000);
      dlg.classList.remove('particles');
      name.animate([{ opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 600, fill: 'both' });
      K.reveal(rest, { delay: 200 });
      await done; $('#medium').classList.remove('top');
    } else {
      K.reveal([name, ...rest], { stagger: 0 });
    }
    $('#cClose').focus({ preventScroll: true });
  }
  function closeCeremony() {
    const dlg = $('#ceremony'); if (dlg.hidden) return;
    dlg.hidden = true; dlg.classList.remove('particles'); $('#medium').classList.remove('top');
    IWD.ceremony.stop && IWD.ceremony.stop(); $('#celebrate').focus({ preventScroll: true });
  }
  $('#cClose').onclick = closeCeremony;
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCeremony(); });

  // ---------- Chrome: sound (off by default), replay, phone/desktop ----------
  const sb = $('#soundBtn');
  sb.onclick = () => { const on = !IWD.sound.on; IWD.sound.set(on); sb.setAttribute('aria-pressed', String(on)); if (on) IWD.sound.drop(); };
  $('#replayBtn').onclick = () => { introDone = false; current === 'intro' ? show('intro') : go('intro'); };
  const deviceBtn = $('#deviceBtn'), device = $('#device'), frame = $('#deviceFrame');
  deviceBtn.onclick = () => {
    const on = device.hidden; device.hidden = !on; deviceBtn.setAttribute('aria-pressed', String(on));
    if (on) { const u = new URL(location.href); u.searchParams.set('embed', '1'); u.hash = current; frame.src = u.href; } else frame.removeAttribute('src');
  };

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => pill($('.dock-screens'), $('.dock-screens [aria-current="page"]'), true), 150); });

  // ---------- Start (after fonts, so measured text and the canvas word use the real face) ----------
  const start = (location.hash || '#intro').slice(1);
  const ready = (document.fonts ? document.fonts.ready : Promise.resolve()).catch(() => {}).then(() => {
    // ?theme=day|night wins (the recorder uses it); otherwise follow the operating system.
    const asked = new URLSearchParams(location.search).get('theme');
    setTheme(asked === 'day' || asked === 'night' ? asked : matchMedia('(prefers-color-scheme: light)').matches ? 'day' : 'night');
    if (start !== 'intro') introDone = true;
    show(screens[start] ? start : 'intro');
  });
  window.__mockup = { go, ready, screens: Object.keys(screens), get current() { return current; }, get fps() { return IWD.fps; }, get gl() { return med.ok; }, get rm() { return env.RM; }, get quality() { return IWD.quality.level; } };
})();
