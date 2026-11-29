# Standalone board catalog qualification — 2026-11-29

The board portion of CrispBASIC PR #10 was checked against the actual sparse
`CrispStrobe/bw-board` checkout at `cda715c16d4b733ceb73f7720a236b5ea9e3f21d`.
The tested sync/pin/catalog source is from PR head
`1c3598e96b8963c93bebea5ed3ab0b59ad0969e0`.

## Result

- **10/10 catalog controls passed.** The real supplier check, legacy option alias,
  and two regenerations preserve the exact catalog bytes. Missing supplier,
  changed catalog, tracked supplier changes and the wrong supplier commit are
  refused. Failure checks do not overwrite the catalog. The supplier is restored
  to the original clean checkout after all controls.
- **35/35 focused tests passed**, with no skips, failures or cancellations, using
  a writable workspace `TMPDIR`. The earlier default-temp invocation recorded
  33 passes and two `mkdtemp ENOENT` failures; it is retained separately and is
  not relabelled as a passing run.
- The catalog's **18 profiles** and provenance are unchanged. Catalog SHA-256 is
  `8f6420efd84bed77d1e2f7cd5bb0688d21433a5512dc2362f70ac6308b3eb9ef`.
  The source Git-blob identity was independently calculated from the checked-out
  supplier bytes and matches the recorded catalog provenance.
- Of the **24 initial remote branches including main**, 23 tips are ancestors
  of initial main `6084d4e1`; the sole additional tip is PR #10. Every initial
  tip is an ancestor of the composed local integration recorded in the receipt.
  This establishes history reachability, not correctness of every historical
  intermediate implementation.

No compiler, runtime, supplier, pin or catalog product file was changed by this
review. These checks qualify catalog generation and associated host/API logic;
no fresh MCU execution, physical hardware or electrical simulation is claimed.

## Evidence

`board-catalog-controls.json` records each expected result and source identity;
`board-catalog-controls.jsonl` retains complete command output.
`board-unit-receipt.json` binds focused results to inputs and log hashes.
`initial-branch-ancestry.json` lists all initial branch tips and ancestry checks.

The independent controls can be replayed using an isolated clean supplier
checkout (the negative controls temporarily change it and restore it):

```sh
python3 verify-board-catalog.py --repo /path/to/crispbasic \
  --supplier /path/to/isolated-bw-board --out /path/to/receipts
```
