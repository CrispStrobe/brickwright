# Build an authored Arcade document as a Linux application

- Owner: Codex native application provider task.
- Branch: `feat/native-app-contracts`; isolated continuation of PR #2759.
- Base: `657aa835`.
- Status: DONE — implemented and locally qualified; integration PR #2759 still
  requires its hosted checks and the unchanged upstream supplier gate.
- Scope: NA-10 experimental CLI build integration for an explicitly admitted
  authored Arcade Code document, preserving its exact source snapshot and
  revision. Add a provider module, CLI routing, provider-specific tests,
  receipt/source-map packaging and native-app guide/roadmap updates.
- Coordination: reuse PR #2759's common NA-00/01 contracts and Linux package
  implementation. The active tilemaps lane owns probe lowering, host semantics,
  probe fixtures and its guide; those files remain outside this lane.
- Boundaries: no supplier pin changes, vendored code, new language semantics,
  editor controls or unqualified platform claims. Blocks and pseudocode
  conversion remain separately scoped; unsupported sources refuse explicitly.
- Qualification: execute the returned ELF after relocation with independent
  frame/input/audio anchors; verify source, descriptor and receipt binding,
  authored edits, mismatched profiles/targets, unsupported assets/operations,
  compiler failures, cancellation and preserved destinations. Keep build,
  package, execution and signing evidence distinct. The exact supplier CI gate
  remains required for landing integration PR #2759.

## Delivery and qualification

- `brickwright app build` explicitly selects the experimental authored Arcade
  Linux x86-64 provider and returns a real ELF directory, archive, source and
  descriptor, statement map, package evidence and shared receipt.
- Source capture, strict admission, observed compiler/runtime/SDK locks,
  progress, cancellation and atomic publication preserve the requested revision
  and existing destinations. Execution/signing stay separate from build success.
- Integrated main through `8e9f579e6e`, including literal tilemaps. Added its
  new lowering helper to the package compiler inventory. The regression first
  failed against the missing inventory entry, then passed with the helper bound.
- All 154 focused lowering, package/provider, source/contract/artifact/CLI and
  lane tests passed with zero skips. They include actual relocated ELF frames,
  keyboard and PCM observations, edited source, pinned and mismatched SDK locks,
  exact Unicode/CRLF and statement maps, source edits during builds, empty
  competing destinations and termination of a live compiler process group.
- Local tools: Node 24.24.0, locked TypeScript 5.6.3, GCC 14.2.0 and SDL 2.32.4.
  SDL dummy providers qualify frames/input/audio queues; physical display/audio
  and a distribution-wide platform floor remain open.
- The selected native workflow now runs the provider tests and retains the
  complete verified result in a transport archive with executable modes and a
  separate execution receipt. Full Blocks/pseudocode/BASIC/editor export and
  the remaining NA-05/10 platform requirements are unchanged.
