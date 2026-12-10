// main.js: the five screens and the mockup chrome (screen switcher, day/night, phone/desktop, sound, replay).
// window.__mockup is what tools/record.mjs drives.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, $ = IWD.$, $$ = IWD.$$, E = IWD.ease, S = IWD.sound, C = IWD.copy, astro = IWD.astro;
  const html = document.documentElement, body = document.body, D = IWD.D;
  const burst = (...a) => IWD.dust.burst(...a);
  const centre = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  // WAAPI shorthand. Reduced motion: jump to the last keyframe.
  const anim = (el, kf, o = {}) => (el ? el.animate(kf, { fill: 'both', easing: 'cubic-bezier(0.2, 0, 0, 1)', ...o, duration: env.RM ? 0 : o.duration || 600, delay: env.RM ? 0 : o.delay || 0 }) : null);
  const EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)', IN2 = 'cubic-bezier(0.55, 0.055, 0.675, 0.19)', INOUT2 = 'cubic-bezier(0.45, 0, 0.55, 1)', BACK = 'cubic-bezier(0.34, 1.8, 0.64, 1)';
  const rise = (els, o = {}) => (typeof els === 'string' ? $$(els) : [].concat(els)).forEach((el, i) => anim(el, [{ opacity: 0, transform: `translateY(${o.y ?? 14}px)`, filter: `blur(${o.blur ?? 6}px)` }, { opacity: 1, transform: 'none', filter: 'blur(0px)' }], { duration: o.dur || 800, delay: (o.delay || 0) + i * (o.stagger ?? 100), easing: EXPO, fill: 'backwards' })); // backwards: afterwards the element's own CSS (e.g. a disabled button's opacity) applies again
  const clear = (sel) => $$(sel).forEach((el) => el.getAnimations().forEach((a) => a.cancel()));

  // ---------- Emblems and the wax seal, drawn once ----------
  const embLight = IWD.art.emblemURL('#e9b48e'), embDark = IWD.art.emblemURL('#8f5124', 3.4), embWax = IWD.art.emblemURL('#ffd9e6', 3.4);
  $$('.emb-light').forEach((i) => (i.src = embLight)); $$('.emb-dark').forEach((i) => (i.src = embDark));
  const blob = (() => { // a wobbly wax outline: a circle with three layered sine ripples. METAPHOR HOOK: the seal shape
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128); g.beginPath();
    for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2, r = 112 + Math.sin(a * 5) * 5 + Math.sin(a * 11 + 1) * 4 + Math.sin(a * 17) * 2.5; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.fill(); return c.toDataURL();
  })();
  $$('.seal-half').forEach((h) => { h.style.webkitMaskImage = h.style.maskImage = `url(${blob})`; });
  $('#seal').style.setProperty('--emb', `url(${embWax})`);

  // ---------- The stage: one WebGL renderer that moves between slots ----------
  let stage = null, GL = false;
  const host = $('#stageHost');
  let hostVisible = false;
  new IntersectionObserver((es) => es.forEach((e) => (hostVisible = e.isIntersecting)), { threshold: 0.01 }).observe(host);
  new ResizeObserver(() => { const r = host.getBoundingClientRect(); if (GL && r.width > 0) stage.size(r.width, r.height); }).observe(host);
  function makeStage() {
    if (!env.noGL) { try { stage = new IWD.Stage($('#stage')); GL = true; } catch (e) { console.warn('[mockup] WebGL unavailable, showing the still card.', e.message); } }
    if (!GL) html.classList.add('no-gl');
  }
  function cssCard(code) { // the no-WebGL card: the same procedural art, flattened
    const a = new IWD.art.CardArt('founder', IWD.art.cardData('founder', +code));
    $('.cc-front').style.backgroundImage = `url(${a.color.toDataURL()})`; $('.cc-back').style.backgroundImage = `url(${a.back.color.toDataURL()})`;
  }
  function mount(slotName, mode) {
    const slot = $(`[data-slot="${slotName}"]`); if (!slot) return;
    slot.appendChild(host); host.style.display = 'block';
    if (GL) { const r = host.getBoundingClientRect(); stage.size(r.width, r.height); stage.setMode(mode); stage.flip = 0; }
    else $('#cssCard').style.setProperty('--flip', '0deg');
  }
  const founder = () => stage.cards.founder;
  function setCard(code, { num = 1, name = 1 } = {}) {
    if (!GL) { cssCard(code); return; }
    const c = founder(); c.art.data.big = code; c.art.data.seat = +code; c.refreshBack(); c.art.prog.num = num; c.art.prog.name = name; c.refresh();
  }
  // The pointer tilts the card (and the phone's tilt does, where the browser allows it).
  addEventListener('pointermove', (e) => {
    const x = (e.clientX / innerWidth) * 2 - 1, y = (e.clientY / innerHeight) * 2 - 1;
    if (GL) stage.setPointer(x, y);
    else { const cc = $('#cssCard'); cc.style.setProperty('--ry', `${x * (env.RM ? 5 : 14)}deg`); cc.style.setProperty('--rx', `${-y * (env.RM ? 4 : 10)}deg`); $('.cc-sheen').style.setProperty('--sx', `${50 + x * 40}%`); }
  }, { passive: true });
  addEventListener('deviceorientation', (e) => { if (e.gamma == null || !GL) return; stage.setPointer(Math.max(-1, Math.min(1, e.gamma / 30)), Math.max(-1, Math.min(1, (e.beta - 45) / 30))); });
  // Flip: drag the card sideways, or press the flip button (keyboard and screen readers).
  let flipped = false;
  function flip() {
    flipped = !flipped; S.paper();
    if (GL) { const from = stage.flip, to = flipped ? Math.PI : 0; IWD.tween({ from, to, dur: 1100, ease: E.inOut3, onUpdate: (v) => (stage.flip = v) }); }
    else $('#cssCard').style.setProperty('--flip', flipped ? '180deg' : '0deg');
  }
  (() => { let d = null; host.addEventListener('pointerdown', (e) => { if (!GL || /tilt/.test(stage.mode)) d = e.clientX; });
    addEventListener('pointerup', (e) => { if (d === null) return; if (Math.abs(e.clientX - d) > 50) flip(); d = null; }); })();
  $('#flipBtn').onclick = flip;
  IWD.ticker.add((t, dt) => { if (GL) { stage.visible = hostVisible && host.style.display !== 'none' && host.offsetParent !== null; stage.render(dt); } });

  // ---------- Engraving a heading: each whole line is uncovered behind a burin of light, from the reading start ----------
  function engrave(root, delay = 0) {
    $$('.engrave-lines .ln', root).forEach((ln, i) => {
      if (env.RM) return;
      let b = $('.burin', ln); if (!b) { b = document.createElement('i'); b.className = 'burin'; ln.appendChild(b); }
      const side = env.rtl ? 'right' : 'left', hidden = env.rtl ? 'inset(-10% 0% -10% 100%)' : 'inset(-10% 100% -10% 0%)';
      const o = { duration: 1100, delay: delay + i * 320, easing: INOUT2 };
      anim(ln, [{ clipPath: hidden }, { clipPath: 'inset(-10% 0% -10% 0%)' }], o);
      anim(b, [{ [side]: '0%', opacity: 1, easing: INOUT2 }, { [side]: '100%', opacity: 1, offset: 1100 / 1400 }, { [side]: '100%', opacity: 0 }], { ...o, duration: 1400, easing: 'linear' }); // the tool travels with the cut, then lifts
    });
  }
  const engraveEl = (el, delay) => { // one element (a plate name), clipped from the reading start
    const hidden = env.rtl ? 'inset(-20% 0 -20% 100%)' : 'inset(-20% 100% -20% 0)';
    return anim(el, [{ clipPath: hidden }, { clipPath: 'inset(-20% 0 -20% 0)' }], { duration: 900, delay, easing: INOUT2 });
  };

  // ---------- The sliding pill under the current screen: leading edge 360 ms, trailing edge 550 ms ----------
  function pill(container, target, instant) {
    const ind = container.querySelector('.pill-ind'); if (!ind || !target) return;
    const overflow = container.scrollWidth > container.clientWidth + 2;
    container.classList.toggle('pill-static', overflow); ind.style.opacity = overflow ? '0' : '1';
    if (overflow) { target.scrollIntoView({ block: 'nearest', inline: 'center' }); return; }
    const cr = container.getBoundingClientRect(), tr = target.getBoundingClientRect();
    const a = tr.left - cr.left + container.scrollLeft, b = a + tr.width, st = ind._st || (ind._st = { a, b });
    const apply = () => { ind.style.left = st.a + 'px'; ind.style.width = st.b - st.a + 'px'; };
    if (instant || env.RM) { st.a = a; st.b = b; apply(); return; }
    const right = a > st.a, a0 = st.a, b0 = st.b;
    IWD.tween({ from: a0, to: a, dur: right ? 550 : 360, ease: right ? E.inOut3 : E.out3, onUpdate: (v) => { st.a = v; apply(); } });
    IWD.tween({ from: b0, to: b, dur: right ? 360 : 550, ease: right ? E.out3 : E.inOut3, onUpdate: (v) => { st.b = v; apply(); } });
  }

  // ---------- Screens ----------
  const screens = {};
  let current = null, cleanup = [], chosen = String(astro.MINE).padStart(3, '0');
  const applyChosen = () => $$('[data-seatcode]').forEach((e) => (e.textContent = e.dataset.seatcode.replace('#', chosen)));
  function show(name) {
    cleanup.forEach((f) => f && f()); cleanup = [];
    $$('.screen').forEach((s) => (s.hidden = s.id !== 's-' + name));
    current = name; body.dataset.screen = name;
    host.style.display = 'none'; body.appendChild(host); if (GL) stage.visible = false;
    scrollTo(0, 0);
    try { history.replaceState(null, '', location.pathname + location.search + '#' + name); } catch (e) { /* file:// may refuse */ }
    const dock = $('.dock-screens');
    $$('button', dock).forEach((b) => (b.dataset.go === name ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    pill(dock, $(`button[data-go="${name}"]`, dock));
    const off = screens[name].enter(); if (off) cleanup.push(off);
  }
  function go(name) {
    if (!screens[name]) return;
    if (name === current) { scrollTo({ top: 0, behavior: env.RM ? 'auto' : 'smooth' }); return; }
    return IWD.transition(() => show(name));
  }
  document.addEventListener('click', (e) => { const a = e.target.closest('[data-go]'); if (!a) return; e.preventDefault(); go(a.dataset.go); });

  // ======== 1. The invitation ========
  screens.invite = {
    enter() {
      const st = $('#invStage'), letter = $('#letter'), env_ = $('#envelope'), seal = $('#seal');
      st.hidden = false; letter.hidden = true; delete seal.dataset.open;
      clear('#s-invite *'); $('.env-flap').style.zIndex = 5;
      $('.inv-light').classList.toggle('on', env.RM);
      seal.onclick = () => this.open();
      if (env.RM) return;
      // Arrival: the room light rises, the envelope lands out of blur, the wax is pressed (thump, splash, sparks, a small bounce).
      const tl = IWD.timeline()
        .call(() => anim($('.inv-light'), [{ opacity: 0 }, { opacity: 1 }], { duration: 1600 }), 0)
        .call(() => anim(env_, [{ transform: 'translateY(140px) rotateX(28deg)', opacity: 0, filter: 'blur(10px)' }, { transform: 'none', opacity: 1, filter: 'blur(0px)' }], { duration: 1600, easing: EXPO }), 200)
        .call(() => rise('.env-face > *', { y: 8, blur: 0, dur: 700, stagger: 120 }), 1000)
        .call(() => anim(seal, [{ transform: 'translateY(-160px) scale(2.4)', opacity: 0, filter: 'blur(8px)' }, { transform: 'scale(0.9)', opacity: 1, filter: 'blur(0px)' }], { duration: 550, easing: IN2 }), 1600)
        .call(() => {
          S.seal(); burst(...centre(seal), 40, 4);
          anim($('.seal-splash'), [{ transform: 'scale(0.6)', opacity: 0.9 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 900 });
          env_.animate([{ transform: 'translateY(6px)' }, { transform: 'translateY(-2px)' }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
          anim(seal, [{ transform: 'scale(0.9)' }, { transform: 'scale(1)' }], { duration: 500, easing: BACK });
        }, 2150)
        .call(() => anim($('#invHint'), [{ opacity: 0 }, { opacity: 1 }], { duration: 800 }), 2900);
      tl.play(); $('#invHint').style.opacity = 0;
      return () => tl.kill();
    },
    // The ceremony of opening: the wax cracks in two, the flap turns, the letter rises, the envelope falls away.
    open() {
      const st = $('#invStage'), letter = $('#letter'), seal = $('#seal');
      if (seal.dataset.open) return; seal.dataset.open = '1';
      S.crack(); burst(...centre(seal), 30, 3);
      const showLetter = () => {
        st.hidden = true; letter.hidden = false; scrollTo(0, 0);
        anim($('.paper'), [{ transform: 'translateY(60px) scale(0.94)', opacity: 0, filter: 'blur(10px)' }, { transform: 'none', opacity: 1, filter: 'blur(0px)' }], { duration: 1100, easing: EXPO });
        rise('.l-head, .l-to, .l-body p, .l-sign, .l-act, .l-foot', { delay: 250, stagger: 110 });
        $('.l-act .btn-accent').focus({ preventScroll: true });
      };
      if (env.RM) { showLetter(); return; }
      IWD.timeline()
        .call(() => { anim($('#invHint'), [{ opacity: 1 }, { opacity: 0 }], { duration: 200 });
          anim($('.seal-half.a'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(-26px, 18px) rotate(-32deg)', opacity: 0 }], { duration: 700, easing: IN2 });
          anim($('.seal-half.b'), [{ transform: 'none', opacity: 1 }, { transform: 'translate(26px, 22px) rotate(28deg)', opacity: 0 }], { duration: 700, easing: IN2 });
          anim($('.seal-text'), [{ opacity: 1 }, { opacity: 0 }], { duration: 300 }); }, 0)
        .call(() => anim($('.env-flap'), [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(180deg)' }], { duration: 800, easing: INOUT2 }), 300)
        .call(() => { $('.env-flap').style.zIndex = 1; S.paper(); }, 700)
        .call(() => anim($('.env-letter'), [{ transform: 'none' }, { transform: 'translateY(-62%)' }], { duration: 800, easing: EXPO }), 850)
        .call(() => anim($('#envelope'), [{ transform: 'none', opacity: 1, filter: 'blur(0px)' }, { transform: 'translateY(80px) scale(1.18)', opacity: 0, filter: 'blur(6px)' }], { duration: 600, easing: IN2 }), 1450)
        .call(showLetter, 2000)
        .play();
    },
  };

  // ======== 2. The club ========
  screens.club = {
    enter() {
      const offs = [];
      mount('hero', 'hero');
      engrave($('#s-club'), D(400));
      rise('#s-club .hero .fade', { delay: D(1200) });
      if (GL) { // the room lights come up on the two cards
        const L = { k: env.RM ? 1 : 0.3 }; stage.setLight(L.k);
        if (!env.RM) IWD.tween({ from: 0.3, to: 1, dur: 2200, delay: 300, ease: E.inOut2, onUpdate: (k) => stage.setLight(k) });
      }
      // The astrolabe: scroll turns the rete and the sheen, and lights the taken seats one by one; yours last, with sparks.
      const svg = astro.build($('#astroClub'), false), sheen = $('#astroClub .dial-sheen'), rete = $('.rete', svg);
      const taken = astro.SEATS.filter((s) => s.state === 'taken').map((s) => $(`.seat[data-n="${s.n}"]`, svg)), mine = $('.seat.s-mine', svg);
      if (env.RM) { rete.style.transform = 'rotate(40deg)'; sheen.style.setProperty('--sa', '80deg'); }
      else {
        svg.classList.add('unlit'); taken.forEach((t) => t.classList.remove('lit')); mine.classList.remove('lit');
        let lastLit = 0; const majlis = $('#majlis');
        const onScroll = () => {
          const r = majlis.getBoundingClientRect(), sticky = r.height > innerHeight * 1.5;
          const p = Math.max(0, Math.min(1, sticky ? -r.top / (r.height - innerHeight) : ((innerHeight - r.top) / (innerHeight + r.height)) * 1.4));
          rete.style.transform = `rotate(${p * 140}deg)`; sheen.style.setProperty('--sa', `${30 + p * 260}deg`);
          const n = Math.floor(p * 1.5 * taken.length);
          taken.forEach((t, i) => t.classList.toggle('lit', i < n));
          if (n > lastLit && n <= taken.length) S.tick();
          lastLit = n;
          const m = p > 0.72;
          if (m && !mine.classList.contains('lit')) { mine.classList.add('lit'); burst(...centre(mine), 30, 3); S.shimmer(); } else if (!m) mine.classList.remove('lit');
        };
        addEventListener('scroll', onScroll, { passive: true }); onScroll(); offs.push(() => removeEventListener('scroll', onScroll));
      }
      // The ledger: each rule is engraved when it scrolls in.
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); rise($$('h3, p', e.target), { y: 12, blur: 0, dur: 700, stagger: 80 }); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
      $$('.ledger li').forEach((li) => { li.classList.remove('in'); io.observe(li); });
      offs.push(() => io.disconnect());
      return () => offs.forEach((f) => f());
    },
  };

  // ======== 3. Choose a seat ========
  let seatDial = null;
  screens.seat = {
    enter() {
      const el = $('#astroSeat'), reserve = $('#reserve'), agree = $('#agree');
      const engraveCard = (code) => { // the burin cuts the new number into the card
        if (!GL) { cssCard(code); return; }
        const c = founder(); setCard(code, { num: 0 });
        if (env.RM) { setCard(code); return; }
        S.sizzle(0.6);
        IWD.tween({ from: 0, to: 1, dur: 700, ease: E.linear, onUpdate: (p) => { c.art.prog.num = p; c.refresh(); stage.headAt('num', p); } }).then(() => (stage.hot.visible = false));
        IWD.tween({ from: 1, to: 0, dur: 900, onUpdate: (k) => (stage.hot.material.uniforms.uK.value = k) });
      };
      const readout = (st, ok) => {
        $('#roNum').textContent = st.code; $('#roCat').textContent = astro.CAT()[st.cat];
        const s = $('#roState'); s.textContent = ok ? C('stFree') : astro.stateText(st.state); s.classList.toggle('bad', !ok);
        reserve.textContent = ok ? `${C('reserve')} ${st.code}` : C('reserveNo'); reserve.dataset.ok = ok ? '1' : ''; reserve.disabled = !(ok && agree.checked);
      };
      seatDial = seatDial || astro.dial(el, {
        onPass: (st) => { S.tick(); $('#roNum').textContent = st.code; $('#roCat').textContent = astro.CAT()[st.cat]; },
        onPick: (st, ok, from) => {
          readout(st, ok);
          if (from === 'init') return;
          if (ok) { S.tick(); engraveCard(st.code); }
          else { S.thud(); anim($('.readout'), [{ transform: 'none' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], { duration: 360, fill: 'none' }); } // error: the detent refuses
        },
      });
      agree.checked = false;
      agree.onchange = () => { reserve.disabled = !(agree.checked && reserve.dataset.ok); };
      reserve.onclick = () => { chosen = astro.SEATS[seatDial.sel - 1].code; applyChosen(); go('reveal'); };
      seatDial.pick(astro.MINE, 'init');
      mount('seat', 'tilt');
      if (GL) { stage.setLight(1); setCard(chosen = '047'); } else cssCard('047');
      applyChosen();
      if (env.RM) { seatDial.setAli(astro.seatAngle(astro.MINE)); return; }
      // Entry: the dial turns into place out of blur, the seats ripple out from yours, the alidade finds your number.
      anim(el, [{ transform: 'rotate(-40deg) scale(0.86)', opacity: 0, filter: 'blur(12px)' }, { transform: 'none', opacity: 1, filter: 'blur(0px)' }], { duration: 1600, easing: EXPO });
      $$('.seat', seatDial.svg).forEach((g) => { const d = Math.min(Math.abs(+g.dataset.n - astro.MINE), 100 - Math.abs(+g.dataset.n - astro.MINE)); anim(g, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 400 + d * 12 }); });
      const target = astro.seatAngle(astro.MINE);
      IWD.tween({ from: target - 160, to: target, dur: 2000, delay: 500, ease: E.inOut3, onUpdate: (v) => seatDial.setAli(v) });
      engrave($('#s-seat'), 300);
      rise('.ch-side > :not(h1)', { delay: 500, stagger: 70 });
      const t = setTimeout(() => engraveCard('047'), 1400);
      return () => clearTimeout(t);
    },
  };

  // ======== 4. The card: the admission ceremony ========
  let ceremonyTl = null;
  screens.reveal = {
    enter() {
      mount('reveal', 'reveal'); flipped = false;
      const copy = $$('#rvCopy > *'), hint = $('#rvHint'), eng = $('#rvEngrave');
      copy.forEach((c) => c.classList.remove('on')); hint.classList.remove('on'); eng.hidden = true;
      if (!GL || env.RM) { // the still version: the card finished, the copy present
        setCard(chosen); if (GL) { stage.setLight(1); stage.setMode('rtilt'); }
        return;
      }
      const St = stage, c = founder(), F = c.group, d = St.baseDist;
      setCard(chosen, { num: 0, name: 0 }); c.refreshBack(); St.setLight(0);
      F.rotation.set(0.25, 1.45, 0.12); F.position.set(0, 0, 0);
      const cam = { x: 3.2, y: -1.6, z: d * 1.55 }, camUp = () => { St.cam.position.set(cam.x, cam.y, cam.z); St.cam.lookAt(0, 0, 0); };
      camUp(); St.trace.visible = true; St.trace.material.uniforms.uP.value = 0; St.trace.material.uniforms.uFade.value = 1; St.envRot = -2.4; St.mode = 'reveal';
      S.hum(4.5);
      // Light draws the edge, the card turns toward the lamp, the studio comes up. METAPHOR HOOK: the ceremony's choreography.
      const L = { k: 0 }, U = St.trace.material.uniforms;
      const tl = IWD.timeline()
        .to(U.uP, { value: 1 }, { at: 400, dur: 1500, ease: E.inOut2 })
        .to(F.rotation, { x: -0.06, y: 0.32, z: 0 }, { at: 1000, dur: 2600, ease: E.inOut3 })
        .to(cam, { x: 0.7, y: 0.25, z: d * 1.02 }, { at: 900, dur: 2800, ease: E.inOut3, onUpdate: camUp })
        .to(L, { k: 1 }, { at: 1100, dur: 2000, ease: E.inOut2, onUpdate: () => St.setLight(L.k) })
        .to(St, { envRot: 0.5 }, { at: 1300, dur: 2600, ease: E.inOut2 })
        .to(U.uFade, { value: 0 }, { at: 2600, dur: 1000 })
        .call(() => { eng.hidden = false; rise([eng], { y: 10, dur: 600 }); }, 3600);
      tl.play();
      return () => { tl.kill(); ceremonyTl && ceremonyTl.kill(); St.hot.visible = false; };
    },
    // The burin engraves the number, then the name; a last sweep of light makes the foil change color.
    engrave() {
      const St = stage, c = founder(), F = c.group, eng = $('#rvEngrave'), U = St.hot.material.uniforms;
      eng.hidden = true;
      const sparkAt = (key, p) => { const q = St.headAt(key, p); if (Math.random() < 0.6) burst(q.x, q.y, 3, 2.5); };
      const on = (sel) => $(sel).classList.add('on');
      ceremonyTl = IWD.timeline()
        .call(() => { S.sizzle(1.3); U.uK.value = 1; }, 0)
        .to(c.art.prog, { num: 1 }, { at: 0, dur: 1300, ease: E.linear, onUpdate: () => { c.refresh(); sparkAt('num', c.art.prog.num); } })
        .call(() => on('#rvNum'), 1000)
        .call(() => S.sizzle(1.0), 1400)
        .to(c.art.prog, { name: 1 }, { at: 1400, dur: 1000, ease: E.linear, onUpdate: () => { c.refresh(); sparkAt('name', c.art.prog.name); } })
        .to(U.uK, { value: 0 }, { at: 2400, dur: 400 })
        .call(() => on('#rvName'), 2300)
        .call(() => { S.shimmer(); const r = St.canvas.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.4, 40, 4); }, 2700)
        .to(St, { envRot: 0.95 }, { at: 2700, dur: 1400, ease: E.inOut2 })
        .to(F.rotation, { y: -0.22, x: 0.08 }, { at: 2700, dur: 1400, ease: E.inOut2 })
        .to(St, { envRot: 0.3 }, { at: 4100, dur: 1600, ease: E.inOut2 })
        .to(F.rotation, { y: 0, x: 0 }, { at: 4100, dur: 1600, ease: E.inOut3 })
        .call(() => on('#rvClose'), 3800)
        .call(() => { on('#rvActs'); $('#rvActs .btn').focus({ preventScroll: true }); }, 4400)
        .call(() => $('#rvHint').classList.add('on'), 5200)
        .call(() => { St.hot.visible = false; St.mode = 'rtilt'; St.pointer.x = St.pointer.tx; }, 5800);
      ceremonyTl.play();
    },
  };
  $('#engraveBtn').onclick = () => screens.reveal.engrave();

  // ======== 5. The founders' wall ========
  screens.wall = {
    enter() {
      const names = C('wall').split('|'), taken = astro.SEATS.filter((s) => s.state === 'taken').map((s) => s.n), mineN = +chosen, sep = env.rtl ? '، ' : ', ';
      const byN = {}; taken.forEach((n, i) => (byN[n] = (names[i] || '').trim()));
      $('#plates').innerHTML = astro.SEATS.map(({ n, code }) => {
        const mine = n === mineN, has = n in byN, nm = mine ? C('member') : byN[n];
        const label = mine || (has && nm) ? `${code}${sep}${nm}` : has ? `${code}${sep}${C('private')}` : `${code}${sep}${C('unclaimed')}`;
        const inner = mine || has ? `<span class="nm">${mine || nm ? escapeHTML(nm) : escapeHTML(C('private'))}</span>` : '';
        return `<li class="plate${mine || has ? ' named' : ''}${mine ? ' mine' : ''}${has && !nm && !mine ? ' private' : ''}" aria-label="${escapeHTML(label)}"><span class="pn">${code}</span>${inner}</li>`;
      }).join('');
      engrave($('#s-wall'), D(200));
      const w = $('#s-wall'), offs = [];
      if (!env.RM) {
        const plates = $$('.plate');
        plates.forEach((p, i) => { const r = Math.floor(i / 10), c = i % 10, dist = (9 - r) + (9 - c); anim(p, [{ opacity: 0, transform: 'scale(0.85)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: 300 + dist * 30, easing: EXPO }); });
        $$('.plate .nm').forEach((n, i) => { engraveEl(n, 1200 + i * 120); if (i % 3 === 0) setTimeout(() => S.tick(), 1200 + i * 120); });
        const tm = setTimeout(() => { const m = $('.plate.mine'); if (m) burst(...centre(m), 34, 3); }, 1200 + 14 * 120);
        offs.push(() => clearTimeout(tm));
      }
      // Raking light follows the pointer; on touch screens it sweeps slowly by itself.
      const mv = (e) => { w.style.setProperty('--lx', e.clientX + 'px'); w.style.setProperty('--ly', e.clientY + 'px'); };
      addEventListener('pointermove', mv, { passive: true }); offs.push(() => removeEventListener('pointermove', mv));
      if (env.TOUCH && !env.RM) { const sweep = (t) => { w.style.setProperty('--lx', `${50 + Math.sin(t * 0.5) * 45}%`); w.style.setProperty('--ly', '55%'); }; IWD.ticker.add(sweep); offs.push(() => IWD.ticker.remove(sweep)); }
      return () => offs.forEach((f) => f());
    },
  };
  function escapeHTML(s) { return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]); }

  // ---------- Chrome: theme, sound (off by default), replay, phone/desktop ----------
  const themeBtn = $('#themeBtn');
  function setTheme(t) {
    html.dataset.theme = t; themeBtn.setAttribute('aria-pressed', String(t === 'night'));
    $('meta[name="theme-color"]').content = IWD.cssVar('--bg'); IWD.dust.theme();
  }
  themeBtn.onclick = () => setTheme(html.dataset.theme === 'night' ? 'day' : 'night');
  const sb = $('#soundBtn');
  sb.onclick = () => { const on = !S.on; S.set(on); sb.setAttribute('aria-pressed', String(on)); sb.setAttribute('aria-label', on ? C('soundOn') : C('soundOff')); if (on) S.tick(); };
  $('#replayBtn').onclick = () => show(current);
  const deviceBtn = $('#deviceBtn'), device = $('#device'), frame = $('#deviceFrame');
  deviceBtn.onclick = () => {
    const on = device.hidden; device.hidden = !on; deviceBtn.setAttribute('aria-pressed', String(on));
    if (on) { const u = new URL(location.href); u.searchParams.set('embed', '1'); u.searchParams.set('theme', html.dataset.theme); u.hash = current; frame.src = u.href; } else frame.removeAttribute('src');
  };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !device.hidden) deviceBtn.click(); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => pill($('.dock-screens'), $('.dock-screens [aria-current="page"]'), true), 150); });

  // ---------- Start, after the fonts: the card canvases measure and draw real glyphs ----------
  const disp = IWD.cssVar('--font-display'), bodyF = IWD.cssVar('--font-body'), probe = C('club') + ' 047';
  const fontsReady = document.fonts ? Promise.all([`800 58px ${disp}`, `700 230px ${disp}`, `300 210px ${disp}`, `500 25px ${bodyF}`].map((f) => document.fonts.load(f, probe))).catch(() => {}) : Promise.resolve();
  const ready = fontsReady.then(() => {
    const asked = new URLSearchParams(location.search).get('theme');
    setTheme(asked === 'day' || asked === 'night' ? asked : matchMedia('(prefers-color-scheme: light)').matches ? 'day' : 'night');
    makeStage(); if (!GL) cssCard(chosen);
    const start = (location.hash || '#invite').slice(1);
    show(screens[start] ? start : 'invite');
  });
  window.__mockup = { go, ready, screens: Object.keys(screens), get current() { return current; }, get fps() { return IWD.fps; }, get gl() { return GL; }, get rm() { return env.RM; }, get quality() { return IWD.quality.level; } };
})();
