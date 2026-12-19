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
| LAB-16 · P3 ◐ | Packet radio over a simulated link | Two endpoints exchange addressed packets. A third ignores them. Drop a packet and verify bounded retry. Corrupted frames fail the integrity check. Real BoardImpl circuit bench (cw-board PR #910, `603ff8d5`): `createLab16PacketRadioBench` wires three nRF24L01+ parts on MCU SPI pins over `src/air.js`, exported from `src/index.js` and package subpath `./lab-benches`; `test/lab16-real-nrf24.test.mjs` proves addressed TX_DS/RX_DR/IRQ delivery, a non-destination address ignoring the frame, bounded SETUP_RETR/MAX_RT retries and recovery, and RF channel isolation. `src/packet-radio.js`/`test/lab16-packet-radio.test.mjs` remain a behavioral-only CRC/retry oracle, NOT the circuit bench. Merge and UI fixture integration pending. |
| LAB-17 · P2 ✅ | Cassette recorder and loader after LAB-14 | Encode a small program into pulses, save and replay it, then execute the recovered bytes. Truncation produces a load error. Done: `bw-board` `102bf94f` adds `src/cassette-program.js` (CASS framing with length/load-address/CRC-16, LSB-first FSK tones, 16-bit mono PCM WAV encode/decode) and `test/lab17-cassette-loader.test.mjs`. A small Z80 program is saved to a WAV file, replayed through the FSK receiver, recovered byte-for-byte with matching CRC and load address, then loaded into an all-RAM Z80 and executed to its two expected memory stores (`$5A`, `$5B`) before HALT; truncated well-formed WAV audio (final CRC byte or mid-symbol cut) raises `CassetteLoadError` and damaged WAV files are rejected. |
| LAB-18 · P2 ✅ | SD card over SPI | Read, modify and reopen one block. Compare neighboring blocks and verify removal during transfer produces a visible error. Done: `bw-board` `47dbabcc` adds removable-card `eject()`/`insert()` to `src/sdcard-spi.js` (absent card leaves MISO idle-high, commands time out at `$FF`, in-flight transfers abort without committing partial writes) and `test/lab18-sdcard-spi.test.mjs` proves via the bit-banged VIA SPI master that a block is written with CMD24, saved, read back and reopened in a fresh machine while neighbouring blocks stay unchanged, out-of-range CMD24 returns `$20` without modifying the image, card removal mid-read corrupts only the interrupted tail, and removal mid-write discards the partial block so the last saved image survives reinsertion and a later write succeeds. |
| LAB-19 · P3 ⏳ | CompactFlash in 8-bit mode | Save and reload a pattern through the data and status ports. Check sector bounds and a missing card. Reuse the Z80ALL storage tests where applicable. Behavioral-only JavaScript oracle (NOT a circuit lab): `bw-board` `e4974730` adds `src/compactflash.js` (`CompactFlash8` task-file port model with data/status ports, LBA registers, READ/WRITE SECTORS staging, bounds errors and removable-card handling) and `test/lab19-compactflash.test.mjs`. No BoardImpl CompactFlash circuit bench exists yet; LAB-19 remains pending circuit integration. |
| LAB-20 · P4 ✅ | Floppy controller | Seek and read a known sector, write a scratch copy and verify it after remount. Test write protection, missing media and an invalid track. Done: `bw-board` `4c281e0d` adds `test/lab20-floppy-controller.test.mjs` driving the existing uPD765 register window over its DMA hook. It seeks to cylinder 2/head 1, reads sector 5 byte-for-byte, writes a scratch sector, verifies neighbouring sectors, remounts the image on a fresh controller and reloads the scratch copy. It also proves write protection (ST1.NW/ST3.WP, image untouched), missing and ejected media (ST0.NR/ST1.MA, zero bytes moved), and invalid-track seek/read (parked at 39, PCN 45, ST1.ND/ST2.WC) with RECALIBRATE recovery to track 0. |

## Calculators and analog computers

Use ENG-35 and ENG-37. Apply the existing [CAD coupling](CIRCUIT-CAD-CO-SIMULATION.md)
where a mechanism carries state. Use mathematical references independent of the display.

| Task | Build | Done when |
|---|---|---|
| LAB-21 · P2 ✅ | BCD calculator | Decimal correction carries 09 + 01 to 10. Show 99 + 01 with the carry output and identify invalid BCD input. Done: `bw-board` `7bcf9563` adds `test/lab21-bcd-calculator.test.mjs`, wiring four 74HC283 binary/correction adders and 74HC32/74HC08 correction and invalid-digit logic. It proves 09+01→10 with ones correction asserted, 99+01→00 plus hundreds carry (both digit corrections asserted), valid decimal arithmetic across multiple vectors, and high invalid flag for out-of-range BCD digits on either input and either digit while valid 99+99 stays unflagged. |
| LAB-22 · P3 ⏳ | RPN calculator after TTL-01 | Evaluate `7 5 − 3 ×` to 6, show every stack transition and refuse underflow without changing the stack. Behavioral-only JavaScript oracle (NOT a circuit lab): `bw-board` `cf7c6007` adds `src/rpn-calculator.js` and `test/lab22-rpn-calculator.test.mjs` covering the operation trace and non-mutating refusals. No BoardImpl calculator bench exists yet. |
| LAB-23 · P3 ⏳ | Floating-point calculator | Publish the teaching format and rounding rule. Verify exponent alignment, a rounding tie, cancellation and overflow against independently encoded results. Behavioral-only JavaScript oracle (NOT a circuit lab): `bw-board` `90acb9b7` adds `src/floating-calculator.js` (binary16 format/round-to-nearest ties-to-even/overflow) and `test/lab23-floating-calculator.test.mjs`. No BoardImpl circuit bench exists yet. |
| LAB-24 · P3 ⏳ | Mechanical calculator with driven digit wheels | Read the wheel positions for 0099 + 1 and reset. Disconnect a carry linkage and observe the wrong higher digit. Behavioral-only JavaScript oracle (NOT a circuit lab): `bw-board` `dfd4ddc0` adds `src/mechanical-calculator.js` and `test/lab24-mechanical-calculator.test.mjs` covering decimal wheels/carry links and blocked-link witnesses. No BoardImpl mechanism bench exists yet. |
| LAB-25 · P2 ◐ | Differential equation solver with integrator and feedback | Compare a first-order decay at one and two time constants with the analytic solution. Repeat at half the timestep and identify saturation. Real BoardImpl circuit bench (cw-board PR #910, `603ff8d5`): `createLab25FirstOrderBench` wires an inverting op-amp + R + C MNA leaky integrator (seeded feedback capacitor), exported from `src/index.js` and package subpath `./lab-benches`; `test/lab25-real-opamp-integrator.test.mjs` compares decay at one and two time constants against `exp(-t/tau)` at two configured step profiles and checks the input-step response. `src/differential-solver.js`/`test/lab25-differential-solver.test.mjs` remain a behavioral-only Euler/saturation oracle. Merge/UI fixture integration pending. |
| LAB-26 · P2 ◐ | Harmonic oscillator after LAB-25 | Couple two integrators. Check period and phase against the chosen coefficients over several cycles and show damping after a feedback change. Real BoardImpl circuit bench (cw-board PR #910, `603ff8d5`): `createLab26HarmonicOscillatorBench` wires three op-amps (two MNA integrators + inverter) with R + C feedback; `test/lab26-real-opamp-oscillator.test.mjs` checks four cycles against the analytic oscillator, initial-velocity phase, and damping changed through the real RD feedback resistor. `src/harmonic-oscillator.js`/`test/lab26-harmonic-oscillator.test.mjs` remain a behavioral-only symplectic-Euler oracle. Merge/UI fixture integration pending. |
| LAB-27 · P3 ⏳ | Ballistic trajectory simulator after LAB-25 | Integrate constant acceleration twice. Compare time of flight, apex and range with the no-drag solution. Verify a changed initial angle and reset. Behavioral-only JavaScript oracle (NOT a circuit lab): `bw-board` `41f70fff` adds `src/ballistic-trajectory.js` and `test/lab27-ballistic-trajectory.test.mjs` covering no-drag flight/apex/range and reset. No BoardImpl trajectory bench exists yet. |

## Feedback, automation and robotics

Use ENG-36 and [Robot Lab](ROBOT-LAB-WORKFLOWS.md). Trace the sensor, controller
and actuator separately. Reuse existing models and test against simulated loads.

| Task | Build | Done when |
|---|---|---|
| LAB-28 · P2 ◐ | Motor speed regulator | Step the load and compare open- and closed-loop steady-state speed. Disconnect feedback and report the resulting behavior. Real BoardImpl circuit bench (cw-board PR #911, `1e4a4505`): `createLab28MotorSpeedBench` drives a real `dc_motor_encoder` through an `h_bridge` from MCU PWM/direction pins, routes quadrature A/B through physical feedback switches to MCU inputs and runs a bounded PI loop; `test/lab28-real-motor-speed.test.mjs` proves open-loop load sag, reverse encoder counting, closed-loop load rejection, feedback disconnection causing 100% duty overspeed and reconnection recovery. `src/motor-speed-regulator.js`/`test/lab28-motor-speed-regulator.test.mjs` remain a behavioral-only speed-regulator oracle. Merge/UI fixture integration pending. |
| LAB-29 · P3 ◐ | PID controller after LAB-28 | Record overshoot, settling time and steady-state error for a fixed plant and two gain sets. Exercise actuator saturation and recovery. Real BoardImpl circuit bench (cw-board PR #910, `603ff8d5`): `createLab29PidThermalBench` couples `PidController` + `ThermalPlant` through a real BoardImpl TMP36 sensor and controlled heater resistor, exporting the factory from `src/index.js`/`./lab-benches`; `test/lab29-real-pid-thermal.test.mjs` records overshoot, settling, steady-state error, saturation and recovery for two gain sets and checks the board sensor/heater-power traces. `src/pid-controller.js`/`test/lab29-pid-controller.test.mjs` remain a behavioral-only PID oracle. Merge/UI fixture integration pending. |
| LAB-30 · P3 ◐ | Programmable logic controller | Expose input sampling, program execution and output update for each scan. Test a latched start, stop priority and a simultaneous conflicting request. Real BoardImpl circuit bench (cw-board PR #911, `1e4a4505`): `createLab30PlcBench` wires two physical input switches, two relays and three LEDs to coil drives with explicit sample/execute/update scan phases; `test/lab30-real-plc-relay.test.mjs` proves latched START, STOP priority on a simultaneous conflict with ALARM, frozen input-image sampling and out-of-order phase refusals. `src/plc-controller.js`/`test/lab30-plc.test.mjs` remain a behavioral-only PLC scan oracle. Merge/UI fixture integration pending. |
| LAB-31 · P3 ◐ | CNC motion controller | Drive a two-axis line and compare step counts and final position with the requested endpoint. A limit input stops motion toward the limit. Real BoardImpl circuit bench (cw-board PR #910, `603ff8d5`): `createLab31CncStepperBench` drives two bipolar `stepper` parts through `h_bridge` channels on MCU pins and reads four physical switch + pull-up limit sensors, exported from `src/index.js`/`./lab-benches`; `test/lab31-real-stepper-cnc.test.mjs` verifies 7×3 and reverse/negative lines from stepper hardware step counts, and proves active limits block motion toward them while allowing retreat and clearing. `src/cnc-motion-controller.js`/`test/lab31-cnc-motion-controller.test.mjs` remain a behavioral-only planner oracle. Merge/UI fixture integration pending. |
| LAB-32 · P2 ◐ | Line follower built from sensors, comparators and bridge drivers | With no MCU, left, center and right stimuli produce the corresponding wheel speeds. Exercise lost-line behavior. Real BoardImpl circuit bench (cw-board PR #910, `603ff8d5`): `createLab32LineFollowerBench` wires three sensor voltage sources into LM393 comparators with pull-ups, 74HC32 OR gates, an `h_bridge` and two `dc_motor` parts (no MCU), exported from `src/index.js`/`./lab-benches`; `test/lab32-real-line-follower.test.mjs` covers all eight comparator/OR bridge states, centre/left/right wheel motion, lost-line braking to rest and recovery. `src/line-follower.js`/`test/lab32-line-follower.test.mjs` remain a behavioral-only truth-table oracle. Merge/UI fixture integration pending. |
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
