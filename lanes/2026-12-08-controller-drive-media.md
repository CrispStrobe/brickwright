# Controller drive media validation

- Owner: Codex
- Status: Done
- Base: 7226b19ac14726566a9bd555993031e19540040a
- Worktree: /tmp/bw-controller-media.JDXnDl/app
- Scope: CP/M saved drive intake, shared Controller disk export helper, focused tests and workbench roadmap receipt.

- Integration: latest Brickwright main at `7226b19ac`, PR #2574 at `b59a21e92` including PR #2561, and the previous Spectrum branch. The bw-board and Media Lab pins were reviewed without a supplier bump.
- Local proof: 16 regression assertions fail with the prior helpers and pass with this change. The CP/M VDP guest saves a program, reopens drive A, and runs the restored file.
- Combined headless suite: 168 passed, including the published xv6 filesystem save and reopen. Native IPC is exercised through command mocks.
