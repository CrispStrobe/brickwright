# Verify runnable native application files

- Owner: Codex native application integration continuation.
- Branch: `feat/native-app-contracts`; isolated continuation of PR #2759.
- Base: `8633f6d2c8aacb25e4c7e4ef5a5f3340bf5cd31d`.
- Status: DONE — implemented and locally qualified; PR #2759 still requires current-head hosted checks and the unchanged supplier evidence gate.
- Scope: reproduce and close the public receipt verifier's acceptance of a native executable after its execute permission is removed; preserve provider-neutral verification and source/output binding. Own `scripts/native-app.mjs`, any necessary common artifact metadata in `overlay/scratch-gui/src/lib/bw-app/` and its tracked mirror, native-app CLI/provider tests, related contract/provider guidance, and this claim.
- Coordination: explicitly continue the existing native-app contracts and Linux provider work in PR #2759, preserving its implementation and qualification. Integrate current main and its independent Arcade lowering changes before the combined verification. The controller/physics and other Arcade semantic lanes remain separately owned.
- Boundaries: no new source-language support, editor controls, unqualified platform claims, or weakening of the exact supplier CI gate. Any necessary supplier change or pin adoption requires its own bounded claim and normal ownership checks.
- Qualification: public CLI rejection after permission-only corruption of a real relocated ELF, successful verification before mutation and after repair, relevant source/descriptor/artifact tests, Linux build/package/provider replay, and current-head hosted checks. Record any unavailable supplier evidence explicitly; do not merge on a fabricated or weakened verdict.

## Result

The public verifier checks owner-execute permission for Linux ELF and macOS/iOS
Mach-O program outputs on POSIX hosts. Its JSON reports the observed mode and
result separately from byte hashes; Windows explicitly reports the Unix check
as unsupported. Android shared libraries and resources remain byte-verified
without an executable permission requirement.

All 173 focused lowerer, native package/provider, source/descriptor/artifact,
public CLI and lane tests passed with no skips after integrating main's current
controller, frame-update and coordinate work and the claimed ELF entry validation. The actual relocated ELF
rejects modes 0644 and 0645 with unchanged
program, receipt and archive hashes. Restoring 0755 permits verification and
the independent frame/input/audio replay again. A mutation that accepts any
execute bit incorrectly admits 0645, proving the regression distinguishes
owner permission from another user's permission. No receipt schema or browser
byte-validator change was needed.
