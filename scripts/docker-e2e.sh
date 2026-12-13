#!/bin/sh
# Runs the browser tests inside the same Playwright image GitHub Actions uses, so screenshots match CI.
# Usage: scripts/docker-e2e.sh [playwright args], e.g. scripts/docker-e2e.sh looks --update-snapshots
exec docker run --rm --ipc=host -e PROTOTYPE -e CI -v "$PWD":/work -w /work \
  mcr.microsoft.com/playwright:v1.66.0-noble npx playwright test "$@"
