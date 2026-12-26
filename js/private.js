// Private goals: a page for one person alone.
// Everything here is kept in the private box (keep, get and notes in store.js), which is locked on the phone before it is saved.
// Nothing in this file may use put(), because put() is what sends a thing to somebody else.
import {S, me, name, get, keep, notes} from './store.js';
import {b64, rand, uid} from './keys.js';
import {esc, btn, area, inp, adder, fills, pile, card, steps, hue, pic, HEX, OBJN, NUM, C, big, fmt, iso, noon, today, ago, week, lc, val} from './screens.js';

const DAY = 864e5, R = () => me() === 'r';
const MONEY = {KES: ['KSh ', 'KSh', [200, 500, 1000]], EUR: ['€', '€', [10, 20, 50]], USD: ['$', '$', [5, 10, 20]], GBP: ['£', '£', [5, 10, 20]]};
export const cash = (n, c) => (MONEY[c] || MONEY.KES)[0] + Math.round(n || 0).toLocaleString('en-US');
const day = s => fmt(noon(s), {day: 'numeric', month: 'long', year: s.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric'});

/* ---------- what is in the box ---------- */
const puts = id => notes(`sv:${id}:`).map(x => ({key: x.key, ...x.v})).sort((a, b) => b.at - a.at);
export const savings = () => notes('sg:').map(x => { const l = puts(x.id); return {id: x.id, ...x.v, l, got: l.reduce((a, p) => a + p.n, 0)}; }).sort((a, b) => a.at - b.at);
export const aims = () => notes('am:').map(x => ({id: x.id, d: [], ...x.v})).sort((a, b) => a.at - b.at);
export const jots = () => notes('nt:').map(x => ({id: x.id, ...x.v})).sort((a, b) => b.at - a.at);
const saveGoal = ({id, l, got, ...v}) => keep('sg:' + id, v), saveAim = ({id, ...v}) => keep('am:' + id, v);

/* ---------- pictures: clay at first, painted from the bottom up ---------- */
const THINGS = ['pig', 'plane', 'house', 'gift', 'goal-laptop', 'goal-phone', 'goal-bike', 'umbrella', 'cap', 'moto', 'spool', 'palette', 'dumbbell', 'controller', 'drone', 'books', 'goat', 'stall', 'plant', 'panel', 'mic', 'clap'];
const AIMS = ['flag', 'dumbbell', 'books', 'cap', 'bulb', 'stairs', 'palette', 'mic', 'spool', 'controller', 'goal-laptop', 'plant', 'stall', 'mug', 'compass', 'house', 'plane', 'moto', 'drone', 'clap', 'plaster', 'chat'];
const ENDS = {pig: [10, 90], plane: [26, 74], house: [12, 88], gift: [12, 88], 'goal-bike': [24, 71], 'goal-phone': [7, 93], 'goal-laptop': [15, 84], umbrella: [11, 89], cap: [28, 72], dumbbell: [20, 80], controller: [28, 72], spool: [14, 86], palette: [24, 76], moto: [12, 88], drone: [27, 73], stall: [12, 88]};
const WORDS = [[/drone/i, 'drone'], [/flight|ticket|trip|travel|holiday|visit|fly/i, 'plane'], [/house|rent|deposit|flat|room|land|plot/i, 'house'], [/emergency|rainy|just in case|hospital|doctor/i, 'umbrella'], [/gift|present|birthday|wedding|christmas/i, 'gift'], [/bike|bicycle/i, 'goal-bike'], [/phone/i, 'goal-phone'], [/laptop|computer|code|coding/i, 'goal-laptop'], [/driving|car|moto|scooter/i, 'moto'], [/fees|course|degree|exam|college|university|school|study|licen[cs]e/i, 'cap'], [/book|read|write/i, 'books'], [/gym|run|fit|marathon|train|push-?ups/i, 'dumbbell'], [/game|console|playstation/i, 'controller'], [/sew|clothes|dress|shoes/i, 'spool'], [/draw|paint|art|design/i, 'palette'], [/film|video|camera|photo/i, 'clap'], [/goat|farm|animal/i, 'goat'], [/solar/i, 'panel'], [/shop|business|stock|sell/i, 'stall'], [/sing|music|speak|podcast/i, 'mic'], [/garden|plant|grow/i, 'plant'], [/cook|tea|sleep|calm/i, 'mug'], [/app\b|idea/i, 'bulb']];
export const guess = (t, from) => { const w = WORDS.find(x => x[0].test(t || '') && from.includes(x[1])); return w ? w[1] : ''; };
export const objects = f => f === 'p_so' ? THINGS : AIMS;
const cut = (o, f) => { const [a, z] = ENDS[o] || [10, 90]; return f >= 1 ? 0 : f > 0 ? z - (z - a) * f : 100; };
const paint = (o, f, id = '') => `<span class="paint"${id ? ` id="${id}"` : ''} style="--cut:${cut(o, f).toFixed(1)}%"><img src="${pic(o)}" alt=""><img src="${pic(o)}" alt=""></span>`;
const part = g => g.t ? Math.min(1, g.got / g.t) : 0;

/* ---------- sums ---------- */
// What to put aside this week to be there on the day. Counted from Monday, so it doesn't shrink while you are putting money in.
export function plan(g) {
  const left = g.t - g.got; if (!g.by || g.done || left <= 0) return null; if (g.by < today()) return {late: 1};
  const mon = noon(week(0)[0]) - DAY / 2, now = Math.max(0, g.l.filter(p => p.at >= mon).reduce((a, p) => a + p.n, 0)), weeks = Math.max(1, Math.ceil((noon(g.by) - mon) / (7 * DAY))), step = g.c === 'KES' ? 10 : 1;
  const each = Math.ceil((g.t - (g.got - now)) / weeks / step) * step; return {each, now, weeks, rest: Math.min(left, Math.max(0, each - now))};
}
// When it will be full at the speed of the last two months
function arrives(g) {
  const first = g.l.at(-1)?.at, left = g.t - g.got; if (g.l.length < 2 || left <= 0) return 0;
  const span = Math.min(56 * DAY, Math.max(7 * DAY, Date.now() - first)), got = g.l.filter(p => Date.now() - p.at <= span).reduce((a, p) => a + p.n, 0), at = Date.now() + left / (got / span);
  return got > 0 && at - Date.now() < 3650 * DAY ? at : 0;
}

/* ---------- the four parts ---------- */
const PARTS = () => [['now', 'Now'], ['save', 'Saving'], ['aims', R() ? 'Projects' : 'Aims'], ['notes', 'Notes']];
export const part_ = () => PARTS().some(x => x[0] === S.ui.psub) ? S.ui.psub : 'now';
export const found = () => { const [k, id] = (S.ui.open || '').split(','), x = {sg: savings, am: aims, nt: jots}[k]?.().find(i => i.id === id); return x ? {k, id, x} : null; };
const nobody = () => R() ? `Not ${esc(name('s'))}, and not ${esc(name('b'))}.` : `Not even ${big()}.`;
const row = (o, h, s, end, a) => `<li><button type="button" data-a="${a}"><img src="${pic(o)}" alt="" loading="lazy"><span><b>${h}</b><small>${s}</small></span></button>${end}</li>`;
const DONE = '<em class="ok">Done</em>';

const lead = () => get('set:priv') ? '' : `<section>${card('lock', 'No one else sees this page', `<p>${nobody()} It is your own place, for your thoughts and notes, for saving, and for ${R() ? 'projects and aims' : 'aims'} that are only about you.</p><div class="row">${btn('hide:priv', 'Good to know')}</div>`, HEX.lilac)}</section>`;
const doors = () => `<section><h2>Where do you want to start?</h2><div class="tiles">${[['save', 'pig', 'Save for something', 'It fills up with colour'], ['aims', 'flag', R() ? 'Start a project or an aim' : 'Set an aim', 'One small step at a time'], ['notes', 'diary', 'Write down a thought', 'It stays here, on this page']].map(([k, o, t, l]) => `<button type="button" class="tile" id="pd-${k}" data-a="psub:${k}"><img src="${pic(o)}" alt="">${t}<small>${l}</small></button>`).join('')}</div></section>`;
function thisWeek(g, a) {
  const m = g.map(x => ({x, p: plan(x)})).filter(r => r.p && !r.p.late), next = a.filter(x => x.x);
  const list = m.map(({x, p}) => row(x.o, p.rest ? `Put ${cash(p.rest, x.c)} aside` : `${cash(p.now, x.c)} put aside`, `${esc(x.n)}, by ${day(x.by)}`, p.rest ? btn(`pput:${x.id},${p.rest}`, 'Done', 'alt') : DONE, 'open:sg,' + x.id))
    .concat(next.map(x => row(x.o, esc(x.x), esc(x.n), btn('pdid:' + x.id, 'Done', 'alt'), 'open:am,' + x.id)));
  return `<section><h2>This week</h2>${list.length ? `<ul class="wk">${list.join('')}</ul>` : '<p class="soft">Give a saving goal a date, or an aim a next step, and it shows up here.</p>'}</section>`;
}
function month(g, a, n) {
  const d = new Date(), from = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), sum = {}; g.forEach(x => x.l.forEach(p => { if (p.at >= from) sum[x.c] = (sum[x.c] || 0) + p.n; }));
  const done = a.reduce((k, x) => k + x.d.filter(i => i[1] >= from).length, 0), wrote = n.filter(x => x.at >= from).length;
  const l = [...Object.entries(sum).filter(x => x[1] > 0).map(([c, v]) => [cash(v, c), 'put aside']), ...(done ? [[done, done === 1 ? 'step done' : 'steps done']] : []), ...(wrote ? [[wrote, wrote === 1 ? 'note' : 'notes']] : [])];
  return l.length ? `<section><h2>${fmt(d, {month: 'long'})} so far</h2><ul class="tally">${l.map(([v, t], i) => `<li style="--c:${[HEX.sun, HEX.mint, HEX.pink, HEX.aqua][i % 4]}"><b class="xl">${v}</b>${t}</li>`).join('')}</ul></section>` : '';
}
const shelf = (g, a) => { const l = [...g.map(x => ['sg', x]), ...a.map(x => ['am', x])].filter(x => x[1].done).sort((x, y) => y[1].done - x[1].done); return l.length ? `<section><h2>What you reached</h2><ul class="shelf">${l.map(([k, x]) => `<li><button type="button" data-a="open:${k},${x.id}"><img src="${pic(x.o)}" alt="" loading="lazy"><b>${esc(x.n)}</b><small>${fmt(x.done, {month: 'short', year: 'numeric'})}</small></button></li>`).join('')}</ul></section>` : ''; };
const sure = () => `<section><details><summary>How can I be sure nobody sees it?</summary><ul class="facts past"><li><b>It is locked before it leaves your phone</b><span>Your password is the key. What gets saved is scrambled, so ${R() ? 'they' : big()} can't read it, and neither can the company that stores it.${R() ? '' : ' A new link doesn\'t open it either.'}</span></li><li><b>It can't be sent by mistake</b><span>There is no button on this page to show it to anyone.</span></li><li><b>Look after your phone</b><span>Someone holding your phone while it is open could look. Use a screen lock. If other people use your phone, add a code to this page as well.</span></li><li><b>Look after your password</b><span>If you forget it, nobody can open these notes again. Write it down somewhere safe.</span></li><li><b>You can have it checked</b><span>The <a href="https://github.com/invinciricker/big-bro" target="_blank" rel="noopener noreferrer">code of this app</a> is public, and so is every change to it. Anyone who reads code can look at it for you.</span></li></ul><div class="row" style="padding-bottom:14px">${hasCode() ? btn('pcode', 'Remove the code', 'alt') : btn('acct:code', 'Add a code to this page', 'alt')}</div></details></section>`;
const quick = big => `<section>${big ? '' : '<h2>What\'s on your mind?</h2>'}${area('p_note', big ? 'What\'s on your mind?' : 'Only you can read it', big ? 5 : 3, '', 4000)}${fills('p_note', C(me()).jot)}<div>${btn('pnote', 'Keep it')}</div></section>`;

function now() {
  const G = savings(), A = aims(), n = jots(), g = G.filter(x => !x.done), a = A.filter(x => !x.done), any = G.length || A.length || n.length;
  return lead() + (any ? (g.length || a.length ? thisWeek(g, a) : '') + quick() + month(G, A, n) + shelf(G, A) : doors()) + sure();
}

const picker = (f, list, o) => `<div class="objs" role="group" aria-label="Pick an object">${list.map(k => `<button type="button" data-a="pobj:${f},${k}" aria-pressed="${k === o}" aria-label="${OBJN[k] || k}"><img src="${pic(k)}" alt="" loading="lazy"></button>`).join('')}</div>`;
const goalCard = g => `<button type="button" class="pj" id="sg-${g.id}" data-a="open:sg,${g.id}" style="--c:${hue(g.o)}"><b class="xl">${esc(g.n)}</b><span>${cash(g.got, g.c)} of ${cash(g.t, g.c)}</span><em>${(p => part(g) >= 1 ? 'All there. You did it!' : p?.late ? 'The date has passed' : p ? `${cash(p.each, g.c)} a week, by ${day(g.by)}` : 'No date yet')(plan(g))}</em>${paint(g.o, part(g))}</button>`;
function save() {
  const all = savings(), g = all.filter(x => !x.done), c = val('p_sc') || C(me()).cur || 'KES', n = val('p_sn'), o = val('p_so') || guess(n, THINGS) || 'pig', sum = {}; g.forEach(x => { sum[x.c] = (sum[x.c] || 0) + x.got; });
  const had = Object.entries(sum).filter(x => x[1] > 0).map(([k, v]) => cash(v, k));
  return `<section>${g.map(goalCard).join('')}${had.length && g.length > 1 ? `<p><b>${had.join(' and ')}</b> put aside in all.</p>` : ''}${g.length ? '' : '<p class="soft">Give it a name and a price. Every time you put money aside, write it down here, and the picture fills up with colour.</p>'}</section>
  <section><h2>${g.length ? 'Save for something else' : 'Your first saving goal'}</h2>${inp('p_sn', 'What is it for?', 'maxlength="50"')}${fills('p_sn', (C(me()).save || []).filter(x => !all.some(i => i.n === x)))}${picker('p_so', THINGS, o)}
  ${inp('p_st', 'How much do you need?', NUM)}<div class="chips" role="group" aria-label="Which money">${Object.entries(MONEY).map(([k, v]) => btn('pcur:' + k, v[1], '', `aria-pressed="${k === c}"`)).join('')}</div>${inp('p_sd', 'By when? You can leave this empty.', `type="date" min="${today()}"`)}<div>${btn('psave', 'Start saving')}</div><p class="soft">The app doesn't hold any money. It only helps you keep count.</p></section>`;
}
function goal(g) {
  const p = plan(g), at = arrives(g), full = part(g) >= 1, chips = (MONEY[g.c] || MONEY.KES)[2];
  return `<div class="wrap"><div>${btn('open:', 'Back', 'link')}</div>${g.done ? `<div class="pn" style="--c:${HEX.mint}"><h3>You reached this in ${fmt(g.done, {month: 'long', year: 'numeric'})}</h3></div>` : full ? `<div class="pn" style="--c:${HEX.sun}"><h3>You did it!</h3><p>${cash(g.t, g.c)}, all put aside by you.</p><div class="row">${btn('pshelf:sg,' + g.id, 'Put it on my shelf')}</div></div>` : ''}
  ${g.done ? '' : `<div class="chips">${chips.map(n => btn(`pput:${g.id},${n}`, '+ ' + n.toLocaleString('en-US'), '')).join('')}</div>${adder('p_put', `Another amount in ${(MONEY[g.c] || MONEY.KES)[1]}`, 'pput:' + g.id, 'Put in', NUM)}${g.got > 0 ? S.ui.ptake ? adder('p_take', 'How much did you take out?', 'ptake:' + g.id, 'Take out', NUM) : `<div>${btn('ptaking', 'I had to take some out', 'link')}</div>` : ''}<p class="soft">Write it down when the money is really put aside.</p>`}</div>
  ${g.done || full ? '' : `<section><h2>Getting there</h2>${p && !p.late ? `<p class="xl big">${cash(p.each, g.c)}</p><p>a week gets you there by ${day(g.by)}. ${p.rest ? p.now > 0 ? `You have put in ${cash(p.now, g.c)} this week.` : 'Nothing in yet this week.' : '<b>This week is done.</b>'}</p>` : p ? '<p>The date you chose has passed. That happens. Pick a new one.</p>' : '<p>Pick a date, and you see how much to put aside each week.</p>'}${at ? `<p class="soft">The way you are going now, you get there around ${fmt(at, {month: 'long', year: 'numeric'})}.</p>` : ''}<div class="add"><input type="date" id="p_date" aria-label="By when" min="${today()}" value="${esc(val('p_date') || g.by || '')}">${btn('pdate:' + g.id, g.by ? 'Change' : 'Set')}</div></section>`}
  ${g.l.length ? `<section><h2>What went in</h2><ul class="li">${g.l.slice(0, S.ui.pall ? 999 : 6).map(x => `<li><span>${x.n < 0 ? cash(-x.n, g.c) + ' out' : cash(x.n, g.c)}<small>${ago(x.at)}</small></span>${g.done ? '' : btn('punput:' + x.key, 'Remove', '', `aria-label="Remove ${cash(Math.abs(x.n), g.c)}"`)}</li>`).join('')}</ul>${g.l.length > 6 && !S.ui.pall ? `<div>${btn('pall', `Show all ${g.l.length}`, 'link')}</div>` : ''}</section>` : ''}
  <section><h2>Change it</h2>${g.done ? '' : `${inp('p_en', 'Name', 'maxlength="50"')}${inp('p_et', `How much you need, in ${(MONEY[g.c] || MONEY.KES)[1]}`, NUM)}`}<div class="row">${g.done ? btn('pback:sg,' + g.id, 'Take it off the shelf', 'alt') : btn('pedit:' + g.id, 'Save', 'alt')}${btn('pdel:sg,' + g.id, 'Remove this goal', 'link')}</div></section>`;
}

const aimCard = x => `<button type="button" class="pj" id="am-${x.id}" data-a="open:am,${x.id}" style="--c:${hue(x.o)}"><b class="xl">${esc(x.n)}</b><span>${esc(x.x || 'Set a next step')}</span><em>${[x.d.length ? x.d.length + (x.d.length === 1 ? ' step done' : ' steps done') : '', x.by ? 'By ' + day(x.by) : ''].filter(Boolean).join('. ') || 'Just started'}</em><img src="${pic(x.o)}" alt="" loading="lazy"></button>`;
function aimList() {
  const all = aims(), a = all.filter(x => !x.done), n = val('p_an'), o = val('p_ao') || guess(n, AIMS) || 'flag';
  return `<section>${a.map(aimCard).join('')}${a.length ? '' : `<p class="soft">${R() ? 'Things you are working on, or want for yourself.' : 'Something you want for yourself. Big or small, serious or silly.'} You only ever need to know the next small step.</p>`}${R() ? '' : `<p class="soft">Looking for a project you can show ${big()}? Those are in Projects. What you write here can't be shown to anyone.</p>`}</section>
  <section><h2>${a.length ? 'Add another one' : R() ? 'Your first project or aim' : 'Your first aim'}</h2>${inp('p_an', R() ? 'What are you working on?' : 'What do you want?', 'maxlength="60"')}${fills('p_an', (C(me()).aim || []).filter(x => !all.some(i => i.n === x)))}${picker('p_ao', AIMS, o)}${inp('p_ax', 'The smallest first step', 'maxlength="180"')}${inp('p_ad', 'By when? You can leave this empty.', `type="date" min="${today()}"`)}<div>${btn('paim', 'Start it')}</div></section>`;
}
function aim(x) {
  return `<div class="wrap"><div>${btn('open:', 'Back', 'link')}</div>${x.done ? `<div class="pn" style="--c:${HEX.mint}"><h3>You reached this in ${fmt(x.done, {month: 'long', year: 'numeric'})}</h3></div>` : ''}${steps(x.d.length)}${x.done ? '' : `<h2>Next step</h2>${x.x ? `<p style="font-size:20px;font-weight:650">${esc(x.x)}</p><div class="row">${btn('pdid:' + x.id, 'I did it')}${btn('pswap:' + x.id, 'Change it', 'link')}</div>` : adder('p_next', 'The next small step', 'pnext:' + x.id, 'Set')}${x.by ? `<p class="soft">By ${day(x.by)}${x.by < today() ? '. That has passed, so pick a new date or let it go' : ''}.</p>` : ''}`}</div>
  ${x.d.length ? `<section><h2>Done so far</h2><ul class="li">${x.d.slice().reverse().map(d => `<li><span>${esc(d[0])}<small>${ago(d[1])}</small></span></li>`).join('')}</ul></section>` : ''}
  <section><h2>Why you want it</h2>${area('p_why', 'In your own words', 2, '', 500)}${x.done ? '' : inp('p_by', 'By when? You can leave this empty.', 'type="date"')}<div>${btn('pwhy:' + x.id, 'Save', 'alt')}</div></section>
  <section><div class="row">${x.done ? btn('pback:am,' + x.id, 'Take it off the shelf', 'alt') : btn('pshelf:am,' + x.id, 'I got there', 'alt')}${btn('pdel:am,' + x.id, 'Remove this', 'link')}</div></section>`;
}

function noteList() {
  const n = jots(); return quick(1) + (n.length ? `<section><h2>Your notes</h2>${n.length > 5 ? '<label class="find"><span>Find a note</span><input id="p_find" type="search" autocomplete="off" placeholder="A word you remember"></label>' : ''}<ul class="jots">${n.map(x => `<li><button type="button" id="nt-${x.id}" data-a="open:nt,${x.id}"><small>${ago(x.at)}</small><span>${esc(x.t)}</span></button></li>`).join('')}</ul><p class="soft none" hidden>Nothing with that word.</p></section>` : '');
}
const note = x => `<div class="wrap"><div>${btn('open:', 'Back', 'link')}</div><p class="soft">Written ${lc(ago(x.at))}${x.e ? `, changed ${lc(ago(x.e))}` : ''}</p>${area('p_edit', 'Your note', 9, '', 4000)}<div class="row">${btn('pnsave:' + x.id, 'Save')}${btn('pdel:nt,' + x.id, 'Remove this note', 'link')}</div></div>`;

export function priv() {
  if (shut()) return `<section><form data-f="open"><label>Your code<input class="pin" type="tel" name="code" inputmode="numeric" autocomplete="off" maxlength="8" required></label><p class="err" role="alert"></p><div><button class="go wide">Open</button></div></form><p class="soft">Forgot it? Tap your name at the top, sign out, and sign in again with your password. That removes the code.</p></section>`;
  const o = found(), u = part_(); if (o) return {sg: goal, am: aim, nt: note}[o.k](o.x);
  return `<div class="wrap" style="padding-bottom:0"><div class="tabs" role="group" aria-label="Private goals">${PARTS().map(t => btn('psub:' + t[0], t[1], '', `id="p-${t[0]}" aria-pressed="${u === t[0]}"`)).join('')}</div></div>` + {now, save, aims: aimList, notes: noteList}[u]();
}
export function hero() {
  if (shut()) return ['plum', 'shut', `<h1>Private goals</h1><p class="sub">You put a code on this page.</p>${pile([['lock', 50, 50, 280, 8]])}`];
  const o = found();
  if (o?.k === 'sg') return ['plum', S.ui.open + o.x.n, `<h1>${esc(o.x.n)}</h1><p class="amt" id="p-amt"></p><div class="pile"><div class="ob main" style="--x:50;--y:47;--s:300;--d:8;--i:0">${paint(o.x.o, part(o.x), 'p-paint')}</div></div>`];
  if (o?.k === 'am') return ['plum', S.ui.open, `<h1>${esc(o.x.n)}</h1>${o.x.w ? `<p class="sub">${esc(o.x.w)}</p>` : ''}` + pile([[o.x.o, 51, 48, 300, 12]])];
  const V = {
    now: ['Private goals', 'No one else sees this page.', [['diary', 49, 48, 306, 7], ['pig', 14, 74, 140, -14], ['flag', 87, 70, 150, 17]]],
    save: ['What are you saving for?', '', [['pig', 50, 46, 312, 7], ['plane', 14, 28, 132, -12], ['house', 87, 72, 142, 16]]],
    aims: [R() ? 'What are you working on?' : 'What do you want for yourself?', '', [['flag', 48, 45, 312, 7], ['dumbbell', 14, 76, 122, -14], ['books', 87, 72, 132, 16]]],
    notes: [o ? 'Your note' : 'Write it down', '', [['diary', 50, 47, 300, 7], ['bulb', 14, 34, 120, -12], ['mug', 87, 74, 134, 16]]]
  }[o ? 'notes' : part_()];
  return ['plum', 'p' + (o ? 'nt' : part_()), `<h1>${V[0]}</h1>${V[1] ? `<p class="sub">${V[1]}</p>` : ''}` + pile(V[2])];
}
// the amount and the colour move without drawing the top again
export function touch() {
  const o = found(), a = document.getElementById('p-amt'); if (!a || o?.k !== 'sg') return;
  a.textContent = `${cash(o.x.got, o.x.c)} of ${cash(o.x.t, o.x.c)}`; document.getElementById('p-paint').style.setProperty('--cut', cut(o.x.o, part(o.x)).toFixed(1) + '%');
}

/* ---------- a code for this page, on this phone only ---------- */
const CODE = 'bigbro.code'; let open = false, left = 0, wrong = 0, wait = 0;
const read = () => { try { return JSON.parse(localStorage.getItem(CODE)); } catch { return null; } };
const mix = async (code, salt) => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + code))));
export const hasCode = () => !!read();
export const shut = () => hasCode() && !open;
export const codeForm = () => `<h2 id="dlg-h">A code for this page</h2><p>It keeps out anyone who borrows this phone. Choose 4 to 8 numbers, different from the code that opens the phone.</p><form data-f="code"><label>Your code<input class="pin" type="tel" name="code" inputmode="numeric" autocomplete="off" minlength="4" maxlength="8" pattern="[0-9]{4,8}" required></label><p class="err" role="alert"></p><div class="row"><button class="go">Use this code</button>${btn('acct:', 'Back', 'link')}</div></form><p class="soft">If you forget it, sign out and sign in again with your password.</p>`;
export async function setCode(c) { if (!/^\d{4,8}$/.test(c)) return false; const s = b64(rand(12)); localStorage.setItem(CODE, JSON.stringify({s, h: await mix(c, s)})); open = true; return true; }
export async function tryCode(c) {
  const k = read(); if (!k) return ''; if (Date.now() < wait) return 'Too many tries. Wait half a minute.';
  if (await mix(c, k.s) === k.h) { open = true; wrong = 0; return ''; }
  if (++wrong >= 5) { wrong = 0; wait = Date.now() + 30000; } return 'That is not the code.';
}
// the page shuts again when the app has been away for two minutes
export const away = gone => { if (gone) left = Date.now(); else if (left && Date.now() - left > 120000) { left = 0; if (hasCode()) { open = false; return true; } } return false; };

/* ---------- what the buttons do ---------- */
export const acts = ({v, set, clear, miss, toast, ui, rain, top, focus}) => {
  const one = (list, id) => list().find(x => x.id === id), num = i => Math.round(Number(String(v(i)).replace(/[^\d.]/g, ''))) || 0;
  const fill = o => { clear('p_date', 'p_next', 'p_put', 'p_take'); ui().ptake = ui().pall = 0; if (o?.k === 'sg') { set('p_en', o.x.n); set('p_et', String(o.x.t)); } if (o?.k === 'am') { set('p_why', o.x.w || ''); set('p_by', o.x.by || ''); } if (o?.k === 'nt') set('p_edit', o.x.t); };
  return {
    fill,
    psub(x) { ui().psub = x; ui().open = ''; ui().ptake = ui().pall = 0; return 1; },
    pobj(x) { const [f, o] = x.split(','); set(f, o); }, pcur(c) { set('p_sc', c); },
    psave() {
      const n = v('p_sn'), t = num('p_st'), by = v('p_sd'); if (!n) return miss('p_sn', 'Say what it is for'); if (t < 1) return miss('p_st', 'Enter how much you need'); if (by && by < today()) return miss('p_sd', 'Choose a day that is still to come');
      const id = uid().slice(0, 12); keep('sg:' + id, {n, t, c: v('p_sc') || C(me()).cur || 'KES', o: v('p_so') || guess(n, THINGS) || 'pig', ...(by ? {by} : {}), at: Date.now()}); clear('p_sn', 'p_st', 'p_sd', 'p_so', 'p_sc'); ui().open = 'sg,' + id; ui().path = [['', 0]]; fill(found()); toast('Started. Only you can see it.'); return 1;
    },
    pput(x) {
      const [id, n0] = x.split(','), n = n0 ? +n0 : num('p_put'), g = one(savings, id); if (!g) return; if (n < 1) return miss('p_put', 'Enter an amount');
      const k = `sv:${id}:${uid().slice(0, 8)}`; keep(k, {n, at: Date.now()}); clear('p_put'); if (g.got < g.t && g.got + n >= g.t) rain(26); else if (n0 && !found()) rain(7); if (found()) top(); toast(`${cash(n, g.c)} added`, () => keep(k));
    },
    ptaking() { ui().ptake = 1; focus('p_take'); },
    ptake(id) { const n = num('p_take'), g = one(savings, id); if (!g) return; if (n < 1) return miss('p_take', 'Enter an amount'); if (n > g.got) return miss('p_take', `There is only ${cash(g.got, g.c)} in it`); const k = `sv:${id}:${uid().slice(0, 8)}`; keep(k, {n: -n, at: Date.now()}); clear('p_take'); ui().ptake = 0; toast(`${cash(n, g.c)} taken out. That is what it is for.`, () => keep(k)); },
    punput(k) { const x = get(k), g = one(savings, k.split(':')[1]); if (g && g.got - x.n < 0) return toast('Remove what you took out first'); keep(k); toast('Removed', () => keep(k, x)); },
    pdate(id) { const g = one(savings, id), by = v('p_date') || g.by || ''; if (!by) return miss('p_date', 'Choose a day'); if (by < today()) return miss('p_date', 'Choose a day that is still to come'); saveGoal({...g, by}); clear('p_date'); toast('Set for ' + day(by)); },
    pedit(id) { const g = one(savings, id), n = v('p_en'), t = num('p_et'); if (!n) return miss('p_en', 'Give it a name'); if (t < 1) return miss('p_et', 'Enter how much you need'); saveGoal({...g, n, t}); toast('Saved'); }, pall() { ui().pall = 1; },
    paim() {
      const n = v('p_an'), x = v('p_ax'), by = v('p_ad'); if (!n) return miss('p_an', 'Give it a name'); if (by && by < today()) return miss('p_ad', 'Choose a day that is still to come');
      const id = uid().slice(0, 12); keep('am:' + id, {n, x, d: [], o: v('p_ao') || guess(n, AIMS) || 'flag', ...(by ? {by} : {}), at: Date.now()}); clear('p_an', 'p_ax', 'p_ad', 'p_ao'); ui().open = 'am,' + id; ui().path = [['', 0]]; fill(found()); toast('Started. Only you can see it.'); return 1;
    },
    pdid(id) { const a = one(aims, id); if (!a?.x) return; saveAim({...a, d: [...a.d, [a.x, Date.now()]], x: ''}); rain(9); toast('One step higher. What is next?', () => saveAim(a)); if (!found()) { ui().open = 'am,' + id; ui().path = [['', 0]]; fill(found()); } focus('p_next'); return 1; },
    pswap(id) { const a = one(aims, id); set('p_next', a.x); saveAim({...a, x: ''}); focus('p_next'); },
    pnext(id) { if (!v('p_next')) return miss('p_next', 'Write one small step'); saveAim({...one(aims, id), x: v('p_next')}); clear('p_next'); },
    pwhy(id) { const {by: _, w: __, ...a} = one(aims, id), w = v('p_why'), by = v('p_by'); saveAim({...a, ...(w ? {w} : {}), ...(by ? {by} : {})}); toast('Saved'); return 2; },
    pshelf(x) { const [k, id] = x.split(','), i = one(k === 'sg' ? savings : aims, id), save_ = k === 'sg' ? saveGoal : saveAim; save_({...i, done: Date.now()}); rain(26); toast('On your shelf', () => save_(i)); ui().psub = 'now'; ui().open = ''; ui().path = []; return 1; },
    pback(x) { const [k, id] = x.split(','), {done: _, ...i} = one(k === 'sg' ? savings : aims, id); (k === 'sg' ? saveGoal : saveAim)(i); toast('Back in the list'); return 1; },
    pdel(x) {
      const [k, id] = x.split(','), all = [`${k}:${id}`, ...(k === 'sg' ? puts(id).map(p => p.key) : [])].map(i => [i, get(i)]); all.forEach(i => keep(i[0])); ui().open = ''; ui().path = []; toast('Removed', () => all.forEach(i => keep(...i))); return 1;
    },
    pnote() { const t = v('p_note'); if (!t) return miss('p_note', 'Write something first'); const k = 'nt:' + uid().slice(0, 12); keep(k, {t, at: Date.now()}); clear('p_note'); toast('Kept, only for you', () => keep(k)); },
    pnsave(id) { const n = get('nt:' + id), t = v('p_edit'); if (!t) return miss('p_edit', 'Write something, or remove the note'); keep('nt:' + id, {...n, t, e: Date.now()}); toast('Saved'); },
    pcode() { try { localStorage.removeItem(CODE); } catch {} toast('The code is gone'); }
  };
};
