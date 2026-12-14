# Repair native app integration qualification

- Owner: Codex native application continuation.
- Branch and integration: `feat/native-app-contracts`, PR #2759; isolated checkout.
- Base: main at `fe4fe9022`; integration head `bf6d181f7f2af8e7af230a7038f8676ea2e0a24b`.
- Status: CLAIMED.
- Scope: continue the existing integration after its scoped CI repairs. Reconcile browser qualification with the shipped BASIC/Electron and wired-example routes, repair directly related gallery and Controller test harnesses, and audit the historical pin gate against the actual immutable supplier and manifest history. Update only demonstrated stale expectations while preserving current pin identity, sealed historical bodies and negative controls. Fold current qualified Arcade main changes into the existing provider and rerun its package checks.
- Paths: affected `scripts/verify-code-*.mjs` and their focused tests; Code gallery and S040 Controller test harnesses; `scripts/lib/pin-move-chain.mjs`, `test/pin-move-chain*.test.mjs` and directly referenced historical gate records only after origin verification; native application qualification notes and this claim. Supplier source, probe semantic extensions, device wiring and unrelated product changes remain with their owners.
- Qualification: reproduce each corrected failure, test the real current route and preserve meaningful refusal/mutation checks. Retain the Linux generated-binary/package evidence. Require selected current-head integration CI before merging PR #2759; report unavailable evidence and remaining failures without waiving gates.

The reproduced gate failures also bound these dependent repairs: finite literal
filename alternatives in `test/rom-paths-exist.test.mjs`; the exact measured
`three` dependency of `test/bw-sim-measurements.test.mjs` in
`scripts/lib/gui-scope-allowed.json`; current supplier constants in
`.github/workflows/i80386-freedos-circuits-direct-actual.yml` and its source test;
and canonical Controller/bw8051 provenance regeneration. Preserve the FreeDOS
admission checks and immutable historical receipts. The pinned bw8051 payload
tree is unchanged; regenerate through the owning scripts, including archives
and tracked mirrors, without changing guest code.

The remaining reproduced integration fixtures are also scoped here:
`camera-native-sharing`, `circuit-rendering-regressions`,
`robot-lab-addon-shards`, `relay-room-machines`, `steamboat-catalog`, and the
CrispLib target-reseating harness. Preserve their behavior and hardware
connectivity assertions. Classify ST7735R honestly in the owned part-profile
registry and regenerate its documentation; do not claim an unsupported
ILI9341 emitter. Annotate only the four reviewed ambient-tool calls in native
package qualification and example-matrix provenance using the existing audit
mechanism. The global audit ceiling stays unchanged. Physical fixture seating
and the supplier's missing keypad footprint remain separate implementation
work, with their tests kept failing until the assets are corrected.

The supplementary live wired replay exposed another concrete split-module
failure: `resolveCodeTarget` is used without an import in the owned
`pseudocode-importer-actions.jsx` module. This claim also covers restoring that
binding and its tracked mirror, adding an actual-route regression that fails
when it is removed, and repeating the wired source/browser checks. Keep the
source assertions and target semantics unchanged.

Independent review also classified the four EVENT-AS-STATE findings in the
AVR SPI/sensor, micro:bit V2, STM32 and Z80 CrispLib gallery probes. This scope
includes seven local audit annotations: persistent serial receipts belong to
the newly loaded runner; display waits precede complete framebuffer/pixel or
rendered-text assertions. Preserve every executable statement and timeout,
all board-state checks, and the unchanged detector and baseline. Verify the
audit fixtures and the existing serial-session ownership tests.

The complete audit population leaves five additional scoped sites. Tighten
only the CP/M Stop/input test's fetch fixture to exact expected URLs, and the
split importer prefetch test to the complete `componentDidMount` body. Prove
that wrong origins/directories and a neighboring method cannot satisfy those
fixtures. Explain the two deliberate ELF interpreter-to-SONAME inventory
lookups in the native package verifier and the Robot Gallery's intentional
first-batch array comparison with local annotations; preserve all production
verification and batch assertions. The detector and every ceiling stay fixed.
