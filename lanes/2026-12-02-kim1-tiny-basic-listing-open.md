# KIM-1 Tiny BASIC listing import

- Owner: Codex root
- Worktree: /tmp/bw-kim-load-controller.EAD5mB
- Base: bd3b2657dd888bd2e727a80cf76ed00945bff95d
- Status: DONE, candidate awaiting hosted qualification
- Scope: Tiny BASIC listing import in the KIM TTY and media library, the Controller terminal header and operation hook, the GUI KIM terminal owner and its mirror, localization, and focused KIM tests.
- Verification: 35 focused KIM tests passed, including startup completion, disposal, and stale Controller ownership. The production TTY round trip fetched the pinned image, saved a listing, reopened edited numbered source with mixed line endings in a fresh guest, and ran both the original and reopened programs. A malformed file and a cancelled input left the original running.
