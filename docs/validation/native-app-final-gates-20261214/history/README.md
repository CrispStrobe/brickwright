# Supplier-history and provenance qualification

Recorded on 2026-12-14 against candidate base
`a1f30e5bdb36e76adb1956acbdb2bc9096fe888b`, followed by exactly five
current-Circuit-Editor pin substitutions in three files. This is the bounded
qualification of the **e14d901 CUI / c584734 Board candidate**, before the
subsequent integration of newer main changes and combined supplier pins.
It does not qualify those later inputs or the whole app for release.

## Result

The combined run exited zero: **137 tests, 136 passed, zero failed,
one skipped, zero cancelled and zero TODO**. The pin-move-chain suite passed
all **70 tests without a skip**, and the direct-FreeDOS source suite passed
all **eight tests without a skip**. All four supplier-history portions ran
against genuine, non-shallow Git histories. All eleven census file buckets
recorded zero raw stdout bytes.

The one named skip is outside those four history portions:
`sync-flasher.mjs --dir <checkout at another sha> refuses by name and leaves vendor-pins.json byte-identical`,
because `STC_COMPILER_DIR` was unset. That optional STC compiler check is not
claimed as executed. This source qualification does not execute the
label-activated direct-FreeDOS browser workflow or qualify a new x86 guest run.

The baseline had 129 tests, 123 passes, five failures and the same STC skip.
All five failures were in the 70-test pin-move-chain suite. The final combined
run additionally includes the eight direct-FreeDOS source tests.

## Exact repair and preserved controls

Five live bindings advanced from
`985238f943ff79dae0ad227b0faa8f7746f74925` to
`e14d901fe8058b01e33a25c832c673b2516abcbc`, matching this candidate's manifest:

| Source file | Exact change |
| --- | --- |
| `test/pin-move-chain.test.mjs` | One `LIVE_X86_CUI` value |
| `.github/workflows/i80386-freedos-circuits-direct-actual.yml` | Three current supplier values: checkout, HEAD readback and manifest admission |
| `test/i80386-freedos-circuits-source.test.mjs` | One expected current supplier value |

The stale live selector made `historicalV10SpansForProfile` fail its initial
current-pin predicate, withdrawing 38 exact historical token positions.
Those 38 positions, the stale selector and four stale direct-FreeDOS positions
accounted for the 43 scanner findings. Aligning five live values restores the
existing rules. No historical admission was added or broadened.

`HISTORICAL_*` identities, `F10_REVIEWED_MAP`, exact byte profiles,
occurrence recognizers, frozen inventory and refusal controls are unchanged.
The complete source tests retain the negative controls for stale live inputs,
copied, moved and extra historical occurrences, wrong suppliers, altered
sealed bodies, malformed tokens and manifest changes.

## Byte preservation

`before-hashes.json` and `after-hashes.json` record lengths, SHA-256 digests
and Git blob identities for the three edited files and five frozen files.
The three edited files also carry a digest with only their live CUI value
normalized to a fixed placeholder. These normalized digests are identical
before and after. Each resulting file was compared directly with its
base-commit bytes after exactly the expected one, three or one substitutions.

The following frozen files match byte-for-byte before and after:

- `docs/receipts/frozen-control-pin-admissions.json`
- `scripts/qualify-robot-model-webkit.mjs`
- `scripts/read-i80386-hdd-gui-originals.py`
- `scripts/run-i80386-hdd-gui-actual.py`
- `test/i80386-hdd-gui-actual.test.mjs`

The consumed x86 producer remains SHA-256
`48f4a46bad836b352181f5c200e4fd65970e5cd54463aa33a56f1d194d32e0c3`;
the standalone reader remains
`d5c7c652549a2bdb1b603f401f8d4af83ee60a8c1e88c76e2cf5812f74aac011`.

## Full history inputs

The isolated bare, blobless stores under
`/tmp/native-app-supplier-histories-17864` were cloned from the genuine
`CrispStrobe` repositories. Each is non-shallow, contains the selected pin,
and retains full reachable commit history. Existing supplier worktrees were
not modified. Brickwright's own history was unshallowed with a blobless fetch;
historical `vendor-pins.json` blobs were prefetched without moving HEAD or
changing the index.

| Supplier | Commits in history | Pin measured in this run |
| --- | ---: | --- |
| bw-board | 6,558 | `c584734bbe72fc962e8a089b7de97614262afad9` |
| bw-circuit-ui | 2,043 | `e14d901fe8058b01e33a25c832c673b2516abcbc` |
| sb3-creator | 2,185 | `204cfc87e4f160f7c22103ee7c1c1665297bbf39` |
| crispbasic | 1,553 | `a0bc96da41df4d617cfd82eeaec6bb41b1680a47` |

`supplier-histories.md` retains the history admission observations. These
local stores are inputs, not published artifacts; reproduce them from the
upstream repositories when running elsewhere.

## Evidence

- `baseline-results.md`: verbatim original failing TAP payload inside dated
  narrative evidence; its original payload hash is recorded in that document.
- `baseline.census.json`: original per-file census.
- `history-provenance.tap`: complete successful combined TAP output.
- `history-provenance.census.json`: execution, stdout and skip census for
  all eleven selected files.
- `history-provenance.runner.log`: output outside the selected reporters;
  empty on success.
- `before-hashes.json` and `after-hashes.json`: exact source-byte comparison.
- `supplier-histories.md`: full-history input admission.
- `manifest.json`: evidence hashes, selected files and observed result.

Reproduce the recorded run from the repository root with the four full
history stores prepared:

```sh
BW_VENDOR_HISTORY_DIR=/tmp/native-app-supplier-histories-17864 \
BW_BOARD_DIR=/tmp/native-app-supplier-histories-17864/bw-board.git \
BW_CIRCUIT_UI_DIR=/tmp/native-app-supplier-histories-17864/bw-circuit-ui.git \
SB3_CREATOR_DIR=/tmp/native-app-supplier-histories-17864/sb3-creator.git \
CRISPBASIC_DIR=/tmp/native-app-supplier-histories-17864/crispbasic.git \
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test --test-concurrency=2 \
  --test-reporter=tap --test-reporter-destination=/tmp/history-provenance.tap \
  --test-reporter=./scripts/lib/test-census-reporter.mjs \
  --test-reporter-destination=/tmp/history-provenance.census.json \
  test/pin-move-chain.test.mjs \
  test/pin-move-chain-absence.test.mjs \
  test/pin-only-moves-with-flag.test.mjs \
  test/package-provenance.test.mjs \
  test/pinned-packages.test.mjs \
  test/package-upstream-notices.test.mjs \
  test/package-source-authority.test.mjs \
  test/crispbasic-vendor-identity.test.mjs \
  test/pin-file-integrity.test.mjs \
  test/static-provenance.test.mjs \
  test/i80386-freedos-circuits-source.test.mjs
```

The source edits and new evidence remain for the integration owner to stage
and commit. This verification did not change unrelated index entries.
