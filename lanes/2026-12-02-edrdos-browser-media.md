# Launch the verified EDR-DOS floppy from Machines on the web

- Owner: Codex root
- Worktree: /tmp/bw-edrdos-web-app.MkEBr7
- Base: 7ac651e76e581af9f02fa2e01bfa9569a43d4c0f
- Status: DONE, candidate awaiting hosted qualification
- Scope: EDR-DOS catalog entries and hosted floppy ZIP loading in library-media.js, focused media tests, and Media Lab roadmap.
- Verification: 17 focused download/launch tests passed. The pinned Media Lab host returned the exact publisher ZIP with browser CORS. The production loader fetched it with no local override and dispatched the verified disk and Controller display for both machine profiles. The exact Board pin booted XT and named AT, verified VER and DIR, wrote data, and read it after a fresh boot. Media Lab packaging is in #119.
