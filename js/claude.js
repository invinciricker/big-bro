// With Claude: show the other one what you made and what you learned.
// Only what is written here is sent. The app never sees the chat with Claude itself.
import {S, me, name} from './store.js';
import {esc, btn, area, inp, adder, fills, card, pjCard, hue, pic, HEX, C, R, of, big, kid, them, by, ago, val} from './screens.js';

export const tries = () => (C(me()).claude?.try || []);
const LINK = /https:\/\/[^\s<>"]+\.[^\s<>"]{2,}/, WEB = /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s<>"]*)?$/i; // WEB is the same rule the database uses
// a link out of whatever was pasted, or '' when there is none, or null when it isn't one the app can open
export function link(t) {
  t = String(t || '').trim(); if (!t) return ''; const m = t.match(LINK) || (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(t) ? ['https://' + t] : null); if (!m) return null;
  try { const u = new URL(m[0].replace(/[).,;!]+$/, '')).href; return WEB.test(u) && u.length <= 600 ? u : null; } catch { return null; }
}
const site = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
// Claude's answer comes back as three lines: Made, Learned, Next
export function threeLines(t) {
  const o = {}, keys = {made: 'mn', learned: 'mt', learnt: 'mt', next: 'mx'}; let k = '';
  for (const line of String(t || '').split(/\n/)) { const m = line.replace(/[*_#>`]/g, '').match(/^\s*(?:[-•\d.)]+\s*)?(made|learned|learnt|next)\s*:\s*(.*)$/i); if (m) { k = keys[m[1].toLowerCase()]; o[k] = m[2].trim(); } else if (k && line.trim()) o[k] = (o[k] + ' ' + line.replace(/[*_#>`]/g, '').trim()).trim(); else if (!line.trim() && k === 'mx') k = ''; }
  return o.mn || o.mt ? o : null;
}

const thing = x => {
  const mine = x.by === me(), re = of('reply').filter(y => y.to === x.id), c = of('cheer').find(i => i.to === x.id), chips = R() && !mine && !re.some(m => m.by === 'r') ? C('r').back : null;
  return `<article class="mk" style="--c:${mine ? HEX.sun : HEX.pink}"><img src="${pic('chat')}" alt="" loading="lazy"><p class="tag">${mine ? 'You' : them()}, ${ago(x.at).toLowerCase()}</p><h3>${esc(x.n)}</h3>${x.t ? `<p><b>Learned</b>${esc(x.t)}</p>` : ''}${x.x ? `<p><b>Next</b>${esc(x.x)}</p>` : ''}${x.u ? `<div><a class="go" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">Open it on ${esc(site(x.u))}</a></div>` : ''}${c ? `<p class="well">${mine ? them() + ' says well done' : 'You said well done'}</p>` : mine ? '' : `<div>${btn(`cheer:${x.id},1`, 'Well done', 'alt')}</div>`}</article>
  ${re.map(m => `<div class="bub${m.by === me() ? ' me' : ''}"><b>${by(m.by)}</b>${esc(m.t)}</div>`).join('')}${fills('re' + x.id, chips)}${adder('re' + x.id, 'Write back', 'reply:' + x.id, 'Send', 'maxlength="900"')}${mine ? `<div class="row">${btn('mchange:' + x.id, 'Change it', 'link')}${btn('drop:made,' + x.id, 'Take it back', 'link')}</div>` : ''}`;
};

function form(first) {
  const edit = S.ui.medit && of('made').find(x => x.id === S.ui.medit), ask = C(me()).claude?.ask, t = them();
  return `<section id="mform"><h2>${edit ? 'Change what you shared' : first ? `Show ${t} what you did` : 'Share something new'}</h2>
  ${inp('mn', 'What did you make or do?', 'maxlength="80" placeholder="A quiz, a plan, a poster, a question answered"')}${area('mt', 'What did you learn?', 3, 'Something new, something that surprised you, or something that went wrong', 1200)}${inp('mx', 'What is next, or where are you stuck?', 'maxlength="300"')}${inp('mu', 'A link to it, if you want', 'inputmode="url" autocomplete="off" autocapitalize="off" placeholder="https://"')}
  <div class="row">${btn('msend', edit ? 'Save the change' : 'Send to ' + t)}${edit || !first ? btn('mclose', 'Not now', 'link') : ''}</div><p class="soft">${t} sees only what you write here, never your chats.</p>
  ${ask && !edit ? `<details${S.ui.mhelp ? ' open' : ''}><summary>Not sure what to write? Let Claude ask you</summary><ol class="ladder"><li style="--n:0"><span>Copy this, go back to your chat with Claude, and paste it at the end. Claude asks you three short questions.</span></li></ol><p class="quote">${esc(ask)}</p><div>${btn('mcopy', 'Copy it', 'alt')}</div><ol class="ladder" style="counter-reset:n 1"><li style="--n:0"><span>Copy the three lines Claude gives you, and paste them here.</span></li></ol>${area('mp', 'The three lines', 4, 'Made: ...\nLearned: ...\nNext: ...', 2500)}<div style="padding-bottom:14px">${btn('mfill', 'Fill it in for me', 'alt')}</div></details>` : ''}
  <details><summary>How do I get a link?</summary><ol class="ladder"><li style="--n:0"><span>Open claude.ai in your browser. The Claude phone app can't make links yet.</span></li><li style="--n:0"><span>Open the chat and tap Share at the top. If you don't see it, tap the three dots next to its name. Then tap Copy link.</span></li><li style="--n:0"><span>For something Claude built, such as a quiz or a web page: open it, tap Share, choose "Anyone with the link", and copy the link.</span></li><li style="--n:0"><span>Paste it above.</span></li></ol><p class="soft" style="padding-bottom:14px">Read it through first, because anyone who has the link can open it. If only ${t} should see a chat, type ${t}'s email address in that same Share window instead.</p></details></section>`;
}
const starters = () => { const l = tries(); return l.length ? `<section><h2>Things to try with Claude</h2><p class="soft">Each one comes with the words to start with. Copy them, and change anything you like.</p>${l.map((x, i) => pjCard(x.o, esc(x.n), esc(x.h), '', 'open:ask,' + i, 'a-' + i)).join('')}<p class="soft">Claude can be wrong. Check prices, courses and dates with a person.</p></section>` : ''; };

export function made() {
  const list = of('made').slice().reverse(), any = list.length, writing = S.ui.mnew || S.ui.medit || val('mn') || val('mt');
  const intro = any ? '' : R() ? `<section>${card('chat', 'Nothing here yet', `<p>${kid()} chooses what to show you: something made with Claude, what it taught, and what comes next. You could go first.</p>`, HEX.sun)}</section>` : '';
  return intro + (any && !writing ? `<section><div>${btn('mnew', 'Share something new', 'go wide')}</div></section>` : form(!any)) + (any ? `<section class="mks">${list.map(thing).join('')}</section>` : '') + starters();
}
export function ask(i) {
  const x = tries()[i];
  return `<div class="wrap"><div>${btn('open:', 'Back', 'link')}</div><div class="pn" style="--c:${HEX.sun}"><h3>Start with these words</h3><p class="quote">${esc(x.p)}</p><div>${btn('mstart:' + i, 'Copy and open Claude')}</div></div>${/\[/.test(x.p) ? '<p class="soft">Change the part in square brackets before you send it.</p>' : ''}</div>
  ${x.g ? `<section><h2>Make it work for you</h2><ul class="facts">${x.g.map(([h, t]) => `<li><b>${esc(h)}</b><span>${esc(t)}</span></li>`).join('')}</ul></section>` : ''}
  <section><h2>And after that</h2><p>Come back and tell ${them()} what you made and what you learned.</p><div>${btn('mtell:' + i, `Show ${them()}`, 'alt')}</div></section>`;
}

/* ---------- what the buttons do ---------- */
export const acts = ({v, set, clear, miss, toast, ui, rain, put, copy, focus}) => ({
  mnew() { ui().mnew = 1; focus('mn'); }, mclose() { ui().mnew = 0; ui().medit = ''; clear('mn', 'mt', 'mx', 'mu', 'mp'); },
  mchange(id) { const x = of('made').find(i => i.id === id); ui().medit = id; set('mn', x.n); set('mt', x.t || ''); set('mx', x.x || ''); set('mu', x.u || ''); focus('mn'); return 1; },
  msend() {
    const n = v('mn'), t = v('mt'), x = v('mx'), u = link(v('mu')); if (!n) return miss('mn', 'Say what you made or did'); if (u === null) return miss('mu', 'That doesn\'t look like a link. It starts with https://');
    const old = ui().medit; put('made', {n, ...(t ? {t} : {}), ...(x ? {x} : {}), ...(u ? {u} : {})}, old || undefined); clear('mn', 'mt', 'mx', 'mu', 'mp'); ui().mnew = 0; ui().medit = ''; if (!old) rain(16); toast(old ? 'Changed' : 'Sent to ' + name(R() ? S.ui.w || 's' : 'r')); return 1;
  },
  async mcopy() { ui().mhelp = 1; toast(await copy(C(me()).claude.ask) ? 'Copied. Paste it in your chat with Claude.' : 'Copying didn\'t work. Press on the words and copy them by hand.'); return 0; },
  mfill() { const o = threeLines(v('mp')); if (!o) return miss('mp', 'Paste the lines that start with Made, Learned and Next'); Object.entries(o).forEach(([k, t]) => set(k, t.slice(0, {mn: 80, mt: 1200, mx: 300}[k]))); clear('mp'); ui().mhelp = 0; toast('Filled in. Change anything that doesn\'t sound like you.'); focus('mn'); },
  async mstart(i) { const ok = await copy(tries()[i].p); toast(ok ? 'Copied. Paste it in the chat.' : 'Copying didn\'t work. Press on the words and copy them by hand.'); if (ok) window.open('https://claude.ai/new', '_blank', 'noopener'); return 0; },
  mtell(i) { ui().open = ''; ui().path = []; ui().sub = 'made'; ui().mnew = 1; if (!v('mn')) set('mn', tries()[i].d || tries()[i].n); focus('mn'); return 1; }
});
