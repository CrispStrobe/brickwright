# CPC, Robot menu and ASM startup qualification

Qualification date: 14 December 2026. The original integration candidate was
`23e3af1143847b8b57452c57f1f15c784a6ae7c6`. These receipts cover the small
test/verifier corrections described below; they do not declare the complete
integration candidate green. `manifest.json` binds the relevant source files and
the retained originals to SHA256 hashes.

## Observed results

| Check | Result | Retained evidence |
| --- | --- | --- |
| Complete CPC suite | 7 passed; 0 failed, skipped or TODO; 0 raw stdout bytes | `cpc.tap`, `cpc.census.json` |
| CPC execution census | Passed, exit 0 | `cpc.audit.txt` |
| Original English CPC tour, negative transport control | Behavior passed 1/1; original logging emitted 1,859 raw stdout bytes | `cpc-raw-control.tap`, `cpc-raw-control.census.json` |
| Original logging through the unchanged census audit | Refused, exit 1, specifically for raw stdout | `cpc-raw-control.audit.txt` |
| Robot menu and complete connection-pane suites | 68 passed; 0 failed, skipped or TODO | `robot-menu.tap` |
| ASM profile source suite | 3 passed; 0 failed, skipped or TODO | `asm-profiles.tap` |
| Real GUI machine-settlement controls | 2 passed; 0 failed, skipped or TODO | `asm-startup-browser.log` and the accompanying test script |
| Complete local ASM gallery verifier | i8086 passed; eater6502 reached assembly but its HTTPS request failed certificate validation | `asm-artifact-fixed.log` |

## CPC transport correction

The seven CPC tests already executed their behavior assertions. The two guided
tour tests also wrote their reports through `console.log`. The execution census
recorded these raw stdout events under a relative filename separately from the
absolute filename used for test results. In the failed integration shard, the
relative, zero-test entry could replace the seven-test entry during the audit's
filename lookup. Raw stdout was independently forbidden by that audit.

The correction sends each unchanged report through `t.diagnostic`, retaining its
language, activity identity and report fields. The complete suite now produces a
single seven-test census entry and all 36 bilingual activity reports, with no raw
stdout. The audit and its zero-stdout requirement are unchanged.

The original English tour was also executed from an isolated copy of the
original test source. Its behavior passed, while the unchanged audit rejected
its 1,859 raw bytes. All 18 English report objects matched the corrected run
field for field. The positive and negative audit executions used an isolated,
one-file fast-suite root containing copies of the repository's existing audit,
list, skip-pointer and TAP-outcome modules. This isolates the CPC transport
verdict from unrelated suite files; it is not a full fast-suite audit.

The complete suite command was:

```sh
node --test \
  --test-reporter=tap --test-reporter-destination=/tmp/cpc-final-gates.tap \
  --test-reporter=./scripts/lib/test-census-reporter.mjs \
  --test-reporter-destination=/tmp/cpc-final-gates-census.json \
  test/electron-cpc.test.mjs
```

## Robot menu fixture correction

The production Robot Lab unmount cleanup guards its optional menu callback as
`attempt(() => this.unregisterMenu?.())`, after setting `_menuMounted = false`.
The source assertion still required the obsolete unguarded spelling. Only that
assertion was updated. The complete two-file run includes the existing behavior
test that releases independent registrations and runtime resources after earlier
cleanup faults. Removing cleanup, dropping its guard or moving it ahead of the
mounted flag each failed the corrected assertion in separate mutation controls.

```sh
node --test --test-reporter=tap \
  test/robot-editor-menu.test.mjs test/robot-lab-connection-pane.test.mjs
```

## ASM startup and machine-settlement correction

The original hosted production job
[151455596670](https://github.com/CrispStrobe/brickwright/actions/runs/49229107001/job/151455596670)
failed before the eater6502 example loaded: `selectCodeLanguage` waited for an ASM
button in the inline row or the open language menu. i8086 passed. The original
hosted log is retained in `asm-hosted-original.log`.

The verifier selected a machine with `selectOption` and immediately began
language selection. A real machine switch awaits project saves, compilation and
other application work. During that switch, `applyDeviceSelection` closes the
language menu. If the verifier opened `+` while the switch was still pending,
its next ASM locator wait saw neither an inline ASM button nor an open menu.

The portable browser control holds the first real `saveProjectSb3` promise,
without changing its bytes or result. It lets the switch finish between the
existing language helper's real `+` click and its next locator wait:

- Before settlement, the device is Scratch stage, the menu is visible, and the
  inline languages are Pseudo, Python and JavaScript.
- After the recorded switch outcome is `applied`, the device is eater6502, the
  menu is closed, and the inline languages are Pseudo, C and BASIC.
- The old language-selection continuation then fails on the same ASM locator.
- The positive control waits for the real applied switch first, then reaches
  the actual ASM editor while retaining eater6502.

The verifier now uses the existing `openCodeAfterProjectLoad` and
`selectCodeMachine` helpers, with diagnostic capture enabled so the latter
actually checks completion. Waiting for the initial project also respects the
existing project fetcher's transition back to Blocks. All gallery-size, source,
eight-LED, output, request-target and page-error assertions remain unchanged. No
application source or execution deadline was changed.

Run the focused control against an assembled GUI with:

```sh
node docs/validation/native-app-final-gates-20261214/cpc/asm-startup-browser.test.mjs \
  http://127.0.0.1:8619/
```

This qualification used the actual `github-pages` artifact from
[Build run 49229106907](https://github.com/CrispStrobe/brickwright/actions/runs/49229106907),
artifact ID `16725495096`. Its build stamp is `ffafb4e`, matching the original
production run's merge revision. The archive was served directly from its tar
without rebuilding or modifying application bytes. Browser and server ran in
one process environment; a private Chromium 158 executable supplied the missing
local browser runtime.

The first unchanged local verifier reached assembly rather than reproducing the
hosted scheduling failure naturally; `asm-artifact-original.log` retains that
outcome. The controlled scheduling test above reproduces the specific missing
precondition. The repaired complete verifier also reached assembly. Its
eater6502 POST to `https://stc-compiler.vercel.app/assemble` was refused by the
local browser with `net::ERR_CERT_AUTHORITY_INVALID` under the environment's
HTTPS proxy. There is no certificate bypass, mocked assembly result or positive
claim for the complete local gallery run.

The final hosted production job must execute both examples normally. Because
the original step uses `set -euo pipefail`, the subsequent profile-picker and
matrix-UI verifier commands in that step were not reached after the ASM failure;
the complete step must also pass before landing.

## Independent review observations

All five peripheral topology fixture hashes were independently compared with
their original JSON at `23e3af1143847b8b57452c57f1f15c784a6ae7c6`. The original
terminal partitions and the newly seated fixture partitions match. The only
original terminal absent from a resolved net is the intentionally unused
`shift.qh` output in the seven-segment fixture, represented as a singleton. The
current seating suite passed 9/9, including carrier removal, unknown-carrier
and an injected row-short negative control.

The BIORHYTHMS source prints `TAB(1,23)` followed by `INPUT LINE "> "` at each
line-input checkpoint exercised by the wave route. The cursor helper normalizes
only its eight-pixel underline, at x=24..31 and y=191 in the 320×256 frame. Its
six focused tests passed; the complete INKEY frame, neighboring pixels and
distant pixels remain exact, and partial underlines or wrong colors are refused.

Current Build shard 5, job `151448815799`, completed with zero actual test
failures. Its sole failed audit check was the missing execution pointer for the
two skipped `electron-drawing.test.mjs` cases. No execution pointers or root
qualification index were changed by this evidence work.
