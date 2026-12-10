// main.js: navigation (rail + weft), day/night as a spreading circle, the Ctrl K palette, the mockup
// chrome (sound, phone preview), and window.__mockup, which tools/record.mjs drives.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, $ = IWD.$, $$ = IWD.$$, D = IWD.data, S = D.str, E = IWD.E, esc = IWD.esc;
  const html = document.documentElement, screens = IWD.screens;
  const PHONE = () => innerWidth <= 720;

  // WebGL is used for the 3D loom only. ?nogl or a missing vendor/three.global.js gives the 2D loom.
  IWD.glOK = !env.noGL && (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } })();

  /* ---------- Day / night: the new mode spreads as a circle from the toggle ---------- */
  const themeBtn = $('#themeBtn');
  function setTheme(t, from) {
    const apply = () => {
      html.dataset.theme = t;
      const night = t === 'night';
      themeBtn.setAttribute('aria-pressed', String(night)); themeBtn.setAttribute('aria-label', night ? S.themeDay : S.themeNight);
      $('meta[name="theme-color"]').content = getComputedStyle(html).getPropertyValue('--bg').trim();
      IWD.paintBands(); IWD.loomTheme();
    };
    if (document.startViewTransition && !env.RM && from) {
      const r = from.getBoundingClientRect();
      html.style.setProperty('--vx', `${r.left + r.width / 2}px`); html.style.setProperty('--vy', `${r.top + r.height / 2}px`);
      document.startViewTransition(apply);
    } else apply();
  }
  themeBtn.onclick = () => { setTheme(html.dataset.theme === 'night' ? 'day' : 'night', themeBtn); IWD.sound.tick(); };
  // The circle lives in a View Transition: the new snapshot is revealed by a growing clip-path circle.
  const vt = document.createElement('style');
  vt.textContent = '::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}' +
    '::view-transition-new(root){animation:sadu-spread .7s cubic-bezier(.2,0,0,1)}' +
    '@keyframes sadu-spread{from{clip-path:circle(0 at var(--vx) var(--vy))}to{clip-path:circle(150vmax at var(--vx) var(--vy))}}';
  document.head.appendChild(vt);

  /* ---------- Navigation ---------- */
  const nav = $('#railNav');
  IWD.placeRail = (instant) => IWD.pill(nav, $('a[aria-current="page"]', nav), { instant, vertical: !PHONE() });
  let current = null, cleanup = null;
  function go(name) {
    if (!screens[name]) return;
    const link = $(`a[data-go="${name}"]`, nav);
    if (link && link.classList.contains('mod-off')) { IWD.toast(S.modOffNav); return; }
    if (cleanup) { cleanup(); cleanup = null; }
    $$('.screen').forEach((s) => (s.hidden = s.id !== 's-' + name));
    current = name;
    $('#crumb').textContent = link ? link.getAttribute('aria-label') : name;
    $$('a', nav).forEach((a) => (a.dataset.go === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    IWD.placeRail(false); scrollTo(0, 0);
    try { history.replaceState(null, '', location.pathname + location.search + '#' + name); } catch (e) { /* some browsers refuse this on file:// */ }
    // The weft: one bright thread crosses under the bar, then the screen's blocks rise into place.
    IWD.enter($('#weft i'), { insetInlineStart: '-30%' }, { insetInlineStart: '100%' }, { dur: 700, ease: E.p2inOut });
    IWD.enter($$(`#s-${name} > *`), { opacity: 0, transform: 'translateY(14px)', filter: 'blur(6px)' }, { opacity: 1, transform: 'translateY(0)', filter: 'blur(0px)' }, { dur: 550, stagger: 50, ease: E.p3out });
    cleanup = screens[name].enter() || null;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-go]'); if (!a) return;
    e.preventDefault(); go(a.dataset.go);
  });

  /* ---------- Command palette: Ctrl K / Cmd K, arrows, Enter, Esc ---------- */
  const pal = $('#palette'), palIn = $('#palInput'), palList = $('#palList');
  let palSel = 0, palItems = [], palReturn = null;
  const ICONS = { today: 'i-today', decide: 'i-decide', pipeline: 'i-pipe', loom: 'i-loom', modules: 'i-mods', ledger: 'i-ledger' };
  const CMDS = () => [
    ...$$('a[data-go]', nav).filter((a) => !a.classList.contains('mod-off')).map((a) => ({ g: S.grpGo, t: a.getAttribute('aria-label'), i: ICONS[a.dataset.go], run: () => go(a.dataset.go) })),
    { g: S.grpDo, t: S.cmdApprove, i: 'i-check', k: 'A', run: () => { go('decide'); setTimeout(() => { const c = $('#deck .dcard'); c && c._hold(); }, 700); } },
    { g: S.grpDo, t: S.cmdTheme, i: html.dataset.theme === 'night' ? 'i-sun' : 'i-moon', run: () => setTheme(html.dataset.theme === 'night' ? 'day' : 'night', themeBtn) },
    { g: S.grpDo, t: S.cmdStmt, i: 'i-doc', run: () => { go('ledger'); setTimeout(() => $('#stmtBtn').click(), 600); } },
    { g: S.grpDo, t: S.cmdMods, i: 'i-mods', run: () => go('modules') },
    ...IWD.decisionsLeft().map((d) => ({ g: S.grpFind, t: d.title, sub: d.kindName, i: 'i-decide', run: () => go('decide') })),
    ...D.paletteFinds.map(([t, sub, to]) => ({ g: S.grpFind, t, sub, i: ICONS[to], run: () => go(to) })),
  ];
  // Matching ignores Arabic diacritics and letter variants, so «الاعتماد» finds «الإعتماد».
  const norm = (s) => s.toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
  function palRender() {
    const q = norm(palIn.value.trim());
    palItems = CMDS().filter((c) => !q || norm(`${c.t} ${c.sub || ''} ${c.g}`).includes(q)).slice(0, 12);
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    let g = '';
    palList.innerHTML = palItems.map((c, i) => {
      const head = c.g !== g ? `<li class="grp" role="presentation">${esc((g = c.g))}</li>` : '';
      return head + `<li role="option" id="po${i}" aria-selected="${i === palSel}" data-i="${i}"><svg class="ic"><use href="#${c.i}"/></svg><span>${esc(c.t)}</span><small>${esc(c.sub || c.k || '')}</small></li>`;
    }).join('') || `<li class="grp" role="presentation">${esc(S.noResult)}</li>`;
    palIn.setAttribute('aria-activedescendant', palItems.length ? `po${palSel}` : '');
    const sel = $(`#po${palSel}`); sel && sel.scrollIntoView({ block: 'nearest' });
    $$('li[data-i]', palList).forEach((li) => {
      li.onclick = () => { palSel = +li.dataset.i; palRun(); };
      li.onpointermove = () => { if (palSel !== +li.dataset.i) { palSel = +li.dataset.i; palRender(); } };
    });
  }
  function palOpen() {
    palReturn = document.activeElement; pal.hidden = false; palIn.value = ''; palSel = 0; palRender(); palIn.focus();
    IWD.enter($('.pal-box'), { transform: 'translateY(-12px) scale(0.94)', opacity: 0, filter: 'blur(6px)' }, { transform: 'translateY(0) scale(1)', opacity: 1, filter: 'blur(0px)' }, { dur: 350 });
  }
  function palClose() { pal.hidden = true; (palReturn && palReturn.focus ? palReturn : $('#cmdkBtn')).focus(); }
  function palRun() { const c = palItems[palSel]; if (!c) return; pal.hidden = true; IWD.sound.tick(); c.run(); }
  $('#cmdkBtn').onclick = palOpen;
  pal.onclick = (e) => { if (e.target === pal) palClose(); };
  palIn.oninput = () => { palSel = 0; palRender(); };
  palIn.onkeydown = (e) => {
    if (e.key === 'ArrowDown') { palSel = Math.min(palItems.length - 1, palSel + 1); palRender(); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { palSel = Math.max(0, palSel - 1); palRender(); e.preventDefault(); }
    else if (e.key === 'Enter') palRun();
    else if (e.key === 'Escape') palClose();
    else if (e.key === 'Tab') e.preventDefault(); // focus stays in the dialog
  };
  addEventListener('keydown', (e) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === 'k' || e.key === 'K' || e.key === 'ن')) { e.preventDefault(); pal.hidden ? palOpen() : palClose(); }
    else if (mod && (e.key === 'z' || e.key === 'Z' || e.key === 'ئ') && IWD.lastUndo && !e.target.closest('textarea, input')) { e.preventDefault(); IWD.lastUndo(); }
  });

  /* ---------- Mockup chrome: sound (off by default) and the phone preview ---------- */
  const sb = $('#soundBtn');
  sb.onclick = () => { const on = !IWD.sound.on; IWD.sound.set(on); sb.setAttribute('aria-pressed', String(on)); if (on) IWD.sound.chime(); };
  const deviceBtn = $('#deviceBtn'), device = $('#device'), frame = $('#deviceFrame');
  const closeDevice = () => { device.hidden = true; deviceBtn.setAttribute('aria-pressed', 'false'); frame.removeAttribute('src'); };
  deviceBtn.onclick = () => {
    if (!device.hidden) return closeDevice();
    device.hidden = false; deviceBtn.setAttribute('aria-pressed', 'true');
    const u = new URL(location.href); u.searchParams.set('embed', '1'); u.searchParams.set('theme', html.dataset.theme); u.hash = current; frame.src = u.href;
  };
  device.onclick = (e) => { if (e.target === device) closeDevice(); };
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !device.hidden) closeDevice(); });

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => IWD.placeRail(true), 120); });

  /* ---------- Start (after fonts, so measured layout uses the real faces) ---------- */
  IWD.paintBands(); IWD.syncRail();
  const start = (location.hash || '#today').slice(1);
  const ready = (document.fonts ? document.fonts.ready : Promise.resolve()).catch(() => {}).then(() => {
    // ?theme=day|night wins (the recorder uses it); otherwise follow the operating system; day by default.
    const asked = new URLSearchParams(location.search).get('theme');
    setTheme(asked === 'day' || asked === 'night' ? asked : matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day');
    go(screens[start] ? start : 'today');
  });
  window.__mockup = {
    go, ready, setTheme: (t) => setTheme(t, themeBtn), palOpen,
    screens: Object.keys(screens),
    get current() { return current; }, get fps() { return IWD.fps; }, get gl() { return IWD.glOK; }, get rm() { return env.RM; }, get quality() { return IWD.quality.level; },
  };
})();
