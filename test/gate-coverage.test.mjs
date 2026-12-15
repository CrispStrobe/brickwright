/**
 * A browser gate that CI never runs decays into decoration.
 *
 * THE EVIDENCE THIS RESTS ON (swept 2026-08-27, against a current build, with
 * the servers and PROOF_URL each script expects — so these are not setup
 * failures):
 *
 *   17 scripts/verify-*.mjs are referenced by no workflow. FOUR still pass.
 *   THIRTEEN do not. Two more had already rotted and were repaired that day:
 *   verify-debugger-solo could not get past its first click (a starter overlay
 *   it never dismissed, a textarea the editor stopped being, and two button
 *   titles from a UI model that no longer exists), and verify-labwired-engine
 *   was written and simply never wired in.
 *
 * The failures are not interesting individually — they are stale selectors and
 * expired assumptions, exactly what happens to any check nothing exercises. The
 * structural point is that NOTHING NOTICED. Each one was written to catch a
 * regression its author had just been bitten by, and each stopped being able to.
 *
 * So: a new gate must be wired into a workflow, or listed below as knowingly
 * unwired. The list is a ratchet, not a blessing — it should only ever shrink.
 * Adding to it is a deliberate act that shows up in review; forgetting to wire
 * a gate in is not.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {directlyExecutesPromisifiedGate, directlyExecutesChildProcessGate} from '../scripts/lib/gate-promisified-exec.mjs';
import {stepReferenceProblems} from '../scripts/lib/workflow-step-refs.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

/**
 * Gates that no workflow runs, with their state when this list was made.
 * REMOVE an entry by wiring the gate into .github/workflows/build.yml — after
 * making it pass, which for most of these means bringing it up to the current
 * UI rather than tweaking a selector.
 */
const KNOWN_UNWIRED = {
    // The wired Circuit qualification playbook gives firmware and replay commands.
    // These local checks share the release build and exact supplier inputs.
    'verify-circuit-example-instruments.mjs': 'manual/local: opens authored Circuit gallery cases against a served editor and checks the installed instruments. Takes APP_URL.',
    'verify-crisplib-avr-l293d-gallery.mjs': 'manual/local: served Uno and classic Nano L293D examples. Takes APP_URL and optional consumers.',
    'verify-crisplib-avr-l293d.mjs': 'manual/local: installed AVR simulator with a locally compiled L293D HEX. Takes uno|nano and the HEX path.',
    'verify-crisplib-avr-spi-sensors-gallery.mjs': 'manual/local: served AVR SPI and I²C examples, including --i2c and --snapshots cases. Takes APP_URL and optional consumers.',
    'verify-crisplib-basic-editor-export.mjs': 'manual/local: served CrispBASIC editor exports an LCD firmware project to a given ZIP path. See docs/CRISPLIB-CIRCUIT-QUALIFICATION.md, Editable CrispBASIC firmware projects.',
    'verify-crisplib-basic-editor-roundtrip.mjs': 'manual/local: served CrispBASIC editor exports, compiles with a supplied CLI and reloads Uno or STM32 firmware. See docs/CRISPLIB-CIRCUIT-QUALIFICATION.md, Import a local build onto the same circuit.',
    'verify-crisplib-l293d-firmware.mjs': 'manual/local: installed simulator exercises a locally compiled Pico UF2 or STM32 BIN on a wired L293D.',
    'verify-crisplib-lcd20-firmware.mjs': 'manual/local: installed simulator compares the 20×4 display against the expected text from a supplied Pico UF2 or STM32 BIN.',
    'verify-crisplib-microbit-v2-gallery.mjs': 'manual/local: served micro:bit V2 Circuit examples for all five consumers. Supports GPIO/motor, --spi-sensors, --i2c-peripherals and --snapshots.',
    'verify-crisplib-sensor-snapshots.mjs': 'manual/local: installed simulator checks the target firmware and decoded I²C sensor snapshots. Takes the target, a local image and optional sensor cases.',
    'verify-crisplib-stc89-gallery.mjs': 'manual/local: served STC89C52RC GPIO and motor examples. Takes APP_URL and optional consumers.',
    'verify-crisplib-stm32-gallery.mjs': 'manual/local: served STM32 Circuit examples and native firmware. Takes APP_URL and optional consumers and case switches.',
    'verify-crisplib-stm32-i2c-peripherals.mjs': 'manual/local: installed simulator for an I²C bench. Takes a target-specific image and device, with --faults for the fault replay.',
    'verify-crisplib-stm32-lcd20.mjs': 'manual/local: compatibility entry point for verify-crisplib-lcd20-firmware.mjs; takes the same local image, target and optional first row.',
    'verify-crisplib-stm32-ssd1306.mjs': 'manual/local: installed STM32 simulator checks framebuffer output for a provided BIN on SSD1306 or with --sh1106.',
    'verify-crisplib-via-l293d-gallery.mjs': 'manual/local: served W65C22 L293D examples for Eater and G-Pascal. Takes APP_URL and optional consumers.',
    'verify-crisplib-via-l293d.mjs': 'manual/local: installed 65C02 simulator runs a supplied eater|gpascal ROM on the wired W65C22 motor bench.',
    'verify-llvm-board-gallery.mjs': 'manual/local: served Code gallery runs LLVM board examples against their target hosts. Takes APP_URL.',
    'verify-llvm-console-gallery.mjs': 'manual/local: served Code gallery runs LLVM console examples. Takes APP_URL and its matching LLVM toolchain assets.',
    'verify-code-crispbasic-sdl-arcade-examples.mjs': 'manual/local: served SDL Arcade lessons with an optional compiled runner.',
    'verify-code-crispbasic-sdl-arcade.mjs': 'manual/local: served SDL Arcade route with browser isolation and an optional compiled runner.',
    'verify-code-crispbasic-wasm-builder.mjs': 'manual/local: requires isolated and ordinary app URLs and a CrispBASIC builder endpoint.',
    'verify-code-microbit-tft.mjs': 'manual/local: served micro:bit TFT programs with a compiler endpoint.',
    'verify-code-microbit-wired-tft.mjs': 'manual/local: served micro:bit wired TFT programs with a compiler endpoint.',
    'verify-crispbasic-microbit-wired-tft.mjs': 'manual/local: runs supplied micro:bit TFT firmware with the installed LabWired assets.',
    // Listed 2026-12-09 in the main-green integration (#2609): Code, Controller,
    // Debugger and History gates the stacks added without a workflow step.
    // Wiring each into a browser group (and making it pass there) is follow-up work.
    'verify-code-language-service-browser.mjs': "manual/local: Code IDE-03 JavaScript language services, a focused component proof that builds the CodeMirror wrapper with its packaged provider (Code IDE lane, lanes/2026-12-09-code-ide-language-services.md). Added without a workflow step; on 2026-12-09 at 3998125ae it failed locally after its provider checks (an Enter accepted the completion before the step expecting 'console.lo'), so it needs fixing by its lane before it is wired. `node scripts/verify-code-language-service-browser.mjs`.",
    'verify-code-ack-examples.mjs': "manual/local: Cover missing Code profiles with runnable examples. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-ack-examples.mjs http://127.0.0.1:8617/`.",
    'verify-code-basic-stop.mjs': "manual/local: Cancel stale BASIC runs, builds, exports and ROM loads. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-basic-stop.mjs http://127.0.0.1:8617/`.",
    'verify-code-c-gallery-routes.mjs': "manual/local: Cover missing Code profiles with runnable examples. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-c-gallery-routes.mjs http://127.0.0.1:8617/`.",
    'verify-code-catalog-recovery.mjs': "manual/local: Keep Code Examples usable across catalogue failures and filter changes. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-catalog-recovery.mjs http://127.0.0.1:8617/`.",
    'verify-code-catalog-routing.mjs': "manual/local: Route Code and Circuit examples through their declared targets. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-catalog-routing.mjs`.",
    'verify-code-controller-artwork.mjs': "manual/local: Keep example Controller layouts and SVG uploads with their owners. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-controller-artwork.mjs`.",
    'verify-code-cpcbasic.mjs': "manual/local: Add CPCBasic as an in-app BASIC profile. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-cpcbasic.mjs http://127.0.0.1:8617/`.",
    // The production workflow now exercises two Z80 routes in the example matrix.
    // The screen benchmark and user-supplied Electron ROMs are separate local checks.
    'verify-controller-screen-faces.mjs': "manual/local: run Chromium against a served editor with an existing screenshot directory. "
        + "Use `node scripts/verify-controller-screen-faces.mjs <build URL> <directory> [bugzap.bas]` for C64, CPC and BBC BASIC.",
    'verify-electron-roms.mjs': "manual/local: requires the user's os.rom and basic.rom and a loopback editor. "
        + "Use `ELECTRON_ROMS=<directory> node scripts/verify-electron-roms.mjs http://127.0.0.1:8617/`.",
    'verify-code-example-bench.mjs': "manual/local: Keep Code examples, live circuits and cancellable runs in sync. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-example-bench.mjs`.",
    'verify-code-example-picker-interactions.mjs': "manual/local: Repair Code Examples navigation, routing and failed-load recovery. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-example-picker-interactions.mjs http://127.0.0.1:8617/`.",
    'verify-code-firmware-exports.mjs': "manual/local: Fix authored firmware routing and stale file and USB operations. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-firmware-exports.mjs http://127.0.0.1:8617/`.",
    'verify-code-makecode-exports.mjs': "manual/local: Repair MakeCode import, firmware and game export handoffs. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-makecode-exports.mjs http://127.0.0.1:8617/`.",
    'verify-code-native-ownership.mjs': "manual/local: Cancel obsolete native Code compilers, debuggers and downloads. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-native-ownership.mjs http://127.0.0.1:8617/`.",
    'verify-code-runtime-gaps.mjs': "manual/local: Cover missing Code profiles with runnable examples. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-runtime-gaps.mjs http://127.0.0.1:8617/`.",
    'verify-code-source-file-intake.mjs': "manual/local: Keep Code file imports on the intended machine and retire stale source sessions. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-code-source-file-intake.mjs http://127.0.0.1:8617/`.",
    'verify-controller-widget-layout.mjs': "manual/local: Fix Controller widget gestures, inspector ownership and history. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-controller-widget-layout.mjs http://127.0.0.1:8617/`.",
    'verify-debugger-transport-and-editing.mjs': "manual/local: Fix debugger stepping, firmware intake and inspection controls. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-debugger-transport-and-editing.mjs http://127.0.0.1:8617/`.",
    'verify-history-autosave-safety.mjs': "manual/local: Protect project restores and repair History and autosave controls. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-history-autosave-safety.mjs http://127.0.0.1:8617/`.",
    'verify-kim1-xkim-media.mjs': "manual/local: Keep xKIM media reads and FAT round trips consistent. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-kim1-xkim-media.mjs`.",
    'verify-pdp11-console.mjs': "manual/local: Add the PDP-11 UNIX V7 Controller console and saved disks. Added without a workflow step (2026-12-08/09 stacks); requires a served production build and Chromium. `node scripts/verify-pdp11-console.mjs http://127.0.0.1:8617/`.",
    // Listed 2026-12-07 in the integration batch (#2250): browser and firmware
    // probes added on main and in the batch without a workflow step. Each needs a
    // served build or a locally built firmware image; wiring them is follow-up work.
    'verify-code-ide-browser.mjs': "manual/local: Code IDE journey on the production GUI: authored source, editor commands, Debugger attach and step, and the top bar at 1440/940/768 px. Requires a served build and Chromium. `node scripts/verify-code-ide-browser.mjs http://127.0.0.1:8766/`.",
    'verify-code-source-debug-browser.mjs': "manual/local: C source debugging on the emulated STC12 (local SDCC listing, gutter breakpoint, line steps). Requires a served build with the local SDCC toolchain and Chromium. `node scripts/verify-code-source-debug-browser.mjs URL` (or PROOF_URL).",
    'verify-basic-source-debug-browser.mjs': "manual/local: compiled BBC BASIC (C89) source debugging on the emulated STC89C52RC. Requires a served build with the local SDCC large-model supplement and Chromium. `node scripts/verify-basic-source-debug-browser.mjs URL` (or PROOF_URL).",
    'verify-micropython-source-debug-browser.mjs': "manual/local: MicroPython source debugging under the micro:bit simulator's settrace firmware. Requires a served build and Chromium. `node scripts/verify-micropython-source-debug-browser.mjs URL` (or PROOF_URL).",
    'verify-chip8-pulse-panel.mjs': "manual/local: CHIP-8 Controller pulse panel probe against a served build. Requires Chromium. `node scripts/verify-chip8-pulse-panel.mjs`.",
    'verify-code-pascal-p5-upgrade.mjs': "manual/local: Code Pascal P5 upgrade path against a served build. Requires Chromium. `node scripts/verify-code-pascal-p5-upgrade.mjs`.",
    'verify-code-pascual-export.mjs': "manual/local: built-app Code → Export desktop C project (Pascual), compiled with a host C compiler. Requires a built GUI, Chromium and cc/make. `node scripts/verify-code-pascual-export.mjs packages/scratch-gui/build --results DIR`.",
    'verify-kim1-pascal-source.mjs': "manual/local: KIM-1 Pascal-M source journey with export captured at the download boundary. Requires a served build and Chromium. `node scripts/verify-kim1-pascal-source.mjs`.",
    'verify-kim1-pascal-reopen.mjs': "manual/local: reopening a saved KIM-1 Pascal-M worksheet in Code. Requires a served build and Chromium. `node scripts/verify-kim1-pascal-reopen.mjs`.",
    'verify-circuit-gallery-choices.mjs': "manual/local: Circuit gallery choices against a served build. Requires Chromium. `node scripts/verify-circuit-gallery-choices.mjs http://localhost:8617/`.",
    'verify-crisplib-z80-gallery.mjs': "manual/local: the native Z80 CrispLib programs opened from the Circuit gallery. Requires a served build and Chromium. `node scripts/verify-crisplib-z80-gallery.mjs http://127.0.0.1:8617/`.",
    'verify-crisplib-circuit.mjs': "manual/local: CrispLib Circuit integration probe. Requires the packaged CrispLib circuit assets. `node scripts/verify-crisplib-circuit.mjs`.",
    'verify-crisplib-spi-sensors-firmware.mjs': "manual/local: CrispLib SPI sensor firmware against the simulated parts. Requires a locally built firmware image. `node scripts/verify-crisplib-spi-sensors-firmware.mjs`.",
    'verify-crisplib-bmp-servo-firmware.mjs': "manual/local: CrispLib BMP sensor and servo firmware on the simulated Pico. Requires a locally built UF2. `node scripts/verify-crisplib-bmp-servo-firmware.mjs FIRMWARE.uf2`.",
    'verify-crisplib-gpio-motor-wired.mjs': 'manual/local: wired micro:bit V2, STC89 and Z80 GPIO and motor replays with a supplied native image. See docs/CRISPLIB-CIRCUIT-QUALIFICATION.md.',
    'verify-crisplib-gpio-motor-firmware.mjs': "manual/local: CrispLib GPIO motor firmware on the simulated Pico. Requires a locally built UF2. `node scripts/verify-crisplib-gpio-motor-firmware.mjs FIRMWARE.uf2`.",
    'verify-crisplib-i2c-firmware.mjs': "manual/local: CrispLib I2C firmware scenarios on the simulated Pico. Requires a locally built UF2. `node scripts/verify-crisplib-i2c-firmware.mjs FIRMWARE.uf2 [SCENARIO ...]`.",
    'verify-crisplib-sensor-firmware.mjs': "manual/local: CrispLib sensor firmware on the simulated Pico. Requires a locally built UF2. `node scripts/verify-crisplib-sensor-firmware.mjs FIRMWARE.uf2`.",
    'verify-crisplib-motor-firmware.mjs': "manual/local: CrispLib motor firmware timing per board. Requires a locally built image. `node scripts/verify-crisplib-motor-firmware.mjs pico|pico-sram|arduino-uno|z80-latch|eater6502 FIRMWARE`.",
    'verify-crisplib-via-firmware.mjs': "manual/local: CrispLib W65C22 VIA firmware on the Eater/G-Pascal 6502 maps. Requires a locally built ROM. `node scripts/verify-crisplib-via-firmware.mjs eater|gpascal FIRMWARE.rom`.",
    'verify-crisplib-avr-gpio-peripherals.mjs': 'manual/local: wired AVR peripheral firmware built with the native toolchains.',
    'verify-crisplib-gpio-peripherals.mjs': 'manual/local: replays supplied native shift register, ADC and keypad images by target.',
    'verify-crisplib-microbit-keypad.mjs': 'manual/local: runs a supplied micro:bit V2 keypad HEX in the wired simulator.',
    'verify-crisplib-pico-i2c-device.mjs': 'manual/local: wired Pico and Pico 2 device replays against the selected compiled firmware.',
    'verify-crisplib-avr-i2c-device.mjs': 'manual/local: wired Uno and Nano device replays against the selected compiled firmware.',
    'verify-crisplib-stm32-i2c-device.mjs': 'manual/local: wired STM32F030 and STM32G030 device replays against the selected compiled firmware.',
    'verify-crisplib-microbit-spi-devices.mjs': 'manual/local: wired micro:bit V2 SPI and I²C device replays against the selected compiled firmware.',
    'verify-crisplib-microbit-i2c-sensors.mjs': 'manual/local: wired micro:bit V2 sensor replays against the selected compiled firmware.',
    'verify-crisplib-microbit-i2c-device.mjs': 'manual/local: wired micro:bit V2 device replays against the selected compiled firmware.',
    'verify-crisplib-via-spi-devices.mjs': 'manual/local: wired Eater and G-Pascal SPI and I²C device ROM replays.',
    'verify-crisplib-via-i2c-sensors.mjs': 'manual/local: wired Eater and G-Pascal I²C sensor ROM replays.',
    'verify-crisplib-via-i2c-device.mjs': 'manual/local: wired Eater and G-Pascal I²C device ROM replays.',
    'verify-crisplib-z80-spi-devices.mjs': 'manual/local: wired Z80 SPI and I²C device replays against the selected CP/M program.',
    'verify-crisplib-z80-i2c-sensors.mjs': 'manual/local: wired Z80 I²C sensor replays against the selected CP/M program.',
    'verify-crisplib-z80-i2c-device.mjs': 'manual/local: wired Z80 I²C device replays against the selected CP/M program.',
    'verify-crisplib-stm32-spi-devices.mjs': 'manual/local: wired STM32F030 and STM32G030 SPI and I²C device replays.',
    'verify-crisplib-stm32-i2c-sensors.mjs': 'manual/local: wired STM32F030 and STM32G030 sensor replays against the selected compiled firmware.',
    'verify-crisplib-avr-spi-devices.mjs': 'manual/local: wired Uno and Nano SPI and I²C device replays against the selected compiled firmware.',
    'verify-crisplib-avr-i2c-sensors.mjs': 'manual/local: wired Uno and Nano sensor replays against the selected compiled firmware.',
    'verify-crisplib-pico-i2c-sensors.mjs': 'manual/local: wired Pico and Pico 2 sensor replays against the selected compiled firmware.',
    'verify-crisplib-pico-spi-devices.mjs': 'manual/local: wired Pico and Pico 2 SPI and I²C device replays against the selected compiled firmware.',
    'verify-crisplib-pico-gpio-devices.mjs': 'manual/local: compatibility entry point for the Pico GPIO replays.',
    'verify-crisplib-pico-basic-gpio.mjs': 'manual/local: compatibility entry point for the Pico basic GPIO replays.',
    'verify-crisplib-basic-gpio.mjs': 'manual/local: replay the standalone AVR, Pico, STM32, micro:bit, W65C22, Z80, and STC89 GPIO and PWM firmware against the wired circuit.',
    'verify-crisplib-gpio-devices.mjs': 'manual/local: wired Uno, Nano, Pico, Pico 2, STM32 and micro:bit V2 GPIO device replays against the selected compiled firmware.',
    'verify-crisplib-stc89-i2c.mjs': 'manual/local: STC89 I²C wired replay of a locally built Intel HEX image.',
    'verify-crisplib-stc89-sensors.mjs': 'manual/local: STC89 sensor transactions and fault injection with supplied Intel HEX.',
    'verify-crisplib-retro-servo.mjs': 'manual/local: measures servo pulse timing, shaft travel, and safe output in wired 65C02 and Z80 simulator replays.',
    'verify-crisplib-stc89-sensor-servo.mjs': 'manual/local: replays wired BMP280 snapshots and servo timing on the STC89 simulator.',
    'verify-crisplib-stc89-displays.mjs': 'manual/local: replays wired LCD and OLED firmware on the STC89 simulator.',
    'verify-crisplib-stc89-spi-sensors.mjs': 'manual/local: STC89 SPI and I²C devices, electrical traces and faults with supplied Intel HEX.',
    'verify-crisplib-display-sensor-servo-matrix.mjs': 'manual/local: replays the packaged display, BMP280 and servo firmware across all qualified boards.',
    'verify-crisplib-display-sensor-servo.mjs': 'manual/local: wired display, BMP280 and servo regressions using packaged or locally built firmware.',
    'verify-crisplib-via-i2c.mjs': "manual/local: CrispLib VIA I2C scenarios on the 6502 maps. Requires a locally built ROM. `node scripts/verify-crisplib-via-i2c.mjs eater|gpascal FIRMWARE.rom [SCENARIO ...]`.",
    'verify-crisplib-via-sensors.mjs': "manual/local: CrispLib VIA sensor scenarios on the 6502 maps. Requires a locally built ROM. `node scripts/verify-crisplib-via-sensors.mjs eater|gpascal FIRMWARE.rom [SCENARIO ...]`.",
    'verify-code-esp8266-basic.mjs': 'Manual Code Run, Green Flag and Controller UART qualification. Requires the open-runtime Xtensa compiler endpoint. See services/pybadge-crispbasic/README.md for the invocation.',
    'verify-code-avr-basic.mjs': 'Manual Code Run and green flag check on Nano, Mega and ATmega168P, including capacity refusals. Requires an editor configured for the binary64 AVR GCC compiler service. See services/pybadge-crispbasic/README.md for the invocation.',
    'verify-calliope-basic-firmware.mjs': 'Manual firmware qualification. Requires ARM GNU GCC, binutils, newlib-nano and the pinned LabWired assets. See the Calliope section of docs/WORKBENCH-OWNER-ROADMAP.md.',
    'verify-machine-video-boot.mjs': 'manual/local: launches the real ELKS lesson and verifies video and '
        + 'fullscreen in the built GUI. It downloads the pinned floppy unless ELKS_IMG points to a local copy. '
        + 'Run `node scripts/verify-machine-video-boot.mjs` after building the GUI.',
    // Inherited manual probes audited at 3f1f9a41d6d986027b41bcec9eb29e55ac1d8331.
    // Each entry records purpose, prerequisites, evidence and a real invocation.
    // Listing is not execution credit or current qualification; mandatory gates stay wired.
    'verify-6502-animation-browser.mjs': "manual/local: two complete Controller animation loops and every published 100×64 guest frame. "
        + "Requires served editor, Chromium and the reviewed 65C02 animation media. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, 6502 Animation Lab; introduced by f37945ea92fa418506a1122203b832ffcd1311ba. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-6502-animation-browser.mjs <served-editor-url>`.",
    'verify-ace-kim-machines.mjs': "manual/local: ACE KIM boot, mouse/keyboard input, memory editing and widget removal/re-addition. "
        + "Requires served editor, Chromium and the reviewed ACE KIM BIOS/monitor downloads. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, ACE KIM; introduced by c896b680fcd36a1ecbaa054defb492f59f591ec0. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-ace-kim-machines.mjs <served-editor-url>`.",
    'verify-cad-gallery-workspace.mjs': "manual/local: CAD gallery artwork, workspace defaults/toggles and persistence. "
        + "Requires served editor built with CAD and FPGA, plus Chromium (BW_BROWSER_ENGINE=webkit selects WebKit). "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:126,135. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-cad-gallery-workspace.mjs <served-editor-url>`.",
    'verify-circuit-shift-registers.mjs': "manual/local: Code target switching and simulation driving the wired Circuit LEDs. "
        + "Requires served editor, Chromium and the bundled shift-register lesson. "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:108. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-circuit-shift-registers.mjs <served-editor-url>`.",
    'verify-code-ack-pdp11.mjs': "manual/local: PDP-11 disk setup, Controller cleanup, four ACK languages, downloads and Stop. "
        + "Requires a served editor, Chromium and the original user-supplied UNIX V7 RL02 disk. "
        + "Run `node scripts/verify-code-ack-pdp11.mjs <served-editor-url> <unix_v7_rl.dsk>`. "
        + "See docs/ACK-EXECUTION-QUALIFICATION.md.",
    'verify-code-ack-execution.mjs': "manual/local: ACK firmware, console and DOS guest routes. "
        + "Requires a served editor, Chromium and pinned FreeDOS and CWSDPMI media. The PDP-11 disk setup is covered by its dedicated probe. "
        + "Run `node --import ./scripts/lib/register-gui-scope.mjs scripts/verify-code-ack-execution.mjs <url> <media-dir>`.",
    'verify-logo-cga.mjs': 'manual/local: runs the published Berkeley Logo program on the XT BIOS and checks the edited CGA drawing. '
        + 'Requires BW_BOARD_DIR and the pinned FreeDOS download.',
    'verify-sqlite-live.mjs': 'manual/local: boots the pinned SQLite DOS media and checks the live guest update, query and worksheet export. '
        + 'Requires the four published Media Lab downloads and the installed bw-board package.',
    'verify-cowgol-nano-example.mjs': "manual/local: Cowgol examples, AVR execution and cancellation on Arduino Nano. "
        + "Requires a served editor configured with an AVR Cowgol service because the script checks the Nano POST binding. "
        + "Run `node scripts/verify-cowgol-nano-example.mjs <served-editor-url>`.",
    'verify-direct-freedos-media.mjs': "manual/local: original FreeDOS floppy downloads and command output on XT and AT. "
        + "Requires a served editor, Chromium and live access to the pinned GitHub disk downloads. "
        + "Run `node scripts/verify-direct-freedos-media.mjs <served-editor-url> [xt|at]`.",
    'verify-kim1-cpm65-code.mjs': 'manual/local: assembles and runs Code source inside KIM-1 CP/M-65 on three drive configurations. '
        + 'Requires the three pinned upstream ZIPs. Run `node --import ./scripts/lib/register-gui-scope.mjs scripts/verify-kim1-cpm65-code.mjs <archive-dir>`.',
    'verify-kim1-cpm65-editor.mjs': "manual/local: CP/M-65 text editing, assembly, file listing and execution. "
        + "Accepts the original pinned kim-1-sdshield.zip or loads the pinned development image with --hosted. "
        + "Run `node --import ./scripts/lib/register-gui-scope.mjs scripts/verify-kim1-cpm65-editor.mjs <kim-1-sdshield.zip|--hosted>`.",
    'verify-kim1-tiny-basic.mjs': "manual/local: KIM-1 Tiny BASIC firmware launch, keyboard input, fullscreen and Stop. "
        + "Requires a served editor, Chromium and access to the remote firmware used by the Machines catalog. "
        + "Run `node scripts/verify-kim1-tiny-basic.mjs <served-editor-url>`.",
    'verify-code-console-browser.mjs': "manual/local: rendered Python/JavaScript input, Stop, sequential replies and restart. "
        + "Requires served editor with its worker runtimes and Chromium (BW_BROWSER_ENGINE=webkit selects WebKit). "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:134. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-code-console-browser.mjs <served-editor-url>`.",
    'verify-code-conversion-matrix.mjs': "manual/local: all eight two-way Code languages and all 56 directed language switches. "
        + "Requires served editor and Chromium (BW_BROWSER_ENGINE=webkit selects WebKit); leave BW_SKIP_LANGUAGE_PAIRS unset for the full form. "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:132,138. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-code-conversion-matrix.mjs <served-editor-url>`.",
    'verify-code-device-languages.mjs': "manual/local: machine-filtered tabs, retained drafts, BASIC profiles, three Pico interpreters and saved/reopened filesystem state. "
        + "Requires served editor, Chromium and the reviewed Pico UART firmware downloads. "
        + "Evidence: docs/LANGUAGE-DEVICE-MATRIX-PLAN.md, Code when a machine is selected; latest script change d04e0a0d96c14cdb44e1ecefd5532c1c0064cd65. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-code-device-languages.mjs <served-editor-url>`.",
    'verify-code-language-readback.mjs': "manual/local: authored Code readback, conversion to blocks and unsupported-source refusal without project replacement. "
        + "Requires served editor and Chromium (BW_BROWSER_ENGINE=webkit selects WebKit). "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:129,132. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-code-language-readback.mjs <served-editor-url>`.",
    'verify-code-riscv-basic.mjs': 'manual/local: CrispBASIC RISC-V examples and Controller execution. '
        + 'Requires assembled editor, Chromium and the hosted RISC-V toolchain. '
        + 'Run `node scripts/verify-code-riscv-basic.mjs <served-editor-url>`.',
    'verify-code-calliope-basic.mjs': 'manual/local: Calliope mini 1.x BASIC Run, UART echo, P3, machine switch and firmware target rejection. '
        + 'Requires a LabWired editor build configured with the Calliope compiler and its ARM GNU toolchain. '
        + 'Run `node scripts/verify-code-calliope-basic.mjs <served-editor-url> <compiler-url>`.',
    'verify-code-firmware-vdu.mjs': 'manual/local: native firmware graphics, serial and Stop through Controller. '
        + 'Requires both ARM BASIC endpoints, LabWired and Chromium. Run with a served preview URL, '
        + 'adding `--sdl` for a cross-origin isolated preview.',
    'verify-code-pybadge-basic.mjs': 'manual/local: BASIC source and PyBadge simulator with the configured compiler. '
        + 'Requires assembled editor, Chromium, LabWired assets and the PyBadge compiler. '
        + 'Run `node scripts/verify-code-pybadge-basic.mjs <served-editor-url> <compiler-url>`.',
    'verify-crispbasic-pybadge-firmware.mjs': 'manual/local: PyBadge SDK firmware and simulated board behavior. '
        + 'Requires the pinned production LabWired assets and the PyBadge SDK toolchain. '
        + 'Run `node scripts/verify-crispbasic-pybadge-firmware.mjs <output-directory>`.',
    'verify-crispbasic-pybadge-tft.mjs': 'manual/local: PyBadge BASIC drives the simulated SPI display and keeps UART alive. '
        + 'Requires the pinned production LabWired assets and the PyBadge SDK toolchain. '
        + 'Run `node scripts/verify-crispbasic-pybadge-tft.mjs`.',
    'verify-code-machine-choices.mjs': "manual/local: on-demand CP1/CARDIAC tabs and the live hosted RISC-V GCC compile/run route. "
        + "Requires served editor, Chromium and a reachable hosted compiler; this is not an offline compiler fixture. "
        + "Evidence: introduced by dc7042973689084e5e43571ac5fe272234512fec; hosted response and UART assertions remain in the script. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-code-machine-choices.mjs <served-editor-url>`.",
    'verify-code-machine-menu.mjs': "manual/local: Code overflow, machine menu names and keyboard launch of CP1. "
        + "Requires served editor and Chromium (BW_BROWSER_ENGINE=webkit selects WebKit). "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:124. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-code-machine-menu.mjs <served-editor-url>`.",
    'verify-compact-editor-menus.mjs': "manual/local: help/unread controls, Stage transitions and language/machine menus. "
        + "Requires served editor and Chromium (BW_BROWSER_ENGINE=webkit selects WebKit). "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:138. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-compact-editor-menus.mjs <served-editor-url>`.",
    'verify-controller-machine-io.mjs': "manual/local: Controller Linux commands, pane switching, CP/M Sieve and current-Code execution. "
        + "Requires served editor, Chromium, reviewed machine media and the CP/M compiler route; BW_CPM_TEST_COMPILER can select an explicit test compiler endpoint. "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:117,131,135. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-controller-machine-io.mjs <served-editor-url>`.",
    'verify-dos-forth-machines.mjs': "manual/local: F83/VolksForth launch, notices, interactive word definition and output 49. "
        + "Requires served editor, Chromium and the checksum-pinned DOS COM downloads. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, F83 and VolksForth; introduced by 86447961d09263d5e1afb0652f59a753433af8e6. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-dos-forth-machines.mjs <served-editor-url>`.",
    'verify-editor-overflow-style.mjs': "manual/local: overflow interaction across Blocks, Code, Circuit, Robots, CAD and FPGA. "
        + "Requires served editor built with CAD and FPGA, plus Chromium. "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:116,135. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-editor-overflow-style.mjs <served-editor-url>`.",
    'verify-firmware-cardiac-browser.mjs': "manual/local: CARDIAC deck execution and Controller widget movement/removal/re-addition. "
        + "Requires served editor and Chromium. "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:135. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-firmware-cardiac-browser.mjs <served-editor-url>`.",
    'verify-imported-machine-profiles.mjs': "manual/local: imported machine firmware, x86 CGA output/fullscreen and Controller keyboard delivery. "
        + "Requires served editor and Chromium; the script constructs its own small firmware fixtures. "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:154. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-imported-machine-profiles.mjs <served-editor-url>`.",
    'verify-kim1-cpm65-machines.mjs': "manual/local: invalid ZIP refusal and boot/DIR/Stop for all three CP/M-65 drive interfaces. "
        + "Requires served editor, Chromium and local reviewed kim-1-sdcard.zip, kim-1-sdshield.zip and kim-1-k1013.zip files. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, CP/M-65; introduced by 1d916394151b6ce935fb10120ef04174c204b3c8. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-kim1-cpm65-machines.mjs <served-editor-url> <reviewed-cpm65-zip-directory>`.",
    'verify-kim1-library-machines.mjs': "manual/local: KIM-4 RAM, K-1008 graphics, programmable memory card and both storage interfaces. "
        + "Requires served editor, Chromium and reviewed lesson media; omit --storage-only to exercise the complete script. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, KIM-1 expansion demos; latest script change 36336c1ecd7fdb02f18afcdee2ffb74d5f7db823. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-kim1-library-machines.mjs <served-editor-url>`.",
    'verify-kim1-xkim-machines.mjs': "manual/local: xKIM clock, file reads, Intel HEX save/reload, ZIP export and FAT image save/remount. "
        + "Requires served editor, Chromium and a locally built xKIM ROM; supply a compatible FAT image and output path for the image branch. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, Corsham xKIM; latest script change 37a1b4111951a3c71cb0dd9964d03f56f29f5b5a. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-kim1-xkim-machines.mjs <served-editor-url> <xkim-rom> <fat-image> <saved-image-path>`.",
    'verify-kim1-xkim-timer.mjs': "manual/local: xKIM timer protocol and none/IRQ/NMI guest interrupt checks. "
        + "Requires served editor, Chromium, locally built xKIM ROM and Media Lab TIMER.HEX. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, Corsham xKIM; introduced by f3972355dc8ce74b327f1959133ef5ed2c646dfd. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-kim1-xkim-timer.mjs <served-editor-url> <xkim-rom> <TIMER.HEX>`.",
    'verify-machine-library-launch.mjs': "manual/local: library launches, Controller output, active locale, Night Light reseating and Circuit zoom. "
        + "Requires served editor, Chromium and reviewed machine media; leave BW_SKIP_ZOOM unset for the full form. "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:101,139,153,169,172. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-machine-library-launch.mjs <served-editor-url>`.",
    'verify-minix-browser.mjs': "manual/local: MINIX boot/login, keyboard/fullscreen and shell directory/command output. "
        + "Requires served editor, Chromium, the reviewed MINIX 2.0.4 floppy and bundled AT BIOS. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, MINIX 2.0.4; introduced by 7b1b1b9a88c694e1c48d07a04fb555edaa766764. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-minix-browser.mjs <served-editor-url>`.",
    'verify-native-sieve-machines.mjs': "manual/local: native 386 Sieve Stop/rerun, UART totals and guest halt. "
        + "Requires served editor, Chromium and the reviewed MIT native Sieve binary. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, TOPBENCH and Native 386 Sieve; introduced by 63521e8664bf5a80f2f87c8b648e132c2e25a641. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-native-sieve-machines.mjs <served-editor-url>`.",
    'verify-pc-firmware-browser.mjs': "manual/local: virtual PC firmware, Controller displays, compatible wired/virtual Blink and local binary/386 BIOS boot. "
        + "Requires served editor, Chromium, reviewed machine firmware and the tracked i8086 CGA demo ROM. "
        + "Evidence: introduced by 44fe96ea224a57dd2e37f78dd85dd3489a9bb1f5; latest script change c1858de36b47cfea490b4563d6262e6577aa2000. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-pc-firmware-browser.mjs <served-editor-url>`.",
    'verify-pico-basic-hardware.mjs': "manual/local: downloaded Pico UF2 identity and Code/Controller serial controls through a scripted Web Serial adapter. "
        + "Requires served editor, Chromium and the reviewed Pico firmware download; this script does not exercise a physical Pico. "
        + "Evidence: docs/LANGUAGE-DEVICE-MATRIX-PLAN.md:103-125 explicitly distinguishes this browser adapter from real UF2 emulation and open physical UART qualification; introduced by c417fd8982d9ecfe2c988724c6fe331a69e2df46. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-pico-basic-hardware.mjs <served-editor-url>`.",
    'verify-retro-6502-browser.mjs': "manual/local: wired LCD/video, Microsoft BASIC and Tali Forth input, KIM-1 transition and Scratch Stage ownership. "
        + "Requires served editor, Chromium and bundled 6502 ROMs/lessons. "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:130,165. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-retro-6502-browser.mjs <served-editor-url>`.",
    'verify-tali-framebuffer-browser.mjs': "manual/local: Tali definitions/VIA I/O, all 2,048 framebuffer pixels and dictionary persistence across Controller views. "
        + "Requires served editor, Chromium and the reviewed Tali Forth framebuffer ROM. "
        + "Evidence: docs/MEDIA-LAB-LIBRARY-ROADMAP.md, Tali Forth 2 with framebuffer; introduced by 1930d358defa6c1fe324ab38d54479d8b124ff98. "
        + "No hosted/current-browser qualification was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-tali-framebuffer-browser.mjs <served-editor-url>`.",
    'verify-x86-debugger-picker.mjs': "manual/local: 8086/80286/80386 debugger BIOS launch, Controller video and fullscreen. "
        + "Requires served editor, Chromium and bundled BIOS assets. "
        + "Evidence: docs/WORKBENCH-OWNER-ROADMAP.md:154. "
        + "The cited record documents the local probe scope or historical run; no hosted/current-browser qualification was observed for this script in this audit. "
        + "Run `node scripts/verify-x86-debugger-picker.mjs <served-editor-url>`.",
    'verify-sim-floor-contact.mjs': 'retained historical bw.9 scalar-output reader, not executed by current CI. It binds the historical manifest engine integrity to the checkout pin and rejects a later engine pin; run it only in the matching historical source/pin checkout against its retained original eight-case output. Current affected-engine qualification executes scripts/verify-sim-floor-contact-current.mjs in test/bw-sim-sarrus-lift.test.mjs, including missing-case rejection. The source-equivalence check in test/sim-engine-admission.test.mjs does not execute this historical reader or qualify its retained outputs.',
    'verify-multi-board-radio.mjs': 'manual/local: frames the pinned MakeCode micro:bit and Calliope mini simulators side by side through scripts/makecode/host.html and checks the radio relay and motor report (A held, B held, relay cut). It drives the host pages and message protocol from a plain page, not the built app, so it does not show the React pane; test/multi-board-radio-pair.test.mjs covers the per-board compile it loads. Not wired: it needs both served simulator trees and has no reading in browser-gate-readings.json yet',
    'verify-makecode-assets-roundtrip.mjs': 'opt-in live external editor qualification: imports the GUI-exported duplicate-animation .mkcd into arcade.makecode.com, edits Assets through native controls and returns its PNG to Brickwright. Routine CI must not depend on a mutable external editor/network. Passed four journeys against Arcade4.1.25/PXT13.1.23, zero final page errors, on2026-10-07. Run the wired verify-arcade-animation-resource-browser.mjs first, then node scripts/verify-makecode-assets-roundtrip.mjs --input test-results/arcade-animation-resource-browser/animation-duplicate-libraries.mkcd --out test-results/makecode-assets-roundtrip/current.json --bw-url http://localhost:8617/. The offline native-envelope tests and existing Arcade GUI export/reimport gates remain mandatory.',
    'verify-arcade-background-corpus.mjs': 'manual/local: reads programs from the private MakeCode corpus (CrispStrobe/brickwright-firmware-private compat-corpora/makecode/arcade, set BW_ARCADE_CORPUS or check it out beside this repo); the corpus is test data that is never committed here, so CI cannot reach it. Ported from the parked WIP (open task F3); passed against that corpus on main 2026-10-07.',
    'verify-arcade-lazy-value-corpus.mjs': 'manual/local: reads programs from the private MakeCode corpus (CrispStrobe/brickwright-firmware-private compat-corpora/makecode/arcade, set BW_ARCADE_CORPUS or check it out beside this repo); the corpus is test data that is never committed here, so CI cannot reach it. Ported from the parked WIP (open task F3); passed against that corpus on main 2026-10-07.',
    'verify-arcade-literal-image-corpus.mjs': 'manual/local: reads programs from the private MakeCode corpus (CrispStrobe/brickwright-firmware-private compat-corpora/makecode/arcade, set BW_ARCADE_CORPUS or check it out beside this repo); the corpus is test data that is never committed here, so CI cannot reach it. Ported from the parked WIP (open task F3); passed against that corpus on main 2026-10-07.',
    'verify-arcade-nested-array-corpus.mjs': 'manual/local: reads programs from the private MakeCode corpus (CrispStrobe/brickwright-firmware-private compat-corpora/makecode/arcade, set BW_ARCADE_CORPUS or check it out beside this repo); the corpus is test data that is never committed here, so CI cannot reach it. Ported from the parked WIP (open task F3); passed against that corpus on main 2026-10-07.',
    'verify-arcade-optional-corpus.mjs': 'manual/local: reads programs from the private MakeCode corpus (CrispStrobe/brickwright-firmware-private compat-corpora/makecode/arcade, set BW_ARCADE_CORPUS or check it out beside this repo); the corpus is test data that is never committed here, so CI cannot reach it. Ported from the parked WIP (open task F3); passed against that corpus on main 2026-10-07.',
    'verify-arcade-projectile-corpus.mjs': 'manual/local: reads programs from the private MakeCode corpus (CrispStrobe/brickwright-firmware-private compat-corpora/makecode/arcade, set BW_ARCADE_CORPUS or check it out beside this repo); the corpus is test data that is never committed here, so CI cannot reach it. Ported from the parked WIP (open task F3); passed against that corpus on main 2026-10-07.',
    'verify-arcade-reference-array-corpus.mjs': 'manual/local: reads programs from the private MakeCode corpus (CrispStrobe/brickwright-firmware-private compat-corpora/makecode/arcade, set BW_ARCADE_CORPUS or check it out beside this repo); the corpus is test data that is never committed here, so CI cannot reach it. Ported from the parked WIP (open task F3); passed against that corpus on main 2026-10-07.',
    'verify-spike-code-guest-browser.mjs': 'manual/local: requires our locally compiled program-capable ARM guest, '
        + 'a pinned local Renode package, proof driver and GUI build. Seven Code/web-presence checks exercise '
        + 'the real guest through a semantic test transport; receipts must stay private. Source compiler/session '
        + 'and broker checks run in CI. See docs/SPIKE-FIRMWARE-PROGRAMS.md; this is not a Tauri ACL proof.',
    'verify-spike-renode-arena-browser.mjs': 'manual/local: requires an immutable locally built own ARM demo, '
        + 'a pinned Renode package and the compiled tools/renode-arena-proof driver. Execution receipts stay '
        + 'in the private evidence repo. Five real-guest production GUI checks passed; see docs/SPIKE-ARENA.md '
        + 'for the staging/build commands and BW_RENODE_ARENA_PROOF_DRIVER. This transport proof does not '
        + 'replace the wired Tauri webview boundary gates.',
    'verify-i80386-doom-real-browser.mjs': 'manual/local: requires exact external FreeDOS 1.4 '
        + 'floppy and rights-cleared short-demo Doom HDD. It checks Chromium Widgets physical keyboard, '
        + 'a nontrivial 320x200 guest and visible canvas frame, then the 24-gametic timedemo result and C: prompt. '
        + 'Run with DOOM_FREEDOS_IMAGE and DOOM_SHORT_HDD after building the GUI; routine CI has no licensed media.',
    'verify-i80386-freedos-real-browser.mjs': 'manual/local: real FreeDOS 1.4 acceptance in a browser. '
        + 'CANNOT run in CI, and this is the script\'s own contract rather than a judgement about it — it '
        + 'throws immediately unless FREEDOS_IMAGE and FREEDOS_HDD point at local media, and its header says '
        + 'those images "stay outside this repo". Its expected hashes also bind it to one qualified image, one '
        + 'generated type-1 HDD and a fixed viewport, so a CI-fetchable substitute would not satisfy it. '
        + 'Run `FREEDOS_IMAGE=/path/to/x86BOOT-1200.img FREEDOS_HDD=/path/to/type1-hdd.img '
        + 'npm run verify:i80386-freedos-real-browser`.',
    'verify-soft-core-synth.mjs': 'manual/local + network: sends the PicoRV32 soft-core example through the '
        + 'LIVE hosted Gowin flow (Yosys -> nextpnr -> gowin_pack) and asserts a real Tang Nano 20K bitstream '
        + 'comes back — ~170s of place-and-route against synth.crispstro.be, which routine CI must not depend '
        + 'on (it self-skips exit 2 when the service is unreachable). The example\'s shape and its tab call path '
        + 'are gated offline by test/fpga-soft-core.test.mjs, and that it is reachable in a real browser by a '
        + 'check folded into the wired scripts/verify-fpga-surface.mjs. Run `node scripts/verify-soft-core-synth.mjs`.',
    // NO FPGA ENTRY REMAINS. verify-fpga-builder.mjs left on 2026-09-23, the
    // second of the two to go, and it is the more delicate departure: its FULL
    // form qualifies the exact deployable candidate against the LIVE hosted
    // synthesis service, and that cannot run in routine CI. What is wired is
    // FPGA_SKIP_SYNTH=1, which omits the synthesis round trip and the
    // demo-circuit journey — so the job runs a REDUCED form of this gate, and
    // its step is named "NO synthesis; not the release receipt" so the reduction
    // travels with it instead of living in a list nobody reads at release time.
    //
    // Running it reduced still beats not running it, because an unrun gate rots:
    // this one had, and the rot was exactly the shape its own header warns about.
    // `following-sibling::details[2]` from the Verilog heading no longer found
    // the canvas (the page grew sections above it) and resolved to two <summary>
    // elements at once; then an unconditional click on a disclosure that ships
    // OPEN shut it, and the gate timed out on a canvas it had hidden itself; and
    // the RAM checks drove a toolbar button with a testid that existed in no file
    // but that one — RAM is a palette item now. All three were repaired against
    // the flag-on artifact of b910ef07a, where the reduced form passes 5 checks,
    // and the Verilog check was falsified by asking for a wire name the design
    // does not have (the first attempt, swapping `&` for `|` inside the regex,
    // PASSED — `|` is alternation, so the mutant pattern still matched; a
    // mutation that cannot fail proves nothing about the check).
    //
    // verify-fpga-surface.mjs LEFT this list on 2026-09-22: the follow-up its own
    // entry named — "wiring a dedicated flag-on browser job" — is now the
    // `fpga-surface` job in build.yml, which builds flag-on (with @yowasp/yosys,
    // which flag-on webpack resolves for real) and runs the drive with
    // BW_FPGA_REQUIRE_SURFACE=1, so the script's flag-off SKIP cannot make it a
    // green check that proves nothing. Evidence it is not decoration, all against
    // the flag-on github-pages artifact of a83ce3c27: 19 checks pass; with the
    // FPGA tab locator mutated to match nothing the job's mode exits 1 naming the
    // tab while the manual mode still exits 0 SKIP; and with the circuit never
    // built, grading cannot pass and the drive goes red. The list shrank, which
    // is the only direction it is allowed to move.
    //
    // Before that entry this was empty, and both entries that were briefly here
    // on 2026-09-03 were WRONG:
    //
    //   smoke-debugger.mjs — recorded as "runs nowhere". It has run on EVERY build since it was
    //     written, through `npm run smoke:debugger`, exiting 2 for want of sdcc and being
    //     downgraded to a warning. `runInvokesGate` could not see an npm ALIAS, so widening this
    //     inventory manufactured a false orphan in the list built to prevent decay. bw-ci caught
    //     it. Alias resolution below closes the blind spot; build.yml now supplies sdcc and the
    //     stc-compiler checkout so the step exercises the debugger instead of announcing it cannot.
    //   oracle-simavr.mjs — not a gate at all. Its header: "Optional local oracle runner. The GPL
    //     simulator is never bundled or linked." Reclassified below, not listed here.
    //
    // An entry here is a gate nothing runs. Adding one is a deliberate act that shows up in
    // review; being WRONG about one sends the next reader to do work already done.
    // Added unwired by their authors on 2026-12-02/03 (commits named per entry) and
    // recorded here on 2026-12-04 so the inventory is honest; each still wants wiring.
    // The browser-free ones fetch pinned media over the network, which no CI job does today.
    'verify-6502-firmware.mjs': "manual/local: Animation Lab, Tali Forth (and its recovery worksheet), KIM-1 Tiny BASIC and ACE KIM firmware through the Machines runner, without a browser. "
        + "Requires the locked root dependencies and network access to the published Machines firmware. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, Browser-free 6502 firmware workloads; introduced by 6086cf6ff. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-6502-firmware.mjs [route …]`.",
    'verify-8086-rom-presets.mjs': "manual/local: all ten functional 8086 ROM presets (CGA, VGA, Hercules, EGA, serial, keyboard, timer, GPIO), without a browser. "
        + "Requires the locked root dependencies. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, 8086 ROM presets; introduced by 399ba2582. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-8086-rom-presets.mjs [preset …]`.",
    'verify-8bit-machines.mjs': "manual/local: seven Z80 and 6502 machine routes (CP/M Workbench, BBC BASIC serial/TMS9918, CP/M zForth, MC6850, 6502 video and Microsoft BASIC), without a browser. "
        + "Requires Node 22.15+, the locked root dependencies and the published Machines media. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, Browser-free Z80 and 6502 machine checks; introduced by 71b8e99c5. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-8bit-machines.mjs [route …]`.",
    'verify-calliope-pseudocode-examples.mjs': "manual/local: Calliope mini Pseudocode examples from the Code picker and their exact output. "
        + "Requires a served editor and Chromium. "
        + "Evidence: introduced by e0d06eadf (test/calliope-pseudocode-examples.test.mjs covers the catalog without a browser). "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-calliope-pseudocode-examples.mjs <served-editor-url>`.",
    'verify-code-cowgol-applications.mjs': "manual/local: Cowgol Wasm application examples compiled from Code and run in Controller: console output, pixels, downloads, diagnostics and Stop. "
        + "Requires a served editor, Chromium and a Cowgol application compile endpoint. "
        + "Evidence: docs/LANGUAGE-DEVICE-MATRIX-PLAN.md, Cowgol applications; introduced by 950c1d3e2. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-code-cowgol-applications.mjs <served-editor-url> <cowgol-compile-endpoint>`.",
    'verify-code-cowgol-hosted.mjs': "manual/local: hosted Cowgol lessons per machine and compiler profile (DOS 8086/386, RV32, Eater 6502, AVR boards) with observable output. "
        + "Requires a served editor built with hosted Cowgol enabled, Chromium and the hosted Cowgol service. "
        + "Evidence: docs/LANGUAGE-DEVICE-MATRIX-PLAN.md, Cowgol batch; introduced by b98641768. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-code-cowgol-hosted.mjs <served-editor-url> [machine …]`.",
    'verify-dos-guests.mjs': "manual/local: the hosted PC/XT and 386 DOS guest routes (Logo, MikeOS, GW-BASIC, MINIX, ELKS, SvarDOS and the rest) through the Machines loader, without a browser. "
        + "Requires the locked root dependencies and network access to the pinned guest archives; the Logo route also needs BW_LOGO53_ARCHIVE. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, Browser-free PC/XT and 386 checks; introduced by 8f0801a34. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-dos-guests.mjs [guest …]`.",
    'verify-dos-languages.mjs': "manual/local: six catalog DOS language launches (fe Lisp, partcl, zForth, uBASIC, F83, VolksForth) through the DOS Console runner, without a browser. "
        + "Requires the locked root dependencies and the published Machines media. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, Browser-free DOS language checks; introduced by 8ca1364a3. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-dos-languages.mjs [language …]`.",
    'verify-kim1-expansions.mjs': "manual/local: five KIM-1 expansion tapes (RAM, K-1008 video, memory card, SPI SD, Corsham) on the production circuit device, without a browser. "
        + "Requires the locked root dependencies and the pinned Machines tapes and expansion images. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, Browser-free KIM-1 expansion checks; introduced by aad72bf1d. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-kim1-expansions.mjs [expansion …]`.",
    'verify-minix-native-cc.mjs': "manual/local: MINIX native C compile and run on the AT Controller route from the prepared compiler disk, without a browser. "
        + "Requires the locked root dependencies and the original user-supplied MINIX publisher image. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, Browser-free MINIX native C check; introduced by 4876c6f28. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-minix-native-cc.mjs <hd-64MB.img.gz|minix204.img>`.",
    'verify-native-benchmarks-cli.mjs': "manual/local: ELKS, SvarDOS and native 386 benchmark workloads (Sieve with Stop, TOPBENCH, Whetstone) on the Benchmarks engine, without a browser. "
        + "Requires Node 22.15+, the locked root dependencies and the verified benchmark assets. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, Browser-free native 386 benchmarks; introduced by 21763721c. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-native-benchmarks-cli.mjs [workload …]`.",
    'verify-pdp11-gallery.mjs': "manual/local: all 48 UNIX V7 Code gallery sources compiled with the packaged ACK and run in the production PDP-11 worker, without a browser. "
        + "Requires the locked root dependencies and the hosted V7 kit (--hosted) or the original user-supplied RL02 disk. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, Browser-free UNIX V7 Code gallery; introduced by b91064f4a. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-pdp11-gallery.mjs --hosted|<unix_v7_rl.dsk> [language|example-id …]`.",
    'verify-pico-linux-machines.mjs': "manual/local: Pico BASIC interpreters, the Linux snapshot and the two-disk xv6 guest through the Machines loader and Controller terminal transport, without a browser. "
        + "Requires Node 22.15+, the locked root dependencies and the pinned Machines media. "
        + "Evidence: docs/MACHINE-ROUTE-QUALIFICATION.md, Browser-free Pico BASIC and Unix guest checks; introduced by a76a9c513. "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-pico-linux-machines.mjs [route …]`.",
    'verify-stm32f030-c-serial.mjs': "manual/local: STM32F030 C starter examples compiled by the hosted compiler and their serial output in Controller. "
        + "Requires a served editor, Chromium and the hosted STC compiler service. "
        + "Evidence: introduced by e0d06eadf (test/stm32f030-c-starters.test.mjs covers the fixture images without a browser). "
        + "No hosted/current qualification run was observed for this script; the source/history establishes its scope, not a passing run. "
        + "Run `node scripts/verify-stm32f030-c-serial.mjs <served-editor-url>`.",
    'verify-cad-fasteners.mjs': 'manual/local (added 2f2a25f00, 2026-11-18): drives the embedded CAD tab of a served GUI (PROOF_URL, default http://127.0.0.1:8150/) in Chrome at the macOS app path (BW_BROWSER_EXECUTABLE overrides) and imports createPresetDocument/screwVariant from a built sibling CAD checkout (CAD_CHECKOUT, default ../circuit-cad-engine-work). Checks screw head/point parameters, exact Undo and trusted touch without a model edit. CI has neither the CAD checkout dist nor that browser path, so it is not wired; its only recorded pass is the local qualification in docs/ROBOT-CAD-EDITOR-PARITY.md, and it has no reading in browser-gate-readings.json.',
    'verify-editor-trackpad.mjs': 'manual/local (added 65463f90c, 2026-11-17): headless WebKit against a served GUI (PROOF_URL, default http://127.0.0.1:8150/) for Blocks wheel/pinch through the native input contract and CAD editing after simulation Stop. The native AppKit trackpad routing it accompanies is checked separately on the Mac; the recorded pass ("nine real-GUI input checks") is in docs/evidence/2026-11-17-quasar-workpiece-cycle.md. Not wired: no CI job serves the GUI for it and it has no reading in browser-gate-readings.json.',
    'verify-quasar-coupling.mjs': 'manual/local (added 695203c6f, reworked 65463f90c, 2026-11-17): couples the packaged quasar.sb3 circuit to the CAD geometry/physics dist of a sibling CAD checkout (argv[2], default ../brickwright-cad) and runs the three-stage press cycle. CI has no built CAD checkout, so it is not wired; its recorded pass ("three complete cycles") is docs/evidence/2026-11-17-quasar-workpiece-cycle.md. The CI-run cad-robot project verifiers cover the archive bytes, not this coupled trajectory.',
};

const workflowTexts = readdirSync(path.join(ROOT, '.github/workflows'))
    .filter(f => f.endsWith('.yml'))
    .map(f => readFileSync(path.join(ROOT, '.github/workflows', f), 'utf8'));

// Only shell in a step's `run:` value executes. A gate name in a comment,
// step name, environment value, or `echo` must not make an orphaned gate look
// protected. This intentionally supports the small YAML subset GitHub Actions
// uses for run scalars without adding a production YAML dependency to the test.
const workflowRunScalars = text => {
    const lines = text.split('\n');
    const scalars = [];
    for (let index = 0; index < lines.length; index++) {
        const match = lines[index].match(/^(\s*)(?:-\s*)?run:\s*(.*)$/);
        if (!match) continue;
        const [, indent, value] = match;
        if (value && !/^[|>][-+]?\s*(?:#.*)?$/.test(value)) {
            scalars.push(value);
            continue;
        }
        const block = [];
        while (index + 1 < lines.length) {
            const next = lines[index + 1];
            if (!next.trim()) {
                block.push('');
                index++;
                continue;
            }
            const nextIndent = next.match(/^\s*/)[0].length;
            if (nextIndent <= indent.length) break;
            block.push(next.slice(indent.length + 1));
            index++;
        }
        scalars.push(block.join('\n'));
    }
    return scalars;
};

const shellQuote = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Exec wrappers count as running the gate. `xvfb-run -a dbus-run-session -- node scripts/x.mjs`
// runs x.mjs; without this the e2e harness read as orphaned for seven hours while CI was
// executing it on every push that touched its paths. The list is a WHITELIST, not a free prefix:
// the strictness exists so a gate named in an `echo` cannot look protected, and `echo` is not a
// wrapper. Each token must be a wrapper name, a flag, `--`, or a timeout duration.
const WRAPPERS = '(?:xvfb-run|dbus-run-session|timeout|env|nice|stdbuf|setsid|--|-{1,2}[A-Za-z0-9-]+|\\d+[smh]?)';
// Node's module preload precedes the entry script; it does not replace it.
const NODE_IMPORTS = `(?:--import(?:=|\\s+)(?:"[^"]+"|'[^']+'|[^\\s]+)\\s+)*`;
const runInvokesGate = (run, gate) => run.includes(`scripts/${gate}`) && new RegExp(
    `(?:^|[;&|]\\s*)\\s*(?:[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|[^\\s]+)\\s+)*` +
    `(?:${WRAPPERS}\\s+)*` +
    `node\\s+${NODE_IMPORTS}(?:\\./)?scripts/${shellQuote(gate)}(?=\\s|$)`,
    'm'
).test(run);
const workflowRuns = workflowTexts.flatMap(workflowRunScalars);
// A gate is exercised either by a workflow `run:` OR by a test file, because CI runs the whole
// Node suite. Widening the inventory past `verify-*` surfaced `oracle-trace` and
// `oracle-differential`, which ARE exercised — through tests — and calling them "unwired" would
// have been false. The distinction that matters is exercised-by-something versus run-by-nothing:
// `smoke-debugger` and `oracle-simavr` are referenced by no test and no workflow at all.
//
// Comment-stripped, so a gate NAMED in a comment does not look covered. That is the same trap as
// a `doesNotMatch` reading its own documentation, one direction over.
// Excluding THIS file, because KNOWN_UNWIRED names its entries as string literals — so reading
// every test would make each documented-orphan look exercised by the very list that documents it
// as an orphan. Caught by the paired assertion below firing in the opposite direction, which is
// the argument for having both.
const testSources = readdirSync(path.join(ROOT, 'test'))
    .filter(f => f.endsWith('.test.mjs') && f !== 'gate-coverage.test.mjs')
    .map(f => { const raw = readFileSync(path.join(ROOT, 'test', f), 'utf8'); return {file: f, raw, text: raw
        .replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')}; });
// npm-script ALIASES count as invocations. build.yml reaches the debugger smoke test through
// `npm run smoke:debugger`, which `runInvokesGate` — looking for a literal `node scripts/<gate>` —
// could not see. That blind spot manufactured a false orphan. A gate that cannot fail reports
// green when it should be red; this is the MIRROR, an inventory reporting orphaned when the thing
// is running, and it wastes the reader on work already done.
const packageScripts = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts || {};
const aliasInvokes = (run, gate, scripts = packageScripts) => run.includes('npm') && Object.entries(scripts)
    .filter(([alias, body]) => run.includes(alias) && runInvokesGate(body, gate))
    .some(([alias]) => new RegExp(
        // THE SAME ENV-PREFIX CLAUSE runInvokesGate has carried all along, and its
        // absence here was a real asymmetry: `PROOF_URL=… node scripts/x.mjs`
        // counted and `PROOF_URL=… npm run verify:x` did not, though they run the
        // same gate. Two browser gates and one hardware gate were reported as
        // wired only because a TEST happened to name them, and two more lanes
        // wrote the direct `node` form specifically to dodge this — which is a
        // check shaping the code around it rather than measuring it.
        //
        // The WRAPPER clause comes with it, for the same reason and by the same
        // argument: `timeout 600 npm run verify:x` runs the gate exactly as
        // `timeout 600 node scripts/x.mjs` does, and the whitelist is what keeps
        // `echo npm run verify:x` from counting. Two spellings of one fact had
        // two different rules; now they have one.
        `(?:^|[;&|]\\s*)\\s*(?:[A-Za-z_][A-Za-z0-9_]*=(?:"[^"]*"|'[^']*'|[^\\s]+)\\s+)*` +
        `(?:${WRAPPERS}\\s+)*` +
        `npm\\s+run\\s+${shellQuote(alias)}(?=\\s|$)`, 'm').test(run));

/**
 * TWO FACTS, NOT ONE, and collapsing them is what let three gates read as wired
 * while nothing ran them.
 *
 * The old rule was `run by a workflow OR the string appears in some test`. The
 * second half is not a claim that anything RUNS the gate — a test that asserts
 * build.yml mentions a script names that script, and so did the gate. Reported
 * together, "exercised by something" quietly included "written down somewhere".
 *
 * So: RUN BY A WORKFLOW is a `run:` scalar that invokes it, directly or through
 * an npm alias. EXERCISED BY A TEST is a test that SPAWNS it — the gate's path
 * is the actual program argument of an imported Node child call. Anything else is a
 * MENTION, which is worth reporting and is not coverage.
 *
 * The AST recognizer follows unique immutable path bindings into the program
 * argument. A source-file inventory plus an unrelated child process is only a
 * mention: fetch-pinning reads verify-machine-video-boot's source while running
 * a Python probe, which used to give the browser gate false execution credit.
 * Imported function identity, shadowing, reassignment and Node's argument
 * position are checked; unsupported call forms fail closed.
 */
/**
 * IMPORTING A GATE EXERCISES IT, and leaving that out was my first cut's error.
 * `test/oracle-trace.test.mjs` imports compareTraces, normalizeTrace,
 * parseUcsimTrace and parseVcd straight from `scripts/oracle-trace.mjs` and
 * drives them — no child process anywhere. A spawn-only rule called that gate an
 * orphan, which is the same false-orphan this file was widened to stop making,
 * arriving from the opposite side.
 */
const importsGate = (text, gate) =>
    new RegExp(`from\\s*['"][^'"]*scripts/${shellQuote(gate)}['"]`).test(text) ||
    new RegExp(`import\\s*\\(\\s*['"][^'"]*scripts/${shellQuote(gate)}['"]`).test(text);
/**
 * A test REFERENCES a gate as a program when it builds a path to it, not when it
 * merely names it.
 *
 * The literal `scripts/<gate>` is the easy half. The half that caught me is that
 * neither test in this repo writes it: both do
 * `join(here, '..', 'scripts', 'oracle-differential.mjs')` and pass the binding
 * to execFileSync several lines later. A rule keyed on the literal, or on the
 * spawn and the name sharing a statement, calls those orphans — which is the
 * false orphan this file exists to stop producing, arriving by a third route.
 * lego-b9 hit the same shape in the docs trigger the same day: a constructed
 * path is invisible to anything looking for a written-out one.
 *
 * A bare occurrence of the name — a string in an assertion about build.yml, a
 * key in a fixture — is a MENTION, and stays one.
 */
const referencesGatePath = (text, gate) => {
    const name = shellQuote(gate);
    if (new RegExp(`['"\`][^'"\`]*scripts/${name}`).test(text)) return true;
    return text.split(';').some(statement =>
        /\b(?:join|resolve)\s*\(/.test(statement) &&
        new RegExp(`['"]scripts['"][\\s\\S]*?['"]${name}['"]`).test(statement));
};
const exercisedIn = ({text, raw}, gate) => {
    if (!(raw || text).includes(gate)) return false;
    // Never let an unrelated direct call credit this promisified path.
    if (/\bpromisify\s*\(\s*execFile\s*\)/.test(raw || '') && raw.includes(`scripts/${gate}`)) {
        return directlyExecutesPromisifiedGate(raw, gate);
    }
    return importsGate(text, gate) || (referencesGatePath(text, gate) &&
        directlyExecutesChildProcessGate(raw || text, gate));
};

/**
 * The classification, as a pure function, so the RULE can be exercised on
 * fixtures rather than only on this repo's current state.
 *
 * Without this the important regression is invisible: restoring the old
 * `sources.some(s => s.includes(gate))` makes the inventory MORE permissive, so
 * every real gate still passes and no test goes red. A rule that can only be
 * checked against a tree that already satisfies it cannot catch its own
 * loosening — which is the failure mode this whole file is about, one level up.
 *
 * @returns {'workflow'|'test'|'mention'|'none'}
 */
const classifyGate = (gate, {runs, sources, scripts}) => {
    if (runs.some(run => runInvokesGate(run, gate) || aliasInvokes(run, gate, scripts))) return 'workflow';
    if (sources.some(source => exercisedIn(source, gate))) return 'test';
    if (sources.some(({text}) => text.includes(gate))) return 'mention';
    return 'none';
};
const world = {runs: workflowRuns, sources: testSources, scripts: packageScripts};
const gateIsWired = gate => ['workflow', 'test'].includes(classifyGate(gate, world));

/** What is actually known about a gate, in the words the failure message uses. */
const coverageOf = gate => {
    switch (classifyGate(gate, world)) {
    case 'workflow': return 'run by a workflow';
    case 'test': return `exercised by test/${testSources.find(x => exercisedIn(x, gate)).file}`;
    case 'mention': return `NAMED in test/${testSources.find(({text}) => text.includes(gate)).file}` +
        ' but never executed there, and run by no workflow';
    default: return 'run by nothing and named by nothing';
    }
};

// Every script that renders a VERDICT, not only those named `verify-`. This file's own opening
// line is "a browser gate that CI never runs decays into decoration" — which was true of
// `smoke-*` and `oracle-*` too, and they were escaping the inventory purely by naming. The same
// convention the gate-shape sweep keys on, for the same reason.
// `oracle-simavr` is excluded BY NAME: its own header reads "Optional local oracle runner. The
// GPL simulator is never bundled or linked." A developer tool, not a gate. Excluding a file is
// how decay hides, so the reason lives here and every other oracle must still be run by something.
const TOOLS_NOT_GATES = new Set(['oracle-simavr.mjs']);
const gates = readdirSync(path.join(ROOT, 'scripts'))
    .filter(f => /^(?:verify|smoke|oracle)-/.test(f) && f.endsWith('.mjs'))
    .filter(f => !TOOLS_NOT_GATES.has(f));

test('a wrapper runs a gate; a mention of one does not', () => {
    // The whitelist that lets `xvfb-run -a dbus-run-session -- node …` count must not also let a
    // gate named in an echo or a comment look protected — that strictness is the whole reason
    // this file reads `run:` scalars rather than grepping the workflow.
    const gate = 'verify-example.mjs';
    for (const run of [
        `node scripts/${gate}`,
        `node --import ./scripts/lib/register-gui-scope.mjs scripts/${gate}`,
        `node --import=./scripts/lib/register-gui-scope.mjs scripts/${gate}`,
        `xvfb-run -a dbus-run-session -- node scripts/${gate}`,
        `PROOF_URL=http://localhost:8617/ node scripts/${gate}`,
        `timeout 600 node scripts/${gate}`,
        `set -e; xvfb-run -a node scripts/${gate}`
    ]) {
        assert.ok(runInvokesGate(run, gate), `should count as running the gate: ${run}`);
    }
    for (const run of [
        `echo node scripts/${gate}`,
        `echo node --import ./scripts/lib/register-gui-scope.mjs scripts/${gate}`,
        `node --import scripts/${gate}`,
        `echo "remember to run node scripts/${gate}"`,
        `# node scripts/${gate}`
    ]) {
        assert.equal(runInvokesGate(run, gate), false, `must NOT count as running it: ${run}`);
    }
});

test('every browser gate is either run by CI or knowingly listed as not', () => {
    const unwired = gates.filter(g => !gateIsWired(g));
    const undeclared = unwired.filter(g => !(g in KNOWN_UNWIRED));
    // NAME WHICH FACT EACH ONE HAS. "Not wired" is three different situations
    // and they want three different actions: a gate NAMED in a test needs
    // wiring or listing; one named nowhere at all may be dead. Reporting them
    // identically sent readers to look for a workflow step that was never the
    // problem.
    assert.deepEqual(undeclared, [],
        'these gates are run by nothing and are not in KNOWN_UNWIRED:\n  ' +
        undeclared.map(g => `${g} — ${coverageOf(g)}`).join('\n  ') +
        '\nWire them into .github/workflows/build.yml, or add them to that list with their ' +
        'state. A gate nothing runs stops working and nobody finds out — 13 of 17 already had. ' +
        'A gate a test only NAMES is in that category: naming is not running.');
});

test('the unwired list only shrinks — entries that are now wired must be removed', () => {
    // Without this the list rots too: a gate could be wired into CI and still
    // sit here claiming to be unwatched, which is exactly the kind of stale
    // bookkeeping that made the sweep necessary.
    const wrongly = Object.keys(KNOWN_UNWIRED).filter(g => gateIsWired(g));
    assert.deepEqual(wrongly, [],
        `these are in KNOWN_UNWIRED but ARE run by a workflow — delete them from the list: ${wrongly.join(', ')}`);
});

test('only executable run commands count as wired browser gates', () => {
    const gate = 'verify-fixture.mjs';
    const falsePositives = [
        '# node scripts/verify-fixture.mjs',
        'name: node scripts/verify-fixture.mjs',
        'env:\n  GATE: verify-fixture.mjs',
        'run: echo node scripts/verify-fixture.mjs',
    ];
    for (const yaml of falsePositives) {
        assert.ok(!workflowRunScalars(yaml).some(run => runInvokesGate(run, gate)),
            `non-executable YAML must not wire a gate: ${yaml}`);
    }

    const truePositives = [
        'run: node scripts/verify-fixture.mjs',
        'run: PROOF_URL=http://localhost:8617/ node scripts/verify-fixture.mjs --flag',
        'run: |\n  npm run build\n  node ./scripts/verify-fixture.mjs',
    ];
    for (const yaml of truePositives) {
        assert.ok(workflowRunScalars(yaml).some(run => runInvokesGate(run, gate)),
            `an executable run command must wire a gate: ${yaml}`);
    }
});

test('an npm alias counts however the run line reaches it', () => {
    // THE DEFECT THIS CLOSES. runInvokesGate has always accepted an env prefix;
    // aliasInvokes did not. So `PROOF_URL=… node scripts/x.mjs` counted and
    // `PROOF_URL=… npm run verify:x` did not, though they run the same gate
    // through the same CI step. The consequence was not a red gate — it was
    // WORSE: three gates read as covered because a test happened to name them,
    // and two lanes wrote the direct `node` form specifically to satisfy this
    // check. A check the code is shaped around has stopped measuring anything.
    const gate = 'verify-example.mjs';
    const scripts = {'verify:example': `node scripts/${gate}`};
    for (const run of [
        'npm run verify:example',
        'PROOF_URL=http://localhost:8617/ npm run verify:example',
        'CI=1 PROOF_URL=http://x/ npm run verify:example',
        'set -e; npm run verify:example',
        'BW_PORT=8617 timeout 600 npm run verify:example'
    ]) assert.ok(aliasInvokes(run, gate, scripts), `should count as running the gate: ${run}`);

    for (const run of [
        'echo npm run verify:example',
        'echo "then npm run verify:example"',
        'npm run verify:example-other'
    ]) assert.equal(aliasInvokes(run, gate, scripts), false, `must NOT count: ${run}`);
});

test('naming a gate is not running it, and a path to one is not a mention', () => {
    // The two facts, at the level where they are decided. A gate a test only
    // NAMES was previously indistinguishable from one a workflow runs, and the
    // three that reached this state did so honestly — nobody wired anything
    // wrong, the rule simply counted a string.
    const gate = 'verify-example.mjs';

    // Mentions. None of these runs anything.
    for (const text of [
        `assert.match(workflow, /verify-example\\.mjs/);`,
        `const NAMES = ['verify-example.mjs', 'verify-other.mjs'];`,
        `assert.ok(buildYml.includes('verify-example.mjs'));`
    ]) {
        assert.equal(referencesGatePath(text, gate), false, `a mention must not read as a path: ${text}`);
        assert.equal(importsGate(text, gate), false, `a mention must not read as an import: ${text}`);
    }

    // Real references. Both shapes this repo actually uses.
    assert.ok(importsGate(`import {x} from '../scripts/${gate}';`, gate),
        'a test that imports the gate and drives its functions exercises it — oracle-trace does '
        + 'exactly this, with no child process anywhere');
    assert.ok(referencesGatePath(`const S = 'scripts/${gate}';`, gate));
    assert.ok(referencesGatePath(`const S = join(here, '..', 'scripts', '${gate}');`, gate),
        'the constructed path is the shape BOTH real callers use; a rule that cannot see it calls '
        + 'them orphans, which is the false orphan this file exists to stop producing');
    assert.ok(referencesGatePath(`const S = resolve(ROOT, 'scripts', '${gate}');`, gate));
});

test('a gate named only in a comment counts as nothing', () => {
    // Comments are stripped before any of this runs, so the check below is about
    // the STRIPPER still working — the same trap as a source gate reading its own
    // documentation, which this repo has now hit three times in two days.
    const stripped = `const x = 1;\n`
        .concat(`\n`)
        .concat(`const y = 2;\n`);
    const withComment = `// see scripts/verify-example.mjs for the browser journey\n`
        .concat(`/* also scripts/verify-example.mjs */\n`)
        .concat(`const x = 1;\n`);
    const strip = t => t.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!strip(withComment).includes('verify-example.mjs'),
        'a gate named only in a comment must vanish before classification — otherwise the file '
        + 'that documents an orphan makes it look exercised');
    assert.ok(strip(withComment).includes('const x = 1'), 'the stripper must not eat the code');
    assert.ok(strip(stripped).includes('const y = 2'));
});

test('the rule reports two facts and does not confuse them', () => {
    // Exercised on FIXTURES, because the regression that matters makes the rule
    // MORE permissive: restore `sources.some(s => s.includes(gate))` and every
    // real gate still passes, so nothing in this repo goes red. The loosening is
    // only visible against a world built to show it.
    const gate = 'verify-example.mjs';
    const scripts = {'verify:example': `node scripts/${gate}`};
    const mentionOnly = [{file: 'a.test.mjs', text: `assert.ok(yml.includes('${gate}'));`}];
    const executionSource = `import {execFileSync} from 'node:child_process';
        import {join} from 'node:path';
        const S = join(import.meta.dirname, '..', 'scripts', '${gate}');
        execFileSync(process.execPath, [S]);`;
    const exercises = [{file: 'b.test.mjs', text: executionSource, raw: executionSource}];

    assert.equal(classifyGate(gate, {runs: [`node scripts/${gate}`], sources: [], scripts}), 'workflow');
    assert.equal(classifyGate(gate, {runs: ['PROOF_URL=x npm run verify:example'], sources: [], scripts}),
        'workflow', 'an env-prefixed alias is a workflow run, which is the whole point of this lane');
    assert.equal(classifyGate(gate, {runs: [], sources: exercises, scripts}), 'test');
    for (const source of [
        `import {execFileSync} from 'node:child_process';
            const rows = [{file: 'scripts/${gate}'}];
            execFileSync('/usr/bin/python3', ['-c', probe]);`,
        `import {execFileSync} from 'node:child_process';
            execFileSync(process.execPath, ['scripts/other.mjs', 'scripts/${gate}']);`
    ]) assert.equal(classifyGate(gate, {runs: [], scripts,
        sources: [{file: 'inventory.test.mjs', text: source, raw: source}]}), 'mention',
    'path data and arguments to a different program cannot claim child execution');
    assert.equal(classifyGate(gate, {runs: [], sources: mentionOnly, scripts}), 'mention',
        'a gate a test merely NAMES must classify as a mention. If this reads "test", the two '
        + 'facts have been collapsed again and the inventory is counting strings.');
    assert.equal(classifyGate(gate, {runs: [], sources: [], scripts}), 'none');

    // And the consequence, which is what the inventory acts on.
    const wired = w => ['workflow', 'test'].includes(classifyGate(gate, w));
    assert.equal(wired({runs: [], sources: mentionOnly, scripts}), false,
        'a mention must not make a gate count as wired');
    assert.equal(wired({runs: [], sources: exercises, scripts}), true);
});

test('every listed gate still exists', () => {
    const missing = Object.keys(KNOWN_UNWIRED).filter(g => !gates.includes(g));
    assert.deepEqual(missing, [],
        `KNOWN_UNWIRED names gates that no longer exist: ${missing.join(', ')}`);
});

/**
 * The runtime twin of the invariant above.
 *
 * A gate wired into CI can still produce no verdict on any run, and the tests
 * above cannot see it, because they read `run:` and never `if:`.
 *
 * MEASURED 2026-09-02. GitHub folds an implicit `success()` into any `if:` that
 * names no status function, so `if: steps.playwright.outcome == 'success'` on a
 * gate step really means "playwright installed AND nothing has failed yet".
 * `scripts/verify-project-bundle-integrity.mjs` — step 41 of 61 — was the sole
 * failure on every one of the 17 consecutive `main` builds from `f15fd3e6c`
 * (06:26 UTC 09-01) to `62385f4c5`, and it SKIPPED the 17 gate steps after it,
 * covering 23 distinct verify scripts, on all 17 runs. For 23 hours About,
 * intro, interaction, schematic, Code chrome, Controller, faceplates,
 * Instruments, Aurora-65, the debugger dock, both labwired tiers, the offline
 * 8051 pair, the AVR bench, the pinned worker, Web Bluetooth, MakeCode and both
 * micro:bit gates produced NOTHING, and each run reported only "build failed".
 *
 * Wiring a gate in is therefore not enough; it must also be unskippable by an
 * unrelated gate's failure. `!cancelled()` is the whole fix, and this asserts it
 * so the next hand that adds a gate by copying its neighbour cannot lose it.
 */
const buildYml = readFileSync(path.join(ROOT, '.github/workflows/build.yml'), 'utf8');

/** The build job's steps, in order, each as {name, ifs, run}. */
/**
 * The steps of the job that CONTAINS THE BROWSER GATES, found by content.
 *
 * This resolved `^  build:$` by name until 2026-09-05, when the browser gates
 * moved to their own job because the build was being killed by its own
 * `timeout-minutes: 30` -- reported by GitHub as `cancelled`, which sent five
 * sessions hunting an external canceller for a day.
 *
 * Keying on the job NAME made three assertions here silently describe a job
 * that no longer holds what they assert about. They would not have failed
 * open -- `id: serve` vanished from the named job and they went red -- but red
 * for the wrong reason is its own cost, and the property these tests are about
 * has always been "wherever the gates are", not "the job called build".
 *
 * The anchor is `id: serve`, the same one the assertions already use, so the
 * lookup and the thing looked up cannot drift apart.
 */
const gateJobSteps = text => {
    const lines = text.split('\n');
    const jobStarts = lines.map((l, i) => (/^  [a-z][a-z-]*:$/.test(l) ? i : -1)).filter(i => i >= 0);
    const start = jobStarts.find((s, n) => {
        const stop = jobStarts[n + 1] ?? lines.length;
        return lines.slice(s, stop).some(l => /^\s*id:\s*serve\s*$/.test(l));
    });
    if (start === undefined) throw new Error(
        'no job in build.yml declares `id: serve` — the browser gates hang off that server ' +
        'step, so either it was renamed or the gates are gone. Refusing to reason over a ' +
        'job chosen by name instead.');
    const end = lines.findIndex((l, i) => i > start && /^  [a-z][a-z-]*:$/.test(l));
    const body = lines.slice(start, end === -1 ? lines.length : end);
    const steps = [];
    let current = null;
    for (let i = 0; i < body.length; i++) {
        const line = body[i];
        if (/^      - /.test(line)) {
            if (current) steps.push(current);
            current = {name: '', ifs: '', run: '', lines: []};
        }
        if (!current) continue;
        current.lines.push(line);
        const name = line.match(/^      (?:- )?name:\s*(.*)$/);
        if (name) current.name = name[1];
        const cond = line.match(/^        if:\s*(.*)$/);
        if (cond) current.ifs = cond[1];
    }
    if (current) steps.push(current);
    for (const step of steps) step.run = workflowRunScalars(step.lines.join('\n')).join('\n');
    return steps;
};

test('a browser gate cannot be skipped by an unrelated gate failing before it', () => {
    const steps = gateJobSteps(buildYml);
    const serve = steps.findIndex(s => /id:\s*serve/.test(s.lines.join('\n')));
    assert.ok(serve > 0, 'the build job has no server step to hang the gates off');
    // The anchor must be UNIQUE. It is found by searching step text, so a COMMENT naming it
    // moves it: on 2026-09-03 a comment reading "placed before `id: serve`" put the anchor 85
    // lines early and made every later gate look mis-keyed. The gate then failed for a reason
    // that had nothing to do with what it gates.
    const anchors = steps.filter(s => /id:\s*serve/.test(s.lines.join('\n'))).length;
    assert.equal(anchors, 1,
        `${anchors} steps contain the server anchor. It is matched as TEXT, so a comment that ` +
        'names it counts — describe that step, do not spell its id.');

    const skippable = steps
        .slice(serve + 1)
        .filter(s => gates.some(g => runInvokesGate(s.run, g)))
        .filter(s => !/!cancelled\(\)/.test(s.ifs))
        .map(s => s.name || s.run.split('\n')[0]);

    assert.deepEqual(skippable, [],
        'these steps run a browser gate but are skipped the moment any earlier step fails, so ' +
        `they report nothing on exactly the runs that need them most: ${skippable.join(' | ')}. ` +
        "Guard them with `if: ${{ !cancelled() && steps.serve.outcome == 'success' }}` like their " +
        'neighbours. Measured cost of getting this wrong: 23 distinct gates silent for 23 hours.');
});

/**
 * A gate whose failure a step swallows, with the reason it is allowed to.
 *
 * The shape this catches: a step invokes a gate, the gate exits nonzero, and the step turns that
 * into a warning. The gate then reports "skipped" forever and nobody looks again. Found the hard
 * way on 2026-09-03 — `smoke:debugger` had exited 2 for want of sdcc on EVERY build since it was
 * written, so its assertions had never run, and behind that skip were three defects including a
 * product bug. It is not a gate that cannot fail; it is a gate nobody ever let start.
 *
 * A swallow is not automatically wrong — an infra outage should not freeze a deploy. It has to be
 * ARGUED, here, where the next person reads it.
 */
const KNOWN_SWALLOWED = {
    // EMPTY, and that is the point. The single entry here was
    // 'Smoke-test the debugger', excused as "deliberate until the sdcc-wasm
    // toolchain can run under Node" and explicitly labelled a promise to come
    // back rather than a resolution. It was kept 2026-09-03: the toolchain runs
    // under Node, native sdcc turned out never to have been required (measured
    // — the script exits 0 with sdcc absent from PATH), CI now checks out the
    // disassembly oracle, and the step swallows nothing. Three real defects had
    // been sitting behind that swallow the whole time.
};

/**
 * A gate keyed on a step id that does not exist, or that is declared LATER, never runs.
 *
 * Species 15's cousin, and the cheaper half of it. `steps.<id>.outcome` for an id nothing
 * declares evaluates to empty, so `if: steps.serv.outcome == 'success'` — one character off — is
 * permanently false and the gate is silently disabled. Same for a forward reference: a step's
 * `outcome` is empty until it has run, so keying a gate on a step declared BELOW it can never be
 * true. Neither produces an error, a warning, or a skipped-step line anyone reads: the step just
 * quietly does not appear.
 *
 * Every reference in this repo resolves correctly today. That is exactly when to pin it — the
 * failure is a typo away and would look like nothing at all.
 */
test('no gate is keyed on a step id that does not exist, or that comes later', () => {
    for (const file of readdirSync(path.join(ROOT, '.github/workflows')).filter(f => f.endsWith('.yml'))) {
        const broken = stepReferenceProblems(readFileSync(path.join(ROOT, '.github/workflows', file), 'utf8'), file);
        assert.deepEqual(broken, [],
            `a condition references a step that cannot have an outcome in its job: ${broken.join(' | ')}`);
    }
});

test('a step that swallows a gate failure has to say why', () => {
    const steps = gateJobSteps(buildYml);
    const swallows = step => /\|\|\s*(?:true|:)\b/.test(step.run) ||
        /-eq\s+\d+\s*\]/.test(step.run) ||
        /continue-on-error:\s*true/.test(step.lines.join('\n'));
    const undocumented = steps
        .filter(s => gates.some(g => runInvokesGate(s.run, g) || aliasInvokes(s.run, g)))
        .filter(swallows)
        .map(s => s.name)
        .filter(name => !(name in KNOWN_SWALLOWED));
    assert.deepEqual(undocumented, [],
        `these steps swallow a gate's failure without a recorded reason: ${undocumented.join(' | ')}. ` +
        'A swallowed exit turns a gate into a permanent "skipped" that nobody re-reads — the ' +
        'assertions behind it may never have run. Add it to KNOWN_SWALLOWED with what it costs, ' +
        'or stop swallowing.');
});

test('the swallow list only shrinks', () => {
    // Same ratchet as KNOWN_UNWIRED: an entry that no longer swallows must be deleted, so the
    // list cannot quietly outlive the thing it excuses.
    const steps = gateJobSteps(buildYml);
    const byName = new Map(steps.map(s => [s.name, s]));
    const stale = Object.keys(KNOWN_SWALLOWED).filter(name => {
        const step = byName.get(name);
        if (!step) return true;
        return !(/\|\|\s*(?:true|:)\b/.test(step.run) || /-eq\s+\d+\s*\]/.test(step.run) ||
            /continue-on-error:\s*true/.test(step.lines.join('\n')));
    });
    assert.deepEqual(stale, [],
        `these are in KNOWN_SWALLOWED but no longer swallow anything (or no longer exist) — ` +
        `delete them: ${stale.join(' | ')}`);
});

test('the gates stay keyed on the served app, not on the playwright install', () => {
    // `serve` is itself skipped when playwright fails, so keying on it covers
    // that case AND stops 30 gates being fired at a dead server, each burning a
    // navigation timeout, when the server never came up. A gate that reverts to
    // `steps.playwright.outcome` loses the second half silently.
    const steps = gateJobSteps(buildYml);
    const serve = steps.findIndex(s => /id:\s*serve/.test(s.lines.join('\n')));
    const misKeyed = steps
        .slice(serve + 1)
        .filter(s => gates.some(g => runInvokesGate(s.run, g)))
        .filter(s => !/steps\.serve\.outcome == 'success'/.test(s.ifs))
        .map(s => s.name);
    assert.deepEqual(misKeyed, [],
        `these browser gates are not keyed on the served app: ${misKeyed.join(' | ')}`);
});
