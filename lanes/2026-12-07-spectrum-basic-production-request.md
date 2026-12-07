# Spectrum BASIC production compiler response

Owner: Codex Media Lab continuation. Worktree: /tmp/bw-spectrum-probe-request.z2OImb/app.
Base: 2532632bb548da2c0d3fa494bb861e4fa0819561. Branch: fix/spectrum-basic-production-request-dec7. Status: active.

Scope: fix the Spectrum BASIC browser probe's hosted compiler response
matcher for generated C source-line directives. Test the actual request
contract without launching a local browser. Stack on Brickwright #2250.
No machine, compiler, dependency or hosted workflow changes.

Status: DONE candidate. The Spectrum run requests source-level records, so
the production compiler request begins with a #line directive. The browser
probe expected the target comment at byte zero. The new response matcher
checks the endpoint, method, request shape and target marker on its own
line. It preserves compiler errors and reports the editor status if the
response never appears. Ten focused Spectrum tests passed, including
hosted assembler and SDCC. Separate real hosted requests for 48K and 128K
each returned a BASIC ROM and SDCC editor line records. No browser launched.
