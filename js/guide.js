// The guide: the whole app explained, one page at a time, and the "new in the app" card that opens it.
// The words are personal, so they come from the database after signing in (content: guide and news).
import {S, me, name, get} from './store.js';
import {esc, btn, pile, pic, hue, C} from './screens.js';

const words = t => esc(t).replaceAll('{big}', esc(name('r'))).replaceAll('{s}', esc(name('s'))).replaceAll('{b}', esc(name('b')));
export const reader = () => S.ui.guide?.w || me();
export const pages = (w = reader()) => C(w).guide || [];
export const at = () => Math.max(0, Math.min(pages().length - 1, S.ui.guide?.i || 0));
export const on = () => !!S.ui.guide && pages().length > 0;

export function view() {
  const P = pages(), i = at(), p = P[i], last = i === P.length - 1, mine = reader() === me(), show = (p.b || []).filter(([a]) => mine || a.startsWith('guide'));
  return {
    tone: p.f, key: `guide ${reader()} ${i}`, name: mine ? 'The guide' : `${esc(name(reader()))}'s guide`,
    hero: `<h1 tabindex="-1" id="g-h">${words(p.t)}</h1>` + pile(p.o),
    sheet: `<div class="wrap gp">${(p.p || []).map(t => `<p class="say">${words(t)}</p>`).join('')}${p.l ? `<ul class="gl">${p.l.map(([o, h, t]) => `<li><img src="${pic(o)}" alt=""><span><b>${words(h)}</b>${words(t)}</span></li>`).join('')}</ul>` : ''}${p.e ? `<div class="pn" style="--c:${hue(p.o[0][0])}"><p>${words(p.e)}</p></div>` : ''}${show.length ? `<div class="row">${show.map(([a, t]) => btn(a.startsWith('guide') ? a : 'gshow:' + a, words(t), 'alt')).join('')}</div>` : ''}</div>`,
    nav: `${btn('gback', 'Back', 'link', i ? '' : 'disabled')}<ol class="dots" aria-label="Page ${i + 1} of ${P.length}">${P.map((_, n) => `<li${n === i ? ' class="on"' : n < i ? ' class="was"' : ''}></li>`).join('')}</ol>${btn(last ? 'gdone' : 'gnext', last ? 'Done' : 'Next')}`
  };
}

/* ---------- new in the app: for people who joined before it was made ---------- */
export const fresh = () => { const n = C(me()).news; return n && !get('saw:' + n.id) && Date.parse(S.people[me()]?.at) < Date.parse(n.at) ? n : null; };
export function news() {
  const n = fresh(); if (!n) return '';
  const seen = i => get(`saw:${n.id}:${i}`), started = S.ui.gi?.[me()] > 0 && !get('saw:guide');
  return `<section><div class="news"><img class="po" src="${pic('gift')}" alt=""><h2>${words(n.t)}</h2><ul>${n.l.map(([a, o, h, t], i) => `<li><button type="button" id="news-${i}" data-a="news:${i}"${seen(i) ? ' class="seen"' : ''}><img src="${pic(o)}" alt=""><span><b>${words(h)}</b><small>${started && a === 'guide:' ? 'Go on where you stopped.' : words(t)}</small></span></button></li>`).join('')}</ul><div>${btn('hide_news', 'Hide this', 'link')}</div></div></section>`;
}
