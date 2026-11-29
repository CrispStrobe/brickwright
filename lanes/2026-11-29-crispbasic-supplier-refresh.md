# Adopt the qualified CrispBASIC compiler and standalone source update

- Owner: ChatGPT GPT-6 Astra Pro, CrispBASIC continuation.
- Branch: `integration/crispbasic-refresh-20261129`.
- Base: Brickwright `82424b62fd4be42b95d32f29ee49cfbb1c3ca1e5`.
- Status: CLAIMED; implementation begins after this claim reaches main and the corrected supplier PR #10 reaches qualified supplier main.

## Scope

Advance only the `crispbasic` supplier pin from `550f8396fdb652a1a14e3635681244d2d21e59dc` to the reviewed immutable supplier main revision. Regenerate `packages/crisp-basic/**` with `scripts/sync-crispbasic.mjs`, and update the five source/license byte lengths and SHA-256 values in `crispbasic-compiler.lock.json` to that same revision. Preserve complete upstream file and mode identity. Any focused regression or receipt added here belongs to this adoption boundary.

The board catalog retains the existing `bw-board` pin `cda715c16d4b733ceb73f7720a236b5ea9e3f21d`. This claim does not include board, CAD, circuit ownership, Academy, Cowgol, PicoBB, or release publication changes.

## Qualification

Require supplier identity with a real checkout, matching board catalog provenance, compiler package integrity and editor lifecycle checks, the CrispBASIC integration suite, and the existing hosted native/WASM, webpack and full production-browser gates. Retain original test assertions and compare any broad Build failures with the known main baseline. Build heavy toolchains and webpack in GitHub Actions.

The current supplier changes correct C99 string and function-result semantics and standalone release validation; consumer source remains unmodified upstream code. Qualification must identify the actual supplier and consumer SHAs. Source/unit observations and hosted browser execution remain separately attributed.
