// astrolabe.js: the membership as an astrolabe. The limb (outer ring) is divided into 100 seats;
// the rete (the star map) turns above the plate; the alidade (the sighting rule) points at your seat.
// Pure SVG with "engraved" strokes: every line is drawn twice, a dark shadow wall offset up-left and a brass lit wall.
(function () {
  'use strict';
  const IWD = window.IWD, env = IWD.env, C = IWD.copy;
  const P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
  const N = 100;                                              // METAPHOR HOOK: how many places the instrument holds
  const A = (i) => (i / N) * Math.PI * 2 - Math.PI / 2;       // seat 1 at the top, then clockwise
  const f = (n) => n.toFixed(1);

  // The state of the seats in the mockup. METAPHOR HOOK: replace with real data in production.
  const TAKEN = [1, 4, 7, 10, 12, 19, 23, 28, 33, 40, 58, 71, 86], HELD = [64], MINE = 47;
  const SEATS = Array.from({ length: N }, (_, i) => {
    const n = i + 1;
    return { n, code: String(n).padStart(3, '0'), cat: n <= 9 ? 'first' : n % 10 === 0 ? 'round' : 'standard', state: TAKEN.includes(n) ? 'taken' : HELD.includes(n) ? 'held' : 'free' };
  });
  const CAT = () => ({ first: C('catFirst'), round: C('catRound'), standard: C('catStandard') });
  const stateText = (s) => (s === 'taken' ? C('stTaken') : s === 'held' ? C('stHeld') : C('stFree'));

  const engraved = (d, w = 1.4, extra = '') => `<path d="${d}" class="e-sh" stroke-width="${w}" ${extra}/><path d="${d}" class="e-ln" stroke-width="${w}" ${extra}/>`;
  const circ = (r, cx = 0, cy = 0) => `M ${f(cx - r)} ${f(cy)} a ${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0 a ${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;

  // viewBox is centred on the dial (0,0) so the rete and alidade rotate around their own origin.
  function svg({ interactive = false, mine = MINE } = {}) {
    let s = `<svg class="astro-svg" viewBox="-520 -560 1040 1080" ${interactive ? `role="radiogroup" aria-label="${C('dialAria')}"` : 'aria-hidden="true"'}>`;
    // The throne and ring (kursi and 'urwa) at the top
    s += `<g class="kursi">${engraved('M -60 -478 Q 0 -560 60 -478', 3)}${engraved(circ(22, 0, -532), 3)}</g>`;
    // The plate: limb rings, 100 ticks, a numeral every ten, almucantars (altitude circles) and azimuth lines
    s += `<g class="plate">${engraved(circ(478), 2.4)}${engraved(circ(440), 1.6)}${engraved(circ(372), 1.6)}${engraved(circ(360), 1)}`;
    let ticks = '';
    for (let i = 0; i < N; i++) { const a = A(i) - Math.PI / N, l = i % 10 === 0 ? 34 : i % 5 === 0 ? 24 : 14; const [x1, y1] = P(478, a), [x2, y2] = P(478 - l, a); ticks += `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} `; }
    s += engraved(ticks, 1.2);
    for (let k = 1; k <= 10; k++) { const [x, y] = P(458, A(k * 10 - 1)); s += `<text class="t-num" x="${f(x)}" y="${f(y)}" transform="rotate(${f((A(k * 10 - 1) * 180) / Math.PI + 90)} ${f(x)} ${f(y)})">${k * 10}</text>`; }
    for (let k = 1; k <= 8; k++) s += engraved(circ(340 - k * 34, 0, -k * 14), 0.8);
    let az = '';
    for (let k = 0; k < 12; k++) { const [x, y] = P(340, (k / 12) * Math.PI * 2); az += `M 0 0 L ${f(x)} ${f(y)} `; }
    s += engraved(az, 0.6) + '</g>';
    // The rete: ecliptic ring, a sixteen-point star and nine star pointers (flame-shaped, as on old instruments)
    s += `<g class="rete">${engraved(circ(214, 0, -96), 2.2)}${engraved(circ(326), 1.6)}`;
    let star = '';
    for (let i = 0; i < 16; i++) { const [x, y] = P(i % 2 ? 84 : 230, (i / 16) * Math.PI * 2); star += (i ? 'L ' : 'M ') + `${f(x)} ${f(y)} `; }
    s += engraved(star + 'Z', 1.8);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.3, r = 250 + (i % 3) * 22; const [x, y] = P(r, a), [bx, by] = P(r - 46, a - 0.07), [cx, cy] = P(r - 46, a + 0.07);
      s += engraved(`M ${f(bx)} ${f(by)} Q ${f(x * 0.97)} ${f(y * 0.97)} ${f(x)} ${f(y)} Q ${f(x * 0.97)} ${f(y * 0.97)} ${f(cx)} ${f(cy)}`, 1.6) + `<circle class="star" cx="${f(x)}" cy="${f(y)}" r="4.5"/>`;
    }
    s += `</g><g class="seats">`;
    for (const st of SEATS) {
      const [x, y] = P(406, A(st.n - 1)), me = st.n === mine;
      const lab = `${C('seatWord')} ${st.code}${env.rtl ? '،' : ','} ${stateText(st.state)}`;
      s += `<g class="seat s-${st.state}${me ? ' s-mine' : ''}" data-n="${st.n}" transform="translate(${f(x)} ${f(y)})" ${interactive ? `role="radio" aria-checked="${me}" aria-label="${lab}" tabindex="${me ? 0 : -1}"` : ''}><circle class="s-hit" r="17"/><circle class="s-ring" r="10.5"/><circle class="s-core" r="5.5"/></g>`;
    }
    s += `</g>`;
    s += `<g class="alidade"><path class="ali-body" d="M -16 30 L -7 -396 L 0 -436 L 7 -396 L 16 30 Z"/><path class="ali-sight" d="M -10 -300 h 20 M -10 -250 h 20"/><circle class="ali-pin" r="20"/><circle class="ali-pin-in" r="7"/></g>`;
    return s + `</svg>`;
  }
  const seatAngle = (n) => (A(n - 1) * 180) / Math.PI + 90; // degrees that point the alidade at seat n
  function build(el, interactive) {
    if (!el.querySelector('svg')) el.insertAdjacentHTML('beforeend', svg({ interactive }));
    return el.querySelector('svg');
  }

  // The interactive dial: drag around it (pointer), or arrow keys / Home / End. Calls onPick(seat, ok).
  // The alidade swings with a weighted ease; each seat passed under it ticks like a detent.
  function dial(el, { onPick, onPass } = {}) {
    const s = build(el, true), ali = s.querySelector('.alidade');
    let sel = MINE, cur = seatAngle(MINE), anim = 0;
    const setAli = (deg) => { cur = deg; ali.style.transform = `rotate(${deg}deg)`; };
    const swing = (deg, dur = 600) => { // shortest way round, power3.out
      let d = ((deg - cur + 540) % 360) - 180; const from = cur; const id = ++anim;
      IWD.tween({ from: 0, to: 1, dur: IWD.D(dur), ease: IWD.ease.out3, onUpdate: (p) => { if (id === anim) setAli(from + d * p); } });
    };
    const pick = (n, from) => {
      const st = SEATS[n - 1], ok = st.state === 'free' || n === MINE;
      sel = n; if (from === 'init') { anim++; setAli(seatAngle(n)); } else swing(seatAngle(n));
      s.querySelectorAll('.seat').forEach((g) => { const me = +g.dataset.n === n; g.setAttribute('aria-checked', String(me)); g.tabIndex = me ? 0 : -1; g.classList.toggle('s-mine', me && ok); });
      if (from === 'key') s.querySelector(`.seat[data-n="${n}"]`).focus();
      onPick && onPick(st, ok, from);
    };
    const ang = (e) => { const r = s.getBoundingClientRect(), cx = r.left + r.width * (520 / 1040), cy = r.top + r.height * (560 / 1080); return ((Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI + 90 + 360) % 360; };
    const nAt = (a) => (Math.round((a / 360) * N) % N) + 1;
    let drag = false, passN = sel;
    s.addEventListener('pointerdown', (e) => { drag = true; s.setPointerCapture(e.pointerId); anim++; setAli(ang(e)); passN = nAt(ang(e)); });
    s.addEventListener('pointermove', (e) => { if (!drag) return; const a = ang(e); setAli(a); const n = nAt(a); if (n !== passN) { passN = n; onPass && onPass(SEATS[n - 1]); } });
    const up = (e) => { if (!drag) return; drag = false; pick(nAt(ang(e)), 'drag'); };
    s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up);
    // Keys: in RTL the visual "next" around the dial is still clockwise; Left/Down = next, Right/Up = previous, as in the approved build.
    s.addEventListener('keydown', (e) => {
      const k = e.key; let n = sel;
      if (k === 'ArrowLeft' || k === 'ArrowDown') n = (sel % N) + 1;
      else if (k === 'ArrowRight' || k === 'ArrowUp') n = ((sel + N - 2) % N) + 1;
      else if (k === 'Home') n = 1; else if (k === 'End') n = N; else return;
      e.preventDefault(); pick(n, 'key');
    });
    setAli(seatAngle(MINE));
    return { svg: s, ali, pick, setAli, get sel() { return sel; } };
  }

  IWD.astro = { SEATS, MINE, N, CAT, stateText, svg, build, dial, seatAngle };
})();
