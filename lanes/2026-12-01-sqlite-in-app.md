# In-app SQLite Code profile

Owner: Codex Media Lab continuation. Status: DONE in this candidate.
Base: `e529507670cd9614d7a725aadf72d068d0c0481c`. Candidate branch: `feat/sqlite-in-app`.

Stack on SQL Code route #2059. Own the SQL profile, its worker and results,
the exact sql.js distribution, optional asset build plumbing, and focused
storage and execution proofs. Preserve the FreeDOS profile, the shared IDE
session controls, and other language routes.

The shipped worker passed execution, timeout, Stop, rollback, output limits,
invalid import, and source ownership controls. The 386 CLI booted the in-app
export in FreeDOS, updated the database, and returned it to the worker. The
reopened database reported integrity ok and light total 61. The rendered
browser probe is wired into the existing SQLite machine workflow and awaits
hosted qualification. Native WebView qualification also remains open.

The worker rejects embedded NUL characters before SQLite can execute a
partial worksheet. The 64 KiB limit counts UTF-8 bytes. The regression
tests exercise both limits through the shipped Wasm worker.
