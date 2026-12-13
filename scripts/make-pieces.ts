// Draws the Pawnbreak piece set into src/board/pieces/*.svg. Run: node scripts/make-pieces.ts
// White and black pieces are the same drawing in opposite colours: same outline, same inner lines.
// The pawn's diamond head matches the logo (public/logo.svg).
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DARK = '#1d2216', LIGHT = '#fff';
const BASE = 'M9 40H36V35.5H9Z';
const COLLAR = 'M11 35.5L13 31H32L34 35.5Z';

// Each piece is a list of parts. A string is a filled shape; the others are drawn as noted.
type Part = string | { circle: [number, number, number] } | { line: [number, number, number, number] } | { dot: [number, number] };
const PIECES: Record<string, Part[]> = {
  P: [BASE, 'M12 35.5L16 23H29L33 35.5Z', 'M22.5 3.5L31 12L22.5 20.5L14 12Z'],
  R: [BASE, COLLAR, 'M14.5 31L15.5 17H29.5L30.5 31Z', 'M12 17V7.5H17V11.5H20.5V7.5H24.5V11.5H28V7.5H33V17Z'],
  B: [BASE, COLLAR, 'M15 31L15.5 23.5L22.5 8.5L29.5 23.5L30 31Z', { circle: [22.5, 6, 3] }, { line: [19.5, 22, 27, 14.5] }],
  N: [BASE, COLLAR, 'M14 31L19.5 21.5L12 24L8.5 19L17.5 10.5L19.5 5L24 9C30 10 34 15 34 22V31Z', { dot: [21, 15] }],
  Q: [BASE, COLLAR, 'M13 31L8.5 12.5L17 21L22.5 8.5L28 21L36.5 12.5L32 31Z', { circle: [8.5, 10.5, 2.8] }, { circle: [22.5, 6.5, 2.8] }, { circle: [36.5, 10.5, 2.8] }, { line: [13, 26.5, 32, 26.5] }],
  K: [BASE, COLLAR, 'M13 31L10 16H35L32 31Z', 'M20.5 4H24.5V7.5H28V11.5H24.5V16H20.5V11.5H17V7.5H20.5Z', { line: [13, 26, 32, 26] }],
};

function shape(p: Part, fill: string): string {
  if (typeof p === 'string') return `<path d="${p}" fill="${fill}"/>`;
  if ('circle' in p) { const [x, y, r] = p.circle; return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`; }
  return '';
}
function detail(p: Part, ink: string): string {
  if (typeof p === 'string' || 'circle' in p) return '';
  if ('line' in p) { const [a, b, c, d] = p.line; return `<path d="M${a} ${b}L${c} ${d}" stroke="${ink}" stroke-width="1.6" fill="none"/>`; }
  const [x, y] = p.dot; return `<rect x="${x - 1.5}" y="${y - 1.5}" width="3" height="3" fill="${ink}"/>`;
}

function draw(parts: Part[], fill: string, ink: string): string {
  const shapes = parts.map((p) => shape(p, fill)).join('');
  const g = (stroke: string, width: number, body: string) =>
    `<g stroke="${stroke}" stroke-width="${width}" stroke-linejoin="miter" stroke-miterlimit="10">${body}</g>`;
  // 1. a dark outline round the whole piece (same for both colours), 2. the parts with lines in the ink colour, 3. details.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45">${g(DARK, 3.6, shapes)}${g(ink, 1.5, shapes)}${parts.map((p) => detail(p, ink)).join('')}</svg>\n`;
}

const out = join(import.meta.dirname, '..', 'src', 'board', 'pieces');
for (const [k, parts] of Object.entries(PIECES)) {
  writeFileSync(join(out, `w${k}.svg`), draw(parts, LIGHT, DARK));
  writeFileSync(join(out, `b${k}.svg`), draw(parts, DARK, LIGHT));
}
console.log('Pieces written to src/board/pieces/');
