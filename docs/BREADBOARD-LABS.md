# Breadboard laboratory projects

These are the open [BB-LAB tasks](BREADBOARD-ROADMAP.md#bb-lab).
Each row can ship as an independent experiment. The last column is its
definition of done. Apply the [common release checks](BREADBOARD-ROADMAP.md#release-checks)
to every row. Each exercise needs a working circuit, a deliberate failure,
a repair and a repeatable measurement. Use a fixed stimulus, simulated time
window, reference calculation and tolerance chosen before the run.

Reuse an existing example when it already demonstrates part of the task.
Record just the new observation in its regression. Build the instrument
under test from parts and compare it with the editor's independent instruments.
Use a simulated load or mechanism for motor experiments.

## Memory and sound

Use PART-03, PART-08 and PART-13 with ENG-04, ENG-31 and ENG-34. Start with
UI-07 and UI-08. Reuse UI-17 for additional instrument controls.

| Task | Build | Done when |
|---|---|---|
| LAB-01 · P1 ✅ | 28C256 EEPROM programmer | Write a pattern, read it back, locate a stuck address bit and test write protection. Transfer an original verified image to a second circuit and boot it. Done: `bw-board/test/lab01-eeprom-programmer.test.mjs` covers byte write/readback incl. high reset-vector offsets, `/WE` high and `readOnly` protection, stuck-B1 aliasing pairs locating the faulty line, and a verified W65C02 image transferred to a fresh circuit that boots and writes its signature. |
| LAB-02 · P1 ✅ | ROM wavetable synthesizer using the VID-01 counter, R–2R ladder and RC filter | Switch between two banks. Check the sample sequence, waveform period and filtered amplitude. Swapping two address wires distorts the sequence predictably. Done: `bw-board/test/lab02-wavetable-synth.test.mjs` uses 74LS161 -> 28C256 -> 8-bit 10k/20k R-2R ladder -> 10k/10nF RC, checks both ROM banks' 16-sample sequences, period and filtered amplitude against an independent RC recurrence, and proves a Q0/Q1 address swap permutes samples and distorts the measured waveform predictably. |
| LAB-03 · P2 | Analog modular synthesizer with oscillator, filter, amplifier and envelope | Patch the units together. A pitch change doubles the measured frequency, a cutoff change reduces the target harmonic and release returns the envelope to its resting level. |
| LAB-04 · P2 | Drum machine | Reproduce an eight-step pattern with two independently muted voices. Compare the onset times before and after a tempo change and detect a missing trigger. |
| LAB-05 · P2 | Digital sampler after PC-02 or a verified converter pair | Capture a bounded tone into RAM, play it back and compare the stored samples. Halving playback rate doubles the duration. Exercise a full buffer. |
| LAB-06 · P4 | Vocoder using a filter bank and envelope followers | Modulate two input bands independently and measure transferred envelopes on the carrier. Muting either input removes the corresponding output. |

## Build the test equipment

Use ENG-35 and UI-09. Record acquisition rate, range and overflow. Distinguish
single-ended probes from differential measurements.

| Task | Build | Done when |
|---|---|---|
| LAB-07 · P2 | Digital oscilloscope with a sampler, RAM, trigger and display | A known square wave triggers at the selected threshold. Period and amplitude agree with the reference within sampling and quantization bounds. Show the effect of undersampling. |
| LAB-08 · P2 | Frequency counter using a timed gate and latched count | Two gate times agree with the generator within one count plus timebase tolerance. A saturated count indicates overflow. |
| LAB-09 · P2 | Logic analyzer with a shift register or capture RAM | Trigger on a selected bus write, reconstruct address, data and direction and detect a swapped channel against the reference trace. |
| LAB-10 · P3 | Spectrum analyzer after LAB-07 | Resolve two bin-aligned tones, state window and resolution, and show leakage on a detuned tone. Check the displayed peaks against known samples. |
| LAB-11 · P3 | Component tester | Distinguish known resistor, capacitor and diode fixtures from open and short cases. Verify the resistance estimate, charging time and diode polarity. Show unknown for an out-of-range part. |

## Links and storage

Use BASE-04 for independent peers and ENG-32–33 with UI-08 and UI-10.
For each medium, test a refused write without corrupting the last saved image.

| Task | Build | Done when |
|---|---|---|
| LAB-12 · P2 ✅ | Two serial terminals | Exchange a byte sequence including zero in both directions. A baud mismatch gives a framing failure on the bit-timed path. Byte-level bridges label their limits. Done: `bw-board` `e2ccaf9c` adds `src/serial-terminal.js` (`SerialTerminal` bit-timed 8N1 endpoints with framing-error callbacks plus `ByteLevelSerialBridge` with explicit `bitTimed`/`baud`/`reportsFramingErrors`/limit notes), extends `createUartRx` with framing-error reporting, and adds `test/lab12-two-serial-terminals.test.mjs` proving zero-containing payload exchange both directions, framing failures for half- and double-baud receivers while matching baud succeeds, and byte-bridge transfers that visibly label their inability to detect baud or framing errors. |
| LAB-13 · P2 ✅ | Optical modem | Recover a framed byte through the light path. Blocking the beam stops reception and restoring it allows the next frame. Done: `bw-board` `464580fa` adds `test/lab13-optical-modem.test.mjs`, wiring an active-low LED (idle high = dark, fail-safe) across a 2 cm air `light_path` into a phototransistor receiver, threshold-sampling the collector into a bit-timed UART decoder. It recovers `0xA5` and a multi-byte `0x00/0x55/0xff` frame with no framing errors, proves blocked beam (`light=0`, collector dark high) stops reception, and restoring the beam lets the next frame (`0x5A`) decode and modulates the receiver again. |
| LAB-14 · P2 ✅ | FSK modem | Trace both symbol frequencies and recover an alternating pattern. Detuning the receiver outside the tested bandwidth produces a measurable error. Done: `bw-board` `9275001c` adds `src/fsk-modem.js` (`modulateFsk` continuous-phase 100-baud audio, `measureToneFrequency` zero-crossing estimator, bandwidth-limited `FskReceiver`/`demodulateFsk`) and `test/lab14-fsk-modem.test.mjs`. It traces alternating 1200 Hz mark / 2200 Hz space symbols to <1% error, recovers the pattern with zero symbol errors, confirms a +150 Hz receiver offset within ±250 Hz still decodes, and shows a +400 Hz offset reports all symbols as measurable errors/out-of-band rather than silently aliasing. |
| LAB-15 · P2 ✅ | Parallel port with request and acknowledge | Transfer all 256 byte values once. Holding acknowledge pending stalls the sender until release without duplicating a byte. Done: `bw-board` `d2af0603` adds `test/lab15-parallel-handshake.test.mjs`, wiring a 74HC374 output latch with a gated capture clock (`REQ & !ACK` via 74HC04/74HC08). It transfers all 256 byte values once in order and holds ACK active across data/request changes, showing capture stalls, then releases ACK to capture the waiting byte exactly once with no duplicates while REQ remains high. |
| LAB-16 · P3 ✅ | Packet radio over a simulated link | Two endpoints exchange addressed packets. A third ignores them. Drop a packet and verify bounded retry. Corrupted frames fail the integrity check. Done: `bw-board` `b9792b37` adds `src/packet-radio.js` (`PacketRadioChannel`, `PacketRadioEndpoint`, CRC-16/CCITT frame/ACK encoding) and `test/lab16-packet-radio.test.mjs`. Addressed packets exchange both ways with acknowledgements; a non-destination third endpoint ignores and counts traffic; a dropped first packet retries within `maxRetries` and an all-drop sender stops at exactly `maxRetries+1` attempts; lost ACKs retry without duplicate delivery; corrupted frames fail CRC and never deliver payloads. |
| LAB-17 · P2 ✅ | Cassette recorder and loader after LAB-14 | Encode a small program into pulses, save and replay it, then execute the recovered bytes. Truncation produces a load error. Done: `bw-board` `102bf94f` adds `src/cassette-program.js` (CASS framing with length/load-address/CRC-16, LSB-first FSK tones, 16-bit mono PCM WAV encode/decode) and `test/lab17-cassette-loader.test.mjs`. A small Z80 program is saved to a WAV file, replayed through the FSK receiver, recovered byte-for-byte with matching CRC and load address, then loaded into an all-RAM Z80 and executed to its two expected memory stores (`$5A`, `$5B`) before HALT; truncated well-formed WAV audio (final CRC byte or mid-symbol cut) raises `CassetteLoadError` and damaged WAV files are rejected. |
| LAB-18 · P2 ✅ | SD card over SPI | Read, modify and reopen one block. Compare neighboring blocks and verify removal during transfer produces a visible error. Done: `bw-board` `47dbabcc` adds removable-card `eject()`/`insert()` to `src/sdcard-spi.js` (absent card leaves MISO idle-high, commands time out at `$FF`, in-flight transfers abort without committing partial writes) and `test/lab18-sdcard-spi.test.mjs` proves via the bit-banged VIA SPI master that a block is written with CMD24, saved, read back and reopened in a fresh machine while neighbouring blocks stay unchanged, out-of-range CMD24 returns `$20` without modifying the image, card removal mid-read corrupts only the interrupted tail, and removal mid-write discards the partial block so the last saved image survives reinsertion and a later write succeeds. |
| LAB-19 · P3 ✅ | CompactFlash in 8-bit mode | Save and reload a pattern through the data and status ports. Check sector bounds and a missing card. Reuse the Z80ALL storage tests where applicable. Done: `bw-board` `e4974730` adds `src/compactflash.js` (`CompactFlash8` with eight task-file ports: DATA, ERROR, SECTOR COUNT, LBA0–2, DEVICE, STATUS/COMMAND; READ/WRITE SECTORS staging; `eject()`/`insert()`) and `test/lab19-compactflash.test.mjs`. Tests save/reload a 512-byte sector through the data/status ports and reopen the image on a fresh card while neighbours stay zero; reject out-of-range LBA read/write and unsupported commands with ERR/IDNF/ABRT without changing the image; and prove an absent card or mid-write removal reads `$FF`, ignores writes and preserves the last saved sector after reinsertion. |
| LAB-20 · P4 ✅ | Floppy controller | Seek and read a known sector, write a scratch copy and verify it after remount. Test write protection, missing media and an invalid track. Done: `bw-board` `4c281e0d` adds `test/lab20-floppy-controller.test.mjs` driving the existing uPD765 register window over its DMA hook. It seeks to cylinder 2/head 1, reads sector 5 byte-for-byte, writes a scratch sector, verifies neighbouring sectors, remounts the image on a fresh controller and reloads the scratch copy. It also proves write protection (ST1.NW/ST3.WP, image untouched), missing and ejected media (ST0.NR/ST1.MA, zero bytes moved), and invalid-track seek/read (parked at 39, PCN 45, ST1.ND/ST2.WC) with RECALIBRATE recovery to track 0. |

## Calculators and analog computers

Use ENG-35 and ENG-37. Apply the existing [CAD coupling](CIRCUIT-CAD-CO-SIMULATION.md)
where a mechanism carries state. Use mathematical references independent of the display.

| Task | Build | Done when |
|---|---|---|
| LAB-21 · P2 ✅ | BCD calculator | Decimal correction carries 09 + 01 to 10. Show 99 + 01 with the carry output and identify invalid BCD input. Done: `bw-board` `7bcf9563` adds `test/lab21-bcd-calculator.test.mjs`, wiring four 74HC283 binary/correction adders and 74HC32/74HC08 correction and invalid-digit logic. It proves 09+01→10 with ones correction asserted, 99+01→00 plus hundreds carry (both digit corrections asserted), valid decimal arithmetic across multiple vectors, and high invalid flag for out-of-range BCD digits on either input and either digit while valid 99+99 stays unflagged. |
| LAB-22 · P3 ✅ | RPN calculator after TTL-01 | Evaluate `7 5 − 3 ×` to 6, show every stack transition and refuse underflow without changing the stack. Done: `bw-board` `cf7c6007` adds `src/rpn-calculator.js` (`RpnCalculator` with before/after stack trace per operation and non-mutating refusals) and `test/lab22-rpn-calculator.test.mjs` showing every transition for `7 5 - 3 * → 6`, empty/single-operand underflow leaving the stack unchanged and recoverable, divide-by-zero and overflow refusals, max-depth overflow, clear, and validation. |
| LAB-23 · P3 ✅ | Floating-point calculator | Publish the teaching format and rounding rule. Verify exponent alignment, a rounding tie, cancellation and overflow against independently encoded results. Done: `bw-board` `90acb9b7` adds `src/floating-calculator.js` publishing the binary16 format (1/5/10 bits, bias 15, subnormals, exponent $1f Infinity/NaN) and round-to-nearest ties-to-even with overflow to Infinity; `test/lab23-floating-calculator.test.mjs` checks known encoded constants, exponent alignment (`1 + 2^-10 → 0x3c01` with aligned significands trace), tie-to-even down and up (`0x4000`/`0x4002`), cancellation to +0 and cross-exponent `2 - 1.0009765625 → 0x3bfe`, signed overflow to ±Infinity, zero/Infinity/NaN handling and validation. |
| LAB-24 · P3 ✅ | Mechanical calculator with driven digit wheels | Read the wheel positions for 0099 + 1 and reset. Disconnect a carry linkage and observe the wrong higher digit. Done: `bw-board` `dfd4ddc0` adds `src/mechanical-calculator.js` (`MechanicalCalculator` with ten-tooth decimal wheels, per-wheel carry linkages, traced tooth advances/carries and an overflow latch) and `test/lab24-mechanical-calculator.test.mjs`. The test reads wheels `0099 + 1 → 0100` with the three-step carry chain traced, resets to `0000`, checks ordinary tooth steps wrap only their own wheel, and disconnects the tens→hundreds or units→tens linkage to observe the wrong higher digit (`0000` or `0090`) with the blocked-link witness; reconnecting reaches `0100` again. |
| LAB-25 · P2 ✅ | Differential equation solver with integrator and feedback | Compare a first-order decay at one and two time constants with the analytic solution. Repeat at half the timestep and identify saturation. Done: `bw-board` `83e1c422` adds `src/differential-solver.js` (`Integrator` explicit-Euler step with supply-limit clamp/saturation witnesses and `FirstOrderSolver` closing the `(input - output) / timeConstant` feedback wire) and `test/lab25-differential-solver.test.mjs`. The test compares first-order decay at one and two time constants for τ=1 and τ=2 against `exp(-t/τ)`, repeats at half the timestep and proves the Euler error shrinks with the under-prediction improving, and identifies saturation when a 2 V input drives a 1 V-limited integrator to its rail while a 10 V limit stays linear; reset clears trace/time/saturation history. |
| LAB-26 · P2 ✅ | Harmonic oscillator after LAB-25 | Couple two integrators. Check period and phase against the chosen coefficients over several cycles and show damping after a feedback change. Done: `bw-board` `41f70fff` adds `src/harmonic-oscillator.js` coupling position and velocity `Integrator`s with spring and damping feedback (symplectic Euler steps, analytic undamped and damped positions) and `test/lab26-harmonic-oscillator.test.mjs`. The test checks period and phase over four cycles, coefficient scaling and initial-velocity phase, a reduced next-cycle peak after changing damping feedback, analytic damped decay and reset/input refusals. |
| LAB-27 · P3 ✅ | Ballistic trajectory simulator after LAB-25 | Integrate constant acceleration twice. Compare time of flight, apex and range with the no-drag solution. Verify a changed initial angle and reset. Done: `bw-board` `41f70fff` adds `src/ballistic-trajectory.js` integrating position from velocity with midpoint-velocity constant-acceleration steps and interpolated ground contact, plus `test/lab27-ballistic-trajectory.test.mjs`. The test compares flight time, apex and range with the no-drag formulas, verifies 30° and 60° launches (same range, different apex), an elevated launch, repeatability after reset and invalid launch refusals. |

## Feedback, automation and robotics

Use ENG-36 and [Robot Lab](ROBOT-LAB-WORKFLOWS.md). Trace the sensor, controller
and actuator separately. Reuse existing models and test against simulated loads.

| Task | Build | Done when |
|---|---|---|
| LAB-28 · P2 ✅ | Motor speed regulator | Step the load and compare open- and closed-loop steady-state speed. Disconnect feedback and report the resulting behavior. Done: `bw-board` `0ae226e2` adds `src/motor-speed-regulator.js` reusing `stepMotorVelocity`/`advanceShaftAngle` with an explicit bounded-output PI `MotorSpeedRegulator`, plus `test/lab28-motor-speed-regulator.test.mjs`. With the same load step (0.002→0.01 N·m) the open-loop 8.24 V drive sags from 400 to 360.2 rad/s while the closed loop holds 400 rad/s by raising its drive to 9.04 V; disconnecting feedback makes the sensor read 0 rad/s, saturates the drive at 12 V and overspeeds to the full-supply 587 rad/s, reported as `feedback-disconnected`, and reconnecting recovers the loaded 400 rad/s target. Reset and invalid plant/controller inputs are checked. |
| LAB-29 · P3 ✅ | PID controller after LAB-28 | Record overshoot, settling time and steady-state error for a fixed plant and two gain sets. Exercise actuator saturation and recovery. Done: `bw-board` `8e860c73` adds `src/pid-controller.js` (`PidController` with P/I/D terms, derivative on measurement, output limits and conditional-integration anti-windup) and `test/lab29-pid-controller.test.mjs`. On a fixed second-order plant, the conservative gain set (2, 1, 0.5) settles in 7.68 s with no overshoot and 0.0025 steady-state error, while the aggressive set (8, 4, 0.2) settles in 4.64 s with 17.6 % overshoot and 0.0004 error; both hit the 1.5 actuator limit, recover, leave saturation before settling, and tests check derivative-on-measurement setpoint steps and reset. |
| LAB-30 · P3 ✅ | Programmable logic controller | Expose input sampling, program execution and output update for each scan. Test a latched start, stop priority and a simultaneous conflicting request. Done: `bw-board` `9bbd7923` adds `src/plc-controller.js` (`PlcController` with explicit `sampleInputs`/`executeProgram`/`updateOutputs` phases, frozen input image, sequential latch/coil rungs, atomic output publication and change trace) and `test/lab30-plc.test.mjs`. Tests prove latched start seals across scans and stop breaks it, stop wins a same-scan start/stop conflict, input changes after sampling wait for the next scan, phase-order misuse refuses, and reset/validation clear state and reject malformed programs. |
| LAB-31 · P3 ✅ | CNC motion controller | Drive a two-axis line and compare step counts and final position with the requested endpoint. A limit input stops motion toward the limit. Done: `bw-board` `05ddbb1c` adds `src/cnc-motion-controller.js` and `test/lab31-cnc-motion-controller.test.mjs`. `CncMotionController` plans one-axis-per-pulse Bresenham lines with exact |dx|/|dy| step counts and cumulative counters; tests land 7×3, reversed (2,-1) and negative (-5,2) lines on their endpoints, prove an active xMax stops +x motion at the current position while allowing retreat, apply per-axis xMin/yMax refusals and clearing, and verify reset/validation. |
| LAB-32 · P2 ✅ | Line follower built from sensors, comparators and bridge drivers | With no MCU, left, center and right stimuli produce the corresponding wheel speeds. Exercise lost-line behavior. Done: `bw-board` `d359413e` adds `src/line-follower.js` composing three analogue sensors, a threshold/hysteresis `ComparatorBank`, two `HBridgeDriver`s and an eight-state combinational truth table; `test/lab32-line-follower.test.mjs` verifies centre straight (0.6/0.6), left (0.3/0.8) and right (0.8/0.3) wheel speeds across every bit pattern, hysteresis holds near threshold, bridge forward/reverse/coast outputs, and lost-line stops/disables both bridges until the line returns. |
| LAB-33 · P2 | Discrete obstacle avoidance | Trace approach, stop, reverse and resume across the trigger and release thresholds. Hold the input near threshold to check chatter. |
| LAB-34 · P3 | Custom LEGO motor controller | Specify one connector and motor model. Demonstrate forward, reverse, coast and brake on a coupled mechanism. Compare encoder direction and detect a disconnected lead. |

## Digital signal processing

Use ENG-34 and the verified LAB-05 sampling path. Pin the sample rate and
input sequence. Test silence and clipping. Compare pre- and post-DAC signals.

| Task | Build | Done when |
|---|---|---|
| LAB-35 · P3 | ADC → CPU → DAC with a finite impulse response filter | Pass-through reproduces the input within converter resolution. An impulse reproduces the coefficients. Report latency and any missed deadlines. |
| LAB-36 · P3 | Echo with circular delay memory | An impulse repeats at the programmed sample offset and gain, including across buffer wrap. Reset clears the tail. |
| LAB-37 · P3 | Pitch detector | Identify three reference tones within a declared error in cents. Silence and an out-of-range input report no reliable pitch. |
| LAB-38 · P4 | Programmable effects chain | Reorder gain, clipping and filtering on the same recorded input. Match independent sample vectors and verify that bypass restores the reference path. |

## Alternative processor designs

For LAB-39 through LAB-43 use ENG-37 and UI-18. Keep the first device small
enough to step from reset through an output change. Record the physical storage
elements and a clock or relay contact that can interrupt the sequence.

| Task | Build | Done when |
|---|---|---|
| LAB-39 · P3 | Relay computer | A clocked relay accumulator executes a short stored sequence. Show pickup and release timing and reproduce the failed carry caused by an open contact. |
| LAB-40 · P3 | Transistor computer | Build a gate, latch, clocked register and small sequencer from discrete devices. A stepped load and add match the logic reference. Removing bias breaks the expected level. |
| LAB-41 · P3 | One-bit CPU | Fetch and execute a Boolean control program. Test every input combination against its truth table and observe state across clock edges. |
| LAB-42 · P4 | Bit-serial CPU | Perform byte addition one bit per shift. Show the carry at every clock and compare the final result with parallel addition across a carry boundary. |
| LAB-43 · P4 | Stack CPU | Trace literal, duplicate, arithmetic and conditional branch operations. Verify the result and final depth and catch underflow before corrupting memory. |
