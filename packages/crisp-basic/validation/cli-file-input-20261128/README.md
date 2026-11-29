# CLI text and tokenized input qualification

Source checkpoint: `111ba7a60f9b8039d8a87df9f55a5fada1be1fde`, based on
standalone main `155ad5a9a78487580a3bf9f89b03390a775a155b`.
The source tree is `cfc33df0f3dc0c42fada5933cfd43aa23b5e9964`.

Valid UTF-8 `À` contains byte `80`, and a numbered source line can place CR at
the offset encoded by its initial ASCII digit. The old compiler heuristic
therefore refused valid CRLF source. Complete binary framing alone is also
insufficient: CR-only numbered ASCII text can match every record boundary and
was misread by the run and bundle CLIs. The exact initial bytes, diagnostics,
BBCSDL output and direct C99/GCC comparison are preserved in
`before-main-reproduction.json`; the exact main source manifest is retained.

All three CLI routes now prefer lossless UTF-8 with the existing admitted
source controls. Otherwise they use the unchanged tokenized-record recognizer.
Printable unsupported Unicode and malformed nonrecords retain source
diagnostics. Explicit `Uint8Array` interpreter/bundle API input retains its
binary meaning. This is a deterministic policy for an intrinsically ambiguous
format pair; it does not claim perfect automatic disambiguation.

## Executed evidence

- `qualified-66.tap`: all 66 source, detokenizer, compiler CLI, native file-route,
  existing CLI and parser checks passed, with no skips. This includes 8 new
  classification checks and 6 actual native file-route/library checks.
- Three text fixtures are executed through direct-string BBCSDL, the run CLI,
  the bundle CLI and its native executable, and the compile CLI and its GCC
  executable. Each comparison uses raw bytes.
- A binary fixture is loaded through BBCSDL `CHAIN`, independently of the
  JavaScript detokenizer, then compared with both interpreter file routes.
  Compilation refuses that binary before creating outputs.
- The pinned upstream `aagfxlib.bbc` file is hash-checked and remains binary
  input. This check does not execute the graphics library.
- Raw controls and corrupt UTF-8 are refused at their source positions by
  every file route. The unit cases retain BOM, newline and explicit binary
  behavior, unsupported Unicode diagnostics, all existing binary endings,
  and rejection of incomplete records.
- `old-cli-routing-negative-control.tap`: restoring exactly the three old CLI
  entry points makes the three new text regressions fail; the other three
  cases pass. The repaired source was restored byte-for-byte afterward.

The current native loader was rebuilt from locked BBCSDL sources using the
repository builder, GCC 14.2 and NASM 2.16.03. The executable hash, source and
build input hashes, command, fixture bytes and artifact hashes are in
`qualification.json`; `native-build.json` is the actual builder receipt.

The earlier 41-case pass and expanded 62-pass/4-failure run with an older
native host remain separately labeled. Those four failures were existing
parser cases that require the newly merged literal DATA/REM loader changes.
The rebuilt current loader passes all four without changing their tests.

Local execution here is Linux x64. This receipt does not claim new ARM,
WASM/browser, board or hardware execution, or requalify the full language.
Brickwright's immutable `550f8396` package/compiler pin is unchanged.

## ARM hosted fixture-path follow-up

The first exact-head ARM push run (`46202759636`, source `fbca57a4`) passed
187 core tests and 86 of 87 native tests on each of ARM64 and ARMv7. All five
new actual execution/refusal cases passed. The remaining library fixture
incorrectly looked beside the cross-target executable, while the builder and
native session use the shared repository `.build/lib` directory. The failure
and exact checkout/job evidence are retained in
`arm-fixture-hosted-failure.json`.

The narrow correction changes that fixture lookup and removes the unused
`dirname` import. Its SHA-256, terminal-byte and binary-routing assertions are
unchanged. All six native file-route tests pass locally again. Two additional
single-fixture invocations pass with the exact ARM executable-path settings;
these path checks are not ARM execution evidence. Their commands, scope and
current test fingerprint are in `arm-fixture-path-correction.json`.
The original qualification remains bound to its original source checkpoint.
Fresh hosted ARM execution must qualify the successor head.
