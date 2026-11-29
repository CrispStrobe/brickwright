# i8086 corpus and canonical supplier adoption

The measured source is `65fa73dc2d0ee8670654ad6aa8c024ec0a6f341f`, with canonical
sb3-creator pin `e2d9021e746f3bb1de6fe03c8f30bed50437e8ad`. The source checkpoint
`dcaa10ee2d70343977e46956a0f757125fffbc5f` adds the two import-rewritten compiler
mirrors and immutable pin to the independently reviewed corpus contracts at
`4931eca46819043e8ce2efdb423b5274642f07d9`. The next commit adds the required
generated vocabulary pin header and two qualified live supplier bindings.

## Executed checks

| Scope | Result |
| --- | --- |
| Five complete corpus / actual C-versus-ASM suites | 19 passed; zero failed, skipped or TODO |
| Supplier identity and import-rewrite checks | 4 passed; all 29 mapped files and both mirrors match |
| Pin-history and historical-role negative controls | 47 passed; zero skipped |
| Complete SPIKE executable round-trip artifact test | 1 passed; all expected artifact assertions retained |
| Complete supplier gallery check | 6,140 files in 812 directories current; no gallery edits required |
| Generated Arcade vocabulary check | Passed; only the current pin header changed |
| Added analog-cohort controls | Omitting a named refusal and inserting a hidden MCU statement are both rejected |

The pin-history suite on this board-derived branch enumerates three global
suppliers. Four checkout paths were supplied, but this version does not consume
CrispBASIC history. The composed integration tree must run its four-supplier
version. These results do not stand in for hosted CI or production browser tests.

## Why the corpus changed

The previous source at `9cf06d9b98ba7fd26a55ae870a2f7571250b3c48` had 699
programs. The current source at `3f1f9a41d6d986027b41bcec9eb29e55ac1d8331` has
728. Exact Git-blob manifests show all 699 names remain, 29 analog-only benches
were added, and 20 existing program sources changed. The new cohort helper names
all 29 additions and checks that each remains a comments-only program with an
explicit retarget refusal. Its names match the independently measured Git delta.

| Exact program cohort | Emitter | Generated DEVICE programs | Actually compiled |
| --- | --- | ---: | ---: |
| Historical 699 | Previous consumer pin | 62 | 62 |
| Current 728 | Previous consumer pin | 61 | 55; six failures retained |
| Current 728 | Canonical e2 fix | 61 | 61 |

The generated identity set changes only by removing `arduino-06-ping`. Its
source now declares an actual HCSR04 sensor; the i8086 parser explicitly refuses
that unsupported device. Its previous one-bit digital read was a simplified
example and does not establish ultrasonic support. The complete differential
suite now checks the refusal and still executes the other three numeric
candidate programs through both C and assembly.

Restored MAX7219 output introduces register words 32768 and 65535, which the
signed-16 emitter correctly refuses. Restored seven-segment output exposes the
remaining `table` refusal. Every bucket addition/removal is retained in the main
receipt; no print-refusal or lowering-refusal identities disappear. The exact
literal-print and random neutralization identities are unchanged across both
cohorts and the producer fix. The four current variants all retain 61 emitted
programs, 64 unique compiled bodies overall, and empty compilation-failure arrays.

## The six compilation failures required a source fix

The changed relay, shift-register, inductive, retro-console, motorized-pinwheel
and button-hacking examples contain raw electrical writes. The old i8086 path
fell through to an intentionally invalid 8255 lvalue marker. The upstream fix
adds the missing i8086 branch: it updates the existing port shadow, preserves
other bits, and emits the byte through the existing output boundary. Raw
electrical levels keep their meaning for ACTIVE LOW pins.

Both mirrors equal canonical upstream source after the repository's own import
rewrites. PR 268 merged normally after qualification. The exact metadata before
and after that merge, plus Git ancestry, are preserved in
`producer-merge-observations.md`. The consumer keeps the immutable tested fix
revision and does not import unrelated later upstream changes.

## Historical evidence remains historical

The first pin-history run correctly failed three checks because the live supplier
bindings still named the previous pin. Only `LIVE_X86_SB3`, the SPIKE test's live
pin assertion, and the generated vocabulary header were advanced. All historical
F7–F10 controller bytes, profiles, maps and frozen admissions remain unchanged;
`live-pin-contract.json` records their exact hashes and the reversible single-line
policy change. All existing negative controls reran successfully. No historical
execution is relabeled as having run at the new pin.

The SPIKE test was actually rerun with its expected artifacts unchanged. The
canonical production diff is confined to the ten-line i8086 electrical-write
branch; the other supplier files are identical. No new SPIKE hardware claim is made.

An independent four-test STC assembly-handoff review at external source
`8ddc4367f05cf0befd061412af5328d6f1fb690b` is retained separately. That review is
not represented as execution on this corpus branch.

The main JSON receipt records source identities, commands, result attribution,
full before/after numeric and four-variant measurements, and hashes for every
retained artifact. The historical and failed measurements are retained alongside
the passing runs.
