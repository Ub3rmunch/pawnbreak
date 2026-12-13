// The one board used by every chess picture in the app: plan boards, step boards,
// pawn-shape pictures and endgame tiles. It returns an SVG string, one unit per square.
import { esc } from '../html.ts';
import type { BoardPicture, PieceLetter, Square } from '../types.ts';

const FILES = 'abcdefgh';

export interface BoardOptions {
  /** Draw only these ranks, e.g. [2, 7] for pawn-shape pictures. */
  ranks?: [number, number];
  /** Draw only these files, e.g. ['b', 'g'] for the small question pictures. */
  files?: [string, string];
  /** Tint these squares orange ("your pawns"). */
  highlight?: Square[];
  /** CSS class of the <svg>: "bd" for plan boards, "pic" for small pictures. */
  className?: string;
  /** Show file letters and rank numbers in the edge squares (the big plan board). */
  coords?: boolean;
  /** true when the words next to the picture already say it all (an answer button): screen readers skip it. */
  decorative?: boolean;
}

/** Square colour follows the real square (a1 is dark), whichever side is at the bottom. */
const squareColour = (s: Square) => ((FILES.indexOf(s[0]) + Number(s[1])) % 2 ? 'var(--sq)' : 'var(--cream)');

/** An arrow from one square centre to another: where the shaft ends, and the 3 corners of its head.
 *  The tip stops on the target square's centre; pieces are drawn on top, so they stay whole. */
function arrowShape([x1, y1]: number[], [x2, y2]: number[]) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const headWidth = 0.3, headLength = 0.42;
  const bx = x2 - ux * headLength, by = y2 - uy * headLength;
  const f = (v: number) => v.toFixed(3);
  return {
    shaftEnd: [f(bx + ux * 0.02), f(by + uy * 0.02)],
    head: [[x2, y2], [bx + nx * headWidth, by + ny * headWidth], [bx - nx * headWidth, by - ny * headWidth]].map((p) => p.map(f).join(',')).join(' '),
  };
}

/** "rnbqkbnr/pp..." -> [["a8", "bR"], ...]. Piece codes match the sprite ids: wP, bK, ... */
export function piecesFromFen(fen: string): [Square, string][] {
  const out: [Square, string][] = [];
  fen.split(' ')[0].split('/').forEach((row, rowIndex) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) { file += Number(ch); continue; }
      out.push([FILES[file] + (8 - rowIndex), (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase()]);
      file++;
    }
  });
  return out;
}

/** A FEN with only pawns: mine are white, theirs black. */
export function pawnFen(mine: Square[], theirs: Square[]): string {
  const grid: string[][] = [...Array(8)].map(() => Array(8).fill(''));
  for (const s of mine) grid[8 - Number(s[1])][FILES.indexOf(s[0])] = 'P';
  for (const s of theirs) grid[8 - Number(s[1])][FILES.indexOf(s[0])] = 'p';
  const rows = grid.map((row) => {
    let out = '', empty = 0;
    for (const c of row) {
      if (!c) { empty++; continue; }
      if (empty) { out += empty; empty = 0; }
      out += c;
    }
    return out + (empty || '');
  });
  return rows.join('/') + ' w - - 0 1';
}

// Marks are flat, like the rest of the design: no shadows, no see-through layers over pieces.
// Everything but the corner brackets and number tags sits UNDER the pieces, so a piece is never covered.
// Order on the board: squares, square tints, arrows, pieces, brackets and tags.
// Each mark carries --i (its turn), so the CSS can draw the plan in order (see plans.css, "Board marks").

/** Four L-shaped corners just inside a square: "this square matters". Red = aim here, dark = keep it. */
function brackets(x: number, y: number, colour: string): string {
  const e = 0.08, l = 0.24; // inset from the square's edge, arm length
  const corner = (cx: number, cy: number, sx: number, sy: number) =>
    `M${cx + sx * l} ${cy}H${cx}V${cy + sy * l}`;
  const d = [corner(x - .5 + e, y - .5 + e, 1, 1), corner(x + .5 - e, y - .5 + e, -1, 1), corner(x - .5 + e, y + .5 - e, 1, -1), corner(x + .5 - e, y + .5 - e, -1, -1)].join('');
  return `<path d="${d}" fill="none" stroke="${colour}" stroke-width=".08" stroke-linecap="square"/>`;
}
/** Flat square tints, one solid colour per mark and square colour (see-through orange on green turns muddy). */
const TINTS = {
  move: { light: '#ffcf80', dark: '#e0a447' },   // where an arrow lands
};
const tint = (x: number, y: number, kind: keyof typeof TINTS, light: boolean) =>
  `<rect x="${x - 0.5}" y="${y - 0.5}" width="1" height="1" fill="${TINTS[kind][light ? 'light' : 'dark']}"/>`;
const isLight = (s: Square) => squareColour(s) === 'var(--cream)';

function arrow(a: number[], b: number[]): string {
  const { shaftEnd, head } = arrowShape(a, b);
  return `<line class="shaft" pathLength="1" x1="${a[0]}" y1="${a[1]}" x2="${shaftEnd[0]}" y2="${shaftEnd[1]}" stroke="var(--you)" stroke-width=".2"/>` +
    `<polygon class="head" points="${head}" fill="var(--you)"/>`;
}

/** Letters along the bottom row and numbers down the left column, in the square's opposite colour,
 *  as on chess.com, so "the c-file" or "the 7th rank" can be found on the board. */
function coordinates(flip: boolean, low: number, high: number, pos: (s: Square) => [number, number]): string {
  const label = (s: Square, text: string, corner: 'tl' | 'br') => {
    const [x, y] = pos(s);
    const fill = squareColour(s) === 'var(--cream)' ? 'var(--sq)' : 'var(--cream)';
    const [tx, ty, anchor] = corner === 'tl' ? [x + 0.06, y + 0.2, 'start'] : [x + 0.94, y + 0.95, 'end'];
    return `<text x="${tx}" y="${ty}" font-size=".19" font-weight="700" fill="${fill}" text-anchor="${anchor}" font-family="'Atkinson Hyperlegible',sans-serif" aria-hidden="true">${text}</text>`;
  };
  const leftFile = flip ? 'h' : 'a', bottomRank = flip ? high : low;
  let out = '';
  for (let r = low; r <= high; r++) out += label(leftFile + r, String(r), 'tl');
  for (const f of FILES) out += label(f + bottomRank, f, 'br');
  return `<g class="coords">${out}</g>`;
}

/** A small flat tag with the arrow's number, in the top-left corner of the square it points to. */
const numberTag = (b: number[], n: number) =>
  `<rect x="${b[0] - 0.5}" y="${b[1] - 0.5}" width=".3" height=".3" fill="var(--edge)"/>` +
  `<text x="${b[0] - 0.35}" y="${b[1] - 0.27}" font-size=".23" font-weight="800" text-anchor="middle" fill="var(--you)" font-family="Archivo,sans-serif">${n}</text>`;

/** Draws a board. `label` is read out by screen readers. */
export function drawBoard(picture: Pick<BoardPicture, 'fen' | 'flip'> & Partial<BoardPicture>, label: string, options: BoardOptions = {}): string {
  const [low, high] = options.ranks ?? [1, 8];
  const height = high - low + 1;
  const pos = (s: Square): [number, number] => {
    const f = FILES.indexOf(s[0]), r = Number(s[1]);
    return picture.flip ? [7 - f, r - low] : [f, high - r];
  };
  const centre = (s: Square) => { const [x, y] = pos(s); return [x + 0.5, y + 0.5]; };

  let squares = '', under = '', lines = '', pieces = '', over = '';
  for (let r = low; r <= high; r++) {
    for (let f = 0; f < 8; f++) {
      const s = FILES[f] + r, [x, y] = pos(s);
      squares += `<rect x="${x}" y="${y}" width="1" height="1" fill="${squareColour(s)}"/>`;
      if (options.highlight?.includes(s)) squares += `<rect x="${x}" y="${y}" width="1" height="1" fill="var(--you)" fill-opacity=".75"/>`;
    }
  }
  for (const [s, code] of piecesFromFen(picture.fen)) {
    const r = Number(s[1]);
    if (r < low || r > high) continue;
    const [x, y] = pos(s);
    pieces += `<use href="#p${code}" x="${x}" y="${y}" width="1" height="1"/>`;
  }
  if (options.coords) over += coordinates(picture.flip, low, high, pos); // above the pieces: they sit in the corners
  const arrows = picture.arrows ?? [];
  arrows.forEach(([from, to], i) => {
    const b = centre(to), turn = `style="--i:${i}"`;
    under += `<g class="mk" ${turn}>${tint(b[0], b[1], 'move', isLight(to))}</g>`;
    lines += `<g class="arr" ${turn}>${arrow(centre(from), b)}</g>`;
    if (arrows.length > 1) over += `<g class="mk" ${turn}>${numberTag(b, i + 1)}</g>`; // numbered when there is more than one
  });
  for (const [s, kind] of picture.marks ?? []) { // targets and holds show after the arrows: corner brackets only, no tint (Ahmed)
    const [x, y] = centre(s), turn = `style="--i:${arrows.length}"`;
    over += `<g class="mk" ${turn}>${brackets(x, y, kind === 'target' ? 'var(--aim)' : 'var(--edge)')}</g>`;
  }
  const [fLow, fHigh] = (options.files ?? ['a', 'h']).map((f) => FILES.indexOf(f));
  const x0 = picture.flip ? 7 - fHigh : fLow, width = fHigh - fLow + 1; // the viewBox crops the files
  return `<svg class="${options.className ?? 'bd'}" viewBox="${x0} 0 ${width} ${height}" data-flip="${picture.flip ? 1 : 0}" data-low="${low}" ${options.decorative ? 'aria-hidden="true"' : `role="img" aria-label="${esc(label || 'Board')}"`}><g class="sqs">${squares}</g>${under}${lines}${pieces}${over}</svg>`;
}

/** A pawn-shape picture: ranks 2 to 7, your pawns at the bottom, optionally tinted orange. */
export function shapePicture(mine: Square[], theirs: Square[], highlightMine: boolean, label: string): string {
  return drawBoard({ fen: pawnFen(mine, theirs), flip: false }, label || 'Pawn shape',
    { ranks: [2, 7], highlight: highlightMine ? mine : undefined, className: 'pic' });
}

/** The same pawns seen from the other side: swap colours and mirror the ranks. */
export function swapSides(mine: Square[], theirs: Square[]): [Square[], Square[]] {
  const mirror = (list: Square[]) => list.map((s) => s[0] + (9 - Number(s[1])));
  return [mirror(theirs), mirror(mine)];
}

/** One piece on one square, for the home tiles. */
/** One piece on one square. `square` is any CSS colour (home uses each phase's colour). */
export function singlePiece(code: string, square: string): string {
  return `<svg class="sq" viewBox="0 0 1 1" aria-hidden="true"><rect width="1" height="1" fill="${square}"/><use href="#p${code}" width="1" height="1"/></svg>`;
}

/** A row of black piece icons with optional square-colour swatches under them (endgame groups). */
export function pieceIcons(letters: PieceLetter[], swatches?: ('light' | 'dark')[]): string {
  const one = (k: PieceLetter, n: number) =>
    `<span class="pw"><svg viewBox="0 0 45 45" class="pc"><use href="#pb${k}"/></svg>` +
    `<i class="sw ${swatches?.[n] === 'dark' ? 'dk' : ''}" style="${swatches ? '' : 'visibility:hidden'}"></i></span>`;
  return `<span class="pcs">${letters.map(one).join('')}</span>`;
}

/** Lights up squares on a drawn board (hovering "c-file" in plan text). No squares = clear. */
export function highlightSquares(svg: SVGSVGElement, squares: Square[]): void {
  svg.querySelector('g.hl')?.remove();
  if (!squares.length) return;
  const flip = svg.dataset.flip === '1', low = Number(svg.dataset.low), high = low + svg.viewBox.baseVal.height - 1;
  const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  g.setAttribute('class', 'hl');
  g.innerHTML = squares.map((s) => {
    const f = FILES.indexOf(s[0]), r = Number(s[1]);
    if (r < low || r > high) return '';
    const [x, y] = flip ? [7 - f, r - low] : [f, high - r];
    return `<rect x="${x}" y="${y}" width="1" height="1" fill="#ffe14d" fill-opacity=".55"/>`;
  }).join('');
  svg.querySelector('g.sqs')!.after(g); // right on the squares: under the marks and the pieces
}
