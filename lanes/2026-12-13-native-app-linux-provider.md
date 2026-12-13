# Build an authored Arcade document as a Linux application

- Owner: Codex native application provider task.
- Branch: `feat/native-app-contracts`; isolated continuation of PR #2759.
- Base: `657aa835`.
- Status: CLAIMED.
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
