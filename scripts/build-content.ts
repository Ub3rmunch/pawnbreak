// Reads content/*.yaml and content/plans/*.yaml, checks them, and writes src/generated/content.json.
// Run: npm run content. Any error stops the build and lists every problem found.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { checkContent } from './check-content.ts';

const root = join(import.meta.dirname, '..');
const dir = join(root, 'content');
const read = (file: string) => parse(readFileSync(join(dir, file), 'utf8'));

const plans: Record<string, unknown> = {};
for (const file of readdirSync(join(dir, 'plans')).sort()) {
  if (file.endsWith('.yaml')) plans[file] = read(join('plans', file));
}

const { content, errors } = checkContent({
  shapes: read('shapes.yaml'),
  questions: read('questions.yaml'),
  endgames: read('endgames.yaml'),
  storyboards: read('storyboards.yaml'),
  settings: read('settings.yaml'),
  plans,
});

if (errors.length) {
  console.error(`Content check failed with ${errors.length} problem(s):\n`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

mkdirSync(join(root, 'src', 'generated'), { recursive: true });
writeFileSync(join(root, 'src', 'generated', 'content.json'), JSON.stringify(content, null, 1) + '\n');
console.log(`Content OK: ${Object.keys(content.plans).length} plans, ${content.shapes.length} shapes, ` +
  `${content.endgames.length} endgame types, ${content.questions.length} questions, ${content.storyboards.length} storyboards.`);
