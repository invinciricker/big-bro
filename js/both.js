// What both are up to: one card each for these days, the projects each of them shows, and a place to write back.
// It is a page for two. Nothing on it counts, scores or chases anybody: only an answer to your own words gets a dot.
// The words about the big one's projects come from the database, a few at a time, written for one person.
import {S, me, pair, name} from './store.js';
import {esc, btn, adder, area, inp, fills, card, pjCard, pic, hue, HEX, R, of, big, kid, them, by, val, lc} from './screens.js';

// what someone can say with one tap: the words on the button, and how the other one reads them
export const PICKS = {curious: ['I\'m curious', 'is curious'], together: ['Let\'s do it together', 'wants to do it together'], lost: ['I don\'t get it', 'doesn\'t get it'], nope: ['Not my thing', 'says it\'s not for her']};
const TAG = {later: 'Only an idea', done: 'Finished', drop: 'Let go'};

export const plain = t => t.replaceAll('{big}', name('r')).replaceAll('{s}', name('s')).replaceAll('{b}', name('b'));
const said = x => of('reply').filter(y => y.to === x.id), pick = x => of('pick').find(p => p.to === x.id);
const and = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l.join('');
const thinks = x => and((pick(x)?.k || []).map(k => PICKS[k]?.[1]).filter(Boolean));
const works = both => of('work').filter(x => (x.g === 'both') === both).sort((a, b) => (a.i || 99) - (b.i || 99));

/* ---------- an answer that hasn't been read yet ---------- */
const last = x => Math.max(0, ...said(x).filter(y => y.by !== me()).map(y => y.at), R() ? pick(x)?.at || 0 : 0);
const isNew = x => last(x) > (S.ui.read?.[x.id] || 0);
export function read(id) { (S.ui.read ||= {})[id] = Math.max(Date.now(), ...of('reply').filter(y => y.to === id).map(y => y.at)); }
export const unread = () => [...of('work'), ...of('pj')].filter(isNew);
const nu = x => isNew(x) ? '<i class="nu">New</i>' : '';

/* ---------- writing back and forth ---------- */
const talk = (x, hint, chips) => `${said(x).map(m => `<div class="bub${m.by === me() ? ' me' : ''}"><b>${by(m.by)}</b>${esc(m.t)}</div>`).join('')}${chips && !said(x).length ? fills('re' + x.id, chips) : ''}${adder('re' + x.id, said(x).length ? 'Write back' : hint, 'reply:' + x.id, 'Send', 'maxlength="900"')}`;

/* ---------- the page ---------- */
function days(who) {
  const x = of('doing').find(i => i.by === who), mine = who === me(), title = mine ? 'You, these days' : `${by(who)}, these days`;
  if (x && !(mine && S.ui.days)) return card(x.o || 'bulb', title, `<p class="xl" style="font-size:20px">${esc(x.n)}</p>${x.t ? `<p>${esc(x.t)}</p>` : ''}${mine ? `<div class="row">${btn('daysedit', 'Change it', 'link')}${btn('drop:doing,' + x.id, 'Take it back', 'link')}</div>` : ''}`, who === 'r' ? HEX.aqua : HEX.pink);
  if (!mine) return '';
  return `<div class="pn" style="--c:${R() ? HEX.aqua : HEX.pink}"><h3>What are you up to these days?</h3><p>A hairstyle, a series, a recipe, a nap. Anything counts.</p>${inp('dn', '', 'maxlength="60" aria-label="What are you up to these days?" placeholder="In a few words"')}${val('dn') || x?.t ? area('dt', 'A bit more, if you like', 2, '', 500) : ''}<div class="row">${btn('days', 'Show it to ' + them())}${x ? btn('daysstop', 'Not now', 'link') : ''}</div></div>`;
}
const marks = x => { const n = said(x).length, t = thinks(x), a = []; if (t) a.push(R() ? `${them()} ${t}` : 'You: ' + and(pick(x).k.map(k => lc(PICKS[k]?.[0] || '').replace(/^i(?=')|^i(?= )/, 'I')))); if (n) a.push(n === 1 ? '1 comment' : n + ' comments'); return a.join('. '); };
const his = x => `<div class="wc">${nu(x)}${pjCard(x.o, esc(plain(x.n)), esc(plain(x.h || '')), [TAG[x.g], marks(x)].filter(Boolean).join('. '), 'open:work,' + x.id, 'w-' + x.id)}</div>`;
// a project the little one chose to show
function hers(x) {
  const c = of('cheer').find(i => i.to === x.id), body = `<b class="xl">${esc(x.n)}</b><span>${x.x ? 'Next: ' + esc(lc(x.x)) : ''}</span><img src="${pic(x.o)}" alt="">`;
  return `<div class="pj" style="--c:${hue(x.o)}">${body}${R() ? c ? '<em>You like this</em>' : `<div>${btn(`cheer:${x.id},1`, 'I like this')}</div>` : `${c ? `<em>${big()} likes this</em>` : ''}<div>${btn('open:pj,' + x.id, 'Open it')}</div>`}</div>${R() || said(x).length ? talk(x, `Ask ${kid()} about it`) : ''}`;
}
export function page() {
  const r = R(), a = of('pj'), b = works(true), c = works(false);
  a.forEach(x => read(x.id));
  return `<section>${days(pair())}${days('r')}</section>` +
  (b.length ? `<section><h2>Together</h2>${b.map(his).join('')}</section>` : '') +
  (a.length ? `<section><h2>${r ? kid() + '\'s' : 'Yours'}</h2>${a.map(hers).join('')}</section>` : r ? `<section><h2>${kid()}'s</h2><p class="soft">This stays empty until ${kid()} wants to show something. No need to ask.</p></section>` : '') +
  (c.length ? `<section><h2>${r ? 'Yours' : big() + '\'s'}</h2><p class="soft">${r ? 'Only a few, and the flops too. You choose them in your project tracker, or open one to hide it.' : 'Only a few, and the flops too.'}</p>${c.map(his).join('')}</section>` : '') +
  `<section><p class="soft">${r ? `You can't see what ${kid()} opens, and that's on purpose. Ask about hers before you talk about yours.` : `Look around, or don't. ${big()} can't see what you open, only what you write.`}</p></section>`;
}

/* ---------- one of the big one's projects ---------- */
export function one(x) {
  const k = pick(x)?.k || [], t = thinks(x);
  return `<div class="wrap"><div>${btn('open:', 'Back', 'link')}</div>${TAG[x.g] ? `<p class="tag">${TAG[x.g]}</p>` : ''}${x.t ? `<p class="say">${esc(plain(x.t))}</p>` : ''}${x.w ? `<div class="pn" style="--c:${hue(x.o)}"><h3>${{both: 'Where it is now', now: 'Where it is now', later: 'Where it is now', done: 'How it ended up', drop: 'What happened'}[x.g]}</h3><p>${esc(plain(x.w))}</p>${x.u ? `<div><a class="go" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">Have a look</a></div>` : ''}</div>` : ''}</div>
  <section>${R() ? `<h2>${t ? `${them()} ${t}` : said(x).length ? 'What you wrote' : 'Nothing written yet'}</h2>` : `<h2>Say something, if you feel like it</h2>${x.g === 'both' ? '' : `<div class="chips" role="group" aria-label="With one tap">${Object.entries(PICKS).map(([i, v]) => btn(`pick:${x.id},${i}`, v[0], '', `id="p-${i}" aria-pressed="${k.includes(i)}"`)).join('')}</div>`}`}${talk(x, R() ? `Write to ${kid()}` : `Write to ${big()}`, x.g === 'both' ? ['I would change ', 'I would add ', 'I would throw out '] : null)}</section>
  ${R() ? `<section><div>${btn('hidework:' + x.id, `Hide this from ${them()}`, 'link')}</div></section>` : ''}`;
}

/* ---------- on the big one's first page: somebody wrote ---------- */
export function wrote() {
  const n = R() ? of('work').filter(isNew) : []; if (!n.length) return '';
  return `<section>${card('chat', `${them()} looked at your projects`, `<p>${and(n.slice(0, 3).map(x => esc(x.n)))}</p><div>${btn('seework:' + n[0].id, 'Read it')}</div>`, HEX.mint)}</section>`;
}
// beads: the first time they talk about one of these
export const beads = () => { const m = {}, p = [...of('work'), ...of('pj')]; for (const y of of('reply')) if (y.by !== 'r' && p.some(x => x.id === y.to)) m[y.to] ||= y; return Object.values(m).map(y => [y.at, 'You talked about ' + p.find(x => x.id === y.to).n]); };

/* ---------- what the buttons do ---------- */
export const acts = ({v, set, clear, miss, put, drop, toast, ui, focus, open}) => ({
  days() {
    const x = of('doing').find(i => i.by === me()), n = v('dn'), t = v('dt'); if (!n) return miss('dn', 'Write a few words first');
    put('doing', {n, ...(t ? {t} : {}), o: R() ? 'bulb' : 'palette'}, x?.id); clear('dn', 'dt'); ui().days = 0; toast(`${name(R() ? pair() : 'r')} can see it`);
  },
  daysedit() { const x = of('doing').find(i => i.by === me()); set('dn', x.n); set('dt', x.t || ''); ui().days = 1; focus('dn'); }, daysstop() { ui().days = 0; clear('dn', 'dt'); },
  pick(a) {
    const [to, k] = a.split(','), old = pick(of('work').find(i => i.id === to)), l = old ? old.k : [], on = !l.includes(k), now = on ? [...(k === 'nope' ? [] : l.filter(i => i !== 'nope')), k] : l.filter(i => i !== k);
    if (now.length) put('pick', {to, k: now}, old?.id); else drop('pick', old.id);
    toast(!on ? 'Taken back' : k === 'nope' ? 'Fair enough' : `${name('r')} will see it`);
  },
  seework(id) { ui().tab = 'proj'; ui().sub = 'both'; ui().path = []; ui().open = ''; return open('work,' + id); },
  hidework(id) {
    const {id: _, kind, by: b, at, wait, ...body} = of('work').find(i => i.id === id); drop('work', id); ui().open = ''; ui().path = [];
    toast(`${name(pair())} can't see it any more`, () => put('work', body, id)); return 1;
  }
});
