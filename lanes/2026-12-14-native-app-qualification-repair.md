# Repair native app integration qualification

- Owner: Codex native application continuation.
- Branch and integration: `feat/native-app-contracts`, PR #2759; isolated checkout.
- Base: main at `fe4fe9022`; integration head `bf6d181f7f2af8e7af230a7038f8676ea2e0a24b`.
- Status: CLAIMED.
- Scope: continue the existing integration after its scoped CI repairs. Reconcile browser qualification with the shipped BASIC/Electron and wired-example routes, repair directly related gallery and Controller test harnesses, and audit the historical pin gate against the actual immutable supplier and manifest history. Update only demonstrated stale expectations while preserving current pin identity, sealed historical bodies and negative controls. Fold current qualified Arcade main changes into the existing provider and rerun its package checks.
- Paths: affected `scripts/verify-code-*.mjs` and their focused tests; Code gallery and S040 Controller test harnesses; `scripts/lib/pin-move-chain.mjs`, `test/pin-move-chain*.test.mjs` and directly referenced historical gate records only after origin verification; native application qualification notes and this claim. Supplier source, probe semantic extensions, device wiring and unrelated product changes remain with their owners.
- Qualification: reproduce each corrected failure, test the real current route and preserve meaningful refusal/mutation checks. Retain the Linux generated-binary/package evidence. Require selected current-head integration CI before merging PR #2759; report unavailable evidence and remaining failures without waiving gates.

## Historical pin and active provenance checks

- The pin gate's live CUI and SB3 constants now follow the installed pins.
  The consumed HDD producer, reader, controller, historical literals and
  source seals remain unchanged. Current source references still fail when
  they carry an old supplier pin.
- The C64 build record matches its shipped origin `32ef60548`; the CPC build
  record matches `79c5e0dce`, including Compact bank 2. The Starter service's
  identical CPC record was copied from that revision by `31e3139e`. Each
  admitted source field remains bound to its exact full manifest bytes.
  Mutation checks alter every admitted field and reject copied current
  inputs, changed records and a wrong supplier.
- The active FreeDOS Circuit workflow now uses current Board and CUI pins in
  its checkout, readback and admission positions. Its current-source test
  follows CUI. No workflow trigger, admission rule or frozen browser parent
  changed. The two focused source tests pass, including the three authority
  position mutations and rejection of altered historical parent bytes.
- The canonical bw8051 firmware sync used Board `c584734b`. The source tree
  and README Git objects equal the preceding `8318abe9` objects. All ten
  separately shipped images, circuits, notices and source records are
  byte-identical; the source archive retains all 71 entry names, modes and
  contents. Only its commit metadata and the derived manifest change.
  The sync check passes. This directory has no tracked package mirror.
- The complete pin-history and absence suites pass **73/73, zero skips**
  with all four full supplier histories present. The shipped retro ROM
  manifest/content check also passes. These checks do not claim new physical
  machine or browser execution.

## Audited dependent scope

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

## Continuation result — 14 December 2026

The continuation integrates main through `cd00aead83`, including the bounded
Arcade tile-overlap callbacks. The three Linux lowering/package/provider
suites pass **128/128 with zero skips**, executing the relocated ELF with an
empty PATH, full-frame/input/PCM observations and the desktop GIO launch.
The common source/descriptor/artifact/CLI contracts pass 46/46. The full source
suite passes 1,110/1,110; historical supplier checks pass 73/73 with all four
supplier histories. The production editor remains at 1,281 KiB gzip under the
unchanged 1,300 KiB ceiling.

Both split-module product defects are repaired in the overlay and tracked
mirror. The Electron render suite passes 19/19, and the wired catalog callback
suite passes 10/10 using real imports, source and benches. Removing either
restored binding reproduces its original ReferenceError. The supplementary
Chromium 158 offline BASIC replay completes; STM32 source/bench and both
ATmega328P/ESP8266 LED cases pass. The final 6502 C case reaches the correct
source, bench and Run action but its external compiler request fails with
ERR_EMPTY_RESPONSE; local LabWired assets are also incomplete. Full compiled
Electron and wired execution remain for the configured CI environment.

The repaired S040/gallery harness group passes 151/151. Of the remaining
fixture group, 33/34 pass: the independent physical seating test still rejects
the first unseated CrispLib asset. Its five affected fixtures and the supplier's
missing keypad footprint remain open. Seventy-five adjacent refusal/session
checks pass. The audit/CPM/importer/gallery/helper group passes 82/82, and the
final integration/claims/mirrors/audit group passes 45/45. The audit has only
its 21 accepted ambient-binding findings; no ceiling or detector was changed.

PR #2759 remains the integration target. Require fresh selected hosted checks
on the published candidate. Complete physical seating and the missing ROM
execution-evidence references before merge; retain these failures in CI.
