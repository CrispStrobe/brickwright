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
