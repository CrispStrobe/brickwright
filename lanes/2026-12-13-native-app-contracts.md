# Native application source and build contracts

- Owner: Codex native application contracts task.
- Branch: `feat/native-app-contracts`; isolated checkout.
- Base: `26554dac6064fa027681ec9f80ebf0002ee0b3bc`.
- Status: CLAIMED.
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
