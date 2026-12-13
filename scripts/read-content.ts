// Reads every YAML file in content/ into a RawContent, ready for checkContent().
// Shared by the build (build-content.ts) and the unit tests, so a new content file is added in one place.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { RawContent } from './check-content.ts';

export const CONTENT_DIR = join(import.meta.dirname, '..', 'content');

export function readContent(dir = CONTENT_DIR): RawContent {
  const read = (file: string) => parse(readFileSync(join(dir, file), 'utf8'));
  const plans: Record<string, unknown> = {};
  for (const file of readdirSync(join(dir, 'plans')).sort()) {
    if (file.endsWith('.yaml')) plans[file] = read(join('plans', file));
  }
  return {
    shapes: read('shapes.yaml'),
    opening: read('opening.yaml'),
    checklist: read('checklist.yaml'),
    questions: read('questions.yaml'),
    endgames: read('endgames.yaml'),
    storyboards: read('storyboards.yaml'),
    settings: read('settings.yaml'),
    plans,
  };
}
