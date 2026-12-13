# Notes for Claude

- Owner: Ahmed. He barely knows web development: keep code plain, small files with one job each, comments that say why.
- Commit straight to `main`, no pull requests (his call). CI (`.github/workflows/check-and-publish.yml`) blocks a broken deploy.
- Content lives in `content/*.yaml`; `npm run content` checks it. Reader-facing text must have no chess notation: he can't read it.
- Browser tests run headless only (never drive his browser). Screenshots must be made in the CI image: `scripts/docker-e2e.sh looks --update-snapshots` (start `dockerd` first in a cloud container).
- The site is published by CI to the `gh-pages` branch; GitHub Pages serves it at https://ub3rmunch.github.io/pawnbreak/.
