// Reads content/*.yaml and content/plans/*.yaml, checks them, and writes src/generated/content.json.
// Run: npm run content. Any error stops the build and lists every problem found.
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { checkContent } from './check-content.ts';
import { readContent } from './read-content.ts';

const root = join(import.meta.dirname, '..');
const { content, errors } = checkContent(readContent());

if (errors.length) {
  console.error(`Content check failed with ${errors.length} problem(s):\n`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

mkdirSync(join(root, 'src', 'generated'), { recursive: true });
writeFileSync(join(root, 'src', 'generated', 'content.json'), JSON.stringify(content, null, 1) + '\n');
console.log(`Content OK: ${Object.keys(content.plans).length} plans, ${content.shapes.length} shapes, ` +
  `${content.endgames.length} endgame types, ${content.questions.length} questions, ` +
  `${content.checklist.steps.length} checks, ${content.storyboards.length} storyboards.`);
