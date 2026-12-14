# Isolate Linux AOT packaging from cached compiler modules

- Owner: Codex Linux compiled application integration task.
- Branch: `feat/native-app-contracts`; isolated continuation of PR #2759.
- Base: `dc8588c66516b43f5e21fba4ce7f1bc62a942ded`.
- Status: DONE for the tested cache-isolation repair; hosted integration pending.
- Scope: `scripts/probes/arcade-linux-aot/package.mjs`, its package-specific
  regression tests, the Linux package guide and this claim. Run compilation
  in a fresh Node process so compiler imports cached before the package API
  cannot be attributed to newer files. Preserve the existing package and
  source/build contracts and carry the repair in integration PR #2759.
- Coordination: the completed Linux package implementation is being continued;
  the active compositor lane retains ownership of lowering, host behavior,
  its fixtures and the probe tests. Those files are outside this repair.
- Qualification: retain the post-import compiler-change refusal, reproduce
  the pre-import cache case with an independently failing compiler revision,
  and run the existing deterministic build, relocation, graphics, input,
  audio, dependency and competing-publisher package checks.
- Landing: require the selected hosted checks and the unchanged exact supplier
  CI gate. Runtime/compiler semantics and platform qualification are unchanged.

## Integration checkpoint

The package API now delegates builds to a fresh Node process while retaining
the existing change guard. Two new regressions cover a lowerer cached before
the API is imported and a replaced CommonJS TypeScript cache entry. The existing
post-import mutation and native package execution checks remain intact.

All 77 focused lowering and native package tests passed without skips after
integrating current main through `340e48a27`, including the separately owned
Arcade composition changes. The actual extracted ELFs passed independent
full-frame, input, audio-queue and clean-exit checks; same-input packages
remained byte-identical. The public CLI, dependency closure, failure cleanup
and competing-publisher checks also passed. Local tools were Node 24.24.0,
TypeScript 5.6.3, GCC 14.2.0 and matching SDL 2.32.4 headers/runtime.

Both new regressions were then run against the preceding package implementation
in an isolated copy. Exactly those two cases failed: the changed lowerer was
incorrectly bypassed, and the caller's replaced parser was incorrectly used.
The tested fix preserves all other package/compiler implementation bytes.

PR #2759 carries the selected hosted qualification. Its existing exact
bw-board CI gate remains required; no physical display/audio, new platform
cell or general app-build capability is claimed by this repair.
