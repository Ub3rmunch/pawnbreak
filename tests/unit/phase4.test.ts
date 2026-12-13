// Phase 4 cases: real positions from strong players' games (phase 4b, "test" half).
// Middlegame: each pawn structure and side must lead with the plan that held up in phase 4b.
// Endgame: the piece counts in each position must lead to the right endgame type.
import { describe, expect, it } from 'vitest';
import shapes from '../fixtures/phase4-shapes.json';
import endgames from '../fixtures/phase4-endgames.json';
import { noPieces, resolveEndgame, type PieceKind } from '../../src/logic/endgame.ts';
import { plansFor } from '../../src/logic/rank.ts';
import { content } from './load-content.ts';

describe('phase 4 middlegame cases', () => {
  for (const c of shapes.cases) {
    it(`${c.structure} (${c.role}) leads with ${c.first_plan}`, () => {
      expect(plansFor({ kind: 'shape', side: c.side }, content).ids[0]).toBe(c.first_plan);
    });
  }
});

/** Piece counts from a FEN; the side to move is "you". */
function countsFromFen(fen: string) {
  const [board, turn] = fen.split(' ');
  const pc = noPieces();
  for (const ch of board) {
    const kind = ch.toUpperCase() as PieceKind;
    if (!'NBRQ'.includes(kind)) continue;
    const white = ch === kind;
    pc[white === (turn === 'w') ? 'me' : 'them'][kind]++;
  }
  return { pc, pawns: /p/i.test(board) };
}

// Phase 4b endgame types -> the app's endgame types.
const EXPECTED: Record<string, string[]> = {
  rook: ['rooks'], 'rook+minor': ['rm'], queen: ['queens'], pawn: ['pawns'], knights: ['minors'],
  'bishop-v-knight': ['n-v-b', 'b-v-n'], 'bishops-same': ['ask:bishops'], 'bishops-opp': ['ask:bishops'],
};

describe('phase 4 endgame positions', () => {
  for (const p of endgames.positions) {
    it(`${p.structure}: ${p.fen}`, () => {
      const { pc, pawns } = countsFromFen(p.fen);
      const r = resolveEndgame(pc, !pawns, content);
      expect(EXPECTED[p.structure]).toContain(r.askGroup ? `ask:${r.askGroup}` : r.type);
    });
  }
});
