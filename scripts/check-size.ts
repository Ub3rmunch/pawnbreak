// Fails the build if the first load gets too big. Budget from the tech plan: 150 KB,
// counted as what the browser downloads (gzip for text; fonts and pictures as they are).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const BUDGET_KB = 150;
const dist = join(import.meta.dirname, '..', 'dist');
const firstLoad = ['index.html', ...readdirSync(join(dist, 'assets')).map((f) => 'assets/' + f), ...readdirSync(join(dist, 'fonts')).filter((f) => f.endsWith('.woff2')).map((f) => 'fonts/' + f)];

let total = 0;
for (const file of firstLoad) {
  const bytes = readFileSync(join(dist, file));
  const size = /\.(html|js|css|svg)$/.test(file) ? gzipSync(bytes).length : statSync(join(dist, file)).size;
  total += size;
}
const kb = Math.round(total / 1024);
if (kb > BUDGET_KB) {
  console.error(`First load is ${kb} KB, over the ${BUDGET_KB} KB budget.`);
  process.exit(1);
}
console.log(`First load: ${kb} KB of ${BUDGET_KB} KB budget.`);
