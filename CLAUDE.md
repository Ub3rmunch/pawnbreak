# Notes for Claude

- Owner: Ahmed. He barely knows web development: keep code plain, small files with one job each, comments that say why.
- Commit straight to `main`, no pull requests (his call). CI (`.github/workflows/check-and-publish.yml`) blocks a broken deploy.
- Content lives in `content/*.yaml`; `npm run content` checks it. Reader-facing text must have no chess notation: he can't read it.
- American spelling everywhere (center, color) in text the reader sees and in new code; ids already saved in History (question id `centre`, plan ids like `q-open-centre`) keep their old spelling so saved data still opens.
- Prefer plain words to file letters ("center pawns", "the open file", "the pawn beside your king"); keep a letter only where plain words would confuse. The big boards show coordinates.
- No dead ends (his rule): every plan needs a board and real advice, and every answer set must reach a plan of its own. The content check enforces it.
- "Before you move" (content/checklist.yaml) stays independent: it must not link into the plans or anywhere else (his call).
- Pieces are drawn by `scripts/make-pieces.ts`; both colors share one outline. Don't hand-edit src/board/pieces/*.svg.
- Iterate locally; push to GitHub only when he says "publish".
- Browser tests run headless only (never drive his browser). Screenshots must be made in the CI image: `scripts/docker-e2e.sh looks --update-snapshots` (start `dockerd` first in a cloud container).
- The site is published by CI to the `gh-pages` branch; GitHub Pages serves it at https://ub3rmunch.github.io/pawnbreak/.
