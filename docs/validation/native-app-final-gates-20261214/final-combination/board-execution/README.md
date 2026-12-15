# Pico 2 GPIO timing qualification

Recorded on 2026-12-14 for the exact downstream Board candidate
`af38f0f266724f9b13e557e9f12afa7bafdeb387` and Circuit UI
`ac8a1d98774287d2abf284420059e7f02f4a38cf`.

The Board candidate retains both parents: the previously qualified narrow
native supplier `a643280a8ba34fa4de97b4fec6cdaa80433281be` and the original
Pico 2 producer `86cb7bee1eca44b2f67d2e6fc57d9b48735eff75`. Only the two
original GPIO runtime files and four regression cases differ from the former.
The entire `src` tree is `63ce021e0437e9fa9cda79068848540ee115c953`, identical
to the latter. The candidate checkout stayed clean throughout execution.

Claim [#882](https://github.com/CrispStrobe/bw-board/pull/882) preceded the work;
implementation and mandatory hosted qualification belong to
[#883](https://github.com/CrispStrobe/bw-board/pull/883). The original native
and Pico 2 reconciliation was landed through
[#880](https://github.com/CrispStrobe/bw-board/pull/880).

## Executed results

| Current route family | Languages | Routes | Scenarios | Execution |
| --- | ---: | ---: | ---: | --- |
| Pico 2 BMP280, servo, LCD20, SSD1306 and SH1106 | 5 | 25 | 130 | RP2350 LabWired WASM |
| Pico GPIO and motor timing | 5 | 5 | 15 | RP2040 JS engine |
| Pico 2 GPIO and motor timing | 5 | 5 | 20 | RP2350 LabWired WASM |
| Pico 2 L293D motor | 5 | 5 | 15 | RP2350 LabWired WASM |
| Pico 2 mixed GPIO peripherals | 5 | 5 | 25 | RP2350 LabWired WASM |
| **Current total** | | **45** | **205** | **190 Pico 2 WASM plus 15 Pico JS scenarios** |

Every current route passed. The five languages are ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol and ACK Pascal. Before the current matrix, the original
three-language matrix was separately replayed: 15 routes and 78 scenarios
passed. Those 78 are repeated coverage and are not added to the current total.

The unchanged verifiers retain both cold boots, motor direction/coast/brake,
reset release, held button, button bounce, PWM pulse/current checks, complete
shift order, keypad press/release, ADC conversion, wrong shift-register input,
grounded MISO, sensor identity/data NACK, missing devices/signals, held I2C
lines, display pixels/text and servo motion. No `--cold-boot` shortcut or
relaxed assertion was used.

The focused and adjacent upstream contracts passed **168/168**, with zero
skips. They explicitly describe their JS call doubles; the compiled firmware
results above separately exercise the actual engines.

## Refusal controls and interrupted attempt

Restoring only the two runtime files from the prior narrow supplier makes
exactly the four new contracts fail; the six original Pico 2 contracts still
pass. The new checks distinguish a stale captured I2C input level from the
driven output latch, and observe no-edge direction changes for keypad,
74HC165 and MCP3008 devices.

For the execution control, the current factory and actual ACK BASIC BMP280
firmware were retained while only the prior adapter was substituted. The real
engine halted during the first cold boot with `Drove I²C gp4 high`. The
unchanged current verifier rejected that electrical failure with exit 1.
`old-adapter-bmp280.log` retains the exact failure. Source byte hashes bind the
two rollback files; their original revision is the prior narrow supplier
identified above, rather than a rewritten current input.

The first new-matrix attempt completed seven routes, then the CrispBASIC
mixed-peripheral process received SIGKILL while another matrix and package
work overlapped. Its exit `-9`, empty output and stderr are retained in
`new-matrix-results.json` and the original route files. A single-process
sequence reran that interrupted route and completed all remaining routes.
Only the completed results in `new-matrix-final.json` count as qualification.
No assertion failure was converted into a pass.

The first hosted source job stopped before tests: Ubuntu's runner-provided
Microsoft package index returned HTTP 403 to `apt-get update`. This is a
separate infrastructure failure, retained in `ci-install-failure.md` when
available. Hosted source qualification remains required; local execution
does not replace it.

## Inputs and reproduction

`new-inputs.json` and `current-inputs.json` bind the unchanged firmware,
circuits, verifiers and helpers from Brickwright
`835933d83a931ed125563bf729475b1c89c7cde0`. Every listed byte hash was checked
after execution. `original-inputs.json` captures the earlier 15-route replay;
its firmware and verifiers retain their original bytes. Its loader is the
current helper, whose only addition is the exported `validatePico2Elf`
function; the `labwiredFirmwareImage` function used by the earlier verifier
is unchanged. The actual loader bytes are recorded explicitly.

`qualification.json` binds the Board source blobs, CUI pin, WASM and glue
bytes, exact counts, and rollback byte hashes. The WASM was retained from the
already assembled production artifact; its SHA-256 is
`d8f4ffb060a50730edb1fb1eabc20d445688c7c9ea5dac2cb479f4fa3b85b6fa`.
Positive runs used `BW_BOARD_SOURCE` to select the frozen source checkout
through `board-loader.mjs`; changes to the root installed package during
integration could not redirect those imports.

From an integrated Brickwright checkout containing those exact inputs and
the qualified engine assets, use the unchanged commands:

```sh
node scripts/verify-crisplib-display-sensor-servo-matrix.mjs pico2
examples=overlay/scratch-gui/native-examples
for lang in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-gpio-motor-firmware.mjs "$examples/crisplib-pico-gpio-motor/$lang.uf2"
  node scripts/verify-crisplib-gpio-motor-firmware.mjs "$examples/crisplib-pico2-gpio-motor/$lang.elf" pico2
  node scripts/verify-crisplib-l293d-firmware.mjs "$examples/crisplib-pico2-l293d/$lang.elf" pico2
  node scripts/verify-crisplib-gpio-peripherals.mjs pico2 "$examples/crisplib-pico2-gpio-peripherals/$lang.elf"
done
```

For an explicit supplier-source binding, set `BW_BOARD_SOURCE` to a clean
checkout of the exact candidate and `NODE_OPTIONS` to
`--experimental-loader=/absolute/path/to/board-loader.mjs`. The complete
original/current JSONL output, individual route receipts, contract TAP,
negative control and interrupted attempt are retained beside this document.

These records qualify wired simulators and the named source inputs. They do
not claim execution on physical Pico boards, a new packaged desktop release,
or final upstream CI before that run actually completes.
