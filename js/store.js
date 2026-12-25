// Everything the app remembers, and how it stays the same on every phone.
//   items: shared with one other person, as the server last sent them
//   out:   my changes that the server hasn't confirmed yet (this is what makes it work offline)
//   box:   private notes, locked on this phone before they are sent
import {API, KEY} from './config.js';
import * as K from './keys.js';

const LS = 'bigbro.v1';
const fresh = () => ({sess: null, people: {}, rev: 0, items: {}, out: [], box: {}, boxRev: 0, dirty: 0, content: null, v: 0, ui: {}});
export let S = fresh();
let onChange = () => {}, onProblem = () => {};
export const live = {prompt: null, demo: false, chat: false, asking: null}; // never saved
export const listen = (change, problem) => { onChange = change; onProblem = problem; };

export let rpc = async (name, args) => {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000);
  try {
    const r = await fetch(`${API}/rest/v1/rpc/${name}`, {method: 'POST', headers: {apikey: KEY, 'Content-Type': 'application/json'}, body: JSON.stringify(args), signal: stop.signal});
    if (!r.ok) throw new Error('server said ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
};
export const useRpc = f => { rpc = f; };

export function save() { try { localStorage.setItem(LS, JSON.stringify(S)); } catch {} }
export function load() { try { const o = JSON.parse(localStorage.getItem(LS)); if (o) S = {...fresh(), ...o}; } catch {} return S; }
export function wipe() { S = fresh(); try { for (const k of [LS, 'bigbro.code', 'bigbro.look0']) localStorage.removeItem(k); } catch {} }

/* who is here */
export const me = () => S.sess?.id;
export const pair = () => me() === 'r' ? (S.ui.w || 's') : me();
export const other = () => me() === 'r' ? pair() : 'r';
export const name = id => S.people[id]?.name || '';

/* shared things: the server's copy with my unsent changes on top */
const ms = t => Date.parse(t) || 0;
export function all(p = pair()) {
  const m = new Map(); for (const i of Object.values(S.items)) if (i.pair === p) m.set(i.id, i);
  for (const c of S.out) if (c.pair === p) {
    const o = m.get(c.id);
    if (c.del) { if (o?.kind === 'call') for (const t of o.body.tp || []) m.set(t.id, {id: t.id, pair: p, kind: 'topic', by: me(), at: o.at, body: {t: t.t}, wait: 1}); m.delete(c.id); continue; }
    let body = c.kind === 'goal' ? {...o?.body, ...c.body} : c.body;
    if (c.kind === 'call') { const ts = [...m.values()].filter(x => x.kind === 'topic'); body = {tp: ts.map(x => ({id: x.id, t: x.body.t}))}; ts.forEach(x => m.delete(x.id)); }
    m.set(c.id, {id: c.id, pair: p, kind: c.kind, by: o?.by || me(), at: o?.at || c.at, body, wait: 1});
  }
  return [...m.values()].sort((a, b) => ms(a.at) - ms(b.at)).map(i => ({...i.body, id: i.id, kind: i.kind, by: i.by, at: ms(i.at), wait: i.wait}));
}
export function put(kind, body, id = K.uid(), p = pair()) { S.out.push({id, pair: p, kind, body, at: new Date().toISOString()}); save(); sync(); return id; }
export function drop(kind, id, p = pair()) { S.out.push({id, pair: p, kind, del: true}); save(); sync(); }

/* private notes: a flat list of keys, each with the time it last changed */
export const get = k => S.box[k]?.x ? undefined : S.box[k]?.v;
export const notes = start => Object.entries(S.box).filter(([k, e]) => k.startsWith(start) && !e.x).map(([k, e]) => ({key: k, id: k.slice(start.length), v: e.v, u: e.u}));
export function keep(k, v) { const u = Math.max(Date.now(), (S.box[k]?.u || 0) + 1); S.box[k] = v === undefined ? {u, x: 1} : {u, v}; S.dirty++; save(); soon(); }

/* staying in step */
let busy = null, again = false, timer = 0;
const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 1200); };
export const state = {online: true, last: 0};
export function sync() {
  if (!S.sess || S.sess.dead) return Promise.resolve();
  if (busy) { again = true; return busy; }
  return busy = round().then(() => { state.last = Date.now(); if (!state.online) { state.online = true; onChange(); } }, e => { if (state.online) { state.online = false; onChange(); } console.info('sync', e.message); })
    .finally(() => { busy = null; if (again) { again = false; if (state.online) sync(); } });
}
async function round() {
  const who = S.sess.token, sent = S.out.slice(0, 100), was = JSON.stringify([S.rev, S.v, S.people, sent.length]);
  const r = await rpc('bb_sync', {p_token: who, p_since: S.rev, p_changes: sent, p_content: S.v});
  if (S.sess?.token !== who) return;
  if (r.error === 'signed_out') { S.sess.dead = true; save(); return onChange(); }
  if (r.error) throw new Error(r.error);
  S.out.splice(0, sent.length);
  for (const i of r.items) if (i.gone) delete S.items[i.id]; else S.items[i.id] = i;
  S.rev = r.rev; S.people = r.people; if (r.content) { S.content = r.content; S.v = r.v; }
  const bad = r.bad.filter(b => b.why !== 'done'); save();
  if (was !== JSON.stringify([S.rev, S.v, S.people, 0])) onChange();
  if (bad.length) onProblem(bad.map(b => b.why));
  if (S.out.length) again = true;
  if (S.dirty || (r.box && r.box !== S.boxRev)) await boxes(r.box || 0);
}
async function boxes(rev) {
  const {token, key} = S.sess;
  const merge = async r => {
    S.boxRev = r.rev; if (!r.box) return;
    const theirs = await K.openNotes(key, r.box); let news = 0;
    for (const [k, e] of Object.entries(theirs)) if (!S.box[k] || e.u > S.box[k].u) { S.box[k] = e; news = 1; }
    if (Object.entries(S.box).some(([k, e]) => !theirs[k] || e.u > theirs[k].u)) S.dirty ||= 1;
    save(); if (news) onChange();
  };
  if (rev && rev !== S.boxRev) await merge(await rpc('bb_box', {p_token: token}));
  for (let n = 0; S.dirty && n < 4; n++) {
    const at = S.dirty, r = await rpc('bb_box', {p_token: token, p_rev: S.boxRev, p_box: await K.lockNotes(key, S.box)});
    if (S.sess?.token !== token) return;
    if (r.error === 'newer') { await merge(r); continue; }
    if (r.error) throw new Error(r.error);
    S.boxRev = r.rev; if (S.dirty === at) S.dirty = 0; save();
  }
}

/* getting in and out */
function begin(r, key) {
  const same = S.sess?.id === r.id, k = same && S.sess.key !== key;
  if (!same) S = fresh();
  S.sess = {token: r.token, id: r.id, name: r.name, key};
  if (k) { S.boxRev = 0; S.dirty = 1; }
  save();
}
export async function signIn(who, password) {
  const {salt} = await rpc('bb_salt', {p_name: who}), k = await K.fromPassword(password, salt), r = await rpc('bb_sign_in', {p_name: who, p_auth: k.auth});
  if (r.error) return r.error;
  begin(r, await K.openKey(k.lock, r.keybox)); await sync();
}
export const linkInfo = code => rpc('bb_invite_info', {p_code: code});
export async function join(code, id, password) {
  const salt = K.b64(K.rand(16)), k = await K.fromPassword(password, salt), old = S.sess?.id === id ? S.sess.key : null, key = old || K.b64(K.rand(32));
  const r = await rpc('bb_join', {p_code: code, p_salt: salt, p_auth: k.auth, p_keybox: await K.lockKey(k.lock, key), p_keep: !!old});
  if (r.error) return r.error;
  begin(r, key); await sync();
}
export async function newPassword(now, next) {
  const {salt} = await rpc('bb_salt', {p_name: S.sess.name}), a = await K.fromPassword(now, salt), s2 = K.b64(K.rand(16)), b = await K.fromPassword(next, s2);
  return (await rpc('bb_password', {p_token: S.sess.token, p_old: a.auth, p_salt: s2, p_auth: b.auth, p_keybox: await K.lockKey(b.lock, S.sess.key)})).error;
}
export const invite = p => rpc('bb_invite', {p_token: S.sess.token, p_person: p});
export async function signOut(anyway) { const t = S.sess.token; await sync(); if (!anyway && (S.out.length || S.dirty)) return 'unsent'; await rpc('bb_sign_out', {p_token: t}).catch(() => {}); wipe(); }
export function demo(id, people, key) { S = fresh(); S.sess = {id, token: id, key, name: people[id].name}; S.people = people; }
