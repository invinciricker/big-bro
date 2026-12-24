// Reads a pasted M-Pesa message, on the phone only. Returns {t, n, c, at}, {got: true} for money coming in, or null.
const money = s => Math.round(parseFloat(s.replace(/,/g, '')));
const date = s => { const m = s?.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); return m ? `${m[3].length === 2 ? '20' + m[3] : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const tidy = s => { s = s.replace(/\b(?:\+?254|0)\d{8,9}\b/g, '').replace(/[.\s]+$/, '').replace(/\s+/g, ' ').trim().toLowerCase(); return s.replace(/(^|\s)\S/g, c => c.toUpperCase()).slice(0, 60); };
const KIND = [['Transport', /matatu|sacco|boda|taxi|uber|bolt|fuel|petrol|shell|total ?energies|rubis|easy ?coach|bus\b/i], ['Phone', /airtime|safaricom|bundle|data|telkom|airtel|jio|internet|wi-?fi/i], ['School', /school|college|print|cyber|book|stationer|fees|university|tuition/i], ['Food', /grocer|market|naivas|quick ?mart|carrefour|butcher|hotel|cafe|kitchen|bakery|milk|food|restaurant|mama|vegetable|duka|shop|supermarket/i]];
export const guess = t => KIND.find(k => k[1].test(t))?.[0] || '';
export function readSms(raw) {
  const t = String(raw || '').replace(/\s+/g, ' ').trim(); let m;
  if (/you have received|received ksh/i.test(t)) return {got: true};
  if ((m = t.match(/ksh\s?([\d,]+(?:\.\d+)?)\s+(?:paid|sent)\s+to\s+(.+?)\s*(?:for account\s.+?)?\.?\s+on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/i))) return {t: tidy(m[2]), n: money(m[1]), c: guess(m[2]), at: date(m[3])};
  if ((m = t.match(/bought\s+ksh\s?([\d,]+(?:\.\d+)?)\s+of\s+airtime.*?on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/i))) return {t: 'Airtime', n: money(m[1]), c: 'Phone', at: date(m[2])};
  if ((m = t.match(/on\s+(\d{1,2}\/\d{1,2}\/\d{2,4}).*?withdraw\s+ksh\s?([\d,]+(?:\.\d+)?)/i))) return {t: 'Cash taken out', n: money(m[2]), c: '', at: date(m[1])};
  if ((m = t.match(/ksh\s?([\d,]+(?:\.\d+)?)\s+(?:paid|sent)\s+to\s+(.+?)(?:\.|,|$)/i))) return {t: tidy(m[2]), n: money(m[1]), c: guess(m[2]), at: ''};
  return null;
}
