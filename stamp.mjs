// Run this before every push: node stamp.mjs
// It gives sw.js a new version when any file changed, which is how every phone knows to update.
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, readdirSync, existsSync} from 'node:fs';

const here = f => new URL(f, import.meta.url), sw = readFileSync(here('sw.js'), 'utf8'), plain = sw.replace(/const VERSION = '[^']*'/, "const VERSION = ''");
const kept = [...plain.matchAll(/'((?:js|img|fonts|icons)\/[^']+|app\.css|manifest\.webmanifest)'/g)].map(m => m[1]);
for (const f of kept) if (!existsSync(here(f))) throw new Error('sw.js names a file that is not here: ' + f);
for (const f of readdirSync(here('js/'))) if (f !== 'old.js' && !kept.includes('js/' + f)) throw new Error('sw.js does not name js/' + f);
const h = createHash('sha256').update(plain);
for (const f of ['index.html', ...kept].sort()) h.update(f).update(readFileSync(here(f)));
const v = h.digest('hex').slice(0, 10);
writeFileSync(here('sw.js'), sw.replace(/const VERSION = '[^']*'/, `const VERSION = '${v}'`));
console.log('version', v);
