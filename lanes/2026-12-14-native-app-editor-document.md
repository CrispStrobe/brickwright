# Admit saved editor preferences in native Arcade builds

- Owner: Codex native application continuation.
- Branch: `feat/native-app-editor-document`, folded into PR #2759.
- Base: main `6cf3bc327ef2c936766bed862a5e45022a72b0eb`; provider `d18ec6ec921822fabdf40a47c8367b17324766f8`.
- Status: DONE; implemented and locally qualified for PR #2759. The integration
  PR's independent merge gates remain required.
- Scope: explicitly admit reviewed saved Code generation preferences for authored
  JavaScript/Arcade documents while retaining their exact options, source text,
  revision and digests. Improve the source-document handoff only where its
  authority and asset boundary can be preserved.
- Paths: `scripts/native-app-linux.mjs`, any dedicated source-admission helper
  under `overlay/scratch-gui/src/lib/bw-app/` and its tracked mirror,
  `scripts/native-app.mjs` if needed for the handoff, focused native/source
  tests, the provider guide and the bounded NA-00/10 roadmap checkpoint.
- Qualification: derive fixtures from real editor methods and persistence;
  build, relocate and execute the actual ELF for saved/reopened and edited
  source. Verify option identity in all receipts and refusal of unknown or
  malformed preferences, non-Arcade documents, stale projections and assets
  outside the inline profile. Preserve existing source/build/package gates.
- Coordination: existing runtime, sprite velocity, supplier and general
  integration-repair lanes keep their ownership. No host/lowering changes,
  external-asset admission, new platform claim or weakening of merge gates.

Qualification: all 6 actual-editor producer checks, the 1,116-test source
suite, 131 combined Linux lowering/package/provider tests and 15 integration
policy/mirror checks passed with zero skips. The native run includes the
landed image-animation and Fx8 velocity changes. The saved-document replay
builds, relocates and runs the original, a BASIC preference-only change and an
authored edit; independent pixels, input and PCM match. The preference-only
change keeps identical ELF bytes and changes source/receipt digests. The
authored edit changes the executable, movement and tone. The hosted package
fixture now retains the editor's actual generation preferences.

The first combined local command omitted TypeScript's NODE_PATH for two
existing isolated-compiler tests. With the locked tools exposed in the same
way as the native workflow, the complete 131-test run passed. No assertion,
skip or test gate changed to clear that setup error. Whole-project extraction,
external assets, other editor modes and editor controls remain open.
