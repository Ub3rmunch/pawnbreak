// Reads the real content/ folder for the unit tests, without writing anything.
import { checkContent } from '../../scripts/check-content.ts';
import { readContent } from '../../scripts/read-content.ts';

export const rawContent = readContent;
export const content = checkContent(readContent()).content;
