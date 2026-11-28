# CrispBASIC production repair composition

This checkpoint reconciles the existing production driver repair `bae4211087c236162f51de6e5d50b1e5c3af786d`, the inherited integration repair slice `c1e858a53dfc2f507fadfbd812541ada4986e43e`, and the reviewed browser-profile/Pico repair `6b2eb2b1308ebc2c79a1c822edf98d705d1af23a`. All three histories are preserved. The latter is source-identical to `312fffa6ccc6fe1c0e553ff4bc666d7a4f6489e3` and also records the earlier driver reconciliation.

## Resolved behavior

- The explicit browser BASIC profile uses the existing CrispBASIC WASM runner for generic browser programs on authored targets. It does not claim firmware, media, or native interpreter availability. Existing native profile ordering and defaults remain covered by the profile tests.
- Circuit access still uses the existing real Board host and its supported-controller, logical-pin, solver, ownership, and cleanup checks. No pin map or runtime substitute was introduced.
- BASIC is excluded from the Pico MicroPython send action. Media-backed Pico BASIC firmware selection retains the three existing exact identities and excludes the browser profile.
- The compile receipt checks the actual published document-buffer object. All conversion, project, animation, MakeCode, language, and edit ownership refusals remain.
- The browser-profile label uses the existing English/German `basicCrispEngine` translation.
- The driver observes the published operation status, operates the public Info control for reports, and waits for the selected Blocks transition after project upload before re-entering Circuit. Its existing displayed-board, part-identity, and netlist-error conditions remain unchanged.
- The redundant additional upload-state wait from the external driver is omitted. All fourteen original scenario names and the original timeout vector from `bae421` are retained. The driver has 183 assertion sites versus the predecessor's 181; the two additions verify the public profile selection.
- The newly tracked package copy of `bw-matrix/code-languages.js` is omitted, preserving the existing overlay preparation policy. Both already tracked importer mirrors are byte-identical.

## Verification

The reconciled production source passed one combined local invocation with **166 tests, 166 passes, zero failures, zero skips**: 92 browser/profile/conversion/harness cases, 20 actual STC compile-and-Circuit-delivery cases, 34 actual Board-host cases, six reference-render/localization cases, seven compiler-load-policy cases, and seven runner-status localization cases. This used the real pinned Board/Circuit source graph and actual Babel dependencies, with no runtime engine stubs. The compiler-load-policy test fixture was the separately reviewed root repair `c27da09`, intended for the final combined candidate.

The CAD lifecycle test is the exact tested blob `e8b79aeafc7e646cfeeec627788919328618ee9b` from `0dd047e29239088e854ea063c9fd9b906d05a933`. It passed all ten cases with actual locked React 16.14 and the Git-verified CAD SDK; removing the real style append failed its assertion. Final integration retains that repair's ancestry separately.

Published driver Git blob: `b3a05877c40dd2de36e64dc109fbe0abf7841755`.
Published driver SHA-256: `75dfbea00728184fecb93d4d072e2d5f2cfa1e33afef2d370aae6b365d7ba684`.
Published importer Git blob (both mirrors): `7fe0463210f897a44b36894079184619dbb90b1f`.

The historical `bae421` production run passed eight scenarios and exposed six missing-profile failures. The complete fourteen-scenario hosted production run and the final combined-head repository checks remain required; these focused results do not replace them.
