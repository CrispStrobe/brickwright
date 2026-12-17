# CrispLib wired Circuit qualification

## Named peripheral APIs

The 20 editable peripheral suites use named calls in the five Circuit
languages. The HD44780 examples write complete strings and verify
`CRISP` on row 1 and `OK` on row 2. CrispBASIC includes its source
libraries on request. The other four routes use the same named
operations over the installed Circuit provider.

The wired Chromium workbench exercised all 100 peripheral and language
pairs, their editable examples, and the 100 quick starts linked from
the CrispLib device references. An additional 60 runs exercised motor,
LCD, ADC, and motion-sensor calls after reseating onto Pico, micro:bit,
and STM32F030. The native SH1106 text facade was checked separately
with complete frames and NACK injection on STM32F030 and STM32G030.

The Uno R3 quick-start replay with CrispLib `3d34725`, Board `8318abe`,
and Circuit UI `cc1ff08` checked the exact result printed by every program
and verified drive release after exit. It also checked the GPIO and PWM
edges, both LCD rows, motor rotation and coast, DAC voltage, EEPROM
contents, matrix row, OLED framebuffer, and servo pulse widths on their
authored benches. The ten shipped SH1106 images passed separately on
the STM32F030 and STM32G030 native wired replayers.
[Device-by-device results](https://github.com/CrispStrobe/CrispLib/blob/3d34725fb844653a5cad05e8ad4b132e0ce7e569/docs/circuit-api/README.md#tested-quick-starts)

```sh
CRISPLIB_SDK_DIR=/path/to/CrispLib CRISPLIB_CHECK_API_DOCS=1 \
  CRISPLIB_CHECK_EXAMPLE_SOURCE=1 npm run test:crisplib-circuit
```

## Named calls in compact CrispBASIC firmware

CrispBASIC `2ad11ba` compiled and linked all 111 named calls against the
CrispLib SDK. The strict C89 host replay exercised the compiled calls with a
mock provider. The [CrispLib device references](https://github.com/CrispStrobe/CrispLib/tree/main/docs/circuit-api)
link the source programs and board recipes. The native builds use an
explicit board provider. Circuit → Examples loads the resulting image
into the board simulator.

| Example | Native wired simulator profiles | Verified behavior |
| --- | --- | --- |
| L293D motor | Uno R3, classic Nano, Pico RP2040, STM32F030, STM32G030, Eater 6502 with W65C22, Z80/CP/M | Forward, coast, reverse, brake, final enable low. Reset or injected timer faults where supported by the bench. |
| HD44780 20×4 | Pico RP2040, STM32F030, STM32G030 | Four exact rows, including the bottom-right cell. First-character NACK, error reporting, and bus release. |
| SSD1306 and SH1106 text | STM32F030, STM32G030 | Complete framebuffer, clipping, page writes, and bus release after a NACK. |
| TCS34725 clear light | STM32F030, STM32G030 | 50,000 counts, conversion wait, expected transfers, and bus release. |

All 16 workload and board combinations ran from their gallery cards
in Chromium as well as in headless replays. The 65C02 and Z80 gallery
checks observe synchronous board changes so short phases are visible
even when the CPU runs several solver steps between browser frames.
The STM32F030 HD44780 20×4 recipe was also rebuilt and replayed in all
five languages. The refreshed hosted package passed 20 motor and LCD
tests that ran the editable examples and the device-page quick starts.

The compiled CrispBASIC examples use literal text. Editable Code Editor
examples use Brickwright's hosted CrispBASIC report functions.

## Editable CrispBASIC firmware projects

In the Code Editor, open the **…** menu and choose **Export CrispLib firmware
project…**. Select the board and peripheral. The archive includes the
editor's exact BASIC source, the matched provider and build script, and
the reference schematic. It builds with the local CrispBASIC compiler and
the board toolchain listed inside the ZIP.

All 16 profiles in the table above built from fresh extracted archives and
passed their wired simulator replays. Chromium also exported an edited
STM32F030 LCD program. The extracted archive built with Arm GNU and its
native program displayed `BRICKLAB` on the first row. The replay checked
all four rows, the I²C writes on two cold boots, and bus release after a
rejected character. A Chromium run served the rebuilt image through the
STM32 LCD gallery card and checked the four rendered rows. The default
STM32F030 build reproduced the previously qualified LCD images for all
five languages byte for byte.

```sh
node --test test/crispbasic-integration/circuit-firmware-export.test.mjs
node scripts/verify-crisplib-basic-editor-export.mjs http://127.0.0.1:8623/ \
  /path/to/CrispLib/examples/circuit/stm32f030/lcd20.bas /tmp/edited-lcd.zip
```

Extract the browser download, follow its build instructions, then replay
the image with
`node scripts/verify-crisplib-lcd20-firmware.mjs /path/to/build/crispbasic.bin stm32f030 BRICKLAB`.

### Import a local build onto the same circuit

Open the wired bench in Circuit, then edit the CrispBASIC source in Code.
Export the firmware project for that board. With a wired circuit open, the
archive includes the current `circuit.json` and a build profile that records
the wiring and provider. Extract the archive and run `sh build.sh` with
the local compiler and toolchain described in its README. Node.js writes
`build/crispbasic-result.json` after the native build.

Back in the same project, choose **Load rebuilt CrispLib firmware…** in
the Code menu and select that result file. The editor checks the source,
circuit, provider, board and image before handing the result to the native
loader. Start Sim to run the loaded image. Repeat the export when you
change the BASIC program, wiring, board, or installed CrispLib provider.
The export menu shows the firmware recipes that match the board in the
open circuit. An export without an open circuit includes the tested
reference schematic for the selected recipe.

STC89 recipes cover the button and LED, L293D motor, shift registers
and digit, TMP36, and keypad. They build Intel HEX with SDCC and check
the STC89C52RC's 8 KiB flash limit. Z80 recipes cover the L293D, combined shift/ADC
fixture, and keypad. They build CP/M COM files with ACK. The Circuit
loader verifies 64 KiB of wired RAM and the latch at port 0x40. The
shift/ADC and keypad recipes also require an input buffer at port 0x41.

Edited programs for all eight STC89 and Z80 recipes built from their
extracted ZIPs, passed the result importer, and ran in the wired simulator.
The shift/ADC and keypad replays covered live inputs and injected faults.
The button replay checked the LED on press and release. Both motor replays
checked forward, coast, reverse, brake, and final coast. The STC89 motor
replay used a 20 µs GPIO polling interval. The five default fixture builds
reproduced all 25 gallery images byte for byte.

The result picker belongs to the project and draft that opened it. A
result returned after switching projects is discarded. Stopping an
import during validation leaves the previously attached firmware and
circuit in place. Malformed JSON, invalid image encoding, and incomplete
firmware files report their specific error before the image reaches the
loader. Pico imports check the UF2 block count, block trailer, and any
declared board family. [UF2 format specification](https://github.com/microsoft/uf2#file-format)

The December 12 headless checks passed packing and importing existing
images for all 16 profiles. Two actual exports using the Uno L293D recipe
were rebuilt with AVR GCC and imported by the same result reader. Wired
bw-board replay measured 200.05 ms and 320.05 ms of forward motion for the
two edits. Both replays also checked reverse, brake, coast, and enable
release after a Timer 1 fault. The same export and import reader rebuilt
and checked two STM32F030 programs. The LCD displayed `BRICKLAB` on
both cold boots, with the other three rows preserved, and reported an
injected character-write NACK. The TCS34725 edit read the red channel
and confirmed 256 counts through the named API. Its ten I²C frames also
contained 50,000 clear counts and the other original fixture values.
The gallery catalog passed all seven tests.

In offline Chromium, the Code Editor exported, rebuilt and loaded both
Uno motor edits on the same board. Importing the first result after editing
the program again showed a source mismatch and left the loaded firmware
in place. After saving and reopening the project, the second result also ran against the restored wiring. The
STM32F030 LCD and TCS34725 programs used the same route. The LCD test
checked all four visible rows and the sensor test checked the native
program's successful red-channel result and released bus.

The December 12 browser replay used local bw-board `1732efc66d`,
bw-circuit-ui `723da73243`, and the CrispBASIC CLI `13dd4f8c`.
Brickwright now pins Circuit UI `cc1ff08`, which includes the 20×4 LCD face.

On December 13, the refreshed export bundle was built offline with
CrispBASIC `f7c66b1a`, AVR GCC 7.3.0 and Arm GNU 13.2.1. The actual
result files passed the import checks and yielded the original compiled
bytes. Wired bw-board `8318abe` replayed these images.

| Exported program | Simulator result | Firmware SHA-256 |
| --- | --- | --- |
| Uno L293D | The same HEX passed on Uno and classic Nano. Two boots per board produced forward, reverse, brake, and coast. A Timer 1 fault released EN after 3.64 ms and reported an error. | `6bfdddc6b14df6cf62b53c20e3dffef80aca1dc79867f168ca3fec3df6982dab` |
| STM32F030 HD44780 20×4 | Both boots displayed the four expected rows in 235 I²C transactions. A rejected first character reported an error and released the bus. | `64b635f08e4d18e028e8276c751027b2e41723d46d8efb0b19f8fed92b9ce230` |

The updated picker passed five offline Chromium replays with bw-board
`95d102ff` and bw-circuit-ui `fca18919`. The two Uno edits drove the L293D
forward for 200.050 ms and 320.051 ms. The reopened project drove it for
320.051 ms again. Chromium rejected both a malformed result and an image
built from the old draft, and Stop cancelled a deliberately delayed
provider read. The original board and attached firmware stayed in place.
On STM32F030, the rebuilt LCD showed `BRICKLAB` with the other three rows
preserved, and the rebuilt TCS34725 example confirmed 256 red-channel
counts and released the I²C lines. The firmware, route handoff, and
gallery catalog suite also passed 32 checks.

The project now saves the selected native firmware recipe alongside the
draft and wiring. Offline Chromium confirmed the chooser restored
`avr-uno-l293d`, `stm32f030-lcd20`, and `stm32f030-tcs34725` from their
project files. It ran four fresh builds and reimported all three reopened
projects' results on their restored circuits. The editor and archive suite
passed 233 checks, including invalid saved recipes, project replacement,
and a saved recipe that no longer matches an available choice.

Run the production browser probe against a loopback-only Brickwright
build with the target source and local CrispBASIC executable.

```sh
node scripts/verify-crisplib-basic-editor-roundtrip.mjs APP_URL UNO_L293D.bas CRISPBASIC_CLI uno
node scripts/verify-crisplib-basic-editor-roundtrip.mjs APP_URL STM32_LCD20.bas CRISPBASIC_CLI lcd
node scripts/verify-crisplib-basic-editor-roundtrip.mjs APP_URL STM32_TCS34725.bas CRISPBASIC_CLI color
```

## Initial wired Circuit qualification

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

## Second five-library batch

This replay uses bw-board `a334bedbeb42a84002e79b01ae1ed0087f1bb1fb`,
based on the first-batch engine with the MCP3008 SPI sampling fix.
The Circuits Editor pin remains `72173f36ccf9fbae62be026fe92834c2a6f8cb69`.
CrispBASIC runs simulation ABI 4. The four compiled consumers use the
same EM44 monitor and package mechanism as the first batch.

| Library | ACK EM BASIC | CrispBASIC | CrispLogo | Cowgol | ACK Pascal | Verified behavior |
| --- | --- | --- | --- | --- | --- | --- |
| DS3231 | Pass | Pass | Pass | Pass | Pass | Combined I²C snapshots, midnight rollover to February 29, oscillator-stop flag and −10.25 °C |
| MCP4725 | Pass | Pass | Pass | Pass | Pass | A0-selected address, NACK at the unstrapped address, codes 2048 and 3072 and measured voltage within 10 mV of the ideal transfer |
| AT24C02 | Pass | Pass | Pass | Pass | Pass | Repeated START for random reads, writes at 7, 8 and 255, NACK on an absent part, and unchanged memory with WP high |
| MAX7219 | Pass | Pass | Pass | Pass | Pass | Selected mode 0 transfers, all eight row bytes, intensity, scan limit, display test and invalid register values |
| MCP3008 | Pass | Pass | Pass | Pass | Pass | Exact 10-bit single-ended and differential codes with independently measured inputs and reference, plus rejection of channel 8 |

The complete offline Chromium suite passed **76 checks**, including the
50 matrix combinations, 20 Stop checks, five held-bus checks and one EM
compute-budget check. For the new transports, Stop interrupted an actual
DS3231 combined I²C request and an MCP3008 SPI frame in every language.
Each run released the Circuit pads and restored power and clock ownership.
The CrispLib strict C89 test independently checked packed register values,
repeated-START request lengths, signed temperature decoding, the complete
MAX7219 initialization sequence, and the MCP3008 command and response bytes.

The engine originally emitted the MCP3008's first data bit one clock late
for a standard three-byte SPI mode 0 driver. The engine fix aligns the
falling-edge output to the manufacturer's waveform. The native driver
uses the datasheet frame. [Microchip DS20001295E, Figure 6-1](https://ww1.microchip.com/downloads/aemDocuments/documents/MSLD/ProductDocuments/DataSheets/MCP3004-MCP3008-Data-Sheet-DS20001295.pdf)

| Saved fixture | SHA-256 |
| --- | --- |
| [RTC, DAC and EEPROM](../overlay/scratch-gui/static/code-examples/crisplib-i2c-peripherals-bench.json) | `dc476cceeac7c9775bd522775c4e0a83fb0e3ac775ba02d78c91f1f55969fcfe` |
| [MAX7219](../overlay/scratch-gui/static/code-examples/crisplib-max7219-bench.json) | `ceb1a47e6b2e65303a55a848f2df28c161cc73ee059e1deb1947c5d31f58efef` |
| [MCP3008](../overlay/scratch-gui/static/code-examples/crisplib-mcp3008-bench.json) | `aba0a1d5589aeb24cff981322fe16f5c8dd72a248b146bd2b5305f9f2ec4609d` |

## Third five-library batch

Brickwright uses bw-board `3fd7c9a918099c248bb7dd34a08b33c097ec34c4`.
The BMP280 simulator exposes a valid calibration table and inverts the
compensation equations to model the chosen environmental readings. The
BH1750 emits the datasheet's raw lux scaling and observes the ADDR strap.

| Library | ACK EM BASIC | CrispBASIC | CrispLogo | Cowgol | ACK Pascal | Verified behavior |
| --- | --- | --- | --- | --- | --- | --- |
| BH1750 | Pass | Pass | Pass | Pass | Pass | ADDR high, a 180 ms wait, 40,000 lx as low/high bytes, NACK and invalid cached value |
| AS5600 | Pass | Pass | Pass | Pass | Pass | Repeated START, raw and filtered angle counts of 3072 for 270°, status, AGC and magnitude |
| SSD1306 | Pass | Pass | Pass | Pass | Pass | Charge pump, page mode, four column bytes in page 2 and column 127 in page 7 |
| BMP280 | Pass | Pass | Pass | Pass | Pass | SDO high, chip ID, trim and coherent reading requests, −12.50 °C and 98,760 Pa |
| RC servo | Pass | Pass | Pass | Pass | Pass | Measured 1 ms and 2 ms high pulses in 20 ms frames, final shaft angle and pad release |

The 126 offline cases include 75 device and language runs, 45 Stop cases,
five missing-pull-up cases, and one ACK instruction limit. All 126 have a
Code Examples entry. For access from the Circuit editor, open **Examples →
CrispLib Code Examples**. The first 76 cases are preserved. A separate replay ran all 75
editable device programs, including their sample output, without changing
their source. The 45 Stop entries repeat their operations so they can be
cancelled from the editor. The source
programs in the [L293D guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/l293d.md)
also run as five separate wired browser checks when `CRISPLIB_SDK_DIR`
points to a checkout of CrispLib.

| Saved fixture | SHA-256 |
| --- | --- |
| [I²C light, angle, OLED and environmental sensor](../overlay/scratch-gui/static/code-examples/crisplib-i2c-sensors-bench.json) | `60a4ecd0e5fa9f51c8db55cfea9ca6d9e16976548b6d87f85bbc16f9923c3e17` |
| [RC servo](../overlay/scratch-gui/static/code-examples/crisplib-servo-bench.json) | `04e4f3b02f3c631ba4fc258d4c5d3733098f5dec5bb3d47f87758ddc10bb0051` |
| [I²C missing pull-ups](../overlay/scratch-gui/static/code-examples/crisplib-i2c-held-bench.json) | `16c8a3f7956e6c829e2017d0a62c8d045b89bf0c795dfea8460ad62bf2100277` |

### Native L293D firmware

[The firmware replay](../scripts/verify-crisplib-motor-firmware.mjs) connects
each CPU simulator to a solved L293D and a DC motor. All eleven images
cold-booted twice. Each moved the shaft in both directions, dropped EN
before direction changes, braked, and coasted to finish. Measured EN
high was 3.3 V on Pico and 5 V on Uno, Z80 and Eater. Pico active
intervals were within 1 ms of 200, 220 and 80 ms. CrispBASIC Uno measured
203.29, 224.58 and 83.25 ms within its 6 ms budget.

| Firmware | Compiler and hardware map | Executed image SHA-256 |
| --- | --- | --- |
| Pico UF2, CrispBASIC | CrispBASIC `9cf894dd953be12d917cfb387112587975dfb96f`, Pico SDK 2.2.0, GNU Arm 14.2.Rel1, GP9/GP4/GP5 | `e03f682246a3ac8965339e3ca929e29e2be744a8d5c2810d8d452f533ac50360` |
| Pico UF2, ACK Pascal | ACK `636de9afac3689172ef79fd16a5e4926894201e6`, native Thumb plus the CrispLib RP2040 C89 adapter, GP9/GP4/GP5 | `26492b5f91192d1f4c0a4e156c16df7d982eb96bdb835420d5c4027666f783e9` |
| Pico SRAM binary, Cowgol | Cowgol `c69bbcdffc776fb4924b1376be0db63954630ae0`, GNU Arm GCC 16.1.0, 12 MHz, GP9/GP4/GP5 | `e76b06870cb8f10b1198049e44185008a0c0892ff19b4d883d01d0d19858f6c0` |
| Eater 65C02 ROM, Cowgol | Same Cowgol revision, ca65/ld65 2.18 and 64tass 1.60.3243 produced byte-identical ROMs, 1 MHz, W65C22 at $6000 with PB2/PB1/PB0 | `1ef20e5ac2e098582f77a310ea8a2c1463277c79da476c1c94b0a83795df0688` |
| Uno Intel HEX, CrispBASIC | Brickwright vendor pin `67ebae21a1a1a8ed0cd62f4a71de6ccc9e2fc58a`, AVR GCC 14.4.0, ATmega328P at 16 MHz, D9/D4/D5 | `159b0dcf6e49524c80c98f283d152b594d8b7b7396c85dc1ebd87651da7bb26e` |
| Uno Intel HEX, Cowgol | Same Cowgol revision, AVR GCC 14.4.0, ATmega328P at 16 MHz, D9/D4/D5 | `5726e0b85642d1938059978640b930052a60a31b06d444a6462235b94136bbbb` |

The Eater active intervals measured 201.61, 221.60 and 81.63 ms, within
the 2 ms budget. With the VIA timer flag held low, the exact same ROM
returned the motor to coast after 11.66 ms and printed `MOTOR ERROR`.
The Pico SRAM image reached the Cowgol completion mailbox with status 0
and halted. The Cowgol Uno active intervals measured 200.15, 220.17 and
80.08 ms. The three Cowgol builds above used bw-board
`3fd7c9a918099c248bb7dd34a08b33c097ec34c4`.

The Uno CrispBASIC image uses 31,058 bytes of flash and 454 bytes of
static SRAM. The Uno Cowgol image uses 3,042 bytes of flash and 803 bytes
of static SRAM, including its 512-byte allocation arena.
The simulator measurements apply to these firmware images and wiring.

#### Z80/CP/M L293D in all five languages

The **Z80 L293D motor control** cards in Circuit → Examples load native
CP/M images built from the named CrispLib API examples. The gallery
schematic extracts two 32 KiB RAM ranges and the `$40` output latch.
All five images passed two cold boots on bw-board `a70600ff` and ran
from their gallery cards in Chromium. The replay checked bidirectional
rotation, enable low before direction inputs changed, brake, final
coast, and success on the CP/M console.

| Consumer | Forward / reverse / brake (ms) | COM bytes | Executed image SHA-256 |
| --- | --- | ---: | --- |
| ACK EM BASIC | 250.42 / 260.40 / 120.52 | 21,655 | `0c8abe0b5db84454230239ab5bca8cf168ad5439222622bad33baf9f67f3e9f1` |
| CrispBASIC | 250.97 / 260.96 / 121.07 | 14,268 | `71aec8dfde2e5c7aec6f616061099767293dc3dca26bc5719333ab5718afbe6f` |
| CrispLogo | 268.57 / 278.52 / 138.64 | 21,738 | `610c78af872525315d894bed54908ec37d6ed296d489a9bda9b44edf3d4efa6e` |
| Cowgol | 250.62 / 260.60 / 120.72 | 4,151 | `9420b3b69ebd821bb2908c3de479a118270ae1af27a2eb29f2e869fc6115e5cf` |
| ACK Pascal | 250.38 / 260.37 / 120.49 | 6,211 | `e305b9b031d94afb155cb2795c7268d1084c61132cf31a748aede8731a0019ca` |

The requested waits were 250, 260, and 120 ms. The intervals include
the caller's work between the board wait and the next command. The
compact Logo procedure calls and status checks add about 19 ms.
ACK `41041488` linked the latest CrispBASIC image. ACK `d2992fb88`
produced the four other CP/M executables, including Cowgol through its
EM22 toolchain. The build is in CrispLib's
`tools/build-z80-l293d.sh`.

```sh
node scripts/verify-crisplib-motor-firmware.mjs z80-gallery overlay/scratch-gui/native-examples/crisplib-z80-l293d/cowgol.com cowgol
node scripts/verify-crisplib-z80-gallery.mjs http://127.0.0.1:8619/ --l293d
```

##### Earlier direct-latch qualification

All five native `.COM` images ran at 7.3728 MHz on bw-board
`3fd7c9a918099c248bb7dd34a08b33c097ec34c4`. Writes to port `0x40`
drive the 74HC374 with Q2/Q1/Q0 wired to EN1/IN1/IN2. The replay runs
the guest CPU and uses bw-board's CP/M BDOS shim for console calls.

| Consumer | Forward / reverse / brake (ms) | COM bytes | Executed image SHA-256 |
| --- | --- | ---: | --- |
| ACK EM BASIC | 200.96 / 220.94 / 81.05 | 21,615 | `adb04106baf32dec0f9feb000eaec0f839dd4a2e1602b7e8d6f4965363fdad5d` |
| CrispBASIC | 202.36 / 222.35 / 82.45 | 8,984 | `0b0a1d2635a5d945006aad8ebfcf91b47b7b7cb2bcf211ddd92663a54b8dd079` |
| CrispLogo | 213.36 / 233.28 / 93.39 | 19,827 | `50322463fa218312e2ce2ef84f99be84d7daee11f8bb3915c9b7e9954ae96ebd` |
| Cowgol | 199.83 / 219.80 / 79.99 | 404 | `0f859fc99f3ab3133cf5e800562607ba7cdb84b2f5c82af3957b8d56f6927fc1` |
| ACK Pascal | 200.07 / 220.06 / 80.17 | 5,908 | `df7ac67405fa7fecdcfbce8c556b5a336a0e325b9f169ab77ff65f4f6d935f6f` |

The active intervals include execution between the board wait and the next
motor command. Compact Logo added about 13.4 ms per phase on this profile.
CrispBASIC's compact route also passed a replay that rejected over-range
service and command words and an invalid pin tuple before driving the motor.

ACK `3ee81e227289c6e4bb290af3d4a0fd657cbfb395` built the four ACK-linked
images using CrispBASIC `bc0f11ed0eb31c93cc2da11ea06e385086bf2a3c` and
CrispLogo `dec2508e6e8c3096f70c847ed3d27351fb697e4a` for their C sources.
Cowgol used `c69bbcdffc776fb4924b1376be0db63954630ae0` and its native Z80
backend and assembler.

[Board-specific build commands and remaining routes](https://github.com/CrispStrobe/CrispLib/blob/main/docs/circuit-platforms.md)

### Native Pico I2C firmware

The Pico replay uses GPIO open-drain signaling on GP5 (SCL) and GP4
(SDA). The mixed fixture combines the existing PCF8574/LCD bench and
RTC/DAC/EEPROM bench on a 3.3 V rail. The CPU executes the actual UF2.
The engine resolves SCL and SDA through the wires and pull-ups.

| Consumer | Flash image bytes | Executed UF2 SHA-256 |
| --- | ---: | --- |
| ACK EM BASIC | 45,820 | `48a39cd3e690ef2abec490013805535e4d4d792e74189fd74552b3637c965267` |
| CrispBASIC | 11,428 | `c03a2215a41bed8fc5f9c011364b00e2b00467692f42c59648fd0b22da8537f7` |
| CrispLogo | 25,204 | `6a48412fcc1874a36776eb4ce3bab34ff0a0db6ffe76cfca6046f0c34e5c1a30` |
| Cowgol | 11,348 | `c52ea68be7a40743a317322ec3f2a7a0495356581da4669c0b191c3b24e6d262` |
| ACK Pascal | 21,936 | `f74abbef9dc2062bdfbf7bbcce4c404ca00ccd5e0c3c717c04c25706e33e5697` |

All five images passed six scenarios each. Both cold boots for each
consumer completed 113 decoded frames.
The verifier checks the expander latch and LED current, both LCD rows,
the RTC seconds field, the DAC's 3072 code and 2.473 V solved output,
and byte 255 on both the writable and write-protected EEPROMs. It decodes
the solved lines and checks four repeated STARTs, intermediate read ACKs,
the final read NACKs, an absent address NACK, and the EEPROM write-cycle
delay. It also checks that neither GPIO drives the bus high.

A missing pull-up or held line produced the first UART timeout marker
1.086–1.176 ms after simulated startup across the five programs. Both
held-line cases then resumed the expander write/read and absent-address
probe when released. The verifier held SCL low for 300 µs during a
transfer and observed the same three preflight transactions complete.
The five-language browser Circuit regression passed all 131 checks
against the corrected bw-board revision.

Pico SDK 2.2.0 and GNU Arm GCC 14.2.Rel1 built the CrispBASIC,
CrispLogo, and Cowgol images. ACK at
`f88e0ebbe1b14c89dbb9e7bc85034ca212730d1b` built both ACK images.
Its Pico regression suite passed 16 checks, including BASIC and Pascal
console output on rp2040js and LabWired.

The wired replay uses bw-board `bad9b02a3a560d220effa131490831336e85038f`.
This revision publishes the first transition from the default GPIO
pull-down to high impedance when firmware disables the internal pull.
The external pull-up then establishes the bus idle level before START.

[CrispLib source, API, and build commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c.md)

### Native Pico SPI and sensor firmware

The second Pico fixture drives MAX7219 through a 5 V 74HCT245, reads
MCP3008 at 3.3 V, and runs BH1750, AS5600, and SSD1306 on the 3.3 V
I²C bus. The example uses GPIO SPI mode 0 on GP18/GP19 with separate
chip selects and GP16 as the ADC return. Each program builds using
the same toolchain revisions as the first Pico fixture.

| Consumer | Flash image bytes | Executed UF2 SHA-256 |
| --- | ---: | --- |
| ACK EM BASIC | 65,792 | `7a5624cbaaaffb34b00fab6b814f6a692dcd4d23a70ea43ed7aee4bf3c6c2bf7` |
| CrispBASIC | 13,568 | `bc6f2882ad8a86a85ba52d1c456de6a83af2e5dff1304c38956929528bee4f8d` |
| CrispLogo | 31,232 | `3780b509b083ae30a342cba4f43ede0e3d3953997cb9f5abe27e9c69952826fb` |
| Cowgol | 14,080 | `30e0b536eb42e0144e4f09f35466986b8a10930b8dd965d383d0374c12e5ae33` |
| ACK Pascal | 35,328 | `27f95d0ebe7f3ea9e91f22bfc2b96998adbc07b580394b6f173575a210fc2327` |

Each image passed two cold boots and a separate disconnected-MISO
replay. A cold boot produced 24 MAX7219 frames, 7 MCP3008 frames,
and 60 I²C frames. The replay decoded both sides of each ADC transfer
and measured SPI clock and select intervals between 1.584 and 4.448 µs.
With MISO disconnected it still observed the ADC transmit code 512
and verified that the program rejected the sample at the Pico.

The I²C trace recorded at least 180 ms before the BH1750 read, raw code
48,000 for 40,000 lx, five AS5600 repeated STARTs, and three expected
address NACKs. The simulated displays showed all eight MAX7219 rows
and the SSD1306 bytes at columns 124–127 of page 2 and column 127 of
page 7. Both fixtures ran with the same bw-board dependency. The
first Pico fixture was rebuilt with the expanded provider and passed
all 30 replays again. The browser Circuit regression passed all 131 checks.

[Circuit JSON](../overlay/scratch-gui/static/code-examples/crisplib-pico-spi-sensors-bench.json) ·
[CrispLib build, pin map, and API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-spi-sensors.md)

### Native Pico BMP280 and servo firmware

All five compiled programs exercised both devices over two cold boots
each. Every boot decoded 13 I²C frames. The program verified the
BMP280 chip ID, the two address NACKs, cache invalidation, and the
simulated sample of −12.50 °C and 98,760 Pa. The replay observed
the actual trim and measurement reads and checked the 10 ms startup
wait.

The same boot generated six 1 ms pulses and twelve 2 ms pulses on
GP9. The verifier checked the 20 ms frame spacing, pulse widths
within 8 µs, a low output after the train, and simulated shaft travel
in both directions.

| Consumer | Flash image bytes | Executed UF2 SHA-256 |
| --- | ---: | --- |
| ACK EM BASIC | 56,064 | `42e4eab79171467be2294c2f0fe26a0e07a1dc7bfe7f502dbc0144ee4631efe5` |
| CrispBASIC | 14,080 | `2332b45c26f5a5498229bc2127bb6d5bae7242a23d18bd6ed78bf8900722de61` |
| CrispLogo | 26,112 | `a5ad8410e1e75bd99893c64b7ebebe7c7c4cd5236ab3b9f2e1e5a63492afb507` |
| Cowgol | 13,824 | `1bd325612ae069e97996284ced48108cb0b75f31b618acb95e8a6fcb87abde66` |
| ACK Pascal | 34,816 | `0d75fe69e341e0829edda2f01c6a7120bb742b1c8e529145e4e7cbcea0cd3c07` |

The builds used Pico SDK 2.2.0 with GNU Arm GCC 14.2.Rel1 or the
same pinned ACK revision used for the earlier Pico fixtures. The
circuit and replay used bw-board `bad9b02a3a560d220effa131490831336e85038f`.
The rebuilt earlier Pico I²C example passed all six cases in ACK
Pascal, and the earlier SPI and sensor example passed all three
cases in CrispBASIC. All 131 browser Circuit checks passed with the
regenerated provider package.

[Circuit JSON](../overlay/scratch-gui/static/code-examples/crisplib-pico-bmp-servo-bench.json) ·
[CrispLib build, pin map, and API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-bmp-servo.md)


### Native Pico GPIO, button debounce, LED PWM and L293D

All five compiled programs passed two identical cold boots and a
reset during forward motion on the wired Pico fixture. Each cold boot
reads the solved GPIO pad, rejects invalid operations, and makes one
debounced press and one debounced release through the bouncing
pushbutton. The LED reaches at least 0.5 mA on each high phase.
The verifier measures 5 ms highs in three 20 ms frames, checks
0% and 100% duty, and verifies a low output at the end.

The simulated L293D receives about 3.3 V at enable and runs the
motor forward for 200 ms, in reverse for 220 ms and with brake
engaged for 80 ms before coasting. The verifier checks signed
shaft movement and that direction pins only change with enable low.
Reset releases enable to its external pull-down.

| Consumer | Flash image bytes | Executed UF2 SHA-256 |
| --- | ---: | --- |
| ACK EM BASIC | 153,600 | `1d1264cc0b71c409a1fb7a80db10ffbc73db403e927d80187d2d41810af47fa8` |
| CrispBASIC | 30,208 | `a0d8a9c6fdfb43ab9c7b88308086ea41fd87ead3526f098ad20e5ddfa320599e` |
| CrispLogo | 68,608 | `2a645b4725c0bf4d5c8d0c566f7a2690b7819a0901c6704aeb559aec9ff48178` |
| Cowgol | 31,744 | `518328fc7bab822f95d17f151ec98691855ede6ce3c5fd24c84d785db8afb394` |
| ACK Pascal | 85,504 | `fd26fd0115e9f2a461ab683428bf5c2c115db8b83350f576de72011c0bf50813` |

The builds used Pico SDK 2.2.0 with GNU Arm GCC 14.2.Rel1 or the
pinned ACK Pico toolchain from the earlier fixtures. The replay uses
bw-board `fda9f5d1589c4e955a6492fd4ee61b624eb68a83`.

The board regression passed 84 tests. All 136 browser Circuit checks
passed, including a visible LED on phase and off phase for each of the
five PWM examples.

[Wired Pico fixture](../overlay/scratch-gui/static/code-examples/crisplib-pico-gpio-motor-bench.json) ·
[Firmware replay](../scripts/verify-crisplib-gpio-motor-firmware.mjs) ·
[CrispLib builds, wiring and API](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-motor.md)


### Five raw I²C sensor snapshots

The TCS34725, INA219, MPU6050, VEML7700, and SGP30 each ran from all
five consumers through the offline Uno Circuit route. All 25 cases
verified their field octets and released their pins at the end of
the run. MPU6050 also checks that a NACK discards the previous sample.

The native Pico fixture booted each firmware image twice. Each boot
produced 31 I²C frames with 10 repeated starts. The verifier decoded
the TCS34725 and MPU6050 bursts, the separate INA219 and VEML7700
register reads, and the unattached MPU6050 address NACK. The SGP30
command and read had a STOP between them and a 25.015–25.023 ms
gap. Independent C vectors corrupt each SGP30 CRC octet in turn and
verify that neither frame can publish a sample.

| Consumer | UF2 bytes | Executed UF2 SHA-256 |
| --- | ---: | --- |
| ACK EM BASIC | 158,720 | `1ea541e3682db17f72c1bd58796b254edb588919cdb484c69c3c8ba9f37b0f62` |
| CrispBASIC | 34,304 | `7e8462c3b4be925a67e842f608e20baacfd0251871b838c016d1c4a8670ced74` |
| CrispLogo | 71,168 | `9d53cad43a5c08d1f873330c1140c6e44a9638f3cb94bd39422ba88680698bcc` |
| Cowgol | 35,840 | `dec42f5d2819181ffa87b7f6e876c430dc4fa514bf4af14f0e35f1339d0bcb38` |
| ACK Pascal | 94,720 | `5a01b6a6183df4f507e69d53ec5f05fd6bd5a007abff851a0a553ef475d48e6f` |

The replays use bw-board `fda9f5d1589c4e955a6492fd4ee61b624eb68a83`.
The Uno needs the CrispBASIC serial reply window at
`1bcb6098dfb539820f9d2a2e3ab9875c168f4d7e` for the MPU6050 burst.
The native builds use Pico SDK 2.2.0 and GNU Arm GCC 14.2.Rel1 or
the pinned ACK Pico target from the preceding firmware fixtures.
The full browser regression passed all 161 cases. The assembled
editor opened each new sensor card from Circuit and retained its
chosen source in Code.

[Uno fixture](../overlay/scratch-gui/static/code-examples/crisplib-sensor-snapshots-bench.json) ·
[Pico fixture](../overlay/scratch-gui/static/code-examples/crisplib-pico-sensor-snapshots-bench.json) ·
[Pico replay](../scripts/verify-crisplib-sensor-firmware.mjs) ·
[Sensor APIs, wiring and five firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/i2c-sensor-snapshots.md)

### Native 65C02 W65C22 named L293D motor control

The five **65C02 L293D motor control** cards boot 32 KiB ROMs on the
same 1 MHz W65C02 schematic. W65C22 PB2/PB1/PB0 drive EN1/IN1/IN2.
The decoded VIA window covers `$6000–$7FFF`, so both firmware layouts
reach the same chip. All five ran from their gallery cards in Chromium
and passed two identical cold boots in bw-board `a70600ff`.

The replay counted 40, 250, 160, 260, and 120 Timer 1 ticks and checked
motor direction, brake, and Coast. The measured intervals include
the caller's checks and time to issue the next motor command. The
fault replay suppressed the Timer 1 flag during forward drive. The
last column measures from enable rising to the example releasing it.

| Consumer | Forward / reverse / brake (ms) | Fault release (ms) |
| --- | --- | ---: |
| ACK EM BASIC | 280.59 / 290.43 / 150.66 | 44.98 |
| CrispBASIC | 251.59 / 261.51 / 121.60 | 5.23 |
| CrispLogo | 264.18 / 274.41 / 134.32 | 21.62 |
| Cowgol | 251.82 / 261.59 / 121.59 | 5.43 |
| ACK Pascal | 280.03 / 289.87 / 150.10 | 43.94 |

ACK `41041488` produced the BASIC and Pascal ROMs. LLVM-MOS SDK
23.4.0 linked the CrispBASIC, CrispLogo, and Cowgol C outputs.
The builder is CrispLib's `tools/build-w65c22-l293d.sh`.

```sh
node scripts/verify-crisplib-via-l293d.mjs gpascal overlay/scratch-gui/native-examples/crisplib-via-l293d/pascal.bin
node scripts/verify-crisplib-via-l293d.mjs eater overlay/scratch-gui/native-examples/crisplib-via-l293d/cowgol.bin
node scripts/verify-crisplib-via-l293d-gallery.mjs http://127.0.0.1:8620/
```

### Native 65C02 W65C22 GPIO and motor

The 1 MHz W65C02 boots 32 KiB ROMs and drives the solved
[W65C22 peripheral circuit](../overlay/scratch-gui/static/code-examples/crisplib-via-gpio-motor-bench.json).
The firmware reads an externally pulled-up PB5 button through a press and
release with contact bounce. PB3 drives a 1 kΩ green LED at 3.08 mA.
PB2/PB1/PB0 drive L293D EN1/IN1/IN2. The replay verifies that the shaft
moves in both directions, the motor sees the brake inputs, and direction
pins only change with EN1 low. The test reports results after two
identical cold boots per ROM and one replay per fault scenario. On a
stalled Timer 1 flag during PWM, the LED turns off and firmware reports
the fault. On a stalled flag during forward drive, the firmware
coasts and reports the fault. The model pins were bw-board `fda9f5d1`
and bw-circuit-ui `c6bebfa7`. Physical-board testing is deferred.
[CrispLib wiring, bindings, and builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-gpio-motor.md)

| Consumer | Board map | 25% PWM high time | Forward, reverse, brake at EN1 | ROM SHA-256 |
| --- | --- | ---: | --- | --- |
| ACK EM BASIC | G-Pascal $7FF0 | 23.095 ms | 240.289 / 247.209 / 107.419 ms | `d7be4611a325e9b83ae91245038fe50a687fc1cc4a530590909d29163c5da65a` |
| CrispBASIC | Eater $6000 | 20.490 ms | 216.300 / 230.819 / 90.805 ms | `beca17fd3d5dabc0f988538bb62ef527aed327ee7f85959ac4c3e79eaa90c96e` |
| CrispLogo | Eater $6000 | 20.052 ms | 267.572 / 264.949 / 124.943 ms | `e391b2492ea8908522d3425566a172c6f95a98221cb6e56cf626197a72a5f611` |
| Cowgol | Eater $6000 | 20.973 ms | 204.540 / 223.135 / 83.161 ms | `c4fe0179ba388c6bbc29d03015a0cde89eca6df7a5ef6aee50de75cfa2eb4563` |
| ACK Pascal | G-Pascal $7FF0 | 23.095 ms | 227.563 / 238.725 / 98.935 ms | `4619b56d0d8d4c0eab74d33d71091576f37fb62b8f316c4fd62d8b47f809d66e` |

Timer 1 counts the requested 20 ms PWM high phase and the 200, 220,
and 80 ms motor waits. The measured pin durations include each
language runtime's calls and the provider's setup and cleanup.
The verifier counts Timer 1 flag acknowledgments separately and
checks the 1,000-cycle timer periods. It also checks zero and full duty.

```sh
node scripts/verify-crisplib-via-firmware.mjs eater /path/to/cowgol.rom
node scripts/verify-crisplib-via-firmware.mjs gpascal /path/to/ack-basic.rom
```


### Native 65C02 W65C22 I²C peripherals

The 1 MHz W65C02 replays use the PCF8574 and HD44780 Circuit bench
with the DS3231, MCP4725 and two AT24C02s connected to the same 5 V
bus. The VIA's PB6 and PB7 drive low or release to external pull-ups.
The [replay](../scripts/verify-crisplib-via-i2c.mjs) uses bw-board
`d3143a8a` and bw-circuit-ui `c6bebfa7`.
[CrispLib wiring, APIs, and build commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c.md)

Each ROM passed two cold boots and four bus-fault scenarios. The
decoder checked the address NACK, the final read-byte NACK, and
four repeated STARTs. Cold boots also met the Standard-mode minimum
SCL high and low times and waited at least 5 ms between EEPROM write
STOP and the corresponding read. The expander lit its LED, the LCD
displayed `CRISP` and `OK`, the RTC returned minutes 12 and −10.25 °C,
the DAC reached 3.747 V, and the write-protected EEPROM retained 255.
Both held-line scenarios recovered on retry after release. The board
also passed the missing-pull-up fault and produced a 300 µs SCL
stretch before continuing. All six scenarios passed with the
native whole-frame I²C routine used by the sensor ROMs. Physical-board
testing is deferred.

| Consumer | VIA map | Frames per cold boot | ROM SHA-256 |
| --- | --- | ---: | --- |
| ACK EM BASIC | G-Pascal $7FF0 | 113 | `7a9fef111e7c27f7ea4df7f8b155e90f7c98ee4001fe08059a940c0bbd4c4262` |
| CrispBASIC | Eater $6000 | 113 | `d841a76bccd1680f1ce899af97323474e1123068a33042819db3dae9e84d60c4` |
| CrispLogo | Eater $6000 | 113 | `78fe4440977780ec6dddfdb5558c74146cdef0baa2f8afd038060ff6d4c2264c` |
| Cowgol | Eater $6000 | 113 | `161a44bca1354a5cfd3948e494f870a6591bef401f32f8e663000469f172b64c` |
| ACK Pascal | G-Pascal $7FF0 | 113 | `9456f10b1e703637f88b2e1e956ddd96fc41be02f67b090ce9490c19eaed07cc` |


### Native 65C02 sensor snapshots

The five 32 KiB ROMs run at 1 MHz through the
[3.3 V W65C22 sensor fixture](../overlay/scratch-gui/static/code-examples/crisplib-via-sensor-snapshots-bench.json).
PB6 is SCL and PB7 is SDA, with a 4.7 kΩ pull-up per line.
The [replay](../scripts/verify-crisplib-via-sensors.mjs) used bw-board
`d3143a8a` and bw-circuit-ui `c6bebfa7`.
[Wiring, APIs, source, and ROM builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/i2c-sensor-snapshots.md#native-w65c22-sensor-roms)

Each consumer completed two identical cold boots with 31 address
frames and ten repeated STARTs. The replay checked raw clear, color,
shunt, bus-voltage, motion, ambient-light, white, and gas-signal words.
It observed at least 180 ms between TCS34725 enable and status read,
100 ms after MPU6050 configuration, 110 ms before VEML7700 acquisition,
and 25 ms between the SGP30 raw command and its read. The missing
MPU6050 address returned NACK. Four additional runs per ROM injected
an incorrect TCS34725 ID, a pending conversion, and separate corruption
of each SGP30 CRC octet. The programs confirmed the corresponding
status and an empty sample cache. The controller released both lines
after every run.

The replay measured the VEML7700 clock period throughout configuration
and reads, including address, ACK, and inter-byte periods. Every
period met the 10 kHz minimum, and SCL high and low times met I²C
Standard-mode limits. Physical-board testing is deferred.
[VEML7700 datasheet](https://www.vishay.com/docs/84286/veml7700.pdf)

| Consumer | VIA map | VEML7700 clock period | SGP30 command-to-read | ROM SHA-256 |
| --- | --- | ---: | ---: | --- |
| ACK EM BASIC | G-Pascal $7FF0 | 45–91 µs | 36,558 µs | `0c89c5d4639d6648fca1530d7a2e5298a7409bf3cc74a093c720f539a94a65fe` |
| CrispBASIC | Eater $6000 | 45–91 µs | 25,957 µs | `1831dfb620b0ac4fa51269a799df291d93ba7b1f1ec9888d288f75819280ff7f` |
| CrispLogo | Eater $6000 | 45–91 µs | 25,935 µs | `59e1a8689f2ffe36738d6de2e14131715a558b83ba05f65e815c17a415452c72` |
| Cowgol | Eater $6000 | 45–91 µs | 25,925 µs | `2f1fe38f6e68bd33127968eb19bf53bda542e12cd14b1b3beedf39e3afb02722` |
| ACK Pascal | G-Pascal $7FF0 | 45–91 µs | 36,618 µs | `14625617d488d00d86310c6af494fbf68be98d17fd187d39a0dabc83486085ad` |


### Native 65C02 SPI and I²C peripherals

All five native ROMs run at 1 MHz on a W65C22. The MAX7219 matrix and
MCP3008 ADC share PB0 clock and PB1 data out. PB2 and PB3 select the
matrix and ADC respectively, and PB4 reads ADC data. The BH1750,
AS5600, and SSD1306 share the open-drain I²C bus on PB6 and PB7.
The replay used bw-board `d3143a8a` and bw-circuit-ui `c6bebfa7`.
[Circuit gallery and ROMs](../overlay/scratch-gui/native-examples/crisplib-via-spi-sensors) ·
[Wiring, language examples, source, and build](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-spi-sensors.md)

Each ROM passed two cold boots and a disconnected MISO run. Each cold
boot produced 24 matrix frames, seven ADC frames, and 60 I²C frames.
The replay checked all eight display rows, single-ended and
pseudo-differential ADC codes, the BH1750's 180 ms measurement wait
and 40,000 lux result, all five AS5600 fields, and SSD1306
framebuffer bytes at the right edge and last address. It detected
the expected I²C NACKs and verified that SPI chip selects stayed
high during I²C activity. The disconnected ADC still transmitted
half scale and the program rejected the reading at the VIA.
Physical-board testing is deferred.

All five images also passed on the gallery's extracted circuit. Its
address decoder mirrors the VIA over $6000–$7FFF. This gives both
sets of ROMs the same pins on the gallery board. The command-line
replay captures ACK's PA1 serial output.

The longest measured ADC conversion interval was 678 µs. The
datasheet allows up to 1.2 ms from the end of sampling to readout.
[MCP3008 datasheet](https://ww1.microchip.com/downloads/aemDocuments/documents/MSLD/ProductDocuments/DataSheets/MCP3004-MCP3008-Data-Sheet-DS20001295.pdf)

| Consumer | VIA map | SPI edge intervals | Longest ADC conversion | ROM SHA-256 |
| --- | --- | ---: | ---: | --- |
| ACK EM BASIC | G-Pascal $7FF0 | 22–56 µs | 678 µs | `b09312e23f41e37dccbda5eaaa804812a1bc118fe9ce5d6ace0b8a91d7a00e26` |
| CrispBASIC | Eater $6000 | 22–56 µs | 678 µs | `75374d3911a5da9c335dcd3ead9587bc03a00e094ee491ab584b40177b7df333` |
| CrispLogo | Eater $6000 | 22–56 µs | 678 µs | `797d91af1aadd2e746ab465542443e26e66ab47d1c0a361b4aac503be83ae706` |
| Cowgol | Eater $6000 | 22–56 µs | 678 µs | `8d4224d8d22349ace5409f310126bbd1904787f8b1dac875dfb2ec81216b0f43` |
| ACK Pascal | G-Pascal $7FF0 | 22–56 µs | 678 µs | `5713efa86f7171c620d7105d07756881ed35b49dce309e8ebd53f6d084fe1e30` |

```sh
node scripts/verify-crisplib-spi-sensors-firmware.mjs /path/to/cowgol.rom eater
node scripts/verify-crisplib-spi-sensors-firmware.mjs /path/to/ack-basic.rom gpascal
node scripts/verify-crisplib-spi-sensors-firmware.mjs overlay/scratch-gui/native-examples/crisplib-via-spi-sensors/ack-basic.bin gpascal --gallery
```


### Native ATmega328P L293D motor control

The **AVR L293D motor control** cards offer Uno R3 and classic Nano
in the Chip picker. The same 16 MHz ATmega328P HEX image runs on
each board. D9 drives enable, D4 drives IN1, and D5 drives IN2.
A pull-down holds enable low while the pins are inputs.

CrispBASIC, CrispLogo, and Cowgol passed on both boards in two
cold boots and through the six Circuit gallery selections in
Chromium. The replay measured the bridge outputs and shaft direction,
checked enable during direction changes, and stopped Timer 1 during
forward drive to verify that the motor returned to Coast. All three
drive intervals were within 0.34 ms of the requested durations. The
bridge released within 4.1 ms of the simulated timer fault.

| Consumer | Flash bytes | Static SRAM bytes | Intel HEX SHA-256 |
| --- | ---: | ---: | --- |
| CrispBASIC | 2,728 | 62 | `7c94c2ab209eec667c3aba0873a8a9f373f4851794a91664ec94cf7f5e0bf16e` |
| CrispLogo | 11,082 | 1,274 | `ce2c5934e1ea34798d1d8fe075d1397e9b8c2436d4d5383d8c637f4538d84bb0` |
| Cowgol | 2,678 | 1,130 | `2cc071a68e974fc64f780bdfedb723d88331a5f86c89b2c43c92326ddfa85170` |

Those three builds used AVR GCC 9.5.0. The current ACK images and
measurements are in the [native compiler rebuild record](#native-compiler-rebuilds-for-stop-and-motor-examples).
The initial ACK images used the
ATmega328P reset and fixture runtime from ACK `5f3747592` and the named
CrispLib functions from `25438d1`. Both passed two cold boots and the same
wired motor and Timer 1 fault tests on Uno R3 and classic Nano. The
production Chromium build also passed all ten board and language
selections through the **Circuit → Examples** chip picker. The ACK
motor phases were within 0.29 ms of the requested durations. Enable
returned low within 8.23 ms of the injected timer fault.

| ACK fixture | Flash bytes | Static SRAM bytes | Intel HEX SHA-256 |
| --- | ---: | ---: | --- |
| ACK EM BASIC | 9,953 | 60 | `a37be29cc1d6fff662ab53391db963814daa20841b9c932c3973f3cb362aecd1` |
| ACK Pascal | 9,177 | 54 | `01fc80538b647de2005a6376b466e7eb554e3b5d0865f4ba3385f0ca9ed9c1c7` |

[ACK firmware sources and rebuild commands](https://github.com/CrispStrobe/ack/tree/5f3747592/plat/atmega328p#wired-l293d-motor-probe)

```sh
node scripts/verify-crisplib-avr-l293d.mjs uno overlay/scratch-gui/native-examples/crisplib-avr-l293d/logo.hex
node scripts/verify-crisplib-avr-l293d.mjs nano overlay/scratch-gui/native-examples/crisplib-avr-l293d/ack-pascal.hex
node scripts/verify-crisplib-avr-l293d-gallery.mjs http://127.0.0.1:8621/
```

### Native micro:bit V2 GPIO and motor control

Open **CrispLib button and GPIO** or **CrispLib L293D motor** in
**Circuit → Examples** and choose **micro:bit**. Both the
button and LED and the L293D bench use the same nRF52833 adapter at 64 MHz.
Each bench has one firmware image for each of the five consumers. The
Circuit board owns the wiring while LabWired drives its pads. The fixture
uses RTC0 for foreground timing. The production Chromium replay
opened all ten cards from the Circuit Editor and ran their own firmware
on the loaded board.

The headless replays measured 4.305 mA in the LED, verified both sides of
button debounce, and measured the L293D forward, reverse, and brake
intervals within 0.06 ms of the requested durations. Reset during forward
drive returned the bridge to coast. The images use CrispLib `86a7ff9`,
bw-board `ff6ce353`, and the LabWired WASM build from `fa992f35`.
The application pins bw-board `9b1c1a10`, which synchronizes the nRF52833
oracle fixture with the descriptor already used by the browser.

```sh
node scripts/verify-crisplib-microbit-v2-gallery.mjs http://127.0.0.1:8621/
```

[Build recipes, GPIO pins and wired replay](https://github.com/CrispStrobe/CrispLib/blob/86a7ff9/docs/microbit-v2-circuit.md)

### Native STC89C52RC GPIO and motor control

The ten Circuit gallery cards load a wired STC89C52RC circuit, its
schematic, and native firmware for ACK EM BASIC, CrispBASIC, CrispLogo,
Cowgol, or ACK Pascal. Production Chromium verified that each card attached its own
Intel HEX image to the wired 22.1184 MHz simulator. Pressing and releasing
the button turned the LED on and off. Each motor card drove forward and
reverse, braked, and coasted. Returning to Build mode left enable low.

```sh
node scripts/verify-crisplib-stc89-gallery.mjs http://127.0.0.1:8621/
```

[STC89 wiring, sources, and the headless simulator replay](https://github.com/CrispStrobe/CrispLib/blob/40518af/docs/stc89-circuit.md)


### Native ATmega328P SPI and I²C peripherals

The same 16 MHz firmware runs on the Arduino Uno R3 and classic Nano
board models. The fixture uses 5 V for MAX7219, MCP3008 and its reference,
and 3.3 V pull-ups for the I²C devices. The tests use bw-board
`9b1c1a10` and bw-circuit-ui `fa1266`.
[Uno fixture](../overlay/scratch-gui/native-examples/crisplib-avr-spi-sensors/uno.json) ·
[Nano fixture](../overlay/scratch-gui/native-examples/crisplib-avr-spi-sensors/nano.json) ·
[Wiring, language examples, source, and build](https://github.com/CrispStrobe/CrispLib/blob/a333537/docs/atmega328p-spi-sensors.md)

All five consumers passed two cold boots and a disconnected MISO run
on each board. Every cold boot drove 24 matrix frames, seven ADC frames,
and 60 I²C frames. The replay checked matrix rows, ADC codes, light
conversion delay, angle fields, OLED pixels, I²C timing and NACKs,
and idle buses. It also checked that both SPI selects stayed high
throughout I²C activity. The longest MCP3008 conversion interval was
100.25 µs for CrispBASIC, CrispLogo and Cowgol, and 367.5 µs for ACK EM
BASIC and ACK Pascal.

Production Chromium opened all five native cards through Circuit
Examples on each board. Each card loaded its schematic and exact HEX
image, produced the matrix pattern and OLED pixels, and released chip
select. The ACK images use compiler and startup revision `133377403`.
Physical-board testing is deferred.

| Consumer | Uno R3 | Classic Nano | Packaged Intel HEX SHA-256 |
| --- | --- | --- | --- |
| ACK EM BASIC | Pass | Pass | `f2e73c9438b97777bc841671d908a859c8b919fe0ece9b93bbed3d9970e6b88e` |
| CrispBASIC | Pass | Pass | `c89a809fb31ff543dd066760dfe9c71d461d5a994464b1252c35358559f24cb5` |
| CrispLogo | Pass | Pass | `15ddf86907db0de1fb71d4ce1a460ea340950b33b5b1f77d83292bb7a6705e09` |
| Cowgol | Pass | Pass | `35166a29f5bfe821c6e44f214dd85b35b74c478efe762b6fcb71a69f024a6cd2` |
| ACK Pascal | Pass | Pass | `8f68aff8969b14095d3b285ff587f65305f66af40b2ced90aed0c27c82a660e6` |

```sh
for board in uno nano; do
  for consumer in ack-basic crispbasic logo cowgol ack-pascal; do
    node scripts/verify-crisplib-spi-sensors-firmware.mjs \
      "overlay/scratch-gui/native-examples/crisplib-avr-spi-sensors/$consumer.hex" \
      "$board" --gallery
  done
done
node scripts/verify-crisplib-avr-spi-sensors-gallery.mjs http://127.0.0.1:8621/
```

### Native ATmega328P 5 V I²C peripherals

The **CrispLib I²C peripherals** card offers Uno R3 and classic
Nano in the Chip picker and share one HEX image per language. The two
benches expose the PCF8574 GPIO expander, HD44780 16×2 display, DS3231 RTC,
MCP4725 DAC, and AT24C02 EEPROM. The simulator connects A5 and A4 to the
bus with 4.7 kΩ pull-ups to 5 V.

[Uno bench](../overlay/scratch-gui/native-examples/crisplib-avr-i2c-peripherals/uno.json) ·
[Nano bench](../overlay/scratch-gui/native-examples/crisplib-avr-i2c-peripherals/nano.json) ·
[CrispLib source, device APIs, and build recipe](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-i2c-peripherals.md)

| Consumer | Flash | Static SRAM | Packaged HEX SHA-256 |
| --- | ---: | ---: | --- |
| ACK EM BASIC | 30,616 B | 194 B | `850df2f6fa44e80df8d43671a70a24119cf1a22b456cd5b8da561aacaffc4414` |
| CrispBASIC | 6,860 B | 153 B | `9a243ee9bd4f9ce2bd4b347aca66b26ff5a8eb2a410feef982ededb408777b73` |
| CrispLogo | 21,888 B | 1,525 B | `bc66bc96013afb8eb63792c8eab4b26b8291284acae198edee7e1ffbc8aef429` |
| Cowgol | 9,138 B | 1,281 B | `e1696c91e60113ad88ffbd82b72c062bfff246c3e029efa6da7a5e5d55b1d97a` |
| ACK Pascal | 25,898 B | 166 B | `be38d043c869cf1109e1815811b61d9aab9e62247b53ab54cdb988628efae2db` |

The replay uses bw-board `9b1c1a10` and bw-circuit-ui `fa1266`.
ACK uses the compact EM22/AVR fixture startup from ACK `133377403`.
The Pascal runtime reads LCD string literals from AVR flash. The other
three images use AVR GCC 9.5.0. All images target 16 MHz.

```sh
for board in uno nano; do
  for language in ack-basic crispbasic logo cowgol ack-pascal; do
    node scripts/verify-crisplib-stm32-i2c-peripherals.mjs \
      "overlay/scratch-gui/native-examples/crisplib-avr-i2c-peripherals/$language.hex" "$board"
  done
done
node scripts/verify-crisplib-avr-spi-sensors-gallery.mjs APP_URL --i2c
```

The electrical replay observes the LCD text `CRISP` and `  OK`, PCF8574
port and LED current, clock value, 3.747 V DAC output, and writable and
write-protected EEPROM contents. It checks four repeated STARTs,
a NACK at address `0x21`, EEPROM write-cycle delay, and timeout and
recovery for SCL and SDA holds. Each language passed two cold boots on
each board. Chromium opened all five cards on both chips and verified
the schematic and simulated peripheral states. The AVR SPI and I²C fixture
also passed on both chips in all five languages after rebuilding with the
shared GPIO provider. These are native simulator results.

### Native ATmega328P I²C sensor snapshots

The **CrispLib I²C sensor snapshots** card offers Uno R3 and
classic Nano. Both wire TCS34725, INA219, MPU6050, VEML7700, and SGP30 on
A5 and A4, with 4.7 kΩ pull-ups to the 3.3 V sensor rail and common ground
to the 5 V controller. The same 16 MHz image runs on either board.

[Uno bench](../overlay/scratch-gui/native-examples/crisplib-avr-sensor-snapshots/uno.json) ·
[Nano bench](../overlay/scratch-gui/native-examples/crisplib-avr-sensor-snapshots/nano.json) ·
[Named device APIs, sources, and AVR build recipe](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-sensor-snapshots.md)

Twenty cold boots produced 31 bus frames and ten repeated STARTs each.
The VEML7700 clock periods were 51.38–79.57 µs. The SGP30 acquisition
wait was 25.09–25.16 ms. Each board and language also passed four
injected faults covering a wrong color ID, an early color read, and a
bad CRC in each gas word. A NACK at the unused MPU6050 address cleared
the sample cache. Chromium opened all five cards on both chips,
loaded the schematics, and showed the UART success message in the
Controller pane.

The replay used bw-board `9b1c1a10` and bw-circuit-ui `ced511b`. The two
ACK images use compiler and startup revision `133377403` and the
instruction-paced GPIO branch of the shared I²C driver. The other
three use timer-paced GPIO.

| Consumer | Packaged Intel HEX SHA-256 |
| --- | --- |
| ACK EM BASIC | `819a57d9902ba0da9458c04b6cf27ae43404be9feac8efa2ff719a70782795de` |
| CrispBASIC | `81368a46ce0fcf287fe2b6dc1eb9d94b1908e96183d68def146b3510f82be271` |
| CrispLogo | `67955dcd3e79e09d7f6ccf505f94c47f032cc67c46480e9c612a54b65991f3b1` |
| Cowgol | `b3bfaf69ca1589eaf7fc6d9cab4259335e3f15628178314ab92b073b2943120c` |
| ACK Pascal | `36e2c1c7c53334c31348e42026db0c593831e2b13bee32f1c43c9632dc4176aa` |

```sh
for board in uno nano; do
  for language in ack-basic crispbasic logo cowgol ack-pascal; do
    node scripts/verify-crisplib-sensor-snapshots.mjs "\$board" \
      "overlay/scratch-gui/native-examples/crisplib-avr-sensor-snapshots/\$language.hex"
  done
done
node scripts/verify-crisplib-avr-spi-sensors-gallery.mjs APP_URL --snapshots
```

### Native micro:bit V2 5 V I²C peripherals

Choose **micro:bit** on **CrispLib I²C peripherals**. The circuit connects
P0 and P1 to the 3.3 V side of a bidirectional shifter. The LCD
backpack, GPIO expander, clock, DAC and EEPROMs use its 5 V side.
Select **Sim mode** and open the Controller serial console to see
`I2C OK` after the firmware checks every device.

The wired replay exercised two cold boots and held and released SCL and
SDA per language. Each cold boot produced 119 bus transfers and four
repeated STARTs, with 3.747 V at the DAC output. The LCD shows `CRISP`
and `OK` on separate rows. The writable EEPROM stores 195 at byte
255 while the write-protected device keeps 255.

Chromium opened all five Circuit cards, loaded each schematic preview
and ran the attached native firmware. Each card reported `I2C OK` and
displayed the expected LCD, expander, DAC and EEPROM state.

The micro:bit target follows the matching channels of a wired shifter
when selecting GPIO feedback. The existing published LabWired engine
runs the firmware. [Board source](https://github.com/CrispStrobe/bw-board/commit/5e2e2e65534d4488b1c5b6ac2b7e87594ed759e7) ·
[Supplier CI](https://github.com/CrispStrobe/bw-board/actions/runs/49023902216)

| Firmware | SHA-256 |
| --- | --- |
| [ack-basic](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-i2c-peripherals/ack-basic.hex) | `557ece61746f71cd7608cba15e27ba31515fd04b38c75ec53b92e9d31f9cf805` |
| [crispbasic](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-i2c-peripherals/crispbasic.hex) | `b14c56640bd8118da2ead7e014119c74146127cb734183253474a4d1c00fe9e6` |
| [logo](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-i2c-peripherals/logo.hex) | `d9d6edff7d4fe70630d0fee24131c2e2a44b4b23f53a3ba3a74c20fe89440ba8` |
| [cowgol](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-i2c-peripherals/cowgol.hex) | `9942f3c43fd1df9b5fed889acf3b729bc29c42d1aa2573b9124f049f06e33611` |
| [pascal](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-i2c-peripherals/pascal.hex) | `52df1c7cba9e1b6f2cbd08b573a3f7f7b385807a51bdac4a8dd6942878e34215` |

```sh
for language in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-stm32-i2c-peripherals.mjs \
    "overlay/scratch-gui/native-examples/crisplib-microbit-v2-i2c-peripherals/$language.hex" microbit-v2
done
node scripts/verify-crisplib-microbit-v2-gallery.mjs http://localhost:8617/ --i2c-peripherals
```

[Micro:bit wiring, named APIs and build guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-i2c-peripherals.md)

### Native micro:bit V2 I²C sensor snapshots

Choose **micro:bit** on **CrispLib I²C sensor snapshots**. The circuit wires TCS34725,
INA219, MPU6050, VEML7700, and SGP30 on P0/SCL and P1/SDA. Both bus lines
have 4.7 kΩ pull-ups to the 3.3 V rail. The 64 MHz nRF52833 uses TIMER1
at 1 MHz and reports through the Controller UART console.

All five languages passed two cold boots and four sensor fault cases
each. The VEML7700 clock periods were 13.5–14.5 µs and the SGP30 read
started 25.015 ms after the acquisition command. The wired replay
verified the device frames, register values, NACK and cache cleanup,
and idle input levels. Chromium proved the artwork, loaded image and
wired board, and `SENSOR OK` on all five cards. The existing micro:bit
button/LED and motor wired regressions also passed.

The release uses bw-board `bc368196`, bw-circuit-ui `ced511b`, and the
LabWired TIMER correction at `8a05187`. The published WebAssembly SHA-256
is `5db9d422b6b0896c5d87164e4fdb9bd3c4e54f8ebe5ef922147d8c48147589fe`.
[Deterministic LabWired release](https://github.com/CrispStrobe/bw-board/releases/tag/labwired-wasm-8a051879) ·
[bw-board release evidence](https://github.com/CrispStrobe/bw-board/actions/runs/49015803146)

[Wired bench](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-sensor-snapshots/circuit.json) ·
[CrispLib device APIs, sources, and AVR-independent build recipe](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-sensor-snapshots.md)

| Consumer | Packaged Intel HEX SHA-256 |
| --- | --- |
| ACK EM BASIC | `fc7387185e65306070d0fb5c5305ba54d5ab7bcb782a3d37623de67ca26ac0f7` |
| CrispBASIC | `ee46cc06ceab5cbb46fcadc02de13b265f8ec6b8c8abbaa352ae1edc173bbc82` |
| CrispLogo | `2c913673614d3e7527681ce525f7c6da4a7d382fda191b32fecb8d9873c54a51` |
| Cowgol | `8988b8e05d0347ec1e0e00038cd117d9a546aee3c0408a549ec73c6579a99e4c` |
| ACK Pascal | `53ff9ebc5edcc2f9042b45dc5e16a9c59d86858cf2bc953fd8ba600c82e24815` |

```sh
for language in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-sensor-snapshots.mjs microbit-v2 \
    "overlay/scratch-gui/native-examples/crisplib-microbit-v2-sensor-snapshots/$language.hex"
done
node scripts/verify-crisplib-microbit-v2-gallery.mjs APP_URL --snapshots
```

## Circuit gallery chip selection

The Circuit gallery contains 31 CrispLib lesson cards with 151 editable
language variants. The gallery also includes five native W65C22 and five native Z80 lesson
cards. Artwork is generated from the authored circuit files. Choosing
an alternate chip rewires the fixture and regenerates the source arguments
for the chosen language.

| Circuit target | Browser replay checks |
| --- | ---: |
| Classic Arduino Nano | 110 |
| Raspberry Pi Pico (RP2040) | 110 |
| micro:bit breakout | 110 |
| STM32F030 | 110 |
| STC89C52RC | 110 |

These 550 checks cover all 20 libraries in all five languages, one
no-pull-up fault and one PWM Stop case per language on each of the five
reseated boards. The 3.3 V targets use a bidirectional I²C level shifter
for PCF8574 and HD44780 and a 74HCT245 logic buffer for MAX7219. A separate replay of
the actual HD44780 lesson source in all five languages checks `CRISP` and
`OK` in display memory as well as a successful exit and released pads.

```sh
CRISPLIB_RESEAT=arduino-nano,pico,microbit,stm32f030,stc89c52rc \
  node --test --test-name-pattern '^reseated ' scripts/verify-crisplib-circuit.mjs
CRISPLIB_CHECK_EXAMPLE_SOURCE=1 \
  node --test --test-name-pattern 'runs the hd44780 Code Examples source' scripts/verify-crisplib-circuit.mjs
node scripts/verify-circuit-gallery-choices.mjs http://localhost:8617/
```

The December 13 local Chromium replay checked the nine editable card
selections above the native firmware layer. Both Nano PWM cards illuminated
the LED. The finite lesson finished with the LED off, and Stop turned it
off in the repeating lesson. ACK EM BASIC on Nano and CrispBASIC on Pico
wrote `CRISP` and `  OK` to the two LCD rows after the host learned to accept
a repeated power-on notification while it already owns a powered board.
The replay also checked the Code library’s one-line Scratch stage filter,
the language choices inside the example card, and the alternate STC15 bench.

### Native Z80 SPI and I²C fixture

In **Circuit → Examples**, open **CrispLib SPI and I²C peripherals**
and choose **Z80** and a language.
The gallery loads the corresponding `.COM` image into the debugger. Select
**Sim mode** (▶) to run it on the displayed circuit and **Build mode** to stop. The Z80 extractor reads the
address decoder in the [authored schematic](../overlay/scratch-gui/native-examples/crisplib-z80-spi-sensors/circuit.json).
It resolves two RAM regions covering `$0000–$FFFF`, the `$40` write latch,
and the `$41` read buffer. CP/M runs at 7.3728 MHz with the debugger's
console services. A cold boot and a missing-MISO test run from the exact
bundled circuit.

| Packaged CP/M program | SHA-256 |
| --- | --- |
| [ack-basic](../overlay/scratch-gui/native-examples/crisplib-z80-spi-sensors/ack-basic.com) | `4d8caa9e8a0b22849322bb6affc33a175e98aa8259d9cb20821a240f90c60856` |
| [cowgol](../overlay/scratch-gui/native-examples/crisplib-z80-spi-sensors/cowgol.com) | `fbd39a0150f8af8109563400d9d26de1c26227a9efa8b93ab5c95a29845b5841` |
| [crispbasic](../overlay/scratch-gui/native-examples/crisplib-z80-spi-sensors/crispbasic.com) | `65f11324902e32af4218e6819f2705fd3ca1c600cf2cfba3ffab7b9477913fe4` |
| [logo](../overlay/scratch-gui/native-examples/crisplib-z80-spi-sensors/logo.com) | `8b9f6728c2f62d3229dace405d0336d569a2bc407068f1195154126ccc40ed93` |
| [pascal](../overlay/scratch-gui/native-examples/crisplib-z80-spi-sensors/pascal.com) | `d4e9ed44d5c760b9d96e2d64f4b7a9c11e9b6ea756bf4047404ce907f19d4c40` |

```sh
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-spi-sensors-firmware.mjs \
    "overlay/scratch-gui/native-examples/crisplib-z80-spi-sensors/$consumer.com" z80
done
node scripts/verify-crisplib-z80-gallery.mjs http://localhost:8617/
```

[Wiring, build commands, and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-spi-sensors.md)

## Z80/CP/M 5 V I²C peripherals

Open **Circuit → Examples** and search for **CrispLib I²C
peripherals**. Choose **Z80** and a language, then start **Sim mode**. The first LCD
row reads `CRISP` and the second reads `OK` at column 2. The GPIO
expander LED lights, and the Controller serial console reports
`I2C OK` after the program checks the clock, DAC and both EEPROMs.

The replay checks two cold boots and four held or released bus-line cases
per consumer. Each cold boot produced 119 bus transfers and four repeated
STARTs, with 3.746 V at the DAC output. The writable EEPROM stores 195 at
address 255 and the protected one keeps 255. At idle, both 5 V bus
lines are high and both low-side sinks are off.

| CP/M program | SHA-256 |
| --- | --- |
| [ack-basic](../overlay/scratch-gui/native-examples/crisplib-z80-i2c-peripherals/ack-basic.com) | `674dd43df5e25bbba85cad9e9d4cd16ee09a4181b1657d8b7bd7131375eb697b` |
| [crispbasic](../overlay/scratch-gui/native-examples/crisplib-z80-i2c-peripherals/crispbasic.com) | `87be75ffbd88f519aaf376cd306127dc647746f222fb1d47137fc7e419d435ba` |
| [logo](../overlay/scratch-gui/native-examples/crisplib-z80-i2c-peripherals/logo.com) | `277025588bb74c0add5b5d5fdf554656fbdec7731614a278e7a432b68c8c1a80` |
| [cowgol](../overlay/scratch-gui/native-examples/crisplib-z80-i2c-peripherals/cowgol.com) | `19a78d45a0b44cecc25f2193189a745339b9f593b6874ab82ad8d56a9aa745fb` |
| [pascal](../overlay/scratch-gui/native-examples/crisplib-z80-i2c-peripherals/pascal.com) | `bd8c7982a6c1c53ed742d4042a6bd7fed539ac26da29da9696251718ac172a53` |

```sh
for language in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-stm32-i2c-peripherals.mjs \
    "overlay/scratch-gui/native-examples/crisplib-z80-i2c-peripherals/$language.com" z80
done
node scripts/verify-crisplib-z80-gallery.mjs http://localhost:8617/ --i2c-peripherals
```

[Z80 wiring, APIs, source, and builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-peripherals.md)

## Z80/CP/M I²C sensor snapshots

Open **Circuit → Examples** and search for **CrispLib I²C sensor
snapshots**. Select **Z80** and a language, switch to **Sim mode**, and open the
Controller’s serial console. Each native CP/M program prints `SENSOR OK`
after verifying readings from the TCS34725, INA219, MPU6050, VEML7700, and
SGP30 on the displayed circuit.

The wired replay loads each image on the 7.3728 MHz Z80, reads the bus
through the `$41` buffer, and checks the `$40` latch. All five programs
passed two cold boots, a wrong color-sensor ID, a missing ready flag, and
two independently corrupted SGP30 CRCs. The VEML7700 clock periods were
27.3–46.4 µs. The SGP30 command-to-read interval was 25.631 ms.

| CP/M program | SHA-256 |
| --- | --- |
| [ack-basic](../overlay/scratch-gui/native-examples/crisplib-z80-sensor-snapshots/ack-basic.com) | `75e8ffb312a973ae522877fab46654c2ec9041052d7dbd2fe1bbc367b8dc096f` |
| [crispbasic](../overlay/scratch-gui/native-examples/crisplib-z80-sensor-snapshots/crispbasic.com) | `59a47dfe75f3fcf6f8369cde466b3d3a14382ea550ca4537eef55759e3634692` |
| [logo](../overlay/scratch-gui/native-examples/crisplib-z80-sensor-snapshots/logo.com) | `9a3e043448473139e0e36ea92ecbb40a8f12171fce30080549f7718994e24218` |
| [cowgol](../overlay/scratch-gui/native-examples/crisplib-z80-sensor-snapshots/cowgol.com) | `b9e5f9e9b40de300d09ac458d9f27dd1dda3843254b339c696932d0f5c213e2f` |
| [pascal](../overlay/scratch-gui/native-examples/crisplib-z80-sensor-snapshots/pascal.com) | `4870c388c86a26df8f5d6ffd2462518d85ed11bc0ea59a505429b79eb3264a4b` |

```sh
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-sensor-snapshots.mjs z80 \
    "overlay/scratch-gui/native-examples/crisplib-z80-sensor-snapshots/$consumer.com"
done
node scripts/verify-crisplib-z80-gallery.mjs http://localhost:8617/ --snapshots
```

[Sensor wiring, named APIs, source, and builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-sensor-snapshots.md)

## STM32F030 native SPI and I²C

Five Cortex-M0 flash images run against the same
[STM32F030 Circuit schematic](../overlay/scratch-gui/native-examples/crisplib-stm32-spi-sensors/circuit.json).
The firmware drives the MAX7219 matrix, MCP3008 ADC, BH1750 light sensor,
AS5600 angle sensor, and SSD1306 OLED through GPIOA and TIM14 at 8 MHz HSI.
The 5 V matrix sits behind a 74HCT245. The ADC and I²C devices stay at
3.3 V. [CrispLib source, build, and wiring guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32f030-spi-sensors.md)

| Consumer | Flash bytes | SHA-256 |
| --- | ---: | --- |
| ACK EM BASIC | 11112 | `9b053468ab41265b5566cc5ae5c64ce48f37d3c2a2235fe4e57b860bf3193034` |
| CrispBASIC | 7720 | `8da68615e77975fcc4b2799554507dbb0fcc80ea64d801f1aae4262c4d934983` |
| CrispLogo | 15900 | `e6915c86837de5a2e6a1300f9534f41a69793e0784f5a46a0fae6081ca3c9223` |
| Cowgol | 8260 | `88f3866769c6c0f684242ac03fb86c8c9aef501cac4e0be9fce106af50be04a8` |
| ACK Pascal | 11112 | `e6502db3e28066c1157d5176823e8e2d1d3495b2cab739c1cbffcda50125f462` |

```sh
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-spi-sensors-firmware.mjs \
    "overlay/scratch-gui/native-examples/crisplib-stm32-spi-sensors/$consumer.bin" stm32f030
done
```

Every image passed two independent cold boots. Each boot produced 24
matrix frames, seven ADC frames, and 60 I²C frames. The harness compared
payloads, verified the displays, measured 6.75–13.5 µs SPI edge intervals
and ADC conversions of up to 218.25 µs, and asserted open-drain I²C. Each
image rejected the first ADC measurement with MISO disconnected. Physical
hardware remains outside this qualification.

The browser replay opened all five Circuit Editor cards, loaded their
schematic artwork, attached each image to the designer's own solved board,
and verified the MAX7219 rows and SSD1306 framebuffer in Sim mode. It
returned to Build mode after each run.

```sh
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/
```

## STM32F030 native GPIO, motor, and servo

The [interactive STM32 bench](../overlay/scratch-gui/native-examples/crisplib-stm32-gpio-motor/circuit.json)
uses PA2 for the button, PA3 for the servo, PA4–PA6 for the L293D control
signals, and PA7 for the LED. The five native Cortex-M0 programs sample a
real button press and release on the solved board before starting the
outputs. [CrispLib wiring, build, and API guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32f030-gpio-motor.md)

| Consumer | Flash bytes | SHA-256 |
| --- | ---: | --- |
| ACK EM BASIC | 9768 | `9937e2a621e5ba69540298d2c2ce4df11a7d63aa54a1e6fabe45b3507f51be06` |
| CrispBASIC | 5904 | `4430105fc2ff0f53b4cb4b7a0759b306374febe04874a457757913d64da5fab9` |
| CrispLogo | 15304 | `64b611df302fd090a778700ec6412948309fd797ba0d4b8900490e8328f6ac38` |
| Cowgol | 6800 | `b04df4cb68283888a82b02a603c5b3e7c4fb4ab145884d83839200ce662c6716` |
| ACK Pascal | 9768 | `28061a949eb6e2dac8f9c6fcb12937578b7aacb4028cc9b0a88b8c3cffce02e2` |

```sh
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-gpio-motor-firmware.mjs \
    "overlay/scratch-gui/native-examples/crisplib-stm32-gpio-motor/$consumer.bin" stm32f030
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --gpio
```

The wired replay checks two cold boots per consumer, bounce at both edges,
LED current and duty, forward and reverse motor motion, coast and brake,
and 1 ms and 2 ms servo pulses at 20 ms intervals. It checks the L293D
enable line following a cold reset during forward motion and while the
program waits for a held button to be released. The browser replay presses
and releases the actual Circuit Editor control, checks motion in both
directions, verifies the final servo command, and returns to Build mode.

The servo is an electrical high-impedance input. The updated board engine
records its angle without causing a new electrical transient step. The
wired test uses that engine on a bench that contains both the servo and
the inductive DC motor. Physical bench testing is pending.

## STM32G030 native Circuit benches

The Circuit gallery includes ten STM32G030 examples with schematics,
one per language for each of the [GPIO, L293D and servo bench](../overlay/scratch-gui/native-examples/crisplib-stm32g030-gpio-motor/circuit.json)
and the [SPI and I²C bench](../overlay/scratch-gui/native-examples/crisplib-stm32g030-spi-sensors/circuit.json).
Each card seats the STM32G030 GPIO interface and loads native Cortex-M0+
code. The images use the G030 register map and 16 MHz reset clock, with
STM32G030C6 limits of 32 KiB flash and 8 KiB SRAM. Physical board testing
is pending. [CrispLib build, wiring and language examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32g030-circuit.md)

| Consumer | GPIO image bytes | SPI and I²C image bytes |
| --- | ---: | ---: |
| ACK EM BASIC | 9764 | 11108 |
| CrispBASIC | 5896 | 7708 |
| CrispLogo | 15292 | 15892 |
| Cowgol | 6796 | 8252 |
| ACK Pascal | 9764 | 11108 |

All ten images passed two cold boots in the wired board engine. The
GPIO tests measure LED current and duty, both motor directions, coast
and brake, and 1 ms and 2 ms servo pulses in 20 ms frames. They also
reset during forward motion and check the motor enable while a button
is held. The sensor tests check 24 matrix frames, seven ADC frames, and
60 I²C frames per boot and require the disconnected MISO fault to be
rejected. The Chromium replay opened all ten gallery cards, verified the
seated STM32G030, exercised the button control and actuators on the GPIO
bench, and checked the matrix and OLED output on the sensor bench.

```sh
examples=overlay/scratch-gui/native-examples
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-gpio-motor-firmware.mjs \
    "$examples/crisplib-stm32g030-gpio-motor/$consumer.bin" stm32g030
  node scripts/verify-crisplib-spi-sensors-firmware.mjs \
    "$examples/crisplib-stm32g030-spi-sensors/$consumer.bin" stm32g030
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --g030 --gpio
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --g030
```

## STM32F030 and STM32G030 character LCD and I²C peripherals

The [F030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32-i2c-peripherals/circuit.json)
and [G030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32g030-i2c-peripherals/circuit.json)
wire PA0 and PA1 to a bidirectional 3.3 V/5 V level shifter. Each bench
contains a PCF8574 GPIO expander, HD44780 with a second PCF8574 as its
backpack, DS3231 RTC, MCP4725 DAC, and two AT24C02 EEPROMs. Both benches
run native flash images for the five CrispLib languages.
[CrispLib wiring, services and examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-peripherals.md)

| Consumer | STM32F030 bytes | STM32G030 bytes |
| --- | ---: | ---: |
| ACK EM BASIC | 11508 | 11504 |
| CrispBASIC | 7760 | 7748 |
| CrispLogo | 15068 | 15056 |
| Cowgol | 7600 | 7588 |
| ACK Pascal | 11508 | 11504 |

The wired replay checks two cold boots, correct ACK/NACK, four repeated
STARTs, both supply domains, the LCD text and cursor placement, LED
current, clock readback, DAC analog output, and EEPROM write protection
and write-cycle timing. It also checks bounded timeout and recovery for
SCL and SDA separately. Each held-line case reported the bounded retry
failure in less than 10 ms of simulated time. With the line released,
all ten images completed the three preflight transactions.
The Chromium replay checks the text on the visible LCD face as well as
the backing board state. Physical hardware measurements are pending.

```sh
examples=overlay/scratch-gui/native-examples
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-stm32-i2c-peripherals.mjs \
    "$examples/crisplib-stm32-i2c-peripherals/$consumer.bin" stm32f030
  node scripts/verify-crisplib-stm32-i2c-peripherals.mjs \
    "$examples/crisplib-stm32g030-i2c-peripherals/$consumer.bin" stm32g030
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --i2c
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --i2c --g030
```

## STM32F030 and STM32G030 sensor snapshots

The [F030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32-sensor-snapshots/circuit.json)
and [G030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32g030-sensor-snapshots/circuit.json)
connect PA0 and PA1 to a 3.3 V I²C bus with separate 4.7 kΩ pull-ups.
Both run TCS34725, INA219, MPU6050, VEML7700, and SGP30 from native firmware.
The SGP30 example validates raw hydrogen and ethanol signals from the
simulated breakout. [CrispLib sensor API, wiring, and language examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/i2c-sensor-snapshots.md#native-stm32-sensor-firmware)

| Consumer | STM32F030 bytes | STM32G030 bytes |
| --- | ---: | ---: |
| ACK EM BASIC | 10536 | 10532 |
| CrispBASIC | 7420 | 7412 |
| CrispLogo | 15560 | 15548 |
| Cowgol | 8504 | 8496 |
| ACK Pascal | 10536 | 10532 |

All ten images passed two cold boots. Each boot produced 31 I²C frames
with ten repeated STARTs. The programs compared every returned sample
byte, including negative shunt and motion codes and unsigned color
counts. The VEML7700 clock periods measured 59.875–63.750 µs on F030
and 33.561–35.502 µs on G030. The SGP30 reply started at least
25 ms after the command ended.

Each image rejected the wrong TCS34725 ID, a pending TCS34725 conversion,
and both SGP30 CRC corruptions tested separately. The programs checked
that failed reads invalidated the cache, and the verifier checked that the
hardware released SCL and SDA. The ten gallery cards supply native flash
images and show the result in the Controller's serial console.

```sh
examples=overlay/scratch-gui/native-examples
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-sensor-snapshots.mjs stm32f030 \
    "$examples/crisplib-stm32-sensor-snapshots/$consumer.bin"
  node scripts/verify-crisplib-sensor-snapshots.mjs stm32g030 \
    "$examples/crisplib-stm32g030-sensor-snapshots/$consumer.bin"
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --snapshots
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --snapshots --g030
```

## STM32 TCS34725 clear-light quick start

The [F030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32-tcs34725/circuit.json)
and [G030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32g030-tcs34725/circuit.json)
use a single TCS34725 and two pull-ups. The application code follows a
begin and read sequence. The C and ACK Pascal routines return a wide
integer. The compact ACK EM BASIC and CrispLogo examples retain the two
octets of the reading. [CrispLib named APIs and example sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/peripheral-apis.md#quick-start-with-the-tcs34725)

Each of the ten native images validates 50,000 clear-light counts on
the solved fixture. The wired replay checks all ten I²C frames, the
initialization writes, the conversion wait, the color response, and the
released bus pins. Chromium opens each card and verifies `SENSOR OK` in
the Controller after the sensor's read completes.

```sh
examples=overlay/scratch-gui/native-examples
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-sensor-snapshots.mjs stm32f030 \
    "$examples/crisplib-stm32-tcs34725/$consumer.bin" color-quickstart
  node scripts/verify-crisplib-sensor-snapshots.mjs stm32g030 \
    "$examples/crisplib-stm32g030-tcs34725/$consumer.bin" color-quickstart
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --color
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --color --g030
```

## STM32 HD44780 20×4 text

The [F030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32-lcd20/circuit.json)
and [G030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32g030-lcd20/circuit.json)
connect PA0 and PA1 through an I²C level shifter to the 5 V PCF8574
backpack. Each card includes an LCD2004 face and a native flash image.
[CrispLib text API, wiring, and examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-lcd20.md)

| Consumer | STM32F030 bytes | STM32G030 bytes |
| --- | ---: | ---: |
| ACK EM BASIC | 11720 | 11716 |
| CrispBASIC | 5588 | 5576 |
| CrispLogo | 11860 | 11848 |
| Cowgol | 5724 | 5716 |
| ACK Pascal | 11720 | 11716 |

The wired replay checks two cold boots per image and decodes each
backpack transaction. It expects four cursor commands addressing DDRAM
`0x00`, `0x42`, `0x14`, and `0x63`, followed by the expected text.
The last string ends at DDRAM `0x67`, the bottom-right cell. The
first-character NACK replay requires the program to report an error,
leave the display blank, and release the bus. The LCD face in Chromium
must show the same four rows as the board model.

```sh
examples=overlay/scratch-gui/native-examples
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-lcd20-firmware.mjs \
    "$examples/crisplib-stm32-lcd20/$consumer.bin" stm32f030
  node scripts/verify-crisplib-lcd20-firmware.mjs \
    "$examples/crisplib-stm32g030-lcd20/$consumer.bin" stm32g030
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --lcd20
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --lcd20 --g030
```

## STM32 L293D motor channel

The [F030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32-l293d/circuit.json)
and [G030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32g030-l293d/circuit.json)
connect PA6 to enable with a 10 kΩ pull-down and PA4/PA5 to the direction
inputs. The bridge and motor use a separate 5 V supply with common ground.
Each language card has a native flash image and a schematic preview.
[CrispLib motor API, wiring, and examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-l293d.md)

| Consumer | STM32F030 bytes | STM32G030 bytes |
| --- | ---: | ---: |
| ACK EM BASIC | 10036 | 10032 |
| CrispBASIC | 5220 | 5212 |
| CrispLogo | 10932 | 10920 |
| Cowgol | 5400 | 5388 |
| ACK Pascal | 10036 | 10032 |

The headless replay checks two cold boots per image and a CPU reset during
forward drive. It checks signed shaft motion, enable voltage, pin ordering,
and the 250 ms forward, 160 ms coast, 260 ms reverse, and 120 ms brake
phases. It requires enable low at program completion and during reset.
The Chromium replay opens each Circuit gallery card, loads its schematic
and image, and observes the same sequence on the editor's wired board. All
ten images passed both replays, with 20 cold boots and ten resets in the
headless suite.

```sh
examples=overlay/scratch-gui/native-examples
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-l293d-firmware.mjs \
    "$examples/crisplib-stm32-l293d/$consumer.bin" stm32f030
  node scripts/verify-crisplib-l293d-firmware.mjs \
    "$examples/crisplib-stm32g030-l293d/$consumer.bin" stm32g030
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --l293d
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --l293d --g030
```

## STM32 SSD1306 buffered text

The [F030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32-oled-text/circuit.json)
and [G030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32g030-oled-text/circuit.json)
connect PA0 and PA1 to a 3.3 V SSD1306 at `0x3C`, with 4.7 kΩ pull-ups.
[CrispLib canvas API, wiring, and language examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-ssd1306.md)

| Consumer | F030 flash bytes | F030 stack margin bytes | G030 flash bytes | G030 stack margin bytes |
| --- | ---: | ---: | ---: | ---: |
| ACK EM BASIC | 10916 | 368 | 10912 | 4464 |
| CrispBASIC | 6248 | 664 | 6236 | 664 |
| CrispLogo | 11096 | 480 | 11088 | 472 |
| Cowgol | 6380 | 664 | 6372 | 664 |
| ACK Pascal | 10916 | 368 | 10912 | 4464 |

Stack margin is the unchanged portion of the reserved stack region below
the lowest changed byte across both cold boots and the injected failure.
Native C reserves 1 KiB for stack. The ACK OLED images reserve a
2,176-byte application region and a 1,088-byte provider region, then
use the remainder for stack.

The headless replay checks all 1,024 display bytes, their positions in
eight contiguous I²C page writes, and open-drain pin use. Its first
data-byte NACK replay requires a STOP, both pins released, a blank frame,
and an error on the serial console. A separate C test injects a later
failure and retries the complete frame. The Chromium replay compares
all 8,192 rendered canvas pixels after loading each Circuit gallery card.

```sh
examples=overlay/scratch-gui/native-examples
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-stm32-ssd1306.mjs \
    "$examples/crisplib-stm32-oled-text/$consumer.bin" stm32f030
  node scripts/verify-crisplib-stm32-ssd1306.mjs \
    "$examples/crisplib-stm32g030-oled-text/$consumer.bin" stm32g030
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --oled
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --oled --g030
```

## STM32 SH1106 buffered text

The [F030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32-sh1106-text/circuit.json)
and [G030 schematic](../overlay/scratch-gui/native-examples/crisplib-stm32g030-sh1106-text/circuit.json)
use the dedicated SH1106 model at I²C address `0x3C`, with PA0 and PA1
pulled up to 3.3 V. The first visible column is RAM column 2.
[CrispLib SH1106 wiring, API, and language examples](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-sh1106.md)

| Consumer | F030 flash bytes | F030 observed stack margin bytes | G030 flash bytes | G030 observed stack margin bytes |
| --- | ---: | ---: | ---: | ---: |
| ACK EM BASIC | 11092 | 352 | 11088 | 4448 |
| CrispBASIC | 6244 | 664 | 6236 | 664 |
| CrispLogo | 11332 | 464 | 11324 | 456 |
| Cowgol | 6416 | 664 | 6404 | 664 |
| ACK Pascal | 11092 | 352 | 11088 | 4448 |

The replay decodes the SH1106 DC-DC initialization and each page's RAM
column 2 address. It compares all 1,056 bytes of controller RAM, including
the four hidden columns on each page, and the complete 128×64 visible
frame. It also checks two cold boots and both I²C lines after a data-byte
NACK. The Chromium replay compares every canvas pixel. All five consumers
on both boards also passed a rebuild and replay of the SSD1306 example
with the shared drawing changes.

```sh
examples=overlay/scratch-gui/native-examples
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-stm32-ssd1306.mjs \
    "$examples/crisplib-stm32-sh1106-text/$consumer.bin" stm32f030 --sh1106
  node scripts/verify-crisplib-stm32-ssd1306.mjs \
    "$examples/crisplib-stm32g030-sh1106-text/$consumer.bin" stm32g030 --sh1106
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --sh1106
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --sh1106 --g030
```

## Pico L293D motor channel

The [Pico motor schematic](../overlay/scratch-gui/native-examples/crisplib-pico-l293d/circuit.json)
connects GP9 to enable and GP4/GP5 to direction. A 10 kΩ pull-down
releases the bridge during reset. The Circuit gallery attaches each
native UF2 to the board that owns these wires. [CrispLib Pico motor
API and source in all five languages](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-l293d.md)

| Consumer | UF2 bytes |
| --- | ---: |
| ACK EM BASIC | 134656 |
| CrispBASIC | 30720 |
| CrispLogo | 56832 |
| Cowgol | 30720 |
| ACK Pascal | 95744 |

The headless replay runs two cold boots and a CPU reset during forward
drive for each image. It checks signed shaft motion, enable voltage,
enable low during direction changes, drive and brake times, and final
coast. The Chromium replay opens the Circuit card, verifies that the
retained UF2 uses the current board, and observes each motor phase.

```sh
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-l293d-firmware.mjs \
    "overlay/scratch-gui/native-examples/crisplib-pico-l293d/$consumer.uf2" pico
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --pico --l293d
```

## Pico HD44780 20×4 text

The [Pico LCD schematic](../overlay/scratch-gui/native-examples/crisplib-pico-lcd20/circuit.json)
connects GP5 and GP4 to the 3.3 V side of the I²C level shifter.
The 5 V side reaches the PCF8574 at `0x27`. In Circuit → Examples,
the five cards appear under **Pico 20×4 LCD text**.
[CrispLib Pico wiring and builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-lcd20.md)

| Consumer | UF2 bytes |
| --- | ---: |
| ACK EM BASIC | 133120 |
| CrispBASIC | 33792 |
| CrispLogo | 58368 |
| Cowgol | 34304 |
| ACK Pascal | 93696 |

The replay decodes 235 I²C transactions on each successful cold boot
and verifies the exact cursor commands and string bytes. It repeats
the check with a circuit clock already 280 ms into the simulation.
The first character NACK requires a STOP, both pins released, a blank
display, and an error on the serial console. Chromium opens all five
cards in sequence and checks the four visible rows on each wired board.
The five native STM32F030 LCD builds also passed after the binding
changes.

```sh
for consumer in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-lcd20-firmware.mjs \
    "overlay/scratch-gui/native-examples/crisplib-pico-lcd20/$consumer.uf2" pico
done
node scripts/verify-crisplib-stm32-gallery.mjs http://127.0.0.1:8618/ --pico --lcd20
```

### Native micro:bit V2 gallery replay

Local Chromium 153.0.8010.12 opened and ran 25 Circuit cards, five
per row in the table. The GUI source was Brickwright
[`94f2dc3c`](https://github.com/CrispStrobe/brickwright/commit/94f2dc3c)
with the pinned LabWired `71be0f25`, Board `8318abe` and Circuit UI
`cc1ff08`. The built GUI was served on loopback and requests outside that
origin were blocked.

Each card rendered its schematic preview and attached the selected
language's native HEX to the wired board. The five languages were ACK
EM BASIC, CrispBASIC, CrispLogo, Cowgol, and ACK Pascal.

| Circuit examples | Cards passed | Simulated result |
| --- | ---: | --- |
| [Button and LED](#native-microbit-v2-gpio-and-motor-control) | 5/5 | Pressing the button illuminated the LED. Releasing it restored the input and turned the LED off. |
| [L293D motor](#native-microbit-v2-gpio-and-motor-control) | 5/5 | Forward, reverse, brake, and coast played out on the motor. Exiting Sim mode released the enable pin. |
| [5 V I²C peripherals](#native-microbit-v2-5-v-i²c-peripherals) | 5/5 | `I2C OK`, LCD text `CRISP` and `  OK`, expander LED current, DAC code 3072, EEPROM write, and write protection. |
| [I²C sensor snapshots](#native-microbit-v2-i²c-sensor-snapshots) | 5/5 | `SENSOR OK`, both bus pins idle high, and complete SGP30 response read. |
| [Mixed SPI and I²C peripherals](#native-microbit-v2-spi-and-i²c-peripherals) | 5/5 | `BUS OK`, expected MAX7219 rows and SSD1306 framebuffer pixels, and both I²C pins idle high. |

Run these against the built GUI using the installed Chromium:

```sh
node scripts/verify-crisplib-microbit-v2-gallery.mjs APP_URL
node scripts/verify-crisplib-microbit-v2-gallery.mjs APP_URL --i2c-peripherals
node scripts/verify-crisplib-microbit-v2-gallery.mjs APP_URL --snapshots
node scripts/verify-crisplib-microbit-v2-gallery.mjs APP_URL --spi-sensors
```

All 25 cards passed again with LabWired `2edfa4d6` in the same
Brickwright `94f2dc3c` GUI bundle and its installed Board `8318abe`
and Circuit UI `cc1ff08`. The standalone wired replays of the shipped
HEX images also passed all 35 mixed-bus scenarios and all 30 I²C
snapshot scenarios with the new engine and the same Board revision.
[Verified engine assets](https://github.com/CrispStrobe/bw-board/releases/tag/labwired-wasm-2edfa4d6)

The hosted deployment replay is still open.

### Native micro:bit V2 SPI and I²C peripherals

The five Circuit cards use P13/P15/P14 for SPI and P12/P16 for the
separate MAX7219 and MCP3008 chip selects. A 74HCT245 drives the
MAX7219 inputs at 5 V. P0/P1 run the 3.3 V BH1750, AS5600, and
SSD1306 bus. Chromium opened each card, loaded its schematic and
native firmware, observed `BUS OK`, and verified the matrix and OLED.

Each of the five firmware variants passed two cold boots, a detached
MISO input, held SCL, held SDA, and replay after releasing SCL. Each
cold boot captured 24 matrix frames, seven ADC frames and 60 I²C
frames. The longest simulated ADC conversion was 78.9 µs.

The SDA recovery replay caught a simulator defect on a bus whose
SCL qualified for digital settling but whose SDA was wired to a
switch. The fast clock path decoded the BH1750 ACK and left the
electrical SDA value stale. The supplier fix settles SDA whenever
the slave's drive changes on a net outside the fast path. The
replay releases SCL and SDA separately and runs the rest of the
example without analog probe reads. All five firmware variants passed
all 35 wired replay cases with the fix.
[Solver change and regression test](https://github.com/CrispStrobe/bw-board/commit/8318abe9663bd3fe2fafe81316e7f2903fd6a40b) ·
[SDA recovery supplier CI](https://github.com/CrispStrobe/bw-board/actions/runs/49034505654)

All 35 wired replays passed again after Brickwright pinned LabWired
`71be0f2583c7952ff47daaf300cb8e8c0dd78abe`. The current Circuit UI
pin combines the SPI breakout drawing with the Instruments selection
fix. The packaged Circuit UI and Board bytes and their gallery contracts
passed local checks. The hosted gallery replay remains open.
[Engine release](https://github.com/CrispStrobe/bw-board/releases/tag/labwired-wasm-71be0f25) ·
[Combined Circuit UI revision](https://github.com/CrispStrobe/bw-circuit-ui/commit/cc1ff083) ·
[Per-language wired results](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-spi-sensors.md#simulator-qualification)

The initial replay used LabWired `8a051879`, Board `106e7528724d8dce7a165706a10b19df2cf10d34`
and Circuit UI `14e9d6f58dbefdb288bfe47c0e594d951babe004`.
[Board source](https://github.com/CrispStrobe/bw-board/commit/106e7528724d8dce7a165706a10b19df2cf10d34) ·
[Board CI](https://github.com/CrispStrobe/bw-board/actions/runs/49028542716) ·
[Breakout drawing and terminals](https://github.com/CrispStrobe/bw-circuit-ui/commit/14e9d6f58dbefdb288bfe47c0e594d951babe004)

| Firmware | SHA-256 |
| --- | --- |
| [ack-basic](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-spi-sensors/ack-basic.hex) | `7c8bac94f19aaaa3c6f22b349c19ba3858d02fb79dc5d227ec1ed19ebc99a0f9` |
| [crispbasic](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-spi-sensors/crispbasic.hex) | `5d8584def7908d3c8fa7ee3d0f93699b7ed0b3689ef708ee243f88dbff60f6a6` |
| [logo](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-spi-sensors/logo.hex) | `8617d4cb3b87ec1be9c7170779e9c76468b12437af99403ce2f5313ba121b602` |
| [cowgol](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-spi-sensors/cowgol.hex) | `ffeeab8d3c9531ff8ef47075dd5ddbcc83e1ed2cbf07d09a62703505de4d9922` |
| [pascal](../overlay/scratch-gui/native-examples/crisplib-microbit-v2-spi-sensors/pascal.hex) | `60992501e114305a884c1d2ad43061e258b61e0f996b684c8daf3a9f58e41876` |

```sh
node scripts/verify-crisplib-spi-sensors-firmware.mjs /path/to/spi-sensors.hex microbit-v2
node scripts/verify-crisplib-microbit-v2-gallery.mjs http://localhost:8676/ --spi-sensors
```

## Shift registers, keypad, display, and TMP36

Five new Circuit cards use the same editable source and wiring as the
Code library. Each includes ACK EM BASIC, CrispBASIC, CrispLogo, Cowgol,
and ACK Pascal. Search for **74HC595 output shift register**,
**74HC165 input shift register**, **seven-segment digit**, **4×4 keypad**,
or **TMP36 temperature**. Every card has a schematic drawn from its
fixture JSON. [CrispLib device pages and wiring](https://github.com/CrispStrobe/CrispLib/blob/main/docs/gpio-peripheral-batch.md)

The chip picker maps the controller pads and rewrites the example's pin
arguments together. The temperature example also uses the selected
board's ADC reference. The keypad needs two four-pin GPIO ranges. The
micro:bit and ESP8266 options explain that wiring limit, and Z80/CP/M
requires a separate native fixture.

A keypad press is a momentary simulation input. The Circuit UI excludes
the held key from its structural edit fingerprint, and the runner still
invalidates a program when the netlist or configuration changes. The
gallery keypad program polls every 100 ms so the displayed key code can
change while it runs.

The December 13 offline Chromium run passed 240 checks. These covered
25 electrical checks on Uno, 165 on reseated boards, 25 editable programs,
and 25 device-page quick starts. The installed board and designer
packages were checked against pinned Git package bytes.

The [offline browser replay](../scripts/verify-crisplib-circuit.mjs)
checks both editable sources and the programs published in the SDK
device pages. It measures the 595-driven LED currents, verifies the 165
byte, checks hexadecimal segment patterns including blank, checks keypad
release and row drive modes, and measures the temperature input and
reference while the board changes temperature. Native firmware for these
five parts is tracked in the [CrispLib roadmap](https://github.com/CrispStrobe/CrispLib/blob/main/PLAN.md#shift-registers-keypad-display-and-analog-temperature).

## Native ATmega328P shift registers, keypad, display, and TMP36

The five native language images were rebuilt against the same CrispLib
provider, then booted on Uno R3 and classic Nano. The 40 instruction-level
runs cover two identical cold boots with live input changes, one gallery run
with the authored inputs, and one run with the high-order 74HC165 strap
grounded for every board and language. The replay verifies the output latch
and LED current, the 165 bit order, keypad row release, and the conversion
from 747 mV to 400 mV as the simulator changes temperature.

The five Circuit gallery entries include schematics and both board
fixtures. Both board-matched CrispBASIC exports were built from their
archives, imported using the firmware result validator, and replayed on
the same benches.
[Replay script](../scripts/verify-crisplib-avr-gpio-peripherals.mjs) ·
[Pin map and build guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-gpio-peripherals.md)

## Native RP2040 shift registers, keypad, display, and TMP36

The Pico fixture powers the five parts at 3.3 V. All five language images
ran as UF2 firmware in the RP2040 simulator. The replay covers two
identical cold boots while changing the keypad and temperature, the
unchanged gallery fixture, an incorrect 74HC165 input, and MISO grounded
at the controller. It verifies the electrical bit order, latch patterns,
LED current, keypad row release, and ADC voltages. All 25 runs passed.

The five Circuit cards include a wired Pico and a schematic preview.
The board-matched CrispBASIC recipe builds a UF2 from the edited source
and can be reimported into the original circuit.
[Replay script](../scripts/verify-crisplib-gpio-peripherals.mjs) ·
[Pin map and build guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-peripherals.md)

## Native STM32F030 and STM32G030 shift registers, digit, TMP36, and keypad

Four wired circuits cover both boards. The 74HC595, 74HC165, seven-segment
digit and MCP3008/TMP36 share the clock on the first fixture. The second
fixture uses PA0–PA7 for the keypad. Each circuit has five language cards
with native flash images and schematic previews.

All 20 images built from the published sources and reproduced byte for
byte. The 90 instruction-level runs cover repeatable boots with changed
inputs, the authored gallery inputs, and faults. The shift and ADC tests
assert the 74HC165 bit order, the latched byte and individual LED branch
currents, two 100 ms pattern intervals, and ADC input voltages of 0.75 V and
0.40 V at a 3.3 V reference. They also ground the high-order shift input and
MISO separately. The keypad tests trace all four rows, verify that one row
drives low at a time, and check key release, high-impedance idle rows, and
rejection of a second pressed contact.

The four board-matched CrispBASIC archives were built with an edited
program. The import validator accepted each result against its original
circuit and source. Each imported image printed the edit marker and passed
the same wired replay. Rebuilt CrispBASIC images of the existing SPI/I²C
fixture also passed on both STM32 variants. Physical board tests are pending.
[Replay script](../scripts/verify-crisplib-gpio-peripherals.mjs) ·
[Pin map, five-language sources and build guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-gpio-peripherals.md)

## Native micro:bit V2 shift registers, digit, TMP36, and keypad

The two micro:bit breakout circuits each ship five native nRF52833 Intel
HEX images, one per consumer, and a schematic preview. All ten rebuilt
byte for byte and passed 45 instruction-level runs. The shift and ADC
fixture checks input bit order, latch
patterns, LED branch current and timing, the warm and cold ADC codes,
and faults on the 165 strap and ADC MISO. The keypad fixture checks all
four scanned rows, internal column pull-ups, released rows, rejection
of invalid pin assignments, and held, released, and multiple-key results.

Labwired batches GPIO feedback in short intervals on the keypad,
shift-register input, and ADC fixtures. Its wiring classifier treats a
sensor power terminal separately from its signal output, so the ADC
chip-select pull-up cannot be mistaken for an analog connection to the
host controller. The original micro:bit SPI/I²C fixture was rebuilt and
replayed with the updated provider.

Both CrispBASIC recipes build edited programs and load their results back
onto the matching circuits. Physical board tests are pending.
[Shift and ADC replay](../scripts/verify-crisplib-gpio-peripherals.mjs) ·
[Keypad replay](../scripts/verify-crisplib-microbit-keypad.mjs) ·
[Pin map and build guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-gpio-peripherals.md)

## STC89 and Z80/CP/M shift registers, digit, TMP36, and keypad

In **Circuit → Examples**, search for the part or lesson name. Choose
**STC89** or **Z80** and a language, then switch to **Sim mode**. The cards include a schematic preview
and firmware for the board shown. STC89 has three fixtures to fit its
8 KiB flash. Z80 has a combined shift/ADC fixture and a separate keypad.

The wired replay runs 15 STC89 Intel HEX files and ten Z80 CP/M binaries.
Each image is cold-booted twice with live input changes and once with the
gallery defaults. The other replays inject an incorrect shift input,
grounded ADC MISO, or a shorted key, as applicable. That gives 60 STC89
and 45 Z80 runs. The verifier checks register clock and latch sequencing,
segment current, ADC codes and reference voltage, and keypad row release.
The Z80 keypad uses four low-side switches with pulled-up columns. The
STC89 uses quasi-bidirectional port pins.

Run `node scripts/verify-crisplib-gpio-peripherals.mjs <stc89|z80> <firmware> <scenario>`
with `shift-registers`, `tmp36`, or `keypad` for STC89 and
`gpio-peripherals` or `keypad` for Z80.
[STC89 wiring, APIs, source, and builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-gpio-peripherals.md) ·
[Z80 wiring, APIs, source, and builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-gpio-peripherals.md)

## 65C02/W65C22 shift registers, digit, TMP36, and keypad

In **Circuit → Examples**, choose **CrispLib Shift registers, display,
and analog input** or **CrispLib 4×4 keypad**. Choose **6502 Breadboard**
and a language. They use a 1 MHz W65C02 and the same wired
VIA address decode. The shift-register fixture drives an seven-segment
common-cathode digit and its decimal point. The keypad fixture
uses VIA direction changes to release rows and external column pull-ups.

The verifier cold-boots each ROM twice, replays the gallery defaults,
and injects an incorrect shift input, grounded ADC MISO, or a second
closed key as applicable. The ten ROMs account for 45 runs. The verifier
checks segment current, the 165 bit
order, ADC codes and reference voltage, and keypad row release.
The edited CrispBASIC exports also built from their exported ZIPs,
passed result import, and ran on the original wired fixtures.
[Pin maps, named APIs, source, and replay commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-gpio-peripherals.md)

## STC89C52RC native I²C peripherals

In **Circuit → Examples**, search for PCF8574, HD44780, DS3231, MCP4725,
or AT24C02. Choose **STC89** and a language. Each fixture includes Intel HEX for ACK EM BASIC,
CrispBASIC, CrispLogo, Cowgol, and ACK Pascal.

The wired replay runs each firmware through two cold boots, held SCL,
and held SDA. It decodes I²C frames, checks clock timing and released
bus lines, and measures the LED or DAC output, display rows, clock
registers, or EEPROM data. The five edited CrispBASIC exports also
build from their ZIPs, import, and run on their original circuits.

```sh
node scripts/verify-crisplib-stc89-i2c.mjs pcf8574 /path/to/firmware.ihx
```

[Pin maps, named APIs, source and build commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-i2c-peripherals.md)

## STC89C52RC native I²C sensors

In **Circuit → Examples**, search for TCS34725, INA219, MPU6050,
VEML7700, or SGP30 and choose **STC89**. Each device has a schematic
preview and native Intel HEX firmware for ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal.

The 25 images passed 100 wired simulator cases. Each image boots twice
and runs once with an address NACK. The TCS34725 and MPU6050 also run with
a wrong chip ID. The TCS34725 checks conversion readiness and the SGP30
rejects corruption of either CRC. The replay verifies the wire bytes,
measured bus edges, and sensor-side supply voltage. The longest VEML7700
clock period was 45.8 μs. All five edited CrispBASIC ZIPs also built,
imported, and replayed on their original circuits.

```sh
node scripts/verify-crisplib-stc89-sensors.mjs veml7700 overlay/scratch-gui/native-examples/crisplib-stc89-veml7700/crispbasic.ihx
```

[Pin maps, named device APIs, and source](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-sensor-snapshots.md)

## CrispLib chip and language choices

**Circuit → Examples** groups the CrispLib entries by lesson. Choose **Chip**
and **Language**. A native choice loads the selected board's wired fixture
and exact firmware image. A portable choice opens editable source in
Code, where **Run in Circuit** drives the selected board. Use **Code →
Examples** to edit the portable source directly.

The catalog checks preserve all 310 native program entries and their
335 board and language routes. The Uno and Nano routes share the AVR
firmware image and retain separate circuits. The 65C02 routes retain the
original firmware variants and machine presets. Examples with a single
qualified board show that board in the picker.

The focused Chromium check used the shipped gallery component to select
the same sensor lesson on STC89, STM32G030, and the editable Pico route.
It also switched the motor lesson between Nano, Pico, and Z80.

## STC89C52RC native SPI and I²C devices

Select **STC89** and a language on the MAX7219, MCP3008, BH1750, AS5600,
or SSD1306 card in **Circuit → Examples**. The gallery carries a
schematic and Intel HEX image for each board and language pairing.
SSD1306 uses its page-output API on this chip.

The 25 images passed 105 simulator cases. Each image boots twice.
Bus-fault replays cover missing LOAD, disconnected MISO, I²C device
NACK, and held clock and data lines. The replay verifies both displays,
both MCP3008 modes, the light and magnetic readings, and bus timing.
The longest measured ADC conversion took 128.942 μs. All five edited
CrispBASIC ZIPs also built, imported, and ran on the corresponding circuits.

```sh
node scripts/verify-crisplib-stc89-spi-sensors.mjs mcp3008 overlay/scratch-gui/native-examples/crisplib-stc89-mcp3008/crispbasic.ihx
```

[Pin maps, named device APIs, and source](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-spi-peripherals.md)

## BMP280, servo and display cross-board replay

Open **Circuit → Examples** and choose a device lesson, then a chip and
language. Uno R3, classic Nano and micro:bit V2 have dedicated fixtures
for BMP280, RC servo, HD44780 20×4, SSD1306 text and SH1106 text. The
STM32F030 and STM32G030 have dedicated BMP280, RC servo and display
fixtures. Pico RP2040 also has dedicated fixtures for all five. Both
device cards, BMP280 and RC servo, select standalone firmware and
wiring on all six board profiles. Every new fixture has a schematic
preview and firmware in all five CrispLib languages. Uno and Nano share
the compiled AVR firmware and use separate wiring files. The 23
CrispBASIC export profiles were tested by editing the program, building
the exported archive, importing the result, and replaying the edited
program on the same board.

```sh
node scripts/verify-crisplib-display-sensor-servo-matrix.mjs uno nano microbit-v2 stm32f030 stm32g030 pico
```

Pass a board name such as `nano` or `microbit-v2` to run a subset. The
matrix covers all 150 combinations of the six boards, five devices,
and five languages in 540 wired simulator cases. It reads the gallery images and replays two cold boots
per route. It checks all four LCD rows, all eight OLED pages and their
command bytes, calibrated BMP280 readings, and servo pulse widths and
timing. Fault cases cover address and page-data NACK, the BMP280 chip ID,
an AVR timer stall, and a disconnected micro:bit, Pico, or STM32 servo signal.

[Device APIs, wiring and build instructions](https://github.com/CrispStrobe/CrispLib/blob/main/docs/native-display-sensor-servo.md)

### HD44780 20×4 on Z80 and 65C02

Choose **CrispLib HD44780 20×4 text** in **Circuit → Examples**.
Z80/CP/M loads a `.COM` image and the latch at `0x40` and buffer at
`0x41`. On **6502 Breadboard**, the C-emitting consumers use Eater's
VIA at `$6000`. The ACK EM BASIC and ACK Pascal choices load the ROM
with the G-Pascal VIA at `$7FF0`. Both 65C02 configurations drive the
LCD over PB6 and PB7.

```sh
node scripts/verify-crisplib-display-sensor-servo-matrix.mjs z80 via lcd20
```

The ten board and language routes passed 50 wired simulator cases.
The two boots per language check all four display rows, including the
character in column 20, and confirm the bus returns to idle. The three
fault cases inject an address NACK and hold SCL or SDA independently.
The edited CrispBASIC export for each board was rebuilt and imported
before its wired replay.

[HD44780 API, wiring, and source](https://github.com/CrispStrobe/CrispLib/blob/main/docs/native-display-sensor-servo.md#hd44780-on-z80-and-65c02)

### SSD1306 and SH1106 text on Z80 and 65C02

The two OLED text cards offer the same Z80/CP/M and 6502 Breadboard
chip choices. The Z80 latch drives two open-drain sinks and its input
buffer reads the bus. The two 65C02 configurations use W65C22 PB6 and
PB7. All four wired fixtures supply 3.3 V to the panel at I²C address
0x3C. Each draws a full 1,024-byte frame before sending eight pages.

```sh
node scripts/verify-crisplib-display-sensor-servo-matrix.mjs z80 via oled-text sh1106-text
```

The 20 firmware images pass 120 wired simulator cases. Each route
checks two cold boots, address NACK, a NACK on the first page byte,
held SCL, and held SDA. The tests compare the visible framebuffer,
page payloads, and SSD1306/SH1106 column offsets. Four edited
CrispBASIC projects also rebuilt and replayed after import. The
1 MHz G-Pascal programs use a longer replay window for full redraws.

[Named OLED APIs, wiring, and rebuild commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/native-display-sensor-servo.md#ssd1306-and-sh1106-on-z80-and-65c02)

### HD44780, SSD1306 and SH1106 text on STC89C52RC

The three shared display cards in **Circuit → Examples** offer
**STC89C52RC** and all five language choices. The LCD uses a 5 V
PCF8574 at 0x27. The two OLEDs use 3.3 V at 0x3C and a level
shifter. Firmware drives P1.6 for SCL and P1.7 for SDA.

```sh
node scripts/verify-crisplib-display-sensor-servo-matrix.mjs stc89 lcd20 oled-text sh1106-text
```

The 15 firmware images passed 85 wired simulator cases. The LCD replay
checks all four rows and the final character in column 20. The OLED replay checks the 1,024-byte clear, the complete visible
panel, the SH1106 column offset, and the clipped right-edge glyph. Each
image is cold-booted twice. Faults include an address NACK, a NACK during
the first OLED page payload, and a held SCL or SDA. The tests verify
the firmware releases the bus after faults.

The edited CrispBASIC project for each display was exported, built
with SDCC, imported, and replayed on the same wiring. Chromium tests
selected the STC89 fixtures from the shared device cards.

[Named display APIs, wiring, sources, and platform limits](https://github.com/CrispStrobe/CrispLib/blob/main/docs/native-display-sensor-servo.md#hd44780-ssd1306-and-sh1106-on-stc89c52rc)

### Continuous button and LED across ten board choices

The shared card adds Uno R3, classic Nano, Pico, Pico 2, STM32F030,
STM32G030, 65C02 with W65C22, and Z80/CP/M. It uses the same wiring
as the standalone debounced GPIO card on each added board. The new
programs repeat the qualified press and release cycle. The 65C02
ACK images use the G-Pascal preset.

Forty board and language combinations ran five times each. Two cold
boots exercised three complete press and release cycles and waited for
a fourth press. Separate cases disconnected the button, disconnected the
LED, and switched the circuit board off while the LED was lit. The
replay checks branch current along with the GPIO edges. A disconnected
LED draws no current, and switching off extinguishes a lit LED.

Chromium opened all 50 chip and language choices, including the existing
micro:bit and STC89 variants. Eight edited CrispBASIC projects were
exported, rebuilt, and imported. Each changed the delay between press
samples from 4 ms to 6 ms and completed three wired cycles.

```sh
node scripts/verify-crisplib-basic-gpio.mjs z80 button-led /path/to/firmware.com
node scripts/verify-crisplib-basic-gpio.mjs eater button-led /path/to/firmware.rom
node scripts/verify-crisplib-basic-gpio.mjs pico2 button-led /path/to/firmware.elf
```

[Pin maps, sources, build commands, and compiler requirement](https://github.com/CrispStrobe/CrispLib/blob/main/docs/continuous-button-led.md)

### BMP280 on 65C02 and Z80/CP/M

The standalone BMP280 card offers all ten board choices in ACK EM BASIC,
CrispBASIC, CrispLogo, Cowgol, and ACK Pascal. New Z80/CP/M images use the
latch at port 0x40 and the input buffer at 0x41. The W65C22 images use
PB6 and PB7 with a level shifter between the 5 V and 3.3 V buses.
The 65C02 ACK images use the G-Pascal preset.

All ten firmware images passed two cold boots and four faults. The
wired replays verified 3.3 V at the sensor, chip ID 0x58, three trim
reads, the −12.5 °C and 98,760 Pa result, and a NACK at the alternate
address that invalidates both cached readings. The interval from the
configuration write to the first trim read was 11.15–26.33 ms. The
faults covered a missing sensor, wrong chip ID, SCL held low, and SDA
held low. After each held line was released, both lines returned high.

Chromium opened all ten new routes with their native firmware and
schematics. Two CrispBASIC projects with SDO connected to ground
were exported, rebuilt, and imported. Both returned the same readings
at address 0x76 and detected the empty address at 0x77. Qualification
used the wired simulators.

```sh
node scripts/verify-crisplib-display-sensor-servo.mjs gpascal bmp280 /path/to/ack-basic.rom
node scripts/verify-crisplib-display-sensor-servo.mjs eater bmp280 /path/to/crispbasic.rom
node scripts/verify-crisplib-display-sensor-servo.mjs z80 bmp280 /path/to/crispbasic.com
```

[API, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/retro-bmp280.md)

### RC servo on 65C02 and Z80/CP/M

The **RC servo** card now has ten board choices in all five languages.
The new benches connect 65C02/W65C22 PB0 or the Z80 output latch Q0
to the servo signal. Both use pin 8 in the CrispLib API. The ACK 65C02
images boot with the G-Pascal preset. The other three 65C02 images use Eater.

| Bench | Requested 1 ms | Requested 2 ms | Requested 20 ms frame |
| --- | --- | --- | --- |
| 65C02/W65C22 | 1.039–1.148 ms | 2.034–2.156 ms | 20.108–20.259 ms |
| Z80/CP/M | 0.998 ms | 1.997 ms | 20.053–20.055 ms |

The 30 wired runs each checked two pulse trains with twelve pulses per
train. Each of the ten images ran on two cold boots and with the servo
signal disconnected. Connected, the shaft moved in both directions and
the provider left the pin low. Disconnected, the shaft stayed centered.
Five more replays stalled the W65C22 timer and confirmed the firmware
reported an error, stopped the train, and drove the signal low within
45.2 ms of the first rising edge. The G-Pascal build uses an ACK
assembly routine to keep C call overhead out of the pulse itself.

The Chromium picker resolved all ten new routes to their matching
schematics, firmware and machine presets. The gallery catalog check
also verified the artwork records and SVG files for both benches. Edited
CrispBASIC exports for Eater and Z80 built from fresh ZIPs, imported,
and passed wired replay. These are simulator measurements.

```sh
node scripts/verify-crisplib-retro-servo.mjs gpascal /path/to/ack-basic.rom
node scripts/verify-crisplib-retro-servo.mjs eater /path/to/crispbasic.rom
node scripts/verify-crisplib-retro-servo.mjs z80 /path/to/crispbasic.com
```

[Named API, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/retro-servo.md)

### BMP280 and RC servo on STC89C52RC

The shared BMP280 and RC servo cards offer STC89C52RC in all five
languages. The BMP280 fixture runs a 3.3 V sensor through a level shifter.
The servo fixture drives P1.0 from Timer 0, with Timer 1 available to the
serial console.

```sh
node scripts/verify-crisplib-display-sensor-servo-matrix.mjs stc89 bmp280 servo
```

The ten firmware images pass 45 wired simulator cases. Each image boots
twice. The BMP280 examples check calibrated values of −12.50 °C and
98,760 Pa and check cached fields after a deliberate address NACK. The
fixture also injects a wrong chip ID and independently holds SCL and SDA
to check bus release. The servo examples send 24 measured pulses per
run, move the model shaft in both directions, and leave the output low.
The disconnected-signal case keeps the servo centered.

Both editable CrispBASIC projects were rebuilt and imported onto their
original circuits. Chromium checked the STC89 routes in the chip picker.
The archived BMP280 host vectors and 20,000 deterministic comparisons
against the previous fixed-width decoder produced matching results.

[Named APIs, wiring, and complete programs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/native-display-sensor-servo.md#bmp280-and-rc-servo-on-stc89c52rc)

### Pico 2 (RP2350) display, BMP280, and servo

The shared BMP280, RC servo, HD44780 20×4, SSD1306 text, and SH1106 text
cards offer **Pico 2** for ACK EM BASIC, CrispBASIC, CrispLogo, Cowgol, and
ACK Pascal. The Circuit picker loads each lesson's RP2350 ARM ELF and its
authored wiring in LabWired.

```sh
node scripts/verify-crisplib-display-sensor-servo-matrix.mjs pico2
```

The 25 firmware routes passed 130 wired LabWired cases. The replay measures
both servo pulse widths and the frame period, compares the four LCD rows
and each OLED framebuffer, and checks the BMP280 compensated readings.
It also tests address NACK, a wrong BMP280 ID, OLED page-data NACK, held SCL
and SDA, and a disconnected servo signal.

Each of the five edited CrispBASIC projects was exported as a ZIP, rebuilt to
RP2350 ELF and UF2, and reimported into a matching Code Editor project.
The rebuilt ELF replayed successfully with the saved wiring. Qualification
covers the simulator.

[Named APIs, Pico 2 wiring, and rebuild commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/native-display-sensor-servo.md#pico-2-rp2350)

### Pico and Pico 2 GPIO, PWM, and L293D

The shared **CrispLib GPIO and motor timing** card now has native firmware
and a matching schematic on Pico and Pico 2. Start the circuit, then
press and release the button to see the LED PWM and motor sequence. Pico 2
also appears on the standalone **CrispLib L293D motor** and **CrispLib
Shift registers, display, and analog input** cards. Each route offers ACK
EM BASIC, CrispBASIC, CrispLogo, Cowgol, and ACK Pascal.

| Board and example | Firmware routes | Wired replay cases |
| --- | ---: | ---: |
| Pico GPIO and motor timing | 5 | 15 |
| Pico 2 GPIO and motor timing | 5 | 20 |
| Pico 2 L293D motor | 5 | 15 |
| Pico 2 shift registers, display, and analog input | 5 | 25 |

The motor replays check forward, reverse, coast, and brake, and confirm
that resetting the running controller releases the bridge enable. The
timing bench verifies button bounce, LED current during the high pulse,
duty cycle, and idle-low stop. Pico 2 also verifies that a held button
keeps the motor disabled. The mixed bench verifies the shift order,
display LED currents, keypad scan and release, and TMP36 conversion
through MCP3008, including incorrect 74HC165 input and grounded MISO.

Each new CrispBASIC ZIP recipe was rebuilt from edited source and
reimported using the schematic it was exported from. Qualification covers
wired simulators.

```sh
examples=overlay/scratch-gui/native-examples
for lang in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-gpio-motor-firmware.mjs "$examples/crisplib-pico-gpio-motor/$lang.uf2"
  node scripts/verify-crisplib-gpio-motor-firmware.mjs "$examples/crisplib-pico2-gpio-motor/$lang.elf" pico2
  node scripts/verify-crisplib-l293d-firmware.mjs "$examples/crisplib-pico2-l293d/$lang.elf" pico2
  node scripts/verify-crisplib-gpio-peripherals.mjs pico2 "$examples/crisplib-pico2-gpio-peripherals/$lang.elf"
done
```

[GPIO and PWM](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-motor.md) ·
[L293D](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-l293d.md) ·
[Shift registers, keypad, display, and TMP36](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-peripherals.md)

### Pico 2 I²C peripherals, mixed SPI and I²C, and sensor snapshots

The shared Circuit cards offer **Pico 2** for ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal. They load an ARM ELF in LabWired with
the authored wiring and schematic artwork.

| Circuit card | Firmware routes | Wired replay cases |
| --- | ---: | ---: |
| I²C peripherals | 5 | 30 |
| SPI and I²C peripherals | 5 | 15 |
| I²C sensor snapshots | 5 | 30 |

The 5 V I²C bench checks the PCF8574 GPIO output, HD44780 text, DS3231
seconds, MCP4725 voltage, and EEPROM write delay and protection. It also
checks held SCL and SDA, followed by recovery once either line is
released. The mixed bench checks each MAX7219 row, MCP3008 conversions
and disconnected MISO, BH1750 integration time, AS5600 data, and SSD1306
page writes. The snapshot bench checks TCS34725, INA219, MPU6050,
VEML7700, and SGP30 transfers, including wrong ID, not-ready, and both
bad-CRC cases.

All three edited CrispBASIC projects were exported as ZIPs, rebuilt,
and reimported into their saved circuits for replay. Testing covers the
wired simulator.

```sh
examples=overlay/scratch-gui/native-examples
for lang in ack-basic crispbasic logo cowgol pascal; do
  node scripts/verify-crisplib-stm32-i2c-peripherals.mjs "$examples/crisplib-pico2-i2c-peripherals/$lang.elf" pico2
  node scripts/verify-crisplib-spi-sensors-firmware.mjs "$examples/crisplib-pico2-spi-sensors/$lang.elf" pico2
  node scripts/verify-crisplib-sensor-snapshots.mjs pico2 "$examples/crisplib-pico2-sensor-snapshots/$lang.elf"
done
```

[5 V I²C wiring and APIs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c.md) ·
[SPI and I²C wiring and APIs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-spi-sensors.md) ·
[Sensor snapshot APIs and builds](https://github.com/CrispStrobe/CrispLib/blob/main/docs/i2c-sensor-snapshots.md#use-the-examples)

### Individual I²C devices on Pico and Pico 2

The PCF8574, HD44780 16×2, DS3231, MCP4725, and AT24C02 cards each
offer **Pico** and **Pico 2** for ACK EM BASIC, CrispBASIC, CrispLogo,
Cowgol, and ACK Pascal. They load a UF2 for Pico and an ARM ELF for
Pico 2 with the matching schematic and 5 V device-side level shifter.

The 50 firmware routes pass two cold boots, held SCL, held SDA, and a
missing-peripheral case each. The replay checks open-drain pin release,
idle voltages on both sides of the level shifter, and standard-mode I²C
clock timing. It checks PCF8574 LED current and readback, both LCD rows,
the DS3231's coherent time read, the DAC voltage, and EEPROM contents
and write-cycle delay. The HD44780 examples send strings in all five
languages. Existing STC89 device replays use the same electrical
assertions.

Each board and device has an editable CrispBASIC ZIP recipe. The ten
edited programs were rebuilt and the results replayed against the
saved circuits. Testing covers the wired simulators.

```sh
examples=overlay/scratch-gui/native-examples
for device in pcf8574 hd44780 ds3231 mcp4725 at24c02; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-pico-i2c-device.mjs "$device" "$examples/crisplib-pico-$device/$lang.uf2" --pico
    node scripts/verify-crisplib-pico-i2c-device.mjs "$device" "$examples/crisplib-pico2-$device/$lang.elf"
  done
done
```

[Wiring, named device APIs, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-device-cards.md)

### Individual I²C sensors on Pico and Pico 2

The TCS34725, INA219, MPU6050, VEML7700, and SGP30 Circuit cards each offer
**Pico** and **Pico 2** for ACK EM BASIC, CrispBASIC, CrispLogo, Cowgol, and
ACK Pascal. The first four devices share the controller's 3.3 V rail. The
SGP30 runs at 1.8 V behind a bidirectional level shifter.

The 50 firmware routes pass 200 wired replay cases, including two cold boots
and address NACK for each image. TCS34725 adds wrong ID and not-ready cases,
MPU6050 adds a wrong ID, and SGP30 corrupts the two CRC bytes separately.
The replay checks the data bytes, I²C timing, open-drain pin release, and idle
sensor-side voltage. The ten edited CrispBASIC ZIPs were rebuilt, reimported,
and replayed on the saved circuits. Testing covers the wired simulators.

```sh
examples=overlay/scratch-gui/native-examples
for device in tcs34725 ina219 mpu6050 veml7700 sgp30; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-pico-i2c-sensors.mjs "$device" "$examples/crisplib-pico-$device/$lang.uf2" --pico
    node scripts/verify-crisplib-pico-i2c-sensors.mjs "$device" "$examples/crisplib-pico2-$device/$lang.elf"
  done
done
```

[Wiring, named device APIs, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c-sensor-cards.md)

### Standalone basic GPIO and LED PWM on STC89C52RC

The five shared cards offer STC89 in ACK EM BASIC, CrispBASIC, CrispLogo,
Cowgol, and ACK Pascal. They load Intel HEX onto the 22.1184 MHz STC89 bench.
The active-low button on P1.0 uses an external 10 kΩ pull-up. P1.7 drives a
74HC04 inverter that sinks current through the LED and its 1 kΩ resistor.

The wired simulator ran all 25 images twice from cold boot and once with a
disconnected wire. The button lessons exercise press, release, and simulated
contact bounce. The LED lessons check current as well as the MCU pin. Digital
output leaves the LED lit, and PWM Stop leaves it dark. Both hold checks
continue 30 ms after the program reports success. The builder keeps the
final port state when the CrispLogo and Cowgol programs return.

Timer 0 drives the PWM sequence. The measured period was 82.40–83.46 ms
for the requested 80 ms. The high intervals measured 20.63–20.93 ms at
25% and 61.73–62.51 ms at 75%. These measurements include runtime overhead.
An edited CrispBASIC run rejected invalid settings, held the LED dark at
0%, and lit it for 41.21 ms at 100% before returning low.

Chromium opened all 25 new routes with their schematics and firmware files.
It also opened all five language variants of the separate **Continuous
button and LED** card. Five edited CrispBASIC ZIPs rebuilt with SDCC,
imported onto their matching schematics, and passed wired replay.

```sh
node scripts/verify-crisplib-basic-gpio.mjs stc89 pwm-stop /path/to/firmware.ihx
```

[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-basic-gpio-cards.md)

### Standalone basic GPIO and LED PWM on Z80/CP/M

The five shared cards offer **Z80**. ACK EM BASIC, CrispBASIC, CrispLogo,
Cowgol, and ACK Pascal each load their own COM file on the same wired
CP/M circuit. The button pulls input-buffer bit B3 low and has a 10 kΩ
pull-up to 5 V. Output latch Q0 drives the LED.

The 75 wired runs cover two cold boots and one open-wire check per
lesson and language. The replays check button press and release with
12 ms of simulated contact bounce, LED current during drive, PWM high
time and period, and a low output after the final pulse. The measured
high times were within 0.462 ms of their requested values. Periods were
within 0.772 ms of 80 ms. A separate edited CrispBASIC program checked
invalid pulse arguments, 0% duty, and a 100% duty train that released
the output after 40.41 ms.

```sh
examples=overlay/scratch-gui/native-examples
for device in gpio-input gpio-output gpio pwm pwm-stop; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-basic-gpio.mjs z80 "$device" \
      "$examples/crisplib-z80-$device/$lang.com"
  done
done
```

Chromium checked all 25 chip and language choices. Five edited
CrispBASIC ZIPs were rebuilt, imported, and replayed on their saved
circuits.
[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-basic-gpio-cards.md)

### Standalone basic GPIO and LED PWM on 65C02 with W65C22

The five shared cards offer **6502 Breadboard**. The gallery loads the
seated 65C02/W65C22 schematic and selects the G-Pascal memory map for ACK
EM BASIC and ACK Pascal or the Eater memory map for CrispBASIC, CrispLogo,
and Cowgol.

The 75 wired runs cover two cold boots and one open-wire check per
lesson and language. PB5 (CrispLib pin 13) has a 10 kΩ external pull-up
and a switch to ground. PWM and digital output drive PB3 (CrispLib
pin 11). The replay measures the LED current, the debounced transitions
with 12 ms of simulated contact bounce, and the low output after the
last PWM pulse.

The PWM replay checks the exact number of 1 ms W65C22 Timer 1 ticks in
each high and low delay. CPU work between delays makes the actual
period slightly longer. Across both PWM lessons, the maximum difference
from the requested period was 0.245 ms with the Eater builds and
6.392 ms with the G-Pascal builds.

```sh
examples=overlay/scratch-gui/native-examples
for device in gpio-input gpio-output gpio pwm pwm-stop; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    machine=eater
    case "$lang" in ack-basic|pascal) machine=gpascal ;; esac
    node scripts/verify-crisplib-basic-gpio.mjs "$machine" "$device" \
      "$examples/crisplib-via-$device/$lang.bin"
  done
done
```

Chromium checked all 25 chip and language choices, including the two
memory maps. Five edited CrispBASIC ZIPs were rebuilt, imported, and
replayed on their saved circuits.
[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-basic-gpio-cards.md)

### Standalone basic GPIO and LED PWM on micro:bit V2

The five shared cards offer **micro:bit** in ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal. They load a micro:bit V2 breakout
schematic and the language's nRF52833 Intel HEX image. The continuous
button and LED example has its own card and retains its existing firmware.

The 75 LabWired runs cover two cold boots and one open-wire check per
lesson and language. The button fixture drives P0 active-low and applies
12 ms of simulated contact bounce in the debounced lesson. The LED
fixture measures current during P16 drive. PWM checks the configured
80 ms period, the 20 ms and 60 ms pulses in the duty-cycle lesson, and
three 40 ms pulses followed by a low output in the Stop lesson. The measured
high pulse widths were all within 0.001 ms of their requested values.

```sh
examples=overlay/scratch-gui/native-examples
for device in gpio-input gpio-output gpio pwm pwm-stop; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-basic-gpio.mjs microbit-v2 "$device" \
      "$examples/crisplib-microbit-v2-$device/$lang.hex"
  done
done
```

Chromium checked 25 new picker routes and the five existing micro:bit V2
continuous-button routes. Five edited CrispBASIC ZIPs were rebuilt,
imported, and replayed on their saved circuits.
[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-basic-gpio-cards.md)

### Standalone basic GPIO and LED PWM on Uno R3 and classic Nano

Raw button input, digital LED, debounced button and LED, LED PWM, and
LED PWM Stop each offer **Uno** and **Nano** in ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal. Both boards use the same 16 MHz
ATmega328P firmware. The picker loads the schematic for the selected board.

The 150 wired runs cover two cold boots and one open-wire check per
board and language. The button fixture drives D2 active-low, with 12 ms of
simulated bounce in the debounce lesson. The LED fixture measures current
during D7 drive. PWM checks the 80 ms period, the 25% and 75% pulse widths,
and three 50% pulses followed by a low output in the Stop lesson.

```sh
examples=overlay/scratch-gui/native-examples
for device in gpio-input gpio-output gpio pwm pwm-stop; do
  for lang in ack-basic crispbasic logo cowgol ack-pascal; do
    for board in uno nano; do
      node scripts/verify-crisplib-basic-gpio.mjs "$board" "$device" \
        "$examples/crisplib-avr-$device/$lang.hex"
    done
  done
done
```

Chromium checked all 50 chip-and-language choices. Ten edited CrispBASIC ZIPs
were rebuilt, imported, and replayed on their saved circuits.
[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-basic-gpio-cards.md)

### Standalone basic GPIO and LED PWM on STM32F030 and STM32G030

The raw button input, digital LED, debounced button and LED, LED PWM, and
LED PWM Stop cards offer **STM32F030** and **STM32G030** in ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal. The picker opens a dedicated schematic
with matching native firmware. Raw button input and digital LED also have
editable Code library lessons.

The 150 wired runs cover two cold boots per board and language. The button
replays check the active-low states and the response to an open connection.
The debounce fixture uses 12 ms of simulated contact bounce. The output
replays measure LED current, PWM pulse widths and periods, and a low pin
after PWM completion. Opening the LED wire removes current during the same
GPIO drive.

```sh
examples=overlay/scratch-gui/native-examples
for device in gpio-input gpio-output gpio pwm pwm-stop; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-basic-gpio.mjs stm32f030 "$device" "$examples/crisplib-stm32-$device/$lang.bin"
    node scripts/verify-crisplib-basic-gpio.mjs stm32g030 "$device" "$examples/crisplib-stm32g030-$device/$lang.bin"
  done
done
```

Chromium checked all 50 chip-and-language choices. Ten edited CrispBASIC
ZIPs were rebuilt, imported, and replayed on their saved circuits.
[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-basic-gpio-cards.md)

### Standalone basic GPIO and LED PWM on Pico and Pico 2

The raw button input, digital LED, debounced button and LED, LED PWM, and
LED PWM Stop cards offer **Pico** and **Pico 2** in ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal. The picker opens a dedicated schematic
with matching native firmware. Raw button input and digital LED also have
editable Code library lessons.

The 150 wired runs cover two cold boots per board and language. The button
replays check the active-low states and the response to an open connection.
The debounce fixture uses 12 ms of simulated contact bounce. The output
replays measure LED current, PWM pulse widths and periods, and a low pin
after PWM completion. Opening the LED wire removes current during the same
GPIO drive.

```sh
examples=overlay/scratch-gui/native-examples
for device in gpio-input gpio-output gpio pwm pwm-stop; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-pico-basic-gpio.mjs pico "$device" "$examples/crisplib-pico-$device/$lang.uf2"
    node scripts/verify-crisplib-pico-basic-gpio.mjs pico2 "$device" "$examples/crisplib-pico2-$device/$lang.elf"
  done
done
```

Chromium checked all 50 chip-and-language choices. Ten edited CrispBASIC
ZIPs were rebuilt, imported, and replayed on their saved circuits.
[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-basic-gpio-cards.md)

### Individual GPIO peripherals on Pico and Pico 2

The 74HC595, 74HC165, seven-segment digit, TMP36, and 4×4 keypad cards each
offer **Pico** and **Pico 2** for ACK EM BASIC, CrispBASIC, CrispLogo, Cowgol,
and ACK Pascal. Both boards use the same named library APIs. Each card routes
to a dedicated schematic.

The wired replays check the eight latched LED currents, the 74HC165's parallel
load and serial bit order, and the common-cathode digit's segment currents.
The digit shows A, clears, then restores A so it remains visible. The TMP36
case changes the board temperature between ADC conversions and tries a
grounded MISO pin. The keypad case releases the held key between scans, checks
that each row returns to input mode, and tries a different held key.

```sh
examples=overlay/scratch-gui/native-examples
for board in pico pico2; do
  ext=uf2
  if [ "$board" = pico2 ]; then ext=elf; fi
  for device in 74hc595 74hc165 seven-segment tmp36 keypad; do
    for lang in ack-basic crispbasic logo cowgol pascal; do
      node scripts/verify-crisplib-pico-gpio-devices.mjs "$board" "$device" \
        "$examples/crisplib-$board-$device/$lang.$ext"
    done
  done
done
```

Qualification covers 150 wired runs across 50 firmware images on RP2040js and
LabWired's RP2350 target, 50 chip-and-language picker choices in Chromium, and
ten edited CrispBASIC ZIP projects rebuilt and imported onto their original
circuits. [Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-gpio-device-cards.md)

### Individual SPI and I²C devices on Pico and Pico 2

The MAX7219, MCP3008, BH1750, AS5600, and SSD1306 page-mode Circuit cards
offer both Pico boards in ACK EM BASIC, CrispBASIC, CrispLogo, Cowgol, and
ACK Pascal. Each card opens its own schematic with the selected firmware.
MAX7219 has a 5 V rail and a 74HCT245. MCP3008 and the three I²C devices
use 3.3 V.

The 50 images pass 210 wired simulator runs. All images repeat a cold boot.
The MAX7219 replay checks every row and opens the LOAD wire for a separate
shutdown test. The MCP3008 replay checks mode-0 framing, both conversion
modes, conversion time, and an open MISO connection. Each I²C card checks
actual device transactions, idle voltage and pin release, address NACK,
and either line held low. The SSD1306 replay checks the rendered glyph
and the final display byte. All ten edited CrispBASIC ZIPs rebuild and
replay on their original circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in max7219 mcp3008 bh1750 as5600 ssd1306; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-pico-spi-devices.mjs "$device" "$examples/crisplib-pico-$device/$lang.uf2" --pico
    node scripts/verify-crisplib-pico-spi-devices.mjs "$device" "$examples/crisplib-pico2-$device/$lang.elf"
  done
done
```

[Wiring, named device APIs, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-spi-device-cards.md)

### Individual GPIO peripherals on STC89, Z80, and 65C02

The 74HC595, 74HC165, seven-segment digit, and TMP36 cards offer
**STC89C52RC**, **Z80/CP/M**, and **6502 Breadboard** in ACK EM BASIC,
CrispBASIC, CrispLogo, Cowgol, and ACK Pascal. This adds 55 firmware images
and replays the five existing STC89 TMP36 images. The 65C02 ACK firmware
uses the G-Pascal VIA map. The other three languages use the Eater map.
The 4×4 keypad already has its own card on each target.

The 210 wired runs measure LED and segment currents, read the 74HC165
most-significant bit first, and check a changed H strap. The TMP36 case
changes the temperature between conversions and tries a grounded MISO
input. The digit restores A after demonstrating Clear.

```sh
examples=overlay/scratch-gui/native-examples
for device in 74hc595 74hc165 seven-segment tmp36; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-gpio-peripherals.mjs stc89 "$examples/crisplib-stc89-$device/$lang.ihx" "$device"
    node scripts/verify-crisplib-gpio-peripherals.mjs z80 "$examples/crisplib-z80-$device/$lang.com" "$device"
    profile=eater
    case "$lang" in ack-basic|pascal) profile=gpascal ;; esac
    node scripts/verify-crisplib-gpio-peripherals.mjs "$profile" "$examples/crisplib-via-$device/$lang.bin" "$device"
  done
done
```

Chromium checked all 60 chip and language choices. Twelve edited CrispBASIC
ZIPs were rebuilt, imported, and replayed on their saved circuits.
[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/retro-gpio-device-cards.md)

### Individual GPIO peripherals on STM32 and micro:bit V2

The 74HC595, 74HC165, seven-segment digit, and TMP36 cards offer
**STM32F030**, **STM32G030**, and **micro:bit V2** in ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal. Each board loads a dedicated schematic and
its compiled firmware. The keypad already has a standalone card on all three
boards.

The 165 wired runs cover two cold boots per board and language. The replays
measure LED and segment currents, read the 74HC165 in bit order, and check a
changed H strap. The TMP36 case changes the temperature between conversions
and tests a grounded MISO input. The seven-segment digit restores A after
demonstrating Clear.

```sh
examples=overlay/scratch-gui/native-examples
for device in 74hc595 74hc165 seven-segment tmp36; do
  for lang in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-gpio-devices.mjs stm32f030 "$device" "$examples/crisplib-stm32-$device/$lang.bin"
    node scripts/verify-crisplib-gpio-devices.mjs stm32g030 "$device" "$examples/crisplib-stm32g030-$device/$lang.bin"
    node scripts/verify-crisplib-gpio-devices.mjs microbit-v2 "$device" "$examples/crisplib-microbit-v2-$device/$lang.hex"
  done
done
```

Chromium checked all 60 chip and language choices. Twelve edited CrispBASIC
ZIPs were rebuilt, imported, and replayed on their saved circuits.
[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-microbit-gpio-device-cards.md)

### Individual GPIO peripherals on Uno R3 and classic Nano

The 74HC595, 74HC165, seven-segment digit, TMP36, and 4×4 keypad cards now
offer **Uno** and **Nano** in ACK EM BASIC, CrispBASIC, CrispLogo, Cowgol, and
ACK Pascal. Each of the 25 Intel HEX images runs on both boards with its
matching schematic.

The 150 wired runs cover two cold boots per board and language. The replays
measure LED and segment currents, read the 74HC165 in bit order, change its H
strap, and check a live key release and an incorrect key. The TMP36 sees a
temperature change between conversions and a grounded MISO input. The
seven-segment digit restores A after demonstrating Clear.

```sh
examples=overlay/scratch-gui/native-examples
for device in 74hc595 74hc165 seven-segment tmp36 keypad; do
  for lang in ack-basic crispbasic logo cowgol ack-pascal; do
    for board in uno nano; do
      node scripts/verify-crisplib-gpio-devices.mjs "$board" "$device" \
        "$examples/crisplib-avr-$device/$lang.hex"
    done
  done
done
```

Chromium checked all 50 chip and language choices. Ten edited CrispBASIC ZIPs
were rebuilt, imported, and replayed on their saved circuits.
[Device APIs, wiring and sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-gpio-device-cards.md)

### Individual 5 V I²C devices on Uno R3 and classic Nano

PCF8574, HD44780 16×2, DS3231, MCP4725, and AT24C02 have separate
Circuit cards with Uno and Nano wiring. Each of the 25 ATmega328P HEX
images runs on both boards. The library uses A5 for SCL and A4 for SDA,
with pull-ups to 5 V.

The 50 board and language routes pass 250 wired simulator runs. Each
route repeats a cold boot, holds each bus line low in turn, and removes
the addressed peripheral. The verifier checks the LED current and port
readback, both LCD lines, RTC seconds, DAC voltage, and EEPROM contents
and write delay. All ten edited CrispBASIC projects were rebuilt from
ZIP, reimported, and replayed on their saved circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in pcf8574 hd44780 ds3231 mcp4725 at24c02; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    for board in uno nano; do
      node scripts/verify-crisplib-avr-i2c-device.mjs "$board" "$device" "$examples/crisplib-avr-$device/$language.hex"
    done
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-i2c-device-cards.md)

### Individual I²C sensors on Uno R3 and classic Nano

TCS34725, INA219, MPU6050, VEML7700, and SGP30 each have an Uno and a Nano
schematic. The 25 ATmega328P HEX images run on both boards. The 5 V controller
bus uses A5 for SCL and A4 for SDA. A bidirectional level shifter connects to
a 3.3 V sensor rail, or 1.8 V for SGP30.

The 50 board and language routes pass 300 wired simulator runs. Each route
repeats a cold boot, injects address NACK, and holds each bus line low in turn.
TCS34725 adds wrong ID and not-ready replies, MPU6050 adds a wrong ID, and
SGP30 corrupts each CRC byte in a separate run. The replay checks bus timing,
pin release, sensor voltage, and actual register traffic and returned data.
All ten edited CrispBASIC projects were rebuilt from ZIP, reimported, and
replayed on their saved circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in tcs34725 ina219 mpu6050 veml7700 sgp30; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    for board in uno nano; do
      node scripts/verify-crisplib-avr-i2c-sensors.mjs "$board" "$device" "$examples/crisplib-avr-$device/$language.hex"
    done
  done
done
```

[Sensor APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-i2c-sensor-cards.md)

### Individual SPI and I²C devices on Uno R3 and classic Nano

MAX7219, MCP3008, BH1750, AS5600, and SSD1306 page mode have separate Uno
and Nano schematics. Each of the 25 ATmega328P HEX images runs on both
boards. The SPI circuits use 5 V, including MCP3008 VREF. The I²C circuits
shift the 5 V controller bus to 3.3 V at the peripheral.

The 50 board and language routes pass 210 wired simulator runs. Each
route repeats a cold boot. MAX7219 checks every row and stays in shutdown
when LOAD is open. MCP3008 checks single-ended and differential codes,
conversion time, and an open MISO connection. Each I²C route tests address
NACK, held SCL, and held SDA. The replay verifies the BH1750 reading, the
AS5600 register traffic, and the SSD1306 glyph and final display byte.
All ten edited CrispBASIC projects were rebuilt from ZIP, reimported, and
replayed on their saved circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in max7219 mcp3008 bh1750 as5600 ssd1306; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    for board in uno nano; do
      node scripts/verify-crisplib-avr-spi-devices.mjs "$board" "$device" "$examples/crisplib-avr-$device/$language.hex"
    done
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-spi-device-cards.md)

### Individual 5 V I²C devices on STM32F030 and STM32G030

PCF8574, HD44780 16×2, DS3231, MCP4725, and AT24C02 have dedicated
schematics and firmware for both STM32 profiles. PA0 is SCL and PA1 is SDA.
A bidirectional level shifter connects the 3.3 V controller bus to the 5 V
device rail. The LCD lesson sends strings on both rows through the named
text or console API.

The 50 board and language routes pass 250 wired simulator runs. Each
route repeats a cold boot, holds each bus line low in turn, and removes
the addressed peripheral. The verifier checks the LED current and port
readback, both LCD lines, RTC seconds, DAC voltage, and EEPROM contents
and write delay. All ten edited CrispBASIC projects were rebuilt from ZIP,
reimported, and replayed on their saved circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in pcf8574 hd44780 ds3231 mcp4725 at24c02; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-stm32-i2c-device.mjs stm32f030 "$device" "$examples/crisplib-stm32-$device/$language.bin"
    node scripts/verify-crisplib-stm32-i2c-device.mjs stm32g030 "$device" "$examples/crisplib-stm32g030-$device/$language.bin"
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-device-cards.md)

### Individual I²C sensors on STM32F030 and STM32G030

INA219, MPU6050, VEML7700, SGP30, and BH1750 have dedicated schematics
and firmware for both STM32 profiles. PA0 is SCL and PA1 is SDA. The
I²C bus uses 3.3 V pull-ups. A bidirectional level shifter connects the
SGP30 to its separate 1.8 V rail.

The 50 board and language routes pass 280 wired simulator runs. Each
route repeats a cold boot, injects an address NACK, and holds each bus
line low in turn. MPU6050 adds a wrong-ID reply, and SGP30 corrupts each
CRC byte in a separate run. The replay verifies bus timing, pin release,
and actual register traffic and returned data. All ten edited CrispBASIC
projects were rebuilt from ZIP, reimported, and replayed on their saved
circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in ina219 mpu6050 veml7700 sgp30 bh1750; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-stm32-i2c-sensors.mjs stm32f030 "$device" "$examples/crisplib-stm32-$device/$language.bin"
    node scripts/verify-crisplib-stm32-i2c-sensors.mjs stm32g030 "$device" "$examples/crisplib-stm32g030-$device/$language.bin"
  done
done
```

[Sensor APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-i2c-sensor-cards.md)

### Individual 5 V I²C devices on micro:bit V2

PCF8574, HD44780 16×2, DS3231, MCP4725, and AT24C02 have dedicated
schematics and nRF52833 firmware in all five languages. The V2 breakout
uses P0 for SCL and P1 for SDA. A bidirectional level shifter connects the
3.3 V controller bus to the 5 V device rail.

The 25 images pass 125 wired simulator runs. Each route repeats a cold
boot, holds each bus line low in turn, and injects address NACK while the
bus stays wired. The verifier checks the LED current and port readback,
both LCD rows, RTC seconds, DAC voltage, and EEPROM contents and write
delay. The five edited CrispBASIC projects were rebuilt from ZIP,
reimported, and replayed on their saved circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in pcf8574 hd44780 ds3231 mcp4725 at24c02; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-microbit-i2c-device.mjs "$device" "$examples/crisplib-microbit-v2-$device/$language.hex"
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-i2c-device-cards.md)

### Individual I²C sensors on micro:bit V2

TCS34725, INA219, MPU6050, VEML7700, and SGP30 each have a wired schematic
and nRF52833 firmware in all five languages. The breakout uses P0 for SCL
and P1 for SDA. The SGP30 runs at 1.8 V through a bidirectional level shifter.

The 25 routes pass 150 wired simulator runs. Each route repeats a cold boot,
injects an address NACK, and holds each bus line low in turn. TCS34725 adds
wrong-ID and not-ready cases, MPU6050 adds a wrong-ID case, and SGP30 corrupts
each CRC byte separately. The verifier checks idle voltage, timing, data,
and pin release. All five edited CrispBASIC projects were rebuilt from ZIP,
reimported, and replayed on their saved circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in tcs34725 ina219 mpu6050 veml7700 sgp30; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-microbit-i2c-sensors.mjs "$device" "$examples/crisplib-microbit-v2-$device/$language.hex"
  done
done
```

[Sensor APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-i2c-sensor-cards.md)

### Individual SPI and I²C devices on micro:bit V2

MAX7219, MCP3008, BH1750, AS5600, and SSD1306 page mode each have a
schematic and nRF52833 firmware in all five languages. The two SPI
circuits use P13 for SCK and P15 for MOSI. MAX7219 LOAD uses P12 through
a 5 V 74HCT245. MCP3008 uses P16 for CS and P14 for MISO. The I²C
circuits use P0 for SCL and P1 for SDA with 3.3 V pull-ups.

The 25 routes pass 105 wired simulator runs. Each route repeats a cold
boot. The matrix stays in shutdown with LOAD disconnected. The ADC
returns zero with MISO disconnected and reports the failed value check.
The I²C routes test address NACK, held clock, and held data. The five
edited CrispBASIC projects were rebuilt from ZIP, reimported, and
replayed on their saved circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in max7219 mcp3008 bh1750 as5600 ssd1306; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-microbit-spi-devices.mjs "$device" "$examples/crisplib-microbit-v2-$device/$language.hex"
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-v2-spi-device-cards.md)

### Individual SPI and I²C devices on STM32F030 and STM32G030

MAX7219, MCP3008, AS5600, and SSD1306 page mode join the existing BH1750
card. Each board offers the five cards in all five languages. The SPI
circuits share PA2 for SCK and PA3 for MOSI. MAX7219 LOAD uses PA5 through
a 5 V 74HCT245. MCP3008 uses PA6 for CS and PA4 for MISO. The I²C
circuits use PA0 for SCL and PA1 for SDA with 3.3 V pull-ups.

The 50 routes pass 210 wired simulator runs. Each route repeats a cold
boot. The matrix stays in shutdown with LOAD disconnected. The ADC
returns zero with MISO disconnected and reports the failed value check.
The I²C routes test address NACK, held clock, and held data. The ten
edited CrispBASIC projects were rebuilt from ZIP, imported, and replayed
on their saved circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in max7219 mcp3008 bh1750 as5600 ssd1306; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-stm32-spi-devices.mjs stm32f030 "$device" "$examples/crisplib-stm32-$device/$language.bin"
    node scripts/verify-crisplib-stm32-spi-devices.mjs stm32g030 "$device" "$examples/crisplib-stm32g030-$device/$language.bin"
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-spi-device-cards.md)

### Individual 5 V I²C devices on Z80 / CP/M

PCF8574, HD44780 16×2, DS3231, MCP4725, and AT24C02 have dedicated
schematics and CP/M firmware in all five languages. The wired Z80
fixtures use the latch at port `$40`, the buffer at port `$41`, and
CrispLib pins 14 for SCL and 15 for SDA. Both lines have 5 V pull-ups.

The 25 routes pass 125 wired simulator runs. Each route repeats a
cold boot, injects an address NACK, and holds each bus line low in turn.
The replay checks that the latch releases both lines. It also checks
the expander readback and LED, both LCD rows, RTC seconds, DAC voltage,
and EEPROM contents after the write-cycle delay. The five edited
CrispBASIC projects were rebuilt from ZIP, imported, and replayed.

```sh
examples=overlay/scratch-gui/native-examples
for device in pcf8574 hd44780 ds3231 mcp4725 at24c02; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-z80-i2c-device.mjs "$device" "$examples/crisplib-z80-$device/$language.com"
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-device-cards.md)

### Individual I²C sensors on Z80 / CP/M

TCS34725, INA219, MPU6050, VEML7700, and SGP30 each have a dedicated
schematic and CP/M firmware in all five languages. The wired fixtures
use the latch at port `$40`, the buffer at port `$41`, and CrispLib
pins 14 for SCL and 15 for SDA. The controller bus uses 3.3 V pull-ups.
The SGP30 uses a separate 1.8 V rail through a bidirectional shifter.

The 25 routes pass 150 wired simulator runs. Each route repeats a
cold boot, injects an address NACK, and holds each bus line low in turn.
TCS34725 also tests the wrong chip ID and not-ready status, MPU6050
checks the wrong chip ID, and SGP30 independently corrupts each CRC.
The replay verifies the timing and returned bytes and checks that the
latch releases both lines. All five edited CrispBASIC projects were
rebuilt from ZIP, imported, and replayed.

```sh
examples=overlay/scratch-gui/native-examples
for device in tcs34725 ina219 mpu6050 veml7700 sgp30; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-z80-i2c-sensors.mjs "$device" "$examples/crisplib-z80-$device/$language.com"
  done
done
```

[Sensor APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-i2c-sensor-cards.md)

### Individual SPI and I²C devices on Z80 / CP/M

MAX7219, MCP3008, BH1750, AS5600, and SSD1306 page mode each have a
dedicated schematic and CP/M firmware in all five languages. The
Z80 fixture uses the latch at port `$40` and the buffer at port `$41`.
Both SPI devices run on 5 V. The I²C devices use 3.3 V pull-ups.

The 25 routes pass 105 wired simulator runs. Each route repeats a
cold boot. The matrix stays in shutdown with LOAD disconnected. The
ADC fails its value check when MISO is disconnected. The I²C routes
test an address NACK, held clock, and held data. The five edited
CrispBASIC projects were rebuilt from ZIP, imported, and replayed.

```sh
examples=overlay/scratch-gui/native-examples
for device in max7219 mcp3008 bh1750 as5600 ssd1306; do
  for language in ack-basic crispbasic logo cowgol pascal; do
    node scripts/verify-crisplib-z80-spi-devices.mjs "$device" "$examples/crisplib-z80-$device/$language.com"
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/z80-spi-device-cards.md)

### Individual 5 V I²C devices on 65C02 / W65C22

PCF8574, HD44780 16×2, DS3231, MCP4725, and AT24C02 have dedicated
schematics and 32 KiB ROMs in all five languages. The 6502 Breadboard
chooser uses the Eater VIA at `$6000` for CrispBASIC, CrispLogo, and
Cowgol. ACK EM BASIC and ACK Pascal use the G-Pascal VIA at `$7FF0`.
Both profiles use PB6 for SCL and PB7 for SDA.

The 25 routes pass 125 wired simulator runs. Each route repeats a
cold boot, injects an address NACK, and holds each line low in turn.
The replay checks expander readback and LED current, both LCD rows,
RTC seconds, DAC voltage, EEPROM write delay, and pin release. All
five edited CrispBASIC projects were rebuilt from ZIP, imported, and
replayed on their saved circuits.

```sh
examples=overlay/scratch-gui/native-examples
for device in pcf8574 hd44780 ds3231 mcp4725 at24c02; do
  for language in crispbasic logo cowgol; do
    node scripts/verify-crisplib-via-i2c-device.mjs eater "$device" "$examples/crisplib-via-$device/$language.bin"
  done
  for language in ack-basic pascal; do
    node scripts/verify-crisplib-via-i2c-device.mjs gpascal "$device" "$examples/crisplib-via-$device/$language.bin"
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-device-cards.md)

### Individual I²C sensors on 65C02 / W65C22

TCS34725, INA219, MPU6050, VEML7700, and SGP30 each have a dedicated
schematic and a 32 KiB ROM in all five languages. The 6502 Breadboard
chooser uses Eater for CrispBASIC, CrispLogo, and Cowgol, and G-Pascal
for ACK EM BASIC and ACK Pascal. A bidirectional shifter connects the
5 V VIA bus to a 3.3 V sensor rail, or to 1.8 V for the SGP30.

The 25 routes pass 150 wired simulator runs. Each route repeats a cold
boot, injects an address NACK, and holds each line low in turn. TCS34725
adds wrong-ID and not-ready checks, MPU6050 adds a wrong-ID check, and
SGP30 checks each CRC byte independently. The five edited CrispBASIC
projects were rebuilt from ZIP, imported, and replayed.

```sh
examples=overlay/scratch-gui/native-examples
for device in tcs34725 ina219 mpu6050 veml7700 sgp30; do
  for language in crispbasic logo cowgol; do
    node scripts/verify-crisplib-via-i2c-sensors.mjs eater "$device" "$examples/crisplib-via-$device/$language.bin"
  done
  for language in ack-basic pascal; do
    node scripts/verify-crisplib-via-i2c-sensors.mjs gpascal "$device" "$examples/crisplib-via-$device/$language.bin"
  done
done
```

[Sensor APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-sensor-cards.md)

### Individual SPI and I²C devices on 65C02 / W65C22

MAX7219, MCP3008, BH1750, AS5600, and SSD1306 page mode each have a
dedicated schematic and a 32 KiB ROM in all five languages. The 6502
Breadboard chooser uses Eater for CrispBASIC, CrispLogo, and Cowgol, and
G-Pascal for ACK EM BASIC and ACK Pascal. The MAX7219 uses 5 V through a
74HCT245. The MCP3008 and the I²C devices use the 3.3 V VIA domain.

The 25 routes pass 105 wired simulator runs. Each route repeats a cold
boot. The matrix stays in shutdown with LOAD disconnected. The ADC
fails its value check with MISO disconnected. The I²C routes test an
address NACK and each held line. All five edited CrispBASIC projects
were rebuilt from ZIP, imported, and replayed.

```sh
examples=overlay/scratch-gui/native-examples
for device in max7219 mcp3008 bh1750 as5600 ssd1306; do
  for language in crispbasic logo cowgol; do
    node scripts/verify-crisplib-via-spi-devices.mjs eater "$device" "$examples/crisplib-via-$device/$language.bin"
  done
  for language in ack-basic pascal; do
    node scripts/verify-crisplib-via-spi-devices.mjs gpascal "$device" "$examples/crisplib-via-$device/$language.bin"
  done
done
```

[Device APIs, wiring, and firmware sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-spi-device-cards.md)

### Combined shift registers, display, and TMP36 on STC89C52RC

**Shift registers, display, and analog input** now offers all ten board
choices in the Circuit picker. The STC89 fixture fits the 74HC595,
74HC165, seven-segment display and MCP3008/TMP36 on eight Port 1 pins.
A shared clock serves the two registers and the ADC. The 595 output
latch holds the display during ADC reads. The keypad remains a
separate STC89 example.

The five new images ran 25 wired simulator cases: two cold boots with
a live TMP36 change, a steady-input gallery run, a wrong shift-input
strap, and grounded ADC DOUT for each language. Chromium opened all
five STC89 language choices from the shared Circuit card. An edited
CrispBASIC ZIP rebuilt through SDCC, imported into the same circuit,
and replayed with the revised serial output and the expected ADC codes.
[Wiring and source](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-gpio-peripherals.md#combined-digital-and-analog-workbench) ·
[Firmware hashes and results](https://github.com/CrispStrobe/CrispLib/blob/main/reports/stc89-combined-gpio-qualification.md)

### Shift registers and seven-segment digit across ten board choices

The shared Circuit card pairs the 74HC595 and 74HC165 on a single clock.
Uno and Nano share native images and retain separate schematics. On
65C02, ACK BASIC and ACK Pascal use the G-Pascal preset. CrispBASIC,
CrispLogo and Cowgol use Eater.

Each of the 50 chip-and-language combinations was replayed on the wired
simulator with the authored circuit and with one wrong input strap.
The simulator matched the latched pattern to the measured LED current,
verified the 165 bit order, and checked that a wrong strap stopped the
program before the digit changed. Chromium opened all 50 routes from
the shared card. Nine edited CrispBASIC ZIPs rebuilt and replayed after
firmware import.
[Wiring and source](https://github.com/CrispStrobe/CrispLib/blob/main/docs/shift-registers-workbench.md) ·
[Firmware hashes and results](https://github.com/CrispStrobe/CrispLib/blob/main/reports/shift-registers-workbench-qualification.md)

### GPIO and motor timing on Uno, Nano and 65C02

The common Circuit lesson now has seven native board choices. Uno and
Nano share five ATmega328P images and use separate schematics. On
65C02, ACK BASIC and ACK Pascal use the G-Pascal VIA preset. CrispBASIC,
CrispLogo and Cowgol use Eater.

Each of the 15 new routes passed two cold boots, a held-button run
and timer stalls during the LED pulse and forward motion. The replays
measured LED current and pulse duration, both motor directions, brake,
coast, and enable before direction changes. All 15 new picker paths
opened the intended firmware and schematic in Chromium. Three
edited CrispBASIC ZIPs rebuilt and replayed after firmware import.
[Wiring and programs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/gpio-motor-workbench.md) ·
[Firmware hashes and results](https://github.com/CrispStrobe/CrispLib/blob/main/reports/gpio-motor-workbench-qualification.md)

### GPIO and motor timing across ten board choices

Micro:bit V2, STC89C52RC and Z80/CP/M now run the combined Circuit
lesson in all five languages. Each new route passed a normal replay
and a held-button replay. The checks covered LED current and pulse
width, both motor directions, brake, coast, idle enable, and enable
during direction changes. An edited CrispBASIC project rebuilt and
replayed on each of the three boards.

The STC89 fixture inverts P1.6 so the high reset state holds the
bridge disabled. The compact program uses three 25% duty pulses.
The Cowgol image occupies 8,161 bytes of flash. The Z80 port shares
the output latch while preserving each device's bits. All 50 choices
opened the intended circuit and image in Chromium.
[Wiring and language sources](https://github.com/CrispStrobe/CrispLib/blob/main/docs/gpio-motor-workbench.md) ·
[Firmware hashes and simulator results](https://github.com/CrispStrobe/CrispLib/blob/main/reports/gpio-motor-ten-boards-qualification.md)

## Combined I²C and SPI workbenches on 65C02

In **Circuit → Examples**, open **CrispLib I²C peripherals**, **CrispLib
I²C sensor snapshots**, or **CrispLib SPI and I²C peripherals**. Each
offers **6502 Breadboard** in all five CrispLib languages. The two
combined I²C cards have their own schematic previews and firmware.
The mixed card loads the ACK/G-Pascal preset for its two ACK ROMs.

The export SDK files match CrispLib `51319e0b2d1e888742bc4bee35119a29e4c649bb`.

The replay uses the gallery schematics. It checks I²C bus recovery and
clock stretching on the peripheral bench, the 5 V, 3.3 V, and 1.8 V
levels and sensor faults on the snapshot bench, and disconnected
MISO on the mixed bench. The pinned Chromium picker selected the
expected circuit, ROM, and preset for all 15 choices. The three
edited CrispBASIC projects rebuilt from their exported ZIPs, imported,
and ran on their original circuits.

[Wiring, language sources, and commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/w65c22-i2c-workbenches.md) ·
[Simulator results and ROM hashes](https://github.com/CrispStrobe/CrispLib/blob/main/reports/w65c22-i2c-workbench-qualification.md)

## Combined I²C and SPI workbenches on RP2040 Pico

The shared **CrispLib I²C peripherals**, **CrispLib SPI and I²C
peripherals**, and **CrispLib I²C sensor snapshots** cards offer **Pico**
in all five languages. The Pico pick loads an RP2040 UF2 and its wired
schematic in rp2040js. The same cards offer **Pico 2** with an ARM ELF
in LabWired.

The 5 V I²C schematic connects the devices to GP5 and GP4 through a
bidirectional level shifter. The mixed SPI/I²C schematic uses a separate
5 V branch and a 74HCT245 for the MAX7219. The shared snapshot source uses
named functions on both boards. A level shifter supplies the bare SGP30
with 1.8 V I²C signals, while the other sensors share the 3.3 V bus.

The export SDK files match CrispLib `118f07308bc12a5acb484e8f804c2acb729b29c0`.

Chromium checked the selected schematic and firmware for all 30
Pico and Pico 2 board-and-language choices. The report lists the wired
cases and edited firmware export results.

[5 V I²C guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-i2c.md) ·
[SPI and I²C guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-spi-sensors.md) ·
[Sensor snapshot guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/i2c-sensor-snapshots.md#use-the-examples) ·
[Simulator qualification and image hashes](https://github.com/CrispStrobe/CrispLib/blob/main/reports/pico-i2c-workbench-qualification.md)

## Combined I²C and SPI workbenches on STC89C52RC

The three shared workbench cards in **Circuit → Examples** now offer
ten different board choices in all five CrispLib languages. Choose
**STC89C52RC** to open its wired schematic and load the selected
language's Intel HEX image. All 15 images fit in the board's 8 KiB flash.

The export SDK files match CrispLib `1ab0d90e92e66ab8b9f944ea9d77b5e6d6bd4550`.

The wired replays check the 5 V peripheral bench, the 3.3 V and 1.8 V
sensor branches, and the mixed SPI and I²C bench. The 100 scenarios
cover cold boots, lines held low and released, missing devices,
invalid sensor data, and disconnected MISO. The Chromium picker
selected all 15 STC89 routes, and the three edited CrispBASIC ZIPs
rebuilt, imported, and ran on their original circuits.

[Wiring, language sources, and device APIs](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-i2c-workbenches.md) ·
[Simulator qualification and image hashes](https://github.com/CrispStrobe/CrispLib/blob/main/reports/stc89-i2c-workbench-qualification.md)

## I²C fault recovery and hosted Stop

In **Circuit → Examples → CrispLib I²C bus recovery**, choose a board
and a language. The card provides ten board-specific schematics and
reuses the corresponding native PCF8574 firmware. Each schematic has
separate **Hold SCL** and **Hold SDA** switches on the expander side.
Stop the simulator, change the switch, and start again to test a clean
boot with the fault applied or removed.

The 50 native firmware selections ran 200 wired scenarios. A closed
switch held only its intended line low. After release and restart, the
trace verified the PCF8574 write, readback, idle voltages, and LED
current. Chromium exercised all 50 picker choices and both interactive
switches on each of the ten schematics.

The editable Code lesson uses the named PCF8574 binding in all five
languages. Its Uno and Pico replays verified reported errors with
either switch closed, transfer success after release, and cleanup at
completion. The separate missing-pull-up example remains available.

The hosted Stop replays observed activity on the relevant output or
bus line before cancelling. The eight peripheral lessons passed on
Uno and Pico in all five languages. The five Uno PWM checks passed
as well. The instruction-limit check verified that ACK EM BASIC
stops at the instruction budget and releases the circuit.

[Instructions, PCF8574 APIs, and CLI replay](https://github.com/CrispStrobe/CrispLib/blob/main/docs/i2c-bus-recovery.md)

## Native peripheral Stop on Uno and Nano

The eight **Stop** cards for PCF8574, DS3231, MCP3008, BH1750, AS5600,
SSD1306, BMP280, and servo now offer native AVR firmware for Uno and
classic Nano in all five CrispLib languages. They use the device
schematics and their existing artwork. The firmware repeats the device
exercise until the user clicks Stop or the program reports an error.

The wired replay loads each gallery image in the debugger, observes
repeat activity, and stops between CPU slices while SCL, the ADC chip
select, or the servo signal is driven. All 80 board and language
choices released the AVR outputs, stopped the firmware clock, and
completed a device operation after restart. The ADC returned the
expected divider code and the servo produced both pulse widths.
The SSD1306 framebuffer kept its last byte until restart.

The fresh start matters when Stop interrupts a slave's ACK or read
cycle. Wired AVR Stop releases the processor pads. The next Start on
these cards recreates the AVR I/O state and the simulated devices so
an interrupted transfer cannot prevent the first new START.

Chromium checked 80 native selections and also checked the five
hosted Pico language choices on each of the eight shared cards.
[Device APIs, build commands, and replay](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-peripheral-stop.md)

## Native peripheral Stop on Pico and Pico 2

The Circuits Editor's eight **Stop** cards for PCF8574, DS3231,
MCP3008, BH1750, AS5600, SSD1306, BMP280, and servo offer **Pico**
and **Pico 2** alongside Uno and classic Nano. The Pico image is an
RP2040 UF2 booted by rp2040js. The Pico 2 image is an RP2350 ELF
booted by LabWired. Each choice uses the authored circuit and artwork
for that board. Each device offers ACK EM BASIC, CrispBASIC, CrispLogo,
Cowgol, and ACK Pascal.

The wired replay loads the catalog image through Brickwright's debugger
and watches repeated device activity. It stops while an I²C clock, SPI
chip select, or servo output is driven. It checks all MCU pin modes,
the stopped clock, and a complete device operation on restart. The ADC
reads 512 from the fixture's midpoint divider, the servo produces both
1 ms and 2 ms pulses, and the OLED retains its last framebuffer byte
until the fresh run. The Circuits Editor additionally powers off the
bench at Stop. All 80 native runs passed in simulation.

The Chromium picker replay checked the circuit path and firmware image
for all 80 Pico and Pico 2 choices. It also checked the 40 hosted
micro:bit V2 choices across the same cards. The hosted routes open
editable source.

The firmware was built from CrispLib
[201cd61](https://github.com/CrispStrobe/CrispLib/commit/201cd61b44d8674562d18b6f6529be0e11d133fa)
using Pico SDK 2.2. The replay used Brickwright's bw-board
[fd54331](https://github.com/CrispStrobe/bw-board/commit/fd543317a6c01640d1dc220d23354b5a106680ab)
and bw-circuit-ui
[dc30669](https://github.com/CrispStrobe/bw-circuit-ui/commit/dc30669e7a91769c2ebe0df4dceebc3088332bd5)
pins. For the wiring, APIs, and build commands, see the
[CrispLib Stop guide](https://github.com/CrispStrobe/CrispLib/blob/main/docs/pico-peripheral-stop.md).

```sh
node scripts/verify-crisplib-native-stop.mjs pico servo crispbasic
node scripts/verify-crisplib-native-stop.mjs pico2 pcf8574 ack-pascal
```

## Native peripheral Stop on STM32F030 and STM32G030

The eight **Stop** cards for PCF8574, DS3231, MCP3008, BH1750, AS5600,
SSD1306, BMP280, and servo also offer STM32F030 and STM32G030. Each card
loads the existing device schematic and a continuous flash image for
ACK EM BASIC, CrispBASIC, CrispLogo, Cowgol, or ACK Pascal. Brickwright
boots the images in its light STM32F0 and STM32G0 simulators.

All 80 wired runs passed. Each replay observed repeated activity, stopped
during an actively driven I²C clock, SPI chip select, or servo pulse,
verified that the MCU pins were released and the clock froze, and saw the
operation run again after restart. The ADC read the midpoint code 512.
The servo produced 1 ms and 2 ms pulses. The SSD1306 retained its last
framebuffer byte until restart.

Chromium selected the matching circuit and flash image for all 80 STM32
choices. It also checked the 40 hosted micro:bit V2 choices across the
same cards. The firmware comes from CrispLib
[49ea3c5](https://github.com/CrispStrobe/CrispLib/commit/49ea3c52d48cf5af7fda3a6ed63cc600a023abb6).
The replays use bw-board
[fd54331](https://github.com/CrispStrobe/bw-board/commit/fd543317a6c01640d1dc220d23354b5a106680ab)
and bw-circuit-ui
[dc30669](https://github.com/CrispStrobe/bw-circuit-ui/commit/dc30669e7a91769c2ebe0df4dceebc3088332bd5).
[Wiring, device APIs, and build commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stm32-peripheral-stop.md)

```sh
node scripts/verify-crisplib-native-stop.mjs stm32f030 pcf8574 crispbasic
node scripts/verify-crisplib-native-stop.mjs stm32g030 servo ack-pascal
```

## Native peripheral Stop on micro:bit V2

The eight **Stop** cards for PCF8574, DS3231, MCP3008, BH1750, AS5600,
SSD1306, BMP280, and servo offer micro:bit V2 in ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal. They load the existing breakout
schematics and continuous HEX images on the LabWired nRF52833 model.

All 40 wired runs passed. Each replay stopped during an actively driven
I²C clock, SPI chip select, or servo pulse. It verified that the MCU pins
were released, the clock froze, and the same operation completed after
restart. The ADC returned 512 at the divider midpoint, the OLED retained
its last framebuffer byte until restart, and the servo repeated both its
1 ms and 2 ms pulse trains.

Chromium selected the matching breakout and image for all 40 micro:bit V2
choices. It also checked the 40 hosted Arduino Mega choices, which open the
editable device lessons. The firmware comes from CrispLib
[6ac3bc4](https://github.com/CrispStrobe/CrispLib/commit/6ac3bc4f23bf4618435bd4b20a70b13fcbd9f15a).
Brickwright’s pinned CrispBASIC emitted byte-identical C for all eight
images when compared with the firmware build’s compiler.
The replays use bw-board
[fd54331](https://github.com/CrispStrobe/bw-board/commit/fd543317a6c01640d1dc220d23354b5a106680ab)
and bw-circuit-ui
[dc30669](https://github.com/CrispStrobe/bw-circuit-ui/commit/dc30669e7a91769c2ebe0df4dceebc3088332bd5).
[Wiring, device APIs, and build commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/microbit-peripheral-stop.md)

```sh
node scripts/verify-crisplib-native-stop.mjs microbit pcf8574 crispbasic
node scripts/verify-crisplib-native-stop.mjs microbit servo ack-pascal
```

## Native peripheral Stop on STC89C52RC

The eight **Stop** cards for PCF8574, DS3231, MCP3008, BH1750, AS5600,
SSD1306, BMP280, and servo offer STC89C52RC in ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal. They use the existing device schematics
and continuous Intel HEX images. The emulator runs at 22.1184 MHz.

All 40 wired runs passed. Each replay observed repeated activity, stopped
during an actively driven I²C clock, SPI chip select, or servo pulse, and
verified that the MCU pins were released and the simulation clock froze.
A fresh Start completed the device operation. The ADC returned 512 at the
fixture’s divider midpoint, the OLED retained its last framebuffer byte
until restart, and the servo repeated both its 1 ms and 2 ms pulse trains.
The largest image, Cowgol BMP280, occupied 8,125 of the 8,192 flash bytes.

Chromium selected the matching circuit and firmware image for all 40
STC89C52RC choices. It also checked the 40 hosted Arduino Mega choices
across the same cards. The firmware comes from CrispLib
[e52aaad](https://github.com/CrispStrobe/CrispLib/commit/e52aaada3a0f4012b7790b8a40d658bbd495328d).
The replays use bw-board
[fd54331](https://github.com/CrispStrobe/bw-board/commit/fd543317a6c01640d1dc220d23354b5a106680ab)
and bw-circuit-ui
[dc30669](https://github.com/CrispStrobe/bw-circuit-ui/commit/dc30669e7a91769c2ebe0df4dceebc3088332bd5).
[Wiring, device APIs, and build commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/stc89-peripheral-stop.md)

```sh
node scripts/verify-crisplib-native-stop.mjs stc89c52rc pcf8574 crispbasic
node scripts/verify-crisplib-native-stop.mjs stc89c52rc servo ack-pascal
```

## Native peripheral Stop on 65C02 and Z80/CP/M

The eight **Stop** cards for PCF8574, DS3231, MCP3008, BH1750, AS5600,
SSD1306, BMP280, and servo now cover all ten native board profiles
in five languages. The two final profiles use the existing 65C02/VIA
and Z80 latch schematics and their artwork. The 65C02 cards boot
the G-Pascal map for ACK EM BASIC and ACK Pascal and the Eater map
for CrispBASIC, CrispLogo, and Cowgol. The Z80 cards boot the matching
CP/M COM program with the extracted latch and input buffer.

All 80 wired runs passed. Each stopped while an I²C clock, SPI chip
select, or servo output was active. The replay checked that the VIA
or latch outputs were released, the clock froze, and a fresh Start
completed another device operation. It also checked the ADC midpoint,
the two servo pulse widths and repeated train, and OLED framebuffer
retention until restart. The 65C02 ACK BMP280 replay allows a longer
interval between bus transfers for fixed-point compensation.

Chromium verified all 80 native choices, including the 65C02 ROM map,
and the 40 hosted Arduino Mega choices. The firmware comes from CrispLib
[d304022](https://github.com/CrispStrobe/CrispLib/commit/d3040223edfa8c096414e549bdb9fdd0a68db01c).
The replays use bw-board
[fd54331](https://github.com/CrispStrobe/bw-board/commit/fd543317a6c01640d1dc220d23354b5a106680ab)
and bw-circuit-ui
[dc30669](https://github.com/CrispStrobe/bw-circuit-ui/commit/dc30669e7a91769c2ebe0df4dceebc3088332bd5).
[Wiring, device APIs, and build commands](https://github.com/CrispStrobe/CrispLib/blob/main/docs/retro-peripheral-stop.md)

```sh
node scripts/verify-crisplib-native-stop.mjs eater6502 pcf8574 ack-basic
node scripts/verify-crisplib-native-stop.mjs z80 servo ack-pascal
```

## Native gallery package inventory

The Circuit package carries a separate
[`native-gallery.json`](../overlay/scratch-gui/static/ack-circuit/native-gallery.json)
inventory. Its image and circuit keys resolve under `examples/` in an
installed build. Each image record contains its language, byte count,
SHA-256, and the gallery routes that use it. A route names its board and schematic and
includes the firmware chip, machine preset, and restart flag where the
catalog supplies them. The package manifest supplies the installed SDK,
compiler, and simulator revisions.

This inventory covers 2,070 firmware images, 382 schematic files, and
2,350 board-and-example routes, including all 400 native Stop choices.
A rebuilt image's `build` points into `builds` for its CrispLib and
compiler revisions and recipe. The package check compares the artifact
hashes with the [native build records](../scripts/data/crisplib-native-builds.json).
Images without a record still carry their artifact hash and gallery routes.

Run `node scripts/package-crisplib-circuit.mjs --check` to verify the
record against the catalog and payload bytes. After an intentional
catalog or payload update, run the same command with `--record`, then
commit both manifests. The catalog test exercises shared firmware on
two board choices, separate circuit checksums, and a same-size firmware
change.

## micro:bit V2 mixed-bus package replay

The 16 December Chromium replay used local Brickwright build `0a58d98`
and LabWired `2edfa4d6`. The schematic and all five HEX images matched
the qualification branch byte for byte. ACK EM BASIC, CrispBASIC,
CrispLogo, Cowgol, and ACK Pascal each reported `BUS OK` and produced
the expected MAX7219 matrix pattern and SSD1306 framebuffer bytes.
The ACK EM BASIC cold-start replay against the pinned board runtime
also recorded 24 matrix SPI frames, seven ADC conversions, and 60 I²C
frames.

Both public deployments reported build `6e8f065` from 15 November.
Hosted replay of the current package remains pending.
[Vercel build metadata](https://brickwright.vercel.app/brickwright-build.json)
[GitHub Pages build metadata](https://crispstrobe.github.io/brickwright/brickwright-build.json)

## Native compiler rebuilds for Stop and motor examples

The rebuilt gallery batch uses CrispLib `69265e3`, ACK `9d377c8`,
and CrispLogo `2a9b9cc`. The builds used AVR GCC 7.3.0 for the
BMP280 compensation helper and SDCC 4.2.0 for the STC89 images.
[ACK source](https://github.com/CrispStrobe/ack/tree/9d377c85326fb50e0194d81d3a62c42b79a94cb2/plat/atmega328p) ·
[CrispLogo source](https://github.com/CrispStrobe/CrispLogo/tree/2a9b9ccd0935401f4ec0e994d11b7b19f9901b03)

| Boards and languages | Qualified examples | Images | Wired replays |
| --- | --- | ---: | ---: |
| Uno R3 and classic Nano, ACK EM BASIC and ACK Pascal | Eight Stop cards and L293D motor control | 18 | 36 |
| STC89C52RC, CrispLogo | Eight Stop cards and the combined GPIO and motor workbench | 9 | 9 |

The eight Stop devices are PCF8574, DS3231, MCP3008, BH1750, AS5600,
SSD1306, BMP280, and servo. Each replay stopped during device activity,
checked output release and the paused clock, then started the same
schematic again. The Uno and Nano motor replays checked two cold
boots, forward and reverse motion, braking, and enable release within
8.49 ms of a Timer 1 fault. The STC89 motor workbench checked LED
current, motor direction, and the held-button case. The runs used
bw-board `fd54331`, bw-circuit-ui `dc30669`, and the repository's
8051 WASM or the installed avr8js pin `feea84c`.

Seventeen of the 27 firmware images reproduced the shipped bytes.
Eight ACK Pascal Stop images and both ACK L293D images changed and
were replaced after wired verification. The build references apply
to the named gallery images and their fixture runtimes.

With the native compilers built, set `ACK_AVR_SOURCE` to the ACK
checkout, `ACK_AVR_OBJ` to its EM22 and AVR build directory, and
`LOGOC` to the CrispLogo host compiler. From CrispLib, build the
Stop image for the device you want to test.

```sh
tools/build-atmega328p-ack-circuit.sh ssd1306-stop /tmp/avr-ssd1306
LOGOC="$LOGOC" tools/build-stc89-circuit.sh /tmp/stc89-ssd1306 ssd1306-stop
```

From Brickwright, pass the candidate firmware to replay it against
the gallery schematic before replacing any shipped images.

```sh
node scripts/verify-crisplib-native-stop.mjs nano ssd1306 ack-pascal /tmp/avr-ssd1306/ack-pascal.hex
node scripts/verify-crisplib-native-stop.mjs stc89c52rc ssd1306 logo /tmp/stc89-ssd1306/logo/ssd1306.ihx
```

## Standalone GPIO, display, and sensor rebuilds

The second native build batch uses CrispLib `1886325`, ACK `9d377c8`,
and CrispLogo `2a9b9cc`. The [build records](../scripts/data/crisplib-native-builds.json)
add 40 images and their SHA-256 values. Twenty-five images reproduced
the existing bytes. Fifteen changed and were replaced after replay.

Both ACK EM BASIC and ACK Pascal passed each of the 13 cards on Uno R3
and classic Nano. The same 13 cards and the standalone L293D card passed
with CrispLogo on STC89C52RC.

| Cards | Wired checks |
| --- | --- |
| GPIO input, GPIO output, GPIO, button and LED, LED PWM, PWM Stop | Button transitions, LED current, PWM pulse widths, and disconnected-wire cases |
| HD44780, LCD20, SSD1306 text, SH1106 text | Display text or framebuffer bytes and bus fault cases |
| TCS34725, INA219, VEML7700 | Sensor values, bus traffic, and device-specific error paths |
| STC89 L293D | Forward and reverse shaft motion, brake timing, and a final coast state |

The 66 wired board-and-language replays ran with bw-board `fd54331`
and bw-circuit-ui `dc30669`. The STC89 runs used the installed emu8052
WASM, SHA-256 `a8bb1ae23866bdf6dc0d8b1edd922a11823f59bddb045ec577712881cd60ff95`.

The new STC89 headless command also passed the standalone button and
LED and L293D gallery schematics in the four other languages, bringing
the two standalone cards to five consumers each. It uses two cold boots,
injects a short contact bounce before a sustained press, and checks
the LED current and motor phases on the loaded gallery schematic.
The rebuilt CrispLogo images use 5,240 and 5,309 bytes of flash and
two bytes of auxiliary RAM each. SDCC places the internal stack at
`0x21`, with 223 bytes available according to its link report.

```sh
node scripts/verify-crisplib-stc89-standalone-gpio.mjs button-led overlay/scratch-gui/native-examples/crisplib-stc89-button-led/logo.ihx
node scripts/verify-crisplib-stc89-standalone-gpio.mjs l293d overlay/scratch-gui/native-examples/crisplib-stc89-l293d/logo.ihx
node scripts/verify-crisplib-display-sensor-servo.mjs nano sh1106-text overlay/scratch-gui/native-examples/crisplib-avr-sh1106-text/ack-pascal.hex
```

## Remaining AVR and STC89 native device firmware

This batch rebuilt the remaining native ACK Uno/Nano and CrispLogo
STC89 gallery images using CrispLib `771f728`, ACK `9d377c8`, and
CrispLogo `2a9b9cc`. The supporting tools were AVR GCC
7.3.0 for the BMP280 compensation code and SDCC 4.2.0 for STC89.
Thirty-five images reproduced the existing bytes. Thirty-six changed
and were replaced after replay. [Build records](../scripts/data/crisplib-native-builds.json)

| Target and consumers | Added image records | Replayed gallery routes |
| --- | ---: | ---: |
| Uno R3 and classic Nano, ACK EM BASIC and ACK Pascal | 48 | 100 |
| STC89C52RC, CrispLogo | 23 | 24 |

The shared cards cover both shift register directions, the seven-segment
digit, keypad, TMP36, GPIO peripherals, MAX7219, MCP3008, BH1750, AS5600,
SSD1306, PCF8574, AT24C02, DS3231, MCP4725, MPU6050, SGP30, BMP280, and
servo. The combined GPIO, bus, sensor and motor benches used the same
wired replay commands as their gallery fixtures. Five recovery routes
reuse the PCF8574 images and have separate schematics. Those replays
held and released SCL and SDA separately and checked that transfers
resumed successfully.

The package now carries native compiler build records for all 92
Uno/Nano ACK images and 46 STC89 CrispLogo images in this catalog.
The wiring and firmware checks ran in the simulator. The installed
CrispBASIC compiler update came from merged Brickwright
[PR #2816](https://github.com/CrispStrobe/brickwright/pull/2816).

```sh
node scripts/verify-crisplib-gpio-devices.mjs nano keypad overlay/scratch-gui/native-examples/crisplib-avr-keypad/ack-pascal.hex
node scripts/verify-crisplib-stc89-spi-sensors.mjs spi-sensors overlay/scratch-gui/native-examples/crisplib-stc89-spi-sensors/logo.ihx
node scripts/verify-crisplib-i2c-recovery.mjs arduino-uno ack-basic /tmp/rebuilt-pcf8574/ack-basic.hex
```

## CrispBASIC rebuilds for Pico, Pico 2, and micro:bit V2

The first refresh uses CrispLib `a1c32d3` and the installed CrispBASIC
compiler pin `73240a9`. All 29 packaged compiler files matched the lock.
The firmware uses ARM GCC 13.2.1, with Pico SDK `a1438df`
and picotool 2.2.0 for the two Pico profiles.
[Compiler pin](https://github.com/CrispStrobe/crispbasic/commit/73240a9488f759f2489c3e99c6f2b21321e36940) ·
[Build records](../scripts/data/crisplib-native-builds.json)

Each board ran 13 CrispBASIC gallery choices. The batch covers GPIO
input and output, GPIO, button and LED, LED PWM, PWM Stop, L293D, the
combined GPIO and motor workbench, SPI and I²C peripherals, 5 V I²C
peripherals, I²C sensor snapshots, SSD1306 Stop, and servo Stop.
Twenty-seven payloads changed and were replaced after replay. Twelve
matched the existing gallery bytes.

The wired replays used bw-board `fd54331`, bw-circuit-ui `dc30669`,
rp2040js 1.3.3 on Pico, and LabWired `2edfa4d6` on Pico 2 and micro:bit.
The GPIO cases included disconnected wires or power loss as applicable.
The bus workbenches used cold starts with device-state and data checks.
The two peripheral Stop cases checked output release and a fresh start
on each board. The micro:bit button replay rejected contact bounce and
observed about 4.3 mA through the LED during a held press. The standalone
motor replay measured both directions, brake, and final coast.

For each board, the GPIO and motor firmware also passed the export and
import round trip. The ZIP preserved the CrispBASIC source and gallery
schematic. The result importer returned the exact rebuilt UF2, ELF, or
Intel HEX bytes.

The CLI can replay the newly built image against its native gallery
schematic before the payload is updated. The bus replay commands can
also run their full fault suites by omitting `--cold-boot`.

```sh
node scripts/verify-crisplib-gpio-motor-firmware.mjs /tmp/pico/crispbasic.uf2 pico
node scripts/verify-crisplib-gpio-motor-firmware.mjs /tmp/pico2/crispbasic.elf pico2
node scripts/verify-crisplib-microbit-standalone-gpio.mjs button-led /tmp/microbit/crispbasic/button-led.hex
node scripts/verify-crisplib-spi-sensors-firmware.mjs /tmp/microbit/crispbasic/spi-sensors.hex microbit-v2 --cold-boot
```

## Complete CrispBASIC device rebuilds for Pico and micro:bit

The remaining standalone firmware uses CrispLib `0aa7002`, the installed
CrispBASIC compiler `73240a9`, and ARM GCC 13.2.1. The two Pico targets
use Pico SDK `a1438df` and picotool 2.2.0. All 29 locked compiler files
matched. The Pico builds reused CMake build folders by board and build
options. Both folders reproduced the previous qualified PWM image byte
for byte before compiling the device batch. Thirty-eight images
reproduced the existing bytes. Sixty-one changed and were replaced
after replay. The recorded micro:bit Intel HEX files use LF line
endings. All 33 decoded to the same machine bytes as the compiler
output. [Build records](../scripts/data/crisplib-native-builds.json)

| Board | Added image records | Gallery routes replayed |
| --- | ---: | ---: |
| Pico RP2040 | 33 | 34 |
| Pico 2 RP2350 | 33 | 34 |
| micro:bit V2 nRF52833 | 33 | 34 |

The simulator checks cover shift-register input and output, seven-segment
display, keypad, TMP36, LCD and OLED text, servo, and standalone SPI and
I²C devices. Each device used its own gallery schematic. The replays
check the device output and include selected disconnected-signal and
wrong-input cases. Six additional Stop cards per board checked that the
simulator released the active output and restarted the same circuit.
The PCF8574 image on each board also ran its separate recovery
schematic with SCL and SDA held, then released.

The gallery now carries build records for all 46 native CrispBASIC
images on each of the three boards, covering 141 board-and-example
routes. The runs used bw-board `fd54331`, bw-circuit-ui `dc30669`,
rp2040js 1.3.3 on Pico, and LabWired `2edfa4d6` on Pico 2 and
micro:bit V2.

```sh
node scripts/verify-crisplib-gpio-devices.mjs pico 74hc165 /tmp/pico/crispbasic.uf2
node scripts/verify-crisplib-pico-spi-devices.mjs max7219 /tmp/pico2/crispbasic.elf
node scripts/verify-crisplib-native-stop.mjs microbit bmp280 crispbasic /tmp/microbit/crispbasic/bmp280.hex
node scripts/verify-crisplib-i2c-recovery.mjs microbit crispbasic /tmp/microbit/crispbasic/pcf8574.hex
```

## Complete CrispBASIC device rebuilds for STM32

Both STM32 targets use CrispLib `0a01033`, the installed CrispBASIC
compiler `73240a9`, and ARM GCC 13.2.1. All 29 locked compiler files
matched. The [build records](../scripts/data/crisplib-native-builds.json)
associate each gallery binary with its SDK and compiler revisions,
recipe, and SHA-256.

| Board | Added image records | Gallery routes replayed | Flash payload sizes |
| --- | ---: | ---: | ---: |
| STM32F030F4 | 46 | 47 | 4,560–8,604 bytes |
| STM32G030C6 | 46 | 47 | 4,556–8,600 bytes |

Both sets passed the reset-vector and stack-pointer checks. The STM32F030
binaries fit within 16 KiB flash and start with the stack at `0x20001000`.
The STM32G030 binaries fit within 32 KiB flash and start with the stack
at `0x20002000`. Sixty-eight images reproduced the existing bytes.
Twenty-four changed and were replaced after replay.

The wired replays used bw-board `fd54331` and bw-circuit-ui `dc30669`.
They checked GPIO and button input, LED current and PWM, L293D motor
phases, displays, keypad, shift registers, ADC, sensors, and native
SPI and I²C transfers. The eight peripheral Stop cards on each board
checked stopping during activity, releasing outputs, and restarting.
Each target's PCF8574 image also ran its separate I²C recovery schematic,
checking held SCL and SDA and transfers after each line was released.
The keypad replay now reads the controller's row and column pins from
the gallery schematic. The STM32 runs checked the PA0–PA7 wiring, row
release, and held and released keys. Uno and Pico keypad smoke replays
also passed after this change. The TCS34725 examples used the dedicated
color quick-start replay and the bus fault cases for missing devices
and held lines.

The L293D firmware for both boards also passed the export and import
round trip with the original CrispBASIC source, gallery schematic,
and exact rebuilt flash bytes.

```sh
node scripts/verify-crisplib-gpio-devices.mjs stm32f030 keypad /tmp/stm32-f030/crispbasic.bin
node scripts/verify-crisplib-stm32-spi-devices.mjs stm32g030 mcp3008 /tmp/stm32-g030/crispbasic.bin
node scripts/verify-crisplib-native-stop.mjs stm32g030 servo crispbasic /tmp/stm32-servo/crispbasic.bin
node scripts/verify-crisplib-i2c-recovery.mjs stm32f030 crispbasic /tmp/stm32-pcf8574/crispbasic.bin
```

## Complete CrispBASIC device rebuilds for Z80 and 65C02

Both targets use CrispLib `6c99651` and the installed CrispBASIC
compiler `73240a9`. All 29 locked compiler files matched. The
[build records](../scripts/data/crisplib-native-builds.json) give the
SDK, compiler, build recipes, support tool versions, and SHA-256 for
each gallery image. The Z80 `.COM` images were linked with ACK
`9d377c8`. The Eater ROMs were linked with LLVM-MOS `a40207a`.

| Board | Images | Wired gallery routes | Image size |
| --- | ---: | ---: | ---: |
| Z80 CP/M | 46 | 47 | 7,984–23,498 bytes |
| Eater 65C02 with W65C22 | 46 | 47 | 32,768 bytes |

The CP/M loader starts programs at `$0100`. All 46 images fit below
the simulator's BDOS entry at `$FE00`. The wired fixtures use the latch
at port `$40` and the input buffer at port `$41` when needed. The Eater
images occupy `$8000–$FFFF` with reset vectors inside ROM. The benches
decode the W65C22 at `$6000`. Forty-two Eater images matched the
existing bytes. Four Eater images and all 46 Z80 images were replaced.

The wired replays use bw-board `fd54331` and bw-circuit-ui `dc30669`.
They check GPIO input and output, LED current and PWM, L293D motor
direction and timing, servo pulses, shift registers, keypad, displays,
and standalone and combined SPI and I²C devices. Eight continuous Stop
cards on each board check release and restart. The two PCF8574 images
also serve separate recovery schematics with held SCL and SDA. The Eater
L293D verifier checks the actual gallery ROM decode, VIA Timer 1 ticks,
and safe output release after a timer fault.

For both L293D examples, the Code Editor's export was built from the
ZIP's `build.sh`. The imported result matched the original source,
schematic, and rebuilt gallery image byte for byte.

```sh
node scripts/verify-crisplib-motor-firmware.mjs z80-gallery /tmp/z80/l293d/crispbasic.com crispbasic
node scripts/verify-crisplib-via-l293d.mjs eater /tmp/eater/l293d/crispbasic.rom
node scripts/verify-crisplib-native-stop.mjs z80 servo crispbasic /tmp/z80/servo-stop/crispbasic.com
node scripts/verify-crisplib-i2c-recovery.mjs eater6502 crispbasic /tmp/eater/pcf8574/crispbasic.rom
```

## Complete CrispBASIC device rebuilds for Uno, Nano, and STC89

The installed CrispBASIC compiler `73240a9` rebuilt the native gallery
images with CrispLib `3a7f365`. All 29 locked compiler files matched.
The [build records](../scripts/data/crisplib-native-builds.json) give
the toolchain, recipe, and SHA-256 for each image. Uno and classic Nano
share the ATmega328P HEX files built with AVR GCC 7.3.0 and GNU objcopy
2.26.20160125. The STC89C52RC Intel HEX files use SDCC 4.2.0.

| Board | Images | Wired gallery routes | Flash used |
| --- | ---: | ---: | ---: |
| Uno and Nano | 46 shared | 94 | 2,478–7,766 bytes |
| STC89C52RC | 46 | 47 | 2,433–8,066 bytes |

Every HEX record passed its checksum. The ATmega328P images fit below
the firmware importer's 32,256-byte application limit and use
40–1,182 bytes of static SRAM. The largest STC89 image is the combined
GPIO example, with 126 bytes of flash to spare. SDCC's linker reports give
141–223 bytes of internal RAM available for the stack. The snapshot
workbench has the highest auxiliary RAM use at 21 bytes. The gallery
uses LF line endings for Intel HEX. After normalization, 57 images
matched the existing bytes and 35 changed. The HEX records and
checksums are identical before and after the line-ending conversion.

The replays use bw-board `fd54331` and bw-circuit-ui `dc30669`. They
check wired GPIO, LED PWM, motor and servo behavior, keypad, displays,
shift registers, and SPI and I²C devices, including the combined
workbenches. Eight device Stop cards per board check safe release and
restart. Each board also has a PCF8574 recovery route that exercises
held SCL and SDA using the standalone expander image. The single-panel
MAX7219 card is part of this batch. The separately tested two-panel
Uno/Nano card is tracked in [Brickwright PR #2814](https://github.com/CrispStrobe/brickwright/pull/2814).

The Uno, Nano, and STC89 L293D exports were built using each ZIP's
`build.sh`. The app firmware importer accepted the results with the
original source and wired schematic. All three imported files matched
the raw toolchain output byte for byte and matched the packaged
firmware after normalizing line endings.

```sh
node scripts/verify-crisplib-avr-l293d.mjs nano /tmp/avr/l293d/crispbasic.hex
node scripts/verify-crisplib-stc89-standalone-gpio.mjs l293d /tmp/stc89/l293d/crispbasic.ihx
node scripts/verify-crisplib-native-stop.mjs uno ssd1306 crispbasic /tmp/avr/ssd1306-stop/crispbasic.hex
node scripts/verify-crisplib-i2c-recovery.mjs stc89c52rc crispbasic /tmp/stc89/pcf8574/crispbasic.ihx
```

## Complete CrispLogo device rebuilds for Uno, Nano, and Eater

This batch uses CrispLib `ceef3f2` and the compact CrispLogo compiler
at `a99d452`, built with `LOGO_ENABLE_CIRCUIT=ON`. The pinned compiler
supports `forever` in compact C89. CrispLogo main at `2a9b9cc` rejected
those continuous programs with that profile.
[Compiler change](https://github.com/CrispStrobe/CrispLogo/commit/a99d45209d19061ae7804a2566294b3a3226340c)

| Board | Images | Wired gallery routes | Flash used |
| --- | ---: | ---: | ---: |
| Uno and Nano | 46 shared | 94 | 5,508–30,440 bytes |
| Eater 65C02 with W65C22 | 46 | 47 | 32,768 bytes |

The AVR images use AVR GCC 7.3.0 and GNU objcopy 2.26.20160125.
They fit the firmware importer's 32,256-byte application limit and
use 1,148–1,576 bytes of static SRAM. The Eater images use LLVM-MOS
`a40207a` with ROM at `$8000–$FFFF`, reset vectors inside ROM, and
the W65C22 at `$6000`. After normalizing AVR Intel HEX line endings,
45 packaged images matched the existing bytes and 47 changed.
[Per-image toolchain revisions and hashes](../scripts/data/crisplib-native-builds.json)

The CrispLib recipes accept `CRISPLIB_LOGO_ONLY=1` for the stock Logo
lessons. The Logo compiler receives stable source filenames, so
generated program diagnostics and ROM hashes are independent of
the temporary directory. Default and Logo-only builds produced
identical Logo images for AVR L293D and for Eater L293D, GPIO, and
PCF8574. Edited-source CrispBASIC controls reproduced the existing
gallery bytes for all four builders. The Eater I²C builder also
preserves the ACK BASIC license comment in a form the older lexer
can parse.

The wired replays use bw-board `fd54331` and bw-circuit-ui `dc30669`.
They verify LED PWM, motor and servo behavior, keypad, displays,
shift registers, combined workbenches, individual SPI and I²C
devices, eight Stop cards per board, and three PCF8574 recovery
schematics. [Two-panel Uno/Nano MAX7219 qualification](https://github.com/CrispStrobe/brickwright/pull/2814)

```sh
node scripts/verify-crisplib-avr-l293d.mjs nano /tmp/avr/l293d/logo.hex
node scripts/verify-crisplib-via-l293d.mjs eater /tmp/eater/l293d/logo.rom
node scripts/verify-crisplib-native-stop.mjs uno ssd1306 logo /tmp/avr/ssd1306-stop/logo.hex
node scripts/verify-crisplib-i2c-recovery.mjs eater6502 logo /tmp/eater/pcf8574/logo.rom
```

## Complete CrispLogo device rebuilds for STM32

CrispLogo main includes compact C89 `forever` at `c45a2d4`. Its
25 compact compiler tests and 141 host compiler tests passed,
including loop counters, nested calls, `stop`, and reporter `output`.
[Compiler commit](https://github.com/CrispStrobe/CrispLogo/commit/c45a2d43ab83d72253cf8f5320d7563746b0631e)

The native gallery images use CrispLib `a42d2e1`, ARM GCC 13.2.1, and
GNU objcopy 2.42. All 92 images were rebuilt and assigned individual
hashes. [Native build records](../scripts/data/crisplib-native-builds.json)

| Board | Images | Wired gallery routes | Flash used | Static RAM |
| --- | ---: | ---: | ---: | ---: |
| STM32F030F4 | 46 | 47 | 8,964–16,360 bytes | 1,736–2,840 bytes |
| STM32G030C6 | 46 | 47 | 8,952–16,348 bytes | 1,736–2,840 bytes |

Both sets passed the reset-vector and stack-pointer checks. The STM32F030
images fit the 16 KiB flash map and start with the stack at `0x20001000`.
The STM32G030 images fit the 32 KiB map and start at `0x20002000`. The
linker reserves 1 KiB for stack on both boards. The largest F030 image,
the combined GPIO, motor and servo workbench, leaves 24 bytes of flash.
Sharing the repeated operation checks in the SPI workbench brought its
F030 image to 16,056 bytes while preserving the original SPI and I²C
transaction sequence.

The simulator replays used bw-board `fd54331` and bw-circuit-ui `dc30669`.
They checked the wired devices, all eight continuous Stop lessons per
board, and the two PCF8574 recovery routes. The optional Logo mode in
the GPIO motor verifier accounts for checked-call overhead in the
measured motor and digital LED intervals. PWM and servo timing checks
still measure the driver pulses. The original CrispBASIC assertion
limits passed on both boards, and the STM32 build recipe reproduced
both CrispBASIC source-override controls byte for byte.

```sh
node scripts/verify-crisplib-gpio-motor-firmware.mjs /tmp/f030/gpio-motor/logo.bin stm32f030 logo
node scripts/verify-crisplib-spi-sensors-firmware.mjs /tmp/f030/spi-sensors/logo.bin stm32f030
node scripts/verify-crisplib-native-stop.mjs stm32g030 servo logo /tmp/g030/servo-stop/logo.bin
node scripts/verify-crisplib-i2c-recovery.mjs stm32f030 logo /tmp/f030/pcf8574/logo.bin
```

## Complete CrispLogo device rebuilds for Pico and Pico 2

The 92 gallery images use CrispLogo main `c45a2d4` with compact C89
`forever`, CrispLib `156e452`, ARM GCC 13.2.1, Pico SDK `a1438df`,
and picotool 2.2.0. All images were replaced after replay.
[Per-image compiler, SDK and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Board | Images | Wired gallery routes | Format | Flash span |
| --- | ---: | ---: | --- | ---: |
| Pico RP2040 | 46 | 47 | UF2 | 27,904–42,496 bytes |
| Pico 2 RP2350 | 46 | 47 | ELF | 27,740–42,284 bytes |

The RP2040 UF2 files passed their block-order, chip family, boot stage
CRC, and reset-vector checks. The RP2350 ELF files passed the
gallery's ARM Thumb entry and `IMAGE_DEF` checks. Every file-backed
load segment fits within the Pico 2 flash map. The flash spans above
measure the mapped firmware rather than the container sizes.

The CrispLib builder accepts `CRISPLIB_LOGO_ONLY=1` for stock Logo lessons
and sends stable source filenames to the compiler. An L293D control
for each board reproduced the same image in a fresh CMake build as in
the reused build directory. The Pico L293D default build and Logo-only
build also produced identical Logo firmware. CrispBASIC source-override
controls reproduced the existing gallery bytes on both boards.

The wired replays used bw-board `fd54331`, bw-circuit-ui `dc30669`,
rp2040js 1.3.3 on Pico, and LabWired `2edfa4d6` on Pico 2. They
checked the board-specific schematics, including displays, keypad,
motor, servo, and standalone and combined bus devices. On each board
they checked Stop and restart on eight continuous device cards and
PCF8574 recovery through the separate held-line schematic.

```sh
node scripts/verify-crisplib-l293d-firmware.mjs /tmp/pico/l293d/logo.uf2 pico
node scripts/verify-crisplib-pico-spi-devices.mjs max7219 /tmp/pico2/max7219/logo.elf
node scripts/verify-crisplib-native-stop.mjs pico2 servo logo /tmp/pico2/servo-stop/logo.elf
node scripts/verify-crisplib-i2c-recovery.mjs pico logo /tmp/pico/pcf8574/logo.uf2
```

## Complete CrispLogo device rebuilds for micro:bit V2 and Z80

All 92 images use CrispLogo main `c45a2d4` and CrispLib `e583c38`.
The micro:bit builds use ARM GCC 13.2.1 and GNU objcopy 2.42. The Z80
builds link with ACK CP/M `5423311`, built from current ACK main.
[Per-image build revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Board | Images | Wired gallery routes | Format | Payload |
| --- | ---: | ---: | --- | ---: |
| micro:bit V2 nRF52833 | 46 | 47 | Intel HEX | 9,148–23,728 bytes |
| Z80 CP/M | 46 | 47 | COM | 16,131–52,806 bytes |

The micro:bit HEX records passed their checksums and load within
the 512 KiB flash map. The vector table starts at flash address zero,
with the initial stack at `0x20020000` and the Thumb reset handler
inside the image. Linked static RAM ranges from 1,728 to 2,828
bytes. Packaging normalizes HEX line endings. Two images matched the
previous bytes after normalization and 44 changed. The Z80 COM files
load at `$0100`, fit below the simulator's BDOS entry at `$FE00`
and use the latch at port `$40` and input buffer at port `$41` when
the schematic includes one. All 46 COM images changed.

The micro:bit builder records stable Logo source names. The Z80
builders support `CRISPLIB_LOGO_ONLY=1`. Z80 L293D and HD44780
default builds produced all five language images, and their Logo
files matched independent Logo-only builds. A separate micro:bit
L293D build reproduced its HEX byte for byte. The micro:bit
PCF8574 and Z80 L293D and PCF8574 CrispBASIC source-override builds
also matched the existing gallery bytes.

The wired replays use bw-board `fd54331`, bw-circuit-ui `dc30669`,
and LabWired `2edfa4d6` for micro:bit. They cover GPIO, motor, display,
keypad, sensor, and bus workbenches, including eight continuous
device Stop routes and one separate PCF8574 recovery route on each
board. These build records complete the 414 CrispLogo images and 470
routes in the current qualification gallery.

```sh
node scripts/verify-crisplib-microbit-standalone-gpio.mjs l293d /tmp/microbit/l293d/logo.hex
node scripts/verify-crisplib-motor-firmware.mjs z80-gallery /tmp/z80/l293d/logo.com logo
node scripts/verify-crisplib-native-stop.mjs microbit bmp280 logo /tmp/microbit/bmp280-stop/logo.hex
node scripts/verify-crisplib-i2c-recovery.mjs z80 logo /tmp/z80/pcf8574/logo.com
```

## Complete Cowgol device rebuilds for Uno, Nano, and STC89

The 92 images use Cowgol master `c73d0ef`, its checked-in Cgen bootstrap
built with GCC 13.3.0, and CrispLib `29aa212`. The AVR images use avr-gcc
7.3.0 and GNU objcopy 2.26.20160125. The STC89 images use SDCC 4.2.0
(#13081).
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Board | Images | Wired gallery routes | Flash range | RAM checks |
| --- | ---: | ---: | ---: | --- |
| Uno R3 and classic Nano | 46 shared | 94 | 2,860–9,132 bytes | 1,128–1,494 bytes of static SRAM |
| STC89C52RC | 46 | 47 | 2,944–8,168 bytes | 146–214 bytes of XRAM and 171–247 bytes available for the internal stack |

The Intel HEX records passed their checksums and overlap checks. Each
AVR reset jump and STC89 long jump lands inside its image. AVR fits the
32,256-byte application limit and 2,048-byte SRAM. STC89 fits 8,192
bytes of flash, 256 bytes of internal RAM, and 256 bytes of XRAM. After
normalizing HEX line endings, 18 AVR and 17 STC89 images changed.

The AVR default and Cowgol-only builds produced identical Cowgol bytes
for L293D, HD44780, and PCF8574 Stop. The wired tests use bw-board
`fd54331`, bw-circuit-ui `dc30669`, and the LabWired `2edfa4d6` assets.
They cover each board's continuous Stop examples and separate PCF8574
recovery fixture. STC89's compact I²C workbench exercises EEPROM writes
and write protection within its flash budget. The standalone AT24C02
fixture also exercises readback.

```sh
node scripts/verify-crisplib-avr-l293d.mjs uno /tmp/avr/l293d/cowgol.hex
node scripts/verify-crisplib-avr-l293d.mjs nano /tmp/avr/l293d/cowgol.hex
node scripts/verify-crisplib-stc89-standalone-gpio.mjs l293d /tmp/stc89/l293d/cowgol.ihx
node scripts/verify-crisplib-stc89-i2c.mjs i2c-peripherals /tmp/stc89/i2c-peripherals/cowgol.ihx --compact
node scripts/verify-crisplib-i2c-recovery.mjs stc89c52rc cowgol /tmp/stc89/pcf8574/cowgol.ihx
```

## Complete Cowgol device rebuilds for STM32F030 and STM32G030

Both sets use Cowgol master `c73d0ef`, its Cgen bootstrap built with
GCC 13.3.0, and CrispLib `2425ef1`. The target tools are Arm GNU GCC
13.2.1 and objcopy 2.42.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Target | Images | Wired gallery routes | Flash image | Static RAM |
| --- | ---: | ---: | ---: | ---: |
| STM32F030F4P6 | 46 | 47 | 4,776–9,320 bytes | 1,512–2,608 bytes |
| STM32G030F6P6 | 46 | 47 | 4,764–9,316 bytes | 1,512–2,608 bytes |

Both raw images load at `0x08000000`. F030 resets with an initial
stack pointer of `0x20001000` and fits within 16 KiB flash and
4 KiB SRAM. G030 uses `0x20002000` and fits within 32 KiB flash
and 8 KiB SRAM. Each Thumb reset vector lands in its own image.
The linker leaves 1 KiB for stack on each target. Seventeen images
changed on each board.

The L293D and HD44780 default builds produced all five firmware
variants on both boards. Their Cowgol bytes matched Cowgol-only
builds. PCF8574 CrispBASIC source overrides reproduced the existing
gallery bytes. The wired replays use bw-board `fd54331`,
bw-circuit-ui `dc30669`, and LabWired `2edfa4d6`. Both boards
passed the continuous Stop examples, a separate PCF8574 recovery
fixture, and the TCS34725 live color and fault checks.

```sh
node scripts/verify-crisplib-l293d-firmware.mjs /tmp/f030/l293d/cowgol.bin stm32f030
node scripts/verify-crisplib-stm32-i2c-device.mjs stm32g030 hd44780 /tmp/g030/hd44780/cowgol.bin
node scripts/verify-crisplib-native-stop.mjs stm32g030 bmp280 cowgol /tmp/g030/bmp280-stop/cowgol.bin
node scripts/verify-crisplib-i2c-recovery.mjs stm32f030 cowgol /tmp/f030/pcf8574/cowgol.bin
```

## Complete Cowgol device rebuilds for Pico and Pico 2

All 92 images use Cowgol master `c73d0ef`, its Cgen bootstrap built
with GCC 13.3.0, and CrispLib `f56910b`. The target tools are Arm GNU
GCC 13.2.1, objcopy 2.42, Pico SDK `a1438df`, and picotool 2.2.0.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Target | Images | Wired gallery routes | Format | Flash span | File size |
| --- | ---: | ---: | --- | ---: | ---: |
| Pico RP2040 | 46 | 47 | UF2 | 16,384–19,712 bytes | 32,768–39,424 bytes |
| Pico 2 RP2350 | 46 | 47 | Arm ELF | 15,736–19,220 bytes | 44,620–50,428 bytes |

Pico UF2 blocks target RP2040 flash from `0x10000000`. The stage-two
boot checksum, initial stack pointer at `0x20042000`, and Thumb reset
address pass validation. Pico 2 ELFs have an Arm executable entry
point in the flash segment and a valid RP2350 IMAGE_DEF. File-backed
segments fit within 4 MiB of flash, and RAM segments fit within the
RP2350 SRAM map. Compared with the previous gallery bytes,
38 Pico images and 38 Pico 2 images changed.

For each board, the L293D, HD44780, PCF8574, and PCF8574 Stop
binaries matched between builds with fresh and reused SDK build
directories. The default HD44780 build produced all five firmware
variants on both boards and reproduced the Cowgol-only output.
CrispBASIC PCF8574 source overrides reproduced the previous gallery
bytes. The wired replays use bw-board `fd54331`, bw-circuit-ui
`dc30669`, and LabWired `2edfa4d6` for Pico 2. They cover GPIO, motors,
displays, keypad, sensors, eight continuous device Stop examples and
the separate PCF8574 recovery route on each board.

```sh
node scripts/verify-crisplib-l293d-firmware.mjs /tmp/pico/l293d/cowgol.uf2 pico
node scripts/verify-crisplib-pico-i2c-device.mjs hd44780 /tmp/pico2/hd44780/cowgol.elf cold-boot-1
node scripts/verify-crisplib-native-stop.mjs pico2 bmp280 cowgol /tmp/pico2/bmp280-stop/cowgol.elf
node scripts/verify-crisplib-i2c-recovery.mjs pico cowgol /tmp/pico/pcf8574/cowgol.uf2
```

## Complete Cowgol device rebuilds for micro:bit V2 and Z80

All 92 images use Cowgol master `c73d0ef` and CrispLib `086ba3d`.
The micro:bit build uses the Cgen bootstrap built with GCC 13.3.0
and Arm GNU GCC 13.2.1 with objcopy 2.42. The Z80 build uses Cowgol
EM22 host stages built with Clang and LLD 18.1.3 against musl
1.2.4. ACK CP/M was built from main `5423311` and passed 58 CP/M tests.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Target | Images | Wired gallery routes | Format | Payload |
| --- | ---: | ---: | --- | ---: |
| micro:bit V2 nRF52833 | 46 | 47 | Intel HEX | 1,748–8,768 bytes |
| Z80 CP/M | 46 | 47 | COM | 4,157–11,836 bytes |

The micro:bit HEX records passed their checksums and fit in the
512 KiB flash map. The vector table starts at flash address zero,
with an initial stack pointer of `0x20020000` and a Thumb reset
address inside the image. Linked static RAM ranges from
1,420–2,612 bytes. The Z80 COM files load at `$0100`
and end below the simulator's BDOS entry at `$FE00`. The schematic
uses output latch port `$40` and input buffer port `$41` when needed.
After HEX line-ending normalization, 12 micro:bit V2
images and 19 Z80 images changed.

The Z80 L293D and HD44780 default builds produced all five firmware
variants. Their Cowgol files matched Cowgol-only builds. Rebuilding
micro:bit HD44780 and PCF8574 Stop produced identical HEX files, and
the PCF8574 CrispBASIC source override matched the gallery on both
boards. The wired replays use bw-board `fd54331`, bw-circuit-ui
`dc30669`, and LabWired `2edfa4d6` for micro:bit. Both boards
passed the continuous Stop examples and the separate PCF8574
recovery route.

```sh
node scripts/verify-crisplib-microbit-standalone-gpio.mjs l293d /tmp/microbit/l293d/cowgol.hex
node scripts/verify-crisplib-motor-firmware.mjs z80-gallery /tmp/z80/l293d/cowgol.com cowgol
node scripts/verify-crisplib-native-stop.mjs microbit bmp280 cowgol /tmp/microbit/bmp280-stop/cowgol.hex
node scripts/verify-crisplib-i2c-recovery.mjs z80 cowgol /tmp/z80/pcf8574/cowgol.com
```

## Complete Cowgol device rebuilds for Eater 65C02

The 46 ROMs use Cowgol master `c73d0ef`, its Cgen bootstrap built
with GCC 13.3.0, CrispLib `fdcdb54`, and LLVM-MOS Eater Clang
`a40207a`.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

Each 32 KiB ROM covers `$8000–$FFFF`. The NMI, reset, and IRQ
vectors are in the last six bytes and point to populated locations
in ROM. The reset vectors range from `$8000` to `$8035` and start
the expected LLVM-MOS initialization code. The W65C22 is decoded
at `$6000` in the Eater fixture. 6 ROMs changed bytes.

The default L293D, GPIO, and PCF8574 builds produced all five
firmware variants and reproduced the Cowgol-only ROMs. The
PCF8574 CrispBASIC source override matched the gallery ROM.
The wired replays use bw-board `fd54331` and bw-circuit-ui
`dc30669`. All 47 routes passed, including the continuous Stop
examples and the separate PCF8574 recovery route.

These build records complete 414 Cowgol images across 470 wired
routes on the qualification branch.

```sh
node scripts/verify-crisplib-via-l293d.mjs eater /tmp/eater/l293d/cowgol.rom
node scripts/verify-crisplib-via-i2c-device.mjs eater hd44780 /tmp/eater/hd44780/cowgol.rom
node scripts/verify-crisplib-native-stop.mjs eater6502 bmp280 cowgol /tmp/eater/bmp280-stop/cowgol.rom
node scripts/verify-crisplib-i2c-recovery.mjs eater6502 cowgol /tmp/eater/pcf8574/cowgol.rom
```

## ACK EM BASIC and ACK Pascal rebuilds for G-Pascal 65C02

All 92 ROMs use ACK main `2540187` built for `eater65c02` and CrispLib
`bd2a291`. The ACK-only recipe produces `ack-basic.rom` and `pascal.rom`.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Consumer | Images | Wired gallery routes | Reset addresses | Images changed |
| --- | ---: | ---: | --- | ---: |
| ACK EM BASIC | 46 | 47 | `$B3F1–$EFF1` | 19 |
| ACK Pascal | 46 | 47 | `$BFF1–$EBF1` | 46 |

The G-Pascal fixture has RAM at `$0000–$3FFF`, ROM at
`$8000–$FFFF`, and the W65C22 at `$7FF0`. The 32 KiB ROMs have
NMI, reset, and IRQ vectors in the last six bytes. Every vector
points to a populated location in ROM and every reset vector
lands on the ACK startup sequence.

ACK Pascal stores its input filename in the ROM for diagnostics.
The recipes build it as `fixture.p`, which keeps the build-machine
path out of the ROM. Default L293D, GPIO, and PCF8574 builds
produced all five firmware variants and reproduced both ACK ROMs
in a separate directory.

The two ACK L293D entries now set the G-Pascal preset explicitly in
Circuit → Examples. The catalog regression checks the preset for
the native ACK W65C22 fixtures. All 94 wired replays passed with
bw-board `fd54331` and bw-circuit-ui `dc30669`, including Stop and
the separate PCF8574 recovery fixture.

```sh
node scripts/verify-crisplib-via-l293d.mjs gpascal /tmp/gpascal/l293d/ack-basic.rom
node scripts/verify-crisplib-via-i2c-device.mjs gpascal hd44780 /tmp/gpascal/hd44780/pascal.rom
node scripts/verify-crisplib-native-stop.mjs eater6502 bmp280 ack-pascal /tmp/gpascal/bmp280-stop/pascal.rom
node scripts/verify-crisplib-i2c-recovery.mjs eater6502 ack-basic /tmp/gpascal/pcf8574/ack-basic.rom
```

## ACK EM BASIC and ACK Pascal rebuilds for Z80 CP/M

All 92 COM files use ACK main `480819f` built for `cpm` and CrispLib
`ddfa323`. The fresh ACK compiler build passed all 58 CP/M tests.
The ACK-only recipes produce `ack-basic.com` and `pascal.com`.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Consumer | Images | Wired gallery routes | COM payload | BSS end addresses |
| --- | ---: | ---: | ---: | --- |
| ACK EM BASIC | 46 | 47 | 13,074–23,626 bytes | `$3908–$6B30` |
| ACK Pascal | 46 | 47 | 6,171–18,007 bytes | `$254D–$57AD` |

The COM files load at `$0100`. Both the last loaded byte and the
BSS end address used by the ACK startup lie below the simulator's
BDOS entry at `$FE00`. The two languages share 38 schematics. Each
has contiguous CP/M RAM and a latch at port `$40`. Fixtures with
an input buffer decode it at port `$41`.

Both builders use a relative Pascal source filename so the
diagnostic data stays stable across build directories. The default
L293D, HD44780, and SPI workbench builds produced all five firmware
variants and reproduced both ACK-only COM files. The wired replays
use bw-board `fd54331` and bw-circuit-ui `dc30669`. All 94 routes
passed, including Stop and the separate PCF8574 recovery fixture.

```sh
node scripts/verify-crisplib-motor-firmware.mjs z80-gallery /tmp/z80/l293d/ack-basic.com ack-basic
node scripts/verify-crisplib-z80-i2c-device.mjs hd44780 /tmp/z80/hd44780/pascal.com
node scripts/verify-crisplib-native-stop.mjs z80 bmp280 ack-pascal /tmp/z80/bmp280-stop/pascal.com
node scripts/verify-crisplib-i2c-recovery.mjs z80 ack-basic /tmp/z80/pcf8574/ack-basic.com
```

## ACK EM BASIC and ACK Pascal rebuilds for micro:bit V2

All 92 Intel HEX images use ACK main `179fe09` and CrispLib `b25e2c1`.
ACK was built for the `rp2040` target to supply its Thumb compiler
and descriptor. The micro:bit recipe links the nRF52833 startup
and uses Arm GNU GCC 13.2.1 and objcopy 2.42 for the provider.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Consumer | Images | Wired gallery routes | Flash image including padding | Provider |
| --- | ---: | ---: | ---: | ---: |
| ACK EM BASIC | 46 | 47 | 33,908–35,696 bytes | 1,140–2,928 bytes |
| ACK Pascal | 46 | 47 | 33,908–35,696 bytes | 1,140–2,928 bytes |

The Intel HEX checksums, address ranges, and decoded bytes match
the corresponding raw images. The vector table is at flash address
zero, with initial stack pointer `0x20020000`. The Thumb reset
handler is in the ACK application window below `0x8000`. The
provider occupies up to 8 KiB from `0x8000`. The stateful provider
uses the reserved 2 KiB SRAM area at `0x20010000`. The standalone
motor provider links with no static data.

Pascal diagnostics use relative source filenames. The default
L293D, HD44780, and PCF8574 Stop builds produced all five firmware
variants and reproduced both ACK HEX files. A separate PCF8574
CrispBASIC source override matched the gallery bytes.

All 94 wired routes passed with bw-board `fd54331`, bw-circuit-ui
`dc30669`, and LabWired `2edfa4d6`, including Stop and the separate
PCF8574 recovery fixture.

```sh
node scripts/verify-crisplib-microbit-standalone-gpio.mjs l293d /tmp/microbit/l293d/ack-basic.hex
node scripts/verify-crisplib-microbit-i2c-device.mjs hd44780 /tmp/microbit/hd44780/pascal.hex cold-boot-1
node scripts/verify-crisplib-native-stop.mjs microbit bmp280 ack-pascal /tmp/microbit/bmp280-stop/pascal.hex
node scripts/verify-crisplib-i2c-recovery.mjs microbit ack-basic /tmp/microbit/pcf8574/ack-basic.hex
```

## ACK EM BASIC and ACK Pascal rebuilds for STM32F030

All 92 binaries use ACK main `179fe09` and CrispLib `9a8ff54`.
ACK was built for the `rp2040` target to supply its Thumb compiler
and descriptor. Arm GNU GCC 13.2.1 and objcopy 2.42 build the
STM32F030 peripheral provider.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Consumer | Images | Wired gallery routes | Flash image including padding | ACK application RAM | Provider RAM |
| --- | ---: | ---: | ---: | ---: | ---: |
| ACK EM BASIC | 46 | 47 | 9,000–11,672 bytes | 108–168 bytes | 8–1,092 bytes |
| ACK Pascal | 46 | 47 | 9,000–11,672 bytes | 2,140–2,168 bytes | 8–1,092 bytes |

Each application loads at `0x08000000`, with the provider at
`0x08002000`. The two regions each fit within 8 KiB. The
initial stack pointer is `0x20001000`, and the Thumb reset
address is inside the application. The ACK application data
and BSS fit before the provider SRAM window. That window begins
at `0x20000A00` and reserves 512 bytes, or begins at
`0x20000880` and reserves 1104 bytes for the buffered OLED cards.
The provider's linked data and BSS fit within those bounds.

The ACK-only build selects both ACK languages. Pascal diagnostics
use relative source filenames. The default L293D, HD44780, and
PCF8574 Stop builds produced all five firmware variants and
reproduced both ACK binaries.

All 94 wired routes passed with bw-board `fd54331`, bw-circuit-ui
`dc30669`, and LabWired `2edfa4d6`, including Stop, the separate
PCF8574 recovery fixture, and TCS34725 live color and fault checks.

```sh
node scripts/verify-crisplib-l293d-firmware.mjs /tmp/f030/l293d/ack-basic.bin stm32f030
node scripts/verify-crisplib-stm32-i2c-device.mjs stm32f030 hd44780 /tmp/f030/hd44780/pascal.bin
node scripts/verify-crisplib-native-stop.mjs stm32f030 bmp280 ack-pascal /tmp/f030/bmp280-stop/pascal.bin
node scripts/verify-crisplib-i2c-recovery.mjs stm32f030 ack-basic /tmp/f030/pcf8574/ack-basic.bin
```

## ACK EM BASIC and ACK Pascal rebuilds for STM32G030

All 92 binaries use ACK main `179fe09` and CrispLib `dec3e8f`.
ACK was built for the `rp2040` target to supply its Thumb compiler
and descriptor. Arm GNU GCC 13.2.1 and objcopy 2.42 build the
STM32G030 peripheral provider.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Consumer | Images | Wired gallery routes | Flash image including padding | ACK application RAM | Provider RAM |
| --- | ---: | ---: | ---: | ---: | ---: |
| ACK EM BASIC | 46 | 47 | 8,996–11,668 bytes | 108–168 bytes | 8–1,092 bytes |
| ACK Pascal | 46 | 47 | 8,996–11,668 bytes | 2,140–2,168 bytes | 8–1,092 bytes |

Each application loads at `0x08000000`, with the provider at
`0x08002000`. The two regions each fit within 8 KiB. The
initial stack pointer is `0x20002000`, and the Thumb reset
address is inside the application. The ACK application data
and BSS fit before the provider SRAM window. That window begins
at `0x20000A00` and reserves 512 bytes, or begins at
`0x20000880` and reserves 1104 bytes for the buffered OLED cards.
The provider's linked data and BSS fit within those bounds.

The shared STM32 recipe selects the Cortex-M0+ provider, the G030
GPIO and clock profile, and the 8 KiB SRAM stack address for
`stm32g030`. The ACK-only option builds both languages. Pascal
diagnostics retain the source filename.

All 94 wired routes passed with bw-board `fd54331`, bw-circuit-ui
`dc30669`, and LabWired `2edfa4d6`, including Stop, the separate
PCF8574 recovery fixture, and TCS34725 live color and fault checks.

```sh
node scripts/verify-crisplib-l293d-firmware.mjs /tmp/g030/l293d/ack-basic.bin stm32g030
node scripts/verify-crisplib-stm32-i2c-device.mjs stm32g030 hd44780 /tmp/g030/hd44780/pascal.bin
node scripts/verify-crisplib-native-stop.mjs stm32g030 bmp280 ack-pascal /tmp/g030/bmp280-stop/pascal.bin
node scripts/verify-crisplib-i2c-recovery.mjs stm32g030 ack-basic /tmp/g030/pcf8574/ack-basic.bin
```

## ACK EM BASIC and ACK Pascal rebuilds for Pico RP2040

The 92 UF2s use [ACK `d5360da`](https://github.com/CrispStrobe/ack/commit/d5360da3cff54f16ae11ca272adb1e23cd9c7236)
and [CrispLib `5beaa92`](https://github.com/CrispStrobe/CrispLib/commit/5beaa923dcd4542dd86b2e558264b286f2739611).
The standalone ACK recipe uses the `rp2040` Thumb target and its UF2
writer without the Pico SDK. The Pico SDK was used as the independent
boot block reference.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Consumer | Images | Wired routes | Flash span with UF2 padding | UF2 file size | Initialized data and BSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| ACK EM BASIC | 46 | 47 | 60,160–80,640 bytes | 120,320–161,280 bytes | 1,912–5,984 bytes |
| ACK Pascal | 46 | 47 | 46,848–60,672 bytes | 93,696–121,344 bytes | 2,488–4,304 bytes |

Each UF2 has contiguous 256-byte flash blocks tagged for RP2040. The boot
stage occupies `0x10000000` to `0x100000ff`, followed at
`0x10000100` by the application vector table. Each reset entry is
Thumb code inside the application. Initialized data and BSS fit below the
initial stack at `0x20040000`. Packed images fit the Pico's 2 MiB flash.

The ACK boot stage matches the Pico SDK's generic 03h stage for Pico,
including the ROM checksum, with SHA-256 `fe26df86b0c1af0b68c29bf26542655bf2bc7fd4961cf7a818cc6ec602e0ed14`. The SDK
reference was built at `a1438dff1d38bd9c65dbd693f0e5db4b9ae91779`.
Both L293D images entered the application through the boot stage copied
into simulated SRAM and loaded the expected VTOR and stack.
ACK's writer rejected a deliberately corrupted boot block. The C,
Pascal, BASIC, UF2, HEX, and independent CRC-vector checks passed in
ACK's RP2040 suite. Regular ACK invocations reproduced both UF2s for
L293D, HD44780, and PCF8574 Stop.

All 94 wired routes passed with bw-board `fd54331`, bw-circuit-ui
`dc30669`, and LabWired `2edfa4d6`, including Stop and the
separate PCF8574 recovery fixture. The shared ACK-only recipe also
built and replayed the two Pico 2 L293D ELF variants. Physical board
testing is pending.

```sh
node scripts/verify-crisplib-l293d-firmware.mjs /tmp/pico/l293d/ack-basic.uf2 pico
node scripts/verify-crisplib-pico-i2c-device.mjs hd44780 /tmp/pico/hd44780/pascal.uf2 --pico cold-boot-1
node scripts/verify-crisplib-native-stop.mjs pico bmp280 ack-pascal /tmp/pico/bmp280-stop/pascal.uf2
node scripts/verify-crisplib-i2c-recovery.mjs pico ack-basic /tmp/pico/pcf8574/ack-basic.uf2
```

## ACK EM BASIC and ACK Pascal rebuilds for Pico 2 RP2350

The 92 ARM ELFs use [ACK `d5360da`](https://github.com/CrispStrobe/ack/commit/d5360da3cff54f16ae11ca272adb1e23cd9c7236)
and [CrispLib `109c27b`](https://github.com/CrispStrobe/CrispLib/commit/109c27be8562a89155fa759e62ce897c0c99be8a).
The standalone recipe uses ACK's installed `rp2040` Thumb compiler
with a Pico 2 descriptor. The RP2350 startup uses Pico SDK
`a1438dff1d38bd9c65dbd693f0e5db4b9ae91779`, Arm GNU GCC 13.2.1, and
objcopy 2.42. Picotool 2.2.0 produces each companion UF2.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Consumer | ELFs | Wired routes | XIP flash span | ACK payload | ACK initialized data and BSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| ACK EM BASIC | 46 | 47 | 124,828–145,304 bytes | 59,292–79,768 bytes | 1,912–5,984 bytes |
| ACK Pascal | 46 | 47 | 111,444–125,244 bytes | 45,908–59,708 bytes | 2,488–4,304 bytes |

The Cortex-M33 host loads at `0x10000000` with Thumb entry
`0x1000014d`. Brickwright's RP2350 ARM loader accepted the SDK
`IMAGE_DEF` on every ELF. The host initializes clocks and UART and
hands off to ACK's separately linked image at `0x10010000`. Its
Thumb reset vector is `0x10010041` and its initial stack pointer
is `0x20080000`. ACK data and BSS start at `0x20010000`.
They fit before the stack and avoid the host's linked SRAM ranges.

The ACK payload bytes match the linked guest in every ELF. Each
RP2350 ARM UF2 contains the same flash load bytes as its ELF within
the 4 MiB Pico 2 flash range. The stock and shared SDK host builds
produced identical ELF and UF2 files for both languages in the
I²C peripherals, GPIO peripherals, and shift-register workbenches.
Brickwright loads the ELF. Physical Pico 2 testing is pending.

All 94 wired routes passed with bw-board `9398cf3`, bw-circuit-ui
`38a6d81`, and LabWired `2edfa4d6`. These covered motor, display,
GPIO and sensor fixtures, including Stop and the separate PCF8574
I²C recovery circuit.

```sh
node scripts/verify-crisplib-l293d-firmware.mjs /tmp/pico2/l293d/ack-basic.elf pico2
node scripts/verify-crisplib-pico-i2c-device.mjs hd44780 /tmp/pico2/hd44780/pascal.elf cold-boot-1
node scripts/verify-crisplib-native-stop.mjs pico2 bmp280 ack-pascal /tmp/pico2/bmp280-stop/pascal.elf
node scripts/verify-crisplib-i2c-recovery.mjs pico2 ack-basic /tmp/pico2/pcf8574/ack-basic.elf
```

## ACK EM BASIC and ACK Pascal rebuilds for STC89C52RC

The 92 Intel HEX files use [ACK `559681e`](https://github.com/CrispStrobe/ack/commit/559681efab2e6b0349c1aa2354eebab2e740bcd3)
and [CrispLib `ed571a6`](https://github.com/CrispStrobe/CrispLib/commit/ed571a656945209f839589c627c5b39a8736a597).
CrispLib builds both languages with ACK's native `stc89` target and
the `aslod` Intel HEX writer.
[Per-image revisions and SHA-256 records](../scripts/data/crisplib-native-builds.json)

| Consumer | HEX images | Wired routes | Code flash | Static XRAM from `0x02` | Direct RAM end, exclusive |
| --- | ---: | ---: | ---: | ---: | ---: |
| ACK EM BASIC | 46 | 47 | 3,951–8,132 bytes | 74–176 bytes | `0x50`–`0x7e` |
| ACK Pascal | 46 | 47 | 3,608–7,933 bytes | 56–149 bytes | `0x5a`–`0x7f` |

Each HEX image starts at `0x0000`. Its checksummed records match
the linked code, read-only data, and startup copies of initialized data.
The reset and interrupt vectors jump inside code, and the largest
image uses 8,132 of the chip's 8,192 flash bytes.
[STC89C52RC specifications](https://stcmicro.com/stc/stc89c51rc.html)

The ACK writer checks directly addressed variables and static frames
below `0x80`, keeping them clear of special-function registers.
It limits the end of static XRAM to `0xb0` in the standard profile
or `0xc0` in the polled profile. Static XRAM stays below an EM
stack reserve of at least 48 bytes and 64 bytes, respectively.
The writer rejected builds with deliberately reduced flash, XRAM,
and direct RAM limits.

Uninstrumented builds reproduced both HEX files for L293D, HD44780,
PWM Stop, and the I²C workbench. All 94 wired STC89 routes passed at
22.1184 MHz in 12T mode using bw-board `9398cf3` and
bw-circuit-ui `38a6d81`. The results include Stop behavior and the
separate PCF8574 I²C recovery circuit. Physical board testing is pending.

```sh
node scripts/verify-crisplib-stc89-standalone-gpio.mjs l293d /tmp/stc89/l293d/ack-basic.ihx
node scripts/verify-crisplib-stc89-i2c.mjs hd44780 /tmp/stc89/hd44780/pascal.ihx
node scripts/verify-crisplib-native-stop.mjs stc89c52rc bmp280 ack-pascal /tmp/stc89/bmp280-stop/pascal.ihx
node scripts/verify-crisplib-i2c-recovery.mjs stc89c52rc ack-basic /tmp/stc89/pcf8574/ack-basic.ihx
```

This completes the build inventory for the five native CrispLib
consumers. Each language has 414 images and 470 wired gallery routes
across the ten profiled boards and machines. The inventory records
the actual compiler and SDK used for every image.

## Two MAX7219 matrices on Uno and Nano

[PR #2814](https://github.com/CrispStrobe/brickwright/pull/2814) landed
on the [December app integration branch](https://github.com/CrispStrobe/brickwright/commit/bd179937db37bd4d82ec5380d4ff559ab5bfdd1e).
The Circuit qualification branch carries the five original prebuilt
HEX images and both authored schematics from `eefb4a0b2`. It uses
bw-board `af6f28ca1` for the cascade timing and bw-circuit-ui
`38a6d81e3` for the gallery. The board pin had [passing upstream
qualification](https://github.com/CrispStrobe/bw-board/actions/runs/49651546652)
before adoption.

Open **Circuit → Examples** and search for **Two MAX7219 matrices**.
Choose **Arduino Uno** or **Arduino Nano**, then choose ACK EM BASIC,
CrispBASIC, CrispLogo, Cowgol, or ACK Pascal. In Sim mode, the first
panel shows one pixel in its last row at intensity 4. The second panel
shows two pixels in its first row and one in its last row at intensity 2.

D11 feeds DIN on the first chip. Connect that chip's DOUT to the second
chip's DIN. Both chips receive D13 on CLK and D10 on LOAD. The MAX7219
shifts DOUT on CLK's falling edge so the next chip can sample it on the
rising edge. Both chips latch their register words on LOAD's rising edge.
[MAX7219 datasheet](https://www.analog.com/media/en/technical-documentation/data-sheets/MAX7219-MAX7221.pdf)

All five gallery images now build from the [CrispLib sources and recipes](https://github.com/CrispStrobe/CrispLib/blob/main/docs/avr-spi-device-cards.md#two-max7219-matrices).
Two independent builds reproduced each HEX file byte-for-byte. The wired
replay checks both panels on each of ten Uno/Nano language routes. Ten
more runs with DOUT disconnected check that the near panel keeps its pixels
and the far panel stays in shutdown. The program reports `BUS OK`, or
`BUS-OK` in CrispLogo, in both wiring states because the bus has no readback.

The Code library opens editable source for all five languages and prepares
the matching Circuit. The browser test compiled or interpreted all 40
combinations using the wired GPIO provider across Uno, Nano, Mega, Pico,
ESP8266, micro:bit, STM32F030, and STC89C52RC. It checked the independent
pixel masks and brightness settings on both panels, as well as GPIO release.
The existing five single-panel examples passed the same browser regression.
Both Uno and Nano CrispBASIC firmware exports also rebuilt from edited
library source and displayed the edited mask on the far panel.
All checks used simulation.

```sh
node scripts/verify-crisplib-avr-max7219-chain.mjs
node --test --test-name-pattern='drives two MAX7219|exercises max7219 through' scripts/verify-crisplib-circuit.mjs
```

The [native inventory](../overlay/scratch-gui/static/ack-circuit/native-gallery.json)
records the compiler and library revisions, image hashes, and matching routes.
Brickwright main’s bw-board pin `5eb4ee43` failed the connected-DOUT replay
with the far panel still in shutdown. These results use the qualified pin
`af6f28ca`, which forwards DOUT on CLK’s falling edge. The candidate port
to current bw-board master passed the seven RTC/MAX7219 device tests
and all 20 Uno/Nano replays.
[Engine PR #892](https://github.com/CrispStrobe/bw-board/pull/892)
