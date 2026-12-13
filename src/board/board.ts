// The one board used by every chess picture in the app: plan boards, step boards,
// pawn-shape pictures and endgame tiles. It returns an SVG string, one unit per square.
import { esc } from '../html.ts';
import type { BoardPicture, PieceLetter, Square } from '../types.ts';

const FILES = 'abcdefgh';

export interface BoardOptions {
  /** Draw only these ranks, e.g. [2, 7] for pawn-shape pictures. */
  ranks?: [number, number];
  /** Tint these squares orange ("your pawns"). */
  highlight?: Square[];
  /** CSS class of the <svg>: "bd" for plan boards, "pic" for small pictures. */
  className?: string;
}

/** Square colour follows the real square (a1 is dark), whichever side is at the bottom. */
const squareColour = (s: Square) => ((FILES.indexOf(s[0]) + Number(s[1])) % 2 ? 'var(--sq)' : 'var(--cream)');

/** The 7 corners of an arrow from one square centre to another. */
function arrowPoints([x1, y1]: number[], [x2, y2]: number[]): string {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const shaft = 0.09, head = 0.27, headLength = 0.42;
  const sx = x1 + ux * 0.22, sy = y1 + uy * 0.22, bx = x2 - ux * headLength, by = y2 - uy * headLength;
  return [
    [sx + nx * shaft, sy + ny * shaft], [bx + nx * shaft, by + ny * shaft], [bx + nx * head, by + ny * head], [x2, y2],
    [bx - nx * head, by - ny * head], [bx - nx * shaft, by - ny * shaft], [sx - nx * shaft, sy - ny * shaft],
  ].map((p) => p.map((v) => v.toFixed(3)).join(',')).join(' ');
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

const ring = (x: number, y: number) =>
  `<circle cx="${x}" cy="${y}" r=".42" fill="none" stroke="var(--edge)" stroke-opacity=".85" stroke-width=".17"/>` +
  `<circle cx="${x}" cy="${y}" r=".42" fill="none" stroke="var(--aim)" stroke-width=".09"/>`;
const holdBox = (x: number, y: number) =>
  `<rect x="${x - 0.44}" y="${y - 0.44}" width=".88" height=".88" rx=".08" fill="none" stroke="var(--edge)" stroke-opacity=".8" stroke-width=".14"/>` +
  `<rect x="${x - 0.44}" y="${y - 0.44}" width=".88" height=".88" rx=".08" fill="none" stroke="#fff" stroke-width=".07" stroke-dasharray=".16 .1"/>`;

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
    marks += kind === 'target' ? ring(x, y) : holdBox(x, y);
  }
  const arrows = picture.arrows ?? [];
  arrows.forEach(([from, to], i) => {
    const a = centre(from), b = centre(to);
    marks += `<polygon points="${arrowPoints(a, b)}" fill="var(--you)" stroke="var(--edge)" stroke-opacity=".9" stroke-width=".05" stroke-linejoin="round"/>`;
    if (arrows.length > 1) { // number the arrows when there is more than one
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      marks += `<circle cx="${mx}" cy="${my}" r=".2" fill="var(--you)" stroke="var(--edge)" stroke-width=".04"/>` +
        `<text x="${mx}" y="${my + 0.09}" font-size=".26" font-weight="800" text-anchor="middle" fill="#1d1406" font-family="Archivo,sans-serif">${i + 1}</text>`;
    }
  });
  return `<svg class="${options.className ?? 'bd'}" viewBox="0 0 8 ${height}" role="img" aria-label="${esc(label || 'Board')}">${squares}${pieces}${marks}</svg>`;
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
