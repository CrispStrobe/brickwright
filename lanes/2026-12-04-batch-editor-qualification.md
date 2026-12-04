# Integrated Code editor qualification

- Owner: Codex Media Lab continuation
- Worktree: /private/tmp/bw-batch-proof.KcDlPg
- Base: fd70c67d063d9f133da51bd5b43685b259543385
- Status: DONE in candidate
- Scope: Fix batch PR #2250's production Spectrum ASM Examples journey and route the authored MicroPython serializer through the existing registered compiler module. Touch only the tests or mirrored Code modules directly responsible for those observed gate failures.

The Spectrum test reproduced an empty lesson list before the fix. Both models
now expose the Spectrum-only list, with no generic Z80 breadboard starter.
The authored MicroPython and registered compiler tests passed (8 checks).
The [source gate](https://github.com/CrispStrobe/brickwright/actions/runs/47348797665/job/145100179662)
and [production journey](https://github.com/CrispStrobe/brickwright/actions/runs/47348798063/job/145099963591)
record the previous failures.

[The next production journey](https://github.com/CrispStrobe/brickwright/actions/runs/47359605192/job/145201673517)
ran the 48K C example through the Controller and reached the Assembly
example picker. The verifier now selects the intended example by ID when
its title opens a group of variants. The source and red ULA pixel checks
still verify the actual loaded program and resulting frame.

[The combined production run](https://github.com/CrispStrobe/brickwright/actions/runs/47389791605/job/145256198683)
passed the ESP8266 wired LED check and 48K C rendering. It reached the
Assembly lesson, then timed out waiting for a source text locator. The
standalone loader regression now exercises cancel and accept on both models.
The browser probe observes the project title and the editor's complete text
across syntax spans, and records the editor state, confirmations and page
errors on failure. The red ULA pixel still establishes successful execution.

[The title and source observation run](https://github.com/CrispStrobe/brickwright/actions/runs/47403812962/job/145293709185)
confirmed that the 48K Assembly lesson set the expected project title.
Neither the editor nor its selected language control was present after the
load. The next probe reports a caught render error from the Code boundary
immediately and includes the active tab and any fallback editor in failures.

[The Code boundary trace](https://github.com/CrispStrobe/brickwright/actions/runs/47407543392/job/145310213611)
identified the stack overflow. Spectrum has no BASIC profile, so the undefined
profile selected a default that read the same document snapshot again. Code
now checks that the state-derived profile exists before using it. The new
document integration test reproduced the overflow on the old source and
passed for both Spectrum models after the fix. All 42 tests in that suite passed.

[Production Browser on the corrected source](https://github.com/CrispStrobe/brickwright/actions/runs/47416516399/job/145357539769)
ran C and Assembly on both Spectrum models and verified the expected red ULA
border. The next check still expected an empty Spectrum C picker. It now
compares the rendered list with the Spectrum C catalog and explicitly tests
that the full library's BASIC filter excludes the Scratch stage countdown
until the stage is selected.

[Production qualification](https://github.com/CrispStrobe/brickwright/actions/runs/47436043559/job/145404903465)
passed the four Spectrum C/Assembly runs, the scoped gallery, the live language
matrix, and the remaining production checks. The current batch also includes
the native Bluetooth changes on main through #2278. The only executable
differences from the qualified combination are the mirrored Bluetooth module
and its tests. The combined tree passed all 86 native Bluetooth unit checks.
