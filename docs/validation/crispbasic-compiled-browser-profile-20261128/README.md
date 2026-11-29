# Combined compiler and browser-profile qualification

This composition retains both parent routes:

- `3e2bdcb4621b6d28cdbef751668794c8492a1e7f`: compiler request ownership
  through React's queued state commit, on the locked compiler integration.
- `312fffa6ccc6fe1c0e553ff4bc666d7a4f6489e3`: explicit browser interpreter
  profile, public production selection, and preserved Pico firmware scope.

The registry includes native/media interpreters, the `bbc-c99` compiled
profiles, and the separate `crispbasic` browser profile. Existing compiled Uno
and native Pico defaults remain unchanged. An authored explicit profile is
retained. Compile BASIC is visible and callable from the browser profile as
well as the compiled profile; Run on the browser profile uses WASM and the
existing Circuit/CAD ownership path. Unsupported Mega firmware never reuses
the Uno compiler; its browser interpreter remains available separately.

The source merge keeps both public profile labels and both groups of tests.
The actual compile method and JSX discovery predicate recognize the browser
profile. Generated C retains the exact authored BASIC document and target.
All original hosted browser scenarios, assertions and timeouts are preserved.
The vendored 185-file compiler package and compiler asset lock have no changes
relative to the compiler parent.

## Executed on the composed source

Node v24.22.3, 2026-11-28:

```sh
node --test --test-reporter=tap test/code-device-languages.test.mjs \
  test/crispbasic-ui.test.mjs test/crispbasic-conversion.test.mjs \
  test/crispbasic-browser-harness.test.mjs test/crispbasic-production-ui.test.mjs \
  test/crispbasic-compiler.test.mjs
```

**108 passed, zero failed or skipped.** See [node.tap](node.tap). This includes
real compiler emission for explicit browser-profile Uno and Pico sources,
queued React completion, source/target/profile cancellation, native routing,
portable conversion, public profile selection, and Pico action visibility.
Both the complete production JSX and generated browser-shell JSX also parse
with the locked Babel parser.

With `CI=true`, no local media overrides, real reviewed UF2 downloads and
locked rp2040js 1.3.3, `test/pico-basic-hardware.test.mjs` passed **10/10**,
zero skips. The three firmware interpreters execute their UART protocol in
the MCU simulator. See [pico-firmware.tap](pico-firmware.tap). Browser and
compiled profiles are excluded from the exact downloadable firmware inventory.

## Hosted evidence and remaining gate

The exact compiler parent `3e2bdcb` passed its
[real Chromium job](https://github.com/CrispStrobe/brickwright/actions/runs/46192946445/job/141127666766):
**16/16 passed, zero failures, cancellations or skips**. Successful Compile
BASIC completed in approximately 212 ms, where its parent had timed out.
The EVAL refusal, interactive input, rendering, circuit ownership, stop/reset,
and cleanup cases also passed. The relevant original hosted log is preserved
in [hosted-3e-browser.log](hosted-3e-browser.log).

That hosted result predates this profile composition. Full hosted WASM and
production jobs must still pass on the final composed head before landing;
neither the parent result nor the Node/MCU checks is represented as that gate.
