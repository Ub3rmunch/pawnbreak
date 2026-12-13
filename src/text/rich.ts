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
  /** false: no hover links, because this text's board is not the one on screen (a closed plan card). */
  links?: boolean;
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

function term(html: string, squares: string[], ctx: TextContext): string {
  return squares.length && ctx.links !== false ? `<span class="term" data-sq="${squares.join(' ')}">${html}</span>` : html;
}

/** Whose colour a piece word gets: the named owner's; with no owner, the side that has such pieces
 *  in the position (yours if both or neither). */
function colourFor(ctx: TextContext, letter: string, owner: Owner, files?: string): 'w' | 'b' {
  const you = ctx.youAreBlack ? 'b' : 'w', them = ctx.youAreBlack ? 'w' : 'b';
  if (owner !== 'any') return owner === 'them' ? them : you;
  const theirs = piecesOn(ctx, letter, 'them', files).length, yours = piecesOn(ctx, letter, 'you', files).length;
  return theirs && !yours ? them : you;
}

/** "d-pawn" -> "d-" + pawn picture, lit up as one link. */
function filePawn(ctx: TextContext, file: string, owner: Owner, plural: boolean): string {
  const f = file.toLowerCase();
  const picture = icon('P', colourFor(ctx, 'P', owner, f), plural ? 'pawns' : 'pawn', plural);
  return term(esc(file) + '-' + picture, piecesOn(ctx, 'P', owner === 'any' ? 'any' : owner, f), ctx);
}

// One pattern, tried left to right. Order inside matters: longer phrases first.
const PATTERN = new RegExp([
  /(?<pairOwner>\b(?:your|their)\s+)?(?<f1>\b[a-h])- and (?<f2>[a-h])-pawns\b/.source,
  /(?<pawnOwner>\b(?:your|their)\s+)?(?<pf>\b[a-h])-pawn(?<pfPlural>s)?\b/.source,
  /(?<cpOwner>\b(?:your|their)\s+)?(?<cpWord>\b(?:lone\s+)?centre\s+)pawn(?<cpPlural>s)?\b/.source,
  /\b(?:the\s+)?(?<file>[a-h])-file\b/.source,
  /\b(?<rank>[1-8])(?:st|nd|rd|th) rank\b/.source,
  /(?<pieceOwner>\b(?:your|their|my)\s+(?:\w+\s+)?)?\b(?<piece>king|queen|rook|bishop|knight|pawn)(?<plural>s)?\b(?![-\s]?side|'s\s+side)/.source,
].join('|'), 'gi');

export function richText(text: string, ctx: TextContext): string {
  let out = '', last = 0;
  for (const m of text.matchAll(PATTERN)) {
    const g = m.groups!, at = m.index!;
    out += esc(text.slice(last, at));
    last = at + m[0].length;
    if (g.f1) { // "your a- and b-pawns": two links, one per pawn
      const owner = ownerOf(g.pairOwner?.trim());
      out += esc(g.pairOwner ?? '') + filePawn(ctx, g.f1, owner, false) + ' and ' + filePawn(ctx, g.f2, owner, false);
    } else if (g.pf) {
      out += esc(g.pawnOwner ?? '') + filePawn(ctx, g.pf, ownerOf(g.pawnOwner?.trim()), !!g.pfPlural);
    } else if (g.cpWord) { // "your centre pawns": the pawns on the two middle files
      const owner = ownerOf(g.cpOwner?.trim());
      const picture = icon('P', colourFor(ctx, 'P', owner, 'de'), g.cpPlural ? 'pawns' : 'pawn', !!g.cpPlural);
      out += esc(g.cpOwner ?? '') + term(esc(g.cpWord) + picture, piecesOn(ctx, 'P', owner, 'de'), ctx);
    } else if (g.file) {
      out += term(esc(m[0]), fileSquares(g.file.toLowerCase()), ctx);
    } else if (g.rank) {
      const n = Number(g.rank);
      out += term(esc(m[0]), rankSquares(ctx.youAreBlack ? 9 - n : n), ctx);
    } else {
      const lead = g.pieceOwner ?? '';
      const owner = ownerOf(lead.trim().split(/\s+/)[0]);
      const letter = PIECE_LETTER[g.piece.toLowerCase()];
      const picture = icon(letter, colourFor(ctx, letter, owner), m[0].slice(lead.length), !!g.plural);
      out += esc(lead) + term(picture, piecesOn(ctx, letter, owner), ctx);
    }
  }
  return out + esc(text.slice(last));
}
