# Lifecycle fixture correction at the original f02 integration

Source commit `107e819beaa3abc5619061ce4cc91714c718a516`, tree `265fab9800a95b844854e0e317c1d1654d2bd9bb`, has parent `f61e4f2614a71411a59e1f873ef809b088e7450a`. Its relevant production inputs are the exact PR synthetic `f02e6ba95aeef65b79863603b87386590ef919c7`.

The correction changes four test files:

- ESP32 lifecycle fixtures extract the actual new media-launch state and ownership functions. All fourteen original lifecycle/refusal case bodies remain exact. The panel-owner test executes the actual pre-await MCU capture and refuses live-state substitution or a dropped owner.
- Circuit loading is checked inside the actual `load` wrapper and `loadDesigner` method, retaining every dynamic import and explicit cold-entry assertion.
- 8086 cleanup checks remain inside the actual destroy and start-failure methods, preserving serial-stop, lifetime-abort, unschedule and release ordering while permitting the new preceding media/preparation cleanup.
- Board attachment executes the actual 6502 and Z80 attachment blocks, including real clock-origin translation, original board publication, pin/method forwarding and the actual factory options.

No application, workflow, supplier pin, historical artifact, fixture or guard-audit baseline changes are part of this correction.

| Measurement | Tests | Pass | Fail | Skip/cancel/TODO |
| --- | ---: | ---: | ---: | ---: |
| Four-file exact original baseline | 43 | 25 | 18 | 0 |
| Corrected four-file suite | 48 | 48 | 0 | 0 |
| Final bounded suite, with real 6502/8086 and guard audit | 79 | 79 | 0 | 0 |

The final suite adds the existing real 6502 clock/LCD/ROM workbench, both real 8086 construction checks, and the complete gate-shape audit. Its full log SHA-256 is `96aef577d855aa5334fde3463ef10f44ae025d486f14ae75525ee31ee0eabe50`.

An AST inventory confirms all 34 original registration nodes remain. Thirty original callback bodies are byte-identical; exactly the four failing source-boundary callbacks are revised. Added controls exercise three invalid media owners, two MCU substitutions, four loader mutations, four cleanup mutations, and seven factory/board/clock mutations. An intermediate truncated-capture finding was corrected with the existing balanced parser; no detector waiver was added.

Complete evidence is in `lifecycle-107e819b-full-evidence.tar.xz`:

- 395,984 bytes; 24 members, all read back and byte-compared.
- SHA-256 `c069d6fbd9db6146f72618bbf4b68954b4c28dd6a564c247b19407547a07ac58`.
- Git blob `bba0c7a20c2dcd95c8e83bfa3804507ba168b350`.
- Includes complete local before/after/intermediate logs, exact source/diffs, test-body preservation proof, dependency environment, and the complete original hosted unit2 log from run46293556072/job141442679900.
- Original hosted log: 2,997,876 bytes, SHA-256 `455b1223dcab51a7289207de7af14607716fb289e5f573c0800f55e7845ef3b5`, actual checkout f02/tree f11938a196ffdb44cd97e5ae176b5aa457565c8b. Other failures in that complete shard retain their original attribution and are outside this four-file correction.
- Also contains source-bound read-only peer-review records for the root UI fixture and consumer graphics-output observer corrections; no duplicate reviewer runtime execution is claimed.

This measurement binds f02's 6502 clock wrapper and direct Z80 forwarding. New main4a63/combined5ea relocates the helper unchanged and additionally wraps Z80/8086. That newer source needs its explicit follow-up; this receipt does not claim to qualify it.
