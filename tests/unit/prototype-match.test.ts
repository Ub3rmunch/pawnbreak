// The content moved from the prototype's data.json into content/*.yaml. This checks nothing
// was lost on the way: every plan, shape, question and endgame matches, apart from the
// deliberate edits listed below.
import { describe, expect, it } from 'vitest';
import old from '../fixtures/prototype-data.json';
import { content } from './load-content.ts';

// Text edited on purpose during the move: square names the reader can't read.
const EDITED = new Set(['iqp-own-1 why', 'carl-maj-1 verdict', 'eg-nvb-1 how']);

describe('content matches the approved prototype', () => {
  it('has the same 38 plans', () => {
    expect(Object.keys(content.plans).sort()).toEqual(Object.keys(old.plans).sort());
  });

  for (const [id, p] of Object.entries(old.plans) as [string, any][]) {
    it(`plan ${id}`, () => {
      const now = content.plans[id];
      if (!EDITED.has(`${id} verdict`)) expect(now.verdict).toBe(p.verdict);
      if (!EDITED.has(`${id} why`)) expect(now.why).toBe(p.why);
      expect(now.waitIf).toBe(p.not_yet);
      expect(now.evidence).toBe(p.ev);
      expect(now.evidenceNote).toBe(p.ev_text);
      expect(now.board).toEqual(p.board);
      const steps = (s: any[] | undefined) => s?.map(({ text, ...board }) => (EDITED.has(`${id} how`) ? board : { text, ...board }));
      expect(steps(now.how)).toEqual(steps(p.how));
    });
  }

  it('has the same shapes, sides and plan order', () => {
    expect(content.shapes.map((s) => ({ ...s, sides: s.sides.map(({ context, ...sd }) => ({ ...sd, ctx: context })) })))
      .toEqual(old.shapes);
  });

  it('has the same questions', () => {
    expect(content.questions.map(({ answers, ...q }) => ({ ...q, opts: answers }))).toEqual(old.questions);
  });

  it('has the same endgame types and plans', () => {
    expect(content.endgames.map((e) => [e.id, e.label, e.plans])).toEqual(old.endgames.map((e: any) => [e.id, e.label, e.plans]));
  });

  it('has the same 9 storyboards', () => {
    expect(content.storyboards.map((s) => s.id)).toEqual(old.storyboards.map((s: any) => s.id));
  });
});
