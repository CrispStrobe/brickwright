# Final combined source qualification

The complete unchanged source suite passes **1,217/1,217 tests**, with **32 suites** and zero failures, skips, cancellations or TODOs. It includes main through `011d926798859e7f1363932ae05c0afdcb912e1c` and the one-line trainer fixture synchronization. All 91 selected input hashes remained unchanged during the final run.

The successful command is `NODE_OPTIONS=--max-old-space-size=192 node scripts/test-source.mjs`. It keeps the entire existing 68-file list, serial execution and every assertion. Two earlier ordinary invocations ended when the native-editor child process received `SIGKILL`; its complete isolated file then passed 11/11. The bounded-heap invocation completed the entire suite. These observations do not establish the external kill cause.

The earlier main2609 run contains four real stale-fixture failures. The correction calls the production `syncCodeRunRoute()` after the fixture replaces `vm.runtime`; all other fixture bytes and the production ownership guards are unchanged. Its complete handoff file passed 86/86, and the later [Controller/handoff group](../controller-011/README.md) passed 185/185.

[Exact commands, results, input hashes and original attachment hashes](../../../../receipts/2026-12-14-native-final-source-011.json) distinguish each observation. The [successful full TAP](source-011-qualified.tap), both interrupted runs, the original trainer failures and [isolated native-editor TAP](native-editor-isolated.tap) are preserved byte-for-byte. This local source result does not replace the required hosted production, complete firmware-export and both-root supplier gates.
