// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const ROOT = join(import.meta.dirname, '..');

function loadDevicesExtension (parts) {
    const wrapped = readFileSync(
        join(ROOT, 'overlay/scratch-vm/src/extensions/crispstrobe/devices/index.js'),
        'utf8'
    );
    let source = null;
    vm.runInNewContext(wrapped, {
        module: {exports: null},
        require: () => code => {
            source = code;
            return {};
        }
    });
    assert.equal(typeof source, 'string', 'extracted devices.js source');

    let registered = null;
    const Scratch = {
        ArgumentType: {STRING: 'string', NUMBER: 'number'},
        BlockType: {COMMAND: 'command', REPORTER: 'reporter', BOOLEAN: 'boolean', HAT: 'hat'},
        Cast: {
            toNumber: v => Number(v) || 0,
            toString: v => String(v ?? '')
        },
        vm: {
            runtime: {
                circuitBoard: {
                    parts,
                    getDeviceState: id => parts.find(p => p.id === id)?.state || null
                }
            }
        },
        extensions: {
            register: ext => {
                registered = ext;
            }
        }
    };
    vm.runInNewContext(source, {Scratch, TextEncoder, TextDecoder});
    assert.ok(registered, 'devices extension registered');
    return registered;
}

function makeRadioPart (id, channel = 76) {
    const regs = new Array(32).fill(0);
    regs[0x00] = 0x0a; // PWR_UP
    regs[0x01] = 0x3f; // EN_AA all pipes
    regs[0x02] = 0x03; // EN_RXADDR P0 + P1
    regs[0x03] = 0x03; // SETUP_AW 5 bytes
    regs[0x04] = 0x03; // SETUP_RETR 3 retries (datasheet power-on default)
    regs[0x05] = channel;
    return {
        id,
        kind: 'nrf24l01',
        state: {
            regs,
            addrs: {
                p0: [0xe7, 0xe7, 0xe7, 0xe7, 0xe7],
                p1: [0xc2, 0xc2, 0xc2, 0xc2, 0xc2],
                tx: [0xe7, 0xe7, 0xe7, 0xe7, 0xe7]
            },
            txFifo: [],
            rxFifo: [],
            _ce: false
        }
    };
}

test('two-radio nRF24L01+ TX->RX simulation delivers packets, respects channel isolation, and tracks RPD', () => {
    const tx = makeRadioPart('rf1', 42);
    const rx = makeRadioPart('rf2', 42);
    const ext = loadDevicesExtension([tx, rx]);

    ext.rflisten({RADIO: 'rf2', STATE: 'on'});
    assert.equal(ext.rfavailable({RADIO: 'rf2'}), false);
    assert.equal(ext.rfcarrier({RADIO: 'rf2'}), false);

    ext.rfsend({RADIO: 'rf1', DATA: 'HELLO-RF'});
    assert.equal(ext.rfavailable({RADIO: 'rf2'}), true);
    assert.equal(ext.rfcarrier({RADIO: 'rf2'}), true);
    assert.equal(ext.rfread({RADIO: 'rf2'}), 'HELLO-RF');
    assert.equal(ext.rfavailable({RADIO: 'rf2'}), false);

    // Channel isolation: retuning rf2 to channel 90 prevents delivery from channel 42
    ext.rfchannel({RADIO: 'rf2', CHANNEL: 90});
    ext.rfsend({RADIO: 'rf1', DATA: 'WRONG-CH'});
    assert.equal(ext.rfavailable({RADIO: 'rf2'}), false);
    assert.ok((tx.state._stFlags & 0x10) !== 0, 'MAX_RT set when no peer on channel');

    // Retune rf1 to match channel 90 and send NOACK packet
    ext.rfchannel({RADIO: 'rf1', CHANNEL: 90});
    ext.rfsendnoack({RADIO: 'rf1', DATA: 'NOACK-90'});
    assert.equal(ext.rfavailable({RADIO: 'rf2'}), true);
    assert.equal(ext.rfread({RADIO: 'rf2'}), 'NOACK-90');
});
