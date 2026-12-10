// screens.js: the six screens of the console. Each screen is { enter() -> cleanup }.
// Shared pieces first: the Sadu pattern, the toast with undo, the small 3D bars.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, $ = IWD.$, $$ = IWD.$$, D = IWD.data, S = D.str, E = IWD.E, esc = IWD.esc, RM = env.RM;
  const html = document.documentElement;
  const tone = (c) => `var(--t-${c})`;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); // real time, even in reduced motion
  const dateText = (opts) => new Intl.DateTimeFormat(S.locale, opts).format(new Date());

  /* ---------- The Sadu pattern: a translucent overlay that sits on any thread colour ---------- */
  // METAPHOR HOOK: the motif. Lines top and bottom, a light diamond, a dark half diamond, two triangles.
  IWD.saduURL = function (h = 14) {
    const w = h * 2;
    const s = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>` +
      `<rect y='0' width='${w}' height='1.2' fill='rgba(255,255,255,.45)'/><rect y='${h - 1.2}' width='${w}' height='1.2' fill='rgba(0,0,0,.25)'/>` +
      `<path d='M0 ${h / 2} L${h / 2} 2 L${h} ${h / 2} L${h / 2} ${h - 2} Z' fill='rgba(255,255,255,.38)'/>` +
      `<path d='M${h / 2} ${h / 2} L${h * 0.75} ${h * 0.3} L${h} ${h / 2} L${h * 0.75} ${h * 0.7} Z' fill='rgba(0,0,0,.28)'/>` +
      `<path d='M${h} ${h - 2} L${h * 1.25} 3 L${h * 1.5} ${h - 2} Z' fill='rgba(0,0,0,.18)'/><path d='M${h * 1.5} 3 L${h * 1.75} ${h - 2} L${w} 3 Z' fill='rgba(255,255,255,.25)'/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  };
  // The full band: four dyed blocks with two diamonds each, in the current mode's thread colours.
  function bandBG() {
    const cs = getComputedStyle(html), c = (k) => cs.getPropertyValue(k).trim();
    const cols = [c('--t-madder'), c('--t-wool'), c('--t-indigo'), c('--t-ochre')];
    let x = 0, parts = '';
    for (let i = 0; i < 4; i++) {
      parts += `<rect x='${x}' width='56' height='14' fill='${cols[i]}'/>` +
        `<path d='M${x + 4} 7 L${x + 14} 2 L${x + 24} 7 L${x + 14} 12 Z M${x + 30} 7 L${x + 40} 2 L${x + 50} 7 L${x + 40} 12 Z' fill='${i === 1 ? cols[0] : cols[1]}' opacity='.9'/>`;
      x += 56;
    }
    return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${x}' height='14'>${parts}</svg>`)}")`;
  }
  IWD.paintBands = function () {
    const b = bandBG();
    $$('.sadu-band, .mark-weave').forEach((e) => (e.style.backgroundImage = b));
    $('.rail-ind').style.setProperty('--weave', b);
  };
  html.style.setProperty('--sadu', IWD.saduURL(14));

  /* ---------- Toast with undo (Ctrl/Cmd + Z runs the last undo too) ---------- */
  const toastEl = $('#toast'); let toastT;
  IWD.toast = function (msg, undo) {
    toastEl.innerHTML = `<span>${esc(msg)}</span>${undo ? `<button type="button">${esc(S.undo)}</button>` : ''}`;
    toastEl.classList.add('on');
    IWD.lastUndo = undo ? () => { IWD.lastUndo = null; undo(); toastEl.classList.remove('on'); } : null;
    if (undo) $('button', toastEl).onclick = IWD.lastUndo;
    clearTimeout(toastT); toastT = setTimeout(() => { toastEl.classList.remove('on'); IWD.lastUndo = null; }, 5200);
  };

  /* ---------- Small 3D bars beside each KPI: front, side and top faces ---------- */
  function bars3d(vals, c) {
    const mx = Math.max(...vals) || 1, hi = vals.length - 1;
    return vals.map((v, i) => `<span class="b3${i === hi ? ' hi' : ''}" style="--v:${(v / mx).toFixed(3)};--c:${i === hi ? 'var(--accent)' : c}"><i class="f"></i><i class="s"></i><i class="t"></i></span>`).join('');
  }
  function growBars(root, delay) {
    IWD.enter($$('.b3', root), { transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }, { dur: 1100, stagger: 40, delay });
  }
  const scaleFromStart = (els, o) => IWD.enter(els, { transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }, o);

  const screens = (IWD.screens = {});

  /* ======== 1. Today: the brief assembles itself ======== */
  screens.today = {
    enter() {
      const offs = [];
      $('#briefDate').textContent = dateText({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      // The headline arrives word by word from depth (whole words: Arabic letters must stay joined).
      IWD.enter(IWD.words($('#todayH')),
        { opacity: 0, transform: 'perspective(700px) translate3d(0, 30px, -220px) rotateX(50deg)', filter: 'blur(10px)' },
        { opacity: 1, transform: 'perspective(700px) translate3d(0, 0, 0) rotateX(0deg)', filter: 'blur(0px)' },
        { dur: 1100, stagger: 70 });
      // The Sadu band unrolls from the reading start.
      IWD.enter($('#todayBand'), { clipPath: env.rtl ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }, { dur: 1400, delay: 500, ease: E.p2inOut });
      IWD.enter($('#briefLine'), { opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }, { dur: 800, delay: 1000 });
      // KPI tiles tip up from below; numbers count up; the 3D bars grow. METAPHOR HOOK: series colours.
      IWD.enter($$('#s-today .num'), { opacity: 0, transform: 'perspective(900px) translateY(30px) rotateX(-25deg)' }, { opacity: 1, transform: 'perspective(900px) translateY(0) rotateX(0deg)' }, { dur: 900, stagger: 80, delay: 600 });
      $$('#s-today .b3s').forEach((el) => { if (!el.firstChild) el.innerHTML = bars3d(el.dataset.series.split(',').map(Number), tone('indigo')); });
      IWD.countUp($('#s-today'), 800); growBars($('#s-today .nums'), 900);
      // The decision queue (top four).
      const q = IWD.decisionsLeft().slice(0, 4), sep = env.rtl ? '، ' : ', ';
      $('#todayQueue').innerHTML = q.map((d) => `<li><a href="#decide" data-go="decide"><i class="tone" style="--c:${tone(d.tone)}"></i><span class="q-t"><b>${esc(d.title)}</b><span>${esc(d.kindName)}${sep}${esc(d.who)}</span></span><span class="q-age">${esc(d.age)}</span></a></li>`).join('') || `<li class="empty">${esc(S.queueEmpty)}</li>`;
      IWD.enter($$('#todayQueue li'), { opacity: 0, transform: `translateX(${-24 * env.fwd}px)` }, { opacity: 1, transform: 'translateX(0)' }, { dur: 600, stagger: 70, delay: 900, ease: E.p3out });
      // The day's weave: a row per thread, a block per busy hour (deterministic pseudo-random). METAPHOR HOOK
      const box = $('#dayWeave');
      box.innerHTML = D.dayRows.map(([c], r) => `<div class="dw-row" style="top:${10 + r * 21}px;--c:${tone(c)}">${Array.from({ length: 6 }, (_, k) => {
        const s = ((r * 37 + k * 53) % 100) / 100; return `<i style="inset-inline-start:${k * 16 + s * 6}%;width:${4 + s * 9}%"></i>`;
      }).join('')}</div>`).join('') + `<i class="dw-now"><b>${esc(S.now)}</b></i>`;
      $('#dwHours').innerHTML = D.hours.map((h) => `<span>${esc(h)}</span>`).join('');
      $('#dayLegend').innerHTML = D.dayRows.map(([c, n]) => `<li><i style="--c:${tone(c)}"></i>${esc(n)}</li>`).join('');
      scaleFromStart($$('#dayWeave .dw-row i'), { dur: 700, stagger: 25, delay: 600, ease: E.p3out });
      // The live feed: a new event every few seconds, sliding in at the top.
      const ul = $('#feed');
      ul.innerHTML = D.feed.slice(0, 4).map(([c, t], i) => `<li><i style="--c:${tone(c)}"></i><span>${esc(t)}</span><time>${esc(D.feedTimes[i])}</time></li>`).join('');
      let k = 4;
      const id = setInterval(() => {
        if (document.hidden) return;
        const [c, t] = D.feed[k++ % D.feed.length];
        ul.insertAdjacentHTML('afterbegin', `<li class="fresh"><i style="--c:${tone(c)}"></i><span>${esc(t)}</span><time>${esc(S.now)}</time></li>`);
        if (ul.children.length > 5) ul.lastElementChild.remove();
        IWD.enter(ul.firstElementChild, { opacity: 0, transform: 'translateY(-12px)' }, { opacity: 1, transform: 'translateY(0)' }, { dur: 500 });
      }, 4500);
      offs.push(() => clearInterval(id));
      return () => offs.forEach((f) => f());
    },
  };

  /* ======== 2. Decide: hold to approve, a stamp comes down ======== */
  let queue = D.decisions.map((d) => ({ ...d }));
  IWD.decisionsLeft = () => queue;
  const ICON = { ok: 'i-check', warn: 'i-warn', bad: 'i-x', wait: 'i-clock' };
  function cardHTML(d) {
    const sep = env.rtl ? '، ' : ', ';
    return `<article class="dcard" data-id="${esc(d.id)}" style="--c:${tone(d.tone)}">
      <div class="dc-top"><span class="dc-kind"><i></i>${esc(d.kindName)}</span><span>${esc(d.age)}</span><span class="dc-id">${esc(d.id)}</span></div>
      <div class="dc-main"><div class="cover" aria-hidden="true"><b>${esc(d.title)}</b><span>${esc(d.who)}</span></div>
        <div class="dc-title"><h2>${esc(d.title)}</h2><p>${esc(d.sub)}${sep}${esc(d.who)}</p><dl class="dc-meta">${d.meta.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></div>
      <ul class="checks">${d.checks.map(([k, s]) => `<li class="${s}"><svg class="ic"><use href="#${ICON[s]}"/></svg>${esc(k)}</li>`).join('')}</ul>
      <p class="dc-note">${esc(d.note)}</p>
      <div class="acts"><button class="hold" type="button"><svg class="ic"><use href="#i-check"/></svg>${esc(S.approve)}<small>${esc(S.hold)}</small></button>
        <button class="act-btn e" type="button" data-a="e" aria-expanded="false"><svg class="ic"><use href="#i-edit"/></svg>${esc(S.edit)}</button>
        <button class="act-btn r" type="button" data-a="r" aria-expanded="false"><svg class="ic"><use href="#i-x"/></svg>${esc(S.reject)}</button>
        <span class="keys"><button class="key" type="button" data-k="a" data-ceremony-trigger><kbd>A</kbd>${esc(S.keys.a)}</button><button class="key" type="button" data-k="e"><kbd>E</kbd>${esc(S.keys.e)}</button><button class="key" type="button" data-k="r"><kbd>R</kbd>${esc(S.keys.r)}</button></span></div>
      <div class="why" hidden></div>
      <div class="stamp" aria-hidden="true"><span class="st-in"><b></b><small></small></span></div>
    </article>`;
  }
  function setCardPose(c, i) {
    c.style.transform = `translateY(${i * 16}px) scale(${1 - i * 0.04})`; c.style.opacity = i > 2 ? 0 : 1 - i * 0.25; c.style.filter = i ? 'saturate(0.6)' : 'none';
  }
  // The deck: the top card full, two behind it smaller and desaturated, the rest hidden.
  function layoutDeck(instant) {
    const deck = $('#deck'), cards = $$('.dcard', deck);
    cards.forEach((c, i) => {
      c.style.zIndex = 10 - i; c.setAttribute('aria-hidden', i ? 'true' : 'false'); c.inert = !!i;
      if (instant) c.style.transition = 'none';
      setCardPose(c, i);
      if (instant) { void c.offsetWidth; c.style.transition = ''; }
    });
    $('#decLeft').textContent = queue.length; $('#decBadge').textContent = queue.length; $('#decBadge').hidden = !queue.length;
    if (!queue.length) deck.innerHTML = `<div class="all-done"><h2>${esc(S.allDoneH)}</h2><p>${esc(S.allDoneP)}</p></div>`;
  }
  // THE ceremony: the round stamp falls (power4.in), hits, the card squashes a hair, a ring of ink
  // spreads, the stamp rests a moment, then the card lifts away and the next one settles.
  async function stamp(card, kind) {
    const st = $('.stamp', card);
    st.className = 'stamp k-' + kind; $('b', st).textContent = S.stamp[kind]; $('small', st).textContent = dateText({ day: 'numeric', month: 'long', year: 'numeric' });
    if (RM) { st.style.opacity = 1; st.style.transform = 'rotate(-9deg)'; IWD.sound.stamp(); await sleep(900); return; }
    await IWD.anim(st, [{ opacity: 0, transform: 'translateY(-80px) scale(2.4) rotate(-24deg)', filter: 'blur(6px)' }, { opacity: 1, transform: 'translateY(0) scale(1) rotate(-9deg)', filter: 'blur(0px)' }], { dur: 320, ease: E.p4in });
    IWD.sound.stamp(); if (kind === 'ok') IWD.sound.chime();
    card.animate([{ scale: '1 1' }, { scale: '1.006 0.985' }, { scale: '1 1' }], { duration: 140, easing: 'ease-out' });
    $('.st-in', st).animate([{ boxShadow: '0 0 0 0 currentColor' }, { boxShadow: '0 0 0 14px transparent' }], { duration: 500 });
    await IWD.wait(600);
    // The stamped card lifts away while still opaque (so it never shows the next card through it),
    // fading only at the end; the stack advances underneath with its CSS transition.
    $$('#deck .dcard').slice(1).forEach((c, i) => setCardPose(c, i));
    card.style.transition = 'none';
    const lifted = 'perspective(1200px) translateY(-56px) rotateX(20deg) scale(0.92)';
    await IWD.anim(card, [{ transform: 'perspective(1200px) translateY(0) rotateX(0deg) scale(1)', opacity: 1 }, { transform: lifted, opacity: 1, offset: 0.75 }, { transform: lifted, opacity: 0 }], { dur: 520, ease: E.p3in });
  }
  const busy = { on: false };
  async function decide(kind, info) {
    const d = queue[0], card = $('#deck .dcard'); if (!d || !card || busy.on) return;
    busy.on = true;
    try {
      await stamp(card, kind);
      queue.shift(); card.remove();
      const li = document.createElement('li'); li.innerHTML = `<span class="s ${kind}">${esc(S.short[kind])}</span><span>${esc(d.title)}</span>`; $('#doneList').prepend(li);
      // Every decision weaves one row into the day's fabric.
      const f = document.createElement('i'); f.style.setProperty('--c', tone(d.tone)); $('#fabric').prepend(f);
      scaleFromStart(f, { dur: 700 });
      const undo = () => { queue.unshift(d); li.remove(); f.remove(); renderDeck(); IWD.toast(S.undone); };
      const msg = kind === 'ok' ? S.toastOk : kind === 'e' ? S.toastE : S.toastR;
      IWD.toast(IWD.fmt(msg, { title: d.title, who: d.who, info: info ? ': ' + info : '' }), undo);
      renderDeck(); // the next card already moved into place under the stamped one
    } finally { busy.on = false; }
  }
  // Reject needs a reason; "needs changes" needs a note or at least one requirement.
  function whyPanel(card, kind) {
    const w = $('.why', card), btn = $(`[data-a="${kind}"]`, card), open = btn.getAttribute('aria-expanded') === 'true';
    $$('.act-btn', card).forEach((b) => b.setAttribute('aria-expanded', 'false'));
    if (open) { w.hidden = true; return; }
    btn.setAttribute('aria-expanded', 'true'); w.hidden = false;
    const r = kind === 'r', id = 'why-' + card.dataset.id;
    w.innerHTML = `<label for="${id}">${esc(r ? S.whyR : S.whyE)}</label><textarea id="${id}" placeholder="${esc(r ? S.phR : S.phE)}"></textarea>
      <span class="hint">${esc(S.reqsHint)}</span><div class="reqs">${D.reqs.map((q) => `<button type="button" aria-pressed="false">${esc(q)}</button>`).join('')}</div>
      <p class="err" role="alert" hidden></p><div class="why-act"><button class="btn ${r ? 'btn-quiet' : 'btn-accent'}" type="button" data-send>${esc(r ? S.sendR : S.sendE)}</button><button class="btn btn-quiet" type="button" data-cancel>${esc(S.cancel)}</button></div>`;
    IWD.enter(w, { opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'translateY(0)' }, { dur: 400, ease: E.p3out });
    $$('.reqs button', w).forEach((b) => (b.onclick = () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); IWD.sound.tick(); }));
    $('[data-cancel]', w).onclick = () => { w.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); };
    $('[data-send]', w).onclick = () => {
      const txt = $('textarea', w).value.trim(), reqs = $$('.reqs [aria-pressed="true"]', w).map((b) => b.textContent), err = $('.err', w);
      if (r && !txt) { err.textContent = S.errR; err.hidden = false; $('textarea', w).focus(); return; }
      if (!r && !txt && !reqs.length) { err.textContent = S.errE; err.hidden = false; return; }
      w.hidden = true; decide(kind, reqs.join(env.rtl ? '، ' : ', '));
    };
    setTimeout(() => $('textarea', w).focus(), 50);
  }
  // Press-and-hold on the shared ticker: fills in 700 ms, drains in 300 ms when released early.
  function bindHold(card) {
    const b = $('.hold', card); let holding = false, running = false, p = 0;
    const step = (t, dt) => {
      p = holding ? Math.min(1, p + dt / 0.7) : Math.max(0, p - dt / 0.3);
      b.style.setProperty('--hp', p.toFixed(3));
      if (p >= 1) { IWD.ticker.remove(step); running = false; holding = false; decide('ok'); }
      else if (!holding && p <= 0) { IWD.ticker.remove(step); running = false; }
    };
    const start = () => { if (busy.on) return; holding = true; if (!running) { running = true; IWD.ticker.add(step); } };
    const stop = () => { holding = false; };
    b.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* older engines */ } start(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) => b.addEventListener(ev, stop));
    b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(); } });
    b.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') stop(); });
    card._hold = start; card._cancel = stop; // the A key and its chip hold for you; Esc releases
    $('[data-a="e"]', card).onclick = () => whyPanel(card, 'e');
    $('[data-a="r"]', card).onclick = () => whyPanel(card, 'r');
    $$('.key', card).forEach((k) => (k.onclick = () => (k.dataset.k === 'a' ? start() : whyPanel(card, k.dataset.k))));
  }
  function renderDeck(next) {
    const deck = $('#deck');
    deck.innerHTML = queue.slice(0, 4).map(cardHTML).join('');
    $$('.dcard', deck).forEach(bindHold);
    $$('.cover', deck).forEach((c) => c.style.setProperty('--sadu', IWD.saduURL(18)));
    layoutDeck(true);
    if (next && queue.length) IWD.enter($('.dcard', deck), { transform: 'translateY(40px) scale(0.95)', opacity: 0.4 }, { transform: 'translateY(0) scale(1)', opacity: 1 }, { dur: 600 });
  }
  screens.decide = {
    enter() {
      renderDeck();
      IWD.enter($$('#deck .dcard'), { opacity: 0, transform: 'perspective(1200px) translateY(120px) rotateX(-30deg)' }, (i) => ({ opacity: i > 2 ? 0 : 1 - i * 0.25, transform: `perspective(1200px) translateY(${i * 16}px) rotateX(0deg) scale(${1 - i * 0.04})` }), { dur: 1000, stagger: 100 });
      const onKey = (e) => {
        if (e.target.closest('textarea, input') || e.ctrlKey || e.metaKey || e.altKey) return;
        const c = $('#deck .dcard'); if (!c) return;
        const k = e.key.toLowerCase();
        if (k === 'a' || k === 'ش') c._hold();                                    // Arabic keyboard: the same physical keys
        else if (k === 'e' || k === 'ث') { e.preventDefault(); whyPanel(c, 'e'); }
        else if (k === 'r' || k === 'ق') { e.preventDefault(); whyPanel(c, 'r'); }
        else if (k === 'escape') c._cancel();
      };
      addEventListener('keydown', onKey);
      return () => removeEventListener('keydown', onKey);
    },
  };

  /* ======== 3. Pipeline: the referral board ======== */
  function funnel(el, rows, c) {
    const mx = rows[0][1];
    el.innerHTML = rows.map(([k, v]) => `<div class="fn"><span>${esc(k)}</span><i style="--c:${c};--w:${(v / mx).toFixed(3)}"></i><b>${v.toLocaleString('en-US')}</b></div>`).join('');
    $$('.fn i', el).forEach((i) => i.style.setProperty('--sadu', IWD.saduURL(26)));
    IWD.enter($$('.fn i', el), { transform: 'scaleX(0)' }, (k, i) => ({ transform: `scaleX(${i.style.getPropertyValue('--w')})` }), { dur: 1100, stagger: 100, delay: 300 });
  }
  screens.pipeline = {
    enter() {
      funnel($('#funnel'), D.funnel, tone('ochre'));
      const pipe = $('#pipe');
      pipe.innerHTML = D.pipe.map((c, ci) => `<section class="col" data-c="${ci}" aria-label="${esc(c.col)}"><h3>${esc(c.col)}<b>${c.items.length}</b></h3>${c.items.map((it) => `<div class="pc" tabindex="0" role="button" aria-roledescription="card"><b>${esc(it[0])}</b><span>${esc(it[1])}</span><small>${esc(it[2])}</small></div>`).join('')}</section>`).join('');
      IWD.enter($$('.col', pipe), { opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'translateY(0)' }, { dur: 700, stagger: 60, delay: 200 });
      const cols = () => $$('.col', pipe);
      const recount = () => cols().forEach((c) => ($('h3 b', c).textContent = $$('.pc', c).length));
      const landed = (pc, ci) => {
        recount(); IWD.sound.tick();
        const name = $('b', pc).textContent;
        IWD.toast(IWD.fmt(ci === 4 ? S.pipeSigned : ci === 5 ? S.pipeDue : S.pipeMoved, { name, col: D.pipe[ci].col }));
      };
      // Drag between stages: a tilted ghost follows the pointer, the target column lights, the card flies home.
      $$('.pc', pipe).forEach((pc) => {
        pc.onpointerdown = (e) => {
          if (e.button) return;
          const r = pc.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
          const ghost = pc.cloneNode(true); ghost.classList.add('drag'); Object.assign(ghost.style, { width: r.width + 'px', left: r.left + 'px', top: r.top + 'px' });
          document.body.appendChild(ghost); pc.classList.add('ghost');
          IWD.anim(ghost, [{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-3deg) scale(1.04)' }], { dur: 200 });
          let over = null;
          const mv = (ev) => {
            ghost.style.left = ev.clientX - dx + 'px'; ghost.style.top = ev.clientY - dy + 'px';
            const el = document.elementFromPoint(ev.clientX, ev.clientY); const col = el && el.closest('#pipe .col');
            if (over !== col) { over && over.classList.remove('over'); over = col; over && over.classList.add('over'); }
          };
          const up = () => {
            removeEventListener('pointermove', mv); removeEventListener('pointerup', up); over && over.classList.remove('over');
            const target = over || pc.parentElement, moved = over && over !== pc.parentElement;
            target.appendChild(pc); pc.classList.remove('ghost');
            const to = pc.getBoundingClientRect();
            IWD.anim(ghost, [{ left: ghost.style.left, top: ghost.style.top, transform: 'rotate(-3deg) scale(1.04)' }, { left: to.left + 'px', top: to.top + 'px', transform: 'rotate(0) scale(1)' }], { dur: 350, ease: E.p3out }).then(() => ghost.remove());
            if (moved) landed(pc, +target.dataset.c);
          };
          addEventListener('pointermove', mv); addEventListener('pointerup', up);
        };
        // Keyboard: arrow keys move the focused card one stage forward or back (mirrored in RTL).
        pc.onkeydown = (e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
          e.preventDefault();
          const dir = (e.key === 'ArrowRight' ? 1 : -1) * env.fwd, ci = +pc.parentElement.dataset.c + dir, target = cols()[ci];
          if (!target) return;
          target.appendChild(pc); pc.focus();
          IWD.enter(pc, { transform: `translateX(${-60 * dir * env.fwd}px)`, opacity: 0.4 }, { transform: 'translateX(0)', opacity: 1 }, { dur: 350, ease: E.p3out });
          landed(pc, ci);
        };
      });
      IWD.enter($$('#ctSteps li'), { opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }, { dur: 500, stagger: 120, delay: 500 });
    },
  };

  /* ======== 4. The loom ======== */
  let loom = null, loomKind = null;
  screens.loom = {
    enter() {
      const box = $('.loom-box'), lanes = $('#lanes');
      const counts = {}; D.paths.forEach((p) => (counts[p.t] = 3 + (p.t.length % 4)));
      const legend = () => ($('#loomLegend').innerHTML = D.paths.map((p) => `<li><i style="--c:${tone(p.c)}"></i>${esc(p.n)} <b>${counts[p.t]}</b></li>`).join(''));
      legend();
      const onEvent = (p) => { counts[p.t]++; legend(); };
      if (!loom && IWD.glOK) {
        try { loom = new IWD.Loom3D($('#loom'), lanes, { onEvent, still: RM }); loomKind = '3d'; }
        catch (e) { console.warn('[sadu] 3D loom unavailable, drawing it in 2D.', e); const c = $('#loom'), n = c.cloneNode(); c.replaceWith(n); loom = null; }
      }
      if (!loom) {
        loom = new IWD.Loom2D($('#loom'), { reduced: RM, onEvent }); loomKind = '2d';
        const names = Object.fromEntries(D.lanes.map((l) => [l.k, l.n || document.title]));
        lanes.innerHTML = D.lanes.map((l) => `<button class="lane${l.core ? ' core' : ''}" type="button" data-l="${l.k}" aria-pressed="false">${esc(names[l.k])}</button>`).join('');
        $$('.lane', lanes).forEach((b) => (b.onclick = () => { const on = loom.focus === b.dataset.l ? null : b.dataset.l; loom.setFocus(on); $$('.lane', lanes).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.l === on))); IWD.sound.tick(); }));
      }
      loom.onEvent = onEvent;
      const place2d = () => { if (loomKind === '2d') $$('.lane', lanes).forEach((b) => { const p = loom.labelAt(b.dataset.l); b.style.transform = `translate(${p.x}px, ${p.y}px) translateX(-50%)`; }); };
      loom.resize(); place2d();
      const onResize = () => { loom.resize(); place2d(); };
      addEventListener('resize', onResize);
      const mv = (e) => { const r = box.getBoundingClientRect(); loom.pointer && loom.pointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); };
      addEventListener('pointermove', mv, { passive: true });
      const still = RM && loomKind === '3d';
      const tk = (t, dt) => loom.tick(Math.min(dt, 1 / 20));
      if (!still) IWD.ticker.add(tk); else loom.render();
      if (loomKind === '3d') IWD.enter($('#loom'), { opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'scale(1)' }, { dur: 1200 });
      return () => { IWD.ticker.remove(tk); removeEventListener('pointermove', mv); removeEventListener('resize', onResize); };
    },
  };
  IWD.loomTheme = () => { if (loom && loom.theme) loom.theme(); else if (loom) loom.draw(); };

  /* ======== 5. Modules: capsules that slot in and pop out ======== */
  IWD.syncRail = function () {
    D.modules.forEach((m) => $$(`#railNav a[data-mod="${m.k}"]`).forEach((a) => a.classList.toggle('mod-off', !m.on)));
    IWD.placeRail && IWD.placeRail(true);
  };
  screens.modules = {
    enter() {
      IWD.bindSeg($('#branchSeg'), () => IWD.enter($$('.cap'), { opacity: 0.4, transform: 'translateY(8px)' }, (i, el) => ({ opacity: el.classList.contains('off') ? 0.72 : 1, transform: 'translateY(0)' }), { dur: 400, stagger: 30 }));
      const box = $('#caps'), byK = Object.fromEntries(D.modules.map((m) => [m.k, m]));
      box.innerHTML = D.modules.map((m) => `<article class="cap${m.on ? '' : ' off'}" data-k="${m.k}" style="--c:${tone(m.c)}">
        <div class="cap-h"><h3>${esc(m.n)}</h3><code>${esc(m.code)}</code><button class="sw" type="button" role="switch" aria-checked="${m.on}" aria-label="${esc(m.n)}"></button></div>
        <p>${esc(m.d)}</p><div class="cap-f"><span class="st ${{ live: 'ok', beta: 'w', building: 'w', new: 'n' }[m.st]}">${esc(D.st[m.st])}</span>${m.links.length ? `<span class="links">${esc(S.links)} ${m.links.map((l) => byK[l] && esc(byK[l].n)).filter(Boolean).join(env.rtl ? '، ' : ', ')}</span>` : ''}</div></article>`).join('');
      IWD.enter($$('.cap', box), { opacity: 0, transform: 'perspective(900px) translateZ(-120px) rotateX(22deg)' }, (i, el) => ({ opacity: el.classList.contains('off') ? 0.72 : 1, transform: 'perspective(900px) translateZ(0) rotateX(0deg)' }), { dur: 900, stagger: 50 });
      $$('.sw', box).forEach((sw) => (sw.onclick = () => {
        const card = sw.closest('.cap'), m = byK[card.dataset.k];
        const flip = () => {
          m.on = !m.on; sw.setAttribute('aria-checked', String(m.on)); card.classList.toggle('off', !m.on); IWD.syncRail(); IWD.sound.tick();
          // In: the capsule rises toward you and drops into its socket with a small overshoot. Out: it pops up and settles back, dimmer.
          if (m.on) IWD.enter(card, { transform: 'perspective(900px) translateZ(60px) rotateX(-14deg)', opacity: 0.72 }, { transform: 'perspective(900px) translateZ(0) rotateX(0deg)', opacity: 1 }, { dur: 500, ease: E.backOut });
          else if (!RM) card.animate([{ transform: 'perspective(900px) translateZ(0) rotateX(0deg)', opacity: 1 }, { transform: 'perspective(900px) translateZ(40px) rotateX(10deg)', opacity: 1, offset: 0.33 }, { transform: 'perspective(900px) translateZ(0) rotateX(0deg)', opacity: 0.72 }], { duration: 750, easing: E.p3out });
        };
        flip();
        const link = $(`#railNav a[data-mod="${m.k}"]`), railTxt = link ? IWD.fmt(m.on ? S.railShown : S.railHidden, { link: link.getAttribute('aria-label') }) : '';
        IWD.toast(IWD.fmt(m.on ? S.modOn : S.modOff, { name: m.n, rail: railTxt }), flip);
      }));
    },
  };

  /* ======== 6. Ledger: the woven months ======== */
  screens.ledger = {
    enter() {
      const data = D.monthData, mx = Math.max(...data.map((r) => r.reduce((a, b) => a + b, 0)));
      $('#months').innerHTML = D.months.map((m, i) => `<div class="mo"><div class="stk">${data[i].map((v, k) => `<i style="--c:${tone(D.monthParts[k][0])};height:${((v / mx) * 160).toFixed(1)}px"></i>`).join('')}</div><span>${esc(m)}</span></div>`).join('');
      $('#monthLegend').innerHTML = D.monthParts.map(([c, n]) => `<li><i style="--c:${tone(c)}"></i>${esc(n)}</li>`).join('') + `<li class="ex">${esc(S.example)}</li>`;
      IWD.enter($$('#months .stk'), { transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }, { dur: 900, stagger: 60, delay: 300 });
      const fmt = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 }) + ' ' + S.currency; // dinar: three decimals;
      const draw = (f) => {
        const rows = D.ledger.filter((r) => f === 'all' || r[2] === f), H = D.ledgerHead;
        $('#ledgerTbl').innerHTML = `<thead><tr>${H.map((h) => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>` +
          rows.map((r) => `<tr><td>${esc(r[0])}</td><td><span class="pt" style="--c:${tone(D.partyTone[r[2]])}"><i></i>${esc(r[1])} <span class="hint">${esc(D.party[r[2]])}</span></span></td><td>${esc(r[3])}</td><td><span class="st ${{ ok: 'ok', wait: 'w', hold: 'n' }[r[5]]}">${esc(D.ledgerStatus[r[5]])}</span></td><td>${fmt(r[4])}</td><td>${fmt(r[4] * D.rate)}</td></tr>`).join('') + '</tbody>';
        IWD.enter($$('#ledgerTbl tbody tr'), { opacity: 0, transform: `translateX(${-16 * env.fwd}px)` }, { opacity: 1, transform: 'translateX(0)' }, { dur: 400, stagger: 40 });
      };
      draw('all'); IWD.bindSeg($('#partySeg'), (b) => draw(b.dataset.p));
      const btn = $('#stmtBtn');
      btn.onclick = () => {
        const p = $('#stmtProg'), bar = $('i', p); p.hidden = false; btn.disabled = true; bar.style.setProperty('--sadu', IWD.saduURL(10));
        // The statements are "woven": a Sadu strip fills, then the confirmation replaces the progress text.
        IWD.tween({ from: 0, to: 1, dur: RM ? 0 : 1800, ease: IWD.ease.inOutCubic, onUpdate: (v) => bar.style.setProperty('--p', v.toFixed(3)) })
          .then(() => { $('span', p).textContent = S.stmtDone; IWD.toast(S.stmtToast); IWD.sound.chime(); });
      };
    },
  };

  /* ---------- Segmented control with the elastic pill ---------- */
  IWD.bindSeg = function (seg, onPick) {
    const btns = $$('button', seg);
    requestAnimationFrame(() => IWD.pill(seg, btns.find((b) => b.getAttribute('aria-selected') === 'true'), { instant: true }));
    btns.forEach((b) => (b.onclick = () => { btns.forEach((x) => x.setAttribute('aria-selected', String(x === b))); IWD.pill(seg, b); IWD.sound.tick(); onPick && onPick(b); }));
  };
})();
