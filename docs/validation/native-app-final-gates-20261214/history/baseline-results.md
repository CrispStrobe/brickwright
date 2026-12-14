# Pin alignment baseline

This is the original complete TAP output at the candidate base before the five current-CUI bindings were aligned. It is dated historical evidence, not current supplier input. The original TAP payload SHA-256 is `868ff44186caa5c5e8c075201d5162e34567d956d6b9c63bfc89071d1d06ffc7`.

```tap
TAP version 13
# Subtest: vendor-pins.json pins crispbasic to a full sha
ok 1 - vendor-pins.json pins crispbasic to a full sha
  ---
  duration_ms: 1.102352
  type: 'test'
  ...
# Subtest: the vendored set excludes only the upstream repository-only paths
ok 2 - the vendored set excludes only the upstream repository-only paths
  ---
  duration_ms: 0.758282
  type: 'test'
  ...
# Subtest: the copy carries the package licence and upstream notices
ok 3 - the copy carries the package licence and upstream notices
  ---
  duration_ms: 425.552322
  type: 'test'
  ...
# Subtest: packages/crisp-basic equals CrispStrobe/crispbasic at the pin
ok 4 - packages/crisp-basic equals CrispStrobe/crispbasic at the pin
  ---
  duration_ms: 326.900999
  type: 'test'
  ...
# npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
# npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
# npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
# npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
# npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
# npm warn Unknown env config "http-proxy". This will stop working in the next major version of npm. See `npm help npmrc` for supported config options.
# Subtest: Git identity accepts only exact supported host/owner/package/commit forms
ok 5 - Git identity accepts only exact supported host/owner/package/commit forms
  ---
  duration_ms: 1.579398
  type: 'test'
  ...
# Subtest: each UI resolves its own verified sibling engine, never a nested or ancestor shadow
ok 6 - each UI resolves its own verified sibling engine, never a nested or ancestor shadow
  ---
  duration_ms: 7.535786
  type: 'test'
  ...
# Subtest: offline pinned pack rejects modified installed source even when metadata still agrees
ok 7 - offline pinned pack rejects modified installed source even when metadata still agrees
  ---
  duration_ms: 2900.494282
  type: 'test'
  ...
# Subtest: upstream source resolves root package exports, never the GUI registry
ok 8 - upstream source resolves root package exports, never the GUI registry
  ---
  duration_ms: 7.130104
  type: 'test'
  ...
# Subtest: missing root package fails even with a prepared GUI and copied source
ok 9 - missing root package fails even with a prepared GUI and copied source
  ---
  duration_ms: 1.380634
  type: 'test'
  ...
# Subtest: resolver rejects unrelated dependencies and missing exported files
ok 10 - resolver rejects unrelated dependencies and missing exported files
  ---
  duration_ms: 1.00668
  type: 'test'
  ...
# Subtest: upstream notice bytes, source pins and both mirrors are deterministic and independently checked
ok 11 - upstream notice bytes, source pins and both mirrors are deterministic and independently checked
  ---
  duration_ms: 13.048405
  type: 'test'
  ...
# Subtest: conflicted, malformed, wrong-shaped and invalid selected pins refuse updates without changing bytes
    # Subtest: merge markers
    ok 1 - merge markers
      ---
      duration_ms: 5.976717
      type: 'test'
      ...
    # Subtest: truncated JSON
    ok 2 - truncated JSON
      ---
      duration_ms: 2.439602
      type: 'test'
      ...
    # Subtest: empty file
    ok 3 - empty file
      ---
      duration_ms: 2.234362
      type: 'test'
      ...
    # Subtest: null
    ok 4 - null
      ---
      duration_ms: 2.094566
      type: 'test'
      ...
    # Subtest: []
    ok 5 - []
      ---
      duration_ms: 3.679557
      type: 'test'
      ...
    # Subtest: "pins"
    ok 6 - "pins"
      ---
      duration_ms: 2.521352
      type: 'test'
      ...
    # Subtest: 7
    ok 7 - 7
      ---
      duration_ms: 4.707508
      type: 'test'
      ...
    # Subtest: true
    ok 8 - true
      ---
      duration_ms: 4.601401
      type: 'test'
      ...
    # Subtest: invalid selected pin null
    ok 9 - invalid selected pin null
      ---
      duration_ms: 4.296149
      type: 'test'
      ...
    # Subtest: invalid selected pin false
    ok 10 - invalid selected pin false
      ---
      duration_ms: 4.312705
      type: 'test'
      ...
    # Subtest: invalid selected pin 7
    ok 11 - invalid selected pin 7
      ---
      duration_ms: 2.013771
      type: 'test'
      ...
    # Subtest: invalid selected pin []
    ok 12 - invalid selected pin []
      ---
      duration_ms: 1.831221
      type: 'test'
      ...
    # Subtest: invalid selected pin {}
    ok 13 - invalid selected pin {}
      ---
      duration_ms: 1.705604
      type: 'test'
      ...
    # Subtest: invalid selected pin ""
    ok 14 - invalid selected pin ""
      ---
      duration_ms: 1.658691
      type: 'test'
      ...
    # Subtest: invalid selected pin "short"
    ok 15 - invalid selected pin "short"
      ---
      duration_ms: 3.723052
      type: 'test'
      ...
    # Subtest: invalid selected pin "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
    ok 16 - invalid selected pin "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"
      ---
      duration_ms: 5.098778
      type: 'test'
      ...
    1..16
ok 12 - conflicted, malformed, wrong-shaped and invalid selected pins refuse updates without changing bytes
  ---
  duration_ms: 64.674322
  type: 'test'
  ...
# Subtest: read errors propagate, including permission denial, without replacing the registry
ok 13 - read errors propagate, including permission denial, without replacing the registry
  ---
  duration_ms: 12.808839
  type: 'test'
  ...
# Subtest: only a missing file starts an empty registry; valid writes retain other pins and no-ops retain bytes
ok 14 - only a missing file starts an empty registry; valid writes retain other pins and no-ops retain bytes
  ---
  duration_ms: 13.272048
  type: 'test'
  ...
# Subtest: the actual default workspace manifest cannot be reinitialized and compiler updates preserve every other component
ok 15 - the actual default workspace manifest cannot be reinitialized and compiler updates preserve every other component
  ---
  duration_ms: 7.82339
  type: 'test'
  ...
# Subtest: THE REAL FAILURE is recognised as an absence
ok 16 - THE REAL FAILURE is recognised as an absence
  ---
  duration_ms: 1.05384
  type: 'test'
  ...
# Subtest: a REAL pin defect is NOT explained away
ok 17 - a REAL pin defect is NOT explained away
  ---
  duration_ms: 0.228578
  type: 'test'
  ...
# Subtest: each half of the real message is enough on its own
ok 18 - each half of the real message is enough on its own
  ---
  duration_ms: 0.318692
  type: 'test'
  ...
# Subtest: supplier source comparisons preserve exact evidence without admitting arbitrary never-pinned receipts
ok 19 - supplier source comparisons preserve exact evidence without admitting arbitrary never-pinned receipts
  ---
  duration_ms: 22.564423
  type: 'test'
  ...
# Subtest: a rejected CrispBasic sync source does not exempt the receipt installed-pin declaration
ok 20 - a rejected CrispBasic sync source does not exempt the receipt installed-pin declaration
  ---
  duration_ms: 10.240656
  type: 'test'
  ...
# Subtest: three exact historical CUI occurrences are previous-pin roles, not code-file exemptions
ok 21 - three exact historical CUI occurrences are previous-pin roles, not code-file exemptions
  ---
  duration_ms: 13.686522
  type: 'test'
  ...
# Subtest: historical CUI syntax/context cannot be borrowed, duplicated, quoted or redirected to current use
ok 22 - historical CUI syntax/context cannot be borrowed, duplicated, quoted or redirected to current use
  ---
  duration_ms: 2.066082
  type: 'test'
  ...
# Subtest: current input tokens remain red beside historical roles and expose broad-exemption mutants
ok 23 - current input tokens remain red beside historical roles and expose broad-exemption mutants
  ---
  duration_ms: 3.828083
  type: 'test'
  ...
# Subtest: historical Board roles require exact reviewed producer, reader and policy positions
ok 24 - historical Board roles require exact reviewed producer, reader and policy positions
  ---
  duration_ms: 7.676666
  type: 'test'
  ...
# Subtest: old Board source roles never admit current routing, aliases, moved slots or extra literals
ok 25 - old Board source roles never admit current routing, aliases, moved slots or extra literals
  ---
  duration_ms: 4.739584
  type: 'test'
  ...
# Subtest: historical F7 and F8 maps stay literal while current F9 uses exact symbols
ok 26 - historical F7 and F8 maps stay literal while current F9 uses exact symbols
  ---
  duration_ms: 4.352891
  type: 'test'
  ...
# Subtest: the previous F7/F8 CUI pin is admitted only in the exact literal F7/F8 maps
not ok 27 - the previous F7/F8 CUI pin is admitted only in the exact literal F7/F8 maps
  ---
  duration_ms: 0.68816
  type: 'test'
  location: '/home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:1296:1'
  failureType: 'testCodeFailure'
  error: 'CUI moved past the F7/F8 pin'
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: true
  actual: false
  operator: '=='
  stack: |-
    TestContext.<anonymous> (file:///home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:1299:12)
    Test.runInAsyncScope (node:internal/test_runner/test:882:14)
    Test.run (node:internal/test_runner/test:1432:25)
    Test.processPendingSubtests (node:internal/test_runner/test:1004:18)
    Test.postRun (node:internal/test_runner/test:1572:19)
    Test.run (node:internal/test_runner/test:1497:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:1004:7)
  ...
# Subtest: reviewed scheduler-test delta reconstructs the original historical test bytes
ok 28 - reviewed scheduler-test delta reconstructs the original historical test bytes
  ---
  duration_ms: 65.921361
  type: 'test'
  ...
# Subtest: reviewed fixture inverse retains sealed extents and rejects missing duplicate or altered hunks
ok 29 - reviewed fixture inverse retains sealed extents and rejects missing duplicate or altered hunks
  ---
  duration_ms: 961.519569
  type: 'test'
  ...
# Subtest: reviewed repository identity restores the exact four historical workflow guards
ok 30 - reviewed repository identity restores the exact four historical workflow guards
  ---
  duration_ms: 1.772276
  type: 'test'
  ...
# Subtest: repository identity projection rejects wrong or displaced guards and preserves unrelated bytes
ok 31 - repository identity projection rejects wrong or displaced guards and preserves unrelated bytes
  ---
  duration_ms: 15.383547
  type: 'test'
  ...
# Subtest: repository identity source inverse retains sealed stages and rejects hunk mutations
ok 32 - repository identity source inverse retains sealed stages and rejects hunk mutations
  ---
  duration_ms: 267.280409
  type: 'test'
  ...
# Subtest: completed study scheduler projection rejects policy drift and retains unrelated bytes
ok 33 - completed study scheduler projection rejects policy drift and retains unrelated bytes
  ---
  duration_ms: 3.104906
  type: 'test'
  ...
# Subtest: reviewed current bodies preserve the four original historical source positions
ok 34 - reviewed current bodies preserve the four original historical source positions
  ---
  duration_ms: 1254.314038
  type: 'test'
  ...
# Subtest: the scoped WeDo2 pin matches the actual bundled source and its receipt
ok 35 - the scoped WeDo2 pin matches the actual bundled source and its receipt
  ---
  duration_ms: 2.124189
  type: 'test'
  ...
# Subtest: WeDo2 receipt correlation rejects wrong identity, lengths, hashes and source bytes
ok 36 - WeDo2 receipt correlation rejects wrong identity, lengths, hashes and source bytes
  ---
  duration_ms: 1.206969
  type: 'test'
  ...
# Subtest: the pins file names four global repos plus explicitly scoped artifact pins
ok 37 - the pins file names four global repos plus explicitly scoped artifact pins
  ---
  duration_ms: 0.304191
  type: 'test'
  ...
# Subtest: the previous-pin half can see history: the pins file has more than one commit here
ok 38 - the previous-pin half can see history: the pins file has more than one commit here
  ---
  duration_ms: 0.070174
  type: 'test'
  ...
# Subtest: no tracked file outside a history role carries a vendored-repo sha other than the current pins
not ok 39 - no tracked file outside a history role carries a vendored-repo sha other than the current pins
  ---
  duration_ms: 4076.107095
  type: 'test'
  location: '/home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:1578:1'
  failureType: 'testCodeFailure'
  error: |-
    stale vendored-repo sha(s) in a file that must carry the CURRENT pin — regenerate the document (or, if the sha is a citation, the file's role is wrong: see the header):
      .github/workflows/i80386-freedos-circuits-direct-actual.yml:42  985238f94  the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14); current bw-circuit-ui pin is e14d901fe
      .github/workflows/i80386-freedos-circuits-direct-actual.yml:57  985238f94  the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14); current bw-circuit-ui pin is e14d901fe
      .github/workflows/i80386-freedos-circuits-direct-actual.yml:137  985238f94  the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14); current bw-circuit-ui pin is e14d901fe
      scripts/read-i80386-hdd-gui-originals.py:28  761153ff9  the bw-board pin until lite 75147cce6 (2026-10-26); current bw-board pin is c584734bb
      scripts/read-i80386-hdd-gui-originals.py:29  836867513  the bw-board pin until lite 6a5162caa (2026-10-28); current bw-board pin is c584734bb
      scripts/read-i80386-hdd-gui-originals.py:30  a5860b9cf  the bw-circuit-ui pin until lite 6a5162caa (2026-10-28); current bw-circuit-ui pin is e14d901fe
      scripts/read-i80386-hdd-gui-originals.py:32  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is 204cfc87e
      scripts/read-i80386-hdd-gui-originals.py:33  836867513  the bw-board pin until lite 6a5162caa (2026-10-28); current bw-board pin is c584734bb
      scripts/read-i80386-hdd-gui-originals.py:33  1bc233c92  the bw-circuit-ui pin until lite cac03f216 (2026-10-28); current bw-circuit-ui pin is e14d901fe
      scripts/read-i80386-hdd-gui-originals.py:33  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is 204cfc87e
      scripts/read-i80386-hdd-gui-originals.py:34  836867513  the bw-board pin until lite 6a5162caa (2026-10-28); current bw-board pin is c584734bb
      scripts/read-i80386-hdd-gui-originals.py:34  1bc233c92  the bw-circuit-ui pin until lite cac03f216 (2026-10-28); current bw-circuit-ui pin is e14d901fe
      scripts/read-i80386-hdd-gui-originals.py:34  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is 204cfc87e
      scripts/read-i80386-hdd-gui-originals.py:36  33d3ee399  the bw-board pin until lite 4daa17867 (2026-11-16); current bw-board pin is c584734bb
      scripts/read-i80386-hdd-gui-originals.py:36  6b4d70290  the bw-circuit-ui pin until lite f81d6160f (2026-11-22); current bw-circuit-ui pin is e14d901fe
      scripts/read-i80386-hdd-gui-originals.py:36  8e53c1621  the sb3-creator pin until lite 04e9df3d8 (2026-11-16); current sb3-creator pin is 204cfc87e
      scripts/run-i80386-hdd-gui-actual.py:51  761153ff9  the bw-board pin until lite 75147cce6 (2026-10-26); current bw-board pin is c584734bb
      scripts/run-i80386-hdd-gui-actual.py:52  836867513  the bw-board pin until lite 6a5162caa (2026-10-28); current bw-board pin is c584734bb
      scripts/run-i80386-hdd-gui-actual.py:53  a5860b9cf  the bw-circuit-ui pin until lite 6a5162caa (2026-10-28); current bw-circuit-ui pin is e14d901fe
      scripts/run-i80386-hdd-gui-actual.py:54  91d8434a7  the bw-circuit-ui pin until lite b9bf26740 (2026-10-25); current bw-circuit-ui pin is e14d901fe
      scripts/run-i80386-hdd-gui-actual.py:56  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is 204cfc87e
      scripts/run-i80386-hdd-gui-actual.py:57  836867513  the bw-board pin until lite 6a5162caa (2026-10-28); current bw-board pin is c584734bb
      scripts/run-i80386-hdd-gui-actual.py:57  1bc233c92  the bw-circuit-ui pin until lite cac03f216 (2026-10-28); current bw-circuit-ui pin is e14d901fe
      scripts/run-i80386-hdd-gui-actual.py:57  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is 204cfc87e
      scripts/run-i80386-hdd-gui-actual.py:58  836867513  the bw-board pin until lite 6a5162caa (2026-10-28); current bw-board pin is c584734bb
      scripts/run-i80386-hdd-gui-actual.py:58  1bc233c92  the bw-circuit-ui pin until lite cac03f216 (2026-10-28); current bw-circuit-ui pin is e14d901fe
      scripts/run-i80386-hdd-gui-actual.py:58  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is 204cfc87e
      scripts/run-i80386-hdd-gui-actual.py:60  33d3ee399  the bw-board pin until lite 4daa17867 (2026-11-16); current bw-board pin is c584734bb
      scripts/run-i80386-hdd-gui-actual.py:60  6b4d70290  the bw-circuit-ui pin until lite f81d6160f (2026-11-22); current bw-circuit-ui pin is e14d901fe
      scripts/run-i80386-hdd-gui-actual.py:60  8e53c1621  the sb3-creator pin until lite 04e9df3d8 (2026-11-16); current sb3-creator pin is 204cfc87e
      test/i80386-freedos-circuits-source.test.mjs:237  985238f94  the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14); current bw-circuit-ui pin is e14d901fe
      test/i80386-hdd-gui-actual.test.mjs:4943  91d8434a7  the bw-circuit-ui pin until lite b9bf26740 (2026-10-25); current bw-circuit-ui pin is e14d901fe
      test/i80386-hdd-gui-actual.test.mjs:7074  33d3ee399  the bw-board pin until lite 4daa17867 (2026-11-16); current bw-board pin is c584734bb
      test/pin-move-chain.test.mjs:141  91d8434a7  the bw-circuit-ui pin until lite b9bf26740 (2026-10-25); current bw-circuit-ui pin is e14d901fe
      test/pin-move-chain.test.mjs:146  1bc233c92  the bw-circuit-ui pin until lite cac03f216 (2026-10-28); current bw-circuit-ui pin is e14d901fe
      test/pin-move-chain.test.mjs:147  a5860b9cf  the bw-circuit-ui pin until lite 6a5162caa (2026-10-28); current bw-circuit-ui pin is e14d901fe
      test/pin-move-chain.test.mjs:149  985238f94  the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14); current bw-circuit-ui pin is e14d901fe
      test/pin-move-chain.test.mjs:153  6b4d70290  the bw-circuit-ui pin until lite f81d6160f (2026-11-22); current bw-circuit-ui pin is e14d901fe
      test/pin-move-chain.test.mjs:154  33d3ee399  the bw-board pin until lite 4daa17867 (2026-11-16); current bw-board pin is c584734bb
      test/pin-move-chain.test.mjs:155  761153ff9  the bw-board pin until lite 75147cce6 (2026-10-26); current bw-board pin is c584734bb
      test/pin-move-chain.test.mjs:156  836867513  the bw-board pin until lite 6a5162caa (2026-10-28); current bw-board pin is c584734bb
      test/pin-move-chain.test.mjs:161  1cbaeed32  the sb3-creator pin until lite c5556eab2 (2026-11-12); current sb3-creator pin is 204cfc87e
      test/pin-move-chain.test.mjs:165  8e53c1621  the sb3-creator pin until lite 04e9df3d8 (2026-11-16); current sb3-creator pin is 204cfc87e
    + actual - expected
    
    + [
    +   {
    +     file: '.github/workflows/i80386-freedos-circuits-direct-actual.yml',
    +     line: 42,
    +     repo: 'bw-circuit-ui',
    +     sha: '985238f943ff79dae0ad227b0faa8f7746f74925',
    +     was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    +   },
    +   {
    +     file: '.github/workflows/i80386-freedos-circuits-direct-actual.yml',
    +     line: 57,
    +     repo: 'bw-circuit-ui',
    +     sha: '985238f943ff79dae0ad227b0faa8f7746f74925',
    +     was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    +   },
    +   {
    +     file: '.github/workflows/i80386-freedos-circuits-direct-actual.yml',
    +     line: 137,
    +     repo: 'bw-circuit-ui',
    +     sha: '985238f943ff79dae0ad227b0faa8f7746f74925',
    +     was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 28,
    +     repo: 'bw-board',
    +     sha: '761153ff92d521c01107ee7b32922ba7adc10ee2',
    +     was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 29,
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 30,
    +     repo: 'bw-circuit-ui',
    +     sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b',
    +     was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    +   },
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
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 33,
    +     repo: 'bw-circuit-ui',
    +     sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40',
    +     was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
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
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 34,
    +     repo: 'bw-circuit-ui',
    +     sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40',
    +     was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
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
    +     repo: 'bw-board',
    +     sha: '33d3ee399db9224105e70f34864f1af962ccdb41',
    +     was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 36,
    +     repo: 'bw-circuit-ui',
    +     sha: '6b4d70290d7ebd088ad32b525f99eb02af475533',
    +     was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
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
    +     line: 51,
    +     repo: 'bw-board',
    +     sha: '761153ff92d521c01107ee7b32922ba7adc10ee2',
    +     was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 52,
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 53,
    +     repo: 'bw-circuit-ui',
    +     sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b',
    +     was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 54,
    +     repo: 'bw-circuit-ui',
    +     sha: '91d8434a79d373cef2837c137ab356356f1a3b44',
    +     was: 'the bw-circuit-ui pin until lite b9bf26740 (2026-10-25)'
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
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 57,
    +     repo: 'bw-circuit-ui',
    +     sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40',
    +     was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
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
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 58,
    +     repo: 'bw-circuit-ui',
    +     sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40',
    +     was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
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
    +     repo: 'bw-board',
    +     sha: '33d3ee399db9224105e70f34864f1af962ccdb41',
    +     was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 60,
    +     repo: 'bw-circuit-ui',
    +     sha: '6b4d70290d7ebd088ad32b525f99eb02af475533',
    +     was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 60,
    +     repo: 'sb3-creator',
    +     sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961',
    +     was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
    +   },
    +   {
    +     file: 'test/i80386-freedos-circuits-source.test.mjs',
    +     line: 237,
    +     repo: 'bw-circuit-ui',
    +     sha: '985238f943ff79dae0ad227b0faa8f7746f74925',
    +     was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    +   },
    +   {
    +     file: 'test/i80386-hdd-gui-actual.test.mjs',
    +     line: 4943,
    +     repo: 'bw-circuit-ui',
    +     sha: '91d8434a79d373cef2837c137ab356356f1a3b44',
    +     was: 'the bw-circuit-ui pin until lite b9bf26740 (2026-10-25)'
    +   },
    +   {
    +     file: 'test/i80386-hdd-gui-actual.test.mjs',
    +     line: 7074,
    +     repo: 'bw-board',
    +     sha: '33d3ee399db9224105e70f34864f1af962ccdb41',
    +     was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 141,
    +     repo: 'bw-circuit-ui',
    +     sha: '91d8434a79d373cef2837c137ab356356f1a3b44',
    +     was: 'the bw-circuit-ui pin until lite b9bf26740 (2026-10-25)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 146,
    +     repo: 'bw-circuit-ui',
    +     sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40',
    +     was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 147,
    +     repo: 'bw-circuit-ui',
    +     sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b',
    +     was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 149,
    +     repo: 'bw-circuit-ui',
    +     sha: '985238f943ff79dae0ad227b0faa8f7746f74925',
    +     was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 153,
    +     repo: 'bw-circuit-ui',
    +     sha: '6b4d70290d7ebd088ad32b525f99eb02af475533',
    +     was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 154,
    +     repo: 'bw-board',
    +     sha: '33d3ee399db9224105e70f34864f1af962ccdb41',
    +     was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 155,
    +     repo: 'bw-board',
    +     sha: '761153ff92d521c01107ee7b32922ba7adc10ee2',
    +     was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 156,
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 161,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    +   },
    +   {
    +     file: 'test/pin-move-chain.test.mjs',
    +     line: 165,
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
      file: '.github/workflows/i80386-freedos-circuits-direct-actual.yml'
      line: 42
      sha: '985238f943ff79dae0ad227b0faa8f7746f74925'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    1:
      file: '.github/workflows/i80386-freedos-circuits-direct-actual.yml'
      line: 57
      sha: '985238f943ff79dae0ad227b0faa8f7746f74925'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    2:
      file: '.github/workflows/i80386-freedos-circuits-direct-actual.yml'
      line: 137
      sha: '985238f943ff79dae0ad227b0faa8f7746f74925'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    3:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 28
      sha: '761153ff92d521c01107ee7b32922ba7adc10ee2'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    4:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 29
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    5:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 30
      sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    6:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 32
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    7:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 33
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    8:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 33
      sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    9:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 33
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    10:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 34
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    11:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 34
      sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    12:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 34
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    13:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 36
      sha: '33d3ee399db9224105e70f34864f1af962ccdb41'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    14:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 36
      sha: '6b4d70290d7ebd088ad32b525f99eb02af475533'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
    15:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 36
      sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
    16:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 51
      sha: '761153ff92d521c01107ee7b32922ba7adc10ee2'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    17:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 52
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    18:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 53
      sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    19:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 54
      sha: '91d8434a79d373cef2837c137ab356356f1a3b44'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite b9bf26740 (2026-10-25)'
    20:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 56
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    21:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 57
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    22:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 57
      sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    23:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 57
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    24:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 58
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    25:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 58
      sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    26:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 58
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    27:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 60
      sha: '33d3ee399db9224105e70f34864f1af962ccdb41'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    28:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 60
      sha: '6b4d70290d7ebd088ad32b525f99eb02af475533'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
    29:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 60
      sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
    30:
      file: 'test/i80386-freedos-circuits-source.test.mjs'
      line: 237
      sha: '985238f943ff79dae0ad227b0faa8f7746f74925'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    31:
      file: 'test/i80386-hdd-gui-actual.test.mjs'
      line: 4943
      sha: '91d8434a79d373cef2837c137ab356356f1a3b44'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite b9bf26740 (2026-10-25)'
    32:
      file: 'test/i80386-hdd-gui-actual.test.mjs'
      line: 7074
      sha: '33d3ee399db9224105e70f34864f1af962ccdb41'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    33:
      file: 'test/pin-move-chain.test.mjs'
      line: 141
      sha: '91d8434a79d373cef2837c137ab356356f1a3b44'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite b9bf26740 (2026-10-25)'
    34:
      file: 'test/pin-move-chain.test.mjs'
      line: 146
      sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    35:
      file: 'test/pin-move-chain.test.mjs'
      line: 147
      sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    36:
      file: 'test/pin-move-chain.test.mjs'
      line: 149
      sha: '985238f943ff79dae0ad227b0faa8f7746f74925'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite a1f30e5bd (2026-12-14)'
    37:
      file: 'test/pin-move-chain.test.mjs'
      line: 153
      sha: '6b4d70290d7ebd088ad32b525f99eb02af475533'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
    38:
      file: 'test/pin-move-chain.test.mjs'
      line: 154
      sha: '33d3ee399db9224105e70f34864f1af962ccdb41'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    39:
      file: 'test/pin-move-chain.test.mjs'
      line: 155
      sha: '761153ff92d521c01107ee7b32922ba7adc10ee2'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    40:
      file: 'test/pin-move-chain.test.mjs'
      line: 156
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    41:
      file: 'test/pin-move-chain.test.mjs'
      line: 161
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    42:
      file: 'test/pin-move-chain.test.mjs'
      line: 165
      sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:1603:12)
    Test.runInAsyncScope (node:internal/test_runner/test:882:14)
    Test.run (node:internal/test_runner/test:1432:25)
    Test.processPendingSubtests (node:internal/test_runner/test:1004:18)
    Test.postRun (node:internal/test_runner/test:1572:19)
    Test.run (node:internal/test_runner/test:1497:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:1004:7)
  ...
# judged 18099 files (213 receipts, which may also carry a previous pin); skipped 10705 by role (ledgers, docs prose, packages/) and 0 unreadable
# Subtest: the repo-history half ran, or says by name that it could not
ok 40 - the repo-history half ran, or says by name that it could not
  ---
  duration_ms: 0.14889
  type: 'test'
  ...
# Subtest: a previous pin planted in a generated document is red, naming the file, the sha and which pin it was
ok 41 - a previous pin planted in a generated document is red, naming the file, the sha and which pin it was
  ---
  duration_ms: 0.771002
  type: 'test'
  ...
# Subtest: the same sha in a ledger, in docs prose, or on a comment line is history and is not reported
ok 42 - the same sha in a ledger, in docs prose, or on a comment line is history and is not reported
  ---
  duration_ms: 0.210832
  type: 'test'
  ...
# Subtest: a receipt keeps the previous pin it was measured at; the same sha outside a receipt is still red
ok 43 - a receipt keeps the previous pin it was measured at; the same sha outside a receipt is still red
  ---
  duration_ms: 0.31799
  type: 'test'
  ...
# Subtest: the four original gallery run attachments retain exact receipt bytes and recorded identities
ok 44 - the four original gallery run attachments retain exact receipt bytes and recorded identities
  ---
  duration_ms: 66.983549
  type: 'test'
  ...
# Subtest: gallery attachment roles reject altered bytes, moved paths and never-installed supplier pins
ok 45 - gallery attachment roles reject altered bytes, moved paths and never-installed supplier pins
  ---
  duration_ms: 7.626725
  type: 'test'
  ...
# Subtest: dated validation runs retain the exact results and their measured Board pin
ok 46 - dated validation runs retain the exact results and their measured Board pin
  ---
  duration_ms: 5.592392
  type: 'test'
  ...
# Subtest: a receipt still may not carry a vendored-repo commit that was never a pin
ok 47 - a receipt still may not carry a vendored-repo commit that was never a pin
  ---
  duration_ms: 1.530867
  type: 'test'
  ...
# Subtest: the provenance manifest: lastTouchedBy.sha is exempt by role, any other non-pin sha is not
ok 48 - the provenance manifest: lastTouchedBy.sha is exempt by role, any other non-pin sha is not
  ---
  duration_ms: 0.469976
  type: 'test'
  ...
# Subtest: the previous-pin parser reads the diff shape git prints, and ignores everything else
ok 49 - the previous-pin parser reads the diff shape git prints, and ignores everything else
  ---
  duration_ms: 0.144935
  type: 'test'
  ...
# Subtest: global previous-pin parsing excludes scoped flasher history at the parsing boundary
ok 50 - global previous-pin parsing excludes scoped flasher history at the parsing boundary
  ---
  duration_ms: 0.281797
  type: 'test'
  ...
# Subtest: a REFORMAT of the pins file does not invent previous pins for pins that never moved
ok 51 - a REFORMAT of the pins file does not invent previous pins for pins that never moved
  ---
  duration_ms: 0.337359
  type: 'test'
  ...
# Subtest: the pins file keeps the indentation its own history is diffed against
ok 52 - the pins file keeps the indentation its own history is diffed against
  ---
  duration_ms: 0.153177
  type: 'test'
  ...
# Subtest: an original model-source README retains its actual historical measurement pin
ok 53 - an original model-source README retains its actual historical measurement pin
  ---
  duration_ms: 0.535654
  type: 'test'
  ...
# Subtest: original source README receipts still reject never-pinned supplier commits
ok 54 - original source README receipts still reject never-pinned supplier commits
  ---
  duration_ms: 1.663734
  type: 'test'
  ...
# Subtest: the captured Crossglide provenance keeps its actual historical compiler pin
ok 55 - the captured Crossglide provenance keeps its actual historical compiler pin
  ---
  duration_ms: 0.321045
  type: 'test'
  ...
# Subtest: the captured Crossglide provenance still rejects a never-pinned supplier commit
ok 56 - the captured Crossglide provenance still rejects a never-pinned supplier commit
  ---
  duration_ms: 1.764183
  type: 'test'
  ...
# Subtest: captured Resonance source receipts preserve actual old pins but refuse invented supplier commits
ok 57 - captured Resonance source receipts preserve actual old pins but refuse invented supplier commits
  ---
  duration_ms: 1.97795
  type: 'test'
  ...
# Subtest: a Board pin advance preserves only exact sealed F10 positions
not ok 58 - a Board pin advance preserves only exact sealed F10 positions
  ---
  duration_ms: 0.939141
  type: 'test'
  location: '/home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:1916:1'
  failureType: 'testCodeFailure'
  error: |-
    scripts/run-i80386-hdd-gui-actual.py
    
    0 !== 1
    
  code: 'ERR_ASSERTION'
  name: 'AssertionError'
  expected: 1
  actual: 0
  operator: 'strictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:1922:16)
    Test.runInAsyncScope (node:internal/test_runner/test:882:14)
    Test.run (node:internal/test_runner/test:1432:25)
    Test.processPendingSubtests (node:internal/test_runner/test:1004:18)
    Test.postRun (node:internal/test_runner/test:1572:19)
    Test.run (node:internal/test_runner/test:1497:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:1004:7)
  ...
# Subtest: F10 keeps every consumed supplier position historical and every new input current
ok 59 - F10 keeps every consumed supplier position historical and every new input current
  ---
  duration_ms: 4.522007
  type: 'test'
  ...
# Subtest: live SB3 stays current while sealed F10 and earlier epochs keep only exact historical positions
not ok 60 - live SB3 stays current while sealed F10 and earlier epochs keep only exact historical positions
  ---
  duration_ms: 3.325655
  type: 'test'
  location: '/home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:1979:1'
  failureType: 'testCodeFailure'
  error: |-
    scripts/run-i80386-hdd-gui-actual.py
    + actual - expected
    
    + [
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 51,
    +     repo: 'bw-board',
    +     sha: '761153ff92d521c01107ee7b32922ba7adc10ee2',
    +     was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 52,
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 53,
    +     repo: 'bw-circuit-ui',
    +     sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b',
    +     was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 54,
    +     repo: 'bw-circuit-ui',
    +     sha: '91d8434a79d373cef2837c137ab356356f1a3b44',
    +     was: 'the bw-circuit-ui pin until lite b9bf26740 (2026-10-25)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 55,
    +     repo: 'sb3-creator',
    +     sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2',
    +     was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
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
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 57,
    +     repo: 'bw-circuit-ui',
    +     sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40',
    +     was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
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
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 58,
    +     repo: 'bw-circuit-ui',
    +     sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40',
    +     was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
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
    +     repo: 'bw-board',
    +     sha: '33d3ee399db9224105e70f34864f1af962ccdb41',
    +     was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 60,
    +     repo: 'bw-circuit-ui',
    +     sha: '6b4d70290d7ebd088ad32b525f99eb02af475533',
    +     was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
    +   },
    +   {
    +     file: 'scripts/run-i80386-hdd-gui-actual.py',
    +     line: 60,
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
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 51
      sha: '761153ff92d521c01107ee7b32922ba7adc10ee2'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    1:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 52
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    2:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 53
      sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    3:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 54
      sha: '91d8434a79d373cef2837c137ab356356f1a3b44'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite b9bf26740 (2026-10-25)'
    4:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 55
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    5:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 56
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    6:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 57
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    7:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 57
      sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    8:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 57
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    9:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 58
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    10:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 58
      sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    11:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 58
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    12:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 60
      sha: '33d3ee399db9224105e70f34864f1af962ccdb41'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    13:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 60
      sha: '6b4d70290d7ebd088ad32b525f99eb02af475533'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
    14:
      file: 'scripts/run-i80386-hdd-gui-actual.py'
      line: 60
      sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:1987:16)
    Test.runInAsyncScope (node:internal/test_runner/test:882:14)
    Test.run (node:internal/test_runner/test:1432:25)
    Test.processPendingSubtests (node:internal/test_runner/test:1004:18)
    Test.postRun (node:internal/test_runner/test:1572:19)
    Test.run (node:internal/test_runner/test:1497:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:1004:7)
  ...
# Subtest: a real merge replacement remains previous-pin evidence instead of a never-pinned finding
ok 61 - a real merge replacement remains previous-pin evidence instead of a never-pinned finding
  ---
  duration_ms: 108.765958
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/receipts/logo-wasm-admission-20261204/integration.log
ok 62 - completed-study historical role requires exact sealed bytes: docs/receipts/logo-wasm-admission-20261204/integration.log
  ---
  duration_ms: 0.89095
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/receipts/project-state-publication-20261129/qualification.json
ok 63 - completed-study historical role requires exact sealed bytes: docs/receipts/project-state-publication-20261129/qualification.json
  ---
  duration_ms: 0.361866
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/validation/crispbasic-unit-gates-20261128/qualification.json
ok 64 - completed-study historical role requires exact sealed bytes: docs/validation/crispbasic-unit-gates-20261128/qualification.json
  ---
  duration_ms: 0.395085
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/validation/crispbasic-composed-compiler-20261128/qualification.json
ok 65 - completed-study historical role requires exact sealed bytes: docs/validation/crispbasic-composed-compiler-20261128/qualification.json
  ---
  duration_ms: 0.267376
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/adoption-local.json
ok 66 - completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/adoption-local.json
  ---
  duration_ms: 0.597204
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/adoption-package.log
ok 67 - completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/adoption-package.log
  ---
  duration_ms: 0.308246
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/baseline-compiler-core.json
ok 68 - completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/baseline-compiler-core.json
  ---
  duration_ms: 0.304191
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/consumer-audit.json
ok 69 - completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/consumer-audit.json
  ---
  duration_ms: 0.424058
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/runtime-payload-correction.json
ok 70 - completed-study historical role requires exact sealed bytes: docs/receipts/crispbasic-refresh-20261129/runtime-payload-correction.json
  ---
  duration_ms: 0.20226
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/qualification/code-draft-retarget-20261202/production-result.json
ok 71 - completed-study historical role requires exact sealed bytes: docs/qualification/code-draft-retarget-20261202/production-result.json
  ---
  duration_ms: 4.31461
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/qualification/crispbasic-ack-boundary-20261201/receipt.json
ok 72 - completed-study historical role requires exact sealed bytes: docs/qualification/crispbasic-ack-boundary-20261201/receipt.json
  ---
  duration_ms: 0.256329
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/qualification/crispbasic-browser-runtime-imports-20261201/firefox.json
ok 73 - completed-study historical role requires exact sealed bytes: docs/qualification/crispbasic-browser-runtime-imports-20261201/firefox.json
  ---
  duration_ms: 0.278031
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/validation/unit7-contracts-independent-20261128.json
ok 74 - completed-study historical role requires exact sealed bytes: docs/validation/unit7-contracts-independent-20261128.json
  ---
  duration_ms: 0.50596
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: .github/workflows/reference-qualified-instruments.yml
ok 75 - completed-study historical role requires exact sealed bytes: .github/workflows/reference-qualified-instruments.yml
  ---
  duration_ms: 0.459971
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: scripts/lib/reference-qualified-circuits.mjs
ok 76 - completed-study historical role requires exact sealed bytes: scripts/lib/reference-qualified-circuits.mjs
  ---
  duration_ms: 0.274316
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: scripts/read-reference-qualified-instruments.py
ok 77 - completed-study historical role requires exact sealed bytes: scripts/read-reference-qualified-instruments.py
  ---
  duration_ms: 0.43223
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/receipts/reference-qualified-v2-ui-package.json
ok 78 - completed-study historical role requires exact sealed bytes: docs/receipts/reference-qualified-v2-ui-package.json
  ---
  duration_ms: 0.495584
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: .github/workflows/circuit-instrument-regression.yml
ok 79 - completed-study historical role requires exact sealed bytes: .github/workflows/circuit-instrument-regression.yml
  ---
  duration_ms: 0.352542
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: scripts/lib/instrument-regression-cases.mjs
ok 80 - completed-study historical role requires exact sealed bytes: scripts/lib/instrument-regression-cases.mjs
  ---
  duration_ms: 0.611296
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/validation/crispbasic-composed-compiler-20261128/supplier-audit.json
ok 81 - completed-study historical role requires exact sealed bytes: docs/validation/crispbasic-composed-compiler-20261128/supplier-audit.json
  ---
  duration_ms: 0.240126
  type: 'test'
  ...
# Subtest: completed-study historical role requires exact sealed bytes: docs/qualification/crispbasic-corrected-adoption-20261202/qualification.json
ok 82 - completed-study historical role requires exact sealed bytes: docs/qualification/crispbasic-corrected-adoption-20261202/qualification.json
  ---
  duration_ms: 0.181459
  type: 'test'
  ...
# Subtest: the completed compiler supplier audit keeps its original manifest and installed pin authority
ok 83 - the completed compiler supplier audit keeps its original manifest and installed pin authority
  ---
  duration_ms: 37.166774
  type: 'test'
  ...
# Subtest: frozen historical admission inventory remains exact independently of current-pin scanning
not ok 84 - frozen historical admission inventory remains exact independently of current-pin scanning
  ---
  duration_ms: 53.632975
  type: 'test'
  location: '/home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:2091:1'
  failureType: 'testCodeFailure'
  error: |-
    Expected values to be strictly deep-equal:
    + actual - expected
    
    + [
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 28,
    +     repo: 'bw-board',
    +     sha: '761153ff92d521c01107ee7b32922ba7adc10ee2',
    +     was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 29,
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 30,
    +     repo: 'bw-circuit-ui',
    +     sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b',
    +     was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    +   },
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
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 33,
    +     repo: 'bw-circuit-ui',
    +     sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40',
    +     was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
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
    +     repo: 'bw-board',
    +     sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513',
    +     was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 34,
    +     repo: 'bw-circuit-ui',
    +     sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40',
    +     was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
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
    +     repo: 'bw-board',
    +     sha: '33d3ee399db9224105e70f34864f1af962ccdb41',
    +     was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    +   },
    +   {
    +     file: 'scripts/read-i80386-hdd-gui-originals.py',
    +     line: 36,
    +     repo: 'bw-circuit-ui',
    +     sha: '6b4d70290d7ebd088ad32b525f99eb02af475533',
    +     was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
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
      line: 28
      sha: '761153ff92d521c01107ee7b32922ba7adc10ee2'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 75147cce6 (2026-10-26)'
    1:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 29
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    2:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 30
      sha: 'a5860b9cf6cb0e7f652130ce987d51dc42651b8b'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite 6a5162caa (2026-10-28)'
    3:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 32
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    4:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 33
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    5:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 33
      sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    6:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 33
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    7:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 34
      sha: '836867513c3e7fac420ddaa32c17e1c7b6d3e513'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 6a5162caa (2026-10-28)'
    8:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 34
      sha: '1bc233c9297e03abb9b7eb603e045b4e92b0bb40'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite cac03f216 (2026-10-28)'
    9:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 34
      sha: '1cbaeed325f5a890e43b78a4211acae8f801f2d2'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite c5556eab2 (2026-11-12)'
    10:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 36
      sha: '33d3ee399db9224105e70f34864f1af962ccdb41'
      repo: 'bw-board'
      was: 'the bw-board pin until lite 4daa17867 (2026-11-16)'
    11:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 36
      sha: '6b4d70290d7ebd088ad32b525f99eb02af475533'
      repo: 'bw-circuit-ui'
      was: 'the bw-circuit-ui pin until lite f81d6160f (2026-11-22)'
    12:
      file: 'scripts/read-i80386-hdd-gui-originals.py'
      line: 36
      sha: '8e53c1621a1b9eeb42e0565f987c4c47ab598961'
      repo: 'sb3-creator'
      was: 'the sb3-creator pin until lite 04e9df3d8 (2026-11-16)'
  operator: 'deepStrictEqual'
  stack: |-
    TestContext.<anonymous> (file:///home/agent/brickwright-work-17864bbddc93/test/pin-move-chain.test.mjs:2096:16)
    Test.runInAsyncScope (node:internal/test_runner/test:882:14)
    Test.run (node:internal/test_runner/test:1432:25)
    Test.processPendingSubtests (node:internal/test_runner/test:1004:18)
    Test.postRun (node:internal/test_runner/test:1572:19)
    Test.run (node:internal/test_runner/test:1497:12)
    async Test.processPendingSubtests (node:internal/test_runner/test:1004:7)
  ...
# Subtest: frozen admission bindings reject source, inventory, schema and unshipped-value mutations
ok 85 - frozen admission bindings reject source, inventory, schema and unshipped-value mutations
  ---
  duration_ms: 29.139816
  type: 'test'
  ...
# Subtest: one frozen constant token never exempts another active pin or a copied controller
ok 86 - one frozen constant token never exempts another active pin or a copied controller
  ---
  duration_ms: 76.073054
  type: 'test'
  ...
# Subtest: reviewed policy projections retain historical hashes and reject helper and policy cuts
ok 87 - reviewed policy projections retain historical hashes and reject helper and policy cuts
  ---
  duration_ms: 251.636074
  type: 'test'
  ...
# Subtest: a temporary compiler probe keeps its installed baseline subject to pin history
ok 88 - a temporary compiler probe keeps its installed baseline subject to pin history
  ---
  duration_ms: 15.972175
  type: 'test'
  ...
# Subtest: an unchanged pin is nothing to decide; a moved pin without --pin is a refusal naming old and new; with --pin it moves
ok 89 - an unchanged pin is nothing to decide; a moved pin without --pin is a refusal naming old and new; with --pin it moves
  ---
  duration_ms: 10.287539
  type: 'test'
  ...
# Subtest: recordPin is the backstop: it refuses the same move, keeps the file byte-identical, and records with --pin
ok 90 - recordPin is the backstop: it refuses the same move, keeps the file byte-identical, and records with --pin
  ---
  duration_ms: 3.091005
  type: 'test'
  ...
# Subtest: every sync that records a pin pre-checks the move before it writes, and says the rule where its usage lives
ok 91 - every sync that records a pin pre-checks the move before it writes, and says the rule where its usage lives
  ---
  duration_ms: 0.649281
  type: 'test'
  ...
# Subtest: the tool that exists to move the pins passes --pin to every pin-recording sync it runs
ok 92 - the tool that exists to move the pins passes --pin to every pin-recording sync it runs
  ---
  duration_ms: 0.639296
  type: 'test'
  ...
# vendor-forward does not run sync-crispbasic.mjs; its pin moves only by hand, with --pin
# vendor-forward does not run sync-flasher.mjs; its pin moves only by hand, with --pin
# Subtest: sync-crispbasic.mjs --dir <checkout at another sha> refuses by name and leaves vendor-pins.json byte-identical
ok 93 - sync-crispbasic.mjs --dir <checkout at another sha> refuses by name and leaves vendor-pins.json byte-identical
  ---
  duration_ms: 6292.666507
  type: 'test'
  ...
# Subtest: sync-examples.mjs --dir <checkout at another sha> refuses by name and leaves vendor-pins.json byte-identical
ok 94 - sync-examples.mjs --dir <checkout at another sha> refuses by name and leaves vendor-pins.json byte-identical
  ---
  duration_ms: 3986.687215
  type: 'test'
  ...
# Subtest: sync-flasher.mjs --dir <checkout at another sha> refuses by name and leaves vendor-pins.json byte-identical
ok 95 - sync-flasher.mjs --dir <checkout at another sha> refuses by name and leaves vendor-pins.json byte-identical # SKIP STC_COMPILER_DIR unset
  ---
  duration_ms: 0.118445
  type: 'test'
  ...
# Subtest: sync-sb3creator.mjs --dir <checkout at another sha> refuses by name and leaves vendor-pins.json byte-identical
ok 96 - sync-sb3creator.mjs --dir <checkout at another sha> refuses by name and leaves vendor-pins.json byte-identical
  ---
  duration_ms: 5767.182057
  type: 'test'
  ...
# Subtest: vendor-pins.json pins both packages with 40-hex shas (the population is real)
ok 97 - vendor-pins.json pins both packages with 40-hex shas (the population is real)
  ---
  duration_ms: 1.837591
  type: 'test'
  ...
# Subtest: root package.json and package-lock.json carry exactly the pinned specs
ok 98 - root package.json and package-lock.json carry exactly the pinned specs
  ---
  duration_ms: 1.332472
  type: 'test'
  ...
# Subtest: the integrated GUI manifest and lockfile carry the same package pins
ok 99 - the integrated GUI manifest and lockfile carry the same package pins
  ---
  duration_ms: 13.768872
  type: 'test'
  ...
# Subtest: the derivation is checkable: a planted disagreement is named, in each file
ok 100 - the derivation is checkable: a planted disagreement is named, in each file
  ---
  duration_ms: 2.014382
  type: 'test'
  ...
# Subtest: --set is explicit authority and changes only the requested package pin
ok 101 - --set is explicit authority and changes only the requested package pin
  ---
  duration_ms: 6.643494
  type: 'test'
  ...
# Subtest: read-only flags reject --set before touching repository pins
ok 102 - read-only flags reject --set before touching repository pins
  ---
  duration_ms: 320.649091
  type: 'test'
  ...
# Subtest: real tree: every static record matches the pin, its asset bytes and its tracked mirror
ok 103 - real tree: every static record matches the pin, its asset bytes and its tracked mirror
  ---
  duration_ms: 12.638239
  type: 'test'
  ...
# Subtest: registry covers every overlay static record that declares a bw-board pin
ok 104 - registry covers every overlay static record that declares a bw-board pin
  ---
  duration_ms: 0.265152
  type: 'test'
  ...
# Subtest: admission re-admits all records to the new pin, changing only bwBoardPin
ok 105 - admission re-admits all records to the new pin, changing only bwBoardPin
  ---
  duration_ms: 12.547704
  type: 'test'
  ...
# Subtest: omission control: a pinned static record missing from the registry refuses by name
ok 106 - omission control: a pinned static record missing from the registry refuses by name
  ---
  duration_ms: 3.822259
  type: 'test'
  ...
# Subtest: omission control: a registered record that is absent refuses by name
ok 107 - omission control: a registered record that is absent refuses by name
  ---
  duration_ms: 3.084446
  type: 'test'
  ...
# Subtest: changed-byte control: a vendored asset that differs from its record refuses
ok 108 - changed-byte control: a vendored asset that differs from its record refuses
  ---
  duration_ms: 3.051036
  type: 'test'
  ...
# Subtest: changed-byte control: a supplier blob that differs at the target pin refuses
ok 109 - changed-byte control: a supplier blob that differs at the target pin refuses
  ---
  duration_ms: 3.137685
  type: 'test'
  ...
# Subtest: changed-input control: a DOS construction input changed between pins refuses
ok 110 - changed-input control: a DOS construction input changed between pins refuses
  ---
  duration_ms: 3.151366
  type: 'test'
  ...
# Subtest: stale control: a record hash edited without its bytes refuses
ok 111 - stale control: a record hash edited without its bytes refuses
  ---
  duration_ms: 2.8981
  type: 'test'
  ...
# Subtest: mirror control: a stale tracked mirror refuses before writing
ok 112 - mirror control: a stale tracked mirror refuses before writing
  ---
  duration_ms: 2.278854
  type: 'test'
  ...
# Subtest: missing supplier file refuses (no fetch, no rebuild)
ok 113 - missing supplier file refuses (no fetch, no rebuild)
  ---
  duration_ms: 2.237192
  type: 'test'
  ...
1..113
# tests 129
# suites 0
# pass 123
# fail 5
# cancelled 0
# skipped 1
# todo 0
# duration_ms 337673.270982
```
