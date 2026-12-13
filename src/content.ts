// The app's content, built from content/*.yaml by scripts/build-content.ts (npm run content).
import data from './generated/content.json';
import type { Content } from './types.ts';

export const content = data as unknown as Content;
