// The password never leaves the phone. It makes two keys here:
// one shows the server who you are, the other locks your private notes.
const te = new TextEncoder(), td = new TextDecoder(), sub = () => crypto.subtle;

export function b64(buf) {
  const b = new Uint8Array(buf); let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export const rand = n => crypto.getRandomValues(new Uint8Array(n));
export const uid = () => {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = rand(16); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128;
  return [...b].map((x, i) => (i === 4 || i === 6 || i === 8 || i === 10 ? '-' : '') + x.toString(16).padStart(2, '0')).join('');
};

export async function fromPassword(password, salt) {
  const pw = await sub().importKey('raw', te.encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const main = await sub().deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: 600000}, pw, 256);
  const h = await sub().importKey('raw', main, 'HKDF', false, ['deriveBits']);
  const make = use => sub().deriveBits({name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: te.encode(use)}, h, 256);
  return {auth: b64(await make('big bro: sign in')), lock: b64(await make('big bro: private notes'))};
}

const aes = key => sub().importKey('raw', unb64(key), 'AES-GCM', false, ['encrypt', 'decrypt']);
async function seal(key, bytes) {
  const iv = rand(12), c = new Uint8Array(await sub().encrypt({name: 'AES-GCM', iv}, await aes(key), bytes)), out = new Uint8Array(12 + c.length);
  out.set(iv); out.set(c, 12); return b64(out);
}
async function open(key, box) {
  const b = unb64(box);
  return new Uint8Array(await sub().decrypt({name: 'AES-GCM', iv: b.subarray(0, 12)}, await aes(key), b.subarray(12)));
}
export const lockKey = (lock, key) => seal(lock, unb64(key));
export const openKey = async (lock, box) => b64(await open(lock, box));
export const lockNotes = (key, notes) => seal(key, te.encode(JSON.stringify(notes)));
export const openNotes = async (key, box) => JSON.parse(td.decode(await open(key, box)));
