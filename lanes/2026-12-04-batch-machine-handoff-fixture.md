# Machine handoff and Code IDE fixture

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-batch-machine-handoff.NzKLd2
- Base: 85ae479a6
- Status: DONE in candidate
- Scope: Update the Machines lazy Code handoff test fixture for Code IDE initialization in integration batch PR #2250. Preserve the existing autosave, runtime handoff and machine assertions.

The original fixture reproduced the missing Code IDE binding error. The repaired
fixture verifies one binding on mount and keeps both handoff cases. All 142
focused Machines, MINIX, Controller and Code IDE checks passed with the tracked
GUI mirrors and pinned engine. The repair changes only the test fixture.
