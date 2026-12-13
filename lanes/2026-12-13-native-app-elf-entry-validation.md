# Validate executable ELF entry mappings

- Owner: Codex native application integration continuation.
- Branch: `feat/native-app-contracts`; continuation of PR #2759.
- Base: `bb0126759a3c3501aaadcd937598ac1f1b1b2c9c`.
- Status: CLAIMED.
- Scope: `overlay/scratch-gui/src/lib/bw-app/artifact.js` and its tracked
  `packages/` mirror, focused artifact/receipt contract tests and this claim.
  Refuse an ELF classified as an executable when its declared entry is outside
  every file-backed executable load segment, including a real program whose
  PT_LOAD execute flags were removed.
- Coordination: continue the existing native-app contract and filesystem
  verification lanes in PR #2759. Leave the supplier reconciliation work and
  the independently owned Arcade compiler/runtime lanes unchanged.
- Boundaries: preserve ELF32/ELF64, byte order, ET_REL object classification and
  Android ET_DYN shared libraries. Use exact virtual-address arithmetic and
  retain structurally valid zero-address mappings. This is a linked-file
  structure check, not proof of OS launchability or AOT language semantics.
  No supplier implementation, pins, receipt schema, or platform claim changes.
- Qualification: actual executable negative mutations for missing PF_X and an
  unmapped entry; correctly rehashed receipt rejection; ELF32/64 boundary,
  high-address and zero-address cases; unchanged shared-library/object cases;
  focused artifact, receipt and public CLI tests and current-head hosted gates.
