// Which plans to show, best first, for each way into the plans screen. No screen code here.
import type { Content, Evidence } from '../types.ts';
import type { PlanSource } from '../state.ts';

export type Answers = Record<string, string>;

const EVIDENCE_ORDER: Record<Evidence, number> = { tested: 0, thin: 1, untested: 2, gap: 3 };
export const MAX_PLANS = 3;

/** The answers picked before the user changes anything. */
export function defaultAnswers(content: Content): Answers {
  return Object.fromEntries(content.questions.map((q) => [q.id, q.default]));
}

/**
 * Plans for the "Describe the pawns" answers: every plan whose answers all match,
 * best evidence first (list order in questions.yaml breaks ties), at most 3.
 */
export function plansForAnswers(answers: Answers, content: Content): string[] {
  const ids = content.questionPlans
    .filter((qp) => Object.entries(qp.when).every(([q, a]) => answers[q] === a))
    .map((qp) => qp.plan)
    .sort((a, b) => EVIDENCE_ORDER[content.plans[a].evidence] - EVIDENCE_ORDER[content.plans[b].evidence])
    .slice(0, MAX_PLANS);
  return ids.length ? ids : [content.fallbackPlan];
}

/** Finds a shape side by id, with its shape and its position (0 or 1) in the shape. */
export function findSide(sideId: string, content: Content) {
  for (const shape of content.shapes) {
    const index = shape.sides.findIndex((s) => s.id === sideId || s.was?.includes(sideId));
    if (index >= 0) return { shape, side: shape.sides[index], index };
  }
  throw new Error(`No shape side "${sideId}"`);
}

/** The plan ids to show, and the short line that says what the user picked. */
export function plansFor(source: PlanSource, content: Content): { ids: string[]; context: string } {
  if (source.kind === 'opening') return { ids: content.opening.plans, context: content.opening.context };
  if (source.kind === 'shape') {
    const { side } = findSide(source.side, content);
    return { ids: side.plans, context: side.context };
  }
  if (source.kind === 'questions') {
    return { ids: plansForAnswers(source.answers, content), context: 'Your description' };
  }
  const end = content.endgames.find((e) => e.id === source.end);
  if (!end) throw new Error(`No endgame type "${source.end}"`);
  const ids = [...new Set([...(source.first ?? []), ...end.plans])];
  const passer = ['None', 'NoPawns'].includes(source.passer) ? '' : `, passed pawn: ${source.passer.toLowerCase()}`;
  return { ids, context: (source.label || end.label) + passer };
}
