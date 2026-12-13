# Isolate Linux AOT packaging from cached compiler modules

- Owner: Codex Linux compiled application integration task.
- Branch: `feat/native-app-contracts`; isolated continuation of PR #2759.
- Base: `dc8588c66516b43f5e21fba4ce7f1bc62a942ded`.
- Status: CLAIMED.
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
