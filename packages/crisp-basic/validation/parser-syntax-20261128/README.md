# BBCSDL parser and source audit

## Findings and corrections

- Stored token streams can be crunched without spaces. Expanding tokens to
  text without reconstructing delimiters changed `r AND SGNr` into a variable
  named `rANDSGNr`, and `TRUE TO` into `TRUETO`. The interpreter and bundler
  now retain those token boundaries. Raw DATA, REM and star-command bytes
  remain literal data.
- Binary records containing both zero and positive line numbers no longer
  receive invented numbers. They produce a mapped mixed-numbering diagnostic
  under the existing source contract instead of silently changing line targets.
- Binary decoding now belongs to the interpreter and bundle paths. The C99
  compiler accepts text and reports an explicit diagnostic for binary input.
- Both C source loaders used an independent textual REM search to decide which
  high bytes and tabs were literal. That rejected valid unquoted `DATA café`
  and compact `IFTRUE THENREM café`, and silently changed a literal DATA tab
  to a space. Loading now uses the pinned tokenizer's actual literal modes.
  Existing runtime calls to `lexan` retain their original behavior; the loaders
  select a text-only wrapper that continues to reject raw token injection.
- `10E1=7` is line 10 followed by assignment to the variable `E1`. Source
  preparation no longer rejects this legal no-space form as exponent notation.

The token assignments and lexical behavior were checked against permitted
BBCSDL commit `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`. No proprietary
compiler was used. `reference-tokenizer.mjs` checks the locked source hashes
and compiles the original tokenizer in isolation. Its four successful lexical
checks are recorded in `reference-tokenizer.json`; this is a tokenizer check,
not an interpreter execution claim.

## Fresh local validation

- `unit.log`: **28/28**, covering source preparation, binary decoding and
  compiler CLI behavior, including binary refusal and the E1 case.
- `native.log`: **81/81**, covering the full native runtime, CLI, native corpus,
  native bundles and **12 new parser/bundle checks**. These execute the freshly
  rebuilt x64 interpreter. The crunched binary is also loaded directly through
  BBCSDL `CHAIN`, bypassing the JavaScript detokenizer, and its output matches
  the decoded path exactly. There are no failed, cancelled or skipped tests.
- `receipt.json` binds these logs, source inputs and the native executable.
- `baseline-guard.jsonl` records actual old-WASM behavior for the original
  loader bug. It contains expected failures and must not be counted as a
  candidate pass. The old module's exact digests are in `receipt.json`.

The executable implementation is the code at `b91541faf56cb5b580fb4f8c4e1a2d105474dd2c`.
The subsequent checkpoint corrects the test abbreviation (`R.` is RETURN,
so the comment fixture uses `REM.`), adds actual binary bundle API/CLI
execution and direct raw-binary `CHAIN` parity, and records evidence. Source-input digests are authoritative for
the final tested composition.

Fresh WASM and ARM execution of the changed tokenizer wrapper requires the
corresponding builds and is not claimed by this local receipt. The integrated
GitHub workflows rebuild and test those targets separately. Existing source
encoding, line-length and numbering limits remain in force. The compiled
language remains the explicitly documented subset.

## Reproduction

With native build prerequisites installed and `TMPDIR` set to a writable
directory when necessary:

```sh
npm run build:native
node --test tests/source.test.mjs tests/detokenize.test.mjs tests/compiler-cli.test.mjs
node --test tests/runtime.test.mjs tests/cli.test.mjs tests/native-corpus.test.mjs tests/bundle-native.test.mjs tests/parser-native.test.mjs
node validation/parser-syntax-20261128/reference-tokenizer.mjs /path/to/BBCSDL
```

After rebuilding WASM with the pinned Emscripten version:

```sh
npm run build:wasm
node --test tests/parser-wasm.test.mjs
```
