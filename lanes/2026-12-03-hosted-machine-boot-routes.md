# Direct download boot, editor, and gameplay routes

- Owner: Codex Media Lab continuation
- Worktree: /tmp/bw-hosted-boot-media.t7wtWj
- Base: 1cafb45c4c197d39dbfdc09a018052afe2b46388
- Status: DONE
- Scope: Optional route qualification and its tests. Add a Floppy Bird browser proof and switch WDe, Sopwith, MikeOS and MikeOS BASIC to their direct download routes. Build on #2133.

All 74 focused tests passed for the workflow, pinned guest downloads and
Machines launch contracts. Floppy Bird has a dedicated browser verifier.
The remaining four routes use the browser-download modes of the original
verifiers and retain their standalone local-file invocation.
