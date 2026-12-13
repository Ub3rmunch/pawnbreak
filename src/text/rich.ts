// Turns plan text into HTML with two extras:
//  - piece words ("rook", "your bishop") become piece pictures in the owner's colour;
//  - board words ("c-file", "their c-pawn", "7th rank") light up their squares on the board when hovered.
// Content stays plain text in the YAML; this file is the only place that knows the patterns.
import { esc } from '../html.ts';
import { piecesFromFen } from '../board/board.ts';

export interface TextContext {
  /** The position the text talks about, if the plan has a board. */
  fen?: string;
  /** true when the user plays Black. */
  youAreBlack: boolean;
}

const FILES = 'abcdefgh';
const PIECE_LETTER: Record<string, string> = { king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: 'P' };

type Owner = 'you' | 'them' | 'any';
const ownerOf = (word: string | undefined): Owner =>
  !word ? 'any' : /^(their|them|his|her)$/i.test(word) ? 'them' : /^(your|my)$/i.test(word) ? 'you' : 'any';

/** Squares of the pieces of one kind (and owner) in the position. */
function piecesOn(ctx: TextContext, letter: string, owner: Owner, files?: string): string[] {
  if (!ctx.fen) return [];
  const yours = ctx.youAreBlack ? 'b' : 'w';
  return piecesFromFen(ctx.fen)
    .filter(([sq, code]) => code[1] === letter && (!files || files.includes(sq[0])))
    .filter(([, code]) => owner === 'any' || (owner === 'you') === (code[0] === yours))
    .map(([sq]) => sq);
}

const fileSquares = (f: string) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => f + r);
const rankSquares = (r: number) => [...FILES].map((f) => f + r);

/** A small piece picture inline with the text. The word stays in the page, hidden, so screen
 *  readers, search and copy-paste still get "rook". */
function icon(letter: string, colour: 'w' | 'b', label: string, plural: boolean): string {
  const one = `<svg viewBox="0 0 45 45" class="ti" aria-hidden="true"><use href="#p${colour}${letter}"/></svg>`;
  return `<span class="tp${plural ? ' many' : ''}">${plural ? one + one : one}<span class="sr">${esc(label)}</span></span>`;
}

function term(html: string, squares: string[]): string {
  return squares.length ? `<span class="term" data-sq="${squares.join(' ')}">${html}</span>` : html;
}

// One pattern, tried left to right. Order inside matters: longer phrases first.
const PATTERN = new RegExp([
  /(?<pairOwner>\b(?:your|their)\s+)?(?<f1>\b[a-h])- and (?<f2>[a-h])-pawns\b/.source,
  /(?<pawnOwner>\b(?:your|their)\s+)?(?<pf>\b[a-h])-pawns?\b/.source,
  /\b(?:the\s+)?(?<file>[a-h])-file\b/.source,
  /\b(?<rank>[1-8])(?:st|nd|rd|th) rank\b/.source,
  /(?<pieceOwner>\b(?:your|their|my)\s+(?:\w+\s+)?)?\b(?<piece>king|queen|rook|bishop|knight|pawn)(?<plural>s)?\b(?![-\s]?side|'s\s+side)/.source,
].join('|'), 'gi');

export function richText(text: string, ctx: TextContext): string {
  const you = ctx.youAreBlack ? 'b' : 'w', them = ctx.youAreBlack ? 'w' : 'b';
  let out = '', last = 0;
  for (const m of text.matchAll(PATTERN)) {
    const g = m.groups!, at = m.index!;
    out += esc(text.slice(last, at));
    last = at + m[0].length;
    if (g.f1) {
      const owner = ownerOf(g.pairOwner?.trim());
      out += term(esc(m[0]), piecesOn(ctx, 'P', owner === 'any' ? 'you' : owner, g.f1 + g.f2));
    } else if (g.pf) {
      const owner = ownerOf(g.pawnOwner?.trim());
      out += term(esc(m[0]), piecesOn(ctx, 'P', owner, g.pf.toLowerCase()));
    } else if (g.file) {
      out += term(esc(m[0]), fileSquares(g.file.toLowerCase()));
    } else if (g.rank) {
      const n = Number(g.rank);
      out += term(esc(m[0]), rankSquares(ctx.youAreBlack ? 9 - n : n));
    } else {
      const lead = g.pieceOwner ?? '';
      const owner = ownerOf(lead.trim().split(/\s+/)[0]);
      const letter = PIECE_LETTER[g.piece.toLowerCase()];
      const colour = owner === 'them' ? them : you;
      const label = m[0].slice(lead.length);
      const picture = icon(letter, colour, label, !!g.plural);
      out += esc(lead) + term(picture, piecesOn(ctx, letter, owner === 'any' ? 'you' : owner));
    }
  }
  return out + esc(text.slice(last));
}
