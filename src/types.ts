// The shape of content.json, which scripts/build-content.ts writes from the YAML in content/.
// Field names here are the app's; the YAML uses snake_case (wait_if -> waitIf).

/** How sure we are about a plan. Shown only in debug mode. */
export type Evidence = 'tested' | 'thin' | 'untested' | 'gap';

/** A square name such as "e4". Only content files use these; the reader never sees them. */
export type Square = string;
export type Arrow = [from: Square, to: Square];
/** target = red ring (aim here); hold = dashed white box (keep this square). */
export type Mark = [Square, 'target' | 'hold'];

/** A position drawn on the board, with the plan's arrows and marks. */
export interface BoardPicture {
  fen: string;
  /** true = drawn from Black's side (the user plays Black). */
  flip: boolean;
  arrows: Arrow[];
  marks: Mark[];
}

export interface HowStep extends BoardPicture {
  text: string;
}

export interface Plan {
  id: string;
  verdict: string;
  why: string;
  waitIf: string | null;
  evidence: Evidence;
  evidenceNote: string;
  board?: BoardPicture;
  how?: HowStep[];
}

export interface ShapeSide {
  id: string;
  label: string;
  context: string;
  plans: string[];
  was?: string[]; // old ids of this side, so History saved before a rename still opens
}

export interface Shape {
  id: string;
  label: string;
  /** Pawns in the picture, from White's view: "mine" are at the bottom. */
  mine: Square[];
  theirs: Square[];
  spot: string;
  sides: ShapeSide[];
}

/** A small picture of pawns only (White's view, yours at the bottom); `marks` get a red ring. */
export interface PawnPicture {
  mine: Square[];
  theirs: Square[];
  marks: Square[];
}

export interface Question {
  id: string;
  text: string;
  answers: string[];
  default: string;
  /** One picture per answer, shown on the answer's button. */
  pictures: Record<string, PawnPicture>;
}

/** Which plan the answers bring up: it shows when every answer in `when` is picked. */
export interface QuestionPlan {
  plan: string;
  when: Record<string, string>;
}

export interface EndgameType {
  id: string;
  label: string;
  plans: string[];
}

/** N = knight, B = bishop, R = rook, Q = queen, K = king, P = pawn. */
export type PieceLetter = 'N' | 'B' | 'R' | 'Q' | 'K' | 'P';

export interface EndgameGroupOption {
  type: string;
  label: string;
  icons: PieceLetter[];
  squareColours?: ('light' | 'dark')[];
}

/** An endgame group tile. Either opens one endgame type, or asks a question first. */
export interface EndgameGroup {
  id: string;
  label: string;
  icons: PieceLetter[];
  type?: string;
  ask?: string;
  options?: EndgameGroupOption[];
}

export interface Storyboard {
  id: string;
  phase: string;
  title: string;
  situation: string;
  shapeSide?: string;
  answers?: Record<string, string>;
  endgame?: string;
  passedPawns?: Passer;
  seenBefore?: string;
}

/** The answer on the endgame screen's "Pawns" row. */
export type Passer = 'None' | 'Mine' | 'Theirs' | 'Both' | 'NoPawns';

/** One question of "Before you move". */
export interface CheckStep {
  id: string;
  ask: string;
  /** How to check, a few short lines. */
  look: string[];
  /** What to do when the answer is yes. */
  yes: string;
}

export interface Checklist {
  title: string;
  lead: string;
  steps: CheckStep[];
  /** The last screen when every answer was no. */
  end: { title: string; text: string };
  /** The last screen when any answer was yes. */
  found: { title: string; text: string };
}

export interface Content {
  plans: Record<string, Plan>;
  shapes: Shape[];
  questions: Question[];
  questionPlans: QuestionPlan[];
  fallbackPlan: string;
  endgames: EndgameType[];
  material: { points: number; upPlan: string; downPlan: string };
  groups: EndgameGroup[];
  noPawnGroups: EndgameGroup[];
  /** The Opening: a fixed list of ideas, no questions. */
  opening: { context: string; plans: string[] };
  checklist: Checklist;
  storyboards: Storyboard[];
  settings: { countLine: string; shrinkAfter: number };
}
