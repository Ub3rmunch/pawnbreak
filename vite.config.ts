import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';

/** Lists every file under a folder, as paths relative to it. */
function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesIn(path).map((f) => join(name, f)) : [name];
  });
}

/** Writes sw.js (the offline copy, from src/sw-template.js) with the list of every built file. */
function offlinePlugin(): Plugin {
  return {
    name: 'pawnbreak-offline',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = ['./', './index.html', ...Object.keys(bundle).filter((f) => f !== 'index.html'), ...filesIn('public')]
        .map((f) => (f.startsWith('./') ? f : './' + relative('.', f)));
      const unique = [...new Set(files)];
      const version = createHash('sha256').update(unique.join('\n')).digest('hex').slice(0, 12);
      const source = readFileSync('src/sw-template.js', 'utf8')
        .replace('__VERSION__', version)
        .replace('__FILES__', JSON.stringify(unique, null, 1));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Relative paths, so the site works at https://<user>.github.io/pawnbreak/ and anywhere else.
  base: './',
  build: { target: 'es2022' },
  plugins: [offlinePlugin()],
  test: { include: ['tests/unit/**/*.test.ts'] },
});
