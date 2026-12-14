# Complete the native application integration execution gates

- Owner: Codex native application continuation, 14 December 2026.
- Branch and integration: `feat/native-app-contracts`, PR #2759; isolated checkout.
- Base: main `bb350674a949b1c4112609398e3e3c92a1ca0549`; integrated candidate `23e3af1143847b8b57452c57f1f15c784a6ae7c6`.
- Status: CLAIMED.
- Scope: repair the reproduced CPC test telemetry/census discrepancy, execute the remaining opt-in Electron ROM and compiled-matrix suites where their verified prerequisites are available, and record only actual matching execution evidence. Complete physical seating of the five remaining CrispLib peripheral fixtures. The membrane keypad must use a real, explicitly identified ribbon/header carrier from its owning supplier before downstream adoption.
- Paths: `test/electron-cpc.test.mjs`, directly necessary opt-in execution harness repairs, `CI-POINTERS.md`, the five `crisplib-{74hc165,74hc595,seven-segment,tmp36,keypad-4x4}-bench.json` fixtures and tracked mirrors, focused fixture/carrier integration tests, exact supplier pin/lock/notices/provenance outputs after upstream qualification, native application roadmap/provider qualification notes, and this claim.
- Upstream boundary: coordinate the keypad carrier in `bw-circuit-ui` under its own remotely merged claim. Keep the bare membrane footprint absent; preserve `keypad_4x4` row/column terminals, correct connector geometry, persisted carrier identity and ordinary save/reopen behavior. Land and qualify the owner first; never patch a dependency inside Brickwright.
- Qualification: retain all CPC behavior assertions and use framed test diagnostics with zero raw stdout; verify its actual seven-test census. Run missing execution suites with their real, checksum-verified prerequisites and zero skips before citing them. Seat and reopen all five fixtures through the real Circuit model, preserve their electrical connectivity, and keep negative controls for omitted/invalid carriers. Require the selected integration gates on the final candidate and the native Linux build/relocate/execute suite before merging #2759.
- Boundaries: no gate removal, fabricated execution pointer, relaxed seating assertion, unsupported platform claim, or unrelated native lowering extension.

## Additional reproduced integration fixture

The current unit shard 2 run (`49229106907`, job `151448815876`) also exposes the obsolete direct-call spelling assertion in `test/robot-editor-menu.test.mjs`. The production Robot Lab cleanup intentionally guards menu disposal through its aggregate cleanup helper and optional callback. This lane includes aligning that fixture with the actual guarded lifecycle while preserving all menu-refresh assertions and the existing behavior tests in `test/robot-lab-connection-pane.test.mjs`; it does not change Robot Lab production behavior.

## ASM gallery startup qualification

The completed CrispBASIC run `49229107001`, production job `151455596670`, also reports a missing ASM control in the 6502 gallery journey while the app reports `Blocks loaded.`. This lane includes diagnosing and repairing the startup/device-settlement preconditions in `scripts/verify-asm-profile-gallery.mjs`, using the existing shared Code-tab helpers where appropriate, and adding focused regression coverage. Qualify against the assembled application and retain both native gallery execution assertions, compiler request checks and error capture. Do not waive execution, add arbitrary delays or change production behavior merely to make the probe green.
