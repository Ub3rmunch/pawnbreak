# Pawnbreak

Pawnbreak finds a plan for a quiet chess position in a few taps: pick the phase, pick the pawn shape
(or describe the pawns, or say what's left in the endgame), and see plans drawn as arrows on a board.
The Opening goes straight to six ideas for any opening. "Before you move" is a four-question check
that ends on "you need a plan".

**Live site:** https://ub3rmunch.github.io/pawnbreak/ (install it from the browser's address bar to get its own window; it works offline).

For study, casual, daily and bot games. Rated live games on chess.com and lichess don't allow outside help.

## How it fits together

```
content/          THE PRODUCT: plans, shapes, questions, endgames. Edit these, not the code.
  plans/          one file per plan (verdict, why, wait if, board, steps)
  opening.yaml    the Opening's ideas, in order (no questions)
  checklist.yaml  "Before you move": the yes/no questions, what to do on a yes, the last screen
  shapes.yaml     the 6 pawn shapes, their sides, and which plans each side shows
  questions.yaml  "Describe the pawns": the 5 questions, a picture per answer, which plans the answers bring up
  endgames.yaml   endgame types, their plans, the material rule, the endgame groups
  storyboards.yaml  the 9 test positions from your games (debug mode and browser tests use them)
  settings.yaml   small settings (the "count the pawns" line, when a card shrinks)
scripts/
  build-content.ts  checks content/ and writes src/generated/content.json
  read-content.ts   reads every content file (add a new content file here)
  check-content.ts  the checks themselves (every rule is listed there)
  make-pieces.ts    draws the piece set into src/board/pieces/ (change pieces here, then run it)
  check-size.ts     fails the build if the first load passes 150 KB
src/
  main.ts         starts the app: draws the screen, sends clicks and keys on
  actions.ts      everything a tap can do
  keys.ts         keyboard shortcuts
  state.ts        what is on screen now; each screen is an entry in the browser's history, so Back works
  store.ts        what the browser remembers (History, seen counts, debug switch)
  logic/          pure rules, no screen code: rank.ts (which plans, in what order), endgame.ts (pieces -> endgame type)
  board/          the one board every picture uses, and the piece drawings
  text/rich.ts    plan text: piece words become piece pictures, board words ("c-file") light up on hover
  screens/        one file per screen: home, middlegame, questions, endgame, plans, history, checklist
  style/          colours, fonts and layout (colour names at the top of base.css)
  sw-template.js  the offline copy (service worker)
public/           logo, icons, fonts, install manifest
tests/
  unit/           content check, logic, phase 4 cases (Vitest)
  e2e/            browser tests: storyboards, keys, navigation, accessibility, looks, layout, offline (Playwright)
  fixtures/       phase 4 positions, to compare against
```

## How to add a plan

1. Copy a plan file in `content/plans/`, for example `carl-min-1.yaml`, and name it after the new plan's id: `my-plan.yaml`.
2. Edit it. The fields:

   | Field | What it is |
   | --- | --- |
   | `id` | Same as the file name, without `.yaml` |
   | `verdict` | The plan in one line. Plain words, no move notation |
   | `why` | Why it works, one or two sentences |
   | `wait_if` | Optional. When not to do it yet; the app shows "Wait if ..." |
   | `evidence` | `tested`, `thin`, `untested` or `gap` (shown only in debug mode) |
   | `evidence_note` | Optional. One line on the evidence (debug mode) |
   | `you_play` | `white` or `black`: the board is drawn from this side |
   | `board` | Required. `fen` (the position), `arrows` (`[[from, to], ...]`), `marks` (`[[square, target]]` = red ring, `[[square, hold]]` = dashed box) |
   | `how` | Optional. Steps, each with `text`, `fen`, `arrows`, `marks` |

   Square names (`e4`) belong only in `fen`, `arrows` and `marks`. The reader can't read notation, so the
   check fails if `verdict`, `why`, `wait_if` or a step's `text` contains any. Write piece words
   ("your knight", "their rook") and board words ("the c-file", "their d-pawn") plainly: the app draws
   the pieces and lights up the squares by itself.
3. Say where the plan shows. Add its id to one of:
   - a shape side's `plans` list in `shapes.yaml` (best first, 1 to 3 plans);
   - an endgame type's `plans` list in `endgames.yaml`;
   - the `plans` list in `questions.yaml`, with the answers that bring it up;
   - the `plans` list in `opening.yaml`.
4. Run `npm run content`. It lists every problem it finds, with the file and field. Fix them until it says `Content OK`.
5. Run `npm run dev` and look at it in the browser.
6. Commit and push to `main`. The site updates in about 3 minutes if every test passes.

To change a shape, a question or an endgame type, edit its YAML file the same way and run `npm run content`.

## Run it on your computer

Needs Node.js 22.18 or newer.

```sh
npm install
npm run dev        # opens a local copy that reloads as you edit
npm run build      # content check + type check + build into dist/ + size budget
npm test           # unit tests
npm run e2e        # browser tests (needs: npx playwright install chromium)
```

## Tests

Every push to `main` runs all tests on GitHub's servers (`.github/workflows/check-and-publish.yml`),
in a headless browser inside the official Playwright image. Nothing uses your own browser.
If anything fails, the site keeps its last good version, and the failed run's report is attached to the run on GitHub (Actions tab).

| Test | Where | Catches |
| --- | --- | --- |
| Content check | `scripts/check-content.ts` | Broken positions, arrows off the board or not the plan side's, missing or unused plan ids, notation in text. Dead ends: a plan with no board, a `gap` plan, or any of the 108 answer sets with no plan of its own |
| Logic | `tests/unit/logic.test.ts` | Plans for all 108 answer sets match their answers, best evidence first; endgame type for all 2,916 piece counts, against the prototype's rules |
| Phase 4 cases | `tests/unit/phase4.test.ts` | A shape side no longer leads with its phase 4b plan; 129 real endgame positions reach the wrong endgame type |
| 9 storyboards | `tests/e2e/storyboards.spec.ts` | A storyboard no longer reaches its plans in the prototype's number of clicks |
| Keyboard | `tests/e2e/keys.spec.ts` | A key path stops working |
| Navigation | `tests/e2e/navigation.spec.ts` | The browser's Back and Forward stop moving between screens |
| Accessibility | `tests/e2e/accessibility.spec.ts` | Missing labels, contrast under WCAG AA |
| Looks | `tests/e2e/looks.spec.ts` | A screen drifts from its approved picture (about 25 screens, desktop and phone) |
| Layout | `tests/e2e/layout.spec.ts` | Sideways scroll, plan board off screen |
| Offline | `tests/e2e/offline.spec.ts` | The app fails to open with the network off |

### After a deliberate design change

The looks test compares each screen with a stored picture in `tests/e2e/__screenshots__/`. When you change
the design on purpose, make new pictures in the same browser CI uses (needs Docker), check them, and commit them:

```sh
scripts/docker-e2e.sh looks --update-snapshots
```

## Credits

Pieces: the Pawnbreak set (drawn for this app). Fonts: Archivo and Atkinson Hyperlegible, SIL Open Font
License 1.1 (`public/fonts/`), cut down by `scripts/subset-fonts.sh`. chess.js (BSD-2) checks the positions.
