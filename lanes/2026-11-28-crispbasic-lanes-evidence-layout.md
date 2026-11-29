# Reconcile qualification evidence with the strict lane registry

Owner: CrispBASIC integration lane.

The completed board Build at `88993f6c5f09070ac4fbeb1e3b7b8ace9a7bd8ea`
found qualification evidence stored in the dated claim registry. Two repairs
were independently saved. The first, `1a4f3d454a7c0f7321439d1767911202eee32cec`,
made the reader distinguish claims from evidence directories. Its source,
four byte-preserving moves and local results remain in normal Git ancestry
and the unchanged [historical receipt](../docs/receipts/crispbasic-lanes-evidence-layout-20261128.json).

The final composition selects the stricter layout in
`d167d37e0282ce529ae8ecae58e860d22cbf745d`: all 43 evidence payloads are under
`docs/validation/`, and the original lane reader, validator and negative
tests are unchanged. The three alternative dated evidence names and the
alternative TAP destination are resolved to that revision's documented
destinations. No duplicate capture, changed historical measurement or new
source-pin exception is introduced.

The existing board-target claim records all 43 original paths, canonical
destinations and preserved Git blobs. This claim records the reconciliation
decision; it does not introduce a directory exemption. Every genuine dated
claim remains in the registry, including this decision record.

The composition also retains both independently reviewed documentation
trigger histories, all four measured GUI-scope declarations, both Arcade
provenance regression suites, and the canonical repository correction in
all five mandatory authoring drivers. Existing equality checks, scenario
bodies, time limits and producer acquisition are unchanged.

Historical local and hosted receipts keep their original source identities.
The successor head requires the complete selected Build and runtime checks
before landing; no predecessor browser execution is credited to it.
