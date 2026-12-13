# Validate executable ELF entry mappings

- Owner: Codex native application integration continuation.
- Branch: `feat/native-app-contracts`; continuation of PR #2759.
- Base: `bb0126759a3c3501aaadcd937598ac1f1b1b2c9c`.
- Status: DONE — implemented and locally qualified; the continuing PR still
  requires its current-head hosted gates.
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

## Result

Executable-class ELF files now require their entry address to lie in the
file-backed extent of a PT_LOAD segment with PF_X. Virtual addresses and memory
extents use BigInt; address-space overflow is refused. ARM32's Thumb-state bit
is removed for address comparison. Zero-address mappings remain valid. The
check follows the complete header scan so PT_INTERP and DF_1_PIE classification
works independently of segment order. ET_DYN shared libraries require no entry,
and ET_REL files remain objects. Receipt schemas and provider claims are unchanged.

All 35 focused artifact, receipt and public CLI tests passed with no skips. The
tests cover both ELF classes and byte orders, start/end boundaries, zero-filled
memory tails, addresses above Number precision, address-space limits, Thumb
entries, dynamic executable markers, Android shared libraries and bare objects.
The actual Node ELF is refused after clearing its executable load flags or
replacing its entry with an unmapped address; restoring the bytes restores its
classification. An additional real system executable ran with exit 0 before
mutation, and both mutations failed receipt creation and verification even
after recomputing the output and receipt hashes. Isolated mutations disabling
the entry check or admitting the zero-filled memory tail fail their regressions.
The combined native lowerer, package/provider, source/descriptor/artifact,
public CLI and lane qualification also passes all 173 tests with no skips,
including main's frame-update and computed-coordinate additions.
