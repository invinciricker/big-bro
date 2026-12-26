// What each screen looks like. Every function returns HTML; app.js puts it on the page and handles the taps.
import {S, me, pair, other, name, all, get, notes, state, live} from './store.js';
import * as Made from './claude.js';
import * as G from './guide.js';
import {codeForm} from './private.js';

export const $ = i => document.getElementById(i);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
export const nb = s => esc(s).replaceAll('M-Pesa', 'M-\u2060Pesa');
export const ksh = n => 'KSh ' + Number(n || 0).toLocaleString('en-US');
export const toNum = v => Math.round(Number(String(v || '').replace(/[^\d.]/g, ''))) || 0;
export const HEX = {pink: 'var(--pink)', mint: 'var(--mint)', aqua: 'var(--aqua)', sun: 'var(--sun)', lilac: 'var(--lilac)', cream: 'var(--cream)'};
const TONE = {dumbbell: 'pink', controller: 'mint', spool: 'aqua', plant: 'sun', stall: 'lilac', mic: 'mint', lens: 'pink', books: 'sun', plaster: 'aqua', bulb: 'lilac', 'goal-laptop': 'pink', compass: 'mint', umbrella: 'sun', drone: 'aqua', mapin: 'sun', panel: 'pink', honey: 'aqua', clap: 'pink', cap: 'sun', hen: 'lilac', cup: 'pink', lock: 'sun', tap: 'sun', letter: 'aqua', palette: 'mint', coins: 'mint', signpost: 'sun', 'goal-phone': 'lilac', goat: 'sun', basket: 'aqua', moto: 'pink', bricks: 'mint', gate: 'sun', sack: 'lilac', bottle: 'pink', mug: 'aqua', handset: 'mint', stairs: 'sun', diary: 'lilac', pig: 'sun', plane: 'pink', flag: 'sun', house: 'aqua', gift: 'pink', chat: 'mint', 'goal-bike': 'mint'};
export const tone = o => TONE[o] || 'sun';
export const hue = o => HEX[tone(o)], pic = o => `img/${/^[a-z-]+$/.test(o || '') ? o : 'bulb'}.webp`;
export const OBJ = ['dumbbell', 'controller', 'spool', 'plant', 'stall', 'mic', 'lens', 'books', 'plaster', 'bulb', 'drone', 'mapin', 'panel', 'honey', 'clap', 'palette', 'basket', 'moto', 'goat', 'cup', 'hen', 'gate', 'bricks', 'sack', 'cap', 'tap'];
export const OBJN = {dumbbell: 'Dumbbell', controller: 'Game controller', spool: 'Thread', plant: 'Plant', stall: 'Market stall', mic: 'Microphone', lens: 'Magnifying glass', books: 'Books', plaster: 'Plaster', bulb: 'Light bulb', drone: 'Drone', mapin: 'Map', panel: 'Solar panel', honey: 'Honey', clap: 'Film', palette: 'Paint', cup: 'Cup', hen: 'Hen', cap: 'Graduation cap', tap: 'Water tap', basket: 'Basket', moto: 'Wheel', goat: 'Goat', gate: 'Gate', bricks: 'Bricks', sack: 'Sack', pig: 'Piggy bank', plane: 'Plane', house: 'House', gift: 'Gift', flag: 'Flag on a mountain', chat: 'Chat', coins: 'Coins', umbrella: 'Umbrella', 'goal-bike': 'Bicycle', 'goal-phone': 'Phone', 'goal-laptop': 'Laptop'};
export const KINDS = {
  listen: ['Just listen', 'No fixing, no advice', 'mug', o => `Let ${o} talk. Ask what it was like, and keep your ideas for another day.`],
  think: ['Help me think', 'Ask me good questions', 'bulb', () => 'Start with a question: "What options do you see so far?"'],
  advise: ['Give me advice', 'Tell me what you would do', 'compass', o => `You were asked, so be honest. Give one idea, then let ${o} decide.`],
  rough: ['I\'m having a rough day', 'Just be there', 'umbrella', () => 'Show up quickly. A short voice note now is better than a perfect message tonight.'],
  off: ['Something is off between us', 'Can we talk within two days?', 'handset', () => 'Listen first. Say what you did and own it, then say how you will put it right.']
};
export const CATS = [['Food', '#ff3a14'], ['Transport', '#2438f5'], ['School', '#ffab00'], ['Phone', '#00a35e'], ['Free money', '#ff6fa8']];
export const GOALS = {bike: ['Bicycle', 23, 71, 1], phone: ['Phone', 7, 93, .7], laptop: ['Laptop', 15, 84, .84]};

/* ---------- reading what is there ---------- */
let L = [];
export const look = () => { L = all(); return L; };
export const latest = () => L.reduce((a, i) => i.wait ? a : Math.max(a, i.at), 0);
export const of = k => L.filter(i => i.kind === k);
export const C = (k = 'all') => S.content?.[k] || {};
export const lib = id => C().lib?.[id], big = () => esc(name('r')), them = () => esc(name(other())), kid = () => esc(name(pair()));
const nick = () => { const n = C('r').nick?.[pair()]; return n ? 'your ' + esc(n) : kid(); };
export const by = k => k === me() ? 'You' : esc(name(k)), R = () => me() === 'r';
// what is being typed is kept per person I am with, except on my own page (p_...)
export const did = i => i.startsWith('p_') ? i : pair() + '-' + i, val = i => S.ui.d?.[did(i)] || '';
export const lc = t => t[0].toLowerCase() + t.slice(1), cap = t => t[0].toUpperCase() + t.slice(1);
export const fmt = (t, o = {day: 'numeric', month: 'long'}) => new Intl.DateTimeFormat('en-GB', o).format(t);
export const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const noon = s => new Date(s + 'T12:00:00'), today = () => iso(Date.now());
export const ago = t => { const n = Math.round((noon(today()) - noon(iso(t))) / 864e5); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? fmt(t, {weekday: 'long'}) : fmt(t); };
const pick = (list, seed, n) => { const a = list.slice(); let s = 7; for (const c of String(seed)) s = (s * 31 + c.charCodeAt(0)) % 99991; for (let i = a.length - 1; i > 0; i--) { s = (s * 48271 + 11) % 99991; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, n); };

/* ---------- small pieces ---------- */
export const btn = (a, t, c = 'go', more = '') => `<button type="button" class="${c}" data-a="${a}" ${more}>${t}</button>`;
export const area = (i, l, n = 3, ph = '', max = 1000) => `<label for="${did(i)}">${l}<textarea id="${did(i)}" rows="${n}" maxlength="${max}" placeholder="${esc(ph)}">${esc(val(i))}</textarea></label>`;
export const inp = (i, l, at = '') => `<label for="${did(i)}">${l}<input id="${did(i)}" value="${esc(val(i))}" ${at}></label>`;
export const NUM = 'inputmode="numeric" maxlength="9" autocomplete="off"';
export const adder = (i, l, a, b = 'Add', at = 'maxlength="180"') => `<div class="add"><input id="${did(i)}" aria-label="${l}" placeholder="${l}" ${at} value="${esc(val(i))}">${btn(a, b)}</div>`;
export const fills = (i, list) => list?.length && !val(i) ? `<div class="chips">${list.map(t => btn(`fill:${i},` + esc(t), esc(t), '')).join('')}</div>` : '';
export const pile = a => `<div class="pile" aria-hidden="true">${a.map(([o, x, y, s, d], i) => `<div class="ob${s === Math.max(...a.map(e => e[3])) ? ' main' : ''}" style="--x:${x};--y:${y};--s:${s};--d:${d};--i:${i}"><img src="${pic(o)}" alt=""></div>`).join('')}</div>`;
export const card = (o, h, body, c = hue(o)) => `<div class="pn o" style="--c:${c}"><img class="po" src="${pic(o)}" alt="">${h ? `<h3>${h}</h3>` : ''}${body}</div>`;
const links = k => k?.length ? `<ul class="refs">${k.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a></li>`).join('')}</ul>` : '';
const offline = () => S.out.length || S.dirty ? !state.online : false;
const wa = t => 'https://wa.me/?text=' + encodeURIComponent(t);

/* ---------- the strand ---------- */
const BK = ['red', 'blue', 'grn', 'pink', 'white', 'yel', 'ink', 'brass'];
export const saved = g => of('put').filter(p => p.g === g).reduce((a, p) => a + p.n, 0);
export function moments() {
  const p = pair(), ev = [], a = Date.parse(S.people[p]?.at), b = Date.parse(S.people.r?.at);
  if (a && b) ev.push([Math.max(a, b), 'You both joined']);
  for (const r of of('round')) { const x = of('answer').filter(i => i.to === r.id); if (x.length > 1) ev.push([Math.max(...x.map(i => i.at)), 'You both answered: ' + r.q]); }
  of('rule').forEach((r, i) => ev.push([r.at, `Rule ${i + 1} went in the book`]));
  of('call').forEach(c => ev.push([c.at, 'You had a call']));
  of('idea').filter(i => i.by !== 'r').forEach(i => ev.push([i.at, R() ? `${name(p)} told you an idea` : `You told ${name('r')} an idea`]));
  of('made').forEach(i => ev.push([i.at, i.by === me() ? `You showed ${name(other())} what you made: ${i.n}` : `${name(i.by)} showed you: ${i.n}`]));
  of('need').filter(n => n.done && of('heard').some(h => h.to === n.id && h.w)).forEach(n => ev.push([n.at, 'You were there for each other']));
  of('yes').forEach(y => ev.push([y.at, 'You agreed on the money']));
  for (const g of of('goal')) { let t = 0; for (const x of of('put').filter(i => i.g === g.g)) { t += x.n; if (t >= g.n) { ev.push([x.at, `${GOALS[g.g]?.[0] || 'A'} goal reached`]); break; } } }
  return ev.sort((x, y) => x[0] - y[0]).map((e, i) => ({k: BK[i * 3 % 8], t: e[1]}));
}
export function strandBeads() {
  const m = moments(), real = m.slice(-11), hints = ['Next bead: both answer this week\'s question', 'Next bead: have your call', 'Next bead: add a rule to the book'];
  const empty = Array.from({length: Math.max(3, 9 - real.length)}, (_, i) => ({k: i % 2 ? 'clayb' : 'clay', t: hints[i % 3], clay: 1}));
  return {beads: [...real, ...empty], total: m.length, last: real.length - 1};
}

/* ---------- Us ---------- */
const round = () => {
  const r = of('round').at(-1); if (!r) return {};
  const a = of('answer').filter(x => x.to === r.id), mine = a.find(x => x.by === me()), theirs = a.find(x => x.by !== me());
  return {r, mine, theirs, both: mine && theirs};
};
const joined = () => R() ? S.people[pair()]?.at : S.people.r?.at;
function invite() {
  const p = pair(), l = S.ui.link?.[p];
  if (l) { const t = `Here is your own way into our app. It works once, so open it on your phone: ${l.url}`; return card('letter', `${kid()}'s link is ready`, `<p>It works once, until ${fmt(Date.parse(l.ends))}. Don't open it yourself, it's ${kid()}'s way in.</p><div class="row"><a class="go" href="${esc(wa(t))}" target="_blank" rel="noopener">Send on WhatsApp</a>${btn('copylink:' + p, 'Copy the link', 'alt')}</div>`); }
  return card('letter', `${kid()} isn't here yet`, `<p>Make a link that only ${kid()} can use, then send it.</p><div class="row">${btn('invite:' + p, 'Invite ' + kid())}</div>`);
}
function incoming() {
  const n = of('need').filter(x => x.by === other() && !x.done).at(-1); if (!n) return '';
  const K = KINDS[n.k] || KINDS.listen, h = of('heard').find(x => x.to === n.id);
  return `<section>${card(K[2], `${them()}: ${lc(K[0]).replace(/^i'm/, 'I\'m')}`, n.t ? `<p>${esc(n.t)}</p>` : '', HEX.pink)}<p class="soft"><b>How to help.</b> ${K[3](them())}</p>${h?.w ? `<p><b>You said you'll call ${h.w === 'now' ? 'now' : h.w}.</b></p>` : `<div class="row">${btn(`when:${n.id},now`, 'I\'m calling now')}${btn(`when:${n.id},today`, 'Later today', 'alt')}${btn(`when:${n.id},tomorrow`, 'Tomorrow', 'alt')}</div>`}</section>`;
}
function questions(r) {
  const used = new Set(of('round').map(x => x.q)), left = (C().q || []).filter(q => !used.has(q)), show = pick(left, r?.id + (S.ui.more || 0), 4);
  return `<div class="chips tall">${show.map(q => btn('ask:' + esc(q), esc(q), '')).join('')}</div><div class="row">${btn('more', 'Show me others', 'link')}</div>${adder('q', 'Or write your own question', 'askown', 'Ask it', 'maxlength="280"')}`;
}
function question() {
  const {r, mine, theirs, both} = round(), t = them();
  if (!r) return `<h2>Pick your first question</h2>${questions()}`;
  if (both) {
    const turn = r.by !== me() || Date.now() - Math.max(mine.at, theirs.at) > 4 * 864e5;
    return `<div class="bub"><b>${t}</b>${theirs.hid ? 'Opening...' : esc(theirs.t)}</div><div class="bub me"><b>You</b>${esc(mine.t)}</div>` + (turn ? `<h3>Your turn to pick the next question</h3>${questions(r)}` : `<p class="soft">${t} picks the next question.</p>`);
  }
  if (mine) return `<div class="bub me"><b>You</b>${esc(mine.t)}</div><p class="soft">It opens for both of you when ${t} answers. No rush.</p>`;
  return `${theirs ? `<div class="shut"><i></i><i></i><i></i><b>${t} has answered. Reply to open it.</b></div>` : ''}${area('ans', 'Your answer', 3)}${btn('answer', 'Share my answer')}<div>${btn('skip', S.ui.skip ? 'Keep this question' : 'Try another question', 'link')}</div>${S.ui.skip ? questions(r) : ''}`;
}
const chose = () => { try { return !!(localStorage.getItem('bigbro.look') || localStorage.getItem('bigbro.look0')); } catch { return false; } };
const FIRST = () => {
  const p = pair(), a = [...(C(p).guide ? [['See what this app is for', !!get('saw:guide'), 'guide:']] : []), ['Answer the first question', of('answer').some(x => x.by === me()), 'tab:us'], ['Pick your colours', chose(), 'acct:look']];
  a.push(p === 's' ? ['Flip a few cards and keep the days you like', notes('card:').length > 2, 'go:proj,try'] : ['Look through the ideas and start one', notes('pj:').length > 0, 'go:proj,lib']);
  a.push([`Tell ${name('r')} one thing you need`, of('need').some(x => x.by === me()) || of('idea').some(x => x.by === me()), 'tab:need']);
  if (!installed()) a.push(['Put the app on your home screen', false, 'install']);
  return a;
};
export const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const phone = () => /android|iphone|ipad|ipod/i.test(navigator.userAgent);
function start() {
  if (get('set:start') || live.demo) return '';
  if (R()) return installed() || !phone() ? '' : `<section>${card('goal-phone', 'Keep it on your home screen', `<p>It opens like any other app, and updates by itself.</p><div class="row">${btn('install', 'Show me how')}${btn('hide:start', 'Not now', 'link')}</div>`)}</section>`;
  const f = FIRST(); if (f.every(x => x[1])) return '';
  return `<section><div class="pn" style="--c:${HEX.mint}"><h3>Your first few minutes</h3><ul class="todo">${f.map(([t, ok, a]) => `<li class="${ok ? 'ok' : ''}">${ok ? `<span>${esc(t)}</span>` : btn(a, esc(t), '')}</li>`).join('')}</ul><div>${btn('hide:start', 'Hide this', 'link')}</div></div></section>`;
}
function bigBro() {
  const w = C('r').week?.[pair()] || []; if (!R() || !w.length) return '';
  const wk = Math.floor((Date.now() / 864e5 + 3) / 7), i = (wk + (S.ui.nudge || 0)) % w.length, rem = notes('rem:' + pair() + ':');
  return `<section>${card('compass', 'One good thing to do this week', `<p>${esc(w[i].replaceAll('{n}', name(pair())))}</p><div>${btn('nudge', 'Give me another', 'link')}</div>`, HEX.lilac)}</section>
  <section><h2>Worth remembering</h2><ul class="li">${rem.map(x => `<li><span>${esc(x.v)}</span>${btn('unrem:' + x.key, 'Remove', '', `aria-label="Remove ${esc(x.v)}"`)}</li>`).join('') || '<li><span class="soft">An exam date, a friend\'s name, a favourite meal. Ask about it next week.</span></li>'}</ul>${adder('rem', `Something about ${kid()}`, 'rem')}${rem.length < 4 ? fills('rem', C('r').rem) : ''}<p class="soft">Only you can read these.</p></section>`;
}
export function us() {
  const tones = [HEX.sun, HEX.aqua, HEX.pink, HEX.mint, HEX.lilac, HEX.cream], topics = of('topic'), old = of('round').filter(r => of('answer').filter(a => a.to === r.id && a.t).length > 1).slice(0, -1).reverse();
  const rules = of('rule'), hint = rules.length < 6 ? pick(C().rules || [], rules.length + pair(), 3) : [];
  return G.news() + (joined() || !R() ? '' : `<section>${invite()}</section>`) + `<section>${joined() || of('answer').length ? '' : `<p class="soft">Answer first, and it will be waiting when ${them()} arrives.</p>`}${question()}</section>` + incoming() + start() +
  `<section><h2>Next call</h2><ul class="li">${topics.map(c => `<li><span>${esc(c.t)}<small>${by(c.by)}</small></span>${c.by === me() ? btn('drop:topic,' + c.id, 'Remove', '', `aria-label="Remove ${esc(c.t)}"`) : ''}</li>`).join('') || '<li><span class="soft">Nothing to talk about yet. Add one thing each before you ring.</span></li>'}</ul>${adder('topic', 'Something to talk about', 'topic')}${topics.length < 3 ? fills('topic', pick(C().topics || [], today() + topics.length, 3)) : ''}<div>${btn('called', 'We had our call', 'alt')}</div></section>` + bigBro() +
  `<section><h2>Our rulebook</h2>${rules.length ? `<ul class="fan">${rules.map((r, i) => `<li style="background:${tones[i % 6]};--r:${[-2.5, 1.6, -1, 2.2][i % 4]}deg"><span class="xl">${i + 1}</span><p>${esc(r.t)}</p><small>${by(r.by)}</small></li>`).join('')}</ul>` : '<p class="soft">Rules life taught you, big or silly. Start with one of these, or write your own.</p>'}${adder('rule', 'A rule life taught you', 'rule')}${fills('rule', hint)}</section>` +
  (old.length ? `<section><details><summary>Look back at ${old.length} ${old.length === 1 ? 'question' : 'questions'}</summary>${old.map(r => `<div class="past"><h3>${esc(r.q)}</h3>${of('answer').filter(a => a.to === r.id).map(a => `<p><b>${by(a.by)}</b> ${esc(a.t)}</p>`).join('')}</div>`).join('')}</details></section>` : '') +
  '<section><p class="soft">Every bead on the strand is something you did together. Tap one to see what it was. The white ones are waiting for you.</p></section>';
}

/* ---------- I need ---------- */
export function need() {
  const mine = of('need').filter(x => x.by === me() && !x.done).at(-1), k = S.ui.kind, t = them(), inc = incoming(), h = mine && of('heard').find(x => x.to === mine.id), K = mine && KINDS[mine.k];
  const quiet = ['listen', 'rough'].includes(k);
  return inc + (mine ? `<section><h2>You asked ${t}</h2>${card(K[2], K[0], mine.t ? `<p>${esc(mine.t)}</p>` : '', HEX.sun)}<p>${h?.w ? `<b>${t} will call ${h.w === 'now' ? 'you now' : h.w}.</b>` : h ? `<b>${t} has seen it.</b>` : `Sent. ${t} will see it when the app opens.`}</p><div class="row">${h?.w ? '' : `<a class="go" href="${esc(wa('I put something in our app. Have a look when you can.'))}" target="_blank" rel="noopener">Nudge ${t} on WhatsApp</a>`}${btn('talked:' + mine.id, 'We\'ve talked', 'alt')}${btn('drop:need,' + mine.id, 'Take it back', 'link')}</div></section>`
    : `<section>${inc ? '<h2>And you?</h2>' : ''}<div class="tiles">${Object.entries(KINDS).map(([i, v]) => `<button type="button" class="tile" id="k-${i}" data-a="kind:${i}" aria-pressed="${k === i}"><img src="${pic(v[2])}" alt="">${v[0]}<small>${v[1]}</small></button>`).join('')}</div>${k ? `${area('need', quiet ? 'What\'s going on? You can leave this empty.' : 'What\'s going on?')}${fills('need', C().say?.[k])}${btn('need', 'Send to ' + t)}` : ''}</section>`)
    + `<section><h2>Someone else to call</h2><p class="soft">What you say here stays between the two of you, unless somebody is in danger. These people help for free.</p><ul class="li help">${(C().help || []).map(x => `<li><span><b>${esc(x.n)}</b><small>${esc(x.t)}</small></span><a href="tel:${esc(x.tel)}">Call</a></li>`).join('')}</ul></section>`;
}

/* ---------- Projects ---------- */
export const projects = () => notes('pj:').map(x => ({id: x.id, d: [], q: [], ...x.v})).sort((a, b) => (a.at || 0) - (b.at || 0));
export const steps = n => { const c = [HEX.sun, '#fff3dc', 'var(--red)', HEX.pink], s = Math.min(n, 6); return `<div class="st" aria-hidden="true">${Array.from({length: s}, (_, i) => `<i style="--h:${i};--c:${c[i % 4]}"></i>`).join('')}<i class="n" style="--h:${s};--c:#8a819c"></i></div>`; };
export const pjCard = (o, t, line, foot, a, id = '') => `<button type="button" class="pj" ${id ? `id="${id}"` : ''} data-a="${a}" style="--c:${hue(o)}"><b class="xl">${t}</b><span>${line}</span>${foot ? `<em>${foot}</em>` : ''}<img src="${pic(o)}" alt="" loading="lazy"></button>`;
const nows = () => (C(pair()).now || []).map(id => ({id, ...C().now?.[id]})).filter(x => x.t && (!x.d || x.d >= today())).sort((a, b) => (a.d && !a.from ? a.d : '9') < (b.d && !b.from ? b.d : '9') ? -1 : 1);
const when = x => x.tag ? esc(x.tag) : x.from && x.from > today() ? 'Opens ' + fmt(noon(x.from)) : x.d ? (() => { const n = Math.round((noon(x.d) - noon(today())) / 864e5); return n < 1 ? 'Closes today' : n === 1 ? 'Closes tomorrow' : 'Closes ' + fmt(noon(x.d)); })() : 'Open now';
export const urgent = () => nows().filter(x => x.d && (!x.from || x.from <= today()) && noon(x.d) - Date.now() < 30 * 864e5 && !get('saw:' + x.id));
const openNow = () => { const n = nows(); return n.length ? `<section><h2>Open now</h2><p class="soft">${R() ? `What ${kid()} sees. Point one out if it fits.` : 'Real things you can use or apply for.'}</p><ul class="nows">${n.map(x => `<li><button type="button" id="n-${x.id}" data-a="open:now,${x.id}" style="--c:${hue(x.o)}"><img src="${pic(x.o)}" alt="" loading="lazy"><em>${when(x)}</em><b>${nb(x.t)}</b><span>${esc(x.w)}</span></button></li>`).join('')}</ul></section>` : ''; };
const THEMES = ['making things', 'solving puzzles', 'looking after people', 'being heard', 'running things', 'working outdoors'];
function library() {
  const ids = C(pair()).lib || [], f = S.ui.theme || '', best = liked().best, list = ids.filter(i => lib(i) && (!f || (f === 'phone' ? lib(i).f : lib(i).t === f)));
  if (!f && best.length && best.length < 4) list.sort((a, b) => best.includes(lib(b).t) - best.includes(lib(a).t));
  const n = S.ui.all ? list.length : 6;
  return `<section><h2>${R() ? `Paths ${kid()} can look at` : 'Paths you can try'}</h2><p class="soft">Each one starts with something small enough for this week.</p><div class="tabs" role="group" aria-label="Kind of path">${[['', 'All'], ['phone', 'A phone is enough'], ...THEMES.map(t => [t, cap(t)])].map(([k, t]) => btn('theme:' + k, t, '', `aria-pressed="${f === k}"`)).join('')}</div>${list.slice(0, n).map(i => { const x = lib(i), on = projects().some(p => p.l === i); return pjCard(x.o, esc(x.n), esc(x.h), on ? 'You started this' : esc(x.c), 'open:lib,' + i, 'l-' + i); }).join('')}${list.length > n ? `<div>${btn('showall', `Show ${list.length - n} more`, 'alt')}</div>` : ''}${list.length ? '' : '<p class="soft">Nothing here for that one yet.</p>'}</section>`;
}
const ME_WAY = () => { const m = {}; projects().forEach(p => { if (p.l) m[p.l] = p.id; }); return m; };
function path(id) {
  const x = lib(id), on = ME_WAY()[id], y = C(pair()).why?.[id];
  return `<div class="wrap"><div>${btn('open:', 'Back', 'link')}</div><div class="pn" style="--c:${HEX.sun}"><h3>${R() ? 'It starts with' : 'This week'}</h3><p class="xl" style="font-size:22px">${esc(x.s[0])}</p>${R() ? '' : `<div>${on ? btn('open:pj,' + on, 'Open my project') : btn('take:' + id, 'Start this')}</div>`}</div></div>
  <section><h2>One step at a time</h2><ol class="ladder">${x.s.map((t, i) => `<li style="--n:${i}"><span>${esc(t)}</span></li>`).join('')}</ol></section>
  <section><ul class="facts"><li><b>Cost</b><span>${esc(x.c)}${x.f ? '. A phone is enough to start.' : ''}</span></li><li><b>Can lead to</b><span>${esc(x.l)}</span></li><li><b>Watch out</b><span>${esc(x.w)}</span></li>${y ? `<li><b>Near you</b><span>${esc(y[0])}${y[1] ? links([y[1]]) : ''}</span></li>` : ''}</ul>${x.k ? `${(k => k.length ? `<h3>Look it up</h3>${links(k)}` : '')(x.k.filter(l => l[1] !== y?.[1]?.[1]))}<p class="soft">Checked on ${fmt(noon(C().checked))}. Prices and dates change, so ask before you pay.</p>` : ''}</section>
  <section>${R() ? `<h2>Suggest it to ${kid()}</h2>${area('sug', `Why you thought of ${kid()}`, 2, 'An idea, not an instruction')}<div>${btn('suggest:' + id, 'Send to ' + kid())}</div>` : `<h2>Tell ${big()} about this</h2>${area('sug', 'What do you think of it?', 2)}<div>${btn('suggest:' + id, 'Send to ' + big(), 'alt')}</div>`}</section>`;
}
function chance(id) {
  const x = C().now[id];
  return `<div class="wrap"><div>${btn('open:', 'Back', 'link')}</div><p class="tag">${when(x)}</p><p style="font-size:18px;font-weight:600">${esc(x.p)}</p><div class="pn" style="--c:${HEX.sun}"><h3>What to do</h3><p>${esc(x.a)}</p>${x.tel ? `<div><a class="go" href="tel:${esc(encodeURIComponent(x.tel))}">Dial ${esc(x.tel)}</a></div>` : ''}</div><ul class="facts"><li><b>For</b><span>${esc(x.w)}</span></li><li><b>Be careful</b><span>${esc(x.c)}</span></li></ul><h3>Check it yourself</h3>${links(x.k)}<p class="soft">Checked on ${fmt(noon(C().checked))}.</p></div>`;
}
export function liked() {
  const D = C().deck || [], got = notes('card:'), yes = got.filter(x => x.v === 'y').map(x => +x.id).filter(i => D[i]), n = {}; yes.forEach(i => { n[D[i][2]] = (n[D[i][2]] || 0) + 1; });
  const top = Object.entries(n).sort((a, b) => b[1] - a[1]); return {yes, left: D.map((_, i) => i).filter(i => !got.some(g => +g.id === i)), best: top.filter(x => x[1] === top[0][1]).map(x => x[0])};
}
function explore() {
  const D = C().deck || [], {yes, left, best} = liked(), ways = ME_WAY();
  return `<section><h2>Try some lives on</h2><p class="soft">Would you like a day like this? Go with your first feeling. You can drag the cards.</p>${left.length ? `<div class="deck">${left.slice(0, 4).reverse().map(i => { const k = left.indexOf(i); return `<article class="dc" data-k="${k}" data-i="${i}" style="--k:${k};--z:${i % 2 ? -1.6 : 1.8};--c:${hue(D[i][0])};${k ? '' : 'z-index:5'}"${k ? ' aria-hidden="true"' : ''}><img src="${pic(D[i][0])}" alt="" draggable="false"><p>${esc(D[i][1])}</p></article>`; }).join('')}</div><div class="yn">${btn('no', 'Not me', 'alt')}${btn('yes', 'I\'d like that')}</div><p class="soft center">${D.length - left.length} of ${D.length}</p>` : `<div class="row">${btn('again', 'Go through the cards again', 'alt')}</div>`}</section>
  ${yes.length ? `<section><h2>You keep choosing ${best.length > 2 ? 'a real mix' : best.join(' and ')}</h2><div class="kept" aria-hidden="true">${yes.map(i => `<img src="${pic(D[i][0])}" alt="">`).join('')}</div><p>Test one for real. Each of these is small and close to free.</p><ul class="li">${yes.map(i => `<li><span>${esc(D[i][3])}</span>${ways[D[i][4]] ? '<b>Started</b>' : btn('open:lib,' + D[i][4], 'See the steps', '', `aria-label="See the steps: ${esc(D[i][3])}"`)}</li>`).join('')}</ul></section>` : ''}`;
}
const people = () => { const p = C(pair()).people || []; return p.length ? `<section><h2>They were working it out once, too</h2><ul class="ppl">${p.map(x => `<li style="--c:${hue(x[2])}"><h3>${esc(x[0])}</h3><p>${esc(x[1])}</p><img src="${pic(x[2])}" alt="" loading="lazy"></li>`).join('')}</ul></section>` : ''; };
function food() {
  const f = C(pair()).food; if (!f) return '';
  const kg = get('set:kg') || 0, eat = get('eat:' + today()) || {}, goal = Math.round(kg * f.perkg), sum = f.list.reduce((a, x) => a + (eat[x[0]] || 0) * x[2], 0), src = C().src?.protein;
  return `<section><h2>Enough food to grow</h2><p>Muscle needs protein all day, not only after the gym. Studies stop finding extra muscle above about ${f.perkg} g for each kilo you weigh. Ordinary food counts.</p><div class="pn" style="--c:${HEX.mint}">${kg ? `<p class="xl big">${sum} of ${goal} g</p><div class="bar"><i style="--w:${Math.min(100, sum / goal * 100)}%"></i></div><ul class="eat">${f.list.map(([n, w, g]) => `<li><span><b>${esc(n)}</b><small>${esc(w)}, about ${g}&nbsp;g</small></span>${btn(`eat:${esc(n)},-1`, '&minus;', 'pm', `aria-label="One less: ${esc(n)}" ${eat[n] ? '' : 'disabled'}`)}<output>${eat[n] || 0}</output>${btn(`eat:${esc(n)},1`, '+', 'pm', `aria-label="One more: ${esc(n)}"`)}</li>`).join('')}</ul><p class="soft">It starts again every morning. ${btn('nokg', 'Change my weight', 'link')}</p>` : `${inp('kg', 'What do you weigh, in kilos?', NUM)}<div>${btn('kg', 'Show my number')}</div><p class="soft">Only you see this.</p>`}</div>${src ? links([src]) : ''}</section>`;
}
function list() {
  const p = projects(), o = val('o') || OBJ[0], quick = (C(pair()).start || []).filter(x => lib(x[0]) && !p.some(y => y.l === x[0]));
  return `<section>${p.map(x => pjCard(x.o, esc(x.n), esc(x.x || (x.q.length ? 'Choose your next step' : 'Set a next step')), (x.d.length ? x.d.length + (x.d.length === 1 ? ' step done. ' : ' steps done. ') : '') + (x.open ? `${big()} can see this` : 'Private'), 'open:pj,' + x.id, 'pj-' + x.id)).join('')}${quick.length ? `<h2>${p.length ? 'Start another one' : 'Start with one of these'}</h2><div class="picks">${quick.map(x => `<button type="button" class="pick" id="s-${x[0]}" data-a="open:lib,${x[0]}"><img src="${pic(lib(x[0]).o)}" alt="">${esc(x[1])}</button>`).join('')}</div><div>${btn('go:proj,' + (pair() === 's' ? 'try' : 'lib'), `See all ${(C(pair()).lib || []).length} paths`, 'alt')}</div>` : ''}</section>
  <section><h2>Start something of your own</h2>${inp('pn', 'What do you want to call it?', 'maxlength="50"')}${fills('pn', C(pair()).own)}<div class="objs" role="group" aria-label="Pick an object">${OBJ.map(k => `<button type="button" data-a="o:${k}" aria-pressed="${k === o}" aria-label="${OBJN[k]}"><img src="${pic(k)}" alt="" loading="lazy"></button>`).join('')}</div>${inp('px', 'The smallest first step', 'maxlength="180"')}<div>${btn('newpj', 'Start it')}</div></section>`;
}
function detail(x) {
  const c = of('cheer').find(i => i.to === x.id), more = x.o === 'dumbbell' ? food() : '';
  return `<div class="wrap"><div>${btn('open:', 'All my projects', 'link')}</div>${steps(x.d.length)}${c ? `<p class="tag">${big()} says well done</p>` : ''}<h2>Next step</h2>${x.x ? `<p style="font-size:20px;font-weight:650">${esc(x.x)}</p><div class="row">${btn('did', 'I did it')}${btn('swap', 'Change it', 'link')}</div>` : adder('next', 'The next small step', 'next', 'Set')}${x.q.length ? `<p class="soft">After that: ${esc(lc(x.q[0]))}</p>` : ''}${x.l && lib(x.l) ? `<div>${btn('open:lib,' + x.l, 'See the whole path', 'link')}</div>` : ''}</div>${more}
  ${x.d.length ? `<section><h2>Done so far</h2><ul class="li">${x.d.slice().reverse().map(d => `<li><span>${esc(d)}</span></li>`).join('')}</ul></section>` : ''}
  <section><h2>Why it matters to you</h2>${area('why' + x.id, 'In your own words', 2, '', 500)}<div>${btn('why', 'Save', 'alt')}</div></section>
  <section><h2>Who sees it</h2><p>${x.open ? `${big()} can see the name, your next step and what you have done. The rest stays with you.` : 'Only you. Nobody else can open it.'}</p><div class="row">${btn('share', x.open ? 'Make it private' : `Show it to ${big()}`, 'alt')}${btn('del', 'Remove this project', 'link')}</div></section>`;
}
function ideas() {
  const list = of('idea').slice().reverse(), r = R();
  return `<section>${list.map(x => { const re = of('reply').filter(y => y.to === x.id), l = x.l && lib(x.l); return `${card(l ? l.o : x.o || 'bulb', x.by === me() ? 'Your idea' : them() + '\'s idea', `${l ? `<p>${btn('open:lib,' + x.l, esc(l.n), 'link')}</p>` : ''}<p style="font-weight:650">${esc(x.t)}</p>`)}${re.map(m => `<div class="bub${m.by === me() ? ' me' : ''}"><b>${by(m.by)}</b>${esc(m.t)}</div>`).join('')}${r && x.by !== 'r' && !re.some(m => m.by === 'r') ? '<p class="soft">Ask two questions before you give your opinion.</p>' : ''}${adder('re' + x.id, 'Write back', 'reply:' + x.id, 'Send', 'maxlength="900"')}${x.by === me() && !re.length ? `<div>${btn('drop:idea,' + x.id, 'Take it back', 'link')}</div>` : ''}`; }).join('') || `<h2>${r ? 'Nothing shared yet' : `Tell ${big()} an idea`}</h2><p class="soft">${r ? `${kid()} is thinking in private. An idea shows up here when ${kid()} sends one.` : `It can be half an idea. ${big()} sees only what you send.`}</p>`}</section>
  <section><h2>${r ? 'Suggest something' : list.length ? 'Another idea' : 'What\'s on your mind?'}</h2>${area('idea', r ? 'An idea, not an instruction' : 'In your own words', 3, r ? 'Have you ever thought about...' : 'What if I...')}${r ? '' : fills('idea', C(pair()).tell)}<div>${btn('idea', 'Send to ' + them())}</div></section>` + doing();
}
function doing() {
  const x = of('doing').find(i => i.by === 'r'), r = R();
  if (!r) return x ? `<section><h2>What your big bro is building</h2>${card(x.o || 'bulb', esc(x.n), x.t ? `<p>${esc(x.t)}</p>` : '', HEX.lilac)}</section>` : '';
  return `<section><h2>What you are building</h2><p class="soft">Show your own try-outs too, with the hard parts left in.</p>${x ? card(x.o || 'bulb', esc(x.n), x.t ? `<p>${esc(x.t)}</p>` : '', HEX.lilac) : ''}${inp('dn', 'Your project', 'maxlength="60"')}${area('dt', `What ${kid()} will read`, 2, '', 500)}<div>${btn('doing', x ? 'Update it' : 'Show it to ' + kid(), 'alt')}</div></section>`;
}
export const thinkNotes = () => {
  const T = C(pair()).think || [], D = C().deck || [], p = projects(), a = notes('th:').filter(x => T[x.id]), {yes} = liked();
  return [p.length ? 'What I am working on:\n' + p.map(x => `- ${x.n}${x.w ? ` (why: ${x.w})` : ''}. Next: ${x.x || 'not set'}. Done: ${x.d.join('; ') || 'nothing yet'}`).join('\n') : '', a.length ? 'Questions I answered for myself:\n' + a.map(x => `- ${T[x.id]}\n  ${x.v}`).join('\n') : '', yes.length ? 'Days I would like to live:\n' + yes.map(i => '- ' + D[i][1]).join('\n') : ''].filter(Boolean).join('\n\n');
};
function helper() {
  if (live.chat) {
    const c = notes('chat:');
    return `<div class="cl"><h2>Think it over with Claude</h2><p class="soft">Claude reads your notes in Projects so it can help. ${big()} doesn't see this page.</p><div class="log" id="log">${c.map(x => `<div class="bub${x.v.by === 'me' ? ' me' : ''}">${esc(x.v.t)}</div>`).join('')}${live.asking ? '<div class="bub" id="live">Thinking...</div>' : ''}</div><div class="chips">${['Ask me a question that makes me think', 'What do you notice about me?', 'Give me one small step for this week'].map(t => btn('cq', t, '')).join('')}</div>${adder('cl', 'Write to Claude', 'cl', live.asking ? 'Stop' : 'Send', 'maxlength="900"')}${c.length ? `<div>${btn('clr', 'Clear this chat', 'link')}</div>` : ''}</div>`;
  }
  const n = thinkNotes();
  return `<div class="cl"><h2>Think it over with Claude</h2><p>Claude is an AI you can talk to. Copy your notes here, then paste them in the chat that opens. Only what you paste goes there.</p>${n ? `<details><summary>See what will be copied</summary><pre>${esc(n)}</pre></details>` : '<p class="soft">Answer one question above or start a project first, so Claude has something to go on.</p>'}<div>${btn('claude', 'Copy my notes and open Claude', 'go', n ? '' : 'disabled')}</div><p class="soft">It can be wrong about prices, courses and dates, so check those with a person.</p></div>`;
}
function think() {
  const T = C(pair()).think || []; if (!T.length) return '';
  const i = (S.ui.ti || 0) % T.length, a = get('th:' + i), done = notes('th:').filter(x => T[x.id]);
  return `<div class="wrap"><div class="pn" style="--c:${HEX.sun}"><p class="xl" style="font-size:23px">${esc(T[i])}</p>${area('th' + i, 'Only you can read your answer', 4, '', 1500)}<div class="row">${btn('th', a ? 'Save changes' : 'Keep my answer')}${btn('thn', 'Another question', 'link')}</div></div>${done.length ? `<ul class="li">${done.map(x => `<li><span><small>${esc(T[x.id])}</small>${esc(x.v)}</span>${btn('the:' + x.id, 'Edit', '')}</li>`).join('')}</ul>` : ''}${helper()}</div>`;
}
function showing() {
  const p = of('pj');
  return `<section>${p.length ? `<h2>${kid()} is showing you</h2>` : `<h2>Nothing to see yet</h2><p class="soft">${kid()} chooses which projects to show you. Until then, they stay private.</p>`}${p.map(x => { const n = x.d?.length || 0, c = of('cheer').find(i => i.to === x.id); return `<div class="pj" style="--c:${hue(x.o)}"><b class="xl">${esc(x.n)}</b><span>${x.x ? 'Next: ' + esc(lc(x.x)) : ''}</span><em>${n ? 'Latest: ' + esc(lc(x.d.at(-1))) : 'Just started'}</em><img src="${pic(x.o)}" alt="">${n && (!c || c.n < n) ? `<div>${btn(`cheer:${x.id},${n}`, 'Say well done')}</div>` : c ? '<em>You said well done</em>' : ''}</div>`; }).join('')}</section>`;
}
const SUBS = {b: [['pj', 'My projects'], ['lib', 'Ideas'], ['made', 'With Claude'], ['think', 'Think'], ['ideas', 'Tell']], s: [['try', 'Explore'], ['pj', 'My projects'], ['made', 'With Claude'], ['think', 'Think'], ['ideas', 'Tell']], r: [['ideas', 'Ideas'], ['made', 'With Claude'], ['show', 'Projects'], ['paths', 'Paths']]};
export const sub = () => { const l = SUBS[me()], u = S.ui.sub; return l.some(x => x[0] === u) ? u : l[0][0]; };
export const opened = () => { const [k, id] = (S.ui.open || '').split(','); return k === 'lib' && lib(id) ? {k, id, x: lib(id)} : k === 'now' && C().now?.[id] ? {k, id, x: C().now[id]} : k === 'ask' ? (x => x ? {k, id, x} : null)(Made.tries()[id]) : k === 'pj' && !R() ? (x => x ? {k, id, x} : null)(projects().find(p => p.id === id)) : null; };
// something new in one part of Projects, until that part is opened
export function fresh(u) {
  const saw = S.ui.saw || {}, t = saw[pair() + 'u-' + u] ?? saw[pair() + 'proj'] ?? 0, new_ = (k, on) => of(k).some(x => x.by !== me() && x.at > t && (!on || of(on).some(i => i.id === x.to)));
  return {ideas: () => new_('idea') || new_('reply', 'idea'), made: () => new_('made') || new_('reply', 'made') || new_('cheer', 'made'), show: () => new_('pj'), pj: () => new_('cheer', 'pj')}[u]?.() || false;
}
export const freshSub = () => (SUBS[me()].find(x => fresh(x[0])) || [''])[0], freshAny = () => !!freshSub();
export function proj() {
  const o = opened(), u = sub(); if (o) return {lib: () => path(o.id), now: () => chance(o.id), pj: () => detail(o.x), ask: () => Made.ask(o.id)}[o.k]();
  return `<div class="wrap" style="padding-bottom:0"><div class="tabs" role="group" aria-label="Projects">${SUBS[me()].map(t => btn('sub:' + t[0], (t[1] === 'Tell' ? 'Tell ' + big() : t[1]) + (u !== t[0] && fresh(t[0]) ? '<em role="img" aria-label="Something new"></em>' : ''), '', `id="u-${t[0]}" aria-pressed="${u === t[0]}"`)).join('')}</div></div>` + {pj: list, think, ideas, made: Made.made, show: showing, try: () => explore() + openNow() + library() + people(), lib: () => openNow() + library() + (projects().some(p => p.o === 'dumbbell') ? '' : food()) + explore() + people(), paths: () => openNow() + library()}[u]();
}

/* ---------- Money ---------- */
const bars = t => { const top = Math.max(1, ...t.map(x => x[1])); return `<ul class="bars">${t.map(x => `<li><span>${esc(x[0])}</span><span>${ksh(x[1])}</span><i style="--w:${x[1] / top * 100}%;--c:${CATS.find(c => c[0] === x[0])?.[1] || '#8a819c'}"></i></li>`).join('')}</ul>`; };
export const week = (back = S.ui.back || 0) => { const d = noon(today()), a = new Date(d); a.setDate(d.getDate() - (d.getDay() + 6) % 7 - back * 7); const z = new Date(a); z.setDate(a.getDate() + 6); return [iso(a), iso(z)]; };
export const spent = (w = week()) => notes('sp:').map(x => ({key: x.key, ...x.v})).filter(x => x.at >= w[0] && x.at <= w[1]).sort((a, b) => a.at < b.at ? 1 : -1);
export const totals = (w = week()) => CATS.slice(0, 4).map(c => [c[0], spent(w).filter(x => x.c === c[0]).reduce((a, x) => a + x.n, 0)]).filter(x => x[1]);
const span = (a, z) => `${fmt(noon(a), {day: 'numeric', month: a.slice(5, 7) === z.slice(5, 7) ? undefined : 'short'})} to ${fmt(noon(z), {day: 'numeric', month: 'short'})}`;
const sums = () => { const m = {}; of('sum').forEach(x => { m[x.a] = x; }); return Object.values(m).sort((a, b) => a.a < b.a ? 1 : -1); };
export function goal() { const g = S.ui.g || 'bike', x = of('goal').find(i => i.g === g); return {g, id: x?.id, n: x?.n || 0, got: saved(g)}; }
function dues(deal, yes) {
  const paid = new Set(of('paid').map(p => p.m)), d = new Date(yes.at), out = []; let y = d.getFullYear(), m = d.getMonth(); if (d.getDate() > deal.d) m++;
  for (let i = 0; i < 40; i++, m++) { const t = new Date(y, m, deal.d, 12), k = iso(t).slice(0, 7); out.push({k, t, paid: paid.has(k)}); if (t > Date.now() && !paid.has(k)) break; }
  return out;
}
function deal() {
  const ds = of('deal'), ok = ds.filter(d => of('yes').some(y => y.to === d.id)).at(-1), last = ds.at(-1), open = last && last !== ok && (!ok || last.at > ok.at) ? last : null, t = them();
  const form = `${inp('dn2', 'KSh every month', NUM)}<div class="two">${inp('df', 'Of which free money', NUM)}${inp('dd', 'Day of the month', 'inputmode="numeric" maxlength="2" placeholder="1"')}</div><p class="soft">Free money is ${R() ? `${kid()}\'s` : 'yours'} to spend with nothing to explain.</p><div>${btn('deal', 'Suggest this to ' + t)}</div>`;
  const line = d => `<p class="xl big">${ksh(d.n)}</p><p>On the ${d.d}${d.d % 10 === 1 && d.d !== 11 ? 'st' : d.d % 10 === 2 && d.d !== 12 ? 'nd' : d.d % 10 === 3 && d.d !== 13 ? 'rd' : 'th'} of every month.${d.f ? ` ${ksh(d.f)} of it is free money, with nothing to explain.` : ''}</p>`;
  let a = '';
  if (ok) {
    const all = dues(ok, of('yes').find(y => y.to === ok.id)), next = all.find(x => !x.paid) || all.at(-1), prev = all.filter(x => x.paid).at(-1), mon = x => fmt(x.t, {month: 'long'});
    a = `<div class="pn" style="--c:${HEX.sun}"><h3>What we agreed</h3>${line(ok)}${prev ? `<p><b>${mon(prev)}:</b> sent.</p>` : ''}${next && !next.paid ? `<p><b>${mon(next)}:</b> due on ${fmt(next.t)}.</p>` : ''}${R() ? `<div class="row">${next && !next.paid ? btn('paid:' + next.k, `Mark ${mon(next)} as sent`) : ''}${prev ? btn('unpaid:' + prev.k, `Undo ${mon(prev)}`, 'link') : ''}</div>` : ''}</div>`;
  }
  if (open) a += `<div class="pn" style="--c:${HEX.lilac}"><h3>${open.by === me() ? 'You suggested' : t + ' suggests'}</h3>${line(open)}${open.by === me() ? `<p>Waiting for ${t}.</p><div>${btn('drop:deal,' + open.id, 'Take it back', 'link')}</div>` : `<div class="row">${btn('agree:' + open.id, 'That works for me')}</div><p>Or suggest something else below.</p>`}</div>`;
  const show = !ok && !open || S.ui.redeal || (open && open.by !== me());
  return `<section>${ok || open ? '' : '<h2>Agree on an amount once</h2><p class="soft">Then nobody has to ask every month. Either of you can suggest it.</p>'}${a}${show ? form : open ? '' : `<div>${btn('redeal', 'Suggest a change', 'link')}</div>`}</section>`;
}
function asks() {
  const list = of('ask'), x = list.at(-1), s = x && of('say').find(i => i.to === x.id), t = them(), res = s && {yes: `Yes to ${ksh(s.n)}`, part: `Yes to ${ksh(s.n)} of it`, no: 'Not this month'}[s.st];
  if (R()) return x ? `<section><h2>${t} asked for something extra</h2><p><b>${ksh(x.n)}</b> for ${esc(x.y)}</p>${s && !S.ui.resay ? `<p>You answered: <b>${res}</b></p><div>${btn('resay', 'Change my answer', 'link')}</div>` : `<div class="row">${btn(`say:${x.id},yes`, 'Yes')}${btn(`say:${x.id},no`, 'Not this month', 'alt')}</div>${adder('part', 'Or offer part of it, in KSh', `say:${x.id},part`, 'Offer', NUM)}`}</section>` : '';
  return `<section><h2>Ask for something extra</h2>${x && !S.ui.newask ? `<p><b>${ksh(x.n)}</b> for ${esc(x.y)}</p><p>${s ? `${t} answered: <b>${res}</b>` : `Waiting for ${t}.`}</p><div>${s ? btn('newask', 'Ask for something else', 'alt') : btn('drop:ask,' + x.id, 'Take it back', 'link')}</div>` : `${inp('why', 'What is it for?', 'maxlength="150"')}${fills('why', C(pair()).asks)}${inp('amt', 'How much? (KSh)', NUM)}<div>${btn('ask4', 'Send request')}</div>`}<p class="soft">In an emergency, don't use the app. Call ${t}.</p></section>`;
}
export function money() {
  const G = goal(), goals = of('goal'), mine = of('put').filter(x => x.g === G.g).slice(-4).reverse(), w = week(), got = Object.keys(GOALS).reduce((a, g) => a + saved(g), 0), aim = goals.reduce((a, g) => a + g.n, 0), t = them(), sm = sums();
  const top = `<section><div class="chips">${[500, 1000, 5000].map(n => btn('put:' + n, '+ ' + n.toLocaleString('en-US'), '')).join('')}</div>${adder('put', 'Another amount in KSh', 'put', 'Add', NUM)}<p class="soft">Write it down when the money is really put aside. The colour rises as you save.</p>${mine.length ? `<ul class="li">${mine.map(x => `<li><span>${ksh(x.n)}<small>${by(x.by)}, ${ago(x.at)}</small></span>${x.by === me() ? btn('drop:put,' + x.id, 'Remove', '', `aria-label="Remove ${ksh(x.n)}"`) : ''}</li>`).join('')}</ul>` : ''}${S.ui.retarget ? adder('target', 'New price in KSh', 'target', 'Set', NUM) : `<div>${btn('retarget', 'The price has changed', 'link')}</div>`}</section>
  <section><h2>All three goals</h2><p>${ksh(got)} saved of ${ksh(aim)}</p><div class="picks">${Object.entries(GOALS).map(([i, v]) => `<button type="button" class="pick" id="g-${i}" data-a="goal:${i}" aria-pressed="${G.g === i}"><img src="${pic('goal-' + i)}" alt="">${v[0]}<small>${(goals.find(g => g.g === i)?.n || 0).toLocaleString('en-US')}</small></button>`).join('')}</div></section>`;
  const safe = C().now?.mpesa, tip = safe ? `<section>${pjCard('lock', nb(safe.t), 'Wrong number, scam message, fake call.', '', 'open:now,mpesa')}</section>` : '';
  if (R()) return top + `<section>${sm.length ? sm.slice(0, S.ui.weeks ? 12 : 1).map(x => `<h2>${kid()}'s week, ${span(x.a, x.z)}</h2>${x.t.length ? bars(x.t) : ''}${x.note ? `<div class="bub"><b>${kid()}</b>${esc(x.note)}</div>` : ''}<div>${of('thanks').some(y => y.to === x.id) ? '<b>You said thanks.</b>' : btn('thanks:' + x.id, 'Say thanks')}</div>`).join('') + '<p class="soft">Free money isn\'t counted here.</p>' + (sm.length > 1 && !S.ui.weeks ? `<div>${btn('weeks', 'Earlier weeks', 'link')}</div>` : '') : `<h2>No summary yet, and that's fine</h2><p>${kid()} sends one when it's ready. You only ever see totals, never single purchases.</p>`}</section>` + asks() + deal();
  const list = spent(w), tt = totals(w), last = sm.find(x => x.a === w[0]), c = val('cat') || 'Food';
  return top + `<section><h2>Add spending</h2>${area('sms', 'Paste an M-Pesa message', 3)}<div>${btn('sms', 'Read it')}</div><p class="soft">It is read on your phone and never sent.</p>${inp('what', 'What was it?', 'maxlength="60"')}<div class="two">${inp('n', 'KSh', NUM)}<label for="${did('cat')}">Type<select id="${did('cat')}">${CATS.map(x => `<option${x[0] === c ? ' selected' : ''}>${x[0]}</option>`).join('')}</select></label></div><div>${btn('spend', 'Add it')}</div></section>
  <section><h2>${S.ui.back ? 'Last week' : 'This week'}</h2><div class="chips">${btn('back:0', 'This week', '', `aria-pressed="${!S.ui.back}"`)}${btn('back:1', 'Last week', '', `aria-pressed="${!!S.ui.back}"`)}</div><p class="soft">Only you can see this list.</p><ul class="li">${list.map(x => `<li><span>${esc(x.t)}<small>${x.c}, ${ago(noon(x.at))}</small></span><b>${ksh(x.n)}</b>${btn('unspend:' + x.key, 'Remove', '', `aria-label="Remove ${esc(x.t)}"`)}</li>`).join('') || '<li><span class="soft">Nothing added yet.</span></li>'}</ul></section>
  <section><h2>What ${t} will see</h2>${tt.length ? bars(tt) : '<p class="soft">No totals yet.</p>'}<p class="soft">Totals only. Free money is left out.</p>${inp('note', 'Add a note, if you want', 'maxlength="280"')}<div>${btn('send', last ? 'Send an updated summary' : 'Send this summary')}</div>${last ? `<p><b>${of('thanks').some(y => y.to === last.id) ? `${t} said thanks.` : `Sent to ${t}.`}</b></p>` : ''}</section>` + asks() + deal() + tip;
}

/* ---------- the coloured top of each screen ---------- */
const clock = z => { try { return fmt(Date.now(), {hour: '2-digit', minute: '2-digit', timeZone: z}); } catch { return ''; } };
export function hero(tab) {
  const p = pair(), r = R();
  if (tab === 'us') { const {r: q} = round(), z = C().tz || {}, peg = (id, c) => `<p class="peg ${c}">${id === me() ? 'You' : esc(name(id))}<span>${z[id] ? clock(z[id]) : ''}</span></p>`; return ['sun', (q?.id || '') + moments().length, `<div id="strand" data-pegs="${esc(peg('r', 'l') + peg(p, 'r'))}"></div><h1>${q ? esc(q.q) : 'Pick your first question'}</h1>`]; }
  if (tab === 'need') {
    const k = S.ui.kind, a = Object.entries(KINDS), slot = [[50, 47, 210, 16], [17, 62, 138, -9], [84, 58, 142, -12], [73, 20, 104, -5], [28, 20, 100, -4]], or = k ? [a.find(x => x[0] === k), ...a.filter(x => x[0] !== k)] : a, at = Object.fromEntries(or.map((x, i) => [x[0], slot[i]]));
    return ['pink', 'n', `<h1>What do you need from ${r ? nick() : 'your big bro'}?</h1>` + pile(a.slice().reverse().map(([i, v]) => [v[2], ...at[i]])), at];
  }
  if (tab === 'money') { const g = goal(), G = GOALS[g.g]; return ['green', g.g, `<h1>${G[0]}</h1><p class="amt" id="amt"></p><div class="spin" id="spin" role="img" style="--z:${G[3]}" aria-label="${G[0]}, painted as far as you have saved"><i class="cy"></i><i class="pt"></i></div>`]; }
  const o = opened(); if (o) { const x = o.x, h = o.k === 'now' ? x.t : x.n, s = o.k === 'lib' || o.k === 'ask' ? x.h : o.k === 'pj' ? x.w : ''; return [tone(x.o), S.ui.open, `<h1>${nb(h)}</h1>${s ? `<p class="sub">${esc(s)}</p>` : ''}` + pile([[x.o, 51, 48, 300, 12]])]; }
  const u = sub(), V = {
    pj: ['blue', p === 's' ? 'Your projects' : 'Build a life you\'re proud of', p === 's' ? [['stairs', 47, 45, 300, 6], ['palette', 85, 74, 150, 20], ['spool', 14, 80, 118, -16]] : [['stairs', 47, 45, 318, 6], ['controller', 85, 74, 152, 20], ['dumbbell', 14, 80, 128, -16]]],
    lib: ['blue', 'What could you build?', [['honey', 13, 74, 132, -14], ['mapin', 86, 66, 158, 16], ['drone', 47, 42, 330, 8], ['clap', 80, 20, 100, -8]]],
    try: ['aqua', 'Find what you want to do', [['mic', 13, 38, 130, -10], ['signpost', 50, 46, 312, 5], ['palette', 85, 70, 146, 18], ['plant', 15, 77, 122, 14]]],
    made: ['red', r ? `What ${nick()} does with Claude` : 'What did you do with Claude?', [['chat', 50, 47, 310, 7], ['palette', 86, 74, 138, 17], ['books', 14, 76, 126, -14]]],
    think: ['lilac', 'Think it through', [['books', 15, 72, 140, -12], ['bulb', 50, 46, 270, 7], ['compass', 86, 68, 140, 16]]],
    ideas: ['mint', r ? `Ideas with ${nick()}` : `Tell ${big()}`, [['bulb', 15, 40, 124, -9], ['letter', 50, 50, 280, 6], ['handset', 86, 66, 140, 16]]],
    show: ['blue', `What ${nick()} is building`, [['stairs', 47, 45, 318, 6], p === 'b' ? ['dumbbell', 85, 74, 140, 18] : ['palette', 85, 74, 150, 18]]],
    paths: ['aqua', `Where could ${nick()} go?`, [['mapin', 14, 70, 140, -13], ['drone', 50, 42, 320, 7], ['cap', 85, 70, 150, 16]]]
  }[u];
  return [V[0], u + p, `<h1>${V[1]}</h1>` + pile(V[2])];
}

/* ---------- your account ---------- */
const LOOKS = [['sunny', 'Sunny'], ['mix', 'Sunny sherbet'], ['sherbet', 'Sherbet'], ['coast', 'Coast'], ['earth', 'Red earth'], ['night', 'Night'], ['gallery', 'Gallery']];
export function account() {
  const r = R(), a = S.ui.acct || '';
  if (a === 'look') { const now = document.documentElement.dataset.look || 'sunny'; return `<h2 id="dlg-h">Pick your colours</h2><p class="soft">Only this phone changes.</p><ul class="looks">${LOOKS.map(([k, t]) => `<li${k === now ? ' class="on"' : ''}><button type="button" class="lk" data-look="${k}" data-a="look:${k}" aria-pressed="${k === now}"><span>${['fpink', 'faqua', 'fblue', 'sun'].map(c => `<i style="--c:var(--${c})"></i>`).join('')}</span><b>${t}</b></button></li>`).join('')}</ul><div>${btn('acct:', 'Back', 'link')}</div>`; }
  if (a === 'pw') return `<h2 id="dlg-h">Change your password</h2><form data-f="pw"><input type="text" name="username" autocomplete="username" value="${esc(S.sess.name)}" hidden><label>Password now<input type="password" name="now" autocomplete="current-password" required></label><label>New password<input type="password" name="next" autocomplete="new-password" minlength="8" required></label><p class="soft">At least 8 characters. Your other phones will be signed out.</p><p class="err" role="alert"></p><div class="row"><button class="go">Save it</button>${btn('acct:', 'Back', 'link')}</div></form>`;
  if (a === 'who') return `<h2 id="dlg-h">Who can see what</h2><ul class="facts">${(r ? [['Shared', `What you send in one space is seen by you and that one person. ${esc(name('b'))} never sees what is between you and ${esc(name('s'))}, and the other way round.`], ['You see', 'Their answers, needs, ideas, what they made with Claude, the projects they choose to show, and weekly totals.'], ['You don\'t see', 'Their Private goals, private projects, answers in Think, cards they kept, or single purchases. Those are locked with their own password.'], ['Only you', 'Your Private goals, and what you write under "Worth remembering". They are locked with your password.']]
    : [['You and ' + big(), 'Your answers, what you need, ideas you send, what you made with Claude if you share it, and the projects you choose to show.' + (pair() === 'b' ? ' Money goals, and the weekly totals you send.' : '')], ['Only you', 'Your Private goals, private projects, your answers in Think, and the cards you kept.' + (pair() === 'b' ? ' Every single purchase.' : '') + ` They are locked with your password, so ${big()} can't open them.`], ['Nobody else', 'The app shows none of it to anyone else. There are no ads and nothing is sold.'], [big() + ' too', `${big()} also has private notes that you can't read.`]]).map(([h, t]) => `<li><b>${h}</b><span>${t}</span></li>`).join('')}</ul><div>${btn('acct:', 'Back', 'link')}</div>`;
  if (a === 'code') return codeForm();
  if (a === 'home') { const ios = /iphone|ipad|ipod/i.test(navigator.userAgent); return `<h2 id="dlg-h">Put it on your home screen</h2>${live.prompt ? `<p>It gets its own icon and opens like any other app.</p><div>${btn('doinstall', 'Add it now')}</div>` : ios ? '<ol class="ladder"><li style="--n:0"><span>Open this page in Safari</span></li><li style="--n:1"><span>Tap the Share button</span></li><li style="--n:2"><span>Choose "Add to Home Screen"</span></li></ol><p class="soft">The new icon may ask you to sign in once more, with your name and password.</p>' : '<ol class="ladder"><li style="--n:0"><span>Open this page in Chrome</span></li><li style="--n:1"><span>Tap the three dots at the top</span></li><li style="--n:2"><span>Choose "Install app" or "Add to Home screen"</span></li></ol>'}<div>${btn('acct:', 'Back', 'link')}</div>`; }
  const fam = r ? ['s', 'b'].map(p => `<li><img src="${pic('bead-' + BEAD[p])}" alt=""><span><b>${esc(name(p))}</b><small>${S.people[p]?.at ? 'Joined ' + ago(Date.parse(S.people[p].at)).toLowerCase() : S.ui.link?.[p] ? 'Link made, not used yet' : 'Not here yet'}</small></span>${btn('family:' + p, S.people[p]?.at ? 'New link' : 'Invite', '')}</li>`).join('') : '';
  return `<div class="idc"><img src="${pic('who-' + BEAD[me()])}" alt=""><h2 id="dlg-h">${esc(S.sess.name || name(me()))}</h2></div>${r ? `<ul class="li fam">${fam}</ul><p class="soft">A new link also lets someone set a new password after forgetting the old one.</p>` : ''}<ul class="menu">${[...(C(me()).guide ? [['guide:', 'How this app works']] : []), ['acct:look', 'Pick your colours'], ['acct:who', 'Who can see what'], ...(installed() || live.demo ? [] : [['acct:home', 'Put it on your home screen']]), ...(live.demo ? [['who', 'See it as someone else']] : [['acct:pw', 'Change your password'], ['out', 'Sign out']])].map(([k, t]) => `<li>${btn(k, t, '')}</li>`).join('')}</ul>${offline() ? '<p class="soft">Some things are saved on this phone and will be sent when you are back online.</p>' : ''}<div>${btn('close', 'Close', 'alt')}</div>`;
}
export const BEAD = {r: 'blue', b: 'ink', s: 'white'};

/* ---------- before you are in ---------- */
export function gate(g) {
  const b = [['red', 'brass', 'pink'], ['blue', 'yel', 'grn']].flat().map(k => ({k, t: 'A bead'}));
  if (g.wait) return {tone: 'sun', beads: b, h: '<h1>Opening...</h1>', s: ''};
  if (g.over) {
    const n = esc(g.info.name);
    return {tone: 'aqua', beads: b, h: `<h1>This is ${n}'s link</h1><p class="sub">You are signed in here as ${esc(S.sess.name)}. The link still works, so send it on to ${n}.</p>`, s: `<section><div>${btn('stay', 'Back to my app', 'go wide')}</div><div>${btn('here', `Use this phone for ${n} instead`, 'link')}</div></section>`};
  }
  if (g.info?.name) {
    const i = g.info, n = esc(i.name), self = i.id === 'r';
    return {tone: {r: 'blue', b: 'mint', s: 'aqua'}[i.id], beads: b, h: `<h1>${i.again ? 'Welcome back' : 'Hello'}, ${n}</h1><p class="sub">${i.again ? 'Choose a new password and you are in.' : self ? 'Your app is ready. Choose a password to open it.' : `This is a place for you and ${esc(i.big)}. Choose a password and it's yours.`}</p>`,
      s: `<section><form data-f="join"><input type="text" name="username" autocomplete="username" value="${n}" hidden><label>Choose a password<input type="password" name="pw" autocomplete="new-password" minlength="8" required></label><label class="tick"><input type="checkbox" data-show> Show it</label><p class="soft">At least 8 characters. Three odd words are easy to remember and hard to guess. Write it down somewhere safe.</p><p class="err" role="alert"></p><div><button class="go wide">Open the app</button></div></form>${S.sess && !S.sess.dead ? `<div>${btn('stay', 'Keep my old password', 'link')}</div>` : ''}</section>
      <section><ul class="facts">${self ? '' : `<li><b>Between two</b><span>Only you and ${esc(i.big)} see what you share here.</span></li>`}<li><b>Locked</b><span>Private notes are locked with your password. Nobody else can open them${self ? '' : `, not even ${esc(i.big)}`}.</span></li><li><b>Next time</b><span>Sign in with your name, ${n}, and this password.</span></li></ul></section>`};
  }
  if (g.info?.error === 'net') return {tone: 'red', beads: b, h: '<h1>No connection</h1><p class="sub">Check your internet, then try again.</p>', s: `<section><div>${btn('retry', 'Try again', 'go wide')}</div></section>`};
  const bad = {no_link: ['This link doesn\'t work', 'It may have been replaced by a newer one. Ask your big brother for a new link.'], used: ['This link has been used', 'If that was you, sign in with your name and password.'], old: ['This link is too old', 'Links last 14 days. Ask your big brother for a new one.']}[g.info?.error];
  return {tone: 'red', beads: b, h: `<h1>${bad ? bad[0] : S.sess?.dead ? 'Please sign in again' : 'Big bro'}</h1><p class="sub">${bad ? bad[1] : S.sess?.dead ? 'Your password was changed, or you signed out somewhere else.' : 'A small private app for one family.'}</p>`,
    s: `<section><form data-f="in"><label>Your name<input type="text" name="name" autocomplete="username" autocapitalize="words" spellcheck="false" value="${esc(S.sess?.name || '')}" required></label><label>Your password<input type="password" name="pw" autocomplete="current-password" required></label><label class="tick"><input type="checkbox" data-show> Show it</label><p class="err" role="alert"></p><div><button class="go wide">Sign in</button></div></form></section><section><p class="soft">First time here? Open the link you were sent. Forgot your password? Ask for a new link.</p></section>`};
}
