# Current-main clock-helper follow-up

Source `5a76690939d9e2faf258790e16eccf616902f74d`, tree `e225ef09927bf7284870abcb1f0215d800ec779c`, preserves both parents:

1. `f47d4c4b0074e11c7acb3392ab4e5ae2fd48ffb3`: reviewed lifecycle correction and complete original evidence.
2. `5ea7554b17f726ac955cc905a2231fc9a77930d5`: the current-main integration including main4a63.

An independent `git merge-tree --write-tree` reproduces pure merge tree `c3eae99bc7dda05cfa5a2cadd82174f14a9334e2`. Exactly one authored path differs from that merge: `test/machine-runner-board.test.mjs`.

Main moved the unchanged 425-byte `boardAtClockOrigin` function body into `lib/bw-debug/board-clock-origin.js`, and applied its clock translation to Z80 and 8086 as well as 6502. The body SHA-256 remains `27b14f2255b4ebd1c0ac015bbac9881bf16ca0aec514c7364a5b335df8956d05`; overlay and package mirrors are exact.

The gate now imports that same exact module, checks the production runner's import, and executes each actual attachment block. All three CPU routes retain the original public board, original circuit parts, correctly offset timestamps, bound pin forwarding, and the actual factory's options. Thirteen refusal controls cover substituted imports, clock bypasses, detached publications and dropped factory options. There is no compatibility fallback accepting the earlier unwrapped route.

The pure merge reproduced the removed-export failure: 78 tests registered, 77 passed and one file failed before its two board tests registered. The corrected seven-file suite passes 79/79, with zero failures, skips, cancellations or TODOs. The existing real6502 clock/LCD/ROM workbench, both real8086 constructors and complete gate-shape audit are included. The other three lifecycle correction files retain their exact107e blobs.

Complete baseline/after logs, commands, source/diff, normal-merge proof and helper identity are in `clock-origin-5a766909-full-evidence.tar.xz`:

- 8,416 bytes; ten members, all read back and byte-compared.
- SHA-256: `f73d3cee457503c290bed90db67e8e32d90ea10701897fb3862b34c881ce2078`.
- Git blob: `848a7339d1c42e8495d58a27a8f6af450aa05e2d`.
- Corrected full log SHA-256: `900cbe5d19121f122505e2249b1485c41a5053a16c6481ace354a27d16a09347`.

Product, workflow and supplier inputs are inherited unchanged from the two parents. This is bounded lifecycle/clock qualification; complete repository and production-browser acceptance remain separate measurements.
