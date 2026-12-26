// Puts the screens on the page and handles every tap.
import * as St from './store.js';
import {S, me, pair, other, name, put, drop, keep, get, notes, save, sync, live} from './store.js';
import * as V from './screens.js';
import * as P from './private.js';
import * as M from './claude.js';
import * as G from './guide.js';
import * as B from './both.js';
import {$, $$, esc, ksh, toNum, did, of, C} from './screens.js';
import {strand, spinner, deck, fling, rain, still} from './scenes.js';
import {readSms} from './sms.js';
import {uid} from './keys.js';

const VIEW = {us: V.us, need: V.need, money: V.money, proj: V.proj, priv: P.priv};
const NAV = {us: ['Us', 'bead-red'], need: ['I need', 'n-mug'], proj: ['Projects', 'n-stairs'], money: ['Money', 'n-coins'], priv: ['Private goals', 'n-diary']};
const ui = () => S.ui, tabs = () => ['us', 'need', 'proj', ...(pair() === 'b' ? ['money'] : []), 'priv'];
const tab = () => tabs().includes(ui().tab) ? ui().tab : 'us';
let gate = null, shown = '', stale = false, undo = null, toastT = 0;

/* ---------- small helpers ---------- */
function toast(t, back) { clearTimeout(toastT); undo = back || null; $('toast').innerHTML = esc(t) + (back ? '<button type="button" data-a="undo">Undo</button>' : ''); toastT = setTimeout(() => { $('toast').textContent = ''; }, 5000); }
const val = i => (ui().d?.[did(i)] || '').trim(), clear = (...i) => i.forEach(x => { delete ui().d?.[did(x)]; });
const set = (i, v) => { (ui().d ||= {})[did(i)] = v; };
const miss = (i, t) => { toast(t); $(did(i))?.focus(); };
const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') && document.activeElement.type !== 'checkbox';
const focus = i => setTimeout(() => $(did(i))?.focus()), smooth = () => still.matches ? 'auto' : 'smooth', top = () => { if (innerWidth < 980) scrollTo({top: 0, behavior: smooth()}); else $('sheet').scrollTo({top: 0, behavior: smooth()}); };
const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } };

/* ---------- what is waiting for me ---------- */
function dot(t) {
  const m = me(), o = other(), news = (k, by = o) => of(k).some(x => x.by === by && x.at > (ui().saw?.[pair() + t] || 0));
  if (t === 'priv') return false;
  if (t === 'us') { const r = of('round').at(-1); return !!r && !of('answer').some(a => a.to === r.id && a.by === m); }
  if (t === 'need') { const n = of('need').filter(x => x.by === o && !x.done).at(-1); return !!n && !of('heard').some(h => h.to === n.id && h.w); }
  if (t === 'proj') return V.freshAny(); // a closing date is not a reason for a dot
  if (m === 'r') return of('ask').some(a => !of('say').some(s => s.to === a.id)) || news('sum') || news('deal');
  return news('say') || news('thanks') || news('deal') || news('paid');
}

/* ---------- drawing ---------- */
function ground(f, flat) {
  const b = document.body, c = getComputedStyle(b), v = n => c.getPropertyValue(n).trim(); b.dataset.f = f;
  document.querySelector('meta[name=theme-color]').content = v('--f'); b.classList.toggle('deep', /^#f/i.test(v('--t'))); b.classList.toggle('flat', !!flat);
}
matchMedia('(prefers-color-scheme:dark)').addEventListener?.('change', () => ground(document.body.dataset.f, document.body.classList.contains('flat')));
export function draw(top) {
  document.body.classList.toggle('demo', live.demo);
  if (gate) return drawGate();
  if (!S.content) { document.body.dataset.f = 'sun'; $('top').innerHTML = $('nav').innerHTML = $('sheet').innerHTML = ''; $('hero').innerHTML = `<h1>${St.state.online ? 'Opening...' : 'No connection yet'}</h1><p class="sub">${St.state.online ? '' : 'Connect once, and after that the app also works offline.'}</p>`; shown = ''; return; }
  colours(); V.look(); document.body.classList.toggle('guide', G.on()); if (G.on()) return drawGuide(top);
  const t = tab(), m = me(), p = pair(), sheet = $('sheet'), focus = document.activeElement?.id, y = sheet.scrollTop, objs = $$('.objs').map(x => x.scrollLeft);
  const inbox = of('need').filter(x => x.by === other() && !x.done).at(-1);
  if (inbox && (t === 'us' || t === 'need') && !document.hidden && !of('heard').some(h => h.to === inbox.id)) { put('heard', {to: inbox.id}); V.look(); }
  const [f, key, html, at] = t === 'priv' ? P.hero() : V.hero(t), k = [m, p, t, key].join();
  ground(f, t === 'us');
  $('top').innerHTML = `<button type="button" class="me" data-a="acct:open" aria-label="${esc(name(m))}, your account"><img src="img/bead-${V.BEAD[m]}.webp" alt="">${esc(name(m))}</button>` + (ui().visit ? '<button type="button" class="x" data-a="gresume">Back to the guide</button>' : t === 'priv' ? '<span class="only"><img src="img/lock.webp" alt="">Only you</span>' : m === 'r' ? `<div id="pair" role="group" aria-label="Who you are with">${['b', 's'].map(x => `<button type="button" id="w-${x}" data-a="with:${x}" aria-pressed="${p === x}">${esc(name(x))}${p !== x && waiting(x) ? '<em aria-label="Something new"></em>' : ''}</button>`).join('')}</div>` : '') + (St.state.online ? '' : '<span class="off">Offline</span>');
  V.look();
  if (k !== shown) { $('hero').innerHTML = html; shown = k; if (t === 'us') beads(); if (t === 'money') spinner($('spin'), V.goal().g); }
  if (at) $$('.ob', $('hero')).forEach((e, i, a) => { const v = at[Object.keys(V.KINDS)[a.length - 1 - i]]; ['--x', '--y', '--s', '--d'].forEach((n, j) => e.style.setProperty(n, v[j])); e.style.zIndex = v[2]; e.classList.toggle('main', v[2] === 210); });
  if (t === 'money') paint(); if (t === 'priv') P.touch();
  sheet.className = t === 'us' ? '' : 'lift'; sheet.innerHTML = VIEW[t]();
  $('nav').innerHTML = tabs().map(x => `<button type="button" id="t-${x}" data-a="tab:${x}"${x === t ? ' aria-current="page"' : ''}><img src="img/${x === 'proj' && p === 's' ? 'n-signpost' : NAV[x][1]}.webp" alt="">${x !== t && dot(x) ? '<em role="img" aria-label="Something new"></em>' : ''}${NAV[x][0]}</button>`).join('');
  sheet.scrollTop = top === 1 ? 0 : y; if (top === 1) scrollTo(0, 0); else $$('.objs').forEach((x, i) => { x.scrollLeft = objs[i] ?? 0; });
  if (focus) $(focus)?.focus({preventScroll: true});
  $$('.tabs').forEach(x => { const on = x.querySelector('[aria-pressed=true]'); const at = on ? on.offsetLeft - x.offsetLeft : 0; if (on && at + on.offsetWidth > x.clientWidth - 40) x.scrollLeft = at - 60; });
  $('log')?.scrollTo(0, 1e6); deck(judge); if (t === 'proj') { if (!V.opened()) (ui().saw ||= {})[p + 'u-' + V.sub()] = V.latest(); } else if (t !== 'us') (ui().saw ||= {})[p + t] = V.latest(); save();
}
function drawGuide(top) {
  const g = G.view(), turned = shown !== g.key; ground(g.tone);
  $('top').innerHTML = `<span class="me">${g.name}</span><button type="button" class="x" data-a="gclose">Close</button>`;
  if (turned) { $('hero').innerHTML = g.hero; shown = g.key; }
  $('sheet').className = 'lift' + (turned ? ' turn' : ''); $('sheet').innerHTML = g.sheet; $('nav').innerHTML = g.nav;
  if (top) { $('sheet').scrollTop = 0; scrollTo(0, 0); $('g-h').focus({preventScroll: true}); } save();
}
// the colours this person asked for, unless this phone has picked its own
function colours() {
  const l = C(me()).look || ''; try { if ((localStorage.getItem('bigbro.look0') || '') === l) return; if (l) localStorage.setItem('bigbro.look0', l); else localStorage.removeItem('bigbro.look0'); if (!localStorage.getItem('bigbro.look')) document.documentElement.dataset.look = l || 'sunny'; } catch {}
}
function waiting(x) { const was = ui().w; ui().w = x; V.look(); const any = tabs().some(dot); ui().w = was; V.look(); return any; }
function refresh() { if (gate ? !S.sess?.dead : false) return; if (S.sess?.dead && !gate) gate = {}; if (typing() || $('dlg').open || document.querySelector('.drag')) { stale = true; return; } stale = false; draw(); }
document.addEventListener('focusout', () => setTimeout(() => { if (stale && !typing()) refresh(); }, 350));

function beads() {
  const {beads: b, total, last} = V.strandBeads(), p = pair(), seen = ui().seen ||= {}, grew = seen[p] !== undefined && total > seen[p]; seen[p] = total;
  strand($('strand'), b, {tap: toast, fresh: grew ? last : -1}); if (grew) rain();
}
function paint() {
  const g = V.goal(), G = V.GOALS[g.g], f = g.n ? Math.min(1, g.got / g.n) : 0, cut = f ? 100 - (100 - G[2] + (G[2] - G[1]) * f) : 100;
  $('amt').textContent = `${ksh(g.got)} of ${ksh(g.n)}${f >= 1 ? '. You did it!' : ''}`; $('spin').style.setProperty('--cut', (f >= 1 ? 0 : cut) + '%');
}
function judge(i, yes) { keep('card:' + i, yes ? 'y' : 'n'); draw(); }

/* ---------- signing in ---------- */
function drawGate() {
  const g = V.gate(gate); ground(g.tone);
  $('top').innerHTML = $('nav').innerHTML = ''; shown = '';
  $('hero').innerHTML = `<div id="strand"></div>${g.h}`; $('sheet').className = 'gate'; $('sheet').innerHTML = g.s; strand($('strand'), g.beads, {max: 96, slack: 1.34}); scrollTo(0, 0);
}
const EASY = /^(.)\1+$|^(0?123456789?0?|password\d*|qwerty\w*|11111111|abcd1234|iloveyou\d*)$/i;
const SAY = {wrong: 'That name and password don\'t match. Check both and try again.', wait: 'Too many tries. Wait 15 minutes, then try again.', net: 'No connection. Check your internet and try again.', easy: 'That one is too easy to guess. Try three odd words together.'};
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, err = f.querySelector('.err'), b = f.querySelector('.go'), label = b.textContent, v = n => f.elements[n]?.value || '';
  if (f.dataset.f === 'open') { const r = await P.tryCode(v('code').trim()); if (!r) return draw(1); err.textContent = r; f.elements.code.value = ''; return f.elements.code.focus(); }
  if (f.dataset.f === 'code') { if (!await P.setCode(v('code').trim())) { err.textContent = 'Use 4 to 8 numbers.'; return; } $('dlg').close(); toast('This page now asks for your code'); return draw(); }
  if (b.disabled) return; err.textContent = ''; b.disabled = true; b.textContent = 'One moment...'; let r;
  try {
    if (f.dataset.f === 'in') r = await St.signIn(v('name').trim(), v('pw'));
    if (f.dataset.f === 'join') r = EASY.test(v('pw')) || v('pw').toLowerCase().replace(/[\d\W]+/g, '') === gate.info.name.toLowerCase() ? 'easy' : await St.join(gate.code, gate.info.id, v('pw'));
    if (f.dataset.f === 'pw') r = EASY.test(v('next')) ? 'easy' : await St.newPassword(v('now'), v('next'));
  } catch (x) { console.info(x.message); r = 'net'; }
  if (r) { b.disabled = false; b.textContent = label; if (f.dataset.f === 'pw' && r === 'wrong') err.textContent = 'The first password isn\'t right.'; else if (SAY[r]) err.textContent = SAY[r]; else { gate = {info: {error: r}}; draw(); } return; }
  if (f.dataset.f === 'pw') { ui().acct = ''; $('dlg').close(); return toast('Your password is changed'); }
  forget(); gate = null; ui().tab = 'us'; land(); draw(1); navigator.storage?.persist?.(); if (f.dataset.f === 'join' && S.content) rain(20);
});

/* ---------- account ---------- */
function dialog() { V.look(); $('dlg').firstElementChild.innerHTML = V.account(); if (!$('dlg').open) $('dlg').showModal(); $('dlg').scrollTop = 0; }
$('dlg').addEventListener('close', () => { ui().acct = ''; if (stale) refresh(); });
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) $('dlg').close(); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); live.prompt = e; });
async function invite(p) {
  try { const r = await St.invite(p); if (r.error) return toast('That didn\'t work. Try again.'); (ui().link ||= {})[p] = {url: `${location.origin}${location.pathname}#join=${r.code}`, ends: r.ends}; save(); return true; } catch { toast('You need a connection to make a link'); }
}

/* ---------- changes to things I own ---------- */
const project = id => V.projects().find(p => p.id === id), now = () => project(V.opened()?.id);
function saveProject(p) { const {id, ...v} = p; keep('pj:' + id, v); if (p.open) put('pj', {n: p.n, o: p.o, x: p.x || '', d: p.d}, id); }
function startProject(v) { const id = uid(); keep('pj:' + id, {d: [], q: [], at: Date.now(), ...v}); ui().sub = 'pj'; ui().open = 'pj,' + id; toast(`Started. Only you can see it.`); }
function remove(kind, id) { const x = of(kind).find(i => i.id === id); if (!x) return; const {id: _, kind: k, by, at, wait, ...body} = x; drop(kind, id); toast('Removed', () => put(kind, body, id)); }

const DO = {
  tab(v) { const now = v === 'proj' && tab() !== v && V.freshSub(); ui().tab = v; ui().open = ''; ui().path = []; ui().visit = 0; if (now) ui().sub = now; return 1; },
  go(v) { const [t, s] = v.split(','); ui().tab = t; ui().sub = s; ui().open = ''; return 1; },
  sub(v) { ui().sub = v; ui().open = ''; ui().all = 0; },
  open(v) {
    const y = innerWidth < 980 ? scrollY : $('sheet').scrollTop, was = ui().open;
    if (v) { (ui().path ||= []).push([was || '', y]); ui().open = v; if (v.startsWith('now,')) keep('saw:' + v.slice(4), 1); if (v.startsWith('work,')) B.read(v.slice(5)); if (v.startsWith('pj,')) set('why' + v.slice(3), project(v.slice(3))?.w || ''); if (tab() === 'priv') fillPrivate(P.found()); return 1; }
    const [to, at] = (ui().path || []).pop() || ['', 0]; ui().open = to; setTimeout(() => innerWidth < 980 ? scrollTo(0, at) : $('sheet').scrollTop = at);
  },
  with(v) { ui().w = v; ui().open = ''; ui().kind = ''; ui().mnew = 0; ui().medit = ''; return 1; },

  guide(w) { w ||= me(); ui().visit = 0; ui().guide = {w, i: ui().gi?.[w] || 0}; $('dlg').close(); return 1; },
  gnext() { const g = ui().guide; g.i = G.at() + 1; (ui().gi ||= {})[g.w] = g.i; if (g.i >= G.pages().length - 1 && g.w === me()) keep('saw:guide', 1); return 1; },
  gback() { const g = ui().guide; g.i = Math.max(0, G.at() - 1); (ui().gi ||= {})[g.w] = g.i; return 1; },
  gclose() { ui().guide = null; return 1; }, gdone() { (ui().gi ||= {})[ui().guide.w] = 0; ui().guide = null; return 1; }, gshow(a) { const last = G.at() >= G.pages().length - 1; ui().guide = null; const r = run(a); ui().visit = last ? 0 : 1; return r; }, gresume() { return DO.guide(me()); },
  news(i) { const n = G.fresh(); if (!n) return; keep(`saw:${n.id}:${i}`, 1); stale = true; return run(n.l[i][0]); }, hide_news() { const n = G.fresh(); if (n) keep('saw:' + n.id, 1); },

  answer() { const t = val('ans'), r = of('round').at(-1), a = of('answer').find(x => x.to === r.id && x.by === me()); if (!t) return miss('ans', 'Write an answer first'); const theirs = of('answer').some(x => x.to === r.id && x.by !== me()); put('answer', {to: r.id, t}, a?.id); clear('ans'); ui().skip = 0; toast(theirs ? 'Both answers are open' : 'Shared'); return 1; },
  ask(v) { put('round', {q: v}); ui().skip = 0; ui().more = 0; clear('q', 'ans'); toast('New question for both of you'); return 1; },
  askown() { return val('q') ? DO.ask(val('q')) : miss('q', 'Write your question first'); },
  skip() { ui().skip = ui().skip ? 0 : 1; }, more() { ui().more = (ui().more || 0) + 1; },
  topic() { if (!val('topic')) return miss('topic', 'Write something first'); put('topic', {t: val('topic')}); clear('topic'); },
  fill(v) { const i = v.indexOf(','); set(v.slice(0, i), v.slice(i + 1)); setTimeout(() => $(did(v.slice(0, i)))?.focus()); },
  called() { const id = put('call', {}); toast('That\'s a new bead', () => drop('call', id)); return 1; },
  rule() { if (!val('rule')) return miss('rule', 'Write a rule first'); put('rule', {t: val('rule')}); clear('rule'); toast('It is in the book'); },
  drop(v) { const [k, id] = v.split(','); remove(k, id); },
  rem() { if (!val('rem')) return miss('rem', 'Write something first'); keep(`rem:${pair()}:${uid().slice(0, 8)}`, val('rem')); clear('rem'); },
  unrem(k) { const v = get(k); keep(k); toast('Removed', () => keep(k, v)); },
  nudge() { ui().nudge = (ui().nudge || 0) + 1; }, hide(v) { keep('set:' + v, 1); },

  desk() { document.documentElement.classList.remove('desk'); return 0; },
  kind(v) { ui().kind = ui().kind === v ? '' : v; if (ui().kind) setTimeout(() => $(did('need'))?.scrollIntoView({block: 'center', behavior: still.matches ? 'auto' : 'smooth'}), 60); },
  need() { const k = ui().kind, t = val('need'); if (!t && !['listen', 'rough'].includes(k)) return miss('need', 'Say a little about it first'); put('need', t ? {k, t} : {k}); ui().kind = ''; clear('need'); toast('Sent to ' + name(other())); return 1; },
  when(v) { const [to, w] = v.split(','); const h = of('heard').find(x => x.to === to && x.by === me()); put('heard', {to, w}, h?.id); toast(`${name(other())} knows you will call`); },
  talked(id) { const n = of('need').find(x => x.id === id); put('need', {k: n.k, ...(n.t ? {t: n.t} : {}), done: true}, id); toast('Good', () => put('need', {k: n.k, ...(n.t ? {t: n.t} : {})}, id)); return 1; },

  theme(v) { ui().theme = v; ui().all = 0; }, showall() { ui().all = 1; },
  take(id) { const x = V.lib(id); startProject({n: C(pair()).start?.find(i => i[0] === id)?.[1] || x.n, o: x.o, l: id, x: x.s[0], q: x.s.slice(1)}); return 1; },
  suggest(id) { const x = V.lib(id); if (!val('sug')) return miss('sug', 'Write a line in your own words'); put('idea', {t: val('sug'), o: x.o, l: id}); clear('sug'); toast('Sent to ' + name(other())); },
  yes() { fling(document.querySelector('.dc[data-k="0"]'), true, judge); return 0; }, no() { fling(document.querySelector('.dc[data-k="0"]'), false, judge); return 0; },
  again() { const old = notes('card:'); old.forEach(x => keep(x.key)); toast('All the cards are back', () => old.forEach(x => keep(x.key, x.v))); },
  kg() { const n = toNum(val('kg')); if (n < 30 || n > 250) return miss('kg', 'Enter your weight in kilos'); keep('set:kg', n); clear('kg'); }, nokg() { keep('set:kg'); },
  eat(v) { const i = v.lastIndexOf(','), n = v.slice(0, i), k = 'eat:' + V.iso(Date.now()), e = {...get(k)}; e[n] = Math.max(0, (e[n] || 0) + Number(v.slice(i + 1))); keep(k, e); notes('eat:').slice(0, -14).forEach(x => keep(x.key)); },
  o(v) { set('o', v); },
  newpj() { if (!val('pn')) return miss('pn', 'Give it a name'); startProject({n: val('pn'), o: val('o') || V.firstObj(), x: val('px')}); clear('pn', 'px', 'o'); return 1; },
  did() { const p = now(), old = {...p}; const next = p.q[0] || ''; saveProject({...p, d: [...p.d, p.x], x: next, q: p.q.slice(1)}); rain(next || p.d.length ? 9 : 14); toast(next ? 'One step higher' : 'Done. What is next?', () => saveProject(old)); return 1; },
  swap() { const p = now(); set('next', p.x); saveProject({...p, x: ''}); setTimeout(() => $(did('next'))?.focus()); },
  next() { if (!val('next')) return miss('next', 'Write one small step'); saveProject({...now(), x: val('next')}); clear('next'); },
  why() { const p = now(); saveProject({...p, w: val('why' + p.id)}); shown = ''; toast('Saved'); },
  share() { const p = now(); saveProject({...p, open: !p.open}); if (p.open) drop('pj', p.id); toast(p.open ? 'Only you can see it now' : `${name('r')} can see this project`); },
  del() { const p = now(); if (p.open) drop('pj', p.id); keep('pj:' + p.id); ui().open = ''; toast('Removed', () => saveProject(p)); return 1; },
  idea() { if (!val('idea')) return miss('idea', 'Write a line first'); put('idea', {t: val('idea'), o: me() === 'r' ? 'bulb' : V.projects()[0]?.o || 'bulb'}); clear('idea'); toast('Sent to ' + name(other())); return 1; },
  reply(id) { if (!val('re' + id)) return miss('re' + id, 'Write something first'); put('reply', {to: id, t: val('re' + id)}); clear('re' + id); toast('Sent to ' + name(other())); },
  cheer(v) { const [to, n] = v.split(','), c = of('cheer').find(x => x.to === to); put('cheer', {to, n: +n}, c?.id); toast(`${name(pair())} will see it`); },
  th() { const T = C(pair()).think, i = (ui().ti || 0) % T.length; if (!val('th' + i)) return miss('th' + i, 'Write a line or two first'); keep('th:' + i, val('th' + i)); clear('th' + i); ui().ti = (i + 1) % T.length; toast('Kept, only for you'); },
  thn() { ui().ti = ((ui().ti || 0) + 1) % C(pair()).think.length; }, the(i) { ui().ti = +i; set('th' + i, get('th:' + i)); return 1; },
  async claude() { const ok = await copy(`Help me think about my future. Ask me one question at a time, use simple words, and suggest small tests I can do with a phone and very little money. These are my notes:\n\n${V.thinkNotes()}`); toast(ok ? 'Copied. Paste it in the chat.' : 'Copying didn\'t work. Open "See what will be copied" and copy it by hand.'); if (ok) window.open('https://claude.ai/new', '_blank', 'noopener'); return 0; },

  goal(v) { ui().g = v; ui().retarget = 0; return 1; },
  put(v) { const n = v ? +v : toNum(val('put')); if (!n) return miss('put', 'Enter an amount'); const g = V.goal(), id = put('put', {g: g.g, n}); clear('put'); if (g.got < g.n && g.got + n >= g.n) rain(26); if (innerWidth < 980) scrollTo({top: 0, behavior: still.matches ? 'auto' : 'smooth'}); toast(`${ksh(n)} added`, () => drop('put', id)); },
  retarget() { ui().retarget = 1; }, target() { const n = toNum(val('target')), g = V.goal(); if (n < 100) return miss('target', 'Enter the new price'); put('goal', {n}, g.id); clear('target'); ui().retarget = 0; toast('Changed for both of you'); },
  deal() { const n = toNum(val('dn2')), f = toNum(val('df')), d = toNum(val('dd')) || 1; if (!n) return miss('dn2', 'Enter an amount'); if (f > n) return miss('df', 'Free money can\'t be more than the whole amount'); if (d > 28) return miss('dd', 'Choose a day from 1 to 28'); put('deal', {n, f, d}); clear('dn2', 'df', 'dd'); ui().redeal = 0; toast('Sent to ' + name(other())); },
  agree(id) { put('yes', {to: id}); ui().redeal = 0; toast('Agreed'); }, redeal() { ui().redeal = 1; },
  paid(m) { put('paid', {m}); toast(`${name(pair())} can see it is on the way`); }, unpaid(m) { const x = of('paid').find(i => i.m === m); if (x) drop('paid', x.id); },
  say(v) { const [to, st] = v.split(','), a = of('ask').find(x => x.id === to), n = toNum(val('part')), s = of('say').find(x => x.to === to); if (st === 'part' && (n < 1 || n >= a.n)) return miss('part', 'Enter an amount below ' + ksh(a.n)); put('say', {to, st, n: st === 'yes' ? a.n : st === 'no' ? 0 : n}, s?.id); clear('part'); ui().resay = 0; toast(`${name(other())} has your answer`); },
  resay() { ui().resay = 1; }, newask() { ui().newask = 1; },
  ask4() { const n = toNum(val('amt')); if (!val('why')) return miss('why', 'Say what it is for'); if (!n) return miss('amt', 'Enter an amount'); put('ask', {n, y: val('why')}); clear('why', 'amt'); ui().newask = 0; toast('Sent to ' + name(other())); },
  sms() { const r = readSms(val('sms')); if (!r) return miss('sms', 'That message couldn\'t be read. Type it in below.'); clear('sms'); if (r.got) return toast('That is money coming in, so there is nothing to add'); set('what', r.t); set('n', String(r.n)); if (r.c) set('cat', r.c); if (r.at) set('at', r.at); toast('Check the details, then add it'); },
  spend() { const n = toNum(val('n')), d = V.iso(Date.now()), at = val('at'); if (!val('what')) return miss('what', 'Say what it was'); if (!n) return miss('n', 'Enter an amount'); keep('sp:' + uid(), {t: val('what'), n, c: val('cat') || 'Food', at: at && at <= d ? at : ui().back ? V.week()[1] : d}); clear('what', 'n', 'cat', 'at'); toast('Added'); },
  unspend(k) { const v = get(k); keep(k); toast('Removed', () => keep(k, v)); }, back(v) { ui().back = +v; }, weeks() { ui().weeks = 1; },
  send() { const w = V.week(), t = V.totals(w); if (!t.length && !val('note')) return toast('Add some spending or a note first'); put('sum', {a: w[0], z: w[1], t, ...(val('note') ? {note: val('note')} : {})}); clear('note'); toast('Sent to ' + name('r')); },
  thanks(id) { put('thanks', {to: id}); toast(`${name(other())} will see your thanks`); },

  async invite(p) { if (await invite(p)) { V.look(); $('dlg').open ? dialog() : draw(); } return 0; },
  async copylink(p) { toast(await copy(ui().link[p].url) ? 'Copied. Paste it to ' + name(p) + '.' : 'Copying didn\'t work'); return 0; },
  async family(p) { if (await invite(p)) { ui().w = p; $('dlg').close(); ui().acct = ''; const l = ui().link[p]; $('dlg').firstElementChild.innerHTML = `<h2 id="dlg-h">${esc(name(p))}'s link</h2><p>It works once and lasts 14 days. Don't open it yourself.</p><p class="code">${esc(l.url)}</p><div class="row"><a class="go" href="https://wa.me/?text=${encodeURIComponent('Here is your own way into our app. It works once, so open it on your phone: ' + l.url)}" target="_blank" rel="noopener">Send on WhatsApp</a><button type="button" class="alt" data-a="copylink:${p}">Copy the link</button></div><div><button type="button" class="link" data-a="acct:">Back</button></div>`; $('dlg').showModal(); } return 0; },
  acct(v) { ui().acct = v === 'open' ? '' : v; dialog(); return 0; },
  look(v) { document.documentElement.dataset.look = v; try { localStorage.setItem('bigbro.look', v); } catch {} ground(document.body.dataset.f, document.body.classList.contains('flat')); stale = true; ui().acct = 'look'; dialog(); return 0; }, install() { ui().acct = 'home'; dialog(); return 0; },
  async doinstall() { const p = live.prompt; live.prompt = null; p?.prompt(); await p?.userChoice; $('dlg').close(); return 0; }, close() { $('dlg').close(); return 0; },
  async out() { const r = await St.signOut(DO.sure); if (r === 'unsent') { DO.sure = true; toast('Some things haven\'t been sent yet. Tap again to sign out and lose them.'); return 0; } DO.sure = false; $('dlg').close(); gate = {}; draw(1); return 0; },
  stay() { gate = null; draw(1); return 0; }, retry() { location.reload(); return 0; },
  async here() { if (await St.signOut()) { toast('Some things haven\'t been sent yet. Connect first, then try again.'); return 0; } gate = {code: gate.code, info: gate.info}; draw(1); return 0; }
};

const kit = {v: val, set, clear, miss, toast, ui, rain, put, copy, focus, top}, {fill: fillPrivate, ...forPrivate} = P.acts({...kit, put: undefined});
Object.assign(DO, forPrivate, M.acts(kit), B.acts({...kit, drop, open: v => DO.open(v)}));
const run = s => { const i = s.indexOf(':'); return DO[i < 0 ? s : s.slice(0, i)]?.(i < 0 ? '' : s.slice(i + 1)); };

/* ---------- listening ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a;
  if (a === 'undo') { const u = undo; undo = null; $('toast').textContent = ''; u?.(); return draw(); }
  if (!DO[a.split(':')[0]]) return; const r = await run(a); if (r === 0) return; if (r === 2) shown = ''; draw(r);
});
document.addEventListener('input', e => { const t = e.target; if (t.dataset.show !== undefined) { $$('input[name=pw]', t.form).forEach(x => { x.type = t.checked ? 'text' : 'password'; }); return; } if (t.id === 'p_find') return find(t.value); if (t.id && !gate && S.sess) { (ui().d ||= {})[t.id] = t.value; save(); } if (t.id === 'p_sn') suggest('p_so', t.value, 'pig'); if (t.id === 'p_an') suggest('p_ao', t.value, 'flag'); });
// private notes: only the ones with this word stay in the list
function find(w) { const q = w.trim().toLowerCase(); let n = 0; $$('.jots li').forEach(l => { const hit = l.textContent.toLowerCase().includes(q); l.hidden = !hit; if (hit) n++; }); const none = document.querySelector('.none'); if (none) none.hidden = n > 0; }
// a picture that fits the name, until one is picked by hand
function suggest(f, name, first) { if (ui().d?.[f]) return; const o = P.guess(name, P.objects(f)) || first; $$('.objs button').forEach(b => { const on = b.dataset.a === `pobj:${f},${o}`; if (on && b.getAttribute('aria-pressed') !== 'true') b.parentElement.scrollTo({left: b.offsetLeft - b.parentElement.clientWidth / 2 + 38, behavior: smooth()}); b.setAttribute('aria-pressed', on); }); }
let swipe = null; document.addEventListener('touchstart', e => { swipe = G.on() && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, {passive: true});
document.addEventListener('touchend', e => { if (!swipe || !G.on()) return; const t = e.changedTouches[0], x = t.clientX - swipe[0], y = t.clientY - swipe[1]; swipe = null; if (Math.abs(x) < 70 || Math.abs(y) > 50) return; if (x < 0 && G.at() < G.pages().length - 1) { DO.gnext(); draw(1); } if (x > 0 && G.at() > 0) { DO.gback(); draw(1); } }, {passive: true});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('.add input')) e.target.nextElementSibling.click(); if (G.on() && !$('dlg').open && /^Arrow(Left|Right)$/.test(e.key)) $('nav')[e.key === 'ArrowRight' ? 'lastElementChild' : 'firstElementChild'].click(); });
document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || still.matches) return; const h = $('hero').style; h.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3) * 2); h.setProperty('--my', (e.clientY / innerHeight - .5).toFixed(3) * 2); }, {passive: true});
addEventListener('scroll', () => { if (!still.matches && innerWidth < 980) $('hero').style.setProperty('--my', Math.min(.8, scrollY / 300).toFixed(2)); }, {passive: true});

const problem = w => { const t = {moved_on: 'That had already changed, so here is the latest.', wait: 'You have already answered this one.', locked: 'That is settled and can\'t be changed.'}; toast(t[w[0]] || 'One change couldn\'t be saved.'); refresh(); };
St.listen(refresh, problem);

/* ---------- new versions ---------- */
let worker = null, looked = Date.now(), newer = false;
const half = () => $$('#sheet input[name=pw]').some(i => i.value);
const swap = () => { if (newer && !typing() && !$('dlg').open && !half()) { newer = false; save(); location.reload(); } };
// Phones that already have the app look for a new version at once. A first visit waits, so that the first screen comes first.
function updates() {
  const sw = navigator.serviceWorker, had = !!sw?.controller; if (!sw || (location.protocol !== 'https:' && location.hostname !== '127.0.0.1')) return;
  sw.addEventListener('controllerchange', () => { if (had) { newer = true; swap(); } });
  const go = () => sw.register('sw.js').then(r => { worker = r; return had && r.update(); }).catch(e => console.info('worker', e.message));
  if (!had) return go; go();
}
function fresher() { swap(); if (worker && Date.now() - looked > 36e5) { looked = Date.now(); worker.update().catch(() => {}); } }

/* ---------- start ---------- */
function forget() { try { sessionStorage.removeItem('bb-link'); } catch {} }
// a link can open the page for two: the app's address with #both at the end
let aim = false; const land = () => { if (aim) { ui().tab = 'proj'; ui().sub = 'both'; ui().open = ''; ui().path = []; aim = false; } };
addEventListener('hashchange', () => { if (location.hash !== '#both') return; aim = true; history.replaceState(null, '', location.pathname + location.search); if (!gate) { land(); draw(1); } });
async function boot() {
  St.load(); const install = updates(); let code = location.hash.match(/join=([\w-]{8,40})/)?.[1];
  try { if (code) sessionStorage.setItem('bb-link', code); else code = sessionStorage.getItem('bb-link'); } catch {}
  aim = location.hash === '#both'; if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  const inside = S.sess && !S.sess.dead; if (!inside) gate = {};
  if (ui().tab === 'priv') { ui().tab = 'us'; ui().open = ''; ui().path = []; } ui().guide = null; ui().visit = 0; // never opens by itself on the private page
  if (inside && !code) land();
  if (code) {
    if (!inside) { gate = {wait: 1}; draw(1); }
    let info; try { info = await St.linkInfo(code); } catch { info = {error: 'net'}; }
    if (!inside) gate = {code, info}; else if (info.name) gate = {code, info, over: info.id !== S.sess.id};
    if (inside || (info.error && info.error !== 'net')) forget();
  }
  draw(1); await sync(); if (!gate) refresh();
  setInterval(() => { if (!document.hidden) sync(); }, 45000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); P.away(true); return swap(); } if (P.away(false) && !gate && tab() === 'priv') draw(1); if (!gate) { sync(); fresher(); } });
  addEventListener('online', () => sync());
  install?.();
}
export {boot, DO, toast, val, clear};
if (!window.BIGBRO_DEMO) boot();
