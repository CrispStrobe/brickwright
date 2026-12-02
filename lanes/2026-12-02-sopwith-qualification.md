# Sopwith qualification media registry

- Status: DONE in this candidate
- Owner: Codex Media Lab landing audit.
- Base: 05552bdf6b4698afe5f0920bc241eba28d334dc6.
- Worktree: /tmp/bw-sopwith-qualification.DPiisv.
- Scope: Sopwith-only archive resolution in the independent machine-route media stager and its focused contract regression. Preserve the literal-only reader and the existing archive bytes.

The source failure reproduced before the change (8 passed, 1 failed with
`Nonliteral qualification input: MemberExpression`). All 10 focused checks
pass after reading the same desktop pin directly from the JSON registry.
The real Sopwith stager downloaded and verified both original archives:
FreeDOS 23,624,258 bytes and Sopwith 41,262 bytes (SHA-256 e8a147911e3f0a1e…).
No local browser was launched. Hosted source qualification is pending.
