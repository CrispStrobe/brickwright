# Corrected full native/WASM-reference and corpus execution

Executed revision: `8ac3d253bec758acbea317a55887e397bb0b6fc5`.

| Phase | Result | Duration |
| --- | --- | --- |
| Native reference | 1,653/1,653 passed, no skips | 201.67 s |
| WASM reference | 1,542/1,542 passed, no skips | 212.45 s |
| Corpus, actual execution mode | 97 programs, no failures | 44.76 s |

Each phase runs sequentially with unchanged source and reference artifacts.
The native and WASM suites use two test workers. `commands.json`, the three
phase receipts and `run-gates.py` retain the exact commands. Every process
exits 0. Six input snapshots capture all tracked files, Git tree/HEAD, runtime
artifacts, tool versions and the selected execution environment before and
after each phase; all content/runtime comparisons agree.

The executing corpus audit emits C 340 times, explicitly refuses 48 unsupported
profile/program combinations, runs the references 156 times, and executes
generated C 170 times with 154 exact comparisons. It separately records 38
unavailable interpreter/host combinations. See `corpus-audit.json` for every
program, profile, source hash, execution, refusal and comparison. Those
unavailable combinations supply no execution evidence.

Raw logs and complete input manifests are stored with a `.gz` suffix. The
original receipt filenames refer to their uncompressed bytes; the parent
`final-evidence-files.json` verifies both those original hashes and the saved
compressed bytes. The corpus report and small command/receipt files remain
directly readable. Build products are reproducible from the pinned source,
tools and recorded command; they are not substituted for the actual results.

The earlier failed native run and deliberately interrupted WASM run remain
under `../first-full-parity`. The corrected native run confirms that preserving
the exact former `IF 1+\` / `\0 PRINT "yes"` refusal as a newly accepted
independent fixture resolves the obsolete expectation. No production source
changed between the initial inline implementation and this corrected run.

These are Linux x64 local results. The complete current-head/current-main
hosted integration policy remains required and unchanged.
