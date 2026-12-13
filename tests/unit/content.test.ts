// The content check: the real content passes, and broken content fails with a clear message.
import { describe, expect, it } from 'vitest';
import { checkContent, hasNotation } from '../../scripts/check-content.ts';
import { rawContent } from './load-content.ts';

const errorsAfter = (change: (raw: any) => void) => {
  const raw = structuredClone(rawContent());
  change(raw);
  return checkContent(raw).errors.join('\n');
};

describe('content check', () => {
  it('passes on the real content', () => {
    expect(checkContent(rawContent()).errors).toEqual([]);
  });

  it('finds move notation', () => {
    for (const bad of ['Play Nf3 now', 'push e4-e5', 'take on exd5', 'castle O-O', '12. e4', 'King to f8.']) expect(hasNotation(bad), bad).toBe(true);
    for (const fine of ['push your a- and b-pawns', 'the c-file', 'c+d', '1,800 to 2,200', 'Rook + minor']) expect(hasNotation(fine), fine).toBe(false);
  });

  it('rejects notation in reader text', () => {
    expect(errorsAfter((r) => { r.plans['carl-min-1.yaml'].why = 'Then play Nf3.'; })).toMatch(/carl-min-1.*notation/);
  });

  it('rejects an illegal position', () => {
    expect(errorsAfter((r) => { r.plans['carl-min-1.yaml'].board.fen = '8/8/8/8/8/8/8/8 w - - 0 1'; })).toMatch(/not a legal position/);
  });

  it('rejects an arrow off the board', () => {
    expect(errorsAfter((r) => { r.plans['carl-min-1.yaml'].board.arrows.push(['b5', 'b9']); })).toMatch(/"b9" is not a square/);
  });

  it('rejects an arrow that is not the plan side\'s', () => {
    expect(errorsAfter((r) => { r.plans['carl-min-1.yaml'].board.arrows = [['e1', 'e2']]; })).toMatch(/doesn't start or end on a black piece/);
  });

  it('rejects a missing plan id', () => {
    expect(errorsAfter((r) => { r.shapes[0].sides[0].plans = ['no-such-plan']; })).toMatch(/no plan "no-such-plan"/);
  });

  it('rejects a plan nothing leads to', () => {
    expect(errorsAfter((r) => { r.plans['orphan.yaml'] = { id: 'orphan', verdict: 'A plan', why: 'Because', evidence: 'gap' }; })).toMatch(/orphan.*nothing leads to this plan/);
  });

  it('rejects a plan with no board: no dead ends', () => {
    expect(errorsAfter((r) => { delete r.plans['span-1.yaml'].board; delete r.plans['span-1.yaml'].how; })).toMatch(/span-1.*needs a board/);
  });

  it('rejects a gap plan: no dead ends', () => {
    expect(errorsAfter((r) => { r.plans['span-1.yaml'].evidence = 'gap'; })).toMatch(/span-1.*marked gap/);
  });

  it('rejects answers that bring up no plan of their own', () => {
    expect(errorsAfter((r) => { r.questions.plans = r.questions.plans.filter((p: { plan: string }) => p.plan !== 'q-half-centre'); }))
      .toMatch(/no plan for the answers .*"centre":"Half-open"/);
  });

  it('rejects notation in the checklist', () => {
    expect(errorsAfter((r) => { r.checklist.steps[0].yes = 'Play Nf3'; })).toMatch(/checklist.yaml steps\[0\].yes: has chess notation/);
  });

  it('rejects more than 3 plans for a side', () => {
    expect(errorsAfter((r) => { r.shapes[0].sides[0].plans = ['iqp-own-1', 'open-c-rooks', 'iqp-vs-1', 'span-1']; })).toMatch(/needs 1 to 3 plans, has 4/);
  });

  it('rejects unknown and missing fields', () => {
    const errors = errorsAfter((r) => { delete r.plans['span-1.yaml'].why; r.plans['span-1.yaml'].colour = 'red'; });
    expect(errors).toMatch(/span-1.*missing "why"/);
    expect(errors).toMatch(/span-1.*unknown field "colour"/);
  });

  it('rejects a question answer that does not exist', () => {
    expect(errorsAfter((r) => { r.questions.plans[0].when = { centre: 'Closed' }; })).toMatch(/"Closed" is not an answer to centre/);
  });

  it('rejects a file name that does not match the id', () => {
    expect(errorsAfter((r) => { r.plans['span-1.yaml'].id = 'span-2'; })).toMatch(/must match the file name/);
  });
});
