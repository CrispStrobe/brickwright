# Native application source and build contracts

- Owner: Codex native application contracts task.
- Branch: `feat/native-app-contracts`; isolated checkout.
- Base: `26554dac6064fa027681ec9f80ebf0002ee0b3bc`.
- Status: DONE for the provider-neutral contract and CLI validation slice.
- Scope: Brickwright-owned NA-00/01 source snapshots, explicit application
  profiles, build descriptors and artifact receipts; CLI inspection and
  validation as the preparatory NA-10 slice. New application contract modules,
  focused tests/fixtures, CLI wiring, the native application roadmap and this
  claim. The existing Blocks web/Python source receipt remains compatible.
- Coordination: the active authored-pseudocode-game-export lane owns the
  existing Code actions and standalone web/Python adapter. This lane adds
  provider-neutral contract records and CLI validation only; it does not
  implement or replace that authored-source conversion.
- Boundaries: no edits to vendored sb3-creator files, supplier pins, shared
  language semantics, editor controls or unrelated integration lanes. No new
  native platform qualification is claimed by a metadata contract.
- Qualification: immutable source/asset identities, authored-source versus
  Blocks ownership, aggregate graph/asset refusals, save/reopen stability,
  wrong-source and stale-projection negatives, actual artifact hashes and
  format/CPU checks, and explicit refusal of interpreter artifacts as AOT.

This lane supplies the common boundary needed by the Linux AOT probe and the
other independently qualified NA-02 through NA-11 providers. Platform compiler,
SDL host and physical-device acceptance remain separate work.

## Qualification

The 38 focused source, descriptor, receipt, artifact and public CLI tests pass
without skips. They exercise copied input bytes, save/reopen identity, complete
asset binding, stale projections/maps, required operations/libraries, pinned
toolchain mismatches, actual artifact formats/CPUs, declared interpreter
refusals, stage evidence and filesystem containment. Independent review caught
and closed asset-only stale projections and memory64 misclassification.
An independently compiled Linux x86-64 ELF was inspected and executed with
its expected exit status; this is format evidence, not the graphical AOT probe.
The existing Code document, standalone source receipt and lane checks pass.

All four new test files are in the default PR source suite. The implementation
PR records the hosted qualification. No compiler, SDL host, editor build action
or native platform cell is marked complete by this lane.
