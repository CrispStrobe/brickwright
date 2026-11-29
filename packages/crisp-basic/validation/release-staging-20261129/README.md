# Standalone release and board-catalog continuation — 2026-11-29

This continuation starts at main `6084d4e10a32ce5f4b3b1b027351b3e61057281d`
and incorporates PR #10, original head
`1c3598e96b8963c93bebea5ed3ab0b59ad0969e0`. All 24 initial remote branch
tips are included in the composed history. Existing branch tips were retained.

## Release correction

The original staging helper accepted a modified WASM payload after its
`wasmSha256` field was omitted. The same optional-digest path covered the JS
payload, the BBCSDL licence and every declared Emscripten notice. The correction
requires a syntactically valid recorded digest and matching bytes for each.
Every integrity validation finishes before staging writes. Metadata has no
self-digest: the helper reads `build.json` once and includes those exact bytes
in the published checksums.

The original publication predicate selected any tag, including a manual dry
run dispatched against a tag. Both job selection and publication now distinguish
the event: only a tag **push** can select publication. Manual dispatch selects
staging only with the Boolean dry-run input enabled and never publishes.

Reviewed source checkpoint:
`a652223da76de5da4f542fe45f6333c541eb9b45`, tree
`867d20f65b9837b8d021c3e05df7a02e7ebd52f7`. This is byte-for-byte the
locally reviewed tree `24a8667495d3348351c13b82e5db3d17fbed0c49`; GitHub
created the durable commit identity. A second reviewer found no blocking defect.

## Executed evidence

| Scope | Result | Source / reference |
| --- | ---: | --- |
| Source/API suite including release controls | 222/222 | Corrected source; `source-tests.log` |
| Focused release controls | 31/31 | 21 staging cases and ten actual workflow-condition cases, included in the source suite |
| Same focused controls on original PR #10 | 16 passed, 15 failed | Deliberate negative replay, `release-before-controls.log` |
| Compiler core | 57/57 | Initial integration; compiler inputs unchanged by the correction |
| Actual WASM interpreter | 198/198 | Existing hosted runtime artifact; current JavaScript source |
| Binary64 compiler versus actual WASM interpreter | 239/239 | Existing hosted runtime artifact; current compiler inputs |
| Standalone board/API tests | 35/35 | Overlaps the source suite; `board/` receipt |
| Real supplier catalog controls | 10/10 | Exact pinned bw-board checkout; `board/` receipt |

Passing executions above have zero skips or cancellations. Overlapping scopes
are not added together. The old focused run is expected to fail and remains
recorded as such. The board report retains the first environment-blocked run
separately; an unchanged-source run passed after setting a writable `TMPDIR`.

`real-artifact-before.json` and `real-artifact-after.json` replay the same three
controls on actual WASM artifact **15301110882**, from main workflow
**46237970344** and source `6084d4e1`. The ZIP SHA-256 is
`dcd37875c6c22bbb8af9271c81cd6929d4549ec80b8baf1cc1590ca822cbe081`.
All nine recorded local build inputs match this checkout; six upstream input
digests match the lock, and payload, notice and toolchain records match.

| Actual artifact control | Original PR #10 | Corrected source |
| --- | --- | --- |
| Original bytes and complete digest records | Stages; all checksums verify | Stages; all checksums verify |
| One WASM byte changed, recorded digest retained | Refuses | Refuses |
| Same changed WASM, recorded digest removed | Incorrectly stages | Refuses before creating output |

Replay after downloading and extracting the named artifact:

```sh
TMPDIR="$PWD/.build/tmp" node validation/release-staging-20261129/replay-real-artifact.mjs \
  --repo . --from .build/wasm --archive .build/main-6084-wasm.zip
```

## Boundaries

This local run reuses a verified hosted WASM build; it is not a new Emscripten
build, MCU execution, browser execution or physical-board qualification.
Workflow truth-table tests evaluate the real predicate strings, not hosted
event dispatch. No tag was created or dispatched and no release was published.
Hosted workflow results must be read at their actual commit and attempt.

Digest checks establish consistency with the selected build manifest and
repository locks, not an independent signature. Integrity-validation failures
leave existing staged output untouched; filesystem writes after validation
are not made transactional by this patch.

Brickwright's independently checked starting main was `82424b62`, still pinned
to supplier `550f8396`. Consumer adoption and production-browser qualification
are separate from this upstream release-tooling correction.
