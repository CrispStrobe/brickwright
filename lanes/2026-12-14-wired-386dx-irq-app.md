# Wire the 386DX timer interrupt lesson into Machines

- Owner: Codex.
- Base: tested wired COM1 app candidate bdbbca4 (PR #2781) and current main 835933d83a.
- Status: Claimed for an isolated source candidate.
- Scope: timer IRQ lesson capability and handoff, the 80386 Circuit-path Machines row, and passing the optional ROM factory to Circuit UI. Own only the wired 386DX hunks in the existing Code/Circuit host handlers and their focused checks. No dependency pins, lockfiles, native runtime, Arcade or Controller changes while #2759 coordinates landing.
