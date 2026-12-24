// The moving things: the strand of beads, the goal you can turn, the cards you can throw, falling beads.
export const still = matchMedia('(prefers-reduced-motion: reduce)');
const src = n => `img/${n}.webp`;
const SIZE = {yel: .5, brass: .78, grn: .95, clayb: .8};

/* A hanging cord of beads you can push and pull. beads: [{k: colour, t: label}] */
let turn = 0;
export function strand(box, beads, {max = 76, tap = () => {}, fresh = -1, slack = 1.2} = {}) {
  const run = ++turn; box.innerHTML = '<svg aria-hidden="true"><path fill="none" stroke="#1a1426" stroke-width="3" stroke-linecap="round"/></svg>' + (box.dataset.pegs || '');
  const path = box.querySelector('path'), Z = beads.map(b => SIZE[b.k] || 1), HOOK = 4;
  let W, pts, frame = 0, last = 0, quiet = 0, hold = null, moved = 0;
  const els = beads.map((b, i) => {
    const shade = document.createElement('i'), el = document.createElement('button'); shade.className = 'sh'; el.type = 'button'; el.dataset.bead = i; el.setAttribute('aria-label', b.t);
    el.innerHTML = `<img src="${src('bead-' + b.k)}" alt="" draggable="false">`; if (b.clay) el.className = 'clay'; if (i === fresh) el.classList.add('fresh'); return [shade, el];
  });
  els.forEach(e => box.append(e[0])); els.forEach(e => box.append(e[1]));
  const sit = (p, x, y) => { p.x = x; p.y = y; };

  function lay() {
    W = box.clientWidth; const wide = innerWidth >= 980, z = Math.min(W / (beads.length * .76 + 2.2), max), top = wide ? 54 : 46;
    const span = Z.reduce((a, b) => a + b * z, 0), end = Math.max(40, (W * (wide && innerHeight < 780 ? 1.085 : slack) - span) / 2), seg = Array(HOOK).fill(end / HOOK);
    Z.forEach(s => { seg[seg.length - 1] += s * z / 2; seg.push(s * z / 2); }); for (let i = 0; i < HOOK; i++) seg.push(end / HOOK);
    const n = seg.length, x0 = 24, x1 = W - 24;
    pts = Array.from({length: n + 1}, (_, i) => { const x = x0 + (x1 - x0) * i / n; return {x, y: top + Math.sin(i / n * 3.14) * 34, px: x - Math.sin(i) * 1.5, py: top}; });
    Object.assign(pts, {seg, z, a: [x0, top], b: [x1, top]}); els.forEach(e => e.forEach(q => { q.style.width = q.style.height = z * 1.06 + 'px'; }));
    const keep = pts.map(p => ({...p})); for (let i = 0; i < 260; i++) step(); box.style.height = Math.round(Math.max(...pts.map(p => p.y)) + z * .62) + 'px'; keep.forEach((k, i) => Object.assign(pts[i], k));
  }
  function step() {
    let speed = 0; const n = pts.length - 1;
    for (const p of pts) { const vx = (p.x - p.px) * .982, vy = (p.y - p.py) * .982; p.px = p.x; p.py = p.y; p.x += vx; p.y += vy + .42; speed += Math.abs(vx) + Math.abs(vy); }
    for (let k = 0; k < 14; k++) {
      sit(pts[0], ...pts.a); sit(pts[n], ...pts.b); if (hold) sit(pts[hold.i], hold.x, hold.y);
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - pts.seg[i]) / d / 2; a.x += dx * f; a.y += dy * f; b.x -= dx * f; b.y -= dy * f; }
    }
    return speed / n;
  }
  function show() {
    const s = pts.z * 1.06, h = s / 2; path.setAttribute('d', 'M' + pts.map(p => p.x.toFixed(1) + ' ' + p.y.toFixed(1)).join('L'));
    els.forEach(([sh, el], i) => { const p = pts[i + HOOK], q = pts[i + HOOK + 1], r = pts[i + HOOK - 1]; el.style.transform = `translate(${p.x - h}px,${p.y - h}px) rotate(${Math.atan2(q.y - r.y, q.x - r.x)}rad)`; sh.style.transform = `translate(${p.x - h + s * .2}px,${p.y - h + s * .34}px) scale(1.12)`; });
  }
  function loop(t) {
    if (run !== turn || !box.isConnected) return;
    const n = Math.min(3, Math.max(1, Math.round((t - (last || t - 16)) / 16.7))); last = t; let m = 0; for (let i = 0; i < n; i++) m = step(); show();
    quiet = m < .03 && !hold ? quiet + 1 : 0; frame = quiet < 40 ? requestAnimationFrame(loop) : 0;
  }
  const wake = () => { quiet = 0; if (!frame && !still.matches) { last = 0; frame = requestAnimationFrame(loop); } };
  const settle = () => { if (still.matches) { for (let i = 0; i < 700; i++) step(); show(); } else { show(); wake(); } };
  lay(); settle(); if (fresh >= 0 && !still.matches) setTimeout(() => { if (run === turn) { pts[fresh + HOOK].y += 30; wake(); } }, 420);

  const at = e => { const r = box.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  box.onpointerdown = e => { const b = e.target.closest('[data-bead]'); if (!b) return; hold = {i: +b.dataset.bead + HOOK, ...at(e)}; moved = 0; try { box.setPointerCapture(e.pointerId); } catch {} wake(); };
  box.onpointermove = e => {
    const q = at(e);
    if (hold) { moved += Math.abs(q.x - hold.x) + Math.abs(q.y - hold.y); hold.x = q.x; hold.y = q.y; return wake(); }
    if (e.pointerType !== 'mouse') return; let hit = 0;
    for (const p of pts) if (Math.hypot(p.x - q.x, p.y - q.y) < pts.z * .7) { p.y += 1.6; p.x += (e.movementX || 0) * .12; hit = 1; }
    if (hit) wake();
  };
  box.onpointerup = box.onpointercancel = e => { if (hold && moved < 8 && e.type === 'pointerup') { tap(beads[hold.i - HOOK].t); pts[hold.i].y += 14; } hold = null; wake(); };
  box.onclick = e => { const b = e.target.closest('[data-bead]'); if (b && e.detail === 0) tap(beads[+b.dataset.bead].t); };
  const ro = new ResizeObserver(() => { if (run !== turn) return ro.disconnect(); if (Math.abs(box.clientWidth - W) > 2) { lay(); settle(); } }); ro.observe(box);
}

/* A goal you can turn with a finger: clay underneath, colour rising from the bottom */
const loaded = {};
export function spinner(el, g) {
  const layers = [...el.querySelectorAll('i')], names = ['goal-' + g + '-clay', 'goal-' + g], reels = ['spin-' + g + '-clay', 'spin-' + g]; let at = 0, on = false, from = null, start = 0;
  const rest = () => { on = false; at = 0; el.classList.remove('on'); layers.forEach((l, i) => { l.style.backgroundImage = `url(${src(names[i])})`; l.style.backgroundPosition = ''; }); };
  const set = v => { at = ((v % 24) + 24) % 24; const n = Math.round(at) % 24; layers.forEach(l => { l.style.backgroundPosition = `${n % 6 * 20}% ${Math.floor(n / 6) * 100 / 3}%`; }); };
  const go = () => (loaded[g] ||= Promise.all(reels.map(n => { const i = new Image(); i.src = src(n); return i.decode(); }))).then(() => { if (!el.isConnected || on) return; on = true; layers.forEach((l, i) => { l.style.backgroundImage = `url(${src(reels[i])})`; }); el.classList.add('on'); set(0); });
  rest();
  el.onpointerdown = e => { from = e.clientX; start = at; try { el.setPointerCapture(e.pointerId); } catch {} go().catch(() => { delete loaded[g]; }); };
  el.onpointermove = e => { if (from !== null && on) set(start - (e.clientX - from) / 13); };
  el.onpointerup = el.onpointercancel = () => { from = null; };
  if (still.matches || navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType || '')) return;
  setTimeout(() => el.isConnected && go().then(() => {
    const t0 = performance.now(), turnOnce = t => { if (!el.isConnected || from !== null) return; const k = Math.min(1, (t - t0) / 2400); set((1 - (1 - k) ** 3) * 24); if (k < 1) requestAnimationFrame(turnOnce); else rest(); }; requestAnimationFrame(turnOnce);
  }).catch(() => { delete loaded[g]; }), 700);
}

/* The top card of the deck follows the finger */
export function deck(done) {
  const c = document.querySelector('.dc[data-k="0"]'); if (!c) return; let from = null, dx = 0;
  c.onpointerdown = e => { from = e.clientX; c.classList.add('drag'); try { c.setPointerCapture(e.pointerId); } catch {} };
  c.onpointermove = e => { if (from === null) return; dx = e.clientX - from; c.style.transform = `translate3d(${dx}px,${Math.abs(dx) * .06}px,30px) rotate(${dx / 16}deg)`; };
  c.onpointerup = c.onpointercancel = () => { from = null; c.classList.remove('drag'); if (Math.abs(dx) > 80) fling(c, dx > 0, done); else c.style.transform = ''; dx = 0; };
}
export function fling(c, yes, done) {
  if (!c || c.dataset.gone) return; c.dataset.gone = 1; const end = () => done(+c.dataset.i, yes); if (still.matches) return end();
  c.style.transition = 'transform .32s ease-in'; c.style.transform = `translate3d(${yes ? 130 : -130}%,-20px,60px) rotate(${yes ? 26 : -26}deg)`; setTimeout(end, 260);
}

/* Beads rain down when something good happens */
export function rain(n = 16) {
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(14); if (still.matches) return; const box = document.createElement('div'), KS = ['red', 'blue', 'grn', 'pink', 'white', 'yel', 'ink', 'brass'], W = innerWidth, H = innerHeight; box.className = 'rain'; box.setAttribute('aria-hidden', 'true'); document.body.append(box);
  for (let i = 0; i < n; i++) {
    const b = document.createElement('img'), s = 34 + Math.random() * 46, x = Math.random() * (W - s), d = (Math.random() - .5) * 160, end = H - s * .8; b.src = src('bead-' + KS[i % 8]); b.alt = ''; b.width = b.height = s; box.append(b);
    const f = (px, y, r) => `translate(${px}px,${y}px) rotate(${r}deg)`;
    b.animate([{transform: f(x, -s * 2, 0), easing: 'cubic-bezier(.5,0,.9,.6)'}, {transform: f(x + d * .4, end, 200), offset: .45, easing: 'cubic-bezier(.1,.6,.5,1)'}, {transform: f(x + d * .7, end - 130 - Math.random() * 90, 300), offset: .66, easing: 'cubic-bezier(.5,0,.9,.5)'}, {transform: f(x + d, end, 420), offset: .86, easing: 'ease-out'}, {transform: f(x + d * 1.2, H + s, 520)}], {duration: 1700 + Math.random() * 900, delay: Math.random() * 350, fill: 'both'});
  }
  setTimeout(() => box.remove(), 3200);
}
