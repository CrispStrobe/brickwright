# Pin-history run before the required live identity updates

TAP output from the first e2 pin run: 44 passed, three failed. The later run retains all controls. The readable view below trims only trailing whitespace; the exact raw bytes are preserved in the Base64 block.

```text
TAP version 13
# Subtest: supplier source comparisons preserve exact evidence without admitting arbitrary never-pinned receipts
ok 1 - supplier source comparisons preserve exact evidence without admitting arbitrary never-pinned receipts
  ---
  duration_ms: 11.096448
  type: 'test'
  ...
# Subtest: three exact historical CUI occurrences are previous-pin roles, not code-file exemptions
ok 2 - three exact historical CUI occurrences are previous-pin roles, not code-file exemptions
  ---
  duration_ms: 8.054898
  type: 'test'
  ...
# Subtest: historical CUI syntax/context cannot be borrowed, duplicated, quoted or redirected to current use
ok 3 - historical CUI syntax/context cannot be borrowed, duplicated, quoted or redirected to current use
  ---
  duration_ms: 1.648048
  type: 'test'
  ...
# Subtest: current input tokens remain red beside historical roles and expose broad-exemption mutants
ok 4 - current input tokens remain red beside historical roles and expose broad-exemption mutants
  ---
  duration_ms: 6.384936
  type: 'test'
  ...
# Subtest: historical Board roles require exact reviewed producer, reader and policy positions
ok 5 - historical Board roles require exact reviewed producer, reader and policy positions
  ---
  duration_ms: 6.65156
  type: 'test'
  ...
# Subtest: old Board source roles never admit current routing, aliases, moved slots or extra literals
ok 6 - old Board source roles never admit current routing, aliases, moved slots or extra literals
  ---
  duration_ms: 2.792666
  type: 'test'
  ...
# Subtest: historical F7 and F8 maps stay literal while current F9 uses exact symbols
ok 7 - historical F7 and F8 maps stay literal while current F9 uses exact symbols
  ---
  duration_ms: 4.764581
  type: 'test'
  ...
# Subtest: the previous F7/F8 CUI pin is admitted only in the exact literal F7/F8 maps
ok 8 - the previous F7/F8 CUI pin is admitted only in the exact literal F7/F8 maps
  ---
  duration_ms: 4.208301
  type: 'test'
  ...
# Subtest: reviewed scheduler-test delta reconstructs the original historical test bytes
ok 9 - reviewed scheduler-test delta reconstructs the original historical test bytes
  ---
  duration_ms: 19.318378
  type: 'test'
  ...
# Subtest: reviewed fixture inverse retains sealed extents and rejects missing duplicate or altered hunks
ok 10 - reviewed fixture inverse retains sealed extents and rejects missing duplicate or altered hunks
  ---
  duration_ms: 570.515574
  type: 'test'
  ...
# Subtest: reviewed repository identity restores the exact four historical workflow guards
ok 11 - reviewed repository identity restores the exact four historical workflow guards
  ---
  duration_ms: 1.64316
  type: 'test'
  ...
# Subtest: repository identity projection rejects wrong or displaced guards and preserves unrelated bytes
ok 12 - repository identity projection rejects wrong or displaced guards and preserves unrelated bytes
  ---
  duration_ms: 6.80424
  type: 'test'
  ...
# Subtest: repository identity source inverse retains sealed stages and rejects hunk mutations
ok 13 - repository identity source inverse retains sealed stages and rejects hunk mutations
  ---
  duration_ms: 153.530389
  type: 'test'
  ...
# Subtest: completed study scheduler projection rejects policy drift and retains unrelated bytes
ok 14 - completed study scheduler projection rejects policy drift and retains unrelated bytes
  ---
  duration_ms: 14.041818
  type: 'test'
  ...
# Subtest: reviewed current bodies preserve the four original historical source positions
ok 15 - reviewed current bodies preserve the four original historical source positions
  ---
  duration_ms: 940.225269
  type: 'test'
  ...
# Subtest: the scoped WeDo2 pin matches the actual bundled source and its receipt
ok 16 - the scoped WeDo2 pin matches the actual bundled source and its receipt
  ---
  duration_ms: 2.407714
  type: 'test'
  ...
# Subtest: WeDo2 receipt correlation rejects wrong identity, lengths, hashes and source bytes
ok 17 - WeDo2 receipt correlation rejects wrong identity, lengths, hashes and source bytes
  ---
  duration_ms: 1.197177
  type: 'test'
  ...
# Subtest: the pins file names three global repos plus explicitly scoped artifact pins
ok 18 - the pins file names three global repos plus explicitly scoped artifact pins
  ---
  duration_ms: 0.284119
  type: 'test'
  ...
# Subtest: the previous-pin half can see history: the pins file has more than one commit here
ok 19 - the previous-pin half can see history: the pins file has more than one commit here
  ---
  duration_ms: 0.077707
  type: 'test'
  ...
# Subtest: no tracked file outside a history role carries a vendored-repo sha other than the current pins
not ok 20 - no tracked file outside a history role carries a vendored-repo sha other than the current pins
  ---
  duration_ms: 4369.310702
  type: 'test'
  location: '/workspace/scratch/3cdb117b9e13/brickwright-source-guards/test/pin-move-chain.test.mjs:1434:1'
  failureType: 'testCodeFailure'
  error: |-
    stale vendored-repo sha(s) in a file that must carry the CURRENT pin — regenerate the document (or, if the sha is a citation, the file's role is wrong: see the header):
      scripts/read-i80386-hdd-gui-originals.py:32  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is e2d9021e7
      scripts/read-i80386-hdd-gui-originals.py:33  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is e2d9021e7
      scripts/read-i80386-hdd-gui-originals.py:34  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is e2d9021e7
      scripts/read-i80386-hdd-gui-originals.py:36  8e53c1621  the sb3-creator pin until lite 04e9df3d8 (2026-11-16); current sb3-creator pin is e2d9021e7
      scripts/run-i80386-hdd-gui-actual.py:56  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is e2d9021e7
      scripts/run-i80386-hdd-gui-actual.py:57  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is e2d9021e7
      scripts/run-i80386-hdd-gui-actual.py:58  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is e2d9021e7
      scripts/run-i80386-hdd-gui-actual.py:60  8e53c1621  the sb3-creator pin until lite 04e9df3d8 (2026-11-16); current sb3-creator pin is e2d9021e7
      test/lego-spike-roundtrip.test.mjs:382  b8a8f0b39  the sb3-creator pin until lite dcaa10ee2 (2026-11-28); current sb3-creator pin is e2d9021e7
      test/pin-move-chain.test.mjs:127  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is e2d9021e7
      test/pin-move-chain.test.mjs:129  b8a8f0b39  the sb3-creator pin until lite dcaa10ee2 (2026-11-28); current sb3-creator pin is e2d9021e7
      test/pin-move-chain.test.mjs:131  8e53c1621  the sb3-creator pin until lite 04e9df3d8 (2026-11-16); current sb3-creator pin is e2d9021e7
    + actual - expected

    + [
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 32,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 33,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 34,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 36,
    +     repo: 'sb3-creator',
    +     sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961',
    +     was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 56,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 57,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 58,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 60,
    +     repo: 'sb3-creator',
    +     sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961',
    +     was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
    +   },
    +   {
    +     file: 'test/lego-spike-roundtrip.test.mjs',
    +     line: 382,
    +     repo: 'sb3-creator',
    +     sha: 'b8a8f0b39ec24a5e6daf0ab08b4ee3979db7179a',
    +     was: 'the sb3-creator pin until lite dcaa10ee2 (2026-11-28)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 127,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 129,
    +     repo: 'sb3-creator',
    +     sha: 'b8a8f0b39ec24a5e6daf0ab08b4ee3979db7179a',
    +     was: 'the sb3-creator pin until lite dcaa10ee2 (2026-11-28)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 131,
    +     repo: 'sb3-creator',
    +     sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961',
    +     was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
    +   }
    + ]
    - []

  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 32
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    1:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 33
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    2:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 34
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    3:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 36
      sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
    4:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 56
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    5:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 57
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    6:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 58
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    7:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 60
      sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
    8:
      file: 'test/lego-spike-roundtrip.test.mjs'
      line: 382
      sha: 'b8a8f0b39ec24a5e6daf0ab08b4ee3979db7179a'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite dcaa10ee2 (2026-11-28)'
    9:
      file: 'test/pin-move-chain.test.mjs'
      line: 127
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    10:
      file: 'test/pin-move-chain.test.mjs'
      line: 129
      sha: 'b8a8f0b39ec24a5e6daf0ab08b4ee3979db7179a'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite dcaa10ee2 (2026-11-28)'
    11:
      file: 'test/pin-move-chain.test.mjs'
      line: 131
      sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///workspace/scratch/3cdb117b9e13/brickwright-source-guards/test/pin-move-chain.test.mjs:1459:12)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# judged 14652 files (151 receipts, which may also carry a previous pin); skipped 7648 by role (ledgers, docs prose, packages/) and 0 unreadable
# Subtest: the repo-history half ran, or says by name that it could not
ok 21 - the repo-history half ran, or says by name that it could not
  ---
  duration_ms: 0.202615
  type: 'test'
  ...
# Subtest: a previous pin planted in a generated document is red, naming the file, the sha and which pin it was
ok 22 - a previous pin planted in a generated document is red, naming the file, the sha and which pin it was
  ---
  duration_ms: 0.450871
  type: 'test'
  ...
# Subtest: the same sha in a ledger, in docs prose, or on a comment line is history and is not reported
ok 23 - the same sha in a ledger, in docs prose, or on a comment line is history and is not reported
  ---
  duration_ms: 0.2316
  type: 'test'
  ...
# Subtest: a receipt keeps the previous pin it was measured at; the same sha outside a receipt is still red
ok 24 - a receipt keeps the previous pin it was measured at; the same sha outside a receipt is still red
  ---
  duration_ms: 0.400524
  type: 'test'
  ...
# Subtest: a receipt still may not carry a vendored-repo commit that was never a pin
ok 25 - a receipt still may not carry a vendored-repo commit that was never a pin
  ---
  duration_ms: 1.441466
  type: 'test'
  ...
# Subtest: the provenance manifest: lastTouchedBy.sha is exempt by role, any other non-pin sha is not
ok 26 - the provenance manifest: lastTouchedBy.sha is exempt by role, any other non-pin sha is not
  ---
  duration_ms: 0.365021
  type: 'test'
  ...
# Subtest: the previous-pin parser reads the diff shape git prints, and ignores everything else
ok 27 - the previous-pin parser reads the diff shape git prints, and ignores everything else
  ---
  duration_ms: 0.138499
  type: 'test'
  ...
# Subtest: global previous-pin parsing excludes scoped flasher history at the parsing boundary
ok 28 - global previous-pin parsing excludes scoped flasher history at the parsing boundary
  ---
  duration_ms: 0.198099
  type: 'test'
  ...
# Subtest: a REFORMAT of the pins file does not invent previous pins for pins that never moved
ok 29 - a REFORMAT of the pins file does not invent previous pins for pins that never moved
  ---
  duration_ms: 0.188935
  type: 'test'
  ...
# Subtest: the pins file keeps the indentation its own history is diffed against
ok 30 - the pins file keeps the indentation its own history is diffed against
  ---
  duration_ms: 0.101944
  type: 'test'
  ...
# Subtest: an original model-source README retains its actual historical measurement pin
ok 31 - an original model-source README retains its actual historical measurement pin
  ---
  duration_ms: 0.672125
  type: 'test'
  ...
# Subtest: original source README receipts still reject never-pinned supplier commits
ok 32 - original source README receipts still reject never-pinned supplier commits
  ---
  duration_ms: 1.610961
  type: 'test'
  ...
# Subtest: the captured Crossglide provenance keeps its actual historical compiler pin
ok 33 - the captured Crossglide provenance keeps its actual historical compiler pin
  ---
  duration_ms: 0.458472
  type: 'test'
  ...
# Subtest: the captured Crossglide provenance still rejects a never-pinned supplier commit
ok 34 - the captured Crossglide provenance still rejects a never-pinned supplier commit
  ---
  duration_ms: 2.404189
  type: 'test'
  ...
# Subtest: captured Resonance source receipts preserve actual old pins but refuse invented supplier commits
ok 35 - captured Resonance source receipts preserve actual old pins but refuse invented supplier commits
  ---
  duration_ms: 1.614357
  type: 'test'
  ...
# Subtest: a Board pin advance preserves only exact sealed F10 positions
ok 36 - a Board pin advance preserves only exact sealed F10 positions
  ---
  duration_ms: 664.415124
  type: 'test'
  ...
# Subtest: F10 keeps every consumed supplier position historical and every new input current
ok 37 - F10 keeps every consumed supplier position historical and every new input current
  ---
  duration_ms: 3.794848
  type: 'test'
  ...
# Subtest: live SB3 stays current while sealed F10 and earlier epochs keep only exact historical positions
not ok 38 - live SB3 stays current while sealed F10 and earlier epochs keep only exact historical positions
  ---
  duration_ms: 0.316307
  type: 'test'
  location: '/workspace/scratch/3cdb117b9e13/brickwright-source-guards/test/pin-move-chain.test.mjs:1766:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly equal:
    + actual - expected

    + 'e2d9021e746f3bb1de6fe03c8f30bed50437e8ad'
    - 'b8a8f0b39ec24a5e6daf0ab08b4ee3979db7179a'

  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 'b8a8f0b39ec24a5e6daf0ab08b4ee3979db7179a'
  actual: 'e2d9021e746f3bb1de6fe03c8f30bed50437e8ad'
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///workspace/scratch/3cdb117b9e13/brickwright-source-guards/test/pin-move-chain.test.mjs:1767:12)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: a real merge replacement remains previous-pin evidence instead of a never-pinned finding
ok 39 - a real merge replacement remains previous-pin evidence instead of a never-pinned finding
  ---
  duration_ms: 75.415578
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: .github/workflows/reference-qualified-instruments.yml
ok 40 - completed-study historical role requires exact sealed bytes: .github/workflows/reference-qualified-instruments.yml
  ---
  duration_ms: 0.77514
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: scripts/lib/reference-qualified-circuits.mjs
ok 41 - completed-study historical role requires exact sealed bytes: scripts/lib/reference-qualified-circuits.mjs
  ---
  duration_ms: 0.418371
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: scripts/read-reference-qualified-instruments.py
ok 42 - completed-study historical role requires exact sealed bytes: scripts/read-reference-qualified-instruments.py
  ---
  duration_ms: 0.47658
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/receipts/reference-qualified-v2-ui-package.json
ok 43 - completed-study historical role requires exact sealed bytes: docs/receipts/reference-qualified-v2-ui-package.json
  ---
  duration_ms: 0.294385
  type: 'test'
  ...
# Subtest: frozen historical admission inventory remains exact independently of current-pin scanning
not ok 44 - frozen historical admission inventory remains exact independently of current-pin scanning
  ---
  duration_ms: 284.643241
  type: 'test'
  location: '/workspace/scratch/3cdb117b9e13/brickwright-source-guards/test/pin-move-chain.test.mjs:1833:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected

    + [
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 32,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 33,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 34,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 36,
    +     repo: 'sb3-creator',
    +     sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961',
    +     was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
    +   }
    + ]
    - []

  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected:
  actual:
    0:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 32
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    1:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 33
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    2:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 34
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    3:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 36
      sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///workspace/scratch/3cdb117b9e13/brickwright-source-guards/test/pin-move-chain.test.mjs:1838:16)
    Test.runInAsyncScope (node:async_hooks:227:14)
    Test.run (node:internal/test_runner/test:1402:25)
    Test.processPendingSubtests (node:internal/test_runner/test:974:18)
    Test.postRun (node:internal/test_runner/test:1542:19)
    Test.run (node:internal/test_runner/test:1467:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:974:7)
  ...
# Subtest: frozen admission bindings reject source, inventory, schema and unshipped-value mutations
ok 45 - frozen admission bindings reject source, inventory, schema and unshipped-value mutations
  ---
  duration_ms: 19.390315
  type: 'test'
  ...
# Subtest: one frozen constant token never exempts another active pin or a copied controller
ok 46 - one frozen constant token never exempts another active pin or a copied controller
  ---
  duration_ms: 31.983643
  type: 'test'
  ...
# Subtest: reviewed policy projections retain historical hashes and reject helper and policy cuts
ok 47 - reviewed policy projections retain historical hashes and reject helper and policy cuts
  ---
  duration_ms: 62.94303
  type: 'test'
  ...
1..47
# tests 47
# suites 0
# pass 44
# fail 3
# cancelled 0
# skipped 0
# todo 0
# duration_ms 7754.756891
```

## Exact raw output

SHA-256: `ebd2bd4261c2d1b56ffe0ad18500a688a2651d0616049402c79ceebcd77792e0`.

```base64
VEFQIHZlcnNpb24gMTMKIyBTdWJ0ZXN0OiBzdXBwbGllciBzb3VyY2UgY29tcGFyaXNvbnMgcHJl
c2VydmUgZXhhY3QgZXZpZGVuY2Ugd2l0aG91dCBhZG1pdHRpbmcgYXJiaXRyYXJ5IG5ldmVyLXBp
bm5lZCByZWNlaXB0cwpvayAxIC0gc3VwcGxpZXIgc291cmNlIGNvbXBhcmlzb25zIHByZXNlcnZl
IGV4YWN0IGV2aWRlbmNlIHdpdGhvdXQgYWRtaXR0aW5nIGFyYml0cmFyeSBuZXZlci1waW5uZWQg
cmVjZWlwdHMKICAtLS0KICBkdXJhdGlvbl9tczogMTEuMDk2NDQ4CiAgdHlwZTogJ3Rlc3QnCiAg
Li4uCiMgU3VidGVzdDogdGhyZWUgZXhhY3QgaGlzdG9yaWNhbCBDVUkgb2NjdXJyZW5jZXMgYXJl
IHByZXZpb3VzLXBpbiByb2xlcywgbm90IGNvZGUtZmlsZSBleGVtcHRpb25zCm9rIDIgLSB0aHJl
ZSBleGFjdCBoaXN0b3JpY2FsIENVSSBvY2N1cnJlbmNlcyBhcmUgcHJldmlvdXMtcGluIHJvbGVz
LCBub3QgY29kZS1maWxlIGV4ZW1wdGlvbnMKICAtLS0KICBkdXJhdGlvbl9tczogOC4wNTQ4OTgK
ICB0eXBlOiAndGVzdCcKICAuLi4KIyBTdWJ0ZXN0OiBoaXN0b3JpY2FsIENVSSBzeW50YXgvY29u
dGV4dCBjYW5ub3QgYmUgYm9ycm93ZWQsIGR1cGxpY2F0ZWQsIHF1b3RlZCBvciByZWRpcmVjdGVk
IHRvIGN1cnJlbnQgdXNlCm9rIDMgLSBoaXN0b3JpY2FsIENVSSBzeW50YXgvY29udGV4dCBjYW5u
b3QgYmUgYm9ycm93ZWQsIGR1cGxpY2F0ZWQsIHF1b3RlZCBvciByZWRpcmVjdGVkIHRvIGN1cnJl
bnQgdXNlCiAgLS0tCiAgZHVyYXRpb25fbXM6IDEuNjQ4MDQ4CiAgdHlwZTogJ3Rlc3QnCiAgLi4u
CiMgU3VidGVzdDogY3VycmVudCBpbnB1dCB0b2tlbnMgcmVtYWluIHJlZCBiZXNpZGUgaGlzdG9y
aWNhbCByb2xlcyBhbmQgZXhwb3NlIGJyb2FkLWV4ZW1wdGlvbiBtdXRhbnRzCm9rIDQgLSBjdXJy
ZW50IGlucHV0IHRva2VucyByZW1haW4gcmVkIGJlc2lkZSBoaXN0b3JpY2FsIHJvbGVzIGFuZCBl
eHBvc2UgYnJvYWQtZXhlbXB0aW9uIG11dGFudHMKICAtLS0KICBkdXJhdGlvbl9tczogNi4zODQ5
MzYKICB0eXBlOiAndGVzdCcKICAuLi4KIyBTdWJ0ZXN0OiBoaXN0b3JpY2FsIEJvYXJkIHJvbGVz
IHJlcXVpcmUgZXhhY3QgcmV2aWV3ZWQgcHJvZHVjZXIsIHJlYWRlciBhbmQgcG9saWN5IHBvc2l0
aW9ucwpvayA1IC0gaGlzdG9yaWNhbCBCb2FyZCByb2xlcyByZXF1aXJlIGV4YWN0IHJldmlld2Vk
IHByb2R1Y2VyLCByZWFkZXIgYW5kIHBvbGljeSBwb3NpdGlvbnMKICAtLS0KICBkdXJhdGlvbl9t
czogNi42NTE1NgogIHR5cGU6ICd0ZXN0JwogIC4uLgojIFN1YnRlc3Q6IG9sZCBCb2FyZCBzb3Vy
Y2Ugcm9sZXMgbmV2ZXIgYWRtaXQgY3VycmVudCByb3V0aW5nLCBhbGlhc2VzLCBtb3ZlZCBzbG90
cyBvciBleHRyYSBsaXRlcmFscwpvayA2IC0gb2xkIEJvYXJkIHNvdXJjZSByb2xlcyBuZXZlciBh
ZG1pdCBjdXJyZW50IHJvdXRpbmcsIGFsaWFzZXMsIG1vdmVkIHNsb3RzIG9yIGV4dHJhIGxpdGVy
YWxzCiAgLS0tCiAgZHVyYXRpb25fbXM6IDIuNzkyNjY2CiAgdHlwZTogJ3Rlc3QnCiAgLi4uCiMg
U3VidGVzdDogaGlzdG9yaWNhbCBGNyBhbmQgRjggbWFwcyBzdGF5IGxpdGVyYWwgd2hpbGUgY3Vy
cmVudCBGOSB1c2VzIGV4YWN0IHN5bWJvbHMKb2sgNyAtIGhpc3RvcmljYWwgRjcgYW5kIEY4IG1h
cHMgc3RheSBsaXRlcmFsIHdoaWxlIGN1cnJlbnQgRjkgdXNlcyBleGFjdCBzeW1ib2xzCiAgLS0t
CiAgZHVyYXRpb25fbXM6IDQuNzY0NTgxCiAgdHlwZTogJ3Rlc3QnCiAgLi4uCiMgU3VidGVzdDog
dGhlIHByZXZpb3VzIEY3L0Y4IENVSSBwaW4gaXMgYWRtaXR0ZWQgb25seSBpbiB0aGUgZXhhY3Qg
bGl0ZXJhbCBGNy9GOCBtYXBzCm9rIDggLSB0aGUgcHJldmlvdXMgRjcvRjggQ1VJIHBpbiBpcyBh
ZG1pdHRlZCBvbmx5IGluIHRoZSBleGFjdCBsaXRlcmFsIEY3L0Y4IG1hcHMKICAtLS0KICBkdXJh
dGlvbl9tczogNC4yMDgzMDEKICB0eXBlOiAndGVzdCcKICAuLi4KIyBTdWJ0ZXN0OiByZXZpZXdl
ZCBzY2hlZHVsZXItdGVzdCBkZWx0YSByZWNvbnN0cnVjdHMgdGhlIG9yaWdpbmFsIGhpc3Rvcmlj
YWwgdGVzdCBieXRlcwpvayA5IC0gcmV2aWV3ZWQgc2NoZWR1bGVyLXRlc3QgZGVsdGEgcmVjb25z
dHJ1Y3RzIHRoZSBvcmlnaW5hbCBoaXN0b3JpY2FsIHRlc3QgYnl0ZXMKICAtLS0KICBkdXJhdGlv
bl9tczogMTkuMzE4Mzc4CiAgdHlwZTogJ3Rlc3QnCiAgLi4uCiMgU3VidGVzdDogcmV2aWV3ZWQg
Zml4dHVyZSBpbnZlcnNlIHJldGFpbnMgc2VhbGVkIGV4dGVudHMgYW5kIHJlamVjdHMgbWlzc2lu
ZyBkdXBsaWNhdGUgb3IgYWx0ZXJlZCBodW5rcwpvayAxMCAtIHJldmlld2VkIGZpeHR1cmUgaW52
ZXJzZSByZXRhaW5zIHNlYWxlZCBleHRlbnRzIGFuZCByZWplY3RzIG1pc3NpbmcgZHVwbGljYXRl
IG9yIGFsdGVyZWQgaHVua3MKICAtLS0KICBkdXJhdGlvbl9tczogNTcwLjUxNTU3NAogIHR5cGU6
ICd0ZXN0JwogIC4uLgojIFN1YnRlc3Q6IHJldmlld2VkIHJlcG9zaXRvcnkgaWRlbnRpdHkgcmVz
dG9yZXMgdGhlIGV4YWN0IGZvdXIgaGlzdG9yaWNhbCB3b3JrZmxvdyBndWFyZHMKb2sgMTEgLSBy
ZXZpZXdlZCByZXBvc2l0b3J5IGlkZW50aXR5IHJlc3RvcmVzIHRoZSBleGFjdCBmb3VyIGhpc3Rv
cmljYWwgd29ya2Zsb3cgZ3VhcmRzCiAgLS0tCiAgZHVyYXRpb25fbXM6IDEuNjQzMTYKICB0eXBl
OiAndGVzdCcKICAuLi4KIyBTdWJ0ZXN0OiByZXBvc2l0b3J5IGlkZW50aXR5IHByb2plY3Rpb24g
cmVqZWN0cyB3cm9uZyBvciBkaXNwbGFjZWQgZ3VhcmRzIGFuZCBwcmVzZXJ2ZXMgdW5yZWxhdGVk
IGJ5dGVzCm9rIDEyIC0gcmVwb3NpdG9yeSBpZGVudGl0eSBwcm9qZWN0aW9uIHJlamVjdHMgd3Jv
bmcgb3IgZGlzcGxhY2VkIGd1YXJkcyBhbmQgcHJlc2VydmVzIHVucmVsYXRlZCBieXRlcwogIC0t
LQogIGR1cmF0aW9uX21zOiA2LjgwNDI0CiAgdHlwZTogJ3Rlc3QnCiAgLi4uCiMgU3VidGVzdDog
cmVwb3NpdG9yeSBpZGVudGl0eSBzb3VyY2UgaW52ZXJzZSByZXRhaW5zIHNlYWxlZCBzdGFnZXMg
YW5kIHJlamVjdHMgaHVuayBtdXRhdGlvbnMKb2sgMTMgLSByZXBvc2l0b3J5IGlkZW50aXR5IHNv
dXJjZSBpbnZlcnNlIHJldGFpbnMgc2VhbGVkIHN0YWdlcyBhbmQgcmVqZWN0cyBodW5rIG11dGF0
aW9ucwogIC0tLQogIGR1cmF0aW9uX21zOiAxNTMuNTMwMzg5CiAgdHlwZTogJ3Rlc3QnCiAgLi4u
CiMgU3VidGVzdDogY29tcGxldGVkIHN0dWR5IHNjaGVkdWxlciBwcm9qZWN0aW9uIHJlamVjdHMg
cG9saWN5IGRyaWZ0IGFuZCByZXRhaW5zIHVucmVsYXRlZCBieXRlcwpvayAxNCAtIGNvbXBsZXRl
ZCBzdHVkeSBzY2hlZHVsZXIgcHJvamVjdGlvbiByZWplY3RzIHBvbGljeSBkcmlmdCBhbmQgcmV0
YWlucyB1bnJlbGF0ZWQgYnl0ZXMKICAtLS0KICBkdXJhdGlvbl9tczogMTQuMDQxODE4CiAgdHlw
ZTogJ3Rlc3QnCiAgLi4uCiMgU3VidGVzdDogcmV2aWV3ZWQgY3VycmVudCBib2RpZXMgcHJlc2Vy
dmUgdGhlIGZvdXIgb3JpZ2luYWwgaGlzdG9yaWNhbCBzb3VyY2UgcG9zaXRpb25zCm9rIDE1IC0g
cmV2aWV3ZWQgY3VycmVudCBib2RpZXMgcHJlc2VydmUgdGhlIGZvdXIgb3JpZ2luYWwgaGlzdG9y
aWNhbCBzb3VyY2UgcG9zaXRpb25zCiAgLS0tCiAgZHVyYXRpb25fbXM6IDk0MC4yMjUyNjkKICB0
eXBlOiAndGVzdCcKICAuLi4KIyBTdWJ0ZXN0OiB0aGUgc2NvcGVkIFdlRG8yIHBpbiBtYXRjaGVz
IHRoZSBhY3R1YWwgYnVuZGxlZCBzb3VyY2UgYW5kIGl0cyByZWNlaXB0Cm9rIDE2IC0gdGhlIHNj
b3BlZCBXZURvMiBwaW4gbWF0Y2hlcyB0aGUgYWN0dWFsIGJ1bmRsZWQgc291cmNlIGFuZCBpdHMg
cmVjZWlwdAogIC0tLQogIGR1cmF0aW9uX21zOiAyLjQwNzcxNAogIHR5cGU6ICd0ZXN0JwogIC4u
LgojIFN1YnRlc3Q6IFdlRG8yIHJlY2VpcHQgY29ycmVsYXRpb24gcmVqZWN0cyB3cm9uZyBpZGVu
dGl0eSwgbGVuZ3RocywgaGFzaGVzIGFuZCBzb3VyY2UgYnl0ZXMKb2sgMTcgLSBXZURvMiByZWNl
aXB0IGNvcnJlbGF0aW9uIHJlamVjdHMgd3JvbmcgaWRlbnRpdHksIGxlbmd0aHMsIGhhc2hlcyBh
bmQgc291cmNlIGJ5dGVzCiAgLS0tCiAgZHVyYXRpb25fbXM6IDEuMTk3MTc3CiAgdHlwZTogJ3Rl
c3QnCiAgLi4uCiMgU3VidGVzdDogdGhlIHBpbnMgZmlsZSBuYW1lcyB0aHJlZSBnbG9iYWwgcmVw
b3MgcGx1cyBleHBsaWNpdGx5IHNjb3BlZCBhcnRpZmFjdCBwaW5zCm9rIDE4IC0gdGhlIHBpbnMg
ZmlsZSBuYW1lcyB0aHJlZSBnbG9iYWwgcmVwb3MgcGx1cyBleHBsaWNpdGx5IHNjb3BlZCBhcnRp
ZmFjdCBwaW5zCiAgLS0tCiAgZHVyYXRpb25fbXM6IDAuMjg0MTE5CiAgdHlwZTogJ3Rlc3QnCiAg
Li4uCiMgU3VidGVzdDogdGhlIHByZXZpb3VzLXBpbiBoYWxmIGNhbiBzZWUgaGlzdG9yeTogdGhl
IHBpbnMgZmlsZSBoYXMgbW9yZSB0aGFuIG9uZSBjb21taXQgaGVyZQpvayAxOSAtIHRoZSBwcmV2
aW91cy1waW4gaGFsZiBjYW4gc2VlIGhpc3Rvcnk6IHRoZSBwaW5zIGZpbGUgaGFzIG1vcmUgdGhh
biBvbmUgY29tbWl0IGhlcmUKICAtLS0KICBkdXJhdGlvbl9tczogMC4wNzc3MDcKICB0eXBlOiAn
dGVzdCcKICAuLi4KIyBTdWJ0ZXN0OiBubyB0cmFja2VkIGZpbGUgb3V0c2lkZSBhIGhpc3Rvcnkg
cm9sZSBjYXJyaWVzIGEgdmVuZG9yZWQtcmVwbyBzaGEgb3RoZXIgdGhhbiB0aGUgY3VycmVudCBw
aW5zCm5vdCBvayAyMCAtIG5vIHRyYWNrZWQgZmlsZSBvdXRzaWRlIGEgaGlzdG9yeSByb2xlIGNh
cnJpZXMgYSB2ZW5kb3JlZC1yZXBvIHNoYSBvdGhlciB0aGFuIHRoZSBjdXJyZW50IHBpbnMKICAt
LS0KICBkdXJhdGlvbl9tczogNDM2OS4zMTA3MDIKICB0eXBlOiAndGVzdCcKICBsb2NhdGlvbjog
Jy93b3Jrc3BhY2Uvc2NyYXRjaC8zY2RiMTE3YjllMTMvYnJpY2t3cmlnaHQtc291cmNlLWd1YXJk
cy90ZXN0L3Bpbi1tb3ZlLWNoYWluLnRlc3QubWpzOjE0MzQ6MScKICBmYWlsdXJlVHlwZTogJ3Rl
c3RDb2RlRmFpbHVyZScKICBlcnJvcjogfC0KICAgIHN0YWxlIHZlbmRvcmVkLXJlcG8gc2hhKHMp
IGluIGEgZmlsZSB0aGF0IG11c3QgY2FycnkgdGhlIENVUlJFTlQgcGluIOKAlCByZWdlbmVyYXRl
IHRoZSBkb2N1bWVudCAob3IsIGlmIHRoZSBzaGEgaXMgYSBjaXRhdGlvbiwgdGhlIGZpbGUncyBy
b2xlIGlzIHdyb25nOiBzZWUgdGhlIGhlYWRlcik6CiAgICAgIHNjcmlwdHMvcmVhZC1pODAzODYt
aGRkLWd1aS1vcmlnaW5hbHMucHk6MzIgIDFjYmFlZWQzMiAgdGhlIHNiMy1jcmVhdG9yIHBpbiB1
bnRpbCBsaXRlIGM1NTU2ZWFiMiAoMjAyNi0xMS0xMik7IGN1cnJlbnQgc2IzLWNyZWF0b3IgcGlu
IGlzIGUyZDkwMjFlNwogICAgICBzY3JpcHRzL3JlYWQtaTgwMzg2LWhkZC1ndWktb3JpZ2luYWxz
LnB5OjMzICAxY2JhZWVkMzIgIHRoZSBzYjMtY3JlYXRvciBwaW4gdW50aWwgbGl0ZSBjNTU1NmVh
YjIgKDIwMjYtMTEtMTIpOyBjdXJyZW50IHNiMy1jcmVhdG9yIHBpbiBpcyBlMmQ5MDIxZTcKICAg
ICAgc2NyaXB0cy9yZWFkLWk4MDM4Ni1oZGQtZ3VpLW9yaWdpbmFscy5weTozNCAgMWNiYWVlZDMy
ICB0aGUgc2IzLWNyZWF0b3IgcGluIHVudGlsIGxpdGUgYzU1NTZlYWIyICgyMDI2LTExLTEyKTsg
Y3VycmVudCBzYjMtY3JlYXRvciBwaW4gaXMgZTJkOTAyMWU3CiAgICAgIHNjcmlwdHMvcmVhZC1p
ODAzODYtaGRkLWd1aS1vcmlnaW5hbHMucHk6MzYgIDhlNTNjMTYyMSAgdGhlIHNiMy1jcmVhdG9y
IHBpbiB1bnRpbCBsaXRlIDA0ZTlkZjNkOCAoMjAyNi0xMS0xNik7IGN1cnJlbnQgc2IzLWNyZWF0
b3IgcGluIGlzIGUyZDkwMjFlNwogICAgICBzY3JpcHRzL3J1bi1pODAzODYtaGRkLWd1aS1hY3R1
YWwucHk6NTYgIDFjYmFlZWQzMiAgdGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGM1NTU2
ZWFiMiAoMjAyNi0xMS0xMik7IGN1cnJlbnQgc2IzLWNyZWF0b3IgcGluIGlzIGUyZDkwMjFlNwog
ICAgICBzY3JpcHRzL3J1bi1pODAzODYtaGRkLWd1aS1hY3R1YWwucHk6NTcgIDFjYmFlZWQzMiAg
dGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGM1NTU2ZWFiMiAoMjAyNi0xMS0xMik7IGN1
cnJlbnQgc2IzLWNyZWF0b3IgcGluIGlzIGUyZDkwMjFlNwogICAgICBzY3JpcHRzL3J1bi1pODAz
ODYtaGRkLWd1aS1hY3R1YWwucHk6NTggIDFjYmFlZWQzMiAgdGhlIHNiMy1jcmVhdG9yIHBpbiB1
bnRpbCBsaXRlIGM1NTU2ZWFiMiAoMjAyNi0xMS0xMik7IGN1cnJlbnQgc2IzLWNyZWF0b3IgcGlu
IGlzIGUyZDkwMjFlNwogICAgICBzY3JpcHRzL3J1bi1pODAzODYtaGRkLWd1aS1hY3R1YWwucHk6
NjAgIDhlNTNjMTYyMSAgdGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIDA0ZTlkZjNkOCAo
MjAyNi0xMS0xNik7IGN1cnJlbnQgc2IzLWNyZWF0b3IgcGluIGlzIGUyZDkwMjFlNwogICAgICB0
ZXN0L2xlZ28tc3Bpa2Utcm91bmR0cmlwLnRlc3QubWpzOjM4MiAgYjhhOGYwYjM5ICB0aGUgc2Iz
LWNyZWF0b3IgcGluIHVudGlsIGxpdGUgZGNhYTEwZWUyICgyMDI2LTExLTI4KTsgY3VycmVudCBz
YjMtY3JlYXRvciBwaW4gaXMgZTJkOTAyMWU3CiAgICAgIHRlc3QvcGluLW1vdmUtY2hhaW4udGVz
dC5tanM6MTI3ICAxY2JhZWVkMzIgIHRoZSBzYjMtY3JlYXRvciBwaW4gdW50aWwgbGl0ZSBjNTU1
NmVhYjIgKDIwMjYtMTEtMTIpOyBjdXJyZW50IHNiMy1jcmVhdG9yIHBpbiBpcyBlMmQ5MDIxZTcK
ICAgICAgdGVzdC9waW4tbW92ZS1jaGFpbi50ZXN0Lm1qczoxMjkgIGI4YThmMGIzOSAgdGhlIHNi
My1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGRjYWExMGVlMiAoMjAyNi0xMS0yOCk7IGN1cnJlbnQg
c2IzLWNyZWF0b3IgcGluIGlzIGUyZDkwMjFlNwogICAgICB0ZXN0L3Bpbi1tb3ZlLWNoYWluLnRl
c3QubWpzOjEzMSAgOGU1M2MxNjIxICB0aGUgc2IzLWNyZWF0b3IgcGluIHVudGlsIGxpdGUgMDRl
OWRmM2Q4ICgyMDI2LTExLTE2KTsgY3VycmVudCBzYjMtY3JlYXRvciBwaW4gaXMgZTJkOTAyMWU3
CiAgICArIGFjdHVhbCAtIGV4cGVjdGVkCiAgICAKICAgICsgWwogICAgKyAgIHsKICAgICsgICAg
IGZpbGU6ICdzY3JpcHRzL3JlYWQtaTgwMzg2LWhkZC1ndWktb3JpZ2luYWxzLnB5JywKICAgICsg
ICAgIGxpbmU6IDMyLAogICAgKyAgICAgcmVwbzogJ3NiMy1jcmVhdG9yJywKICAgICsgICAgIHNo
YTogJzFjYmFlZWQzMjVmNWE4OTBlNDNiNzhhNDIxMWFjYWU4ZjgwMWYyZDInLAogICAgKyAgICAg
d2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGM1NTU2ZWFiMiAoMjAyNi0xMS0x
MiknCiAgICArICAgfSwKICAgICsgICB7CiAgICArICAgICBmaWxlOiAnc2NyaXB0cy9yZWFkLWk4
MDM4Ni1oZGQtZ3VpLW9yaWdpbmFscy5weScsCiAgICArICAgICBsaW5lOiAzMywKICAgICsgICAg
IHJlcG86ICdzYjMtY3JlYXRvcicsCiAgICArICAgICBzaGE6ICcxY2JhZWVkMzI1ZjVhODkwZTQz
Yjc4YTQyMTFhY2FlOGY4MDFmMmQyJywKICAgICsgICAgIHdhczogJ3RoZSBzYjMtY3JlYXRvciBw
aW4gdW50aWwgbGl0ZSBjNTU1NmVhYjIgKDIwMjYtMTEtMTIpJwogICAgKyAgIH0sCiAgICArICAg
ewogICAgKyAgICAgZmlsZTogJ3NjcmlwdHMvcmVhZC1pODAzODYtaGRkLWd1aS1vcmlnaW5hbHMu
cHknLAogICAgKyAgICAgbGluZTogMzQsCiAgICArICAgICByZXBvOiAnc2IzLWNyZWF0b3InLAog
ICAgKyAgICAgc2hhOiAnMWNiYWVlZDMyNWY1YTg5MGU0M2I3OGE0MjExYWNhZThmODAxZjJkMics
CiAgICArICAgICB3YXM6ICd0aGUgc2IzLWNyZWF0b3IgcGluIHVudGlsIGxpdGUgYzU1NTZlYWIy
ICgyMDI2LTExLTEyKScKICAgICsgICB9LAogICAgKyAgIHsKICAgICsgICAgIGZpbGU6ICdzY3Jp
cHRzL3JlYWQtaTgwMzg2LWhkZC1ndWktb3JpZ2luYWxzLnB5JywKICAgICsgICAgIGxpbmU6IDM2
LAogICAgKyAgICAgcmVwbzogJ3NiMy1jcmVhdG9yJywKICAgICsgICAgIHNoYTogJzhlNTNjMTYy
MWExYjllZWI0MmUwNTY1Zjk4N2M0YzQ3YWI1OTg5NjEnLAogICAgKyAgICAgd2FzOiAndGhlIHNi
My1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIDA0ZTlkZjNkOCAoMjAyNi0xMS0xNiknCiAgICArICAg
fSwKICAgICsgICB7CiAgICArICAgICBmaWxlOiAnc2NyaXB0cy9ydW4taTgwMzg2LWhkZC1ndWkt
YWN0dWFsLnB5JywKICAgICsgICAgIGxpbmU6IDU2LAogICAgKyAgICAgcmVwbzogJ3NiMy1jcmVh
dG9yJywKICAgICsgICAgIHNoYTogJzFjYmFlZWQzMjVmNWE4OTBlNDNiNzhhNDIxMWFjYWU4Zjgw
MWYyZDInLAogICAgKyAgICAgd2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGM1
NTU2ZWFiMiAoMjAyNi0xMS0xMiknCiAgICArICAgfSwKICAgICsgICB7CiAgICArICAgICBmaWxl
OiAnc2NyaXB0cy9ydW4taTgwMzg2LWhkZC1ndWktYWN0dWFsLnB5JywKICAgICsgICAgIGxpbmU6
IDU3LAogICAgKyAgICAgcmVwbzogJ3NiMy1jcmVhdG9yJywKICAgICsgICAgIHNoYTogJzFjYmFl
ZWQzMjVmNWE4OTBlNDNiNzhhNDIxMWFjYWU4ZjgwMWYyZDInLAogICAgKyAgICAgd2FzOiAndGhl
IHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGM1NTU2ZWFiMiAoMjAyNi0xMS0xMiknCiAgICAr
ICAgfSwKICAgICsgICB7CiAgICArICAgICBmaWxlOiAnc2NyaXB0cy9ydW4taTgwMzg2LWhkZC1n
dWktYWN0dWFsLnB5JywKICAgICsgICAgIGxpbmU6IDU4LAogICAgKyAgICAgcmVwbzogJ3NiMy1j
cmVhdG9yJywKICAgICsgICAgIHNoYTogJzFjYmFlZWQzMjVmNWE4OTBlNDNiNzhhNDIxMWFjYWU4
ZjgwMWYyZDInLAogICAgKyAgICAgd2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRl
IGM1NTU2ZWFiMiAoMjAyNi0xMS0xMiknCiAgICArICAgfSwKICAgICsgICB7CiAgICArICAgICBm
aWxlOiAnc2NyaXB0cy9ydW4taTgwMzg2LWhkZC1ndWktYWN0dWFsLnB5JywKICAgICsgICAgIGxp
bmU6IDYwLAogICAgKyAgICAgcmVwbzogJ3NiMy1jcmVhdG9yJywKICAgICsgICAgIHNoYTogJzhl
NTNjMTYyMWExYjllZWI0MmUwNTY1Zjk4N2M0YzQ3YWI1OTg5NjEnLAogICAgKyAgICAgd2FzOiAn
dGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIDA0ZTlkZjNkOCAoMjAyNi0xMS0xNiknCiAg
ICArICAgfSwKICAgICsgICB7CiAgICArICAgICBmaWxlOiAndGVzdC9sZWdvLXNwaWtlLXJvdW5k
dHJpcC50ZXN0Lm1qcycsCiAgICArICAgICBsaW5lOiAzODIsCiAgICArICAgICByZXBvOiAnc2Iz
LWNyZWF0b3InLAogICAgKyAgICAgc2hhOiAnYjhhOGYwYjM5ZWMyNGE1ZTZkYWYwYWIwOGI0ZWUz
OTc5ZGI3MTc5YScsCiAgICArICAgICB3YXM6ICd0aGUgc2IzLWNyZWF0b3IgcGluIHVudGlsIGxp
dGUgZGNhYTEwZWUyICgyMDI2LTExLTI4KScKICAgICsgICB9LAogICAgKyAgIHsKICAgICsgICAg
IGZpbGU6ICd0ZXN0L3Bpbi1tb3ZlLWNoYWluLnRlc3QubWpzJywKICAgICsgICAgIGxpbmU6IDEy
NywKICAgICsgICAgIHJlcG86ICdzYjMtY3JlYXRvcicsCiAgICArICAgICBzaGE6ICcxY2JhZWVk
MzI1ZjVhODkwZTQzYjc4YTQyMTFhY2FlOGY4MDFmMmQyJywKICAgICsgICAgIHdhczogJ3RoZSBz
YjMtY3JlYXRvciBwaW4gdW50aWwgbGl0ZSBjNTU1NmVhYjIgKDIwMjYtMTEtMTIpJwogICAgKyAg
IH0sCiAgICArICAgewogICAgKyAgICAgZmlsZTogJ3Rlc3QvcGluLW1vdmUtY2hhaW4udGVzdC5t
anMnLAogICAgKyAgICAgbGluZTogMTI5LAogICAgKyAgICAgcmVwbzogJ3NiMy1jcmVhdG9yJywK
ICAgICsgICAgIHNoYTogJ2I4YThmMGIzOWVjMjRhNWU2ZGFmMGFiMDhiNGVlMzk3OWRiNzE3OWEn
LAogICAgKyAgICAgd2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGRjYWExMGVl
MiAoMjAyNi0xMS0yOCknCiAgICArICAgfSwKICAgICsgICB7CiAgICArICAgICBmaWxlOiAndGVz
dC9waW4tbW92ZS1jaGFpbi50ZXN0Lm1qcycsCiAgICArICAgICBsaW5lOiAxMzEsCiAgICArICAg
ICByZXBvOiAnc2IzLWNyZWF0b3InLAogICAgKyAgICAgc2hhOiAnOGU1M2MxNjIxYTFiOWVlYjQy
ZTA1NjVmOTg3YzRjNDdhYjU5ODk2MScsCiAgICArICAgICB3YXM6ICd0aGUgc2IzLWNyZWF0b3Ig
cGluIHVudGlsIGxpdGUgMDRlOWRmM2Q4ICgyMDI2LTExLTE2KScKICAgICsgICB9CiAgICArIF0K
ICAgIC0gW10KICAgIAogIGNvZGU6ICdFUlJfQVNTRVJUSU9OJwogIG5hbWU6ICdBc3NlcnRpb25F
cnJvcicKICBleHBlY3RlZDoKICBhY3R1YWw6CiAgICAwOgogICAgICBmaWxlOiAnc2NyaXB0cy9y
ZWFkLWk4MDM4Ni1oZGQtZ3VpLW9yaWdpbmFscy5weScKICAgICAgbGluZTogMzIKICAgICAgc2hh
OiAnMWNiYWVlZDMyNWY1YTg5MGU0M2I3OGE0MjExYWNhZThmODAxZjJkMicKICAgICAgcmVwbzog
J3NiMy1jcmVhdG9yJwogICAgICB3YXM6ICd0aGUgc2IzLWNyZWF0b3IgcGluIHVudGlsIGxpdGUg
YzU1NTZlYWIyICgyMDI2LTExLTEyKScKICAgIDE6CiAgICAgIGZpbGU6ICdzY3JpcHRzL3JlYWQt
aTgwMzg2LWhkZC1ndWktb3JpZ2luYWxzLnB5JwogICAgICBsaW5lOiAzMwogICAgICBzaGE6ICcx
Y2JhZWVkMzI1ZjVhODkwZTQzYjc4YTQyMTFhY2FlOGY4MDFmMmQyJwogICAgICByZXBvOiAnc2Iz
LWNyZWF0b3InCiAgICAgIHdhczogJ3RoZSBzYjMtY3JlYXRvciBwaW4gdW50aWwgbGl0ZSBjNTU1
NmVhYjIgKDIwMjYtMTEtMTIpJwogICAgMjoKICAgICAgZmlsZTogJ3NjcmlwdHMvcmVhZC1pODAz
ODYtaGRkLWd1aS1vcmlnaW5hbHMucHknCiAgICAgIGxpbmU6IDM0CiAgICAgIHNoYTogJzFjYmFl
ZWQzMjVmNWE4OTBlNDNiNzhhNDIxMWFjYWU4ZjgwMWYyZDInCiAgICAgIHJlcG86ICdzYjMtY3Jl
YXRvcicKICAgICAgd2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGM1NTU2ZWFi
MiAoMjAyNi0xMS0xMiknCiAgICAzOgogICAgICBmaWxlOiAnc2NyaXB0cy9yZWFkLWk4MDM4Ni1o
ZGQtZ3VpLW9yaWdpbmFscy5weScKICAgICAgbGluZTogMzYKICAgICAgc2hhOiAnOGU1M2MxNjIx
YTFiOWVlYjQyZTA1NjVmOTg3YzRjNDdhYjU5ODk2MScKICAgICAgcmVwbzogJ3NiMy1jcmVhdG9y
JwogICAgICB3YXM6ICd0aGUgc2IzLWNyZWF0b3IgcGluIHVudGlsIGxpdGUgMDRlOWRmM2Q4ICgy
MDI2LTExLTE2KScKICAgIDQ6CiAgICAgIGZpbGU6ICdzY3JpcHRzL3J1bi1pODAzODYtaGRkLWd1
aS1hY3R1YWwucHknCiAgICAgIGxpbmU6IDU2CiAgICAgIHNoYTogJzFjYmFlZWQzMjVmNWE4OTBl
NDNiNzhhNDIxMWFjYWU4ZjgwMWYyZDInCiAgICAgIHJlcG86ICdzYjMtY3JlYXRvcicKICAgICAg
d2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGM1NTU2ZWFiMiAoMjAyNi0xMS0x
MiknCiAgICA1OgogICAgICBmaWxlOiAnc2NyaXB0cy9ydW4taTgwMzg2LWhkZC1ndWktYWN0dWFs
LnB5JwogICAgICBsaW5lOiA1NwogICAgICBzaGE6ICcxY2JhZWVkMzI1ZjVhODkwZTQzYjc4YTQy
MTFhY2FlOGY4MDFmMmQyJwogICAgICByZXBvOiAnc2IzLWNyZWF0b3InCiAgICAgIHdhczogJ3Ro
ZSBzYjMtY3JlYXRvciBwaW4gdW50aWwgbGl0ZSBjNTU1NmVhYjIgKDIwMjYtMTEtMTIpJwogICAg
NjoKICAgICAgZmlsZTogJ3NjcmlwdHMvcnVuLWk4MDM4Ni1oZGQtZ3VpLWFjdHVhbC5weScKICAg
ICAgbGluZTogNTgKICAgICAgc2hhOiAnMWNiYWVlZDMyNWY1YTg5MGU0M2I3OGE0MjExYWNhZThm
ODAxZjJkMicKICAgICAgcmVwbzogJ3NiMy1jcmVhdG9yJwogICAgICB3YXM6ICd0aGUgc2IzLWNy
ZWF0b3IgcGluIHVudGlsIGxpdGUgYzU1NTZlYWIyICgyMDI2LTExLTEyKScKICAgIDc6CiAgICAg
IGZpbGU6ICdzY3JpcHRzL3J1bi1pODAzODYtaGRkLWd1aS1hY3R1YWwucHknCiAgICAgIGxpbmU6
IDYwCiAgICAgIHNoYTogJzhlNTNjMTYyMWExYjllZWI0MmUwNTY1Zjk4N2M0YzQ3YWI1OTg5NjEn
CiAgICAgIHJlcG86ICdzYjMtY3JlYXRvcicKICAgICAgd2FzOiAndGhlIHNiMy1jcmVhdG9yIHBp
biB1bnRpbCBsaXRlIDA0ZTlkZjNkOCAoMjAyNi0xMS0xNiknCiAgICA4OgogICAgICBmaWxlOiAn
dGVzdC9sZWdvLXNwaWtlLXJvdW5kdHJpcC50ZXN0Lm1qcycKICAgICAgbGluZTogMzgyCiAgICAg
IHNoYTogJ2I4YThmMGIzOWVjMjRhNWU2ZGFmMGFiMDhiNGVlMzk3OWRiNzE3OWEnCiAgICAgIHJl
cG86ICdzYjMtY3JlYXRvcicKICAgICAgd2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBs
aXRlIGRjYWExMGVlMiAoMjAyNi0xMS0yOCknCiAgICA5OgogICAgICBmaWxlOiAndGVzdC9waW4t
bW92ZS1jaGFpbi50ZXN0Lm1qcycKICAgICAgbGluZTogMTI3CiAgICAgIHNoYTogJzFjYmFlZWQz
MjVmNWE4OTBlNDNiNzhhNDIxMWFjYWU4ZjgwMWYyZDInCiAgICAgIHJlcG86ICdzYjMtY3JlYXRv
cicKICAgICAgd2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGM1NTU2ZWFiMiAo
MjAyNi0xMS0xMiknCiAgICAxMDoKICAgICAgZmlsZTogJ3Rlc3QvcGluLW1vdmUtY2hhaW4udGVz
dC5tanMnCiAgICAgIGxpbmU6IDEyOQogICAgICBzaGE6ICdiOGE4ZjBiMzllYzI0YTVlNmRhZjBh
YjA4YjRlZTM5NzlkYjcxNzlhJwogICAgICByZXBvOiAnc2IzLWNyZWF0b3InCiAgICAgIHdhczog
J3RoZSBzYjMtY3JlYXRvciBwaW4gdW50aWwgbGl0ZSBkY2FhMTBlZTIgKDIwMjYtMTEtMjgpJwog
ICAgMTE6CiAgICAgIGZpbGU6ICd0ZXN0L3Bpbi1tb3ZlLWNoYWluLnRlc3QubWpzJwogICAgICBs
aW5lOiAxMzEKICAgICAgc2hhOiAnOGU1M2MxNjIxYTFiOWVlYjQyZTA1NjVmOTg3YzRjNDdhYjU5
ODk2MScKICAgICAgcmVwbzogJ3NiMy1jcmVhdG9yJwogICAgICB3YXM6ICd0aGUgc2IzLWNyZWF0
b3IgcGluIHVudGlsIGxpdGUgMDRlOWRmM2Q4ICgyMDI2LTExLTE2KScKICBvcGVyYXRvcjogJ2Rl
ZXBTdHJpY3RFcXVhbCcKICBzdGFjazogfC0KICAgIFRlc3RDb250ZXh0Ljxhbm9ueW1vdXM+IChm
aWxlOi8vL3dvcmtzcGFjZS9zY3JhdGNoLzNjZGIxMTdiOWUxMy9icmlja3dyaWdodC1zb3VyY2Ut
Z3VhcmRzL3Rlc3QvcGluLW1vdmUtY2hhaW4udGVzdC5tanM6MTQ1OToxMikKICAgIFRlc3QucnVu
SW5Bc3luY1Njb3BlIChub2RlOmFzeW5jX2hvb2tzOjIyNzoxNCkKICAgIFRlc3QucnVuIChub2Rl
OmludGVybmFsL3Rlc3RfcnVubmVyL3Rlc3Q6MTQwMjoyNSkKICAgIFRlc3QucHJvY2Vzc1BlbmRp
bmdTdWJ0ZXN0cyAobm9kZTppbnRlcm5hbC90ZXN0X3J1bm5lci90ZXN0Ojk3NDoxOCkKICAgIFRl
c3QucG9zdFJ1biAobm9kZTppbnRlcm5hbC90ZXN0X3J1bm5lci90ZXN0OjE1NDI6MTkpCiAgICBU
ZXN0LnJ1biAobm9kZTppbnRlcm5hbC90ZXN0X3J1bm5lci90ZXN0OjE0Njc6MTIpCiAgICBhc3lu
YyBUZXN0LnByb2Nlc3NQZW5kaW5nU3VidGVzdHMgKG5vZGU6aW50ZXJuYWwvdGVzdF9ydW5uZXIv
dGVzdDo5NzQ6NykKICAuLi4KIyBqdWRnZWQgMTQ2NTIgZmlsZXMgKDE1MSByZWNlaXB0cywgd2hp
Y2ggbWF5IGFsc28gY2FycnkgYSBwcmV2aW91cyBwaW4pOyBza2lwcGVkIDc2NDggYnkgcm9sZSAo
bGVkZ2VycywgZG9jcyBwcm9zZSwgcGFja2FnZXMvKSBhbmQgMCB1bnJlYWRhYmxlCiMgU3VidGVz
dDogdGhlIHJlcG8taGlzdG9yeSBoYWxmIHJhbiwgb3Igc2F5cyBieSBuYW1lIHRoYXQgaXQgY291
bGQgbm90Cm9rIDIxIC0gdGhlIHJlcG8taGlzdG9yeSBoYWxmIHJhbiwgb3Igc2F5cyBieSBuYW1l
IHRoYXQgaXQgY291bGQgbm90CiAgLS0tCiAgZHVyYXRpb25fbXM6IDAuMjAyNjE1CiAgdHlwZTog
J3Rlc3QnCiAgLi4uCiMgU3VidGVzdDogYSBwcmV2aW91cyBwaW4gcGxhbnRlZCBpbiBhIGdlbmVy
YXRlZCBkb2N1bWVudCBpcyByZWQsIG5hbWluZyB0aGUgZmlsZSwgdGhlIHNoYSBhbmQgd2hpY2gg
cGluIGl0IHdhcwpvayAyMiAtIGEgcHJldmlvdXMgcGluIHBsYW50ZWQgaW4gYSBnZW5lcmF0ZWQg
ZG9jdW1lbnQgaXMgcmVkLCBuYW1pbmcgdGhlIGZpbGUsIHRoZSBzaGEgYW5kIHdoaWNoIHBpbiBp
dCB3YXMKICAtLS0KICBkdXJhdGlvbl9tczogMC40NTA4NzEKICB0eXBlOiAndGVzdCcKICAuLi4K
IyBTdWJ0ZXN0OiB0aGUgc2FtZSBzaGEgaW4gYSBsZWRnZXIsIGluIGRvY3MgcHJvc2UsIG9yIG9u
IGEgY29tbWVudCBsaW5lIGlzIGhpc3RvcnkgYW5kIGlzIG5vdCByZXBvcnRlZApvayAyMyAtIHRo
ZSBzYW1lIHNoYSBpbiBhIGxlZGdlciwgaW4gZG9jcyBwcm9zZSwgb3Igb24gYSBjb21tZW50IGxp
bmUgaXMgaGlzdG9yeSBhbmQgaXMgbm90IHJlcG9ydGVkCiAgLS0tCiAgZHVyYXRpb25fbXM6IDAu
MjMxNgogIHR5cGU6ICd0ZXN0JwogIC4uLgojIFN1YnRlc3Q6IGEgcmVjZWlwdCBrZWVwcyB0aGUg
cHJldmlvdXMgcGluIGl0IHdhcyBtZWFzdXJlZCBhdDsgdGhlIHNhbWUgc2hhIG91dHNpZGUgYSBy
ZWNlaXB0IGlzIHN0aWxsIHJlZApvayAyNCAtIGEgcmVjZWlwdCBrZWVwcyB0aGUgcHJldmlvdXMg
cGluIGl0IHdhcyBtZWFzdXJlZCBhdDsgdGhlIHNhbWUgc2hhIG91dHNpZGUgYSByZWNlaXB0IGlz
IHN0aWxsIHJlZAogIC0tLQogIGR1cmF0aW9uX21zOiAwLjQwMDUyNAogIHR5cGU6ICd0ZXN0Jwog
IC4uLgojIFN1YnRlc3Q6IGEgcmVjZWlwdCBzdGlsbCBtYXkgbm90IGNhcnJ5IGEgdmVuZG9yZWQt
cmVwbyBjb21taXQgdGhhdCB3YXMgbmV2ZXIgYSBwaW4Kb2sgMjUgLSBhIHJlY2VpcHQgc3RpbGwg
bWF5IG5vdCBjYXJyeSBhIHZlbmRvcmVkLXJlcG8gY29tbWl0IHRoYXQgd2FzIG5ldmVyIGEgcGlu
CiAgLS0tCiAgZHVyYXRpb25fbXM6IDEuNDQxNDY2CiAgdHlwZTogJ3Rlc3QnCiAgLi4uCiMgU3Vi
dGVzdDogdGhlIHByb3ZlbmFuY2UgbWFuaWZlc3Q6IGxhc3RUb3VjaGVkQnkuc2hhIGlzIGV4ZW1w
dCBieSByb2xlLCBhbnkgb3RoZXIgbm9uLXBpbiBzaGEgaXMgbm90Cm9rIDI2IC0gdGhlIHByb3Zl
bmFuY2UgbWFuaWZlc3Q6IGxhc3RUb3VjaGVkQnkuc2hhIGlzIGV4ZW1wdCBieSByb2xlLCBhbnkg
b3RoZXIgbm9uLXBpbiBzaGEgaXMgbm90CiAgLS0tCiAgZHVyYXRpb25fbXM6IDAuMzY1MDIxCiAg
dHlwZTogJ3Rlc3QnCiAgLi4uCiMgU3VidGVzdDogdGhlIHByZXZpb3VzLXBpbiBwYXJzZXIgcmVh
ZHMgdGhlIGRpZmYgc2hhcGUgZ2l0IHByaW50cywgYW5kIGlnbm9yZXMgZXZlcnl0aGluZyBlbHNl
Cm9rIDI3IC0gdGhlIHByZXZpb3VzLXBpbiBwYXJzZXIgcmVhZHMgdGhlIGRpZmYgc2hhcGUgZ2l0
IHByaW50cywgYW5kIGlnbm9yZXMgZXZlcnl0aGluZyBlbHNlCiAgLS0tCiAgZHVyYXRpb25fbXM6
IDAuMTM4NDk5CiAgdHlwZTogJ3Rlc3QnCiAgLi4uCiMgU3VidGVzdDogZ2xvYmFsIHByZXZpb3Vz
LXBpbiBwYXJzaW5nIGV4Y2x1ZGVzIHNjb3BlZCBmbGFzaGVyIGhpc3RvcnkgYXQgdGhlIHBhcnNp
bmcgYm91bmRhcnkKb2sgMjggLSBnbG9iYWwgcHJldmlvdXMtcGluIHBhcnNpbmcgZXhjbHVkZXMg
c2NvcGVkIGZsYXNoZXIgaGlzdG9yeSBhdCB0aGUgcGFyc2luZyBib3VuZGFyeQogIC0tLQogIGR1
cmF0aW9uX21zOiAwLjE5ODA5OQogIHR5cGU6ICd0ZXN0JwogIC4uLgojIFN1YnRlc3Q6IGEgUkVG
T1JNQVQgb2YgdGhlIHBpbnMgZmlsZSBkb2VzIG5vdCBpbnZlbnQgcHJldmlvdXMgcGlucyBmb3Ig
cGlucyB0aGF0IG5ldmVyIG1vdmVkCm9rIDI5IC0gYSBSRUZPUk1BVCBvZiB0aGUgcGlucyBmaWxl
IGRvZXMgbm90IGludmVudCBwcmV2aW91cyBwaW5zIGZvciBwaW5zIHRoYXQgbmV2ZXIgbW92ZWQK
ICAtLS0KICBkdXJhdGlvbl9tczogMC4xODg5MzUKICB0eXBlOiAndGVzdCcKICAuLi4KIyBTdWJ0
ZXN0OiB0aGUgcGlucyBmaWxlIGtlZXBzIHRoZSBpbmRlbnRhdGlvbiBpdHMgb3duIGhpc3Rvcnkg
aXMgZGlmZmVkIGFnYWluc3QKb2sgMzAgLSB0aGUgcGlucyBmaWxlIGtlZXBzIHRoZSBpbmRlbnRh
dGlvbiBpdHMgb3duIGhpc3RvcnkgaXMgZGlmZmVkIGFnYWluc3QKICAtLS0KICBkdXJhdGlvbl9t
czogMC4xMDE5NDQKICB0eXBlOiAndGVzdCcKICAuLi4KIyBTdWJ0ZXN0OiBhbiBvcmlnaW5hbCBt
b2RlbC1zb3VyY2UgUkVBRE1FIHJldGFpbnMgaXRzIGFjdHVhbCBoaXN0b3JpY2FsIG1lYXN1cmVt
ZW50IHBpbgpvayAzMSAtIGFuIG9yaWdpbmFsIG1vZGVsLXNvdXJjZSBSRUFETUUgcmV0YWlucyBp
dHMgYWN0dWFsIGhpc3RvcmljYWwgbWVhc3VyZW1lbnQgcGluCiAgLS0tCiAgZHVyYXRpb25fbXM6
IDAuNjcyMTI1CiAgdHlwZTogJ3Rlc3QnCiAgLi4uCiMgU3VidGVzdDogb3JpZ2luYWwgc291cmNl
IFJFQURNRSByZWNlaXB0cyBzdGlsbCByZWplY3QgbmV2ZXItcGlubmVkIHN1cHBsaWVyIGNvbW1p
dHMKb2sgMzIgLSBvcmlnaW5hbCBzb3VyY2UgUkVBRE1FIHJlY2VpcHRzIHN0aWxsIHJlamVjdCBu
ZXZlci1waW5uZWQgc3VwcGxpZXIgY29tbWl0cwogIC0tLQogIGR1cmF0aW9uX21zOiAxLjYxMDk2
MQogIHR5cGU6ICd0ZXN0JwogIC4uLgojIFN1YnRlc3Q6IHRoZSBjYXB0dXJlZCBDcm9zc2dsaWRl
IHByb3ZlbmFuY2Uga2VlcHMgaXRzIGFjdHVhbCBoaXN0b3JpY2FsIGNvbXBpbGVyIHBpbgpvayAz
MyAtIHRoZSBjYXB0dXJlZCBDcm9zc2dsaWRlIHByb3ZlbmFuY2Uga2VlcHMgaXRzIGFjdHVhbCBo
aXN0b3JpY2FsIGNvbXBpbGVyIHBpbgogIC0tLQogIGR1cmF0aW9uX21zOiAwLjQ1ODQ3MgogIHR5
cGU6ICd0ZXN0JwogIC4uLgojIFN1YnRlc3Q6IHRoZSBjYXB0dXJlZCBDcm9zc2dsaWRlIHByb3Zl
bmFuY2Ugc3RpbGwgcmVqZWN0cyBhIG5ldmVyLXBpbm5lZCBzdXBwbGllciBjb21taXQKb2sgMzQg
LSB0aGUgY2FwdHVyZWQgQ3Jvc3NnbGlkZSBwcm92ZW5hbmNlIHN0aWxsIHJlamVjdHMgYSBuZXZl
ci1waW5uZWQgc3VwcGxpZXIgY29tbWl0CiAgLS0tCiAgZHVyYXRpb25fbXM6IDIuNDA0MTg5CiAg
dHlwZTogJ3Rlc3QnCiAgLi4uCiMgU3VidGVzdDogY2FwdHVyZWQgUmVzb25hbmNlIHNvdXJjZSBy
ZWNlaXB0cyBwcmVzZXJ2ZSBhY3R1YWwgb2xkIHBpbnMgYnV0IHJlZnVzZSBpbnZlbnRlZCBzdXBw
bGllciBjb21taXRzCm9rIDM1IC0gY2FwdHVyZWQgUmVzb25hbmNlIHNvdXJjZSByZWNlaXB0cyBw
cmVzZXJ2ZSBhY3R1YWwgb2xkIHBpbnMgYnV0IHJlZnVzZSBpbnZlbnRlZCBzdXBwbGllciBjb21t
aXRzCiAgLS0tCiAgZHVyYXRpb25fbXM6IDEuNjE0MzU3CiAgdHlwZTogJ3Rlc3QnCiAgLi4uCiMg
U3VidGVzdDogYSBCb2FyZCBwaW4gYWR2YW5jZSBwcmVzZXJ2ZXMgb25seSBleGFjdCBzZWFsZWQg
RjEwIHBvc2l0aW9ucwpvayAzNiAtIGEgQm9hcmQgcGluIGFkdmFuY2UgcHJlc2VydmVzIG9ubHkg
ZXhhY3Qgc2VhbGVkIEYxMCBwb3NpdGlvbnMKICAtLS0KICBkdXJhdGlvbl9tczogNjY0LjQxNTEy
NAogIHR5cGU6ICd0ZXN0JwogIC4uLgojIFN1YnRlc3Q6IEYxMCBrZWVwcyBldmVyeSBjb25zdW1l
ZCBzdXBwbGllciBwb3NpdGlvbiBoaXN0b3JpY2FsIGFuZCBldmVyeSBuZXcgaW5wdXQgY3VycmVu
dApvayAzNyAtIEYxMCBrZWVwcyBldmVyeSBjb25zdW1lZCBzdXBwbGllciBwb3NpdGlvbiBoaXN0
b3JpY2FsIGFuZCBldmVyeSBuZXcgaW5wdXQgY3VycmVudAogIC0tLQogIGR1cmF0aW9uX21zOiAz
Ljc5NDg0OAogIHR5cGU6ICd0ZXN0JwogIC4uLgojIFN1YnRlc3Q6IGxpdmUgU0IzIHN0YXlzIGN1
cnJlbnQgd2hpbGUgc2VhbGVkIEYxMCBhbmQgZWFybGllciBlcG9jaHMga2VlcCBvbmx5IGV4YWN0
IGhpc3RvcmljYWwgcG9zaXRpb25zCm5vdCBvayAzOCAtIGxpdmUgU0IzIHN0YXlzIGN1cnJlbnQg
d2hpbGUgc2VhbGVkIEYxMCBhbmQgZWFybGllciBlcG9jaHMga2VlcCBvbmx5IGV4YWN0IGhpc3Rv
cmljYWwgcG9zaXRpb25zCiAgLS0tCiAgZHVyYXRpb25fbXM6IDAuMzE2MzA3CiAgdHlwZTogJ3Rl
c3QnCiAgbG9jYXRpb246ICcvd29ya3NwYWNlL3NjcmF0Y2gvM2NkYjExN2I5ZTEzL2JyaWNrd3Jp
Z2h0LXNvdXJjZS1ndWFyZHMvdGVzdC9waW4tbW92ZS1jaGFpbi50ZXN0Lm1qczoxNzY2OjEnCiAg
ZmFpbHVyZVR5cGU6ICd0ZXN0Q29kZUZhaWx1cmUnCiAgZXJyb3I6IHwtCiAgICBFeHBlY3RlZCB2
YWx1ZXMgdG8gYmUgc3RyaWN0bHkgZXF1YWw6CiAgICArIGFjdHVhbCAtIGV4cGVjdGVkCiAgICAK
ICAgICsgJ2UyZDkwMjFlNzQ2ZjNiYjFkZTZmZTAzYzhmMzBiZWQ1MDQzN2U4YWQnCiAgICAtICdi
OGE4ZjBiMzllYzI0YTVlNmRhZjBhYjA4YjRlZTM5NzlkYjcxNzlhJwogICAgCiAgY29kZTogJ0VS
Ul9BU1NFUlRJT04nCiAgbmFtZTogJ0Fzc2VydGlvbkVycm9yJwogIGV4cGVjdGVkOiAnYjhhOGYw
YjM5ZWMyNGE1ZTZkYWYwYWIwOGI0ZWUzOTc5ZGI3MTc5YScKICBhY3R1YWw6ICdlMmQ5MDIxZTc0
NmYzYmIxZGU2ZmUwM2M4ZjMwYmVkNTA0MzdlOGFkJwogIG9wZXJhdG9yOiAnc3RyaWN0RXF1YWwn
CiAgc3RhY2s6IHwtCiAgICBUZXN0Q29udGV4dC48YW5vbnltb3VzPiAoZmlsZTovLy93b3Jrc3Bh
Y2Uvc2NyYXRjaC8zY2RiMTE3YjllMTMvYnJpY2t3cmlnaHQtc291cmNlLWd1YXJkcy90ZXN0L3Bp
bi1tb3ZlLWNoYWluLnRlc3QubWpzOjE3Njc6MTIpCiAgICBUZXN0LnJ1bkluQXN5bmNTY29wZSAo
bm9kZTphc3luY19ob29rczoyMjc6MTQpCiAgICBUZXN0LnJ1biAobm9kZTppbnRlcm5hbC90ZXN0
X3J1bm5lci90ZXN0OjE0MDI6MjUpCiAgICBUZXN0LnByb2Nlc3NQZW5kaW5nU3VidGVzdHMgKG5v
ZGU6aW50ZXJuYWwvdGVzdF9ydW5uZXIvdGVzdDo5NzQ6MTgpCiAgICBUZXN0LnBvc3RSdW4gKG5v
ZGU6aW50ZXJuYWwvdGVzdF9ydW5uZXIvdGVzdDoxNTQyOjE5KQogICAgVGVzdC5ydW4gKG5vZGU6
aW50ZXJuYWwvdGVzdF9ydW5uZXIvdGVzdDoxNDY3OjEyKQogICAgYXN5bmMgVGVzdC5wcm9jZXNz
UGVuZGluZ1N1YnRlc3RzIChub2RlOmludGVybmFsL3Rlc3RfcnVubmVyL3Rlc3Q6OTc0OjcpCiAg
Li4uCiMgU3VidGVzdDogYSByZWFsIG1lcmdlIHJlcGxhY2VtZW50IHJlbWFpbnMgcHJldmlvdXMt
cGluIGV2aWRlbmNlIGluc3RlYWQgb2YgYSBuZXZlci1waW5uZWQgZmluZGluZwpvayAzOSAtIGEg
cmVhbCBtZXJnZSByZXBsYWNlbWVudCByZW1haW5zIHByZXZpb3VzLXBpbiBldmlkZW5jZSBpbnN0
ZWFkIG9mIGEgbmV2ZXItcGlubmVkIGZpbmRpbmcKICAtLS0KICBkdXJhdGlvbl9tczogNzUuNDE1
NTc4CiAgdHlwZTogJ3Rlc3QnCiAgLi4uCiMgU3VidGVzdDogY29tcGxldGVkLXN0dWR5IGhpc3Rv
cmljYWwgcm9sZSByZXF1aXJlcyBleGFjdCBzZWFsZWQgYnl0ZXM6IC5naXRodWIvd29ya2Zsb3dz
L3JlZmVyZW5jZS1xdWFsaWZpZWQtaW5zdHJ1bWVudHMueW1sCm9rIDQwIC0gY29tcGxldGVkLXN0
dWR5IGhpc3RvcmljYWwgcm9sZSByZXF1aXJlcyBleGFjdCBzZWFsZWQgYnl0ZXM6IC5naXRodWIv
d29ya2Zsb3dzL3JlZmVyZW5jZS1xdWFsaWZpZWQtaW5zdHJ1bWVudHMueW1sCiAgLS0tCiAgZHVy
YXRpb25fbXM6IDAuNzc1MTQKICB0eXBlOiAndGVzdCcKICAuLi4KIyBTdWJ0ZXN0OiBjb21wbGV0
ZWQtc3R1ZHkgaGlzdG9yaWNhbCByb2xlIHJlcXVpcmVzIGV4YWN0IHNlYWxlZCBieXRlczogc2Ny
aXB0cy9saWIvcmVmZXJlbmNlLXF1YWxpZmllZC1jaXJjdWl0cy5tanMKb2sgNDEgLSBjb21wbGV0
ZWQtc3R1ZHkgaGlzdG9yaWNhbCByb2xlIHJlcXVpcmVzIGV4YWN0IHNlYWxlZCBieXRlczogc2Ny
aXB0cy9saWIvcmVmZXJlbmNlLXF1YWxpZmllZC1jaXJjdWl0cy5tanMKICAtLS0KICBkdXJhdGlv
bl9tczogMC40MTgzNzEKICB0eXBlOiAndGVzdCcKICAuLi4KIyBTdWJ0ZXN0OiBjb21wbGV0ZWQt
c3R1ZHkgaGlzdG9yaWNhbCByb2xlIHJlcXVpcmVzIGV4YWN0IHNlYWxlZCBieXRlczogc2NyaXB0
cy9yZWFkLXJlZmVyZW5jZS1xdWFsaWZpZWQtaW5zdHJ1bWVudHMucHkKb2sgNDIgLSBjb21wbGV0
ZWQtc3R1ZHkgaGlzdG9yaWNhbCByb2xlIHJlcXVpcmVzIGV4YWN0IHNlYWxlZCBieXRlczogc2Ny
aXB0cy9yZWFkLXJlZmVyZW5jZS1xdWFsaWZpZWQtaW5zdHJ1bWVudHMucHkKICAtLS0KICBkdXJh
dGlvbl9tczogMC40NzY1OAogIHR5cGU6ICd0ZXN0JwogIC4uLgojIFN1YnRlc3Q6IGNvbXBsZXRl
ZC1zdHVkeSBoaXN0b3JpY2FsIHJvbGUgcmVxdWlyZXMgZXhhY3Qgc2VhbGVkIGJ5dGVzOiBkb2Nz
L3JlY2VpcHRzL3JlZmVyZW5jZS1xdWFsaWZpZWQtdjItdWktcGFja2FnZS5qc29uCm9rIDQzIC0g
Y29tcGxldGVkLXN0dWR5IGhpc3RvcmljYWwgcm9sZSByZXF1aXJlcyBleGFjdCBzZWFsZWQgYnl0
ZXM6IGRvY3MvcmVjZWlwdHMvcmVmZXJlbmNlLXF1YWxpZmllZC12Mi11aS1wYWNrYWdlLmpzb24K
ICAtLS0KICBkdXJhdGlvbl9tczogMC4yOTQzODUKICB0eXBlOiAndGVzdCcKICAuLi4KIyBTdWJ0
ZXN0OiBmcm96ZW4gaGlzdG9yaWNhbCBhZG1pc3Npb24gaW52ZW50b3J5IHJlbWFpbnMgZXhhY3Qg
aW5kZXBlbmRlbnRseSBvZiBjdXJyZW50LXBpbiBzY2FubmluZwpub3Qgb2sgNDQgLSBmcm96ZW4g
aGlzdG9yaWNhbCBhZG1pc3Npb24gaW52ZW50b3J5IHJlbWFpbnMgZXhhY3QgaW5kZXBlbmRlbnRs
eSBvZiBjdXJyZW50LXBpbiBzY2FubmluZwogIC0tLQogIGR1cmF0aW9uX21zOiAyODQuNjQzMjQx
CiAgdHlwZTogJ3Rlc3QnCiAgbG9jYXRpb246ICcvd29ya3NwYWNlL3NjcmF0Y2gvM2NkYjExN2I5
ZTEzL2JyaWNrd3JpZ2h0LXNvdXJjZS1ndWFyZHMvdGVzdC9waW4tbW92ZS1jaGFpbi50ZXN0Lm1q
czoxODMzOjEnCiAgZmFpbHVyZVR5cGU6ICd0ZXN0Q29kZUZhaWx1cmUnCiAgZXJyb3I6IHwtCiAg
ICBFeHBlY3RlZCB2YWx1ZXMgdG8gYmUgc3RyaWN0bHkgZGVlcC1lcXVhbDoKICAgICsgYWN0dWFs
IC0gZXhwZWN0ZWQKICAgIAogICAgKyBbCiAgICArICAgewogICAgKyAgICAgZmlsZTogJ3Njcmlw
dHMvcmVhZC1pODAzODYtaGRkLWd1aS1vcmlnaW5hbHMucHknLAogICAgKyAgICAgbGluZTogMzIs
CiAgICArICAgICByZXBvOiAnc2IzLWNyZWF0b3InLAogICAgKyAgICAgc2hhOiAnMWNiYWVlZDMy
NWY1YTg5MGU0M2I3OGE0MjExYWNhZThmODAxZjJkMicsCiAgICArICAgICB3YXM6ICd0aGUgc2Iz
LWNyZWF0b3IgcGluIHVudGlsIGxpdGUgYzU1NTZlYWIyICgyMDI2LTExLTEyKScKICAgICsgICB9
LAogICAgKyAgIHsKICAgICsgICAgIGZpbGU6ICdzY3JpcHRzL3JlYWQtaTgwMzg2LWhkZC1ndWkt
b3JpZ2luYWxzLnB5JywKICAgICsgICAgIGxpbmU6IDMzLAogICAgKyAgICAgcmVwbzogJ3NiMy1j
cmVhdG9yJywKICAgICsgICAgIHNoYTogJzFjYmFlZWQzMjVmNWE4OTBlNDNiNzhhNDIxMWFjYWU4
ZjgwMWYyZDInLAogICAgKyAgICAgd2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRl
IGM1NTU2ZWFiMiAoMjAyNi0xMS0xMiknCiAgICArICAgfSwKICAgICsgICB7CiAgICArICAgICBm
aWxlOiAnc2NyaXB0cy9yZWFkLWk4MDM4Ni1oZGQtZ3VpLW9yaWdpbmFscy5weScsCiAgICArICAg
ICBsaW5lOiAzNCwKICAgICsgICAgIHJlcG86ICdzYjMtY3JlYXRvcicsCiAgICArICAgICBzaGE6
ICcxY2JhZWVkMzI1ZjVhODkwZTQzYjc4YTQyMTFhY2FlOGY4MDFmMmQyJywKICAgICsgICAgIHdh
czogJ3RoZSBzYjMtY3JlYXRvciBwaW4gdW50aWwgbGl0ZSBjNTU1NmVhYjIgKDIwMjYtMTEtMTIp
JwogICAgKyAgIH0sCiAgICArICAgewogICAgKyAgICAgZmlsZTogJ3NjcmlwdHMvcmVhZC1pODAz
ODYtaGRkLWd1aS1vcmlnaW5hbHMucHknLAogICAgKyAgICAgbGluZTogMzYsCiAgICArICAgICBy
ZXBvOiAnc2IzLWNyZWF0b3InLAogICAgKyAgICAgc2hhOiAnOGU1M2MxNjIxYTFiOWVlYjQyZTA1
NjVmOTg3YzRjNDdhYjU5ODk2MScsCiAgICArICAgICB3YXM6ICd0aGUgc2IzLWNyZWF0b3IgcGlu
IHVudGlsIGxpdGUgMDRlOWRmM2Q4ICgyMDI2LTExLTE2KScKICAgICsgICB9CiAgICArIF0KICAg
IC0gW10KICAgIAogIGNvZGU6ICdFUlJfQVNTRVJUSU9OJwogIG5hbWU6ICdBc3NlcnRpb25FcnJv
cicKICBleHBlY3RlZDoKICBhY3R1YWw6CiAgICAwOgogICAgICBmaWxlOiAnc2NyaXB0cy9yZWFk
LWk4MDM4Ni1oZGQtZ3VpLW9yaWdpbmFscy5weScKICAgICAgbGluZTogMzIKICAgICAgc2hhOiAn
MWNiYWVlZDMyNWY1YTg5MGU0M2I3OGE0MjExYWNhZThmODAxZjJkMicKICAgICAgcmVwbzogJ3Ni
My1jcmVhdG9yJwogICAgICB3YXM6ICd0aGUgc2IzLWNyZWF0b3IgcGluIHVudGlsIGxpdGUgYzU1
NTZlYWIyICgyMDI2LTExLTEyKScKICAgIDE6CiAgICAgIGZpbGU6ICdzY3JpcHRzL3JlYWQtaTgw
Mzg2LWhkZC1ndWktb3JpZ2luYWxzLnB5JwogICAgICBsaW5lOiAzMwogICAgICBzaGE6ICcxY2Jh
ZWVkMzI1ZjVhODkwZTQzYjc4YTQyMTFhY2FlOGY4MDFmMmQyJwogICAgICByZXBvOiAnc2IzLWNy
ZWF0b3InCiAgICAgIHdhczogJ3RoZSBzYjMtY3JlYXRvciBwaW4gdW50aWwgbGl0ZSBjNTU1NmVh
YjIgKDIwMjYtMTEtMTIpJwogICAgMjoKICAgICAgZmlsZTogJ3NjcmlwdHMvcmVhZC1pODAzODYt
aGRkLWd1aS1vcmlnaW5hbHMucHknCiAgICAgIGxpbmU6IDM0CiAgICAgIHNoYTogJzFjYmFlZWQz
MjVmNWE4OTBlNDNiNzhhNDIxMWFjYWU4ZjgwMWYyZDInCiAgICAgIHJlcG86ICdzYjMtY3JlYXRv
cicKICAgICAgd2FzOiAndGhlIHNiMy1jcmVhdG9yIHBpbiB1bnRpbCBsaXRlIGM1NTU2ZWFiMiAo
MjAyNi0xMS0xMiknCiAgICAzOgogICAgICBmaWxlOiAnc2NyaXB0cy9yZWFkLWk4MDM4Ni1oZGQt
Z3VpLW9yaWdpbmFscy5weScKICAgICAgbGluZTogMzYKICAgICAgc2hhOiAnOGU1M2MxNjIxYTFi
OWVlYjQyZTA1NjVmOTg3YzRjNDdhYjU5ODk2MScKICAgICAgcmVwbzogJ3NiMy1jcmVhdG9yJwog
ICAgICB3YXM6ICd0aGUgc2IzLWNyZWF0b3IgcGluIHVudGlsIGxpdGUgMDRlOWRmM2Q4ICgyMDI2
LTExLTE2KScKICBvcGVyYXRvcjogJ2RlZXBTdHJpY3RFcXVhbCcKICBzdGFjazogfC0KICAgIFRl
c3RDb250ZXh0Ljxhbm9ueW1vdXM+IChmaWxlOi8vL3dvcmtzcGFjZS9zY3JhdGNoLzNjZGIxMTdi
OWUxMy9icmlja3dyaWdodC1zb3VyY2UtZ3VhcmRzL3Rlc3QvcGluLW1vdmUtY2hhaW4udGVzdC5t
anM6MTgzODoxNikKICAgIFRlc3QucnVuSW5Bc3luY1Njb3BlIChub2RlOmFzeW5jX2hvb2tzOjIy
NzoxNCkKICAgIFRlc3QucnVuIChub2RlOmludGVybmFsL3Rlc3RfcnVubmVyL3Rlc3Q6MTQwMjoy
NSkKICAgIFRlc3QucHJvY2Vzc1BlbmRpbmdTdWJ0ZXN0cyAobm9kZTppbnRlcm5hbC90ZXN0X3J1
bm5lci90ZXN0Ojk3NDoxOCkKICAgIFRlc3QucG9zdFJ1biAobm9kZTppbnRlcm5hbC90ZXN0X3J1
bm5lci90ZXN0OjE1NDI6MTkpCiAgICBUZXN0LnJ1biAobm9kZTppbnRlcm5hbC90ZXN0X3J1bm5l
ci90ZXN0OjE0Njc6MTIpCiAgICBhc3luYyBUZXN0LnByb2Nlc3NQZW5kaW5nU3VidGVzdHMgKG5v
ZGU6aW50ZXJuYWwvdGVzdF9ydW5uZXIvdGVzdDo5NzQ6NykKICAuLi4KIyBTdWJ0ZXN0OiBmcm96
ZW4gYWRtaXNzaW9uIGJpbmRpbmdzIHJlamVjdCBzb3VyY2UsIGludmVudG9yeSwgc2NoZW1hIGFu
ZCB1bnNoaXBwZWQtdmFsdWUgbXV0YXRpb25zCm9rIDQ1IC0gZnJvemVuIGFkbWlzc2lvbiBiaW5k
aW5ncyByZWplY3Qgc291cmNlLCBpbnZlbnRvcnksIHNjaGVtYSBhbmQgdW5zaGlwcGVkLXZhbHVl
IG11dGF0aW9ucwogIC0tLQogIGR1cmF0aW9uX21zOiAxOS4zOTAzMTUKICB0eXBlOiAndGVzdCcK
ICAuLi4KIyBTdWJ0ZXN0OiBvbmUgZnJvemVuIGNvbnN0YW50IHRva2VuIG5ldmVyIGV4ZW1wdHMg
YW5vdGhlciBhY3RpdmUgcGluIG9yIGEgY29waWVkIGNvbnRyb2xsZXIKb2sgNDYgLSBvbmUgZnJv
emVuIGNvbnN0YW50IHRva2VuIG5ldmVyIGV4ZW1wdHMgYW5vdGhlciBhY3RpdmUgcGluIG9yIGEg
Y29waWVkIGNvbnRyb2xsZXIKICAtLS0KICBkdXJhdGlvbl9tczogMzEuOTgzNjQzCiAgdHlwZTog
J3Rlc3QnCiAgLi4uCiMgU3VidGVzdDogcmV2aWV3ZWQgcG9saWN5IHByb2plY3Rpb25zIHJldGFp
biBoaXN0b3JpY2FsIGhhc2hlcyBhbmQgcmVqZWN0IGhlbHBlciBhbmQgcG9saWN5IGN1dHMKb2sg
NDcgLSByZXZpZXdlZCBwb2xpY3kgcHJvamVjdGlvbnMgcmV0YWluIGhpc3RvcmljYWwgaGFzaGVz
IGFuZCByZWplY3QgaGVscGVyIGFuZCBwb2xpY3kgY3V0cwogIC0tLQogIGR1cmF0aW9uX21zOiA2
Mi45NDMwMwogIHR5cGU6ICd0ZXN0JwogIC4uLgoxLi40NwojIHRlc3RzIDQ3CiMgc3VpdGVzIDAK
IyBwYXNzIDQ0CiMgZmFpbCAzCiMgY2FuY2VsbGVkIDAKIyBza2lwcGVkIDAKIyB0b2RvIDAKIyBk
dXJhdGlvbl9tcyA3NzU0Ljc1Njg5MQo=
```
