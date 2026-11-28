# Keep the browser interpreter available beside board routes

The [production job](https://github.com/CrispStrobe/brickwright/actions/runs/46189999429/job/141122073292)
completed eight scenarios and failed six before their BASIC execution checks.
The uploaded screenshots show a Code document with `DEVICE UNO` and no BASIC
tab. The language registry offered BASIC only when the source target had a
native interpreter profile. As a result, the ordinary browser interpreter and
portable Circuit/CAD routes disappeared when the authored target was Uno.

The artifact `15282051625` has SHA-256
`4941685a83433e58a04cd3709961b3e90f0798407c5036f94b1a4383b95df3f1`.
Its result identifies commit `36a4690b3649820a39a216ed4ef106766768981f`,
the hosted merge of the alternative production UI repair.

## Product correction

The registry now adds a distinct `crispbasic` profile, labeled
**CrispBASIC (browser)**, for targets without the generic BBC profile. It has
`browser: true`, no downloadable media, and no compiler/native-interpreter
claim. Existing machine defaults and explicit preferences remain in place:
PicoBB and the other Pico interpreters, 6502 BASIC, 8086 profiles, and the
integration branch's compiled profiles are still separate choices.

The browser profile always uses the existing WASM interpreter. A stale Z80
engine setting cannot redirect it. Its optional Circuit/CAD connection still
passes through the real board/session ownership and pin validation. Choosing
the profile does not rewrite or retarget the authored document. The existing
generic BBC/Z80 selector remains available for its original profiles. The
generic Pico MicroPython-send action is hidden while editing BASIC; native
Pico BASIC firmware controls keep their separate media-backed route. An
executable control-predicate test covers the BASIC and ordinary Python/C
branches.

The production driver selects this public profile before the unchanged
interpreter/output/pin/CAD assertions. All fourteen scenarios, existing
timeouts, refusal checks, and cleanup requirements remain active. The driver
does not inject editor state or change the authored hardware target.

## Prerequisite and validation

The accepted firmware scope repair
`a0fc2b897833d4d80b1f46f5aca79de13e8b1c33` is incorporated as a normal merge
parent. It keeps the exact three media-backed Pico interpreters in the UF2
and UART qualification; this new browser profile cannot enter that suite.

The following complete Node suites passed on Node v24.22.3:

```sh
node --test --test-reporter=tap test/code-device-languages.test.mjs \
  test/crispbasic-ui.test.mjs test/crispbasic-conversion.test.mjs \
  test/crispbasic-browser-harness.test.mjs test/crispbasic-production-ui.test.mjs
```

**92 passed, zero failed or skipped.** See [board-node.tap](board-node.tap).
The registry checks distinguish browser execution from native/media claims;
actual editor-method tests preserve Uno/Pico source ownership and exercise the
WASM adapter and Circuit/CAD handoff with a stale Z80 preference. Existing
native-profile, conversion, refusal, lifecycle, and production predicate cases
remain included.

The updated registry also passed the complete `test/pico-basic-hardware.test.mjs`
with `CI=true` and local-media overrides unset: **10 passed, zero failed or
skipped**. The production loader fetched and hash-verified the three reviewed
UF2 files, and the locked rp2040js 1.3.3 simulator executed their real UART
firmware/host protocol. This is MCU simulation, not physical board or USB
execution. See [pico-firmware.tap](pico-firmware.tap). The no-media browser
profile remained excluded by the exact firmware inventory assertion.

Hosted browser execution is still required on the final composed head.
The local managed environment cannot launch Chromium; these Node results are
not described as a full browser or firmware execution pass.
