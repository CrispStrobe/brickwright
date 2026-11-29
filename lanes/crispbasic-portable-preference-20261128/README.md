# Preserve the listing when choosing the portable pin library

The complete production browser job on source
`312fffa6ccc6fe1c0e553ff4bc666d7a4f6489e3` reached all 14 scenarios:
12 passed and two failed, with no skips. Both failures were the existing
requirement that changing the portable-library checkbox must retain the current
BASIC listing until the user explicitly selects **From blocks**.

Actual hosted evidence:
[run 46194045503, job 141132183623](https://github.com/CrispStrobe/brickwright/actions/runs/46194045503/job/141132183623).
The raw relevant log is retained in `hosted-before.log`. Production artifact
`15283256121` was uploaded with ZIP SHA256
`7ae1cb1a424354d51aeecb9ff8dd88c6d6c4df928432abc605af7f79b32b7c31`.
This records the observed failure; it is not a pass for the repair below.

## Cause and correction

The checkbox used `setGenOpt`, whose established purpose is to regenerate a
projected language view. A dedicated `setBasicPortableLibrary` now records this
preference while retaining the current authored source, projections, buffers,
target, VM project and circuit/CAD opt-ins. It immediately revokes older
derivation ownership so a delayed or already queued result cannot replace the
retained listing. Explicit **From blocks** still executes the actual generator
with the chosen option. Other generation controls retain their existing behavior.

The saved option resolves the actual BASIC profile: an explicit browser profile
must retain portable generation even if a prior legacy profile left the dormant
engine preference at Z80. That engine preference itself remains unchanged.

Both the overlay and the checked-in GUI copy contain the same correction. No
compiler package, interpreter package, supplier pin, firmware route, production
assertion, timeout or workflow gate is changed.

## Executed validation

`node.tap` records **170 tests passed, zero failed or skipped** across:

```text
test/crispbasic-portable-preference.test.mjs
test/crispbasic-ui.test.mjs
test/crispbasic-conversion.test.mjs
test/crispbasic-browser-harness.test.mjs
test/crispbasic-production-ui.test.mjs
test/code-device-languages.test.mjs
test/code-document-editor-integration.test.mjs
test/code-runtime-source-ownership.test.mjs
```

Command: `node --import ./scripts/lib/register-gui-scope.mjs --test --test-reporter=tap` followed by those files.

The eight new executable regressions call the actual public checkbox callback,
production editor methods, production document model and pinned SB3 generator.
They cover authored and projected listings; explicit generation and disabling the
option; saved browser-profile preferences; delayed option and From-blocks work;
an already queued obsolete terminal update followed by a newer authored edit;
and preservation of the existing automatic behavior for other options. The old
checkbox handler is also executed as a negative control: it demonstrably changes
the listing before explicit generation.

Both full production JSX copies parsed successfully with the installed locked
Babel toolchain. These local lifecycle/source checks do not substitute for the
mandatory final-head production browser run. The two original browser assertions
are unchanged and must execute successfully on the composed revision.
