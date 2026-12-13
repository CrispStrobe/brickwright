# Verify runnable native application files

- Owner: Codex native application integration continuation.
- Branch: `feat/native-app-contracts`; isolated continuation of PR #2759.
- Base: `8633f6d2c8aacb25e4c7e4ef5a5f3340bf5cd31d`.
- Status: CLAIMED.
- Scope: reproduce and close the public receipt verifier's acceptance of a native executable after its execute permission is removed; preserve provider-neutral verification and source/output binding. Own `scripts/native-app.mjs`, any necessary common artifact metadata in `overlay/scratch-gui/src/lib/bw-app/` and its tracked mirror, native-app CLI/provider tests, related contract/provider guidance, and this claim.
- Coordination: explicitly continue the existing native-app contracts and Linux provider work in PR #2759, preserving its implementation and qualification. Integrate current main and its independent Arcade lowering changes before the combined verification. The controller/physics and other Arcade semantic lanes remain separately owned.
- Boundaries: no new source-language support, editor controls, unqualified platform claims, or weakening of the exact supplier CI gate. Any necessary supplier change or pin adoption requires its own bounded claim and normal ownership checks.
- Qualification: public CLI rejection after permission-only corruption of a real relocated ELF, successful verification before mutation and after repair, relevant source/descriptor/artifact tests, Linux build/package/provider replay, and current-head hosted checks. Record any unavailable supplier evidence explicitly; do not merge on a fabricated or weakened verdict.
