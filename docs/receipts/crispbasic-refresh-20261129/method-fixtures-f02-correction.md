# Code menu, KIM-1 fetch and STC fixture correction

Parent `8ca2d7b36379353b02013d5ebcfa7d1b576c48b2` preserves actual product source from the hosted `f02e6ba95aeef65b79863603b87386590ef919c7` merge. Only three test files change.

The unchanged focused suite reproduced **15 tests:12 pass/3 fail**, zero skip/cancel/TODO. Code menu omitted the actual DOS-language predicate and its provider therefore refused delivery; KIM-1 expected one fetch argument although the producer now explicitly passes undefined as its second argument; STC omitted the actual remote-toolchain policy and authored ASM language.

The corrected suite uses the real DOS-language predicate and extracted standalone-BASIC predicate, retaining all chooser/save/busy/lifecycle checks and additionally refusing regeneration for SQL, Logo and standalone BASIC. KIM-1 preserves the exact immutable URL/hash refusal and asserts exactly one request with the actual optional argument. STC uses the actual distribution policy and extracted locale selector, retains every HEX/device/oscillator/delivery assertion, and proves deny mode makes no hosted request or firmware event. Its environment is restored afterward. No application, pin, workflow or dependency declaration changes.

Command: `node --import ./scripts/lib/register-gui-scope.mjs --test test/editor-file-menu-actions.test.mjs test/kim1-library.test.mjs test/stc-asm-run.test.mjs`. Final **15/15 pass**, zero skip/cancel/TODO/failure. Complete after log SHA256 `81ccb2f9d548a4ed579fae90b94826fb1a94ad36baeb1068eaa6ee5980c8487f`. Independent source review accepted all three bounded corrections; hosted full Build still must qualify the integrated source.

Archive `method-fixtures-f02-complete-evidence.tar.xz`: 5600 bytes, SHA256 `91cc41f62f9554bb15f48dd546adb089170e03925a499b1f18118de190ff96de`. All before/after logs, exact command/source metadata, binary source diff and member hashes are retained; every archive member was re-read and byte-verified.
