# PyBadge CrispBASIC simulator compiler

The loopback compiler accepts BASIC source from a configured Brickwright editor
and returns an addressed ARM ELF. It uses the repository's pinned CrispBASIC
compiler, the PyBadge PlatformIO SDK, and the UART startup used by the LabWired
qualification. The service builds firmware only. The debugger executes it on the
simulated board.

**PyBadge · TFT and serial** opens a TFT widget driven by the simulated
SERCOM4 SPI peripheral. The firmware understands `MODE`, `CLG`,
replace-mode `GCOL`, `MOVE`, `DRAW`, point plots and filled rectangles.
It scales the BASIC 1280 × 1024 coordinate space to the controller model's
128 × 160 viewport. UART output remains available alongside the widget.

Use the TFT option for this listing in the PyBadge BASIC profile.
**PyBadge · Serial** leaves the TFT disconnected and keeps the fast console
and GPIO simulation.

```basic
MODE 1
GCOL 0,1
MOVE 0,0
DRAW 1279,0
GCOL 0,2
RECTANGLE FILL 100,400,200,100
PRINT "TFT READY"
END
```

`node scripts/verify-crispbasic-pybadge-tft.mjs` compiles this program and
checks the UART and the controller's actual colour bytes. The browser
simulator firmware contains the TFT driver. The offline C export uses the
standard SDK support code.

The simulator connects Controller to a polled SERCOM5 byte console. Firmware
still executes on the 120 MHz SAMD51 model. LabWired skips idle CPU cycles up
to the next scheduled event, which preserves SysTick, BASIC delays, and GPIO
timing in simulated time. The console models bytes and omits the physical
serial signal and baud pacing.

## Run locally

Use the repository's Node version and a PlatformIO installation with access to
its board packages. On macOS or Linux, install the pinned engine and start the
compiler from the repository root:

```sh
node scripts/sync-labwired-wasm.mjs
BW_PYBADGE_EDITOR_ORIGINS=http://127.0.0.1:4197 node services/pybadge-crispbasic/server.mjs
```

Set `PLATFORMIO` to the executable path if it is outside `PATH`. PlatformIO may
download its PyBadge SDK packages on the first build. Build and serve the editor:

```sh
BW_CRISPBASIC_PYBADGE_ENDPOINT=http://127.0.0.1:8788/compile npm run build:gui
python3 -m http.server 4197 --bind 127.0.0.1 --directory packages/scratch-gui/build
```

Open the editor at `http://127.0.0.1:4197/`, select **Adafruit PyBadge** and
**BAS**, and load **Send a greeting over USB serial**. **Run** and the green flag
compile the current listing and open its serial output in Controller. Use
Debugger to step or stop the firmware. Download exports the physical-board C99
source. The build exposes Run when the endpoint and LabWired assets are present
and toolchain access is allowed.

Load **Control an LED with a button** to try GPIO in Controller. Hold **D5
button** to pull the simulated pin low and turn D13 on. **Alternate two digital
outputs** drives both indicators. They show whether the firmware configured
each pin as input, on, or off.

The service binds to loopback and accepts only explicitly listed editor origins.
The request contains BASIC source and a contract version. The PyBadge TFT
action also sends `tft: true` to compile the simulator display driver. Compiler flags and SDK
files come from the build recipe.

For a macOS Tauri preview, add `tauri://localhost` to
`BW_PYBADGE_EDITOR_ORIGINS` and bundle the configured frontend. The preview
uses the same loopback endpoint as the web build. Start the compiler before
running BASIC in the app.

## Verify the editor run

With the configured editor and compiler serving on the ports above, run the
browser test using a Chromium installation with WebGL support:

```sh
node scripts/verify-code-pybadge-basic.mjs http://127.0.0.1:4197/
```

Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` for a shared Chromium installation.
Set `BW_BROWSER_HEADED=1` if WebGL requires a headed session. The test runs a
greeting through Code Run and a timed countdown through the green flag. It
checks serial, both D5 button transitions, pointer cancellation, Stop, and
machine switching. Pass the compiler URL as the second argument if the
preview uses a different endpoint.

## micro:bit V2 firmware download

The same loopback service can build the pinned `microbit-v2` SDK target.
Start it with `BW_ENABLE_MICROBIT_BASIC=1` and build Brickwright with
`BW_CRISPBASIC_MICROBIT_ENDPOINT=http://127.0.0.1:8788/compile/microbit-v2`.
The service sends BASIC through the pinned CrispBASIC compiler and PlatformIO
and returns the nRF52833 Intel HEX. Use **micro:bit → BAS → Download format →
Build and download micro:bit V2 HEX**, then click the download button. Copy
the resulting file to the board's `MICROBIT` drive. The C99 download is
available offline. Both compiler routes share the same single build slot.

When LabWired is bundled, **Run** and the green flag boot the same compiled
firmware on its micro:bit V2 model. Controller shows serial and the live P0 output state. Stop uses the
global Stop button. This route uses the nRF52833 model and the SDK firmware.

For source debugging, Run sends `{"contract":1,"source":…,"lines":true}`. The
service then builds with GCC `-g` (the HEX is unchanged) and also returns
`lines: {file: "editor.bas", sites: [{start, end, line}]}`, read from the ELF.
The micro:bit route passes `-g` to PlatformIO through `PLATFORMIO_BUILD_FLAGS`
and reads the ELF with `arm-none-eabi-objdump` (`ARM_GNU_PREFIX` selects
another prefix). The AVR board routes use CrispBASIC's `debugLines` build
option (CrispStrobe/crispbasic#130; ignored by a CrispBASIC without it, which
leaves `sites` empty) and `avr-objdump` (`AVR_OBJDUMP`). The PyBadge and
ESP8266 routes take no `lines`. The PyBadge route accepts `tft: true`.

Pass the editor URL and the compiler URL to
`node scripts/verify-code-microbit-basic.mjs` to build two edited listings and
check that the downloads contain distinct, valid HEX images.
Add `--run-firmware` to exercise Code Run, the green flag, Controller serial,
Stop, firmware GPIO readback and the P0 indicator in the assembled editor with LabWired.

## AVR BASIC simulators

Set `BW_ENABLE_AVR_BASIC=1` on the compiler and put a binary64-capable AVR
GCC, avr-size and avr-objcopy on its PATH. `AVR_CC`, `AVR_SIZE` and
`AVR_OBJCOPY` can point to specific tools. The pinned CrispBASIC compiler
builds the board-specific runtime and checks flash and SRAM limits.

Set `BW_CRISPBASIC_AVR_BOARD_ENDPOINT=http://127.0.0.1:8788/compile/avr`
when building Brickwright. In Code, select the classic Arduino Nano,
Mega 2560, or ATmega168P, choose BAS, and use Run or the green flag. Serial
appears in Controller. The ATmega168P examples fit within 16 KiB of flash and
512 bytes of static SRAM, reserving the other 512 bytes for the stack. The
editor reports a capacity error if a build exceeds either budget. With the
service disabled, the board profiles offer C99 export.

```sh
node scripts/verify-code-avr-basic.mjs http://127.0.0.1:4197/ http://127.0.0.1:8788/compile/avr
```

## NodeMCU ESP8266 simulator

Set `BW_ENABLE_ESP8266_BASIC=1`, `BW_ESP8266_RUNTIME` to a clean checkout of
the esp8266js commit named by `ESP8266_OPEN_RUNTIME` in
`services/esp8266-crispbasic/build.mjs`, and `XTENSA_CC` to the absolute path
of the qualified Xtensa LX106 GCC 10.3.0 compiler. The service builds BASIC
source at `/compile/esp8266-simulator` with the open-runtime host and verifies the
link inputs. Set `BW_CRISPBASIC_ESP8266_ENDPOINT` at editor build time to the
full endpoint URL.

In Code, select **ESP8266 → BAS → Run**. UART0 at 115200 baud is available in
Controller. The circuit GPIO supported by the BASIC simulator is GPIO0, 2,
4, 5, and 12 through 15. Use the C99 download to build against the SDK for a
physical NodeMCU.

```sh
node scripts/verify-code-esp8266-basic.mjs http://127.0.0.1:4197/ http://127.0.0.1:8788/compile/esp8266-simulator
BW_TEST_ESP8266_COMPILER=http://127.0.0.1:8788/compile/esp8266-simulator \
    BW_TEST_EDITOR_ORIGIN=http://127.0.0.1:4197 node --test test/esp8266-basic-gallery.test.mjs
```

## Qualify AVR and ESP8266 together in a loopback preview

Use the AVR and Xtensa archives and SHA-256 values in
[toolchain-gated-tests.yml](../../.github/workflows/toolchain-gated-tests.yml).
Record the archive hashes only after checking them. AVR GCC must report eight
bytes for both `double` and `long double` with `-mdouble=64 -mlong-double=64`.
The ESP8266 service requires the clean firmware and tools from the exact
`ESP8266_OPEN_RUNTIME` revision.

Set `BW_ENABLE_AVR_BASIC=1` and `BW_ENABLE_ESP8266_BASIC=1` on the same
loopback compiler process. Set `BW_PYBADGE_EDITOR_ORIGINS` to the preview's
exact origin, including its port. Point `AVR_CC`, `AVR_OBJCOPY`,
`AVR_OBJDUMP`, `AVR_SIZE`, `XTENSA_CC` and `BW_ESP8266_RUNTIME` at the
verified installation. Pass the compiler's `/compile/avr` and
`/compile/esp8266-simulator` URLs to the editor build in
`BW_CRISPBASIC_AVR_BOARD_ENDPOINT` and `BW_CRISPBASIC_ESP8266_ENDPOINT`.
When testing from another machine, forward the compiler's port over the same
SSH connection as the editor preview. The compiler serves one request at a
time, so run the browser verifiers sequentially.

Use the AVR and ESP8266 Code verifiers above to check edited-program execution,
Green Flag, Stop, output, and input. Run the Code example matrix for the three
`bw-basic-avr-board-run` rows and `esp8266:basic:bw-basic-esp8266-run` to
check all 48 picker entries. Preserve the compiler configuration and verifier
output with the build evidence. Release builds still require their own
configured HTTPS compiler and origin allowlist.
