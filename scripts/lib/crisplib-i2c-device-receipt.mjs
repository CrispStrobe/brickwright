// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

export const i2cDevices = {
    pcf8574: 'expander', mcp4725: 'dac', at24c02: 'eeprom', ds3231: 'rtc', hd44780: 'backpack'
};

export function assertI2cDevice (profile, board, frames) {
    const framesAt = address => frames.filter(({values}) => values[0] === address);
    const writes = address => framesAt(address).map(frame => frame.values);
    if (profile === 'pcf8574') {
        assert.deepEqual(writes(0x40), [[0x40, 251]]);
        assert.deepEqual(writes(0x41), [[0x41, 250]]);
        assert.deepEqual(framesAt(0x43)[0].ack, [1]);
        assert.ok(board.ledCurrents.get('expLed') > 0.0005);
    }
    if (profile === 'mcp4725') {
        assert.deepEqual(writes(0xc2), [[0xc2, 8, 0]]);
        assert.deepEqual(framesAt(0xc1)[0].ack, [1]);
        assert.equal(board.getDeviceState('dac').dacCode, 2048);
        const net = board.nets.find(item => item.terminals.some(pin => pin.part === 'dac' && pin.terminal === 'out'));
        assert.ok(Math.abs(board.nodeVoltage(net.id) - 2.5) < 0.01);
    }
    if (profile === 'at24c02') {
        assert.deepEqual(writes(0xa0), [[0xa0, 7, 91], [0xa0, 7]]);
        assert.deepEqual(writes(0xa1), [[0xa1, 91]]);
        const [write, read] = framesAt(0xa0);
        assert.ok(read.start - write.stop >= 5000);
        assert.ok(framesAt(0xa1)[0].repeated);
        assert.deepEqual(framesAt(0xa2)[0].ack, [1]);
        assert.equal(board.getDeviceState('eeprom').mem[7], 91);
    }
    if (profile === 'ds3231') {
        assert.deepEqual(writes(0xd0), [[0xd0, 0, 0x12], [0xd0, 0]]);
        const [read] = framesAt(0xd1);
        assert.equal(read.values[1], 0x12);
        assert.equal(read.values.length, 8);
        assert.ok(read.repeated);
    }
    if (profile === 'hd44780') {
        assert.deepEqual(framesAt(0x4c)[0].ack, [1]);
        assert.equal(board.getDeviceState('lcd').displayOn, true);
        assert.deepEqual(board.getDeviceState('lcd').text.map(row => row.trimEnd()), ['HI', '  OK']);
    }
}
