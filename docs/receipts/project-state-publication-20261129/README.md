# Commit accepted sidecars before publishing a loaded project

This correction closes a deterministic project-replacement overwrite and prevents an incomplete replacement from becoming a successful autosave. It was developed against Brickwright `af27aee947ff7fd292c03e5e7d5dcd7ed951b30e`, tree `d0e703b76ec500d7a16549fe934473f3d24aceaf`. The frozen local correction passes **98/98** selected tests, with zero failures, skips or cancellations. Fresh hosted qualification must name the published source and effective merge tree; this local result does not replace the failed main run below.

## Evidence and cause

The [main production run](https://github.com/CrispStrobe/brickwright/actions/runs/46234207899/job/141257512027) passed 14 of 15 scenarios. The failing Scout Stop scenario timed out waiting for the loaded board, before the CAD dropdown or BASIC run. Its screenshot shows the Scout project title with the retired battery/resistor/LED starter Circuit. Artifact `15299453395` contains the evidence; the downloaded ZIP has 2,287,957 bytes and SHA-256 `da6a5b38404f8d10faa34bd487ccefbc2aba5dfd2fd126440a1c11aedb9e22b5`.

The historical screenshot and timeout do not identify the writer. A separate deterministic reproduction establishes this product interleaving:

1. The shared loader applies the accepted Scout sidecar, then awaits `vm.loadProject`.
2. The existing host hide and collection ownership guards correctly protect that accepted storage.
3. The pinned Designer's previously scheduled 800 ms autosave callback writes the retired real Circuit directly to storage.
4. The loader's notification causes the host to read and adopt that retired record under the new project generation.

The tests execute the actual [supplier effect at `659431ce46a7b6d4ae472182b069ec301aee0df3`](https://github.com/CrispStrobe/bw-circuit-ui/blob/659431ce46a7b6d4ae472182b069ec301aee0df3/src/components/CircuitDesigner.jsx), its real Circuit and serializer, and the actual loader/host consumers. Only scheduling and the VM boundary are controlled. The full supplier source matches the fetched pin and has SHA-256 `f5b29c4590ee5ef26b3261afc5e8740433d7d901da2304233edd2e0f0d0c431a`; the extracted effect hashes to `8d12b1d8749e40fb89ab8afb24194d18c645fddd6c6cf0536784eed3fc4b6946`.

## Resulting behavior

The initial apply retains a frozen copy of the effective accepted persistent snapshot. For CAD quota fallback this is the smaller storage snapshot; the exact CAD text remains live. After the VM and synchronous Pico, artwork and LMS restoration succeed, the loader recommits that accepted snapshot immediately before its loaded notification, with no intervening `await`.

This dedicated commit retains the original load rollback preimage and does not repeat apply, advance ownership generations, or clear live CAD/Logikus state again. A VM rejection still restores the original auxiliary state and ownership.

Once Scratch has accepted the new archive, any restoration or final-commit failure records a separate save refusal. The loader keeps the original restoration error, cause and code and marks `vmAccepted`; a storage commit error also reports whether its immediate storage rollback succeeded. No successful load notification is sent. Bundle attachment refuses before collection and outside its Scratch-only fallback, so a queued actual `saveNow` cannot persist a mixed project. Dirty work remains pending. Invalid, future, storage-refused and VM-rejected subsequent loads preserve the refusal; a successful final commit clears it.

The failure coverage includes storage becoming unreadable through either `key()` or the global `localStorage` getter, and exceptions in all four post-VM restore branches. A controlled artwork exception first reproduced a mixed queued save in an intermediate patch. The final guard closes that path, and recovery is tested through a subsequent complete load.

## Verification and remaining boundary

[qualification.json](./qualification.json) records the exact command, six executable/test file hashes, supplier and artifact identities, baseline traces and scope. [local-tests.log](./local-tests.log) is the unmodified final log. Source hashes were identical before and after the final run. The 98 tests comprise 28 ownership cases, 20 actual autosave cases and 50 related bundle, CAD, FPGA and refusal cases. The two modified library files have exact package mirrors.

The controls cover the real supplier timer before acceptance, during VM loading and after valid model adoption; legacy/no-Circuit replacement; VM rejection; CAD quota fallback; original rollback integrity; and both successful and failed immediate storage rollback. A negative control that bypasses only the final recommit reproduces the overwrite with the existing host guards enabled. Original host-guard negative assertions remain independent by explicitly disabling the additional recommit in those controls. Production deadlines and assertions are unchanged.

One broader supplier-lifetime boundary remains: a sidecar such as `{version: 1, parts: [null], wires: []}` can pass bundle shape validation but fail the live Circuit parser. The host correctly retains its retired generation, but a supplier timer firing **after** that notification can still serialize the old live model. The retained late controls demonstrate this limitation. This change repairs valid-load publication and its pre-notification failure paths; it does not add a general supplier ownership contract after parser refusal.
