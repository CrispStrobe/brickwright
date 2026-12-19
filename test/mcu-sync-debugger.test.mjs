// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {
    createSyncedMcuDebugger,
    classifyPinOverlay,
    exportPinMapHal,
    PIN_OVERLAY_STYLES
} from '../scripts/lib/mcu-sync-debugger.mjs';

/**
 * Helper: deterministic mock MCU + first-order RC analog board.
 * The MCU drives PB5 HIGH on line 2, then loops/advances while the RC capacitor
 * charges toward 5.0V with time constant tau = 100us.
 */
function createRcFixture ({loopAtLine = null} = {}) {
    const program = [
        {file: 'src/main.c', line: 1, action: s => { s.regs.R0 = 0; s.vars.phase = 'init'; }},
        {file: 'src/main.c', line: 2, action: s => { s.regs.R0 = 1; s.vars.phase = 'drive_high'; s.pins.PB5 = {mode: 'output', level: 1, voltage: 5.0, vcc: 5.0}; }},
        {file: 'src/main.c', line: 3, action: s => { s.regs.R1 = 10; s.vars.chargeStep = 1; }},
        {file: 'src/main.c', line: 4, action: s => { s.regs.R1 = 20; s.vars.chargeStep = 2; }},
        {file: 'src/main.c', line: 5, action: s => { s.regs.R1 = 30; s.vars.chargeStep = 3; s.pins.PB5 = {mode: 'output', level: 0, voltage: 0.0, vcc: 5.0}; }},
        {file: 'src/main.c', line: 6, action: s => { s.vars.phase = 'done'; s.halted = true; }}
    ];

    const mcuState = {
        pc: 0,
        halted: false,
        regs: {R0: 0, R1: 0},
        vars: {phase: 'reset', chargeStep: 0, lastCapV: 0},
        pins: {
            PB5: {mode: 'output', level: 0, voltage: 0.0, vcc: 5.0},
            PD2: {mode: 'hi-z', direction: 'input'}
        }
    };

    const mcu = {
        getLocation () {
            const inst = program[Math.min(mcuState.pc, program.length - 1)];
            return {file: inst.file, line: inst.line, pc: mcuState.pc};
        },
        step (stepUs) {
            if (mcuState.halted) {
                return {halted: true, elapsedUs: 0};
            }
            const inst = program[mcuState.pc];
            inst.action(mcuState);
            if (loopAtLine !== null && inst.line === loopAtLine && mcuState.vars.chargeStep < 3) {
                // Stay on loop line to test tight-loop breakpoint re-entry
                mcuState.vars.chargeStep += 1;
            } else if (mcuState.pc < program.length - 1) {
                mcuState.pc += 1;
            } else {
                mcuState.halted = true;
            }
            const next = program[Math.min(mcuState.pc, program.length - 1)];
            return {file: next.file, line: next.line, pc: mcuState.pc, elapsedUs: stepUs, halted: mcuState.halted};
        },
        syncInputs (analogSnap) {
            if (analogSnap?.nodes?.V_CAP !== undefined) {
                mcuState.vars.lastCapV = analogSnap.nodes.V_CAP;
            }
        },
        getRegisters () {
            return {...mcuState.regs};
        },
        getVariables () {
            return {...mcuState.vars};
        },
        getPinStates () {
            return {...mcuState.pins};
        },
        isHalted () {
            return mcuState.halted;
        }
    };

    // Analog RC board: V_CAP charges toward V_PB5 with tau = 100us
    const tauUs = 100;
    const boardState = {
        simTimeUs: 0,
        vCap: 0,
        frozen: false,
        stepCalls: 0,
        scope: [{tUs: 0, vCap: 0}]
    };

    const board = {
        getSimTimeUs () {
            return boardState.simTimeUs;
        },
        step (dtUs, mcuPins) {
            const vDrive = Number(mcuPins?.PB5?.voltage ?? 0);
            const alpha = 1 - Math.exp(-dtUs / tauUs);
            boardState.vCap = boardState.vCap + (vDrive - boardState.vCap) * alpha;
            boardState.simTimeUs += dtUs;
            boardState.stepCalls += 1;
            boardState.scope.push({tUs: boardState.simTimeUs, vCap: boardState.vCap});
        },
        freeze () {
            boardState.frozen = true;
        },
        resume () {
            boardState.frozen = false;
        },
        getAnalogSnapshot () {
            return {
                simTimeUs: boardState.simTimeUs,
                nodes: {
                    V_CAP: boardState.vCap
                },
                scope: boardState.scope.map(pt => ({...pt}))
            };
        }
    };

    return {mcu, board, boardState, mcuState};
}

// ---------------------------------------------------------------------------
// 1. Synchronized Breakpoints, Lockstep Freeze, Step & Continue
// ---------------------------------------------------------------------------

test('breakpoint management sets, lists sorted, clears, and validates inputs', () => {
    const {mcu, board} = createRcFixture();
    const dbg = createSyncedMcuDebugger({mcu, board});

    dbg.setBreakpoint('src/main.c', 5);
    dbg.setBreakpoint('src\\driver.c', 2);
    dbg.setBreakpoint('src/main.c', 2);

    assert.deepEqual(dbg.listBreakpoints(), [
        {file: 'src/driver.c', line: 2},
        {file: 'src/main.c', line: 2},
        {file: 'src/main.c', line: 5}
    ]);

    assert.equal(dbg.clearBreakpoint('src/main.c', 2), true);
    assert.equal(dbg.clearBreakpoint('src/main.c', 99), false);
    assert.deepEqual(dbg.listBreakpoints(), [
        {file: 'src/driver.c', line: 2},
        {file: 'src/main.c', line: 5}
    ]);

    assert.throws(() => dbg.setBreakpoint('', 1), TypeError);
    assert.throws(() => dbg.setBreakpoint('src/main.c', 0), RangeError);
});

test('runUntilBreakpoint freezes MCU and analog board in lockstep at exact breakpoint and preserves reactive state across step/continue', () => {
    const {mcu, board, boardState} = createRcFixture();
    const dbg = createSyncedMcuDebugger({mcu, board});

    dbg.setBreakpoint('src/main.c', 3);
    dbg.setBreakpoint('src/main.c', 5);

    // Run until line 3 with 25us per step:
    // Step 1 executes line 1 (PB5=0V -> V_CAP=0V, t=25us, lands on line 2)
    // Step 2 executes line 2 (PB5=5V -> V_CAP charges for 25us, t=50us, lands on line 3 -> BREAKPOINT!)
    const hit1 = dbg.runUntilBreakpoint({maxSteps: 100, stepUs: 25});

    assert.equal(hit1.paused, true);
    assert.equal(hit1.reason, 'breakpoint');
    assert.equal(hit1.location.file, 'src/main.c');
    assert.equal(hit1.location.line, 3);
    assert.equal(hit1.simTimeUs, 50);
    assert.equal(boardState.frozen, true);
    assert.equal(boardState.stepCalls, 2);

    const expectedVAt50 = 5.0 * (1 - Math.exp(-25 / 100));
    assert.ok(Math.abs(hit1.analogSnapshot.nodes.V_CAP - expectedVAt50) < 1e-9);
    assert.equal(hit1.registers.R0, 1);
    assert.equal(hit1.variables.phase, 'drive_high');
    assert.equal(hit1.pinStates.PB5.level, 1);

    // Mutating returned snapshot must not corrupt frozen debugger state
    hit1.analogSnapshot.nodes.V_CAP = -999;
    assert.ok(Math.abs(dbg.getState().analogSnapshot.nodes.V_CAP - expectedVAt50) < 1e-9);

    // Single-step 1 instruction: executes line 3, advances analog capacitor from exact frozen voltage
    const stepped = dbg.stepInstruction();
    assert.equal(stepped.paused, true);
    assert.equal(stepped.reason, 'step');
    assert.equal(stepped.location.line, 4);
    assert.equal(stepped.simTimeUs, 75);
    assert.equal(stepped.registers.R1, 10);
    assert.equal(stepped.variables.chargeStep, 1);
    const expectedVAt75 = expectedVAt50 + (5.0 - expectedVAt50) * (1 - Math.exp(-25 / 100));
    assert.ok(Math.abs(stepped.analogSnapshot.nodes.V_CAP - expectedVAt75) < 1e-9);

    // Continue run: advances from line 4 to breakpoint at line 5 without dropping reactive state
    const hit2 = dbg.continueRun();
    assert.equal(hit2.paused, true);
    assert.equal(hit2.reason, 'breakpoint');
    assert.equal(hit2.location.line, 5);
    assert.equal(hit2.simTimeUs, 100);
    assert.equal(hit2.registers.R1, 20);
    assert.equal(hit2.variables.chargeStep, 2);
    const expectedVAt100 = expectedVAt75 + (5.0 - expectedVAt75) * (1 - Math.exp(-25 / 100));
    assert.ok(Math.abs(hit2.analogSnapshot.nodes.V_CAP - expectedVAt100) < 1e-9);

    // Continue past line 5 breakpoint: PB5 goes LOW, capacitor discharges, MCU halts at line 6
    const halted = dbg.continueRun();
    assert.equal(halted.paused, true);
    assert.equal(halted.reason, 'halted');
    assert.equal(halted.simTimeUs, 150);
    assert.ok(halted.analogSnapshot.nodes.V_CAP < expectedVAt100, 'Capacitor should discharge after PB5 goes LOW');
    assert.equal(halted.analogSnapshot.scope.length, 7);
});

test('continueRun from a breakpoint on a tight loop re-hits on the next iteration', () => {
    const {mcu, board} = createRcFixture({loopAtLine: 3});
    const dbg = createSyncedMcuDebugger({mcu, board});

    dbg.setBreakpoint('src/main.c', 3);

    const first = dbg.runUntilBreakpoint({maxSteps: 50, stepUs: 10});
    assert.equal(first.reason, 'breakpoint');
    assert.equal(first.location.line, 3);
    assert.equal(first.simTimeUs, 20);

    const second = dbg.continueRun({maxSteps: 50, stepUs: 10});
    assert.equal(second.reason, 'breakpoint');
    assert.equal(second.location.line, 3);
    assert.equal(second.simTimeUs, 30);
    assert.equal(second.variables.chargeStep, 2);
});

test('runUntilBreakpoint stops cleanly with reason max_steps when limit is reached', () => {
    const {mcu, board} = createRcFixture();
    const dbg = createSyncedMcuDebugger({mcu, board});

    const res = dbg.runUntilBreakpoint({maxSteps: 2, stepUs: 5});
    assert.equal(res.paused, true);
    assert.equal(res.reason, 'max_steps');
    assert.equal(res.simTimeUs, 10);
    assert.equal(res.location.line, 3);
});

// ---------------------------------------------------------------------------
// 2. Live Pin Overlay Classification
// ---------------------------------------------------------------------------

test('classifyPinOverlay maps HIGH, LOW, Hi-Z, PWM, ANALOG, and FAULT with hex colors and badges', () => {
    const high = classifyPinOverlay({voltage: 3.3, vcc: 3.3});
    assert.equal(high.state, 'HIGH');
    assert.equal(high.color, PIN_OVERLAY_STYLES.HIGH.color);
    assert.equal(high.badge, 'HIGH');

    const low = classifyPinOverlay({voltage: 0.05, vcc: 3.3});
    assert.equal(low.state, 'LOW');
    assert.equal(low.color, PIN_OVERLAY_STYLES.LOW.color);
    assert.equal(low.badge, 'LOW');

    const hiz = classifyPinOverlay({mode: 'hi-z'});
    assert.equal(hiz.state, 'Hi-Z');
    assert.equal(hiz.color, PIN_OVERLAY_STYLES['Hi-Z'].color);
    assert.equal(hiz.badge, 'Hi-Z');

    const pwm = classifyPinOverlay({mode: 'pwm', dutyCycle: 0.45, frequencyHz: 1000});
    assert.equal(pwm.state, 'PWM');
    assert.equal(pwm.color, PIN_OVERLAY_STYLES.PWM.color);
    assert.equal(pwm.badge, 'PWM 45%');
    assert.equal(pwm.dutyPercent, 45);

    const analog = classifyPinOverlay({mode: 'analog', voltage: 1.65, vcc: 3.3});
    assert.equal(analog.state, 'ANALOG');
    assert.equal(analog.color, PIN_OVERLAY_STYLES.ANALOG.color);
    assert.equal(analog.badge, '1.65V');

    const midRail = classifyPinOverlay({voltage: 2.0, vcc: 5.0});
    assert.equal(midRail.state, 'ANALOG');
    assert.equal(midRail.badge, '2.00V');

    const fault = classifyPinOverlay({shortCircuit: true, mode: 'pwm', dutyCycle: 0.5});
    assert.equal(fault.state, 'FAULT');
    assert.equal(fault.color, PIN_OVERLAY_STYLES.FAULT.color);
    assert.equal(fault.badge, 'FAULT');
    assert.equal(fault.detail, 'short');

    const overcurrent = classifyPinOverlay({currentMa: 55, maxCurrentMa: 40, level: 1});
    assert.equal(overcurrent.state, 'FAULT');
    assert.equal(overcurrent.detail, 'overcurrent');

    // Batch map classification
    const batch = classifyPinOverlay({
        PB5: {level: 1},
        PB4: {level: 0},
        PD2: {direction: 'input'},
        PC0: {mode: 'adc', voltage: 2.5, vcc: 5.0},
        PD6: {pwm: true, dutyCycle: 75},
        PB0: {fault: 'contention'}
    });
    assert.equal(batch.PB5.state, 'HIGH');
    assert.equal(batch.PB4.state, 'LOW');
    assert.equal(batch.PD2.state, 'Hi-Z');
    assert.equal(batch.PC0.state, 'ANALOG');
    assert.equal(batch.PD6.state, 'PWM');
    assert.equal(batch.PD6.badge, 'PWM 75%');
    assert.equal(batch.PB0.state, 'FAULT');
});

test('debugger getPinOverlays classifies live frozen pin states', () => {
    const {mcu, board} = createRcFixture();
    const dbg = createSyncedMcuDebugger({mcu, board});
    dbg.setBreakpoint('src/main.c', 3);
    dbg.runUntilBreakpoint({stepUs: 10});

    const overlays = dbg.getPinOverlays();
    assert.equal(overlays.PB5.state, 'HIGH');
    assert.equal(overlays.PD2.state, 'Hi-Z');
});

// ---------------------------------------------------------------------------
// 3. Schematic-Driven HAL Pin-Map Export (AVR, RP2040, STM32, ESP32)
// ---------------------------------------------------------------------------

test('exportPinMapHal generates ready-to-compile AVR pin_map.h through series resistor and direct wires', () => {
    const circuit = {
        title: 'AVR Blink & Button',
        parts: [
            {id: 'U1', kind: 'atmega328p'},
            {id: 'R1', kind: 'resistor'},
            {id: 'LED1', kind: 'led'},
            {id: 'BTN1', kind: 'pushbutton'},
            {id: 'POT1', kind: 'potentiometer'},
            {id: 'VCC', kind: 'vcc'},
            {id: 'GND', kind: 'gnd'}
        ],
        wires: [
            {from: {part: 'U1', terminal: 'VCC'}, to: {part: 'VCC', terminal: 'vcc'}},
            {from: {part: 'U1', terminal: 'GND'}, to: {part: 'GND', terminal: 'gnd'}},
            {from: {part: 'U1', terminal: 'PB5'}, to: {part: 'R1', terminal: 'a'}},
            {from: {part: 'R1', terminal: 'b'}, to: {part: 'LED1', terminal: 'anode'}},
            {from: {part: 'LED1', terminal: 'cathode'}, to: {part: 'GND', terminal: 'gnd'}},
            {from: {part: 'U1', terminal: 'PD2'}, to: {part: 'BTN1', terminal: 'a'}},
            {from: {part: 'U1', terminal: 'A0'}, to: {part: 'POT1', terminal: 'wiper'}}
        ]
    };

    const res = exportPinMapHal(circuit, {target: 'avr'});
    assert.equal(res.filename, 'pin_map.h');
    assert.equal(res.target, 'avr');
    assert.equal(res.mcuPartId, 'U1');
    assert.equal(res.pins.length, 3);

    assert.match(res.header, /#include <avr\/io\.h>/);
    assert.match(res.header, /#define PIN_LED1_OUT PB5/);
    assert.match(res.header, /#define PIN_BTN1_IN PD2/);
    assert.match(res.header, /#define PIN_POT1_ADC PC0/);
    assert.match(res.header, /static inline void pin_map_init\(void\)/);
    assert.match(res.header, /PIN_LED1_OUT_DDR \|= \(uint8_t\)\(1U << PIN_LED1_OUT_BIT\);/);
    assert.match(res.header, /PIN_BTN1_IN_PORT \|= \(uint8_t\)\(1U << PIN_BTN1_IN_BIT\);/);
});

test('exportPinMapHal generates ready-to-compile RP2040 pin_map.h', () => {
    const circuit = {
        title: 'RP2040 Sensor Board',
        parts: [
            {id: 'U1', kind: 'rp2040'},
            {id: 'STATUS_LED', kind: 'led'},
            {id: 'USER_BTN', kind: 'button'},
            {id: 'TEMP_POT', kind: 'potentiometer'}
        ],
        wires: [
            {from: {part: 'U1', terminal: 'GP25'}, to: {part: 'STATUS_LED', terminal: 'anode'}},
            {from: {part: 'U1', terminal: 'GP14'}, to: {part: 'USER_BTN', terminal: '1'}},
            {from: {part: 'U1', terminal: 'ADC0'}, to: {part: 'TEMP_POT', terminal: 'wiper'}}
        ]
    };

    const res = exportPinMapHal(circuit, {target: 'rp2040'});
    assert.equal(res.target, 'rp2040');
    assert.equal(res.pins.length, 3);

    assert.match(res.header, /#include "pico\/stdlib\.h"/);
    assert.match(res.header, /#include "hardware\/adc\.h"/);
    assert.match(res.header, /#define PIN_STATUS_LED_OUT 25U/);
    assert.match(res.header, /#define PIN_USER_BTN_IN 14U/);
    assert.match(res.header, /#define PIN_TEMP_POT_ADC 26U/);
    assert.match(res.header, /gpio_set_dir\(PIN_STATUS_LED_OUT, GPIO_OUT\);/);
    assert.match(res.header, /gpio_pull_up\(PIN_USER_BTN_IN\);/);
    assert.match(res.header, /adc_gpio_init\(PIN_TEMP_POT_ADC\);/);
});

test('exportPinMapHal generates ready-to-compile STM32 pin_map.h with deduplicated port clocks', () => {
    const circuit = {
        title: 'STM32 Control',
        parts: [
            {id: 'U1', kind: 'stm32f103'},
            {id: 'LD2', kind: 'led'},
            {id: 'B1', kind: 'button'},
            {id: 'SNS1', kind: 'potentiometer'}
        ],
        wires: [
            {from: {part: 'U1', terminal: 'PA5'}, to: {part: 'LD2', terminal: 'anode'}},
            {from: {part: 'U1', terminal: 'PC13'}, to: {part: 'B1', terminal: 'a'}},
            {from: {part: 'U1', terminal: 'PA0'}, to: {part: 'SNS1', terminal: 'wiper'}}
        ]
    };

    const res = exportPinMapHal(circuit, {target: 'stm32'});
    assert.equal(res.target, 'stm32');
    assert.equal(res.pins.length, 3);

    assert.match(res.header, /#define PIN_LD2_OUT GPIO_PIN_5/);
    assert.match(res.header, /#define PIN_LD2_OUT_PORT GPIOA/);
    assert.match(res.header, /#define PIN_B1_IN GPIO_PIN_13/);
    assert.match(res.header, /#define PIN_B1_IN_PORT GPIOC/);
    assert.match(res.header, /#define PIN_SNS1_ADC GPIO_PIN_0/);
    assert.equal((res.header.match(/__HAL_RCC_GPIOA_CLK_ENABLE\(\);/g) || []).length, 1);
    assert.equal((res.header.match(/__HAL_RCC_GPIOC_CLK_ENABLE\(\);/g) || []).length, 1);
    assert.match(res.header, /HAL_GPIO_Init\(PIN_LD2_OUT_PORT, &init\);/);
    assert.match(res.header, /GPIO_MODE_ANALOG/);
});

test('exportPinMapHal generates ready-to-compile ESP32 pin_map.h', () => {
    const circuit = {
        title: 'ESP32 IO',
        parts: [
            {id: 'U1', kind: 'esp32'},
            {id: 'D1', kind: 'led'},
            {id: 'SW1', kind: 'switch'},
            {id: 'LDR1', kind: 'ldr'}
        ],
        wires: [
            {from: {part: 'U1', terminal: 'GPIO2'}, to: {part: 'D1', terminal: 'anode'}},
            {from: {part: 'U1', terminal: 'GPIO4'}, to: {part: 'SW1', terminal: '1'}},
            {from: {part: 'U1', terminal: 'GPIO34'}, to: {part: 'LDR1', terminal: 'a'}}
        ]
    };

    const res = exportPinMapHal(circuit, {target: 'esp32'});
    assert.equal(res.target, 'esp32');
    assert.equal(res.pins.length, 3);

    assert.match(res.header, /#include "driver\/gpio\.h"/);
    assert.match(res.header, /#define PIN_D1_OUT GPIO_NUM_2/);
    assert.match(res.header, /#define PIN_SW1_IN GPIO_NUM_4/);
    assert.match(res.header, /#define PIN_LDR1_ADC GPIO_NUM_34/);
    assert.match(res.header, /gpio_reset_pin\(PIN_D1_OUT\);/);
    assert.match(res.header, /gpio_set_direction\(PIN_D1_OUT, GPIO_MODE_OUTPUT\);/);
    assert.match(res.header, /gpio_set_pull_mode\(PIN_SW1_IN, GPIO_PULLUP_ONLY\);/);
});

test('exportPinMapHal validates unsupported targets and handles schematics with no MCU gracefully', () => {
    assert.throws(() => exportPinMapHal({parts: [], wires: []}, {target: 'z80'}), /Unsupported HAL target/);

    const empty = exportPinMapHal({parts: [{id: 'R1', kind: 'resistor'}], wires: []}, {target: 'avr'});
    assert.equal(empty.mcuPartId, null);
    assert.deepEqual(empty.pins, []);
    assert.ok(empty.warnings.length > 0);
    assert.match(empty.header, /pin_map_init\(void\)/);
});
