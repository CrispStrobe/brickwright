# Original NUL-classification failure — 2026-11-29

The original corrected consumer head `006f8a3dc6be184ae9031707d95a8c64bda73edf`, checked out as PR merge `b54ac20579f106332b4b72b5b71cc38d7aca8d80`, failed [Build unit 6/8](https://github.com/CrispStrobe/brickwright/actions/runs/46264945701/job/141355471953). Its full unit census was 2,151 tests: 2,144 passes, one ordinary failure, one skip and five TODOs. This outcome remains a failure; it is not rerun or relabeled as a pass.

The failing live-source control was `test/no-nul-in-text.test.mjs`: tracked app and installed upstream source must contain no NUL bytes outside the existing binary-format roles and exactly two known pinned upstream findings. Its diagnostic recorded 21,325 scanned text files, 2,871 binary-format exclusions and zero unreadable files.

The only newly reported file was `packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz`. This is the supplier's retained firmware cold-boot evidence archive: 612,804 bytes, SHA256 `3fb8cc259f80bea4dbaf4ce7d60f3e2e572bfb867f0ad744058bdb11f261726c`, Git blob `69d43ba4393aca07045977f2ca156a222da363df`. It has XZ signature `fd377a585a00`, contains 2,359 legitimate binary NUL bytes, decompresses successfully with Python lzma, and contains 76 tar members. Those exact supplier bytes remain unchanged.

The text guard is identical at the baseline main, the failed candidate and policy composition checkpoint: Git blob `73ccadcbf08dd50dc38bee0eeda9e0c83a50291a`. The archive is absent from baseline main and is identical in the candidate and composition. XZ was missing from the guard's existing format-based archive list. The guard itself requires newly encountered real binary formats to fail once and then be registered by format with their reason.

A bounded correction is being prepared: classify XZ as an archive format and test the real archive, while requiring those same bytes to fail if named as JavaScript, JSON or a misleading `.tar.xz.js` file. The two KNOWN upstream findings, count floors, unreadable-file refusal, existing text formats and supplier pin remain unchanged. This checkpoint records the original failure before claiming a corrected result.

## Complete original hosted transcript

The complete original UTF-8 log is preserved without alteration in [hosted-unit6-original.log.gz](hosted-unit6-original.log.gz). Gzip compression is deterministic (mtime zero); decompression was checked byte for byte. The raw log was also saved as Git blob `48c1896c31eae76beff9790ca4f597ba98fee4ac`.

| Representation | Bytes | SHA256 |
| --- | ---: | --- |
| Original UTF-8 | 2,103,563 | `8d3b1e5ec12c54452463424ee7210fb7bb29d0ec974b01fb9cf6c665544bf46c` |
| Gzip | 273,797 | `c5c9783a721ecf70c059dbe7e0f38da434d5c77491392c8201c32bcb063800e5` |
