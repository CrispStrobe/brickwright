# Electron ROM execution qualification — 14 December 2026

The final, most recent observation for each file is **216 passed, zero failed,
zero skipped, zero TODOs, and zero raw stdout bytes across 19 files**. This
composes three actual local executions. The first execution failed; the two
affected files were repaired and rerun in full. It is not a single combined
green run or a hosted CI result.

The original 17 suite files now account for 207 passing tests, including one
added real-ROM nontermination control. Two new dependency-free harness files
account for nine further passing tests. No test-name filter was used.

## Executions

| Observation | Files | Passed / total | Failed | Skipped | Exit | Duration |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Initial ROM qualification | 17 | 200 / 206 | 6 | 0 | 1 | 1,029.617 s |
| Repaired integrated session and cursor checks | 2 | 75 / 75 | 0 | 0 | 0 | 240.110 s |
| Repaired capacity, budget boundaries, shared project probe | 3 | 32 / 32 | 0 | 0 | 0 | 207.330 s |

All three runs reported zero TODOs and zero raw stdout bytes. Node's module-type
warnings remain visible as framed TAP diagnostics. The final per-file census
and exact test source hashes are in [qualified-files.json](qualified-files.json).
The project suite passed both initially and after the shared probe repair.

| Suite file | Final passed | Observation |
| --- | ---: | --- |
| `crispbasic-electron-machine.test.mjs` | 4 | initial |
| `crispbasic-electron-session.test.mjs` | 69 | repaired-session |
| `electron-6502-sessions.test.mjs` | 16 | initial |
| `electron-basic-ii-gallery.test.mjs` | 8 | initial |
| `electron-cassette.test.mjs` | 3 | initial |
| `electron-drawing.test.mjs` | 3 | initial |
| `electron-gomoku.test.mjs` | 3 | initial |
| `electron-historical.test.mjs` | 10 | initial |
| `electron-keyboard.test.mjs` | 5 | initial |
| `electron-learner-capacity.test.mjs` | 17 | repaired-capacity |
| `electron-memory.test.mjs` | 14 | initial |
| `electron-motion-6502.test.mjs` | 8 | initial |
| `electron-project-budget.test.mjs` | 3 | repaired-capacity |
| `electron-projection.test.mjs` | 4 | initial |
| `electron-projects.test.mjs` | 12 | repaired-capacity |
| `electron-solver.test.mjs` | 2 | initial |
| `electron-tape.test.mjs` | 25 | initial |
| `electron-wave-6502.test.mjs` | 4 | initial |
| `electron-wave-frame.test.mjs` | 6 | repaired-session |

## Reproduced failures and repairs

### BIORHYTHMS cursor phase

Four English/German standalone/visit child cases and their parent assertion
failed the original frame comparison. The accelerated program reaches INPUT
LINE at a different CPU cycle count, so the real MOS IRQ-driven cursor can be
in its other flash phase. The measured difference was exactly the complete
eight-pixel underline at x=24..31, y=191 in the 320×256 MODE 1 frame: opaque
yellow or opaque black. Text, graph content and the remaining 81,912 pixels
were identical. [biorhythms-pixel-differences.json](biorhythms-pixel-differences.json)
records the English standalone diagnostic, including frame dimensions, cycle
counts and every differing pixel.

The test helper validates the MODE 1 dimensions, full RGBA buffer and input
checkpoint, then admits only those two uniform cursor phases at INPUT LINE.
It preserves every other byte and every byte at INKEY checkpoints. The
existing text, calendar limits, route, memory and acceleration assertions are
unchanged. No application, compiler or CPU source changed.

Six pure regression tests cover both phases, nonmutation, adjacent and distant
content changes, INKEY preservation, partial cursors, wrong colors/alpha and
incorrect layouts/checkpoints. Removing either the INKEY boundary or the
complete-underline check produced its intended failing test; see
[negative-controls.json](negative-controls.json). The complete integrated
session file subsequently passed all 69 tests, including all four originally
failing BIORHYTHMS cases.

### Full-capacity SKETCH redraw

The varied 512-mark fixture exceeded the research probe's 2,500-frame budget.
A diagnostic using the unchanged program and exact fixture measured load
validation at 2,559 frames in English and 2,558 in German, and the complete
redraw at 4,534 frames in both languages. Both programs terminated normally
and resaved all 3,079 bytes exactly, retaining at least 904/905 bytes of workspace.
Their saved SHA-256 was
`1591767e9fb2c6dd4a19ce466002b16c2c26cde0996b87e1c2f312dd8da4cbc9`.
[sketch-capacity-measurement.json](sketch-capacity-measurement.json) records
every input checkpoint. The temporary diagnostic used a finite 8,000-frame
ceiling solely to measure completion.

The research probe now allows 5,000 frames only when the activity is `sketch`
and the input is exactly 3,079 bytes, the full-capacity file size. The default
2,500 bound and existing large-TURTLE 8,000 bound remain unchanged. The actual
program, fixture, key sequence, completion checks, checksum checks and exact
file comparisons remain unchanged. Three pure boundary tests cover the exact
size, adjacent sizes, other activities and the TURTLE threshold. A real BASIC
II `10 GOTO 10` control with the full-capacity SKETCH input is rejected by the
same finite guard. All 17 capacity tests and all 12 shared project tests passed.

## Inputs and provenance

Source base: `c83564784b567a859cb72704413057282cd91962`, the integration
candidate with the merged native-app execution claim. Repairs were executed
in the shared working tree and are identified by their exact source hashes.
The working-tree head observed while collecting evidence was
`b448aecf57d38ddfcb808a299ca2f391ab1ef1b7`; it is not substituted for the
per-observation source records.

- Node: `v24.24.0` on Linux x86-64.
- External reference: `dmcoles/elkjs` commit
  `ff123355407f79a91f808e31222dcca5d51ea87f`, obtained through ordinary Git.
- Concatenated reference JavaScript SHA-256:
  `31160f93e4d4bb5a4a0ea4fbfa362cec5e6a8069da1d963048b43d1a2217f107`.
  Its file order is recorded in [qualification receipt](../../../receipts/2026-12-14-native-rom-qualification.json).
- OS ROM SHA-256:
  `b63f851d79498f598999d923b7c9f62e2525c34f0b9cd2d4b328b89d622dcda4`.
- BASIC II ROM SHA-256:
  `45bd55dc0f6f0f8f1fe9e2481de7def206565eec8f600ba3068b849ca4132079`.
- Integrated CPU supplier: `CrispStrobe/bw-board`
  `c584734bbe72fc962e8a089b7de97614262afad9`. The installed `nmos6502.js`
  and `w65c02.js` Git blob IDs matched the canonical supplier files. Their
  SHA-256 hashes are also retained in [source-hashes.json](source-hashes.json).
- CrispBASIC compiler lock: `a0bc96da41df4d617cfd82eeaec6bb41b1680a47`;
  the lock hash and relevant packaged source/asset hashes are recorded.

The research harness verifies the external runtime and both ROM hashes on
every boot. The external checkout and ROM bytes remain outside this repository.
The source manifest records 163 relevant sources/assets. Of its tracked
sources, 158 match the source base exactly; its only changes are the two new
harness helpers and the project-probe integration. Test file hashes are
recorded separately for each run. `CPC_CAPACITY_DIR` was unset, so the shared
capacity helpers supplied their deterministic post-edit fixtures; CPC emulator
execution is qualified separately.

## Commands

`ELKJS` names the external pinned checkout and `ELECTRON_ROMS` names that same
checkout. `ROM_EVIDENCE` names an existing output directory. Set these paths
for the local environment before replaying the commands. The argument order
and test selection match the actual executions. The flat historical receipts
for [initial inputs](../../../receipts/2026-12-14-native-rom-initial-inputs.json),
[repaired session inputs](../../../receipts/2026-12-14-native-rom-repaired-session-inputs.json)
and [repaired capacity inputs](../../../receipts/2026-12-14-native-rom-repaired-capacity-inputs.json)
preserve their structured invocations, supplier identities and source hashes.

Initial execution:

```sh
ELKJS="$ELKJS" ELECTRON_ROMS="$ELKJS" node --test --test-concurrency=2 \
  --test-reporter=tap --test-reporter-destination="$ROM_EVIDENCE/run.tap" \
  --test-reporter=./scripts/lib/test-census-reporter.mjs \
  --test-reporter-destination="$ROM_EVIDENCE/census.json" \
  test/electron-6502-sessions.test.mjs \
  test/electron-basic-ii-gallery.test.mjs \
  test/electron-cassette.test.mjs test/electron-drawing.test.mjs \
  test/electron-gomoku.test.mjs test/electron-historical.test.mjs \
  test/electron-keyboard.test.mjs test/electron-learner-capacity.test.mjs \
  test/electron-memory.test.mjs test/electron-wave-6502.test.mjs \
  test/electron-projects.test.mjs test/electron-solver.test.mjs \
  test/electron-tape.test.mjs test/electron-projection.test.mjs \
  test/crispbasic-electron-machine.test.mjs \
  test/crispbasic-electron-session.test.mjs test/electron-motion-6502.test.mjs
```

Repaired session and cursor tests:

```sh
ELKJS="$ELKJS" ELECTRON_ROMS="$ELKJS" node --test --test-concurrency=1 \
  --test-reporter=tap --test-reporter-destination="$ROM_EVIDENCE/repaired-session.tap" \
  --test-reporter=./scripts/lib/test-census-reporter.mjs \
  --test-reporter-destination="$ROM_EVIDENCE/repaired-session.census.json" \
  test/crispbasic-electron-session.test.mjs test/electron-wave-frame.test.mjs
```

Repaired capacity, budget boundaries and shared project probe:

```sh
ELKJS="$ELKJS" ELECTRON_ROMS="$ELKJS" node --test --test-concurrency=1 \
  --test-reporter=tap --test-reporter-destination="$ROM_EVIDENCE/repaired-capacity.tap" \
  --test-reporter=./scripts/lib/test-census-reporter.mjs \
  --test-reporter-destination="$ROM_EVIDENCE/repaired-capacity.census.json" \
  test/electron-learner-capacity.test.mjs test/electron-project-budget.test.mjs \
  test/electron-projects.test.mjs
```

Published TAP logs preserve all assertions and outcomes, with the checkout
path normalized to `<repo>`. [qualification receipt](../../../receipts/2026-12-14-native-rom-qualification.json) records
both the original and normalized log hashes and the exact per-run counts.
