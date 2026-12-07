# logoc browser package admission — 6 December 2026

`logoc-browser-8cbc25a.tar.gz` is CrispLogo's WebAssembly `logoc` package from
[CrispLogo #86](https://github.com/CrispStrobe/CrispLogo/pull/86), source
`8cbc25a8b578d63c6765de0e4d55624f8d30ee95`. Its size is 227,961 bytes. Its SHA-256 is
`9a96f212e1b512d91d28a5737c80b4bc74aa92909dc807590412d405736f0b8d`.

It was built with `scripts/package_logoc_browser.py` using Emscripten 4.0.23
from emsdk `7e1b0f258bba6269d03a505fb448f9eb91aa31ab` on macOS arm64. Two
clean builds in different directories produced the same archive. The
supplier's `verify` command, its five tamper checks and `tests/test_wasm_compiler.mjs`
(6/6) passed against the unpacked copy. CrispLogo's browser workflow
[run 47632342853](https://github.com/CrispStrobe/CrispLogo/actions/runs/47632342853)
builds the same package on Linux. It succeeded, and its `logoc-browser.tar.gz`
is byte-identical to the archive above: SHA-256 `9a96f212…0b8d`, 227961 bytes
(compared on 6 December 2026). The run on the merged CrispLogo commit
`b5496f3` builds a different `logoc.wasm`, because the 32 commits it adds
change the compiler sources; adopting it is a separate pin move.

```sh
node scripts/package-crisplogo-compiler.mjs --archive \
  docs/receipts/crisplogo-compiler-20261206/logoc-browser-8cbc25a.tar.gz
node scripts/package-crisplogo-compiler.mjs --check
nice -n 19 node --test test/logo-em44-code.test.mjs
```
