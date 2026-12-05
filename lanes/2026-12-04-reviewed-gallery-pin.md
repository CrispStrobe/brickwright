# Reviewed gallery pin

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-gallery-pin.BHVxHz
- Base: c13f2397c1c1c500e3c5e851c981056c1cb3f37d
- Status: DONE in candidate
- Scope: Reconcile the three corrected Ohm’s law lesson files with the source gallery and qualify the next sb3-creator compiler and gallery pin together. Preserve downstream compiler changes.
- Supplier: https://github.com/CrispStrobe/sb3-creator/pull/288

The local candidate matched 6,211 gallery files and all vendored compiler
sources. It carries the 13 reviewed R7a bench notes and the RISC-V conditional
emitter fix. Clang accepted generated equality code with warnings treated as
errors and rejected the previous double-wrapped equality in the same fixture.
The supplier PR owns the three Ohm’s law documents.

- Worktree: /private/tmp/bw-gallery-adopt.99HSVc/app
- Base: 7bc9eb2446f05c87d49ce25167e3da4cacb75bb0
- Status: DONE in standalone candidate
- Scope: Reconcile the three corrected Ohm’s law lesson files with the source gallery and qualify the next sb3-creator compiler and gallery pin together. Preserve downstream compiler changes.
- Supplier: https://github.com/CrispStrobe/sb3-creator/pull/288

The standalone candidate adopts the merged supplier revision
`2ec5ff1da7679a0868e4f2ccba3e91ab3ff6a4c9`. The three Ohm’s Law documents
already match upstream. This update imports 13 reviewed bench notes and the
RISC-V equality emitter fix. It advances the live test identities while
preserving the sealed x86 evidence files. It can qualify independently of
Brickwright #2250, which carries a later MicroPython serializer update.

The linked source comparison passed for all 6,211 gallery files and the
vendored compiler. All 72 pin-history tests passed. The focused run passed 52
tests, with 12 hosted RISC-V C
service cases omitted. Clang compiled and executed the generated equality
condition and rejected the previous form with parentheses warnings enabled.
