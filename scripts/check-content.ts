// Checks the YAML content and turns it into the app's Content object.
// Pure function: build-content.ts reads the files, the unit tests feed it broken inputs.
import { Chess, validateFen } from 'chess.js';
import type {
  Arrow, BoardPicture, Checklist, Content, EndgameGroup, EndgameGroupOption, Evidence, HowStep, Mark, Passer,
  PawnPicture, PieceLetter, Plan, Question, Shape, Storyboard,
} from '../src/types.ts';

/** The YAML files, already parsed. `plans` maps each file name to its parsed plan. */
export interface RawContent {
  shapes: unknown;
  opening: unknown;
  checklist: unknown;
  questions: unknown;
  endgames: unknown;
  storyboards: unknown;
  settings: unknown;
  plans: Record<string, unknown>;
}

export interface CheckResult {
  content: Content;
  errors: string[];
}

const EVIDENCE: Evidence[] = ['tested', 'thin', 'untested', 'gap'];
const PASSERS: Passer[] = ['None', 'Mine', 'Theirs', 'Both', 'NoPawns'];
const ICONS: PieceLetter[] = ['N', 'B', 'R', 'Q', 'K', 'P'];
const SQUARE = /^[a-h][1-8]$/;

/** Move notation the reader can't read: e4, Nf3, Bxe5, exd5, O-O, e4-e5, "12." */
const NOTATION = [
  /\b[KQRBN]x?[a-h]?[1-8]?x?[a-h][1-8]\b/,
  /\b[a-h]x[a-h][1-8]\b/,
  /\b[a-h][1-8]\b/,
  /\bO-O(-O)?\b/,
  /\b\d+\.\s*[a-hKQRBNO]/,
];

export function hasNotation(text: string): boolean {
  return NOTATION.some((pattern) => pattern.test(text));
}

type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => typeof x === 'object' && x !== null && !Array.isArray(x);

export function checkContent(raw: RawContent): CheckResult {
  const errors: string[] = [];
  const fail = (where: string, msg: string) => errors.push(`${where}: ${msg}`);

  // Small readers that record an error and return a safe value, so one bad field
  // doesn't hide the others.
  function fields(where: string, x: unknown, required: string[], optional: string[] = []): Obj {
    if (!isObj(x)) { fail(where, 'expected a set of fields'); return {}; }
    for (const k of required) if (!(k in x)) fail(where, `missing "${k}"`);
    for (const k of Object.keys(x)) if (!required.includes(k) && !optional.includes(k)) fail(where, `unknown field "${k}"`);
    return x;
  }
  function str(where: string, x: unknown): string {
    if (typeof x !== 'string' || !x.trim()) { fail(where, 'expected text'); return ''; }
    return x.trim();
  }
  function list(where: string, x: unknown): unknown[] {
    if (!Array.isArray(x)) { fail(where, 'expected a list'); return []; }
    return x;
  }
  function strList(where: string, x: unknown): string[] {
    return list(where, x).map((v, i) => str(`${where}[${i}]`, v));
  }
  function readerText(where: string, x: unknown): string {
    const s = str(where, x);
    if (hasNotation(s)) fail(where, `has chess notation, which the reader can't read: "${s}"`);
    return s;
  }
  function squares(where: string, x: unknown): string[] {
    const s = typeof x === 'string' ? x.split(/\s+/).filter(Boolean) : strList(where, x);
    for (const sq of s) if (!SQUARE.test(sq)) fail(where, `"${sq}" is not a square`);
    return s;
  }
  function uniqueIds(where: string, items: { id: string }[]) {
    const seen = new Set<string>();
    for (const { id } of items) {
      if (seen.has(id)) fail(where, `id "${id}" is used twice`);
      seen.add(id);
    }
  }

  // ---- plans ----
  function picture(where: string, x: Obj, flip: boolean): BoardPicture {
    const fen = str(`${where}.fen`, x.fen);
    const fenCheck = validateFen(fen);
    if (!fenCheck.ok) fail(`${where}.fen`, `not a legal position: ${fenCheck.error}`);
    const arrows = list(`${where}.arrows`, x.arrows ?? []).map((a, i) => {
      const pair = squares(`${where}.arrows[${i}]`, a);
      if (pair.length !== 2) fail(`${where}.arrows[${i}]`, 'an arrow needs two squares: [from, to]');
      return [pair[0] ?? 'a1', pair[1] ?? 'a1'] as Arrow;
    });
    const marks = list(`${where}.marks`, x.marks ?? []).map((m, i) => {
      const [sq, kind] = Array.isArray(m) ? m : [];
      if (typeof sq !== 'string' || !SQUARE.test(sq)) fail(`${where}.marks[${i}]`, `"${sq}" is not a square`);
      if (kind !== 'target' && kind !== 'hold') fail(`${where}.marks[${i}]`, 'kind must be target or hold');
      return [sq, kind] as Mark;
    });
    // Every arrow belongs to the side the plan is for: it starts on one of its pieces,
    // ends on one (a move already made in this picture), or continues an earlier arrow.
    if (fenCheck.ok) {
      const chess = new Chess(fen, { skipValidation: true });
      const colour = flip ? 'b' : 'w';
      const ours = (sq: string) => SQUARE.test(sq) && chess.get(sq as Parameters<Chess['get']>[0])?.color === colour;
      arrows.forEach(([from, to], i) => {
        const chained = arrows.slice(0, i).some(([, earlierTo]) => earlierTo === from);
        if (!ours(from) && !ours(to) && !chained) {
          fail(`${where}.arrows`, `arrow ${i + 1} doesn't start or end on a ${flip ? 'black' : 'white'} piece`);
        }
      });
    }
    return { fen, flip, arrows, marks };
  }

  const plans: Record<string, Plan> = {};
  for (const [file, rawPlan] of Object.entries(raw.plans)) {
    const where = `plans/${file}`;
    const p = fields(where, rawPlan,
      ['id', 'verdict', 'why', 'evidence'],
      ['wait_if', 'evidence_note', 'you_play', 'board', 'how']);
    const id = str(`${where}.id`, p.id);
    if (`${id}.yaml` !== file) fail(where, `id "${id}" must match the file name`);
    if (plans[id]) fail(where, `plan id "${id}" is used twice`);
    const evidence = p.evidence as Evidence;
    if (!EVIDENCE.includes(evidence)) fail(`${where}.evidence`, `must be one of ${EVIDENCE.join(', ')}`);
    if (p.you_play !== undefined && p.you_play !== 'white' && p.you_play !== 'black') {
      fail(`${where}.you_play`, 'must be white or black');
    }
    if ((p.board || p.how) && !p.you_play) fail(where, 'a plan with a board needs you_play');
    const flip = p.you_play === 'black';
    const plan: Plan = {
      id,
      verdict: readerText(`${where}.verdict`, p.verdict),
      why: readerText(`${where}.why`, p.why),
      waitIf: p.wait_if === undefined ? null : readerText(`${where}.wait_if`, p.wait_if),
      evidence,
      evidenceNote: p.evidence_note === undefined ? '' : str(`${where}.evidence_note`, p.evidence_note),
    };
    if (p.board !== undefined) {
      plan.board = picture(`${where}.board`, fields(`${where}.board`, p.board, ['fen', 'arrows'], ['marks']), flip);
    }
    if (p.how !== undefined) {
      if (!p.board) fail(`${where}.how`, 'steps need a board too');
      plan.how = list(`${where}.how`, p.how).map((h, i): HowStep => {
        const w = `${where}.how[${i}]`;
        const step = fields(w, h, ['text', 'fen', 'arrows'], ['marks']);
        return { text: readerText(`${w}.text`, step.text), ...picture(w, step, flip) };
      });
    }
    plans[id] = plan;
  }
  const planExists = (where: string, id: string) => {
    if (!plans[id]) fail(where, `no plan "${id}" in content/plans/`);
  };
  const reached = new Set<string>();
  const planList = (where: string, x: unknown, max = 3): string[] => {
    const ids = strList(where, x);
    if (ids.length < 1 || ids.length > max) fail(where, `needs 1 to ${max} plans, has ${ids.length}`);
    ids.forEach((id) => { planExists(where, id); reached.add(id); });
    return ids;
  };

  // ---- shapes ----
  const shapes: Shape[] = list('shapes.yaml', raw.shapes).map((x, i) => {
    const where = `shapes.yaml[${i}]`;
    const s = fields(where, x, ['id', 'label', 'mine', 'theirs', 'spot', 'sides']);
    return {
      id: str(`${where}.id`, s.id),
      label: readerText(`${where}.label`, s.label),
      mine: squares(`${where}.mine`, s.mine),
      theirs: squares(`${where}.theirs`, s.theirs),
      spot: readerText(`${where}.spot`, s.spot),
      sides: list(`${where}.sides`, s.sides).map((y, j) => {
        const w = `${where}.sides[${j}]`;
        const sd = fields(w, y, ['id', 'label', 'context', 'plans'], ['was']);
        return {
          id: str(`${w}.id`, sd.id),
          label: typeof sd.label === 'string' ? sd.label : '',
          context: readerText(`${w}.context`, sd.context),
          plans: planList(`${w}.plans`, sd.plans),
          ...(sd.was === undefined ? {} : { was: list(`${w}.was`, sd.was).map((v, k) => str(`${w}.was[${k}]`, v)) }),
        };
      }),
    };
  });
  uniqueIds('shapes.yaml', shapes);
  uniqueIds('shapes.yaml sides', shapes.flatMap((s) => s.sides.flatMap((sd) => [sd, ...(sd.was ?? []).map((id) => ({ id }))])));
  if (shapes.length > 9) fail('shapes.yaml', 'at most 9 shapes: the keys 1 to 9 pick them');
  for (const s of shapes) {
    if (s.sides.length < 1 || s.sides.length > 2) fail(`shapes.yaml ${s.id}`, 'needs 1 or 2 sides');
    if (s.sides.length === 2 && s.sides.some((sd) => !sd.label)) fail(`shapes.yaml ${s.id}`, 'with 2 sides, each needs a label');
  }

  // ---- opening: a fixed list of ideas (up to 8, one per number key) ----
  const ofile = fields('opening.yaml', raw.opening, ['context', 'plans']);
  const opening = { context: readerText('opening.yaml context', ofile.context), plans: planList('opening.yaml plans', ofile.plans, 8) };

  // ---- checklist: "Before you move" ----
  const cfile = fields('checklist.yaml', raw.checklist, ['title', 'lead', 'steps', 'end', 'found']);
  const ending = (key: 'end' | 'found') => {
    const e = fields(`checklist.yaml ${key}`, cfile[key], ['title', 'text']);
    return { title: readerText(`checklist.yaml ${key}.title`, e.title), text: readerText(`checklist.yaml ${key}.text`, e.text) };
  };
  const checklist: Checklist = {
    title: readerText('checklist.yaml title', cfile.title),
    lead: readerText('checklist.yaml lead', cfile.lead),
    steps: list('checklist.yaml steps', cfile.steps).map((x, i) => {
      const where = `checklist.yaml steps[${i}]`;
      const st = fields(where, x, ['id', 'ask', 'look', 'yes']);
      return {
        id: str(`${where}.id`, st.id),
        ask: readerText(`${where}.ask`, st.ask),
        look: list(`${where}.look`, st.look).map((l, j) => readerText(`${where}.look[${j}]`, l)),
        yes: readerText(`${where}.yes`, st.yes),
      };
    }),
    end: ending('end'),
    found: ending('found'),
  };
  uniqueIds('checklist.yaml steps', checklist.steps);
  if (checklist.steps.length < 1 || checklist.steps.length > 9) fail('checklist.yaml steps', 'needs 1 to 9 steps');

  // ---- questions ----
  const qfile = fields('questions.yaml', raw.questions, ['questions', 'plans', 'fallback_plan']);
  const questions: Question[] = list('questions.yaml questions', qfile.questions).map((x, i) => {
    const where = `questions.yaml questions[${i}]`;
    const q = fields(where, x, ['id', 'text', 'answers', 'default', 'pictures']);
    const answers = strList(`${where}.answers`, q.answers);
    const def = str(`${where}.default`, q.default);
    if (!answers.includes(def)) fail(`${where}.default`, `"${def}" is not one of its answers`);
    const pics = isObj(q.pictures) ? q.pictures : {};
    const pictures: Record<string, PawnPicture> = {};
    for (const a of answers) {
      if (!(a in pics)) { fail(`${where}.pictures`, `no picture for "${a}"`); continue; }
      const w = `${where}.pictures.${a}`, p = fields(w, pics[a], ['mine', 'theirs'], ['marks']);
      pictures[a] = { mine: squares(`${w}.mine`, p.mine), theirs: squares(`${w}.theirs`, p.theirs), marks: squares(`${w}.marks`, p.marks ?? '') };
    }
    for (const k of Object.keys(pics)) if (!answers.includes(k)) fail(`${where}.pictures`, `"${k}" is not one of its answers`);
    return { id: str(`${where}.id`, q.id), text: readerText(`${where}.text`, q.text), answers, default: def, pictures };
  });
  uniqueIds('questions.yaml', questions);
  const questionPlans = list('questions.yaml plans', qfile.plans).map((x, i) => {
    const where = `questions.yaml plans[${i}]`;
    const qp = fields(where, x, ['plan', 'when']);
    const plan = str(`${where}.plan`, qp.plan);
    planExists(where, plan);
    reached.add(plan);
    const when: Record<string, string> = {};
    for (const [qid, ans] of Object.entries(isObj(qp.when) ? qp.when : {})) {
      const q = questions.find((y) => y.id === qid);
      if (!q) fail(`${where}.when`, `no question "${qid}"`);
      else if (!q.answers.includes(String(ans))) fail(`${where}.when`, `"${ans}" is not an answer to ${qid}`);
      when[qid] = String(ans);
    }
    if (!Object.keys(when).length) fail(`${where}.when`, 'needs at least one answer');
    return { plan, when };
  });
  const fallbackPlan = str('questions.yaml fallback_plan', qfile.fallback_plan);
  planExists('questions.yaml fallback_plan', fallbackPlan);
  reached.add(fallbackPlan);

  // ---- endgames ----
  const efile = fields('endgames.yaml', raw.endgames, ['types', 'material', 'groups', 'no_pawn_groups']);
  const endgames = list('endgames.yaml types', efile.types).map((x, i) => {
    const where = `endgames.yaml types[${i}]`;
    const e = fields(where, x, ['id', 'label', 'plans']);
    return { id: str(`${where}.id`, e.id), label: readerText(`${where}.label`, e.label), plans: planList(`${where}.plans`, e.plans) };
  });
  uniqueIds('endgames.yaml types', endgames);
  const typeExists = (where: string, id: string) => {
    if (!endgames.some((e) => e.id === id)) fail(where, `no endgame type "${id}"`);
  };
  // The endgame logic (src/logic/endgame.ts) picks these types by id.
  for (const id of ['rooks', 'rm', 'n-v-b', 'b-v-n', 'bb-same', 'bb-opp', 'pawns', 'queens', 'mate-q', 'mate-r', 'minors', 'np-other']) {
    typeExists('endgames.yaml types (needed by src/logic/endgame.ts)', id);
  }
  const m = fields('endgames.yaml material', efile.material, ['points', 'up_plan', 'down_plan']);
  const material = {
    points: typeof m.points === 'number' ? m.points : (fail('endgames.yaml material.points', 'expected a number'), 3),
    upPlan: str('endgames.yaml material.up_plan', m.up_plan),
    downPlan: str('endgames.yaml material.down_plan', m.down_plan),
  };
  for (const id of [material.upPlan, material.downPlan]) { planExists('endgames.yaml material', id); reached.add(id); }
  const icons = (where: string, x: unknown) => strList(where, x).map((k) => {
    if (!ICONS.includes(k as PieceLetter)) fail(where, `"${k}" is not one of ${ICONS.join(' ')}`);
    return k as PieceLetter;
  });
  const groupList = (file: string, x: unknown): EndgameGroup[] => list(file, x).map((y, i) => {
    const where = `${file}[${i}]`;
    const g = fields(where, y, ['id', 'label', 'icons'], ['type', 'ask', 'options']);
    const group: EndgameGroup = { id: str(`${where}.id`, g.id), label: readerText(`${where}.label`, g.label), icons: icons(`${where}.icons`, g.icons) };
    if ((g.type === undefined) === (g.ask === undefined)) fail(where, 'needs either "type" or "ask" with options');
    if (g.type !== undefined) { group.type = str(`${where}.type`, g.type); typeExists(`${where}.type`, group.type); }
    if (g.ask !== undefined) {
      group.ask = readerText(`${where}.ask`, g.ask);
      group.options = list(`${where}.options`, g.options).map((z, j) => {
        const w = `${where}.options[${j}]`;
        const o = fields(w, z, ['type', 'label', 'icons'], ['square_colours']);
        const type = str(`${w}.type`, o.type);
        typeExists(`${w}.type`, type);
        const opt: EndgameGroupOption = { type, label: readerText(`${w}.label`, o.label), icons: icons(`${w}.icons`, o.icons) };
        if (o.square_colours !== undefined) {
          opt.squareColours = strList(`${w}.square_colours`, o.square_colours).map((c) => {
            if (c !== 'light' && c !== 'dark') fail(`${w}.square_colours`, 'use light or dark');
            return c as 'light' | 'dark';
          });
        }
        return opt;
      });
      if (group.options.length < 2 || group.options.length > 9) fail(`${where}.options`, 'needs 2 to 9 options');
    }
    return group;
  });
  const groups = groupList('endgames.yaml groups', efile.groups);
  const noPawnGroups = groupList('endgames.yaml no_pawn_groups', efile.no_pawn_groups);
  uniqueIds('endgames.yaml groups', [...groups, ...noPawnGroups]);
  if (!groups.some((g) => g.id === 'bishops' && g.ask)) {
    fail('endgames.yaml groups', 'needs a "bishops" group with a question: the endgame screen asks it for bishop against bishop');
  }

  // ---- storyboards ----
  const storyboards: Storyboard[] = list('storyboards.yaml', raw.storyboards).map((x, i) => {
    const where = `storyboards.yaml[${i}]`;
    const s = fields(where, x, ['id', 'phase', 'title', 'situation'],
      ['shape_side', 'answers', 'endgame', 'passed_pawns', 'seen_before']);
    const sb: Storyboard = {
      id: str(`${where}.id`, s.id), phase: str(`${where}.phase`, s.phase),
      title: str(`${where}.title`, s.title), situation: str(`${where}.situation`, s.situation),
    };
    const paths = ['shape_side', 'answers', 'endgame'].filter((k) => k in s);
    if (paths.length !== 1) fail(where, 'needs exactly one of shape_side, answers, endgame');
    if (s.shape_side !== undefined) {
      sb.shapeSide = str(`${where}.shape_side`, s.shape_side);
      if (!shapes.some((sh) => sh.sides.some((sd) => sd.id === sb.shapeSide))) fail(where, `no shape side "${sb.shapeSide}"`);
    }
    if (s.answers !== undefined) {
      sb.answers = {};
      for (const q of questions) {
        const a = isObj(s.answers) ? String(s.answers[q.id] ?? '') : '';
        if (!q.answers.includes(a)) fail(`${where}.answers`, `"${a}" is not an answer to ${q.id}`);
        sb.answers[q.id] = a;
      }
    }
    if (s.endgame !== undefined) {
      sb.endgame = str(`${where}.endgame`, s.endgame);
      typeExists(`${where}.endgame`, sb.endgame);
      sb.passedPawns = (s.passed_pawns ?? 'None') as Passer;
      if (!PASSERS.includes(sb.passedPawns)) fail(`${where}.passed_pawns`, `must be one of ${PASSERS.join(', ')}`);
    }
    if (s.seen_before !== undefined) { sb.seenBefore = str(`${where}.seen_before`, s.seen_before); planExists(where, sb.seenBefore); }
    return sb;
  });
  uniqueIds('storyboards.yaml', storyboards);

  // ---- settings ----
  const st = fields('settings.yaml', raw.settings, ['count_line', 'shrink_after']);
  const settings = {
    countLine: readerText('settings.yaml count_line', st.count_line),
    shrinkAfter: typeof st.shrink_after === 'number' ? st.shrink_after : (fail('settings.yaml shrink_after', 'expected a number'), 4),
  };

  // Every plan must be reachable from the opening, a shape, an endgame, a question or the material rule.
  for (const id of Object.keys(plans)) {
    if (!reached.has(id)) fail(`plans/${id}.yaml`, 'nothing leads to this plan (opening, shape, endgame type or question)');
  }

  // No dead ends: every path the user can take must end on real advice with a picture.
  // Every plan is reachable (checked above), so each one needs a board and must not be a gap.
  for (const [id, plan] of Object.entries(plans)) {
    if (!plan.board) fail(`plans/${id}.yaml`, 'needs a board: every plan shows a picture');
    if (plan.evidence === 'gap') fail(`plans/${id}.yaml`, 'is marked gap: write the advice or remove the plan');
  }
  // Every possible set of answers on "Describe the pawns" must bring up a plan of its own,
  // not the fallback.
  for (const answers of everyAnswerSet(questions)) {
    const hit = questionPlans.some((qp) => Object.entries(qp.when).every(([q, a]) => answers[q] === a));
    if (!hit) fail('questions.yaml plans', `no plan for the answers ${JSON.stringify(answers)}`);
  }

  return {
    content: { plans, shapes, opening, checklist, questions, questionPlans, fallbackPlan, endgames, material, groups, noPawnGroups, storyboards, settings },
    errors,
  };
}

/** Every combination of answers to the questions (3 x 2 x 3 x 3 x 2 = 108 today). */
export function everyAnswerSet(questions: Question[]): Record<string, string>[] {
  return questions.reduce<Record<string, string>[]>(
    (sets, q) => sets.flatMap((set) => q.answers.map((a) => ({ ...set, [q.id]: a }))),
    [{}],
  );
}
