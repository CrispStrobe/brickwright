# CI on demand — 2026-12-04

Owner: Claude Code session (queue triage).

Change: pull requests run only the critical jobs by default; qualification jobs
run on `ci:full` or their own `ci:<area>` label, and `main` keeps running
everything (batched by the existing per-workflow concurrency). Policy, labels,
batching and folding rules: `docs/CI-ON-DEMAND.md`.

Paths: `.github/workflows/{cardiac-lab,cp1-qualification,cowgol-em,crispbasic,
debugger,cycle-core-qualification,arcade-controls,service-worker-browser,tauri,
robot-model-webkit-comparison,spike-linux-package}.yml`,
`test/workflow-concurrency-isolation.test.mjs`, `docs/CI-ON-DEMAND.md`, one
pointer line in `LANES.md`.

Qualification: every test that reads `.github/workflows` (96 files) shows the
same failures as main and no new ones; the CrispBASIC CAD-physics and
compiler-optimizer owners stay unconditional.

Status: OPEN
