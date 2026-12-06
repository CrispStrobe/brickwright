# CrispLib wired Circuit qualification

Qualified on 6 December 2026 using Brickwright's installed bw-board
`b63701e58f47b949503a0779eb8453bab3262c91` and bw-circuit-ui
`72173f36ccf9fbae62be026fe92834c2a6f8cb69`. Chromium used real browser workers
and a loopback-only asset server. The harness uses the production compiler
modules, run adapters, Circuit clock-owner handler, and netlist solver.

| Library | ACK EM BASIC | CrispBASIC | CrispLogo | Cowgol | ACK Pascal | Verified behavior |
| --- | --- | --- | --- | --- | --- | --- |
| Button and GPIO | Pass | Pass | Pass | Pass | Pass | Released and pressed reads, physical contact bounce, stable debounce vectors, LED branch current |
| LED/GPIO PWM | Pass | Pass | Pass | Pass | Pass | Three 5 ms pulses at a 20 ms period, 0% and 100% duty, invalid duty, measured LED current |
| L293D | Pass | Pass | Pass | Pass | Pass | Both shaft directions, coast, brake and enable low during direction changes |
| PCF8574 | Pass | Pass | Pass | Pass | Pass | I²C read/write, low-going input from its button, sink LED current, latched 0xfb, NACK |
| HD44780 | Pass | Pass | Pass | Pass | Pass | Initialization and reinitialization, clear, text on both rows, invalid cursor, NACK propagation |

All five consumers also passed Stop during a PWM pulse and during an I²C
transaction, with power restored, pads released and no further clock
advancement. Each received the held-bus status after the fixture's I²C
pull-ups were disconnected. The ACK runtime also returned ownership after
an instruction-limit failure.

The 41 Chromium checks include the 25 matrix cells, 10 Stop checks,
five held-bus checks and one compute-budget check. The separate CrispLib
strict C89 tests compare GPIO and LCD/PCF8574 operations with fixed
vectors. That suite checks the exact expander bytes, LCD nibble order,
power-up and clear delays, and propagation of a failed LCD transfer.

## Reproduction and artifacts

Run these commands from Brickwright after installing its root and
CrispBASIC package dependencies and making the pinned Emscripten 3.1.64
compiler available. The test uses an existing Chromium. Set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` when using a shared browser installation.

```sh
npm run build:crispbasic
npm run package:crisplib-circuit:check
npm run test:crisplib-circuit
```

The [Circuit package manifest](../overlay/scratch-gui/static/ack-circuit/manifest.json)
records the source commits and asset hashes for the compiled runtimes,
compiler adapters and library bytes. It references the existing ACK
compiler and its separately verified upstream package. Cowgol uses the EM
compiler stages from its [installed pins](../overlay/scratch-gui/src/lib/cowgol-wasm/pins.js).
The CrispBASIC pin matches the complete vendored package.

| Saved fixture | SHA-256 |
| --- | --- |
| [GPIO and PWM](../overlay/scratch-gui/static/code-examples/crisplib-gpio-bench.json) | `807d1c4b7a49961fe2829f2153c5857ecdb4ce6d77ea359e96534abdf8183406` |
| [L293D motor](../overlay/scratch-gui/static/code-examples/crisplib-motor-bench.json) | `1cdfba532d01bd4e069780e47fe40a092bd790e4204ce310162cad4470332fee` |
| [PCF8574 and HD44780](../overlay/scratch-gui/static/code-examples/crisplib-i2c-bench.json) | `1af810bfc56fd31d78ebe86a98a57180b52d6769b5ab81965265961920204d69` |

Refresh the provider and language bindings with
`node scripts/package-crisplib-circuit.mjs --stage-sdk PATH_TO_CRISPLIB`.
For the ACK interpreter use the producer's `scripts/build-wasm-circuit.py`
with Emscripten 4.0.23. Build Logo's `logoc` with that SDK,
`-DBUILD_FOR_HOST=ON -DLOGO_BUILD_WASM_COMPILER=ON -DLOGO_ENABLE_CIRCUIT=ON`,
then use the producer's `scripts/package_logoc_browser.py` to verify its
compiler package. Refresh the Circuit manifest after updating either
compiler asset. Keep the upstream ACK compiler package separate from the
Circuit-specific provider and monitor.

The verified scope is the host-driven wired Uno Circuit. The Chromium
replay exercises the production modules in a focused workbench.
Full desktop distribution, physical boards and additional EM models
have their own qualification paths.
