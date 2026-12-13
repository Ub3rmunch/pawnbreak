// Reads the real content/ folder for the unit tests, without writing anything.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { checkContent, type RawContent } from '../../scripts/check-content.ts';

const dir = join(import.meta.dirname, '..', '..', 'content');
const read = (file: string) => parse(readFileSync(join(dir, file), 'utf8'));

export function rawContent(): RawContent {
  const plans: Record<string, unknown> = {};
  for (const f of readdirSync(join(dir, 'plans'))) if (f.endsWith('.yaml')) plans[f] = read(join('plans', f));
  return { shapes: read('shapes.yaml'), questions: read('questions.yaml'), endgames: read('endgames.yaml'), storyboards: read('storyboards.yaml'), settings: read('settings.yaml'), plans };
}

export const content = checkContent(rawContent()).content;
