// The ranking and endgame logic, checked for every possible input.
// The endgame rules must still match the approved prototype; its function is copied here as the reference.
import { describe, expect, it } from 'vitest';
import { everyAnswerSet } from '../../scripts/check-content.ts';
import { noPieces, PIECE_KINDS, PIECE_MAX, resolveEndgame, piecesLabel, type PieceCounts } from '../../src/logic/endgame.ts';
import { defaultAnswers, plansFor, plansForAnswers } from '../../src/logic/rank.ts';
import { content } from './load-content.ts';

// ---- the prototype's functions (phase6/template.html, v10.15), unchanged apart from names ----
function prototypePcResolve(pc: PieceCounts, np: boolean) {
  const PV: Record<string, number> = { N: 3, B: 3, R: 5, Q: 9 }, PCS = ['N', 'B', 'R', 'Q'] as const;
  const m = pc.me, t = pc.them, sum = (o: any) => PCS.reduce((a, k) => a + o[k] * PV[k], 0), n = (o: any) => PCS.reduce((a, k) => a + o[k], 0), d = sum(m) - sum(t);
  const has = (k: (typeof PCS)[number]) => m[k] + t[k], minor = has('N') + has('B'); let end: string, pre: string[] = [];
  if (np) { if (!n(t) && m.Q) end = 'mate-q'; else if (!n(t) && m.R) end = 'mate-r'; else end = 'np-other'; return { end, pre: [] }; }
  if (d >= 3) pre = ['up-material']; if (d <= -3) pre = ['down-material'];
  if (has('Q')) end = 'queens'; else if (has('R')) end = minor ? 'rm' : 'rooks';
  else if (!minor) end = 'pawns';
  else if (m.N === 1 && !m.B && t.B === 1 && !t.N) end = 'n-v-b'; else if (m.B === 1 && !m.N && t.N === 1 && !t.B) end = 'b-v-n';
  else if (m.B === 1 && !m.N && t.B === 1 && !t.N) end = 'bish'; else end = 'minors';
  return { end, pre };
}

const allAnswers = () => everyAnswerSet(content.questions);

/** Every piece count for both sides: 0-2 knights, bishops, rooks, 0-1 queen (2,916). */
function allPieceCounts(): PieceCounts[] {
  let sides: Record<string, number>[] = [{}];
  for (const k of PIECE_KINDS) sides = sides.flatMap((s) => [...Array(PIECE_MAX[k] + 1).keys()].map((n) => ({ ...s, [k]: n })));
  return sides.flatMap((me) => sides.map((them) => ({ me, them }) as PieceCounts));
}

describe('plans for the 5 answers', () => {
  it('the default answers give plans', () => {
    expect(plansForAnswers(defaultAnswers(content), content).length).toBeGreaterThan(0);
  });

  it('every one of the 108 answer combinations brings up plans that match it, never the fallback', () => {
    expect(allAnswers()).toHaveLength(108);
    for (const a of allAnswers()) {
      const ids = plansForAnswers(a, content);
      for (const id of ids) {
        const rule = content.questionPlans.find((qp) => qp.plan === id);
        expect(rule, `${id} for ${JSON.stringify(a)}`).toBeDefined();
        expect(Object.entries(rule!.when).every(([q, x]) => a[q] === x), `${id} for ${JSON.stringify(a)}`).toBe(true);
      }
    }
  });

  it('lists better evidence first', () => {
    const order = { tested: 0, thin: 1, untested: 2, gap: 3 };
    for (const a of allAnswers()) {
      const ranks = plansForAnswers(a, content).map((id) => order[content.plans[id].evidence]);
      expect(ranks).toEqual([...ranks].sort());
    }
  });

  it('never show more than 3 plans', () => {
    for (const a of allAnswers()) expect(plansForAnswers(a, content).length).toBeLessThanOrEqual(3);
  });
});

describe('the Opening', () => {
  it('shows its ideas in the order of opening.yaml', () => {
    expect(plansFor({ kind: 'opening' }, content).ids).toEqual(content.opening.plans);
  });
});

describe('endgame type from piece counts', () => {
  it('matches the prototype for every count, with and without pawns', () => {
    for (const pc of allPieceCounts()) {
      for (const noPawns of [false, true]) {
        const want = prototypePcResolve(pc, noPawns), got = resolveEndgame(pc, noPawns, content);
        const where = JSON.stringify(pc) + (noPawns ? ' no pawns' : '');
        if (want.end === 'bish') expect(got.askGroup, where).toBe('bishops');
        else expect(got.type, where).toBe(want.end);
        expect(got.first, where).toEqual(want.pre);
      }
    }
  });

  it('describes the pieces in words', () => {
    const pc = noPieces(); pc.me.R = 1; pc.me.N = 1; pc.them.R = 2;
    expect(piecesLabel(pc, false)).toBe('You: rook + knight. Them: 2 rooks');
    expect(piecesLabel(noPieces(), true)).toBe('You: bare king. Them: bare king. No pawns');
  });

  it('puts the material plan first when a piece up', () => {
    const pc = noPieces(); pc.me.R = 1; pc.me.B = 1; pc.them.R = 1;
    const answer = resolveEndgame(pc, false, content);
    expect(plansFor({ kind: 'endgame', end: answer.type!, passer: 'None', first: answer.first }, content).ids[0]).toBe('up-material');
  });
});
