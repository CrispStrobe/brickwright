# Reconcile wired 386DX with the current Controller

- Owner: Codex.
- Worktree: isolated app source reconciliation.
- Base: Brickwright main 011d926798 and combined source candidate 0754eb6609.
- Status: DONE on integrate/wired-386dx-lessons.
- Scope: reconcile the Controller hooks and wired serial ownership on the existing integrate/wired-386dx-lessons candidate. Add headless route and stale-session tests. Excludes supplier pin adoption, Circuit UI and Board source changes, native integration gates, and packaged acceptance.

Both GUI copies preserve current Controller behavior while opening the memory, COM1 and timer IRQ lessons. The COM1 widget attaches to the accepted project and revokes stale launches, Circuit providers and terminal callbacks on a handoff. Missing optional supplier modules leave Circuit usable. The candidate reuses the Machines media fixture repairs from PR #2759 and retains the current app supplier pins.

460 app tests passed headlessly. Removing the launch/provider guards failed eight targeted regression tests. On Board c50e6bf24e and Circuit UI 9094ace1, 24 Board and 3 Circuit UI tests passed, and the three documents executed after a Circuit round trip. Memory wrote POST 0x5A, COM1 echoed a UTF-8 line, and timer IRQ wrote POST 0x86 after one interrupt. This verifies the candidate supplier APIs, with packaged validation deferred to exact supplier adoption.
