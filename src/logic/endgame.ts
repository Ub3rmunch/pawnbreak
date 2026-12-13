// Turns the endgame screen's answers (pawns + piece counts) into an endgame type. No screen code here.
import type { Content } from '../types.ts';

export type PieceKind = 'N' | 'B' | 'R' | 'Q';
export type Counts = Record<PieceKind, number>;
/** How many of each piece you and they have. Kings and pawns don't count. */
export interface PieceCounts { me: Counts; them: Counts }

export const PIECE_KINDS: PieceKind[] = ['N', 'B', 'R', 'Q'];
export const PIECE_NAMES: Record<PieceKind, string> = { N: 'knight', B: 'bishop', R: 'rook', Q: 'queen' };
export const PIECE_POINTS: Record<PieceKind, number> = { N: 3, B: 3, R: 5, Q: 9 };
/** A tile tap cycles 0 -> 1 -> 2 -> 0 (queens 0 -> 1 -> 0). */
export const PIECE_MAX: Record<PieceKind, number> = { N: 2, B: 2, R: 2, Q: 1 };

export function noPieces(): PieceCounts {
  return { me: { N: 0, B: 0, R: 0, Q: 0 }, them: { N: 0, B: 0, R: 0, Q: 0 } };
}

export interface EndgameAnswer {
  /** The endgame type to show, or undefined when a question comes first. */
  type?: string;
  /** Ask this group's question first (bishop against bishop: same colour or not?). */
  askGroup?: 'bishops';
  /** Plans to put first: the material rule, when one side is 3+ points up. */
  first: string[];
}

const total = (c: Counts) => PIECE_KINDS.reduce((sum, k) => sum + c[k] * PIECE_POINTS[k], 0);
const count = (c: Counts) => PIECE_KINDS.reduce((sum, k) => sum + c[k], 0);

export function resolveEndgame(pieces: PieceCounts, noPawns: boolean, content: Content): EndgameAnswer {
  const me = pieces.me, them = pieces.them;
  const both = (k: PieceKind) => me[k] + them[k];
  const minors = both('N') + both('B');

  if (noPawns) {
    if (!count(them) && me.Q) return { type: 'mate-q', first: [] };
    if (!count(them) && me.R) return { type: 'mate-r', first: [] };
    return { type: 'np-other', first: [] };
  }

  const diff = total(me) - total(them);
  const { points, upPlan, downPlan } = content.material;
  const first = diff >= points ? [upPlan] : diff <= -points ? [downPlan] : [];

  if (both('Q')) return { type: 'queens', first };
  if (both('R')) return { type: minors ? 'rm' : 'rooks', first };
  if (!minors) return { type: 'pawns', first };
  const only = (c: Counts, k: PieceKind) => c[k] === 1 && count(c) === 1;
  if (only(me, 'N') && only(them, 'B')) return { type: 'n-v-b', first };
  if (only(me, 'B') && only(them, 'N')) return { type: 'b-v-n', first };
  if (only(me, 'B') && only(them, 'B')) return { askGroup: 'bishops', first };
  return { type: 'minors', first };
}

/** "You: rook + knight. Them: 2 rooks" */
export function piecesLabel(pieces: PieceCounts, noPawns: boolean): string {
  const describe = (c: Counts) =>
    [...PIECE_KINDS].reverse().filter((k) => c[k])
      .map((k) => (c[k] > 1 ? `2 ${PIECE_NAMES[k]}s` : PIECE_NAMES[k])).join(' + ') || (noPawns ? 'bare king' : 'no pieces');
  return `You: ${describe(pieces.me)}. Them: ${describe(pieces.them)}` + (noPawns ? '. No pawns' : '');
}
