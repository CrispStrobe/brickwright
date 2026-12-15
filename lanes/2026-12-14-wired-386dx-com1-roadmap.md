# Update the wired 386DX roadmap after COM1 supplier qualification

- Owner: Codex.
- Worktree: isolated sparse checkout.
- Status: Done.
- Scope: record the qualified COM1 supplier and staged app milestones in PLAN.md, ROADMAP.md and docs/TARGET-EMULATOR-PERFORMANCE.md, and preserve the remaining PIC, PIT, ISA and DOS work. No implementation or CI changes.
- Evidence: the roadmap records the merged supplier gates and distinguishes their proven UART behavior from the Brickwright app release. [Hosted browser acceptance](https://github.com/CrispStrobe/brickwright/actions/runs/49236786253) passed on the exact combined app candidate. The remaining PIC, PIT, ISA, DOS and accelerated execution criteria stay open.
