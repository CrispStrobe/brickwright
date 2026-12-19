// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {bundleSource} from '../scripts/spike/bundled-upstream.mjs';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';
import EXTENSION_MENU_ARGS from '../overlay/scratch-gui/src/lib/extension-menu-table.js';

function loadDevicesExtension (mockBoard) {
    const src = bundleSource('devices');
    assert.ok(src, 'vendored devices bundle should be readable via bundleSource');

    let registered = null;
    const Scratch = {
        BlockType: {
            COMMAND: 'command',
            REPORTER: 'reporter',
            BOOLEAN: 'Boolean',
            HAT: 'hat',
            LABEL: 'label'
        },
        ArgumentType: {
            STRING: 'string',
            NUMBER: 'number',
            BOOLEAN: 'Boolean',
            COLOR: 'color'
        },
        Cast: {
            toNumber: v => Number(v) || 0,
            toString: v => String(v ?? '')
        },
        vm: {
            runtime: {
                circuitBoard: mockBoard
            }
        },
        extensions: {
            register (ext) {
                registered = ext;
            }
        }
    };

    const run = new Function('Scratch', src);
    run(Scratch);
    assert.ok(registered, 'devices.js must register an extension instance');
    return registered;
}

test('vendored devices.js exposes definepart, explicit servo wording, and resolves arm -> D9', () => {
    const controlCalls = [];
    const mockBoard = {
        parts: [
            {id: 'servo1', kind: 'servo', pin: 'D5'},
            {id: 'servo2', kind: 'servo', pin: 'D9'}
        ],
        setDeviceControl (partId, prop, value) {
            controlCalls.push({partId, prop, value});
        }
    };

    const ext = loadDevicesExtension(mockBoard);
    const info = ext.getInfo();
    const blocks = info.blocks.filter(b => b && typeof b === 'object');

    const definepart = blocks.find(b => b.opcode === 'definepart');
    assert.ok(definepart, 'devices extension exposes definepart block');
    assert.equal(definepart.text, 'use [NAME] as [KIND] on pin [PIN]');

    const setservo = blocks.find(b => b.opcode === 'setservo');
    assert.ok(setservo, 'devices extension exposes setservo block');
    assert.equal(setservo.text, 'set servo [SERVO] angle to [ANGLE]°');

    ext.definepart({NAME: 'arm', KIND: 'servo', PIN: 'D9'});
    const servoMenu = ext._servoMenu();
    const menuValues = servoMenu.map(item => (typeof item === 'string' ? item : item.value));
    assert.ok(menuValues.includes('arm'), '_servoMenu includes declared alias arm');

    ext.setservo({SERVO: 'arm', ANGLE: 180});
    assert.deepEqual(controlCalls, [{partId: 'servo2', prop: 'angle', value: 180}]);

    assert.deepEqual(EXTENSION_MENU_ARGS.devices_definepart, {KIND: 'partKinds', PIN: '+partPins'});
    assert.deepEqual(EXTENSION_MENU_ARGS.devices_setservo, {SERVO: '+servoMenu'});
});

test('vendored sb3-creator round-trips part arm = servo on D9 and preserves alias arm (not 1)', () => {
    const program = [
        'DEVICE UNO',
        'part arm = servo on D9',
        'WHEN flag clicked:',
        '    set servo arm angle to 180'
    ].join('\n');

    const creator = new SB3Creator();
    creator.parse(program);
    assert.deepEqual(creator.warnings, []);

    const allBlocks = creator.project.targets.flatMap(t => Object.values(t.blocks || {}));

    const defBlock = allBlocks.find(b => b && b.opcode === 'devices_definepart');
    assert.ok(defBlock, 'parsed blocks include devices_definepart');
    assert.equal(defBlock.inputs.NAME[1][1], 'arm');
    assert.equal(defBlock.fields.KIND[0], 'servo');
    assert.equal(defBlock.inputs.PIN[1][1], 'D9');

    const servoBlock = allBlocks.find(b => b && b.opcode === 'devices_setservo');
    assert.ok(servoBlock, 'parsed blocks include devices_setservo');
    assert.equal(servoBlock.inputs.SERVO[1][1], 'arm', 'SERVO input preserves alias "arm", not "1"');
    assert.notEqual(servoBlock.inputs.SERVO[1][1], '1');
    assert.equal(String(servoBlock.inputs.ANGLE[1][1]), '180');

    const decompiled = creator.decompile();
    assert.match(decompiled, /part\s+arm\s*=\s*servo\s+on\s+D9/i);
    assert.match(decompiled, /set\s+(?:servo\s+)?arm\s+angle\s+to\s+180/i);
    assert.doesNotMatch(decompiled, /set\s+(?:servo\s+)?1\s+angle\s+to\s+180/i);

    const reparsed = new SB3Creator();
    reparsed.parse(decompiled);
    assert.deepEqual(reparsed.warnings, []);
    const reparsedBlocks = reparsed.project.targets.flatMap(t => Object.values(t.blocks || {}));
    const reparsedServo = reparsedBlocks.find(b => b && b.opcode === 'devices_setservo');
    assert.ok(reparsedServo, 're-parsed blocks include devices_setservo');
    assert.equal(reparsedServo.inputs.SERVO[1][1], 'arm');
});

test('vendored devices.js & sb3-creator resolve I2C OLED (I2C 0x3C) and SPI radio (SPI CS=D10)', () => {
    const controlCalls = [];
    const rfStates = {
        rf1: {regs: Array(32).fill(0)},
        rf2: {regs: Array(32).fill(0)}
    };
    const mockBoard = {
        parts: [
            {id: 'oled1', kind: 'ssd1306', params: {address: 0x3d}},
            {id: 'oled2', kind: 'ssd1306', params: {address: 0x3c}},
            {id: 'rf1', kind: 'nrf24l01', cs: 'D8'},
            {id: 'rf2', kind: 'nrf24l01', cs: 'D10'}
        ],
        setDeviceControl (partId, prop, value) {
            controlCalls.push({partId, prop, value});
        },
        getDeviceState (partId) {
            return rfStates[partId] || null;
        }
    };

    const ext = loadDevicesExtension(mockBoard);
    const blocks = ext.getInfo().blocks.filter(b => b && typeof b === 'object');
    assert.equal(blocks.find(b => b.opcode === 'oledprint').text, 'oled print [TEXT] on [DISPLAY]');
    assert.equal(blocks.find(b => b.opcode === 'rfchannel').text, 'set radio [RADIO] channel to [CHANNEL]');

    ext.definepart({NAME: 'screen', KIND: 'oled', PIN: 'I2C 0x3C'});
    ext.definepart({NAME: 'link', KIND: 'radio', PIN: 'SPI CS=D10'});

    const oledMenu = ext._oledsMenu().map(item => (typeof item === 'string' ? item : item.value));
    const radioMenu = ext._radiosMenu().map(item => (typeof item === 'string' ? item : item.value));
    assert.ok(oledMenu.includes('screen'), '_oledsMenu includes declared alias screen');
    assert.ok(radioMenu.includes('link'), '_radiosMenu includes declared alias link');

    ext.oledprint({DISPLAY: 'screen', TEXT: 'HI'});
    assert.deepEqual(controlCalls, [{partId: 'oled2', prop: 'print', value: 'HI'}]);

    ext.rfchannel({RADIO: 'link', CHANNEL: 76});
    assert.equal(rfStates.rf2.regs[0x05], 76, 'SPI CS=D10 resolves to rf2');
    assert.equal(rfStates.rf1.regs[0x05], 0, 'rf1 on D8 remains untouched');

    assert.deepEqual(EXTENSION_MENU_ARGS.devices_oledprint, {DISPLAY: '+oleds'});
    assert.deepEqual(EXTENSION_MENU_ARGS.devices_rfchannel, {RADIO: '+radios'});

    const program = [
        'DEVICE ARDUINO-UNO',
        'WHEN flag clicked:',
        '    part screen = oled on I2C 0x3C',
        '    part link = radio on SPI CS=D10',
        '    oled print "HI" on oled screen',
        '    set channel 76 on radio link'
    ].join('\n');
    const creator = new SB3Creator();
    creator.parse(program);
    assert.deepEqual(creator.warnings, []);
    const allBlocks = creator.project.targets.flatMap(t => Object.values(t.blocks || {}));
    const oledDef = allBlocks.find(b => b && b.opcode === 'devices_definepart' && b.inputs.NAME[1][1] === 'screen');
    const rfDef = allBlocks.find(b => b && b.opcode === 'devices_definepart' && b.inputs.NAME[1][1] === 'link');
    assert.equal(oledDef.inputs.PIN[1][1], 'I2C 0x3C');
    assert.equal(rfDef.inputs.PIN[1][1], 'SPI CS=D10');
    assert.equal(allBlocks.find(b => b && b.opcode === 'devices_oledprint').inputs.DISPLAY[1][1], 'screen');
    assert.equal(allBlocks.find(b => b && b.opcode === 'devices_rfchannel').inputs.RADIO[1][1], 'link');

    const cCode = creator.generateC();
    assert.match(cCode, /#define SCREEN_I2C_ADDR 0x3C\b/);
    assert.match(cCode, /#define LINK_CS_PIN 10\b/);
});

test('vendored devices.js exposes button/sensor/relay explicit nouns, dynamic menus, and pin resolution', () => {
    const controlCalls = [];
    const states = {
        btn1: {pressed: false},
        btn2: {pressed: true},
        sens1: {value: 100},
        sens2: {value: 750}
    };
    const mockBoard = {
        parts: [
            {id: 'btn1', kind: 'pushbutton', pin: 'D2'},
            {id: 'btn2', kind: 'pushbutton', pin: 'D4'},
            {id: 'sens1', kind: 'ldr', pin: 'A0'},
            {id: 'sens2', kind: 'ldr', pin: 'A1'},
            {id: 'relay1', kind: 'relay', pin: 'D6'},
            {id: 'relay2', kind: 'relay', pin: 'D7'}
        ],
        setDeviceControl (partId, prop, value) {
            controlCalls.push({partId, prop, value});
        },
        getDeviceState (partId) {
            return states[partId] || null;
        }
    };

    const ext = loadDevicesExtension(mockBoard);
    const blocks = ext.getInfo().blocks.filter(b => b && typeof b === 'object');
    assert.equal(blocks.find(b => b.opcode === 'pressed').text, 'button [BUTTON] pressed?');
    assert.equal(blocks.find(b => b.opcode === 'above').text, 'sensor [SENSOR] above [THRESHOLD]');
    assert.equal(blocks.find(b => b.opcode === 'setrelay').text, 'set relay [RELAY] [STATE]');

    ext.definepart({NAME: 'startBtn', KIND: 'button', PIN: 'D4'});
    ext.definepart({NAME: 'lightIn', KIND: 'sensor', PIN: 'A1'});
    ext.definepart({NAME: 'pump', KIND: 'relay', PIN: 'D7'});

    const btnMenu = ext._buttonsMenu().map(item => (typeof item === 'string' ? item : item.value));
    const sensMenu = ext._sensorsMenu().map(item => (typeof item === 'string' ? item : item.value));
    const relayMenu = ext._relaysMenu().map(item => (typeof item === 'string' ? item : item.value));
    assert.ok(btnMenu.includes('startBtn'), '_buttonsMenu includes startBtn');
    assert.ok(sensMenu.includes('lightIn'), '_sensorsMenu includes lightIn');
    assert.ok(relayMenu.includes('pump'), '_relaysMenu includes pump');

    assert.equal(ext.pressed({BUTTON: 'startBtn'}), true);
    assert.equal(ext.above({SENSOR: 'lightIn', THRESHOLD: 500}), true);
    ext.setrelay({RELAY: 'pump', STATE: 'on'});
    assert.deepEqual(controlCalls, [{partId: 'relay2', prop: 'state', value: 1}]);

    assert.deepEqual(EXTENSION_MENU_ARGS.devices_pressed, {BUTTON: '+buttons'});
    assert.deepEqual(EXTENSION_MENU_ARGS.devices_above, {SENSOR: '+sensors'});
    assert.deepEqual(EXTENSION_MENU_ARGS.devices_setrelay, {RELAY: '+relays', STATE: 'onoffMenu'});
});

test('vendored sb3-creator preserves and resolves GPIO alias part statusLed = led on D13', () => {
    const program = [
        'DEVICE ARDUINO-UNO',
        'WHEN flag clicked:',
        '    part statusLed = led on D13',
        '    pin mode statusLed output',
        '    digital write statusLed high',
        '    set v to digital read statusLed'
    ].join('\n');

    const creator = new SB3Creator();
    creator.parse(program);
    assert.deepEqual(creator.warnings, []);

    const allBlocks = creator.project.targets.flatMap(t => Object.values(t.blocks || {}));
    const defBlock = allBlocks.find(b => b && b.opcode === 'devices_definepart');
    assert.ok(defBlock, 'parsed blocks include devices_definepart for statusLed');
    assert.equal(defBlock.inputs.NAME[1][1], 'statusLed');
    assert.equal(defBlock.fields.KIND[0], 'led');
    assert.equal(defBlock.inputs.PIN[1][1], 'D13');

    assert.equal(allBlocks.find(b => b && b.opcode === 'devices_pinmode').inputs.PIN[1][1], 'statusLed');
    assert.equal(allBlocks.find(b => b && b.opcode === 'devices_digitalwrite').inputs.PIN[1][1], 'statusLed');
    assert.equal(allBlocks.find(b => b && b.opcode === 'devices_digitalread').inputs.PIN[1][1], 'statusLed');

    const decompiled = creator.decompile();
    assert.match(decompiled, /part statusLed = led on D13/);
    assert.match(decompiled, /pin mode statusLed output/);
    assert.match(decompiled, /digital write statusLed 1/);

    const reparsed = new SB3Creator();
    assert.equal(reparsed.decompile(reparsed.parse(decompiled)), decompiled);

    const cCode = creator.generateC();
    assert.match(cCode, /#define STATUSLED_PIN 13\b/);
    assert.match(cCode, /DDRB \|= \(1 << 5\)/);
    assert.match(cCode, /PORTB \|= \(1 << 5\)/);
    assert.match(cCode, /\(\(PINB >> 5\) & 1\)/);
});
