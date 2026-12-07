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


### Native ATmega328P SPI and I²C peripherals

The same 16 MHz firmware replays on the Arduino Uno R3 and classic Nano
board models. The fixture uses 5 V for MAX7219, MCP3008 and its reference,
and 3.3 V pull-ups for the I²C devices. The tests use bw-board
`d3143a8a` and bw-circuit-ui `c6bebfa7`.
[Fixture](../overlay/scratch-gui/static/code-examples/crisplib-atmega328p-spi-sensors-bench.json) ·
[Wiring, language examples, source, and build](https://github.com/CrispStrobe/CrispLib/blob/main/docs/atmega328p-spi-sensors.md)

CrispBASIC, CrispLogo and Cowgol each passed two cold boots and a
disconnected MISO run on both board profiles. Every cold boot drove
24 matrix frames, seven ADC frames, and 60 I²C frames. The replay
checked the display rows, ADC codes, light conversion delay, angle
fields, and OLED framebuffer. It also checked I²C clock minima and
NACKs, verified that both SPI selects stayed high during I²C activity,
and confirmed the buses were idle at completion. The MCP3008's longest
conversion interval was 100.25 µs on both boards. Physical-board
testing is deferred.

| Consumer | Uno R3 | Classic Nano | Intel HEX SHA-256 |
| --- | --- | --- | --- |
| CrispBASIC | Pass | Pass | `c310f2dd3191f269fc469dfee550ddec18d12ae3948a61302f458a47776f9478` |
| CrispLogo | Pass | Pass | `3a56bb2f9c58311789f760c6c6cfee5a0e92a0ab606896f19f96773d291ca682` |
| Cowgol | Pass | Pass | `b395c6720059e24ab14ddf83c397ea2c43401ac621c300dd9dfe1406ee49ec6d` |

```sh
node scripts/verify-crisplib-spi-sensors-firmware.mjs /path/to/firmware.hex uno
node scripts/verify-crisplib-spi-sensors-firmware.mjs /path/to/firmware.hex nano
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

### Native Z80 SPI and I²C fixture

In **Circuit → Examples**, search for **CrispLib Z80** and choose a language.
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
