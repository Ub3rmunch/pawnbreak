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
  /** true when the words next to the picture already say it all (an answer button): screen readers skip it. */
  decorative?: boolean;
}

/** Square colour follows the real square (a1 is dark), whichever side is at the bottom. */
const squareColour = (s: Square) => ((FILES.indexOf(s[0]) + Number(s[1])) % 2 ? 'var(--sq)' : 'var(--cream)');

/** The 3 corners of an arrow's head, and where its shaft stops, from one square centre to another. */
function arrowShape([x1, y1]: number[], [x2, y2]: number[]) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const headWidth = 0.26, headLength = 0.4, tip = 0.12; // the tip stops short of the centre, so the piece stays visible
  const tx = x2 - ux * tip, ty = y2 - uy * tip, bx = tx - ux * headLength, by = ty - uy * headLength;
  const f = (v: number) => v.toFixed(3);
  return {
    start: [f(x1 + ux * 0.18), f(y1 + uy * 0.18)],
    shaftEnd: [f(bx + ux * 0.05), f(by + uy * 0.05)],
    head: [[tx, ty], [bx + nx * headWidth, by + ny * headWidth], [bx - nx * headWidth, by - ny * headWidth]].map((p) => p.map(f).join(',')).join(' '),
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

// Marks share one look: soft shadow (#pb-shade, defined in sprite.ts), rounded ends, see-through fills.
// A target is a red glow under the piece plus a red ring over it, so the piece keeps its colours.
const targetGlow = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r=".44" fill="var(--aim)" fill-opacity=".38"/>`;
const ring = (x: number, y: number) =>
  `<circle cx="${x}" cy="${y}" r=".42" fill="none" stroke="var(--aim)" stroke-width=".075" filter="url(#pb-shade)"/>`;
const holdBox = (x: number, y: number) =>
  `<rect x="${x - 0.42}" y="${y - 0.42}" width=".84" height=".84" rx=".1" fill="#fff" fill-opacity=".12" stroke="#fff" stroke-width=".06" stroke-dasharray=".14 .09" filter="url(#pb-shade)"/>`;

function arrow(a: number[], b: number[], number: number | null): string {
  const { start, shaftEnd, head } = arrowShape(a, b);
  let out = `<g filter="url(#pb-shade)" opacity=".94"><line x1="${start[0]}" y1="${start[1]}" x2="${shaftEnd[0]}" y2="${shaftEnd[1]}" stroke="var(--you)" stroke-width=".17" stroke-linecap="round"/>` +
    `<polygon points="${head}" fill="var(--you)" stroke="var(--you)" stroke-width=".06" stroke-linejoin="round"/></g>`;
  if (number !== null) { // numbered when a picture has more than one arrow
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    out += `<circle cx="${mx}" cy="${my}" r=".17" fill="var(--edge)" stroke="var(--you)" stroke-width=".04"/>` +
      `<text x="${mx}" y="${my + 0.075}" font-size=".21" font-weight="800" text-anchor="middle" fill="var(--you)" font-family="Archivo,sans-serif">${number}</text>`;
  }
  return out;
}

/** Draws a board. `label` is read out by screen readers. */
export function drawBoard(picture: Pick<BoardPicture, 'fen' | 'flip'> & Partial<BoardPicture>, label: string, options: BoardOptions = {}): string {
  const [low, high] = options.ranks ?? [1, 8];
  const height = high - low + 1;
  const pos = (s: Square): [number, number] => {
    const f = FILES.indexOf(s[0]), r = Number(s[1]);
    return picture.flip ? [7 - f, r - low] : [f, high - r];
  };
  const centre = (s: Square) => { const [x, y] = pos(s); return [x + 0.5, y + 0.5]; };

  let squares = '', pieces = '', marks = '';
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
  for (const [s, kind] of picture.marks ?? []) {
    const [x, y] = centre(s);
    if (kind === 'target') { squares += targetGlow(x, y); marks += ring(x, y); } else marks += holdBox(x, y);
  }
  const arrows = picture.arrows ?? [];
  arrows.forEach(([from, to], i) => { marks += arrow(centre(from), centre(to), arrows.length > 1 ? i + 1 : null); });
  const [fLow, fHigh] = (options.files ?? ['a', 'h']).map((f) => FILES.indexOf(f));
  const x0 = picture.flip ? 7 - fHigh : fLow, width = fHigh - fLow + 1; // the viewBox crops the files
  return `<svg class="${options.className ?? 'bd'}" viewBox="${x0} 0 ${width} ${height}" data-flip="${picture.flip ? 1 : 0}" data-low="${low}" ${options.decorative ? 'aria-hidden="true"' : `role="img" aria-label="${esc(label || 'Board')}"`}>${squares}${pieces}${marks}</svg>`;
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
export function singlePiece(code: string, dark: boolean): string {
  return `<svg class="sq" viewBox="0 0 1 1" aria-hidden="true"><rect width="1" height="1" fill="${dark ? 'var(--sq)' : 'var(--cream)'}"/><use href="#p${code}" width="1" height="1"/></svg>`;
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
  svg.insertBefore(g, svg.querySelector('use')); // under the pieces
}
