# Original NUL-classification failure — 2026-11-29

The original corrected consumer head `006f8a3dc6be184ae9031707d95a8c64bda73edf`, checked out as PR merge `b54ac20579f106332b4b72b5b71cc38d7aca8d80`, failed [Build unit 6/8](https://github.com/CrispStrobe/brickwright/actions/runs/46264945701/job/141355471953). Its full unit census was 2,151 tests: 2,144 passes, one ordinary failure, one skip and five TODOs. This outcome remains a failure; it is not rerun or relabeled as a pass.

The failing live-source control was `test/no-nul-in-text.test.mjs`: tracked app and installed upstream source must contain no NUL bytes outside the existing binary-format roles and exactly two known pinned upstream findings. Its diagnostic recorded 21,325 scanned text files, 2,871 binary-format exclusions and zero unreadable files.

The only newly reported file was `packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz`. This is the supplier's retained firmware cold-boot evidence archive: 612,804 bytes, SHA256 `3fb8cc259f80bea4dbaf4ce7d60f3e2e572bfb867f0ad744058bdb11f261726c`, Git blob `69d43ba4393aca07045977f2ca156a222da363df`. It has XZ signature `fd377a585a00`, contains 2,359 legitimate binary NUL bytes, decompresses successfully with Python lzma, and contains 76 tar members. Those exact supplier bytes remain unchanged.

The text guard is identical at the baseline main, the failed candidate and policy composition checkpoint: Git blob `73ccadcbf08dd50dc38bee0eeda9e0c83a50291a`. The archive is absent from baseline main and is identical in the candidate and composition. XZ was missing from the guard's existing format-based archive list. The guard itself requires newly encountered real binary formats to fail once and then be registered by format with their reason.

The correction is preserved at `a80f2ab986e07a9398ca05fada59b2209f14d9f4`, tree `bc17c2d252d7038b2cebf2d20a7b577c9d9fa5b9`, with parent `1e130cf517ab615740e49efaae13c466c255f2fc`. Only the existing `test/no-nul-in-text.test.mjs` changes: XZ is added to the archive format role and a control reads the actual supplier archive. It verifies the XZ signature and NUL-bearing bytes, accepts an uppercase renamed .XZ file by format, and requires identical bytes named .js, .json and .tar.xz.js to remain failures. The two KNOWN upstream entries and pins, scanner implementation, count floors, unreadable-file refusal and all prior controls remain unchanged. Independent review accepted the exact patch.

The unchanged full file suite reproduced **7/8 passing**, with the archive as the sole failure: 21,329 scanned text files, 2,871 binary-role exclusions and zero unreadable files. After correction it passed **9/9**, with 21,328 text files, 2,872 binary-role exclusions and zero unreadable files. Both runs had zero cancellations or skipped tests. All 22,940 tracked files were present, with zero sparse or missing entries. Installed source was materialized directly from the exact package-lock Git pins, with every blob checked: bw-board cda715c1, package.json plus complete src/ (405 files, 7,789,477 bytes); bw-circuit-ui 659431ce, package.json plus complete src/ (862 files, 4,527,428 bytes). No replacement source fixture was used.

Command: `node --test test/no-nul-in-text.test.mjs`, Node v24.22.3. Hosted Build uses Node 22, so these local results remain separate from the fresh composed-head hosted qualification. The normal composed source checkpoint `8a4863f86d2b81da7ac2418130aca6638b4958e8` also includes the independently verified CAD fixture metadata correction. Its supplier, runtime and application bytes remain unchanged.

## Complete original hosted transcript

The complete original UTF-8 log is preserved without alteration in [hosted-unit6-original.log.gz](hosted-unit6-original.log.gz). Gzip compression is deterministic (mtime zero); decompression was checked byte for byte. The raw log was also saved as Git blob `48c1896c31eae76beff9790ca4f597ba98fee4ac`.

| Representation | Bytes | SHA256 |
| --- | ---: | --- |
| Original UTF-8 | 2,103,563 | `8d3b1e5ec12c54452463424ee7210fb7bb29d0ec974b01fb9cf6c665544bf46c` |
| Gzip | 273,797 | `c5c9783a721ecf70c059dbe7e0f38da434d5c77491392c8201c32bcb063800e5` |

## Independent hosted supplier and history identity

The original corrected head's separate [unit 5/8](https://github.com/CrispStrobe/brickwright/actions/runs/46264945701/job/141355471969) passed on actual checkout b54ac205 with supplier `06aa0eb`. Its 2,235-test census is 2,225 passes, zero failures/cancellations, eight existing skips and two existing TODOs. The complete 393-file supplier equality actually executed, as did exact GPIO inventory, all three adoption controls, the five new sealed-receipt refusal controls and the installed-baseline history refusal. The tracked scan judged 14,960 files and 192 receipts, with 7,976 existing role exclusions and zero unreadable files. All skip/TODO names and reasons matched the independently observed earlier baseline; none skips CrispBASIC supplier identity.

The whole original Build remains red because of its separately retained unit 4/unit 6 failures. This successful identity shard is not represented as a successful whole Build. Its complete original transcript is preserved in [hosted-unit5-identity.log.gz](hosted-unit5-identity.log.gz).

Original UTF-8: 5,311,962 bytes, SHA256 `de0f05f06b6b8a30a175d598b594e6d83040ab41f7f6cda6015477e3ded5c1e3`. Gzip: 799,043 bytes, SHA256 `6c84d036ed05a6e34426cc7924386323ac6cb0d04282a0a653b0efffa1c3a18a`.

## Complete local before/after transcripts

Join each JSON line array with an empty string and encode as UTF-8 to recover the exact original bytes. These are historical narrative records under the existing documentation role.

### Original complete guard failure

Original bytes: 7360. SHA256: `9b546c76bb2c5b8e3a3f4cca9595c72f9d0781cbe76b3dbf9e1799a806caa5bb`.

```json
[
  "✖ tracked app and installed upstream source text is free of NUL bytes, except the 2 KNOWN with their pins (1443.163136ms)\n",
  "ℹ scanned 21329 text files; skipped 2871 binary by role; 0 unreadable\n",
  "✔ the binary roles name real formats, and no text format is among them (0.918199ms)\n",
  "✔ DWG is binary by format while the same NUL bytes in drawing text still fail (1.733245ms)\n",
  "✔ mutation: a NUL in a .js file is red naming file, line, offset and context; the same bytes in a .png are not (0.426486ms)\n",
  "✔ a disk image is binary by role, and the one this repo tracks is skipped whole (50.650662ms)\n",
  "✔ REPORTING IS BOUNDED: a mostly-NUL file under an unlisted extension fails BY NAME, and fast (45.832305ms)\n",
  "✔ mutation: a KNOWN entry whose NUL is gone is stale, and one whose count moved is a finding (0.366218ms)\n",
  "✔ the live tree: KNOWN today is exactly the files that still carry a NUL, and this file carries none (0.714419ms)\n",
  "ℹ tests 8\n",
  "ℹ suites 0\n",
  "ℹ pass 7\n",
  "ℹ fail 1\n",
  "ℹ cancelled 0\n",
  "ℹ skipped 0\n",
  "ℹ todo 0\n",
  "ℹ duration_ms 1703.064511\n",
  "\n",
  "✖ failing tests:\n",
  "\n",
  "test at test/no-nul-in-text.test.mjs:199:1\n",
  "✖ tracked app and installed upstream source text is free of NUL bytes, except the 2 KNOWN with their pins (1443.163136ms)\n",
  "  AssertionError [ERR_ASSERTION]: literal NUL byte(s) in tracked text:\n",
  "    packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 5: literal NUL — …�7zXZ<NUL><NUL>\u0004�ִF\u0002<NUL>!\u0001\u0016<NUL><NUL><NUL>t/��… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\n",
  "    packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 6: literal NUL — …�7zXZ<NUL><NUL>\u0004�ִF\u0002<NUL>!\u0001\u0016<NUL><NUL><NUL>t/��'… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\n",
  "    packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 13: literal NUL — …�7zXZ<NUL><NUL>\u0004�ִF\u0002<NUL>!\u0001\u0016<NUL><NUL><NUL>t/��'��<NUL>]<NUL>&�… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\n",
  "    packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 17: literal NUL — …�7zXZ<NUL><NUL>\u0004�ִF\u0002<NUL>!\u0001\u0016<NUL><NUL><NUL>t/��'��<NUL>]<NUL>&�F<NUL>\u0018�… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\n",
  "    packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 18: literal NUL — …�7zXZ<NUL><NUL>\u0004�ִF\u0002<NUL>!\u0001\u0016<NUL><NUL><NUL>t/��'��<NUL>]<NUL>&�F<NUL>\u0018��… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\n",
  "    packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz: and 2354 more NUL(s), 2359 in all — if this file is binary by format, add its extension to BINARY_BY_ROLE with its reason\n",
  "  + actual - expected\n",
  "  \n",
  "  + [\n",
  "  +   'packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 5: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)',\n",
  "  +   \"packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 6: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��'… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\",\n",
  "  +   \"packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 13: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��'��<NUL>]<NUL>&�… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\",\n",
  "  +   \"packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 17: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��'��<NUL>]<NUL>&�F<NUL>\\x18�… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\",\n",
  "  +   \"packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 18: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��'��<NUL>]<NUL>&�F<NUL>\\x18��… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\",\n",
  "  +   'packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz: and 2354 more NUL(s), 2359 in all — if this file is binary by format, add its extension to BINARY_BY_ROLE with its reason'\n",
  "  + ]\n",
  "  - []\n",
  "  \n",
  "      at TestContext.<anonymous> (file:///workspace/scratch/be1c59ce59d3/brickwright-xz-role-20261129/test/no-nul-in-text.test.mjs:224:12)\n",
  "      at Test.runInAsyncScope (node:async_hooks:227:14)\n",
  "      at Test.run (node:internal/test_runner/test:1402:25)\n",
  "      at Test.start (node:internal/test_runner/test:1262:17)\n",
  "      at startSubtestAfterBootstrap (node:internal/test_runner/harness:387:17) {\n",
  "    generatedMessage: false,\n",
  "    code: 'ERR_ASSERTION',\n",
  "    actual: [ 'packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 5: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)', \"packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 6: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��'… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\", \"packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 13: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��'��<NUL>]<NUL>&�… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\", \"packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 17: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��'��<NUL>]<NUL>&�F<NUL>\\x18�… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\", \"packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz:1 byte 18: literal NUL — …�7zXZ<NUL><NUL>\\x04�ִF\\x02<NUL>!\\x01\\x16<NUL><NUL><NUL>t/��'��<NUL>]<NUL>&�F<NUL>\\x18��… (an escape was probably meant; a NUL makes grep, diff and merge call this file binary)\", 'packages/crisp-basic/validation/firmware/compiler-main-boards-20261128/compiler-main-boards-20261128.tar.xz: and 2354 more NUL(s), 2359 in all — if this file is binary by format, add its extension to BINARY_BY_ROLE with its reason' ],\n",
  "    expected: [],\n",
  "    operator: 'deepStrictEqual',\n",
  "    diff: 'simple'\n",
  "  }\n"
]
```

### Corrected complete live-source guard

Original bytes: 1137. SHA256: `cee17b7cd580b0afcc2e73a25c4cb4502b1a53f9abb883214990985cddcbf6c7`.

```json
[
  "✔ tracked app and installed upstream source text is free of NUL bytes, except the 2 KNOWN with their pins (1601.151807ms)\n",
  "ℹ scanned 21328 text files; skipped 2872 binary by role; 0 unreadable\n",
  "✔ the binary roles name real formats, and no text format is among them (0.609485ms)\n",
  "✔ DWG is binary by format while the same NUL bytes in drawing text still fail (2.009741ms)\n",
  "✔ XZ is binary by format while the same NUL bytes in source text still fail (4.777095ms)\n",
  "✔ mutation: a NUL in a .js file is red naming file, line, offset and context; the same bytes in a .png are not (0.514685ms)\n",
  "✔ a disk image is binary by role, and the one this repo tracks is skipped whole (63.342024ms)\n",
  "✔ REPORTING IS BOUNDED: a mostly-NUL file under an unlisted extension fails BY NAME, and fast (50.676645ms)\n",
  "✔ mutation: a KNOWN entry whose NUL is gone is stale, and one whose count moved is a finding (0.338077ms)\n",
  "✔ the live tree: KNOWN today is exactly the files that still carry a NUL, and this file carries none (0.754719ms)\n",
  "ℹ tests 9\n",
  "ℹ suites 0\n",
  "ℹ pass 9\n",
  "ℹ fail 0\n",
  "ℹ cancelled 0\n",
  "ℹ skipped 0\n",
  "ℹ todo 0\n",
  "ℹ duration_ms 1884.38247\n"
]
```
