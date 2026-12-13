# Keep Code examples scoped to the selected machine and route

- Owner: Codex
- Status: Done
- Base: 1d186f5fe757ee2fdfae246752215027dbdf2384
- Worktree: /Users/christianstrobele/code/local/bw-example-routing.GkvifC/app
- Scope: Code gallery target resolution, variant selection and dispatch in code-example-library.js, pseudocode-importer.jsx and pseudocode-importer-actions.jsx, focused tests and roadmap. Excludes example content, Circuit gallery, compiler routes and machine launch.

- Evidence: 127 checks passed on the VPS against main with pinned bw-board,
  including 12 packaged ACK programs compiled and run on CP/M. Twelve new
  regression cases cover target resolution, aliases, gallery variants and
  editor loading. All five new real editor dispatch checks fail with the
  previous loader and pass with this change. The two tracked mirrors match.
